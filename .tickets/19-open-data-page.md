# 19 — Open Data / Download Page

## Status: `todo`

## Description
Build the download page that packages the full dataset as a first-class deliverable. Includes downloadable archives, methodology documentation, suggested analyses, optional API, and a permissive license. This turns the project from a website into a platform.

## Dependencies
- `08` — Frontend setup
- `09` — Design system
- `07` — Validated and packaged dataset

## Tasks
- [ ] Build download page layout
- [ ] Provide downloadable dataset:
  - Full compressed archive (all extractions, taxonomy, scores, entities, relationships)
  - Individual file downloads (taxonomy only, entity graph only, etc.)
  - File format documentation alongside each download
- [ ] Document the extraction methodology:
  - Pipeline overview (5 passes)
  - Prompt strategies used
  - Validation approach
  - Known limitations and caveats
- [ ] Suggest analyses people could run:
  - Example research questions
  - Visualization ideas
  - Compatible tools (Python/pandas, R, Observable, etc.)
- [ ] Optionally implement a simple API for programmatic access:
  - Endpoints for speeches, themes, entities, scores
  - JSON responses
  - Rate limiting
- [ ] Add license information:
  - Permissive license encouraging remixing and attribution
  - Citation format
- [ ] Link to source code repository
