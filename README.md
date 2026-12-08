# Hour Zero — How Solana Tokens Die in the First Hour

A data study of Solana launchpad survival, built for the **CoinGecko API ×
Superteam "Long Tail" Hackathon** (Analytics, Data & Media track, 1–15 Dec 2026).

**Live demo:** https://xkreyss-arch.github.io/hour-zero-solana/
**Track:** Analytics, Data & Media — one project, one track.

## The question

Most Solana tokens die fast. Everyone quotes "most tokens die in a week" —
but *when* exactly does the curve collapse? Hour Zero measures liquidity
survival as a decay curve by pool age — cohorts aged 0–1h, 1–6h, 6–24h,
1–7 days and 7–30 days — and shows where the cliff is. The 7-day and
30-day survival numbers are in there too (the tail of the curve); the
headline finding is whether survival is decided in the first hour.

**Alive** means a pool holds at least **$1,000 of liquidity** (`reserve_in_usd`)
**and** recorded volume in the last 24h (`volume_usd.h24 > 0`) at snapshot
time. The definition is shown on the site itself, so every number can be
audited against the snapshot in `data/latest.json`.

## What it shows

- **Decay curve:** % alive by cohort age, with $1k / $10k / $100k liquidity tiers.
- **Venue leaderboard:** per-DEX (launchpad) cohort size, % alive at 1h / 24h /
  7d / 30d, median liquidity. Venues are the DEX where a pool trades
  (CoinGecko lists launchpads as DEXs) — the site says so explicitly.
- **Cohort explorer:** per-pool rows (name, venue, age, liquidity, 24h volume,
  FDV, 24h price change) with a Solscan link per pool.
- **Methodology + limitations:** sample sizes, snapshot time, thresholds, and
  what the data cannot prove.

## Screenshots

![Hero and decay curve](screenshots/desktop-hero.png)
![Venue leaderboard](screenshots/desktop-leaderboard.png)
![Mobile view](screenshots/mobile-hero.png)

## How CoinGecko API is used

CoinGecko data is the core of the product, via the Pro API
(`https://pro-api.coingecko.com/api/v3`, header `x-cg-pro-api-key`):

| Endpoint | Used for |
| --- | --- |
| `GET /onchain/pools/megafilter?networks=solana` (sorted by `pool_created_at_desc`, `pool_created_hour_min` / `pool_created_hour_max` per cohort) | Cohort intake — pools grouped by age; each pool's `dex` relationship identifies its venue/launchpad |
| `GET /onchain/networks/solana/new_pools` (keyless) | Sample mode — the newest Solana pools, for the youngest cohorts and for offline demo |

Every screen that shows data carries the attribution **"Data by CoinGecko API"**.

## How Solana is used

Hour Zero is built entirely on **Solana on-chain data**: the pools are Solana
DEX pools, the tokens are Solana tokens born on Solana launchpads, and
liquidity/volume are on-chain activity read through CoinGecko's Solana
onchain endpoints (network id `solana`). Each pool links to its page on
Solscan, a Solana explorer. No wallet interaction is needed for a read-only
research tool, so none is forced.

## Run it

Static site — no backend, no build step. Python 3.12 for the data collector
(stdlib only).

```bash
# 1. Serve the site (uses the shipped snapshot in site/data/latest.json)
python3 -m http.server 8000 --directory site
# open http://localhost:8000

# 2a. Live data — copy the env template and paste your CoinGecko Pro/Analyst key
cp .env.example .env
# edit .env: COINGECKO_API_KEY=your_key_here
python3 scripts/collect.py

# 2b. ...or sample mode — no key needed, builds a snapshot from the newest
#     Solana pools so the whole pipeline runs offline
python3 scripts/collect.py --sample
```

`scripts/collect.py` writes `data/latest.json` (plus a dated copy under
`data/snapshots/`) and mirrors it to `site/data/latest.json`, which the page
renders. **Never commit API keys** — keep your key in `.env` and share an
`.env.example` instead.

## Layout

```
scripts/collect.py     collector + survival metrics (stdlib only)
.env.example           API key template (never commit a real .env)
data/                  snapshots written by collect.py (latest.json, snapshots/, README.md)
site/                  static site (index.html, app.js, style.css, data/)
SPEC.md                build spec and decisions
VIDEO_SCRIPT.md        demo video script (≤3 min)
```

## Built during the hackathon

This project was written from scratch during the CoinGecko × Superteam
"Long Tail" hackathon period (1–15 Dec 2026). It is not based on any
pre-existing project or Builder Kit recipe (the Kit was used only to learn
which endpoints power which views).
