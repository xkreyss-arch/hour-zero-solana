# Hour Zero — Strict Re-Score 2, Methodology/Data Critic (12 Dec 2026)

Evaluation only. Nothing changed, nothing submitted. Deadline 15 Dec 2026 23:59 UTC.
All numbers below recomputed by me from the per-pool rows in `data/*.json`
(not copied from reports, collectors, or summary blocks).

## Score: 7.0/10 — FIX (up from 6.5; not 8.5, and not close yet)

| Dimension | Score | Basis |
|---|---:|---|
| Integrity / honesty / reproducibility | **9.0/10** | Arithmetic exact, raw preserved, frozen sha, disclosures where they hurt |
| Data strength / design | **5.5/10** | Precision doubled on an estimand that is still the wrong one |
| **Overall methodology** | **7.0/10** | Weighted toward strength: judges reward what the data can prove |

Round 2 bought real precision and a second 0.0pp replication. It did not buy a
better design. Doubling n inside the same birth-minute slices narrows the CI
around a slice, not around an age effect. That is worth +0.5, not +2.0. Anyone
scoring this 8.5 today is grading effort and honesty, not evidence.

## What I recomputed (all confirmed)

- **Snapshot 1** (`latest.json`, 9 Dec 01:19 UTC, sha `59aeac03…`): 489 pools,
  489 unique, cohorts 100/100/100/100/89, Active-Alive 58/46/69/49/0.
  Δ1h = +12.0pp, Newcombe 95% CI −1.81 to +25.18pp.
- **Followup 1** (fetch 11 Dec 18:15–18:22 UTC, i.e. 64.9–65.0h after
  Snapshot 1): 489/489 found, all HTTP 200, **4/489 = 0.82%** Active-Alive
  (Wilson 0.32–2.08%). By original cohort 2/0/1/1/0. Transitions: of 222
  originally Active-Alive, 3 still are; 1 of 267 originally inactive became
  active. Components: 297/489 still hold ≥$1,000 reserve, only 5 have
  ≥$10 volume, 18 have ≥2 trades. The bar is failed on activity, not liquidity.
- **Replication 1** (11 Dec, 467 pools): Δ1h = 0.0pp (49/100 vs 49/100),
  CI −13.60 to +13.60pp.
- **Replication 2** (12 Dec 05:41 UTC, 1,080 pools, 220/220/200/220/220):
  49.09 / 49.09 / 51.50 / 16.82 / 0.45%. Δ1h = **0.0pp (108/220 vs 108/220)**,
  CI −9.26 to +9.26pp. Zero address overlap with Snapshot 1 or replication 1;
  2,036 distinct pools across the three snapshots.
- **Pooled Δ1h**: 215/420 (51.19%) vs 203/420 (48.33%) = **+2.86pp,
  Newcombe CI −3.89 to +9.57pp**. Includes 0, excludes the 20pp bar — under
  pooled-binomial assumptions (see defect 2).
- **Manifest**: all four collected panels' sha256 match their files; site
  mirrors byte-identical; followup2 is `pending` with null stamps;
  `liveness: static_snapshots_not_live`. No LIVE claim survives in the data layer.
- **Followup2 plumbing**: probe-validated per report; code read directly —
  refuses ambiguous mode, caps probe at 5, refuses overwrite, sha-checks
  `latest.json`, counts attempts, keeps not-found in the denominator.
  Not run; no panel exists. Correctly labelled planned.

Genuinely strong, do not touch: exact arithmetic everywhere I checked,
Wilson/Newcombe intervals, suppression rules, pagination-ceiling disclosure
(6–24h stops at 200, page 11 repeated page 9 — reported, not padded),
birth-slice widths printed per cohort, pooled labelled descriptive,
1/220 oldest slice framed as ≈0 not revival.

## Top remaining methodology defects (ranked)

1. **The estimand is still five birth slices, now measured more precisely.**
   Replication-2 slice widths 7.6/6.9/3.9/6.6/11.6 minutes against bin widths
   of 60/300/1,080/8,640/33,120 minutes: coverage 12.7% / 2.3% / 0.36% /
   0.076% / 0.035%. Median ages ≈4min/1.06h/6.05h/24.06h/7.00d. The headline
   contrast is pools born in one ~8-minute window vs pools born ~1 hour
   earlier on the same morning — confounded by birth cohort, calendar minute,
   and venue mix. Bigger n cannot fix this; only sampling across the bin can.
