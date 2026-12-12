# Hour Zero — STRICT RE-SCORE 3, Viz/Design Critic (12 Dec 2026)

Evaluation only. Nothing changed. Method: served `site/` locally, headless
Chromium (Playwright build 1187) via CDP, DOM/geometry + screenshots at
1280×800, 390×844, 360×740. 0 console/page errors, 0 horizontal page
overflow at all widths. Previous viz score: **7.3 FIX (hero sprawl, chart
below fold)**. User target avg ≥8.5 — no inflation applied; fix3's own
predicted gains (rescore2: items 1–3 → ~8.2, +item 4 → 8.5) are tested
against measurement, not credited on delivery.

## Score: 7.7/10 — Verdict: FIX (close; not PASS, not 8.5)

The named hero defect is **provably gone** on desktop and 390px — that is
the real +0.4. It does not reach the predicted 8.2 because three things
regressed or were left half-done while the hero was fixed: (1) the three
new charts have **no mobile geometry** — age-grid labels render at ~6px
on a 360px phone; (2) integration **regrew the page** past its rescore2
size on desktop (12.0 screens, 3,369 visible words); (3) the regenerated
OG card **lost its chart** and wastes a quarter of its canvas. A page
whose newest chart is illegible on mobile does not PASS strict.

| Dimension | /10 | Evidence in one line |
|---|---:|---|
| Hero / first viewport | 8.0 | Finding H1 46.4px, funnel+forest fully in view @1280 and @390 |
| Chart craft (4 visuals now) | 7.5 | Forest/funnel/decay strong; age-grid bloated desktop, ~6px labels mobile |
| Page architecture / edit | 6.5 | 9,602px / 12 screens / 3,369 visible words — regrew after fix3-site |
| Mobile | 6.5 | Nav fits, table pill+sticky col; chart text 6–9px, stat cards cramped 3-across |
| Typography / visual system | 7.5 | 68ch measure, ink lede; muted intros, 35–39% bold in two intros, system sans |
| Tables | 7.5 | Clean desktop; mobile 1.6–2.3× viewport wide, values cut mid-number |
| Shareability (OG card) | 7.5 | Qualified, on-message — but text cards only, ~25% dead canvas, number wraps |
| Contrast / accessibility basics | 8.5 | Aria-labelled charts, skip links, 0 errors; small rendered text is the gap |

## Measured now vs rescore2 / fix3 claims

| Metric | rescore2 | fix3 claim | **Measured now** |
|---|---:|---:|---:|
| Hero words | 364 | 231→~293 | **293** (innerText; incl. chart labels/sources/stamp) |
| First chart @1280×800 | SVG y=789, 0 points visible | funnel y=430, forest y=452 | **funnel y430–600, forest y452–646 — both fully in viewport** ✓ |
| First chart @390×844 | y=1,557 | funnel y=419, forest y=690–824 | **funnel y416–534, forest y687–821 — both in first screen** ✓ |
| First chart @360×740 | y=1,644 | funnel in, forest below | **funnel y493–600 in; forest y774–896 below fold** (as claimed) |
| Header height | 617 / 1,250 / 1,337px | — | **822 / 1,056 / 1,169px** (contains charts now; nav below fold everywhere) |
| H1 / lede | 31.2px "Hour Zero" / muted | 46.4px finding / ink | **46.4px finding / 18.1px ink lede** ✓ (mobile H1 27.5px) |
| Visible words | 3,619 | 2,544 → ~3,370 | **3,369** ✓ claim, ✗ vs rescore2 edit (only −250 net) |
| Page height | 7,451 / 13,810 / 14,695px | — | **9,602 (12.0 scr) / 13,263 (15.7) / 14,093 (19.0)** — desktop +29% vs rescore2 |
| Nav Appendix right edge | x=468 @390 (clipped) | x=343, 6 links fit | **x=343 @390 and @360, all 6 fit** ✓ (but 11.2px type) |
| Tables mobile | 566/755/560px, no cue | sticky col + "scroll →" pill | **560–755px in 360/330px client (1.6–2.3×), pill + sticky first col present** ✓ affordance, width unchanged |
| Prose measure | ~1,040px (~115ch) | ≤68ch | **intros 605px desktop** ✓ |
| Charts on page | 1 | funnel+forest+age-grid+decay | **4 visible SVGs**, 0 SVG text outside viewport at any width ✓ |
| OG card | 1200×630, curve, 8.5 | regenerated, no collisions | **1200×630, 89,699 B, meta/alt qualified** ✓ — but see defect 4 |
| `<details>` collapsed | 8 | — | **13, 0 open** ✓ |

Section geometry @1280: followup y875 h2,176 (905w) · newborn y3,051
h1,764 (541w) · replication y4,815 h1,719 (770w) · decay y6,534 h1,185
(414w) · methodology y7,719 h1,120 (263w) · appendix y8,839 h325 (53w).
"95% CI" appears 55× in visible text (was 49×); "4 of 489" 4×.

## What is provably fixed (credit where due)

1. **Hero defect gone.** Headline = finding at display size, one ink lede
   (23 words), stat row, then two computed charts inside the first
   viewport on desktop and 390px. The 170-word finding box and "Rule
   fired" line are collapsed in methodology (263 visible words, was
   1,201). This was rescore2's cheapest +0.5 and it was earned.
2. **Second/third/fourth visuals exist.** Funnel (489→297→5→4, honestly
   captioned "not sequential survivors"), Δ1h forest with Newcombe
   whiskers, 0-line and dashed 20pp cliff bar, age-grid with Wilson
   whiskers, plus the intact decay curve. All aria-labelled with values.
