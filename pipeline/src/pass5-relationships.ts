/**
 * Pass 5 — Compute theme correlations and entity co-occurrence graph.
 * Pure math, no LLM calls needed.
 *
 * Usage: npx tsx src/pass5-relationships.ts
 */

import * as fs from "node:fs/promises";
import * as path from "node:path";

// ---------------------------------------------------------------------------
// Config
// ---------------------------------------------------------------------------

const scriptDir = import.meta.dirname;
const repoRoot = path.resolve(scriptDir, "../..");
const taxonomyPath = path.join(repoRoot, "data", "taxonomy", "themes.json");
const matrixPath = path.join(repoRoot, "data", "scores", "speech_theme_matrix.json");
const registryPath = path.join(repoRoot, "data", "entities", "entity_registry.json");
const mentionsPath = path.join(repoRoot, "data", "entities", "entity_mentions.json");
const relationshipsDir = path.join(repoRoot, "data", "relationships");
const correlationsPath = path.join(relationshipsDir, "theme_correlations.json");
const graphPath = path.join(relationshipsDir, "entity_graph.json");

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface ThemeNode {
  id: string;
  name: string;
  children: ThemeNode[];
}

interface ThemeTaxonomy {
  themes: ThemeNode[];
}

type SpeechThemeMatrix = Record<string, Record<string, number>>;

interface ThemeCorrelation {
  themeIdA: string;
  themeIdB: string;
  correlation: number;
  coOccurrenceCount: number;
}

interface EntityRecord {
  id: string;
  canonicalName: string;
  type: string;
  totalMentions: number;
}

interface EntityMention {
  entityId: string;
  positions: number[];
  context: string;
}

type EntityMentionsMap = Record<string, EntityMention[]>;

interface EntityGraphNode {
  id: string;
  label: string;
  type: string;
  size: number;
}

