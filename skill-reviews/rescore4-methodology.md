# Hour Zero — Strict Re-Score 4, Methodology/Data Critic (12 Dec 2026)

Evaluation only. Nothing changed, nothing submitted. Deadline 15 Dec 2026 23:59 UTC.
All numbers below recomputed by me from per-pool rows in `data/*.json`,
deriving Active-Alive from reserve/volume/tx numerics (stored
`active_alive` ignored, then checked: **0 mismatches** in both enrolments,
both +1h re-queries, and all migrated destinations). Manifest sha256
verified for all 12 collected panels (5 pending, null stamps);
`latest.json` sha `59aeac03…` unchanged; site mirrors of the four new
panels byte-identical to `data/`.

## Score: 8.3/10 — PASS (up from 8.0; +24h/+72h still owed)

| Dimension | Score | Basis |
|---|---:|---|
| Integrity / honesty / reproducibility | **9.0/10** | Round-3 defect 2 (undisclosed venue split) closed everywhere incl. meta/OG; defect 9 (followup2 `fnum`/checkpoint/env-key) fixed pre-run; caps below |
| Data strength / design | **7.6/10** | Second window replicates the paired contrast and the venue split; still one morning, decay beyond 1h unmeasured for any clean cohort |
| **Overall methodology** | **8.3/10** | Mean of the split, as in round 3 (8.8/7.2 → 8.0) |

Arithmetic against my round-3 pricing, no inflation: venue disclosure
was priced ~+0.1 integrity and landed in full; a second window was
priced +0.2–0.3 as "the only remaining design upgrade" — it landed at
+1h only, ~2.1h after window 1 rather than ~12h apart, so it earns
the low end. Collector portability fixes are real but small. 8.0 + 0.3
= 8.3. Anyone scoring 8.5 today is crediting the +24h/+72h runs before
they exist — exactly the error round 3 warned against.

## What I recomputed (all confirmed)

- **Window 2 enrolment** (T0 12 Dec 08:36:00Z): 500 unique pools, births
  08:18:23–08:35:57Z, age at T0 min/median/max 0.05/11.34/17.62 min,
  **251/500 = 50.2%** Active-Alive, Wilson [45.83, 54.56]. Components
  reserve ≥$1k 295, volume ≥$10 425, tx ≥2 462; fields-missing 1
  (counted not-active, in denominator). pump-fun 412/500 (82.4%).
  **Address overlap with window 1: 0** (base-token overlap also 0).
- **Window 2 +1h** (fetch 09:36:08–09:42:43Z): 500/500 found, same 500
  addresses, **230/500 = 46.0%** [41.68, 50.38]. Paired change
  **−4.20pp, Wald paired 95% CI [−6.42, −1.98]** (my SE 1.13pp);
  transitions 224 stayed / 27 active→inactive / 6 inactive→active /
  243 stayed inactive; McNemar exact p = 0.00032. Median elapsed 1.054h,
  median age at re-query 1.24h. Inside the pre-committed ±5pp band
  (point estimate; CI reaches −6.4), nowhere near 10pp, let alone 20pp.
  Graduated 21/500, 0/21 active on birth address, 3/21 destinations
  Active-Alive, kept secondary. Components: reserve ≥$1k 295→269 while
  volume/tx pass counts rose (425→429, 462→467) — again a reserve-decay
  story against an exposure tailwind, as in window 1.
- **Pooled two-window paired Δ: 489→455/1000 = −3.40pp**, CI
  **[−4.85, −1.95]**, discordant 45/11, McNemar p ≈ 5×10⁻⁶. Per-window
  −2.60 [−4.47, −0.73] and −4.20 [−6.42, −1.98]: same sign, 1.6pp apart,
  so pooling is not masking between-window heterogeneity. The mandatory
  caveat (n=2 windows ~2h apart one morning; pooled CI within-window
  only; effective n < 1000) is present in the page intro, table, and
  README next to the number — grep-verified.
- **Venue split (pooled): pump-fun 425→425/838 = +0.00pp**, discordant
  8/8, CI [−0.94, +0.94]; **non-pump 64→30/162 = −20.99pp**, discordant
  37/3, CI [−27.92, −14.05] (report says −27.93; z-rounding, immaterial),
  McNemar p ≈ 2×10⁻⁸; pumpswap alone 48→19/77 = −37.66pp, discordant
  29/0. Venue difference (non-pump − pump) −20.99pp, 95% CI ≈
  [−28.0, −14.0]pp. Replicated per window: W1 pump +0.23 (203→204/426),
  non-pump −18.92 (35→21/74); W2 pump −0.24 (222→221/412), non-pump
  −22.73 (29→9/88). My round-3 defect-2 numbers confirmed exactly, and
  the split is now disclosed in hero caption, stat card, meta/OG/Twitter,
  newborn section, methodology, and README lead. Headline is
  venue-qualified ("No first-hour cliff on pump.fun").
