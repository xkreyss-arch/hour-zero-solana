# Viz Critic — Hour Zero Phase 2 audit

**Auditor:** VIZ CRITIC (subagent) · **Date:** 2026-12-11 (WIB)
**Scope:** `site/` (index.html, style.css, app.js — Phase 2 working tree), live data
`data/latest.json` (CoinGecko 2026-12-09T01:19:59Z, 489 pools)
**Method:** read `data-visualization-discipline/SKILL.md` in full; served the site locally
(`python3 -m http.server`, port 8132) and rendered it in headless Chromium
(Playwright-core + cached Chromium 1187) at 1280 / 390 / 360 px. Zero console errors,
zero page errors, zero failed requests at all three widths; no horizontal page overflow
at any width. Numbers independently recomputed in Python (Wilson 95% + 50% CIs, venue
aggregates, per-token reps, sensitivity rows) and compared against the live DOM.

## Overall verdict: PASS

The Phase 2 rebuild (TradingView area recipe, nested CI bands, level lines, regime
shading, Stripe tables, warm-cream background) passes the delivery gate. Three defects
were found during the audit and fixed in-tree before this verdict: venue-board status
pill overflowing into the Launchpad column, appendix "suppressed (n=…)" pills clipped
by the next cell, and the crosshair dying on the 7–30d point's baseline edge. All three
were re-verified fixed (see Findings F5–F7, now closed).

| # | Severity | Finding | Status |
|---|----------|---------|--------|
| F1 | Major (prior round) | Alive line struck through the `0.0% · n=89` and `46.0% · n=100` labels | FIXED + re-verified: **0 differing pixels in all 31 label ink bands** (line-hide pixel-diff test, threshold 30/255) |
| F2 | Medium (prior round) | Points plotted at bin midpoints, not actual ages | FIXED (kept): points at measured median ages 0.032 / 1.029 / 6.011 / 24.027 / 168.022 h, verified from `pool_created_at` |
| F3 | Minor (prior round) | Venue tables overflowed at 1280 px | FIXED (kept): all 6 tables 0 px overflow at 1280 px after the Phase 2 columns were added |
| F5 | Major (this round) | Venue-board status pill overflowed into the Launchpad column | FIXED: `.venue-status` is now `display: block`, wraps to two lines; 0 px overflow on all 9 pills |
| F6 | Medium (this round) | Appendix "suppressed (n=8)" pills clipped by the next cell's background in the 104 px fixed columns | FIXED: `.table--dense .pill` wraps; 0 clipped pills of 45 |
| F7 | Minor (this round) | Crosshair died exactly on the 7–30d point (sits on the 0% baseline, the hover zone's edge) | FIXED: hover zone extended 10 px below the baseline; all 5 points show crosshair + tooltip on real mouse hover |

## Verdicts per chart / region

| Visual | Verdict | Note |
|---|---|---|
| Decay curve (rebuilt) | **PASS** | Area + 2 px line, nested 50%/95% CI bands, level lines, regime shading, crossing marker, key-point labels only, crosshair + last-value tag |
| Exact-values table | **PASS** | 9 cols, bar column, sortable, 0 px overflow at 1280 |
| Venue leaderboard + appendix | **PASS** | Sparkline column, status pills, sortable, benchmark pinned on sort, 0 px overflow |
| Cohort explorer | **PASS** | Reserve bars (capped at the $1k floor, disclosed in caption), alive pills, header sort wired to the sort control |
| Provenance table | **PASS** | Status pills + coverage bars, sortable |
| Sensitivity table | **PASS** | Bar column, sortable; all 5 rows recompute exactly |
| Background | **PASS** | Warm cream `#F6F3EC` + white cards; every text pair ≥ 4.5:1, verified on the rendered page (see below) |

## Stage-by-stage audit

### Stage 1 — Intent

- **One conclusion per chart: PASS.** Decay curve = "no first-hour cliff; the largest step
  is the 7–30d cohort and it is inactivity, not survival" — stated as the chart's action
  title, the subtitle, the Interpretation line, and the hero finding, all generated from
  the same model. No two visuals answer the same question (gate 3 pairwise — see below).
- **North star dominant: PASS.** The B1 headline is the largest text block, first in
  reading order, in an accent-bordered panel at 1.5rem; the chart action title (1.25rem)
  restates it at the chart.
- **B1 headline frozen: PASS.** Rendered hero text is byte-identical to the frozen B1
  wording verified in the 2026-12-10 QA report (58.0% vs 46.0%, 12.0pp, CIs 48.2–67.2 vs
  36.6–55.7, +23.0pp rise, 49.0pp largest step, 2.6-minute slice, no trades in 24h).
- **Non-monotone shape preserved: PASS.** The +23pp rise is visible as a rising segment
  with a labelled `↗ +23 pp` annotation; the area fill follows the polyline exactly and
  nothing is smoothed.

### Stage 2 — Data

- **Labels match geometry, same rounding: PASS (gate 9, measured).** Y-axis linear 0–100%
  from 0. Point `cy` values equal theoretical `y(pct)` for all five points. Band edges
  recomputed independently: 95% band top 144.9 / 183.6 / 111.0 / 173.8 / 358.0 and 50%
  band top 164.9 / 205.1 / 128.5 / 195.0 / 370.3 match the Python Wilson computation
  (z=1.96 / z=0.6745) to ≤0.1 px.
- **Level lines: PASS.** Peak = 69.0% (6–24h, computed live); lines at 34.5% / 6.9% /
  0.7% of peak, labelled at the right edge with both the fraction and the value.
- **Gate 3 pairwise (same number in ≥2 places — all agree): PASS.** Hero ↔ stat cards ↔
  chart labels ↔ exact-values table ↔ "Cite this": 58.0 / 46.0 / 69.0 / 49.0 / 0.0%;
  CIs 48.2–67.2 / 36.6–55.7 / 59.4–77.2 / 39.4–58.7 / 0.0–4.1%; 12 pp first-hour gap;
  +23 pp rise; 49 pp largest step. Per-token note "222 of 473 tokens alive (46.9%, 95%
  CI 42.5–51.4%)" recomputed independently. Sensitivity rows 58.0 / 50.0 / 34.0 / 71.0 /
  45.0% with CIs recomputed independently. Venue board Pump.fun 414 pools, 84.7% share,
  57.6% (49/85), gap −27.0 pp, median reserve $1,341 recomputed independently.
