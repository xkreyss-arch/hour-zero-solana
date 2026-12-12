# Hour Zero — methodology robustness pack + strict re-score (13 Dec 2026)

User authorization on record: 13 Dec 02:54 WIB "perbaiki lah…" (process
this repo). Nothing submitted. Deadline 15 Dec 23:59 UTC. Snapshot 1
frozen: `data/latest.json` sha256 `59aeac036e…` before and after.
Additive only; no scheduled newborn run touched (next +24h runs
13 Dec 13:29/15:36 WIB).

## What was added

- `scripts/methodology_robustness.py` (0 API calls, stdlib, seed
  20261213) → `data/methodology-robustness.json`, mirrored
  byte-identical to `site/data/`. Input file hashes recorded in the
  JSON; stored `active_alive` flags ignored, everything recomputed
  from per-pool numeric fields.
- `scripts/verify_methodology.py` — independent recount (does not
  import the generator): all 80 grid entries, DiDs, fragility, Holm,
  cluster counts, input hashes, mirror bytes, frozen sha, copy-surface
  strings; simulations re-run with a different seed (permutation
  exceedances again 0/20,000; bootstrap CI endpoints within 0.12pp).
- `scripts/verify_all.py` — one-command reproducibility: core recounts
  (fix136/2/3/4/5 + methodology + refresh) must all print
  `RESULT: ALL OK`; verify_fix6's 4 documented superseded-era failures
  are printed and labelled, not hidden, and any new failure fails the
  command. (First run caught a real new failure — my own panel's
  −20.99pp mention lacked the pumpswap qualifier within ±160 chars;
  fixed in the panel, not in the checker.)
- Site: "Robustness: other bars, permutation, fragility" panel in
  Method and limits. README: robustness paragraph under Sensitivity +
  `verify_all.py` in the verify block. `data/README.md` file row.
- Headless (CDP, local serve): 1280/390/360 — 0 console errors,
  0 exceptions, 0 horizontal overflow, panel text present.

## Numbers (all recount-verified)

- **80 alive-bar definitions** (reserve $100/$500/$1k/$2k/$5k × volume
  $0/$10/$100/$500 × trades 1/2/5/10), paired newborn enrolment→+1h
  (1,000 pools): pump.fun Δ −2.27…+1.31pp, non-pump −24.69…−19.14pp
  (pumpswap-driven; ex-pumpswap −9.41…−4.71pp), DiD −24.45…−20.09pp.
  65h alive count 3–4/489 at every headline-adjacent bar (reserve
  $500–$2,000, volume $10–$100, trades 1–5); 26/489 only when the
  volume floor is removed entirely.
- **Venue DiD −20.99pp**: within-window label permutation 0/20,000
  exceedances (p<0.0001, exchangeability null — venue not randomised,
  not causal); stratified bootstrap 95% CI −28.26…−14.20pp;
  base-token cluster bootstrap (951 clusters, 80 pools share a token)
  −28.41…−13.98pp. Resampling one morning creates no calendar
  variance — stated on the page.
- **Ex-pumpswap DiD −5.88pp**: permutation p=0.006 but bootstrap CI
  −13.66…+1.30pp includes zero. Page/README explicitly do not claim
  an ex-pumpswap decline. (Cherry-picking the permutation p here
  would have been the easy, wrong move.)
- **Fragility**: 26 of 37 non-pump down-transitions must flip to
  stayed-active before exact McNemar p≥0.05; 17 flips to halve.
- **Multiple comparisons**: Holm over the five pooled McNemar tests
  reported (all/pump.fun/non-pump/pumpswap/ex-pumpswap): non-pump
  7.8e-8, pumpswap 1.9e-8, all 1.6e-5, ex-pumpswap 0.45, pump.fun 1.0.
  Grid = effect sizes, not 80 discoveries; Bonferroni α=0.000625
  noted and still cleared by the permutation result.
- **Post hoc, disclosed everywhere**: pack designed 13 Dec after
  headlines were known; descriptive robustness, not confirmation.

## Strict re-score (methodology slice only; previous 8.45)

| Dimension | Was | Now | Basis |
|---|---:|---:|---|
| Integrity / honesty / reproducibility | 9.3 | **9.4** | +0.1, same increment rescore6 gave the qualifier closure, for: one-command verify with superseded failures shown not hidden, different-seed simulation agreement, post-hoc disclosure, Holm/fragility/cluster accounting, ex-pumpswap CI reported against its own permutation p. Capped by unqualified video narration and asserted-not-evidenced provenance. |
| Data strength / design | 7.6 | **7.6** | Unchanged. No new data arrived; crediting post-hoc analysis here as well would double-count it. Still two windows one morning, decay beyond 1h unmeasured, pumpswap mechanism unresolved, enrolment≠birth. |
| **Overall** | 8.45 | **8.50** | Mean of the split, as rounds 3–6: (9.4+7.6)/2. Exactly 8.5, not 8.6, and not rounded up from below. |

Remaining gap, honestly: this 8.5 rests entirely on inference hygiene
around the same one-morning data. The design defects rescore6 ranked
1–4 are untouched and only the scheduled +24h/+72h runs (and ideally
a different-day window) move strength. If +24h contradicts the venue
contrast, this score falls back below 8.5 and should. A secure 8.5
still needs +24h landed cleanly; 8.6+ still needs multi-day
longitudinal coverage the calendar does not permit.
