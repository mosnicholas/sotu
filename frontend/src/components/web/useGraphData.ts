// ---------------------------------------------------------------------------
// useGraphData — Builds a force graph from speech extractions
// ---------------------------------------------------------------------------
//
// Loads all available speech extractions, then constructs an EntityGraph by:
//   1. Collecting all entities across speeches into nodes (sized by mentions)
//   2. Creating edges between entities that co-occur in the same speech
//   3. Assigning edge weight = number of shared speeches
// ---------------------------------------------------------------------------

import { useEffect, useState } from 'react';
import type {
  EntityAppearance,
  EntityGraph,
  EntityGraphNode,
  EntityGraphEdge,
  EntityMentionsMap,
  EntityType,
  SpeechExtraction,
  SpeechMetadata,
} from '@/types/data';
import {
  loadEntityGraph,
  loadEntityMentions,
  loadSpeechExtractions,
  loadSpeechMetadata,
} from '@/lib/data-loader';

/** The 21 speeches in the data subset */
const SPEECH_IDS = [
  '1790-george-washington',
  '1801-thomas-jefferson',
  '1823-james-monroe',
  '1845-james-k-polk',
  '1862-abraham-lincoln',
  '1865-andrew-johnson',
  '1877-rutherford-b-hayes',
  '1901-theodore-roosevelt',
  '1906-theodore-roosevelt',
  '1913-woodrow-wilson',
  '1934-franklin-d-roosevelt',
  '1942-franklin-d-roosevelt',
  '1947-harry-s-truman',
  '1962-john-f-kennedy',
  '1970-richard-nixon',
  '1981-jimmy-carter',
  '1986-ronald-reagan',
  '1996-william-j-clinton',
  '2003-george-w-bush',
  '2015-barack-obama',
  '2024-joseph-r-biden-jr',
];

/** Normalize entity names for deduplication */
function normalizeId(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

/** Build an EntityGraph from raw speech extractions */
function buildGraphFromExtractions(
  extractions: Record<string, SpeechExtraction>,
): EntityGraph {
  // Track nodes: id -> { label, type, totalMentions, speeches[] }
  const nodeMap = new Map<
    string,
    {
      label: string;
      type: EntityType;
      totalMentions: number;
      speeches: Set<string>;
    }
  >();

  // Collect entities from each speech
  for (const [speechId, extraction] of Object.entries(extractions)) {
    for (const entity of extraction.entities) {
      const id = normalizeId(entity.name);
      const existing = nodeMap.get(id);
      if (existing) {
        existing.totalMentions += entity.mentions;
        existing.speeches.add(speechId);
      } else {
        nodeMap.set(id, {
          label: entity.name,
          type: entity.type,
          totalMentions: entity.mentions,
          speeches: new Set([speechId]),
        });
      }
    }
  }

  // Build nodes array
  const nodes: EntityGraphNode[] = [];
  for (const [id, data] of nodeMap) {
    nodes.push({
      id,
      label: data.label,
      type: data.type,
      size: data.totalMentions,
    });
  }

  // Build edges: for each pair of entities that share a speech
  const edgeMap = new Map<
    string,
    { source: string; target: string; weight: number; speeches: Set<string> }
  >();

  // Group entities by speech for efficient pairing
  const speechEntities = new Map<string, string[]>();
  for (const [id, data] of nodeMap) {
    for (const speechId of data.speeches) {
      const list = speechEntities.get(speechId);
      if (list) {
        list.push(id);
      } else {
        speechEntities.set(speechId, [id]);
      }
    }
  }

  // For each speech, create edges between all entity pairs
  for (const [speechId, entityIds] of speechEntities) {
    for (let i = 0; i < entityIds.length; i++) {
      for (let j = i + 1; j < entityIds.length; j++) {
        const a = entityIds[i];
        const b = entityIds[j];
        const key = a < b ? `${a}|${b}` : `${b}|${a}`;
        const existing = edgeMap.get(key);
        if (existing) {
          existing.weight++;
          existing.speeches.add(speechId);
        } else {
          edgeMap.set(key, {
            source: a < b ? a : b,
            target: a < b ? b : a,
            weight: 1,
            speeches: new Set([speechId]),
          });
        }
      }
    }
  }

  const edges: EntityGraphEdge[] = [];
  for (const data of edgeMap.values()) {
    edges.push({
      source: data.source,
      target: data.target,
      weight: data.weight,
      speeches: Array.from(data.speeches),
    });
  }

  return { nodes, edges };
}

/** Build a map of entityId -> per-speech appearances from entity_mentions.json (all 246 speeches) */
function buildAppearancesFromMentions(
  entityMentions: EntityMentionsMap,
  metadata: SpeechMetadata[],
): Map<string, EntityAppearance[]> {
  const metaById = new Map(metadata.map((m) => [m.id, m]));
  const map = new Map<string, EntityAppearance[]>();

  for (const [speechId, mentions] of Object.entries(entityMentions)) {
    const meta = metaById.get(speechId);
    if (!meta) continue;

    // Aggregate mention counts per entity within this speech
    // (same entityId can appear multiple times with different context/aliases)
    const entityCounts = new Map<string, number>();
    for (const mention of mentions) {
      const prev = entityCounts.get(mention.entityId) ?? 0;
      entityCounts.set(mention.entityId, prev + mention.positions.length);
    }

    for (const [entityId, mentionCount] of entityCounts) {
      const appearance: EntityAppearance = {
        speechId,
        year: meta.year,
        president: meta.president,
        mentions: mentionCount,
      };
      const list = map.get(entityId);
      if (list) {
        list.push(appearance);
      } else {
        map.set(entityId, [appearance]);
      }
    }
  }

  // Sort each entity's appearances by year
  for (const list of map.values()) {
    list.sort((a, b) => a.year - b.year);
  }

  return map;
}

export interface GraphData {
  graph: EntityGraph;
  metadata: SpeechMetadata[];
  extractions: Record<string, SpeechExtraction>;
  /** entityId -> per-speech appearances (year, president, mentions) */
  appearances: Map<string, EntityAppearance[]>;
}

export function useGraphData(): {
  data: GraphData | null;
  loading: boolean;
  error: string | null;
} {
  const [data, setData] = useState<GraphData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        // Load metadata, entity graph, and entity mentions (all 246 speeches) in parallel
        const [metadata, graph, entityMentions] = await Promise.all([
          loadSpeechMetadata(),
          loadEntityGraph().catch(() => null),
          loadEntityMentions(),
        ]);

        if (cancelled) return;

        // Build appearances from entity_mentions.json (covers all speeches)
        const appearances = buildAppearancesFromMentions(entityMentions, metadata);

        if (graph && graph.nodes.length > 0) {
          // Load extractions for fallback data (e.g. entity types)
          const extractions = await loadSpeechExtractions(SPEECH_IDS);
          if (cancelled) return;
          setData({ graph, metadata, extractions, appearances });
        } else {
          // Fall back: build graph from extractions
          const extractions = await loadSpeechExtractions(SPEECH_IDS);
          if (cancelled) return;
          const builtGraph = buildGraphFromExtractions(extractions);
          setData({ graph: builtGraph, metadata, extractions, appearances });
        }
      } catch (err) {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : String(err));
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, []);

  return { data, loading, error };
}
