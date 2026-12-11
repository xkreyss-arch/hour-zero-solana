# Hour Zero — Fix Round Report: Fixes 2 + 4 (Site/Copy Only), 12 Dec 2026

Scope: pre-submit evaluation fixes **2** (relabel cohorts by actual age, demote
49pp card, hero disclosure, self-contradictions) and **4** (real mobile chart,
simplified desktop chart, chart into first viewport, LIVE → snapshot stamp).
No data panels added; `data/` and `video-work/` untouched; nothing committed
or pushed (integration step does that after the data panels land).

## Invariants verified

- `data/latest.json` and `site/data/latest.json` md5 unchanged before/after:
  `79634f31e7f5761fe0070433aa102c7f` (both). Snapshot 2026-12-09T01:19:59Z,
  489 pools — not replaced, not edited.
- Headline numbers in rendered DOM match the snapshot exactly:
  58.0 / 46.0 / 69.0 / 49.0 / 0.0%, Wilson 95% CIs 48.2–67.2 / 36.6–55.7 /
  59.4–77.2 / 39.4–58.7 / 0.0–4.1 (exact-values table + hero).
- No fabricated numbers. The one new derived figure in copy (55/89 oldest-slice
  pools still hold ≥$1,000, README) was recomputed from `data/latest.json`.

## Computed actual ages (from data/latest.json, snapshot − pool_created_at)

| Query bin | n | Age range | Median age | Slice span | Primary label now |
|---|---:|---|---:|---:|---|
| 0–1h | 100 | 0.97–3.42 min | 1.92 min | 2.45 min | ≈2 min old |
| 1–6h | 100 | 59.98–63.32 min | 61.73 min | 3.33 min | ≈1 h old |
| 6–24h | 100 | 360.03–360.72 min | 360.65 min (6.01 h) | 0.68 min | ≈6 h old |
| 1–7d | 100 | 1,440.10–1,442.83 min | 1,441.65 min (24.03 h) | 2.73 min | ≈24 h old |
| 7–30d | 89 | 10,080.05–10,082.63 min | 10,081.30 min (7.00 d) | 2.58 min | ≈7 days old |

Site labels are **computed in JS from each cohort's measured median age**
(`fmtActualAge` in `site/app.js`), not hardcoded, so a future snapshot
relabels itself. Static HTML/README labels use the values above.

## Per-item evidence

### 1. Relabel cohorts by actual sampled age everywhere
- `site/app.js`: hero finding, stat cards, checklist, provenance table, chart
  title/subtitle/x-axis/tooltip/aria-label, exact-values table, methodology
  sample sizes, not-measured list, cite box — all lead with actual age;
  query bin is secondary ("query bin 0–1h" small text / axis sub-label).
- `site/index.html`: title/meta, subtitle, section heading, venue table
  headers ("Alive @ ≈2 min (%)" …), methodology blockquote, definitions,
  sensitivity intro, thin-slice limitation (now with computed age ranges),
  footer.
- Hero disclosure line, up front under the subtitle: *"Honest framing, up
  front: five birth-minute slices — pools born ≈2 min, ≈1 h, ≈6 h, ≈24 h and
  ≈7 days before the snapshot — not five age ranges. Bin labels (0–1h …
  7–30d) are the query windows only."*
- `README.md`: same disclosure near the top; results table now
  Actual age (median) | Query bin | n | % | CI.
- `SPEC.md` / `VIDEO_SCRIPT.md`: superseded/label-update headers state the
  actual-age labelling (historical bodies kept unedited below the headers).

### 2. 49pp stat card demoted
- Fourth stat card is now **"+23 pp — rise ≈1 h → ≈6 h old · profile is not
  monotone"** (computed largest adjacent rise). The 49pp step appears nowhere
  in the rendered page (DOM check: no "49 pp"/"49pp"/"49 points").
- Hero B1 text and chart interpretation no longer cite the largest step; the
  ≈7-day slice is stated only with its qualification in the same breath
  ("0.0% (0/89) … no trades in the last 24h — recent inactivity, not survival").
- Chart level lines (%-of-peak) removed (see §5), so the artifact is not
  merchandised graphically either. README's "largest step is 49 points"
  paragraph replaced by the qualified 0/89 sentence + 55/89 ≥$1k context.

### 3. Self-contradictions fixed
- AfterLaunch card (`site/index.html`): "where inside the first day does the
  curve collapse" → narrower question (≈1 h vs ≈2 min) + null answer stated
  (Δ12pp, overlapping CIs, below 20pp bar).
- `SPEC.md`: superseded header — first-hour-cliff claim falsified as stated
  (Scenario B1), birth-slice labelling, frozen snapshot, current Active-Alive
  definition. Original plan text preserved below.
- `README.md` curve rule now includes **Gate 0** (line only if ≥3/5 cohorts
  n≥30 **and** the two youngest slices both measurable).
