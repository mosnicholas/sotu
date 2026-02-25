import { useState, useEffect, useCallback, useRef } from 'react';
import { Link } from 'react-router';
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
import { SpiderChart } from '@/components/shape/SpiderChart';
import { ShapeControls } from '@/components/shape/ShapeControls';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import './ShapePage.css';

// -- Constants ----------------------------------------------------------------

/** Default ghost lookback: find the speech ~15 years before current */
const GHOST_LOOKBACK_YEARS = 15;

/** Chart virtual canvas size (SVG viewBox) */
const CHART_SIZE = 800;

// -- Helpers ------------------------------------------------------------------

/** Find the speech closest to `targetYear` years before the given speech */
function findGhostIndex(
  speeches: SpeechMetadata[],
  currentIdx: number,
  lookbackYears: number,
): number | null {
  const currentYear = speeches[currentIdx]?.year;
  if (currentYear === undefined) return null;

  const targetYear = currentYear - lookbackYears;
  let bestIdx: number | null = null;
  let bestDist = Infinity;

  for (let i = 0; i < currentIdx; i++) {
    const dist = Math.abs(speeches[i].year - targetYear);
    if (dist < bestDist) {
      bestDist = dist;
      bestIdx = i;
    }
  }

  // Only return if we found something within a reasonable range
  if (bestIdx !== null && bestDist <= lookbackYears) return bestIdx;
  return null;
}

// -- Component ----------------------------------------------------------------

function ShapePage() {
  // Data state
  const [speeches, setSpeeches] = useState<SpeechMetadata[]>([]);
  const [themes, setThemes] = useState<ThemeNode[]>([]);
  const [matrix, setMatrix] = useState<SpeechThemeMatrix>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // UI state
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState(1000);
  const [showGhost, setShowGhost] = useState(true);

  // Refs for autoplay
  const playingRef = useRef(false);
  const speedRef = useRef(speed);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Keep refs in sync
  playingRef.current = isPlaying;
  speedRef.current = speed;

  // -- Data loading -----------------------------------------------------------

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const [meta, scoreMatrix] = await Promise.all([
          loadSpeechMetadata(),
          loadSpeechThemeMatrix().catch(() => ({} as SpeechThemeMatrix)),
        ]);

        if (cancelled) return;

        // Sort speeches by year then date
        const sorted = [...meta].sort((a, b) => {
          if (a.year !== b.year) return a.year - b.year;
          return a.date.localeCompare(b.date);
        });

        // Derive themes from score keys (taxonomy IDs may not match)
        const derivedThemes = deriveThemesFromScores(scoreMatrix);

        setSpeeches(sorted);
        setThemes(derivedThemes);
        setMatrix(scoreMatrix);
        setLoading(false);
      } catch (err) {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : 'Failed to load data');
        setLoading(false);
      }
    }

    load();
    return () => { cancelled = true; };
  }, []);

  // -- Autoplay ---------------------------------------------------------------

  // Track currentIndex via ref so callbacks can read the latest value
  const currentIndexRef = useRef(currentIndex);
  currentIndexRef.current = currentIndex;

  const advanceFrame = useCallback(() => {
    if (!playingRef.current) return;

    if (currentIndexRef.current + 1 >= speeches.length) {
      // Reached the end — stop playing
      setIsPlaying(false);
      return;
    }

    setCurrentIndex((prev) => prev + 1);

    // Schedule next frame
    timerRef.current = setTimeout(advanceFrame, speedRef.current);
  }, [speeches.length]);

  useEffect(() => {
    if (isPlaying) {
      timerRef.current = setTimeout(advanceFrame, speedRef.current);
    }
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [isPlaying, advanceFrame]);

  const handleTogglePlay = useCallback(() => {
    setIsPlaying((prev) => {
      if (!prev && currentIndex >= speeches.length - 1) {
        // If at the end, restart from beginning
        setCurrentIndex(0);
      }
      return !prev;
    });
  }, [currentIndex, speeches.length]);

  const handleSpeedChange = useCallback((ms: number) => {
    setSpeed(ms);
  }, []);

  const handleToggleGhost = useCallback(() => {
    setShowGhost((prev) => !prev);
  }, []);

  // -- Compute scores ---------------------------------------------------------

  const currentSpeech = speeches[currentIndex];
  const currentScores: Record<string, number> =
    currentSpeech ? (matrix[currentSpeech.id] ?? {}) : {};

  let ghostScores: Record<string, number> | null = null;
  if (showGhost && speeches.length > 0) {
    const ghostIdx = findGhostIndex(speeches, currentIndex, GHOST_LOOKBACK_YEARS);
    if (ghostIdx !== null) {
      const ghostSpeech = speeches[ghostIdx];
      ghostScores = matrix[ghostSpeech.id] ?? null;
    }
  }

  // -- Render -----------------------------------------------------------------

  if (loading) {
    return (
      <div className="shape-page shape-page--loading">
        <LoadingSpinner size={48} />
        <p>Loading speech data...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="shape-page shape-page--error">
        <p>Failed to load data: {error}</p>
      </div>
    );
  }

  // Check if we have any score data at all
  const hasScores = Object.keys(matrix).length > 0;

  return (
    <div className="shape-page">
      <div className="shape-chart-area">
        {hasScores ? (
          <SpiderChart
            themes={themes}
            currentScores={currentScores}
            ghostScores={ghostScores}
            width={CHART_SIZE}
            height={CHART_SIZE}
          />
        ) : (
          <div className="shape-no-scores">
            <div className="shape-no-scores-inner">
              <h2>Priorities</h2>
              <p>
                Score matrix data not yet available. Run the scoring pipeline to
                generate <code>speech_theme_matrix.json</code>.
              </p>
              <p className="shape-no-scores-hint">
                The radar chart will display here once theme scores are computed
                for each speech.
              </p>
              {/* Show the chart anyway with zero scores for a preview */}
              <div className="shape-preview-chart">
                <SpiderChart
                  themes={themes}
                  currentScores={{}}
                  ghostScores={null}
                  width={CHART_SIZE}
                  height={CHART_SIZE}
                />
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Speech detail link bar */}
      {currentSpeech && (
        <div className="shape-speech-bar">
          <Link
            to={`/speech/${currentSpeech.id}`}
            className="shape-speech-link"
          >
            View full speech: {currentSpeech.president} ({currentSpeech.year}) &rarr;
          </Link>
        </div>
      )}

      <ShapeControls
        speeches={speeches}
        currentIndex={currentIndex}
        onIndexChange={setCurrentIndex}
        isPlaying={isPlaying}
        onTogglePlay={handleTogglePlay}
        speed={speed}
        onSpeedChange={handleSpeedChange}
        showGhost={showGhost}
        onToggleGhost={handleToggleGhost}
      />
    </div>
  );
}

export default ShapePage;
