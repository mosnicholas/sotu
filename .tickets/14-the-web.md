# 14 — The Web (Knowledge Graph / Network)

## Status: `todo`

## Description
Build the force-directed network graph view — the deepest analytical lens. Nodes are entities (or themes, togglable) and edges represent co-occurrence within speeches. Nodes breathe, edges thicken, clusters form and dissolve like organisms over time.

## Dependencies
- `08` — Frontend setup
- `09` — Design system (colors)
- `05` — Entity registry
- `06` — Relationship/co-occurrence data (entity graph, theme correlations)

## Tasks
- [ ] Implement the base force-directed graph with D3.js:
  - Nodes = entities (sized by total mention count)
  - Edges = co-occurrence relationships (thickness = strength)
  - Force simulation: attraction, repulsion, centering
  - Dark theme: nodes as glowing dots, edges as subtle lines
- [ ] Implement node lifecycle animations:
  - Nodes "breathe" — expand when active in current time window, shrink when fading
  - New nodes emerge at periphery as faint dots, pull toward center as they connect
  - Nodes go translucent before disappearing entirely
- [ ] Implement edge dynamics:
  - Edges thicken and thin based on co-occurrence strength in current time window
  - Clusters form and dissolve (e.g., Cold War cluster: NATO, Soviet Union, nuclear weapons)
- [ ] Add time filtering:
  - Filter by time period → watch the network rewire itself decade by decade
  - Animated timelapse: network evolves from 1790 to present
  - Smooth transitions between time states
- [ ] Add interaction:
  - Click any node → highlight all its connections, show temporal profile panel
  - Drag nodes to rearrange
  - Search for specific entities → locate and highlight in graph
  - Zoom and pan
- [ ] Toggle between entity view and theme view:
  - Entity view: nodes are entities, edges are co-occurrence
  - Theme view: nodes are themes, edges are correlation
- [ ] Cross-view events: clicking a node emits events for River/Map/Shape (ticket 16)
- [ ] Performance: handle potentially large graph (hundreds of nodes) — consider level-of-detail, lazy loading relationships
