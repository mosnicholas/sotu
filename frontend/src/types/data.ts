// ---------------------------------------------------------------------------
// SOTU Explorer – canonical TypeScript type definitions for the data pipeline
// ---------------------------------------------------------------------------

// ---- Speech Metadata ------------------------------------------------------

export type DeliveryFormat = 'spoken' | 'written';

export interface SpeechMetadata {
  id: string;
  president: string;
  date: string; // ISO 8601
  year: number;
  congressNumber: number;
  deliveryFormat: DeliveryFormat;
  title: string;
}

// ---- Pass 1 Extraction (per speech) --------------------------------------

export interface TopicReference {
  name: string;
  relevance: number; // 0–1
}

export type EntityType =
  | 'person'
  | 'nation'
  | 'institution'
  | 'legislation'
  | 'concept'
  | 'region';

export interface EntityReference {
  form: string;
  count: number;
}

export interface ExtractedEntity {
  name: string;
  type: EntityType;
  mentions: number;
  referredAs?: EntityReference[];
}

export interface KeyPassage {
  text: string;
  startIndex: number;
  endIndex: number;
  significance: string;
}

export interface RhetoricalArcSegment {
  section: string;
  sentiment: number;
  intensity: number;
}

export interface DomesticVsInternational {
  domestic: number;
  international: number;
}

export interface GeographicReference {
  name: string;
  type: string;
  coordinates?: { lat: number; lng: number };
}

export interface SpeechExtraction {
  speechId: string;
  summary: string;
  analysis: string;
  topics: TopicReference[];
  entities: ExtractedEntity[];
  keyPassages: KeyPassage[];
  rhetoricalArc: RhetoricalArcSegment[];
  commitments: string[];
  problemsIdentified: string[];
  domesticVsInternational: DomesticVsInternational;
  geographicReferences: GeographicReference[];
}

// ---- Theme Taxonomy -------------------------------------------------------

export interface ThemeNode {
  id: string;
  name: string;
  description: string;
  parentId?: string;
  children: ThemeNode[];
}

export interface ThemeTaxonomy {
  themes: ThemeNode[];
}

// ---- Scoring Matrix -------------------------------------------------------

/**
 * Outer key: speechId
 * Inner key: themeId
 * Value: relevance score 0–1
 */
export type SpeechThemeMatrix = Record<string, Record<string, number>>;

// ---- Entity Registry ------------------------------------------------------

export interface SpeechReference {
  speechId: string;
  year: number;
}

export interface YearlyMentionCount {
  year: number;
  count: number;
}

export interface EntityRecord {
  id: string;
  canonicalName: string;
  aliases: string[];
  type: EntityType;
  firstAppearance: SpeechReference;
  lastAppearance: SpeechReference;
  totalMentions: number;
  mentionsOverTime: YearlyMentionCount[];
  coordinates?: { lat: number; lng: number };
}

export interface EntityRegistry {
  entities: EntityRecord[];
}

// ---- Entity Mentions (per speech) -----------------------------------------

export interface EntityMention {
  entityId: string;
  positions: number[];
  context: string;
}

/**
 * Outer key: speechId
 * Value: array of entity mentions within that speech
 */
export type EntityMentionsMap = Record<string, EntityMention[]>;

// ---- Theme Correlations ---------------------------------------------------

export interface ThemeCorrelation {
  themeIdA: string;
  themeIdB: string;
  correlation: number; // -1 to 1
  coOccurrenceCount: number;
}

export type ThemeCorrelations = ThemeCorrelation[];

// ---- Entity Appearances (per-speech detail for graph panel) ---------------

export interface EntityAppearance {
  speechId: string;
  year: number;
  president: string;
  mentions: number;
}

// ---- Entity Graph ---------------------------------------------------------

export interface EntityGraphNode {
  id: string;
  label: string;
  type: EntityType;
  size: number; // mention count
}

export interface EntityGraphEdge {
  source: string;
  target: string;
  weight: number;
  speeches: string[];
}

export interface EntityGraph {
  nodes: EntityGraphNode[];
  edges: EntityGraphEdge[];
}

// ---- Map Country Attention ------------------------------------------------

export interface CountryAttention {
  /** ISO 3166-1 numeric code as string (e.g., "840") */
  countryCode: string;
  /** Display name for the country */
  name: string;
  /** Total weighted mentions across all contributing references */
  mentions: number;
  /** Normalized intensity 0-1 */
  intensity: number;
  /** True if this country was only referenced via region expansion (e.g. "Europe"), never by name */
  regionOnly: boolean;
  /** Contributing place names and their individual counts */
  contributingNames: { name: string; count: number }[];
  /** Speeches that reference this country (directly or indirectly) */
  speeches: { id: string; president: string; year: number }[];
}

export interface FallbackPoint {
  name: string;
  lat: number;
  lng: number;
  mentions: number;
  speeches: { id: string; president: string; year: number }[];
}

// ---- Top-level Dataset bundle ---------------------------------------------

/**
 * Aggregates every data structure needed by the application.
 *
 * Some fields are optional because they are loaded lazily:
 * - `extractions` is loaded per-speech on demand
 * - `entityGraph` is loaded when the graph view is opened
 */
export interface Dataset {
  // Eagerly loaded on startup
  metadata: SpeechMetadata[];
  taxonomy: ThemeTaxonomy;
  scoreMatrix: SpeechThemeMatrix;
  entityRegistry: EntityRegistry;
  entityMentions: EntityMentionsMap;
  themeCorrelations: ThemeCorrelations;

  // Lazily loaded on demand
  entityGraph?: EntityGraph;
  extractions?: Record<string, SpeechExtraction>;
}
