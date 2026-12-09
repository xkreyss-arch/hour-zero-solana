# Viz Critic — Hour Zero redesign audit

**Auditor:** VIZ CRITIC (subagent) · **Date:** 2026-12-10 (WIB)
**Scope:** `site/` (index.html, style.css, app.js — uncommitted working tree), live data `data/latest.json`
(CoinGecko 2026-12-09T01:19:59Z, 489 pools)
**Method:** read `data-visualization-discipline/SKILL.md` + `references/chart-selection-and-statistics.md` in full;
served the site locally (`python3 -m http.server`, port 8123) and rendered it in headless Chromium
(Playwright-core + cached Chromium 1187) at 1280 / 390 / 360 px. Zero console errors at all three widths;
no horizontal page overflow at any width.

## Overall verdict: FIX — 4 findings (1 major, 1 medium, 2 minor)

The redesign's claims check out almost entirely — hero, stat cards, chart rebuild, tables — and every
headline number recomputes exactly from `data/latest.json`. But the decay chart, the one chart that
carries the finding, has its own line striking through two of its five point labels, including the
qualified 0.0% label. That is the single worst violation (F1) and the reason this is not a PASS.

| # | Severity | Finding | Verdict |
|---|----------|---------|---------|
| F1 | **Major** | Alive line strikes through the `0.0% · n=89` label and grazes `46.0% · n=100` | FIX |
| F2 | Medium | Points plotted at bin geometric midpoints, not at the pools' actual ages (2–31× overstatement) | FIX |
| F3 | Minor | Venue tables (and the exact-values table) overflow their container at 1280 px — last columns behind horizontal scroll | FIX |
| F4 | Minor / owner decision | Dark theme violates the skill's tone rule (web/dashboard = light theme only) | FIX per skill |

## Verdicts per chart / region

| Visual | Verdict | Note |
|---|---|---|
| Hero finding + stat row | **PASS** | B1 headline frozen wording preserved; north star dominant by panel + position (see O3) |
| Decay curve | **FIX** | F1 (label collision), F2 (midpoint plotting) |
| Exact-values table | **FIX (minor)** | F3 — last column cut at 1280 px |
| Venue leaderboard + appendix | **FIX (minor)** | F3 — Status column hidden behind scroll at 1280 px |
| Cohort explorer | **PASS** | 20 px overflow of Solscan column edge at 1280 px only; otherwise disciplined (see F3 note) |
| Methodology + sensitivity | **PASS** | Numbers all recompute; see O2 on the 30-URL endpoint list |
| Site tone | **FIX** | F4 — dark shell |

## Stage-by-stage audit

### Stage 1 — Intent

- **One conclusion per chart: PASS.** Decay curve = "share alive by cohort age, no first-hour cliff,
  one qualified 49 pp step". Hero finding states it in one paragraph; the chart states it geometrically
  (flat 58→46 with overlapping CIs, rise +23 pp, plunge to 0 with amber qualification). Venue board =
  "share vs survival by venue, Pump.fun benchmark". Explorer = "every pool, look one up". Each has a
  distinct question; no two visuals answer the same one (gate 3 pairwise — see below).
- **North star dominant: PASS with note (O3).** The B1 headline is the largest text block, first in
  reading order, in an accent-bordered panel at 1.5rem (`style.css:144-145`). The stat-card values are
  also 1.5rem (`style.css:181`), so dominance rests on panel + position + block size, not type size.
- **B1 headline frozen: PASS.** Rendered hero text: "No first-hour cliff in this snapshot: 58.0% alive
  at 0–1h vs 46.0% at 1–6h — 12.0pp apart, with overlapping Wilson 95% CIs (48.2–67.2% vs 36.6–55.7%),
  so the gap is not significant. The curve is not monotone: it rises 23.0pp from 1–6h (46.0%) to 6–24h
  (69.0%). The largest step in the cross-section is 49.0pp, 1–7d → 7–30d (49.0% → 0.0%). That cohort is
  89 pools from a single 2.6-minute slice just over 7 days old, with no trades in the last 24h — it is
  not a survival rate across 7–30 days." The 2.6-minute slice was independently recomputed from the
  data (deduped 7–30d rows span 01:17:21–01:19:56Z = 2.6 min; 0 pools with any trade; 0 alive).
