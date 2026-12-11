> **SUPERSEDED IN PART — 12 Dec 2026 (pre-submit fix round).** This spec is the
> original 9 Dec build plan, kept as the historical record. Three of its claims
> did not survive the data and must not be quoted as findings:
> 1. **"The first hour is the cliff" is falsified as stated.** The shipped
>    snapshot (9 Dec 2026 01:19 UTC, 489 pools) found no detectable first-hour
>    cliff: 58.0% alive at ≈2 min old vs 46.0% at ≈1 h old (Δ12pp, overlapping
>    Wilson 95% CIs, below the pre-registered 20pp detection bar — Scenario B1).
> 2. **Cohorts are birth-minute slices, not age ranges.** Newest-first fetching
>    sampled only the youngest minutes of each query bin; measured median ages
>    are ≈2 min / ≈1 h / ≈6 h / ≈24 h / ≈7 days. Site, README and video script
>    now label cohorts by actual age, with bin labels as secondary detail.
> 3. **The page is one frozen snapshot, not live.** All "LIVE" labels were
>    replaced by a single snapshot stamp. The Active-Alive definition also
>    superseded the one below: reserve ≥ $1,000 AND 24h volume ≥ $10 across
>    ≥ 2 trades (not volume > $0).
> Everything below this header is the original plan text, unedited.

# Hour Zero — Solana Launchpad Survival, Decided in the First Hour

**Track:** Long Tail Hackathon — Analytics, Data & Media (CoinGecko API × Superteam)
**Builder:** Naufal Fairuz Zaini (@kreysssbel, xkreyss@gmail.com)
**Deadline:** submit 15 Dec 2026 23:59 UTC = 16 Dec 06:59 WIB. Target finish: 14 Dec WIB.
**Repo:** `hour-zero-solana` (public, GitHub account xkreyss-arch) — to be created via `gh`.
**Live demo:** GitHub Pages from the repo (to be enabled).

## Why this, and why not a plain survival dashboard

The track's suggested idea #1 ("launchpad survival study, 7/30 days") is already
implemented by a public competitor entry (AfterLaunch, built 4 Dec 2026, indexed in
web search). Building the same dashboard would look derivative and lose on
Originality. Hour Zero keeps the survival question but reframes it:

**Headline question: is survival decided in the first hour?**
We measure liquidity survival as a decay curve by pool AGE — cohorts 0–1h, 1–6h,
6–24h, 1–7d, 7–30d — and show where the curve collapses. The 7d/30d survival
numbers are still in the product (the tail of the curve), so the original brief
is delivered, but the insight is new: the first hour, not day 7, is the cliff.

## Definitions (shown on the site itself, auditable)

- **Cohort:** Solana pools grouped by age at snapshot time (pool_created_at from
  CoinGecko onchain data). Age windows: 0–1h, 1–6h, 6–24h, 24–168h (1–7d),
  168–720h (7–30d).
- **Alive:** pool holds reserve_in_usd >= $1,000 AND volume_usd.h24 > $0 at
  snapshot time. Tiers also reported: >= $10k and >= $100k reserve.
- **Venue (DEX):** the pool's `dex` relationship id (e.g. pump-fun, raydium,
  orca, meteora). CoinGecko lists launchpads as DEXs; the site labels this
  "venue (DEX)" and explains that a launchpad appears as the DEX where its
  pools trade — never claim a DEX *is* a launchpad when it is not.
- **No fabricated numbers.** Every figure traces to a CoinGecko API response
  stored in `data/raw/` (collector output). Sample/demo data, if any, is
  labelled SAMPLE in the file and on the site.

## Data pipeline

- **Live mode (needs Analyst key):** `scripts/collect.py` (Python 3.12, stdlib
  only) calls Pro API `https://pro-api.coingecko.com/api/v3` with header
  `x-cg-pro-api-key: $COINGECKO_API_KEY` (from `.env`, NEVER committed):
  - `GET /onchain/pools/megafilter?networks=solana&sort=pool_created_at_desc`
    with `pool_created_hour_min` / `pool_created_hour_max` per cohort,
    `include=base_token,dex`, pages 1–2 per cohort.
  - Rate-limit aware: sleep between calls (Analyst: 500 RPM; stay well under).
