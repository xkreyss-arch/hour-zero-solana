# Hour Zero — QA Report: Redesigned Site

**Date:** 2026-12-10 04:31–04:45 WIB (runs 2026-12-09 21:31–21:45 UTC), QA / E2E Tester subagent
**Scope:** the REDESIGNED build — uncommitted working tree on top of HEAD `c9b63c8`
(`README.md`, `site/app.js`, `site/index.html`, `site/style.css` modified;
`screenshots/*.png` retaken). Live data `data/latest.json`: CoinGecko
2026-12-09T01:19:59Z, 489 pools, 5 cohorts, Active-Alive 58/46/69/49/0%.
**Prior baseline:** B1–B6 all PASS on the pre-redesign build
(`qa/qa-report-b1-b6-2026-12-09.md`, `qa/qa-report-final-2026-12-10.md`).
**Environment:** this VM has no system Chromium. Headless rendering with
`playwright-core` (npm, `/tmp/qa-redesign`) driving the already-cached
Playwright Chromium 1187 (`~/.cache/ms-playwright/chromium-1187/chrome-linux/chrome`).
No browser download was needed. **No repo files were modified by QA**
(`git status` before/after identical); all QA scratch lives in
`/tmp/qa-redesign*` and throwaway clones. No CoinGecko API key was used,
printed, or stored anywhere (live `collect.py` was never run; only
`--sample --force` in a throwaway clone).
**Skills read first:** `~/workspace/custom-skills/webapp-testing/SKILL.md`,
`~/workspace/custom-skills/e2e-testing/SKILL.md`.

## Overall verdict: PASS — 0 blocking failures

| Suite | Checks | Pass | Fail | Notes |
|---|---|---|---|---|
| Main render + data-match + interactions (1280/390/360 px) | 130 | 130* | 0* | *1 check failed on first run for a test-timing reason (see § Findings, T1); re-probed 3/3 PASS |
| Cold clone + file:// + SVG-fallback + `--sample` (B1/B3/B5/B6) | 21 | 21* | 0* | *1 check failed on an over-broad test regex (see § Findings, T2); the underlying criterion passes |
| **Total** | **151** | **151** | **0** | |

No check failed on the site itself. Two minor pre-existing observations (M1, M2)
and two design notes (D1, D2) are recorded below; none is a redesign regression
and none blocks.

## What changed in the redesign (verified present)

