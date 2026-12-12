# Hour Zero fix round 3 — DATA report (12 Dec 2026)

Additive only: `scripts/` + `data/` (+ this report + pre-commitment).
`site/` and `README.md` untouched. Nothing submitted.
Frozen `data/latest.json` sha256 verified before/after every run:
`59aeac036e94132c3e6fd04d462d466aa358501469aa9d17371905cbca5dcf87` (unchanged).
Key via Secure Vault surrogate only, never printed/written.
Definition throughout: Active-Alive = reserve ≥$1,000 AND volume_h24 ≥$10
AND tx_count_h24 ≥2. Wilson 95% CIs, % suppressed n<30, not-found kept in
denominators, missing numerics = None + `fields_missing` (never 0.0).
Pre-commitment written before enrolment: `skill-reviews/fix3-precommit.md`.
Independent recount: `python3 scripts/verify_fix3.py` → **RESULT: ALL OK**
(and `verify_fix2.py` still ALL OK). API calls this round: 2 probes +
29 enrol + 53 age-grid + 22 migrated + 0 sensitivity + 514 (+1h re-query)
= **620**.

## 1. Newborn cohort enrolled (longitudinal arm)

- File: `data/newborn-enrol-20261212T062941Z.json`
  (+ raw `data/raw/newborn-enrol-20261212T062941Z.json`), script
  `scripts/newborn_enrol.py`, 29 megafilter calls.
- **n=500** youngest deduped Solana pools born ≤ T0 =
  **2026-12-12T06:29:41Z** (13:29:41 WIB). Birth window
  06:09:21–06:29:29Z. Ages at T0: min 0.2 / **median 9.2** / max 20.3 min.
  Honest deviation from "~15min": indexed birth rate is ~25/min (probed:
  new_pools page 1 = 20 pools spanning 48s), so 500 pools necessarily span
  ~20min of births; a strict ≤15min cap would yield ~375. Pre-committed
  choice: 500-pool denominator over 15min cap; no ≤15min claim anywhere.
- At enrolment: **238/500 = 47.6% Active-Alive, Wilson [43.26, 51.98]**.
  Exposure-limited (volume_h24/tx cover minutes of lifetime): components
  reserve ≥$1k 277/500, volume ≥$10 444/500, tx ≥2 468/500; medians
  reserve $1,287 / volume $240 / tx 43. Venue: pump-fun 426, pumpswap 38,
  meteora-damm-v2 21, other 15.
- Re-query script `scripts/newborn_requery.py` (`--at 1h|24h|72h|auto`,
  `--dry-run` validated; refuses overwrite of a horizon, refuses >5min
  early without `--allow-early`, checkpoints every 25 pools with
  `--resume`, honest not-found, captures graduated/migrated and queries
  exposed destinations in the same run, transitions vs enrolment and vs
  previous horizon). Schedule (also in enrolment file + manifest as
  pending panels with null stamps):
  - **+1h: 2026-12-12T07:29:41Z / 14:29:41 WIB** —
    `python3 scripts/newborn_requery.py --at 1h`
  - **+24h: 2026-12-13T06:29:41Z / 13:29:41 WIB** —
    `python3 scripts/newborn_requery.py --at 24h`
  - **+72h: 2026-12-15T06:29:41Z / 13:29:41 WIB** (17.5h before deadline) —
    `python3 scripts/newborn_requery.py --at 72h`
  Each ~500 calls + 1 per exposed migrated destination, ~8 min. After
  each: `python3 scripts/build_panels_manifest.py` then
  `python3 scripts/verify_fix3.py`.
- Pre-committed interpretation (full text in fix3-precommit.md, written
  before enrolment): ±5pp at +1h = no first-hour cliff longitudinally;
  ≥10pp fall = real decline birth-slices masked, headline revised;
  ≥5pp rise = exposure-window artefact (enrolment % is a lower bound),
  not "survival improving"; not-found >2% reported with best/worst
  bounds. +24/+72h: no half-life fitted to 4 timepoints.

### +1h result (executed in-run at the scheduled time)

- File: `data/newborn-requery-1h-20261212T072943Z.json` (+ raw twin;
  checkpoint `data/raw/newborn-requery-1h-checkpoint.json` retained).
  Fetch 07:29:43–07:36:13Z, 514 calls (500 pools + 14 destinations).
  Median pool age at re-query 1.21h, median elapsed since T0 1.05h.
