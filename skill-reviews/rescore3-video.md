# Hour Zero — Strict Re-Score 3: Video/Demo (v6), 12 Dec 2026

Evaluation only. Artifact judged: `~/workspace/hour-zero-video-backup/demo-video-v6.mp4`.
Previous video score: 7.4 (rescore2, v5). No inflation applied.

## Score: 7.9/10 — Verdict: FIX (minor; submittable once uploaded, one cheap reframe pass would earn more)

| Dimension | Score | Basis |
|---|---:|---|
| Narrative / finding-first | 8.2 | Headline legible from 0s; "Only four…" caption at 7.6s; newborn arc; clean close |
| Audio | 9.0 | Measured −14.40 LUFS, TP −1.06 dBTP, LRA 2.60 |
| Captions | 8.5 | Burned-in, dedicated strip, text-exact, ≤20 cps; still word-proportional, not forced-aligned |
| Visuals / actual demo | 7.0 | Body text now legible at 1080p + real explorer sequence; but cited table rows/axes cropped, highlights mis-aimed, still mostly static |
| Accuracy / currency | 8.5 | Newborn + pooled caveat correct; "no cliff" stated without its CI/exposure caveat |
| Delivery (artifact only) | 8.2 | 1080p30, faststart, 48kHz fixed, end card; 96MB; 2:43 not 2:30 |

Weighted ≈ **7.9/10** (+0.5 vs 7.4). Rescore2 predicted +0.6–0.9 for a
150–200% crop-to-panel zoom pass, +0.2–0.3 for an interaction clip,
+0.1–0.2 for trimming to ~2:30. What shipped is a weaker version of
each: legibility came from re-capturing at 1280×720 @1.5× (real gain),
but the "zoom" is only a 1.00→1.05–1.08 slow push, the interaction is
stepped stills, and the trim stopped at 2:43. The +0.5 is earned; the
predicted 8.3–8.5 was not, because the crop defects below were
introduced/not fixed.

## YouTube-upload ceiling — stated explicitly

**The artifact scores 7.9, but as currently delivered (GitHub .mp4) it
may score 0 against the listing requirement (YouTube/Loom/X).**
Uploading to YouTube (unlisted) is the user's step and a hard gate,
not a quality improvement: it unlocks the full 7.9 and adds ≈+0.1 at
most (platform captions/searchability). **Ceiling with upload, as-is:
≈8.0. Ceiling without upload: effectively zero.** No upload polish
raises this cut above ~8.0; only the reframe pass below moves it.

## Verified myself (not taken from reports)

- **ffprobe:** 162.90s (2:43), 1920×1080, 30fps, H.264 High, 4,884
  frames, AAC stereo **48kHz**/156kbps (96kHz defect fixed),
  96,117,049 bytes, moov at byte 36 (faststart confirmed).
- **Loudness (ffmpeg loudnorm analysis):** input_i **−14.40 LUFS**,
  input_tp **−1.06 dBTP**, LRA 2.60 LU. Matches fix3 report exactly.
  TP still above the −1.5 target, <0, YouTube-safe.
- **Silence detect (≥1s, −45dB):** only 159.16–162.90s = 3.7s silent
  end card. No dead air.
- **Frame grabs at 17 timestamps** (2/8.5/20/38/60/82/90/100/110/120/
  128/135/141/143.5/146/153/161s), montage + full-res inspection of
  hero, curve, follow-up, newborn, age-grid, sensitivity, limits,
  interaction frames.
- **Legibility: genuinely fixed at 1080p.** Hero headline, stat cards,
  chart labels (58.0/46.0/69.0/49.0/0.0%), age-grid points, and even
  body prose (newborn, limits) are readable full-screen — a step
  change from v5's mush. On a phone/embedded player body text will
  still be small; headings/stats/chart/captions carry it.
- **Caption strip: no occlusion, but a crop trade.** Captions sit in a
  dedicated 162px strip (image height 918px) and never cover the
  chart. However the 1920×1080 capture is `objectFit: cover` into
  1920×918, so the bottom ~15% of every screenshot is truncated
  before the strip: curve x-axis labels cut at 38s, follow-up table
  data rows cut at 60s, **newborn table rows entirely below the strip
  at 100s** (only header visible), sensitivity rows for the narrated
  +9.8/0.0/−3.1 below the strip at 128s (only headline row visible),
  hero pooled forest row half-cut at 2s. The prose above each table
  carries the numbers, so nothing is unrecoverable — but a judge
  pausing to verify sees headers without data.
