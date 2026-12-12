# Hour Zero — Strict Re-Score 3, Methodology/Data Critic (12 Dec 2026)

Evaluation only. Nothing changed, nothing submitted. Deadline 15 Dec 2026 23:59 UTC.
All numbers below recomputed by me from per-pool rows in `data/*.json`
(stored `active_alive` ignored, then checked against my recomputation:
0 mismatches in newborn enrolment, +1h, age grid, migrated destinations).
Manifest sha256 verified for all 9 collected panels; `latest.json` sha
`59aeac03…` unchanged.

## Score: 8.0/10 — PASS (up from 7.0; scheduled runs still owed)

| Dimension | Score | Basis |
|---|---:|---|
| Integrity / honesty / reproducibility | **8.8/10** | Disclosure now includes the numbers that hurt; one material split undisclosed (defect 2) |
| Data strength / design | **7.2/10** | Headline question finally measured longitudinally; still one birth window, decay beyond 1h unmeasured for the clean cohort |
| **Overall methodology** | **8.0/10** | Round 3 bought design, not just precision — that is worth +1.0, not +1.5 |

In round 2 I priced items 1+2+3+4 (newborn cohort, age grid, followup2 +
destinations, pooled sensitivity) at 8.0–8.3 combined. Items 1, 2, 4 landed
in full and item 3 half-landed (destinations queried; followup2 not run).
8.0 is that arithmetic with the discounts below. Anyone scoring 8.5 today
is crediting the +24h/+72h/followup2 runs before they exist.

## What I recomputed (all confirmed)

- **Newborn enrolment** (T0 12 Dec 06:29:41Z): 500 unique pools, births
  06:09:21–06:29:29Z, age at T0 min 0.2 / median 9.2 / max 20.3 min
  (107/500 older than 15 min — no ≤15-min claim is made, correctly).
  **238/500 = 47.6%** Active-Alive, Wilson [43.26, 51.98]. Components
  reserve ≥$1k 277, volume ≥$10 444, tx ≥2 468. pump-fun 426/500 (85%).
- **Newborn +1h** (fetch 07:29:43–07:36:13Z): 500/500 found, same 500
  addresses, **225/500 = 45.0%** [40.69, 49.38]. Paired change
  **−2.6pp, Wald paired 95% CI [−4.47, −0.73]** (my SE 0.95pp);
  transitions 220 stayed / 18 active→inactive / 5 inactive→active /
  257 stayed inactive; McNemar exact p = 0.011. Median elapsed 1.05h,
  median age at re-query 1.21h (range 1.00–1.45h). Inside the
  pre-committed ±5pp band; nowhere near 20pp. This is the first direct
  first-hour transition rate in the project and it is real.
- **Paired sensitivity (my recomputation, not on the page):** reserve
  ≥$500 → −3.0pp (271→256); reserve ≥$2,000 → **−5.2pp (92→66,
  discordant 28/2)**; volume ≥$100 → −2.8pp; volume ≥$500 → −2.2pp.
  Sign is stable across thresholds longitudinally — stronger than the
  cross-sectional picture. Exposure asymmetry runs in the null's favour
  and the decline survives it: volume/tx pass counts rose (444→451,
  468→476) as pools accumulated trailing activity, while reserve ≥$1k
  fell 277→256. The −2.6pp is a reserve-decay story, not an activity one.
- **Age grid** (8 slices × n=120, 960 unique): 40.0 / 42.5 / 43.3 / 42.5 /
  46.7 / 46.7 / 50.8 / 36.7% at median ages 0.31 / 0.56 / 1.04 / 2.04 /
  4.03 / 8.03 / 16.04 / 24.04h — all as reported, Wilson CIs exact.
  Overlap with newborn enrolment 110/120 in the 0.25h slice, 0 elsewhere,
  disclosed. The 16h→24h step is −14.2pp, unpaired Newcombe CI for the
  difference [+1.6, +26.1]pp — nominally excludes 0, still one calendar
  moment's birth cohorts.
- **Migrated destinations:** followup-1's 22 graduated pools → 22/22
  destinations found, **1/22 Active-Alive**, median reserve $0.64, median
  volume $0, median destination age 3.47d, 1 fields-missing counted
  not-active and flagged. Newborn +1h: 14/500 graduated, 0/14 active on
  birth address, **5/14 destinations Active-Alive**, active-anywhere
  230/500 = 46.0% kept out of the primary endpoint. Both exact.
