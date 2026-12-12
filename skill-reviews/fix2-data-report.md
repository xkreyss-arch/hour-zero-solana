# Hour Zero — Improvement Round 2 Data Report: data scale + liveness (12 Dec 2026)

Data slice only. `site/index.html`, `site/app.js`, `site/style.css`, and
`README.md` were not touched by this work (integration is a later step);
nothing was submitted. All new data is additive; the shipped snapshot is
byte-identical.

## Headlines

1. **Bigger replication snapshot collected: 1,080 pools, n=220/220/200/220/220
   per cohort** (12 Dec 2026 05:41–05:42 UTC / 12:41–12:42 WIB, 60 megafilter
   calls). Target n≥200/cohort after dedup was met in every cohort. The one
   pagination ceiling found: the 6–24h cohort stops at exactly 200 unique
   pools — page 11 returned an exact repeat of page 9 (20/20 duplicate
   addresses, identical pool_created_at range), so fetching stopped there
   rather than padding with duplicates.
2. **Δ1h replicated as 0.0pp again**: 49.09% Active-Alive at 0–1h (108/220)
   vs 49.09% at 1–6h (108/220), Newcombe 95% CI −9.26 to +9.26pp.
3. **Pooled Δ1h across Snapshot 1 + replication 1 + replication 2 = +2.86pp**
   (215/420 = 51.19% [46.42, 55.66] vs 203/420 = 48.33% [43.59, 53.11]),
   Newcombe 95% CI **−3.89 to +9.57pp — includes 0 and excludes the
   pre-registered 20pp cliff bar** (upper bound 9.57pp, less than half the bar).
4. **Second longitudinal re-check is plumbed and probe-validated, not run.**
   The real 489-pool run stays saved for ~14 Dec; exact command in §4.
   A 5-pool probe (discarded, no panel written) returned 5/5 HTTP 200 with
   the expected schema.
5. **`data/panels-manifest.json` now lists every panel** with UTC+WIB
   "data as of" stamps, n, source, and file; followup2 is
   `status: "pending"` with null stamps. Nothing is labelled LIVE.

## Provenance, files, call counts

| Item | Detail |
|---|---|
| Shipped snapshot (untouched) | `data/latest.json`, generated 2026-12-09T01:19:59Z, 489 pools |
| sha256 before = after | `59aeac036e94132c3e6fd04d462d466aa358501469aa9d17371905cbca5dcf87` for `data/latest.json` (verified before/after the replication2 run, in the followup2 dry-run/probe, and by the independent recount); `site/data/latest.json` carries the same sha |
| Replication2 data | `data/replication2-20261212T054112Z.json` (1,080 pools, `cohort_id` per pool, Wilson CIs, per-page diagnostics, pooled Δ1h block) |
| Replication2 raw | `data/raw/replication2-20261212T054112Z.json` (60 pages, 1,200 raw pool objects, full per-page responses incl. `included`) |
| Replication2 collector | `scripts/replication2_collect.py` (additive outputs only; refuses overwrite; sha-checks latest.json) |
| Followup2 plumbing | `scripts/followup2_recheck.py` (`--dry-run` / `--probe N≤5` / `--confirm-full`) |
| Manifest | `data/panels-manifest.json`, built by `scripts/build_panels_manifest.py` (re-runnable; auto-detects replication2/followup2) |
| Independent recount | `scripts/verify_fix2.py` — recomputes replication2 + pooled Δ1h from raw pages only, checks page diagnostics, manifest consistency, and the frozen sha; imports nothing from the collectors; **result: ALL OK** |
| API calls this task | **65 total**: 60 replication2 megafilter + 5 followup2 probe + 0 dry-run. No 401/429/5xx encountered |
| Credential | Secure Vault surrogate (`custom.coingecko`) only; key value never printed, logged, or written |

Definition (unchanged): **Active-Alive = reserve ≥ $1,000 AND volume_h24 ≥ $10
AND tx_count_h24 ≥ 2**. Wilson 95% CI (z=1.96) on every %; Newcombe 95% CI for
differences. All replication2 cohort n ≥200, so no n<30 suppression applies
(the suppression rule is implemented in both new collectors regardless).

## 1. Replication2 — method and pagination probe

