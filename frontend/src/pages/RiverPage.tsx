import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import {
  loadSpeechMetadata,
  loadSpeechThemeMatrix,
  deriveThemesFromScores,
} from '@/lib/data-loader';
import type {
  SpeechMetadata,
  ThemeNode,
  SpeechThemeMatrix,
} from '@/types/data';
import { StreamGraph } from '@/components/river/StreamGraph';
import { RiverControls } from '@/components/river/RiverControls';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import './RiverPage.css';

// ---- Types ------------------------------------------------------------------

interface RiverData {
  speeches: SpeechMetadata[];
  themes: ThemeNode[];
  matrix: SpeechThemeMatrix;
}

// ---- Page Component ---------------------------------------------------------

function RiverPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const highlightedThemeId = searchParams.get('theme');

  const [data, setData] = useState<RiverData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  // Autoplay state
  const [isPlaying, setIsPlaying] = useState(false);
  const [playheadYear, setPlayheadYear] = useState<number | null>(null);
  const [speed, setSpeed] = useState(1);
  const animFrameRef = useRef<number>(0);
  const lastTickRef = useRef<number>(0);

  // Computed year range
  const minYear = data?.speeches[0]?.year ?? 1790;
  const maxYear = data?.speeches[data.speeches.length - 1]?.year ?? 2024;

  // ---- Load data ------------------------------------------------------------

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const [metadata, matrix] = await Promise.all([
          loadSpeechMetadata(),
          loadSpeechThemeMatrix(),
        ]);

        if (cancelled) return;

        // Only include speeches that have scores in the matrix
        const scoredIds = new Set(Object.keys(matrix));
        const scored = metadata
          .filter((s) => scoredIds.has(s.id))
          .sort((a, b) => a.year - b.year);

        // Derive themes from score keys (taxonomy IDs may not match)
        const topLevelThemes = deriveThemesFromScores(matrix);

        setData({
          speeches: scored,
          themes: topLevelThemes,
          matrix,
        });
        setPlayheadYear(scored[0]?.year ?? 1790);
      } catch (err) {
        if (cancelled) return;
        const message = err instanceof Error ? err.message : String(err);
        console.error('Failed to load river data:', message);
        setError(message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, []);

  // ---- Autoplay loop --------------------------------------------------------

  useEffect(() => {
    if (!isPlaying || !data) return;

    lastTickRef.current = performance.now();

    const tick = (now: number) => {
      const elapsed = now - lastTickRef.current;
      lastTickRef.current = now;

      // Years per second: base rate of 8 years/sec, multiplied by speed
      const yearsPerMs = (8 * speed) / 1000;
      const advance = elapsed * yearsPerMs;

      setPlayheadYear((prev) => {
        const next = (prev ?? minYear) + advance;
        if (next >= maxYear) {
          setIsPlaying(false);
          return maxYear;
        }
        return next;
      });

      animFrameRef.current = requestAnimationFrame(tick);
    };

    animFrameRef.current = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(animFrameRef.current);
    };
  }, [isPlaying, speed, data, minYear, maxYear]);

  // ---- Handlers -------------------------------------------------------------

  const handleTogglePlay = useCallback(() => {
    setIsPlaying((prev) => {
      if (!prev && playheadYear !== null && playheadYear >= maxYear) {
        // If at the end, restart from the beginning
        setPlayheadYear(minYear);
      }
      return !prev;
    });
  }, [playheadYear, minYear, maxYear]);

  const handleReset = useCallback(() => {
    setIsPlaying(false);
    setPlayheadYear(minYear);
  }, [minYear]);

  const handleScrub = useCallback((year: number) => {
    setIsPlaying(false);
    setPlayheadYear(year);
  }, []);

  const handleSpeedChange = useCallback((newSpeed: number) => {
    setSpeed(newSpeed);
  }, []);

  const handleBandClick = useCallback((speechId: string, _themeId: string) => {
    navigate(`/speech/${speechId}`);
  }, [navigate]);

  // ---- Current speech at playhead --------------------------------------------

  const currentSpeech = useMemo(() => {
    if (!data || playheadYear === null) return null;
    // Find the speech closest to the current playhead year
    let best: SpeechMetadata | null = null;
    let bestDist = Infinity;
    for (const s of data.speeches) {
      const dist = Math.abs(s.year - playheadYear);
      if (dist < bestDist) {
        bestDist = dist;
        best = s;
      }
    }
    return best;
  }, [data, playheadYear]);

  // ---- Render ---------------------------------------------------------------

  if (loading) {
    return (
      <div className="page page--river page--river-loading">
        <LoadingSpinner size={48} />
        <p>Loading the river of American discourse...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="page page--river page--river-error">
        <h2>Failed to load data</h2>
        <p>{error}</p>
      </div>
    );
  }

  if (!data) return null;

  return (
    <div className="page page--river">
      <header className="river-header">
        <h1>The River</h1>
        <p className="river-subtitle">
          {data.speeches.length} speeches spanning{' '}
          {maxYear - minYear} years of American discourse.
          Hover to explore themes. Scroll to zoom. Click to drill in.
        </p>
      </header>

      <div className="river-canvas">
        <StreamGraph
          speeches={data.speeches}
          themes={data.themes}
          matrix={data.matrix}
          playheadYear={playheadYear}
          onBandClick={handleBandClick}
        />
        <RiverControls
          isPlaying={isPlaying}
          onTogglePlay={handleTogglePlay}
          onReset={handleReset}
          currentYear={Math.round(playheadYear ?? minYear)}
          minYear={minYear}
          maxYear={maxYear}
          onScrub={handleScrub}
          speed={speed}
          onSpeedChange={handleSpeedChange}
        />
      </div>

      {/* Current speech bar */}
      {currentSpeech && (
        <div className="river-speech-bar">
          <Link
            to={`/speech/${currentSpeech.id}`}
            className="river-speech-link"
          >
            {currentSpeech.president} ({currentSpeech.year}) &mdash; View speech &rarr;
          </Link>
        </div>
      )}

      {/* Highlighted theme indicator */}
      {highlightedThemeId && (
        <div className="river-highlight-badge">
          Highlighting: {data.themes.find((t) => t.id === highlightedThemeId)?.name ?? highlightedThemeId}
        </div>
      )}

      <div className="river-legend">
        {data.themes.map((theme, i) => (
          <div
            key={theme.id}
            className={`river-legend-item ${highlightedThemeId === theme.id ? 'river-legend-item--active' : ''}`}
          >
            <span
              className="river-legend-dot"
              style={{ backgroundColor: THEME_COLORS[i % THEME_COLORS.length] }}
            />
            <span className="river-legend-label">{theme.name}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

/** Hard-coded theme colors matching tokens.css, duplicated for legend */
const THEME_COLORS = [
  '#2ec4b6', '#d4a84b', '#9b72cf', '#5db87e', '#e07a5f',
  '#7eb8da', '#c9b44a', '#c468cc', '#45b5aa', '#e8985e',
  '#7a8fe0', '#8bc464', '#cf7ea3', '#60c1d4', '#b5a25c',
  '#a88ad4', '#6abf97', '#d98a6a', '#8898b0', '#c4c25a',
];

export default RiverPage;