- **Found 500/500 (all HTTP 200, 0 not-found, 0 fields-missing).
  Active-Alive 225/500 = 45.0%, Wilson [40.69, 49.38]**, vs 47.6% at
  enrolment: paired change **−2.6pp, 95% CI [−4.47, −0.73]** (discordant
  pairs 18 active→inactive vs 5 inactive→active; transitions: of 238
  active at enrolment 220 still active, of 262 inactive 5 became active).
- Per the pre-commitment (±5pp band): **no first-hour cliff in the same
  pools** — the longitudinal arm now directly supports the replicated
  cross-sectional null, with a real transition denominator. The small
  decline is statistically distinguishable from 0 paired, and nowhere
  near the 20pp cliff bar.
- Graduated/migrated by +1h: **14/500**, 0/14 Active-Alive on the birth
  address; destinations queried in-run: 14/14 found, **5/14 destinations
  Active-Alive**. Counting graduated-and-active-anywhere separately
  (never in the primary endpoint): 230/500 = 46.0% active somewhere.
  Components at +1h: reserve ≥$1k 256/500, volume ≥$10 451/500,
  tx ≥2 476/500; medians reserve $1,053 / volume $265 / tx 49.5.
- Manifest regenerated (newborn-requery-1h now collected; +24h/+72h
  still pending with scheduled stamps); verify_fix3 recount of the +1h
  panel (addresses, found/k/%/Wilson, transitions, destinations) ALL OK.
  Remaining schedule for parent: **+24h 2026-12-13T06:29:41Z / 13:29:41
  WIB** `python3 scripts/newborn_requery.py --at 24h`; **+72h
  2026-12-15T06:29:41Z / 13:29:41 WIB**
  `python3 scripts/newborn_requery.py --at 72h` (each ~500+destination
  calls, ~8 min, then manifest + verify as above).

## 2. Age-grid snapshot

- File: `data/agegrid-20261212T063044Z.json` (+ raw), script
  `scripts/agegrid_collect.py`, 53 calls. Fractional
  `pool_created_hour_min/max` **is honoured** (probe: window 0.25–0.5h
  returned ages 15.9–16.9min), so sub-hour slices are honest. Slices
  [t,t+w]h, target 120/slice, exact-age filter, dedupe keep-last.
  Each slice still clusters at its window's young edge (paging desc,
  ~25 births/min): measured age ranges are minutes wide — label by
  median age. Single calendar moment, cross-sectional.

| slice window | median age | n | Active-Alive | % | Wilson 95% |
|---|---|---:|---:|---:|---|
| 0.25–0.5h | 0.31h (19min) | 120 | 48 | 40.0 | [31.68, 48.94] |
| 0.5–1h | 0.56h | 120 | 51 | 42.5 | [34.02, 51.44] |
| 1–1.5h | 1.04h | 120 | 52 | 43.3 | [34.81, 52.27] |
| 2–3h | 2.04h | 120 | 51 | 42.5 | [34.02, 51.44] |
| 4–6h | 4.03h | 120 | 56 | 46.7 | [37.98, 55.56] |
| 8–12h | 8.03h | 120 | 56 | 46.7 | [37.98, 55.56] |
| 16–24h | 16.03h | 120 | 61 | 50.8 | [42.00, 59.61] |
| 24–32h | 24.04h | 120 | 44 | 36.7 | [28.58, 45.58] |

Reading (per pre-commitment): flat ~40–51% from 19min to 16h, lower at
24h; all CIs overlap neighbours. No early cliff in cross-section either;
the 16h→24h step is one calendar moment's birth cohorts, not yet a decay
rate. Note exposure asymmetry: young slices' volume_h24 is minutes of
lifetime, ≥24h slices have a full trailing day — flatness despite that
is itself informative, but do not over-claim. Overlap with newborn
cohort: 110/120 in the 0.25h slice (same pools, ~15min later), 0 in all
other slices — the 0.25h slice is not independent of enrolment.

## 3. Migrated destinations (22 graduated pools)

