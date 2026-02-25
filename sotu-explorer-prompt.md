# State of the Union Explorer — Project Specification

## Overview

Build a full-stack data science exploration tool that analyzes every State of the Union address in American history (1790–present, 230+ speeches) using LLM-powered extraction, and presents the results through four interconnected interactive visualizations. The goal is to create a compelling, shareable, NYT-data-journalism-quality experience that lets people explore how America's priorities, attention, and language have shifted over 230 years.

This is NOT a content website or a presidential archive. It is a **corpus-level analytical instrument** with beautiful execution. The speeches are raw material. The LLM is the extraction engine. The website is a lens that reveals structure at every zoom level — from centuries down to single paragraphs.

---

## Core Principles

1. **Zero editorial bias.** No preconceptions about themes, topics, or political affiliations. Everything must be derived from the data through open-ended LLM extraction. No red/blue color coding. No hero images of presidents. No American flag imagery. The data is the visual identity.

2. **The data is a deliverable.** The pre-computed extraction dataset should be downloadable and remixable. People should be able to build their own visualizations, run their own analyses, and interpret the data however they want. The website is one view into the dataset, not the only view.

3. **Visual lifetime for themes and entities.** Nothing appears or disappears abruptly. Themes are born, grow, dominate, fade, and sometimes return. This lifecycle should be visible — things bloom into prominence, linger as echoes, and emerge as faint signals before becoming central. The visual experience should feel organic, not like a slideshow of charts.

4. **Knowledge graph thinking.** People should walk away thinking in nodes, edges, and connections. How entities relate to each other, how those relationships change over time, and how geography, themes, and language interweave across centuries.

5. **Research instrument, not infographic.** Beautiful but precise. The ambient visual poetry draws people in, but the analytical rigor is always accessible underneath. Every visualization should support both passive watching (timelapse/autoplay) and active exploration (scrubbing, clicking, drilling into exact values).

---

## Phase 1: Data Pipeline

### Step 0: Source All Speeches

Collect the full text of every State of the Union address from 1790 to present. The American Presidency Project at UC Santa Barbara (presidency.ucsb.edu) is the canonical source. Each speech should be stored with metadata: president name, date, Congress number, delivery format (spoken vs. written message), and any relevant context.

### Pass 1: Open-Ended Extraction (Per Speech)

For each speech independently, use the LLM to extract WITHOUT any predefined taxonomy:

- **Topics discussed** — What subjects does this speech address? Let the model discover them freely.
- **Entities mentioned** — People, nations, institutions, legislation, geographic regions, concepts. Extract every named or referenced entity.
- **Key passages** — The most significant paragraphs or sentences, with reasoning for why they're significant (introduces a new policy, makes a notable rhetorical move, signals a shift in priorities, etc.).
- **Emotional/rhetorical arc** — How does the tone shift from opening to closing? Map the emotional trajectory.
- **Commitments and promises** — What does the president commit to doing or propose?
- **Problems identified** — What challenges or crises does the speech name?
- **Domestic vs. international focus** — What proportion of attention goes where?
- **Geographic references** — Every place mentioned, domestic and international.

Output: Rich structured JSON per speech. The LLM has no list to pick from — it discovers what's there.

### Pass 2: Corpus-Level Taxonomy Synthesis

Take ALL per-speech extractions and have the LLM identify the canonical topic/theme taxonomy across the full corpus:

- Cluster related topics across speeches (e.g., "the economy," "economic conditions," "fiscal policy" → unified theme)
- Build a hierarchical taxonomy — broad categories with sub-themes
- Deduplicate and resolve naming variations
- Aim for roughly 15-25 top-level themes with sub-themes beneath them
- The taxonomy must emerge organically from the data, not be imposed

Output: A structured theme taxonomy with hierarchy and descriptions.

### Pass 3: Scoring and Alignment

Go back through every speech and score it against the established taxonomy:

- For each speech × each theme: a continuous score (0-1) representing how much of the speech addresses that theme
- This produces the core matrix: speeches × themes with real values
- This matrix is the backbone of the timeline river and spider graph visualizations

