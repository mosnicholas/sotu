// ---------------------------------------------------------------------------
// SOTU Explorer – data loading utilities
// ---------------------------------------------------------------------------
//
// All JSON assets produced by the pipeline are served as static files under
// the `/data/` path (see vite.config.ts publicDir setting).
//
// Loading strategy:
//   Eager  – metadata, taxonomy, score matrix, entity registry,
//            entity mentions, theme correlations
//   Lazy   – per-speech extractions, entity graph
//
// Every successful fetch is cached in-memory so repeated calls are free.
// ---------------------------------------------------------------------------

import type {
  Dataset,
  EntityGraph,
  EntityMentionsMap,
  EntityRegistry,
  SpeechExtraction,
  SpeechMetadata,
  SpeechThemeMatrix,
  ThemeCorrelations,
  ThemeTaxonomy,
} from '@/types/data';

// ---- Internal cache -------------------------------------------------------

const cache = new Map<string, unknown>();

// ---- Generic fetcher ------------------------------------------------------

class DataLoadError extends Error {
  readonly url: string;
  readonly status: number | undefined;

  constructor(message: string, url: string, status?: number) {
    super(message);
    this.name = 'DataLoadError';
    this.url = url;
    this.status = status;
  }
}

/**
 * Fetches a JSON file from the given path, caches the parsed result, and
 * returns it with the requested type.  Throws `DataLoadError` on failure.
 */
async function fetchJson<T>(path: string): Promise<T> {
  const cached = cache.get(path);
  if (cached !== undefined) {
    return cached as T;
  }

  const url = path.startsWith('/') ? path : `/${path}`;

  let response: Response;
  try {
    response = await fetch(url);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    throw new DataLoadError(`Network error fetching ${url}: ${message}`, url);
  }

  if (!response.ok) {
    throw new DataLoadError(
      `Failed to fetch ${url}: ${response.status} ${response.statusText}`,
      url,
      response.status,
    );
  }

  let data: T;
  try {
    data = (await response.json()) as T;
  } catch {
    throw new DataLoadError(`Invalid JSON in ${url}`, url);
  }

  cache.set(path, data);
  return data;
}

// ---- Individual loaders ---------------------------------------------------

const DATA = '/data';

export async function loadSpeechMetadata(): Promise<SpeechMetadata[]> {
  return fetchJson<SpeechMetadata[]>(`${DATA}/metadata/speeches_metadata.json`);
}

export async function loadThemeTaxonomy(): Promise<ThemeTaxonomy> {
  return fetchJson<ThemeTaxonomy>(`${DATA}/taxonomy/themes.json`);
}

export async function loadSpeechThemeMatrix(): Promise<SpeechThemeMatrix> {
  return fetchJson<SpeechThemeMatrix>(`${DATA}/scores/speech_theme_matrix.json`);
}

export async function loadEntityRegistry(): Promise<EntityRegistry> {
  return fetchJson<EntityRegistry>(`${DATA}/entities/entity_registry.json`);
}

export async function loadEntityMentions(): Promise<EntityMentionsMap> {
  return fetchJson<EntityMentionsMap>(`${DATA}/entities/entity_mentions.json`);
}

export async function loadThemeCorrelations(): Promise<ThemeCorrelations> {
  return fetchJson<ThemeCorrelations>(
    `${DATA}/relationships/theme_correlations.json`,
  );
}

// ---- Text loader ----------------------------------------------------------

/**
 * Fetches the raw speech text for a single speech.
 *
 * The pipeline stores one `.txt` file per speech in
 * `/data/speeches/raw_texts/{speechId}.txt`.
 */
export async function loadSpeechRawText(speechId: string): Promise<string> {
  const cacheKey = `${DATA}/speeches/raw_texts/${encodeURIComponent(speechId)}.txt`;
  const cached = cache.get(cacheKey);
  if (cached !== undefined) {
    return cached as string;
  }

  const url = cacheKey.startsWith('/') ? cacheKey : `/${cacheKey}`;

  let response: Response;
  try {
    response = await fetch(url);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    throw new DataLoadError(`Network error fetching ${url}: ${message}`, url);
  }

  if (!response.ok) {
    throw new DataLoadError(
      `Failed to fetch ${url}: ${response.status} ${response.statusText}`,
      url,
      response.status,
    );
  }

  const text = await response.text();
  cache.set(cacheKey, text);
  return text;
}

