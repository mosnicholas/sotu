# 08 — Frontend Setup

## Status: `done`

## Description
Set up the React SPA with build tooling, routing, D3.js integration, and the scaffolding for all views. This is the foundation for all frontend tickets.

## Dependencies
- `00` — Project setup (monorepo structure)

## Tasks
- [ ] Initialize React app (Vite + React + TypeScript)
- [ ] Install core dependencies: D3.js, React Router, any animation libraries
- [ ] Configure build pipeline (dev server, production build, static asset handling)
- [ ] Set up routing structure:
  - `/` — Landing / loading experience
  - `/river` — Timeline stream graph
  - `/map` — Geographic attention map
  - `/web` — Knowledge graph / network
  - `/shape` — Spider graph / radar chart
  - `/speech/:id` — Speech detail page
  - `/compare` — Comparison workbench
  - `/stats` — Corpus statistics dashboard
  - `/data` — Open data / download page
- [ ] Create placeholder page components for each route
- [ ] Set up static data loading from `/data` directory (JSON imports or fetch)
- [ ] Define TypeScript types for all data structures (speeches, themes, entities, scores, relationships)
- [ ] Add a simple data loading utility with chunked/lazy loading support
- [ ] Verify dev server runs and all routes render placeholder content