Same megafilter method as Snapshot 1 / replication 1 (`scripts/collect.py`
live logic reused: `networks=solana`, `sort=pool_created_at_desc`,
`include=base_token,dex`, `pool_created_hour_min/max` per cohort, 20/page,
age filter vs snapshot start on unrounded age, dedup by pool address
keep-last before the cap), with two pre-specified scale changes:

- pages fetched **adaptively** per cohort until 220 deduped age-filtered
  pools or 25 pages, whichever first; cap raised 100 → **220/cohort**;
- fetching also stops on an empty page, a short (<20) page, an
  all-duplicate page (pagination ceiling), or an HTTP error (recorded,
  earlier pages kept). Per-page diagnostics are stored in both files.

What pagination actually did, per cohort:

| Cohort | Pages | Raw | Deduped raw | Deduped age-filtered (pre-cap) | Kept n | Stop reason |
|---|---:|---:|---:|---:|---:|---|
| 0–1h | 12 | 240 | 237 | 237 | 220 | target reached (3 duplicate rows across pages) |
| 1–6h | 12 | 240 | 238 | 238 | 220 | target reached (2 duplicate rows) |
| 6–24h | 11 | 220 | 200 | 200 | 200 | **all-duplicate page**: page 11 = exact repeat of page 9 (20/20 addresses, created 2026-12-11T23:37:18Z–23:37:24Z both times); pagination ceiling at 200 unique for this cohort/query |
| 24–168h (1–7d) | 12 | 240 | 240 | 220 | 220 | target reached; page 1 was entirely spill (20 pools aged <24h at snapshot start, dropped by the age filter) |
| 7–30d (168–720h) | 13 | 260 | 260 | 234 | 220 | target reached; page 1 all spill (<168h) + 6 spill on page 2 |

So pages beyond 6 are real (new pools, not duplicates) up to at least
page 13 in the oldest cohort — with the single observed exception of the
6–24h cohort, which ceilings at 200 unique pools via a repeated page.
That is reported exactly as observed; no cohort was padded, and 200 still
meets the n≥200 target. Zero address overlap with Snapshot 1's 489 pools
and with replication 1's 467 pools.

Birth-slice honesty (unchanged limitation, now measured per cohort in the
file): each cohort is still a thin slice at the young edge of its bin.
Kept-pool created-at spans are 7.6 / 6.9 / 3.9 / 6.6 / 11.6 minutes;
median ages ≈4.1min / 1.06h / 6.05h / 24.06h / 168.07h (≈7.00d). Bigger n
narrows the CI *within* the slice; it does not widen bin coverage.

## 2. Replication2 — exact numbers

Snapshot time 2026-12-12T05:41:12Z, fetch window 05:41:12–05:42:36Z UTC
(12:41–12:42 WIB), 60 calls, 1,200 raw, 1,080 pools kept, 357 Active-Alive.

| Cohort | n | Active-Alive | % [Wilson 95%] | Median age | Median reserve | Median vol h24 | Median tx h24 | Snapshot 1 % (n) | Replication 1 % (n) |
|---|---:|---:|---|---:|---:|---:|---:|---:|---:|
| 0–1h | 220 | 108 | 49.09% [42.56, 55.66] | 0.0675h | $1,338.70 | $153.87 | 37 | 58.00% (100) | 49.00% (100) |
| 1–6h | 220 | 108 | 49.09% [42.56, 55.66] | 1.0592h | $1,244.11 | $205.66 | 34 | 46.00% (100) | 49.00% (100) |
| 6–24h | 200 | 103 | 51.50% [44.61, 58.33] | 6.0549h | $1,289.00 | $1,186.91 | 26 | 69.00% (100) | 52.00% (100) |
| 1–7d | 220 | 37 | 16.82% [12.45, 22.32] | 24.0581h | $1,099.23 | $0 | 0 | 49.00% (100) | 12.90% (93) |
| 7–30d | 220 | 1 | 0.45% [0.08, 2.53] | 168.0685h | $730.99 | $0 | 0 | 0.00% (89) | 0.00% (74) |

Δ1h (0–1h minus 1–6h):

