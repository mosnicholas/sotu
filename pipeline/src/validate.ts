/**
 * Validation — Check all pipeline outputs for referential integrity
 * and generate corpus statistics.
 *
 * Usage: npx tsx src/validate.ts
 */

import * as fs from "node:fs/promises";
import * as path from "node:path";
import { SPEECH_SUBSET } from "./speech-subset.js";

// ---------------------------------------------------------------------------
// Config
// ---------------------------------------------------------------------------

const scriptDir = import.meta.dirname;
const repoRoot = path.resolve(scriptDir, "../..");
const metadataPath = path.join(repoRoot, "data", "metadata", "speeches_metadata.json");
const extractionsDir = path.join(repoRoot, "data", "speeches", "extractions");
const taxonomyPath = path.join(repoRoot, "data", "taxonomy", "themes.json");
const matrixPath = path.join(repoRoot, "data", "scores", "speech_theme_matrix.json");
const registryPath = path.join(repoRoot, "data", "entities", "entity_registry.json");
const mentionsPath = path.join(repoRoot, "data", "entities", "entity_mentions.json");
const correlationsPath = path.join(repoRoot, "data", "relationships", "theme_correlations.json");
const graphPath = path.join(repoRoot, "data", "relationships", "entity_graph.json");
const statsPath = path.join(repoRoot, "data", "metadata", "corpus_stats.json");

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

let errors = 0;
let warnings = 0;

function error(msg: string): void {
  console.error(`  [ERROR] ${msg}`);
  errors++;
}

function warn(msg: string): void {
  console.warn(`  [WARN]  ${msg}`);
  warnings++;
}

function ok(msg: string): void {
  console.log(`  [OK]    ${msg}`);
}

async function fileExists(filePath: string): Promise<boolean> {
  try {
    await fs.access(filePath);
    return true;
  } catch {
    return false;
  }
}