- Hero subtitle now "across five age cohorts in a single snapshot" (was "starting
  from one age slice").
- Stat row is now 4 computed cards: `n=489 pools` (label `489 raw rows · 473 tokens`),
  `5 of 5` cohorts, cliff `58% → 46%` (label "Wilson CIs overlap"), largest step
  `49 pp` (label "1–7d → 7–30d"). The old `stat-age` / `stat-alive` cards are gone.
- Cohort checklist gained a meta line (`checklist-meta`, pool-age span in readable units).
- Explorer table wrapper gained `table-scroll--tall` (72vh vertical scroll).
- Chart card: SVG `min-width: 620px` inside an `overflow-x: auto` card — on narrow
  screens the chart scrolls horizontally inside its card, like the tables
  (`site/style.css:391`, documented in the CSS comment). See D1.
- README rewritten by a parallel agent (191 lines changed); "Run it" still starts
  with literal `git clone https://github.com/xkreyss-arch/hour-zero-solana` +
  `cd` + `python3 -m http.server 8000 --directory site`, plus the file:// warning.

## 1 — Serve + render at 1280 / 390 / 360 px: PASS

Served the working tree (`python3 -m http.server 8131 --directory site`).

| Check (per width) | 1280 | 390 | 360 |
|---|---|---|---|
| Console errors | 0 | 0 | 0 |
| Page errors | 0 | 0 | 0 |
| Failed requests (incl. HTTP ≥ 400) | 0 | 0 | 0 |
| Page horizontal overflow (`scrollWidth == innerWidth`) | 390→ 1280/1280 | 390/390 | 360/360 |
| Any element wider than viewport (excl. scrollable chart card / tables) | none | none | none |
| Load + render | 758 ms | 861 ms | 692 ms |

### Data-match (1280 px, every number independently recomputed from `data/latest.json`)

Expected values were recomputed in Python (Wilson 95% CIs, venue aggregates,
per-token max-reserve reps, sort orders) and compared against the live DOM —
not copied from the page.

- **Hero badge:** `LIVE — n=489 pools · 5 OF 5 COHORTS` (exact).
- **Snapshot chip:** `Snapshot: Wed, 09 Dec 2026 01:19:59 UTC · 09 Dec 2026, 08:19:59 WIB`.
- **Fetch chip:** `● LIVE FETCH: 5/5 cohorts OK`.
- **Hero finding (Scenario B1, exact):** "No first-hour cliff in this snapshot:
  58.0% alive at 0–1h vs 46.0% at 1–6h — 12.0pp apart, with overlapping Wilson 95%
  CIs (48.2–67.2 vs 36.6–55.7), so the gap is not significant. The curve is not
  monotone: it rises 23.0pp from 1–6h (46.0%) to 6–24h (69.0%). The largest step
  in the cross-section is 49.0pp, 1–7d → 7–30d (49.0% → 0.0%). That cohort is 89
  pools from a single 2.6-minute slice just over 7 days old, with no trades in the
  last 24h — it is not a survival rate across 7–30 days." Rule cited: Scenario B1
  (§7), Δ1h 12.0pp.
- **Stat cards:** `n=489 pools` / `489 raw rows · 473 tokens` (see M1 re "raw rows"),
  `5 of 5`, `58% → 46%` + "Wilson CIs overlap", `49 pp` + "1–7d → 7–30d".
- **Checklist:** all 5 cohorts `MEASURED · n=100/100/100/100/89`.
- **Decay table (5 rows):** every row's Active-Alive %, Wilson CI, and all four
  reserve tiers match the file exactly, e.g. 0–1h `58.0% / 48.2–67.2 / 86.0 / 71.0 /
  7.0 / 1.0 / 100.0%`; 7–30d `0.0% / 0.0–4.1 / 69.7 / 61.8 / 1.1 / 0.0 / 0.0%`.
- **Chart SVG:** 1 SVG, 5 paths (Alive + 4 tier series), point labels
  `58.0% · n=100`, `46.0% · n=100`, `69.0% · n=100`, `49.0% · n=100`,
  `0.0% · n=89`, CI whiskers on every point, `↗ +23 pp` rise marker, and the
  annotation box "7–30d: 0.0% alive (0/89) — 89 pools, one 2.6-min slice just over
  7 days old — no trades in 24h. This step is inactivity, not survival."
  (visually verified in `1280-chart.png`).
- **Per-token note:** "222 of 473 tokens alive (46.9%, 95% CI 42.5–51.4%)" — matches
  independent recomputation exactly.
- **Venue board (9 rows):** pump-fun pinned benchmark row first — 414 pools,
  84.7% share, 57.6% alive at 0–1h (n=85), "benchmark — pinned, not ranked".
  Switch note: "Largest venue share in this snapshot: 84.7% — above the bar,
  challenger board is the default view. Ranked venues (n≥30): pump-fun."
- **Venue appendix (9 rows):** pump-fun per-cohort alive % 57.6% (0–1h), 51.7% (1–6h), …
- **Methodology:** Active-Alive definition verbatim, snapshot time, source
  `coingecko`, max pools `100`, sample sizes `0–1h: n=100 … 7–30d: n=89`.
- **Explorer:** `489 of 489 unique pools shown`, 489 rows.
- **Provenance:** time correct; 5 rows (`0–1h 100 OK … 7–30d 89 OK`); endpoints list
  is the 30 megafilter calls from the file's `methodology.endpoints_used`.
- **No stale placeholders:** no `loading…` text remains anywhere after render.

## 2 — Interactions: PASS

- **Venue filter:** 10 options (All + 9 venues). Every venue selected in turn:
  row count and pool-count text match `data/latest.json` exactly
  (pump-fun 414, pumpswap 26, meteora-damm-v2 23, meteora-dbc 14, letsbonk-fun 4,
  raydium-launchlab 3, meteora 2, stonkfun 2, raydium 1), and every visible row
  belongs to the selected venue. Reset to All restores 489 rows.
- **All 7 sort options:** first row matches the independently computed extreme in
  every case — age-asc `CLAV / SOL`, age-desc `SMB / SOL`, reserve-desc `AU79 / SOL`,
  volume-desc `AU79 / SOL`, FDV-desc `USDC / SOL`, change-desc `SANTAHAT / SOL`,
  change-asc `PEAK / SOL`; row count stays 489 throughout.
- **Sticky nav links:** `#decay`, `#venues`, `#explorer`, `#methodology` each set the
  URL hash and bring their section into view (see T1 for the one timing flake).
- **Keyboard Tab:** tabbing from the top reaches the 4 sticky-nav links first,
  then the venue filter select, then the sort select, in document order; the
  focused select shows a visible focus indicator (`outline: solid 2px`).

## 3 — Cold clone (B1): PASS

The redesign is **uncommitted**, so a literal clone of the remote would not
contain it. Procedure used (stated plainly so the result is not overstated):
cloned the local repo at HEAD `c9b63c8` to `/tmp/qa-redesign-clone`, then copied
the redesigned `site/` + `README.md` into the fresh dir and verified
byte-identical to the working tree (`diff -r` clean). README steps then followed
literally.

| Step | Time |
|---|---|
| `git clone` (local repo, HEAD `c9b63c8`) | 99 ms |
| `python3 -m http.server 8000 --directory site` → first HTTP 200 | 17 ms |
| Page load + render at 1280×900 (LIVE badge, 0 errors) | 758 ms |
| **Total clone → serve → rendered page** | **≈ 0.9 s (limit: 5 min)** |

`curl`: index 200, `data/latest.json` 200. The fresh-dir build renders the
redesigned LIVE badge and hero with 0 console/page errors.

## 4 — `--sample` regenerate (B3, in the clone only): PASS

`python3 scripts/collect.py --sample --force` in the clone — **exit 0, 21.3 s**.
Mirror verified byte-identical (`data/latest.json` == `site/data/latest.json`).
Same honest degradation as the prior run: only page 1 of 3 planned pages could be
fetched — page 2 failed **401 Unauthorized** (keyless call refused in this window),
recorded verbatim in the snapshot note; collector estimated nothing.

- Regenerated snapshot: source `sample`, generated 2026-12-09T21:37:15Z, **20 pools**,
  0–1h n=20, all other cohorts n=0.
- Independent recomputation from the regenerated file matches exactly:
  Active-Alive **0/20 = 0.0%** (all 20 newest pools fail the $1k/$10/2-tx bar).
- Page renders the regenerated snapshot with **0 console errors**: badge
  `SAMPLE — n=20 pools · 0 OF 5 COHORTS · NOT A 0–1H CURVE`, hero Scenario C
  ("Only 0 of 5 cohorts has n≥30 … one age slice is a point, not a curve"),
  decay table `0–1h: n=20 · % withheld`, other cohorts `not measured`,
  `20 of 20 unique pools shown`. Screenshot: `sample-regenerated-1280.png`.

## 5 — file:// trap (B5): PASS

Opened `file:///tmp/qa-redesign-clone/site/index.html` in headless Chromium:

- Error panel **visible** with the exact §9 heading: "Hour Zero didn’t load —
  you opened this file directly." plus the full explanation text.
- **0 SVGs, 0 table rows**, no rendered figures. Console shows only the expected
  CORS fetch block (`Access to fetch at 'file://…/data/latest.json' … blocked by
  CORS policy`, `Failed to load resource: net::ERR_FAILED`).
- Screenshot: `file-trap.png`.
- Caveat (test artifact, not a site failure — see T2): the page's static
  methodology prose hardcodes "489 pools total" (pre-existing, HEAD line 358–359),
  so a naive body-text search for "489" still matches under file://. No *rendered*
  figure is shown.

## 6 — SVG-fallback break test (B6): PASS

In a **copy** (`/tmp/qa-redesign-sabotage`, site/ untouched), `renderChart` was
sabotaged to `throw new Error("QA sabotage: renderChart broken")` as its first
statement, then served and rendered:

- Chart-error box visible with the **exact** fallback text: "Chart failed to load —
  data is still available in the table below. Snapshot: Wed, 09 Dec 2026 01:19:59 UTC.
  If the table is also empty, the snapshot did not load — see 'Run it' in the README."
- Decay table re-rendered with **identical live numbers** (5 rows; 0–1h row
  `58.0%`, CI `48.2–67.2`, tiers `86.0 / 71.0 / 7.0 / 1.0 / 100.0%` with CIs).
- Hero still renders (58.0% vs 46.0% finding); **0 console/page errors** despite
  the thrown error (caught by the boot `try/catch`).
- Screenshot: `svg-fallback-sabotage.png`.

## Findings

### T1 — Test-timing artifact, not a site defect (nav #venues, 1 check)

On the final main-suite run, `nav #venues section in view` failed once: the check
waited a fixed 400 ms after the click, but the page uses `scroll-behavior: smooth`
(`site/style.css:25`) and the click happened from the bottom of the page (after
the sort tests had scrolled to the explorer), so the smooth scroll had not
finished in 400 ms. Re-probe with settle-detection: **3/3 trials, hash `#venues`,
section top = 0, scrollY = 5314, settled**. No site change needed; a future
harness should wait for scroll settle instead of a fixed 400 ms.

### T2 — Test-regex artifact, not a site defect (B5 "no figures", 1 check)

The B5 check searched body text for `/58\.0%|489 pools/`. It matched the static
methodology prose "…89 in 7–30d — 489 pools total" (`site/index.html:361`),
which is hardcoded HTML copy, not a rendered figure. The dynamic criteria
(0 SVGs, 0 rows, exact error panel) all pass. The hardcoded prose itself is a
pre-existing observation — see M2.

### M1 — Minor, pre-existing: "489 raw rows" label is inaccurate (not a redesign regression)

Stat label and pool-count text say `489 raw rows`. `rawCount` is
`data.pools.length` (`site/app.js:383`, identical in HEAD `c9b63c8`); the file's
`pools` array is already deduplicated. The collector actually fetched **600 raw
rows** (Σ `n_raw` = 120/cohort × 5). The pool-count sentence then reads
"489 of 489 unique pools shown (489 raw rows in snapshot; duplicates by pool
address removed…)" — if 489 were the raw count, duplicates removed would leave
fewer than 489 shown. Correct label would be `600 raw rows` (or just `489 pools`).
Identical wording shipped in the pre-redesign build and passed B1–B6; the
redesign only moved the label onto the new stat card. Suggested fix (not done by
QA): `rawCount = Σ cohorts[].n_raw` (600) or relabel to "489 pools".

