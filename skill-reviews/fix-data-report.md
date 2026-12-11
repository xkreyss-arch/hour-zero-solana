# Hour Zero — Fix 1+3+6 Data Report (12 Dec 2026 WIB / 11 Dec UTC)

Data only. Site/README/video untouched by this work. All new data is additive;
the shipped snapshot was not replaced or edited.

## Headlines

1. **Longitudinal re-check (Fix 1): only 4 of the original 489 pools (0.82%,
   Wilson 95% CI 0.32–2.08%) met the Active-Alive bar at re-check time**
   (11 Dec 2026 18:15–18:22 UTC, ~65 hours after Snapshot 1; pool ages
   2.71–9.71 days depending on original cohort). All 489 pools were still
   found in CoinGecko's index (0 not-found). The collapse is activity, not
   liquidity removal: 297/489 (60.74%) still held ≥$1,000 reserve (median
   $1,302.08), but only 5/489 had 24h volume ≥$10 and 18/489 had ≥2 trades
   in 24h (median volume $0, median tx 0).
2. **Replication snapshot (Fix 3) supports B1 (no first-hour cliff):**
   Δ1h = **0.0pp** (49.0% at 0–1h vs 49.0% at 1–6h, n=100 each), vs
   12.0pp in Snapshot 1. Pooled across both snapshots Δ1h = **6.0pp**
   (107/200 = 53.50% vs 95/200 = 47.50%), Newcombe 95% CI for the pooled
   difference −3.77 to +15.61pp — includes 0 and excludes the pre-registered
   20pp cliff bar.
3. **Sensitivity / pump.fun-only (Fix 6, 0 calls):** Δ1h is 12pp / 16pp /
   13pp at volume floors $10 / $100 / $500, and only **5.92pp** in the
   pump.fun-only subset (57.65% vs 51.72%). No threshold or venue subset
   manufactures a first-hour cliff.

## Provenance, files, call counts

| Item | Detail |
|---|---|
| Shipped snapshot (untouched) | `data/latest.json`, generated 2026-12-09T01:19:59Z, 489 pools / 600 raw |
| sha256 before = after (both copies) | `59aeac036e94132c3e6fd04d462d466aa358501469aa9d17371905cbca5dcf87` for `data/latest.json` **and** `site/data/latest.json`, verified before, after, and by the independent recount |
| Follow-up data | `data/followup-20261211T181545Z.json` (per-pool rows + summaries) |
| Follow-up raw | `data/raw/followup-20261211T181545Z.json` (489 entries: address, original cohort, HTTP status, fetched_at, full response) |
| Replication data | `data/replication-20261211T182212Z.json` (467 pools, cohorts tagged `cohort_id`, Wilson CIs added) |
| Replication raw | `data/raw/replication-20261211T182212Z.json` (600 raw pool objects, fetch order = 120/cohort) |
| Collector | `scripts/followup_replication_collect.py` (additive outputs only; never writes latest.json) |
| Independent recount | `scripts/verify_fix136.py` — recomputes every summary below from the raw files + shipped pools, imports nothing from the collector; **result: ALL OK** |
| API calls this task | **520 total**: 1 probe + 489 follow-up + 30 replication megafilter + 0 sensitivity |
| Follow-up endpoint | `GET https://pro-api.coingecko.com/api/v3/onchain/networks/solana/pools/{address}` (probed first on one pool: HTTP 200, reserve/volume_usd.h24/transactions.h24 present) |
| Replication endpoint | `GET /onchain/pools/megafilter?networks=solana&sort=pool_created_at_desc&include=base_token,dex&pool_created_hour_min={0,1,6,24,168}&pool_created_hour_max={1,6,24,168,720}&page=1..6` — exactly `scripts/collect.py` live logic (`collect_live` + `build_snapshot` imported, output redirected to the replication file) |
| Credential | Secure Vault surrogate (`custom.coingecko`) only; key value never printed, logged, or written |

Definitions (framework-discussion.md §5.2/§5.4): **Active-Alive = reserve
≥ $1,000 AND volume_h24 ≥ $10 AND tx_count_h24 ≥ 2**. Wilson 95% CI
(z=1.96) on every %. All cohort n here are ≥30, so no % suppression applies;
n=0 would be "not measured" (does not occur).

Original-cohort assignment for the 489: `pools[]` slices in cohort order
(100/100/100/100/89), matching the shipped file's own cohort counts.

