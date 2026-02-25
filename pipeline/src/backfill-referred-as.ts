/**
 * Backfill — Add `referredAs` to existing Pass 1 extraction entities.
 *
 * For each speech, sends Claude the entity list + raw text and asks it
 * to identify every distinct textual form used to reference each entity.
 * Merges the result back into the extraction JSON.
 *
 * Usage: npx tsx src/backfill-referred-as.ts [--force]
 */

import "dotenv/config";
import * as fs from "node:fs/promises";
import * as path from "node:path";
import pLimit from "p-limit";
import Anthropic from "@anthropic-ai/sdk";
import { SPEECH_SUBSET } from "./speech-subset.js";

// ---------------------------------------------------------------------------
// Config
// ---------------------------------------------------------------------------

const MODEL = process.env.LLM_MODEL || "claude-sonnet-4-6";
const CONCURRENCY = 20;
const MAX_RETRIES = 3;
const MAX_OUTPUT_TOKENS = 16384;

const scriptDir = import.meta.dirname;
const repoRoot = path.resolve(scriptDir, "../..");
const rawTextsDir = path.join(repoRoot, "data", "speeches", "raw_texts");
const extractionsDir = path.join(repoRoot, "data", "speeches", "extractions");

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const client = new Anthropic();

async function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// ---------------------------------------------------------------------------
// Prompt
// ---------------------------------------------------------------------------

const SYSTEM_PROMPT = `You are analyzing how entities are referenced in a State of the Union address. You will be given a list of entities extracted from a speech and the full speech text.

For each entity, identify every distinct textual form used to refer to it in the speech. Include:
- Proper names and name variations (e.g., "Trump", "Donald Trump", "Donald J. Trump")
- Titles and roles (e.g., "the President", "Commander in Chief")
- Abbreviations and acronyms (e.g., "NATO", "the U.N.")
- Descriptive references (e.g., "the former president", "our great military")
- Do NOT count generic pronouns like "I", "we", "he", "they" — only count references that a reader could unambiguously identify as referring to this specific entity

For each form, count exact occurrences in the speech text. Be precise — count by searching the text, do not estimate.

Return a JSON array (no markdown fences, no text outside the JSON):
[
  {
    "name": "Entity name (matching the input exactly)",
    "referredAs": [
      { "form": "exact form as it appears in text", "count": 3 }
    ]
  }
]

Only include forms that actually appear in the speech text. Order forms by count (highest first).`;

function buildUserMessage(
  entities: Array<{ name: string; type: string }>,
  speechText: string,
): string {
  const entityList = entities
    .map((e) => `- ${e.name} (${e.type})`)
    .join("\n");

  return `**Entities to analyze:**
${entityList}

**Full speech text:**

${speechText}`;
}

// ---------------------------------------------------------------------------
// Processing
// ---------------------------------------------------------------------------

interface ReferredAsEntry {
  form: string;
  count: number;
}

interface BackfillResult {
  name: string;
  referredAs: ReferredAsEntry[];
}

async function backfillSpeech(
  speechId: string,
  force: boolean,
): Promise<boolean> {
  const extractionPath = path.join(extractionsDir, `${speechId}.json`);

  let extraction: Record<string, unknown>;
  try {
    const raw = await fs.readFile(extractionPath, "utf-8");
    extraction = JSON.parse(raw);
  } catch {
    console.error(`  [error] ${speechId} — extraction file not found`);
    return false;
  }

  const entities = extraction.entities as Array<{
    name: string;
    type: string;
    mentions: number;
    referredAs?: ReferredAsEntry[];
  }>;

  if (!entities?.length) {
    console.log(`  [skip] ${speechId} — no entities`);
    return true;
  }

  // Skip if already backfilled with actual data (unless --force)
  const hasRealRefs = entities.some(
    (e) => e.referredAs && e.referredAs.length > 0,
  );
  if (!force && hasRealRefs) {
    console.log(`  [skip] ${speechId} — already has referredAs`);
    return true;
  }

  const speechPath = path.join(rawTextsDir, `${speechId}.txt`);
  let speechText: string;
  try {
    speechText = await fs.readFile(speechPath, "utf-8");
  } catch {
    console.error(`  [error] ${speechId} — speech text not found`);
    return false;
  }

  const entityInput = entities.map((e) => ({ name: e.name, type: e.type }));
  const userMessage = buildUserMessage(entityInput, speechText);

  for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
    try {
      const stream = client.messages.stream({
        model: MODEL,
        max_tokens: MAX_OUTPUT_TOKENS,
        system: [
          {
            type: "text" as const,
            text: SYSTEM_PROMPT,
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
        jsonStr = jsonStr
          .replace(/^```(?:json)?\n?/, "")
          .replace(/\n?```$/, "");
      }

      const results: BackfillResult[] = JSON.parse(jsonStr);

      if (!Array.isArray(results)) {
        throw new Error("Response is not an array");
      }

      if (results.length === 0) {
        throw new Error("Response is an empty array");
      }

      // Build lookup by lowercase name, stripping type annotations like "(person)"
      const resultMap = new Map<string, ReferredAsEntry[]>();
      for (const r of results) {
        if (r.name && Array.isArray(r.referredAs)) {
          const cleanName = r.name.replace(/\s*\([^)]*\)\s*$/, "").trim().toLowerCase();
          resultMap.set(cleanName, r.referredAs);
        }
      }

      // Merge referredAs into existing entities
      let enriched = 0;
      for (const entity of entities) {
        const refs = resultMap.get(entity.name.toLowerCase());
        if (refs && refs.length > 0) {
          entity.referredAs = refs;
          // Update mentions to match sum of referredAs counts
          entity.mentions = refs.reduce((sum, r) => sum + r.count, 0);
          enriched++;
        }
      }

      await fs.writeFile(
        extractionPath,
        JSON.stringify(extraction, null, 2) + "\n",
        "utf-8",
      );
      console.log(
        `  [done] ${speechId} — enriched ${enriched}/${entities.length} entities`,
      );
      return true;
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (attempt < MAX_RETRIES) {
        const backoff = 1000 * Math.pow(2, attempt - 1);
        console.warn(
          `  [retry ${attempt}/${MAX_RETRIES}] ${speechId}: ${msg} — waiting ${backoff}ms`,
        );
        await delay(backoff);
      } else {
        console.error(`  [FAILED] ${speechId}: ${msg}`);
        return false;
      }
    }
  }

  return false;
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

async function main(): Promise<void> {
  const force = process.argv.includes("--force");

  console.log("=== Backfill: Entity referredAs ===");
  console.log(`Model: ${MODEL}`);
  console.log(`Speeches: ${SPEECH_SUBSET.length}`);
  console.log(`Concurrency: ${CONCURRENCY}`);
  if (force) console.log("Force mode: re-processing all speeches");
  console.log();

  const limit = pLimit(CONCURRENCY);
  const results = await Promise.all(
    SPEECH_SUBSET.map((id) => limit(() => backfillSpeech(id, force))),
  );

  const successCount = results.filter(Boolean).length;
  console.log(
    `\n=== Backfill Complete: ${successCount}/${SPEECH_SUBSET.length} speeches ===\n`,
  );

  if (successCount < SPEECH_SUBSET.length) {
    process.exit(1);
  }
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
