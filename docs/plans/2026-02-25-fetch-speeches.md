# Fetch All SOTU Speeches — Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Scrape every State of the Union address (1790–present, ~246 speeches) from the American Presidency Project (presidency.ucsb.edu) and store as raw text files + a structured metadata JSON index.

**Architecture:** A TypeScript CLI script in the `pipeline/` workspace that (1) discovers speech URLs from two paginated listing pages (spoken + written), (2) fetches each speech page and extracts full text + metadata via cheerio, and (3) writes `.txt` files and `speeches_metadata.json` to the `data/` directory. Idempotent — skips already-downloaded speeches unless `--force` is passed.

**Tech Stack:** TypeScript, tsx (runner), cheerio (HTML parsing), native fetch (Node 22+)

---

### Task 1: Initialize pipeline workspace

**Files:**
- Create: `pipeline/package.json`
- Create: `pipeline/tsconfig.json`

**Step 1: Create pipeline/package.json**

```json
{
  "name": "sotu-pipeline",
  "version": "0.1.0",
  "private": true,
  "type": "module",
  "scripts": {
    "fetch": "tsx src/fetch-speeches.ts",
    "start": "tsx src/fetch-speeches.ts"
  },
  "dependencies": {
    "cheerio": "^1.0.0"
  },
  "devDependencies": {
    "tsx": "^4.19.0",
    "typescript": "^5.9.0",
    "@types/node": "^22.0.0"
  }
}
```

**Step 2: Create pipeline/tsconfig.json**

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "Node16",
    "moduleResolution": "Node16",
    "esModuleInterop": true,
    "strict": true,
    "skipLibCheck": true,
    "outDir": "dist",
    "rootDir": "src",
    "resolveJsonModule": true,
    "declaration": true
  },
  "include": ["src"]
}
```

**Step 3: Install dependencies**

```bash
cd pipeline && npm install
```

**Step 4: Verify**

```bash
npx tsx --version
```

---

### Task 2: Build the listing page scraper

Scrapes both listing pages (spoken + written SOTU addresses) following pagination to discover all individual speech URLs.

**Files:**
- Create: `pipeline/src/scraper.ts`

**Sources:**
- Spoken: `https://www.presidency.ucsb.edu/documents/app-categories/spoken-addresses-and-remarks/presidential/state-the-union-addresses?items_per_page=60`
- Written: `https://www.presidency.ucsb.edu/documents/app-categories/citations/presidential/state-the-union-written-messages?items_per_page=60`

**Step 1: Create scraper.ts with listing page parser**

The scraper module exports:
- `discoverSpeeches()` — fetches all listing pages, returns array of `{ url, title, date, president, deliveryFormat }`
- Uses cheerio to parse each listing page
- Follows pagination via "next" link
- Rate-limited with configurable delay (default 100ms)

**Listing page structure (Drupal Views):**
- Results are in `.views-row` elements
- Each row contains: a date field, a title link (`a[href^="/documents/"]`), and a president link (`a[href*="/people/president/"]`)
- Pagination "next" link: `li.pager__item--next a`

**Step 2: Test against live site**

```bash
cd pipeline && npx tsx -e "
import { discoverSpeeches } from './src/scraper.js';
const speeches = await discoverSpeeches();
console.log('Total discovered:', speeches.length);
console.log('First 3:', speeches.slice(0, 3));
console.log('Last 3:', speeches.slice(-3));
"
```

Expected: ~246 total speeches (101 spoken + 145 written).

---

### Task 3: Build the individual speech page fetcher

Fetches each speech page and extracts the full text content.

**Files:**
- Modify: `pipeline/src/scraper.ts` (add `fetchSpeechText()`)

**Step 1: Add speech text extraction**

The function `fetchSpeechText(url)` → `string`:
- Fetches the individual speech page
- Uses cheerio to extract text from the content body div (`.field-docs-content` or the main prose area)
- Strips HTML tags, normalizes whitespace
- Returns clean plain text

**Step 2: Test against known speeches**

```bash
cd pipeline && npx tsx -e "
import { fetchSpeechText } from './src/scraper.js';
const text = await fetchSpeechText('https://www.presidency.ucsb.edu/documents/annual-message-the-congress-the-state-the-union');
console.log('Length:', text.length);
console.log('First 200 chars:', text.slice(0, 200));
"
```

Expected: Several thousand characters of Nixon's 1974 SOTU text.

---

### Task 4: Build utility functions

**Files:**
- Create: `pipeline/src/utils.ts`

**Functions:**
- `slugify(name: string): string` — converts president name to URL-safe slug (e.g., "George Washington" → "george-washington")
- `speechId(year: number, slug: string, index?: number): string` — generates speech ID like `1790-george-washington`, appending `-02` for duplicates in same year
- `congressNumber(year: number): number` — computes Congress number: `Math.floor((year - 1789) / 2) + 1`
- `delay(ms: number): Promise<void>` — simple sleep utility
- `parseDate(dateStr: string): { iso: string; year: number }` — parses "January 8, 1790" → `{ iso: "1790-01-08", year: 1790 }`

---

### Task 5: Build the main orchestrator

**Files:**
- Create: `pipeline/src/fetch-speeches.ts`

**Step 1: Create the main entry point**

The script orchestrates the full pipeline:
1. Parse CLI args (`--force` flag)
2. Call `discoverSpeeches()` to get all speech URLs
3. For each speech:
   - Generate file path: `data/speeches/raw_texts/{year}-{president-slug}.txt`
   - Skip if file exists (unless `--force`)
   - Fetch speech text via `fetchSpeechText()`
   - Write `.txt` file
   - Collect metadata entry
4. Write `data/metadata/speeches_metadata.json` (array of `SpeechMetadata` objects matching the frontend type)
5. Print summary: total count, date range, spoken vs written breakdown

**Step 2: Run the full pipeline**

```bash
cd pipeline && npm run fetch
```

Expected: Downloads ~246 speeches, creates `.txt` files and metadata JSON. Should take 1-2 minutes with 100ms delay.

**Step 3: Validate output**

```bash
ls data/speeches/raw_texts/ | wc -l        # should be ~246
cat data/metadata/speeches_metadata.json | npx tsx -e "
const meta = JSON.parse(require('fs').readFileSync('/dev/stdin','utf8'));
console.log('Total:', meta.length);
console.log('Spoken:', meta.filter(m => m.deliveryFormat === 'spoken').length);
console.log('Written:', meta.filter(m => m.deliveryFormat === 'written').length);
console.log('Year range:', meta[0].year, '-', meta[meta.length-1].year);
"
```

---

### Task 6: Commit and update ticket

**Step 1: Commit**

```bash
git add pipeline/ data/metadata/speeches_metadata.json docs/plans/2026-02-25-fetch-speeches.md
git commit -m "feat(pipeline): add SOTU speech fetcher

Scrapes all ~246 State of the Union addresses from the American
Presidency Project (presidency.ucsb.edu). Stores raw text files
in data/speeches/raw_texts/ and generates speeches_metadata.json."
```

Note: raw text files are gitignored (per `.gitignore`: `data/speeches/raw_texts/`).

**Step 2: Update ticket status**

Edit `.tickets/01-fetch-speeches.md`: change `Status: \`todo\`` to `Status: \`done\``
