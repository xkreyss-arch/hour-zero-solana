# Hour Zero

**Do new Solana pools die in the first hour? One snapshot of 489 pools says no, not in the first hour.**

Live demo: https://xkreyss-arch.github.io/hour-zero-solana/
Repo: https://github.com/xkreyss-arch/hour-zero-solana

[![Live demo](https://img.shields.io/badge/Live-hour--zero--solana-14f195?style=for-the-badge&labelColor=0A0B0D)](https://xkreyss-arch.github.io/hour-zero-solana/)
[![Data by CoinGecko API](https://img.shields.io/badge/Data-CoinGecko_API-4aa8ff?style=for-the-badge&labelColor=0A0B0D)](https://www.coingecko.com/en/api)

Hour Zero is a data study of Solana pool survival by age, built for the CoinGecko API x Superteam "Long Tail" Hackathon, Analytics, Data and Media track, 1-15 Dec 2026. It asks one question and answers it from one snapshot. Everyone quotes the same vibe, that most new pools are gone within a week. Hour Zero asks when in that week the share alive falls, and whether the first hour is where it falls most.

## What the snapshot found

There is no first-hour cliff. Pools aged 0-1h were alive 58.0% of the time, pools aged 1-6h 46.0%. That is a 12-point gap, and the Wilson 95% confidence intervals overlap (48.2-67.2% against 36.6-55.7%), so the gap is not significant.

The curve does not fall smoothly either. It rises 23 points from 1-6h (46.0%) to 6-24h (69.0%) before falling again. The largest step in the cross-section is 49 points into the 7-30d cohort, 49.0% down to 0.0%. Read that step with care. The 7-30d cohort is 89 pools from a single 2.6-minute slice just over 7 days old, with no trades in the last 24 hours. It measures recent inactivity of one birth slice, not survival across 7-30 days.

| Pool age | Pools (n) | Active-Alive | Wilson 95% CI |
| --- | --- | --- | --- |
| 0-1h | 100 | 58.0% | 48.2-67.2% |
| 1-6h | 100 | 46.0% | 36.6-55.7% |
| 6-24h | 100 | 69.0% | 59.4-77.2% |
| 1-7d | 100 | 49.0% | 39.4-58.7% |
| 7-30d | 89 | 0.0% | 0.0-4.1% |

**Active-Alive** means a pool held at least **$1,000 of liquidity** and at least **$10 of 24h volume across at least 2 trades** at snapshot time. Every number on the site comes from the same snapshot, and every percentage shows its sample size and confidence interval. The snapshot is live: 489 pools, 473 tokens, all 5 cohorts measured, taken 9 Dec 2026 at 01:19:59 UTC from the CoinGecko Pro API (Analyst plan).

## Run it

Static site. No backend, no build step. Python 3.12 for the data collector (standard library only).

```bash
git clone https://github.com/xkreyss-arch/hour-zero-solana
cd hour-zero-solana
python3 -m http.server 8000 --directory site
# open http://localhost:8000
```

Cold clone to a served page takes under a minute (measured 42 s from GitHub on 10 Dec 2026, clone 40 s + serve 2 s). The bar we set was 5 minutes.

Serve it, do not double-click it. The page loads its snapshot (`site/data/latest.json`) over HTTP. Open `site/index.html` straight from the file manager and the browser blocks the data load, so the page shows an error instead of figures. Nothing is broken. It just needs to be served.

## How CoinGecko API is used

CoinGecko data is the whole product. Every figure on the site traces to a CoinGecko API response stored in `data/raw/`, and every screen that shows data carries the attribution "Data by CoinGecko API".

| Endpoint | Used for |
| --- | --- |
| `GET /onchain/pools/megafilter?networks=solana` (Pro API, header `x-cg-pro-api-key`, sorted by `pool_created_at_desc`, `pool_created_hour_min` / `pool_created_hour_max` per cohort) | Cohort intake. Pools grouped by age, up to 100 per cohort. Each pool's `dex` relationship identifies its venue (DEX). |
| `GET /onchain/networks/solana/new_pools` (keyless) | Sample mode. The newest Solana pools, for the youngest cohorts and for an offline demo. |

The flow is short on purpose. The collector calls the API, writes one snapshot file, and the page renders only from that file. No API key lives in the browser, and the page makes no live key calls.

```mermaid
flowchart LR
    A[CoinGecko Pro API, megafilter] --> B[scripts/collect.py]
    B --> C[data/latest.json]
    C --> D[site/data/latest.json]
    D --> E[Static site]
```

## How Solana is used

Hour Zero is built entirely on Solana on-chain data. The pools are Solana DEX pools. The tokens are Solana SPL tokens — most of them launched via Solana launchpads, though a token can also be minted and listed without any launchpad. Liquidity and volume are on-chain activity read through CoinGecko's Solana onchain endpoints (network id `solana`). Each pool links to its page on Solscan, a Solana explorer.

No wallet is needed. This is a read-only research tool, so it asks for nothing from the reader. No transaction is signed, no token is held, and no address is collected.

## What the site shows

- **Decay curve.** Share alive by cohort age, with $100 / $1k / $10k / $100k liquidity tiers. A curve is drawn only when at least 3 of the 5 cohorts each have n of 30 or more. Below that, single points only. No line, no interpolation.
- **Venue (DEX) leaderboard.** Cohort size, share alive at 1h, and median liquidity per venue. "Venue" means the DEX where a pool trades, not the launchpad that created the token. Pump.fun is the benchmark row, pinned and not ranked: 414 pools, 84.7% of the snapshot, 57.6% alive at 0-1h (n=85, 95% CI 47.0-67.6%).
- **Cohort explorer.** One row per pool (name, venue, age, liquidity, 24h volume, FDV, 24h price change) with a Solscan link. 489 unique pools, deduplicated by pool address.
- **Methodology and limitations.** Sample sizes, snapshot time, thresholds, and what the data cannot prove. All of it on the page, next to the figures.

Per-token, for context: 222 of 473 tokens are alive on their largest-reserve pool (46.9%, 95% CI 42.5-51.4%). Token identity is the base-token mint, never the name. Name collisions are real.

## How to read the numbers

A percentage is shown only when its sample is big enough to mean something. Cohort percentages need n of 30 or more. Venue percentages need n of 10 or more in the cohort, and a venue is ranked only at n of 30 or more. Medians need n of 10 or more. A cohort with no pools reads "not measured", never 0%.

Three limits matter most.

- **One snapshot, not a follow-up.** Each cohort is a different set of pools at a different age. The curve compares different pools. It does not follow one set of pools over time, so it cannot prove an individual pool's fate.
- **Survivorship bias.** Only pools CoinGecko still indexes appear in the denominator. Every "% alive" is an upper bound on true survival.
- **Pool death is not token death.** A token that migrates to another pool leaves a dead pool behind. A token that graduates leaves a dead birth pool behind. Volume can also be washed. The $10 and 2-trade bar filters dust, not fraud.

The headline depends on its threshold, and the site says so. Across all pools with reserve of $1,000 or more in this snapshot, the largest 24h volume below $10 is $9.96 and the smallest at or above $10 is $10.35, so any volume threshold in ($9.96, $10.35] gives the identical headline. Only 1 pool with volume of $10 or more has fewer than 2 trades, so the 2-trade bar rarely binds.

## Collect fresh data

```bash
# Live data: copy the env template and paste your CoinGecko Pro/Analyst key
cp .env.example .env
# edit .env: COINGECKO_API_KEY=your_key_here
python3 scripts/collect.py

# Sample mode: no key needed, builds a snapshot from the newest Solana pools.
# Plain --sample REFUSES to overwrite a live snapshot (exit 2). That guard
# protects the shipped live data. --force below overrides the guard
# deliberately. It is a no-op when no live snapshot exists.
python3 scripts/collect.py --sample --force
```

`scripts/collect.py` writes `data/latest.json` (plus a dated copy under `data/snapshots/`) and mirrors it to `site/data/latest.json`, which the page renders. Never commit API keys. Keep your key in `.env`.

## Files

```
scripts/collect.py     collector + survival metrics (stdlib only)
.env.example           API key template (never commit a real .env)
data/                  snapshots written by collect.py (latest.json, snapshots/, raw/, README.md)
site/                  static site (index.html, app.js, style.css, data/)
SPEC.md                build spec and decisions
VIDEO_SCRIPT.md        demo video script (3 min or less)
demo video             [demo-video.mp4](https://github.com/xkreyss-arch/hour-zero-solana/releases/download/demo-video-v1/demo-video.mp4) (2:33, 1080p, hosted as a release asset to keep the repo small)
```

## Built during the hackathon

This project was written from scratch during the CoinGecko x Superteam "Long Tail" hackathon period (1-15 Dec 2026). It is not based on a pre-existing project or Builder Kit recipe. The Kit was used only to learn which endpoints power which views.

The demo video is hosted as a release asset: [demo-video.mp4](https://github.com/xkreyss-arch/hour-zero-solana/releases/download/demo-video-v1/demo-video.mp4) (2:33, 1080p). Screenshots of the live build are in `screenshots/`.
