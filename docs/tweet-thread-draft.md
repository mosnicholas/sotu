# SOTU Explorer — Tweet Thread Draft

Screenshots are in `docs/tweet-screenshots/`.

---

## Tweet 1 — Hook

Trump gave his State of the Union last night. I built an app that uses AI to analyze every SOTU ever delivered — all 246 speeches from 1790 to last night.

Here's how 236 years of presidential priorities actually compare.

https://sotu-frontend-8glq.vercel.app

![hero-home](https://raw.githubusercontent.com/mosnicholas/sotu/mosnicholas/tweet-screenshots/docs/tweet-screenshots/hero-home.png)

---

## Tweet 2 — Trump vs Trump (the timely one)

Trump 2018 (1st term) vs Trump 2026 (last night).

2018: the radar clusters around Federal Finance, Economic Development, Social Policy. Domestic grievance.

2026: National Defense and War spike hard — Iran strikes, Maduro captured, tariffs reframed as national security. The shape spread wider and more aggressive. Same president, very different posture.

![compare-trump1-trump2-radar](https://raw.githubusercontent.com/mosnicholas/sotu/mosnicholas/tweet-screenshots/docs/tweet-screenshots/compare-trump1-trump2-radar.png)

---

## Tweet 3 — Washington vs Biden (the bookends)

Washington's 1790 SOTU: 5 commitments, zero individuals named. National defense and democratic ideals dominate.

Biden's 2024: 33 commitments, 25+ named people, the word "predecessor" 15 times. Social policy, labor, infrastructure light up.

234 years reshaped the radar completely.

![compare-washington-biden-radar](https://raw.githubusercontent.com/mosnicholas/sotu/mosnicholas/tweet-screenshots/docs/tweet-screenshots/compare-washington-biden-radar.png)

---

## Tweet 4 — Three crisis presidents

Lincoln 1862: the spike is slave trade and social policy. He's arguing compensated emancipation using census projections.

FDR 1935: labor and economic development. He called welfare "a narcotic."

Biden 2024: scattered — democracy, infrastructure, civil rights, social policy. Everything at once.

Three crises, three completely different shapes.

![compare-lincoln-fdr-biden-radar](https://raw.githubusercontent.com/mosnicholas/sotu/mosnicholas/tweet-screenshots/docs/tweet-screenshots/compare-lincoln-fdr-biden-radar.png)

---

## Tweet 5 — Cleveland vs Harrison (the party flip)

Democrat Cleveland 1887: one giant spike at Federal Finance. He literally abandoned the normal SOTU format to talk only about tariffs. Never mentioned race.

Republican Harrison 1889: broader shape. And one of the strongest civil rights passages of the 19th century: "When is he in fact to have those full civil rights which have so long been his in law?"

![compare-cleveland-harrison-radar](https://raw.githubusercontent.com/mosnicholas/sotu/mosnicholas/tweet-screenshots/docs/tweet-screenshots/compare-cleveland-harrison-radar.png)

---

## Tweet 6 — Eisenhower vs Trump (same party, different century)

Eisenhower 1958: the spike shoots toward Cold War and National Defense. The threat is external.

Trump 2018: Federal Finance, Economic Development, Social Policy. The threat is domestic — immigration, the economy, law and order.

Same party. Completely different shapes.

![compare-eisenhower-trump-radar](https://raw.githubusercontent.com/mosnicholas/sotu/mosnicholas/tweet-screenshots/docs/tweet-screenshots/compare-eisenhower-trump-radar.png)

---

## Tweet 7 — Clinton vs Bush (the 9/11 pivot)

Clinton 1997: spikes in Education, Law & Order, Environment. Peacetime priorities.

Bush 2002: the radar rotates — National Defense and War explode. Everything else shrinks.

One event reshaped presidential priorities more than any in the modern corpus.

![compare-clinton-bush-radar](https://raw.githubusercontent.com/mosnicholas/sotu/mosnicholas/tweet-screenshots/docs/tweet-screenshots/compare-clinton-bush-radar.png)

---

## Tweet 8 — The tradeoff that never broke

Strongest negative correlation in the entire 236-year corpus: foreign policy vs. labor/social welfare (r = -0.475).

When presidents look outward, they stop talking about workers. No president has cracked this in a single speech.

![hero-river](https://raw.githubusercontent.com/mosnicholas/sotu/mosnicholas/tweet-screenshots/docs/tweet-screenshots/hero-river.png)

---

## Tweet 9 — Ghost entities

"Communism": 182 mentions, all packed between 1950-2003. Zero to dominant to zero in 53 years.

"Slavery": 252 mentions, 1810-1962. Referenced a full century after emancipation.

George Washington: mentioned for 236 consecutive years — the only entity spanning the entire corpus.

![hero-web](https://raw.githubusercontent.com/mosnicholas/sotu/mosnicholas/tweet-screenshots/docs/tweet-screenshots/hero-web.png)

---

## Tweet 10 — How it works (for devs)

Each of the 246 speeches goes through a multi-pass pipeline:

1. Claude extracts entities, topics, sentiment arcs, commitments, key passages
2. Scores each speech against a taxonomy of 20 themes with 40+ sub-themes
3. Builds a cross-speech entity registry with co-occurrence graphs

Frontend: React + Vite + D3. Five viz modes — radar profiles, theme rivers, entity graphs, world map, and annotated full text with inline entity highlighting.

![hero-shape](https://raw.githubusercontent.com/mosnicholas/sotu/mosnicholas/tweet-screenshots/docs/tweet-screenshots/hero-shape.png)

---

## Tweet 11 — Open source

The whole thing is open source — pipeline, all 246 extractions, frontend.

https://github.com/mosnicholas/sotu
https://sotu-frontend-8glq.vercel.app

Go compare last night's speech to any in history. Or watch "communism" appear and vanish from presidential vocabulary in real time.

![compare-washington-biden-full](https://raw.githubusercontent.com/mosnicholas/sotu/mosnicholas/tweet-screenshots/docs/tweet-screenshots/compare-washington-biden-full.png)

---

## Bonus tweets (pick any)

### FDR 1941 vs Biden 2024

Biden opened his 2024 SOTU by quoting FDR's January 1941 warning about Hitler.

Here's FDR's actual radar shape vs Biden's. FDR spikes on War and Global Engagement. Biden spreads across Social Policy, Infrastructure, and Civil Rights.

Same existential register, completely different priorities.

![compare-fdr1941-biden2024-radar](https://raw.githubusercontent.com/mosnicholas/sotu/mosnicholas/tweet-screenshots/docs/tweet-screenshots/compare-fdr1941-biden2024-radar.png)

### Lincoln the data scientist

In the middle of the Civil War, Lincoln projected US population growth to 1930, predicting 251M people.

Actual: 123M. Off by 2x. But he pioneered data-driven presidential argument — grounding emancipation in census math 160 years before anyone else tried.

![speech-lincoln-1862](https://raw.githubusercontent.com/mosnicholas/sotu/mosnicholas/tweet-screenshots/docs/tweet-screenshots/speech-lincoln-1862.png)

### FDR vs his own legacy

FDR, architect of the New Deal, called direct welfare "a narcotic, a subtle destroyer of the human spirit" in his 1935 SOTU.

He proposed replacing cash handouts with work programs for 3.5M Americans. The most progressive president used the most conservative framing imaginable.

![speech-fdr-1935](https://raw.githubusercontent.com/mosnicholas/sotu/mosnicholas/tweet-screenshots/docs/tweet-screenshots/speech-fdr-1935.png)

---

## Screenshot index

| File | Best for |
|---|---|
| `hero-home.png` | Hook — clean hero with "246 speeches, 1790-2026" |
| `hero-shape.png` | Technical tweet — animated radar with 20+ axes |
| `hero-river.png` | Theme rivers flowing over 236 years |
| `hero-web.png` | Entity graph — people/nations/institutions |
| `hero-map.png` | World map — geographic attention |
| `hero-stats.png` | Stats/trends overview |
| `hero-speeches.png` | Speeches list page |
| `compare-washington-biden-radar.png` | The bookends — completely different shapes |
| `compare-lincoln-fdr-biden-radar.png` | Three crisis presidents |
| `compare-cleveland-harrison-radar.png` | Party flip on civil rights |
| `compare-eisenhower-trump-radar.png` | Same party, different century |
| `compare-clinton-bush-radar.png` | The 9/11 pivot |
| `compare-trump1-trump2-radar.png` | Same president, 8 years apart |
| `compare-fdr1941-biden2024-radar.png` | Biden quoted FDR — compare the two |
| `compare-*-full.png` | Full comparison pages (radar + summary + timeline) |
| `speech-*.png` | Individual speech pages with sidebar radar |
| `speech-*-full.png` | Full-page speech detail screenshots |
