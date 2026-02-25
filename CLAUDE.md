# Project: State of the Union Explorer

## Working Directory

Always use the project root as your working directory. Never use absolute paths in commands. Use relative paths:

```bash
# Good
cd frontend && npm install
cd frontend && npx vite build
cd pipeline && node script.js

# Bad
cd /Users/someone/projects/sotu/frontend && npm install
```

## Project Structure

- `frontend/` — React + Vite frontend app
- `pipeline/` — Data processing pipeline (Node.js scripts)
- `data/` — Generated data files
- `.tickets/` — Implementation tickets

## Workflow

### Test Before You Push

Always validate your changes before pushing. Run the relevant checks for whatever you changed:

- **Frontend**: `cd frontend && npx tsc --noEmit` (type check) and `cd frontend && npx vite build` (build check)
- **Pipeline**: `cd pipeline && node <script>` (run the script and verify output)
- **Tests**: Run any existing test suites related to your changes

Do not push code that you haven't verified works.

### Code Quality

Write code like a senior engineer pushing to production. Keep it simple. No over-engineering, no unnecessary abstractions, no clever tricks. If a junior developer can't read it and understand it immediately, simplify it.

### Pre-Commit Checklist

Before every commit, follow this sequence in order:

1. **Run the code-simplifier agent** to review and clean up your changes
2. **For frontend changes**, run `/polish` to refine UI quality and design details
3. **Re-run validation** after the simplifier/polish makes changes (type check, build, tests)
4. **Only then commit and push**

### Push After Major Changes

Commit and push after completing each major change (e.g., finishing a ticket, completing a feature, fixing a bug). Don't let work pile up locally — small, frequent pushes are better than one large push at the end.
