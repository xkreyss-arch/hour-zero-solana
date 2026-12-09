# Hour Zero — Final QA: clone→serve, live screenshots, B1–B6 re-run

**Date:** 2026-12-10 00:48 WIB (runs 2026-12-09 17:42–18:00 UTC), QA subagent (Job 2)
**Scope:** final build on main HEAD `b185f3f` (hero live-state `75ab9a4` + README
`--force` fix `b185f3f`), live snapshot `data/latest.json` 2026-12-09T01:19:59Z,
489 pools, source `coingecko`, all 5 cohorts measured.
**Repo:** https://github.com/xkreyss-arch/hour-zero-solana
**Demo:** https://xkreyss-arch.github.io/hour-zero-solana/ (verified byte-identical
to main HEAD at end of run — gh-pages deploy caught up during this run)
**Prior report:** `qa/qa-report-b1-b6-2026-12-09.md` (B1–B6 on the sample build,
HEAD `501fefd`)
**Hold:** per user instruction, NO submission to Superteam Earn from this job.
Everything here goes to the user for his own QA first.
**Environment:** this VM has no system Chromium. Headless rendering with
`playwright-core` (npm, `/tmp/qa-final`) driving cached Playwright Chromium 1187
(`~/.cache/ms-playwright/chromium-1187/chrome-linux/chrome`). No browser
download. No CoinGecko API key was used, printed, or stored anywhere in this run
(live `collect.py` was never run; only `--sample` in throwaway clones).

## Overall verdict: B1–B6 ALL PASS (6/6) on the final build

| Check | Verdict | One line |
|---|---|---|
| B1 Cold clone + README run | **PASS** | Clone 3.21 s; serve up 0.09 s; full clone→serve→render ≈ 5 s, far under 5 min |
| B2 Serve + render, zero console errors | **PASS** | 0 console / 0 page / 0 failed at 1280, 390 and 360 px; LIVE hero, 58.0% (n=100) |
| B3 Regenerate sample snapshot | **PASS** | Documented `--sample --force` exit 0 in 20.9 s; mirror identical; recomputation exact |
| B4 Screenshots 360px + 1280px | **PASS** | No page-wide h-scroll at any width; LIVE badge fully in viewport at 390 and 360 px |
| B5 file:// trap | **PASS** | Exact §9 error panel, 0 SVGs, 0 rows, no figures (only expected CORS block) |
| B6 SVG-fallback break test | **PASS** | Chart-error box with exact §9 text, table re-rendered with identical live numbers, 0 console errors; data-fail path distinct and correct |

Two findings from this run, both fixed inside the run (see § Findings):
- **L1 (found by QA, fixed by the frontend agent in `75ab9a4`):** page-vs-file
  headline mismatch (58.8% vs 58.0%) from `round(age_hours, 3)` in the collector.
- **L2 (found by QA, fixed by QA in `b185f3f`):** README step 2b failed on the
  shipped repo — plain `--sample` refuses when a live snapshot exists (exit 2).

## Clone→serve timings (final build, fresh clone from origin)

All steps timed individually, HEAD `b185f3f`:

| Step | Time |
|---|---|
| `git clone https://github.com/xkreyss-arch/hour-zero-solana` (fresh dir) | **3.21 s** |
| `python3 -m http.server 8123 --directory site` → first HTTP 200 | **0.09 s** |
| Page load + render at 1280×900 (headless Chromium) | **1.82 s** |
| Page load + render at 390×844 | **1.43 s** |
| **Total clone → serve → rendered page** | **≈ 5 s (limit: 5 min)** |

Earlier timing on the pre-hero build (HEAD `e52976f`, for the record): clone
2.94 s, serve-up 0.11 s. README "Run it" steps followed literally: step 0 clone,
step 1 serve, step 2b `--sample --force` (after the L2 fix). `.env.example`
exists and is tracked, so step 2a's `cp .env.example .env` works.

## Screenshots (fresh, from the LIVE build — replaced the stale ones)

Taken from a fresh clone of main HEAD `b185f3f`, served locally (identical files
to the deployed demo — verified byte-identical `app.js`/`index.html`/`style.css`/
`data/latest.json` at end of run; the VM's Chromium cannot reach github.io
through the egress proxy, same limitation as the prior B1–B6 run, so the clone
is the faithful stand-in and the deploy match was verified via curl).

