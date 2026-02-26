import { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import * as d3 from 'd3';
import {
  loadSpeechMetadata,
  loadThemeTaxonomy,
  loadSpeechThemeMatrix,
  loadSpeechExtractions,
} from '@/lib/data-loader';
import type {
  SpeechMetadata,
  ThemeNode,
  SpeechThemeMatrix,
  SpeechExtraction,
} from '@/types/data';
import { ThemeTag } from '@/components/ui/ThemeTag';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import './ComparePage.css';

// -- Constants ----------------------------------------------------------------

const MAX_SELECTIONS = 3;
const CHART_SIZE = 600;

/** Colors for each comparison slot — visually distinct, non-partisan */
const SLOT_COLORS = ['#2ec4b6', '#d4a84b', '#9b72cf'];
const SLOT_FILLS = [
  'rgba(46, 196, 182, 0.12)',
  'rgba(212, 168, 75, 0.12)',
  'rgba(155, 114, 207, 0.12)',
];

// -- Speech Selector ----------------------------------------------------------

interface SpeechSelectorProps {
  speeches: SpeechMetadata[];
  selectedIds: string[];
  slotIndex: number;
  onSelect: (id: string) => void;
  onRemove: (id: string) => void;
}

function SpeechSelector({
  speeches,
  selectedIds,
  slotIndex,
  onSelect,
  onRemove,
}: SpeechSelectorProps) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const currentId = selectedIds[slotIndex] ?? null;
  const currentSpeech = currentId
    ? speeches.find((s) => s.id === currentId) ?? null
    : null;

  const filtered = useMemo(() => {
    if (!query.trim()) return speeches.slice(0, 50);
    const q = query.toLowerCase();
    return speeches.filter(
      (s) =>
        s.president.toLowerCase().includes(q) ||
        s.year.toString().includes(q) ||
        s.title.toLowerCase().includes(q),
    );
  }, [speeches, query]);

  // Close dropdown on outside click
  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  const color = SLOT_COLORS[slotIndex];

  return (
    <div className="compare-selector-slot" ref={containerRef}>
      <label className="compare-selector-label" style={{ color }}>
        Speech {slotIndex + 1}
      </label>

      {currentSpeech ? (
        <div className="compare-selected-badge">
          <span className="compare-selected-dot" style={{ backgroundColor: color }} />
          <span className="compare-selected-info">
            <span className="compare-selected-year">{currentSpeech.year}</span>
            {currentSpeech.president}
          </span>
          <button
            className="compare-selected-remove"
            onClick={() => onRemove(currentSpeech.id)}
            aria-label={`Remove ${currentSpeech.president} ${currentSpeech.year}`}
          >
            &times;
          </button>
        </div>
      ) : (
        <div className="compare-selector-search">
          <input
            className="compare-selector-input"
            type="text"
            placeholder="Search by president, year..."
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setOpen(true);
            }}
            onFocus={() => setOpen(true)}
          />
          {open && filtered.length > 0 && (
            <div className="compare-selector-dropdown">
              {filtered.map((s) => {
                const alreadySelected = selectedIds.includes(s.id);
                return (
                  <div
                    key={s.id}
                    className={`compare-selector-option ${alreadySelected ? 'compare-selector-option-disabled' : ''}`}
                    onClick={() => {
                      if (!alreadySelected) {
                        onSelect(s.id);
                        setQuery('');
                        setOpen(false);
                      }
                    }}
                  >
                    <span className="compare-selector-option-year">{s.year}</span>
                    {s.president} &mdash; {s.title}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// -- Multi-Overlay Radar Chart ------------------------------------------------

interface OverlayRadarProps {
  themes: ThemeNode[];
  seriesData: { label: string; scores: Record<string, number>; color: string; fill: string }[];
  width: number;
  height: number;
}

/** Short label: first 2-3 meaningful words */
function shortLabel(name: string): string {
  const cleaned = name
    .replace(/,.*$/, '')
    .replace(/ and .*$/, '')
    .replace(/ & .*$/, '');
  const words = cleaned.split(' ');
  return words.length <= 3 ? cleaned : words.slice(0, 3).join(' ');
}

function OverlayRadarChart({ themes, seriesData, width, height }: OverlayRadarProps) {
  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg || themes.length === 0) return;

    const sel = d3.select(svg);
    sel.selectAll('*').remove();

    const n = themes.length;
    const margin = Math.min(width, height) * 0.18;
    const cx = width / 2;
    const cy = height / 2;
    const radius = Math.min(width, height) / 2 - margin;
    const angleSlice = (2 * Math.PI) / n;
    const rScale = d3.scaleLinear().domain([0, 1]).range([0, radius]);
    const gridLevels = [0.2, 0.4, 0.6, 0.8, 1.0];

    const g = sel.append('g').attr('transform', `translate(${cx},${cy})`);

    // Grid rings
    for (const level of gridLevels) {
      const r = rScale(level);
      const points: [number, number][] = [];
      for (let i = 0; i < n; i++) {
        const angle = angleSlice * i - Math.PI / 2;
        points.push([r * Math.cos(angle), r * Math.sin(angle)]);
      }
      g.append('polygon')
        .attr('points', points.map((p) => p.join(',')).join(' '))
        .attr('fill', 'none')
        .attr('stroke', 'var(--color-border-subtle)')
        .attr('stroke-width', 0.5)
        .attr('opacity', 0.25);
    }

    // Axis lines
    for (let i = 0; i < n; i++) {
      const angle = angleSlice * i - Math.PI / 2;
      g.append('line')
        .attr('x1', 0)
        .attr('y1', 0)
        .attr('x2', radius * Math.cos(angle))
        .attr('y2', radius * Math.sin(angle))
        .attr('stroke', 'var(--color-border-subtle)')
        .attr('stroke-width', 1)
        .attr('opacity', 0.4);
    }

    // Axis labels
    for (let i = 0; i < n; i++) {
      const angle = angleSlice * i - Math.PI / 2;
      const labelR = radius + 16;
      const x = labelR * Math.cos(angle);
      const y = labelR * Math.sin(angle);

      let anchor: string = 'middle';
      if (Math.cos(angle) > 0.1) anchor = 'start';
      else if (Math.cos(angle) < -0.1) anchor = 'end';

      let dy = '0.35em';
      if (Math.sin(angle) < -0.5) dy = '0em';
      else if (Math.sin(angle) > 0.5) dy = '0.7em';

      g.append('text')
        .attr('x', x)
        .attr('y', y)
        .attr('text-anchor', anchor)
        .attr('dy', dy)
        .attr('font-family', 'var(--font-primary)')
        .attr('font-size', 'var(--text-xs)')
        .attr('font-weight', 'var(--font-weight-medium)')
        .attr('fill', 'var(--color-text-secondary)')
        .text(shortLabel(themes[i].name));
    }

    // Normalize scores so the highest value across all series reaches the outer ring
    const allScores = seriesData.flatMap((s) =>
      themes.map((t) => s.scores[t.id] ?? 0),
    );
    const globalMax = Math.max(...allScores) || 1;

    function normalizedRadius(score: number, axisIndex: number): [number, number] {
      const angle = angleSlice * axisIndex - Math.PI / 2;
      const r = rScale(Math.min(1, score / globalMax));
      return [r * Math.cos(angle), r * Math.sin(angle)];
    }

    // Data polygons for each series
    for (const series of seriesData) {
      const vertices = themes.map((theme, i) =>
        normalizedRadius(series.scores[theme.id] ?? 0, i),
      );

      // Filled shape
      g.append('polygon')
        .attr('points', vertices.map((p) => p.join(',')).join(' '))
        .attr('fill', series.fill)
        .attr('stroke', series.color)
        .attr('stroke-width', 2)
        .attr('stroke-linejoin', 'round');

      // Vertex dots
      for (const [x, y] of vertices) {
        g.append('circle')
          .attr('cx', x)
          .attr('cy', y)
          .attr('r', 3)
          .attr('fill', series.color)
          .attr('stroke', 'var(--color-bg-primary)')
          .attr('stroke-width', 1);
      }
    }
  }, [themes, seriesData, width, height]);

  if (themes.length === 0) {
    return <div className="spider-empty">No theme data available</div>;
  }

  return (
    <div className="compare-radar-chart">
      <svg
        ref={svgRef}
        viewBox={`0 0 ${width} ${height}`}
        preserveAspectRatio="xMidYMid meet"
      />
    </div>
  );
}

// -- Timeline Indicator -------------------------------------------------------

interface TimelineProps {
  speeches: SpeechMetadata[];
  selectedSpeeches: SpeechMetadata[];
}

function TimelineIndicator({ speeches, selectedSpeeches }: TimelineProps) {
  if (speeches.length === 0 || selectedSpeeches.length === 0) return null;

  const years = speeches.map((s) => s.year);
  const minYear = Math.min(...years);
  const maxYear = Math.max(...years);
  const range = maxYear - minYear || 1;

  return (
    <div className="compare-timeline">
      <h2>Timeline Position</h2>
      <div className="compare-timeline-track">
        <div className="compare-timeline-line" />
        {selectedSpeeches.map((speech, i) => {
          const pct = ((speech.year - minYear) / range) * 100;
          return (
            <div
              key={speech.id}
              className="compare-timeline-marker"
              style={{ left: `${pct}%` }}
            >
              <div
                className="compare-timeline-dot"
                style={{ backgroundColor: SLOT_COLORS[i] }}
              />
              <span className="compare-timeline-year">{speech.year}</span>
            </div>
          );
        })}
      </div>
      <div className="compare-timeline-labels">
        <span>{minYear}</span>
        <span>{maxYear}</span>
      </div>
    </div>
  );
}

// -- Summary Comparison -------------------------------------------------------

interface SummaryProps {
  selectedSpeeches: SpeechMetadata[];
  extractions: Record<string, SpeechExtraction>;
  themes: ThemeNode[];
  matrix: SpeechThemeMatrix;
}

function SummaryComparison({ selectedSpeeches, extractions, themes, matrix }: SummaryProps) {
  // Find the themes with the largest score differences across selected speeches
  const scoreDiffs = useMemo(() => {
    if (selectedSpeeches.length < 2 || themes.length === 0) return [];

    const diffs: { themeId: string; themeName: string; scores: number[]; maxDiff: number }[] = [];

    for (const theme of themes) {
      const scores = selectedSpeeches.map((s) => matrix[s.id]?.[theme.id] ?? 0);
      const maxDiff = Math.max(...scores) - Math.min(...scores);
      diffs.push({ themeId: theme.id, themeName: theme.name, scores, maxDiff });
    }

    return diffs.sort((a, b) => b.maxDiff - a.maxDiff).slice(0, 6);
  }, [selectedSpeeches, themes, matrix]);

  return (
    <div className="compare-summary-panel">
      <h2>Comparison Summary</h2>

      {/* Domestic vs International Focus */}
      <div className="compare-section">
        <h3>Focus: Domestic vs International</h3>
        {selectedSpeeches.map((speech, i) => {
          const ext = extractions[speech.id];
          const domestic = ext?.domesticVsInternational?.domestic ?? 0;
          const international = ext?.domesticVsInternational?.international ?? 0;

          return (
            <div key={speech.id} className="compare-focus-row">
              <span className="compare-focus-label" style={{ color: SLOT_COLORS[i] }}>
                {speech.year} {speech.president.split(' ').pop()}
              </span>
              <div className="compare-focus-bar">
                <div
                  className="compare-focus-bar-domestic"
                  style={{
                    width: `${domestic * 100}%`,
                    backgroundColor: SLOT_COLORS[i],
                  }}
                />
                <div
                  className="compare-focus-bar-international"
                  style={{
                    width: `${international * 100}%`,
                    backgroundColor: SLOT_COLORS[i],
                  }}
                />
              </div>
              <span className="compare-focus-value">
                {Math.round(domestic * 100)}%
              </span>
            </div>
          );
        })}
      </div>

      {/* Top Topics per Speech */}
      <div className="compare-section">
        <h3>Top Topics</h3>
        <div className="compare-topics-list">
          {selectedSpeeches.map((speech, i) => {
            const ext = extractions[speech.id];
            const topics = ext?.topics?.slice(0, 4) ?? [];

            return (
              <div key={speech.id} className="compare-topics-speech">
                <p className="compare-topics-speech-label" style={{ color: SLOT_COLORS[i] }}>
                  {speech.year} {speech.president}
                </p>
                <div className="compare-topics-tags">
                  {topics.map((t, ti) => (
                    <ThemeTag
                      key={t.name}
                      name={t.name}
                      themeIndex={(ti % 20) + 1}
                      score={t.relevance}
                    />
                  ))}
                  {topics.length === 0 && (
                    <span className="compare-entity-chip">No topic data</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Key Entities */}
      <div className="compare-section">
        <h3>Key Entities</h3>
        <div className="compare-entities-grid">
          {selectedSpeeches.map((speech, i) => {
            const ext = extractions[speech.id];
            const entities = ext?.entities
              ?.slice()
              .sort((a, b) => b.mentions - a.mentions)
              .slice(0, 6) ?? [];

            return (
              <div key={speech.id} className="compare-entity-row">
                <p className="compare-entity-row-label" style={{ color: SLOT_COLORS[i] }}>
                  {speech.year} {speech.president}
                </p>
                <div className="compare-entity-list">
                  {entities.map((e) => (
                    <span key={e.name} className="compare-entity-chip">
                      {e.name}
                    </span>
                  ))}
                  {entities.length === 0 && (
                    <span className="compare-entity-chip">No entity data</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Biggest Theme Differences */}
      {scoreDiffs.length > 0 && (
        <div className="compare-section">
          <h3>Biggest Differences</h3>
          <div className="compare-differences">
            {scoreDiffs.map((diff) => (
              <div key={diff.themeId} className="compare-diff-item">
                <span className="compare-diff-theme">{shortLabel(diff.themeName)}</span>
                <span className="compare-diff-scores">
                  {diff.scores.map((score, i) => (
                    <span key={i} style={{ color: SLOT_COLORS[i] }}>
                      {Math.round(score * 100)}%
                      {i < diff.scores.length - 1 ? ' / ' : ''}
                    </span>
                  ))}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// -- Main Page Component ------------------------------------------------------

function ComparePage() {
  const [speeches, setSpeeches] = useState<SpeechMetadata[]>([]);
  const [themes, setThemes] = useState<ThemeNode[]>([]);
  const [matrix, setMatrix] = useState<SpeechThemeMatrix>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [extractions, setExtractions] = useState<Record<string, SpeechExtraction>>({});

  // Load core data on mount
  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const [meta, taxonomy, scoreMatrix] = await Promise.all([
          loadSpeechMetadata(),
          loadThemeTaxonomy(),
          loadSpeechThemeMatrix().catch(() => ({} as SpeechThemeMatrix)),
        ]);

        if (cancelled) return;

        const sorted = [...meta].sort((a, b) => {
          if (a.year !== b.year) return a.year - b.year;
          return a.date.localeCompare(b.date);
        });

        setSpeeches(sorted);
        setThemes(taxonomy.themes);
        setMatrix(scoreMatrix);
        setLoading(false);
      } catch (err) {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : 'Failed to load data');
        setLoading(false);
      }
    }

    load();
    return () => { cancelled = true; };
  }, []);

  // Load extractions whenever selection changes
  useEffect(() => {
    if (selectedIds.length === 0) {
      setExtractions({});
      return;
    }

    let cancelled = false;

    async function load() {
      const result = await loadSpeechExtractions(selectedIds);
      if (!cancelled) {
        setExtractions(result);
      }
    }

    load();
    return () => { cancelled = true; };
  }, [selectedIds]);

  const handleSelect = useCallback((id: string) => {
    setSelectedIds((prev) => {
      if (prev.includes(id) || prev.length >= MAX_SELECTIONS) return prev;
      return [...prev, id];
    });
  }, []);

  const handleRemove = useCallback((id: string) => {
    setSelectedIds((prev) => prev.filter((x) => x !== id));
  }, []);

  // Derived data
  const selectedSpeeches = useMemo(
    () => selectedIds.map((id) => speeches.find((s) => s.id === id)).filter(Boolean) as SpeechMetadata[],
    [selectedIds, speeches],
  );

  const seriesData = useMemo(
    () =>
      selectedSpeeches.map((speech, i) => ({
        label: `${speech.year} ${speech.president}`,
        scores: matrix[speech.id] ?? {},
        color: SLOT_COLORS[i],
        fill: SLOT_FILLS[i],
      })),
    [selectedSpeeches, matrix],
  );

  // Render

  if (loading) {
    return (
      <div className="compare-page compare-page--loading">
        <LoadingSpinner size={48} />
        <p>Loading speech data...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="compare-page compare-page--error">
        <p>Failed to load data: {error}</p>
      </div>
    );
  }

  return (
    <div className="compare-page">
      <div className="compare-header">
        <h1>Comparison Workbench</h1>
        <p>Select 2-3 speeches to compare their themes, topics, and focus side by side.</p>
      </div>

      {/* Speech Selectors */}
      <div className="compare-selectors">
        {Array.from({ length: MAX_SELECTIONS }, (_, i) => (
          <SpeechSelector
            key={i}
            speeches={speeches}
            selectedIds={selectedIds}
            slotIndex={i}
            onSelect={handleSelect}
            onRemove={handleRemove}
          />
        ))}
      </div>

      {/* Empty state */}
      {selectedSpeeches.length < 2 && (
        <div className="compare-empty">
          <p>
            {selectedSpeeches.length === 0
              ? 'Select at least two speeches above to begin comparing.'
              : 'Select one more speech to see the comparison.'}
          </p>
        </div>
      )}

      {/* Main comparison content */}
      {selectedSpeeches.length >= 2 && (
        <>
          <div className="compare-content">
            {/* Radar overlay */}
            <div className="compare-radar-panel">
              <h2>Theme Profile Overlay</h2>
              <OverlayRadarChart
                themes={themes}
                seriesData={seriesData}
                width={CHART_SIZE}
                height={CHART_SIZE}
              />
              <div className="compare-radar-legend">
                {seriesData.map((s, i) => (
                  <div key={i} className="compare-radar-legend-item">
                    <span
                      className="compare-radar-legend-swatch"
                      style={{ backgroundColor: s.color }}
                    />
                    {s.label}
                  </div>
                ))}
              </div>
            </div>

            {/* Summary comparison */}
            <SummaryComparison
              selectedSpeeches={selectedSpeeches}
              extractions={extractions}
              themes={themes}
              matrix={matrix}
            />
          </div>

          {/* Timeline */}
          <TimelineIndicator
            speeches={speeches}
            selectedSpeeches={selectedSpeeches}
          />
        </>
      )}
    </div>
  );
}

export default ComparePage;
