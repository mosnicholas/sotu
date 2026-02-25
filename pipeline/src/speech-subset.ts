/**
 * All SOTU speeches available in data/speeches/raw_texts/.
 * Dynamically reads the directory so the pipeline processes the full corpus.
 */

import * as fs from "node:fs";
import * as path from "node:path";

const scriptDir = import.meta.dirname;
const repoRoot = path.resolve(scriptDir, "../..");
const rawTextsDir = path.join(repoRoot, "data", "speeches", "raw_texts");

const MIN_SPEECH_SIZE = 500; // Skip placeholder files

export const SPEECH_SUBSET: string[] = fs
  .readdirSync(rawTextsDir)
  .filter((f) => {
    if (!f.endsWith(".txt")) return false;
    const stat = fs.statSync(path.join(rawTextsDir, f));
    return stat.size >= MIN_SPEECH_SIZE;
  })
  .map((f) => f.replace(/\.txt$/, ""))
  .sort();
