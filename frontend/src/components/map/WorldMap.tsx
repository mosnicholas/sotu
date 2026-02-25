import { useEffect, useRef, useCallback, useState } from 'react';
import * as d3 from 'd3';
import { feature } from 'topojson-client';
import type { Topology, GeometryCollection } from 'topojson-specification';
import type { FeatureCollection, Geometry } from 'geojson';
import { Tooltip } from '@/components/ui/Tooltip';
import './WorldMap.css';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface GeoAttentionPoint {
  name: string;
  lat: number;
  lng: number;
  mentions: number;
  /** speechIds that reference this place */
  speeches: { id: string; president: string; year: number }[];
}

interface WorldMapProps {
  /** Points to render as glowing attention markers */
  points: GeoAttentionPoint[];
  /** Maximum mentions value across all points (for normalizing intensity) */
  maxMentions: number;
  /** Called when user clicks a region/point */
  onPointClick?: (point: GeoAttentionPoint) => void;
}

// ---------------------------------------------------------------------------
// World map TopoJSON CDN URL
// ---------------------------------------------------------------------------

const WORLD_TOPO_URL =
  'https://cdn.jsdelivr.net/npm/world-atlas@2/countries-110m.json';

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function WorldMap({ points, maxMentions, onPointClick }: WorldMapProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const worldDataRef = useRef<FeatureCollection<Geometry> | null>(null);
  const projectionRef = useRef<d3.GeoProjection | null>(null);
  // A counter that increments each time the base map is redrawn,
  // so the points effect knows to re-render.
  const [mapVersion, setMapVersion] = useState(0);

  const [tooltip, setTooltip] = useState<{
    x: number;
    y: number;
    content: string;
    visible: boolean;
  }>({ x: 0, y: 0, content: '', visible: false });

  // ---- Draw base map (countries, graticule, sphere outline) ----
  const drawBaseMap = useCallback(() => {
    const svg = svgRef.current;
    const container = containerRef.current;
    const world = worldDataRef.current;
    if (!svg || !container || !world) return;

    const { width, height } = container.getBoundingClientRect();
    if (width === 0 || height === 0) return;

    const d3Svg = d3.select(svg);
    d3Svg.attr('width', width).attr('height', height);

    // Clear map layer (but not defs)
    d3Svg.selectAll('g.map-layer').remove();
    d3Svg.selectAll('g.points-layer').remove();

    // Projection
    const projection = d3.geoNaturalEarth1().fitSize([width, height], world);
    projectionRef.current = projection;

    const path = d3.geoPath().projection(projection);

    // Map layer
    const mapLayer = d3Svg.append('g').attr('class', 'map-layer');

    // Draw graticule
    const graticule = d3.geoGraticule10();
    mapLayer
      .append('path')
      .datum(graticule)
      .attr('class', 'map-graticule')
      .attr('d', path)
      .attr('fill', 'none')
      .attr('stroke', 'rgba(42, 42, 53, 0.4)')
      .attr('stroke-width', 0.3);

    // Draw country outlines
    mapLayer
      .selectAll('path.map-country')
      .data(world.features)
      .join('path')
      .attr('class', 'map-country')
      .attr('d', path)
      .attr('fill', '#12121a')
      .attr('stroke', '#2a2a35')
      .attr('stroke-width', 0.5);

    // Draw the outline of the whole sphere
    mapLayer
      .append('path')
      .datum({ type: 'Sphere' } as d3.GeoPermissibleObjects)
      .attr('class', 'map-sphere')
      .attr('d', path)
      .attr('fill', 'none')
      .attr('stroke', '#2a2a35')
      .attr('stroke-width', 0.5);

    // Signal that the base map was redrawn so points re-render
    setMapVersion((v) => v + 1);
  }, []);

  // ---- Load world geometry once ----
  useEffect(() => {
    let cancelled = false;

    async function loadWorld() {
      try {
        const response = await fetch(WORLD_TOPO_URL);
        const topo = (await response.json()) as Topology<{
          countries: GeometryCollection;
        }>;
        if (cancelled) return;

        const countries = feature(
          topo,
          topo.objects.countries,
        ) as FeatureCollection<Geometry>;

        worldDataRef.current = countries;
        drawBaseMap();
      } catch (err) {
        console.error('Failed to load world map data:', err);
      }
    }

    loadWorld();
    return () => {
      cancelled = true;
    };
  }, [drawBaseMap]);

  // ---- Draw attention points whenever data or map version changes ----
  useEffect(() => {
    const svg = svgRef.current;
    const projection = projectionRef.current;
    if (!svg || !projection) return;

    const d3Svg = d3.select(svg);

    // Remove old points layer
    d3Svg.selectAll('g.points-layer').remove();

    if (points.length === 0 || maxMentions === 0) return;

    const pointsLayer = d3Svg.append('g').attr('class', 'points-layer');

    // Sort by mentions descending (draw larger first so smaller render on top)
    const sorted = [...points].sort((a, b) => b.mentions - a.mentions);

    // Intensity: normalized 0-1, with a floor of 0.15
    const intensity = (d: GeoAttentionPoint) =>
      Math.max(0.15, Math.min(1, d.mentions / maxMentions));

    const groups = pointsLayer
      .selectAll('g.attention-point')
      .data(sorted, (d) => (d as GeoAttentionPoint).name)
      .join('g')
      .attr('class', 'attention-point')
      .attr('transform', (d) => {
        const coords = projection([d.lng, d.lat]);
        if (!coords) return 'translate(-9999, -9999)';
        return `translate(${coords[0]}, ${coords[1]})`;
      })
      .style('display', (d) => {
        const coords = projection([d.lng, d.lat]);
        return coords ? 'block' : 'none';
      });

    // Outer glow
    groups
      .append('circle')
      .attr('class', 'glow-outer')
      .attr('r', (d) => 4 + intensity(d) * 28)
      .attr('fill', (d) => `rgba(212, 168, 75, ${intensity(d) * 0.15})`)
      .attr('stroke', 'none');

    // Mid glow
    groups
      .append('circle')
      .attr('class', 'glow-mid')
      .attr('r', (d) => 3 + intensity(d) * 16)
      .attr('fill', (d) => `rgba(212, 168, 75, ${intensity(d) * 0.3})`)
      .attr('stroke', 'none');

    // Core dot
    groups
      .append('circle')
      .attr('class', 'glow-core')
      .attr('r', (d) => 2 + intensity(d) * 6)
      .attr('fill', (d) => {
        const t = intensity(d);
        // Low intensity: dim amber. High intensity: bright white-gold
        if (t < 0.3) return `rgba(212, 168, 75, ${0.4 + t})`;
        if (t < 0.7) return `rgba(232, 196, 110, ${0.6 + t * 0.3})`;
        return `rgba(255, 235, 180, ${0.8 + t * 0.2})`;
      })
      .attr('stroke', 'none');

    // Pulse animation ring for high-intensity points
    groups
      .filter((d) => intensity(d) > 0.5)
      .append('circle')
      .attr('class', 'glow-pulse')
      .attr('r', (d) => 3 + intensity(d) * 10)
      .attr('fill', 'none')
      .attr('stroke', (d) => `rgba(212, 168, 75, ${intensity(d) * 0.4})`)
      .attr('stroke-width', 1);

    // Invisible hit area for mouse interaction
    groups
      .append('circle')
      .attr('class', 'hit-area')
      .attr('r', (d) => Math.max(12, 4 + intensity(d) * 28))
      .attr('fill', 'transparent')
      .attr('cursor', 'pointer')
      .on('mouseenter', (_event: MouseEvent, d: GeoAttentionPoint) => {
        const coords = projection([d.lng, d.lat]);
        if (!coords) return;
        const svgRect = svg.getBoundingClientRect();
        setTooltip({
          x: svgRect.left + coords[0],
          y: svgRect.top + coords[1] - 8,
          content: `${d.name}: ${d.mentions} mention${d.mentions !== 1 ? 's' : ''}`,
          visible: true,
        });
      })
      .on('mouseleave', () => {
        setTooltip((prev) => ({ ...prev, visible: false }));
      })
      .on('click', (_event: MouseEvent, d: GeoAttentionPoint) => {
        onPointClick?.(d);
      });
    // mapVersion is included to re-render points after base map redraws
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [points, maxMentions, onPointClick, mapVersion]);

  // ---- Handle container resize ----
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const observer = new ResizeObserver(() => {
      if (worldDataRef.current) {
        drawBaseMap();
      }
    });

    observer.observe(container);
    return () => observer.disconnect();
  }, [drawBaseMap]);

  return (
    <div ref={containerRef} className="world-map-container">
      <svg ref={svgRef} className="world-map-svg">
        <defs>
          <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="3" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <radialGradient id="point-glow">
            <stop offset="0%" stopColor="rgba(212, 168, 75, 0.8)" />
            <stop offset="50%" stopColor="rgba(212, 168, 75, 0.2)" />
            <stop offset="100%" stopColor="rgba(212, 168, 75, 0)" />
          </radialGradient>
        </defs>
      </svg>
      <Tooltip
        content={tooltip.content}
        x={tooltip.x}
        y={tooltip.y}
        visible={tooltip.visible}
      />
    </div>
  );
}
