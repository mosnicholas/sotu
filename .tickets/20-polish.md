# 20 — Polish: Animations, Transitions, Responsiveness, Performance

## Status: `todo`

## Description
Final polish pass across the entire application. Refine animations and transitions, ensure responsiveness, optimize performance (especially for timelapse animations), and ensure the experience feels cohesive and NYT-data-journalism-quality.

## Dependencies
- All previous tickets (10-19) — all views and features should be functionally complete

## Tasks
- [ ] **Animations and transitions:**
  - Smooth view-to-view transitions (not jarring route changes)
  - Data element enter/exit animations consistent across all views
  - Timelapse animations are fluid at 60fps
  - Loading states and skeleton screens for async data
- [ ] **Responsiveness:**
  - Desktop-first, but graceful degradation on tablet
  - Visualizations scale to viewport (no horizontal overflow)
  - Navigation adapts to smaller screens
  - Touch interactions work for scrubbing and dragging
- [ ] **Performance:**
  - Profile and optimize rendering for large datasets
  - Lazy load data by era/chunk (don't load all 230 speeches at once)
  - Debounce/throttle expensive cross-view updates
  - Consider WebGL for particle-heavy views (map glow, network animation) if needed
  - Test on mid-range hardware, not just dev machines
- [ ] **Visual consistency:**
  - All views use the same color palette, typography, spacing
  - Tooltips, hover states, and selection states are consistent
  - Dark theme renders correctly everywhere (no white flashes, no invisible text)
- [ ] **Accessibility basics:**
  - Keyboard navigation for primary interactions
  - Screen reader labels for main sections
  - Sufficient color contrast for text elements
- [ ] **Cross-browser testing:**
  - Chrome, Firefox, Safari (desktop)
  - Verify WebGL fallbacks if used
- [ ] **Final QA:**
  - Walk through all success criteria from the spec
  - 60-second timelapse test: is the experience viscerally compelling?
  - 30-minute exploration test: do users keep finding new patterns?
  - Screenshot/recording test: would someone share this?
