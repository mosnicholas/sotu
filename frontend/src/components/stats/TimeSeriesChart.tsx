import { useRef, useEffect, useState, useCallback } from 'react';
import * as d3 from 'd3';
import { Tooltip } from '@/components/ui/Tooltip';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface DataPoint {
  year: number;
  value: number;
  label?: string;
}

export interface Series {
  id: string;
  name: string;
  data: DataPoint[];
  color: string;
}

interface TimeSeriesChartProps {
  /** Chart title displayed above the visualization */
  title: string;
  /** One or more data series to plot */
  series: Series[];
  /** Y-axis label */
  yLabel?: string;
  /** Unit suffix for tooltip values (e.g. "words", "%") */
  unit?: string;
  /** Chart variant: line draws stroked paths, area fills beneath them */
  variant?: 'line' | 'area';
  /** If true, stack area series on top of each other */
  stacked?: boolean;
  /** Format function for y-axis values */
  formatValue?: (v: number) => string;
}

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const MARGIN = { top: 16, right: 16, bottom: 36, left: 52 };

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function TimeSeriesChart({
  title,
  series,
  yLabel,
  unit = '',
  variant = 'line',
  stacked = false,
  formatValue,
}: TimeSeriesChartProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  // Tooltip state
  const [tooltip, setTooltip] = useState<{
    x: number;
    y: number;
    content: string;
    visible: boolean;
  }>({ x: 0, y: 0, content: '', visible: false });

  // Resize tick forces re-render when the window resizes
  const [resizeTick, setResizeTick] = useState(0);

  const fmt = useCallback(
    (v: number) => {
      if (formatValue) return formatValue(v);
      if (Number.isInteger(v)) return v.toLocaleString();
      return v.toFixed(2);
    },
    [formatValue],
  );

  // -----------------------------------------------------------------------
  // Draw / redraw
  // -----------------------------------------------------------------------
  useEffect(() => {
    const container = containerRef.current;
    const svg = svgRef.current;
    if (!container || !svg || series.length === 0) return;

    const { width: containerWidth } = container.getBoundingClientRect();
    const width = containerWidth;
    const height = Math.min(280, Math.max(200, containerWidth * 0.45));

    const innerW = width - MARGIN.left - MARGIN.right;
    const innerH = height - MARGIN.top - MARGIN.bottom;

    // Clear previous render
    d3.select(svg).selectAll('*').remove();

    const root = d3
      .select(svg)
      .attr('width', width)
      .attr('height', height)
      .attr('viewBox', `0 0 ${width} ${height}`);

    const g = root
      .append('g')
      .attr('transform', `translate(${MARGIN.left},${MARGIN.top})`);

    // --- Scales ---
    const allYears = series.flatMap((s) => s.data.map((d) => d.year));
    const xDomain: [number, number] = [
      d3.min(allYears) ?? 1790,
      d3.max(allYears) ?? 2026,
    ];

    const x = d3.scaleLinear().domain(xDomain).range([0, innerW]);

    let yMax: number;
    if (stacked && series.length > 1) {
      // For stacked, compute cumulative max per year
      const yearTotals = new Map<number, number>();
      for (const s of series) {
        for (const d of s.data) {
          yearTotals.set(d.year, (yearTotals.get(d.year) ?? 0) + d.value);
        }
      }
      yMax = d3.max(Array.from(yearTotals.values())) ?? 1;
    } else {
      yMax =
        d3.max(series.flatMap((s) => s.data.map((d) => d.value))) ?? 1;
    }

    const y = d3
      .scaleLinear()
      .domain([0, yMax * 1.08])
      .range([innerH, 0])
      .nice();

    // --- Axes ---
    const xAxis = d3
      .axisBottom(x)
      .tickFormat((d) => String(d))
      .ticks(Math.min(8, innerW / 80));

    const yAxis = d3
      .axisLeft(y)
      .ticks(5)
      .tickFormat((d) => fmt(d as number));

    g.append('g')
      .attr('class', 'axis axis--x')
      .attr('transform', `translate(0,${innerH})`)
      .call(xAxis)
      .selectAll('text')
      .style('fill', 'var(--color-text-tertiary)')
      .style('font-size', 'var(--text-xs)');

    g.append('g')
      .attr('class', 'axis axis--y')
      .call(yAxis)
      .selectAll('text')
      .style('fill', 'var(--color-text-tertiary)')
      .style('font-size', 'var(--text-xs)');

    // Style axis lines
    g.selectAll('.axis line, .axis path')
      .style('stroke', 'var(--color-border-subtle)');

    // Grid lines
    g.append('g')
      .attr('class', 'grid')
      .selectAll('line')
      .data(y.ticks(5))
      .join('line')
      .attr('x1', 0)
      .attr('x2', innerW)
      .attr('y1', (d) => y(d))
      .attr('y2', (d) => y(d))
      .style('stroke', 'var(--color-border-subtle)')
      .style('stroke-opacity', 0.4)
      .style('stroke-dasharray', '2,4');

    // --- Draw series ---
    if (stacked && variant === 'area' && series.length > 1) {
      // Build stacked data structure
      const allYearsSet = new Set<number>();
      for (const s of series) {
        for (const d of s.data) allYearsSet.add(d.year);
      }
      const years = Array.from(allYearsSet).sort((a, b) => a - b);

      // Draw stacked areas bottom-up, tracking cumulative baseline per year
      const baseline = new Map<number, number>();
      for (const yr of years) baseline.set(yr, 0);

      for (let i = 0; i < series.length; i++) {
        const s = series[i];
        const sorted = [...s.data].sort((a, b) => a.year - b.year);

        const area = d3
          .area<DataPoint>()
          .x((d) => x(d.year))
          .y0((d) => y(baseline.get(d.year) ?? 0))
          .y1((d) => y((baseline.get(d.year) ?? 0) + d.value))
          .curve(d3.curveMonotoneX);

        g.append('path')
          .datum(sorted)
          .attr('d', area)
          .attr('fill', s.color)
          .attr('fill-opacity', 0.6)
          .attr('stroke', s.color)
          .attr('stroke-width', 1.5);

        // Update baseline
        for (const d of sorted) {
          baseline.set(d.year, (baseline.get(d.year) ?? 0) + d.value);
        }
      }
    } else {
      // Regular line or area
      for (const s of series) {
        const sorted = [...s.data].sort((a, b) => a.year - b.year);

        if (variant === 'area') {
          const area = d3
            .area<DataPoint>()
            .x((d) => x(d.year))
            .y0(innerH)
            .y1((d) => y(d.value))
            .curve(d3.curveMonotoneX);

          g.append('path')
            .datum(sorted)
            .attr('d', area)
            .attr('fill', s.color)
            .attr('fill-opacity', 0.15)
            .attr('stroke', 'none');
        }

        const line = d3
          .line<DataPoint>()
          .x((d) => x(d.year))
          .y((d) => y(d.value))
          .curve(d3.curveMonotoneX);

        g.append('path')
          .datum(sorted)
          .attr('d', line)
          .attr('fill', 'none')
          .attr('stroke', s.color)
          .attr('stroke-width', 2)
          .attr('stroke-linejoin', 'round')
          .attr('stroke-linecap', 'round');
      }
    }

    // --- Hover interaction ---
    const bisect = d3.bisector<DataPoint, number>((d) => d.year).left;

    const hoverLine = g
      .append('line')
      .attr('class', 'hover-line')
      .attr('y1', 0)
      .attr('y2', innerH)
      .style('stroke', 'var(--color-text-tertiary)')
      .style('stroke-width', 1)
      .style('stroke-dasharray', '4,3')
      .style('opacity', 0)
      .style('pointer-events', 'none');

    const dots = g
      .append('g')
      .attr('class', 'hover-dots')
      .style('pointer-events', 'none');

    const overlay = g
      .append('rect')
      .attr('width', innerW)
      .attr('height', innerH)
      .attr('fill', 'transparent')
      .style('cursor', 'crosshair');

    overlay.on('mousemove', (event: MouseEvent) => {
      const [mx] = d3.pointer(event);
      const yearValue = x.invert(mx);

      const lines: string[] = [];
      let closestYear = Math.round(yearValue);

      dots.selectAll('circle').remove();

      for (const s of series) {
        const sorted = [...s.data].sort((a, b) => a.year - b.year);
        const idx = bisect(sorted, yearValue, 1);
        const d0 = sorted[idx - 1];
        const d1 = sorted[idx];
        if (!d0 && !d1) continue;

        const d =
          !d1
            ? d0
            : !d0
              ? d1
              : yearValue - d0.year > d1.year - yearValue
                ? d1
                : d0;

        closestYear = d.year;
        lines.push(`${s.name}: ${fmt(d.value)}${unit ? ' ' + unit : ''}`);

        dots
          .append('circle')
          .attr('cx', x(d.year))
          .attr('cy', y(d.value))
          .attr('r', 4)
          .attr('fill', s.color)
          .attr('stroke', 'var(--color-bg-primary)')
          .attr('stroke-width', 2);
      }

      hoverLine
        .attr('x1', x(closestYear))
        .attr('x2', x(closestYear))
        .style('opacity', 1);

      const svgRect = svg.getBoundingClientRect();
      setTooltip({
        x: svgRect.left + MARGIN.left + x(closestYear),
        y: svgRect.top + MARGIN.top,
        content: `${closestYear}\n${lines.join('\n')}`,
        visible: true,
      });
    });

    overlay.on('mouseleave', () => {
      hoverLine.style('opacity', 0);
      dots.selectAll('circle').remove();
      setTooltip((prev) => ({ ...prev, visible: false }));
    });
  }, [series, variant, stacked, unit, fmt, resizeTick]);

  // Re-render on window resize so charts adapt to container width
  useEffect(() => {
    const handle = () => setResizeTick((t) => t + 1);
    window.addEventListener('resize', handle);
    return () => window.removeEventListener('resize', handle);
  }, []);

  return (
    <div className="chart-card" ref={containerRef}>
      <div className="chart-header">
        <h3 className="chart-title">{title}</h3>
        {yLabel && <span className="chart-y-label">{yLabel}</span>}
      </div>
      {series.length > 1 && (
        <div className="chart-legend">
          {series.map((s) => (
            <span key={s.id} className="chart-legend-item">
              <span
                className="chart-legend-swatch"
                style={{ backgroundColor: s.color }}
              />
              {s.name}
            </span>
          ))}
        </div>
      )}
      <svg ref={svgRef} className="chart-svg" />
      <Tooltip
        x={tooltip.x}
        y={tooltip.y}
        visible={tooltip.visible}
        content={
          <div className="chart-tooltip-inner">
            {tooltip.content.split('\n').map((line, i) => (
              <div key={i} className={i === 0 ? 'chart-tooltip-year' : ''}>
                {line}
              </div>
            ))}
          </div>
        }
      />
    </div>
  );
}