- **Threshold sensitivity (paired, pooled, my recomputation):**
  reserve ≥$500 −3.80pp (569→531); reserve ≥$2,000 **−5.50pp (171→116,
  discordant 58/3)**; volume ≥$100 −3.20pp; volume ≥$500 −2.70pp.
  Sign stable; stricter liquidity bar again shows the larger decline.
  By venue at reserve ≥$2,000: pump-fun −1.91pp (112→96/838), non-pump
  −24.07pp. "Flat" is a pump.fun-at-the-headline-bar statement; under a
  stricter bar even pump.fun declines modestly. Copy mostly keeps this
  distinction; see defect 3.
- **Pre-commitment:** `fix4-precommit.md` mtime 08:35:48Z, 12s before
  T0, sha `ff27c2cf…` as reported; bands, pooling rule, venue-split
  disclosure rule, and the same-morning caveat all locked before window-2
  outcomes and honoured, including the inconvenient branch (venue split
  replicated → headline venue-qualified). But it entered git only at
  10:03Z, after the +1h result — see defect 7.

Genuinely strong, do not touch: identical method across windows,
per-window deltas primary with pooled secondary, destinations queried
in-run and never merged, pending panels with null stamps, the
`--help`-sweep incident (≤22 destination calls burned, no file written)
disclosed in the data report rather than buried.

## Remaining methodology defects (ranked)

1. **Two windows, one morning.** Window 2 breaks the n=1-window
   objection only partially: enrolments 2.06h apart on 12 Dec share a
   calendar day, adjacent market hours, and the same indexing regime.
   The pooled CI [−4.85, −1.95] is a within-window interval; calendar/
   day variance is still unestimated (n=1 day), and effective n < 1000
   (20 + 29 duplicate base-token rows, same-minute births). Correctly
   caveated everywhere — but a caveat is not a fix, and no run before
   the deadline can manufacture a second day for the +1h contrast
   retroactively. (A third window enrolled 13–14 Dec could still add a
   different-day +1h/+24h; see scheduled-run value.)
2. **Decay beyond 1h is still unmeasured for any clean cohort.** The
   project proves "small paired decline in hour one (pump.fun flat),
   ~zero by ~3–10 days (mixed-age 489 at 65h)" with the entire middle
   interpolated. Age grid still stops at 24h, single moment, ±~9pp
   half-widths. This is now the largest *design* gap, and it is exactly
   what the owed +24h/+72h runs address.