- **Gate 7 denominators: PASS.** Every % shows n + Wilson 95% CI; suppression rules
  enforced in code and rendered (n<30 → % withheld; n=0 → "not measured", never 0%).
  The 0.0% at 7–30d is a measured 0/89, shown with CI 0.0–4.1% — not a missing-data zero.
- **Zero given explicit non-length form: PASS.** The 0.0% point has an amber ring, an
  amber label, the amber callout, and a 0.0% bar + "0.0%" text in the table (empty track,
  never an invisible zero).
- **Aggregation/attribution (gate 6): PASS.** No mean/median confusion; medians used for
  reserve/FDV; no causal claim anywhere. Cross-sectional nature disclosed in the hero,
  the chart note, the Technical line, and Methodology.
- **Deliberate deviations (documented in `skill-reviews/design-references.md`):**
  1. "Half-life marker" → first-cohort-below-50%-of-peak marker. A half-life cannot be
     labelled: the framework forbids estimating one (no observed time-to-event). The
     marker says only what was measured.
  2. "Nested 50%/95% CI bands" — the inner 50% band is computed live from the same k
     and n (z=0.6745) and labelled as such; it introduces no new data and changes no
     published number.

### Stage 3 — Form

- **One object drawn once: PASS with a sanctioned exception.** `n` appears once per chart
  point (key points only now). The bar/sparkline columns encode their own row's number a
  second time as length — the Stripe pattern the brief requires — but both derive from
  the same computed value, never hand-written twice, so gate 3's agreement check holds
  trivially. The chart + exact-values table pair is the skill's sanctioned fallback, not
  a repetition.
- **Chart type fits the question: PASS.** One series over ordered age bins → area + line +
  points; reserve tiers are context lines, not competitors. No stacking, no pie, no dual
  axis, no candlesticks.
- **Tables disciplined: PASS.** Numeric columns right-aligned + `tabular-nums`; units in
  headers; sticky headers; hairline-only separators; 40–48 px rows (compact tables 8 px
  padding); suppression states as soft pills; empty cells are explicit dashes (sparkline
  "—" where <2 measurable cohorts; bar "—" where % withheld). Sortable headers with
  `aria-sort` on all 6 tables (42 sortable headers + explorer's 8 wired to its sort
  control); benchmark row stays pinned when the venue board is sorted.
