# Hour Zero — data

## Files

| File | What it is |
|---|---|
| `latest.json` | The current snapshot the site renders from. Schema: `generated_at`, `source`, `snapshot_note`, `cohorts[]`, `pools[]`, `methodology`. |
| `snapshots/<UTC-timestamp>.json` | Dated copy of every snapshot ever generated (same content as `latest.json` at that time). |
| `raw/<UTC-timestamp>.json` | The raw API response objects the snapshot was computed from — every figure in `latest.json` traces back to these. `{"generated_at", "source", "count", "data": [...]}`. |

## Current snapshot

- **Generated:** 2026-12-08T22:15:03Z (9 Dec 2026, 05:15 WIB)
- **Source:** `sample` — SAMPLE data, labelled as such in the file and to be badged SAMPLE on the site.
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
- **Small sample.** n=30 deduped pools (40 raw rows), all 72–111 seconds old, from a single
  snapshot. This sample can illustrate the pipeline and the youngest
  cohort only — it cannot support claims about the decay curve.