- GitHub repo description updated via `gh` (switched to the xkreyss-arch
  account, edited, verified, switched back): *"Hour Zero: is Solana pool
  survival decided in the first hour? Five birth slices (≈2 min–≈7 days old),
  one CoinGecko snapshot of 489 pools — no first-hour cliff found. Long Tail
  Hackathon, Analytics track."* (Was: "how Solana launchpad tokens die in the
  first hour…", contradicting the null headline.)

### 4. LIVE labels → one snapshot stamp
- All rendered LIVE badges removed (hero badge, sticky nav, provenance and
  methodology headings, fetch chip, chart badge). One stamp in the hero,
  repeated as chart source line and video lower-third:
  **"Snapshot 9 Dec 2026 01:19 UTC · 489 pools · Data by CoinGecko API"**
  (computed from `generated_at` + pool count). Attribution "Data by
  CoinGecko API" / "Market data powered by CoinGecko API" retained.
- Grep counts, word `LIVE`: before — index.html 3, app.js 5, style.css 2,
  README 0, SPEC 0, VIDEO_SCRIPT 2. After — index.html 0, app.js 0,
  style.css 0, README 0; SPEC 1 and VIDEO_SCRIPT 4, all inside the new
  superseded/label-update headers or the historical sample-branch text they
  flag as stale. **Rendered DOM: 0 occurrences of LIVE at all widths**
  (evaluation counted ~19 LIVE text nodes before).
- "collapse": rendered DOM 0. Remaining grep hits are code comments
  ("collapsed" details element), CSS `border-collapse`, and SPEC's original
  plan sentence under its superseded header.

### 5. Chart rebuilt
- **Mobile variant is a real second geometry** (360-unit viewBox under a
  560px container, re-rendered on breakpoint-crossing resize), not the
  desktop chart squeezed/scrolled: `min-width: 620px` and chart-card
  horizontal scroll removed. At 390px and 360px the full curve including
  the 0.0% ≈7-day point and its amber callout is visible with no horizontal
  scroll (screenshot proof below; all SVG text inside the SVG/viewport
  bounds by measurement).
- **Simplified desktop chart**: reserve-tier lines, %-of-peak level lines,
  50%-of-peak crossing marker, regime shading, inner 50% CI band and
  per-point whiskers all removed. Kept: one Wilson 95% CI band, direct %
  labels on every point, actual-age x positions on a log axis (query bin +
  n as secondary axis labels), ↗ +23 pp rise label, amber qualification
  callout on the ≈7-day point. Tier shares remain in the exact-values table.
- **First viewport (desktop)**: decay section moved above provenance, intro
  moved below the chart, hero trimmed. At 1280×800 the chart card starts at
  y=695px and the SVG at y=778px — chart title and plot top are in the
  first viewport.
- Light warm-cream theme unchanged. Contrast (computed): ink/cream 15.12,
  muted/cream 6.54, muted/white 7.25, green/white 6.60, green/cream 5.95,
  amber text/callout 7.04, ink/stamp 13.95, link/cream 7.06 — all ≥4.5:1.
- `prefers-reduced-motion`: verified emulated — hero animation `none`,
  scroll-behavior `auto`.

### 6. Headless verification (Playwright-core + cached Chromium 1187)
Served `site/` over HTTP, viewports 1280×800 / 390×844 / 360×740:
- 0 console errors, 0 page errors at every width.
- 0 horizontal page overflow (`scrollWidth == innerWidth`) at every width.
- Mobile chart fully visible: all five % labels (58.0/46.0/69.0/49.0/0.0)
  present, zero SVG text elements outside the SVG or viewport horizontally.
- DOM numbers match snapshot (see Invariants); stamp, disclosure, stat
  cards, checklist and legend text captured and checked.
- Screenshots: `qa/screenshots-fixround/` — `top-1280.png`, `hero-1280.png`,
  `chart-1280.png`, `top-390.png`, `chart-390.png`, `top-360.png`,
  `chart-360.png`. (Final `screenshots/` untouched, per instructions.)

## Files changed (uncommitted, for integration)
`site/index.html`, `site/app.js`, `site/style.css`, `README.md`, `SPEC.md`,
`VIDEO_SCRIPT.md`, plus new `qa/screenshots-fixround/` and this report.
`data/`, `video-work/`, `screenshots/` untouched. GitHub repo description
updated live (outside the repo; no commit needed for it).

## Notes for integration
- When the longitudinal/replication panels land, the hero disclosure and
  stamp wording ("one snapshot", "five birth-minute slices") describe
  Snapshot 1 and should be scoped to it if panels add later snapshots.
- The video lower-third now carries the snapshot stamp text; the video
  re-export (fix 5) should not reintroduce LIVE/bin-first labels.