- **Sample mode (no key):** `python3 scripts/collect.py --sample` builds a
  snapshot from keyless `GET https://api.coingecko.com/api/v3/onchain/networks/solana/new_pools`
  (past 48h only, 20/page, Demo 30 calls/min — sleep 2–3s between calls).
  Sample data is labelled `"source": "sample"` and the site shows a SAMPLE badge.
- **Output:** `data/latest.json` (+ dated copy `data/snapshots/`) mirrored to
  `site/data/latest.json`. The site renders ONLY from that JSON — no API key
  in the browser, no live key calls from the page.
- **Keyless-verified facts (9 Dec 2026, live probes):**
  - `new_pools` works keyless; `megafilter`, `ohlcv`, single-pool, token-pools,
    dexes, trending_pools all return 401 without a key. Megafilter is the
    only way to reach 7d/30d cohorts — the Analyst key is on the critical path.
  - Solana creates ~1 pool/sec (page 1 vs page 2 of new_pools differ by ~20s),
    so 30-day cohorts CANNOT be reached by paginating new_pools.

## Site (static, no build step, no backend)

`site/index.html` + `site/app.js` + `site/style.css`, vanilla JS, hand-rolled
SVG charts (no CDN dependency so a judge can run it offline from the repo).
Sections:
1. Hero: headline finding (computed from data, e.g. "% alive at 1h vs 30d").
2. Decay curve (SVG line/bar): % alive by cohort age, with reserve tiers.
3. Leaderboard by venue: cohort size, % alive at 1h / 24h / 7d / 30d, median reserve.
4. Cohort explorer: per-pool table (name, venue, age, reserve, h24 volume, FDV,
   price change h24) with Solscan link per pool.
5. Methodology + limitations (sample sizes, snapshot time, thresholds, what the
   data cannot prove) + "Data by CoinGecko API" attribution on every data view.

## Submission deliverables

- Public GitHub repo + live demo (GitHub Pages) + README (setup, .env.example,
  "How CoinGecko API is used", "How Solana is used", 2–4 screenshots/GIFs)
- Demo video ≤3 min (scripted; Naufal records/uploads — never faked)
- One project, one track (Analytics only). Built Dec 2026, from scratch.

## Critical path / user actions (do NOT do these for the user)

1. **NAUFAL, TODAY (9–10 Dec): claim the Analyst key** — form
   https://tally.so/r/4arjxO (deadline 12 Dec 23:59 UTC = 13 Dec 06:59 WIB).
   Fields: email (key is emailed there), name, X handle (optional),
   Superteam Earn profile link, GitHub URL (optional), country (Indonesia).
   This needs HIS email + Earn profile — I cannot sign in or submit it for him.
2. **Key handoff:** after the key arrives by email, Naufal either (a) runs
   `python3 scripts/collect.py` himself with the key in `.env` and pushes the
   generated `data/latest.json`, or (b) shares the key with me ONCE for a
   one-time fetch (I use it only in memory, never write it to disk/repo).
   Never commit `.env` or any key. `.env.example` only.
3. **Demo video:** Naufal records/uploads (script provided).
4. **Submit on Superteam Earn:** Naufal's step after final check (I do not submit).

## Schedule (WIB)

- 9 Dec: spec + repo + collector (sample mode) + site scaffold.
- 10–11 Dec: live data fetch once key exists; site complete; README; screenshots.
- 12 Dec: video script; full end-to-end verification (judge runs from README).
- 13 Dec: buffer / fixes. 14 Dec: freeze. 15 Dec: Naufal submits (deadline 16 Dec 06:59 WIB).

## Status update — 9 Dec ~05:10 WIB

- Analyst key claim: DONE. Browser submitted the Tally form with Naufal
  Fairuz Zaini, xkreyss@gmail.com, Earn profile
  https://superteam.fun/earn/t/kreysssbel, Indonesia. Confirmation:
  "You're registered for the Solana hackathon API access!". The key itself
  was NOT shown on the page; it will be emailed to xkreyss@gmail.com.
  NOTE: the browser left the track field as "Not sure yet" (not specified in
  its assignment) — informational only; our track remains Analytics, Data & Media.
- Key handling: do NOT ask the user for the key in chat. When the key is
  needed for the live fetch, use the secure flow via the parent agent.
  Never commit a real key to the repo.
- Repo: https://github.com/xkreyss-arch/hour-zero-solana (public, created 9 Dec).
- Subagents running: data collector (scripts/collect.py + sample snapshot),
  site builder (site/ against the SPEC schema with a labelled placeholder
  dataset until the real snapshot lands).
