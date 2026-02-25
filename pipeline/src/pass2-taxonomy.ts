/**
 * Pass 2 — Synthesize a canonical theme taxonomy from all Pass 1 extractions.
 * Reads all extraction files, sends discovered topics to Claude, and produces
 * a hierarchical taxonomy of 15-25 top-level themes with sub-themes.
 *
 * Usage: npx tsx src/pass2-taxonomy.ts
 */

import * as fs from "node:fs/promises";
import * as path from "node:path";
import dotenv from "dotenv";

const scriptDir = import.meta.dirname;
const repoRoot = path.resolve(scriptDir, "../..");
dotenv.config({ path: path.join(repoRoot, ".env") });

import Anthropic from "@anthropic-ai/sdk";
import { SPEECH_SUBSET } from "./speech-subset.js";

// ---------------------------------------------------------------------------
// Config
// ---------------------------------------------------------------------------

const MODEL = process.env.LLM_MODEL || "claude-sonnet-4-6";
const MAX_RETRIES = 3;
const extractionsDir = path.join(repoRoot, "data", "speeches", "extractions");
const taxonomyDir = path.join(repoRoot, "data", "taxonomy");
const taxonomyPath = path.join(taxonomyDir, "themes.json");

const client = new Anthropic();

async function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

async function main(): Promise<void> {
  console.log("=== Pass 2: Taxonomy Synthesis ===\n");

  // 1. Collect all topics from extractions
  const allTopics: Array<{ speechId: string; year: number; topics: Array<{ name: string; relevance: number }> }> = [];

  for (const id of SPEECH_SUBSET) {
    const filePath = path.join(extractionsDir, `${id}.json`);
    try {
      const raw = await fs.readFile(filePath, "utf-8");
      const extraction = JSON.parse(raw);
      const year = parseInt(id.split("-")[0], 10);
      allTopics.push({
        speechId: id,
        year,
        topics: extraction.topics || [],
      });
    } catch {
      console.warn(`  [skip] Could not read extraction for ${id}`);
    }
  }

  console.log(`Loaded topics from ${allTopics.length} speeches`);

  // 2. Build the prompt
  const topicSummary = allTopics
    .map((s) => {
      const topicList = s.topics.map((t) => {
        const relevance = typeof t.relevance === "number" ? t.relevance : 0.5;
        return `${t.name} (${relevance.toFixed(2)})`;
      }).join(", ");
      return `${s.year} (${s.speechId}): ${topicList}`;
    })
    .join("\n");

  const prompt = `You are a political historian creating a comprehensive thematic taxonomy for analyzing 230+ years of State of the Union addresses (1790-2024).

Below are the topics discovered by open-ended analysis of ${allTopics.length} speeches spanning the full timeline. Your job is to synthesize these into a canonical hierarchical taxonomy.

**Discovered topics by speech:**
${topicSummary}

**Requirements:**
1. Create 15-25 top-level themes that cover ALL major areas of presidential discourse across American history.
2. Each top-level theme should have 2-6 sub-themes that capture important distinctions.
3. Theme IDs must be kebab-case (e.g., "national-defense", "economic-policy/trade").
4. Sub-theme IDs must include the parent as a prefix with "/" separator (e.g., "national-defense/military-strength").
5. Every theme needs a clear, concise name and a 1-2 sentence description.
6. The taxonomy should be timeless — themes should work for speeches from 1790 through 2024.
7. Include both perennial themes (economy, defense) and era-specific themes that still appear across multiple periods (e.g., westward expansion maps to territorial/geographic themes).

**Output format:** Return ONLY valid JSON (no markdown fences) matching this structure:
{
  "themes": [
    {
      "id": "theme-id",
      "name": "Theme Name",
      "description": "What this theme covers...",
      "children": [
        {
          "id": "theme-id/sub-theme-id",
          "name": "Sub-Theme Name",
          "description": "What this sub-theme covers...",
          "parentId": "theme-id",
          "children": []
        }
      ]
    }
  ]
}

Note: Top-level themes should NOT have a parentId field. Sub-themes MUST have parentId set to their parent's id. All nodes must have a children array (empty array [] if no children).`;

  // 3. Call Claude with retries
  await fs.mkdir(taxonomyDir, { recursive: true });

  for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
    try {
      console.log(`\nCalling Claude (attempt ${attempt})...`);
      const stream = client.messages.stream({
        model: MODEL,
        max_tokens: 16384,
        messages: [{ role: "user", content: prompt }],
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

      const taxonomy = JSON.parse(jsonStr);

      // Validate basic structure
      if (!taxonomy.themes || !Array.isArray(taxonomy.themes)) {
        throw new Error("Invalid taxonomy structure: missing themes array");
      }

      const topLevelCount = taxonomy.themes.length;
      const subThemeCount = taxonomy.themes.reduce(
        (sum: number, t: { children?: unknown[] }) => sum + (t.children?.length || 0),
        0,
      );

      console.log(`\nTaxonomy: ${topLevelCount} top-level themes, ${subThemeCount} sub-themes`);

      // List top-level themes
      for (const theme of taxonomy.themes) {
        console.log(`  - ${theme.id}: ${theme.name} (${theme.children?.length || 0} sub-themes)`);
      }

      await fs.writeFile(taxonomyPath, JSON.stringify(taxonomy, null, 2) + "\n", "utf-8");
      console.log(`\nSaved to ${taxonomyPath}`);
      console.log("\n=== Pass 2 Complete ===\n");
      return;
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (attempt < MAX_RETRIES) {
        const backoff = 1000 * Math.pow(2, attempt - 1);
        console.warn(`[retry ${attempt}/${MAX_RETRIES}] ${msg} — retrying in ${backoff}ms`);
        await delay(backoff);
      } else {
        console.error(`[FAILED] ${msg}`);
        process.exit(1);
      }
    }
  }
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
