// ---------------------------------------------------------------------------
// ForceGraph — D3 force-directed network graph rendered to <canvas>
// ---------------------------------------------------------------------------
//
// Renders entity nodes as glowing dots and co-occurrence edges as subtle lines.
// Uses Canvas (not SVG) for performance with hundreds of nodes.
//
// Features:
//   - Force simulation: charge repulsion, link attraction, centering
//   - Zoom/pan via d3-zoom
//   - Click to select/highlight nodes and connections
//   - Drag nodes to rearrange
//   - Hover tooltips
//   - Node breathing animation (active nodes pulse)
//   - Smooth transitions on filter changes
// ---------------------------------------------------------------------------

import {
  useRef,
  useEffect,
  useCallback,
  useState,
  type CSSProperties,
} from 'react';
import { useNavigate } from 'react-router';
import * as d3 from 'd3';
import type { EntityAppearance, EntityGraphNode, EntityGraphEdge, EntityType } from '@/types/data';
import './ForceGraph.css';

// ---- Color mapping by entity type ------------------------------------------

const TYPE_COLORS: Record<EntityType, string> = {
  person: '#e07a5f',      // terracotta coral (theme-5)
  nation: '#2ec4b6',      // teal (theme-1)
  institution: '#7a8fe0', // periwinkle (theme-11)
  legislation: '#d4a84b', // amber gold (theme-2)
  concept: '#9b72cf',     // medium purple (theme-3)
  region: '#5db87e',      // sage green (theme-4)
};

const TYPE_COLORS_DIM: Record<EntityType, string> = {
  person: 'rgba(224, 122, 95, 0.3)',
  nation: 'rgba(46, 196, 182, 0.3)',
  institution: 'rgba(122, 143, 224, 0.3)',
  legislation: 'rgba(212, 168, 75, 0.3)',
  concept: 'rgba(155, 114, 207, 0.3)',
  region: 'rgba(93, 184, 126, 0.3)',
};

const ENTITY_TYPES: EntityType[] = [
  'person',
  'nation',
  'institution',
  'legislation',
  'concept',
  'region',
];

// ---- Simulation node type (extends D3's SimulationNodeDatum) ---------------

interface SimNode extends d3.SimulationNodeDatum {
  id: string;
  label: string;
  type: EntityType;
  size: number;
  radius: number;
  active: boolean; // whether node is in current time filter
  breathPhase: number; // for breathing animation
}

interface SimEdge extends d3.SimulationLinkDatum<SimNode> {
  weight: number;
  speeches: string[];
  active: boolean;
}

// ---- Props -----------------------------------------------------------------

interface ForceGraphProps {
  nodes: EntityGraphNode[];
  edges: EntityGraphEdge[];
  /** Set of speech IDs in the current time window */
  activeSpeechIds: Set<string>;
  /** Node highlighted by search */
  highlightedNodeId: string | null;
  /** Callback when a node is selected */
  onNodeSelect: (nodeId: string | null) => void;
  /** Entity types hidden by legend toggle */
  hiddenTypes: Set<EntityType>;
  /** Toggle an entity type's visibility */
  onToggleType: (type: EntityType) => void;
  /** Per-entity speech appearances for the detail panel */
  appearances: Map<string, EntityAppearance[]>;
}

// ---- Helpers ---------------------------------------------------------------

/** Map mention count to visual radius */
function sizeToRadius(size: number, maxSize: number): number {
  const minR = 3;
  const maxR = 20;
  const normalized = maxSize > 0 ? size / maxSize : 0;
  return minR + Math.sqrt(normalized) * (maxR - minR);
}

// ---- Component -------------------------------------------------------------

