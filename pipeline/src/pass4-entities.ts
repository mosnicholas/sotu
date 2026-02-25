/**
 * Pass 4 — Entity Resolution.
 * Aggregates entities from all Pass 1 extractions, calls Claude to
 * deduplicate/resolve them, builds an EntityRegistry and EntityMentionsMap,
 * and geocodes geographic entities.
 *
 * Usage: npx tsx src/pass4-entities.ts
 */

import "dotenv/config";
import * as fs from "node:fs/promises";
import * as path from "node:path";
import Anthropic from "@anthropic-ai/sdk";

const scriptDir = import.meta.dirname;
const repoRoot = path.resolve(scriptDir, "../..");
import { SPEECH_SUBSET } from "./speech-subset.js";

// ---------------------------------------------------------------------------
// Config
// ---------------------------------------------------------------------------

const MODEL = process.env.LLM_MODEL || "claude-sonnet-4-6";
const MAX_RETRIES = 3;
const extractionsDir = path.join(repoRoot, "data", "speeches", "extractions");
const metadataPath = path.join(repoRoot, "data", "metadata", "speeches_metadata.json");
const entitiesDir = path.join(repoRoot, "data", "entities");
const registryPath = path.join(entitiesDir, "entity_registry.json");
const mentionsPath = path.join(entitiesDir, "entity_mentions.json");

const client = new Anthropic();

async function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

type EntityType = "person" | "nation" | "institution" | "legislation" | "concept" | "region";

interface RawEntity {
  name: string;
  type: EntityType;
  mentions: number;
  speechId: string;
  year: number;
}

