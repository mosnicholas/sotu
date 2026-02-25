/**
 * Pass 3 — Score each speech against the canonical theme taxonomy.
 * For each speech, call Claude to assign relevance scores (0-1) for every
 * theme in the taxonomy. Scores should roughly sum to 1.0.
 *
 * Usage: npx tsx src/pass3-scoring.ts
 */

import "dotenv/config";
import * as fs from "node:fs/promises";
import * as path from "node:path";
import pLimit from "p-limit";
import Anthropic from "@anthropic-ai/sdk";
import { SPEECH_SUBSET } from "./speech-subset.js";

const scriptDir = import.meta.dirname;
const repoRoot = path.resolve(scriptDir, "../..");

// ---------------------------------------------------------------------------
// Config
// ---------------------------------------------------------------------------

const MODEL = process.env.LLM_MODEL || "claude-sonnet-4-6";
const CONCURRENCY = 20;
const MAX_RETRIES = 3;
const extractionsDir = path.join(repoRoot, "data", "speeches", "extractions");
const taxonomyPath = path.join(repoRoot, "data", "taxonomy", "themes.json");
const scoresDir = path.join(repoRoot, "data", "scores");
const matrixPath = path.join(scoresDir, "speech_theme_matrix.json");

const client = new Anthropic();

async function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface ThemeNode {
  id: string;
  name: string;
  description: string;
  children: ThemeNode[];
}

interface ThemeTaxonomy {
  themes: ThemeNode[];
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function flattenThemes(themes: ThemeNode[]): Array<{ id: string; name: string; description: string }> {
  const result: Array<{ id: string; name: string; description: string }> = [];
  for (const theme of themes) {
    result.push({ id: theme.id, name: theme.name, description: theme.description });
    if (theme.children?.length) {
      result.push(...flattenThemes(theme.children));
    }
  }
  return result;
}

// The system prompt with taxonomy is identical across all speech scoring calls
// and gets cached via cache_control.
function buildSystemPrompt(
  flatThemes: Array<{ id: string; name: string; description: string }>,
): string {
  const themeList = flatThemes
    .map((t) => `  - "${t.id}": ${t.name} — ${t.description}`)
    .join("\n");

  return `You are a political historian scoring a State of the Union address against a thematic taxonomy.

**Theme taxonomy (score each of these):**
${themeList}

**Instructions:**
- For EVERY theme ID listed above, assign a relevance score from 0.0 to 1.0.
- 0.0 = not discussed at all in this speech.
- 1.0 = a dominant, central theme of the speech.
- The scores across all TOP-LEVEL themes should roughly sum to 1.0 (representing the proportion of the speech devoted to each area).
- Sub-theme scores should represent the proportion within their parent theme.
- Be precise: most themes in any given speech will score low (0.0-0.1). Only a few should score high.

**Output format:** Return ONLY valid JSON (no markdown fences) — a flat object mapping theme IDs to scores:
{
  "theme-id": 0.15,
  "theme-id/sub-theme-id": 0.08,
  ...
}`;
}

function buildUserMessage(
  speechSummary: string,
  topicNames: string[],
): string {
  return `**Speech summary:** ${speechSummary}

**Topics discovered in this speech:** ${topicNames.join(", ")}`;
}

// ---------------------------------------------------------------------------
// Scoring logic
// ---------------------------------------------------------------------------

async function scoreSpeech(
  speechId: string,
  systemPrompt: string,
  expectedThemeCount: number,
): Promise<Record<string, number> | null> {
  // Load extraction
  const extractionPath = path.join(extractionsDir, `${speechId}.json`);
  let extraction: { summary: string; topics: Array<{ name: string }> };
  try {
    const raw = await fs.readFile(extractionPath, "utf-8");
    extraction = JSON.parse(raw);
  } catch {
    console.warn(`  [skip] ${speechId} — no extraction found`);
    return null;
  }

  if (!Array.isArray(extraction.topics)) {
    console.warn(`  [skip] ${speechId} — extraction has no valid topics array`);
    return null;
  }

  const topicNames = extraction.topics.map((t) => t.name);
  const userMessage = buildUserMessage(extraction.summary, topicNames);

  for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
    try {
      const stream = client.messages.stream({
        model: MODEL,
        max_tokens: 8192,
        system: [
          {
            type: "text" as const,
            text: systemPrompt,
            cache_control: { type: "ephemeral" as const },
          },
        ],
        messages: [{ role: "user", content: userMessage }],
      });
      const response = await stream.finalMessage();

      const textBlock = response.content.find((b) => b.type === "text");
      if (!textBlock || textBlock.type !== "text") {
        throw new Error("No text content in response");
      }

      let jsonStr = textBlock.text.trim();
      if (jsonStr.startsWith("```")) {
        jsonStr = jsonStr.replace(/^```(?:json)?\n?/, "").replace(/\n?```$/, "");
      }

      const rawScores = JSON.parse(jsonStr) as Record<string, unknown>;

      // Validate and filter: keep only entries with numeric values in [0, 1]
      const scores: Record<string, number> = {};
      for (const [key, value] of Object.entries(rawScores)) {
        if (typeof value === "number" && value >= 0 && value <= 1) {
          scores[key] = value;
        }
      }

      // Basic validation
      const scoreCount = Object.keys(scores).length;
      if (scoreCount < expectedThemeCount * 0.5) {
        throw new Error(`Too few scores: got ${scoreCount}, expected ~${expectedThemeCount}`);
      }

      console.log(`  [done] ${speechId} — ${scoreCount} theme scores`);
      return scores;
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (attempt < MAX_RETRIES) {
        const backoff = 1000 * Math.pow(2, attempt - 1);
        console.warn(`  [retry ${attempt}/${MAX_RETRIES}] ${speechId}: ${msg} — retrying in ${backoff}ms`);
        await delay(backoff);
      } else {
        console.error(`  [FAILED] ${speechId}: ${msg}`);
        return null;
      }
    }
  }
  return null;
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

async function main(): Promise<void> {
  console.log("=== Pass 3: Theme Scoring ===\n");

  // Load taxonomy
  const taxonomyRaw = await fs.readFile(taxonomyPath, "utf-8");
  const taxonomy: ThemeTaxonomy = JSON.parse(taxonomyRaw);
  const flatThemes = flattenThemes(taxonomy.themes);
  const systemPrompt = buildSystemPrompt(flatThemes);
  console.log(`Taxonomy: ${flatThemes.length} themes (flat)`);
  console.log(`Speeches: ${SPEECH_SUBSET.length}`);
  console.log(`Prompt caching: enabled (taxonomy cached across all scoring calls)\n`);

  await fs.mkdir(scoresDir, { recursive: true });

  // Score with p-limit concurrency
  const matrix: Record<string, Record<string, number>> = {};
  const limit = pLimit(CONCURRENCY);

  const results = await Promise.all(
    SPEECH_SUBSET.map((id) =>
      limit(async () => {
        const scores = await scoreSpeech(id, systemPrompt, flatThemes.length);
        return { id, scores };
      }),
    ),
  );

  for (const { id, scores } of results) {
    if (scores) {
      matrix[id] = scores;
    }
  }

  await fs.writeFile(matrixPath, JSON.stringify(matrix, null, 2) + "\n", "utf-8");
  console.log(`\nSaved matrix (${Object.keys(matrix).length} speeches) to ${matrixPath}`);
  console.log("\n=== Pass 3 Complete ===\n");
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
