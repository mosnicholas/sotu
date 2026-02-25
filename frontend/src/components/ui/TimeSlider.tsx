import { useCallback, useId } from 'react';
import type { ChangeEvent } from 'react';
import './TimeSlider.css';

interface TimeSliderProps {
  /** Minimum year (e.g., 1790) */
  min: number;
  /** Maximum year (e.g., 2025) */
  max: number;
  /** Currently selected year */
  value: number;
  /** Fires when the user changes the year */
  onChange: (year: number) => void;
  /** Optional label displayed above the slider */
  label?: string;
}

export function TimeSlider({ min, max, value, onChange, label }: TimeSliderProps) {
  const id = useId();

  const handleChange = useCallback(
    (e: ChangeEvent<HTMLInputElement>) => {
      onChange(Number(e.target.value));
    },
    [onChange],
  );

  /** Progress fraction for styling the track fill */
  const progress = max > min ? ((value - min) / (max - min)) * 100 : 0;

  return (
    <div className="time-slider">
      {label && (
        <label htmlFor={id} className="time-slider-label">
          {label}
        </label>
      )}

      <div className="time-slider-track-wrapper">
        <input
          id={id}
          type="range"
          className="time-slider-input"
          min={min}
          max={max}
          step={1}
          value={value}
          onChange={handleChange}
          aria-valuemin={min}
          aria-valuemax={max}
          aria-valuenow={value}
          aria-label={label ?? 'Year'}
          style={
            { '--slider-progress': `${progress}%` } as React.CSSProperties
          }
        />
      </div>

      <div className="time-slider-footer">
        <span className="time-slider-bound">{min}</span>
        <span className="time-slider-value">{value}</span>
        <span className="time-slider-bound">{max}</span>
      </div>
    </div>
  );
}