## 1. Longitudinal re-check — exact numbers

Fetch window 2026-12-11T18:15:45Z → 18:22:12Z (12 Dec 01:15–01:22 WIB),
64.93–65.04h after Snapshot 1. One call per pool, 489 calls, no retries
needed, no 429/404/5xx. **Not-found handling (defined before the run):**
HTTP 404 or missing data ⇒ `found=false`, `active_alive=false`, kept in the
original denominator as its own category, never dropped; summaries report
both "% of original" and "% of found". In the event **all 489 were found
(HTTP 200)**, so the two denominators coincide — there is no survivorship
denominator ambiguity in this panel.

| Original cohort (Snapshot 1 label) | Born (UTC) | Age at re-check (median) | n | Found | Not found | Active-Alive now | % of original [Wilson 95%] | Median reserve | Median vol h24 | Median tx h24 | Reserve ≥$1k | Vol ≥$10 | Tx ≥2 |
|---|---|---|---:|---:|---:|---:|---|---:|---:|---:|---:|---:|---:|
| 0–1h | 2026-12-09 01:16:34–01:19:01 | 2.707d | 100 | 100 | 0 | 2 | 2.00% [0.55, 7.00] | $1,273.94 | $0 | 0 | 59 | 3 | 11 |
| 1–6h | 2026-12-09 00:16:40–00:20:00 | 2.750d | 100 | 100 | 0 | 0 | 0.00% [0.00, 3.70] | $1,154.91 | $0 | 0 | 52 | 0 | 3 |
| 6–24h | 2026-12-08 19:19:16–19:19:57 | 2.958d | 100 | 100 | 0 | 1 | 1.00% [0.18, 5.45] | $1,377.36 | $0 | 0 | 70 | 1 | 2 |
| 1–7d (24–168h) | 2026-12-08 01:17:09–01:19:53 | 3.710d | 100 | 100 | 0 | 1 | 1.00% [0.18, 5.45] | $1,380.73 | $0 | 0 | 61 | 1 | 2 |
| 7–30d (168–720h) | 2026-12-02 01:17:21–01:19:56 | 9.710d | 89 | 89 | 0 | 0 | 0.00% [0.00, 4.14] | $1,528.01 | $0 | 0 | 55 | 0 | 0 |
| **Overall** | 2026-12-02 → 2026-12-09 | 2.71–9.71d | **489** | **489** | **0** | **4** | **0.82% [0.32, 2.08]** | **$1,302.08** | **$0** | **0** | **297 (60.74% [56.34, 64.96])** | **5** | **18** |

Transitions vs Snapshot 1 status: of 222 pools Active-Alive on 9 Dec,
**3 were still Active-Alive** at re-check (1.35% [0.46, 3.90]); of 267 not
Active-Alive then, 1 was Active-Alive at re-check (0.37% [0.07, 2.09]).
The 4 active pools are named rows in the follow-up file (2 from the 0–1h
cohort, 1 from 6–24h, 1 from 1–7d; venues pumpswap, meteora, pump-fun,
meteora-damm-v2). One further pool had volume ≥$10 with ≥2 tx but reserve
$93.17, so it fails the reserve leg.

Migration caveat, measured: 22/489 pools report
`launchpad_details.completed=true` with a migrated destination pool address
(415 false, 52 null). For those, the birth pool is expected to be inactive
even if the token trades elsewhere — **pool inactivity ≠ token death**, and
this panel must not be worded as token survival. Equally, this is a
two-point status check of named pools at re-check time, not a survival
curve, half-life, or day-of-death estimate (no observations between
9 Dec and 11 Dec; a pool could have been active in between and stopped,
or vice versa — the 1 newly-active pool proves status can flip up).

## 2. Replication snapshot — exact numbers

Fresh `collect.py` live logic, snapshot_time 2026-12-11T18:22:12Z,
30 megafilter calls (6 pages × 5 cohorts), 600 raw, 467 pools kept.
n<100 in the two oldest cohorts is the same mechanism as Snapshot 1's
n=89: age filter + address dedup (keep-last) within 6 pages, no page-7
fetch (identical logic to the shipped run, deliberately). Zero address
overlap with Snapshot 1's 489 pools. Each cohort is again a thin birth
slice at the young edge of its bin (median ages ≈0.9min / 1.02h / 6.05h /
24.03h / 168.02h) — replication replicates the method, including its
slice limitation; it does not fix bin coverage.

