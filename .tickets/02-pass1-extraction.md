# 02 — Pass 1: Open-Ended Per-Speech Extraction

## Status: `todo`

## Description
For each speech independently, run an LLM extraction pass with NO predefined taxonomy. The model discovers topics, entities, passages, rhetorical arc, commitments, problems, and geographic references from scratch. This is the foundation for all downstream analysis.

## Dependencies
- `00` — Project setup
- `01` — Raw speech texts must be available

## Tasks
- [ ] Design the Pass 1 prompt: open-ended extraction covering all spec dimensions:
  - Topics discussed (freely discovered)
  - Entities mentioned (people, nations, institutions, legislation, concepts, regions)
  - Key passages with significance reasoning
  - Emotional/rhetorical arc (opening to closing trajectory)
  - Commitments and promises
  - Problems identified
  - Domestic vs. international focus ratio
  - Geographic references (domestic and international)
- [ ] Define a consistent JSON output schema for Pass 1 results
- [ ] Implement the extraction runner with LLM API calls
- [ ] Add retry logic for malformed or incomplete JSON responses
- [ ] Add schema validation for each extraction output
- [ ] Make the pipeline idempotent and resumable (skip already-extracted speeches)
- [ ] Support parallel execution across speeches (they're independent)
- [ ] Cache results aggressively — store in `/data/speeches/extractions/{speech-id}.json`
- [ ] Generate a 3-4 sentence plain-English summary per speech (for the detail page)
- [ ] Run on a pilot batch of 10-20 speeches, review output quality
- [ ] Iterate on prompts based on pilot results
- [ ] Run full corpus extraction (230+ speeches)
- [ ] Spot-check extractions across eras for consistency and richness
