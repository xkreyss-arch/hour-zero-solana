# Hour Zero — Is Solana Pool Survival Decided in the First Hour?

> **Serve it, don't double-click it.** This is a static site that loads its
> snapshot (`site/data/latest.json`) over HTTP. If you open `site/index.html`
> directly from your file manager (a `file://` URL), the browser blocks the
> data load and the page shows an error instead of figures — nothing is
> broken, it just needs to be served. See [Run it](#run-it) below: one
> `git clone`, one `python3 -m http.server` command, then open
> http://localhost:8000.

A data study of Solana pool survival by age, built for the **CoinGecko API ×
Superteam "Long Tail" Hackathon** (Analytics, Data & Media track, 1–15 Dec 2026).

**Live demo:** https://xkreyss-arch.github.io/hour-zero-solana/
**Repo:** https://github.com/xkreyss-arch/hour-zero-solana
**Track:** Analytics, Data & Media — one project, one track.

## The question

Everyone quotes a vibe — "most new pools are gone within a week" — but
*when* in that week does the share alive fall? Hour Zero measures liquidity
survival as a cross-sectional snapshot by pool age — cohorts aged 0–1h,
1–6h, 6–24h, 1–7 days and 7–30 days — and tests whether the first hour is
where the share alive drops most. The headline question, stated exactly:
in this snapshot, is the share alive already much lower among pools aged
1–6h than among pools aged 0–1h — and if so, by how much, with what
uncertainty?

**Active-Alive** (the headline definition) means a pool held at least
**$1,000 of liquidity** (`reserve_in_usd`) **and** at least **$10 of 24h
volume across at least 2 trades** (`volume_usd.h24 >= $10`,
`tx_count_h24 >= 2`) at snapshot time. The definition is shown on the site
itself, so every number can be audited against the snapshot in
`data/latest.json`.

**What the shipped snapshot actually measures:** the snapshot in this repo
is LIVE — n=489 pools (473 tokens), all 5 cohorts measured, from the
CoinGecko Pro API (Analyst plan), snapshot 2026-12-09T01:19:59Z.
Active-Alive at 0–1h is 58/100 = 58.0% (Wilson 95% CI 48.2–67.2%); 1–6h
46/100 = 46.0%, 6–24h 69/100 = 69.0%, 1–7d 49/100 = 49.0%, 7–30d 0/89 =
0.0%. The 7–30d cohort is 89 pools from a single 2.6-minute slice just over
7 days old with no trades in 24h — it is not a survival rate across 7–30
days. Cohort membership follows the snapshot's own per-cohort created-at
windows; the page reproduces the snapshot's cohort table exactly (see
`site/app.js`, "Cohort assignment").

## What it shows

- **Decay curve:** % alive by cohort age, with $100 / $1k / $10k / $100k
  liquidity tiers. A curve is drawn only when at least 3 of the 5 cohorts
  each have n≥30; below that, single points only — no line, no interpolation.
- **Venue (DEX) leaderboard:** cohort size, % alive at 1h, and median
  liquidity per venue, where "venue" means the DEX where a pool trades —
  not the launchpad that created the token. "Launchpad (where known)" is a
  separate, versioned mapping on the site; most venues are unknown.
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
| `GET /onchain/pools/megafilter?networks=solana` (sorted by `pool_created_at_desc`, `pool_created_hour_min` / `pool_created_hour_max` per cohort) | Cohort intake — pools grouped by age; each pool's `dex` relationship identifies its venue (DEX) |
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
# 0. Get the repo
git clone https://github.com/xkreyss-arch/hour-zero-solana
cd hour-zero-solana

# 1. Serve the site (uses the shipped snapshot in site/data/latest.json)
python3 -m http.server 8000 --directory site
# open http://localhost:8000

# 2a. Live data — copy the env template and paste your CoinGecko Pro/Analyst key
cp .env.example .env
# edit .env: COINGECKO_API_KEY=your_key_here
python3 scripts/collect.py

# 2b. ...or sample mode — no key needed, builds a snapshot from the newest
#     Solana pools so the whole pipeline runs offline. NOTE: plain --sample
#     REFUSES to overwrite a live snapshot (exit 2) — that guard protects the
#     shipped live data. --force below overrides the guard deliberately; it is
#     a no-op when no live snapshot exists, so this command works either way.
python3 scripts/collect.py --sample --force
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
