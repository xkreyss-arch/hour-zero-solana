# Hour Zero — Fix Round Integration Report (12 Dec 2026 WIB)

Integration of `fix-data-report.md` panels on top of the uncommitted
`fix-site-report.md` work. Submission HELD for user QA — nothing submitted.
`video-work/` untouched.

## What landed

1. **Hero re-led** with the strongest finding: "65 hours later, 4 of 489
   pools still trade" (0.82%, 95% CI 0.32–2.08%; 297/489 still ≥$1,000
   reserve, median $1,302.08; 22 graduated/migrated caveat in the same
   breath), then the B1 null (Snapshot 1 Δ12.0pp, replication Δ1h 0.0pp).
   Stat cards: 4 of 489 still Active-Alive ≈65h later (not found: 0) ·
   Δ1h 0.0pp replication · 58% → 46% Snapshot 1 · +23pp rise.
   "One snapshot / five birth-minute slices" wording scoped to Snapshot 1
   in hero disclosure, stamp, chart subtitle/source, decay/venue/explorer
   headings, methodology, limitations, footer, README, data/README.
2. **Three additive panels** (nav: Curve · 65 h later · Replication ·
   Venues · Pools · Method), copy following the report's copy-ready text
   and do-not-say list:
   - Follow-up: same 489 pools, 489 found / 0 not found, 4 Active-Alive
     (2/100, 0/100, 1/100, 1/100, 0/89 by original cohort), median
     reserve $1,302.08, 60.74% ≥$1,000, median volume $0 / trades 0,
     5 pools ≥$10 volume, 18 with ≥2 trades, 22 graduated/migrated —
     framed as pool status at re-check time, not token survival.
   - Replication: 467 pools, 49.0% vs 49.0%, Δ1h 0.0pp (Newcombe 95% CI
     −13.6 to +13.6pp) vs 12.0pp Snapshot 1; pooled 53.50% (107/200) vs
     47.50% (95/200), Δ6.0pp (CI −3.8 to +15.6pp), descriptive only;
     cohort-level swing (49.0% → 12.9% at ≈24h) stated as birth-slice noise.
   - Sensitivity/pump.fun-only: Δ1h 12/16/13pp at $10/$100/$500 floors;
     pump.fun-only 57.65% vs 51.72%, Δ +5.92pp (414/489).
   All figures recomputed in `site/app.js` from per-pool rows in
   `site/data/latest.json`, `site/data/followup-20261211T181545Z.json`,
   `site/data/replication-20261211T182212Z.json` (summary blocks unread).
   Wilson 95% CIs on every %, Newcombe for differences, suppression rules
   kept (cohort % n≥30, medians n≥10; no panel cohort triggers them).
   Missing panel file degrades to an honest error note, never invented
   numbers. Methodology/cite box/provenance updated to match.
3. **README + data/README**: findings lead with re-check, replication and
   sensitivity; CoinGecko endpoints table adds per-pool
   `GET /onchain/networks/solana/pools/{address}` (489 calls) and the
   replication megafilter run; run instructions, new scripts
   (`followup_replication_collect.py` — additive only, credential step is
   the author's Secure Vault surrogate and needs adapting externally;
   `verify_fix136.py` — keyless recount), data files listed.

## Evidence

- Commits: main `5116b05` (fix round: panels + relabel/chart + data +
  scripts + screenshots + reports), gh-pages `41832ae` (site/ contents),
  plus this report/QA update in the following docs commit. Push required
  switching gh account to xkreyss-arch and back (403 as NaufalFairuzZaini).
- `data/latest.json` sha256 still
  `59aeac036e94132c3e6fd04d462d466aa358501469aa9d17371905cbca5dcf87`
  (both copies). Follow-up sha256
  `574523cf870411a96dcde4115ec7fa5d1f84a358dfad5d1a5d860f551160a9c1`,
  replication sha256
  `20da77a6475f3087fdd6104d8d62cdfd272a80debd110fd7ae2c8faa1b2e810c`
  (`data/` = `site/data/` byte-identical).
- `python3 scripts/verify_fix136.py` → `RESULT: ALL OK`.
- Repo grep `CG-[A-Za-z0-9]{8,}` (excl. `.git/`, `video-work/`): 0.
- Headless Chromium QA (1280/390/360px, local + cold clone): 0 console/
  page errors, 0 horizontal overflow, mobile chart full curve visible
  (58.0/46.0/69.0/49.0/0.0%), 0 SVG text outside chart/viewport, DOM
  spot-checks all present (4/489, 0.82%, 0.32–2.08%, Δ1h 0.0pp, cohort
  58.0/46.0/69.0/49.0/0.0, 53.50/47.50, 57.65/51.72, +5.92pp), 0 `LIVE`
  in rendered DOM. Full detail: `qa/qa-report-fixround-2026-12-12.md`.
- Live byte-check https://xkreyss-arch.github.io/hour-zero-solana/ :
  index.html, app.js, style.css and all three data files sha256-MATCH
  local `site/` (matched on first retry after ~20s Pages lag). Live
  headless render not possible from this VM (Chromium cannot use the
  egress proxy) — byte identity + local render stand in.
- Cold clone from GitHub: clone 35s, served page ready 36s total
  (target <5 min, prior 42s); render check passed at all three widths.
- Screenshots (fresh, visually inspected): `screenshots/desktop-hero.png`,
  `screenshots/desktop-chart-clean.png`, `screenshots/mobile-hero.png`,
  `screenshots/desktop-leaderboard.png`.

## Notes for next agents

- Video (fix 5) not touched: lower-third stamp now reads "Snapshot 1 ·
  9 Dec 2026 01:19 UTC · 489 pools · re-checked 11 Dec 2026 (≈65 h later)
  · replication 11 Dec 2026 · Data by CoinGecko API" — narration/frames
  should lead with 4/489 and must not reintroduce LIVE/bin-first labels.
- Untracked leftovers deliberately not committed: `skill-reviews/eval-shots/`,
  `skill-reviews/eval-video-frames/`, all `video-work/` additions.
- Deadline 15 Dec 2026 23:59 UTC; submission held for user QA.