async function readJson<T>(filePath: string): Promise<T | null> {
  try {
    const raw = await fs.readFile(filePath, "utf-8");
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------------------
// Validation
// ---------------------------------------------------------------------------

async function main(): Promise<void> {
  console.log("=== Validation ===\n");

  // 1. Check metadata
  console.log("1. Metadata");
  const metadata = await readJson<Array<{ id: string; year: number; president: string }>>(metadataPath);
  if (!metadata) {
    error("speeches_metadata.json not found or invalid");
  } else {
    ok(`${metadata.length} speeches in metadata`);
  }

  // 2. Check extractions
  console.log("\n2. Extractions");
  let extractionCount = 0;
  const extractedIds: string[] = [];
  for (const id of SPEECH_SUBSET) {
    const filePath = path.join(extractionsDir, `${id}.json`);
    if (await fileExists(filePath)) {
      const data = await readJson<{ speechId: string; topics: unknown[]; entities: unknown[] }>(filePath);
      if (data) {
        if (data.speechId !== id) {
          warn(`${id}: speechId mismatch (got "${data.speechId}")`);
        }
        if (!data.topics?.length) warn(`${id}: no topics`);
        if (!data.entities?.length) warn(`${id}: no entities`);
        extractionCount++;
        extractedIds.push(id);
      } else {
        error(`${id}: extraction file exists but invalid JSON`);
      }
    } else {
      error(`${id}: extraction file missing`);
    }
  }
  ok(`${extractionCount}/${SPEECH_SUBSET.length} extractions present`);

  // 3. Check taxonomy
  console.log("\n3. Taxonomy");
  const taxonomy = await readJson<{ themes: Array<{ id: string; children: unknown[] }> }>(taxonomyPath);
  if (!taxonomy) {
    error("themes.json not found or invalid");
  } else {
    const topLevel = taxonomy.themes.length;
    const subThemes = taxonomy.themes.reduce(
      (sum, t) => sum + (Array.isArray(t.children) ? t.children.length : 0),
      0,
    );
    if (topLevel < 10) warn(`Only ${topLevel} top-level themes (expected 15-25)`);
    ok(`${topLevel} top-level themes, ${subThemes} sub-themes`);
  }

  // 4. Check score matrix
  console.log("\n4. Score Matrix");
  const matrix = await readJson<Record<string, Record<string, number>>>(matrixPath);
  if (!matrix) {
    error("speech_theme_matrix.json not found or invalid");
  } else {
    const speechCount = Object.keys(matrix).length;
    ok(`${speechCount} speeches scored`);

    // Check each extracted speech has scores
    for (const id of extractedIds) {
      if (!matrix[id]) {
        warn(`${id}: has extraction but no scores`);
      }
    }
  }

  // 5. Check entity registry
  console.log("\n5. Entity Registry");
  const registry = await readJson<{ entities: Array<{ id: string; canonicalName: string }> }>(registryPath);
  if (!registry) {
    error("entity_registry.json not found or invalid");
  } else {
    ok(`${registry.entities.length} resolved entities`);
  }

  // 6. Check entity mentions
  console.log("\n6. Entity Mentions");
  const mentions = await readJson<Record<string, unknown[]>>(mentionsPath);
  if (!mentions) {
    error("entity_mentions.json not found or invalid");
  } else {
    ok(`${Object.keys(mentions).length} speeches with entity mentions`);
  }

  // 7. Check theme correlations
  console.log("\n7. Theme Correlations");
  const correlations = await readJson<Array<{ themeIdA: string; themeIdB: string }>>(correlationsPath);
  if (!correlations) {
    error("theme_correlations.json not found or invalid");
  } else {
    ok(`${correlations.length} theme-pair correlations`);
  }

  // 8. Check entity graph
  console.log("\n8. Entity Graph");
  const graph = await readJson<{ nodes: unknown[]; edges: unknown[] }>(graphPath);
  if (!graph) {
    error("entity_graph.json not found or invalid");
  } else {
    ok(`${graph.nodes.length} nodes, ${graph.edges.length} edges`);
  }

  // 9. Generate corpus stats
  console.log("\n9. Corpus Stats");
  const stats = {
    generatedAt: new Date().toISOString(),
    subsetSize: SPEECH_SUBSET.length,
    totalSpeeches: metadata?.length || 0,
    extractionsCompleted: extractionCount,
    taxonomyThemes: taxonomy?.themes.length || 0,
    taxonomySubThemes: taxonomy?.themes.reduce(
      (sum, t) => sum + (Array.isArray(t.children) ? t.children.length : 0),
      0,
    ) || 0,
    scoredSpeeches: matrix ? Object.keys(matrix).length : 0,
    resolvedEntities: registry?.entities.length || 0,
    speechesWithMentions: mentions ? Object.keys(mentions).length : 0,
    themeCorrelations: correlations?.length || 0,
    entityGraphNodes: graph?.nodes.length || 0,
    entityGraphEdges: graph?.edges.length || 0,
    yearRange: {
      min: Math.min(...(SPEECH_SUBSET.map((id) => parseInt(id.split("-")[0], 10)))),
      max: Math.max(...(SPEECH_SUBSET.map((id) => parseInt(id.split("-")[0], 10)))),
    },
    speechIds: SPEECH_SUBSET,
  };

  await fs.writeFile(statsPath, JSON.stringify(stats, null, 2) + "\n", "utf-8");
  ok(`Corpus stats saved to ${statsPath}`);

  // Summary
  console.log("\n=== Validation Summary ===");
  console.log(`Errors:   ${errors}`);
  console.log(`Warnings: ${warnings}`);

  if (errors > 0) {
    console.log("\nValidation FAILED — fix errors above before proceeding.");
    process.exit(1);
  } else if (warnings > 0) {
    console.log("\nValidation PASSED with warnings.");
  } else {
    console.log("\nValidation PASSED — all checks OK.");
  }
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