- **Pooled sensitivity + snapshot inference:** all six definitions
  recomputed exactly (headline +2.86 [−3.89, +9.57]; reserve ≥$500 +0.71;
  reserve ≥$2,000 **+9.76 [+4.40, +15.07]**; volume ≥$100 0.00;
  volume ≥$500 0.00; pump.fun-only **−3.12** sign flip). Snapshot-level:
  Δs 12.0/0.0/0.0, mean +4.0pp, t-interval df=2 **[−13.2, +21.2]pp, does
  not exclude 20pp** — and this caveat now appears in the hero, forest
  source line, meta/OG/Twitter descriptions, methodology, and README
  (grep-verified; remaining "excludes 20pp" strings are qualified).
  Round-2 defects 2 and 3 are closed as disclosure defects; the
  underlying definition-dependence remains a finding, correctly owned.

Genuinely strong, do not touch: pre-commitment written before enrolment
(local mtime 06:29:20Z, 21s before T0 — see defect 8 on provenance),
interpretation bands honoured including the inconvenient ones, paired CI
from discordant pairs, destinations queried in-run and kept secondary,
pending panels with null stamps, no LIVE claim.

## Remaining methodology defects (ranked)

1. **One newborn window, one calendar hour.** The longitudinal arm is 500
   pools born in a single 20-minute window on one morning, followed
   through one specific hour. The paired CI [−4.47, −0.73] is a
   within-window interval: 20 duplicate base-token rows, same-minute
   births, and a common market hour mean effective n < 500 and calendar
   variance is still n=1 window. Round 2 asked for two enrolment windows
   ~12h apart "if time permits" — it did not happen. The cross-sectional
   snapshot t-interval does not cover this arm.
2. **Venue heterogeneity in the paired decline is undisclosed — and it is
   the whole decline.** My split by enrolment dex: pump-fun (n=426)
   203→204, **+0.23pp**, discordant 3/4; non-pump (n=74) 35→21,
   **−18.9pp**, discordant 15/1; pumpswap alone (n=38) 24→13, **−29.0pp**,
   discordant 11/0. The headline "no first-hour cliff in the same pools"
   is true pooled and for the dominant venue, but a strict judge
   recomputing rows will find a cliff-sized drop in the minority venues
   that the page never mentions. This mirrors the pooled pump.fun-only
   sign flip: venue is a confounder/effect-modifier throughout, not a
   subset. Disclose the split (counts, small-n caution) before submit;
   it costs nothing and converts a discovery into a finding. This is
   why integrity is 8.8, not 9.0+.
3. **Enrolment is not birth.** Median age 9.2 min, max 20.3; +1h median
   age 72 min. The measured contrast is ≈9min → ≈72min in pools that
   survived indexing and their first minutes. Left truncation is much
   milder than the 489-pool arm, but "first hour" strictly means
   "the hour after enrolment," and the denominator is "500 youngest
   CoinGecko-indexed pools," not all births in the window (indexing lag
   unmeasured).
4. **Age grid is eight narrower birth slices, not a curve.** Each slice
   clusters at its window's young edge (age ranges only ~3–6 minutes
   wide, e.g. 24h slice = 24.01–24.08h), n=120 gives ±~9pp Wilson
   half-widths (flatness could hide ~10pp steps), it stops at 24h (no
   48/96/168/336h), has gaps (1.5–2, 3–4, 6–8, 12–16h), is a single
   calendar moment, and its first slice is 92% the newborn cohort.
   Labelled cross-sectional with overlap disclosed — honest, but the
   decay-shape question beyond 24h is still answered only by the
   mixed-age 489 at 65h.
5. **Decay beyond 1h is still unmeasured for any clean cohort.** The
   4/489 at +65h arm remains mixed starting ages (≈2min–7d), two
   timepoints, interval-censored, trailing-24h outcome. Until +24h/+72h
   land, the project proves "flat first hour, ~zero by ~3–10 days" with
   the entire middle — where the action presumably is — interpolated.
6. **Migrated-destination horizons don't line up.** 1/22 was queried
   ~12h after followup-1 (destination median age 3.47d), so it is not a
   same-time correction to 4/489; newborn 5/14 at ~1h vs 1/22 at ~3.5d
   is a horizon effect, not a contradiction, and must not be merged.
   n=22/14: counts only, correctly handled.