Output: A scoring matrix (speeches × themes) with continuous values.

### Pass 4: Entity Resolution and Linking

Resolve all extracted entities across the full corpus:

- "Russia," "the Soviet Union," "USSR," "Moscow" → linked entity with temporal metadata
- "the war in Europe" (1942) vs. "the war in Europe" (1917) → disambiguated
- Geographic entities resolved to coordinates where possible (for the map view)
- Build an entity registry with: canonical name, aliases, type (person/nation/institution/legislation/concept/region), first appearance, last appearance, total mentions over time

Output: A unified entity graph with temporal metadata.

### Pass 5: Relationship Extraction

Extract relationships between entities and themes:

- **Within-speech:** Which entities are mentioned alongside which themes? Who is discussed in what context?
- **Cross-speech over time:** Which themes co-evolve? Which are inversely correlated? Which entities appear together and then diverge?
- **Entity-to-entity:** Which nations/institutions/people are mentioned together?

Output: A relationship dataset with temporal annotations, suitable for network visualization.

### Pipeline Output

The complete pipeline produces a structured dataset that is itself a deliverable:

```
/data
  /speeches
    - raw_texts/          # Original speech texts
    - extractions/        # Per-speech JSON from Pass 1
  /taxonomy
    - themes.json         # Hierarchical theme taxonomy from Pass 2
  /scores
    - speech_theme_matrix.json  # Speeches × themes scoring from Pass 3
  /entities
    - entity_registry.json      # Resolved entities from Pass 4
    - entity_mentions.json      # Per-speech entity mentions with positions
  /relationships
    - theme_correlations.json   # Cross-theme relationships from Pass 5
    - entity_graph.json         # Entity-to-entity relationship network
  /metadata
    - speeches_metadata.json    # President, date, format, Congress number
```

---

## Phase 2: The Website

### Design Sensibility

- Dark background, clean typography, high-density visualizations
- Aesthetic reference: NYT data journalism, Pudding.cool
- No partisan imagery or color coding
- The data IS the visual identity
- Responsive, but desktop-first (these visualizations need screen real estate)

### Loading / Methodology Experience

When the site first loads (or on a dedicated "How This Works" section), show a simulated processing sequence that communicates the analytical methodology:

- "Extracting themes from Washington's 1790 address..."
- "Scoring Jefferson's 1801 message..."
- "Resolving entities across 1850-1860..."
- Progress bars, speech counts, processing indicators

This isn't deceptive — the data IS pre-computed — but it makes the analytical process visible and gives people confidence in what they're looking at. It also sets the tone: this is a data science project, not an editorial product.

### The Four Primary Views

Each view reveals the same underlying data through a different lens. They are deeply interconnected — interactions in one view should highlight or filter in others.

---

#### View 1: The River (Timeline Canvas)

**Purpose:** See WHAT America was talking about and WHEN.

A horizontal timeline (1790–present) with themes rendered as flowing bands/streams whose thickness represents how much attention that theme receives in each speech. Like geological strata or a stream graph.

**Visual behavior:**
- Bands have both thickness (attention share) AND opacity/color intensity (how central vs. peripheral the theme is)
- A theme mentioned in one paragraph is a whisper — faint, thin
- A theme consuming a third of the speech is solid, saturated, thick
- Themes fade in gradually as they emerge and fade out slowly as they decline — no abrupt appearance or disappearance
- You can literally see "slavery" swell and then vanish, "atomic energy" spike in the late 1940s, "terrorism" emerge in the 2000s

**Interactivity:**
- Zoom in: bands resolve into individual speeches, clickable
- Zoom out: century-scale patterns emerge
- Click any band at any point → drill into that theme in that speech
- Toggle entity traces: select an entity (e.g., "China") and see a line tracing its mentions overlaid on the river
- Autoplay/timelapse mode: watch the river flow from 1790 to present
- Scrub mode: manually drag through time, everything updates

---

#### View 2: The Map (Geographic Attention)

**Purpose:** See WHERE America's attention was directed and how it shifted globally.

A world map (and optionally a US map for domestic references) where regions light up, glow, and pulse based on how much attention they receive in speeches over time.

