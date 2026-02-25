# 06 — Pass 5: Relationship Extraction

## Status: `todo`

## Description
Extract relationships between entities and themes: within-speech co-occurrence, cross-speech temporal co-evolution, and entity-to-entity connections. This produces the data for the Web (knowledge graph) view and cross-view linking.

## Dependencies
- `02` — Pass 1 extractions
- `03` — Taxonomy
- `04` — Scoring matrix
- `05` — Resolved entity registry

## Tasks
- [ ] **Within-speech relationships:**
  - Which entities co-occur with which themes in each speech?
  - Which entities are mentioned together in the same passages?
  - Store as per-speech relationship tuples
- [ ] **Cross-speech temporal relationships:**
  - Which themes co-evolve over time? (correlation analysis on scoring matrix)
  - Which themes are inversely correlated?
  - Which entities appear together and then diverge?
- [ ] **Entity-to-entity relationships:**
  - Co-occurrence frequency across speeches
  - Temporal profile of co-occurrence (when do two entities appear together?)
  - Relationship type/context where inferrable
- [ ] Compute theme correlation matrix from scoring data
- [ ] Build entity co-occurrence graph with edge weights and temporal annotations
- [ ] Store theme correlations in `/data/relationships/theme_correlations.json`
- [ ] Store entity graph in `/data/relationships/entity_graph.json`
- [ ] Format entity graph for force-directed visualization (nodes + edges with weights)
- [ ] Validate: check that key known historical relationships appear (e.g., Cold War cluster)