// ---- Lazy loaders (loaded on demand) --------------------------------------

/**
 * Loads the entity-to-entity relationship graph. This can be large, so it is
 * not included in the initial dataset load.
 */
export async function loadEntityGraph(): Promise<EntityGraph> {
  return fetchJson<EntityGraph>(`${DATA}/relationships/entity_graph.json`);
}

/**
 * Loads the Pass 1 extraction for a single speech.
 *
 * The pipeline stores one JSON file per speech in
 * `/data/speeches/extractions/{speechId}.json`.
 */
export async function loadSpeechExtraction(
  speechId: string,
): Promise<SpeechExtraction> {
  return fetchJson<SpeechExtraction>(
    `${DATA}/speeches/extractions/${encodeURIComponent(speechId)}.json`,
  );
}

/**
 * Loads multiple speech extractions in parallel and returns them keyed by
 * speechId.  Failures for individual speeches are silently skipped so a
 * single missing file does not break the batch.
 */
export async function loadSpeechExtractions(
  speechIds: string[],
): Promise<Record<string, SpeechExtraction>> {
  const results = await Promise.allSettled(
    speechIds.map((id) => loadSpeechExtraction(id)),
  );

  const out: Record<string, SpeechExtraction> = {};
  for (let i = 0; i < speechIds.length; i++) {
    const result = results[i];
    if (result.status === 'fulfilled') {
      out[speechIds[i]] = result.value;
    }
  }
  return out;
}

// ---- Full dataset loader --------------------------------------------------

/**
 * Loads every data file required for the initial render.
 *
 * Per-speech extractions and the entity graph are **not** included here; use
 * `loadSpeechExtraction()` and `loadEntityGraph()` to fetch them on demand.
 */
export async function loadDataset(): Promise<Dataset> {
  const [
    metadata,
    taxonomy,
    scoreMatrix,
    entityRegistry,
    entityMentions,
    themeCorrelations,
  ] = await Promise.all([
    loadSpeechMetadata(),
    loadThemeTaxonomy(),
    loadSpeechThemeMatrix(),
    loadEntityRegistry(),
    loadEntityMentions(),
    loadThemeCorrelations(),
  ]);

  return {
    metadata,
    taxonomy,
    scoreMatrix,
    entityRegistry,
    entityMentions,
    themeCorrelations,
  };
}

// ---- Cache management -----------------------------------------------------

/** Clears the in-memory fetch cache.  Useful for testing or forced refresh. */
export function clearDataCache(): void {
  cache.clear();
}

/** Evicts a single path from the cache. */
export function evictFromCache(path: string): void {
  cache.delete(path);
}

// ---- Theme derivation from scores -----------------------------------------

/**
 * Formats a kebab-case theme ID into a readable title.
 * e.g. "constitutional-governance" → "Constitutional Governance"
 */
function formatThemeId(id: string): string {
  const raw = id
    .split('-')
    .map((w) => w[0].toUpperCase() + w.slice(1))
    .join(' ');
  // Clean up common verbose patterns
  return raw
    .replace(/\bAnd\b/g, '&')
    .replace(/Public Health$/, '& Health')
    .replace(/Civil Rights$/, '& Civil Rights');
}

/**
 * Derives top-level theme definitions from the score matrix.
 *
 * Use this instead of taxonomy.themes when the score matrix theme IDs
 * don't match the taxonomy (e.g. after taxonomy regeneration).
 * Returns ThemeNode-compatible objects keyed by the actual score IDs.
 */
export function deriveThemesFromScores(
  matrix: SpeechThemeMatrix,
): import('@/types/data').ThemeNode[] {
  const firstScores = Object.values(matrix)[0];
  if (!firstScores) return [];

  // Collect top-level keys (no slash) that have non-zero scores in at least one speech
  const topLevelIds = new Set<string>();
  for (const key of Object.keys(firstScores)) {
    if (!key.includes('/')) {
      topLevelIds.add(key);
    }
  }

  // Filter to themes that are actually used (non-zero somewhere)
  const activeIds = [...topLevelIds].filter((id) =>
    Object.values(matrix).some((scores) => (scores[id] ?? 0) > 0),
  );

  return activeIds.map((id) => ({
    id,
    name: formatThemeId(id),
    description: '',
    children: [],
  }));
}

export { DataLoadError };
