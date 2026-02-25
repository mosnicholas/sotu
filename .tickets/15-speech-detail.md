# 15 — Speech Detail Page

## Status: `todo`

## Description
Build the drill-down page for a single speech, reachable from any view. Includes header with metadata, AI summary, full text with toggleable annotation layers, contextual sidebar with spider graph and outlier analysis, and navigation to adjacent speeches.

## Dependencies
- `08` — Frontend setup
- `09` — Design system
- `02` — Pass 1 extractions (summaries, key passages, entities, rhetorical arc)
- `04` — Scoring matrix (theme scores for sidebar spider graph)
- `05` — Entity registry (for clickable entity links)
- `03` — Taxonomy (theme names/colors for annotations)

## Tasks
- [ ] **Header section:**
  - President name, date, Congress number
  - Delivery format (spoken vs. written)
  - Data-derived contextual line (dominant theme, wartime indicator, etc.)
- [ ] **AI Summary section:**
  - 3-4 sentence plain-English summary from extraction
  - Theme tags/chips with scores, color-coded per design system
- [ ] **Full text with toggleable annotation layers:**
  - Base: clean full text of the speech
  - Layer 1: Theme highlighting — color-code paragraphs by dominant topic
  - Layer 2: Sentiment/rhetorical intensity — margin gutter showing emotional arc
  - Layer 3: Entity overlay — highlight all entities, clickable to their cross-corpus trace
  - Layer 4: Key passages — flagged by LLM as significant, with reasoning tooltip
  - Toggle controls to enable/disable each layer
- [ ] **Contextual sidebar:**
  - Small spider graph showing this speech's theme profile
  - Outlier indicators: where this speech sits relative to all others on major dimensions
  - "Firsts" and "lasts": does it introduce a theme or entity for the first time?
  - Key entities list, each clickable
- [ ] **Navigation:**
  - Previous/next speech arrows
  - Mini-timeline strip showing position in full archive
  - "Compare with..." selector to open split-screen comparison
- [ ] Preserve navigation context (which view the user came from)
- [ ] Deep-linkable URL: `/speech/{speech-id}`
