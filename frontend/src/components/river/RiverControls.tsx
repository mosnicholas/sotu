import { useRef, useCallback } from 'react';
import './RiverControls.css';

interface RiverControlsProps {
  /** Whether the autoplay timelapse is currently running */
  isPlaying: boolean;
  /** Toggle play/pause */
  onTogglePlay: () => void;
  /** Reset playhead to the beginning */
  onReset: () => void;
  /** Current playhead year */
  currentYear: number;
  /** Range bounds */
  minYear: number;
  maxYear: number;
  /** Scrub to a specific year */
  onScrub: (year: number) => void;
  /** Playback speed multiplier */
  speed: number;
  /** Change speed */
  onSpeedChange: (speed: number) => void;
}

const SPEED_OPTIONS = [0.5, 1, 2, 4];

export function RiverControls({
  isPlaying,
  onTogglePlay,
  onReset,
  currentYear,
  minYear,
  maxYear,
  onScrub,
  speed,
  onSpeedChange,
}: RiverControlsProps) {
  const sliderRef = useRef<HTMLInputElement>(null);

  const handleSliderChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      onScrub(Number(e.target.value));
    },
    [onScrub],
  );

  const progress = maxYear > minYear
    ? ((currentYear - minYear) / (maxYear - minYear)) * 100
    : 0;

  return (
    <div className="river-controls">
      <div className="river-controls-row">
        {/* Play / Pause */}
        <button
          className="river-controls-btn river-controls-play"
          onClick={onTogglePlay}
          aria-label={isPlaying ? 'Pause timelapse' : 'Play timelapse'}
          title={isPlaying ? 'Pause' : 'Play'}
        >
          {isPlaying ? (
            <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
              <rect x="3" y="2" width="4" height="12" rx="1" />
              <rect x="9" y="2" width="4" height="12" rx="1" />
            </svg>
          ) : (
            <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
              <path d="M4 2.5v11l9-5.5z" />
            </svg>
          )}
        </button>

        {/* Reset */}
        <button
          className="river-controls-btn"
          onClick={onReset}
          aria-label="Reset to start"
          title="Reset"
        >
          <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
            <path d="M2 2v5h5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M3.5 9.5a5.5 5.5 0 1 0 1.2-3.5L2 7" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>

        {/* Year display */}
        <span className="river-controls-year">{currentYear}</span>

        {/* Timeline scrubber */}
        <div className="river-controls-slider-wrap">
          <input
            ref={sliderRef}
            type="range"
            className="river-controls-slider"
            min={minYear}
            max={maxYear}
            step={1}
            value={currentYear}
            onChange={handleSliderChange}
            aria-label="Scrub through time"
            style={
              {
                '--slider-progress': `${progress}%`,
              } as React.CSSProperties
            }
          />
        </div>

        {/* Speed selector */}
        <div className="river-controls-speed">
          {SPEED_OPTIONS.map((s) => (
            <button
              key={s}
              className={`river-controls-speed-btn ${speed === s ? 'active' : ''}`}
              onClick={() => onSpeedChange(s)}
              aria-label={`${s}x speed`}
            >
              {s}x
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