| Snapshot | Δ1h | Newcombe 95% CI |
|---|---:|---|
| Snapshot 1 (9 Dec, n=100/100) | +12.00pp (58/100 vs 46/100) | −1.81 to +25.18pp |
| Replication 1 (11 Dec, n=100/100) | 0.00pp (49/100 vs 49/100) | −13.60 to +13.60pp |
| Replication 2 (12 Dec, n=220/220) | **0.00pp (108/220 vs 108/220)** | **−9.26 to +9.26pp** |
| **Pooled, all three (descriptive)** | **+2.86pp (215/420 = 51.19% [46.42, 55.66] vs 203/420 = 48.33% [43.59, 53.11])** | **−3.89 to +9.57pp** |

**Verdict: the pooled CI excludes the pre-registered 20pp cliff bar**
(and includes 0). Replication 2 alone also excludes 20pp with a much
tighter interval than either earlier snapshot. Pooling is descriptive
only: same method/definition and disjoint pools, but different calendar
days and birth slices — per-snapshot Δ values remain the primary evidence.

Honest counterweights, unchanged from round 1: cohort *levels* still move
a lot between snapshots (6–24h: 69% → 52% → 51.5%; 1–7d: 49% → 12.9% →
16.82%), i.e. birth-slice/calendar noise is large and no single slice step
should be read as an age effect. The 7–30d slice now has 1/220
Active-Alive (vs 0/89 and 0/74) — the CIs overlap; that is "≈0 in all
three slices", not a revival.

Recount note: `scripts/verify_fix2.py` initially flagged the five
`median_age_hours` fields differing by ~0.0003h (1 second) because the
collector's snapshot reference carried microseconds while `generated_at`
is second-precision. The derived age fields in the replication2 file were
recomputed against `generated_at` (raw responses untouched), the collector
now truncates its snapshot reference to seconds, and the recount is
**ALL OK** on every check (n/k/%/Wilson per cohort, page diagnostics,
ordered kept-address sets, Δ1h, pooled counts/CI, manifest, frozen sha).

## 3. Liveness stamps — panels manifest

`data/panels-manifest.json` (`liveness: "static_snapshots_not_live"`,
explicit "do not label any panel LIVE" note). Each panel carries
`generated_at_utc`, `generated_at_wib`, `data_as_of_display`, `n`,
`source`, `file`, `raw_file`, `status`, and the panel file's sha256:

| Panel id | Status | Data as of (display string) | n | File |
|---|---|---|---:|---|
| snapshot1 | collected | 09 Dec 2026 01:19 UTC / 09 Dec 2026 08:19 WIB | 489 | `data/latest.json` |
| followup1 | collected | 11 Dec 2026 18:22 UTC / 12 Dec 2026 01:22 WIB (fetch 18:15:45–18:22:12Z) | 489 | `data/followup-20261211T181545Z.json` |
| replication1 | collected | 11 Dec 2026 18:22 UTC / 12 Dec 2026 01:22 WIB | 467 | `data/replication-20261211T182212Z.json` |
| replication2 | collected | 12 Dec 2026 05:41 UTC / 12 Dec 2026 12:41 WIB (fetch 05:41:12–05:42:36Z) | 1,080 | `data/replication2-20261212T054112Z.json` |
| followup2-pending | **pending** | — (null stamps, null file; planned 2026-12-14) | 489 planned | — |

Integration note for the site agent: mirror `data/replication2-20261212T054112Z.json`
and `data/panels-manifest.json` into `site/data/` (or adjust the manifest's
`file` paths) when wiring the panels; render `data_as_of_display` verbatim
next to each panel, and render followup2-pending as "planned ~14 Dec, not
yet collected" — never with a date stamp that implies measurement.
After the 14 Dec run, `python3 scripts/build_panels_manifest.py` flips
followup2 to collected automatically.

## 4. Second longitudinal re-check — plumbing for ~14 Dec

Script: `scripts/followup2_recheck.py`. Same endpoint and row schema as
the first re-check, plus graduated/migrated status counts
(`launchpad_completed` true/false/null, migrated-destination present,
graduated-and-migrated, Active-Alive among graduated), HTTP status
counts, median age at re-check, and transitions vs Snapshot 1 status.
Not-found pools stay their own category (`found=false`,
`active_alive=false`, kept in the original denominator; summaries report
% of original and % of found, Wilson CIs, n<30 suppression).