3. **Mobile nav + table affordance.** All six links fit 360px; overflowing
   tables get sticky first column, sticky capped caption and a
   "scroll →" pill. The decay chart's mobile variant still renders
   complete (scale 0.94 @390).
4. **Type/measure.** 68ch prose, H2 24px, lede ink not muted. Contrast
   and error counts remain clean.

## Remaining defects (measured)

### 1. New charts have no mobile geometry — age-grid labels render ~6px
Decay got a dedicated 360-wide viewBox in fix2; funnel/forest/age-grid
did not. Rendered scale @390/@360: funnel+forest 0.65/0.59, age-grid
0.53/0.48. Effective text sizes @360: age-grid value labels 12.5px→**6.0px**,
axis 12px→**5.7px**; forest axis 11.5px→6.8px, row labels 13px→7.7px;
funnel row labels 13.5px→8.0px. All inside the viewport (0 text outside)
and all below legibility floor — the chart is present but unreadable
without pinch-zoom, on the exact widths rescore2 flagged. Desktop
age-grid is the opposite error: viewBox 640 rendered at 1,010px (scale
1.58), labels ~19.7px, 395px tall for eight near-flat points with the
bottom ~35% of the plot (0–20% band) empty.

### 2. Page regrew; architecture is again the weak dimension
fix3-site cut visible words to 2,544; integration's newborn + age-grid +
sensitivity content brought it to 3,369 and desktop height to 9,602px —
**taller than rescore2's 7,451px**. Followup (905 visible words, 2,176px)
and replication (770w) are again prose+dense-table sections; the funnel
in the hero already tells the followup story, yet the section repeats it
at length with two full tables visible. 13 collapsed `<details>` help,
but a judge still scrolls 12 desktop / 15.7–19 mobile screens.

### 3. Mobile stat cards + hero density at 360px
Three stat cards stay 3-across on mobile: row height 139px @390, 192px
@360, text wrapping mid-phrase ("snapshot-level CI does not exclude
20pp" over 4 lines in a ~100px card). Header is 1,169px @360 (1.58
screens); forest plot starts below the fold. Hero numbers are also
triplicated (headline → stat card → funnel/forest) — defensible as data
labelling, but it is why the header exceeds one screen at every width.

### 4. OG card regressed as a visual
Previous card (8.5) had a real curve; the new one is headline + three
text stat cards (duplicating the hero stat row) over cream, with the
bottom ~160px (~25% of 630) empty and "47.6% → 45.0%" wrapping across
lines. Qualifications and URL are present and correct — it is honest,
but it is no longer the best-designed artefact in the package, and at
feed-thumbnail size it reads as a text slide, not a finding visual.

### 5. Chart/typography polish nits (small, real)
Funnel: the 5 and 4 bars are indistinguishable slivers (honest scale,
but the two numbers that matter get the least ink; right half of the
card is empty below the 297 bar). Forest: pooled row is green/bold —
visual emphasis on the one estimate the caption calls "descriptive
only". Decay: top ~25% still empty (100% gridline, max point 69%).
Intros are muted grey at 16px with bold inflation — newborn intro
42/119 words bold (35%), replication 56/143 (39%) — so emphasis no
longer emphasises. Nav type 11.2px mobile. Source lines expose raw
filenames (`data/followup-20261211T181545Z.json`) in the hero.
Zero interactive viz remains (0 buttons; 1 input = explorer search).

## Honest comparison vs Dune / FT / TradingView tier

Still not 8.5 territory. FT visual stories: chart in first viewport
(now true here), ≤~1,000 visible words (here 3,369), charts legible at
360px (here age-grid is not). The hero now genuinely resembles the OG
discipline rescore2 asked for, and four honest, well-annotated charts
beat most hackathon dashboards. But the page around them is a 12-screen
report with triplicated headline numbers, and mobile — where judges
share links — gets shrunken desktop charts. 7.7 = "strong hero, real
visual story, unfinished mobile + edit". Awarding 8.5 would credit the
fix3 checklist over the rendered result.

## Cheapest point gains (in order)

1. **Mobile viewBox variants for funnel/forest/age-grid** (reuse decay's
   pattern; ~1–2h): target rendered label text ≥10px @360. **+0.3** —
   this alone plausibly earns PASS.
2. **Re-edit followup/replication visible prose** (~1h copy): collapse
   launchpad table, cut intros toward 80 words each, de-bold to ≤15%.
   Target ≤2,800 visible words / ≤10 desktop screens. **+0.2**
3. **OG card**: fill the dead quarter with the funnel bars (or restore a
   chart), stop "47.6% → 45.0%" wrapping. **+0.15**
4. **Mobile stat row**: stack or 1+2 layout under 480px; drop one
   duplication layer. **+0.1**
5. **Age-grid desktop cap** (rendered width ≤760px, y-axis 0–60%):
   kills the bloat and empty band. **+0.05**

Items 1–3 are small, bounded edits; with them this slice plausibly
reaches ~8.4. 8.5 still needs the architecture cut in item 2 to land
fully, not partially.

## Bottom line

Hero: fixed, measured. Nav/tables/measure: fixed, measured. New-chart
mobile legibility: **not fixed — ~6px age-grid labels @360**. Page
size: regrown past rescore2 on desktop. OG: honest but visually
regressed. Score **7.7/10, FIX**. Do not claim PASS or 8.5 for viz
until the new charts are legible on a 360px phone.
