# 18 — Corpus Statistics Dashboard

## Status: `todo`

## Description
Build an aggregate metrics dashboard showing derived statistics across the whole dataset as time-series charts. All metrics are computed from the extracted data — speech length trends, vocabulary richness, theme diversity, entity density, reading complexity, and domestic vs. international attention.

## Dependencies
- `08` — Frontend setup
- `09` — Design system
- `07` — Validated and exported data (pre-computed aggregations)
- `04` — Scoring matrix
- `05` — Entity registry

## Tasks
- [ ] Implement time-series chart component (reusable across metrics)
- [ ] Build dashboard layout with metric cards/sections
- [ ] Implement metrics visualizations:
  - Average speech length over time
  - Vocabulary richness / unique word count trends
  - Theme diversity per era (how many themes active simultaneously)
  - Entity density per speech (entities per 1000 words)
  - Reading complexity scores (Flesch-Kincaid or similar)
  - Domestic vs. international attention ratio over time
- [ ] Add hover/click interactions on charts:
  - Hover → tooltip with exact values
  - Click data point → navigate to that speech
- [ ] Add era annotations on time axes (wars, depressions, etc.) for context
- [ ] Ensure all charts use consistent time axis and design system styling
- [ ] Responsive: charts reflow on smaller screens