interface EntityGraphEdge {
  source: string;
  target: string;
  weight: number;
  speeches: string[];
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function flattenThemeIds(themes: ThemeNode[]): string[] {
  const ids: string[] = [];
  for (const theme of themes) {
    ids.push(theme.id);
    if (theme.children?.length) {
      ids.push(...flattenThemeIds(theme.children));
    }
  }
  return ids;
}

/**
 * Compute Pearson correlation between two arrays of numbers.
 */
function pearsonCorrelation(x: number[], y: number[]): number {
  const n = x.length;
  if (n === 0) return 0;

  const meanX = x.reduce((a, b) => a + b, 0) / n;
  const meanY = y.reduce((a, b) => a + b, 0) / n;

  let numerator = 0;
  let denomX = 0;
  let denomY = 0;

  for (let i = 0; i < n; i++) {
    const dx = x[i] - meanX;
    const dy = y[i] - meanY;
    numerator += dx * dy;
    denomX += dx * dx;
    denomY += dy * dy;
  }

  const denom = Math.sqrt(denomX * denomY);
  if (denom === 0) return 0;
  return numerator / denom;
}

// ---------------------------------------------------------------------------
// Theme Correlations
// ---------------------------------------------------------------------------

async function computeThemeCorrelations(): Promise<ThemeCorrelation[]> {
  console.log("Computing theme correlations...");

  let taxonomyRaw: string;
  try {
    taxonomyRaw = await fs.readFile(taxonomyPath, "utf-8");
  } catch {
    throw new Error(`Cannot read taxonomy file: ${taxonomyPath} — Run pass2 before pass5`);
  }
  const taxonomy: ThemeTaxonomy = JSON.parse(taxonomyRaw);
  const themeIds = flattenThemeIds(taxonomy.themes);

  let matrixRaw: string;
  try {
    matrixRaw = await fs.readFile(matrixPath, "utf-8");
  } catch {
    throw new Error(`Cannot read score matrix: ${matrixPath} — Run pass3 before pass5`);
  }
  const matrix: SpeechThemeMatrix = JSON.parse(matrixRaw);
  const speechIds = Object.keys(matrix);

  console.log(`  ${themeIds.length} themes x ${speechIds.length} speeches`);

  // Build score vectors for each theme
  const vectors = new Map<string, number[]>();
  for (const themeId of themeIds) {
    vectors.set(
      themeId,
      speechIds.map((sid) => matrix[sid]?.[themeId] || 0),
    );
  }

  // Compute pairwise correlations (only top-level themes to keep manageable)
  const topLevelIds = taxonomy.themes.map((t) => t.id);
  const correlations: ThemeCorrelation[] = [];

  for (let i = 0; i < topLevelIds.length; i++) {
    for (let j = i + 1; j < topLevelIds.length; j++) {
      const idA = topLevelIds[i];
      const idB = topLevelIds[j];
      const vecA = vectors.get(idA) || [];
      const vecB = vectors.get(idB) || [];

      const correlation = pearsonCorrelation(vecA, vecB);

      // Count co-occurrences (both above threshold)
      const threshold = 0.05;
      let coOccurrenceCount = 0;
      for (let k = 0; k < speechIds.length; k++) {
        if ((vecA[k] || 0) > threshold && (vecB[k] || 0) > threshold) {
          coOccurrenceCount++;
        }
      }

      correlations.push({
        themeIdA: idA,
        themeIdB: idB,
        correlation: Math.round(correlation * 1000) / 1000,
        coOccurrenceCount,
      });
    }
  }

  // Sort by absolute correlation descending
  correlations.sort((a, b) => Math.abs(b.correlation) - Math.abs(a.correlation));

  console.log(`  ${correlations.length} theme-pair correlations computed`);
  return correlations;
}

// ---------------------------------------------------------------------------
// Entity Co-occurrence Graph
// ---------------------------------------------------------------------------

async function computeEntityGraph(): Promise<{ nodes: EntityGraphNode[]; edges: EntityGraphEdge[] }> {
  console.log("Computing entity co-occurrence graph...");

  let registryRaw: string;
  try {
    registryRaw = await fs.readFile(registryPath, "utf-8");
  } catch {
    throw new Error(`Cannot read entity registry: ${registryPath} — Run pass4 before pass5`);
  }
  const registry: { entities: EntityRecord[] } = JSON.parse(registryRaw);

  let mentionsRaw: string;
  try {
    mentionsRaw = await fs.readFile(mentionsPath, "utf-8");
  } catch {
    throw new Error(`Cannot read entity mentions: ${mentionsPath} — Run pass4 before pass5`);
  }
  const mentionsMap: EntityMentionsMap = JSON.parse(mentionsRaw);

  // Build nodes from registry
  const nodes: EntityGraphNode[] = registry.entities.map((e) => ({
    id: e.id,
    label: e.canonicalName,
    type: e.type,
    size: e.totalMentions,
  }));

  console.log(`  ${nodes.length} entity nodes`);

  // Build edges from co-occurrence
  const edgeMap = new Map<string, { source: string; target: string; weight: number; speeches: string[] }>();

  for (const [speechId, mentions] of Object.entries(mentionsMap)) {
    const entityIds = mentions.map((m) => m.entityId);
    const unique = [...new Set(entityIds)];

    // All pairs of entities in this speech
    for (let i = 0; i < unique.length; i++) {
      for (let j = i + 1; j < unique.length; j++) {
        const [a, b] = [unique[i], unique[j]].sort();
        const key = `${a}::${b}`;
        const existing = edgeMap.get(key);
        if (existing) {
          existing.weight++;
          existing.speeches.push(speechId);
        } else {
          edgeMap.set(key, { source: a, target: b, weight: 1, speeches: [speechId] });
        }
      }
    }
  }

  const edges: EntityGraphEdge[] = [...edgeMap.values()];
  edges.sort((a, b) => b.weight - a.weight);

  console.log(`  ${edges.length} co-occurrence edges`);

  return { nodes, edges };
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

async function main(): Promise<void> {
  console.log("=== Pass 5: Relationships ===\n");

  await fs.mkdir(relationshipsDir, { recursive: true });

  const correlations = await computeThemeCorrelations();
  await fs.writeFile(correlationsPath, JSON.stringify(correlations, null, 2) + "\n", "utf-8");
  console.log(`  Saved to ${correlationsPath}\n`);

  const graph = await computeEntityGraph();
  await fs.writeFile(graphPath, JSON.stringify(graph, null, 2) + "\n", "utf-8");
  console.log(`  Saved to ${graphPath}\n`);

  console.log("=== Pass 5 Complete ===\n");
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
