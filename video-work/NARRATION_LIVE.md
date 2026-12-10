# Demo video narration — Hour Zero, LIVE state (2026-12-09 snapshot, 489 pools)
# Adapted from VIDEO_SCRIPT.md (sample-state branch) to the live snapshot.
# Scenario B1. All numbers read off the live site render (fixed app.js,
# cohort-window bucketing): 0-1h 58.0% (58/100, CI 48.2-67.2), 1-6h 46.0%
# (46/100, CI 36.6-55.7), 6-24h 69.0% (69/100, CI 59.4-77.2),
# 1-7d 49.0% (49/100, CI 39.4-58.7), 7-30d 0.0% (0/89, CI 0.0-4.1).
# Sensitivity 0-1h: $10 floor 58.0%, $100 floor 50.0%, $500 floor 34.0%.
# Tiers 0-1h: >=$100 86.0%, >=$1k 71.0%, >=$10k 7.0%, >=$100k 1.0%.
# Venues: pump-fun 414 pools, 84.7% of snapshot.
# Voice: ElevenLabs AI text-to-speech (Magellan — Deep Documentary Narrator, voice_id CJlEMfhTiz6ruIfdcWB8). Captioned in-video.

## Beat 1 — hero (0:00-0:12)
Every day, new pools appear on Solana. Everyone quotes a vibe about how fast they go quiet — but nobody says when the share alive falls. Hour Zero measures it, honestly, from a live snapshot.

## Beat 2 — method lead (hero, then decay chart note)
One snapshot from the CoinGecko API: four hundred eighty-nine pools, grouped by age. A pool counts as Active-Alive if it holds at least a thousand dollars of liquidity, and at least ten dollars of 24-hour volume across at least two trades. Every percentage carries its sample size and confidence interval.

## Beat 3 — curve beat
Five cohorts, all measured. Fifty-eight percent alive at zero to one hour, forty-six at one to six. Twelve points apart, but the intervals overlap — no first-hour cliff. And the curve is not monotone: it rises to sixty-nine percent by six to twenty-four hours.

## Beat 4 — methodology + sensitivity
The method is on the page: thresholds, sample sizes, snapshot time. The headline share alive at zero to one hour is fifty-eight percent — fifty-eight of one hundred pools, interval forty-eight point two to sixty-seven point two. At a hundred- and a five-hundred-dollar volume floor it is fifty and thirty-four percent — the finding does not depend on one threshold.

## Beat 5 — provenance
Provenance is on the page, not in devtools: snapshot time, endpoints called, and fetch status per cohort. Five of five cohorts measured. Data by CoinGecko API.

## Beat 6 — tiers
We also report the share holding at least a hundred, a thousand, ten thousand, and a hundred thousand dollars of liquidity. Reserve-only shares — definitions, not a ranking. At zero to one hour: eighty-six, seventy-one, seven, and one percent.

## Beat 7 — venues
By venue: Pump.fun is biggest — four hundred fourteen pools, about eighty-five percent of the snapshot. Every other venue is too small to rank — no leaderboard to read a winner from.

## Beat 8 — limits + weakest point
The weakest point, plainly: one cross-sectional snapshot. It compares pools of different ages at one instant — it does not follow the same pools over time, and pool death is not token death. The oldest cohort is eighty-nine pools from a single two-point-six-minute slice just over seven days old, with no trades in the last twenty-four hours — not a survival rate across seven to thirty days.

## Beat 9 — close (hero)
Hour Zero — is the share alive already much lower by age one to six hours than at zero to one hour? No: fifty-eight versus forty-six percent, with overlapping intervals. The method is ready. Built for the Long Tail Hackathon.

