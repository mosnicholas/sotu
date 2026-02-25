import { useRef, useEffect, useCallback, useState, useId } from 'react';
import * as d3 from 'd3';
import type { SpeechMetadata, ThemeNode } from '@/types/data';
import type { SpeechThemeMatrix } from '@/types/data';
import { Tooltip } from '@/components/ui/Tooltip';
import './StreamGraph.css';

// ---- Types ------------------------------------------------------------------

interface StreamGraphProps {
  speeches: SpeechMetadata[];
  themes: ThemeNode[];
  matrix: SpeechThemeMatrix;
  /** Current playhead year (controlled externally) */
  playheadYear: number | null;
  /** Callback when a theme band is clicked at a specific speech */
  onBandClick?: (speechId: string, themeId: string) => void;
}

interface TooltipData {
  themeName: string;
  themeColor: string;
  score: number;
  president: string;
  year: number;
  title: string;
}

// ---- Constants --------------------------------------------------------------

/** Hard-coded theme colors matching --color-theme-N from tokens.css */
const THEME_COLORS = [
  '#2ec4b6', '#d4a84b', '#9b72cf', '#5db87e', '#e07a5f',
  '#7eb8da', '#c9b44a', '#c468cc', '#45b5aa', '#e8985e',
  '#7a8fe0', '#8bc464', '#cf7ea3', '#60c1d4', '#b5a25c',
  '#a88ad4', '#6abf97', '#d98a6a', '#8898b0', '#c4c25a',
];

const ERA_LABELS: { start: number; end: number; label: string }[] = [
  { start: 1789, end: 1829, label: 'Early Republic' },
  { start: 1829, end: 1861, label: 'Jacksonian & Antebellum' },
  { start: 1861, end: 1877, label: 'Civil War & Reconstruction' },
  { start: 1877, end: 1913, label: 'Gilded Age & Progressive' },
  { start: 1913, end: 1945, label: 'World Wars' },
  { start: 1945, end: 1991, label: 'Cold War' },
  { start: 1991, end: 2030, label: 'Post-Cold War' },
];

const MARGIN = { top: 40, right: 30, bottom: 60, left: 30 };
const MIN_HEIGHT = 500;

// ---- Helpers ----------------------------------------------------------------

function getThemeColor(index: number): string {
  return THEME_COLORS[index % THEME_COLORS.length];
}

// ---- Component --------------------------------------------------------------

