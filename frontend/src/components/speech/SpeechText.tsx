import { useState, useMemo, useCallback, type ReactNode } from 'react';
import { Tooltip } from '@/components/ui/Tooltip';
import type { SpeechExtraction, ExtractedEntity } from '@/types/data';

interface SpeechTextProps {
  rawText: string;
  extraction: SpeechExtraction | null;
  onEntityClick?: (entityName: string) => void;
}

type LayerKey = 'themes' | 'entities' | 'keyPassages';

interface LayerConfig {
  key: LayerKey;
  label: string;
  dotColor: string;
}

const LAYERS: LayerConfig[] = [
  { key: 'themes', label: 'Theme Borders', dotColor: 'var(--color-theme-2)' },
  { key: 'keyPassages', label: 'Key Passages', dotColor: 'var(--color-accent)' },
  { key: 'entities', label: 'Entities', dotColor: 'var(--color-theme-1)' },
];

/** Split raw text into paragraphs, keeping non-empty ones. */
function splitParagraphs(text: string): string[] {
  return text.split(/\n\n+/).filter((p) => p.trim().length > 0);
}

/**
 * Assigns a theme color index to each paragraph based on its position
 * relative to the rhetorical arc sections.
 */
function getParagraphThemeIndex(
  paragraphIndex: number,
  totalParagraphs: number,
  extraction: SpeechExtraction | null,
): number {
  if (!extraction?.rhetoricalArc.length) return 1;
  const arcLength = extraction.rhetoricalArc.length;
  const sectionIndex = Math.min(
    Math.floor((paragraphIndex / totalParagraphs) * arcLength),
    arcLength - 1,
  );
  // Cycle through theme colors based on section position
  return (sectionIndex % 20) + 1;
}

/**
 * Checks whether a paragraph's character range overlaps with any key passage.
 * Returns the matching passage or null.
 */
function findKeyPassageOverlap(
  paragraphStart: number,
  paragraphEnd: number,
  extraction: SpeechExtraction | null,
) {
  if (!extraction) return null;
  for (const passage of extraction.keyPassages) {
    if (passage.startIndex < paragraphEnd && passage.endIndex > paragraphStart) {
      return passage;
    }
  }
  return null;
}

/** Build the tooltip string for a highlighted entity span. */
function getEntityTooltip(
  entity: ExtractedEntity,
  isClickable: boolean,
): string {
  if (isClickable) {
    return `${entity.name} (${entity.type}) — Click to view in The Web`;
  }
  if (entity.referredAs?.length) {
    const forms = entity.referredAs.map((r) => `"${r.form}" ×${r.count}`).join(', ');
    return `${entity.name} (${entity.type}): ${forms}`;
  }
  return `${entity.name} (${entity.type}, ${entity.mentions} mentions)`;
}

/**
 * Highlights entity names within text by wrapping them in styled spans.
 * Only matches whole-word entity names (case-insensitive).
 */
function highlightEntities(
  text: string,
  extraction: SpeechExtraction | null,
  onEntityClick?: (entityName: string) => void,
): ReactNode {
  if (!extraction?.entities.length) return text;

  // Build a sorted list of entity names (longer names first for greedy match)
  const entityNames = extraction.entities
    .map((e) => e.name)
    .filter((name) => name.length > 2)
    .sort((a, b) => b.length - a.length);

  if (entityNames.length === 0) return text;

  // Build a combined regex pattern
  const escaped = entityNames.map((n) =>
    n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'),
  );
  const regex = new RegExp(`(${escaped.join('|')})`, 'gi');

  const parts = text.split(regex);
  if (parts.length <= 1) return text;

  const entityMap = new Map(
    extraction.entities.map((e) => [e.name.toLowerCase(), e]),
  );

  return parts.map((part, i) => {
    const entity = entityMap.get(part.toLowerCase());
    if (entity) {
      return (
        <span
          key={i}
          className={`speech-entity speech-entity--${entity.type}`}
          title={getEntityTooltip(entity, !!onEntityClick)}
          role={onEntityClick ? 'button' : undefined}
          tabIndex={onEntityClick ? 0 : undefined}
          onClick={onEntityClick ? () => onEntityClick(entity.name) : undefined}
          onKeyDown={onEntityClick ? (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onEntityClick(entity.name);
            }
          } : undefined}
        >
          {part}
        </span>
      );
    }
    return part;
  });
}

