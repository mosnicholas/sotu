import { useEffect, useRef, useCallback, useState } from 'react';
import * as d3 from 'd3';
import { feature } from 'topojson-client';
import type { Topology, GeometryCollection } from 'topojson-specification';
import type { FeatureCollection, Geometry } from 'geojson';
import type { CountryAttention, FallbackPoint } from '@/types/data';
import { Tooltip } from '@/components/ui/Tooltip';
import './WorldMap.css';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface WorldMapProps {
  countries: CountryAttention[];
  fallbackPoints: FallbackPoint[];
  onCountryClick?: (country: CountryAttention) => void;
}

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const WORLD_TOPO_URL =
  'https://cdn.jsdelivr.net/npm/world-atlas@2/countries-110m.json';

const COLOR_BASE = '#12121a';

/** Amber color scale for country intensity */
function intensityFill(intensity: number): string {
  if (intensity <= 0) return COLOR_BASE;
  if (intensity < 0.15) return `rgba(212, 168, 75, 0.12)`;
  if (intensity < 0.3) return `rgba(212, 168, 75, 0.25)`;
  if (intensity < 0.5) return `rgba(212, 168, 75, 0.4)`;
  if (intensity < 0.7) return `rgba(232, 196, 110, 0.55)`;
  if (intensity < 0.85) return `rgba(255, 220, 150, 0.7)`;
  return `rgba(255, 235, 180, 0.85)`;
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function WorldMap({ countries, fallbackPoints, onCountryClick }: WorldMapProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const worldDataRef = useRef<FeatureCollection<Geometry> | null>(null);
  const projectionRef = useRef<d3.GeoProjection | null>(null);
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

    // Clear all layers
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

    // Draw country paths with data-id attribute for later coloring
    mapLayer
      .selectAll('path.map-country')
      .data(world.features)
      .join('path')
      .attr('class', 'map-country')
      .attr('d', path)
      .attr('data-country-id', (d) => d.id ?? '')
      .attr('fill', COLOR_BASE)
      .attr('stroke', '#2a2a35')
      .attr('stroke-width', 0.5);

    // Sphere outline
    mapLayer
      .append('path')
      .datum({ type: 'Sphere' } as d3.GeoPermissibleObjects)
      .attr('class', 'map-sphere')
      .attr('d', path)
      .attr('fill', 'none')
      .attr('stroke', '#2a2a35')
      .attr('stroke-width', 0.5);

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

        const countriesGeo = feature(
          topo,
          topo.objects.countries,
        ) as FeatureCollection<Geometry>;

        worldDataRef.current = countriesGeo;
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

  // ---- Color country polygons + draw fallback dots ----
  useEffect(() => {
    const svg = svgRef.current;
    const projection = projectionRef.current;
    if (!svg || !projection) return;

    const d3Svg = d3.select(svg);

    // Build lookup: country code -> attention data
    const countryLookup = new Map<string, CountryAttention>();
    for (const c of countries) {
      countryLookup.set(c.countryCode, c);
    }

    // Update country polygon fills with transition
    d3Svg.selectAll<SVGPathElement, unknown>('path.map-country')
      .transition()
      .duration(400)
      .attr('fill', function () {
        const id = this.getAttribute('data-country-id') || '';
        const attn = countryLookup.get(id);
        if (!attn) return COLOR_BASE;
        if (attn.regionOnly) return 'rgba(212, 168, 75, 0.06)';
        return intensityFill(attn.intensity);
      })
      .attr('stroke', function () {
        const id = this.getAttribute('data-country-id') || '';
        const attn = countryLookup.get(id);
        if (attn?.regionOnly) return 'rgba(212, 168, 75, 0.18)';
        if (attn && attn.intensity > 0) return 'rgba(212, 168, 75, 0.3)';
        return '#2a2a35';
      });

    // Add/update CSS classes for interaction styling
    d3Svg.selectAll<SVGPathElement, unknown>('path.map-country')
      .classed('map-country--active', function () {
        const id = this.getAttribute('data-country-id') || '';
        return countryLookup.has(id);
      })
      .classed('map-country--region-only', function () {
        const id = this.getAttribute('data-country-id') || '';
        const attn = countryLookup.get(id);
        return !!attn?.regionOnly;
      })
      .classed('map-country--hot', function () {
        const id = this.getAttribute('data-country-id') || '';
        const attn = countryLookup.get(id);
        return !!attn && !attn.regionOnly && attn.intensity > 0.6;
      })
      .attr('cursor', function () {
        const id = this.getAttribute('data-country-id') || '';
        return countryLookup.has(id) ? 'pointer' : 'default';
      })
      .on('mouseenter', function (_event: MouseEvent) {
        const id = this.getAttribute('data-country-id') || '';
        const attn = countryLookup.get(id);
        if (!attn) return;
        const svgRect = svg.getBoundingClientRect();
        const bounds = (this as SVGPathElement).getBBox();
        setTooltip({
          x: svgRect.left + bounds.x + bounds.width / 2,
          y: svgRect.top + bounds.y - 4,
          content: attn.regionOnly
            ? `${attn.name} (via ${attn.contributingNames[0]?.name ?? 'region'})`
            : `${attn.name}: ${attn.mentions} mention${attn.mentions !== 1 ? 's' : ''}`,
          visible: true,
        });
      })
      .on('mouseleave', function () {
        const id = this.getAttribute('data-country-id') || '';
        if (countryLookup.has(id)) {
          setTooltip((prev) => ({ ...prev, visible: false }));
        }
      })
      .on('click', function (_event: MouseEvent) {
        const id = this.getAttribute('data-country-id') || '';
        const attn = countryLookup.get(id);
        if (attn) onCountryClick?.(attn);
      });

    // Apply glow filter to high-intensity countries (skip region-only)
    d3Svg.selectAll<SVGPathElement, unknown>('path.map-country')
      .attr('filter', function () {
        const id = this.getAttribute('data-country-id') || '';
        const attn = countryLookup.get(id);
        return attn && !attn.regionOnly && attn.intensity > 0.5 ? 'url(#country-glow)' : null;
      });

    // ---- Fallback dots for unmappable references ----
    d3Svg.selectAll('g.points-layer').remove();

    if (fallbackPoints.length > 0) {
      const maxFallback = fallbackPoints.reduce((acc, p) => Math.max(acc, p.mentions), 0);
      const pointsLayer = d3Svg.append('g').attr('class', 'points-layer');

      const groups = pointsLayer
        .selectAll('g.fallback-point')
        .data(fallbackPoints, (d) => (d as FallbackPoint).name)
        .join('g')
        .attr('class', 'fallback-point')
        .attr('transform', (d) => {
          const coords = projection([d.lng, d.lat]);
          if (!coords) return 'translate(-9999, -9999)';
          return `translate(${coords[0]}, ${coords[1]})`;
        })
        .style('display', (d) => {
          const coords = projection([d.lng, d.lat]);
          return coords ? 'block' : 'none';
        });

      groups
        .append('circle')
        .attr('r', (d) => 1.5 + (d.mentions / (maxFallback || 1)) * 4)
        .attr('fill', (d) => {
          const t = d.mentions / (maxFallback || 1);
          return `rgba(212, 168, 75, ${0.2 + t * 0.4})`;
        })
        .attr('stroke', 'none');
    }

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [countries, fallbackPoints, onCountryClick, mapVersion]);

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
          <filter id="country-glow" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="2.5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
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
