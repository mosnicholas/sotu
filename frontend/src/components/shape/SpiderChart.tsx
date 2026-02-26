import { useRef, useEffect, useMemo } from 'react';
import * as d3 from 'd3';
import type { ThemeNode } from '@/types/data';
import './SpiderChart.css';

// -- Theme color palette matching tokens.css ----------------------------------

const THEME_COLORS = [
  '#2ec4b6', '#d4a84b', '#9b72cf', '#5db87e', '#e07a5f',
  '#7eb8da', '#c9b44a', '#c468cc', '#45b5aa', '#e8985e',
  '#7a8fe0', '#8bc464', '#cf7ea3', '#60c1d4', '#b5a25c',
  '#a88ad4', '#6abf97', '#d98a6a', '#8898b0', '#c4c25a',
  '#2ec4b6', '#d4a84b', // wrap for 21+ themes
];

const MORPH_DURATION = 400;
const GRID_FRACTIONS = [0.2, 0.4, 0.6, 0.8, 1.0];

// -- Types --------------------------------------------------------------------

interface SpiderChartProps {
  /** Top-level themes used as axes */
  themes: ThemeNode[];
  /** Current speech scores: themeId -> score (0-1) */
  currentScores: Record<string, number>;
  /** Ghost (trailing) speech scores, or null */
  ghostScores: Record<string, number> | null;
  /** If set, use this as the fixed scale max instead of auto-scaling per speech */
  fixedMaxDomain?: number;
  /** Width in pixels */
  width: number;
  /** Height in pixels */
  height: number;
}

// -- Helpers ------------------------------------------------------------------

/** Short label: keep meaningful words within character budget */
function shortLabel(name: string): string {
  const cleaned = name
    .replace(/,.*$/, '')
    .replace(/ and .*$/, '')
    .replace(/ & .*$/, '');
  const words = cleaned.split(' ');
  // Allow up to 20 characters, minimum 2 words
  if (cleaned.length <= 20) return cleaned;
  if (words.length <= 2) return cleaned;
  // Take as many words as fit under 20 chars
  let result = words[0];
  for (let i = 1; i < words.length; i++) {
    const next = result + ' ' + words[i];
    if (next.length > 20 && i >= 2) break;
    result = next;
  }
  return result;
}

/** Convert scores to a polygon points string */
function toPointsString(
  themes: ThemeNode[],
  scores: Record<string, number>,
  angleSlice: number,
  rScale: d3.ScaleLinear<number, number>,
): string {
  return themes
    .map((theme, i) => {
      const angle = angleSlice * i - Math.PI / 2;
      const val = Math.max(0, scores[theme.id] ?? 0);
      const r = rScale(val);
      return `${r * Math.cos(angle)},${r * Math.sin(angle)}`;
    })
    .join(' ');
}

/** Build a ring polygon points string at a given radius */
function ringPointsString(n: number, angleSlice: number, r: number): string {
  const points: string[] = [];
  for (let i = 0; i < n; i++) {
    const angle = angleSlice * i - Math.PI / 2;
    points.push(`${r * Math.cos(angle)},${r * Math.sin(angle)}`);
  }
  return points.join(' ');
}

// -- Component ----------------------------------------------------------------