export function StreamGraph({
  speeches,
  themes,
  matrix,
  playheadYear,
  onBandClick,
}: StreamGraphProps) {
  const clipId = useId();
  const containerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const [dimensions, setDimensions] = useState({ width: 960, height: MIN_HEIGHT });
  const [tooltip, setTooltip] = useState<{
    data: TooltipData;
    x: number;
    y: number;
  } | null>(null);

  // Store the current x-scale so the playhead effect can use it without
  // re-rendering the entire chart.
  const xScaleRef = useRef<d3.ScaleLinear<number, number> | null>(null);

  // ---- Measure container ----------------------------------------------------

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const { width } = entry.contentRect;
      setDimensions({
        width: Math.max(width, 400),
        height: Math.max(MIN_HEIGHT, Math.round(width * 0.38)),
      });
    });

    observer.observe(container);
    return () => observer.disconnect();
  }, []);

  // ---- Build data for D3 stack ----------------------------------------------

  const buildStackData = useCallback(() => {
    const sorted = [...speeches].sort((a, b) => a.year - b.year);
    const themeIds = themes.map((t) => t.id);

    // Build row per speech: { year, speechId, president, title, [themeId]: score }
    const rows = sorted.map((speech) => {
      const row: Record<string, unknown> = {
        year: speech.year,
        speechId: speech.id,
        president: speech.president,
        title: speech.title,
      };
      const scores = matrix[speech.id] ?? {};
      for (const tid of themeIds) {
        row[tid] = scores[tid] ?? 0;
      }
      return row;
    });

    return { rows, themeIds, sorted };
  }, [speeches, themes, matrix]);

  // ---- Render D3 chart (does NOT depend on playheadYear) --------------------

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg || speeches.length === 0 || themes.length === 0) return;

    const { width, height } = dimensions;
    const innerWidth = width - MARGIN.left - MARGIN.right;
    const innerHeight = height - MARGIN.top - MARGIN.bottom;

    const { rows, themeIds } = buildStackData();
    if (rows.length === 0) return;

    // D3 stack generator with wiggle offset for stream effect
    const stack = d3
      .stack<Record<string, unknown>>()
      .keys(themeIds)
      .value((d, key) => (d[key] as number) ?? 0)
      .offset(d3.stackOffsetWiggle)
      .order(d3.stackOrderInsideOut);

    const series = stack(rows);

    // Scales
    const xScale = d3
      .scaleLinear()
      .domain(d3.extent(rows, (d) => d.year as number) as [number, number])
      .range([0, innerWidth]);

    // Store base scale for playhead
    xScaleRef.current = xScale.copy();

    const yMin = d3.min(series, (s) => d3.min(s, (d) => d[0])) ?? 0;
    const yMax = d3.max(series, (s) => d3.max(s, (d) => d[1])) ?? 1;
    const yScale = d3
      .scaleLinear()
      .domain([yMin, yMax])
      .range([innerHeight, 0]);

    // Area generator with smooth interpolation
    const area = d3
      .area<d3.SeriesPoint<Record<string, unknown>>>()
      .x((d) => xScale(d.data.year as number))
      .y0((d) => yScale(d[0]))
      .y1((d) => yScale(d[1]))
      .curve(d3.curveBasis);

    // Clear and set up SVG
    const root = d3.select(svg);
    root.selectAll('*').remove();
    root.attr('width', width).attr('height', height);

    // Defs for clip path (use unique ID to avoid collisions)
    const safeClipId = CSS.escape(clipId);
    root
      .append('defs')
      .append('clipPath')
      .attr('id', safeClipId)
      .append('rect')
      .attr('width', innerWidth)
      .attr('height', innerHeight);

    const g = root
      .append('g')
      .attr('class', 'stream-chart')
      .attr('transform', `translate(${MARGIN.left},${MARGIN.top})`);

    // Stream group (clipped)
    const streamGroup = g
      .append('g')
      .attr('class', 'stream-bands')
      .attr('clip-path', `url(#${safeClipId})`);

    // Draw bands
    const bands = streamGroup
      .selectAll<SVGPathElement, d3.Series<Record<string, unknown>, string>>('path.stream-band')
      .data(series)
      .join('path')
      .attr('class', 'stream-band')
      .attr('d', (d) => area(d) ?? '')
      .attr('fill', (_d, i) => getThemeColor(i))
      .attr('opacity', 0.75)
      .attr('stroke', 'none');

    // Mouse interaction on bands
    bands
      .on('mouseenter', function () {
        d3.select(this).attr('opacity', 1).attr('stroke', '#fff').attr('stroke-width', 0.5);
      })
      .on('mousemove', (event: MouseEvent, d) => {
        const [mx] = d3.pointer(event, streamGroup.node());
        const currentXScale = xScaleRef.current ?? xScale;
        const year = Math.round(currentXScale.invert(mx));

        // Find closest speech
        let closestIdx = 0;
        let minDist = Infinity;
        for (let i = 0; i < rows.length; i++) {
          const dist = Math.abs((rows[i].year as number) - year);
          if (dist < minDist) {
            minDist = dist;
            closestIdx = i;
          }
        }

        const row = rows[closestIdx];
        const themeId = d.key;
        const themeIdx = themeIds.indexOf(themeId);
        const theme = themes[themeIdx];
        const score = (row[themeId] as number) ?? 0;

        setTooltip({
          data: {
            themeName: theme?.name ?? themeId,
            themeColor: getThemeColor(themeIdx),
            score,
            president: row.president as string,
            year: row.year as number,
            title: row.title as string,
          },
          x: event.clientX,
          y: event.clientY - 16,
        });
      })
      .on('mouseleave', function () {
        d3.select(this).attr('opacity', 0.75).attr('stroke', 'none');
        setTooltip(null);
      })
      .on('click', (_event: MouseEvent, d) => {
        if (!onBandClick) return;
        const [mx] = d3.pointer(_event, streamGroup.node());
        const currentXScale = xScaleRef.current ?? xScale;
        const year = Math.round(currentXScale.invert(mx));
        let closestIdx = 0;
        let minDist = Infinity;
        for (let i = 0; i < rows.length; i++) {
          const dist = Math.abs((rows[i].year as number) - year);
          if (dist < minDist) {
            minDist = dist;
            closestIdx = i;
          }
        }
        const row = rows[closestIdx];
        onBandClick(row.speechId as string, d.key);
      });

    // ---- Axes ---------------------------------------------------------------

    const xAxis = d3
      .axisBottom(xScale)
      .tickFormat((d) => String(d))
      .ticks(Math.min(Math.floor(innerWidth / 80), 20));

    g.append('g')
      .attr('class', 'axis axis-x')
      .attr('transform', `translate(0,${innerHeight})`)
      .call(xAxis)
      .selectAll('text')
      .attr('fill', '#9994a1')
      .attr('font-size', '11px');

    g.selectAll('.axis line, .axis path')
      .attr('stroke', '#2a2a35');

    // ---- Era labels ---------------------------------------------------------

    const eraGroup = g
      .append('g')
      .attr('class', 'era-labels')
      .attr('transform', `translate(0,${innerHeight + 32})`);

    for (const era of ERA_LABELS) {
      const x1 = Math.max(xScale(era.start), 0);
      const x2 = Math.min(xScale(era.end), innerWidth);
      if (x2 - x1 < 40) continue;

      eraGroup
        .append('text')
        .attr('x', (x1 + x2) / 2)
        .attr('y', 0)
        .attr('text-anchor', 'middle')
        .attr('fill', '#5a5565')
        .attr('font-size', '10px')
        .text(era.label);

      eraGroup
        .append('line')
        .attr('x1', x1 + 4)
        .attr('x2', x2 - 4)
        .attr('y1', -10)
        .attr('y2', -10)
        .attr('stroke', '#2a2a35')
        .attr('stroke-width', 1);
    }

    // ---- Playhead (just a placeholder; positioned by separate effect) -------

    g.append('line')
      .attr('class', 'playhead')
      .attr('y1', 0)
      .attr('y2', innerHeight)
      .attr('stroke', '#d4a84b')
      .attr('stroke-width', 1.5)
      .attr('stroke-dasharray', '4 3')
      .attr('opacity', 0);

    // ---- Zoom ---------------------------------------------------------------

    const zoom = d3
      .zoom<SVGSVGElement, unknown>()
      .scaleExtent([1, 20])
      .translateExtent([
        [0, 0],
        [width, height],
      ])
      .extent([
        [MARGIN.left, MARGIN.top],
        [width - MARGIN.right, height - MARGIN.bottom],
      ])
      .on('zoom', (event: d3.D3ZoomEvent<SVGSVGElement, unknown>) => {
        const newXScale = event.transform.rescaleX(xScale);
        // Persist so playhead and tooltips use zoomed scale
        xScaleRef.current = newXScale;

        const zoomedArea = d3
          .area<d3.SeriesPoint<Record<string, unknown>>>()
          .x((d) => newXScale(d.data.year as number))
          .y0((d) => yScale(d[0]))
          .y1((d) => yScale(d[1]))
          .curve(d3.curveBasis);

        streamGroup
          .selectAll<SVGPathElement, d3.Series<Record<string, unknown>, string>>('path.stream-band')
          .attr('d', (d) => zoomedArea(d) ?? '');

        const zoomedAxis = d3
          .axisBottom(newXScale)
          .tickFormat((d) => String(d))
          .ticks(Math.min(Math.floor(innerWidth / 80), 20));

        g.select<SVGGElement>('.axis-x').call(zoomedAxis);
        g.selectAll('.axis-x line, .axis-x path').attr('stroke', '#2a2a35');
        g.selectAll('.axis-x text')
          .attr('fill', '#9994a1')
          .attr('font-size', '11px');
      });

    d3.select(svg).call(zoom);

    return () => {
      root.selectAll('*').remove();
    };
  }, [dimensions, speeches, themes, matrix, buildStackData, onBandClick, clipId]);

  // ---- Update playhead cheaply (runs on every frame during autoplay) --------

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;

    const line = d3.select(svg).select<SVGLineElement>('.playhead');
    if (line.empty()) return;

    if (playheadYear === null) {
      line.attr('opacity', 0);
      return;
    }

    const scale = xScaleRef.current;
    if (!scale) return;

    const px = scale(playheadYear);
    line.attr('x1', px).attr('x2', px).attr('opacity', 1);
  }, [playheadYear]);

  return (
    <div className="stream-graph" ref={containerRef}>
      <svg ref={svgRef} className="stream-graph-svg" />
      <Tooltip
        visible={tooltip !== null}
        x={tooltip?.x ?? 0}
        y={tooltip?.y ?? 0}
        content={
          tooltip ? (
            <div className="stream-tooltip">
              <div className="stream-tooltip-theme">
                <span
                  className="stream-tooltip-dot"
                  style={{ backgroundColor: tooltip.data.themeColor }}
                />
                <span className="stream-tooltip-name">{tooltip.data.themeName}</span>
              </div>
              <div className="stream-tooltip-score">
                Score: {(tooltip.data.score * 100).toFixed(0)}%
              </div>
              <div className="stream-tooltip-speech">
                <span className="stream-tooltip-year">{tooltip.data.year}</span>
                {' -- '}
                {tooltip.data.president}
              </div>
              <div className="stream-tooltip-title">{tooltip.data.title}</div>
            </div>
          ) : null
        }
      />
    </div>
  );
}
