# 17 — Comparison Workbench

## Status: `todo`

## Description
Build a freeform analytical surface where users can select any N speeches and compare them side by side. This is the "play with the data" surface — less curated, more analytical. Supports theme comparison, entity overlap, vocabulary analysis, and spider graph overlay.

## Dependencies
- `08` — Frontend setup
- `09` — Design system
- `11` — The Shape (spider graph component, reused for overlay comparison)
- `04` — Scoring matrix
- `05` — Entity registry
- `02` — Pass 1 extractions

## Tasks
- [ ] Build speech selector:
  - Search/filter speeches by president, year, era, keyword
  - Add/remove speeches to comparison set
  - Show selected speeches as removable chips/cards
- [ ] Theme distribution comparison:
  - Side-by-side bar charts or stacked charts of theme scores
  - Highlight themes that differ most between selected speeches
- [ ] Spider graph overlay:
  - Reuse Shape component in compare mode
  - Overlay all selected speeches' shapes with distinct colors
  - Legend mapping colors to speeches
- [ ] Shared vs. unique entities:
  - Venn-style or list view of entities in common vs. unique to each speech
  - Highlight entities that appear in all selected speeches
- [ ] Vocabulary overlap analysis:
  - Common phrases, unique language per speech
  - Word frequency comparison
- [ ] Export comparison data:
  - Download comparison results as JSON or CSV
- [ ] Responsive layout: stack comparisons vertically on smaller screens
