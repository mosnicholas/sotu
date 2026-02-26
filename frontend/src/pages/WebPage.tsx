// ---------------------------------------------------------------------------
// WebPage — "The Web" — Knowledge graph / entity network view
// ---------------------------------------------------------------------------
//
// A force-directed network graph where nodes are entities and edges represent
// co-occurrence within speeches. Supports time filtering, search, and node
// selection with connection highlighting.
// ---------------------------------------------------------------------------

import { useState, useCallback, useMemo, useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router';
import { useGraphData } from '@/components/web/useGraphData';
import { ForceGraph } from '@/components/web/ForceGraph';
import { WebControls } from '@/components/web/WebControls';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import type { EntityType } from '@/types/data';
import './WebPage.css';

function WebPage() {
  const { data, loading, error } = useGraphData();
  const [searchParams] = useSearchParams();
  // Derive min/max year from loaded metadata
  const minYear = useMemo(() => {
    if (!data?.metadata.length) return 1790;
    return Math.min(...data.metadata.map((m) => m.year));
  }, [data]);
  const maxYear = useMemo(() => {
    if (!data?.metadata.length) return 2024;
    return Math.max(...data.metadata.map((m) => m.year));
  }, [data]);

  // Time filter state
  const [yearFrom, setYearFrom] = useState(1790);
  const [yearTo, setYearTo] = useState(2024);
  const initializedRef = useRef(false);

  // Initialize year bounds once data loads
  useEffect(() => {
    if (data && !initializedRef.current) {
      initializedRef.current = true;
      setYearFrom(minYear);
      setYearTo(maxYear);
    }
  }, [data, minYear, maxYear]);

  // Search/highlight state
  const [highlightedNodeId, setHighlightedNodeId] = useState<string | null>(
    null,
  );

  // Type filter state
  const [hiddenTypes, setHiddenTypes] = useState<Set<EntityType>>(new Set());

  // Read highlight param from URL (e.g., /web?highlight=congress)
  useEffect(() => {
    const highlightParam = searchParams.get('highlight');
    if (highlightParam && data) {
      // Find a matching node by ID
      const match = data.graph.nodes.find(
        (n) => n.id === highlightParam,
      );
      if (match) {
        setHighlightedNodeId(match.id);
      }
    }
  }, [searchParams, data]);

  // Compute active speech IDs based on year filter
  const activeSpeechIds = useMemo(() => {
    if (!data) return new Set<string>();
    // "All" means no filtering
    if (yearFrom <= minYear && yearTo >= maxYear) return new Set<string>();

    const ids = new Set<string>();
    for (const meta of data.metadata) {
      if (meta.year >= yearFrom && meta.year <= yearTo) {
        ids.add(meta.id);
      }
    }
    return ids;
  }, [data, yearFrom, yearTo]);

  // Count active nodes and edges for the stats display
  const { activeNodeCount, activeEdgeCount } = useMemo(() => {
    if (!data) return { activeNodeCount: 0, activeEdgeCount: 0 };

    const isAllTime = activeSpeechIds.size === 0;

    if (isAllTime) {
      return {
        activeNodeCount: data.graph.nodes.length,
        activeEdgeCount: data.graph.edges.length,
      };
    }

    // Edges active if they share a speech in the time window
    const activeNodeIds = new Set<string>();
    let edgeCount = 0;
    for (const edge of data.graph.edges) {
      const hasMatch = edge.speeches.some((s) => activeSpeechIds.has(s));
      if (hasMatch) {
        edgeCount++;
        activeNodeIds.add(edge.source);
        activeNodeIds.add(edge.target);
      }
    }

    return { activeNodeCount: activeNodeIds.size, activeEdgeCount: edgeCount };
  }, [data, activeSpeechIds]);

  const handleSearchSelect = useCallback((nodeId: string) => {
    setHighlightedNodeId(nodeId);
  }, []);

  const handleNodeSelect = useCallback((nodeId: string | null) => {
    // Clear search highlight when deselecting
    if (nodeId === null) {
      setHighlightedNodeId(null);
    }
  }, []);

  const handleReset = useCallback(() => {
    setYearFrom(minYear);
    setYearTo(maxYear);
    setHighlightedNodeId(null);
  }, [minYear, maxYear]);

  // Loading state
  if (loading) {
    return (
      <div className="web-page">
        <div className="web-page-loading">
          <LoadingSpinner size={40} />
          <p className="web-page-loading-text">Building entity network...</p>
        </div>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="web-page">
        <div className="web-page-error">
          <p>Failed to load graph data: {error}</p>
        </div>
      </div>
    );
  }

  if (!data) return null;

  return (
    <div className="web-page">
      <WebControls
        nodes={data.graph.nodes}
        activeNodeCount={activeNodeCount}
        activeEdgeCount={activeEdgeCount}
        yearFrom={yearFrom}
        yearTo={yearTo}
        onYearFromChange={setYearFrom}
        onYearToChange={setYearTo}
        onSearchSelect={handleSearchSelect}
        onReset={handleReset}
      />
      <div className="web-page-graph">
        <ForceGraph
          nodes={data.graph.nodes}
          edges={data.graph.edges}
          activeSpeechIds={activeSpeechIds}
          highlightedNodeId={highlightedNodeId}
          onNodeSelect={handleNodeSelect}
          hiddenTypes={hiddenTypes}
          onToggleType={(type) => {
            setHiddenTypes((prev) => {
              const next = new Set(prev);
              if (next.has(type)) {
                next.delete(type);
              } else {
                next.add(type);
              }
              return next;
            });
          }}
          appearances={data.appearances}
        />
      </div>
    </div>
  );
}

export default WebPage;
