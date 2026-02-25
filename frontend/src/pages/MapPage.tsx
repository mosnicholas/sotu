import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { Link } from 'react-router';
import { WorldMap } from '@/components/map/WorldMap';
import { MapControls } from '@/components/map/MapControls';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { loadSpeechMetadata, loadSpeechExtractions } from '@/lib/data-loader';
import { resolveCountryCodes, isRegionExpansion, ISO_TO_NAME } from '@/lib/geo-country-map';
import { lookupCoordinates } from '@/lib/geo-lookup';
import type { SpeechMetadata, SpeechExtraction, CountryAttention, FallbackPoint } from '@/types/data';
import './MapPage.css';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

type PlaybackSpeed = 1 | 2 | 4;

interface RegionDetail {
  name: string;
  totalMentions: number;
  contributingNames: { name: string; count: number }[];
  speeches: { id: string; president: string; year: number; mentions: number }[];
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Aggregate geographic attention for a time window, returning country polygons + fallback points. */
function computeCountryAttention(
  extractions: Record<string, SpeechExtraction>,
  metadata: SpeechMetadata[],
  yearStart: number,
  yearEnd: number,
): { countries: CountryAttention[]; fallbackPoints: FallbackPoint[] } {
  const metaById = new Map(metadata.map((m) => [m.id, m]));

  const countryMap = new Map<
    string,
    {
      mentions: number;
      hasDirect: boolean;
      names: Map<string, number>;
      speeches: Map<string, { id: string; president: string; year: number }>;
    }
  >();

  const fallbackMap = new Map<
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
      const codes = resolveCountryCodes(geoRef.name, geoRef.type || '');
      const isRegion = isRegionExpansion(geoRef.name);

      if (codes.length > 0) {
        for (const code of codes) {
          let entry = countryMap.get(code);
          if (!entry) {
            entry = { mentions: 0, hasDirect: false, names: new Map(), speeches: new Map() };
            countryMap.set(code, entry);
          }
          entry.mentions += 1;
          if (!isRegion) entry.hasDirect = true;
          entry.names.set(geoRef.name, (entry.names.get(geoRef.name) || 0) + 1);
          if (!entry.speeches.has(speechId)) {
            entry.speeches.set(speechId, { id: speechId, president: meta.president, year: meta.year });
          }
        }
      } else {
        const coords = lookupCoordinates(geoRef.name);
        if (coords) {
          let entry = fallbackMap.get(geoRef.name);
          if (!entry) {
            entry = { lat: coords.lat, lng: coords.lng, mentions: 0, speeches: new Map() };
            fallbackMap.set(geoRef.name, entry);
          }
          entry.mentions += 1;
          if (!entry.speeches.has(speechId)) {
            entry.speeches.set(speechId, { id: speechId, president: meta.president, year: meta.year });
          }
        }
      }
    }
  }

  let maxMentions = 0;
  for (const entry of countryMap.values()) {
    if (entry.mentions > maxMentions) maxMentions = entry.mentions;
  }

  const countries: CountryAttention[] = Array.from(countryMap.entries()).map(([code, data]) => ({
    countryCode: code,
    name: ISO_TO_NAME[code] || code,
    mentions: data.mentions,
    intensity: maxMentions > 0 ? data.mentions / maxMentions : 0,
    regionOnly: !data.hasDirect,
    contributingNames: Array.from(data.names.entries())
      .map(([n, c]) => ({ name: n, count: c }))
      .sort((a, b) => b.count - a.count),
    speeches: Array.from(data.speeches.values()),
  }));

  const fallbackPoints: FallbackPoint[] = Array.from(fallbackMap.entries()).map(([name, data]) => ({
    name,
    lat: data.lat,
    lng: data.lng,
    mentions: data.mentions,
    speeches: Array.from(data.speeches.values()),
  }));

  return { countries, fallbackPoints };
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

  // ---- Compute country attention for current window ----
  const { countries, fallbackPoints } = useMemo(() => {
    const yearStart = year;
    const yearEnd = year + windowSize - 1;
    return computeCountryAttention(extractions, metadata, yearStart, yearEnd);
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

  const handleCountryClick = useCallback(
    (country: CountryAttention) => {
      const metaById = new Map(metadata.map((m) => [m.id, m]));
      const speechMentions = new Map<
        string,
        { id: string; president: string; year: number; mentions: number }
      >();
      const nameCountMap = new Map<string, number>();

      for (const [speechId, extraction] of Object.entries(extractions)) {
        const meta = metaById.get(speechId);
        if (!meta) continue;

        let mentionCount = 0;
        for (const geoRef of extraction.geographicReferences) {
          const codes = resolveCountryCodes(geoRef.name, geoRef.type || '');
          if (codes.includes(country.countryCode)) {
            mentionCount++;
            nameCountMap.set(geoRef.name, (nameCountMap.get(geoRef.name) || 0) + 1);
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
      const contributingNames = Array.from(nameCountMap.entries())
        .map(([n, c]) => ({ name: n, count: c }))
        .sort((a, b) => b.count - a.count);

      setSelectedRegion({
        name: country.name,
        totalMentions: total,
        contributingNames,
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
          <h1 className="map-page-title">World Stage</h1>
          <span className="map-page-year-badge">{yearRangeLabel}</span>
        </div>
        <p className="map-page-subtitle">
          Geographic attention across{' '}
          {maxYear - minYear + 1} years of State of the Union addresses.
          {countries.length > 0 && (
            <span className="map-page-point-count">
              {' '}{countries.filter(c => !c.regionOnly).length} countr{countries.filter(c => !c.regionOnly).length !== 1 ? 'ies' : 'y'} highlighted
            </span>
          )}
        </p>
      </header>

      {/* Map area */}
      <div className="map-page-content">
        <div className="map-page-map-wrapper">
          <WorldMap
            countries={countries}
            fallbackPoints={fallbackPoints}
            onCountryClick={handleCountryClick}
          />

          {/* Empty state overlay */}
          {countries.length === 0 && fallbackPoints.length === 0 && (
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

            {selectedRegion.contributingNames.length > 0 && (
              <div className="map-page-detail-names">
                <h3 className="map-page-detail-section-title">Referenced as</h3>
                <ul className="map-page-detail-name-list">
                  {selectedRegion.contributingNames.slice(0, 15).map((cn) => (
                    <li key={cn.name} className="map-page-detail-name-item">
                      <span className="map-page-detail-name-text">{cn.name}</span>
                      <span className="map-page-detail-name-count">{cn.count}x</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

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
