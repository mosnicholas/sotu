# 16 — Cross-View Linking

## Status: `todo`

## Description
Wire all four primary views together with shared state so interactions in one view highlight, filter, or navigate in others. This is critical to the "knowledge graph" feeling — the views are four lenses on the same underlying data.

## Dependencies
- `11` — The Shape (spider graph)
- `12` — The River (stream graph)
- `13` — The Map (geographic)
- `14` — The Web (network graph)
- `15` — Speech detail page

## Tasks
- [ ] Design shared state architecture:
  - Current time position / range (shared scrubber)
  - Selected entity (highlighted across all views)
  - Selected theme (highlighted across all views)
  - Active filters (time range, president, era)
  - Navigation context (which view initiated an action)
- [ ] Implement state management (React context, Zustand, or similar)
- [ ] Wire cross-view interactions per spec:
  - Click "China" on **Map** → highlights in **Web**, shows trace on **River**, axis lights up on **Shape**
  - Select time range on **River** → **Map** shows that era's attention, **Web** shows that era's network, **Shape** shows that era's profile
  - Click a node in **Web** → traces it on **River**, locates it on **Map**
  - Scrub time on **Shape** → all other views update to that moment
  - Click into a speech from any view → lands on Speech Detail with context
- [ ] Add a global time scrubber accessible from all views
- [ ] Handle multi-view layout: consider split-screen or dashboard mode where 2+ views are visible simultaneously
- [ ] Ensure transitions between views preserve state (don't reset on navigation)
- [ ] Performance: debounce cross-view updates to prevent cascade lag
- [ ] Test all cross-view interaction paths end-to-end
