# Hour Zero Fix 5 — Video Re-export Report (v3)

Date: 12 Dec 2026 (WIB). Submission still HELD for user QA; nothing submitted,
nothing uploaded to YouTube/Loom/X (user's account — still required by listing).

## Deliverables

- `~/workspace/hour-zero-video-backup/demo-video-v3.mp4` — 66,385,961 bytes,
  170.20s (2:50), 1920×1080, 30fps, H.264 + AAC 160k, faststart.
- `~/workspace/hour-zero-video-backup/demo-video-v3-720p.mp4` — 22,635,283
  bytes, 1280×720 faststart preview for chat playback.
- GitHub Release `demo-video-v1` asset `demo-video.mp4` replaced with v3
  (same direct link:
  https://github.com/xkreyss-arch/hour-zero-solana/releases/download/demo-video-v1/demo-video.mp4).
  Verified: HTTP 200 after redirect, Content-Length 66,385,961 = local size;
  `gh release view` asset size matches. gh account switched to xkreyss-arch
  for upload, switched back to NaufalFairuzZaini after.

## Script (video-work/NARRATION_V3.md, 372 words, 9 beats + end card)

Every video-critic defect addressed:

- Finding in first 10 seconds: beat 1 opens "Sixty-five hours after we
  measured four hundred eighty-nine new Solana pools, we went back and
  checked every single one. Only four still traded."
- Relabelled cohort ages throughout: ≈2 min / ≈1 h / ≈6 h / ≈24 h / ≈7 days
  (no 0–1h…7–30d bin labels sold as ages).
- Replication Δ1h 0.0pp (49% vs 49%), pooled 6.0pp, 20pp pre-registered bar.
- 65h panel numbers: 4/489 = 0.82%, 297/489 ≥$1,000, median reserve $1,302,
  median volume/trades 0. No "survival rate / token death" wording.
- Honest caveats beat: birth-minute slices at young edge of bin, 22
  graduated/migrated, quiet pool ≠ dead token, pool status at two time
  points ≠ token survival.
- No 49pp merchandising, no sample numbers, no "LIVE" anywhere.
- Sensitivity beat: Δ1h 12→16→13pp across volume floors, pump.fun-only
  5.92pp.

Narration: ElevenLabs Magellan (voice CJlEMfhTiz6ruIfdcWB8, model
eleven_v4). All 9 beats regenerated (script changed in every beat; beats
3/4/5/8 regenerated a second time after a trim pass — first pass totalled
176s, too close to the 180s cap). Final beat durations (s):
12.24 / 18.16 / 27.04 / 27.52 / 17.68 / 18.96 / 12.72 / 20.40 / 11.76
= 166.5s narration + 3.5s end card = 170.1s rendered (170.20s after
loudnorm padding).

## Frames

Fresh captures from the current committed site (served locally from `site/`
at main ff0be3e, headless Chromium 1920×1080, `video-work/capture-v3.js`):
hero with new 4/489 headline, simplified chart (relabelled ages, CI band,
qualified ≈7-days callout), 65h-later panel, replication panel, sensitivity
panel, provenance, methodology/limitations. Verified in-page: zero elements
containing "LIVE"; hero stats read "4 of 489", "Δ1h 0.0pp", "58% → 46%",
"+23 pp". The old half-empty limits frame is gone (methodology shot used;
full-width content).

## Composition fixes (video-work/remotion/)

- Burned-in captions from narration text (39 cues, sentence/clause split,
  word-proportional timing per beat; `gen-captions-v3.py` →
  `src/beats-v3.json`), 41px white on 80% black, bottom-centre, clear of
  key numbers (stat cards/chart points sit above caption zone).
- "BEAT N" production labels removed; green "LIVE · n=489" chip removed.
- "Narration: ElevenLabs AI voice (Magellan)" label top-right, clear of
  captions and stats; repeated on end card.
- End card 3.5s (105 frames): Hour Zero, finding line,
  xkreyss-arch.github.io/hour-zero-solana,
  github.com/xkreyss-arch/hour-zero-solana, "Data by CoinGecko API".

## Loudness

Raw render measured −23.89 LUFS integrated (ffmpeg loudnorm analysis;
same defect as v2's −24). Two-pass loudnorm (I=−14, TP=−1.5, LRA=11,
measured values fed back, linear=false) applied at final encode.
Final measured: **−14.36 LUFS integrated**, true peak −0.86 dBTP,
LRA 2.80 LU. Audio present throughout (spot volumedetect at 60s:
mean −17.2 dB, max −1.0 dB); captions track narration by construction
(same beat boundaries).

## Verification

- ffprobe final: h264 1920×1080 r_frame_rate 30/1, aac, duration 170.20s
  (≤180s ✓), size 66,385,961.
- Frame checks at 11 timestamps (5/20/40/65/90/108/125/140/155/165/168.5s)
  visually inspected as montage: captions present and readable in every
  narration frame, correct panel per beat, numbers match site (4 of 489,
  0.82%, Δ1h 0.0pp, 58.0/46.0/69.0/49.0/0.0%, 297, $1,302.08, 49.0 vs 49.0,
  5.92pp), no BEAT/LIVE labels, no half-empty frame, end card legible with
  both URLs + CoinGecko credit.
- Release asset HTTP 200 + byte size verified (above).
- README video duration updated 2:44 → 2:50 (both mentions); link unchanged.

## Remaining (user-only)

Upload to YouTube (unlisted)/Loom/X from user's account for the listing;
submission itself still held for user QA.
