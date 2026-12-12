# Hour Zero — Strict Re-Score 5, Methodology/Data Critic (12 Dec 2026)

Evaluation only. Nothing changed, nothing submitted. Deadline 15 Dec 2026
23:59 UTC. Scope: fix5 pumpswap disclosure (rescore4 defects 3–4) plus
anything methodology-relevant in fix5 (CSVs, playbook). Viz/share gains
are other critics' dimensions and earn **zero** here. All pumpswap
numbers below recomputed by me from per-pool rows in the four newborn
files (enrolment + +1h, both windows), deriving Active-Alive from
reserve/volume/tx numerics (stored `active_alive` ignored, then checked:
**0 mismatches**, all four files; address sets enrolment = re-query in
both windows). `verify_fix5.py` re-run by me: **ALL OK**.
`data/latest.json` sha `59aeac03…` unchanged; venue-split and manifest
mirrors in `site/data/` byte-identical to `data/`.

## Score: 8.4/10 — PASS (up from 8.3; +24h/+72h still owed)

| Dimension | Score | Basis |
|---|---:|---|
| Integrity / honesty / reproducibility | **9.2/10** | Defects 3–4 closed in full on primary surfaces; residual alt-text/lead omissions cap it here |
| Data strength / design | **7.6/10** | Unchanged — fix5 added no data; still one morning, decay beyond 1h unmeasured |
| **Overall methodology** | **8.4/10** | Mean of the split, as in rounds 3–4 |

Arithmetic against my round-4 pricing, no inflation: round 4 said
defects 3–4 (the "minority venues" generalisation, the unnamed pumpswap
mechanism, and the unqualified meta/OG lead-ins) were exactly why
integrity was 9.0 and not 9.2. All three landed, so integrity takes the
priced +0.2 and no more. Strength does not move for copy, CSVs, share
PNGs, or a playbook — crediting any of those here would be the
double-counting round 4 warned against. (9.2 + 7.6)/2 = 8.4. Anyone
scoring 8.5 today is crediting the +24h/+72h runs before they exist.

## Pumpswap recomputation (all confirmed exactly)

- **Pooled:** pumpswap 48→19/77 = **−37.66pp**, discordant 29/0;
  non-pump 64→30/162 = −20.99pp, discordant 37/3; **non-pump
  ex-pumpswap 16→11/85 = −5.88pp**, discordant 8/3 (W1 11→8/36
  −8.33pp, W2 5→3/49 −4.08pp); pump.fun 425→425/838 = +0.00pp,
  discordant 8/8. Pumpswap supplies **29 of 37** non-pump
  down-transitions. Every fix5 figure matches my recount to the pool.