- **Highlight boxes: present, often mis-aimed.** Beat 1 label occludes
  the definition line and the box slices through stat-card sublabels;
  beat 3 box excludes the chart's lower half/7-day point; beats 4/6
  boxes enclose mostly empty right-hand space + the methods note,
  labels occlude a text line, and the slow zoom crops first letters
  at the left edge (60s, 100s). They signal "look here" without
  cleanly framing the cited panel.
- **Interaction clip: real, stepped.** Beat 8 tail 139.5–148.1s
  (~8.6s): 10 headless frames at ~0.86s each — explorer open, search
  focus, "CLA" (26 of 489) → "CLAV" (22 of 489, verified at 143.5s/
  146s), scroll through CLAV rows with reserve/volume/alive columns
  legible. No cursor, hard cuts between stills, and the "search the
  explorer" caption (143.4–146.2s) lands mid-sequence — acceptable,
  honestly a sequence capture, not a screen recording. It does show
  the product working, which v5 never did.
- **Narration accuracy, newborn beat (92.2–114.7s): correct.**
  500 pools, median age "nine minutes" (9.2), 47.6% → 45.0%, paired
  −2.6pp, 14 graduated / 5 destination pools active, +24h/+72h
  scheduled — all match the enrolment/re-query JSON summaries
  (238/500, 225/500, transitions 220/5, destinations 5/14) and the
  on-screen prose. Two soft spots: "No first-hour cliff" is stated
  bare, without the paired CI (−4.47 to −0.73, which excludes 0 — a
  small real decline) or the exposure-limited enrolment caveat; and
  beat 5's corrected pooled claim ("snapshot by snapshot, twenty
  points is not excluded") is exactly right and a real improvement.
  Beat 7 roundings (+9.8/0.0/−3.1 vs +9.76/0.00/−3.12) fine.
  "Curve collapses" wording gone. No stale frames; AI-voice label on
  every frame; end card carries both findings + URLs, held 3.7s.
- **Captions vs script:** character-exact vs `NARRATION_V6.md`
  (364 words, ~137 wpm), max 20.0 cps. Timing word-proportional
  within beats — sync drift possible inside long beats (4: 26.2s,
  6: 22.5s), sampled frames plausible.
- **Trim: partial.** 176.8s → 162.9s (−13.9s; provenance beat cut,
  atempo 1.05). Still 2:43, not ~2:30; beat 4 (26.2s) and the
  number-stacking in beats 3–7 remain the densest stretch. Limits
  beat visual (135s) shows the AfterLaunch/MemeFees comparison cards,
  not a limits card — narration/visual mismatch, dense wall of text.

## Top remaining defects (ranked)

1. **Cited data cropped by the caption-strip geometry.** Newborn and
   sensitivity table rows, follow-up rows, curve axis labels sit
   below the 918px image area. The strip fixed occlusion and created
   truncation; captures were not re-scrolled to compensate.
2. **Highlight boxes mis-framed/occluding** (labels over text, boxes
   slicing sublabels, empty right halves, zoom cropping left-edge
   letters). Reads as annotation added without a frame check.
3. **Still a narrated screenshot sequence** outside the 8.6s stepped
   interaction; slow 5–8% push-ins do not substitute for cropping to
   the cited panel. Limits-beat visual doesn't match its narration.
4. **Length/density:** 2:43 with beats 3–7 stacking figures; newborn
   "no cliff" without CI/exposure qualifier.
5. **Minor:** 96MB file (larger than v5's 71MB; YouTube transcodes,
   harmless), TP −1.06 vs −1.5 target, caption sync approximate.

## Cheapest point gains (in order)

1. **Upload to YouTube unlisted (user step, ~5 min):** removes the
   score-0 ceiling; unlocks 7.9, adds ≈+0.1 → ~8.0.
2. **Reframe pass (capture scroll offsets + highlight coordinates
   only, no re-narration):** shift each capture up ~150–250px (or fit
   image height to 918 instead of cover-crop) so newborn/sensitivity/
   follow-up rows and curve axis are above the strip; shrink/move
   highlight boxes and labels off text; swap limits visual to the
   actual limits card. Est. **+0.2–0.3** → ~8.1–8.2. This is the
   single best remaining spend.
3. **Trim beat 4 / tighten to ~2:30** if re-rendering anyway: +0.1.
4. Forced-align captions if re-rendering anyway: +0.1.

Realistic ceiling with 1+2: **~8.2**. This slice will not reach 8.5
without a true crop-to-panel visual rebuild; at 7.9 it no longer
drags an ≥8.5 average as hard as 7.4 did (other slices would need
~8.65 instead of ~8.8), but it does not carry its share either.
