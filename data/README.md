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
- **How generated:** `python3 scripts/collect.py --sample`
- **Pools:** 60 fetched, 40 stored (cap: 40 per cohort, newest first).
- **Cohort sizes:** 0–1h n=40; 1–6h n=0; 6–24h n=0; 1–7d n=0; 7–30d n=0.
- **0–1h cohort:** 67.5% alive (27/40), median reserve $1,537.17, median FDV $2,858.93. Venues: pump-fun 26 (73.08% alive), meteora-damm-v2 7 (42.86%), meteora-dbc 4 (50.0%), pumpswap 3 (100.0%).
- **Host that served it:** GeckoTerminal (`api.geckoterminal.com`) — see "Honest limits" below. All 60 pools were 0.02–0.031h old (1–2 minutes) at snapshot time.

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
  Calls the Pro API megafilter endpoint per cohort, pages 1–2 per cohort.

## Definitions

- **Alive:** `reserve_in_usd >= $1,000` AND `volume_usd.h24 > $0` at snapshot time.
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
- **Small sample.** n=40, all under 2 minutes old, from a single
  snapshot. This sample can illustrate the pipeline and the youngest
  cohort only — it cannot support claims about the decay curve.