3. **"Minority venues" overstates the venue finding; it is
   pumpswap-driven.** Non-pump ex-pumpswap (n=85) fell only **−5.88pp**
   (16→11, discordant 8/3); meteora venues combined −10.0pp (10→3/70);
   the remaining venues rose. Pumpswap supplies 29 of the 37 non-pump
   down-transitions. The page/README do print pumpswap alone, but the
   summary phrase "minority venues show a cliff-sized first-hour drop"
   (README, app.js venue paragraph) generalises one venue's cliff to a
   class. One clause fixes it ("driven by pumpswap; other non-pump
   venues −5.9pp pooled, n=85"). This and the unqualified lead-ins in
   meta/OG descriptions ("No first-hour cliff: …", qualifier later in
   the same string) are why integrity is 9.0, not 9.2.
4. **Venue endpoint comparability / mechanism unresolved.** Pumpswap
   enrolment pools are not obviously the same kind of object as pump.fun
   newborns: median reserve at enrolment $10.9k/$12.5k (vs ~$1.29k
   pump-fun) collapsing to $3.3/$0 median at +1h, 62% Active-Alive at
   enrolment, and **none** of the 29 pooled pumpswap down-transitions
   was flagged graduated/migrated — so no destination was queried for
   them and active-anywhere is unknown precisely where the drop is.
   The −20.99pp is a birth-address endpoint under venue-dependent
   destination ascertainment, not demonstrated liquidity death. Page
   copy ("venue mix and graduation are confounders", "pool status, not
   token survival") covers this in general terms; it does not name the
   pumpswap reserve-collapse pattern a strict judge will find in the
   rows. Naming it converts a discovery into a finding, again.
5. **Enrolment is not birth (unchanged, now twice).** Median ages
   9.2/11.3 min at enrolment, ~72/74 min at +1h; denominator is "500
   youngest CoinGecko-indexed pools," indexing lag unmeasured, left
   truncation through the first minutes. "First hour" = the hour after
   enrolment. Disclosed; still a bound on the claim.
6. **Definition-dependence is substantive (unchanged).** Pooled paired
   −5.50pp at reserve ≥$2,000; cross-sectional pooled +9.76pp at the
   same bar with CI excluding 0; pump.fun-only cross-sectional sign
   flip −3.12pp. "No ≥20pp cliff" survives every definition tried;
   "nothing happens in hour one" does not, and the sensitivity panel's
   "Under every bar we tried, no first-hour cliff appears" (Snapshot-1
   scoped, but adjacent to the venue finding) invites the stronger
   reading. The df=2 snapshot t-interval remains a disclosure device,
   not a precise interval.
7. **Provenance still asserted, not externally evidenced.** Same as
   round 3, now for fix4 too: pre-commitment mtime precedes T0 by 12s
   locally, but the git commit (10:03Z) postdates the +1h result, and
   the file's own text says "Written 2026-12-12 08:36 UTC" — the same
   minute as T0. From the repo alone a judge cannot verify it predates
   the data. "Pre-registered 20pp bar" likewise has no timestamped
   pre-data artefact. Nothing suggests backdating; the point is that
   the evidence offered cannot exclude it.
8. **Migrated-destination horizons still don't line up.** 1/22 at
   ~3.5d destination age vs 5/14 and 3/21 at ~1h: horizon effect, counts
   only, correctly never merged. Active-anywhere by venue (my
   recomputation): pump-fun +1.41pp (W1) / +0.49pp (W2) vs enrolment;
   non-pump unchanged (−18.92 / −22.73) because no non-pump destination
   was Active-Alive — consistent with defect 4's ascertainment gap.
9. **Generality ceiling unchanged.** Solana-only, pump.fun-dominated
   (838/1000 newborn), CoinGecko-indexed denominator, one week in
   December, static snapshots against a live-dashboard ask. Round 4
   narrowed the headline claim to the dominant venue — honest, and it
   makes the generality bound tighter, not looser.

Closed since round 3: defect 2 (venue split undisclosed → disclosed
and replicated), defect 9 (followup2 `fnum()` silent-zero, no
checkpoint, env-key fallback → all fixed pre-run, code-inspected),
defect 1 partially (one window → two, same morning).

## What the scheduled runs would and would not add

- **+24h, both windows (13 Dec 06:29:41Z / 08:36:00Z):** the single
  most valuable pending data. First clean-cohort decay point beyond 1h,
  now in two windows; distinguishes first-day from days-2–3 collapse
  per the pre-commitment; venue split at a horizon where migration is
  material (report it split, with the pumpswap mechanism named).
  Worth ~+0.1–0.2 if landed cleanly with manifest/verify/mirror.
- **+72h, both windows (15 Dec 06:29:41Z / 08:36:00Z, ~15.4h before
  deadline for W2):** completes two 4-timepoint same-cohort panels and
  brackets when the share fell below stated thresholds. No half-life
  from 4 points — hold that line. Worth ~+0.1. The margin must absorb
  venue-split + manifest + verify + mirror + page/README/OG + redeploy;
  pre-write both outcome wordings now.
- **Followup2, original 489 (~14 Dec):** third timepoint at ~5.7–12.7d
  ages, freshness at judging. Floor effect caps information (expect
  0–4 survivors). Worth ~+0.05–0.1, mostly horizon/freshness. The
  pre-run fixes (defect 9 closed) mean it can now be trusted; run with
  `--confirm-full`, destinations in-run, never merged.
- **Optional, not scheduled — a third newborn window on a different
  day (13 or 14 Dec):** the only remaining move against defect 1.
  Enrolled 13 Dec it still gets +24h and a +48h-ish read before
  deadline (not +72h); enrolled 14 Dec, +1h/+24h. Even +1h alone on a
  second calendar day converts "two windows one morning" into a
  day-replication of the headline contrast. Worth ~+0.1 if the
  calendar/ops allow; do not let it jeopardise the owed runs.
- **None of these fixes:** enrolment≠birth (5), definition-dependence
  (6), provenance (7), age-grid >24h gap, or generality (9). Defects
  3–4 are copy fixes costing zero calls — do them before any run lands.

## Honest ceiling

All scheduled runs landed cleanly (+24h/+72h both windows, followup2)
with defects 3–4 copy-fixed: **≈8.4–8.5** (my round-3 ceiling for
second-window-plus-scheduled-runs; round 4 has spent the disclosure
and second-window increments, so the remaining headroom is the decay
middle). A third window on a different day pushes toward the top of
that range, not beyond it. A true 8.5+ needs multi-day longitudinal
coverage over ≥7 days and venue-stratified enrolment denominators —
the calendar to 15 Dec does not permit it. Do not inflate to the
target; the gap is named, small, and mostly calendar, not craft.

## Verdict

**PASS — 8.3/10 (integrity 9.0, strength 7.6).** Submittable today and
competitive on methodology. Round 4 did the two things round 3 asked
for at lowest cost — disclosed the venue split that was the whole
decline, and enrolled a second window that replicated both the small
paired decline (−4.2pp) and the split (pump-fun flat, non-pump
−21pp pooled) — and fixed the collector defects before the runs that
depend on them. What remains is one morning, an unmeasured middle
between 1h and ~3 days, and a pumpswap-driven cliff whose mechanism
the copy should name. Land +24h/+72h in both windows, fix the
"minority venues" clause, and this is an 8.4–8.5 methodology.
