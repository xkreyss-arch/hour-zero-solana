# Hour Zero — STRICT RE-SCORE 2, Viz/Design Critic (12 Dec 2026)

Evaluation only. Nothing changed. Method: served `site/` locally
(`python3 -m http.server`), headless Chromium (Playwright build 1187) via CDP,
screenshots + DOM/geometry measurement at 1280×800, 390×844, 360×740.
0 console/page errors at all widths. Previous viz score: **7.0 FIX
(hero/page sprawl)**; pre-submit panel viz was 6.0. User target avg ≥8.5 —
no inflation applied.

## Score: 7.3/10 — Verdict: FIX (not PASS)

Up from 7.0, and the gain is real but narrow. The **page-sprawl half of the
defect is provably gone**; the **hero-sprawl half is provably not gone — it
grew during integration** and pushed the chart out of the first viewport.
PASS requires the named defect gone; it is half gone. 7.3 is also honestly
below the 8.5 average target on this slice.

| Dimension | /10 | Evidence in one line |
|---|---:|---|
| Chart craft (the one chart) | 8.0 | Direct labels, CI band, honest 0% callout, complete on mobile |
| Hero / first viewport | 5.5 | 364 hero words, zero data points visible @1280×800 |
| Page architecture / edit | 7.0 | Halved height/words, but 3,619 visible words / 9.3 screens remains |
| Mobile | 6.5 | Curve complete; nav Appendix off-screen, tables 1.6–2.1× viewport |
| Typography / visual system | 6.5 | Flat hierarchy, system sans only, ~115-char prose lines |
| Tables | 7.5 | Clean, aligned, CI sub-rows; dense and scroll-clipped on mobile |
| Shareability (OG card) | 8.5 | Best-designed artefact in the package; minor label collisions |
| Contrast / accessibility basics | 8.5 | Min real text contrast 6.04:1; skip link, aria chart label |

## Measured now vs claimed

| Metric | Before fix2 (report) | fix2 claim | **Measured now** |
|---|---:|---:|---:|
| Height @1280×800 | 12,983px | 6,861 → 7,451px | **7,451px (9.3 screens)** ✓ |
| Visible words | 12,625 | 3,208 → 3,619 | **3,619** ✓ (DOM total 8,355) |
| Sections | 7 | 5 | **5** (decay/followup/replication/methodology/appendix) ✓ |
| Hero height @1280 | 549px | 549px | **617px** ✗ grew +68px in integration |
| Chart SVG top @1280 | — | y=721 "in first viewport" | **y=789** — 11px sliver in an 800px viewport |
| Height @390×844 | 21,983px | 12,520px | **13,810px (16.4 screens)** |
| Height @360×740 | 23,308px | 13,362px | **14,695px (19.9 screens)** |
| Mobile curve | 0% off-screen | complete | **Complete** ✓ all 5 labels, 0 SVG text outside viewport @390 and @360 |
| LIVE / "collapse" | present | 0× | **0× / 0×** in rendered text ✓ |
| Horizontal page overflow | — | 0 | **0** @390/@360 ✓ (but see nav/tables below) |
| `<details>` collapsed | 1 | 7 | **8** ✓ |
| OG card | none | 1200×630 | **1200×630, 78,008 B, meta wired** ✓ |

Section geometry @1280: decay y670 h1,190 (401w) · followup y1,859 h1,784
(845w) · replication y3,643 h1,238 (640w) · methodology y4,881 h2,025
(1,202w — largest section, 27% of page height) · appendix y6,906 h329 (53w).
Hero alone: **364 words**.

## What is provably fixed (credit where due)

1. **Page sprawl halved.** 12,983→7,451px, 12,625→3,619 visible words,
   appendix/provenance/venues/explorer demoted into collapsed `<details>`.
   Story order (hero → curve → 65h → replication → method → appendix) reads.
2. **Mobile chart truncation — the old blocking defect — is gone.** Dedicated
   360×330 viewBox variant; at 390px and 360px all five labels
   (58.0/46.0/69.0/49.0/0.0%) and the 0/89 callout are inside the viewport,
   0 SVG text outside. This was viz #1 in the pre-submit panel.
3. **Chart craft is genuinely good.** Direct % labels (no legend hunt for
   values), single CI band instead of triple encoding, +23pp annotation,
   amber 0/89 qualification box on the chart itself, actual-age x labels with
   bin as secondary, aria-label with values.
4. **OG card exists and is strong.** 1200×630, quotable finding left at
   display size, real curve + CI right, 0/89 qualification on-card, URL on
   card, og/twitter meta + alt wired. Ironically its hierarchy (huge
   headline, one number) is what the site hero should look like.
5. **Contrast passes everywhere real.** Ink/cream 15.12, muted/cream 6.54,
   table-head 6.04, link/cream 7.06, caption/white 7.25 — all ≥4.5:1.
   (Apparent `code` failures in automated scan are an rgba-compositing
   artefact; composited they are ~14:1.) Sticky nav, skip link, reduced
   motion respected per fix2 report.

## Top remaining design defects (measured)

