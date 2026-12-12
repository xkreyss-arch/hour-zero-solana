# Hour Zero — data

## Files

| File | What it is |
|---|---|
| `latest.json` | Snapshot 1 (9 Dec 2026), frozen — sha256 `59aeac036e94132c3e6fd04d462d466aa358501469aa9d17371905cbca5dcf87`. Schema: `generated_at`, `source`, `snapshot_note`, `cohorts[]`, `pools[]`, `methodology`. Mirrored to `site/data/latest.json`. |
| `followup-20261211T181545Z.json` | 65h longitudinal re-check of the same 489 pools (11 Dec 2026 18:15–18:22 UTC): per-pool rows (`original_cohort_id`, `found`, reserve/volume/tx at re-check, `launchpad_completed`, migrated destination) + summaries. Mirrored to `site/data/`. Raw responses: `raw/followup-20261211T181545Z.json`. |
| `replication-20261211T182212Z.json` | Replication snapshot (11 Dec 2026 18:22 UTC), identical collector logic to Snapshot 1, 467 pools with `cohort_id` per pool + Wilson CIs. Mirrored to `site/data/`. Raw: `raw/replication-20261211T182212Z.json` (600 rows). |
| `snapshots/<UTC-timestamp>.json` | Dated copy of every snapshot ever generated (same content as `latest.json` at that time). |
| `raw/<UTC-timestamp>.json` | The raw API response objects the snapshot was computed from — every figure in `latest.json` traces back to these. `{"generated_at", "source", "count", "data": [...]}`. |
| `methodology-robustness.json` | Post-hoc robustness pack (13 Dec 2026, 0 API calls): 80 alive-bar definitions over the paired newborn cohorts + 65h re-check, venue DiD permutation/bootstrap/cluster-bootstrap, fragility flips, Holm-adjusted McNemar family. Derived from per-pool rows by `scripts/methodology_robustness.py`; independent recount `scripts/verify_methodology.py`; mirrored to `site/data/`. Designed after the headlines were known — descriptive, not confirmatory. |

## Current snapshot

- **Generated:** 2026-12-09T01:19:59Z (9 Dec 2026, 08:19 WIB)
- **Source:** `coingecko` — LIVE data from the CoinGecko Pro API (Analyst plan), megafilter per cohort.
- **How generated:** `python3 scripts/collect.py` (live mode; 30 calls — 6 pages × 5 cohorts at the documented 20/page; dedup by pool address keeping the last row per address before the cap of 100 pools per cohort; per-cohort `pool_created_at` ranges logged in `snapshot_note`).
- **Pools:** 600 raw rows fetched (120 per cohort), 590 unique pool addresses after dedup, 489 pools stored after the age filter (31 spill rows aged 167.983–167.999h dropped from the 7–30d fetch) and the per-cohort cap of 100 (70 rows capped: 17/19/14/20 in 0–1h/1–6h/6–24h/1–7d). 473 unique tokens.
- **Cohort sizes (pools):** 0–1h n=100; 1–6h n=100; 6–24h n=100; 1–7d n=100; 7–30d n=89. All 5 cohorts measured.
- **Active-Alive by cohort:** 0–1h 58/100 = 58.0% (Wilson 95% CI 48.2–67.2%); 1–6h 46/100 = 46.0% (36.6–55.7%); 6–24h 69/100 = 69.0% (59.4–77.2%); 1–7d 49/100 = 49.0% (39.4–58.7%); 7–30d 0/89 = 0.0% (0.0–4.1%). Total Active-Alive 222/489.
- **Medians (0–1h / 1–6h / 6–24h / 1–7d / 7–30d):** median reserve $1,348.41 / $1,297.61 / $1,331.47 / $1,331.25 / $1,528.26; median FDV $2,148.92 / $1,690.99 / $2,551.85 / $1,669.60 / $2,026.61. The 7–30d cohort: 55/89 (61.8%) still hold ≥ $1,000 reserve, but median volume_h24 $0 and median tx_h24 0 — no trades in the last 24h among the kept 89. That cohort is 89 pools from a single 2.6-minute birth slice just over 7 days old (created 2026-12-02T01:17:21Z–01:19:56Z), not a spread across 7–30 days; it is below the n=100 live target (the page-7 headroom fetch was not run) but clears the n≥30 reporting gate.
- **Venues:** pump-fun 414 (84.7%), pumpswap 26, meteora-damm-v2 23, meteora-dbc 14, letsbonk-fun 4, raydium-launchlab 3, meteora 2, stonkfun 2, raydium 1. Per-token Active-Alive (max-reserve pool per token): 222/473 = 46.9% (Wilson 95% CI 42.5–51.4%).
- **Note on `n_deduped`:** the `cohorts[].n_deduped` field in the shipped `data/latest.json` holds the post-cap count (100/100/100/100/89), not the true deduped count. The true deduped counts (raw rows per cohort fetch, keep-last by pool address, before cap/age filter) are 117/119/114/120/120. The collector (`scripts/collect.py`, fixed 10 Dec 2026) now records the true deduped count in that field; the shipped snapshot file is frozen and was NOT rewritten — do not trust its `n_deduped` values.