2. **Pooled CI understates calendar variance; "excludes 20pp" is
   assumption-dependent.** Cohort levels swing far beyond binomial noise:
   the ≈24h slice reads 49.0 / 12.9 / 16.8% across three snapshots
   (between-snapshot SD ≈19.8pp vs binomial SE ≈2.5–5pp). Treating the three
   Δ1h values (12.0/0.0/0.0) as the observations they are: mean +4.0pp,
   snapshot-level 95% t-interval (df=2) **−13.2 to +21.2pp — does not exclude
   20pp**. Replication 2 alone excludes 20pp within-slice; the pooled claim
   additionally assumes a common Δ and pool independence. Pools also cluster:
   42 duplicate base-token rows in replication 2, pump.fun is 80–85% of every
   snapshot, and same-minute births share market conditions. Effective n <
   nominal n; Wilson/Newcombe intervals are within-slice only and should say so
   wherever the pooled number is headlined.
3. **Sensitivity is shown for Snapshot 1 only, and the pooled picture is less
   comfortable.** Recomputed by me, pooled Δ1h under alternative definitions:
   reserve ≥$500 → +0.71pp; reserve ≥$2,000 → **+9.76pp**; volume ≥$100 →
   0.00pp; volume ≥$500 → 0.00pp; **pump.fun-only → −3.12pp (sign flip)**.
   "No cliff ≥20pp" survives all of these — that claim is robust. But the
   point estimate's sign and size are definition- and venue-dependent, and the
   site/README sensitivity panel (Snapshot 1, volume floors) does not show it.
   Venue composition changes with age (graduation/migration), so venue is a
   confounder, not just a subset.
4. **Longitudinal arm is one mixed-age cohort at one short horizon.**
   The 489 pools were already ≈2min–7d old at enrolment (left truncation,
   five different starting ages), re-checked once at +65h (ages 2.7–9.7d).
   That yields a defensible "4/489 still clear the bar" and nothing like a
   survival curve, hazard, or half-life: two timepoints, interval censoring
   (death/revival between checks invisible), and the outcome is trailing-24h
   activity, not a survival event. Exposure windows also differ by cohort —
   a 2-minute pool's "volume_h24" is its lifetime; a 7-day pool's is day 7.
5. **Graduated pools are counted dead.** At followup, 22 pools had
   `launchpad_completed=true` with a migrated destination; **0 of 22** were
   Active-Alive on the original address, and the destination pools were never
   queried. Success that migrates is scored as inactivity. The text says
   "pool status, not token survival," which saves integrity, but the design
   still cannot distinguish death from graduation — arguably the most
   interesting outcome in the data. Followup2 plumbing counts graduated/
   migrated but still does not query destinations.
6. **"Pre-registered" is asserted, not evidenced.** The 20pp bar is consistent
   with an n=100 detection limit (80%-power MDE at n=100/group ≈19.8pp) and
   appears in the original spec's scenario logic, but no timestamped,
   pre-data artefact is shipped. A strict judge can read it as a post-hoc bar
   set above the observed 12pp. Either ship the provenance or soften to
   "detection bar." (Note the pooled CI also sits inside ±10pp, upper bound
   +9.57 — an equivalence-style claim is available but fragile; see defect 2.)
7. **Minor provenance/code defects.** Cohort summary `min/max_pool_created_at`
   fields include spill/raw pools, not just kept pools (e.g. replication-2
   oldest cohort summary max is after snapshot start); Snapshot 1 has no
   per-pool `cohort_id` (assignment is by row order — followup2 depends on
   it); two Snapshot-1 pools aged 59m59s sit in the 1–6h cohort by query
   window (exact-age Δ1h = 13.9pp, disclosed in an earlier review, not on the
   page); followup2's `fnum()` silently converts missing reserve/volume/tx
   to 0.0, so a schema change would be counted as inactivity, and its probe
   schema check can therefore never fail on those fields; followup2 has no
   checkpoint/resume — a network failure at pool 400 loses the run; no
   transition summary vs followup 1 is computed.