- `screenshots/desktop-hero.png` — 1280×900 hero: green LIVE badge
  "LIVE — n=489 pools · 5 OF 5 COHORTS", snapshot Wed 09 Dec 2026 01:19:59 UTC,
  new B1 finding (58.0% vs 46.0%, 12.0pp, overlapping CIs; non-monotone rise
  23.0pp; largest step 49.0pp with the 7–30d single-slice qualification),
  stats n=489 / 5 of 5 / 58–604958s / 58.0% (n=100, CI 48.2–67.2%), checklist
  all 5 MEASURED (n=100/100/100/100/89).
- `screenshots/desktop-leaderboard.png` — 1280×900, Venues section: real rows
  (pump-fun 414 pools, 84.7% share, 57.6% alive at 0–1h, n=85, gap −27.0pp;
  pumpswap, meteora-damm-v2, meteora-dbc, …), compact "● LIVE" badge in the
  sticky nav. The old mostly-blank mis-capture is replaced. The table is wider
  than the viewport inside its own scrolling card (by design; page itself does
  not scroll horizontally — scrollWidth == 1280).
- `screenshots/mobile-hero.png` — 390×844 hero: LIVE badge fully in viewport
  (rect x=14, w=362 → right edge 376 < 390), stats stack 2×2, finding readable,
  no page-wide horizontal scroll (scrollWidth == 390).

## B1–B6 detail (final build)

### B1 — Cold clone + README run: PASS
Fresh clone 3.21 s, HEAD `b185f3f`; serve up 0.09 s; index 200, `data/latest.json`
200. README top carries the file:// warning; step 0 is the literal clone command
with repo URL; live demo URL present. Full cold path ≈ 5 s vs the <5 min target.

### B2 — Serve + render, zero console errors: PASS
Served the clone (`python3 -m http.server 8123 --directory site`) and rendered
at 1280×900, 390×844 and 360×800:
- **Console errors: 0. Page errors: 0. Failed requests: 0 at all three widths.**
- Hero badge: `LIVE — n=489 pools · 5 OF 5 COHORTS`, class `sample-badge
  sample-badge--live`; compact `● LIVE` badges ×3 (sticky nav, methodology,
  provenance) all read `● LIVE`.
- Fetch chip: `● LIVE FETCH: 5/5 cohorts OK` (the `· 0/5 NOT YET MEASURED`
  suffix is now dropped when 0 — frontend fix).
- Hero finding (new honest B1 text): "No first-hour cliff in this snapshot:
  58.0% alive at 0–1h vs 46.0% at 1–6h — 12.0pp apart, with overlapping Wilson
  95% CIs (48.2–67.2% vs 36.6–55.7%), so the gap is not significant. The curve
  is not monotone: it rises 23.0pp from 1–6h (46.0%) to 6–24h (69.0%). The
  largest step in the cross-section is 49.0pp, 1–7d → 7–30d (49.0% → 0.0%).
  That cohort is 89 pools from a single 2.6-minute slice just over 7 days old,
  with no trades in the last 24h — it is not a survival rate across 7–30 days."
- Rule cited: "Scenario B1 (§7) — Gate 0 passed, Scenario A failed (Δ1h 12.0pp
  < 20pp bar, CIs overlapping); overall 58.0% → 0.0% with non-overlapping
  Wilson CIs."
- **Decay table now reproduces `data/latest.json` cohorts[] exactly** (L1 fix
  verified): 0–1h 58.0% (CI 48.2–67.2), tiers 86.0/71.0/7.0/1.0; 1–6h 46.0%
  (36.6–55.7), 72.0/53.0/0.0/0.0; 6–24h 69.0% (59.4–77.2), 90.0/69.0/0.0/0.0;
  1–7d 49.0% (39.4–58.7), 73.0/61.0/2.0/0.0; 7–30d 0.0% (0.0–4.1),
  69.7/61.8/1.1/0.0. Independent recomputation from the pool rows (exact-age
  buckets) matches the file on 6–24h/1–7d/7–30d exactly; the two youngest
  cohorts match via the snapshot's own created-at windows (see L1).
- Venue board: pump-fun 57.6% alive at 0–1h (n=85, CI 47.0–67.6%) — matches
  the file's `by_venue`; switch note "Largest venue share 84.7% — above the
  bar… Ranked venues (n≥30): pump-fun."
- Per-token note (computed live, sample RUMORS example gone): "222 of 473
  tokens alive (46.9%, 95% CI 42.5–51.4%). … Example: Cloudfart / SOL appears
  on 3 pools and is alive on 0 of them."
- Provenance lists all 30 real megafilter calls from the file's methodology
  block; cite-this: "58.0% … (58/100, Wilson 95% CI 48.2–67.2%); 46.0% at
  1–6h (46/100), 69.0% at 6–24h (69/100), 49.0% at 1–7d (49/100), 0.0% at
  7–30d (0/89)". Sensitivity note uses live boundaries ($9.96 / $10.35).
