# Design References — Hour Zero Phase 2

**Compiled:** 2026-12-11 (WIB), from the Phase 2 research synthesis (3 reports held by the
parent). **Scope:** what to borrow for the decay-curve chart rebuild, the six tables, and the
page background — and what explicitly not to copy. All data, numbers, CIs, provenance,
attribution ("Data by CoinGecko API"), and the honest B1 wording stay exactly as they are;
this board changes presentation only.

**How to use this board:** each reference lists the elements borrowed into this site, with a
pointer to where they landed (`site/app.js` / `site/style.css` / `site/index.html`). Elements
marked **adapted** were changed on purpose — the reason is stated, so a later reviewer does
not "fix" the adaptation back to the literal reference.

---

## Top 5 references (the borrow list)

### 1. TradingView Lightweight Charts — area-chart recipe

- **URL:** https://www.tradingview.com/lightweight-charts/ (docs: https://tradingview.github.io/lightweight-charts/)
- **What it is:** TradingView's open-source canvas charting library; its area-series recipe is
  the reference implementation for a single-series time/age profile with a filled area.
- **Borrowed:**
  - 2 px line, single blue-family accent for the headline series; gradient area fill fading
    from ~28% opacity at the line to ~0% at the baseline.
  - Horizontal gridlines only (`#D6DCDE`-family, pale), no vertical gridlines.
  - HLC-area pattern for the uncertainty band: median line + same-hue inner/outer fills.
  - Last-value label on the value axis + hover crosshair instead of a label on every point.
  - Graded cell shading in tables: intensity = magnitude, number stays dark/legible.
- **Adapted:** the accent is **not** TradingView blue `#2962FF`. Hour Zero's headline series is
  "Alive" and is already green (`#006b43`) across the whole site (hero border, stat, legend,
  tables, methodology). Swapping the series colour to blue would break the entity→colour map
  (viz skill, Stage 4: same entity, same colour, every chart). The recipe's *geometry* (2 px
  line, gradient fill, horizontal-only grid, crosshair, last-value label) is borrowed; the hue
  stays the site's established alive-green.
- **Landed in:** `renderChart` (area path + gradient def, crosshair group, last-value axis tag),
  `style.css` (chart gridline colour).

### 2. Glassnode Studio — on-chain charts

- **URL:** https://studio.glassnode.com/ (metrics: https://studio.glassnode.com/metrics)
- **What it is:** on-chain analytics charts: faint raw observations under a bold fitted line,
  grey benchmark/reference lines, regime shading, fixed-level lines.
- **Borrowed:**
  - Faint observed dots distinct from the bold fitted line (dots = the measured cohorts, line =
    the profile joining them in age order).
  - Grey reference line for any benchmark (here: the reserve-tier context lines stay a single
    grey, told apart by dash pattern).
  - Pale regime shading: faint vertical bands for the decay phases (first hour / first day /
    beyond day 1).
  - Fixed-level horizontal lines at 50% / 10% / 1% of peak, with direct labels at the right edge.
  - Definition / Technical / Interpretation block under the chart — one sentence each.
  - Cap at 3 visible traces (Alive + CI band + tiers-as-one-grey counts as the third family;
    the five tier lines are one visual family, not five traces).
- **Adapted:** Glassnode's canvases are dark-first; the *patterns* are borrowed, the dark shell
  is not (see "What not to copy"). The regime bands are labelled by clock age ("first hour",
  "first day", "beyond day 1"), not by model phases — this profile has no fitted decay model,
  so no phase names that imply one are used.
- **Landed in:** `renderChart` (dots, regime bands, level lines, CI band), chart "How to read
  this" block in `index.html` + `renderChart` (Definition / Technical / Interpretation).

### 3. FT / NYT graphics — editorial chart style

- **URLs:** https://www.ft.com/ (Visual & Data Journalism: https://www.ft.com/visual-and-data-journalism),
  https://www.nytimes.com/spotlight/graphics (The Upshot graphics)
- **What they are:** the Financial Times and New York Times graphics desks: action titles that
  state the finding, one accent + grey context, horizontal-only pale gridlines, 1–2 annotations
  with paper-coloured halos at inflections, source line under every figure.
- **Borrowed:**
  - Action title stating the finding + subtitle (unit + window) + source line under the chart.
  - One accent + grey context; horizontal-only pale gridlines.
  - 1–2 annotations with paper-coloured halos at inflections (the `+23 pp` rise label and the
    7–30d amber callout, both with a paper halo so the line/area never strikes the text).
  - FT salmon/paper ground (`#fff1e5` family) as a background candidate — evaluated, see
    "Background direction" below.
- **Adapted:** the action title is generated live from the snapshot (same numbers as the hero
  finding), never hand-written, so it cannot contradict a future snapshot.
- **Landed in:** chart header block in `renderChart` (title / subtitle / source line),
  annotation halos in the SVG, background evaluation in `style.css`.

### 4. Stripe — tables (and Linear, same school)

