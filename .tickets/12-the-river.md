# 12 — The River (Timeline Stream Graph)

## Status: `todo`

## Description
Build the timeline canvas — a horizontal stream graph (1790–present) where themes flow as bands whose thickness represents attention share. This is the primary navigation surface. Themes fade in and out organically: born, grow, dominate, fade, sometimes return.

## Dependencies
- `08` — Frontend setup
- `09` — Design system (theme colors)
- `04` — Scoring matrix (speeches × themes)
- `03` — Taxonomy (theme names)
- `07` — Validated data (chunked by era for lazy loading)

## Tasks
- [ ] Implement the base stream graph with D3.js:
  - Horizontal time axis (1790–present)
  - Stacked/stream bands for each theme
  - Band thickness = theme attention score for that speech
  - Band opacity/color intensity = how central vs. peripheral the theme is
  - Smooth interpolation between speeches (not step functions)
- [ ] Implement visual lifecycle for themes:
  - Themes fade in gradually as they emerge (thin, low opacity)
  - Themes fade out slowly as they decline (not abrupt disappearance)
  - Organic, flowing feel — not a bar chart over time
- [ ] Add zoom behavior:
  - Zoom out: century-scale patterns, broad theme bands
  - Zoom in: individual speeches become visible and clickable
  - Smooth semantic zoom transitions
- [ ] Add interaction:
  - Hover a band at any point → tooltip with theme name, score, speech info
  - Click a band at any point → drill into that theme in that speech
  - Click a speech → navigate to speech detail page
- [ ] Add entity trace overlay:
  - Toggle: select an entity (e.g., "China")
  - Render a line tracing its mention frequency overlaid on the river
  - Multiple entities can be traced simultaneously
- [ ] Implement autoplay / timelapse mode:
  - Animated playhead sweeping from 1790 to present
  - Configurable speed, play/pause
- [ ] Implement scrub mode:
  - Drag through time manually, all connected views update
- [ ] Handle data loading: lazy load by era chunks for performance
- [ ] Responsive: horizontal scroll on smaller screens, full-width on desktop