- 1 SVG, 5 decay rows, 9 venue-board rows, 9 venue-table rows, 489 pool rows.

### B3 — Regenerate sample snapshot: PASS (fixed README step re-tested)
- Plain `python3 scripts/collect.py --sample` on the shipped repo **refuses**
  (exit 2): "refusing --sample: a live (source: coingecko) snapshot already
  exists … Re-run with --force" — this was finding L2; README now documents
  `--sample --force`.
- Documented command `python3 scripts/collect.py --sample --force` in the final
  clone: **exit 0 in 20.9 s**. Regenerated sample: source `sample`,
  generated_at 2026-12-09T17:48:35Z, 20 pools (keyless API served 20 this
  window; later pages 401, honestly degraded, nothing estimated).
- **Mirror verified:** `data/latest.json` and `site/data/latest.json`
  byte-identical after the run.
- **Independent recomputation matches exactly:** 0–1h n=20, 12 alive = 60.0%
  (other cohorts n=0).
- **Page renders the regenerated snapshot:** badge `SAMPLE — n=20 pools ·
  0 OF 5 COHORTS · NOT A 0–1H CURVE`, snapshot chip 17:48:35 UTC, fetch chip
  `1/5 cohorts OK · 4/5 NOT YET MEASURED`, compact badges all `● SAMPLE`,
  20 pool rows, **0 console errors, 0 page errors, 0 failed requests**.
  (An earlier run on the pre-hero clone gave n=25 in 42.4 s — same honest
  degradation; `--sample` size varies with the keyless API window.)

### B4 — Screenshots / horizontal scroll: PASS
- **1280px:** scrollWidth == 1280 == innerWidth; LIVE badge fully in viewport
  (x=150, w=980).
- **390px:** scrollWidth == 390; LIVE badge fully in viewport (x=14, w=362,
  right=376 < 390). Stat cards stack 2×2; tables scroll inside their cards.
- **360px:** scrollWidth == 360; LIVE badge fully in viewport (x=14, w=332,
  right=346 < 360).
- 0 page errors at all widths. Evidence: `qa/screenshots-final/b4-360-live.png`.

