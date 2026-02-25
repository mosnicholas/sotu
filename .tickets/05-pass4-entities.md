# 05 — Pass 4: Entity Resolution and Linking

## Status: `todo`

## Description
Resolve all entities extracted in Pass 1 across the full corpus. Deduplicate aliases ("Russia" / "Soviet Union" / "USSR" / "Moscow"), disambiguate temporal references, geocode geographic entities, and build a unified entity registry with temporal metadata.

## Dependencies
- `02` — Pass 1 extractions (raw entity mentions)
- `03` — Taxonomy (for entity-theme linking)

## Tasks
- [ ] Aggregate all entities from all Pass 1 extractions
- [ ] Design the entity resolution prompt / algorithm:
  - Group aliases → canonical entity (e.g., "Russia," "Soviet Union," "USSR" → one entity)
  - Disambiguate context-dependent references (e.g., "the war in Europe" in 1917 vs. 1942)
  - Classify entity types: person, nation, institution, legislation, concept, geographic region
- [ ] Build entity registry with fields:
  - Canonical name, aliases, entity type
  - First appearance (speech + year), last appearance
  - Total mention count, mentions-over-time series
- [ ] Geocode geographic entities to coordinates (for the Map view)
- [ ] Handle domestic US geographic references (states, regions, "the frontier")
- [ ] Handle international references (nations, regions, cities)
- [ ] Store per-speech entity mentions with positions in `/data/entities/entity_mentions.json`
- [ ] Store unified registry in `/data/entities/entity_registry.json`
- [ ] Validate: spot-check entity resolution across eras, check for missed merges or false merges
