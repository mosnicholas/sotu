import { useState, useEffect, useRef, useCallback } from 'react';
import type { SpeechMetadata, Dataset } from '@/types/data';
import { loadSpeechMetadata, loadDataset } from '@/lib/data-loader';
import './LoadingSequence.css';

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const STORAGE_KEY = 'sotu-loading-seen';
const TOTAL_SPEECHES = 246;
const TOTAL_THEMES = 20;

interface Stage {
  id: string;
  number: number;
  name: string;
  durationMs: number;
  buildMessage: (speeches: SpeechMetadata[], progress: number) => string;
}

/**
 * Five pipeline stages displayed during the loading sequence.
 * Each stage generates contextual messages using real speech metadata.
 */
const STAGES: Stage[] = [
  {
    id: 'extraction',
    number: 1,
    name: 'Theme Extraction',
    durationMs: 2800,
    buildMessage(speeches, progress) {
      const idx = Math.floor(progress * (speeches.length - 1));
      const s = speeches[idx];
      return `Extracting themes from ${s.president}'s ${s.year} address...`;
    },
  },
  {
    id: 'taxonomy',
    number: 2,
    name: 'Taxonomy Generation',
    durationMs: 2200,
    buildMessage(_speeches, progress) {
      const count = Math.round(progress * TOTAL_THEMES);
      const labels = [
        'National Defense',
        'Economic Policy',
        'Foreign Relations',
        'Civil Rights',
        'Infrastructure',
        'Public Health',
        'Education',
        'Immigration',
        'Trade',
        'Technology',
      ];
      const label = labels[Math.min(count, labels.length - 1)];
      return `Mapping theme cluster: ${label} (${count}/${TOTAL_THEMES})`;
    },
  },
  {
    id: 'scoring',
    number: 3,
    name: 'Relevance Scoring',
    durationMs: 3000,
    buildMessage(speeches, progress) {
      const idx = Math.floor(progress * (speeches.length - 1));
      const s = speeches[idx];
      return `Scoring ${s.president}'s ${s.year} message against ${TOTAL_THEMES} themes...`;
    },
  },
  {
    id: 'entities',
    number: 4,
    name: 'Entity Resolution',
    durationMs: 2500,
    buildMessage(speeches, progress) {
      const count = Math.round(progress * speeches.length);
      return `Resolving entities across ${count} of ${speeches.length} speeches...`;
    },
  },
  {
    id: 'graph',
    number: 5,
    name: 'Knowledge Graph',
    durationMs: 2000,
    buildMessage(_speeches, progress) {
      const nodes = Math.round(progress * 1200);
      const edges = Math.round(progress * 4800);
      return `Building graph: ${nodes} nodes, ${edges} edges...`;
    },
  },
];

const TOTAL_DURATION_MS = STAGES.reduce((sum, s) => sum + s.durationMs, 0);

// ---------------------------------------------------------------------------
// Props
// ---------------------------------------------------------------------------

