# 03 — Pass 2: Corpus-Level Taxonomy Synthesis

## Status: `todo`

## Description
Take ALL per-speech extractions from Pass 1 and have the LLM synthesize a canonical topic/theme taxonomy for the entire corpus. This produces 15-25 top-level themes with sub-themes, all organically derived from the data. This taxonomy is the backbone of the spider graph and river visualizations.

## Dependencies
- `02` — All Pass 1 extractions must be complete

## Tasks
- [ ] Aggregate all topics/themes discovered across all Pass 1 extractions
- [ ] Design the taxonomy synthesis prompt:
  - Cluster related topics (e.g., "the economy," "economic conditions," "fiscal policy" → unified theme)
  - Build hierarchical structure (broad categories → sub-themes)
  - Deduplicate and resolve naming variations
  - Target 15-25 top-level themes
- [ ] Handle context window limitations — may need to batch or summarize Pass 1 outputs
- [ ] Run the synthesis and review the emergent taxonomy
- [ ] Validate: does the taxonomy cover the full breadth of the corpus? Are themes balanced?
- [ ] Iterate on prompts if taxonomy is too broad, too narrow, or missing obvious categories
- [ ] Store output as `/data/taxonomy/themes.json` with:
  - Theme ID, canonical name, description
  - Sub-themes with same structure
  - Hierarchy relationships
- [ ] Document the taxonomy for the open data page