interface ResolvedEntity {
  id: string;
  canonicalName: string;
  aliases: string[];
  type: EntityType;
  coordinates?: { lat: number; lng: number };
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

async function main(): Promise<void> {
  console.log("=== Pass 4: Entity Resolution ===\n");

  await fs.mkdir(entitiesDir, { recursive: true });

  // Load metadata for year lookups
  const metaRaw = await fs.readFile(metadataPath, "utf-8");
  const metadata: Array<{ id: string; year: number }> = JSON.parse(metaRaw);
  const yearMap = new Map(metadata.map((m) => [m.id, m.year]));

  // 1. Aggregate all entities from extractions
  const rawEntities: RawEntity[] = [];
  const extractionsBySpeech: Map<string, { entities: Array<{ name: string; type: EntityType; mentions: number }> }> = new Map();

  for (const id of SPEECH_SUBSET) {
    const filePath = path.join(extractionsDir, `${id}.json`);
    try {
      const raw = await fs.readFile(filePath, "utf-8");
      const extraction = JSON.parse(raw);
      extractionsBySpeech.set(id, extraction);
      const year = yearMap.get(id) || parseInt(id.split("-")[0], 10);
      for (const entity of extraction.entities || []) {
        rawEntities.push({
          name: entity.name,
          type: entity.type,
          mentions: entity.mentions || 1,
          speechId: id,
          year,
        });
      }
    } catch {
      console.warn(`  [skip] Could not read extraction for ${id}`);
    }
  }

  console.log(`Collected ${rawEntities.length} raw entity mentions from ${extractionsBySpeech.size} speeches`);

  // 2. Aggregate unique entities with their types, total mentions, and year ranges
  const entityAgg = new Map<string, { name: string; type: EntityType; totalMentions: number; years: Set<number> }>();
  for (const e of rawEntities) {
    const key = e.name.toLowerCase();
    const existing = entityAgg.get(key);
    if (existing) {
      existing.totalMentions += e.mentions;
      existing.years.add(e.year);
    } else {
      entityAgg.set(key, { name: e.name, type: e.type, totalMentions: e.mentions, years: new Set([e.year]) });
    }
  }

  // Sort by mention count descending, take top entities to keep prompt manageable
  const sortedEntities = [...entityAgg.values()].sort((a, b) => b.totalMentions - a.totalMentions);
  console.log(`Unique entity names: ${sortedEntities.length}`);

  // 3. Call Claude to resolve/deduplicate
  const entityList = sortedEntities
    .map((e) => {
      const yearList = [...e.years].sort((a, b) => a - b);
      const yearRange = yearList.length === 1 ? `${yearList[0]}` : `${yearList[0]}-${yearList[yearList.length - 1]}`;
      return `"${e.name}" (${e.type}, ${e.totalMentions} mentions, years: ${yearRange})`;
    })
    .join("\n");

  const prompt = `You are a historian resolving entity mentions from State of the Union addresses spanning 1790-2024.

Below are ${sortedEntities.length} unique entity names extracted from ${extractionsBySpeech.size} speeches, sorted by mention count. Many refer to the same real-world entity under different names (e.g., "Russia"/"Soviet Union"/"USSR"; "the Congress"/"United States Congress").

**Entity names (with type, total mentions, and year range):**
${entityList}

**Instructions:**
1. Group these into canonical entities. Merge duplicates and name variations aggressively.
2. For each canonical entity, provide:
   - A kebab-case ID (e.g., "united-states-congress", "soviet-union")
   - The canonical name (most common/modern form)
   - All aliases (variant names from the data above)
   - Entity type: one of "person", "nation", "institution", "legislation", "concept", "region"
   - For geographic entities (nation, region), provide approximate lat/lng coordinates
3. Skip very generic terms ("the people", "this nation", "the government" when referring to US generically).
4. Target 60-120 resolved canonical entities. Merge aggressively.

**Output format:** Return ONLY valid JSON (no markdown fences):
{
  "resolved": [
    {
      "id": "entity-id",
      "canonicalName": "Full Name",
      "aliases": ["Alias 1", "Alias 2"],
      "type": "nation",
      "coordinates": { "lat": 38.9, "lng": -77.0 }
    }
  ]
}

For non-geographic entities, omit the coordinates field.`;

  let resolved: ResolvedEntity[] = [];

  for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
    try {
      console.log(`\nCalling Claude for entity resolution (attempt ${attempt})...`);
      const stream = client.messages.stream({
        model: MODEL,
        max_tokens: 32768,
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

      const result = JSON.parse(jsonStr);
      resolved = result.resolved || result.entities || [];

      if (resolved.length === 0) {
        throw new Error("No resolved entities returned");
      }

      console.log(`Resolved to ${resolved.length} canonical entities`);
      break;
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (attempt < MAX_RETRIES) {
        const backoff = 1000 * Math.pow(2, attempt - 1);
        console.warn(`[retry ${attempt}/${MAX_RETRIES}] ${msg} — retrying in ${backoff}ms`);
        await delay(backoff);
      } else {
        console.error(`[FAILED] Entity resolution: ${msg}`);
        process.exit(1);
      }
    }
  }

  // 4. Build name-to-entity mapping
  const nameToEntityId = new Map<string, string>();
  for (const entity of resolved) {
    nameToEntityId.set(entity.canonicalName.toLowerCase(), entity.id);
    for (const alias of entity.aliases || []) {
      nameToEntityId.set(alias.toLowerCase(), entity.id);
    }
  }

  // 5. Build EntityRegistry
  const entityRecords = resolved.map((entity) => {
    // Find all raw mentions that map to this entity
    const matchingRaw = rawEntities.filter((r) => {
      const eid = nameToEntityId.get(r.name.toLowerCase());
      return eid === entity.id;
    });

    const speechRefs = matchingRaw.map((r) => ({ speechId: r.speechId, year: r.year }));
    const uniqueSpeechRefs = [...new Map(speechRefs.map((r) => [r.speechId, r])).values()];
    uniqueSpeechRefs.sort((a, b) => a.year - b.year);

    const totalMentions = matchingRaw.reduce((sum, r) => sum + r.mentions, 0);

    // Build mentions over time
    const yearCounts = new Map<number, number>();
    for (const r of matchingRaw) {
      yearCounts.set(r.year, (yearCounts.get(r.year) || 0) + r.mentions);
    }
    const mentionsOverTime = [...yearCounts.entries()]
      .map(([year, count]) => ({ year, count }))
      .sort((a, b) => a.year - b.year);

    return {
      id: entity.id,
      canonicalName: entity.canonicalName,
      aliases: entity.aliases || [],
      type: entity.type,
      firstAppearance: uniqueSpeechRefs[0] || { speechId: "", year: 0 },
      lastAppearance: uniqueSpeechRefs[uniqueSpeechRefs.length - 1] || { speechId: "", year: 0 },
      totalMentions,
      mentionsOverTime,
      ...(entity.coordinates ? { coordinates: entity.coordinates } : {}),
    };
  });

  const registry = { entities: entityRecords };

  // 6. Build EntityMentionsMap
  const mentionsMap: Record<string, Array<{ entityId: string; positions: number[]; context: string }>> = {};

  for (const id of SPEECH_SUBSET) {
    const extraction = extractionsBySpeech.get(id);
    if (!extraction) continue;

    const speechMentions: Array<{ entityId: string; positions: number[]; context: string }> = [];

    for (const rawEntity of extraction.entities || []) {
      const entityId = nameToEntityId.get(rawEntity.name.toLowerCase());
      if (!entityId) continue;

      // Use mention count as a proxy for positions (we don't have exact positions)
      const positions = Array.from({ length: rawEntity.mentions || 1 }, (_, i) => i);
      speechMentions.push({
        entityId,
        positions,
        context: rawEntity.name,
      });
    }

    if (speechMentions.length > 0) {
      mentionsMap[id] = speechMentions;
    }
  }

  // 7. Save outputs
  await fs.writeFile(registryPath, JSON.stringify(registry, null, 2) + "\n", "utf-8");
  console.log(`\nSaved entity registry (${entityRecords.length} entities) to ${registryPath}`);

  await fs.writeFile(mentionsPath, JSON.stringify(mentionsMap, null, 2) + "\n", "utf-8");
  console.log(`Saved entity mentions (${Object.keys(mentionsMap).length} speeches) to ${mentionsPath}`);

  console.log("\n=== Pass 4 Complete ===\n");
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
