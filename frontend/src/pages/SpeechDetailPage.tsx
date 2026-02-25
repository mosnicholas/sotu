import { useParams, useNavigate } from 'react-router';
import { useState, useEffect, useMemo, useCallback } from 'react';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { SpeechHeader } from '@/components/speech/SpeechHeader';
import { SpeechText } from '@/components/speech/SpeechText';
import { SpeechSidebar } from '@/components/speech/SpeechSidebar';
import {
  loadSpeechMetadata,
  loadSpeechExtraction,
  loadSpeechRawText,
  loadThemeTaxonomy,
  loadSpeechThemeMatrix,
} from '@/lib/data-loader';
import type {
  SpeechMetadata,
  SpeechExtraction,
  ThemeTaxonomy,
  SpeechThemeMatrix,
} from '@/types/data';
import '@/components/speech/SpeechDetail.css';

interface SpeechData {
  metadata: SpeechMetadata;
  allMetadata: SpeechMetadata[];
  extraction: SpeechExtraction | null;
  rawText: string;
  taxonomy: ThemeTaxonomy | null;
  themeMatrix: SpeechThemeMatrix | null;
}

function SpeechDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [data, setData] = useState<SpeechData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;

    let cancelled = false;
    setLoading(true);
    setError(null);

    async function load() {
      try {
        // Load metadata (always available) in parallel with taxonomy
        const [allMetadata, taxonomy] = await Promise.all([
          loadSpeechMetadata(),
          loadThemeTaxonomy().catch(() => null),
        ]);

        const meta = allMetadata.find((m) => m.id === id);
        if (!meta) {
          if (!cancelled) {
            setError(`Speech "${id}" not found.`);
            setLoading(false);
          }
          return;
        }

        // Load extraction, raw text, and theme matrix in parallel.
        // Each may fail gracefully without breaking the page.
        const [extraction, rawText, themeMatrix] = await Promise.all([
          loadSpeechExtraction(id!).catch(() => null),
          loadSpeechRawText(id!).catch(() => ''),
          loadSpeechThemeMatrix().catch(() => null),
        ]);

        if (!cancelled) {
          // Sort allMetadata chronologically for prev/next navigation
          const sortedMetadata = [...allMetadata].sort((a, b) => {
            if (a.year !== b.year) return a.year - b.year;
            return a.date.localeCompare(b.date);
          });

          setData({
            metadata: meta,
            allMetadata: sortedMetadata,
            extraction,
            rawText,
            taxonomy,
            themeMatrix,
          });
          setLoading(false);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Failed to load speech data.');
          setLoading(false);
        }
      }
    }

    void load();

    return () => {
      cancelled = true;
    };
  }, [id]);

  // Compute prev/next speech IDs from the sorted metadata list
  const { prevId, nextId } = useMemo(() => {
    if (!data?.allMetadata || !id) return { prevId: null, nextId: null };
    const idx = data.allMetadata.findIndex((m) => m.id === id);
    return {
      prevId: idx > 0 ? data.allMetadata[idx - 1].id : null,
      nextId: idx < data.allMetadata.length - 1 ? data.allMetadata[idx + 1].id : null,
    };
  }, [data?.allMetadata, id]);

  // Scroll to top when navigating between speeches
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [id]);

  // Cross-view navigation handlers
  const handleEntityClick = useCallback(
    (entityName: string) => {
      // Normalize entity name to an ID for the web graph
      const entityId = entityName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');
      navigate(`/web?highlight=${encodeURIComponent(entityId)}`);
    },
    [navigate],
  );

  const handleThemeClick = useCallback(
    (themeId: string) => {
      navigate(`/river?theme=${encodeURIComponent(themeId)}`);
    },
    [navigate],
  );

  if (loading) {
    return (
      <div className="speech-detail speech-detail--loading">
        <LoadingSpinner size={48} />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="speech-detail speech-detail--error">
        <p>{error ?? 'Speech not found.'}</p>
      </div>
    );
  }

  const { metadata, extraction, rawText, taxonomy, themeMatrix } = data;

  return (
    <div className="speech-detail">
      <SpeechHeader
        metadata={metadata}
        extraction={extraction}
        taxonomy={taxonomy}
        prevSpeechId={prevId}
        nextSpeechId={nextId}
      />

      {/* AI Summary */}
      {extraction?.summary && (
        <section className="speech-summary">
          <h2 className="speech-summary-label">AI Summary</h2>
          <p className="speech-summary-text">{extraction.summary}</p>
          {extraction.topics.length > 0 && (
            <div className="speech-summary-topics">
              {extraction.topics.slice(0, 6).map((topic, i) => {
                // Try to match to a taxonomy theme for navigation
                const matchedTheme = taxonomy?.themes.find((t) =>
                  topic.name.toLowerCase().includes(t.name.toLowerCase().split(' ')[0].toLowerCase()),
                );
                return (
                  <span
                    key={topic.name}
                    className="theme-tag theme-tag--clickable"
                    style={{
                      backgroundColor: `var(--color-theme-${(i % 20) + 1}-dim)`,
                      borderColor: `var(--color-theme-${(i % 20) + 1})`,
                      cursor: matchedTheme ? 'pointer' : undefined,
                    }}
                    role={matchedTheme ? 'button' : undefined}
                    tabIndex={matchedTheme ? 0 : undefined}
                    onClick={matchedTheme ? () => handleThemeClick(matchedTheme.id) : undefined}
                    onKeyDown={matchedTheme ? (e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleThemeClick(matchedTheme.id);
                      }
                    } : undefined}
                    title={matchedTheme ? `View "${matchedTheme.name}" in The River` : undefined}
                  >
                    <span
                      className="theme-tag-dot"
                      style={{ backgroundColor: `var(--color-theme-${(i % 20) + 1})` }}
                      aria-hidden="true"
                    />
                    <span className="theme-tag-name">{topic.name}</span>
                    <span className="theme-tag-score">
                      {Math.round(topic.relevance * 100)}%
                    </span>
                  </span>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* Analysis Essay */}
      {extraction?.analysis && (
        <section className="speech-analysis">
          <h2 className="speech-analysis-label">Analysis</h2>
          <div className="speech-analysis-text">
            {extraction.analysis.split('\n\n').map((paragraph, i) => (
              <p key={i}>{paragraph}</p>
            ))}
          </div>
        </section>
      )}

      {/* Full Speech Text with Toggleable Annotation Layers */}
      {rawText && (
        <SpeechText
          rawText={rawText}
          extraction={extraction}
          onEntityClick={handleEntityClick}
        />
      )}

      {/* Contextual Sidebar */}
      <SpeechSidebar
        extraction={extraction}
        taxonomy={taxonomy}
        themeMatrix={themeMatrix}
        speechId={id ?? ''}
        rawText={rawText}
        onEntityClick={handleEntityClick}
        onThemeClick={handleThemeClick}
      />
    </div>
  );
}

export default SpeechDetailPage;
