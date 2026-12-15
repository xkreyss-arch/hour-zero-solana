# Hour Zero

**65 hours later, only 4 of 489 pools still clear the alive bar (reserve ≥$1,000, 24h volume ≥$10, ≥2 trades). And no first-hour cliff on pump.fun in the newborn cohorts — cross-sectional snapshots are noisier (six Δ1h as of 13 Dec 02:55 WIB: +12.0/0.0/0.0/0.0/+20.45/−1.82pp, pooled +4.91pp; one refresh hit the 20pp bar), and not in two newborn cohorts over their first hour (47.6% → 45.0%, paired −2.6pp; 50.2% → 46.0%, paired −4.2pp; pooled −3.4pp). Off pump.fun the same pools fell −21pp pooled (64→30/162), pumpswap-driven (ex-pumpswap −5.88pp) — the flat first hour is a pump.fun result, and a first-hour statement only: at +24 h the two newborn windows diverge (window 1 219/500 = 43.8%, paired −3.80pp; window 2 131/500 = 26.2%, paired −24.00pp, activity-driven with reserves broadly intact), so day-one survival depends on the birth window — and at +72 h (15 Dec) both windows are ≈0 (window 1 7/500 = 1.4%, paired −46.20pp; window 2 4/500 = 0.8%, paired −49.40pp; pooled 11/1,000 = 1.1%): the collapse to ≈0 is between +24 h and +72 h and activity-driven, reserves broadly intact — plotted as a longitudinal step chart in the demo's Newborn panel.**

Demo: https://xkreyss-arch.github.io/hour-zero-solana/ · Repo: https://github.com/xkreyss-arch/hour-zero-solana

