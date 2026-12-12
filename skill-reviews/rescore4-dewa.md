# Hour Zero — Strict Re-Score 4, Kritik Level Dewa (overall gate)

12 Dec 2026 ~10:30 UTC. Evaluation only — nothing in the package changed
(this file is untracked). Method: read `rescore3-dewa.md` (8.5 FIX) +
`fix4-integration-report.md`, then judged the current package myself:
`git ls-files` breakdown + tracked sizes + duplicate hashes, served `site/`
headless Chromium at 1280×800 (screenshot + DOM dump, no "Loading" text,
9 CSV links, 6 sections / 16 `<details>`), README grep, video v7 ffprobe +
frames at 5/40/80/115/145s + loudnorm re-measured, `verify_fix2/3/4.py`
all re-run (`RESULT: ALL OK` ×3), collector `--help` guards run.

## Verdict: FIX — 8.7/10 (was 8.5 FIX)

Real, measured improvement, no inflation: the second newborn window +
replicated venue split is a genuine scientific upgrade, portability is
fixed, the video truncation/label defects are fixed, and tracked sprawl
more than halved. It still cannot PASS: (1) sprawl is **provably reduced,
not provably gone** (below); (2) the +24h/+72h/followup2 collections are
still scheduled future rows, so this is not yet the final form rescore3
said to wait for; (3) the YouTube/submit user gates are still open.

| Criterion (Long Tail Analytics/Data & Media) | Score | Why |
|---|---:|---|
| Usefulness | 8.1 | 9 pool-level CSVs now (467–1,080 rows, line-counted by me), explorer search/venue/sort, quotable venue-qualified finding. Still a frozen read-only report; no reader-triggerable refresh; explorer in appendix. |
| CoinGecko data at work | 9.2 | Two independent newborn windows, zero address overlap: W1 47.6%→45.0% paired −2.6pp [−4.47,−0.73], W2 50.2%→46.0% paired −4.2pp [−6.42,−1.98], pooled 489→455/1,000 −3.4pp [−4.85,−1.95] — all recount-verified by me via verify_fix4. Venue split replicated per window: pooled pump.fun 425→425/838 +0.00pp [−0.94,+0.94] vs non-pump 64→30/162 −20.99pp [−27.93,−14.05]. Headline venue-qualified in hero, stat card, forest caption, OG, README (seen in my own screenshot). Docked: both windows one morning ~2h apart — pooled CI is within-window only, effective n<1,000, no multi-day replication yet; non-pump n=162, venue≠launchpad proof, graduation confounds. |
| Execution / README runnability | 8.6 | Portability defect **gone**: `fix3_common.py` + `followup_replication_collect.py` now take `COINGECKO_API_KEY` env first, vault import lazy, `--help` exits 0 with no calls (run by me); `.env.example` present. Page 7,299px @1280 per report (was 9,602), hero funnel+forest in first viewport in my screenshot. Docked: residual sprawl below; README regrew 2,094→2,474 words. |
| Solana integration | 7.3 | Venue split is now the Solana-relevant result (pump.fun flat vs pumpswap 48→19/77), destinations/graduation tracked both windows. Still venue-label attribution, no RPC/on-chain verification, Pump.fun the only rankable row. |
| Design / demo | 8.6 | Video v7 verified by me: 150.57s (2:31), 1920×1080/30 H.264 + AAC 48kHz stereo, 60,264,732 B, loudnorm input_i −14.75 LUFS / TP −1.73 (re-measured). Frames at 5/80/145s: no caption-strip truncation, no highlight labels occluding text, venue-qualified stat card visible. Docked: still a screenshot slideshow; the "Narration: ElevenLabs AI voice" badge overlaps the 48.9%→45.5% card in the 80s frame; still GitHub-release-hosted, no YouTube/Loom/X URL (grep 0× in README+site) — user-only gate, single point where the demo could score zero. |

## Sprawl defect: reduced provably, gone? No.

Measured by me, not from the report:

- Tracked files **308 → 137** (report said 135 at cold clone; the video-v7
  commit added a net +2 — this rescore file, if committed, makes 138).
  `video-work/` **191 → 19**, `qa/` 12 → 2, `discussion/` 3 → 1. That part
  of the defect is provably gone.