| Cohort | n (raw 120 each) | Active-Alive | % [Wilson 95%] | Snapshot 1 % (n) | Median reserve | Median vol h24 | Median tx h24 |
|---|---:|---:|---|---:|---:|---:|---:|
| 0–1h | 100 | 49 | 49.00% [39.42, 58.65] | 58.00% (100) | $1,277.28 | $70.14 | 10 |
| 1–6h | 100 | 49 | 49.00% [39.42, 58.65] | 46.00% (100) | $1,175.15 | $292.06 | 35.5 |
| 6–24h | 100 | 52 | 52.00% [42.32, 61.54] | 69.00% (100) | $1,260.57 | $216.41 | 36 |
| 1–7d | 93 | 12 | 12.90% [7.54, 21.21] | 49.00% (100) | $180.42 | $0 | 0 |
| 7–30d | 74 | 0 | 0.00% [0.00, 4.94] | 0.00% (89) | $1,381.21 | $0 | 0 |

Δ1h (0–1h minus 1–6h):

| Snapshot | Δ1h | Newcombe 95% CI for difference |
|---|---:|---|
| Snapshot 1 (9 Dec) | +12.00pp (58/100 vs 46/100) | −1.81 to +25.18pp |
| Replication (11 Dec) | **0.00pp** (49/100 vs 49/100) | −13.60 to +13.60pp |
| Pooled (descriptive) | **+6.00pp** (107/200 = 53.50% [46.59, 60.28] vs 95/200 = 47.50% [40.69, 54.40]) | −3.77 to +15.61pp |

