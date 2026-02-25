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
