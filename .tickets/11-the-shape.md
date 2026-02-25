# 11 — The Shape (Spider Graph / Radar Chart)

## Status: `todo`

## Description
Build the spider/radar graph view — the most novel element and the one to prototype first. Each speech/era/president has a multi-dimensional "fingerprint" defined by 15-25 theme axes. The shape morphs over time, with trailing afterimages showing the direction of change. This view should be FIRST-CLASS, not a sidebar widget.

## Dependencies
- `08` — Frontend setup
- `09` — Design system (colors, theme palette)
- `04` — Scoring matrix (speeches × themes data)
- `03` — Taxonomy (theme names and hierarchy)

## Tasks
- [ ] Implement the base radar/spider chart with D3.js:
  - 15-25 axes arranged radially (one per top-level theme)
  - Axis labels with theme names
  - Filled polygon shape from theme scores
  - Smooth interpolation between data points
- [ ] Add time scrubbing:
  - Slider or scrubber to move through speeches chronologically
  - Shape morphs smoothly between speeches (interpolated transitions)
  - Display current speech info (president, year)
- [ ] Add trailing afterimages / ghost shapes:
  - Show the shape from 10-20 years prior as a faded outline
  - Visual direction of change: "stretching toward technology, pulling away from agriculture"
  - Configurable lookback period
- [ ] Implement autoplay / timelapse mode:
  - Animate through all speeches from 1790 to present
  - Configurable speed
  - Play/pause controls
- [ ] Add president selection:
  - Select a president → see their average shape, or animate through their speeches
- [ ] Add era/decade selection:
  - Select a time range → see the aggregate shape
- [ ] Implement compare mode:
  - Overlay two shapes (e.g., 1860 vs. 1960, Lincoln vs. FDR)
  - Distinct colors/styles for each shape
  - Legend showing what each shape represents
- [ ] Click any axis → cross-link to that theme in the River view (emit event for ticket 16)
- [ ] Responsive layout: full-screen treatment, not a small widget
- [ ] Performance: smooth 60fps morphing animation with 15-25 axes
