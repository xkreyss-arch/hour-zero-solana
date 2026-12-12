# Hour Zero — STRICT RE-SCORE 4, Viz/Design Critic (12 Dec 2026)

Evaluation only. Nothing changed. Method: served `site/` locally, headless
Chromium (Playwright build 1187) via CDP, cache disabled, DOM/geometry +
screenshots at 1280×800, 390×844, 360×740, measured independently of the
fix4 reports. 0 console/page/log errors, 0 horizontal page overflow at all
widths. Previous viz score: **7.7 FIX (new charts illegible on mobile, page
regrown, OG card regressed)**. User target avg ≥8.5 — no inflation applied;
rescore3's predicted gains (item 1 → PASS, items 1–3 → ~8.4) are tested
against measurement, not credited on delivery.

## Score: 8.2/10 — Verdict: PASS (not 8.5)

Every defect rescore3 named is **provably fixed or materially reduced**:
mobile chart labels went from ~6px to ≥10.3px at 360px, the page shrank
from 12.0 to 9.1 desktop screens, and the OG card regained its funnel.
That earns PASS. It does not reach 8.5 because integration regrew part of
the edit (6,667px/2,169w pre-integration → 7,299px/2,509w), mobile tables
are still 1.7–2.5× viewport wide, the forest plot still isn't fully in
the first mobile screen, and there is still zero interactive viz. 8.2 =
"legible everywhere, edited, shareable — still a long report, not an
FT-tier visual story."

| Dimension | /10 | Evidence in one line |
|---|---:|---|
| Hero / first viewport | 8.5 | Finding H1 46.4px, funnel+forest fully in view @1280; forest only starts @360 |
| Chart craft (4 visuals) | 8.5 | All four legible at every width; decay/age-grid still carry empty bands |
| Page architecture / edit | 7.5 | 7,299px / 9.1 screens / 2,509 words — under rescore3 targets, still 2.5× FT length |
| Mobile | 8.0 | Labels ≥10.3px, stat 1+2 stack, nav fits; tables 1.7–2.5× wide, header 1.4 screens |
| Typography / visual system | 8.0 | 68ch measure, ink intros, bold ≤14% (was 35–39%); system sans, dense qualifiers |
| Tables | 7.5 | Clean desktop; mobile width unchanged, affordance only (sticky col + pill) |
| Shareability (OG card) | 8.5 | Funnel restored, no dead canvas, no wrapping, qualified |
| Contrast / accessibility basics | 8.5 | Aria-labelled charts, 0 errors, ≥10px rendered chart text now |

## Measured now vs rescore3 / fix4 claims

| Metric | rescore3 | fix4 claim | **Measured now** |
|---|---:|---:|---:|
| Age-grid min label @360 | 5.7px | 10.8px | **10.8px** ✓ (viewBox 340×262, scale 0.90) |
| Forest min label @360 | 6.8px | 10.8px | **10.8px** ✓ |
| Funnel min label @360 | 7.9px | 11.3px | **11.3px** ✓ (short labels) |
| Decay min label @360 | 8.2px | 10.3px | **10.3px** ✓ |
| Min label @390 (all charts) | 6–9px | 11.3–12.4px | **11.3–12.4px** ✓ |
| Page height @1280 | 9,602px (12.0 scr) | 6,667 site → 7,299 integrated | **7,299px (9.1 scr)** ✓ integration figure |
| Visible words @1280 | 3,369 | 2,169 → 2,509 | **2,509** ✓ (2,449 mobile; lede sentence hidden) |
| Page height @390 / @360 | 13,263 / 14,093 | 10,230 / 10,598 | **10,230 (12.1 scr) / 10,598 (14.3 scr)** ✓ |
| Header @1280 / @390 / @360 | 822 / 1,056 / 1,169px | 739 / — / 1,021 | **739 / 1,056 / 1,037px** (360 claim was pre-integration) |
| Funnel+forest @1280×800 | y430–600 / y452–646 | in view | **y430–600 / y409–602, both fully in viewport** ✓ |
| Forest @390×844 | y687–821 | y645–866 | **y645–866 — bottom 22px below fold** |
| Forest @360×740 | y774–896 (below) | y630–831 | **y647–848 — starts in first screen, ~108px below fold** |
| Stat row @360 | 192px, 3-across | 157px, 1+2 | **174px, 1+2 stacked** ✓ layout, height regrew with longer labels |
| Stat row @1280 | — | — | 3×340px cards, 88px tall, one qualifier each ✓ |
| Hero words | 293 | — | **245 @1280 / 199 mobile** |
| Desktop age-grid | 1,010px wide, labels ~19.7px | capped 750px, ~14.1px, 0–60% | **750×293px, labels 14.1px, 0–60% axis** ✓ |
| OG card | text cards, ~25% dead, wrap | funnel restored, 83,500 B | **1200×630, 83,500 B, funnel fills left, "48.9% → 45.5%" one line** ✓ |
| Nav Appendix right edge | x=343, 11.2px | x=351, 11.52px | **x=351 @360/@390, 11.52px, all 6 fit** ✓ (9px margin @360) |
| Tables mobile | 560–755px, 1.6–2.3× | affordance only | **visible tables 560–755px in 304–330px client (1.7–2.5×)** — width unchanged |
| Intro bold | 35–39% | cut | **≤14% in every section intro** ✓ |
| `<details>` collapsed | 13 | 16 | **16, 0 open** ✓ |
| Errors / h-overflow | 0 / 0 | 0 / 0 | **0 / 0 at all widths** ✓ |

