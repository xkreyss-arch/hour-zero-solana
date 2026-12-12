# Demo video narration v9 — Hour Zero, CONVERSATIONAL rewrite (12 Dec 2026)
# Purpose: sound less AI. Two causes in v7/v8: (1) Magellan = deep
# documentary-announcer voice; (2) script formality — spelled-out numbers
# ("four hundred eighty-nine", "zero point eight two percent"), no
# contractions, and quota-forced terse digit beats 6/9 that read like a
# table being read aloud. This rewrite fixes (2) for ANY voice and is
# paired with a conversational voice if re-generated on ElevenLabs
# (candidates found 12 Dec via creative_list_voices: TrevorT
# 69SAlwj2jajrSXUGnYAA "real person, not an announcer", Cole
# XvO8k0uxhQjn0xM6SCKl, Maksim ox1HStA6iB9tPn0MImnq, Steven
# 8Ilp640GtgxrL0NkxiUv warm explainer).
# Every number/finding identical to NARRATION_V7.md: 4/489 at 65h (0.82%),
# 297 pools >=$1k, median reserve $1,302, median volume/trades zero;
# 58 vs 46 overlapping intervals, 69 at 6h = birth-minute noise; first-hour
# gap zero in both replications and first refresh, +20.45pp in the
# second refresh (12 Dec 15:44 UTC), -1.82pp in the third (19:55 UTC);
# pooled six snapshots +4.91pp as of 13 Dec, t-interval -4.39 to
# +14.60pp excludes 20pp but one
# snapshot hit the bar — birth-slice noise is real;
# newborn 500x2: 47.6->45.0, 50.2->46.0, pooled -3.4, pump.fun flat,
# off pump.fun -21; age grid flat 19min-16h, lower at 24h; sensitivity
# +9.8 @ $2k reserve bar, 0 @ $100 volume floor, -3.1 pump.fun only.
# Digits kept as digits: TTS reads them naturally and burned captions
# then match what is heard. No audio tags — punctuation carries pauses.
# Cost to generate on ElevenLabs eleven_v4: 2,071 chars = ~2,071 credits
# (1/char). MEASURED 12 Dec 19:xx WIB: account has 4 credits remaining of
# 10,000 (free plan) — beat-1 generation attempt failed on quota,
# uncharged ("You have 4 credits remaining, while 151 credits are
# required"). Connector has no balance tool and estimate_only does not
# check balance (20,000-credit estimate returned no blocking error);
# the failed generation is the measurement. gen-beats-v9.py is ready to
# run beats 1-9 (TrevorT, flow O35jDpYDQurbAFjqXCXe) once credits exist.
# Frames refresh planned 15 Dec (+72h integration): audio generated or
# recorded from this script is reusable over refreshed frames.
# End card >=3s silent, captions burned, -14 LUFS, <=3min, 1080p as v8.

## Beat 1 — hero, finding first (v7 audio 12.0s)
Sixty-five hours after we measured 489 new Solana pools, we went back and checked every single one. Only four still cleared the bar. This is Hour Zero.

## Beat 2 — what counts as alive (v7 audio 16.8s)
So what counts as alive? At least $1,000 of reserve, at least $10 of trading in the last 24 hours, and at least two trades. The data's from CoinGecko's onchain API, and every percentage comes with its sample size and a confidence interval.

## Beat 3 — first snapshot, no cliff (v7 audio 17.6s)
First snapshot: 58% alive at two minutes old, 46% at one hour. That looks like a drop — but the intervals overlap, so we can't call it a cliff. And the jump to 69% at six hours? That's just which minute those pools were born in, not pools coming back to life.

## Beat 4 — 65 hours later, same pools (v7 audio 26.2s)
Then we followed the same pools. 65 hours later, all 489 were still listed — but only four, 0.82%, still cleared the bar. The money mostly stayed: 297 pools still held $1,000 or more, median reserve $1,302. What stopped was trading. Median volume: zero. Median trades: zero.

## Beat 5 — replications + honest caveat (v7 audio 17.7s)
We repeated the first-hour test again and again. Three times, the gap was exactly zero. Then one refresh jumped to plus 20.5 points, and the next came back at minus 1.8. Pool all six snapshots and you get plus 4.9 — but that average hides how much birth slices vary. Honestly, one snapshot hit the cliff bar. So we tested the same pools directly.

## Beat 6 — newborn cohorts, venue split (v7 audio 17.9s)
We enrolled 500 newborn pools, twice, and rechecked each one an hour later. First run: 47.6% alive, then 45%. Second: 50.2%, then 46%. Pooled, that's minus 3.4 points — flat on pump.fun, but down 21 points everywhere else.

## Beat 7 — age grid + definition sensitivity (v7 audio 16.9s)
Across ages, the picture's flat from 19 minutes to 16 hours, then lower at 24. And the answer depends on where you set the bar: plus 9.8 points with a $2,000 reserve requirement, zero with a $100 volume floor, minus 3.1 on pump.fun alone.

## Beat 8 — limits + check it yourself (v7 audio 16.5s)
The limits, plainly: these are birth-minute slices, not perfect age ranges, and a quiet pool isn't a dead token. But you don't have to take our word for it — every number recomputes from the raw data in the repo. Search the explorer, download the CSVs. Data by CoinGecko.

## Beat 9 — close (v7 audio 9.8s)
So: no first-hour cliff on pump.fun. Off it, down 21 points. And 65 hours later, almost nothing was still trading. That's Hour Zero.

# ---------------------------------------------------------------------
# IF RECORDING IT YOURSELF (option a) — exact instructions
# - One take per beat, 9 separate voice notes/files, named beat1..beat9.
#   Per-beat takes let the team sync each beat to its frame exactly like
#   the TTS pipeline; a single 2.5-min take also works but sync is slower.
# - Phone voice recorder is fine. Quiet room, phone ~20cm from mouth,
#   slightly off-axis; no music/TV/fan. Record 1s of silence before and
#   after each beat; don't trim — team trims/normalizes to -14 LUFS.
# - Pace: conversational, ~150 words/min. Target durations (v7 audio):
#   b1 ~12s, b2 ~17s, b3 ~18s, b4 ~26s, b5 ~18s, b6 ~18s, b7 ~17s,
#   b8 ~17s, b9 ~10s. A few seconds either way per beat is fine —
#   Remotion beat lengths are generated from the audio durations.
# - Read numbers as written: "489" = four eighty-nine, "0.82%" = zero
#   point eight two percent, "$1,302" = thirteen hundred two dollars,
#   "47.6%" = forty-seven point six percent, "minus 3.4 points" as-is.
# - Flub a line? Just pause and re-read that sentence in the same take;
#   team cuts the bad one. Send the files; team mixes, captions, renders.