- **Zero-value handling in tables: PASS.** 0.0% cells shown with n + CI (measured zeros),
  distinct from "not measured" / "suppressed" pills and from "—" dashes.

### Stage 4 — Encoding

- **Color = category/threshold only: PASS.** One categorical color (alive green `#006b43`
  = Alive series only, 6.60:1 on white); tiers demoted to a single grey (`#7a879c`) told
  apart by dash pattern and line width; amber (`#6d4c00` text, 7.82:1) only for the
  qualified/threshold state; red only for negative price change, always with a `−` sign
  as second channel. Category colors: 1 (limit 6–8). Same entity same color across chart,
  legend, and tables.
- **Tone: PASS.** Warm paper `#F6F3EC` + white cards + hairline borders + 2 px radius;
  system font stack (no Inter/Roboto); no gradients on data surfaces except the chart's
  own area fill (a data encoding, not decoration); no glassmorphism; no dark hero split.
- **Self-invented encodings explained on the chart (gate 5): PASS.** Regime bands
  explained in the Technical line; CI bands explained in the legend + Technical line;
  sparkline/bar scales explained by headers and the explorer caption (reserve-bar cap
  disclosed); level lines labelled in place.

### Stage 5 — Delivery gate (rendered-product checks)

1. **Positioning + conclusion sentences: PASS.** Audience (hackathon judges / analysts)
   → static conclusion page with interactive tables. North star (B1 finding) dominant by
   panel + position + size. Every visual has a one-sentence conclusion; the headliner
   ("no first-hour cliff; the 49 pp step is inactivity, not survival") is marked in the
   hero, the chart action title, the Interpretation line, and the stat row.
2. **Cover-the-text test: PASS.** Line-hide pixel-diff test: hid all stroked lines/paths,
   diffed inside all 31 SVG text ink bands — **0 differing pixels** (threshold 30/255).
   The geometry alone reads flat → rise → plunge.
3. **Audience two-by-two: PASS.** No two visuals answer the same question; chart + table
   are the same dataset by design. All shared numbers agree (see Stage 2). One product,
   one cutoff (2026-12-09T01:19:59Z), one source (CoinGecko API) throughout.
4. **Color: PASS.** Entity→color map exists and is used everywhere; 1 category color;
   alert red only on negative change; every color-coded state has a second channel
   (sign, text, dash, position).
5. **Reader decode spot-check: PASS.** "58.0% · n=100" = share alive of the 0–1h cohort,
   percent, n=100; "49 pp" = largest adjacent step, percentage points, 1–7d → 7–30d;
   "34.5%" = 50% of the 69.0% peak. No unexplained invented encoding.
6. **Aggregation/attribution: PASS.** See Stage 2.
7. **Denominators: PASS.** See Stage 2.
8. **Axes + labels: PASS.** Single linear 0–100% value axis from 0; log age axis with
   honest median-age positions; no dual axis; key-point labels + light y-axis retained
   (both present, exceeding the either/or minimum).
9. **Proportion: PASS.** No length-encoded chart marks other than the table bars. Bar
   widths verified linear 0–100% (69.0% → 69% width; 0.0% → empty track + "0.0%" text;
   no `min-width` or border inflation). Reserve bars use a capped linear scale
   (reserve / $1,000 alive floor) disclosed in the table caption — a stated scale, not
   a hidden additive constant. No animation: dynamic sub-items N/A.

## Contrast (rendered page, computed from `getComputedStyle`)

| Pair | Ratio | Bar |
|---|---|---|
| Body text on page bg | 15.12:1 | ✓ |
| Hero finding on card | 16.75:1 | ✓ |
| Subtitle muted on bg | 6.54:1 | ✓ |
| Caption muted on panel-2 | 6.04:1 | ✓ |
| Footer link on bg | 7.06:1 | ✓ |
| LIVE badge text on ink | 16.11:1 | ✓ |
| Pill OK `#006b43` on `#dcefe4` | 5.50:1 | ✓ |
| Pill warn `#6d4c00` on `#fdf0c8` | 6.88:1 | ✓ |
| Pill muted `#5d564a` on `#efeadd` | 6.04:1 | ✓ |
| Table header on panel-2 | 6.04:1 | ✓ |
| Alive green on white | 6.60:1 | ✓ |

