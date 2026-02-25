# 01 — Fetch All SOTU Speeches

## Status: `todo`

## Description
Scrape or fetch the full text and metadata for every State of the Union address (1790–present, 230+ speeches) from the American Presidency Project at presidency.ucsb.edu. Store as raw text files plus a structured metadata JSON index.

## Dependencies
- `00` — Project setup (directory structure must exist)

## Tasks
- [ ] Research the American Presidency Project URL structure and identify all SOTU speech URLs
- [ ] Write a fetcher script that downloads each speech's full text
- [ ] Extract per-speech metadata: president name, date, Congress number, delivery format (spoken vs. written)
- [ ] Handle edge cases: combined messages, special sessions, written vs. oral addresses
- [ ] Store each speech as a plain text file in `/data/speeches/raw_texts/{year}-{president-slug}.txt`
- [ ] Generate `/data/metadata/speeches_metadata.json` with all metadata indexed by speech ID
- [ ] Add rate-limiting and caching to avoid hammering the source
- [ ] Make the fetcher idempotent (skip already-downloaded speeches)
- [ ] Handle archaic formatting and potential OCR artifacts in early speeches
- [ ] Validate: confirm 230+ speeches downloaded, spot-check a sample across eras
