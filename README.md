# Hour Zero

**65 hours later, only 4 of 489 pools still clear the alive bar (reserve ≥$1,000, 24h volume ≥$10, ≥2 trades). And no first-hour cliff on pump.fun — not in three snapshots, and not in two newborn cohorts over their first hour (47.6% → 45.0%, paired −2.6pp; 50.2% → 46.0%, paired −4.2pp; pooled −3.4pp). Off pump.fun the same pools fell −21pp pooled (64→30/162) — the flat first hour is a pump.fun result.**

Demo: https://xkreyss-arch.github.io/hour-zero-solana/ · Repo: https://github.com/xkreyss-arch/hour-zero-solana

[![Demo](https://img.shields.io/badge/Demo-hour--zero--solana-14f195?style=for-the-badge&labelColor=0A0B0D)](https://xkreyss-arch.github.io/hour-zero-solana/)
[![Data by CoinGecko API](https://img.shields.io/badge/Data-CoinGecko_API-4aa8ff?style=for-the-badge&labelColor=0A0B0D)](https://www.coingecko.com/en/api)

Hour Zero measures the share of Solana pools clearing an Active-Alive bar by birth-slice age, for the CoinGecko API × Superteam "Long Tail" Hackathon (Analytics, Data & Media, 1–15 Dec 2026). Hour Zero measures it pool by pool — then goes back ≈65 hours later and re-checks the same pools.

**Honest framing, up front:** Snapshot 1's five cohorts are five *birth-minute slices* — pools born ≈2 min, ≈1 h, ≈6 h, ≈24 h and ≈7 days before it — not five age ranges. Bin labels (0-1h … 7-30d) are query windows only; newest-first fetching means each cohort is just the youngest minutes of its bin (slice spans 0.7–3.3 minutes). Every label leads with actual age. Across three snapshots we measured 2,036 distinct pools (489 + 467 + 1,080, zero overlap), plus the 489 re-checked, two 500-pool newborn cohorts followed from enrolment to +1 h, and an eight-slice age grid. A second re-check of the original 489 is planned for ~14 Dec 2026; newborn +24 h/+72 h re-queries are scheduled (below). None of those are collected yet. The re-check is pool status at re-check time, not token survival.

## What we found

### 65 hours later: only 4 of 489 still clear the alive bar

On 11 Dec 2026 (18:15–18:22 UTC), ≈65 hours after Snapshot 1, we re-queried every one of the 489 pool addresses one by one through the CoinGecko onchain API. All 489 were still indexed (not found: 0). **Only 4 of 489 (0.82%, 95% CI 0.32–2.08%) still met the Active-Alive bar.** By original cohort: 2/100, 0/100, 1/100, 1/100, 0/89 (pools then ≈2.7–9.7 days old).

Liquidity mostly stayed — 297 of 489 (60.74%) still held ≥$1,000, median reserve $1,302.08 — but activity mostly stopped: median 24h volume $0, median trades 0, only 5 pools had ≥$10 of 24h volume and only 18 had ≥2 trades, so "4" measures the full bar, not trading alone. Of the 222 pools Active-Alive in Snapshot 1, 3 still were. This is measured status at re-check time, not a survival rate: the days in between were not observed, and 22 pools had graduated/migrated (their token may trade elsewhere). A quiet pool is not a dead token. The site hero shows this as a funnel (489 → 297 → 5 → 4), recomputed from per-pool rows.

### Replication: no first-hour cliff, twice more — pooled Δ1h +2.86pp

Replication 1 (11 Dec, identical collector, 467 pools): 49.0% alive at ≈2 min (49/100) vs 49.0% at ≈1 h (49/100) — Δ1h = 0.0pp, against 12.0pp in Snapshot 1.

Replication 2 (12 Dec, 1,080 pools, n=220/220/200/220/220; the 6–24h cohort hit the API pagination ceiling at exactly 200 unique pools): Δ1h = 0.0pp again (49.09% vs 49.09%, 95% CI −9.26 to +9.26pp). Per cohort: 49.09% / 49.09% / 51.50% / 16.82% / 0.45%. Slices are still minutes wide (3.9–11.6 min); bigger n narrows the interval, not bin coverage.

**Pooled across all three snapshots: 51.19% (215/420) vs 48.33% (203/420), Δ1h = +2.86pp, Newcombe 95% CI −3.89 to +9.57pp.** That pooled-binomial CI understates calendar variance: treating snapshots as the observations gives mean +4.0pp, 95% t-interval (df=2) −13.2 to +21.2pp — **which does not exclude a 20pp cliff**. Pooling is descriptive; per-snapshot Δ (12.0 / 0.0 / 0.0pp) is primary cross-sectionally, and the newborn cohorts below are the longitudinal first-hour test. The site hero plots all four as a forest plot with CI whiskers and the 20pp bar marked. Cohort levels jump between snapshots (≈24h slice: 49.0%, 12.9%, 16.8%) — single slices are noisy.

### Newborn cohorts: two windows of 500 pools, enrolment → +1 hour

The youngest 500 deduped Solana pools enrolled 12 Dec 2026 06:29:41 UTC (median age 9.2 min, range 0.2–20.3 min; ~25 indexed births/min means 500 pools span ~20 min of births, so no ≤15-min claim): **238/500 = 47.6% (95% CI 43.3–52.0%) Active-Alive at enrolment** — exposure-limited, since 24h volume/trades cover minutes of lifetime. Re-queried one by one at +1 h (07:29:41 UTC): all 500 found, **225/500 = 45.0% (40.7–49.4%), paired change −2.6pp (95% CI −4.47 to −0.73; 18 active→inactive vs 5 inactive→active)**. Inside the pre-committed ±5pp band: no first-hour cliff in the same pools; the small decline is distinguishable from 0 paired and nowhere near 20pp. By +1 h, 14/500 had graduated/migrated (0/14 Active-Alive on the birth address; 5/14 destinations Active-Alive; counting active-anywhere separately, 230/500 = 46.0%).

Window 2, same method ~2 h later (enrolled 12 Dec 08:36:00 UTC, median age 11.3 min, range 0.05–17.6 min, zero address overlap with window 1): **251/500 = 50.2% (45.8–54.6%) at enrolment → 230/500 = 46.0% (41.7–50.4%) at +1 h, paired −4.20pp (95% CI −6.42 to −1.98; 27 active→inactive vs 6 reverse)**; 21/500 graduated, 3/21 destinations Active-Alive. **Pooled over the two windows: 489→455/1,000 = 48.9% → 45.5%, paired −3.40pp (95% CI −4.85 to −1.95)** — same sign in both windows, neither anywhere near a 10pp fall or 20pp cliff. Caveat, next to the pooled number: two windows ~2 h apart on one morning (12 Dec), not different days; the pooled CI is a within-window interval and does not capture calendar/day variance (effective n < 1,000). Per-window deltas are the primary evidence; no multi-day replication is claimed.

**Venue split — the headline must be venue-qualified** (`data/newborn-venue-split.json`, recomputed from per-pool rows, split by enrolment DEX, not launchpad proof): pooled pump-fun **425→425/838 = +0.00pp (95% CI −0.94 to +0.94)** vs non-pump.fun **64→30/162 = −20.99pp (−27.93 to −14.05)**, pumpswap alone 48→19/77 = −37.66pp. It replicated per window — window 1: pump-fun 203→204/426 (+0.23pp), non-pump 35→21/74 (−18.92pp), pumpswap 24→13/38; window 2: pump-fun 222→221/412 (−0.24pp), non-pump 29→9/88 (−22.73pp), pumpswap 24→6/39. The flat first hour is a dominant-venue (pump.fun) result, and the non-pump drop is **pumpswap-driven, not a minority-venue cliff**: non-pump excluding pumpswap fell only 16→11/85 = −5.88pp pooled (discordant 8/3; W1 11→8/36, W2 5→3/49), while pumpswap supplies 29 of the 37 non-pump down-transitions. Characterising that drop from the per-pool rows (`pumpswap_mechanism` in `data/newborn-venue-split.json`): pumpswap pools enrolled unlike pump.fun newborns — median reserve $11,297 pooled at enrolment ($10,864 W1, $12,495 W2; pump-fun median ≈$1,285) with 48/77 already Active-Alive — and the median reserve collapsed to $0.01 at +1 h ($3.28 W1, $0.01 W2). All 29 down-transition pools lost the ≥$1,000 reserve bar (21 fell below $1; their median reserve went $21,185 → $0.01) while still passing the volume and trade bars, and **none of the 29 — indeed none of the 77 pumpswap pools — was graduation-flagged**, so no migrated destination was ascertained or queried for them. The −20.99pp is therefore a birth-address reserve-collapse endpoint under venue-dependent destination ascertainment, not demonstrated liquidity death; active-anywhere is unknown exactly where the drop is. Non-pump n is small (74/88, pooled 162) — counts first, not a precise rate or a venue ranking; venue mix and graduation are confounders.

**Scheduled, not collected:** window 1 +24 h 13 Dec 06:29:41 UTC and +72 h 15 Dec 06:29:41 UTC (`python3 scripts/newborn_requery.py --at 24h|72h --prefix newborn --enrol data/newborn-enrol-20261212T062941Z.json`); window 2 +24 h 13 Dec 08:36:00 UTC and +72 h 15 Dec 08:36:00 UTC (`--prefix newborn2 --enrol data/newborn2-enrol-20261212T083600Z.json`). No half-life will be fitted.

An eight-slice **age grid** at one moment (12 Dec 06:30 UTC, n=120/slice, labelled by measured median age) reads flat 40–51% from ~19 min to ~16 h, then 36.7% at ~24 h, all intervals overlapping neighbours. Cross-sectional — the 16 h→24 h step compares different birth cohorts, not a decay rate — and the ~19-min slice shares 110/120 pools with the newborn enrolment.

Data as of: Snapshot 1 — 09 Dec 01:19 UTC (n=489) · Re-check — 11 Dec 18:22 UTC · Replication 1 — 11 Dec 18:22 UTC (n=467) · Replication 2 — 12 Dec 05:41 UTC (n=1,080) · Newborn W1 enrolment/+1 h — 12 Dec 06:29/07:36 UTC (n=500) · Newborn W2 — 12 Dec 08:36/09:42 UTC (n=500) · Venue split — derived, n=1,000 · Age grid — 12 Dec 06:30 UTC (n=960) · Migrated destinations — 12 Dec 06:31 UTC (n=22) · Pending: newborn +24 h/+72 h, second re-check ~14 Dec. All panels are frozen snapshots, not live data (`data/panels-manifest.json`, 17 panels).

### Sensitivity and Solana depth

Raising the 24h-volume floor $10 → $100 → $500 moves Snapshot 1 Δ1h 12pp → 16pp → 13pp, never near 20pp. Pump.fun-only (414 of 489) shrinks Δ1h to 5.92pp. **Pooled** sensitivity is less comfortable and we say so: reserve ≥$2,000 gives pooled Δ1h +9.76pp, volume ≥$100 gives 0.00pp, pump.fun-only gives −3.12pp (sign flip) — the pooled point estimate is definition- and venue-dependent (`data/pooled-sensitivity.json`). What survives every definition: no ≥20pp pooled point estimate, and replication 2 alone excludes 20pp within its slices.

Attributing launchpad from venue via a versioned map (pump-fun, raydium-launchlab, letsbonk-fun, stonkfun; everything else — including meteora-dbc — is "unknown / AMM"), 423 of 489 pools (86.5%) sit on a known-launchpad venue, almost all Pump.fun (414). No launchpad ranking: attribution is venue-level, and every non-Pump.fun row is below the n≥30 bar. By re-check, 22 pools (4.5%) had graduated/migrated; in their birth pool 0/22 still cleared the bar and 0 held ≥$1,000 — liquidity left with the migration. We then queried all 22 destination pools (12 Dec 06:31 UTC): 22/22 found, **1/22 Active-Alive** (counts only, n<30; median reserve $0.64) — graduation did not rescue these tokens at that horizon. The caveat shrinks, stays.

### Snapshot 1 curve (demoted below the stronger evidence)

58.0% alive at ≈2 min vs 46.0% at ≈1 h: a 12.0pp gap, Wilson CIs overlapping (48.2–67.2% vs 36.6–55.7%), below the 20pp bar. The profile rises +23pp to 69.0% at ≈6 h (birth-slice noise), and the ≈7-day slice reads 0.0% (0/89) — one 2.6-minute slice with no trades in the last 24h, recent inactivity, not a 7–30d survival rate (55 of those 89 still hold ≥$1,000).

| Actual age (median) | Query bin | n | Active-Alive | Wilson 95% CI |
| --- | --- | --- | --- | --- |
| ≈2 min (1.9 min) | 0-1h | 100 | 58.0% | 48.2–67.2% |
| ≈1 h (61.7 min) | 1-6h | 100 | 46.0% | 36.6–55.7% |
| ≈6 h (6.01 h) | 6-24h | 100 | 69.0% | 59.4–77.2% |
| ≈24 h (24.03 h) | 1-7d | 100 | 49.0% | 39.4–58.7% |
| ≈7 days (7.00 d) | 7-30d | 89 | 0.0% | 0.0–4.1% |

**Active-Alive** = ≥$1,000 liquidity **and** ≥$10 of 24h volume across ≥2 trades at snapshot time. Every site figure is recomputed from frozen per-pool rows; every percentage shows n and a 95% CI; no % for n<30 (cohorts) or n<10 (venues). Data by CoinGecko API.

## Run it (under a minute)

Static site, no backend, no build step. Python 3.12 (stdlib only) for collectors.

```bash
git clone https://github.com/xkreyss-arch/hour-zero-solana
cd hour-zero-solana
python3 -m http.server 8000 --directory site   # open http://localhost:8000
```

Serve it, don't double-click it: the page loads data over HTTP; opening `site/index.html` directly shows an error panel instead of figures (by design — it never invents numbers). In the appendix explorer you can search pools by name/token/address (client-side, offline) and download pool-level CSVs (`site/data/pools-*.csv`, generated from the shipped JSON).

## How CoinGecko API is used

CoinGecko data is the whole product; every figure traces to a stored API response in `data/raw/`, and every data screen carries "Data by CoinGecko API". No API key lives in the browser; the page makes no API calls.

| Endpoint | Used for |
| --- | --- |
| `GET /onchain/pools/megafilter?networks=solana` (Pro, `x-cg-pro-api-key`, `pool_created_at_desc`, hour windows per cohort) | Snapshot 1 + both replications (30/30/60 calls); `dex` identifies venue |
| `GET /onchain/networks/solana/pools/{address}` (Pro) | 65h re-check (489 calls); newborn +1 h re-queries (500 + 14 and 500 + 21 destinations); migrated destinations (22) |
| `GET /onchain/pools/megafilter` (fractional hour windows) | Newborn enrolments (29 + 29 calls); age grid, 8 slices (53 calls) |
| `GET /onchain/networks/solana/new_pools` (keyless) | Sample mode for an offline demo |

```mermaid
flowchart LR
    A[CoinGecko Pro API] --> B[scripts/collect.py + followup/replication collectors]
    B --> C[data/*.json + raw/]
    C --> D[site/data/*.json + CSV]
    D --> E[Static site]
```

## How Solana is used

Pools are Solana DEX pools; tokens are SPL tokens, mostly launchpad-born. Liquidity/volume are on-chain activity via CoinGecko's Solana endpoints (network `solana`); each pool links to Solscan. Read-only research: no wallet, no transaction, no address collected.

## How to read the numbers — three limits

- **Few time points, nothing in between.** The curve/age grid compare different pools at different ages; re-checks are one later status per named pool (65 h; newborn +1 h in two windows one morning, with +24 h/+72 h scheduled). No survival curve, half-life, or day-of-death. The pooled Δ1h CI understates calendar variance — the snapshot-level interval does not exclude 20pp.
- **Survivorship bias.** "% alive" is a cross-sectional share among pools CoinGecko still indexes — not S(t). Delisted (disproportionately dead) pools are missing, so it overstates aliveness.
- **Pool death ≠ token death.** Migration/graduation leaves a dead birth pool; volume can be washed; the $10/2-trade bar filters dust, not fraud. (Any volume threshold in ($9.96, $10.35] gives the identical headline.)

Per-token context: 222 of 473 tokens alive on their largest-reserve pool (46.9%, 95% CI 42.5–51.4%). Sharing: `site/og-card.png` (1200×630) wired as OG/Twitter image, plus standalone chart PNGs `site/chart-funnel.png` / `site/chart-forest.png` / `site/chart-agegrid.png` (qualifiers + source on each card, linked from the site's Share section with a copyable embed snippet) and an X thread draft at `share/x-thread.md` (draft only — posted by the author, never auto-posted).

## Collect fresh data / verify

```bash
cp .env.example .env        # COINGECKO_API_KEY=your_key_here (Pro/Analyst)
python3 scripts/collect.py  # fresh Snapshot 1 -> data/latest.json + site mirror
python3 scripts/collect.py --sample --force   # keyless sample (refuses to clobber real data without --force)
python3 scripts/verify_fix136.py   # recount re-check/replication/sensitivity from raw/ -> RESULT: ALL OK
python3 scripts/verify_fix2.py     # recount replication 2 + pooled Δ1h -> RESULT: ALL OK
python3 scripts/verify_fix3.py     # recount newborn/age-grid/destinations/sensitivity -> RESULT: ALL OK
python3 scripts/verify_fix4.py     # recount window 2 + venue split + pooled -> RESULT: ALL OK
python3 scripts/verify_fix5.py     # recount pumpswap mechanism + ex-pumpswap + share pack -> RESULT: ALL OK
python3 scripts/newborn_requery.py --at 24h --prefix newborn --enrol data/newborn-enrol-20261212T062941Z.json    # 13 Dec 06:29:41 UTC
python3 scripts/newborn_requery.py --at 24h --prefix newborn2 --enrol data/newborn2-enrol-20261212T083600Z.json  # 13 Dec 08:36:00 UTC
python3 scripts/newborn_requery.py --at 72h --prefix newborn --enrol data/newborn-enrol-20261212T062941Z.json    # 15 Dec 06:29:41 UTC
python3 scripts/newborn_requery.py --at 72h --prefix newborn2 --enrol data/newborn2-enrol-20261212T083600Z.json  # 15 Dec 08:36:00 UTC
```

Collectors read the key from `COINGECKO_API_KEY` env when set (`x-cg-pro-api-key` header), else the author's Secure Vault surrogate (lazy import — `--help`/dry-runs work in a fresh clone with neither). Full re-collections are guarded (`--confirm-full`; `--help`/`--dry-run` make no calls). They are additive-only and never overwrite `latest.json`. Never commit a real `.env`.

## Files

```
site/            the product: index.html, app.js, style.css, og-card.png, chart-*.png, data/ (JSON + CSV mirrors)
share/           x-thread.md draft (author posts; never auto-posted)
data/            frozen snapshots (latest, followup, replication, replication2, newborn W1+W2 enrol/+1h, newborn-venue-split, agegrid, migrated-destinations, pooled-sensitivity, panels-manifest), raw/ responses, snapshots/, README.md
scripts/         collectors + verify_fix136.py / verify_fix2.py / verify_fix3.py / verify_fix4.py recounts (stdlib only)
screenshots/     current-build screenshots (desktop/mobile)
SPEC.md, VIDEO_SCRIPT.md   build spec/decisions; demo script
demo video       release asset demo-video.mp4 (v7, 2:31, 1080p; two newborn windows + venue qualification, reframed captures, explorer search clip) — kept out of the repo tree
video-work/      final video source only: NARRATION_V7.md (+v6), capture-v7/gen-*-v7, remotion/ src+config
skill-reviews/   rescore + fix-round evidence reports the fixes were measured against (evidence, not product)
qa/              final + fix-round QA reports
discussion/      framework spec (§5–§9 rules)
```

The runnable product is `site/` + `data/` + `scripts/`. Production intermediates (video audio/shots/frames, superseded narrations/captures, early skill reviews, QA screenshots) were archived out of the tracked tree in fix4 via `git rm --cached` + `.gitignore` — they remain on disk locally and in git history, and a cold clone still runs the site and recounts; re-rendering the video from a clone means re-running capture/TTS (the shipped video is the release asset).

## Built during the hackathon

Written from scratch during 1–15 Dec 2026; not based on a pre-existing project or Builder Kit recipe (the Kit was used only to learn which endpoints power which views).
