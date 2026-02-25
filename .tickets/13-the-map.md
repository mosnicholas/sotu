# 13 — The Map (Geographic Attention)

## Status: `todo`

## Description
Build the geographic attention map — a world map (and optionally US map) where regions glow and pulse based on how much attention they receive in speeches over time. The timelapse of this view alone — watching geopolitical attention sweep across the globe — should be compelling enough to share widely.

## Dependencies
- `08` — Frontend setup
- `09` — Design system (intensity colors)
- `05` — Entity registry with geocoded coordinates
- `07` — Validated entity mention data

## Tasks
- [ ] Implement the base world map with D3.js geo projection:
  - Dark theme base map (countries/regions as subtle outlines)
  - Region glow/pulse effect proportional to attention intensity
  - Color represents intensity, not political meaning
- [ ] Implement attention rendering:
  - Regions glow based on mention frequency in current time window
  - Intensity gradient: faint mentions → radiating hotspots
  - Consider WebGL for glow/particle effects if performance requires it
- [ ] Implement signature historical patterns:
  - Europe radiating during WWI/WWII
  - Southeast Asia pulsing in the late 1960s
  - Middle East slow burn from the 1970s onward
  - "The frontier" moving westward through the 1800s (domestic US map)
- [ ] Add timelapse / autoplay mode:
  - Auto-sweep from 1790 to present
  - Configurable speed, play/pause
  - This is the most shareable element — optimize for visual impact
- [ ] Add interaction:
  - Click a region → see which speeches mention it, associated themes
  - Filter by theme → see where that theme manifests geographically
  - Hover → tooltip with region name, mention count, top speeches
- [ ] Optionally add a US domestic map toggle (states, regions)
- [ ] Cross-view events: clicking a region emits events for River/Web/Shape (ticket 16)
- [ ] Performance: smooth animation with many simultaneously glowing regions
