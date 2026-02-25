# 07 — Data Validation and Export

## Status: `todo`

## Description
Validate the complete pipeline output for consistency and completeness. Package the full dataset as a downloadable, documented deliverable. The data is a first-class output of this project, not just an intermediate artifact.

## Dependencies
- `02` — Pass 1 extractions
- `03` — Taxonomy
- `04` — Scoring matrix
- `05` — Entity registry
- `06` — Relationship data

## Tasks
- [ ] Run integrity checks across all pipeline outputs:
  - Every speech in metadata has a raw text, extraction, and scoring entry
  - All entity mentions reference valid entity registry IDs
  - All theme references in scores match taxonomy IDs
  - Relationship edges reference valid entity/theme IDs
  - No orphaned or dangling references
- [ ] Validate data shapes and ranges:
  - Scoring values are in [0, 1]
  - Geocoded coordinates are valid lat/lng
  - Temporal metadata is consistent (no future dates, proper ordering)
- [ ] Generate corpus-level summary statistics:
  - Total speeches, date range, presidents covered
  - Theme distribution stats
  - Entity counts by type
  - Graph density metrics
- [ ] Package dataset for download:
  - Create a single compressed archive with all `/data` outputs
  - Include a `README.md` documenting file formats, schemas, and methodology
  - Include license (permissive, encourages remixing and attribution)
- [ ] Optimize data for frontend consumption:
  - Chunk timeline data by era for lazy loading
  - Create lightweight summary versions of large files
  - Pre-compute any aggregations the frontend will need
- [ ] Generate data manifest / version file
