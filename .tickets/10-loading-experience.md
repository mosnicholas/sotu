# 10 — Loading / Methodology Experience

## Status: `todo`

## Description
Build the initial loading sequence that communicates the analytical methodology. This is a simulated processing sequence showing how the data was extracted — it sets the tone (data science project, not editorial product) and gives users confidence in what they're seeing. The data is pre-computed, but the process is made visible.

## Dependencies
- `08` — Frontend setup
- `09` — Design system (typography, colors, animation standards)

## Tasks
- [ ] Design the loading sequence flow:
  - Simulated steps: extracting themes, scoring speeches, resolving entities, building graph
  - Real speech names and dates cycling through (e.g., "Extracting themes from Washington's 1790 address...")
  - Progress indicators: counts, bars, processing animations
- [ ] Implement the animated sequence:
  - Typewriter or fade-in text effects for processing messages
  - Progress bars that fill across pipeline stages
  - Speech count incrementing
  - Smooth transitions between stages
- [ ] Load actual data during the sequence (double-duty: entertain AND hydrate)
- [ ] Allow skip / fast-forward for returning visitors
- [ ] Optionally make this a dedicated "How This Works" section accessible from nav
- [ ] Ensure the sequence is performant and doesn't block interaction once data is ready
- [ ] Test timing: sequence should feel informative, not tedious (~10-15 seconds max)
