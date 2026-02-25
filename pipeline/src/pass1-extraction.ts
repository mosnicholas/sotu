/**
 * Pass 1 — Deep, open-ended analytical extraction from each SOTU speech.
 *
 * The prompt is intentionally exploratory: we ask the LLM to perform a
 * genuine historical analysis and discover themes, entities, and patterns
 * organically. The structured JSON output is the delivery format, NOT the
 * analytical frame — the model should think like a historian first.
 *
 * Usage: npx tsx src/pass1-extraction.ts [--force]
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
const MAX_OUTPUT_TOKENS = 32768;

const scriptDir = import.meta.dirname;
const repoRoot = path.resolve(scriptDir, "../..");
const rawTextsDir = path.join(repoRoot, "data", "speeches", "raw_texts");
const extractionsDir = path.join(repoRoot, "data", "speeches", "extractions");
const metadataPath = path.join(
  repoRoot,
  "data",
  "metadata",
  "speeches_metadata.json",
);

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const client = new Anthropic();

interface SpeechMeta {
  id: string;
  president: string;
  year: number;
  title: string;
}

async function readMetadata(): Promise<SpeechMeta[]> {
  const raw = await fs.readFile(metadataPath, "utf-8");
  return JSON.parse(raw);
}

async function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// ---------------------------------------------------------------------------
// Prompt — the most important part of this entire pipeline
// ---------------------------------------------------------------------------

// The system prompt is identical across all speeches, so it gets cached.
const SYSTEM_PROMPT = `You are a distinguished political historian performing a deep analytical reading of a State of the Union address. This analysis is part of a corpus-level study spanning every SOTU from 1790 to present — your work here will be synthesized across 230+ speeches to reveal how American presidential discourse, priorities, and the national conversation have evolved over two centuries.

Read the speech carefully and in its entirety. Produce a thorough analytical extraction. Every field below should reflect genuine scholarly engagement with the text — not surface categorization. The quality of the entire downstream analysis depends on the richness of this extraction.

Return your analysis as a single JSON object (no markdown fences, no text outside the JSON). The structure:

{
  "speechId": "<president>-<year>",

  "summary": "A thorough analytical summary of 150-250 words. What is this speech fundamentally about? What historical moment does it speak to? What is the president trying to accomplish? What makes this speech distinctive? Write as a historian would — with context, specificity, and interpretive depth.",

  "analysis": "A freeform analytical essay of 300-600 words. This is YOUR space to explore what is genuinely interesting about this speech. Go beyond categorization. What connections do you see to broader historical currents? How does the language itself reflect the era? What tensions or contradictions emerge? What themes are emerging or fading compared to earlier and later speeches? How does this speech relate to the political, economic, and social context of its moment? Write freely as a historian — this is the richest part of your analysis.",

  "topics": [
    {
      "name": "Be specific and descriptive — e.g. 'Tariff Reform and Trade Reciprocity' not just 'Trade', or 'Westward Settlement and Indigenous Displacement' not just 'Expansion'",
      "relevance": 0.0
    }
  ],
  "// topics guidance": "Discover 5-20 topics ORGANICALLY from the text. Do not use a predefined taxonomy. Let the speech tell you what it is about. Some speeches are tightly focused (3-5 major topics); others sprawl across 15+ concerns. Use whatever number honestly reflects the speech's scope. Relevance scores should reflect how much attention the speech devotes to each topic (0 = barely mentioned, 1 = the central thesis). The NAMES matter enormously — they should be precise enough to distinguish 'fiscal policy during wartime' from 'peacetime economic growth' while being general enough to cluster across speeches.",

  "entities": [
    {
      "name": "Entity name",
      "type": "person | nation | institution | legislation | concept | region",
      "mentions": 0,
      "referredAs": [
        { "form": "exact text form used in speech", "count": 0 }
      ]
    }
  ],
  "// entities guidance": "Extract EVERY notable entity. Be thorough. Capture people (named individuals, referenced historical figures), nations (including historical names — 'the Ottoman Empire', 'Soviet Russia'), institutions (Congress, the Treasury, the Army), legislation and treaties (by name when given), abstract concepts treated as actors ('liberty', 'the Union', 'the American experiment'), and geographic regions ('the Western frontier', 'the Mississippi Valley'). Historical context matters: 'the enemy' means different things in 1862 vs 1942 vs 2003. For referredAs: list every distinct textual form used to reference this entity in the speech — proper names, pronouns (e.g. 'I', 'he'), titles (e.g. 'the President'), abbreviations, etc. Each form should have an exact count of occurrences. The sum of all referredAs[].count must equal mentions.",

  "keyPassages": [
    {
      "text": "Exact verbatim quote from the speech — copy it precisely",
      "startIndex": 0,
      "endIndex": 0,
      "significance": "Why this passage matters. Be specific: Is it a famous phrase? A policy announcement? A rhetorical turning point? A first mention of a topic that will dominate future speeches? A surprisingly prescient warning? A reflection of the era's values?"
    }
  ],
  "// keyPassages guidance": "Select 3-6 passages (keep quotes under 200 chars each). Prioritize: pivotal policy announcements, famous phrases, rhetorical turning points, first mentions of important topics. For startIndex/endIndex, estimate character position.",

  "rhetoricalArc": [
    {
      "section": "Descriptive label for this phase of the speech",
      "sentiment": 0.0,
      "intensity": 0.0
    }
  ],
  "// rhetoricalArc guidance": "Map 4-10 sections tracing the speech's emotional and argumentative trajectory. Capture genuine shifts in tone — where does the president pivot from celebration to warning? From domestic pride to international concern? From reviewing the past to projecting the future? sentiment ranges from -1 (dark, pessimistic, grave) to +1 (triumphant, optimistic, celebratory). intensity ranges from 0 (matter-of-fact, bureaucratic) to 1 (passionate, urgent, soaring).",

  "commitments": ["Specific promise, pledge, or proposal — stated clearly enough to be verifiable"],

  "problemsIdentified": ["Specific problem, threat, or challenge — named clearly with enough context to understand what the president is worried about"],

  "domesticVsInternational": {
    "domestic": 0.0,
    "international": 0.0
  },
  "// focus guidance": "Must sum to 1.0. Be honest — many 19th century speeches are almost entirely domestic. Some Cold War and post-9/11 speeches tilt heavily international.",

  "geographicReferences": [
    {
      "name": "Place name as mentioned in the speech",
      "type": "country | state | city | region | body-of-water | continent | territory"
    }
  ],
  "// geo guidance": "Every geographic reference, explicit or contextual. Include both literal mentions ('France', 'the state of Virginia') and contextual/metaphorical geographic references ('the frontier', 'our southern border', 'the Pacific coast'). These will be geocoded later to build an attention map."
}

IMPORTANT: The "// ... guidance" fields are instructions for you — do NOT include them in your output. Return only the actual data fields.`;

function buildUserMessage(
  speechText: string,
  president: string,
  year: number,
  title: string,
): string {
  return `**Speech:** "${title}" by President ${president} (${year})

**Full speech text:**

${speechText}`;
}

// ---------------------------------------------------------------------------
// Extraction logic
// ---------------------------------------------------------------------------

async function extractSpeech(
  speechId: string,
  metadata: SpeechMeta[],
  force: boolean,
): Promise<boolean> {
  const outPath = path.join(extractionsDir, `${speechId}.json`);

  if (!force) {
    try {
      await fs.access(outPath);
      console.log(`  [skip] ${speechId} — already extracted`);
      return true;
    } catch {
      // File doesn't exist, proceed
    }
  }

  const speechPath = path.join(rawTextsDir, `${speechId}.txt`);
  let speechText: string;
  try {
    speechText = await fs.readFile(speechPath, "utf-8");
  } catch {
    console.error(`  [error] ${speechId} — speech file not found`);
    return false;
  }

  const meta = metadata.find((m) => m.id === speechId);
  if (!meta) {
    console.error(`  [error] ${speechId} — not found in metadata`);
    return false;
  }

  const userMessage = buildUserMessage(speechText, meta.president, meta.year, meta.title);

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
      // Strip markdown fences if present
      if (jsonStr.startsWith("```")) {
        jsonStr = jsonStr.replace(/^```(?:json)?\n?/, "").replace(/\n?```$/, "");
      }

      const extraction = JSON.parse(jsonStr);
      extraction.speechId = speechId;

      // Validate required fields exist and have correct types
      if (!Array.isArray(extraction.topics)) {
        throw new Error("topics must be an array");
      }
      for (const topic of extraction.topics) {
        if (typeof topic.name !== "string" || typeof topic.relevance !== "number") {
          throw new Error("Each topic must have a string 'name' and number 'relevance'");
        }
      }
      if (!Array.isArray(extraction.entities)) {
        throw new Error("entities must be an array");
      }
      if (typeof extraction.summary !== "string") {
        throw new Error("summary must be a string");
      }
      if (typeof extraction.analysis !== "string") {
        throw new Error("analysis must be a string");
      }
      if (!Array.isArray(extraction.rhetoricalArc)) {
        throw new Error("rhetoricalArc must be an array");
      }
      if (
        typeof extraction.domesticVsInternational?.domestic !== "number" ||
        typeof extraction.domesticVsInternational?.international !== "number"
      ) {
        throw new Error("domesticVsInternational must have numeric domestic and international");
      }
      const focusSum =
        extraction.domesticVsInternational.domestic +
        extraction.domesticVsInternational.international;
      if (Math.abs(focusSum - 1.0) > 0.1) {
        throw new Error(
          `domesticVsInternational.domestic + international = ${focusSum}, expected ~1.0`,
        );
      }

      // Basic quality checks
      const topicCount = extraction.topics.length;
      const entityCount = extraction.entities.length;
      const summaryLen = extraction.summary.length;

      if (topicCount < 3) {
        throw new Error(
          `Only ${topicCount} topics extracted — expected at least 3`,
        );
      }
      if (summaryLen < 100) {
        throw new Error(
          `Summary too short (${summaryLen} chars) — expected substantial summary`,
        );
      }

      await fs.writeFile(
        outPath,
        JSON.stringify(extraction, null, 2) + "\n",
        "utf-8",
      );
      console.log(
        `  [done] ${speechId} — ${topicCount} topics, ${entityCount} entities, ${summaryLen} char summary`,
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

  console.log("=== Pass 1: Deep Analytical Extraction ===");
  console.log(`Model: ${MODEL}`);
  console.log(`Speeches: ${SPEECH_SUBSET.length}`);
  console.log(`Concurrency: ${CONCURRENCY}`);
  console.log(`Max output tokens: ${MAX_OUTPUT_TOKENS}`);
  if (force) console.log("Force mode: re-extracting all speeches");
  console.log();

  await fs.mkdir(extractionsDir, { recursive: true });

  const metadata = await readMetadata();

  const limit = pLimit(CONCURRENCY);
  const results = await Promise.all(
    SPEECH_SUBSET.map((id) =>
      limit(() => extractSpeech(id, metadata, force)),
    ),
  );

  const successCount = results.filter(Boolean).length;
  console.log(
    `\n=== Pass 1 Complete: ${successCount}/${SPEECH_SUBSET.length} extractions ===\n`,
  );

  if (successCount < SPEECH_SUBSET.length) {
    process.exit(1);
  }
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
