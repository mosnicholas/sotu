import { useCallback } from 'react';
import type { SpeechMetadata } from '@/types/data';
import { TimeSlider } from '@/components/ui/TimeSlider';
import './ShapeControls.css';

// -- Types --------------------------------------------------------------------

interface ShapeControlsProps {
  /** All speeches sorted chronologically */
  speeches: SpeechMetadata[];
  /** Index into speeches array for current selection */
  currentIndex: number;
  /** Called when user scrubs to a new index */
  onIndexChange: (index: number) => void;
  /** Whether autoplay is running */
  isPlaying: boolean;
  /** Toggle autoplay */
  onTogglePlay: () => void;
  /** Autoplay interval in ms */
  speed: number;
  /** Change autoplay speed */
  onSpeedChange: (ms: number) => void;
  /** Whether ghost trail is visible */
  showGhost: boolean;
  /** Toggle ghost trail */
  onToggleGhost: () => void;
  /** Size of the averaging window in years */
  windowSize: number;
  /** Change the averaging window size */
  onWindowSizeChange: (size: number) => void;
  /** Whether scale is fixed across all speeches */
  fixedScale: boolean;
  /** Toggle fixed/auto scale */
  onToggleFixedScale: () => void;
}

// -- Speed presets ------------------------------------------------------------

const SPEED_PRESETS = [
  { label: '0.5x', ms: 2000 },
  { label: '1x', ms: 1000 },
  { label: '2x', ms: 500 },
  { label: '4x', ms: 250 },
] as const;

const WINDOW_SIZES = [1, 5, 10, 20];

// -- Icons --------------------------------------------------------------------

function PlayIcon() {
  return (
    <svg viewBox="0 0 16 16" xmlns="http://www.w3.org/2000/svg">
      <path d="M4 2.5v11l10-5.5z" />
    </svg>
  );
}

function PauseIcon() {
  return (
    <svg viewBox="0 0 16 16" xmlns="http://www.w3.org/2000/svg">
      <rect x="3" y="2" width="3.5" height="12" rx="0.5" />
      <rect x="9.5" y="2" width="3.5" height="12" rx="0.5" />
    </svg>
  );
}

// -- Component ----------------------------------------------------------------

export function ShapeControls({
  speeches,
  currentIndex,
  onIndexChange,
  isPlaying,
  onTogglePlay,
  speed,
  onSpeedChange,
  showGhost,
  onToggleGhost,
  windowSize,
  onWindowSizeChange,
  fixedScale,
  onToggleFixedScale,
}: ShapeControlsProps) {
  const current = speeches[currentIndex];

  const handleSliderChange = useCallback(
    (year: number) => {
      // The slider value is the index, not the year
      onIndexChange(year);
    },
    [onIndexChange],
  );

  if (speeches.length === 0) {
    return (
      <div className="shape-controls-empty">
        No speech data available
      </div>
    );
  }

  return (
    <div className="shape-controls">
      {/* Speech info */}
      {current && (
        <div className="shape-info">
          <span className="shape-info-year">
            {windowSize === 1
              ? current.year
              : `${current.year}\u2009\u2013\u2009${current.year + windowSize - 1}`}
          </span>
          <span className="shape-info-president">{current.president}</span>
          <span className="shape-info-title">
            {windowSize === 1 ? current.title : `Averaged over ${windowSize} years`}
          </span>
        </div>
      )}

      {/* Slider row */}
      <div className="shape-slider-row">
        <button
          className="shape-play-btn"
          onClick={onTogglePlay}
          aria-label={isPlaying ? 'Pause' : 'Play'}
          title={isPlaying ? 'Pause timelapse' : 'Play timelapse'}
        >
          {isPlaying ? <PauseIcon /> : <PlayIcon />}
        </button>

        <TimeSlider
          min={0}
          max={speeches.length - 1}
          value={currentIndex}
          onChange={handleSliderChange}
          label="Speech"
        />

        {/* Speed controls */}
        <div className="shape-speed">
          <span className="shape-speed-label">Speed</span>
          {SPEED_PRESETS.map((preset) => (
            <button
              key={preset.ms}
              className={`shape-speed-btn ${speed === preset.ms ? 'shape-speed-btn--active' : ''}`}
              onClick={() => onSpeedChange(preset.ms)}
            >
              {preset.label}
            </button>
          ))}
        </div>

        {/* Window size selector */}
        <div className="shape-window">
          <span className="shape-window-label">Window</span>
          <div className="shape-window-sizes">
            {WINDOW_SIZES.map((w) => (
              <button
                key={w}
                className={`shape-window-btn ${w === windowSize ? 'shape-window-btn--active' : ''}`}
                onClick={() => onWindowSizeChange(w)}
                title={w === 1 ? 'Single speech' : `Average over ${w} years`}
              >
                {w}y
              </button>
            ))}
          </div>
        </div>

        {/* Scale toggle */}
        <label className="shape-toggle">
          <input
            type="checkbox"
            className="shape-toggle-checkbox"
            checked={fixedScale}
            onChange={onToggleFixedScale}
          />
          <span className="shape-toggle-label">Fixed</span>
        </label>

        {/* Ghost toggle */}
        <label className="shape-toggle" title="Show a faded overlay from ~15 years earlier to compare how priorities shifted">
          <input
            type="checkbox"
            className="shape-toggle-checkbox"
            checked={showGhost}
            onChange={onToggleGhost}
          />
          <span className="shape-toggle-label">Ghost</span>
        </label>
      </div>
    </div>
  );
}
