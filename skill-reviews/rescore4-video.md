# Hour Zero — Strict Re-Score 4: Video/Demo (v7), 12 Dec 2026

Evaluation only. Artifact judged: `~/workspace/hour-zero-video-backup/demo-video-v7.mp4`
(sha256 `2aecfeea…756f3`, byte-identical to `demo-video.mp4` beside it).
Previous video score: 7.9 (rescore3, v6). No inflation applied.

## Score: 8.2/10 — Verdict: FIX (minor; submittable once uploaded — no re-render required)

| Dimension | Score | Basis |
|---|---:|---|
| Narrative / finding-first | 8.2 | Headline from 0s, venue-qualified close; beats 6/9 terse digit-style breaks the spoken register |
| Audio | 8.8 | Measured −14.75 LUFS, TP −1.73 dBTP, LRA 2.50; beat 6 pace drags (138 chars / ~18s) |
| Captions | 8.4 | Burned-in strip, text-exact, max 19.3 cps; beat 6 equal-split timing, digit form, still not forced-aligned |
| Visuals / actual demo | 7.7 | Reframe fixed: cited rows/axes now above the strip; still static screenshots + stepped interaction, venue wall-of-text, one truncated limits bullet |
| Accuracy / currency | 8.7 | Window-2 + venue numbers exact and qualified; "500 enrolled twice" ambiguous, no spoken CI/one-morning/small-n caveat |
| Delivery (artifact only) | 8.6 | 2:31, 1080p30, faststart, 48kHz, 60MB, silent venue-qualified end card |

Weighted ≈ **8.2/10** (+0.3 vs 7.9). Rescore3 priced the reframe pass at
+0.2–0.3 and the trim to ~2:30 at +0.1; v7 delivered both, plus
window-2/venue currency rescore3 could not price — and gave back
~0.1 to the quota-forced terse beats 6/9 (digit narration, caption
timing, missing spoken caveats). Net +0.3 is earned, not rounded up.
This slice now carries roughly its share of an ≥8.5 average instead
of dragging it; it does not reach 8.5 itself and will not without a
true crop-to-panel / real screen-recording rebuild.

## YouTube-upload ceiling — stated explicitly

**The artifact scores 8.2, but as currently delivered (GitHub .mp4) it
may score 0 against the listing requirement (YouTube/Loom/X).**
Uploading to YouTube (unlisted) is the user's step and a hard gate,
not a quality improvement: it unlocks the full 8.2 and adds ≈+0.1 at
most (platform captions/searchability). **Ceiling with upload, as-is:
≈8.3. Ceiling without upload: effectively zero.** No upload polish
raises this cut above ~8.3.

## Verified myself (not taken from reports)

- **ffprobe:** 150.57s (**2:31**, was 2:43), 1920×1080, 30fps, H.264,
  4,517 frames, AAC stereo 48kHz/156kbps, 60,264,732 bytes (was
  96MB), moov at byte 36 (faststart confirmed). Matches fix4 report.
- **Loudness (ffmpeg loudnorm analysis):** input_i **−14.75 LUFS**,
  input_tp **−1.73 dBTP**, LRA 2.50 LU. TP now meets the −1.5 target
  v6 missed (−1.06); 0.75 LU under YouTube's −14 reference is harmless.
- **Silence detect (≥1s, −45dB):** only 147.00–150.55s = 3.5s silent
  end card. No dead air.
- **Frame grabs at 26 timestamps** (2/8.5/15/25/35/45/55/68/80/90/95/
  100/105/108/110/112/118/124/128/130/132/134/136/142/146/149s),
  montage + full-res inspection of hero, curve, follow-up, newborn,
  venue, age-grid, sensitivity, limits, interaction, end card.
- **Reframe truncation: fixed where it mattered.** Captures now fill
  exactly the 1920×918 image area. Newborn table (90s) shows both
  windows + pooled + scheduled rows with CIs, fully legible; follow-up
  table (55s) shows all cohort rows incl. Overall 0.82%; curve x-axis
  labels visible (25s/35s); age grid (108s) clean with whiskers and
  axis; sensitivity (112s) shows every cited row (+9.76 / 0.00 /
  −3.12pp) in one frame. Residual truncation is now cosmetic: the
  limits card's last bullet is cut mid-sentence at the strip (124s,
  "Venue = DEX, not launchpad… not"), the age-grid heading line is
  clipped at the bottom of the venue frame (100s), and the hero's
  lower panels end mid-panel (2s) — none hides a cited number.
