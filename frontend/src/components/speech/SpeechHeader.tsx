import { Link } from 'react-router';
import { ThemeTag } from '@/components/ui/ThemeTag';
import type { SpeechMetadata, SpeechExtraction, ThemeTaxonomy } from '@/types/data';

interface SpeechHeaderProps {
  metadata: SpeechMetadata;
  extraction: SpeechExtraction | null;
  taxonomy: ThemeTaxonomy | null;
  prevSpeechId: string | null;
  nextSpeechId: string | null;
}

/** Maps a theme name to its index in the taxonomy (1-based, capped at 20). */
function getThemeIndex(themeName: string, taxonomy: ThemeTaxonomy | null): number {
  if (!taxonomy) return 1;
  const idx = taxonomy.themes.findIndex(
    (t) => themeName.toLowerCase().includes(t.name.toLowerCase().split(' ')[0].toLowerCase()),
  );
  return idx >= 0 ? (idx % 20) + 1 : 1;
}

function formatDate(dateStr: string): string {
  const date = new Date(dateStr + 'T00:00:00');
  return date.toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

function getOrdinalSuffix(n: number): string {
  const s = ['th', 'st', 'nd', 'rd'];
  const v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
}

export function SpeechHeader({
  metadata,
  extraction,
  taxonomy,
  prevSpeechId,
  nextSpeechId,
}: SpeechHeaderProps) {

  return (
    <header className="speech-header">
      <div className="speech-header-nav">
        <Link to="/speeches" className="speech-header-back">
          &larr; All Speeches
        </Link>

        <div className="speech-header-arrows">
          {prevSpeechId ? (
            <Link
              to={`/speech/${prevSpeechId}`}
              className="speech-header-arrow"
              title="Previous speech (Shift+←)"
              aria-label="Previous speech"
            >
              &larr;
              <kbd className="speech-header-arrow-kbd">Shift ←</kbd>
            </Link>
          ) : (
            <button className="speech-header-arrow" disabled aria-label="No previous speech">
              &larr;
            </button>
          )}
          {nextSpeechId ? (
            <Link
              to={`/speech/${nextSpeechId}`}
              className="speech-header-arrow"
              title="Next speech (Shift+→)"
              aria-label="Next speech"
            >
              &rarr;
              <kbd className="speech-header-arrow-kbd">Shift →</kbd>
            </Link>
          ) : (
            <button className="speech-header-arrow" disabled aria-label="No next speech">
              &rarr;
            </button>
          )}
        </div>
      </div>

      <h1 className="speech-header-title">{metadata.president}</h1>
      <p className="speech-header-president">{metadata.title}</p>

      <div className="speech-header-meta">
        <span className="speech-header-meta-item">{formatDate(metadata.date)}</span>
        <span className="speech-header-meta-divider" aria-hidden="true" />
        <span className="speech-header-meta-item">
          {getOrdinalSuffix(metadata.congressNumber)} Congress
        </span>
        <span className="speech-header-meta-divider" aria-hidden="true" />
        <span className="speech-header-delivery">
          {metadata.deliveryFormat === 'spoken' ? 'Spoken' : 'Written'}
        </span>
      </div>

      {extraction?.topics && extraction.topics.length > 0 && (
        <div className="speech-header-topics">
          <span className="speech-header-topics-label">Top Topics</span>
          <div className="speech-header-tags">
            {extraction.topics.slice(0, 6).map((topic) => (
              <ThemeTag
                key={topic.name}
                name={topic.name}
                themeIndex={getThemeIndex(topic.name, taxonomy)}
                score={topic.relevance}
              />
            ))}
          </div>
        </div>
      )}
    </header>
  );
}