7. **Definition-dependence is substantive, not cosmetic.** At reserve
   ≥$2,000 the pooled cross-sectional Δ is +9.76pp with CI excluding 0
   and the newborn paired change is −5.2pp (discordant 28/2): under a
   stricter liquidity bar there *is* early decline. "No ≥20pp cliff"
   survives every definition; "nothing happens in hour one" does not,
   and copy should keep that distinction sharp. The df=2 t-interval
   itself rests on 3 observations and normality — it is a disclosure
   device, not a precise interval.
8. **Provenance still asserted, not externally evidenced.** "Pre-registered
   20pp bar" remains on the page with no timestamped pre-data artefact.
   The fix-3 pre-commitment's local mtime (06:29:20Z) does precede
   enrolment, but it was committed to git only at 08:18Z, after the +1h
   result — from the repo alone a judge cannot verify it predates the
   data. (Its text also says "written ~06:31 UTC," after T0; the mtime
   says otherwise. Sloppy in the conservative direction, still sloppy.)
9. **followup2 code defects from round 2 are unfixed.** `fnum()` still
   silently converts missing reserve/volume/tx to 0.0 (schema change =
   counted inactivity, probe check can never fail on those fields), and
   there is still no checkpoint/resume. Fix before the 14 Dec run, not
   after. Collector env-key fallback also still absent (flagged in
   README, to the team's credit).
10. **Generality ceiling unchanged.** Solana-only, pump.fun-dominated
    (85% of newborn), CoinGecko-indexed denominator, one week in
    December, static snapshots against a live-dashboard ask. Nothing in
    round 3 moves this, and nothing before 15 Dec can move it much.

## What the scheduled runs would and would not add

- **+24h newborn (13 Dec 06:29:41Z):** the single most valuable pending
  run. First clean-cohort decay point beyond 1h; distinguishes
  "first-day collapse" from "days-2–3 collapse" per the pre-commitment;
  transitions and graduated-anywhere at a horizon where migration is
  material. Worth ~+0.2 if landed with venue split disclosed.
- **Followup2, original 489 (~14 Dec):** third timepoint, ages
  ≈5.7–12.7d, freshness at judging. Floor effect caps its information:
  expect 0–4 survivors, CI overlapping followup-1, no decay rate
  estimable. Worth ~+0.1, mostly horizon/freshness. Fix defect 9 first;
  add destination queries in-run as the newborn script already does.
- **+72h newborn (15 Dec 06:29:41Z, 17.5h before deadline):** completes
  the 4-timepoint same-cohort panel (enrol/+1/+24/+72h) and brackets
  when the share fell below any stated threshold. No half-life from 4
  points — pre-committed, hold that line under deadline pressure.
  Worth ~+0.1–0.2. The 17.5h margin must absorb manifest/verify/mirror/
  page/README/redeploy; pre-write the table row and wording for
  near-zero vs non-trivial outcomes now.
- **None of the three fixes:** single-window calendar confounding
  (defect 1), venue heterogeneity unless disclosed (2), age-grid >24h
  gap (4), provenance (8), or generality (10).

**Cheapest remaining gains before deadline:** (a) disclose the venue
split + paired threshold sensitivity — 0 calls, ~+0.1 integrity;
(b) enrol a **second newborn window today** (12 Dec) and re-query at
+1h/+24h/+72h — a second window enrolled by ~15 Dec 00:00Z still gets
+72h in before deadline if enrolled today, and even +1h/+24h alone
breaks the n=1-window objection for the headline claim (~+0.2–0.3, the
only remaining design upgrade); (c) extend age grid to 48/96/168h
(~360 calls, ~+0.1); (d) fix followup2 `fnum`/checkpointing pre-run.

## Honest ceiling

All three scheduled runs landed cleanly + venue disclosure: **≈8.3**.
Add a second newborn window with +24h (ideally +72h): **≈8.4–8.5**.
A true 8.5+ needs multi-window longitudinal coverage over ≥7 days and
venue-stratified denominators — the calendar to 15 Dec permits the
second window but not the week. Do not inflate to the target; the gap
is now small, named, and mostly calendar, not craft.

## Verdict

**PASS — 8.0/10 (integrity 8.8, strength 7.2).** Submittable today and
competitive on methodology; materially stronger after the 13/14/15 Dec
runs, which should be treated as owed, not optional. Round 3 did the
thing round 2 demanded: it measured the headline question in the same
pools instead of refining birth slices, and disclosed the intervals
that hurt. What remains is one window, one undisclosed venue split, and
an unmeasured middle — close those, in that order of cost.