- **Highlights: labels gone, boxes clean, one trivial.** Hero box
  frames the stat row without occluding text (2s); curve box frames
  the plot incl. axis (35s); no left-edge letter crop anywhere
  (zoom 1.02–1.03). But the follow-up box (55s/68s) encloses
  essentially the whole frame including the nav — it annotates
  nothing. Venue beat has no highlight and needs one most: a dense
  half-width paragraph wall with the right half of the frame empty
  (100s), legible only paused at full res, unreadable on a phone.
- **Narration accuracy, window-2 + venue (beat 6, ~90–108s): numbers
  exact, framing thin.** W1 47.6%→45%, W2 50.2%→46%, pooled −3.4,
  pump.fun flat, non-pump −21 — all match
  `data/newborn-venue-split.json` (238→225/500, 251→230/500,
  pooled −3.40pp [−4.85,−1.95]; pump.fun 425→425/838 +0.00pp
  [−0.94,+0.94]; non-pump 64→30/162 −20.99pp [−27.93,−14.05];
  per-window venue replication +0.23/−0.24 pump, −18.92/−22.73
  non-pump). Beat 9's "No cliff on pump.fun; off it, down 21 points"
  is correctly venue-qualified, fixing v6's bare "no cliff". Three
  soft spots, all quota-terseness: "500 newborn pools, enrolled
  twice" reads as 500 total re-enrolled (it is 500 + 500 = 1,000,
  zero overlap — the on-screen table says so, the voice doesn't);
  "minus 3.4 / down 21" drops the pp unit in beat 6; and no spoken
  caveat (two windows ~2h apart one morning, pooled CI
  within-window only, non-pump n=162) — all present on screen at
  90–100s, none in the audio a listener-only judge hears.
- **Captions:** text-exact vs `NARRATION_V7.md` / `beats-v7.json`
  (327 words, ~133 wpm over narration), max 19.3 cps. Beat 6 timing
  is equal-split (3×107 frames + 216-frame hold; 7.0–9.5 cps, last
  caption held 7.2s) rather than word-proportional — sync inside
  that beat is approximate and the hold feels static. Digit captions
  ("47.6% to 45%") match the spoken digit form, honestly.
- **Interaction clip: unchanged in kind.** Explorer search typing
  "CL"→CLAV rows legible (130–136s), stepped stills, no cursor;
  typing starts before the "search the explorer" caption lands.
  It still shows the product working; it is still not a recording.
- **Length/density:** 2:31 hits the target. Beat 4 remains the
  densest (26.2s of stacked figures); beats 6/9 now err the other
  way — sparse, slow, register-breaking. Limits visual now matches
  its narration (actual cannot-prove card, 124s). AI-voice label on
  every frame; end card (149s) carries venue-qualified finding +
  both URLs, held 3.5s.

## Top remaining defects (ranked)

1. **Still a narrated screenshot sequence** outside the stepped
   interaction; 2–3% push-ins do not substitute for cropping to the
   cited panel. Venue beat is the worst frame (half-width text wall,
   empty right half, no highlight).
2. **Beats 6/9 terseness:** ambiguous "500 enrolled twice", missing
   pp units, no spoken one-morning/small-n caveat, slow pace,
   equal-split caption timing with a 7.2s hold.
3. **Residual cosmetic truncation** (limits last bullet, age-grid
   heading line, hero lower panels) and the whole-frame follow-up
   highlight box.
4. **Caption sync approximate** throughout (word-proportional /
   equal-split, not forced-aligned); body text small on phone.
5. **Minor:** −14.75 LUFS slightly under reference; 60MB file
   (YouTube transcodes, harmless).

## Cheapest point gains (in order)

1. **Upload to YouTube unlisted (user step, ~5 min):** removes the
   score-0 ceiling; unlocks 8.2, adds ≈+0.1 → ~8.3. This is now
   the only step that matters before submit.
2. **Do not re-render for the rest.** A venue-frame crop/highlight,
   limits scroll nudge, and beat-6 caption re-timing are worth
   ~+0.1 combined and risk new defects (and TTS quota is ~exhausted,
   so beats 6/9 cannot be re-voiced without top-up). Spend nothing.
3. Only a true crop-to-panel rebuild with a real screen recording
   moves this slice materially (+0.3–0.4 → ~8.5); not justified
   against the 15 Dec deadline at 8.2.

Realistic ceiling as-is with upload: **~8.3**. Verdict FIX is for the
upload gate, not the cut: **upload it and submit.**