**Visual behavior:**
- Regions have a glow/pulse effect proportional to attention intensity
- Europe during WWI isn't just highlighted — it's radiating
- Southeast Asia in the late 1960s pulses, then calms
- The Middle East starts a slow burn in the 1970s that never fully fades
- Domestically, "the frontier" moves westward through the 1800s in real time
- Colors represent intensity, not political meaning

**Interactivity:**
- Timelapse mode: auto-play from 1790 to present, watching geopolitical attention sweep across the globe
- Click a region → see which speeches mention it, what themes are associated with it
- Filter by theme → see where that theme manifests geographically
- Cross-linked: clicking a region highlights it in the River and Web views

**This view alone — the map timelapse — would be compelling enough to share widely.**

---

#### View 3: The Web (Knowledge Graph / Network)

**Purpose:** See HOW things connect to each other and how relationships change.

A force-directed network graph where nodes are entities (or themes, togglable) and edges represent co-occurrence within speeches.

**Visual behavior:**
- Nodes breathe — expanding when active, shrinking as they fade, going translucent before disappearing
- Edges thicken and thin based on co-occurrence strength
- Clusters form and dissolve like organisms
- The "Cold War cluster" (NATO, Soviet Union, nuclear weapons, containment) grows dense and interconnected, then slowly untangles and disperses
- New nodes emerge at the periphery as faint dots, gradually pull toward center as they become more connected

**Interactivity:**
- Filter by time period → watch the network rewire itself decade by decade
- Animated timelapse: watch the network evolve from 1790 to present
- Click any node → highlight all its connections, show temporal profile
- Toggle between entity view and theme view
- Search for specific entities → locate them in the graph

---

#### View 4: The Shape (Spider Graph / Radar Chart Over Time)

**Purpose:** See the multi-dimensional CHARACTER of any speech, president, or era.

A spider/radar graph with 15-20 axes (the top-level themes from the taxonomy) showing the theme intensity profile. The shape IS the fingerprint of that moment.

**Visual behavior:**
- The shape morphs as you scrub through time — watching it animate is one of the most powerful moments in the whole experience
- A speech during the Civil War is a completely different silhouette than one during the Space Race
- Trailing afterimages/ghosts show the shape from 10-20 years prior, so you can see the direction of change
- The shape stretching toward "technology" and pulling away from "agriculture" — with the ghost showing where it used to be

**Interactivity:**
- Scrub through time → shape morphs smoothly
- Autoplay/timelapse: watch the shape transform from 1790 to present
- Select a president → see their average shape, or animate through their speeches
- Select a decade or era → see the aggregate shape
- Compare mode: overlay two shapes (e.g., 1860 vs. 1960, or Lincoln vs. FDR)
- Click any axis → cross-link to that theme in the River view

**This view should be FIRST-CLASS, not a sidebar widget. It's the most novel element.**

---

### Speech Detail Page

When you drill into a single speech from any view:

**Header:**
- President name, date, Congress number
- Delivery format (spoken vs. written)
- Contextual line derived from the data (e.g., what was the dominant theme, was this a wartime speech, etc.)

**AI Summary:**
- 3-4 sentence plain-English summary of the speech (generated during extraction)
- Theme tags/chips from the taxonomy with scores

**Full Text with Toggleable Annotation Layers:**
- Theme highlighting — color-code paragraphs by dominant topic
- Sentiment/rhetorical intensity — margin gutter showing emotional arc paragraph by paragraph
- Entity overlay — highlight all mentioned entities, clickable to jump to their cross-corpus trace
- Key passages — flagged by the LLM as significant, with reasoning

**Contextual Sidebar:**
- Theme scores as a small spider graph
- Where this speech sits on major dimensions relative to all other speeches — is it an outlier?
- Does it introduce a theme for the first time? Is it the last speech to mention an entity?
- Key entities extracted, each clickable

**Navigation:**
- Previous/next speech arrows
- Mini-timeline strip showing where this speech falls in the full archive
- "Compare with..." selector for split-screen comparison

---

### Comparison Workbench

A freeform analytical surface:

- Select any N speeches
- Compare theme distributions side by side
- Shared vs. unique entities
- Vocabulary overlap analysis
- Spider graph overlay
- This is the "play with the data" surface — less curated, more analytical
- Option to export comparison data

---

### Corpus Stats Dashboard

Aggregate derived metrics across the whole dataset:

- Average speech length over time
- Vocabulary richness / unique word count trends
- Theme diversity per era (how many themes active simultaneously)
- Entity density per speech
- Reading complexity scores
- Domestic vs. international attention ratio over time
- All presented as time-series charts, all derived from the extracted data

---

### Open Data / Download Page

- Downloadable dataset: all extractions, taxonomy, scoring matrix, entity graph
- Documentation of the extraction methodology
- Suggested analyses people could run
- Maybe a simple API for programmatic access
- License that encourages remixing and attribution
- This turns the project from a website into a platform

---

## Cross-View Interactions

This is critical to the "knowledge graph" feeling. The four views should be deeply linked:

- Click "China" on the **Map** → highlights in the **Web** graph, shows trace on the **River**, axis lights up on the **Shape**
- Select a time range on the **River** → the **Map** shows that era's geographic attention, the **Web** shows that era's network, the **Shape** shows that era's profile
- Click a node in the **Web** → traces it on the **River**, locates it on the **Map**
- Scrub time on the **Shape** → all other views update to that moment
- Click into a speech from any view → lands on the Speech Detail page with context of how you got there

---

## Technical Considerations

### Speech Sourcing
- American Presidency Project (presidency.ucsb.edu) is the canonical source
- Need to handle both spoken addresses and written messages
- Some early speeches may have OCR artifacts or archaic formatting
- 230+ speeches total — manageable corpus size

### LLM Pipeline
- Each pass should be idempotent and resumable
- Cache intermediate results aggressively
- Consider running Pass 1 in parallel across speeches (they're independent)
- Pass 2 needs all of Pass 1's output
- Passes 3-5 need the taxonomy from Pass 2
- Design prompts to produce consistent JSON schema
- Include validation/retry logic for malformed outputs

### Frontend
- React-based SPA
- D3.js for the River (stream graph), Map (geo projection), and Web (force-directed graph)
- The Spider graph could be D3 or a lighter charting lib
- Smooth animations are critical — requestAnimationFrame, interpolation between states
- Consider WebGL for the more particle-heavy visualizations (map glow, network animation)
- Responsive but desktop-first — these visualizations need space

### Data Loading
- Pre-computed data should be served as static JSON
- Consider chunking by era for the timeline views (don't load all 230 speeches at once)
- The entity graph might be large — lazy load relationships as the user explores

---

## Suggested Build Order

1. **Pipeline first.** Get the extractions right on 10-20 speeches. Validate that the open-ended extraction produces rich, useful output. Iterate on prompts.
2. **Taxonomy synthesis.** Run Pass 2 on the initial batch. See if the emergent taxonomy makes sense. This is the moment of truth for the whole approach.
3. **Full pipeline run.** Once validated, process all 230+ speeches through all 5 passes.
4. **Spider graph timelapse** — prototype first. It's the most novel element and the hardest to know if it works without seeing it. If this is compelling, everything else will follow.
5. **River / timeline canvas** — the primary navigation surface.
6. **Map timelapse** — the most shareable, viral element.
7. **Knowledge graph / Web** — the deepest analytical view.
8. **Speech detail page** — the drill-down destination.
9. **Cross-view linking** — wire everything together.
10. **Open data page** — package and document the dataset.
11. **Polish** — loading experience, transitions, responsiveness.

---

## Success Criteria

Someone should be able to:

1. Watch a 60-second timelapse and viscerally feel 230 years of shifting American priorities
2. Spend 30 minutes exploring and keep finding new patterns and connections
3. Download the dataset and build something entirely different with it
4. Share a screenshot or screen recording that makes other people want to explore it themselves
5. Walk away thinking in terms of knowledge graphs, geographic attention, and multi-dimensional fingerprints of historical moments

The reaction should be: "I had no idea how much the national conversation shifted — I could SEE it moving."
