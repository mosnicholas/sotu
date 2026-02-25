import './ThemeTag.css';

interface ThemeTagProps {
  /** Theme display name */
  name: string;
  /** Index (1-20) mapping to --color-theme-N */
  themeIndex: number;
  /** Optional relevance score displayed as a percentage (0–1) */
  score?: number;
}

export function ThemeTag({ name, themeIndex, score }: ThemeTagProps) {
  const colorVar = `var(--color-theme-${themeIndex})`;
  const dimVar = `var(--color-theme-${themeIndex}-dim)`;

  return (
    <span
      className="theme-tag"
      style={{ backgroundColor: dimVar, borderColor: colorVar }}
    >
      <span
        className="theme-tag-dot"
        style={{ backgroundColor: colorVar }}
        aria-hidden="true"
      />
      <span className="theme-tag-name">{name}</span>
      {score != null && (
        <span className="theme-tag-score">
          {Math.round(score * 100)}%
        </span>
      )}
    </span>
  );
}