### M2 — Minor, pre-existing: methodology prose hardcodes snapshot-specific counts

`site/index.html:358–361` ("this snapshot: 100 pools in each of the 0–1h, 1–6h,
6–24h and 1–7d cohorts, 89 in 7–30d — 489 pools total") is static copy, present
unchanged in HEAD. It stays correct for the shipped snapshot, but goes stale if
the snapshot is regenerated (cf. B3's n=20 sample) and it is the text a
file:// visitor still sees (T2). Suggested fix: render that sentence from the
loaded snapshot like the neighbouring sample-size list, or soften it to
"at most 100 pools per cohort".

### D1 — Design note: chart scrolls horizontally on mobile (by design, verified)

`.chart-card svg { min-width: 620px }` + `.chart-card { overflow-x: auto }`
means at 390/360 px the chart is wider than the viewport and scrolls inside its
card; the page itself never overflows (`scrollWidth == innerWidth` at all widths).
Verified the rightmost content is reachable: scrolling the card to the end shows
the 7–30d `0.0% · n=89` point and its annotation box
(`390-chart-scrolled-right.png`). No defect — but a first-time mobile visitor
sees only the left ~60% of the chart until they discover the horizontal scroll,
same as the tables. Optional: a scroll hint / fade on the card edge.

### D2 — Design note: static "• LIVE" badges render under file://

The provenance/methodology headings carry a hardcoded `• LIVE` badge in the HTML
(`class="js-live-badge"`, replaced by JS only after a successful load). Under
file:// the badge still reads LIVE above the error panel while every figure says
"loading…". Cosmetic and pre-existing; optional: default the static text to
`• —` until the load succeeds.

## Screenshots

All in `qa/screenshots-redesign/`:

| File | What it shows |
|---|---|
| `1280-top.png`, `1280-full.png` | Desktop hero + full page, live build |
| `1280-chart.png` | Decay curve: 5 points, CIs, +23 pp marker, 7–30d annotation |
| `1280-decay-section.png`, `1280-venues.png`, `1280-methodology.png` | Section captures |
| `390-top.png`, `390-full.png`, `360-top.png`, `360-full.png` | Mobile hero + full page, no page overflow |
| `390-chart-scrolled-right.png` | Chart card scrolled to the 7–30d point (D1 evidence) |
| `390-decay-section.png` | Mobile decay section |
| `clone-1280-top.png` | Fresh-clone render of the redesigned build |
| `file-trap.png` | file:// error panel, no figures (B5) |
| `svg-fallback-sabotage.png` | Exact chart-failure fallback text + intact table (B6) |
| `sample-regenerated-1280.png` | Regenerated n=20 SAMPLE snapshot render (B3) |

## Reproduction (for the two non-defect check failures)

- **T1:** serve working tree, open at 1280 px, scroll to the explorer, click the
  sticky-nav "Venues" link, and assert the section is in view within 400 ms —
  fails intermittently because smooth scrolling is still in flight. Wait for
  `scrollY` to settle instead; it then passes 3/3.
- **T2:** open the file:// page and search `document.body.innerText` for
  `489 pools` — matches the static methodology sentence at `site/index.html:361`,
  not a rendered figure. Assert on `svg` count / table rows instead.

## Bottom line

**Overall: PASS, 0 failures, 0 blocking issues.** The redesigned build renders
the live 489-pool snapshot with every checked number matching
`data/latest.json` exactly at 1280/390/360 px, zero console/page errors and zero
failed requests, all interactions working, cold-clone-to-render in ~0.9 s
(limit 5 min), file:// trap and SVG-fallback both behaving exactly as specified,
and `--sample --force` regenerating + rendering a fresh snapshot cleanly. The
only numbers that deserve a second look are the two pre-existing wording issues
(M1 "489 raw rows", M2 hardcoded cohort counts in methodology prose) — both
predate the redesign and neither misstates a rendered figure.
