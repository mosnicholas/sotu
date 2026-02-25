import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { Link } from 'react-router';
import { WorldMap } from '@/components/map/WorldMap';
import type { GeoAttentionPoint } from '@/components/map/WorldMap';
import { MapControls } from '@/components/map/MapControls';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { loadSpeechMetadata, loadSpeechExtractions } from '@/lib/data-loader';
import { lookupCoordinates } from '@/lib/geo-lookup';
import type { SpeechMetadata, SpeechExtraction } from '@/types/data';
import './MapPage.css';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

type PlaybackSpeed = 1 | 2 | 4;

interface RegionDetail {
  name: string;
  totalMentions: number;
  speeches: { id: string; president: string; year: number; mentions: number }[];
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Aggregate geographic attention for a time window. */
function computeAttentionPoints(
  extractions: Record<string, SpeechExtraction>,
  metadata: SpeechMetadata[],
  yearStart: number,
  yearEnd: number,
): GeoAttentionPoint[] {
  const metaById = new Map(metadata.map((m) => [m.id, m]));

  // place name -> aggregated data
  const placeMap = new Map<
    string,
    {
      lat: number;
      lng: number;
      mentions: number;
      speeches: Map<string, { id: string; president: string; year: number }>;
    }
  >();

  for (const [speechId, extraction] of Object.entries(extractions)) {
    const meta = metaById.get(speechId);
    if (!meta) continue;
    if (meta.year < yearStart || meta.year > yearEnd) continue;

    for (const geoRef of extraction.geographicReferences) {
      const coords = lookupCoordinates(geoRef.name);
      if (!coords) continue;

      let entry = placeMap.get(geoRef.name);
      if (!entry) {
        entry = {
          lat: coords.lat,
          lng: coords.lng,
          mentions: 0,
          speeches: new Map(),
        };
        placeMap.set(geoRef.name, entry);
      }

      entry.mentions += 1;
      if (!entry.speeches.has(speechId)) {
        entry.speeches.set(speechId, {
          id: speechId,
          president: meta.president,
          year: meta.year,
        });
      }
    }
  }

  return Array.from(placeMap.entries()).map(([name, data]) => ({
    name,
    lat: data.lat,
    lng: data.lng,
    mentions: data.mentions,
    speeches: Array.from(data.speeches.values()),
  }));
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

function MapPage() {
  // Data state
  const [metadata, setMetadata] = useState<SpeechMetadata[]>([]);
  const [extractions, setExtractions] = useState<
    Record<string, SpeechExtraction>
  >({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Playback state
  const [year, setYear] = useState(1942);
  const [windowSize, setWindowSize] = useState(10);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState<PlaybackSpeed>(1);
  const playIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // UI state
  const [selectedRegion, setSelectedRegion] = useState<RegionDetail | null>(
    null,
  );

  // Derived: year bounds from metadata
  const minYear = useMemo(
    () => (metadata.length > 0 ? Math.min(...metadata.map((m) => m.year)) : 1790),
    [metadata],
  );
  const maxYear = useMemo(
    () =>
      metadata.length > 0 ? Math.max(...metadata.map((m) => m.year)) : 2024,
    [metadata],
  );

  // ---- Load all data ----
  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const meta = await loadSpeechMetadata();
        if (cancelled) return;

        const speechIds = meta.map((m) => m.id);
        const extracts = await loadSpeechExtractions(speechIds);
        if (cancelled) return;

        setMetadata(meta);
        setExtractions(extracts);

        // Set initial year to the earliest year with data
        const years = meta.map((m) => m.year);
        const firstYear = Math.min(...years);
        setYear(firstYear);
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : 'Failed to load data',
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, []);

  // ---- Compute attention points for current window ----
  const { points, maxMentions } = useMemo(() => {
    const yearStart = year;
    const yearEnd = year + windowSize - 1;
    const pts = computeAttentionPoints(
      extractions,
      metadata,
      yearStart,
      yearEnd,
    );
    const max = pts.reduce((acc, p) => Math.max(acc, p.mentions), 0);
    return { points: pts, maxMentions: max };
  }, [extractions, metadata, year, windowSize]);

  // Track year via ref so the interval callback can read current value
  const yearRef = useRef(year);
  yearRef.current = year;
  const maxYearRef = useRef(maxYear);
  maxYearRef.current = maxYear;

  // ---- Autoplay logic ----
  useEffect(() => {
    if (isPlaying) {
      // Interval in ms: base 600ms, divided by speed
      const intervalMs = 600 / speed;

      playIntervalRef.current = setInterval(() => {
        if (yearRef.current >= maxYearRef.current) {
          setIsPlaying(false);
        } else {
          setYear((prev) => prev + 1);
        }
      }, intervalMs);
    }

    return () => {
      if (playIntervalRef.current) {
        clearInterval(playIntervalRef.current);
        playIntervalRef.current = null;
      }
    };
  }, [isPlaying, speed]);

  // ---- Handlers ----
  const handleTogglePlay = useCallback(() => {
    setIsPlaying((prev) => {
      // If we're at the end and trying to play, restart from the beginning
      if (!prev) {
        setYear((currentYear) => {
          if (currentYear >= maxYear) return minYear;
          return currentYear;
        });
      }
      return !prev;
    });
  }, [maxYear, minYear]);

  const handleYearChange = useCallback((newYear: number) => {
    setYear(newYear);
    setIsPlaying(false);
  }, []);

  const handlePointClick = useCallback(
    (point: GeoAttentionPoint) => {
      // Build a detailed view of all speeches mentioning this region across all time
      const metaById = new Map(metadata.map((m) => [m.id, m]));
      const speechMentions = new Map<
        string,
        { id: string; president: string; year: number; mentions: number }
      >();

      for (const [speechId, extraction] of Object.entries(extractions)) {
        const meta = metaById.get(speechId);
        if (!meta) continue;

        let mentionCount = 0;
        for (const geoRef of extraction.geographicReferences) {
          if (geoRef.name === point.name) {
            mentionCount++;
          }
        }

        if (mentionCount > 0) {
          speechMentions.set(speechId, {
            id: speechId,
            president: meta.president,
            year: meta.year,
            mentions: mentionCount,
          });
        }
      }

      const speeches = Array.from(speechMentions.values()).sort(
        (a, b) => b.year - a.year,
      );
      const total = speeches.reduce((acc, s) => acc + s.mentions, 0);

      setSelectedRegion({
        name: point.name,
        totalMentions: total,
        speeches,
      });
    },
    [metadata, extractions],
  );

  const handleCloseDetail = useCallback(() => {
    setSelectedRegion(null);
  }, []);

  // ---- Loading / Error states ----
  if (loading) {
    return (
      <div className="map-page map-page--loading">
        <LoadingSpinner size={48} />
        <p className="map-page-loading-text">Loading geographic data...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="map-page map-page--error">
        <p className="map-page-error-text">{error}</p>
      </div>
    );
  }

  // ---- Year range display ----
  const yearEnd = Math.min(year + windowSize - 1, maxYear);
  const yearRangeLabel =
    windowSize === 1 ? `${year}` : `${year} - ${yearEnd}`;

  return (
    <div className="map-page">
      {/* Header */}
      <header className="map-page-header">
        <div className="map-page-title-row">
          <h1 className="map-page-title">The Map</h1>
          <span className="map-page-year-badge">{yearRangeLabel}</span>
        </div>
        <p className="map-page-subtitle">
          Geographic attention across{' '}
          {maxYear - minYear + 1} years of State of the Union addresses.
          {points.length > 0 && (
            <span className="map-page-point-count">
              {' '}{points.length} location{points.length !== 1 ? 's' : ''} referenced
            </span>
          )}
        </p>
      </header>

      {/* Map area */}
      <div className="map-page-content">
        <div className="map-page-map-wrapper">
          <WorldMap
            points={points}
            maxMentions={maxMentions}
            onPointClick={handlePointClick}
          />

          {/* Empty state overlay */}
          {points.length === 0 && (
            <div className="map-page-empty-overlay">
              <p>No geographic references in this time window</p>
            </div>
          )}
        </div>

        {/* Region detail sidebar */}
        {selectedRegion && (
          <aside className="map-page-detail">
            <div className="map-page-detail-header">
              <h2 className="map-page-detail-title">{selectedRegion.name}</h2>
              <button
                className="map-page-detail-close"
                onClick={handleCloseDetail}
                aria-label="Close region detail"
              >
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 16 16"
                  fill="currentColor"
                >
                  <path d="M4.646 4.646a.5.5 0 0 1 .708 0L8 7.293l2.646-2.647a.5.5 0 0 1 .708.708L8.707 8l2.647 2.646a.5.5 0 0 1-.708.708L8 8.707l-2.646 2.647a.5.5 0 0 1-.708-.708L7.293 8 4.646 5.354a.5.5 0 0 1 0-.708z" />
                </svg>
              </button>
            </div>

            <div className="map-page-detail-stat">
              <span className="map-page-detail-stat-value">
                {selectedRegion.totalMentions}
              </span>
              <span className="map-page-detail-stat-label">
                total mention{selectedRegion.totalMentions !== 1 ? 's' : ''}
              </span>
            </div>

            <div className="map-page-detail-speeches">
              <h3 className="map-page-detail-section-title">Speeches</h3>
              <ul className="map-page-detail-speech-list">
                {selectedRegion.speeches.map((s) => (
                  <li key={s.id} className="map-page-detail-speech-item">
                    <Link to={`/speech/${s.id}`} className="map-page-detail-speech-link">
                      <span className="map-page-detail-speech-year">
                        {s.year}
                      </span>
                      <span className="map-page-detail-speech-president">
                        {s.president}
                      </span>
                      <span className="map-page-detail-speech-mentions">
                        {s.mentions}x
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </aside>
        )}
      </div>

      {/* Controls */}
      <MapControls
        year={year}
        onYearChange={handleYearChange}
        isPlaying={isPlaying}
        onTogglePlay={handleTogglePlay}
        speed={speed}
        onSpeedChange={setSpeed}
        windowSize={windowSize}
        onWindowSizeChange={setWindowSize}
        minYear={minYear}
        maxYear={maxYear}
      />
    </div>
  );
}

export default MapPage;