export function SpiderChart({
  themes,
  currentScores,
  ghostScores,
  fixedMaxDomain,
  width,
  height,
}: SpiderChartProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const initializedRef = useRef(false);

  // When fixedMaxDomain is set, use it for a stable scale across all speeches.
  // Otherwise auto-scale per speech so the chart fills the space.
  const maxDomain = useMemo(() => {
    if (fixedMaxDomain !== undefined) return fixedMaxDomain;
    const vals = themes.map((t) => currentScores[t.id] ?? 0);
    const ghostVals = ghostScores
      ? themes.map((t) => ghostScores[t.id] ?? 0)
      : [];
    const max = Math.max(...vals, ...ghostVals, 0.05);
    // Round up to nearest 0.05 for clean grid labels
    return Math.ceil(max * 20) / 20;
  }, [themes, currentScores, ghostScores, fixedMaxDomain]);

  // Draw structural elements (axes, labels, placeholders) — only when themes or
  // dimensions change. Does NOT depend on maxDomain.
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg || themes.length === 0) return;

    const sel = d3.select(svg);
    sel.selectAll('*').remove();
    initializedRef.current = false;

    const n = themes.length;
    const margin = Math.min(width, height) * 0.18;
    const cx = width / 2;
    const cy = height / 2;
    const radius = Math.min(width, height) / 2 - margin;
    const angleSlice = (2 * Math.PI) / n;

    const g = sel.append('g').attr('transform', `translate(${cx},${cy})`);

    // --- Grid rings (placeholders — positioned by animation effect) ---
    for (let gi = 0; gi < GRID_FRACTIONS.length; gi++) {
      g.append('polygon')
        .attr('class', 'spider-grid-ring')
        .attr('data-role', 'grid-ring')
        .attr('data-idx', gi)
        .attr('points', ringPointsString(n, angleSlice, 0));
    }

    // --- Grid labels on first axis (placeholders) ---
    for (let gi = 0; gi < GRID_FRACTIONS.length; gi++) {
      g.append('text')
        .attr('class', 'spider-grid-label')
        .attr('data-role', 'grid-label')
        .attr('data-idx', gi)
        .attr('x', 4)
        .attr('y', 0);
    }

    // --- Axis lines ---
    for (let i = 0; i < n; i++) {
      const angle = angleSlice * i - Math.PI / 2;
      g.append('line')
        .attr('class', 'spider-axis-line')
        .attr('x1', 0)
        .attr('y1', 0)
        .attr('x2', radius * Math.cos(angle))
        .attr('y2', radius * Math.sin(angle));
    }

    // --- Axis labels ---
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
        .attr('class', 'spider-axis-label')
        .attr('x', x)
        .attr('y', y)
        .attr('text-anchor', anchor)
        .attr('dy', dy)
        .attr('fill', THEME_COLORS[i % THEME_COLORS.length])
        .text(shortLabel(themes[i].name));
    }

    // --- Data shape placeholders ---

    // Ghost shape (behind current)
    g.append('polygon')
      .attr('class', 'spider-shape-ghost')
      .attr('data-role', 'ghost')
      .attr('points', ringPointsString(n, angleSlice, 0))
      .style('opacity', 0);

    // Current shape
    g.append('polygon')
      .attr('class', 'spider-shape-current')
      .attr('data-role', 'current')
      .attr('points', ringPointsString(n, angleSlice, 0));

    // Vertex dots
    for (let i = 0; i < n; i++) {
      g.append('circle')
        .attr('class', 'spider-dot')
        .attr('data-role', 'dot')
        .attr('data-idx', i)
        .attr('cx', 0)
        .attr('cy', 0)
        .attr('r', 3.5)
        .attr('fill', THEME_COLORS[i % THEME_COLORS.length]);
    }

    initializedRef.current = true;
  }, [themes, width, height]);

  // Animate ALL scale-dependent elements: grid rings, grid labels, data shapes,
  // and dots. This runs when scores OR maxDomain change — no SVG teardown.
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg || themes.length === 0 || !initializedRef.current) return;

    const sel = d3.select(svg);
    const n = themes.length;
    const margin = Math.min(width, height) * 0.18;
    const radius = Math.min(width, height) / 2 - margin;
    const angleSlice = (2 * Math.PI) / n;
    const rScale = d3.scaleLinear().domain([0, maxDomain]).range([0, radius]);

    // --- Transition grid rings ---
    for (let gi = 0; gi < GRID_FRACTIONS.length; gi++) {
      const level = maxDomain * GRID_FRACTIONS[gi];
      const r = rScale(level);
      sel.select(`[data-role="grid-ring"][data-idx="${gi}"]`)
        .transition()
        .duration(MORPH_DURATION)
        .ease(d3.easeCubicInOut)
        .attr('points', ringPointsString(n, angleSlice, r));
    }

    // --- Transition grid labels ---
    for (let gi = 0; gi < GRID_FRACTIONS.length; gi++) {
      const level = maxDomain * GRID_FRACTIONS[gi];
      const r = rScale(level);
      sel.select(`[data-role="grid-label"][data-idx="${gi}"]`)
        .transition()
        .duration(MORPH_DURATION)
        .ease(d3.easeCubicInOut)
        .attr('y', -r - 2)
        .text(level.toFixed(2));
    }

    // --- Transition current shape ---
    const currentPointsStr = toPointsString(themes, currentScores, angleSlice, rScale);
    sel.select('[data-role="current"]')
      .transition()
      .duration(MORPH_DURATION)
      .ease(d3.easeCubicInOut)
      .attr('points', currentPointsStr);

    // --- Transition ghost shape ---
    if (ghostScores) {
      const ghostPointsStr = toPointsString(themes, ghostScores, angleSlice, rScale);
      sel.select('[data-role="ghost"]')
        .transition()
        .duration(MORPH_DURATION)
        .ease(d3.easeCubicInOut)
        .attr('points', ghostPointsStr)
        .style('opacity', 1);
    } else {
      sel.select('[data-role="ghost"]')
        .transition()
        .duration(MORPH_DURATION / 2)
        .style('opacity', 0);
    }

    // --- Transition vertex dots ---
    for (let i = 0; i < n; i++) {
      const angle = angleSlice * i - Math.PI / 2;
      const val = Math.max(0, currentScores[themes[i].id] ?? 0);
      const r = rScale(val);
      const px = r * Math.cos(angle);
      const py = r * Math.sin(angle);

      sel.select(`[data-role="dot"][data-idx="${i}"]`)
        .transition()
        .duration(MORPH_DURATION)
        .ease(d3.easeCubicInOut)
        .attr('cx', px)
        .attr('cy', py);
    }
  }, [themes, currentScores, ghostScores, width, height, maxDomain]);

  if (themes.length === 0) {
    return <div className="spider-empty">No theme data available</div>;
  }

  return (
    <div className="spider-chart">
      <svg
        ref={svgRef}
        viewBox={`0 0 ${width} ${height}`}
        preserveAspectRatio="xMidYMid meet"
      />
    </div>
  );
}