## 65h re-check + replication (11 Dec 2026, additive — Snapshot 1 untouched)

- **Re-check:** `GET /onchain/networks/solana/pools/{address}` once per Snapshot 1 pool (489 calls, 18:15:45–18:22:12 UTC, ≈65h after Snapshot 1). All 489 found, 0 not found (not-found pools would stay in the original denominator as their own category). **4/489 (0.82%, Wilson 95% CI 0.32–2.08%) still Active-Alive**; by original cohort 2/100, 0/100, 1/100, 1/100, 0/89 (ages at re-check ≈2.7/2.8/3.0/3.7/9.7 days). Median reserve $1,302.08, 297/489 (60.74%) ≥$1,000, median volume $0, median tx 0, 5 pools with volume ≥$10, 18 with ≥2 trades, 22 graduated/migrated. Pool status at re-check time — not token survival, not a survival curve.
- **Replication:** identical megafilter logic (30 calls), 467 pools (100/100/100/93/74), zero address overlap with Snapshot 1. Active-Alive 49.0% / 49.0% / 52.0% / 12.9% / 0.0%; Δ1h = 0.0pp vs 12.0pp in Snapshot 1; pooled Δ1h 6.0pp (107/200 vs 95/200, Newcombe 95% CI −3.77 to +15.61pp). Each cohort is again a thin birth slice at the young edge of its bin.
- **Sensitivity (Snapshot 1, recomputed, 0 calls):** Δ1h 12/16/13pp at volume floors $10/$100/$500; pump.fun-only Δ1h 5.92pp (57.65% vs 51.72%, 414 pools).
- **Collector:** `scripts/followup_replication_collect.py` (additive outputs only, never writes `latest.json`). **Independent recount:** `python3 scripts/verify_fix136.py` recomputes all of the above from the raw files → `RESULT: ALL OK`.

### Historical sample snapshot (no longer current)

- **Generated:** 2026-12-08T22:15:03Z (9 Dec 2026, 05:15 WIB), stored at `data/snapshots/20261208T221503Z.json`. **Source:** `sample` — SAMPLE data, labelled as such in the file.
- **How generated:** `python3 scripts/collect.py --sample` (3 pages of keyless `new_pools`, 60 pools fetched); regenerated 2026-12-09 with the fixed collector from the same stored rows — pool rows unchanged, methodology fields corrected to Active-Alive (see `snapshot_note`).
- **Pools:** 60 fetched, 40 raw rows stored in 0–1h (cap 40 at generation time; the current collector caps at 100 per cohort), 30 unique pools after dedup by pool address (keeping the last row per address), 27 unique tokens.
- **Cohort sizes (deduped pools):** 0–1h n=30; 1–6h n=0; 6–24h n=0; 1–7d n=0; 7–30d n=0. Cohorts other than 0–1h are **not measured** in this snapshot — their n=0 is a data limit, not a finding, and no percentage is reported for them.
- **0–1h cohort (deduped n=30):** Active-Alive 18/30 = 60.0% (Wilson 95% CI 42.3–75.4%). Raw (n=40): 24/40 = 60.0%. Legacy Alive (reserve ≥ $1,000, volume > $0, comparator only): 19/30 = 63.3% deduped. Strict Alive (volume ≥ $100, ≥ 5 trades): 12/30 = 40.0% deduped. Median reserve $1,367.50, median FDV $2,557.70 (deduped; the raw medians are $1,537.17 and $2,858.93). Reserve tiers (deduped): ≥ $100 80.0%, ≥ $1k 63.3%, ≥ $10k 16.7%, ≥ $100k 0.0%. Venues (deduped): pump-fun 19 (13 alive), meteora-damm-v2 6 (2), meteora-dbc 3 (1), pumpswap 2 (2). Per-token Active-Alive (max-reserve pool per token): 18/27.
- **Host that served it:** GeckoTerminal (`api.geckoterminal.com`) — see "Honest limits" below. All 30 deduped pools were 72–111 seconds old at snapshot time.

