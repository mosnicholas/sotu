import { useState, useCallback, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { Tooltip } from '@/components/ui/Tooltip';
import type {
  SpeechExtraction,
  ThemeTaxonomy,
  SpeechThemeMatrix,
} from '@/types/data';

interface SpeechSidebarProps {
  extraction: SpeechExtraction | null;
  taxonomy: ThemeTaxonomy | null;
  themeMatrix: SpeechThemeMatrix | null;
  speechId: string;
  /** Currently selected entity (shared with SpeechText) */
  selectedEntity?: string | null;
  /** Called when entity selection changes */
  onEntitySelect?: (entityName: string | null) => void;
  /** Called to navigate to an entity in The Web view */
  onEntityNavigate?: (entityName: string) => void;
  onThemeClick?: (themeId: string) => void;
}

/** Entity type to color mapping. */
const ENTITY_TYPE_COLORS: Record<string, string> = {
  person: 'var(--color-theme-3)',
  nation: 'var(--color-theme-1)',
  institution: 'var(--color-theme-6)',
  legislation: 'var(--color-theme-5)',
  concept: 'var(--color-theme-8)',
  region: 'var(--color-theme-4)',
};

// ---- Spider Graph -------------------------------------------------------

interface SpiderDataPoint {
  label: string;
  value: number; // 0-1
}

function SpiderGraph({ data }: { data: SpiderDataPoint[] }) {
  if (data.length < 3) return null;

  const size = 240;
  const cx = size / 2;
  const cy = size / 2;
  const maxRadius = size / 2 - 30;
  const rings = [0.25, 0.5, 0.75, 1.0];

  const angleStep = (2 * Math.PI) / data.length;
  // Start at the top (-PI/2)
  const startAngle = -Math.PI / 2;

  function polarToCartesian(angle: number, radius: number) {
    return {
      x: cx + radius * Math.cos(angle),
      y: cy + radius * Math.sin(angle),
    };
  }

  const points = data.map((d, i) => {
    const angle = startAngle + i * angleStep;
    const r = d.value * maxRadius;
    return polarToCartesian(angle, r);
  });

  const polygonPoints = points.map((p) => `${p.x},${p.y}`).join(' ');

  return (
    <svg className="speech-spider" viewBox={`0 0 ${size} ${size}`}>
      {/* Concentric rings */}
      {rings.map((ringVal) => {
        const ringPoints = data.map((_, i) => {
          const angle = startAngle + i * angleStep;
          return polarToCartesian(angle, ringVal * maxRadius);
        });
        const d = ringPoints.map((p, i) =>
          `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`
        ).join(' ') + ' Z';
        return <path key={ringVal} className="speech-spider-ring" d={d} />;
      })}

      {/* Axis lines */}
      {data.map((_, i) => {
        const angle = startAngle + i * angleStep;
        const end = polarToCartesian(angle, maxRadius);
        return (
          <line
            key={i}
            className="speech-spider-axis"
            x1={cx}
            y1={cy}
            x2={end.x}
            y2={end.y}
          />
        );
      })}

      {/* Data polygon */}
      <polygon className="speech-spider-polygon" points={polygonPoints} />

      {/* Data dots */}
      {points.map((p, i) => (
        <circle key={i} className="speech-spider-dot" cx={p.x} cy={p.y} />
      ))}

      {/* Labels */}
      {data.map((d, i) => {
        const angle = startAngle + i * angleStep;
        const labelRadius = maxRadius + 18;
        const pos = polarToCartesian(angle, labelRadius);

        // Truncate long labels
        const displayLabel =
          d.label.length > 14 ? d.label.slice(0, 12) + '...' : d.label;

        return (
          <text key={i} className="speech-spider-label" x={pos.x} y={pos.y}>
            <title>{d.label}</title>
            {displayLabel}
          </text>
        );
      })}
    </svg>
  );
}

// ---- Rhetorical Arc Graph -----------------------------------------------

function RhetoricalArc({
  arc,
}: {
  arc: SpeechExtraction['rhetoricalArc'];
}) {
  const [tooltip, setTooltip] = useState<{
    visible: boolean;
    x: number;
    y: number;
    content: React.ReactNode;
  }>({ visible: false, x: 0, y: 0, content: null });

  const handleBarHover = useCallback(
    (e: React.MouseEvent, segment: SpeechExtraction['rhetoricalArc'][number]) => {
      const rect = (e.currentTarget as SVGElement).getBoundingClientRect();
      setTooltip({
        visible: true,
        x: rect.left + rect.width / 2,
        y: rect.top - 4,
        content: (
          <div className="speech-arc-tooltip">
            <div className="speech-arc-tooltip-section">{segment.section}</div>
            <div className="speech-arc-tooltip-details">
              Sentiment: {segment.sentiment >= 0 ? '+' : ''}
              {segment.sentiment.toFixed(2)} &middot; Intensity:{' '}
              {Math.round(segment.intensity * 100)}%
            </div>
          </div>
        ),
      });
    },
    [],
  );

  const handleBarLeave = useCallback(() => {
    setTooltip((prev) => ({ ...prev, visible: false }));
  }, []);

  const handleBarClick = useCallback((_e: React.MouseEvent, sectionIndex: number) => {
    const target = document.querySelector(
      `[data-section-index="${sectionIndex}"]`,
    );
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, []);

  if (!arc.length) return null;

  const width = 280;
  const height = 100;
  const barWidth = Math.min((width - 20) / arc.length - 2, 24);
  const midY = height / 2;

  return (
    <>
      <svg className="speech-arc" viewBox={`0 0 ${width} ${height}`}>
        <line className="speech-arc-zero" x1={10} y1={midY} x2={width - 10} y2={midY} />
        {arc.map((segment, i) => {
          const x = 10 + i * ((width - 20) / arc.length) + 1;
          const barHeight = Math.abs(segment.sentiment) * midY * 0.85;
          const y = segment.sentiment >= 0 ? midY - barHeight : midY;
          const color =
            segment.sentiment >= 0 ? 'var(--color-theme-4)' : 'var(--color-theme-5)';
          const opacity = 0.4 + segment.intensity * 0.6;

          return (
            <rect
              key={i}
              className="speech-arc-bar"
              x={x}
              y={y}
              width={barWidth}
              height={barHeight || 1}
              rx={2}
              fill={color}
              opacity={opacity}
              style={{ cursor: 'pointer' }}
              onMouseEnter={(e) => handleBarHover(e, segment)}
              onMouseLeave={handleBarLeave}
              onClick={(e) => handleBarClick(e, i)}
            />
          );
        })}
      </svg>
      <Tooltip
        content={tooltip.content}
        x={tooltip.x}
        y={tooltip.y}
        visible={tooltip.visible}
      />
    </>
  );
}

// ---- Main Sidebar Component ---------------------------------------------

export function SpeechSidebar({
  extraction,
  taxonomy,
  themeMatrix,
  speechId,
  selectedEntity = null,
  onEntitySelect,
  onEntityNavigate,
  onThemeClick: _onThemeClick,
}: SpeechSidebarProps) {
  // _onThemeClick reserved for future theme label click
  // Build spider graph data from theme matrix or extraction topics
  const spiderData = useMemo((): SpiderDataPoint[] => {
    let raw: SpiderDataPoint[] = [];

    // Try theme matrix first
    if (themeMatrix && themeMatrix[speechId] && taxonomy) {
      const scores = themeMatrix[speechId];
      raw = taxonomy.themes
        .map((theme) => ({
          label: theme.name.split(' ')[0],
          value: scores[theme.id] ?? 0,
        }))
        .filter((d) => d.value > 0.05)
        .sort((a, b) => b.value - a.value)
        .slice(0, 8);
    } else if (extraction?.topics.length) {
      // Fall back to extraction topics
      raw = extraction.topics.slice(0, 8).map((topic) => ({
        label: topic.name.split(' ').slice(0, 2).join(' '),
        value: topic.relevance,
      }));
    }

    if (raw.length === 0) return [];

    // Normalize so the largest value fills ~85% of the chart
    const maxVal = Math.max(...raw.map((d) => d.value));
    if (maxVal > 0) {
      return raw.map((d) => ({ ...d, value: (d.value / maxVal) * 0.85 }));
    }
    return raw;
  }, [themeMatrix, speechId, taxonomy, extraction]);

  // Sort entities by mention count, take top 15
  const topEntities = useMemo(() => {
    if (!extraction?.entities.length) return [];
    return [...extraction.entities]
      .filter((e) => e.mentions > 0)
      .sort((a, b) => b.mentions - a.mentions)
      .slice(0, 15);
  }, [extraction]);

  // Track which entity's referredAs breakdown is expanded
  const [expandedEntity, setExpandedEntity] = useState<string | null>(null);

  if (!extraction) return null;

  return (
    <aside className="speech-sidebar">
      {/* Spider / Radar Graph */}
      {spiderData.length >= 3 && (
        <div className="speech-sidebar-section">
          <h3 className="speech-sidebar-title">Theme Profile</h3>
          <SpiderGraph data={spiderData} />
        </div>
      )}

      {/* Rhetorical Arc */}
      {extraction.rhetoricalArc.length > 0 && (
        <div className="speech-sidebar-section">
          <h3 className="speech-sidebar-title">Rhetorical Arc</h3>
          <RhetoricalArc arc={extraction.rhetoricalArc} />
        </div>
      )}

      {/* Domestic vs International */}
      {extraction.domesticVsInternational && (
        <div className="speech-sidebar-section">
          <h3 className="speech-sidebar-title">Focus Balance</h3>
          <div className="speech-gauge">
            <div className="speech-gauge-bar">
              <div
                className="speech-gauge-fill--domestic"
                style={{
                  width: `${extraction.domesticVsInternational.domestic * 100}%`,
                }}
              />
              <div
                className="speech-gauge-fill--international"
                style={{
                  width: `${extraction.domesticVsInternational.international * 100}%`,
                }}
              />
            </div>
            <div className="speech-gauge-labels">
              <span>
                Domestic {Math.round(extraction.domesticVsInternational.domestic * 100)}%
              </span>
              <span>
                Intl {Math.round(extraction.domesticVsInternational.international * 100)}%
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Key Entities */}
      {topEntities.length > 0 && (
        <div className="speech-sidebar-section">
          <h3 className="speech-sidebar-title">Key Entities</h3>
          <div className="speech-sidebar-entities">
            {topEntities.map((entity) => {
              const hasRefs = entity.referredAs && entity.referredAs.length > 0;
              const isExpanded = expandedEntity === entity.name;
              const isActive =
                selectedEntity?.toLowerCase() === entity.name.toLowerCase();

              const handleClick = onEntitySelect
                ? () => {
                    onEntitySelect(isActive ? null : entity.name);
                  }
                : undefined;

              return (
                <div key={entity.name} className="speech-sidebar-entity-group">
                  <div
                    className={`speech-sidebar-entity ${onEntitySelect ? 'speech-sidebar-entity--clickable' : ''} ${isActive ? 'speech-sidebar-entity--active' : ''}`}
                    role={onEntitySelect ? 'button' : undefined}
                    tabIndex={onEntitySelect ? 0 : undefined}
                    onClick={handleClick}
                    onKeyDown={handleClick ? (e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleClick();
                      }
                    } : undefined}
                    title="Click to highlight in speech"
                  >
                    <span className="speech-sidebar-entity-name">
                      <span
                        className="speech-sidebar-entity-type"
                        style={{
                          backgroundColor:
                            ENTITY_TYPE_COLORS[entity.type] ?? 'var(--color-text-tertiary)',
                        }}
                      />
                      <span className="speech-sidebar-entity-label">{entity.name}</span>
                    </span>
                    <span className="speech-sidebar-entity-counts">
                      <span className="speech-sidebar-entity-count">
                        {entity.mentions}
                      </span>
                      {hasRefs && (
                        <button
                          className={`speech-sidebar-entity-expand ${isExpanded ? 'speech-sidebar-entity-expand--open' : ''}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            setExpandedEntity(isExpanded ? null : entity.name);
                          }}
                          aria-label={isExpanded ? 'Collapse references' : 'Show references'}
                        >
                          &#9662;
                        </button>
                      )}
                    </span>
                  </div>
                  {/* "View in The Web" link, shown when this entity is selected */}
                  {isActive && onEntityNavigate && (
                    <button
                      className="speech-sidebar-entity-web-link"
                      onClick={() => onEntityNavigate(entity.name)}
                    >
                      View in The Web &rarr;
                    </button>
                  )}
                  {hasRefs && isExpanded && (
                    <div className="speech-sidebar-entity-refs">
                      {entity.referredAs!.map((ref) => (
                        <div key={ref.form} className="speech-sidebar-entity-ref">
                          <span className="speech-sidebar-entity-ref-form">
                            &ldquo;{ref.form}&rdquo;
                          </span>
                          <span className="speech-sidebar-entity-ref-count">
                            {ref.count}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Commitments */}
      {extraction.commitments.length > 0 && (
        <div className="speech-sidebar-section">
          <h3 className="speech-sidebar-title">
            Commitments ({extraction.commitments.length})
          </h3>
          <div className="speech-sidebar-list">
            {extraction.commitments.map((item, i) => (
              <div key={i} className="speech-sidebar-list-item">
                {item}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Problems Identified */}
      {extraction.problemsIdentified.length > 0 && (
        <div className="speech-sidebar-section">
          <h3 className="speech-sidebar-title">
            Problems Identified ({extraction.problemsIdentified.length})
          </h3>
          <div className="speech-sidebar-list">
            {extraction.problemsIdentified.map((item, i) => (
              <div key={i} className="speech-sidebar-list-item">
                {item}
              </div>
            ))}
          </div>
        </div>
      )}
    </aside>
  );
}
