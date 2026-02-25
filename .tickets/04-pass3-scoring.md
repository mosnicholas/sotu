# 04 — Pass 3: Speech × Theme Scoring

## Status: `todo`

## Description
Score every speech against the taxonomy from Pass 2, producing a continuous 0-1 matrix of speeches × themes. This matrix is the core data structure powering the River (stream graph) and Shape (spider graph) visualizations.

## Dependencies
- `02` — Pass 1 extractions (used as context for scoring)
- `03` — Taxonomy must be finalized

## Tasks
- [ ] Design the scoring prompt:
  - Input: speech text (or Pass 1 extraction) + taxonomy
  - Output: continuous 0-1 score for each top-level theme and sub-theme
  - Score represents proportion of speech attention devoted to that theme
  - Scores should sum to roughly 1.0 across themes (attention is a zero-sum resource)
- [ ] Define JSON output schema for per-speech scoring
- [ ] Implement the scoring runner
- [ ] Make idempotent and resumable
- [ ] Support parallel execution across speeches
- [ ] Add validation: scores are in [0, 1], scores sum approximately to 1.0
- [ ] Run on pilot batch, compare against manual reading of a few speeches
- [ ] Run full corpus scoring
- [ ] Store as `/data/scores/speech_theme_matrix.json`
- [ ] Generate summary statistics: which themes dominate overall, which are rare
- [ ] Spot-check outliers — speeches with unexpected theme distributions
