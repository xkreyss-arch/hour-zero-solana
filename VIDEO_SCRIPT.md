# Demo video script — Hour Zero (≤ 3 minutes)

Record a screen capture with voiceover (phone or laptop mic is fine).
Keep it under 3:00. Suggested timing:

## 0:00–0:20 — Hook
Show the live site hero.
> "Every day, thousands of tokens launch on Solana. Everyone says most of
> them die in a week — but nobody says *when*. Hour Zero measures exactly
> that: we follow whole launch cohorts from birth and watch their liquidity
> decay, hour by hour."

## 0:20–1:00 — The decay curve
Scroll to the decay curve; point at the cohorts.
> "These are real pools from the CoinGecko API, grouped by age — one hour
> old, six hours, one day, seven days, thirty days. A token counts as alive
> if its pool still holds at least a thousand dollars of liquidity and traded
> in the last 24 hours. Watch the curve: [read the two or three numbers off
> the live chart — e.g. % alive at 1 hour vs at 24 hours vs at 30 days].
> The cliff isn't day seven. It's [hour/day X, as the data shows]."

## 1:00–1:40 — By venue
Scroll to the venue leaderboard.
> "Split by venue — Pump.fun, Raydium, Orca, Meteora — the picture changes.
> [Name the best and worst venue by 7-day survival from the live table.]
> Same market, same week, very different survival."

## 1:40–2:20 — Drill down + methodology
Open the cohort explorer; click one pool, show its Solscan link.
> "Every number traces back to a pool you can check — here's one, on
> Solscan. And the method is on the page: thresholds, sample sizes, snapshot
> time, and what the data can't prove. No invented numbers."

## 2:20–2:50 — How it's built
Show the repo briefly (README + scripts/collect.py + data/latest.json).
> "It's a static site — no backend. The collector pulls CoinGecko's onchain
> megafilter by pool age, and the site renders the snapshot. Data by
> CoinGecko API, on Solana."

## 2:50–3:00 — Close
Back to the hero.
> "Hour Zero — Solana launchpad survival, decided in the first hour.
> Built for the Long Tail Hackathon, Analytics track."

## Recording notes
- Record at 1080p, capture the live demo site (not slides).
- Read the numbers OFF the live chart — do not quote numbers from this
  script; the script's bracketed numbers must be replaced with the actual
  snapshot values before recording.
- Upload to YouTube (unlisted is fine) or Loom; the link must be viewable
  by anyone with the link.