### 1. Hero is still a text wall; chart is NOT in the first viewport (the named defect, half-alive)
@1280×800 the first viewport contains: kicker, 31px H1, lede, "Honest
framing" box, snapshot stamp bar, a ~170-word finding paragraph, a
"Rule fired: Scenario B1 (§7)…" line, two stat cards, nav, section H2, chart
title/subtitle — and **zero chart data points** (SVG top y=789, first point
≈y955). The finding is stated three times before any visual (lede → finding
box → stat cards); "4 of 489" appears 5× on the page, "95% CI" 49×,
"birth-slice" 17× in visible text. Hero = 364 words / 617px desktop,
**1,250px @390 (1.5 screens) and 1,337px @360** — mobile first viewport is
kicker+H1+lede+framing+stamp+start of the finding box; stat cards sit at
y1,110, chart at y1,557 (1.8 screens down). fix2's "chart in first viewport
y=721" was true pre-integration and is false now. A judge's first screen is
prose about honesty, not the finding visualised.

### 2. Mobile nav: Appendix is off-screen with no affordance
@390 nav links end at x=468 (Appendix x375–468, viewport 390); @360 worse.
Page has no horizontal overflow because the nav clips — so "Appendix" is
simply unreachable by sight, no scroll shadow/fade. Sticky nav height 40px
also eats mobile viewport permanently. Tables compound it: the three visible
tables are 566/755/560px wide in a 360px client (1.6–2.1×), caption text
clipped mid-sentence at the right edge, columns cut mid-word ("M… RES…"),
no sticky first column, no scroll affordance. The chart got a real mobile
variant; nav and tables did not.

### 3. One chart for a three-finding story; everything else is tables+prose
Exactly one chart-card on the page. The strongest finding (4/489 after 65h)
and the replication/pooled Δ1h and Solana launchpad panel are all rendered
as dense tables (7/6/6 rows, CI sub-rows in every cell) preceded by
845/640-word prose sections. No small multiples, no bar for 4/489, no
dot-whisker for the three Δ1h values. In a Data & Media track this reads as
a well-typeset report, not a visual story.

### 4. Flat type hierarchy, over-wide prose measure
H1 31.2px vs H2 21.6px vs lede 16.8px muted-grey vs body 16px — the
headline finding is set *smaller and greyer* than body-adjacent text, and
"Hour Zero" (the least informative words on the page) is the largest type.
System sans only, no display face, no numerals treatment. Desktop prose runs
the full 1,040px container (~115 chars/line vs FT's ~65–75), which is why
sections feel like walls despite the edit-down. Methodology visible prose
alone is 1,202 words including a single ~330-word blockquote.

### 5. Chart/OG polish nits (small, real)
Chart: top ~25% is empty (100% gridline, max point 69%) — wasted height
that could buy first-viewport fit; amber callout occludes the CI band;
legend row below repeats what direct labels already say. Mobile axis
sub-labels 9.5px, axis labels 11px — legible but at the floor. OG card:
49.0% label is struck through by the line, 0.0% collides with its point,
≈6h/≈24h x-labels crowd; card still shows Snapshot-1-only story (pooled
Δ1h absent from image, present in og:description).

## Honest comparison vs Dune / FT / TradingView tier

Those are 9+ on this rubric: FT visual stories put the chart in the first
viewport with a display headline and ≤~1,000 words of visible prose; Dune
dashboards are scannable grids of live panels with interaction; TradingView
is dense but every pixel is data with hover/crosshair. Hour Zero now has
**one FT-quality chart and one FT-quality OG card** inside a page that is
otherwise a careful academic report: 3,619 visible words, 9.3 desktop
screens, zero interactive viz (0 buttons, chart has no hover/tooltip/
crosshair), no imagery, no second visual. It beats typical hackathon
dashboards on honesty labelling and chart annotation; it does not yet
compete on visual storytelling density. 7.3 = "competent editorial page,
one strong chart" — not 8.5, and awarding 8.5 would be exactly the
checklist inflation the pre-submit panel called out.

## Cheapest point gains (in order)

1. **Cut hero to OG-card discipline** (~1h copy/CSS): headline = finding at
   40px+, one framing line, stat cards; move the 170-word finding box +
   "Rule fired" line into methodology. Target hero ≤320px desktop / ≤600px
   mobile, chart points visible in first viewport @1280 and @390. **+0.5**
2. **Mobile nav + table affordance** (~30min CSS): shrink/wrap nav so all
   five links fit 360px; scroll-shadow or fade on table wraps + sticky first
   column. **+0.2**
3. **Prose measure 68ch + type scale** (~30min CSS): cap paragraph width,
   H1/finding display size up, lede ink not muted. **+0.2**
4. **Second visual for 4/489** (~1–2h): five cohort bars 58→2/0/1/1% or a
   489-dot waffle with 4 lit — the shareable image the followup table isn't.
   **+0.3**
5. **Chart height trim** (y-axis to 80% or shorter SVG) + OG label nudges
   (49.0%/0.0% offsets). **+0.1**

Items 1–3 are pure edit/CSS and would make the hero defect provably gone;
with them this slice plausibly reaches ~8.2. 8.5 needs item 4 as well.

## Bottom line

Page sprawl: fixed, measured. Mobile curve: fixed, measured. OG/share:
added, strong. Hero sprawl: **not fixed — 364 words, chart below the fold
on desktop and 1.8 screens down on mobile.** Score **7.3/10, FIX**. Do not
claim PASS or 8.5 for viz until the hero is cut to match its own OG card.