- File: `data/migrated-destinations-20261212T063151Z.json` (+ raw),
  script `scripts/migrated_destinations.py`, 22 calls. Destination
  addresses **are exposed** (`launchpad_details.migrated_destination_pool_address`
  in followup-1 raw + rows); all 22 queried once at 06:31Z 12 Dec
  (destination median age 3.47 days; later horizon than followup-1).
- **Found 22/22. Active-Alive 1/22** (counts only, n<30). Destinations:
  pumpswap 11, meteora-damm-v2 11; median reserve $0.64, median
  volume_h24 $0. The one active destination: reserve $1,930, volume
  $2,405, tx 86. One destination had volume/tx fields missing (None,
  counted not-active, flagged).
- Reading (pre-committed): graduation did not rescue these tokens at
  this horizon — followup-1's 4/489 needs only "+1 of 22 graduated
  destinations active ~14h later" as its caveat, not a hidden success
  path. Caveat shrinks, stays.

## 4. Pooled sensitivity + snapshot-level inference (0 calls)

- File: `data/pooled-sensitivity.json`, script
  `scripts/pooled_sensitivity.py`. Critics' numbers **verified exactly**
  from per-pool rows, cross-checked vs raw reconstruction (all
  snapshot/cohorts match raw exactly except Snapshot-1 1–6h's 2 known
  59m59s boundary pools; raw-reconstructed pooled Δ shown per definition
  in the file, e.g. headline +3.33pp raw vs +2.86pp stored).

| definition | pooled 0–1h | pooled 1–6h | Δ1h pp | Newcombe 95% (pooled-binomial) | per-snapshot Δ |
|---|---|---|---:|---|---|
| headline ($1k/$10/tx2) | 215/420=51.19% | 203/420=48.33% | **+2.86** | [−3.89, +9.57] | +12.0/0.0/0.0 |
| reserve ≥$500 | 237/420=56.43% | 234/420=55.71% | +0.71 | [−5.97, +7.39] | +12.0/0.0/−4.09 |
| reserve ≥$2,000 | 103/420=24.52% | 62/420=14.76% | **+9.76** | [+4.40, +15.07] | +20.0/+7.0/+6.36 |
| volume ≥$100 | 155/420=36.90% | 155/420=36.90% | **0.00** | [−6.50, +6.50] | +16.0/−4.0/−5.45 |
| volume ≥$500 | 100/420=23.81% | 100/420=23.81% | 0.00 | [−5.75, +5.75] | +13.0/−10.0/−1.36 |
| pump.fun-only | 177/347=51.01% | 190/351=54.13% | **−3.12** | [−10.46, +4.27] | +5.92/−8.54/−4.96 |

- Snapshot-level (headline): Δs 12.0/0.0/0.0, mean **+4.0pp**, 95%
  t-interval df=2 **[−13.2, +21.2]pp — does not exclude 20pp**. Pooled
  CI labelled within-slice/descriptive everywhere it appears.
- Copy-ready honest text is in the JSON (`copy_ready_honest_text`) and
  states the sign flip, the $2k definition, and the snapshot-level
  interval next to the pooled CI. Site/README should use it verbatim or
  not headline the pooled number.

## 5. Manifest

`scripts/build_panels_manifest.py` extended (auto-detects fix-3 panels;
uncollected re-query horizons = pending, null stamps, scheduled
UTC/WIB + command). `data/panels-manifest.json` regenerated: 12 panels
(snapshot1, followup1, replication1/2, newborn-enrol,
newborn-requery-1h collected, newborn-requery-24h/72h pending, agegrid,
migrated-destinations, pooled-sensitivity, followup2-pending), `liveness:
static_snapshots_not_live`. All file sha256 in manifest verified by
verify_fix3.

## Files added/changed

- Scripts: `fix3_common.py`, `newborn_enrol.py`, `newborn_requery.py`,
  `agegrid_collect.py`, `migrated_destinations.py`,
  `pooled_sensitivity.py`, `verify_fix3.py`; edited
  `build_panels_manifest.py` (additive panels).
- Data: `newborn-enrol-20261212T062941Z.json`,
  `newborn-requery-1h-20261212T072943Z.json`, `agegrid-20261212T063044Z.json`,
  `migrated-destinations-20261212T063151Z.json`, `pooled-sensitivity.json`,
  `panels-manifest.json` (regenerated) + raw twins under `data/raw/`.
- Docs: `skill-reviews/fix3-precommit.md`, this report.
