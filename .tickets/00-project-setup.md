# 00 — Project Setup

## Status: `done`

## Description
Initialize the repository with directory structure, package management, tooling config, and the foundational scaffolding needed by all subsequent tickets.

## Dependencies
None — this is the root ticket.

## Tasks
- [ ] Initialize `package.json` with project metadata
- [ ] Set up monorepo or workspace structure (`/pipeline`, `/frontend`, `/data`)
- [ ] Create canonical data directory layout per spec:
  ```
  /data
    /speeches/raw_texts/
    /speeches/extractions/
    /taxonomy/
    /scores/
    /entities/
    /relationships/
    /metadata/
  ```
- [ ] Add TypeScript config for pipeline scripts
- [ ] Add linting (ESLint) and formatting (Prettier) config
- [ ] Add `.gitignore` (node_modules, .env, build artifacts, large JSON caches)
- [ ] Create `.env.example` with required env vars (LLM API key, etc.)
- [ ] Add a top-level README stub pointing to the spec
- [ ] Verify `npm install` / `npm run` works cleanly