- **URLs:** https://stripe.com/docs (dashboard tables), https://linear.app/ (issue tables)
- **What they are:** Stripe's dashboard tables are the reference for dense, scannable financial
  tables; Linear's tables share the same discipline (hairlines, tabular numerals, status pills).
- **Borrowed:**
  - Right-aligned tabular numerals; 40–48 px rows; hairline-only separators (no zebra, no
    heavy row borders).
  - Sticky headers; soft semantic status pills (colour = state only).
  - Inline sparkline column *or* progress-bar column per table (never both in the same table).
  - "Chart is summary, table is truth" — every chart value is checkable in the table below it.
- **Adapted:** Stripe's tables are often dark-text-on-white with a blue accent; here the accent
  stays the site's alive-green and the pills use the site's semantic palette (green = alive /
  OK, amber = qualified / thin, grey = not measured). Row height is 40–48 px on desktop,
  tighter on mobile.
- **Landed in:** all six tables (`style.css` table rules; `app.js` renderers for pills,
  sparklines, progress bars, `aria-sort`).

### 5. Our World in Data — chart + table pairing

- **URL:** https://ourworldindata.org/ (charts: https://ourworldindata.org/grapher)
- **What it is:** OWID's Grapher: direct end-of-line labels, shaded CI bands, a source/unit/
  window line under every figure, and a chart ↔ table view switcher on the same dataset.
- **Borrowed:**
  - Direct end-of-line labels (the last-value label on the Alive series).
  - Shaded CI band: nested 50% / 95% bands, inner ~30% opacity, outer ~12–15% opacity,
    same hue as the series.
  - Source / unit / window line under every figure.
  - Chart ↔ table on the same dataset: the exact-values table directly under the chart is the
    sanctioned table view of the same numbers (not a second visualisation of them).
- **Adapted:** the nested 50% band is computed live from the same k and n as the published 95%
  Wilson CI (z = 0.6745 vs 1.96) — no new data is introduced, and the 95% band visualises
  exactly the CIs already shown as whiskers and in the table. The chart↔table switcher is not
  a toggle control: the table is always visible directly below the chart (the site's
  accessibility fallback order requires the data table to be present without interaction).
- **Landed in:** `renderChart` (CI band polygon, end-of-line label, source line), exact-values
  table.

---

## Other sources consulted (background / corroboration)

| Source | URL | What it contributed |
|---|---|---|
| Dune docs | https://docs.dune.com/ | Dashboard/table conventions for on-chain data; query-attribution pattern (endpoint named, not hidden) |
| GeckoTerminal | https://www.geckoterminal.com/ | DEX/pool table density and venue labelling; **dark-first canvas — not copied** |
| CoinGecko | https://www.coingecko.com/ | Attribution wording "Market data powered by CoinGecko API"; API docs as the provenance source |
| Artemis | https://www.artemis.xyz/ | Crypto-metrics dashboard layout; **dark-first — not copied** |
| Token Terminal | https://tokenterminal.com/ | Metrics-table discipline (units in headers, one metric per column) |
| TradingView (main) | https://www.tradingview.com/ | Crosshair / last-value / annotation conventions beyond the Lightweight Charts recipe |
| Observable | https://observablehq.com/ | Notebook-style chart+table pairing and direct labelling examples |

---

## Background direction (chosen)

**Chosen: warm cream page `#F6F3EC` + white `#FFFFFF` cards + hairline borders `#D9D2C2` +
soft-black ink `#211D18` + steel muted text `#5D564A`.**

This is the direction the research converges on (tinted page + white cards) and it is the
direction the site already uses since the Phase 1 light-theme fix — Phase 2 keeps it and
verifies it rather than re-picking for novelty. The three candidates were:

| Candidate | Verdict |
|---|---|
| Warm cream `#F8F7F4` / `#F5F3ED` (chosen, as `#F6F3EC`) | **Chosen.** Warm paper reads as editorial (FT/NYT school), matches the existing verified palette, and keeps the amber SAMPLE badge and alive-green legible. |
| FT salmon `#fff1e5` | Runner-up. Distinctive and editorial, but the amber SAMPLE badge (`#ffd479` on `#fff1e5`) loses separation from the page ground, and the amber 7–30d callout would sit on a near-amber page. Rejected on contrast/separation, not taste. |
| Cool slate `#F8FAFC` | Rejected. Reads as a SaaS dashboard, not an editorial finding; the warm paper better carries the "one snapshot, honestly measured" tone, and slate would have forced a full re-verification of every muted-text ratio for no finding-level gain. |

**Rules honoured:** NOT plain white, NOT all-black, NO glassmorphism, NO decorative gradients on
data surfaces, NO dark hero split. The only gradient on the page is the chart's data-area fill
(TradingView recipe), which is a data encoding, not decoration.

**Contrast (computed, not asserted)** — measured with a script over the shipped CSS values;
full table in the Phase 2 report. Headline pairs:

| Pair | Ratio | Bar |
|---|---|---|
| Ink `#211D18` on paper `#F6F3EC` | 15.12:1 | ≥ 4.5:1 ✓ |
| Ink `#211D18` on white `#FFFFFF` | 16.75:1 | ✓ |
| Muted `#5D564A` on paper `#F6F3EC` | 6.54:1 | ✓ |
| Muted `#5D564A` on white `#FFFFFF` | 7.25:1 | ✓ |
| Alive green `#006B43` on white | 6.60:1 | ✓ (text + line) |
| Amber text `#6D4C00` on white | 7.82:1 | ✓ |
| Link blue `#1D4FA1` on white | 7.82:1 | ✓ |
| Danger `#B3261E` on white | 6.54:1 | ✓ |
| SAMPLE badge `#1A1200` on `#FFD479` | 13.22:1 | ✓ |
| LIVE pill paper `#F6F3EC` on ink `#1A1714` | 16.11:1 | ✓ |

Graphics-only greys (tier lines `#7A879C`, 3.64:1 on white) are exempt from the 4.5:1 text
bar — they never carry text, and are told apart from the headline series by dash pattern and
line width as well as colour (second channel, viz skill Stage 4).

---

## What NOT to copy (explicit rejections)

- **Dark-first canvases** (Artemis, Glassnode Studio, DexScreener, GeckoTerminal): the viz
  skill's tone rule is explicit — web/dashboard is light theme only. Dark patterns are
  borrowed; dark shells are not.
- **Paid-looking badges / premium chrome:** no "PRO" styling, no gold/gradient badges; the
  only badges are the honest LIVE/SAMPLE state pills.
- **Candlesticks for a smooth curve:** the profile is five cross-sectional points, not OHLC
  data; candles would invent open/high/low/close.
- **Dual / truncated axes:** the value axis is linear 0–100% from 0, single axis, always.
- **>5 overplotted series:** 5 reserve-tier lines are one grey family, not five series; the
  chart carries at most 3 visible trace families (Alive + CI band + tiers).
- **Data labels on every point:** only key points are labelled (peak, first point, asymptote /
  50%-of-peak crossing); the rest are in the table and the hover tooltip.
- **Emerald / amber as small text:** both fail AA at small sizes unless darkened — the site
  uses darkened amber `#6D4C00` (7.82:1) and darkened green `#006B43` (6.60:1) for all text.
- **Zebra + hover + selection stacked together:** hairline separators only; hover is a single
  faint row tint, no zebra, no selection state.
- **Rainbow palettes:** one accent (alive green) + one grey family + one amber (qualified state
  only) + one red (negative change only, always with a sign as second channel).

---

## Deliberate deviations from the literal borrow list

Two items in the research synthesis could not be implemented literally without breaking the
site's honesty rules. Both are documented here so they are not "fixed" back:

1. **"Vertical dashed marker at half-life" → implemented as the 50%-of-peak crossing marker.**
   The framework forbids estimating a half-life: "No Kaplan–Meier curve, no median survival
   time, no hazard and no half-life is estimated here, because no pool has an observed
   time-to-event" (Methodology, "What this data cannot prove"). Labelling any point
   "half-life" would fabricate a survival statistic. What is implemented instead: a vertical
   dashed line at the first cohort whose share alive falls below 50% of the peak (the 7–30d
   cohort, 0.0%), labelled "first cohort below 50% of peak". Same geometry, honest label.
2. **"Nested 50%/95% CI bands" — 50% band computed, 95% band published.** The snapshot
   publishes Wilson 95% CIs only. The inner 50% band is computed live from the same k and n
   (z = 0.6745) and labelled as such in the legend; it introduces no new data and changes no
   published number. If a future reviewer wants only published intervals on the chart, delete
   the inner band — the 95% band and whiskers are unchanged.

---

## Traceability

| Borrowed element | Where it landed |
|---|---|
| TradingView area + 2 px line + gradient fill | `site/app.js` `renderChart` (area path, gradient def) |
| TradingView crosshair + last-value label | `site/app.js` `renderChart` (crosshair group, axis tag) + `site/style.css` |
| TradingView horizontal-only gridlines | `site/app.js` `renderChart` (y-gridlines only) |
| Glassnode faint dots + bold line | `site/app.js` `renderChart` (dot radius/opacity vs line width) |
| Glassnode regime shading | `site/app.js` `renderChart` (pale vertical bands) |
| Glassnode level lines 50/10/1% of peak | `site/app.js` `renderChart` (dashed level lines, right-edge labels) |
| Glassnode Definition / Technical / Interpretation | `site/index.html` + `site/app.js` `renderChart` |
| FT/NYT action title + subtitle + source line | `site/app.js` `renderChart` (chart header block) |
| FT/NYT annotation halos | `site/app.js` `renderChart` (halo rects behind rise + callout labels) |
| Stripe tables: hairlines, tabular-nums, pills, sparkline/progress column | `site/style.css` + all six table renderers in `site/app.js` |
| OWID nested CI bands + end-of-line labels + source line | `site/app.js` `renderChart` |
| OWID chart ↔ table on same dataset | exact-values table under the chart (`site/index.html`, `site/app.js`) |
| Background: warm cream + white cards | `site/style.css` (`--bg`, `--panel`, `--border`, `--text`, `--muted`) |