[![Demo](https://img.shields.io/badge/Demo-hour--zero--solana-14f195?style=for-the-badge&labelColor=0A0B0D)](https://xkreyss-arch.github.io/hour-zero-solana/)
[![Data by CoinGecko API](https://img.shields.io/badge/Data-CoinGecko_API-4aa8ff?style=for-the-badge&labelColor=0A0B0D)](https://www.coingecko.com/en/api)

Hour Zero measures the share of Solana pools clearing an Active-Alive bar by birth-slice age (CoinGecko API × Superteam "Long Tail" Hackathon, Analytics, Data & Media, 1–15 Dec 2026) — pool by pool, then back ≈65 hours later to re-check the same pools.

**Honest framing, up front:** Snapshot 1's five cohorts are five *birth-minute slices* — pools born ≈2 min, ≈1 h, ≈6 h, ≈24 h and ≈7 days before it — not five age ranges. Bin labels (0-1h … 7-30d) are query windows only; newest-first fetching makes each cohort the youngest minutes of its bin (spans 0.7–3.3 min); labels lead with actual age. Across Snapshot 1 + both replications: 2,036 distinct pools (489 + 467 + 1,080, zero overlap), plus latest-snapshot refreshes (1,479 + 1,410 + 1,380 pools so far), plus the 489 re-checked, two 500-pool newborn cohorts (enrolment → +1 h → +24 h → +72 h) and an eight-slice age grid. A second re-check of the same 489 pools landed 14 Dec (≈121 h after Snapshot 1: still ≈0, 3/489 = 0.61%, 95% CI 0.21–1.79%); at +24 h (13 Dec) the windows diverge — window 1 219/500 (43.8%), paired −3.80pp vs enrolment, pump.fun flat (+0.47pp); window 2 131/500 (26.2%), paired −24.00pp, pump.fun −23.30pp, activity-driven with reserves broadly intact; pooled 489→350/1,000 (35.0%), paired −13.90pp, descriptive only, per-window primary; at +72 h (15 Dec) both windows are ≈0 — window 1 7/500 (1.4%), paired −46.20pp, window 2 4/500 (0.8%), paired −49.40pp, pooled 489→11/1,000 (1.1%), paired −47.80pp descriptive — activity-driven (reserve ≥$1k held +24 h→+72 h: 249→247 and 268→268; volume ≥$10 fell to 8 and 5). **Latest snapshot** refreshes ~3-hourly. The re-check is pool status at re-check time, not token survival.

## Screenshots

Hero/replication/mobile captured 12 Dec 2026, before the latest-snapshot refreshes; newborn panel recaptured 15 Dec 2026 with the longitudinal step chart through +72 h — the hero's pooled Δ1h (+2.86pp, 3 snapshots) has since moved to +4.91pp across six snapshots (one refresh +20.45pp, kept and flagged); the live demo and the numbers below are current. Data by CoinGecko API.

![Hour Zero hero: only 4 of 489 pools still alive after about 65 hours](screenshots/desktop-hero.png)

![Newborn cohorts panel](screenshots/desktop-newborn.png)

![Replication panel](screenshots/desktop-replication.png)

![Hour Zero on mobile](screenshots/mobile-hero.png)

## What we found

### 65 hours later: only 4 of 489 still clear the alive bar

On 11 Dec 2026 (18:15–18:22 UTC), ≈65 hours after Snapshot 1, we re-queried all 489 pool addresses one by one via the CoinGecko onchain API. All were still indexed. **Only 4 of 489 (0.82%, 95% CI 0.32–2.08%) still met the Active-Alive bar** (by cohort: 2/100, 0/100, 1/100, 1/100, 0/89; pools then ≈2.7–9.7 days old).

Liquidity mostly stayed — 297/489 (60.74%) held ≥$1,000, median reserve $1,302.08 — but activity stopped: median volume/trades 0, only 5 pools had ≥$10 volume, 18 had ≥2 trades, so "4" measures the full bar, not trading alone. Of 222 Snapshot-1-alive pools, 3 still were. Status at re-check time, not a survival rate: days between unobserved, 22 pools graduated/migrated. A quiet pool is not a dead token. Hero funnel (489 → 297 → 5 → 4) recomputed from per-pool rows.

**Second re-check, ≈121 hours on (14 Dec 2026 01:57–02:03 UTC; `data/followup2-20261214T015713Z.json`, 511 calls = 489 pools + 22 destinations): still ≈0.** All 489 still indexed; **only 3 of 489 (0.61%, 95% CI 0.21–1.79%) cleared the bar** (by cohort: 2/100, 0/100, 0/100, 1/100, 0/89; pools then 5.0–12.0 days old, median 5.28). The liquidity/activity split is unchanged: 297/489 (60.74%) held ≥$1,000 — the same count as at 65 h — median reserve $1,302.20, but median volume/trades 0, only 4 pools had ≥$10 volume and 15 had ≥2 trades. Of 222 Snapshot-1-alive pools, 2 still were; 3 of the 4 Active-Alive at 65 h still were. 22/489 had graduated/migrated; their destinations, re-queried in the same run, were 1/22 Active-Alive (median destination reserve $0.64; counts only, never merged into the 3/489). The 65 h headline stands; this is a second status point, not a survival curve — days between remain unobserved. Recount from raw: `python3 scripts/verify_followup2.py`.

### Replication: no first-hour cliff, twice more — pooled Δ1h +2.86pp

Replication 1 (11 Dec, identical collector, 467 pools): 49.0% alive at ≈2 min (49/100) vs 49.0% at ≈1 h (49/100) — Δ1h = 0.0pp, against 12.0pp in Snapshot 1. Replication 2 (12 Dec, 1,080 pools, n=220/cohort, 6–24h ceilinged at 200 unique): Δ1h = 0.0pp again (49.09% vs 49.09%, 95% CI −9.26 to +9.26pp); per cohort 49.09% / 49.09% / 51.50% / 16.82% / 0.45%. Slices are still minutes wide (3.9–11.6 min); bigger n narrows the interval, not bin coverage.

**Pooled: 51.19% (215/420) vs 48.33% (203/420), Δ1h = +2.86pp, Newcombe 95% CI −3.89 to +9.57pp.** That CI understates calendar variance: snapshots as observations give mean +4.0pp, t-interval (df=2) −13.2 to +21.2pp — **which does not exclude a 20pp cliff**. Pooling is descriptive; per-snapshot Δ (12.0 / 0.0 / 0.0pp) is primary cross-sectionally, newborn cohorts are the longitudinal test; hero forest plot shows all four vs the 20pp bar. Cohort levels jump (≈24h: 49.0%, 12.9%, 16.8%) — single slices are noisy.

### Newborn cohorts: two windows of 500 pools, enrolment → +1 hour → +24 hours → +72 hours

Youngest 500 deduped pools enrolled 12 Dec 2026 06:29:41 UTC (median age 9.2 min, range 0.2–20.3 min; ~25 indexed births/min, so 500 pools span ~20 min of births — no ≤15-min claim): **238/500 = 47.6% (95% CI 43.3–52.0%) Active-Alive at enrolment** (exposure-limited: 24h volume/trades cover minutes). Re-queried at +1 h: all 500 found, **225/500 = 45.0% (40.7–49.4%), paired −2.6pp (95% CI −4.47 to −0.73; 18 active→inactive vs 5 reverse)** — inside the pre-committed ±5pp band, nowhere near 20pp. By +1 h, 14/500 had graduated/migrated (0/14 Active-Alive on the birth address; 5/14 destinations Active-Alive; active-anywhere 230/500 = 46.0%).

Window 2, ~2 h later (08:36:00 UTC, median 11.3 min, zero overlap): **251/500 = 50.2% (45.8–54.6%) → 230/500 = 46.0% (41.7–50.4%), paired −4.20pp (−6.42 to −1.98; 27 vs 6)**; 21/500 graduated, 3/21 destinations Active-Alive. **Pooled: 489→455/1,000 = 48.9% → 45.5%, paired −3.40pp (−4.85 to −1.95)** — same sign both windows, neither near 10pp. Caveat: two windows one morning, not different days; pooled CI is within-window, no calendar variance (effective n < 1,000).

**Venue split — the headline must be venue-qualified** (`data/newborn-venue-split.json`, from per-pool rows, split by enrolment DEX, not launchpad proof): pooled pump-fun **425→425/838 = +0.00pp (95% CI −0.94 to +0.94)** vs non-pump.fun **64→30/162 = −20.99pp (−27.93 to −14.05)**, pumpswap alone 48→19/77 = −37.66pp. Replicated per window (W1: pump-fun +0.23pp, non-pump −18.92pp; W2: −0.24pp, −22.73pp). The non-pump drop is **pumpswap-driven, not a minority-venue cliff**: ex-pumpswap fell only 16→11/85 = −5.88pp (discordant 8/3), while pumpswap supplies 29 of 37 non-pump down-transitions. Pumpswap pools enrolled unlike pump.fun newborns — median reserve $11,297 pooled ($10,864 W1, $12,495 W2; pump-fun ≈$1,285), 48/77 already Active-Alive — and the median collapsed to $0.01 at +1 h. All 29 down-transition pools lost the reserve bar (21 below $1; median $21,185 → $0.01) while still passing volume/trades, and **none of the 77 pumpswap pools was graduation-flagged**, so no destination was ascertained: a birth-address reserve collapse under venue-dependent ascertainment, not demonstrated liquidity death. Non-pump n is small (74/88, pooled 162) — counts first, not a venue ranking.

**Window 1 at +24 h (13 Dec 06:30–06:36 UTC fetch, median age 24.21 h; `data/newborn-requery-24h-20261213T063000Z.json`, 515 calls):** all 500 found, **219/500 = 43.8% (95% CI 39.51–48.18%) Active-Alive, paired −3.80pp vs enrolment (95% CI −6.23 to −1.37; 29 active→inactive vs 10 reverse; McNemar exact p=0.0034)** and −1.20pp vs +1 h (225→219; 214 active at both). The first-day share holds in window 1 — no first-day cliff either. Venue split at +24 h, window 1 (paired vs enrolment): pump-fun **203→205/426 = +0.47pp (−1.25 to +2.19)**, non-pump.fun **35→14/74 = −28.38pp (−39.94 to −16.82)**, pumpswap alone **24→5/38 = −50.00pp (−65.90 to −34.10; median reserve $10,864 → $0.01, 0/38 graduation-flagged)**, non-pump ex-pumpswap 11→9/36 = −5.56pp (−18.77 to +7.65). The decline stays pumpswap-driven at one day; pump.fun stays flat. 15/500 graduated/migrated by +24 h, 5/15 destinations Active-Alive, active-anywhere 224/500 = 44.8% (secondary, never merged).

**Window 2 at +24 h (13 Dec 08:36:30–08:43:23 UTC fetch, median age 24.25 h; `data/newborn2-requery-24h-20261213T083630Z.json`, 521 calls):** all 500 found, **131/500 = 26.2% (95% CI 22.54–30.23%) Active-Alive, paired −24.00pp vs enrolment (95% CI −27.98 to −20.02; 126 active→inactive vs 6 reverse; McNemar exact p=2.5×10⁻³⁰)** and −19.80pp vs +1 h (230→131; 100 lost, 1 became). **The two windows diverge at one day** — window 1 holds (−3.80pp), window 2 falls hard (−24.00pp) — so there is no uniform first-day pattern in these cohorts and no pooled headline: pooled +24 h is 489→350/1,000 = 35.0% (32.11–38.01%), paired −13.90pp (−16.31 to −11.49; 155 vs 16), descriptive only, per-window primary, one-morning caveat with full force. Window 2's fall is **activity-driven, not a reserve collapse and not pumpswap-driven**: pools clearing the reserve bar barely moved (295 at enrolment, 269 at +1 h, 268 at +24 h; median reserve $1,283 → $1,209 → $1,192), while volume ≥$10 fell 429→267 and ≥2 trades 467→297 between +1 h and +24 h (median 24h volume $112 → $20); of the 126 pools that lost Active-Alive vs enrolment, 98 still clear the reserve bar and fail only volume/trades, 28 fail reserve. Venue split at +24 h, window 2 (paired vs enrolment): pump-fun **222→126/412 = −23.30pp (−27.60 to −19.00)**, non-pump.fun **29→5/88 = −27.27pp (−37.59 to −16.95)**, pumpswap alone **24→2/39 = −56.41pp (−71.97 to −40.85; median reserve $12,495 → $0.01, 0/39 graduation-flagged)**, non-pump ex-pumpswap 5→3/49 = −4.08pp (−13.81 to +5.65). Pooled venue split at +24 h: pump-fun 425→331/838 = −11.22pp (−13.64 to −8.80), non-pump.fun 64→19/162 = −27.78pp (−35.48 to −20.08), pumpswap 48→7/77 = −53.25pp (−64.39 to −42.11), ex-pumpswap 16→12/85 = −4.71pp (−12.63 to +3.21) — the pooled pump.fun decline is entirely window 2; window 1 pump.fun stayed flat. Why window 2 activity died on day one while window 1's did not is not ascertained from these panels (cohort composition vs calendar conditions on 12–13 Dec cannot be separated with two windows one morning apart); window 2 already enrolled with lower median volume ($97 vs $240). 21/500 graduated/migrated by +24 h, 2/21 destinations Active-Alive, active-anywhere 133/500 = 26.6% (secondary, never merged).

**Both windows at +72 h (15 Dec 2026; window 1 fetch 06:30:16–06:37:03 UTC, 517 calls, `data/newborn-requery-72h-20261215T063016Z.json`; window 2 fetch 08:36:01–08:43:17 UTC, 521 calls, `data/newborn2-requery-72h-20261215T083601Z.json`): both ≈0.** All 1,000 pools still indexed. Window 1: **7/500 = 1.4% (95% CI 0.68–2.86%) Active-Alive, paired −46.20pp vs enrolment (95% CI −50.57 to −41.83; 231 active→inactive vs 0 reverse)** — the window that held at +24 h (219/500) is ≈0 at +72 h (all 7 still-active were active at +24 h). Window 2: **4/500 = 0.8% (0.31–2.04%), paired −49.40pp (−53.78 to −45.02; 247 vs 0)**. Pooled: 489→11/1,000 = 1.1% (0.62–1.96%), paired −47.80pp (−50.90 to −44.70; 478 vs 0), descriptive only, per-window primary, one-morning caveat. **The collapse to ≈0 is a between-+24 h-and-+72 h phenomenon in these cohorts, and it is activity-driven, not a reserve collapse:** pools clearing the reserve bar barely moved from +24 h to +72 h (window 1 249→247, median reserve $950.08; window 2 268→268, median $1,193.40), while volume ≥$10 fell 450→8 (window 1) and 267→5 (window 2) and ≥2 trades fell 478→9 and 297→4 (median 24h volume/trades 0 in both). Nothing between +24 h and +72 h was observed — no day-of-death, no half-life will be fitted. Venue split at +72 h (paired vs enrolment): pooled pump-fun **425→6/838 = −50.00pp (−53.39 to −46.61)**, non-pump.fun **64→5/162 = −36.42pp (−43.83 to −29.01)**, pumpswap alone **48→3/77 = −58.44pp (−69.45 to −47.43; median reserve $11,297 → $0.01, 0/77 graduation-flagged)**, non-pump ex-pumpswap 16→2/85 = −16.47pp (−24.36 to −8.58); per window pump-fun window 1 203→3/426 = −46.95pp, window 2 222→3/412 = −53.16pp — by three days every venue is ≈0 and the venue distinction no longer matters for the alive share. Graduated/migrated by +72 h: window 1 17/500, 4/17 destinations Active-Alive, active-anywhere 11/500 = 2.2%; window 2 21/500, 1/21 destinations Active-Alive, active-anywhere 5/500 = 1.0% (secondary, never merged). The demo's [Newborn panel](https://xkreyss-arch.github.io/hour-zero-solana/#newborn-step) plots enrolment → +1 h → +24 h → +72 h as a longitudinal step chart — two windows as separate series (never pooled; pooled +72 h 11/1,000 = 1.1% is stated as descriptive only and not plotted), Wilson 95% whiskers per point, paired pp vs enrolment labelled at +72 h. A downloadable PNG is in the demo's Share section (`site/chart-step.png`). Recount: `python3 scripts/verify_newborn_horizons.py`.

An eight-slice **age grid** at one moment (12 Dec 06:30 UTC, n=120/slice, measured median ages) reads flat 40–51% from ~19 min to ~16 h, then 36.7% at ~24 h, intervals overlapping neighbours. Cross-sectional — the 16 h→24 h step compares different birth cohorts, not a decay rate — and the ~19-min slice shares 110/120 pools with newborn enrolment.

### Latest snapshot

Refreshes so far: 12 Dec 12:29 UTC, 1,479 pools, Δ1h **0.0pp** (101/220 vs 101/220); 12 Dec 15:44 UTC, 1,410 pools, Δ1h **+20.45pp** (137/220 vs 92/220) — one refresh itself hit the 20pp cliff bar, flagged per pre-commitment, panel kept. A third refresh (12 Dec 19:55 UTC, 1,380 pools) read Δ1h **−1.82pp** (112/220 vs 116/220). Pooled across all six same-method snapshots as of that refresh (Δ1h +12.0 / 0.0 / 0.0 / 0.0 / +20.45 / −1.82pp): **+4.91pp** (565/1,080 vs 512/1,080), snapshot-level t-interval (df=5) **−4.39 to +14.60pp** excludes 20pp — but with one snapshot at +20.45pp that interval is fragile; birth-slice noise is real, per-snapshot Δ stays primary, and the live panel recomputes pooled on every refresh. (An earlier pooled block dropped prior refreshes and read +8.91pp over four snapshots; root-fixed 13 Dec — collector now pools every refresh archive, verified by recount.) ≈14d slice reading above ≈7d is index forgetting, not revival (playbook §5).

Data as of: Snapshot 1 09 Dec 01:19 UTC (n=489) · re-check + replication 1 11 Dec 18:22 (467) · replication 2 12 Dec 05:41 (1,080) · newborn W1/W2 12 Dec 06:29/08:36 enrolment, +1 h re-queries (500 each), +24 h re-queries 13 Dec 06:30/08:36 UTC (500 each), +72 h re-queries 15 Dec 06:30/08:36 UTC (500 each) · age grid 12 Dec 06:30 (960) · migrated destinations 12 Dec 06:31 (22) · venue split derived (1,000) · latest-snapshot refreshes 12 Dec 12:29 (1,479) + 15:44 (1,410) + 19:55 UTC (1,380), then ~3-hourly. Second re-check 14 Dec 01:57–02:03 UTC (489 + 22 destinations). No scheduled newborn horizons remain.

### Everything collected so far: scale, refresh history, migration routes, pool checker

Across all panels (Snapshot 1, replications, both re-checks, both newborn cohorts, age grid, migrated destinations, refreshes) Hour Zero has collected **29,291 distinct Solana pools** (43,108 pool observations; 27,942 distinct base tokens; 27,636 distinct pools in cross-sectional snapshots alone) across **17 venues** (CoinGecko DEX ids). The demo's "Everything collected so far" section shows the full same-method snapshot/refresh history with stamps, n and Δ1h (refresh about every 2 hours from 13 Dec, not exactly), so cadence is checkable rather than claimed.

**Migration routes:** 60 followed pools were flagged graduated/migrated, every one exposed a destination address, and every destination was queried: meteora-dbc → meteora-damm-v2 (32 birth pools), pump-fun → pumpswap (25), bags-fm → meteora-damm-v2 (3). Destinations found 60/60, **6/60 Active-Alive at destination-query time** (mixed horizons: newborn +1 h/+24 h/+72 h destinations at last observation and the 22 followup destinations queried 12 Dec; counts only; median destination reserve $0.58). Venue is the DEX id where a pool trades — not a launchpad and not a Solana program id (program ids are not in the collected data).

**PumpSwap fate table:** of 48 newborn PumpSwap pools enrolled with reserve ≥$1,000, 29 collapsed below $1,000 within 1h: 8 show the strong LP-withdrawal pattern (reserve ≥$1,000 → <$1, still indexed, no destination, FDV preserved — consistent with proportional LP removal, not an on-chain-proven rug), 13 are still indexed near-zero without that signature (sell-off-consistent), 8 remain at $1–$999, 0 have a recorded migration destination and 0 are de-indexed. Window 1 at +24h: 19 collapsed (7/7/5); window 2 at +24h: 20 collapsed (6/12/2); window 1 at +72h: 19 collapsed (3/11/5); window 2 at +72h: 20 collapsed (3/15/2). "0 graduation-flagged" is structural — `launchpad_details` is null for every PumpSwap pool (destination venue, not a launchpad) — and a same-token search over all collected pools finds no destination holding ≥$1,000. Who removed the liquidity is not ascertained without on-chain transaction tracing. Reproduce: `python3 scripts/pumpswap_fate.py` → `data/pumpswap-fate.json` (0 new API calls).

**Search collected pools — collected data, not a live checker:** the demo searches a precomputed index of those 29,291 pools by pool address, token mint, symbol or name, showing each pool's last observation (status, reserve/volume/trades, venue, first/last seen, graduation destination where traced) with Solscan pool/token/destination links. It is **not a live checker and not coverage of every Solana pool** — a pool absent from the index was not in our collected slices, which proves nothing about it. No API key is used or exposed; the index (trimmed `site/data/collected-search.json`, ~1.9 MB; full `data/collected-index.json`) is a static derived file loaded only on first search, rebuilt after every refresh/newborn run (`scripts/build_collected_index.py`, recount `scripts/verify_collected.py`).

**Live pool checker (13 Dec, hero-adjacent on the demo):** paste any Solana pool address or token mint and the browser queries the keyless GeckoTerminal public API directly (`api.geckoterminal.com/api/v2`, CORS `Access-Control-Allow-Origin: *` verified from the GitHub Pages origin), with the DexScreener public API as fallback on error/rate-limit — no API key embedded or sent (grep-verified; the CoinGecko Analyst key never reaches client code), input validated as base58, results rendered via `textContent` only. It shows reserve, 24h volume, 24h trades, pool creation/age, venue, token symbols, Solscan links, and the frozen Active-Alive verdict (reserve ≥$1,000, 24h volume ≥$10, ≥2 trades) with each bar pass/fail, plus a comparison against the collected index when the pool is in it. Honest labeling: every result states "Live via GeckoTerminal public API" (or DexScreener fallback) with fetch time — it is **not** CoinGecko live data, and reserve/volume are that source's fields (`reserve_in_usd` / `liquidity.usd`), which can differ slightly in definition from the panels' CoinGecko fields, so a live verdict is comparable in bar, not identical in measurement. Public-API rate limits apply (HTTP 429 is shown as such, never as a verdict). Solana public RPC was evaluated (CORS works) but carries no reserve/volume, so it is not used. The frozen panels remain CoinGecko-API snapshots, untouched by the checker.

### Sensitivity and Solana depth

Raising the volume floor $10 → $100 → $500 moves Snapshot 1 Δ1h 12pp → 16pp → 13pp, never near 20pp; pump.fun-only (414/489) shrinks it to 5.92pp. **Pooled** sensitivity is less comfortable: reserve ≥$2,000 gives Δ1h +9.76pp, volume ≥$100 gives 0.00pp, pump.fun-only −3.12pp (sign flip) — the pooled estimate is definition- and venue-dependent (`data/pooled-sensitivity.json`). What survives every definition: no ≥20pp pooled point estimate, and replication 2 alone excludes 20pp within its slices.

**Robustness pack (post hoc, 13 Dec — designed after the headlines were known, so descriptive, not confirmatory; `data/methodology-robustness.json`, `scripts/methodology_robustness.py`):** across **80 alive-bar definitions** (reserve $100–$5k × volume $0–$500 × trades 1–10) the paired newborn change stays −2.27…+1.31pp on pump.fun and −24.69…−19.14pp off it (pumpswap-driven; ex-pumpswap −9.41…−4.71pp), contrast −24.45…−20.09pp; the 65 h count is 3–4/489 at every headline-adjacent bar. Venue DiD −20.99pp: within-window label permutation 0/20,000 draws as extreme (p<0.0001; exchangeability, not a causal venue effect), stratified bootstrap 95% CI −28.26…−14.20pp, base-token cluster bootstrap (951 clusters) −28.41…−13.98pp — resampling one morning creates no calendar variance. Ex-pumpswap DiD −5.88pp has bootstrap CI −13.66…+1.30pp (includes zero; not claimed). Fragility: 26 of the 37 non-pump down-transitions must flip before McNemar p≥0.05. Holm over the five pooled McNemar tests: non-pump/pumpswap <10⁻⁶, ex-pumpswap 0.45.

Launchpad from venue via a versioned map (pump-fun, raydium-launchlab, letsbonk-fun, stonkfun; else, incl. meteora-dbc, "unknown / AMM"): 423/489 (86.5%) on a known-launchpad venue, almost all Pump.fun (414). No ranking — venue-level attribution, every non-Pump.fun row below n≥30. By re-check 22 pools (4.5%) had graduated/migrated (0/22 Active-Alive/≥$1,000 in birth pool); all 22 destinations queried: **1/22 Active-Alive** (counts only; median reserve $0.64). Graduation did not rescue them at that horizon. The caveat shrinks, stays.

### Snapshot 1 curve (demoted below the stronger evidence)

58.0% alive at ≈2 min vs 46.0% at ≈1 h: 12.0pp, Wilson CIs overlapping, below the 20pp bar. The profile rises +23pp to 69.0% at ≈6 h (birth-slice noise); the ≈7-day slice reads 0.0% (0/89) — one 2.6-minute slice with no trades in 24h, recent inactivity, not a 7–30d survival rate (55/89 still hold ≥$1,000).

| Actual age (median) | Query bin | n | Active-Alive | Wilson 95% CI |
| --- | --- | --- | --- | --- |
| ≈2 min (1.9 min) | 0-1h | 100 | 58.0% | 48.2–67.2% |
| ≈1 h (61.7 min) | 1-6h | 100 | 46.0% | 36.6–55.7% |
| ≈6 h (6.01 h) | 6-24h | 100 | 69.0% | 59.4–77.2% |
| ≈24 h (24.03 h) | 1-7d | 100 | 49.0% | 39.4–58.7% |
| ≈7 days (7.00 d) | 7-30d | 89 | 0.0% | 0.0–4.1% |

**Active-Alive** = ≥$1,000 liquidity **and** ≥$10 of 24h volume across ≥2 trades at snapshot time. Every figure is recomputed from frozen per-pool rows; percentages show n and a 95% CI; no % for n<30 (cohorts) or n<10 (venues). Data by CoinGecko API.

## Run it (under a minute)

Static site, no backend, no build step. Python 3.12 (stdlib only) for collectors.

```bash
git clone https://github.com/xkreyss-arch/hour-zero-solana
cd hour-zero-solana
python3 -m http.server 8000 --directory site   # open http://localhost:8000
```

Serve it, don't double-click it: data loads over HTTP; opening `site/index.html` directly shows an error panel, not figures (by design — it never invents numbers). Appendix explorer: search pools by name/token/address (offline); CSVs in `site/data/pools-*.csv`.

## How CoinGecko API is used

CoinGecko data is the whole product; every figure traces to a stored response in `data/raw/`; every data screen carries "Data by CoinGecko API". No key in the browser, no page API calls.

| Endpoint | Used for |
| --- | --- |
| `GET /onchain/pools/megafilter?networks=solana` (Pro, `x-cg-pro-api-key`, `pool_created_at_desc`, hour windows) | Snapshot 1 + replications (30/30/60 calls); `dex` identifies venue |
| `GET /onchain/networks/solana/pools/{address}` (Pro) | 65h re-check (489 calls); second re-check ~121h (489+22 calls); newborn +1 h/+24 h/+72 h; migrated destinations (22) |
| `GET /onchain/pools/megafilter` (fractional hour windows) | Newborn enrolments (29+29 calls); age grid (53 calls) |
| `GET /onchain/networks/solana/new_pools` (keyless) | Sample mode for an offline demo |

```mermaid
flowchart LR
    A[CoinGecko Pro API] --> B[collectors in scripts/]
    B --> C[data/*.json + raw/]
    C --> D[site/data/*.json + CSV]
    D --> E[Static site]
```

## How Solana is used

Pools are Solana DEX pools; tokens are SPL tokens, mostly launchpad-born. Liquidity/volume are on-chain activity via CoinGecko's Solana endpoints (network `solana`); each pool links to Solscan. Read-only research: no wallet, no transaction, no address collected.

## How to read the numbers — three limits

- **Few time points, nothing in between.** Curve/age grid compare different pools; re-checks are later statuses per pool (65 h and ~121 h; newborn +1 h, +24 h and +72 h, two windows one morning). No survival curve, half-life, or day-of-death. Pooled Δ1h CI understates calendar variance; snapshot-level interval does not exclude 20pp.
- **Survivorship bias.** "% alive" is a share among pools CoinGecko still indexes, not S(t). Delisted (disproportionately dead) pools are missing, so it overstates aliveness.
- **Pool death ≠ token death.** Migration/graduation leaves a dead birth pool; volume can be washed; the $10/2-trade bar filters dust, not fraud. (Any volume threshold in ($9.96, $10.35] gives the identical headline.)

Per-token: 222/473 tokens alive on their largest-reserve pool (46.9%, 95% CI 42.5–51.4%). Sharing: `site/og-card.png` (1200×630) plus `site/chart-funnel.png` / `chart-forest.png` / `chart-agegrid.png` (qualifiers + source on each card; previewed in Share with a copyable embed) and X thread draft `share/x-thread.md` (author posts; never auto-posted).

## Collect fresh data / verify

```bash
cp .env.example .env        # COINGECKO_API_KEY=your_key_here (Pro/Analyst)
python3 scripts/collect.py  # fresh Snapshot 1 -> data/latest.json + site mirror
python3 scripts/collect.py --sample --force   # keyless sample (refuses to clobber real data without --force)
python3 scripts/verify_all.py      # one command: every recount below + methodology + refresh -> RESULT: ALL OK (core)
python3 scripts/verify_fix136.py   # recount re-check/replication/sensitivity -> RESULT: ALL OK
python3 scripts/verify_fix2.py     # recount replication 2 + pooled Δ1h -> RESULT: ALL OK
python3 scripts/verify_fix3.py     # recount newborn/age-grid/destinations -> RESULT: ALL OK
python3 scripts/verify_fix4.py     # recount window 2 + venue split -> RESULT: ALL OK
python3 scripts/verify_fix5.py     # recount pumpswap mechanism + share pack -> RESULT: ALL OK
python3 scripts/verify_followup2.py # recount second re-check from raw -> RESULT: ALL OK
python3 scripts/verify_fix6.py     # fix6-era qualifier surfaces; 4 checks superseded by later redesign/README growth (hero label, eyebrow span, <2,200 words) — reports those 4, rest OK
python3 scripts/refresh_snapshot.py --confirm-full && python3 scripts/build_collected_index.py && python3 scripts/verify_refresh.py && python3 scripts/verify_collected.py
```

Collectors read `COINGECKO_API_KEY` from env (`x-cg-pro-api-key`), else the author's Secure Vault surrogate (lazy import — `--help`/dry-runs work in a fresh clone with neither). Re-collections are guarded (`--confirm-full`), additive-only, never overwriting `latest.json`. Never commit a real `.env`.

## Files

```
site/         the product: index.html, app.js, style.css, og-card.png, chart-*.png, data/ (JSON + CSV)
share/        x-thread.md draft (author posts; never auto-posted)
data/         frozen snapshots + raw/ responses + snapshots/ + README.md
scripts/      collectors + verify_fix*.py recounts (stdlib only)
screenshots/  current-build screenshots (desktop/mobile)
SPEC.md, VIDEO_SCRIPT.md   build spec/decisions; demo script
demo video    release asset demo-video.mp4 (v8, 2:31, 1080p; v7 + silent pumpswap overlay) — out of tree
video-work/   final video source only (NARRATION_V7.md +v6, capture/gen v7, remotion src)
skill-reviews/  rescore5 + scheduled-runs playbook + fix reports (evidence, not product)
qa/, discussion/  QA reports; framework spec
```

Runnable product: `site/` + `data/` + `scripts/`. Production intermediates (video audio/shots, superseded narrations, early reviews/rescore rounds, QA screenshots) were archived out of the tracked tree (fix4/fix6, `git rm --cached` + `.gitignore`) — still on disk and in git history; a cold clone runs the site and recounts. Re-rendering the video means re-running capture/TTS (shipped video = release asset).

## Built during the hackathon

Written from scratch, 1–15 Dec 2026; not based on a pre-existing project or Builder Kit recipe (Kit used only to learn which endpoints power which views).