export function ForceGraph({
  nodes,
  edges,
  activeSpeechIds,
  highlightedNodeId,
  onNodeSelect,
  hiddenTypes,
  onToggleType,
  appearances,
}: ForceGraphProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const simRef = useRef<d3.Simulation<SimNode, SimEdge> | null>(null);
  const nodesRef = useRef<SimNode[]>([]);
  const edgesRef = useRef<SimEdge[]>([]);
  const transformRef = useRef(d3.zoomIdentity);
  const selectedRef = useRef<string | null>(null);
  const hoveredRef = useRef<string | null>(null);
  const animFrameRef = useRef<number>(0);
  const breathTimeRef = useRef(0);
  const needsRedrawRef = useRef(true);
  const zoomBehaviorRef = useRef<d3.ZoomBehavior<HTMLCanvasElement, unknown> | null>(null);
  const connectedToSelectedRef = useRef<Set<string>>(new Set());
  const connectedToHoveredRef = useRef<Set<string>>(new Set());
  const hiddenTypesRef = useRef<Set<EntityType>>(hiddenTypes);
  const highlightedNodeIdRef = useRef<string | null>(highlightedNodeId);

  const [tooltip, setTooltip] = useState<{
    x: number;
    y: number;
    node: SimNode;
  } | null>(null);

  const navigate = useNavigate();

  const [selectedNode, setSelectedNode] = useState<SimNode | null>(null);
  const [connectedNodes, setConnectedNodes] = useState<SimNode[]>([]);

  // Keep refs in sync with props for canvas draw access
  useEffect(() => {
    highlightedNodeIdRef.current = highlightedNodeId;
    needsRedrawRef.current = true;
  }, [highlightedNodeId]);

  useEffect(() => {
    hiddenTypesRef.current = hiddenTypes;
    needsRedrawRef.current = true;
  }, [hiddenTypes]);

  // Find node at canvas position
  const findNodeAt = useCallback(
    (canvasX: number, canvasY: number): SimNode | null => {
      const t = transformRef.current;
      const x = (canvasX - t.x) / t.k;
      const y = (canvasY - t.y) / t.k;

      // Search in reverse order (top-most first)
      const hidden = hiddenTypesRef.current;
      for (let i = nodesRef.current.length - 1; i >= 0; i--) {
        const node = nodesRef.current[i];
        if (node.x === undefined || node.y === undefined) continue;
        if (hidden.has(node.type)) continue;
        const dx = x - node.x;
        const dy = y - node.y;
        const r = node.radius + 4; // small hit area padding
        if (dx * dx + dy * dy < r * r) {
          return node;
        }
      }
      return null;
    },
    [],
  );

  // Build the simulation from props
  useEffect(() => {
    if (nodes.length === 0) return;

    const maxSize = Math.max(...nodes.map((n) => n.size), 1);

    // Build sim nodes, preserving positions from previous simulation
    const prevPositions = new Map<string, { x: number; y: number }>();
    for (const n of nodesRef.current) {
      if (n.x !== undefined && n.y !== undefined) {
        prevPositions.set(n.id, { x: n.x, y: n.y });
      }
    }

    const simNodes: SimNode[] = nodes.map((n) => {
      const prev = prevPositions.get(n.id);
      return {
        id: n.id,
        label: n.label,
        type: n.type,
        size: n.size,
        radius: sizeToRadius(n.size, maxSize),
        active: true,
        breathPhase: Math.random() * Math.PI * 2,
        x: prev?.x,
        y: prev?.y,
      };
    });

    const nodeById = new Map(simNodes.map((n) => [n.id, n]));

    const simEdges: SimEdge[] = edges
      .filter((e) => nodeById.has(e.source) && nodeById.has(e.target))
      .map((e) => ({
        source: nodeById.get(e.source)!,
        target: nodeById.get(e.target)!,
        weight: e.weight,
        speeches: e.speeches,
        active: true,
      }));

    nodesRef.current = simNodes;
    edgesRef.current = simEdges;

    // Stop existing simulation
    if (simRef.current) {
      simRef.current.stop();
    }

    const sim = d3
      .forceSimulation<SimNode>(simNodes)
      .force(
        'link',
        d3
          .forceLink<SimNode, SimEdge>(simEdges)
          .id((d) => d.id)
          .distance((d) => 500 / Math.sqrt(d.weight))
          .strength((d) => Math.min(0.1, d.weight * 0.015)),
      )
      .force('charge', d3.forceManyBody().strength(-2000).distanceMax(5000))
      .force('center', d3.forceCenter(0, 0).strength(0.01))
      .force(
        'collision',
        d3.forceCollide<SimNode>().radius((d) => d.radius + 30),
      )
      .alphaDecay(0.006)
      .velocityDecay(0.25);

    simRef.current = sim;

    return () => {
      sim.stop();
    };
  }, [nodes, edges]);

  // Update active state when time filter changes
  useEffect(() => {
    const activeAll = activeSpeechIds.size === 0;

    for (const node of nodesRef.current) {
      node.active = activeAll;
    }
    for (const edge of edgesRef.current) {
      edge.active = activeAll;
    }

    if (!activeAll) {
      // Mark edges active if they share any speech in the time window
      const activeNodeIds = new Set<string>();
      for (const edge of edgesRef.current) {
        const hasActiveSpeech = edge.speeches.some((s) =>
          activeSpeechIds.has(s),
        );
        edge.active = hasActiveSpeech;
        if (hasActiveSpeech) {
          const src = edge.source as SimNode;
          const tgt = edge.target as SimNode;
          activeNodeIds.add(src.id);
          activeNodeIds.add(tgt.id);
        }
      }
      for (const node of nodesRef.current) {
        node.active = activeNodeIds.has(node.id);
      }
    }

    // Reheat simulation slightly for rewiring animation
    if (simRef.current) {
      simRef.current.alpha(0.3).restart();
    }
    needsRedrawRef.current = true;
  }, [activeSpeechIds]);

  // Canvas rendering loop
  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Handle resize
    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width, height } = entry.contentRect;
        const dpr = window.devicePixelRatio || 1;
        canvas.width = width * dpr;
        canvas.height = height * dpr;
        canvas.style.width = `${width}px`;
        canvas.style.height = `${height}px`;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        // Re-center the simulation
        if (simRef.current) {
          simRef.current
            .force('center', d3.forceCenter(width / 2, height / 2).strength(0.05));
          simRef.current.alpha(0.1).restart();
        }
      }
    });
    resizeObserver.observe(container);

    // Draw function
    function draw() {
      if (!ctx || !canvas) return;

      // Idle detection: only continue the loop if something needs rendering
      const sim = simRef.current;
      const simActive = sim !== null && sim.alpha() > sim.alphaMin();
      if (!needsRedrawRef.current && !simActive) {
        // Nothing to draw — stop the loop. It will be restarted on interaction.
        animFrameRef.current = 0;
        return;
      }
      needsRedrawRef.current = false;

      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      const t = transformRef.current;

      breathTimeRef.current += 0.02;

      ctx.clearRect(0, 0, width, height);
      ctx.save();
      ctx.translate(t.x, t.y);
      ctx.scale(t.k, t.k);

      const simNodes = nodesRef.current;
      const simEdges = edgesRef.current;
      const selectedId = selectedRef.current;
      const hoveredId = hoveredRef.current;
      const hidden = hiddenTypesRef.current;

      // Use precomputed adjacency sets
      const connectedToSelected = connectedToSelectedRef.current;
      const connectedToHovered = connectedToHoveredRef.current;

      const hasSelection = selectedId !== null;
      const hasHover = hoveredId !== null && hoveredId !== selectedId;

      // --- Draw edges ---
      for (const edge of simEdges) {
        const src = edge.source as SimNode;
        const tgt = edge.target as SimNode;
        if (
          src.x === undefined ||
          src.y === undefined ||
          tgt.x === undefined ||
          tgt.y === undefined
        )
          continue;

        // Skip edges where either endpoint is a hidden type
        if (hidden.has(src.type) || hidden.has(tgt.type)) continue;

        const srcId = src.id;
        const tgtId = tgt.id;

        // Edge relevance for selection highlighting
        const isSelectedEdge =
          selectedId !== null &&
          (srcId === selectedId || tgtId === selectedId);
        const isHoveredEdge =
          hoveredId !== null &&
          hoveredId !== selectedId &&
          (srcId === hoveredId || tgtId === hoveredId);

        let edgeAlpha: number;
        if (!edge.active) {
          edgeAlpha = 0.03;
        } else if (hasSelection || hasHover) {
          if (isSelectedEdge) {
            edgeAlpha = 0.6;
          } else if (isHoveredEdge) {
            edgeAlpha = 0.4;
          } else {
            edgeAlpha = 0.04;
          }
        } else {
          edgeAlpha = Math.min(0.25, 0.05 + edge.weight * 0.03);
        }

        const thickness = Math.max(0.5, Math.min(3, edge.weight * 0.6));

        ctx.beginPath();
        ctx.moveTo(src.x, src.y);
        ctx.lineTo(tgt.x, tgt.y);
        ctx.strokeStyle = isSelectedEdge
          ? `rgba(212, 168, 75, ${edgeAlpha})`
          : `rgba(90, 85, 101, ${edgeAlpha})`;
        ctx.lineWidth = isSelectedEdge ? thickness + 0.5 : thickness;
        ctx.stroke();
      }

      // --- Draw nodes ---
      for (const node of simNodes) {
        if (node.x === undefined || node.y === undefined) continue;
        if (hidden.has(node.type)) continue;

        const isSelected = node.id === selectedId;
        const isHovered = node.id === hoveredId;
        const isConnected =
          connectedToSelected.has(node.id) ||
          connectedToHovered.has(node.id);
        const isHighlighted = node.id === highlightedNodeIdRef.current;

        // Breathing: active nodes pulse radius slightly
        let r = node.radius;
        if (node.active) {
          const breath =
            Math.sin(breathTimeRef.current + node.breathPhase) * 0.15;
          r = node.radius * (1 + breath);
        }

        // Determine alpha
        let alpha: number;
        if (!node.active) {
          alpha = 0.15;
        } else if (hasSelection || hasHover) {
          if (isSelected || isHovered) {
            alpha = 1;
          } else if (isConnected) {
            alpha = 0.85;
          } else {
            alpha = 0.12;
          }
        } else {
          alpha = 0.85;
        }

        const color = TYPE_COLORS[node.type] ?? '#8898b0';
        const colorDim = TYPE_COLORS_DIM[node.type] ?? 'rgba(136, 152, 176, 0.3)';

        // Outer glow
        if (alpha > 0.3) {
          const glowR = r * (isSelected || isHighlighted ? 3 : 2);
          const glow = ctx.createRadialGradient(
            node.x,
            node.y,
            r * 0.5,
            node.x,
            node.y,
            glowR,
          );
          const glowAlpha = (isSelected || isHighlighted ? 0.25 : 0.12) * alpha;
          glow.addColorStop(0, colorDim);
          glow.addColorStop(1, `rgba(10, 10, 15, 0)`);
          ctx.beginPath();
          ctx.arc(node.x, node.y, glowR, 0, Math.PI * 2);
          ctx.fillStyle = glow;
          ctx.globalAlpha = glowAlpha;
          ctx.fill();
          ctx.globalAlpha = 1;
        }

        // Node fill with radial gradient
        const grad = ctx.createRadialGradient(
          node.x - r * 0.3,
          node.y - r * 0.3,
          r * 0.1,
          node.x,
          node.y,
          r,
        );
        grad.addColorStop(0, `rgba(255, 255, 255, ${0.3 * alpha})`);
        grad.addColorStop(0.5, color);
        grad.addColorStop(1, colorDim);

        ctx.beginPath();
        ctx.arc(node.x, node.y, r, 0, Math.PI * 2);
        ctx.fillStyle = grad;
        ctx.globalAlpha = alpha;
        ctx.fill();
        ctx.globalAlpha = 1;

        // Ring for selected/highlighted
        if (isSelected || isHighlighted) {
          ctx.beginPath();
          ctx.arc(node.x, node.y, r + 3, 0, Math.PI * 2);
          ctx.strokeStyle = isHighlighted
            ? 'rgba(212, 168, 75, 0.9)'
            : color;
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }

        // Label for large or selected/hovered nodes
        const showLabel =
          isSelected ||
          isHovered ||
          isHighlighted ||
          (node.active && r > 14 && t.k > 0.7) ||
          t.k > 2;

        if (showLabel) {
          const fontSize = Math.max(9, Math.min(12, 10 / Math.sqrt(t.k)));
          ctx.font = `${isSelected || isHovered ? 600 : 400} ${fontSize}px -apple-system, Inter, sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'top';
          ctx.fillStyle = `rgba(232, 230, 227, ${
            isSelected || isHovered || isHighlighted ? 0.95 : 0.7 * alpha
          })`;
          ctx.fillText(node.label, node.x, node.y + r + 4);
        }
      }

      ctx.restore();

      // Schedule next frame (loop continues until idle detection stops it)
      animFrameRef.current = requestAnimationFrame(draw);
    }

    // Helper to ensure the draw loop is running
    function scheduleRedraw() {
      needsRedrawRef.current = true;
      if (animFrameRef.current === 0) {
        animFrameRef.current = requestAnimationFrame(draw);
      }
    }

    // Start draw loop
    scheduleRedraw();

    // Simulation tick requests a repaint
    if (simRef.current) {
      simRef.current.on('tick', () => {
        needsRedrawRef.current = true;
        if (animFrameRef.current === 0) {
          animFrameRef.current = requestAnimationFrame(draw);
        }
      });
    }

    return () => {
      cancelAnimationFrame(animFrameRef.current);
      resizeObserver.disconnect();
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Zoom/pan and interaction handlers
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const sel = d3.select(canvas);

    // Drag state managed via pointer events overlaid on zoom
    let draggedNode: SimNode | null = null;
    let isDragging = false;

    // Zoom behavior with integrated drag
    const zoom = d3
      .zoom<HTMLCanvasElement, unknown>()
      .scaleExtent([0.2, 8])
      .on('zoom', (event: d3.D3ZoomEvent<HTMLCanvasElement, unknown>) => {
        if (!isDragging) {
          transformRef.current = event.transform;
          needsRedrawRef.current = true;
        }
      });

    zoomBehaviorRef.current = zoom;
    sel.call(zoom);

    // Manual drag handling via pointer events for node dragging
    function handlePointerDown(event: PointerEvent) {
      const rect = canvas!.getBoundingClientRect();
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;
      const node = findNodeAt(x, y);

      if (node) {
        isDragging = true;
        draggedNode = node;
        simRef.current?.alphaTarget(0.3).restart();
        node.fx = node.x;
        node.fy = node.y;
        canvas!.setPointerCapture(event.pointerId);
        // Disable zoom panning while dragging a node
        sel.on('.zoom', null);
        event.preventDefault();
        event.stopPropagation();
      }
    }

    function handlePointerMove(event: PointerEvent) {
      if (isDragging && draggedNode) {
        const rect = canvas!.getBoundingClientRect();
        const cx = event.clientX - rect.left;
        const cy = event.clientY - rect.top;
        const t = transformRef.current;
        draggedNode.fx = (cx - t.x) / t.k;
        draggedNode.fy = (cy - t.y) / t.k;
      }
    }

    function handlePointerUp(_event: PointerEvent) {
      if (isDragging) {
        simRef.current?.alphaTarget(0);
        if (draggedNode) {
          draggedNode.fx = null;
          draggedNode.fy = null;
          draggedNode = null;
        }
        isDragging = false;
        // Re-enable zoom
        sel.call(zoom);
      }
    }

    canvas.addEventListener('pointerdown', handlePointerDown);
    canvas.addEventListener('pointermove', handlePointerMove);
    canvas.addEventListener('pointerup', handlePointerUp);

    // Recompute adjacency sets for a given node ID
    function recomputeAdjacency(
      nodeId: string | null,
      targetSet: React.MutableRefObject<Set<string>>,
    ) {
      const set = new Set<string>();
      if (nodeId) {
        set.add(nodeId);
        for (const e of edgesRef.current) {
          const src = (e.source as SimNode).id;
          const tgt = (e.target as SimNode).id;
          if (src === nodeId) set.add(tgt);
          if (tgt === nodeId) set.add(src);
        }
      }
      targetSet.current = set;
    }

    // Mouse move for hover tooltips
    function handleMouseMove(event: MouseEvent) {
      const rect = canvas!.getBoundingClientRect();
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;
      const node = findNodeAt(x, y);

      const prevHovered = hoveredRef.current;
      if (node) {
        hoveredRef.current = node.id;
        canvas!.style.cursor = 'pointer';
        setTooltip({ x: event.clientX - rect.left, y: event.clientY - rect.top, node });
      } else {
        hoveredRef.current = null;
        canvas!.style.cursor = isDragging ? 'grabbing' : 'grab';
        setTooltip(null);
      }
      if (hoveredRef.current !== prevHovered) {
        recomputeAdjacency(hoveredRef.current, connectedToHoveredRef);
        needsRedrawRef.current = true;
      }
    }

    // Click for selection
    function handleClick(event: MouseEvent) {
      const rect = canvas!.getBoundingClientRect();
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;
      const node = findNodeAt(x, y);

      if (node) {
        selectedRef.current = node.id;
        recomputeAdjacency(node.id, connectedToSelectedRef);
        setSelectedNode(node);

        // Find connected nodes
        const connected: SimNode[] = [];
        for (const edge of edgesRef.current) {
          const src = edge.source as SimNode;
          const tgt = edge.target as SimNode;
          if (src.id === node.id) connected.push(tgt);
          if (tgt.id === node.id) connected.push(src);
        }
        connected.sort((a, b) => b.size - a.size);
        setConnectedNodes(connected.slice(0, 12));

        onNodeSelect(node.id);
      } else {
        selectedRef.current = null;
        recomputeAdjacency(null, connectedToSelectedRef);
        setSelectedNode(null);
        setConnectedNodes([]);
        onNodeSelect(null);
      }
      needsRedrawRef.current = true;
    }

    canvas.addEventListener('mousemove', handleMouseMove);
    canvas.addEventListener('click', handleClick);

    return () => {
      canvas.removeEventListener('pointerdown', handlePointerDown);
      canvas.removeEventListener('pointermove', handlePointerMove);
      canvas.removeEventListener('pointerup', handlePointerUp);
      canvas.removeEventListener('mousemove', handleMouseMove);
      canvas.removeEventListener('click', handleClick);
      sel.on('.zoom', null);
    };
  }, [findNodeAt, onNodeSelect]);

  // Zoom to highlighted node
  useEffect(() => {
    if (!highlightedNodeId || !canvasRef.current) return;

    const node = nodesRef.current.find((n) => n.id === highlightedNodeId);
    if (!node || node.x === undefined || node.y === undefined) return;

    const canvas = canvasRef.current;
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    const zoom = zoomBehaviorRef.current;
    if (!zoom) return;

    const targetK = 1.5;
    const targetX = width / 2 - node.x * targetK;
    const targetY = height / 2 - node.y * targetK;

    const sel = d3.select(canvas);
    sel
      .transition()
      .duration(600)
      .call(
        zoom.transform,
        d3.zoomIdentity.translate(targetX, targetY).scale(targetK),
      );

    // Also select the node
    selectedRef.current = highlightedNodeId;

    // Recompute adjacency for the newly selected node
    const adjacencySet = new Set<string>([highlightedNodeId]);
    for (const edge of edgesRef.current) {
      const src = (edge.source as SimNode).id;
      const tgt = (edge.target as SimNode).id;
      if (src === highlightedNodeId) adjacencySet.add(tgt);
      if (tgt === highlightedNodeId) adjacencySet.add(src);
    }
    connectedToSelectedRef.current = adjacencySet;

    setSelectedNode(node);
    const connected: SimNode[] = [];
    for (const edge of edgesRef.current) {
      const src = edge.source as SimNode;
      const tgt = edge.target as SimNode;
      if (src.id === highlightedNodeId) connected.push(tgt);
      if (tgt.id === highlightedNodeId) connected.push(src);
    }
    connected.sort((a, b) => b.size - a.size);
    setConnectedNodes(connected.slice(0, 12));
    needsRedrawRef.current = true;

    // Reheat sim so the draw loop stays alive during the zoom transition
    simRef.current?.alpha(0.1).restart();
  }, [highlightedNodeId]);

  // Close info panel
  const handleClosePanel = useCallback(() => {
    selectedRef.current = null;
    connectedToSelectedRef.current = new Set();
    needsRedrawRef.current = true;
    setSelectedNode(null);
    setConnectedNodes([]);
    onNodeSelect(null);
  }, [onNodeSelect]);

  // Select a node by ID (for clicking connection tags in the panel)
  const selectNodeById = useCallback((nodeId: string) => {
    const node = nodesRef.current.find((n) => n.id === nodeId);
    if (!node) return;

    selectedRef.current = nodeId;

    // Recompute adjacency
    const adj = new Set<string>([nodeId]);
    for (const e of edgesRef.current) {
      const src = (e.source as SimNode).id;
      const tgt = (e.target as SimNode).id;
      if (src === nodeId) adj.add(tgt);
      if (tgt === nodeId) adj.add(src);
    }
    connectedToSelectedRef.current = adj;

    setSelectedNode(node);
    const connected: SimNode[] = [];
    for (const e of edgesRef.current) {
      const src = e.source as SimNode;
      const tgt = e.target as SimNode;
      if (src.id === nodeId) connected.push(tgt);
      if (tgt.id === nodeId) connected.push(src);
    }
    connected.sort((a, b) => b.size - a.size);
    setConnectedNodes(connected.slice(0, 12));

    onNodeSelect(nodeId);
    needsRedrawRef.current = true;

    // Zoom to the node
    if (node.x !== undefined && node.y !== undefined && canvasRef.current && zoomBehaviorRef.current) {
      const canvas = canvasRef.current;
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      const targetK = 1.5;
      const targetX = width / 2 - node.x * targetK;
      const targetY = height / 2 - node.y * targetK;
      d3.select(canvas)
        .transition()
        .duration(600)
        .call(
          zoomBehaviorRef.current.transform,
          d3.zoomIdentity.translate(targetX, targetY).scale(targetK),
        );
    }
  }, [onNodeSelect]);

  if (nodes.length === 0) {
    return (
      <div className="force-graph">
        <div className="force-graph-empty">No entity data available</div>
      </div>
    );
  }

  return (
    <div className="force-graph" ref={containerRef}>
      <canvas ref={canvasRef} className="force-graph-canvas" />

      {/* Legend — clickable type filters */}
      <div className="force-graph-legend">
        {ENTITY_TYPES.map((type) => {
          const isHidden = hiddenTypes.has(type);
          return (
            <button
              key={type}
              className={`force-graph-legend-item ${isHidden ? 'force-graph-legend-item--hidden' : ''}`}
              onClick={() => onToggleType(type)}
            >
              <div
                className="force-graph-legend-dot"
                style={{
                  backgroundColor: isHidden ? 'transparent' : TYPE_COLORS[type],
                  borderColor: TYPE_COLORS[type],
                }}
              />
              <span className="force-graph-legend-label">{type}</span>
            </button>
          );
        })}
      </div>

      {/* Hover Tooltip */}
      {tooltip && (
        <div
          className={`force-graph-tooltip force-graph-tooltip--visible`}
          style={
            {
              left: `${tooltip.x + 12}px`,
              top: `${tooltip.y - 8}px`,
            } as CSSProperties
          }
        >
          <div className="force-graph-tooltip-label">{tooltip.node.label}</div>
          <div
            className="force-graph-tooltip-type"
            style={{ color: TYPE_COLORS[tooltip.node.type] }}
          >
            {tooltip.node.type}
          </div>
          <div className="force-graph-tooltip-stat">
            {tooltip.node.size} mention{tooltip.node.size !== 1 ? 's' : ''}
          </div>
        </div>
      )}

      {/* Selected Node Info Panel */}
      {selectedNode && (() => {
        const nodeAppearances = appearances.get(selectedNode.id) ?? [];
        const totalMentions = nodeAppearances.reduce((sum, a) => sum + a.mentions, 0);
        const years = nodeAppearances.map((a) => a.year);
        const yearRange = years.length > 0
          ? years[0] === years[years.length - 1]
            ? String(years[0])
            : `${years[0]}–${years[years.length - 1]}`
          : '—';

        return (
          <div className="force-graph-info-panel">
            <div className="force-graph-info-panel-header">
              <div className="force-graph-info-panel-name">
                {selectedNode.label}
              </div>
              <button
                className="force-graph-info-panel-close"
                onClick={handleClosePanel}
                aria-label="Close panel"
              >
                x
              </button>
            </div>
            <div
              className="force-graph-info-panel-type"
              style={{
                color: TYPE_COLORS[selectedNode.type],
                backgroundColor: TYPE_COLORS_DIM[selectedNode.type],
              }}
            >
              {selectedNode.type}
            </div>

            <div className="force-graph-info-panel-stats">
              <div className="force-graph-info-panel-stat">
                <span className="force-graph-info-panel-stat-label">
                  Total mentions
                </span>
                <span className="force-graph-info-panel-stat-value">
                  {totalMentions}
                </span>
              </div>
              <div className="force-graph-info-panel-stat">
                <span className="force-graph-info-panel-stat-label">
                  Speeches
                </span>
                <span className="force-graph-info-panel-stat-value">
                  {nodeAppearances.length}
                </span>
              </div>
              <div className="force-graph-info-panel-stat">
                <span className="force-graph-info-panel-stat-label">
                  Years
                </span>
                <span className="force-graph-info-panel-stat-value">
                  {yearRange}
                </span>
              </div>
              <div className="force-graph-info-panel-stat">
                <span className="force-graph-info-panel-stat-label">
                  Connections
                </span>
                <span className="force-graph-info-panel-stat-value">
                  {connectedNodes.length}
                </span>
              </div>
            </div>

            {/* Per-speech breakdown */}
            {nodeAppearances.length > 0 && (
              <div className="force-graph-info-panel-section">
                <div className="force-graph-info-panel-section-title">
                  Mentioned by
                </div>
                <div className="force-graph-info-panel-appearances">
                  {nodeAppearances.map((a) => (
                    <button
                      key={a.speechId}
                      className="force-graph-info-panel-appearance"
                      onClick={() => navigate(`/speech/${a.speechId}?entity=${encodeURIComponent(selectedNode.label)}`)}
                    >
                      <span className="force-graph-info-panel-appearance-year">
                        {a.year}
                      </span>
                      <span className="force-graph-info-panel-appearance-president">
                        {a.president}
                      </span>
                      <span className="force-graph-info-panel-appearance-count">
                        {a.mentions}x
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Top connections */}
            {connectedNodes.length > 0 && (
              <div className="force-graph-info-panel-section">
                <div className="force-graph-info-panel-section-title">
                  Top connections
                </div>
                <div className="force-graph-info-panel-connections-list">
                  {connectedNodes.map((cn) => (
                    <button
                      key={cn.id}
                      className="force-graph-info-panel-connection-tag"
                      onClick={() => selectNodeById(cn.id)}
                    >
                      {cn.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        );
      })()}
    </div>
  );
}
