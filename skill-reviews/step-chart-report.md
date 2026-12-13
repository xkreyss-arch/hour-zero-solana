# Longitudinal step chart — report (13 Dec 2026)

Closes the external panel's convergent fix (visible longitudinal
step-chart handling the W1 vs W2 +24 h divergence) and the headline
risk that "no first-hour cliff" reads as a 24 h safety claim.

## What was built

- `#newborn-step` figure at the top of the Newborn panel (after the
  intro, before the collapsed exact-values table): inline SVG step
  chart rendered in `site/app.js` (`renderStepChart`) from the same
  recomputed per-pool stats as the table — no hard-coded numbers, no
  external dependency, no API key. Two series (W1 solid blue circles,
  W2 dashed red squares), enrolment → +1 h → +24 h, y 0–60%, Wilson
  95% whiskers per point, paired pp vs enrolment labelled at +24 h,
  pooled +24 h stated descriptive-only in the source line and **not
  plotted**. The +72 h zone is shaded/dashed and annotated
  "scheduled 15 Dec — not yet collected"; no future point is drawn.
  Phone geometry drawn at phone width (labels ≥11 px at 360 px).
- Note under the chart: "24-hour survival depends on the birth
  window" + window-2 activity decomposition recomputed from per-pool
  rows + explicit "'No first-hour cliff' is a first-hour, pump.fun
  statement — it does not claim day one is safe."
- Hero forest caption: "No first-hour cliff on pump.fun — first hour
  only." + pointer to the Newborn panel divergence.
- `site/chart-step.png` (1560×1016, rendered card at 2×) added to the
  Share section; `share/x-thread.md` post 6 attaches it, post 3 gains
  the first-hour-only qualifier. README lead gains the divergence
  clause; newborn screenshots recaptured 13 Dec; playbook §2 now
  covers wiring +72 h into the chart. `verify_fix6.py` share-thumbnail
  count 4→5 + step-chart surface checks.
- Snapshot 1 cohort (489 → 4/489 at ~65 h) is **not** in this chart:
  different cohort, stays in the hero funnel / 65 h panel.

## Numbers drawn (independent recount from `data/` per-pool rows,
stored flags ignored, then cross-checked — all matched)

| Window | Enrolment | +1 h | +24 h |
|---|---|---|---|
| W1 (06:29 UTC) | 238/500 = 47.6% (Wilson 43.3–52.0) | 225/500 = 45.0% (40.7–49.4), paired −2.60pp (−4.47 to −0.73) | 219/500 = 43.8% (39.5–48.2), paired −3.80pp (−6.23 to −1.37) |
| W2 (08:36 UTC) | 251/500 = 50.2% (45.8–54.6) | 230/500 = 46.0% (41.7–50.4), paired −4.20pp (−6.42 to −1.98) | 131/500 = 26.2% (22.5–30.2), paired −24.00pp (−27.98 to −20.02) |

Sources: `data/newborn-enrol-20261212T062941Z.json`,
`newborn-requery-1h-20261212T072943Z.json`,
`newborn-requery-24h-20261213T063000Z.json`,
`newborn2-enrol-20261212T083600Z.json`,
`newborn2-requery-1h-20261212T093608Z.json`,
`newborn2-requery-24h-20261213T083630Z.json`.
Activity-driven claim verified before printing: W2 enrolment → +24 h
reserve ≥$1k 295→268, volume ≥$10 425→267, ≥2 trades 462→297;
pump.fun subset reserve ≥$1k 265→261 (median reserve $1,285→$1,289)
vs volume ≥$10 363→213; 96 of 100 pump.fun down-transitions still
clear the reserve bar. Pooled +24 h 350/1,000 = 35.0% descriptive
only. `data/latest.json` untouched (sha256 59aeac03…).

## QA / verify

- Headless Chromium 1280/390/360: 0 horizontal overflow, 0 console
  errors; chart screenshot-inspected at all widths (end labels and
  zone annotation de-collided after first pass).
- Text contrast ≥5.55:1 everywhere (series colours on white and on
  the shaded zone); full aria-label with every point/CI/paired pp;
  exact-values table directly below.
- `verify_all.py` RESULT: ALL OK (core); `verify_newborn_horizons.py`
  and `verify_collected.py` ALL OK. `verify_fix6.py` shows only its 4
  documented known-superseded failures (hero label ×2, eyebrow span,
  README <2,200 words — README was already 3,800 words at HEAD,
  3,950 after this change), identical set to HEAD before this work.
- Local clone of the new commit: verify_all ALL OK (core).

## Deploy state / strict rescore

Commits prepared locally (main + gh-pages); push + live byte-check
still required before this counts as live — judges see the deployed
site, so no score movement is claimed until then. Strict internal
rescore (same standard): insight/dewa 8.9 → 8.9 (no new data),
visual 8.8 → 8.8 (strong chart, crowded enrolment labels, not yet
live), kompetitif 8.4 → 8.4 (convergent chart fix done; submit
package — video upload + Earn form — still open, and the chart is
not deployed yet). Average stays ≈8.62. No external panel re-run.