export function SpeechText({ rawText, extraction, onEntityClick }: SpeechTextProps) {
  const [activeLayers, setActiveLayers] = useState<Set<LayerKey>>(new Set());
  const [tooltipState, setTooltipState] = useState<{
    visible: boolean;
    x: number;
    y: number;
    content: ReactNode;
  }>({ visible: false, x: 0, y: 0, content: null });

  const paragraphs = useMemo(() => splitParagraphs(rawText), [rawText]);

  // Track character offsets for each paragraph
  const paragraphOffsets = useMemo(() => {
    const offsets: Array<{ start: number; end: number }> = [];
    let pos = 0;
    for (const p of paragraphs) {
      const idx = rawText.indexOf(p, pos);
      const start = idx >= 0 ? idx : pos;
      const end = start + p.length;
      offsets.push({ start, end });
      pos = end;
    }
    return offsets;
  }, [paragraphs, rawText]);

  const toggleLayer = useCallback((key: LayerKey) => {
    setActiveLayers((prev) => {
      const next = new Set(prev);
      if (next.has(key)) {
        next.delete(key);
      } else {
        next.add(key);
      }
      return next;
    });
  }, []);

  const handlePassageHover = useCallback(
    (e: React.MouseEvent, significance: string) => {
      setTooltipState({
        visible: true,
        x: e.clientX,
        y: e.clientY - 8,
        content: (
          <div className="speech-passage-tooltip">
            <div className="speech-passage-tooltip-heading">Significance</div>
            {significance}
          </div>
        ),
      });
    },
    [],
  );

  const handlePassageLeave = useCallback(() => {
    setTooltipState((prev) => ({ ...prev, visible: false }));
  }, []);

  return (
    <section className="speech-text-section">
      <div className="speech-text-controls">
        <span className="speech-text-controls-label">Layers</span>
        {LAYERS.map((layer) => (
          <button
            key={layer.key}
            className={`speech-text-toggle ${
              activeLayers.has(layer.key) ? 'speech-text-toggle--active' : ''
            }`}
            onClick={() => toggleLayer(layer.key)}
            aria-pressed={activeLayers.has(layer.key)}
          >
            <span
              className="speech-text-toggle-dot"
              style={{ backgroundColor: layer.dotColor }}
              aria-hidden="true"
            />
            {layer.label}
          </button>
        ))}
      </div>

      <div className="speech-text-body">
        {paragraphs.map((paragraph, i) => {
          const offsets = paragraphOffsets[i];
          const themeIndex = getParagraphThemeIndex(i, paragraphs.length, extraction);
          const passage = activeLayers.has('keyPassages')
            ? findKeyPassageOverlap(offsets.start, offsets.end, extraction)
            : null;
          const showTheme = activeLayers.has('themes');
          const showEntities = activeLayers.has('entities');

          const themeColor = `var(--color-theme-${themeIndex})`;
          const themeDim = `var(--color-theme-${themeIndex}-dim)`;

          const content = showEntities
            ? highlightEntities(paragraph, extraction, onEntityClick)
            : paragraph;

          const inner = passage ? (
            <span
              className="speech-key-passage"
              onMouseEnter={(e) => handlePassageHover(e, passage.significance)}
              onMouseLeave={handlePassageLeave}
            >
              {content}
            </span>
          ) : (
            content
          );

          return (
            <p
              key={i}
              className={`speech-text-paragraph ${
                showTheme ? 'speech-text-paragraph--themed' : ''
              }`}
              style={
                showTheme
                  ? ({
                      borderLeftColor: themeColor,
                      '--paragraph-theme-dim': themeDim,
                    } as React.CSSProperties)
                  : undefined
              }
            >
              {inner}
            </p>
          );
        })}
      </div>

      <Tooltip
        content={tooltipState.content}
        x={tooltipState.x}
        y={tooltipState.y}
        visible={tooltipState.visible}
      />
    </section>
  );
}
