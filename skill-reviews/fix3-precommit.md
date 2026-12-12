# Hour Zero fix round 3 — pre-commitment (written BEFORE enrolment / any +1h data)

Written 2026-12-12 ~06:31 UTC, before the newborn cohort is enrolled and
before any re-query, age-grid, migrated-destination, or sensitivity result
in this round is seen. Probe calls already made (2): new_pools page 1
(20 pools spanning 48s of births ⇒ indexed birth rate ≈25/min) and
megafilter pool_created_hour_min=0.25/max=0.5 page 1 (ages ≈15.9–16.9min
⇒ fractional hour windows are honoured). No outcome data inspected.

## Design choices locked here

- **Newborn cohort:** youngest 500 deduped Solana pools (megafilter
  0–1h, sort pool_created_at_desc, dedupe by address keep-last) with
  pool_created_at ≤ enrolment fetch start T0. At ≈25 indexed births/min,
  500 pools span ≈20min of births, so max age at enrolment will exceed
  15min; the 500-pool floor (denominator) is chosen over a strict 15min
  cap (which would yield ≈375). Actual age min/median/max will be
  reported; no "≤15min" claim will be made unless true.
- **Re-queries:** same 500 addresses at T0+1h, T0+24h, T0+72h
  (single-pool endpoint). Primary endpoint at each horizon:
  Active-Alive count / 500 enrolled (not-found stays in denominator,
  found=false, never dropped), Wilson 95% CI. Secondary: % of found,
  transitions vs enrolment, graduated/migrated counts, and — if a
  migrated destination address is exposed — destination Active-Alive
  queried in the same run, reported separately, never merged into the
  primary endpoint.
- **Age-grid:** narrow megafilter windows [t, t+w] for t =
  0.25/0.5/1/2/4/8/16/24h, target n≈120/slice, actual median age
  reported per slice. Cross-sectional slices, NOT a longitudinal curve;
  overlap with the newborn cohort disclosed by address count.
- **Migrated destinations:** the 22 followup-1 graduated pools'
  destination addresses (already in shipped data) queried once each;
  destination Active-Alive reported as k/22 with counts (n<30 ⇒ no %
  headline; Wilson CI shown only with suppression note, or counts only).
- **Sensitivity:** pooled Δ1h (= p(0–1h slice) − p(1–6h slice), pooled
  over the 3 snapshots) under reserve ≥$500/$1,000/$2,000, volume
  ≥$10/$100/$500, pump.fun-only; plus snapshot-level interval from the
  3 per-snapshot Δ values (t, df=2). Pooled-binomial CI labelled
  within-slice/descriptive.

## Interpretation locked before seeing results

### +1h re-query (pools then ≈60–80min old)
- If Active-Alive % at +1h is within ~±5pp of enrolment %: the first
  hour shows no cliff longitudinally either — strengthens the replicated
  cross-sectional null with a real transition denominator. Wording:
  "of 500 newborn pools, X% cleared the bar at enrolment (median age
  ~10min) and Y% at +1h; no first-hour cliff in the same pools."
- If it falls by ≥10pp: a real first-hour decline exists longitudinally
  that birth-slice contrasts masked (calendar/venue confounding);
  headline must be revised to say so, with the transition counts
  (was-active→inactive vs was-inactive→active) as the mechanism.
- If it rises by ≥5pp: pools need time to accumulate trailing-24h
  volume/tx (exposure-window artefact at enrolment, where volume_h24 is
  minutes of lifetime); enrolment % is then a lower bound, and the
  +1h-vs-enrolment contrast must not be read as "survival improving."
  This outcome is plausible a priori and will be reported as such, not
  spun.
- Not-found >2% at +1h would itself be a finding (index churn) and
  widens honest bounds: report best/worst case treating not-found as
  all-active / all-inactive.

### +24h / +72h
- Expectation from followup-1 (4/489 at ~65h, mixed ages): near-zero by
  +72h. If +24h is already <5%, decay is a first-day phenomenon; if
  +24h is ≥15% but +72h <5%, decay is a days-2–3 phenomenon. Either is
  reported as measured; no half-life will be fitted to 4 timepoints
  (enrol/+1/+24/+72) — at most "between X and Y hours the share fell
  below Z%."
- Graduated/migrated by +72h: if destinations are Active-Alive while
  birth pools are not, "pool inactivity ≠ token death" becomes a
  measured count (k graduated-and-active-anywhere), reported alongside,
  never inside, the primary endpoint.

### Age-grid
- A monotone-ish decline across slice ages supports a decay-curve
  reading; a flat 0.25–8h then drop supports "no early cliff, later
  decay"; non-monotone jumps between adjacent slices are calendar/
  birth-cohort noise until proven otherwise (single snapshot), and will
  be labelled that way. Slice CIs are within-slice only.

### Migrated destinations (22)
- If ≥half the destinations are Active-Alive now: graduation is a real
  success path the birth-pool endpoint scores as death; followup-1's
  4/489 must be quoted with "+k of 22 graduated destinations active."
- If ~0 destinations are active: graduation did not rescue these
  tokens either (at this horizon); the caveat shrinks but stays.
- Either way n=22: counts, no % headline.

### Sensitivity
- Whatever the signs: if any alternative definition flips Δ1h sign or
  exceeds ±10pp, that is disclosed in the copy-ready text, not buried.
  "No ≥20pp cliff" is claimed only if every definition's CI excludes
  +20pp under pooled-binomial assumptions, with the snapshot-level
  interval shown next to it.
