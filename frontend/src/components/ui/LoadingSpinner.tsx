import './LoadingSpinner.css';

interface LoadingSpinnerProps {
  /** Optional size override in pixels (default: 32) */
  size?: number;
}

export function LoadingSpinner({ size = 32 }: LoadingSpinnerProps) {
  return (
    <div
      className="loading-spinner"
      role="status"
      aria-label="Loading"
      style={
        {
          '--spinner-size': `${size}px`,
        } as React.CSSProperties
      }
    >
      <svg
        className="loading-spinner-ring"
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <circle
          className="loading-spinner-track"
          cx="16"
          cy="16"
          r="14"
          strokeWidth="3"
        />
        <circle
          className="loading-spinner-arc"
          cx="16"
          cy="16"
          r="14"
          strokeWidth="3"
          strokeLinecap="round"
          strokeDasharray="60 28"
        />
      </svg>
      <span className="visually-hidden">Loading...</span>
    </div>
  );
}
