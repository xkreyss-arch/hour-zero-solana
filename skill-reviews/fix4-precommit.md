# Hour Zero iteration 4 — pre-commitment: second newborn window + venue split

Written 2026-12-12 08:36 UTC, BEFORE enrolling the second newborn window
and before seeing any window-2 outcome. Window-1 results (enrolled
2026-12-12T06:29:41Z; +1h paired Δ −2.6pp) and the rescore3-methodology
critique are already known and are the stated reason for this window;
nothing below is conditioned on window-2 data. This file is written to
disk before the enrolment fetch starts so its mtime precedes T0; it is
commit-ready for the parent/integration agent to commit (this data slice
does not commit, to avoid colliding with the parallel site/README agent).

## Design locked here (identical method to window 1)

- **Cohort:** youngest 500 deduped Solana pools via CoinGecko Pro
  megafilter (`pool_created_hour_min=0/max=1`, sort
  `pool_created_at_desc`, dedupe by address keep-last = freshest row),
  `pool_created_at ≤` fetch start T0, buffer target+50 then youngest-500
  cut — exactly `scripts/newborn_enrol.py` logic, only the output prefix
  differs (`data/newborn2-enrol-<stamp>.json` + raw twin, refuse
  overwrite). Actual birth window and age min/median/max reported; no
  ≤15-min claim unless true. Enrolment is not birth: median age will be
  ~9 min if the indexed birth rate is similar, and the contrast is
  "the hour after enrolment" (≈9min → ≈72min), pools that survived
  indexing and their first minutes. Denominator = 500 youngest
  CoinGecko-indexed pools, not all births (indexing lag unmeasured).
- **Timing honesty:** window 2 is enrolled ~2h after window 1 on the
  same calendar morning (12 Dec 2026), NOT ~12h apart as the critic
  suggested. It breaks the n=1-window objection for the paired +1h
  contrast only partially: two windows, same day, adjacent market
  hours. It does not estimate day-to-day calendar variance. Copy must
  say "two enrolment windows ~2h apart on 12 Dec", never "replicated
  across days".
- **Re-queries:** same 500 addresses at T0+1h (executed in this run if
  timing allows), T0+24h, T0+72h, single-pool endpoint, exactly
  `scripts/newborn_requery.py` logic with prefix
  `data/newborn2-requery-<at>-<stamp>.json` + raw twin. Primary endpoint
  at each horizon: Active-Alive (reserve ≥$1,000 AND volume_h24 ≥$10
  AND tx_count_h24 ≥2) count / 500 enrolled; not-found and
  fields-missing stay in the denominator, `active_alive=false`, never
  dropped, missing numerics stay `null` (never 0.0). Wilson 95% CI.
  Graduated/migrated destinations exposed are queried in the same run
  and reported separately (graduated-and-active-anywhere), never merged
  into the primary endpoint. Pool inactivity ≠ token death.
- **Overlap check:** address overlap between window 2 and window 1
  (enrolment + all horizons) will be computed and reported; if >0, the
  pooled analysis notes non-independence of those rows. (Expected ~0:
  window-1 births ended 06:29Z, window-2 births start ~2h later.)
- **Frozen artefact:** `data/latest.json` sha256
  `59aeac036e94132c3e6fd04d462d466aa358501469aa9d17371905cbca5dcf87`
  verified before and after every run; never written.

## Interpretation locked before seeing window-2 results

### Window-2 +1h paired change (primary)
Same bands as fix3-precommit, applied to window 2 alone:
- Within ~±5pp of enrolment %: no first-hour cliff in this window
  either; consistent with window 1.
- Fall ≥10pp: a real first-hour decline exists in this window that
  window 1 did not show; headline must be revised to report both
  windows separately with transition counts, and the pooled claim
  withdrawn or qualified to venue/calendar conditions.
- Rise ≥5pp: exposure-window artefact (trailing-24h volume/tx
  accumulating over minutes of lifetime); enrolment % is a lower
  bound, not "survival improving". Reported as such, not spun.
- Not-found >2% at +1h: report best/worst bounds (all-active /
  all-inactive) alongside the primary endpoint.
- Paired inference: Δpp with Wald paired 95% CI from discordant pairs
  (SE = sqrt(b+c−(b−c)²/n)/n) and exact McNemar p, as recomputed for
  window 1 by the critic. Transition counts (stayed active /
  active→inactive / inactive→active / stayed inactive) always shown.

### Pooled two-window paired Δ (secondary, pre-committed method)
- Pool the 1,000 paired rows (500+500) only if address overlap is 0
  (or report overlap and pool anyway with the caveat stated). Pooled
  Δ = (active at +1h − active at enrolment)/1000 with the same paired
  Wald CI / McNemar on pooled discordant pairs.
- **Window-level caveat, mandatory wherever the pooled number appears:**
  the pooled CI is a within-window interval over n=2 windows ~2h apart
  on one morning; it does not capture calendar/day variance, and
  effective n < 1000 (same-minute births, duplicate base tokens, common
  market hours). The two per-window Δs are always shown next to the
  pooled Δ; if they disagree in sign or by >5pp, heterogeneity is the
  finding and the pooled Δ is demoted to descriptive.
- No claim of "no cliff" stronger than: "in two enrolment windows on
  12 Dec, the paired first-hour change was Xpp and Ypp (pooled Zpp);
  neither window shows a ≥10pp first-hour cliff, let alone 20pp."

### Venue split (window 1 disclosure + window 2, pre-committed here)
- Window-1 split by enrolment dex is recomputed from raw rows
  (0 API calls) and disclosed regardless of whether it helps or hurts:
  pump-fun vs non-pump vs pumpswap alone, counts + Δpp + discordant
  pairs, small-n caution for non-pump/pumpswap. Critic's numbers
  (pump-fun +0.23pp 203→204/426; non-pump −18.9pp 35→21/74; pumpswap
  −29.0pp 24→13/38) are verified exactly or corrected in
  `data/newborn-venue-split.json`.
- The same split is computed for window 2 at +1h (and pooled across
  windows) and reported with the same prominence. If window 2's
  non-pump pools again show a cliff-sized drop while pump-fun is flat,
  venue is an effect-modifier and copy must say the flat first hour is
  a pump-fun (dominant-venue) result with a minority-venue decline.
  If window 2 shows no such split, window 1's split is reported as a
  single-window, small-n observation that did not repeat — still
  disclosed, not deleted.
- Venue is enrolment dex; pools that migrate/graduate by +1h stay in
  their enrolment-venue stratum for the primary split (destination
  activity secondary, as above).

### +24h / +72h (both windows)
- Same reading as fix3: +24h <5% ⇒ first-day decay; +24h ≥15% but
  +72h <5% ⇒ days-2–3 decay. No half-life fitted to 4 timepoints.
  Window-2 +72h lands 15 Dec ~08:4x UTC, ~15h before the 23:59 UTC
  deadline; manifest/verify/mirror time must be reserved.
- Threshold sensitivity (reserve ≥$500/$2,000, volume ≥$100/$500)
  reported for the paired contrast if computed; sign flips or
  ≥10pp moves disclosed, per fix3 rule. "No ≥20pp cliff" only with
  the snapshot-level/window-level caveats adjacent.

## What this window cannot fix (stated in advance)
Same-day adjacent windows do not estimate calendar variance; Solana-only,
pump.fun-dominated, CoinGecko-indexed denominator; enrolment ≠ birth;
decay beyond +1h still owed at +24h/+72h for both windows.
