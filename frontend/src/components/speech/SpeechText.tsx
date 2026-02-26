import { useState, useMemo, useCallback, useEffect, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Tooltip } from '@/components/ui/Tooltip';
import type { SpeechExtraction } from '@/types/data';

interface SpeechTextProps {
  rawText: string;
  extraction: SpeechExtraction | null;
  /** Currently selected entity (shared with sidebar) */
  selectedEntity?: string | null;
  /** Called when entity selection changes */
  onEntitySelect?: (entityName: string | null) => void;
  /** Called when the user wants to navigate to an entity in The Web view */
  onEntityNavigate?: (entityName: string) => void;
}

type LayerKey = 'themes' | 'entities' | 'keyPassages';

interface LayerConfig {
  key: LayerKey;
  label: string;
  dotColor: string;
}

const LAYERS: LayerConfig[] = [
  { key: 'themes', label: 'Rhetorical Arc', dotColor: 'var(--color-theme-2)' },
  { key: 'keyPassages', label: 'Key Passages', dotColor: 'var(--color-accent)' },
  { key: 'entities', label: 'Entities', dotColor: 'var(--color-theme-1)' },
];

/** Split raw text into paragraphs, keeping non-empty ones. */
function splitParagraphs(text: string): string[] {
  return text.split(/\n+/).filter((p) => p.trim().length > 0);
}

/**
 * Returns the rhetorical arc section index for a paragraph based on its
 * position relative to the total number of paragraphs.
 */
function getParagraphSectionIndex(
  paragraphIndex: number,
  totalParagraphs: number,
  arcLength: number,
): number {
  return Math.min(
    Math.floor((paragraphIndex / totalParagraphs) * arcLength),
    arcLength - 1,
  );
}

/** Map a section index to a theme color number (1-based, cycling through 20). */
function sectionColorIndex(sectionIndex: number): number {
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

/** Entity type → CSS color variable mapping (matches sidebar). */
const ENTITY_TYPE_COLORS: Record<string, string> = {
  person: 'var(--color-theme-3)',
  nation: 'var(--color-theme-1)',
  institution: 'var(--color-theme-6)',
  legislation: 'var(--color-theme-5)',
  concept: 'var(--color-theme-8)',
  region: 'var(--color-theme-4)',
};

/**
 * Highlights entity names within text by wrapping them in styled spans.
 * Only matches whole-word entity names (case-insensitive).
 * When `selectedEntity` matches, all occurrences get the active class.
 */
function highlightEntities(
  text: string,
  extraction: SpeechExtraction | null,
  selectedEntity: string | null,
  onEntitySelect: (entityName: string, e: React.MouseEvent) => void,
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
      const isActive = selectedEntity?.toLowerCase() === entity.name.toLowerCase();
      return (
        <span
          key={i}
          className={`speech-entity speech-entity--${entity.type}${isActive ? ' speech-entity--active' : ''}`}
          role="button"
          tabIndex={0}
          onClick={(e) => onEntitySelect(entity.name, e)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onEntitySelect(entity.name, e as unknown as React.MouseEvent);
            }
          }}
        >
          {part}
        </span>
      );
    }
    return part;
  });
}