- **Design-lead claims — all verified:** hero finding 1.5rem; stat cards `n=489 pools` / `5 of 5` /
  `58% → 46%` / `49 pp`; subtitle rewritten; age stat "58 s – 7 days" (youngest pool 58 s old, oldest
  7 d 2 m 38 s → "7 days"); lower-third split into two stacked rows (badge row, title row);
  tables `tabular-nums` (`style.css:34,467`); explorer scroll `max-height: 72vh` (`style.css:459`).

### Stage 2 — Data

- **Labels match geometry, same rounding: PASS (gate 9, measured).** Y-axis is linear 0–100% from 0.
  Point `cy` values from the live DOM equal the theoretical `y(pct)` exactly for all five points
  (58.0% → cy 166.92; 46.0% → 206.04; 69.0% → 131.06; 49.0% → 196.26; 0.0% → 356.00; plot
  MT=30, plotH=326). Labels are 1-decimal, same as the geometry. No additive constant, no `min-width`
  or stroke-cap inflation (markers are circles, not length marks).
- **Y-axis starts at 0: PASS. No dual axis: PASS.**
- **Gate 3 pairwise (same number in ≥2 places — all agree): PASS.** Hero ↔ stat cards ↔ chart labels ↔
  exact-values table ↔ "Cite this": 58.0 / 46.0 / 69.0 / 49.0 / 0.0%; CIs 48.2–67.2 / 36.6–55.7 /
  59.4–77.2 / 39.4–58.7 / 0–4.1%; 12 pp first-hour gap; +23 pp rise; 49 pp largest step. Per-token note
  "222 of 473 tokens alive (46.9%, 95% CI 42.5–51.4%)" recomputed independently (Wilson 222/473 =
  42.5–51.4%). Venue board Pump.fun 57.6% (49/85) matches the appendix table and the snapshot's
  `by_venue` 57.65%. Explorer "489 of 489 unique pools" matches the stat card.
- **Gate 7 denominators: PASS.** Every % shows n + Wilson 95% CI; suppression rules enforced in code
  and rendered (n<30 → % withheld; n=0 → "not measured", never 0%). The 0.0% at 7–30d is a measured
  0/89, shown with CI 0.0–4.1% — not a missing-data zero.
- **Zero given explicit non-length form: PASS in intent, FAILED in execution (see F1).** The 0.0% point
  has an amber ring, an amber label, and the amber callout box — the skill's "explicit non-length form"
  is present. But the line strikes through the label, so the form is defaced.
- **Aggregation/attribution (gate 6): PASS.** No mean/median confusion; medians used for reserve/FDV;
  no causal claim anywhere ("shows when, never why" is stated in Methodology). Cross-sectional nature
  is disclosed in the hero, the chart note, and Methodology.

### Stage 3 — Form

- **One object drawn once: PASS.** `n` appears once per point on the chart (the old under-axis n was
  removed; the exact-values table carries n as the sanctioned SVG-fallback duplicate, with identical
  numbers). The chart + table pair is the skill's sanctioned fallback, not a repetition.
- **Chart type fits the question: PASS.** One series over ordered age bins → line + points; reserve
  tiers are context lines, not competitors. No stacking, no pie, no dual axis.