- What remains: `skill-reviews/` **27** (was 29 — barely touched; every
  rescore round adds to it), `screenshots/` 10, `video-work/` 19,
  `qa/`+`discussion/` 3 → **59/137 tracked files (43%) are production
  history, not product** (site/ is 26, of which 23 are data mirrors).
- Data duplication: 13 duplicate-content tracked files (site/data mirrors
  of data/), raw checkpoints tracked alongside processed panels; tracked
  tree 38MB, `.git` 50MB — a cold clone still pulls the archived history
  (report: 83MB clone). `git rm --cached` tidied the tree, not the clone.
- Mitigation is real: README Files map labels evidence vs product and
  states the archive honestly. A judge who reads the map will not be lost.
  But under the stated rule — PASS only if the defect is *provably gone* —
  43% production history + 38MB tracked does not meet it. It is now a
  minor defect, no longer the headline one.

## Remaining defects (evidence)

1. **Longitudinal story is still 1 hour long.** +24h (13 Dec 06:29:41 /
   08:36:00 UTC, both windows), followup2 (~14 Dec), +72h (15 Dec, W2
   lands ~15.4h before the 23:59 UTC deadline) are scheduled rows with no
   figures — correctly labelled, not yet evidence. The venue split at
   +24h/+72h is the untested prediction that matters most.
2. **TTS quota exhausted (~4 ElevenLabs credits left, per fix4 report).**
   A final video re-render after +72h cannot re-narrate changed numbers
   without top-up/reset. This is a new, concrete risk to the rescore3
   endgame plan ("one render after all three runs") — decide before
   15 Dec: top up, reuse v7 audio with updated captions/end card only,
   or ship v7 as-is with site/README carrying the +72h numbers.
3. **Residual sprawl** as above; README regrowth (2,474 words).
4. **Birth-slice ceiling unchanged** for cross-sections (minutes-wide
   slices; snapshot-level t-interval [−13.2,+21.2] still does not exclude
   a 20pp cliff — disclosed in hero). Newborn windows escape it for Δ1h
   on one morning only.
5. **Video badge overlap** (80s frame) + slideshow form + no YouTube URL.
6. **Mobile forest plot starts but does not finish in the first screen**
   @360 (my screenshot read: funnel complete, forest cut mid-plot);
   readable, not comfortable. Page still long below the fold.

## What the scheduled runs + user gates add

| Item | When | Buys |
|---|---|---:|
| +24h both windows + venue split + integrate/redeploy | 13 Dec 06:29/08:36 UTC | **+0.1** — first decay point on the same 1,000; tests whether pump.fun flatness survives a day |
| Followup2 (original 489) + integrate | ~14 Dec | **+0.1** — second longitudinal point on the hero cohort |
| +72h both windows + integrate (+ final render if TTS solved) | 15 Dec 06:29/08:36 UTC | **+0.1** — completes the paired curve; tightest window, pre-stage everything else |
| YouTube (unlisted) upload of v7 now as placeholder, replace after +72h if re-rendered | User-only, do before 15 Dec | Removes zero-risk on the demo gate; **+0** quality |
| Submit from user's Chrome | User-only, after +72h integration | The gate itself; submitting before the scheduled runs forfeits ~+0.3 already paid for in design |

All landed + upload: strict **8.9–9.0** plausible. PASS becomes arguable
only then — and only if the residual-sprawl call is made explicitly
(accept 27 evidence reports as provenance, or archive skill-reviews/
screenshots off main and re-verify deploy). Do not let the +72h day also
carry repo surgery, TTS decisions, and a first upload.

## Bottom line

FIX, 8.7/10. Round 4 did the right things: it replicated the newborn
result in a second window, discovered and disclosed that the flat first
hour is a pump.fun result (non-pump −21pp, replicated), fixed collector
portability, fixed the video's truncation/labels, and cut tracked sprawl
308→137. What remains is time (three scheduled collections), the TTS
quota decision, residual evidence-file sprawl, and the user's
upload/submit gates. This is a strong package that is not yet its final
form — hold the submit until +72h lands.
