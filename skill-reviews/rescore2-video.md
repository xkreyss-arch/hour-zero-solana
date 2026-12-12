# Hour Zero — Strict Re-Score 2: Video/Demo (v5), 12 Dec 2026

Evaluation only. Artifact judged: `~/workspace/hour-zero-video-backup/demo-video-v5.mp4`.
Previous video score: 7.0 FIX. User target: average ≥8.5 — no inflation applied.

## Score: 7.4/10 — Verdict: FIX (minor; artifact is submittable once uploaded)

| Dimension | Score | Basis |
|---|---:|---|
| Narrative / finding-first | 8.0 | Finding lands at ~8s; honest limits beat; clean close |
| Audio | 9.0 | Measured −14.38 LUFS integrated, TP −0.57 dBTP, LRA 2.70 |
| Captions | 8.5 | Burned-in, large, text-exact vs script; timing word-proportional, not forced-aligned |
| Visuals / actual demo | 5.5 | Static dense screenshots; page text illegible; no interaction shown |
| Accuracy / currency | 8.5 | Replication 2 + pooled +2.86pp on screen; matches current page |
| Delivery (artifact only) | 8.0 | 1080p30, faststart, end card; 71MB / 96kHz audio is overkill |

Weighted ≈ **7.4/10** (+0.4 vs previous 7.0 — earned by currency of numbers,
not by any visual improvement; the slideshow itself is unchanged in kind).

## Upload ceiling — stated explicitly

**The artifact score is 7.4, but as currently delivered (GitHub .mp4) it may
score 0 against the listing requirement (YouTube/Loom/X).** Uploading to
YouTube (unlisted) is the user's step and is a hard gate, not a quality
improvement: it unlocks the full 7.4 and adds only marginal value on top
(platform captions/searchability, ≈ +0.1 at most). No amount of upload
polish raises this artifact above ~7.5 — the ceiling is set by the visuals,
not the platform. Conversely, without the upload the ceiling is effectively
zero regardless of artifact quality.

## Verified myself (not taken from reports)

- **ffprobe:** 176.80s (2:57), 1920×1080, 30fps, H.264 High + AAC stereo
  96kHz/156kbps, 71,309,088 bytes, 5,302 frames. Matches fix2 report.
- **Loudness (ffmpeg loudnorm analysis):** input_i **−14.38 LUFS**,
  input_tp **−0.57 dBTP**, LRA 2.70 LU. Claim confirmed. Note TP is above
  the −1.5 dBTP target named in the report — harmless (<0, YouTube-safe),
  but the report's target was not actually met.
- **Silence detect:** only silence ≥1s is 173.16–176.80s = the 3.6s silent
  end card. No dead air mid-video.
- **Frame grabs at 14 timestamps** (2/6/9/22/45/72/95/118/132/150/160/167/
  173/175.5s), visually inspected as montage.
- **Captions vs script:** caption text in `video-work/remotion/src/beats-v3.json`
  is character-exact vs `video-work/NARRATION_V3.md` (387/387 words). No
  caption exceeds ~22 chars/sec. Timing is word-proportional within beats
  (admitted in fix2 report), so sync can drift within a beat — sampled
  frames were plausible, but this is not forced alignment.
- **Finding in first 10s: YES, barely.** "Only four still cleared the alive
  bar" caption starts at frame 240 = 8.0s (beat 1, 0–12.7s). The 4-of-489
  stat card is on screen from 0s but buried in a dense hero screenshot;
  a muted viewer skimming thumbnails may not register it until the caption.
- **End card: YES.** 173.2–176.8s, "Hour Zero / 65 hours later, only 4 of
  489… / xkreyss-arch.github.io/hour-zero-solana / github.com/… / Data by
  CoinGecko API" — legible, held 3.6s.
- **Stale frames: none found.** Hero shows pooled Δ1h +2.86pp and
  replication-2 (1,080 pools, 12 Dec); beat 5 shows the replication-2
  table (49.09/49.09…); beat 8 limits card is current. No "LIVE", no
  "BEAT N" labels. AI voice disclosed on every frame (top-right
  "Narration: ElevenLabs AI voice (Magellan)") — honest, slightly
  distracting, correct call.
- **Beat map:** 1 hero 0–12.7s, 2 method 12.7–30.8, 3 curve 30.8–57.9,
  4 follow-up 57.9–85.4, 5 replication 85.4–108.0, 6 sensitivity
  108.0–127.0, 7 provenance 127.0–139.7, 8 limits 139.7–160.1,
  9 close 160.1–173.2, end card 173.2–176.8.

## Top remaining defects (ranked)

1. **It is a narrated screenshot slideshow, not a demo.** Nine static page
   captures held 12–27s each; no cursor, no scroll, no click, no explorer/
   filter interaction ever shown. A judge learns the findings but never
   sees the product *work*. This alone caps the video below 8.
2. **On-screen page text is illegible.** Full-page captures in a narrow
   centred column with wide empty margins; body text/tables are mush at
   1080p and hopeless on a phone or embedded player. Only headings, stat
   cards and the chart read. Captions carry 100% of the information —
   the visuals are wallpaper behind them, and the caption bar occludes
   the chart's lower half in beats 1–3/9.
3. **Density/length.** 2:57 with beats 3–5 stacking numbers (58/46/69,
   297/$1,302, 467/1,080/49.1/49.1/2.9/20) faster than a first-time viewer
   can retain. Provenance beat (12.7s) is the most cuttable.
4. **Caption sync is approximate** (word-proportional). Acceptable, but a
   strict judge scrubbing will find drift inside long beats (beat 5's
   46-word caption block especially).
5. **Minor:** 96kHz AAC + 71MB file (YouTube will transcode; harmless);
   TP −0.57 vs claimed −1.5 target; beat 6 narration says "not where the
   curve collapses" — negated, but reintroduces the collapse framing the
   site scrubbed.

## Cheapest point gains (in order)

1. **Upload to YouTube unlisted (user step, ~5 min):** removes the
   score-0 ceiling. Biggest single "gain" available; adds ≈+0.1 quality.
2. **Zoom/highlight pass (Remotion-only, no re-record):** crop each beat
   to the relevant panel (stat card, chart, replication table row) at
   150–200% with a highlight box, instead of full-page captures. Fixes
   defect 2 and most of defect 1's feel. Est. **+0.6–0.9** → ~8.1–8.3.
3. **One 8–10s real interaction clip** (open explorer, filter/search a
   pool) replacing part of the provenance beat. Est. **+0.2–0.3**.
4. **Trim to ~2:30** (cut provenance to one line, tighten beat 3).
   Est. **+0.1–0.2**, and reduces caption-drift exposure.
5. Forced-align captions (whisperX-style) if re-rendering anyway: +0.1.

Realistic ceiling with 2+3+4: **~8.3–8.5**. Without the visual pass, this
slice will sit at 7.4 and drag any ≥8.5 average — the other slices would
need to average ~8.8 to compensate.