interface LoadingSequenceProps {
  onComplete: (dataset: Dataset | null) => void;
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function LoadingSequence({ onComplete }: LoadingSequenceProps) {
  // Has the user seen the sequence before?
  const hasSeenBefore = useRef(
    typeof window !== 'undefined' && localStorage.getItem(STORAGE_KEY) === '1',
  );

  // Metadata used for generating contextual messages
  const [speeches, setSpeeches] = useState<SpeechMetadata[]>([]);

  // Animation state
  const [currentStageIdx, setCurrentStageIdx] = useState(0);
  const [stageProgress, setStageProgress] = useState(0);
  const [currentMessage, setCurrentMessage] = useState('');
  const [stageComplete, setStageComplete] = useState(false);
  const [fadingOut, setFadingOut] = useState(false);
  const [done, setDone] = useState(false);

  // Data loading state
  const datasetRef = useRef<Dataset | null>(null);
  const dataLoadedRef = useRef(false);

  // Refs for animation control
  const rafRef = useRef(0);
  const startTimeRef = useRef(0);
  const lastMessageTimeRef = useRef(0);
  const skippedRef = useRef(false);

  // Track reduced motion preference
  const prefersReducedMotion = useRef(
    typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  );

  // ------------------------------------------------------------------
  // Load metadata first (for generating messages), then the full dataset
  // ------------------------------------------------------------------
  useEffect(() => {
    let cancelled = false;

    async function load() {
      // Load metadata first so messages can reference real speeches
      try {
        const meta = await loadSpeechMetadata();
        if (!cancelled) setSpeeches(meta);
      } catch {
        // Fall back to empty; messages will use generic text
      }

      // Load full dataset in background
      try {
        const ds = await loadDataset();
        if (!cancelled) {
          datasetRef.current = ds;
          dataLoadedRef.current = true;
        }
      } catch {
        if (!cancelled) {
          dataLoadedRef.current = true; // mark loaded even on failure
        }
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, []);

  // ------------------------------------------------------------------
  // Finish & transition out
  // ------------------------------------------------------------------
  const finish = useCallback(() => {
    if (skippedRef.current) return;
    skippedRef.current = true;

    localStorage.setItem(STORAGE_KEY, '1');
    setFadingOut(true);

    // Wait for CSS fade-out transition (600ms in CSS)
    setTimeout(() => {
      setDone(true);
      onComplete(datasetRef.current);
    }, 650);
  }, [onComplete]);

  // ------------------------------------------------------------------
  // Skip button handler
  // ------------------------------------------------------------------
  const handleSkip = useCallback(() => {
    cancelAnimationFrame(rafRef.current);
    finish();
  }, [finish]);

  // ------------------------------------------------------------------
  // Auto-skip for returning visitors or reduced motion
  // ------------------------------------------------------------------
  useEffect(() => {
    if (hasSeenBefore.current || prefersReducedMotion.current) {
      // Still need to wait for data before completing
      const interval = setInterval(() => {
        if (dataLoadedRef.current) {
          clearInterval(interval);
          onComplete(datasetRef.current);
        }
      }, 50);

      // Safety timeout: complete after 5s even if data hasn't loaded
      const timeout = setTimeout(() => {
        clearInterval(interval);
        onComplete(datasetRef.current);
      }, 5000);

      return () => {
        clearInterval(interval);
        clearTimeout(timeout);
      };
    }
    return undefined;
  }, [onComplete]);

  // ------------------------------------------------------------------
  // Main animation loop
  // ------------------------------------------------------------------
  useEffect(() => {
    // Skip animation for returning visitors or reduced motion
    if (hasSeenBefore.current || prefersReducedMotion.current) return;
    if (speeches.length === 0) return; // wait for metadata

    startTimeRef.current = performance.now();
    lastMessageTimeRef.current = 0;

    function tick(now: number) {
      if (skippedRef.current) return;

      const elapsed = now - startTimeRef.current;

      // Determine which stage we're in
      let accumulated = 0;
      let stageIdx = 0;
      let stageElapsed = 0;

      for (let i = 0; i < STAGES.length; i++) {
        if (elapsed < accumulated + STAGES[i].durationMs) {
          stageIdx = i;
          stageElapsed = elapsed - accumulated;
          break;
        }
        accumulated += STAGES[i].durationMs;
        if (i === STAGES.length - 1) {
          stageIdx = STAGES.length - 1;
          stageElapsed = STAGES[i].durationMs;
        }
      }

      const stage = STAGES[stageIdx];
      const progress = Math.min(stageElapsed / stage.durationMs, 1);

      setCurrentStageIdx(stageIdx);
      setStageProgress(progress);
      setStageComplete(progress >= 1);

      // Update message every 250ms
      if (now - lastMessageTimeRef.current > 250) {
        lastMessageTimeRef.current = now;
        setCurrentMessage(stage.buildMessage(speeches, Math.min(progress, 0.99)));
      }

      // All stages complete
      if (elapsed >= TOTAL_DURATION_MS) {
        setStageProgress(1);
        setStageComplete(true);
        // Small delay before finishing to show the final "complete" state
        setTimeout(() => {
          finish();
        }, 400);
        return;
      }

      rafRef.current = requestAnimationFrame(tick);
    }

    rafRef.current = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafRef.current);
    };
  }, [speeches, finish]);

  // ------------------------------------------------------------------
  // Don't render if already skipped (returning visitor / reduced motion)
  // ------------------------------------------------------------------
  if (
    (hasSeenBefore.current || prefersReducedMotion.current) &&
    speeches.length === 0
  ) {
    return null;
  }

  if (done) return null;

  // For returning visitors / reduced motion, render nothing visible
  if (hasSeenBefore.current || prefersReducedMotion.current) {
    return null;
  }

  // ------------------------------------------------------------------
  // Computed values
  // ------------------------------------------------------------------
  const stage = STAGES[currentStageIdx];
  const overallProgress =
    (STAGES.slice(0, currentStageIdx).reduce((s, st) => s + st.durationMs, 0) +
      stageProgress * stage.durationMs) /
    TOTAL_DURATION_MS;

  const speechCount = Math.round(overallProgress * TOTAL_SPEECHES);

  return (
    <div
      className={`loading-overlay ${fadingOut ? 'loading-overlay--hidden' : ''}`}
      role="status"
      aria-live="polite"
      aria-label="Loading data and visualizing pipeline methodology"
    >
      <div className="loading-container">
        {/* Header */}
        <div className="loading-header">
          <h1 className="loading-title">SOTU Explorer</h1>
          <p className="loading-subtitle">
            Analyzing {TOTAL_SPEECHES} addresses, 1790 &ndash; 2026
          </p>
        </div>

        {/* Overall progress */}
        <div className="loading-progress-label">
          <span>
            <span className="loading-message-counter">{speechCount}</span>{' '}
            speeches processed
          </span>
          <span className="loading-progress-step">
            {stage.number} / {STAGES.length}
          </span>
        </div>

        <div className="loading-progress-track">
          <div
            className="loading-progress-fill"
            style={{ width: `${overallProgress * 100}%` }}
          />
        </div>

        {/* Current stage */}
        <div className="loading-stage">
          <div className="loading-stage-header">
            <span className="loading-stage-number">0{stage.number}</span>
            <span className="loading-stage-name">{stage.name}</span>
          </div>

          <div className="loading-stage-track">
            <div
              className="loading-stage-fill"
              style={{ width: `${stageProgress * 100}%` }}
            />
          </div>

          <div className="loading-messages">
            {stageComplete && currentStageIdx < STAGES.length - 1 ? (
              <div className="loading-stage-complete">
                Stage {stage.number} complete
              </div>
            ) : stageComplete && currentStageIdx === STAGES.length - 1 ? (
              <div className="loading-stage-complete">
                Analysis complete &mdash; {TOTAL_SPEECHES} speeches ready
              </div>
            ) : (
              <div className="loading-message" key={currentMessage}>
                <span className="loading-message-prefix">&gt;</span>
                {currentMessage}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Skip */}
      <button
        className="loading-skip"
        onClick={handleSkip}
        aria-label="Skip loading animation"
      >
        skip &rarr;
      </button>
    </div>
  );
}
