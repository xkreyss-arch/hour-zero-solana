> **LABEL UPDATE — 12 Dec 2026 (pre-submit fix round).** The site no longer
> shows any "LIVE" badge: the hero carries one snapshot stamp ("Snapshot
> 9 Dec 2026 01:19 UTC · 489 pools · Data by CoinGecko API"), and cohorts are
> labelled by actual sampled age (≈2 min / ≈1 h / ≈6 h / ≈24 h / ≈7 days old),
> with query-bin labels (0–1h … 7–30d) as secondary detail only. Any beat,
> lower-third or pre-flight text below that expects a LIVE badge or bin-first
> labels is stale against the current build. The sample-state beats below are
> otherwise unchanged as the historical record of that branch.
>
> **SUPERSEDED — 10 Dec 2026 (M7).** This script is the SAMPLE-STATE branch only (n=30 pools, 60.0% Active-Alive at 0–1h). It is superseded by `video-work/NARRATION_LIVE.md` for the live demo. Its pre-flight check — demanding the hero read SAMPLE 60.0% — must NOT be followed against the live demo (which shows LIVE, n=489 pools, 58.0%); following it literally would halt recording. Kept as the historical record of the sample-state branch.
>
# Demo video script — Hour Zero (target 2:40 + 0:20 slack, hard limit 3:00)

Sample-state branch only. This script is written for the SHIPPED SAMPLE
snapshot (n=30 pools, 1 of 5 cohorts measured, no curve). If full live data
arrives, RE-RECORD the whole video from the live snapshot — do not splice
full-data narration over sample footage.

Record a screen capture with voiceover (phone or laptop mic is fine).
Record the LIVE demo at https://xkreyss-arch.github.io/hour-zero-solana/ — never
`file://` — BUT ONLY after the pre-flight check in
discussion/video-storyboard.md passes (hero must read SAMPLE — n=30 pools ·
1 OF 5 COHORTS, 60.0% Active-Alive at 0–1h, pools 72–111s old). If the live
page shows any other numbers, STOP: the deployment is stale — serve the
current repo locally (`python3 -m http.server 8000 --directory site`, open
http://localhost:8000) and report the stale deploy. The SAMPLE badge must be
in frame for beats 1–5.

**Numbers come from the screen, never from memory.** Every bracketed number
below means: read that number off the chart/table on screen while recording.
The "Numbers on screen" box at the end lists what the current sample shows
so you can check you are reading the right row — if the snapshot has
changed, use the numbers on screen, not the ones in that box.

If any beat overruns, cut beats 6–7 first — never beats 3, 4, 5 or 8, and
never the 0:20 slack.

## Beat 1 — 0:00–0:12 — Hook
Show the live site hero, SAMPLE badge visible.
> "Every day, new pools appear on Solana. Everyone quotes a
> vibe about how fast they go quiet — but nobody says when the share alive
> falls. Hour Zero measures it, honestly, starting from one age slice."

## Beat 2 — 0:12–0:32 — Method lead
Stay on the hero for the first half; point at the stat row and the cohort checklist.
Mid-beat, scroll down to the decay section and point at the chart note —
"Alive (Active-Alive) means reserve ≥ $1,000 and 24h volume ≥ $10 across at
least 2 trades" — while reading the thresholds, so the numbers are on screen
as you say them. (The thresholds are printed in the chart note and the
methodology Definitions card, not in the hero — do not read them over the hero.)
> "One snapshot from the CoinGecko API. Pools grouped by age at snapshot
> time. A pool counts as Active-Alive if it holds at least a thousand
> dollars of liquidity, and at least ten dollars of 24-hour volume across
> at least two trades. Every percentage carries its sample size and a 95%
> confidence interval."

## Beat 3 — 0:32–0:42 — Curve beat (sample state, 10 seconds)
Scroll to the decay curve; show the single-point marker strip and the
hatched "not measured" band.
> "There is no curve yet. Thirty pools, seventy-two to one hundred eleven
> seconds old — n equals thirty. We will not draw a line through one age
> slice and call it a trend."

## Beat 4 — 0:42–1:07 — Methodology + audit
Scroll to the methodology section; point at the definitions and the
sensitivity table.
> "The method is on the page: thresholds, sample sizes, snapshot time.
> The headline share alive at 0 to 1 hour is [read the % off the sensitivity
> table — with its n and confidence interval]. The sensitivity table repeats
> it at a hundred- and a five-hundred-dollar volume floor — the finding does
> not depend on one threshold."

## Beat 5 — 1:07–1:27 — Live-fetch / provenance
Scroll to the provenance strip; point at the snapshot time, the endpoints,
and the per-cohort fetch-status table.
> "Provenance is on the page, not in devtools: snapshot time, the
> endpoints actually called, and fetch status per cohort. One of five
> cohorts measured; four not yet measured. Data by CoinGecko API."

## Beat 6 — 1:27–1:47 — Tiers (definitions only)
Back to the decay table; point at the four tier columns.
> "We also report the share of pools holding at least a hundred, a
> thousand, ten thousand, and a hundred thousand dollars of liquidity.
> Those are reserve-only shares — definitions, not a ranking. [Read the
> four tier percentages for the 0–1h row off the table.]"

## Beat 7 — 1:47–2:07 — Venues (sample venue only)
Scroll to the venue leaderboard.
> "By venue: Pump.fun is the biggest venue in this one age slice —
> [read its pool count off the table]. But with fewer than twenty pools we
> do not rank venues, and the other cohorts are not yet measured, so there
> is no venue leaderboard to read a winner from yet."

## Beat 8 — 2:07–2:27 — Limits + weakest point
Show the "What we could not measure" and "What this data cannot prove"
cards.
> "The weakest point, stated plainly: this is one cross-sectional
> snapshot, one age slice, four gaps. It compares pools of different ages
> at one instant — it does not follow the same pools over time, and pool
> death is not token death. The site proves the method and the integrity,
> not the insight, until the live snapshot lands."

## Beat 9 — 2:27–2:40 — Close
Back to the hero.
> "Hour Zero — is the share alive already much lower by age 1 to 6 hours
> than at 0 to 1 hour? We could not measure a curve in this snapshot. The
> method is ready. Built for the Long Tail Hackathon."

## Numbers on screen (verify before recording — read off the screen, not this box)
- Sample snapshot 2026-12-08T22:15:03Z: n=30 pools (40 raw rows, 27 tokens), 1 of 5 cohorts measured, all pools 72–111s old.
- Active-Alive at 0–1h: 18/30 = 60.0%, Wilson 95% CI 42.3–75.4%.
- Reserve tiers at 0–1h (deduped): ≥ $100 80.0%, ≥ $1k 63.3%, ≥ $10k 16.7%, ≥ $100k 0.0%.
- Sensitivity (deduped): volume floor $10 → 60.0% (18/30); $100 → 40.0% (12/30); $500 → 23.3% (7/30).
- Venues (deduped, 0–1h): pump-fun 19 pools (13 Active-Alive); meteora-damm-v2 6 (2); meteora-dbc 3 (1); pumpswap 2 (2).
- Cohorts 1–6h, 6–24h, 1–7d, 7–30d: n=0, not measured — say so, do not read a number for them.
- Do NOT use 14/20 = 70.0% from any fresh sample run — the canonical sample
  is the 2026-12-08 snapshot above (18/30 = 60.0%). If the page on screen
  shows any other headline number, STOP recording: the deployment is stale.

## Recording notes
- Record at 1080p, capture the live demo site (not slides).
- SAMPLE badge in frame for beats 1–5.
- Upload to YouTube (unlisted is fine) or Loom; the link must be viewable
  by anyone with the link.