export function SpeechText({
  rawText,
  extraction,
  selectedEntity = null,
  onEntitySelect,
  onEntityNavigate,
}: SpeechTextProps) {
  const [activeLayers, setActiveLayers] = useState<Set<LayerKey>>(new Set());
  const [tooltipState, setTooltipState] = useState<{
    visible: boolean;
    x: number;
    y: number;
    content: ReactNode;
  }>({ visible: false, x: 0, y: 0, content: null });

  // Popover tracks which entity was clicked in-text (only shows for text clicks)
  const [popoverForEntity, setPopoverForEntity] = useState<string | null>(null);
  const [popoverPos, setPopoverPos] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  // Show popover only when it was opened from a text click and matches the current selection
  const showPopover =
    popoverForEntity !== null &&
    selectedEntity?.toLowerCase() === popoverForEntity.toLowerCase();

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

  // Entity click in text → show popover + highlight all occurrences
  const handleEntitySelect = useCallback(
    (entityName: string, e: React.MouseEvent) => {
      const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
      setPopoverPos({ x: rect.left + rect.width / 2, y: rect.top });

      if (selectedEntity?.toLowerCase() === entityName.toLowerCase()) {
        // Toggle off
        setPopoverForEntity(null);
        onEntitySelect?.(null);
      } else {
        setPopoverForEntity(entityName);
        onEntitySelect?.(entityName);
      }
    },
    [selectedEntity, onEntitySelect],
  );

  // Dismiss on Escape
  useEffect(() => {
    if (!selectedEntity) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setPopoverForEntity(null);
        onEntitySelect?.(null);
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [selectedEntity, onEntitySelect]);

  // Dismiss on click outside
  useEffect(() => {
    if (!selectedEntity) return;
    const onClick = (e: MouseEvent) => {
      const t = e.target as HTMLElement;
      if (
        !t.closest('.speech-entity-popover') &&
        !t.closest('.speech-entity') &&
        !t.closest('.speech-sidebar-entity')
      ) {
        setPopoverForEntity(null);
        onEntitySelect?.(null);
      }
    };
    const raf = requestAnimationFrame(() => {
      document.addEventListener('mousedown', onClick);
    });
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener('mousedown', onClick);
    };
  }, [selectedEntity, onEntitySelect]);

  // Resolve full entity data for the popover
  const selectedEntityData = useMemo(() => {
    if (!selectedEntity || !extraction) return null;
    return (
      extraction.entities.find(
        (e) => e.name.toLowerCase() === selectedEntity.toLowerCase(),
      ) ?? null
    );
  }, [selectedEntity, extraction]);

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
          const arc = extraction?.rhetoricalArc ?? [];
          const sectionIdx = arc.length > 0
            ? getParagraphSectionIndex(i, paragraphs.length, arc.length)
            : 0;
          const prevSectionIdx = i > 0 && arc.length > 0
            ? getParagraphSectionIndex(i - 1, paragraphs.length, arc.length)
            : -1;
          const colorIdx = sectionColorIndex(sectionIdx);

          const passage = activeLayers.has('keyPassages')
            ? findKeyPassageOverlap(offsets.start, offsets.end, extraction)
            : null;
          const showTheme = activeLayers.has('themes');
          const showEntities = activeLayers.has('entities') || selectedEntity !== null;

          const themeColor = `var(--color-theme-${colorIdx})`;
          const themeDim = `var(--color-theme-${colorIdx}-dim)`;

          // Show a section label at the first paragraph of each new arc section
          const isNewSection = showTheme && arc.length > 0 && sectionIdx !== prevSectionIdx;
          const sectionName = isNewSection ? arc[sectionIdx].section : null;

          const content = showEntities
            ? highlightEntities(paragraph, extraction, selectedEntity, handleEntitySelect)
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
            <div key={i} data-section-index={sectionIdx}>
              {sectionName && (
                <div
                  className="speech-section-label"
                  style={{ color: themeColor }}
                >
                  {sectionName}
                </div>
              )}
              <p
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
            </div>
          );
        })}
      </div>

      <Tooltip
        content={tooltipState.content}
        x={tooltipState.x}
        y={tooltipState.y}
        visible={tooltipState.visible}
      />

      {/* Entity popover (only for text clicks) */}
      {showPopover &&
        selectedEntityData &&
        createPortal(
          <div
            className="speech-entity-popover"
            style={{ left: popoverPos.x, top: popoverPos.y }}
          >
            <div className="speech-entity-popover-content">
              <div className="speech-entity-popover-header">
                <span className="speech-entity-popover-name">
                  {selectedEntityData.name}
                </span>
                <span
                  className="speech-entity-popover-type"
                  style={{
                    backgroundColor: `color-mix(in srgb, ${ENTITY_TYPE_COLORS[selectedEntityData.type] ?? 'var(--color-text-tertiary)'} 20%, transparent)`,
                    color: ENTITY_TYPE_COLORS[selectedEntityData.type] ?? 'var(--color-text-tertiary)',
                  }}
                >
                  {selectedEntityData.type}
                </span>
              </div>
              <div className="speech-entity-popover-stats">
                {selectedEntityData.mentions} mention
                {selectedEntityData.mentions !== 1 ? 's' : ''} in this speech
              </div>
              {selectedEntityData.referredAs &&
                selectedEntityData.referredAs.length > 0 && (
                  <div className="speech-entity-popover-refs">
                    {selectedEntityData.referredAs.map((ref) => (
                      <span
                        key={ref.form}
                        className="speech-entity-popover-ref"
                      >
                        &ldquo;{ref.form}&rdquo;{' '}
                        <span className="speech-entity-popover-ref-count">
                          &times;{ref.count}
                        </span>
                      </span>
                    ))}
                  </div>
                )}
              {onEntityNavigate && (
                <button
                  className="speech-entity-popover-action"
                  onClick={() => onEntityNavigate(selectedEntityData.name)}
                >
                  View in The Web &rarr;
                </button>
              )}
            </div>
          </div>,
          document.body,
        )}
    </section>
  );
}
