/**
 * Main orchestrator script for the SOTU speech fetcher pipeline.
 *
 * Usage:
 *   npx tsx src/fetch-speeches.ts [--force]
 *
 * Discovers all State of the Union speeches, fetches their text,
 * and writes metadata JSON.
 */

import * as fs from "node:fs/promises";
import * as path from "node:path";
import { discoverSpeeches, fetchSpeechText, type DiscoveredSpeech } from "./scraper.js";
import {
  slugify,
  speechId,
  congressNumber,
  delay,
  parseDate,
} from "./utils.js";

interface SpeechMetadata {
  id: string;
  president: string;
  date: string;
  year: number;
  congressNumber: number;
  deliveryFormat: "spoken" | "written";
  title: string;
}

async function main(): Promise<void> {
  // 1. Parse CLI args
  const args = process.argv.slice(2);
  const force = args.includes("--force");

  if (force) {
    console.log("Force mode enabled: will re-download all speeches.");
  }

  // Resolve paths relative to repo root
  const scriptDir = import.meta.dirname;
  const repoRoot = path.resolve(scriptDir, "../..");
  const rawTextsDir = path.join(repoRoot, "data", "speeches", "raw_texts");
  const metadataDir = path.join(repoRoot, "data", "metadata");
  const metadataPath = path.join(metadataDir, "speeches_metadata.json");

  // Ensure output directories exist
  await fs.mkdir(rawTextsDir, { recursive: true });
  await fs.mkdir(metadataDir, { recursive: true });

  // 2. Discover speeches
  console.log("\nDiscovering speeches...\n");
  const discovered = await discoverSpeeches(100);

  // 3. Sort by date (oldest first)
  discovered.sort((a, b) => {
    const da = parseDate(a.dateStr);
    const db = parseDate(b.dateStr);
    return da.iso.localeCompare(db.iso);
  });

  // 4. Handle duplicates: build ID map with index suffixes when needed
  const idCountMap = new Map<string, number>();
  const speechEntries: Array<{
    speech: DiscoveredSpeech;
    id: string;
    iso: string;
    year: number;
  }> = [];

  // First pass: count occurrences of each base key (year + slug)
  const baseKeyCounts = new Map<string, number>();
  for (const speech of discovered) {
    const { year } = parseDate(speech.dateStr);
    const slug = slugify(speech.president);
    const baseKey = `${year}-${slug}`;
    baseKeyCounts.set(baseKey, (baseKeyCounts.get(baseKey) || 0) + 1);
  }

  // Second pass: assign IDs with index suffixes for duplicates
  for (const speech of discovered) {
    const { iso, year } = parseDate(speech.dateStr);
    const slug = slugify(speech.president);
    const baseKey = `${year}-${slug}`;

    const totalForKey = baseKeyCounts.get(baseKey) || 1;
    const currentIndex = (idCountMap.get(baseKey) || 0) + 1;
    idCountMap.set(baseKey, currentIndex);

    let id: string;
    if (totalForKey === 1) {
      // Only one speech for this year+president: no suffix
      id = speechId(year, slug);
    } else {
      // Multiple speeches: always use suffix (01 is skipped, first gets no suffix)
      if (currentIndex === 1) {
        id = speechId(year, slug);
      } else {
        id = speechId(year, slug, currentIndex);
      }
    }

    speechEntries.push({ speech, id, iso, year });
  }

  // 5. Fetch each speech
  const total = speechEntries.length;
  let fetchedCount = 0;
  let skippedCount = 0;
  let errorCount = 0;

  console.log(`\nProcessing ${total} speeches...\n`);

  for (let i = 0; i < speechEntries.length; i++) {
    const { speech, id } = speechEntries[i];
    const filePath = path.join(rawTextsDir, `${id}.txt`);

    // Check if file already exists
    if (!force) {
      try {
        await fs.access(filePath);
        console.log(`Skipping ${id} (already exists)`);
        skippedCount++;
        continue;
      } catch {
        // File doesn't exist, proceed to fetch
      }
    }

    // Fetch with error handling
    try {
      const text = await fetchSpeechText(speech.url);
      await fs.writeFile(filePath, text, "utf-8");
      fetchedCount++;
      console.log(`[${i + 1}/${total}] Fetched ${id}`);
    } catch (err) {
      errorCount++;
      const message = err instanceof Error ? err.message : String(err);
      console.error(`[${i + 1}/${total}] ERROR fetching ${id}: ${message}`);
    }

    // Rate limiting: wait 100ms between fetches
    if (i < speechEntries.length - 1) {
      await delay(100);
    }
  }

  // 6. Build metadata array
  const metadata: SpeechMetadata[] = speechEntries.map(
    ({ speech, id, iso, year }) => ({
      id,
      president: speech.president,
      date: iso,
      year,
      congressNumber: congressNumber(year),
      deliveryFormat: speech.deliveryFormat,
      title: speech.title,
    }),
  );

  // 7. Write metadata JSON (pretty-printed)
  await fs.writeFile(metadataPath, JSON.stringify(metadata, null, 2) + "\n", "utf-8");
  console.log(`\nWrote metadata to ${metadataPath}`);

  // 8. Print summary
  const spokenCount = metadata.filter((m) => m.deliveryFormat === "spoken").length;
  const writtenCount = metadata.filter((m) => m.deliveryFormat === "written").length;
  const years = metadata.map((m) => m.year);
  const minYear = Math.min(...years);
  const maxYear = Math.max(...years);

  console.log("\n=== Summary ===");
  console.log(`Total speeches: ${total}`);
  console.log(`Spoken: ${spokenCount}, Written: ${writtenCount}`);
  console.log(`Year range: ${minYear} - ${maxYear}`);
  console.log(`Fetched: ${fetchedCount}, Skipped: ${skippedCount}${errorCount > 0 ? `, Errors: ${errorCount}` : ""}`);
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