Safeguards so the horizon is not burned early: the script refuses to run
without exactly one mode flag; `--probe` is capped at 5 pools and writes
nothing; the full run requires `--confirm-full` and refuses to overwrite
an existing stamp file; `data/latest.json` sha is checked before/after.

Validation done today (12 Dec):

- `--dry-run`: 0 calls, 0 writes. Confirmed 489 pools, cohort slices
  100/100/100/100/89, unique addresses, sha match.
- `--probe 5`: 5 calls (first pool of each original cohort), all HTTP 200,
  schema OK (reserve/volume_h24/tx_h24 present), ages 3.18–10.18 days,
  1 of 5 graduated+migrated. Rows discarded; **no followup2 panel exists**
  — verified on disk after the probe.

**Exact one command for ~14 Dec (from the repo root):**

```bash
python3 scripts/followup2_recheck.py --confirm-full
```

Expected: **489 API calls** (1 per pool; retries only on 429/5xx),
**~7 minutes** wall (0.2s inter-call sleep; first re-check took 6m27s
for 489 calls). Writes `data/followup2-<stamp>.json` +
`data/raw/followup2-<stamp>.json`. Immediately after, refresh stamps:

```bash
python3 scripts/build_panels_manifest.py
```

At ~14 Dec the original pools will be roughly 5.7–12.7 days old
(depending on original cohort and run time) — the panel records exact
per-pool ages; do not pre-write any age/survival wording before the run.

## Copy-ready panel text (honest wording — paste as-is)

### Panel D — Bigger replication snapshot (12 Dec)

> **Third snapshot, same method, more than double the pools.** On 12 Dec
> 2026 we re-ran the identical collector with more pages per cohort:
> 1,080 pools (n=220/220/200/220/220; the 6–24h cohort hit the API's
> pagination ceiling at exactly 200 unique pools — the next page repeated
> an earlier one, so we stopped instead of double-counting). The
> first-hour comparison replicated as **no cliff** for the second time:
> 49.09% Active-Alive at 0–1h (108/220) vs 49.09% at 1–6h (108/220), a
> 0.0pp difference (95% CI −9.3 to +9.3pp). Combined across all three
> snapshots (9, 11, 12 Dec): 51.19% (215/420) vs 48.33% (203/420), a
> 2.86pp difference (95% CI −3.9 to +9.6pp) — the interval excludes the
> 20pp bar we pre-registered for calling anything a cliff. Each cohort is
> still a thin birth slice minutes wide at the young edge of its age bin
> (median ages ≈4 minutes / 1.1h / 6.1h / 24.1h / 7.0 days), and cohort
> levels still jump between snapshots — the ~24h slice has read 49.0%,
> 12.9%, and 16.8% on three different days. That noise is the point: no
> single birth-minute slice step is the moment pools die.

### Panel E — Data as of (liveness stamp line)

> Data as of: Snapshot 1 — 09 Dec 2026 01:19 UTC / 08:19 WIB (n=489) ·
> Re-check of the same 489 pools — 11 Dec 2026 18:22 UTC / 12 Dec 01:22
> WIB · Replication 1 — 11 Dec 2026 18:22 UTC / 12 Dec 01:22 WIB (n=467) ·
> Replication 2 — 12 Dec 2026 05:41 UTC / 12:41 WIB (n=1,080) · Second
> re-check of the original 489 pools — planned ~14 Dec 2026, not yet
> collected. All panels are point-in-time snapshots, not live data.

### Do-not-say list for these panels

- Not "LIVE" / "real-time" for any panel — stamps above are the truth.
- Not "pooled n=420 proves…" — pooled is three snapshots combined,
  descriptive; per-snapshot Δ values (12.0 / 0.0 / 0.0pp) are primary.
- Not "the 7–30d cohort revived" — 1/220 vs 0/89 and 0/74, CIs overlap.
- Not any followup2 number or date-stamped claim before the 14 Dec run
  actually happens; until then it is "planned, not yet collected".
- Keep the birth-slice disclosure next to any cohort label (kept slices
  are 3.9–11.6 minutes wide in replication 2).