- **Tables disciplined: PASS with F3.** Numeric columns right-aligned + `tabular-nums`; row-anchor
  columns left-aligned; headers de-emphasised (small caps, muted); suppression states ("suppressed
  (n=8)", "not measured", "n too small") shown in place of withheld values; every column has a
  business reason. The venue board's "Gap (pp)" column is the one comparison the reader needs.
- **Zero-value handling in tables: PASS.** 0.0% cells are shown with n + CI (measured zeros), distinct
  from "not measured" / "suppressed" cells.

### Stage 4 — Encoding

- **Color = category/threshold only: PASS.** One categorical color (Solana green = Alive series only);
  tiers demoted to a single grey (`#7a879c`) told apart by dash pattern (solid / `5 3` / `2 3` /
  `7 2 2 2`) **and** line width (3 vs 1) — distinguishable without color. Legend swatches reproduce the
  dash patterns. Amber (`#ffd479`) is used only for the qualified/threshold state (7–30d point, ring,
  label, callout, SAMPLE badge) — never to encode a quantity. Red is used only for negative price
  change in the explorer, always with a `−` sign as second channel; green price change always with `+`.
  Alive/dead in the explorer is `✓ alive` text vs `—`, not color alone. Category colors: 1 (limit 6–8).
  Same entity same color across chart, legend, and tables (green = alive everywhere).
- **Tone: FIX (F4).** Dark shell on a web page (see below).

### Stage 5 — Delivery gate (rendered-product checks)

- Gate 1 (conclusion sentences + headliner): PASS — every visual has a one-sentence conclusion; the
  headliner ("no first-hour cliff; the 49 pp step is inactivity, not survival") is marked in the hero,
  on the chart (amber callout), and in the stat row.
- Gate 2 (cover-the-text test): **FAIL on two labels (F1)** — with labels visible the line already
  crosses them; the geometry alone does not rescue the 0.0% label.
- Gate 4 (color): PASS — see Stage 4.
- Gate 5 (reader decode spot-check): PASS — "58.0% · n=100" = share alive of the 0–1h cohort, percent;
  "49 pp" = largest adjacent step, percentage points, 1–7d → 7–30d; "58 s – 7 days" = youngest–oldest
  pool age span. No invented jargon without a definition on the page.
- Gate 8 (axes + labels): PASS except F2 (x-position fidelity).
- Gate 9 (proportion): PASS for the y-encoding (exact linear match, measured); FAIL for label placement
  (F1). No length-encoded marks other than the line itself; no min-width/stroke-cap inflation found.

## Findings

### F1 — MAJOR — The Alive line strikes through the `0.0% · n=89` label (and grazes `46.0% · n=100`)
- **Where:** `site/app.js:798-799,812` — point-label placement in `renderChart`; visible in
  `shots/chart-clip-1280.png`, `shots/zoom-0pct.png`, `shots/zoom-46pct.png`.
- **What:** labels are placed at a fixed `y(p.v) − 10` above each point with no check against the
  adjacent segment slope. The last point's label is anchored `end` at `x − 8`, which puts it directly
  on the path of the falling 49→0 segment: the green line visibly crosses the text "0.0% · n=89"
  (through the "n=89"), and the CI whisker's top cap touches the same text. The 1–6h label sits on the
  rising segment's path the same way.
- **Proof (line-hide diff test, 1280 px):** screenshotted the chart, hid only the green Alive path
  in-memory, screenshotted again, and diffed the pixels inside each label's ink band. Differing
  pixels: `46.0% · n=100` = **116 px**, `0.0% · n=89` = **93 px**, `58.0%` / `69.0%` / `49.0%` = **0 px**.
  The line passes through the ink band of exactly the two labels whose neighbouring segment rises into
  them from below. The code comment at `app.js` ("offset sideways off the whisker so the whisker line
  never crosses the text") is true for the whisker but false for the line itself.
- **Why it matters:** the 0.0% label is the chart's most important label — the qualified zero the whole
  B1 finding turns on. A reader sees the finding's key number defaced by the line that creates it.
- **Exact fix:** do not place a point label on a fixed `y − 10` offset. For the last point, place the
  label **below** the point (e.g. `y = y(p.v) + 18`, anchor `end`, `x − 8`) — the segment approaches
  from upper-left, so below-point is clear of it; shift the cohort x-labels down ~6 px
  (`H − 52` → `H − 46` in the x-label block) if the label crowds "7–30d". For the 1–6h point, place
  the label below-left of the point or above the point but left of the rising segment (anchor `end`,
  `x − 8`, `y − 22`) — either way, re-run the line-hide diff test and require **0 differing pixels
  inside all five label ink bands** before calling it fixed.

### F2 — MEDIUM — Points plotted at bin geometric midpoints, not at the pools' actual ages
- **Where:** `site/app.js:53-57` (`COHORTS[].rep`: 0.5, 2.449, 12, 63.5, 347.8) and `app.js:670-672` (`x(i)`).
- **What:** the x-axis is titled "Pool age at snapshot" on a log scale, so horizontal position encodes
  age — but every cohort's pools cluster at its bin's **young edge** (newest-first sampling), not at the
  bin midpoint. Actual vs plotted ages: 0–1h pools are 58 s–3.8 min old, plotted at 30 min (**8–31×**);
  1–6h pools ~1.0 h old, plotted at 2.45 h; 6–24h pools ~6.0 h old, plotted at 12 h; 1–7d pools
  ~24.0 h old, plotted at 63.5 h; 7–30d pools ~168 h old, plotted at 347.8 h (~14.5 d, **2.1×**).
  The worst case is the chart's most important point: the 7–30d dot sits halfway toward 30 d while its
  own callout says the pools are "just over 7 days old" — the geometry contradicts the annotation.
- **Why it matters (skill: gate 8, "轴本身保真吗 — 位置也是一种量的编码"):** position is a quantity
  encoding; the reader who trusts the axis reads every cohort as 2–31× older than it is. Mitigating
  factor: the axis carries no numeric ticks, only bin labels, so no precise age can be read off — the
  misreading is directional, not numeric. That keeps this medium rather than major.
- **Exact fix (either):** (a) plot each point at its cohort's **actual mean age** computed from
  `pool_created_at` (replace `rep` with a live-computed mean/median age per cohort); or (b) keep the
  midpoint placement but annotate the axis in the chart — e.g. x-axis title "Pool age at snapshot
  (cohort bins; points at bin midpoints, pools cluster at each bin's young edge)" — and add the same
  sentence to the chart note. Option (a) is preferred: it makes the geometry true instead of explained.

### F3 — MINOR — Venue tables overflow at 1280 px; last columns behind horizontal scroll
- **Where:** `site/index.html` venue board + appendix tables; `site/style.css:455,466`
  (`.table-scroll`, `min-width: 560px`).
- **What (measured `scrollWidth` vs `clientWidth` at 1280 px, container 1038 px):** venue board table
  **1333 px** (295 px overflow — "Median reserve" cut, "Status" entirely hidden); appendix table
  **1355 px** (317 px overflow); exact-values table **1070 px** (32 px overflow — "Any 24h volume"
  column cut); explorer table 1058 px (20 px overflow — Solscan column edge). Screenshots:
  `shots/venues-1280.png`, `shots/decay-clip-1280.png`.
- **Exact fix:** narrow the tables to fit 1038 px at 1280 px — e.g. drop the "Status" column (fold it
  into a badge on the venue name: "pump-fun · benchmark"), shorten the "Launchpad (where known)"
  header, and reduce cell padding from 12–14 px to 8–10 px on the venue tables; for the exact-values
  table, shorten "Any 24h volume" to "Any vol 24h". Alternatively keep the scroll deliberately, but
  then the Status column (the only place "benchmark — pinned, not ranked" is stated in-table) must be
  visible without scrolling — it currently is not.

### F4 — MINOR / OWNER DECISION — Dark theme violates the skill's tone rule
- **Where:** `site/style.css:3` (`--bg: #0d1117`), whole site.
- **What:** the skill's tone section is explicit — "网页 / dashboard 一律浅色主题（终端 CLI 才深色）"
  and the anti-pattern table lists "暗色壳（网页 / dashboard）" as rework-on-sight. This site is a dark
  shell throughout. Secondary tone notes: `Roboto` sits in the font stack (`style.css:27`, 4th in the
  list — a listed AI-slop signature, though the stack resolves to system fonts on Apple devices);
  `--radius: 10px` cards vs the skill's "几乎无圆角" for the expensive tone.
- **Exact fix:** per the skill, re-theme to the prescribed light tone (warm paper background, hairline
  dividers, near-zero radius). **But:** this is a deliberate product decision (Solana dark branding,
  green/purple identity) that predates the redesign, not a chart-local error. If the owner keeps the
  dark theme, that is a conscious override of the skill — record it as such rather than silently
  keeping a known violation. Do not "fix" it piecemeal (e.g. lightening only the chart card) — a
  half-light page is worse than either.

## Observations (no fix required)

- **O1 — Narrow screens hide the qualified point until scrolled.** At 390/360 px the chart card keeps
  `min-width: 620px` and scrolls horizontally, so the 7–30d point and most of the amber callout are
  off-screen right in the initial viewport (`shots/chart-clip-390.png`, `shots/decay-390.png`). This is
  a deliberate, disclosed choice (`style.css` comment), and the hero text carries the full 7–30d
  qualification at every width, so the finding survives. No action; note only.
- **O2 — Methodology "Endpoints used" lists all 30 raw megafilter URLs.** The methodology section is
  ~4,600 px tall at 1280 px, most of it this list. Stage 1: the data pipeline is footnote material.
  Consider collapsing it to one line ("30 megafilter calls — 6 pages × 5 cohorts") inside a
  `<details>` element. No action required; it is in the right section, just loud.
- **O3 — North-star type size ties with stat values.** Hero finding 1.5rem = stat-card values 1.5rem.
  Dominance currently comes from panel + position + block size. If unambiguous dominance is wanted,
  raise the finding to ~1.65rem or drop stat values to 1.25rem.
- **O4 — Median reserve "$0" is true, not a bug.** Pumpswap median reserve is $0.01 and meteora-dbc
  $0.00 (verified from `data/latest.json`); whole-dollar rounding is consistent across the column.
- **O5 — Stat cards round to whole % ("58% → 46%", "49 pp") while chart/hero use 1 decimal.** Same
  values, different display precision, no contradiction. No action.

## Evidence / screenshots

All under `skill-reviews/shots/` (served locally, headless Chromium):

- `full-1280.png`, `full-390.png`, `full-360.png` — full pages, 0 console errors, no page-level
  horizontal overflow at any width
- `hero-1280.png`, `crop-hero-390.png` — hero at desktop and mobile (clean)
- `chart-clip-1280.png` — decay chart, 1280 px (F1 visible: line through `0.0% · n=89`)
- `zoom-0pct.png`, `zoom-46pct.png` — 2× crops of the two struck labels
- `decay-clip-1280.png` — decay section in real rendering (two-row lower-third, exact-values table)
- `chart-clip-390.png`, `decay-390.png` — chart at 390 px (horizontal scroll, O1)
- `venues-1280.png`, `explorer-1280.png`, `method-1280.png` — remaining sections
- `diff-crop.png` — line-hide diff (red = Alive-line pixels): 116 px inside the 46% label band,
  93 px inside the 0% label band, 0 px inside the 58% / 69% / 49% bands
- Raw probe log: `/tmp/viz-audit/audit-log.txt` (rendered text, geometry dump, table contents)

## What the redesign got right (for the record)

Axis titles on the chart; direct `58.0% · n=100` labels; CI whiskers on every Alive point; the
`+23 pp` rise label (which stops the reader misreading the non-monotone curve as a decline); the amber
callout beside — not buried under — the 7–30d point; tiers demoted to one grey with four distinct dash
patterns; `n` shown exactly once per chart point; the zero given a ring + label + callout instead of
being left as an invisible length-zero; tables with `tabular-nums`, right-aligned numerics, sticky
headers, and honest suppression states; the B1 headline carried verbatim from hero to chart to cite box
with no number disagreeing anywhere on the page.