## How a snapshot is generated

- **Sample mode (no key):** `python3 scripts/collect.py --sample`
  Keyless `new_pools`, pages 1–3, 20 pools/page. Primary host is the
  CoinGecko Demo API (`api.coingecko.com/api/v3/onchain/...`); if it
  refuses keyless `/onchain` calls, the collector falls back to
  `api.geckoterminal.com` (CoinGecko's own onchain host, same dataset,
  keyless by design). The host used is recorded in `snapshot_note` and
  `methodology.endpoints_used`.
- **Live mode (needs Analyst key):** put the key in `.env` (copy from
  `.env.example`, never commit it) and run `python3 scripts/collect.py`.
  Calls the Pro API megafilter endpoint per cohort, pages 1–6 per cohort
  at the documented 20/page (120 raw per cohort, 30 calls total), dedup
  by pool address keeping the last row per address before the cap of
  100 pools per cohort. The snapshot is mirrored to
  `site/data/latest.json`, which is the file the page renders.

## Definitions

- **Active-Alive (headline):** `reserve_in_usd >= $1,000` AND `volume_usd.h24 >= $10` AND `tx_count_h24 >= 2` at snapshot time.
- **Legacy Alive (sensitivity comparator only, never the headline):** reserve ≥ $1,000 AND volume > $0.
- **Strict Alive (robustness check):** reserve ≥ $1,000 AND volume ≥ $100 AND tx ≥ 5.
- **Reserve tiers reported:** $100 / $1k / $10k / $100k.
- **Cohorts by pool age at snapshot time:** 0–1h, 1–6h, 6–24h, 24–168h (1–7d), 168–720h (7–30d).
- **n_deduped:** the true deduped count per cohort — raw rows for that cohort's fetch, deduped by pool address keeping the last row, before the cap and before the age filter. (The shipped `data/latest.json` still carries the old post-cap values in this field; see the note in "Current snapshot".)
- **Per-pool rows** carry: address, name, symbol, dex id, pool_created_at,
  age_hours at snapshot, reserve_in_usd, volume_h24_usd, fdv_usd,
  price_change_h24, tx_count_h24. `symbol` is null in sample mode
  (new_pools returns no token objects); live mode fills it from the
  megafilter `included` array.

## Honest limits

- **Sample mode covers only the last 48h — and in practice only the
  newest minutes.** `new_pools` lists pools newest-first, so 3 pages
  reach roughly the last hour of creations, not 48h of them. Cohorts
  older than ~1h have n=0 here: that is a data limit, not a finding
  (no survival rate is claimed for them), and no numbers were invented
  to fill the gap.
- **Keyless `/onchain` on the CoinGecko host is unreliable from shared
  cloud IPs.** On 8 Dec 2026 (22:09–22:15 UTC) it answered 200 for one
  page, then 429, then 401 ("Requests without API key are not allowed
  for this endpoint"). The collector tolerates partial fetches (it
  keeps the pages actually received and says so in the note) and falls
  back to GeckoTerminal when zero CoinGecko pages succeed. A free
  Demo key (`x-cg-demo-api-key`) or the Analyst key removes this
  flakiness; the 7d/30d cohorts are only reachable with the Analyst
  key via megafilter.
- **Point-in-time figures.** Reserve and h24 volume are as reported by
  CoinGecko at snapshot time; a pool "alive" now may be dead an hour
  later. Re-run the collector for a fresh snapshot; the site never
  calls the API from the browser.
- **Small sample (historical sample snapshot only).** The 8 Dec 2026 sample
  snapshot held n=30 deduped pools (40 raw rows), all 72–111 seconds old,
  from a single snapshot. This sample can illustrate the pipeline and the
  youngest cohort only — it cannot support claims about the decay curve.