- **Mechanism:** pumpswap median reserve **$11,297 pooled at enrolment**
  ($10,864 W1, $12,495 W2; pump.fun median $1,285) → **$0.01 at +1h**
  ($3.28 W1, $0.01 W2 — fix5's "$0.01" is the pooled median, correct).
  All 29 down-transition pools lost the ≥$1,000 reserve bar, **21 fell
  below $1**, down-pool median reserve $21,185 → $0.01, and all 29
  still passed volume ≥$10 and tx ≥2 at +1h. No missing fields among
  the 77 at either timepoint — this is not a fields-missing artefact.
- **Ascertainment:** **0/29** down-transitions and **0/77** pumpswap
  pools overall were graduation-flagged or carried a migrated
  destination at +1h, so no destination was queried and
  active-anywhere is unknown precisely where the drop is. Fix5 names
  this correctly as a birth-address reserve collapse, not demonstrated
  liquidity death, in the page venue paragraph, README, meta/OG/Twitter
  descriptions, `copy_ready_text`, and the x-thread draft.
- **Heterogeneity inside ex-pumpswap (my addition, not in copy):** the
  −5.88pp is itself an average over unlike venues — meteora-damm-v2
  9→3/49 (−12.24pp, discordant 6/0), meteora-dbc 1→0/21, bags-fm 1→0/3,
  while orca rose 0→2/2 and raydium-launchlab 4→5/6. "Ex-pumpswap fell
  only −5.88pp" is accurate pooled but should not be read as "other
  venues are flat"; meteora-damm-v2 alone is a double-digit decline on
  n=49. Counts-first copy mostly protects against that reading.
- **Disclosure audit (grep):** no unqualified "minority venue(s) cliff"
  remains in page/README/app.js/x-thread — the phrase survives only
  negated ("pumpswap-driven, not a minority-venue cliff"). Meta, OG and
  Twitter descriptions now lead "No first-hour cliff on pump.fun" and
  carry "pumpswap-driven; ex-pumpswap −5.88pp" in the same string.
  Generator emits `non_pump_ex_pumpswap` + `pumpswap_mechanism` per
  window and pooled, so the disclosure is reproducible from shipped
  code, not hand-typed — that is what earns the full priced increment.
- **CSVs/playbook:** `export_csvs.py` regenerates from shipped rows
  (verify_fix5 row counts OK); the scheduled-runs playbook pre-writes
  both outcome wordings and flags the venue-split script's +1h-only
  limitation. Good reproducibility hygiene; already inside the 9.2,
  not a separate increment.

## Remaining methodology defects (ranked)

1. **Two windows, one morning (unchanged).** Enrolments 2.06h apart on
   12 Dec; pooled CI is within-window only, calendar/day variance
   unestimated (n=1 day), effective n < 1000. Caveated everywhere; a
   caveat is not a fix. Only a third window on a different day (13/14
   Dec, not scheduled) attacks this.
2. **Decay beyond 1h still unmeasured for any clean cohort
   (unchanged).** The middle between 1h and ~65h is interpolated. This
   remains the largest design gap and is exactly what the owed
   +24h/+72h runs address.
3. **Pumpswap mechanism named, not resolved (narrowed from defect 4).**
   Copy now states the reserve-collapse pattern and the ascertainment
   gap honestly. What remains unknown is substantive, not presentational:
   whether the 29 pools' liquidity died, moved to an unflagged
   destination, or was never comparable to pump.fun newborns (median
   enrolment reserve ~9× pump.fun's). No scheduled run answers this
   unless +24h/+72h reporting keeps the venue split and re-checks
   graduation flags for the pumpswap stratum specifically — the
   playbook does flag this; hold it to that.
4. **Residual unqualified surfaces (new, minor).** README lead (line 3)
   still says "Off pump.fun the same pools fell −21pp pooled" without
   "pumpswap-driven" in that sentence (detail at line 36 is complete);
   `og:image:alt` / `twitter:image:alt` say "non-pump down 21pp" with
   no pumpswap qualifier; the Snapshot-1 sensitivity panel still ends
   "Under every bar we tried, no first-hour cliff appears" (scoped to
   Snapshot 1 in the same paragraph, but adjacent to the venue finding
   it invites the stronger reading — round-4 defect 6). None of these
   misstates a number; together they are why integrity is 9.2, not
   9.3. One clause each fixes them; zero calls.
5. **Enrolment is not birth (unchanged).** Median ages 9.2/11.3 min at
   enrolment; "first hour" = hour after enrolment; indexing lag
   unmeasured. Disclosed; still a bound on the claim.
6. **Definition-dependence is substantive (unchanged).** Pooled paired
   −5.50pp at reserve ≥$2,000; pump.fun itself −1.91pp at that bar.
   "No ≥20pp cliff" survives every definition; "nothing happens" does
   not. The df=2 snapshot t-interval remains a disclosure device.
7. **Provenance asserted, not externally evidenced (unchanged).**
   Pre-commitment mtime precedes T0 locally; git commit postdates the
   +1h result. Nothing suggests backdating; the repo alone cannot
   exclude it.
8. **Migrated-destination horizons don't line up (unchanged).** 1/22 at
   ~3.5d vs 5/14 and 3/21 at ~1h; counts only, correctly never merged.
9. **Generality ceiling unchanged.** Solana-only, pump.fun-dominated
   (838/1000), CoinGecko-indexed denominator, one week in December,
   static snapshots. The venue-qualified headline is honest and makes
   the generality bound tighter, not looser.

Closed since round 4: defect 3 ("minority venues" → pumpswap-driven,
ex-pumpswap −5.88pp printed everywhere primary), defect 4's copy half
(reserve-collapse pattern + 0/29 graduation ascertainment named;
mechanism itself remains open as defect 3 above).

## What the scheduled runs would and would not add

- **+24h, both windows (13 Dec 06:29:41Z / 08:36:00Z):** most valuable
  pending data — first clean-cohort decay point beyond 1h, in two
  windows, venue split at a horizon where migration is material.
  Worth ~+0.1 overall if landed cleanly (strength 7.6→~7.8) with
  manifest/verify/mirror and the pumpswap stratum reported separately.
- **+72h, both windows (15 Dec 06:29:41Z / 08:36:00Z):** completes two
  4-timepoint panels; no half-life from 4 points. Worth ~+0.05–0.1,
  contingent on integration being byte-checked well before the
  playbook's 15 Dec 18:00 UTC submit-freeze. A rushed or unverified
  +72h integration is worth less than shipping the verified 8.4.
- **Followup2, original 489 (~14 Dec):** third timepoint at ~5.7–12.7d
  ages, freshness at judging; floor effect caps information. Worth
  ~+0.05 at most.
- **Optional third window, different day (13/14 Dec):** the only move
  against defect 1; converts "two windows one morning" into a
  day-replication of the headline contrast. Worth ~+0.1 and, more
  importantly, de-risks the pooled-CI caveat. Do not let it jeopardise
  the owed runs.
- **None of these fixes:** enrolment≠birth (5), definition-dependence
  (6), provenance (7), generality (9), or the pumpswap mechanism
  question (3) unless destination ascertainment for that stratum is
  explicitly added. Defect 4's clauses cost zero calls — do them now.

## Honest ceiling

All scheduled runs landed cleanly (+24h/+72h both windows, followup2)
with defect 4's clauses fixed: **≈8.5** (strength ~7.8, integrity
9.2). This matches the round-4 ceiling — fix5 spent the disclosure
increment, so the remaining headroom is only the decay middle, and it
is worth one tenth, not two. A third different-day window makes 8.5
secure rather than exceeding it. A true 8.6+ needs multi-day
longitudinal coverage over ≥7 days, venue-stratified enrolment, and
destination ascertainment for the pumpswap stratum — the calendar to
15 Dec does not permit it. Do not inflate to the target; the gap is
named, small, and mostly calendar, not craft.

## Verdict

**PASS — 8.4/10 (integrity 9.2, strength 7.6).** Fix5 did precisely
what round 4 priced: every pumpswap number in the report recomputes
exactly from raw per-pool rows (29/37 down-transitions, median reserve
$11,297→$0.01, 21/29 below $1, 0/29 graduation-flagged, ex-pumpswap
−5.88pp), and the disclosure landed in the generator, page, README,
meta/OG/Twitter, and share draft — converting a judge's discovery into
a stated finding. No new data arrived, so strength correctly does not
move. What remains is one morning, an unmeasured middle between 1h
and ~65h, and a pumpswap cliff whose mechanism is now named but not
resolved. Land +24h/+72h cleanly, add the three residual clauses, and
this is an 8.5 methodology.