### B5 — file:// trap: PASS
Opened `file:///tmp/hour-zero-final-clone/site/index.html`: error panel visible
with the §9 sentences verbatim ("Hour Zero didn't load — you opened this file
directly. … see 'Run it' in the README. No data has been lost. …"), **0 SVGs,
0 table rows, no figures**. Only console output is the browser's own CORS block
of the `file://` fetch plus `net::ERR_FAILED` — the expected mechanism, not an
app error.

### B6 — SVG-fallback break test: PASS
1. **Chart render sabotaged** (copy only, repo untouched): `throw` as first line
   of `renderChart`, served on :8125. Chart-error box visible with the exact §9
   text ("Chart failed to load — data is still available in the table below.
   Snapshot: Wed, 09 Dec 2026 01:19:59 UTC. …"), **0 SVGs**, decay table
   re-rendered with **identical numbers to the healthy final run** (0–1h 58.0%
   n=100, 1–6h 46.0%, 6–24h 69.0%, 1–7d 49.0%, 7–30d 0.0%, same CIs),
   **0 console errors, 0 page errors**.
2. **Data fetch aborted** (route `**/data/latest.json` → abort): "Could not load
   the data snapshot. Fetching data/latest.json failed…" with 0 rows and 0 SVGs
   — the load-failure path, distinct from the chart fallback. Only expected
   `net::ERR_FAILED` in console.

## Findings

### L1 — Page-vs-file headline mismatch (58.8% vs 58.0%) — FOUND BY QA, FIXED IN 75ab9a4
- **Symptom (pre-hero build `e52976f`):** the page rendered 0–1h 58.8%
  (n=102, CI 49.1–67.9%) and 1–6h 44.9% (n=98), while `data/latest.json`
  cohorts[] says 58.0% (n=100) and 46.0% (n=100). Tiers and medians differed
  too (e.g. 0–1h median $1,355.91 vs file $1,348.41). 6–24h, 1–7d, 7–30d
  matched exactly (7–30d 0/89 = 0.0% independently verified).
- **Root cause:** two pools created 2026-12-09T00:20:00Z are 3,599 s old at
  snapshot time (59m59s → 0–1h by exact age, half-open [0,1h)). The collector
  rounds `age_hours` to 3 decimals (`scripts/collect.py`, `normalise_pool`:
  `round(..., 3)`) → 0.99972h becomes exactly 1.0 → `cohort_id_for_age(1.0)`
  returns 1–6h, so the file's cohorts[]/by_venue count them in 1–6h. The old
  page recomputed exact age from timestamps, so it counted them in 0–1h. Both
  pools are Active-Alive (reserves $1,432/$1,411, vols $1,498/$542, tx 17/25),
  so the headline moved 58.0% → 58.8%.
- **Resolution (frontend agent, commit `75ab9a4`):** the page now assigns
  cohorts from the snapshot's own cohorts[] `[min_pool_created_at,
  max_pool_created_at]` windows, with exact-age bucketing only as fallback.
  The page now reproduces the file's cohort table exactly (verified above, B2).
  **Judgment call for the user:** this trusts the collector's fetch windows
  over spec §5.1's exact-age half-open boundaries — the 2 pools are 59m59s old
  but reported in 1–6h. The alternative (fix the collector's rounding and
  regenerate the snapshot) would change the shipped data. Page == file is what
  an auditor checks, so the chosen resolution is defensible; the collector's
  `round(age_hours, 3)` remains a latent footgun for future snapshots and
  should be fixed (use unrounded age for cohort assignment) before the next
  live collect. Raw data for an offline rebuild is preserved
  (`data/raw/20261209T011959Z.json`).
- The `67.5%` / `60.0%` strings seen in the old build's body text were
  venue-board Gap cells (−60.0pp, −67.5pp), not stale sample numbers — checked
  and cleared.

### L2 — README step 2b failed on the shipped repo — FOUND BY QA, FIXED IN b185f3f
- Plain `python3 scripts/collect.py --sample` exits 2 on any repo shipping the
  live snapshot (guard added in `501fefd`, `--force` flag exists, but the README
  never mentioned it). Fixed: README step 2b now documents the guard and the
  documented command is `--sample --force` (a no-op when no live snapshot
  exists). Re-tested in a fresh clone of the fixed README: exit 0 in 20.9 s.
- Also fixed in the same pass (README prose, not a step): the "What the shipped
  snapshot actually measures" paragraph still described the n=30 SAMPLE
  (18/30 = 60.0%, other cohorts n=0). It now states the live snapshot:
  n=489 pools, 473 tokens, 58.0%/46.0%/69.0%/49.0%/0.0%, snapshot
  2026-12-09T01:19:59Z, with the 7–30d single-slice qualification.

## Notes for the user's own QA
- **No submission was made.** Per the hold instruction, nothing goes to
  Superteam Earn from this job.
- **Deploy:** gh-pages lagged main during this run (old build served ~17:47
  UTC) and caught up by ~17:50 UTC — deployed `app.js`/`index.html`/
  `style.css`/`data/latest.json` verified byte-identical to main HEAD `b185f3f`
  at end of run. If the user re-checks the demo, it should show the new hero
  (58.0%); if it ever lags again, re-publish gh-pages from main.
- **Sample-mode nondeterminism (standing caveat):** `--sample` size depends on
  what the keyless endpoint serves in that window (n=20, n=25, n=30 across
  runs); judge data-match on internal consistency, not on reproducing n=30.
- **Collector rounding (L1 follow-up):** `round(age_hours, 3)` in
  `scripts/collect.py` should use unrounded age for cohort assignment before
  the next live collect, or the same 1-second boundary flip can recur.
- **Live-browser caveat:** all rendering here is headless Chromium on this VM
  (github.io is unreachable from its Chromium via the egress proxy). A
  real-browser spot-check of the deployed demo by the user would close the
  last gap.

## Evidence
- Screenshots (committed): `screenshots/desktop-hero.png`,
  `screenshots/desktop-leaderboard.png`, `screenshots/mobile-hero.png`
- QA evidence (workspace only, not committed): `qa/screenshots-final/`
  (`b4-360-live.png`, `b3-regenerated-sample-1280.png`, `b5-file.png`,
  `b6-chart-error.png`, `b6-datafail.png`)
- Raw browser JSON: `/tmp/qa-final/results-final-build.json`,
  `/tmp/qa-final/results-b3b5b6.json` (ephemeral; key values quoted above)
- QA scripts: `/tmp/qa-final/qa-shots.js`, `qa-b5b6-final.js`,
  `verify-final.js`, `regen-check.js` (ephemeral)
- Commits in this run: `b185f3f` (README `--force` guard doc),
  plus README live-snapshot paragraph fix + screenshots (see `git log`).

## Commits (this job)
- `b185f3f` — README: document --sample live-snapshot guard (--force)
- `a0bd4fc` — README: shipped snapshot is live (489 pools), not the n=30 sample
- `40355d6` — Screenshots: retake from the live hero build (58.0%, n=489)