Section geometry @1280: followup y792 h1,028 (372w) · newborn y1,819
h1,969 (717w) · replication y3,789 h1,463 (682w) · decay y5,252 h1,041
(286w) · methodology y6,293 h523 (93w) · appendix y6,816 h268 (43w).
"95% CI" appears 53× in visible text (was 55×).

## What is provably fixed (credit where due)

1. **Mobile chart geometry exists.** Dedicated 340-wide viewBox variants
   for funnel/forest/age-grid ≤640px; every chart's smallest rendered
   label is ≥10.3px @360 and ≥11.3px @390, 0 SVG text outside the
   viewport at any width. Rescore3's blocking defect is gone — verified
   in screenshots, not just geometry: age-grid @360 reads cleanly.
2. **The edit landed and mostly survived integration.** 9,602→7,299px,
   3,369→2,509 words — inside rescore3's ≤10-screen / ≤2,800-word
   targets even after window-2/venue content added back 632px/340w.
   Followup collapsed from 2,176px/905w to 1,028px/372w.
3. **OG card is a visual again.** Funnel bars (489/297/5/4, "not
   sequential survivors") fill the previously dead quarter, Δ1h and
   newborn cards stack right, nothing wraps, qualifiers and URL present.
   At feed-thumbnail size it reads as a finding, not a text slide.
4. **Stat cards + de-emphasis.** Mobile 1+2 stack (full-width headline
   card, two half cards), pooled forest row grey not green, raw
   filenames out of the hero, bold inflation gone, intros ink.

## Remaining defects (measured)

### 1. Architecture is still the weak dimension — integration regrew the edit
fix4-site delivered 6,667px/2,169w; integration's window-2 + venue-split
content brought it to 7,299px/2,509w. Newborn (1,969px, 717w) and
replication (1,463px, 682w) are again prose+two-table sections, and the
funnel/forest in the hero already tell much of their story. A judge
scrolls 9.1 desktop / 12.1–14.3 mobile screens. Better than rescore3,
still ~2.5× an FT visual story's visible word count.

### 2. Mobile tables: affordance, not solution
Visible tables render 560–755px wide inside 304–330px clients
(1.7–2.5× viewport) at 360px. Sticky first column + "scroll →" pill
help, but values are still cut mid-number and the reader must pan every
table. This is now the worst mobile surface, since charts are fixed.

### 3. Forest still not fully in the first mobile screen
Header is 1,037px @360 (1.40 screens) and 1,056px @390. Funnel is fully
in view at both widths; forest runs y647–848 @360 (fold 740) and
y645–866 @390 (fold 844). Better than rescore3 (forest entirely below
fold @360), but the second hero chart still requires a scroll on phones,
and nav sits below the fold everywhere. Stat row regrew to 174px @360
(claim 157px) as integration lengthened the card labels; the two half
cards carry 4 lines of qualifier text each.

### 4. Empty plot area + honest-scale slivers (chart polish)
Decay @1280 is 1,006×491px with the 100% gridline drawn and max point
69% — top ~25% empty. Age-grid points span 36.7–50.8% on a 0–60% axis,
so the bottom ~half of the plot is near-empty at every width (the
0–60% cap helped; it did not solve it). Funnel's 5 and 4 bars remain
indistinguishable slivers with the card's right half empty below the
297 bar — honest scale, but the two numbers that matter get the least
ink. Desktop age-grid labels at 14.1px are now larger than body text.

### 5. No interactive viz; repetition persists
0 buttons, 1 input (explorer search) — unchanged across four rounds.
Headline numbers still appear in H1 → stat card → funnel/forest → OG
card. "95% CI" 53× visible. Nav type 11.52px mobile with 9px right
margin @360. System sans throughout; the visual system is clean but
generic — nothing a judge would screenshot for craft alone.

## Honest comparison vs Dune / FT / TradingView tier

Closer, not there. FT visual stories: chart in first viewport (true on
desktop, half-true on mobile), ≤~1,000 visible words (here 2,509),
charts legible at 360px (now true), tables that fit phones (not true).
Dune/TradingView tier implies interactive exploration (here: none).
What this page now is: a well-edited, honest, fully legible data report
with a strong hero and a shareable card — comfortably PASS for a
hackathon slice, and better than most hackathon dashboards. Awarding
8.5 would require ignoring the 9-screen length, mobile table panning,
and zero interactivity. 8.2 is the measured result, +0.5 on rescore3.

## Cheapest point gains (in order)

1. **Collapse one table per heavy section** (newborn venue table,
   replication second table → `<details>`, ~30min): target ≤6,500px /
   ≤2,200 visible words. **+0.1**
2. **Mobile table priority columns** (hide CI columns ≤640px or
   card-layout rows, ~1h): no table wider than ~1.3× viewport. **+0.1**
3. **Decay y-cap 0–80% + age-grid annotation band** (~20min, keep axis
   honest and labelled): kills both empty bands. **+0.05**
4. **Mobile header trim** (shorter stat qualifiers / smaller H1 @360,
   ~20min): forest fully above the 740px fold. **+0.05**
5. **One interactive element** (hover/tap values on decay+age-grid, or
   explorer mini-chart, ~2h): first step toward Dune tier. **+0.1**

Items 1–4 are small bounded edits; with them this slice plausibly
reaches ~8.4–8.5. Item 5 is what separates "report" from "product".

## Bottom line

Mobile labels: **fixed, measured ≥10.3px @360**. Page size: **fixed to
9.1 screens / 2,509 words** (partially regrown by integration). OG:
**fixed, funnel restored**. Stat cards: **fixed, 1+2**. Remaining:
mobile table panning, forest below mobile fold, empty plot bands, no
interactivity, 2.5× FT word count. Score **8.2/10, PASS** — short of
the 8.5 target, and the gap is now architecture/tables/interaction,
not legibility.
