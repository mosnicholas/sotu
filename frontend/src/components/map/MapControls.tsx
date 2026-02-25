import { useCallback } from 'react';
import { TimeSlider } from '@/components/ui/TimeSlider';
import './MapControls.css';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

type PlaybackSpeed = 1 | 2 | 4;

interface MapControlsProps {
  /** Current year displayed on the map */
  year: number;
  /** Change handler for the year slider */
  onYearChange: (year: number) => void;
  /** Whether autoplay is running */
  isPlaying: boolean;
  /** Toggle autoplay on/off */
  onTogglePlay: () => void;
  /** Current playback speed multiplier */
  speed: PlaybackSpeed;
  /** Change playback speed */
  onSpeedChange: (speed: PlaybackSpeed) => void;
  /** Size of the time window in years (e.g. 10 = show a decade at once) */
  windowSize: number;
  /** Change the time window size */
  onWindowSizeChange: (size: number) => void;
  /** Min year available */
  minYear: number;
  /** Max year available */
  maxYear: number;
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

const SPEEDS: PlaybackSpeed[] = [1, 2, 4];
const WINDOW_SIZES = [1, 5, 10, 20];

export function MapControls({
  year,
  onYearChange,
  isPlaying,
  onTogglePlay,
  speed,
  onSpeedChange,
  windowSize,
  onWindowSizeChange,
  minYear,
  maxYear,
}: MapControlsProps) {
  const handleSpeedCycle = useCallback(() => {
    const idx = SPEEDS.indexOf(speed);
    const next = SPEEDS[(idx + 1) % SPEEDS.length];
    onSpeedChange(next);
  }, [speed, onSpeedChange]);

  return (
    <div className="map-controls">
      <div className="map-controls-row">
        {/* Play / Pause */}
        <button
          className="map-controls-play"
          onClick={onTogglePlay}
          aria-label={isPlaying ? 'Pause timelapse' : 'Play timelapse'}
          title={isPlaying ? 'Pause' : 'Play'}
        >
          {isPlaying ? (
            <svg width="18" height="18" viewBox="0 0 18 18" fill="currentColor">
              <rect x="4" y="3" width="3.5" height="12" rx="1" />
              <rect x="10.5" y="3" width="3.5" height="12" rx="1" />
            </svg>
          ) : (
            <svg width="18" height="18" viewBox="0 0 18 18" fill="currentColor">
              <path d="M5 3.5L14 9L5 14.5V3.5Z" />
            </svg>
          )}
        </button>

        {/* Speed toggle */}
        <button
          className="map-controls-speed"
          onClick={handleSpeedCycle}
          aria-label={`Playback speed: ${speed}x. Click to change.`}
          title={`Speed: ${speed}x`}
        >
          {speed}x
        </button>

        {/* Time slider */}
        <div className="map-controls-slider">
          <TimeSlider
            min={minYear}
            max={maxYear}
            value={year}
            onChange={onYearChange}
          />
        </div>
      </div>

      {/* Window size selector */}
      <div className="map-controls-options">
        <span className="map-controls-option-label">Window:</span>
        <div className="map-controls-window-sizes">
          {WINDOW_SIZES.map((w) => (
            <button
              key={w}
              className={`map-controls-window-btn ${w === windowSize ? 'map-controls-window-btn--active' : ''}`}
              onClick={() => onWindowSizeChange(w)}
              aria-label={`${w} year window`}
              title={`Show ${w} year${w > 1 ? 's' : ''} at a time`}
            >
              {w}y
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