**Verdict: replication supports B1 (no first-hour cliff).** The replication
Δ1h is exactly 0, its difference CI excludes the pre-registered 20pp cliff
bar, and the pooled CI also excludes 20pp while including 0. Pooling is
descriptive only: same method/definition and disjoint pools, but different
calendar days and different birth-minute slices, so treat the pooled number
as "two snapshots combined", not one larger random sample. Honest
counterweight: cohort levels move a lot between snapshots (6–24h 69%→52%,
1–7d 49%→12.9% with median reserve $180.42) — birth-slice/calendar noise
is large, which is itself evidence against reading any single slice step
(including Snapshot 1's +23pp rise and 49pp step) as an age effect.

## 3. Sensitivity + pump.fun-only (Snapshot 1, recomputed, 0 calls)

Active-Alive with reserve ≥$1,000 and tx ≥2 held fixed, volume floor varied
(matches framework §5.2's live re-check counts exactly):

| Cohort | n | Vol ≥$10 (headline) | Vol ≥$100 | Vol ≥$500 |
|---|---:|---|---|---|
| 0–1h | 100 | 58 = 58.00% [48.21, 67.20] | 50 = 50.00% [40.38, 59.62] | 34 = 34.00% [25.46, 43.72] |
| 1–6h | 100 | 46 = 46.00% [36.56, 55.74] | 34 = 34.00% [25.46, 43.72] | 21 = 21.00% [14.17, 29.98] |
| 6–24h | 100 | 69 = 69.00% [59.37, 77.22] | 64 = 64.00% [54.24, 72.73] | 48 = 48.00% [38.46, 57.68] |
| 1–7d | 100 | 49 = 49.00% [39.42, 58.65] | 37 = 37.00% [28.18, 46.78] | 24 = 24.00% [16.69, 33.23] |
| 7–30d | 89 | 0 = 0.00% [0.00, 4.14] | 0 = 0.00% [0.00, 4.14] | 0 = 0.00% [0.00, 4.14] |
| Overall | 489 | 222 = 45.40% [41.04, 49.83] | 185 = 37.83% [33.64, 42.21] | 127 = 25.97% [22.28, 30.03] |
| Δ1h | — | **+12.00pp** | **+16.00pp** | **+13.00pp** |

pump.fun-only subset (dex = `pump-fun`, headline definition):

| Cohort | pump.fun n | Active-Alive | % [Wilson 95%] | All-venue % for comparison |
|---|---:|---:|---|---:|
| 0–1h | 85 | 49 | 57.65% [47.04, 67.60] | 58.00% |
| 1–6h | 87 | 45 | 51.72% [41.37, 61.93] | 46.00% |
| 6–24h | 91 | 69 | 75.82% [66.10, 83.46] | 69.00% |
| 1–7d | 81 | 43 | 53.09% [42.33, 63.57] | 49.00% |
| 7–30d | 70 | 0 | 0.00% [0.00, 5.20] | 0.00% |
| Overall | 414 | 206 | 49.76% [44.97, 54.55] | 45.40% (non-pump.fun: 16/75 = 21.33% [13.58, 31.88]) |

Δ1h pump.fun-only = **+5.92pp**. All pump.fun cohort n ≥70, so all %
clear the n≥30 gate.

## Copy-ready panel text (honest wording — paste as-is)

### Panel A — Follow-up of the same 489 pools (Fix 1)

> **We went back and checked the same 489 pools.** On 11 Dec 2026
> (18:15–18:22 UTC), about 65 hours after Snapshot 1, we re-queried every
> one of the 489 pool addresses from the 9 Dec snapshot, one by one, through
> the CoinGecko onchain API. All 489 were still in the index. **Only 4 of
> 489 (0.82%, 95% CI 0.32–2.08%) still met the Active-Alive bar** — at
> least $1,000 of reserve, at least $10 of volume in the last 24 hours,
> at least 2 trades. By original cohort: 2/100 (pools born 9 Dec, now
> ~2.7 days old), 0/100 (~2.8 days), 1/100 (~3.0 days), 1/100 (~3.7 days),
> 0/89 (~9.7 days). The liquidity mostly stayed — 297 of 489 pools
> (60.74%) still held at least $1,000, median reserve $1,302 — but the
> trading stopped: median 24h volume $0, median trades 0, only 5 pools
> traded $10 or more in the last day. This is the measured status of these
> named pools at re-check time, not a survival rate: we did not observe
> the days in between, 22 pools had graduated and migrated (their token
> may trade in a different pool), and a quiet pool is not a dead token.

Short version:

> Re-check, 11 Dec 2026: of the same 489 pools measured on 9 Dec, all 489
> were still indexed and 4 (0.82%, 95% CI 0.32–2.08%) were still
> Active-Alive ~65 hours later (pool ages 2.7–9.7 days). Most pools kept
> their liquidity (297/489 ≥ $1,000 reserve) but stopped trading (median
> 24h volume $0). Pool status at re-check time — not token survival.

### Panel B — Replication snapshot (Fix 3)

> **Second snapshot, same method, 11 Dec 2026.** We re-ran the identical
> collector (CoinGecko megafilter, same five age windows, same
> Active-Alive definition): 467 pools. The first-hour comparison
> replicated as **no cliff**: 49.0% Active-Alive at 0–1h (49/100) vs
> 49.0% at 1–6h (49/100) — a 0.0pp difference, against 12.0pp in the
> 9 Dec snapshot. Combined across both snapshots: 53.50% (107/200) vs
> 47.50% (95/200), a 6.0pp difference (95% CI −3.8 to +15.6pp) — well
> under the 20pp bar we pre-registered for calling anything a cliff.
> Cohort levels still jump between snapshots (the ~24h slice read 49.0%
> on 9 Dec and 12.9% on 11 Dec), which is the point: single birth-minute
> slices are noisy, and no slice step should be read as the moment pools
> die.

### Panel C — Sensitivity / pump.fun-only (Fix 6)

> **The answer does not depend on the threshold or the venue.** In
> Snapshot 1, raising the 24h-volume floor from $10 to $100 to $500 moves
> the 0–1h vs 1–6h gap from 12pp to 16pp to 13pp — never near a 20pp
> cliff. Restricting to pump.fun pools only (414 of 489) shrinks the gap
> to 5.92pp (57.65% vs 51.72%). Under every bar we tried, the first hour
> is not where the curve collapses.

### Do-not-say list for these panels

- Not "0.82% of tokens survive 3 days" / "99.18% die" — pools, named
  sample, two time points, migration unobserved, ages 2.7–9.7d mixed.
- Not "survival rate / half-life / day of death" for Panel A.
- Not "pooled n=200 proves…" — pooled is two snapshots combined,
  descriptive; the per-snapshot Δ values are the primary evidence.
- Keep the birth-slice disclosure next to any cohort label (each cohort is
  a 0.7–4.2-minute slice at the young edge of its bin, in both snapshots).
