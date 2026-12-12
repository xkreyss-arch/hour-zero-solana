# Hour Zero

**65 hours later, only 4 of 489 pools still clear the alive bar (reserve ≥$1,000, 24h volume ≥$10, ≥2 trades). And no first-hour cliff in any of three snapshots.**

**Honest framing, up front:** Snapshot 1's five cohorts are five *birth-minute slices* — pools born ≈2 min, ≈1 h, ≈6 h, ≈24 h and ≈7 days before it — not five age ranges. The bin labels (0-1h … 7-30d) are the query windows only; newest-first fetching means each cohort is just the youngest minutes of its bin (slice spans 0.7–3.3 minutes). Every label below leads with the actual age. We then re-checked those same 489 pools ≈65 hours later, ran a replication snapshot with the identical method (11 Dec, 467 pools), and then a bigger one (12 Dec, 1,080 pools). Across the three snapshots we measured 2,036 distinct pools (489 + 467 + 1,080, zero overlap), plus the 489 re-checked. A second re-check of the original 489 is planned for ~14 Dec 2026 and is not yet collected. The re-check is pool status at re-check time, not token survival.

Demo: https://xkreyss-arch.github.io/hour-zero-solana/
Repo: https://github.com/xkreyss-arch/hour-zero-solana

[![Demo](https://img.shields.io/badge/Demo-hour--zero--solana-14f195?style=for-the-badge&labelColor=0A0B0D)](https://xkreyss-arch.github.io/hour-zero-solana/)
[![Data by CoinGecko API](https://img.shields.io/badge/Data-CoinGecko_API-4aa8ff?style=for-the-badge&labelColor=0A0B0D)](https://www.coingecko.com/en/api)

Hour Zero measures the share of Solana pools clearing an Active-Alive bar by birth-slice age (a cross-sectional share at measurement time, not a survival probability), for the CoinGecko API x Superteam "Long Tail" Hackathon, Analytics, Data and Media track, 1-15 Dec 2026. Everyone quotes the vibe that most new pools are gone within a week; Hour Zero measures it pool by pool — then goes back ≈65 hours later and re-checks the same pools.

## What we found

### 65 hours later: only 4 of 489 pools still clear the alive bar

We went back and checked the same 489 pools. On 11 Dec 2026 (18:15–18:22 UTC), about 65 hours after Snapshot 1, we re-queried every one of the 489 pool addresses from the 9 Dec snapshot, one by one, through the CoinGecko onchain API. All 489 were still in the index (not found: 0). **Only 4 of 489 (0.82%, 95% CI 0.32–2.08%) still met the Active-Alive bar** — at least $1,000 of reserve, at least $10 of volume in the last 24 hours, at least 2 trades. By original cohort: 2/100 (pools born 9 Dec, now ≈2.7 days old), 0/100 (≈2.8 days), 1/100 (≈3.0 days), 1/100 (≈3.7 days), 0/89 (≈9.7 days). The liquidity mostly stayed — 297 of 489 pools (60.74%) still held at least $1,000, median reserve $1,302.08 — but activity mostly stopped: median 24h volume $0, median trades 0, only 5 pools had $10 or more of 24h volume and only 18 had 2 or more trades in the last day — so “4” measures the full bar, not trading alone. Pools were 2.7–9.7 days old at re-check (mixed ages), and of the 222 pools Active-Alive in Snapshot 1, 3 still were. This is the measured status of these named pools at re-check time, not a survival rate: we did not observe the days in between, 22 pools had graduated and migrated (their token may trade in a different pool), and a quiet pool is not a dead token.

### Replication: no first-hour cliff, twice more — pooled Δ1h +2.86pp

Second snapshot, same method, 11 Dec 2026: identical collector, 467 pools. The first-hour comparison replicated as no cliff: 49.0% Active-Alive at ≈2 min old (49/100) vs 49.0% at ≈1 h old (49/100) — Δ1h = 0.0pp, against 12.0pp in Snapshot 1.

Third snapshot, same method, more than double the pools, 12 Dec 2026 (05:41 UTC / 12:41 WIB): 1,080 pools, n=220/220/200/220/220 per cohort (the 6–24h cohort hit the API's pagination ceiling at exactly 200 unique pools — the next page repeated an earlier one, so fetching stopped instead of double-counting). Δ1h replicated as 0.0pp again: 49.09% at 0–1h (108/220) vs 49.09% at 1–6h (108/220), 95% CI −9.26 to +9.26pp. Per cohort: 49.09% / 49.09% / 51.50% (103/200) / 16.82% (37/220) / 0.45% (1/220). Each cohort is still a thin birth slice minutes wide at the young edge of its bin (kept slices 3.9–11.6 minutes; median ages ≈4 min / 1.1h / 6.1h / 24.1h / 7.0 days) — bigger n narrows the interval within the slice, it does not widen bin coverage.

**Pooled across all three snapshots (9, 11, 12 Dec): 51.19% (215/420) vs 48.33% (203/420), Δ1h = +2.86pp, Newcombe 95% CI −3.89 to +9.57pp — includes 0 and excludes the 20pp bar pre-registered for calling anything a cliff** (upper bound less than half the bar). Pooling is descriptive only: same method and definition and disjoint pools, but different calendar days and birth slices; per-snapshot Δ values (12.0 / 0.0 / 0.0pp) are the primary evidence. Cohort levels still jump between snapshots (the ≈24h slice read 49.0%, 12.9% and 16.8% on three days; the oldest slice 0/89, 0/74, then 1/220 — intervals overlap, ≈0 in all three, not a revival), which is the point: single birth-minute slices are noisy, and no slice step should be read as the moment pools die.

Data as of: Snapshot 1 — 09 Dec 2026 01:19 UTC / 08:19 WIB (n=489) · Re-check of the same 489 pools — 11 Dec 2026 18:22 UTC / 12 Dec 01:22 WIB · Replication 1 — 11 Dec 2026 18:22 UTC / 12 Dec 01:22 WIB (n=467) · Replication 2 — 12 Dec 2026 05:41 UTC / 12:41 WIB (n=1,080) · Second re-check of the original 489 pools — planned ~14 Dec 2026, not yet collected. All panels are point-in-time snapshots, not live data (`data/panels-manifest.json`).

### Sensitivity: threshold and venue do not manufacture a cliff

In Snapshot 1, raising the 24h-volume floor from $10 to $100 to $500 moves Δ1h from 12pp to 16pp to 13pp — never near 20pp. Restricting to pump.fun pools only (414 of 489) shrinks Δ1h to 5.92pp (57.65% vs 51.72%).

### Solana depth: launchpads and graduation

Attributing launchpad from venue via a versioned map (pump-fun, raydium-launchlab, letsbonk-fun, stonkfun; everything else — including meteora-dbc, a shared bonding-curve program — is "unknown / AMM"), 423 of 489 pools (86.5%) sit on a known-launchpad venue, almost all Pump.fun (414; Raydium LaunchLab 3, LetsBonk.fun 4, Stonk.fun 2, unknown/AMM 66). No launchpad ranking is drawn: attribution is venue-level, not per-token proof of origin, and every launchpad except Pump.fun is below the n≥30 reporting bar (counts only on the site). By the 65h re-check, 22 of 489 pools (4.5%) had graduated and migrated (11 on pump-fun, 11 on meteora-dbc, each with a migrated destination pool); in their original birth pool, 0 of those 22 still cleared the alive bar and 0 held ≥$1,000 — the liquidity left with the migration, which is why a quiet birth pool is not a dead token.

## What Snapshot 1 found

There is no detectable first-hour cliff in Snapshot 1. Pools ≈2 min old were alive 58.0% of the time, pools ≈1 h old 46.0%. That is a 12.0-point gap, and the Wilson 95% confidence intervals overlap (48.2-67.2% against 36.6-55.7%), so the gap is not significant — and it is below the pre-registered 20pp detection bar, so this snapshot cannot distinguish "no cliff" from "a cliff smaller than ~20pp".

The profile does not fall smoothly either. It rises 23 points from ≈1 h (46.0%) to ≈6 h (69.0%) — birth-slice noise dominates any smooth decay story. The ≈7-day slice reads 0.0% (0/89), qualified in the same breath: 89 pools from a single 2.6-minute birth slice with no trades in the last 24 hours. That is recent inactivity of one slice, not a survival rate across 7-30 days (55 of those 89 pools still hold ≥$1,000).

| Actual age (median) | Query bin | Pools (n) | Active-Alive | Wilson 95% CI |
| --- | --- | --- | --- | --- |
| ≈2 min old (1.9 min) | 0-1h | 100 | 58.0% | 48.2-67.2% |
| ≈1 h old (61.7 min) | 1-6h | 100 | 46.0% | 36.6-55.7% |
| ≈6 h old (6.01 h) | 6-24h | 100 | 69.0% | 59.4-77.2% |
| ≈24 h old (24.03 h) | 1-7d | 100 | 49.0% | 39.4-58.7% |
| ≈7 days old (7.00 d) | 7-30d | 89 | 0.0% | 0.0-4.1% |

**Active-Alive** means a pool held at least **$1,000 of liquidity** and at least **$10 of 24h volume across at least 2 trades** at snapshot time. Every number on the site is computed from frozen data files (Snapshot 1, the 65h re-check, both replication snapshots, and the panels manifest for stamps), and every percentage shows its sample size and confidence interval. Snapshot 1: 9 Dec 2026 01:19 UTC · 489 pools · 473 tokens · all 5 cohorts measured, from the CoinGecko Pro API (Analyst plan). Re-check and replication 1: 11 Dec 2026. Replication 2: 12 Dec 2026. Data by CoinGecko API. Nothing here is a live feed — the page says so in its stamp.

## Run it

Static site. No backend, no build step. Python 3.12 for the data collector (standard library only).

```bash
git clone https://github.com/xkreyss-arch/hour-zero-solana
cd hour-zero-solana
python3 -m http.server 8000 --directory site
# open http://localhost:8000
```

Cold clone to a served page takes under a minute (measured 42 s from GitHub on 10 Dec 2026). Serve it, do not double-click it: the page loads its data files over HTTP, and opening `site/index.html` from the file manager blocks that load (the page shows an error instead of figures — nothing is broken).

## How CoinGecko API is used

CoinGecko data is the whole product. Every figure on the site traces to a CoinGecko API response stored in `data/raw/`, and every screen that shows data carries the attribution "Data by CoinGecko API".

| Endpoint | Used for |
| --- | --- |
| `GET /onchain/pools/megafilter?networks=solana` (Pro API, header `x-cg-pro-api-key`, sorted by `pool_created_at_desc`, `pool_created_hour_min` / `pool_created_hour_max` per cohort) | Cohort intake. Pools grouped by age, up to 100 per cohort. Each pool's `dex` relationship identifies its venue (DEX). |
| `GET /onchain/networks/solana/new_pools` (keyless) | Sample mode. The newest Solana pools, for the youngest cohorts and for an offline demo. |
| `GET /onchain/networks/solana/pools/{address}` (Pro API) | The 65h re-check: one call per Snapshot 1 pool address (489 calls, 11 Dec 2026), reading reserve, 24h volume/trades and launchpad graduation/migration status for the same named pools. |
| `GET /onchain/pools/megafilter?networks=solana` (Pro API, same parameters as Snapshot 1) | Replication 1 (30 calls, 11 Dec 2026): identical collector logic, written to a separate file — Snapshot 1 was not replaced. |
| `GET /onchain/pools/megafilter?networks=solana` (Pro API, same parameters, adaptive pages) | Replication 2 (60 calls, 12 Dec 2026): same logic, pages fetched until 220 deduped pools/cohort (6–24h ceilinged at 200 unique), 1,080 pools — Snapshot 1 was not replaced. |

The flow is short on purpose. The collectors call the API, write frozen data files, and the page renders only from those files, recomputing every panel figure from the per-pool rows. No API key lives in the browser, and the page makes no API calls of its own.

```mermaid
flowchart LR
    A[CoinGecko Pro API, megafilter + per-pool] --> B[scripts/collect.py + followup_replication_collect.py + replication2_collect.py]
    B --> C[data/latest.json + followup + replication + replication2 + panels-manifest]
    C --> D[site/data/*.json]
    D --> E[Static site]
```

## How Solana is used

Hour Zero is built entirely on Solana on-chain data. The pools are Solana DEX pools. The tokens are Solana SPL tokens — most of them launched via Solana launchpads, though a token can also be minted and listed without any launchpad. Liquidity and volume are on-chain activity read through CoinGecko's Solana onchain endpoints (network id `solana`). Each pool links to its page on Solscan, a Solana explorer.

No wallet is needed. This is a read-only research tool, so it asks for nothing from the reader. No transaction is signed, no token is held, and no address is collected.

## What the site shows

The page reads as one story, in this order; everything else is collapsed into an appendix so it stays accessible without competing with the finding.

- **Hero + share-alive profile (Snapshot 1).** The quotable finding first (4 of 489 ≈65 h later; no first-hour cliff), then share alive by actual birth-slice age (≈2 min to ≈7 days) with one Wilson 95% CI band. Curve rule (Gate 0): a line is drawn only when at least 3 of the 5 cohorts each have n of 30 or more **and** the two youngest slices (≈2 min and ≈1 h) are both measurable; below that, single points only, no interpolation. Exact values (reserve tiers $100 / $1k / $10k / $100k, CIs, suppression rules) and the cohort checklist are collapsed under the chart.
- **65 hours later (re-check + Solana depth).** The same 489 pools re-queried one by one ≈65 hours after Snapshot 1: 4/489 (0.82%, 95% CI 0.32–2.08%) still Active-Alive, 0 not found, median reserve $1,302.08, median 24h volume $0 — by original cohort, with Wilson CIs. Below it, the launchpad/graduation panel above (423/489 known-launchpad, 22 graduated/migrated). Pool status at re-check time, not token survival.
- **Replication.** Pooled Δ1h across three snapshots +2.86pp (95% CI −3.89 to +9.57pp, excludes the 20pp bar); Δ1h = 0.0pp in both the 11 Dec replication (467 pools) and the bigger 12 Dec replication (1,080 pools, per-cohort table visible), vs 12.0pp in Snapshot 1. Replication 1 detail and the sensitivity table ($10/$100/$500 floors: Δ1h 12/16/13pp; pump.fun-only 5.92pp) are collapsed under it, with honest data-as-of stamps from the panels manifest (second re-check planned ~14 Dec, not yet collected).
- **Methodology and limitations.** How it was measured and what the data cannot prove, on the page next to the figures; definitions, sample sizes, endpoints and the AfterLaunch/MemeFees comparisons are collapsed inside it.
- **Appendix (collapsed).** CoinGecko provenance (endpoints, fetch status), the venue (DEX) leaderboard — "venue" means the DEX where a pool trades, not the launchpad that created the token; Pump.fun is the pinned benchmark row, 414 pools, 84.7% of the snapshot, 57.6% alive at ≈2 min old (n=85, 95% CI 47.0-67.6%) — and the cohort explorer: one row per pool (489 unique pools, deduplicated by pool address) with a Solscan link.

Per-token, for context: 222 of 473 tokens are alive on their largest-reserve pool (46.9%, 95% CI 42.5-51.4%). Token identity is the base-token mint, never the name. Name collisions are real.

Sharing: `site/og-card.png` (1200×630, rendered from the real Snapshot 1 chart data and the 4/489 re-check) is wired as the Open Graph / Twitter card image.

## How to read the numbers

A percentage is shown only when its sample is big enough to mean something. Cohort percentages need n of 30 or more. Venue percentages need n of 10 or more in the cohort, and a venue is ranked only at n of 30 or more. Medians need n of 10 or more. A cohort with no pools reads "not measured", never 0%.

Three limits matter most.

- **Two time points, nothing in between.** Snapshot 1's curve compares different pools at different ages. The re-check follows the same 489 named pools to exactly one later instant ≈65 hours on — status at two time points, with the days in between unobserved. No survival curve, half-life or day-of-death can be read from it, and pool ages at re-check mix 2.7–9.7 days.
- **Survivorship bias.** Only pools CoinGecko still indexes appear in the denominator. Every "% alive" is a cross-sectional share among indexed pools at measurement time — not a survival probability S(t) (no event times, no censoring) — and it overstates the share alive among all pools ever created, since delisted pools are disproportionately dead.
- **Pool death is not token death.** A token that migrates to another pool leaves a dead pool behind. A token that graduates leaves a dead birth pool behind. Volume can also be washed. The $10 and 2-trade bar filters dust, not fraud.

Threshold sensitivity is on the site: across pools with reserve ≥$1,000, any 24h-volume threshold in ($9.96, $10.35] gives the identical headline, and only 1 pool with volume ≥$10 has fewer than 2 trades.

## Collect fresh data

```bash
# Fresh snapshot: copy the env template and paste your CoinGecko Pro/Analyst key
cp .env.example .env
# edit .env: COINGECKO_API_KEY=your_key_here
python3 scripts/collect.py

# Sample mode: no key needed, builds a snapshot from the newest Solana pools.
# Plain --sample REFUSES to overwrite a real (non-sample) snapshot (exit 2).
# That guard protects the shipped snapshot. --force below overrides the
# guard deliberately. It is a no-op when no real snapshot exists.
python3 scripts/collect.py --sample --force
```

`scripts/collect.py` writes `data/latest.json` (plus a dated copy under `data/snapshots/`) and mirrors it to `site/data/latest.json`, which the page renders. Never commit API keys. Keep your key in `.env`.

The 11 Dec re-check + replication 1 were collected by `scripts/followup_replication_collect.py` (489 per-pool calls + 30 megafilter calls; additive outputs only — it never writes `latest.json`). Replication 2 was collected by `scripts/replication2_collect.py` (60 megafilter calls, adaptive pages to 220/cohort; additive only, sha-checks `latest.json`); `scripts/build_panels_manifest.py` builds the data-as-of manifest, `scripts/verify_fix2.py` independently recounts replication 2 + pooled Δ1h from the raw pages (→ `RESULT: ALL OK`), and `scripts/followup2_recheck.py` is the plumbed-but-not-run second re-check for ~14 Dec (`python3 scripts/followup2_recheck.py --confirm-full`, 489 calls). As shipped it obtains the key through the author's Secure Vault surrogate, so an external re-run needs that credential step adapted to your own key handling; the endpoint logic itself is plain stdlib. `scripts/verify_fix136.py` independently recounts every re-check/replication/sensitivity figure from the raw files in `data/raw/` (no key, no network): `python3 scripts/verify_fix136.py` → `RESULT: ALL OK`.

## Files

```
scripts/collect.py     Snapshot 1 collector + metrics (stdlib only)
scripts/followup_replication_collect.py  65h re-check + replication collector (additive only)
scripts/verify_fix136.py  independent recount of re-check/replication/sensitivity from raw files
data/followup-20261211T181545Z.json     65h re-check of the same 489 pools (+ raw/ copy of responses)
data/replication-20261211T182212Z.json  replication 1 snapshot, 467 pools (+ raw/)
data/replication2-20261212T054112Z.json replication 2 snapshot, 1,080 pools (+ raw/)
data/panels-manifest.json  data-as-of stamps for every panel (nothing LIVE; followup2 pending)
scripts/replication2_collect.py / build_panels_manifest.py / verify_fix2.py / followup2_recheck.py  round-2 collectors, manifest, recount, 14 Dec re-check plumbing
.env.example           API key template (never commit a real .env)
data/                  snapshots written by collect.py (latest.json, snapshots/, raw/, README.md)
site/                  static site (index.html, app.js, style.css, og-card.png, data/)
SPEC.md                build spec and decisions
VIDEO_SCRIPT.md        demo video script (3 min or less)
demo video             [demo-video.mp4](https://github.com/xkreyss-arch/hour-zero-solana/releases/download/demo-video-v1/demo-video.mp4) (2:57, 1080p, hosted as a release asset to keep the repo small)
```

## Built during the hackathon

This project was written from scratch during the CoinGecko x Superteam "Long Tail" hackathon period (1-15 Dec 2026). It is not based on a pre-existing project or Builder Kit recipe. The Kit was used only to learn which endpoints power which views.

The demo video is hosted as a release asset: [demo-video.mp4](https://github.com/xkreyss-arch/hour-zero-solana/releases/download/demo-video-v1/demo-video.mp4) (2:57, 1080p). Screenshots of the current build are in `screenshots/`.