Graphics-only greys (tier lines `#7a879c`, 3.64:1) carry no text and are told apart by
dash pattern + line width as well as colour.

## Findings fixed during this audit

### F5 — Venue-board status pill overflowed into the Launchpad column
- **Where:** `site/style.css` `.venue-status` (`display: inline-block`).
- **What:** the nowrap max-content of "benchmark — pinned, not ranked" (~218 px)
  overflowed the 209 px Venue column and painted over the Launchpad cell.
- **Fix:** `.venue-status` is now `display: block` (fills the cell, wraps to two
  lines). Re-verified: 0 px overflow on all 9 pills; board still 0 px overflow at 1280.

### F6 — Appendix "suppressed (n=…)" pills clipped in the fixed 104 px columns
- **Where:** `site/style.css` `.pill` (`white-space: nowrap`) inside `.table--dense`.
- **What:** "suppressed (n=8)" rendered as "suppressed (n=" — the overflow was painted
  over by the next cell's background.
- **Fix:** `.table--dense .pill { white-space: normal; }` — pills wrap to two lines
  ("suppressed" / "(n=8)"). Re-verified: 0 clipped pills of 45; appendix 0 px overflow.

### F7 — Crosshair died on the 7–30d point's baseline edge
- **Where:** `site/app.js` `renderChart`, `#xh-zone` rect.
- **What:** the 7–30d point sits exactly on the 0% baseline, which was the hover zone's
  bottom edge; hovering its centre fired `pointerleave` and hid the crosshair.
- **Fix:** the zone extends 10 px below the baseline. Re-verified with real mouse
  input: all 5 points show crosshair + tooltip; hide on leave works.

## Notes (no fix required)

- **O1 — Narrow screens hide the qualified point until scrolled.** At 390/360 px the
  chart card keeps its readable width and scrolls horizontally, so the 7–30d point and
  most of the amber callout are off-screen right in the initial viewport. Pre-existing,
  deliberate, documented; the hero text carries the full 7–30d qualification at every
  width. No action.
- **O2 — Sparklines are mostly dashes.** Only Pump.fun has ≥2 cohorts with n≥10, so 16
  of 18 venue sparkline cells are explicit dashes. That is the honest answer for thin
  venues, not a missing feature. No action.
- **O3 — Explorer reserve bars are mostly full.** The bar is reserve as a share of the
  $1,000 alive floor, capped at 100%; 309/489 pools clear the floor, so most bars read
  full and only the 180 sub-floor pools show partial bars. The exact $ figure sits
  beside every bar and the cap is disclosed in the caption. No action.
- **O4 — The demo video is stale.** `video-work/shots-light/v-decay.png` shows the old
  chart (3 px line, all 5 labels, no area/band/levels, midpoint x-positions, dark
  callout). The video was NOT re-rendered in this round, per the Phase 2 brief. The
  video must be re-recorded before it is shown as the demo.
- **O5 — "Skip pool table" black bar in element screenshots is an artifact.** It appears
  in Playwright *element* screenshots (fixed-position skip link compositing) and never
  in real viewport captures. Verified absent in viewport screenshots at 1280 and 390.
  No action.

## Evidence / screenshots

- `/tmp/qa-phase2/full-1280.png`, `full-390.png`, `full-360.png` — full pages, 0 console
  errors, no page-level horizontal overflow at any width
- `/tmp/qa-phase2/chart-card-1280.png`, `chart-card-390.png` — rebuilt chart
- `/tmp/qa-phase2/diff-before.png`, `diff-after.png` — line-hide diff (0 px in all 31
  label bands)
- `/tmp/qa-phase2/venues-viewport.png`, `appendix-viewport.png`, `explorer-viewport.png`
  — viewport captures of the three table regions
- `/tmp/qa-phase2/probe-*.json`, `interact.js` output — DOM probes, sorting, crosshair,
  band geometry, data-match
- Repo screenshots refreshed: `screenshots/desktop-hero.png`, `desktop-chart-clean.png`,
  `desktop-leaderboard.png`, `desktop-explorer.png`, `mobile-hero.png`
