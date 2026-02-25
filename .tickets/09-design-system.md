# 09 — Design System

## Status: `done`

## Description
Establish the visual identity: dark theme, typography, color palette, layout shell, and navigation. The aesthetic targets NYT data journalism / Pudding.cool quality. No partisan imagery — the data IS the visual identity.

## Dependencies
- `08` — Frontend setup (React app must exist)

## Tasks
- [ ] Define color palette:
  - Dark background tones
  - Theme colors (15-25 distinct, perceptually uniform colors for taxonomy themes)
  - Accent / highlight colors for interactions
  - Intensity scales for each theme color (for opacity/saturation mapping)
  - NO red/blue partisan coding
- [ ] Set up typography:
  - Primary font for headings (clean, modern)
  - Monospace or secondary font for data labels
  - Establish type scale (sizes, weights, line-heights)
- [ ] Build layout shell:
  - App chrome / frame
  - Navigation between the four primary views
  - Responsive breakpoints (desktop-first, but graceful on tablet)
- [ ] Build shared UI components:
  - Navigation bar / view switcher
  - Time range selector / scrubber (shared across views)
  - Tooltip component for hover interactions
  - Loading/skeleton states
  - Theme tag/chip component with color
- [ ] Define animation standards:
  - Transition durations and easing curves
  - Standard enter/exit animations for data elements
- [ ] Create a simple style guide page (dev-only) showcasing all tokens and components