8. **Denominator is "pools CoinGecko still indexes," pump.fun-dominated,
   Solana-only, three calendar moments.** Followup found 489/489, so index
   retention is high for this sample, but cross-sectional old slices are
   conditioned on still being indexed and on being born in that slice.
   Generalisation beyond pump.fun-style launches in this week is unsupported.
   Freshness: replication 2 was <1h old at this re-score, but will be
   ~3.6 days old at deadline without the 14 Dec run; the track asks for a
   live dashboard and this is, honestly labelled, static snapshots.

## What the 14 Dec re-check would and would not fix

**Would fix:** horizon (pools ≈5.7–12.7 days old; ~5 days after Snapshot 1
instead of 65h), a third longitudinal timepoint with real transitions,
freshness at judging, and the "short horizon" half of the previous FIX.
Expected cost 489 calls, ~7 min; plumbing is ready and guarded.

**Would not fix:** the birth-slice estimand (same 489 pools), mixed starting
ages, migrated-destination blindness (unless destinations are added — see
below), threshold/venue sensitivity, calendar confounding (one cohort, one
week), or statistical power at the floor: already 4/489 at 65h, so the
14 Dec count will almost certainly be 0–4, CI overlapping followup 1, and no
decay rate will be estimable from it. It converts "almost all inactive at
65h" into "almost all inactive at ~6–13 days" — worth having, worth maybe
+0.3 methodology points, not a transformation. Pre-write the interpretation
(primary endpoint, wording for 0/1/2+ survivors) before running it, or the
result will be narrated post hoc.

## Cheapest point gains before 15 Dec 23:59 UTC (ranked by points per hour)

1. **Enrol a newborn cohort NOW and follow the same pools through the first
   hour** (est. +0.8–1.2 pts; the only fix that measures the headline
   question directly). Take ~500–1,000 pools aged <10 min today (12 Dec),
   re-query the same addresses at +1h, +24h, +72h (72h lands 15 Dec,
   before deadline). ~1,500–3,000 calls against a 500,000 allowance.
   Two enrolment windows ~12h apart if time permits, to break single-minute
   confounding. This replaces the cross-sectional minute-2-vs-minute-62
   contrast with an actual first-hour transition rate with a real denominator.
2. **Age-grid snapshot across the bins** (est. +0.5–0.8 pts; ~60–120 calls).
   Narrow `pool_created_hour` windows at ≈0.25/0.5/1/2/4/8/16/24/48/96/168/
   336h, n≈100–200 each, additive panel. Converts five edge slices into a
   decay curve and directly answers "where does activity actually fall."
   This was the pre-submit fallback; replication 2 chose precision over
   coverage — coverage is still available cheap.
3. **Run followup2 on 14 Dec as planned, plus query migrated destinations**
   (est. +0.3–0.4 pts; 489 + ~22–50 calls). Add destination-pool queries and
   a graduated-and-active-anywhere count; fix `fnum` missing→None and add
   checkpointing before the run; commit the interpretation text first.
4. **Pooled sensitivity + snapshot-level inference panel** (est. +0.2–0.3 pts;
   0 calls, existing data). Show pooled Δ1h under reserve $500/$1,000/$2,000,
   volume $10/$100/$500, pump.fun-only (−3.12pp sign flip included), and
   label the pooled CI as within-slice binomial alongside the three
   per-snapshot Δ values as primary. Converts defect 2/3 from a judge's
   discovery into the team's own disclosure.
5. **Fresh replication on 15 Dec** (est. +0.1–0.2 pts; 60 calls) so the
   newest panel is hours, not days, old at judging; refresh manifest stamps.
6. **Provenance tidy** (est. +0.1 pt; copy only): ship or soften
   "pre-registered," clarify summary min/max fields, note exact-age Δ1h.

**Path to 8.5, honestly:** items 1+2+3+4 landed and verified get methodology
to roughly 8.0–8.3. A true 8.5 needs a multi-window longitudinal panel over
≥7 days, which the calendar no longer permits before 15 Dec. Do not inflate
to the target; close the gap with design, or report the gap.

## Verdict

**FIX — 7.0/10 (integrity 9.0, strength 5.5).** Submittable after the 14 Dec
re-check; competitive only if at least one of items 1–2 above is added.
Round 2 proved the team can replicate a null precisely. It has not yet
proved the null is about pool age rather than birth minute — and that, not
n, is what a strict methodology judge will grade.
