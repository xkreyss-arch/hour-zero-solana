# Hour Zero — QA re-run, fix round integration (12 Dec 2026 WIB)

Scope: integration of fix-data panels (65h re-check, replication,
sensitivity/pump.fun-only) on top of the fix-site relabel/chart work.
Submission HELD for user QA — nothing submitted.

## Method

Headless Chromium (cached build 1187) driven over CDP, site served over
HTTP from `site/`. Viewports 1280×800, 390×844, 360×740. Console errors,
page exceptions and error-level log entries collected per viewport;
horizontal overflow measured as `documentElement.scrollWidth − innerWidth`;
every SVG text element's bounding box checked against the SVG and the
viewport; rendered DOM text spot-checked against
`skill-reviews/fix-data-report.md`.

## Results (local, pre-deploy)

| Check | 1280px | 390px | 360px |
|---|---|---|---|
| Console/page errors | 0 | 0 | 0 |
| Horizontal overflow | 0 (scrollWidth 1265 ≤ 1280) | 0 | 0 |
| SVG text outside chart/viewport | 0 | 0 | 0 |
| Mobile chart full curve (58.0/46.0/69.0/49.0/0.0% labels) | — | all visible | all visible |
| Panel rows rendered (follow-up / replication / sensitivity) | 6 / 5 / 6 | 6 / 5 / 6 | 6 / 5 / 6 |
| `LIVE` occurrences in rendered DOM | 0 | 0 | 0 |

DOM numbers spot-checked present at every width: follow-up 4 of 489,
0.82%, Wilson 95% CI 0.32–2.08%, 297/489 ≥$1,000 (60.74%), median reserve
$1,302.08, not found 0, 22 graduated/migrated; replication Δ1h 0.0pp,
pooled 53.50% vs 47.50%, ≈24h slice 12.9%; sensitivity pump.fun-only
57.65% vs 51.72%, Δ +5.92pp; Snapshot 1 cohorts 58.0 / 46.0 / 69.0 / 49.0 /
0.0%. No expected string missing.

Hero leads with the re-check ("65 hours later, 4 of 489 pools still
trade…") plus the B1 null; stat cards: 4 of 489 still Active-Alive ≈65h
later · Δ1h 0.0pp replication · 58% → 46% Snapshot 1 · +23pp rise.
Snapshot-1 wording ("one snapshot", "five birth-minute slices") is scoped
to Snapshot 1 in hero, chart, methodology, limitations and footer.

## Invariants

- `data/latest.json` and `site/data/latest.json` sha256 unchanged:
  `59aeac036e94132c3e6fd04d462d466aa358501469aa9d17371905cbca5dcf87`.
- `site/data/followup-20261211T181545Z.json` sha256
  `574523cf870411a96dcde4115ec7fa5d1f84a358dfad5d1a5d860f551160a9c1` and
  `site/data/replication-20261211T182212Z.json` sha256
  `20da77a6475f3087fdd6104d8d62cdfd272a80debd110fd7ae2c8faa1b2e810c`,
  byte-identical to the `data/` copies.
- `python3 scripts/verify_fix136.py` → `RESULT: ALL OK`.
- Repo grep for API-key pattern `CG-[A-Za-z0-9]{8,}` (excluding `.git/`
  and `video-work/`): 0 matches.
- Site JS recomputes every panel figure from per-pool rows in the three
  JSON files (summary blocks unread); Wilson 95% CIs throughout,
  Newcombe CI for Δ1h/pooled Δ, cohort % suppressed below n=30,
  medians below n=10 (no panel cohort triggers suppression).

## Screenshots (fresh, this build)

- `screenshots/desktop-hero.png`
- `screenshots/desktop-chart-clean.png`
- `screenshots/mobile-hero.png` (390px)
- `screenshots/desktop-leaderboard.png` (venue leaderboard, Snapshot 1)

Visually inspected: hero, chart (full curve + amber ≈7-day callout),
leaderboard.

## Live deploy + cold clone

- Main pushed: `5116b05`. gh-pages deployed: `41832ae` (site/ contents).
- Live byte-check https://xkreyss-arch.github.io/hour-zero-solana/ —
  `index.html`, `app.js`, `style.css`, `data/latest.json`,
  `data/followup-20261211T181545Z.json`,
  `data/replication-20261211T182212Z.json` all sha256-MATCH local `site/`
  copies (matched on first retry, ~20s Pages lag). A live headless render
  was not possible from this VM (Chromium has no route through the egress
  proxy; curl byte-check used instead) — the live files are byte-identical
  to the locally rendered build.
- Cold clone from GitHub: clone 35s, served page ready at 36s total
  (target <5 min; prior 42s), render check at 1280/390/360px: 0 errors,
  0 overflow, no missing DOM numbers, panel rows 6/5/6.
