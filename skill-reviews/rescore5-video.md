# Hour Zero — Strict Re-Score 5: Video/Demo (v7), 12 Dec 2026

Evaluation only. Artifact judged: `~/workspace/hour-zero-video-backup/demo-video-v7.mp4`,
sha256 `2aecfeea…756f3` — byte-identical to the cut scored 8.2 in
rescore4. Nothing in the artifact improved; the page moved under it
in fix5 (site files 10:33–10:35 UTC, screenshots 10:38–10:39 UTC;
video rendered 10:25 UTC). This round prices that staleness. No
inflation.

## Score: 8.1/10 — Verdict: FIX (minor; upload gate + one stale claim — no re-render required)

| Dimension | R4 | R5 | Basis |
|---|---:|---:|---|
| Narrative / finding-first | 8.2 | 8.0 | Close now states the unqualified version fix5 corrected everywhere else |
| Audio | 8.8 | 8.8 | Unchanged, re-measured below |
| Captions | 8.4 | 8.4 | Unchanged; beat-6 equal-split + digit form stand |
| Visuals / actual demo | 7.7 | 7.6 | Frames are pre-fix5 page; differences mostly cosmetic, one substantive (venue) |
| Accuracy / currency | 8.7 | 8.2 | Every number still true; the −21pp interpretation is superseded |
| Delivery (artifact only) | 8.6 | 8.6 | Unchanged |

Weighted ≈ **8.1/10** (−0.1 vs rescore4). The dock is entirely
staleness, not craft: fix5's pumpswap disclosure corrected
"minority venues show a cliff" to "pumpswap-driven" on the page,
README, meta/OG and share draft — and the video, frozen by the
ElevenLabs quota (~4 credits), is now the one surface still
implying a broad non-pump cliff. It is not docked more because the
aggregate −21pp is arithmetically true, "pumpswap alone
48→19/77, −37.66pp" was already on screen in the venue frame, and
the current hero stat itself still reads "non-pump −21pp". A judge
cross-checking video against page sees an omission, not a falsehood.

## YouTube-upload ceiling — stated explicitly

**Artifact 8.1; as delivered (GitHub .mp4) it may still score 0
against the listing requirement (YouTube/Loom/X).** No YouTube/Loom
URL exists in README, site, or share draft as of this check — the
upload has not happened. Uploading unlisted (user step) unlocks the
8.1 and adds ≈+0.1 at most (platform captions/searchability), and
the description is the cheapest place to carry the pumpswap
qualifier the narration lacks. **Ceiling with upload, as-is: ≈8.2.
Ceiling without upload: effectively zero.** No upload polish, and
no re-render justified at this score, raises this cut above ~8.2;
only a crop-to-panel rebuild with real screen recording and
re-voiced beats 6/9 reaches ~8.5, and TTS quota forbids the latter.

## Verified myself (not taken from reports)

- **Identity/ffprobe:** sha256 matches rescore4 exactly
  (`2aecfeeacaab…683756f3`), 60,264,732 bytes, 150.57s (2:31),
  1920×1080, 30fps, H.264 High, 4,517 frames, AAC stereo
  48kHz/156kbps, moov at byte 36 (faststart). v7 is unchanged, as
  claimed.
- **Loudness (ffmpeg loudnorm):** input_i **−14.75 LUFS**,
  input_tp **−1.73 dBTP**, LRA 2.50 LU — identical to rescore4,
  TP inside the −1.5 target, 0.75 LU under YouTube's −14 reference
  (harmless; YouTube will not turn it up).
- **Silence detect (≥1s, −45dB):** only 147.00–150.55s, the 3.5s
  silent end card. No dead air.
- **Frames grabbed at 2/25/35/55/90/100/108/112/124/133/149s** and
  compared against the current `screenshots/` (refreshed post-fix5)
  and live page source.

## Frame staleness vs fix5 — honest inventory

**Substantive (1):**
- **Venue beat (100s) + beat-6/9 narration + end card (149s).**
  Frame text ends "Minority venues are disclosed, not averaged
  away"; narration says "flat on pump.fun, down 21 off it" and
  "No cliff on pump.fun; off it, down 21 points"; end card reads
  "flat on pump.fun, −21pp off it". Current page (app.js venue
  paragraph) now continues: "The non-pump drop is pumpswap-driven,
  not a minority-venue cliff: non-pump excluding pumpswap
  16→11/85 (−5.88pp). Pumpswap median reserve $11,297 at enrolment
  … $0.01 at +1h … birth-address reserve collapse, not
  demonstrated liquidity death." None of that — ex-pumpswap
  −5.88pp, 29/37 down-transitions, reserve collapse, 0/77
  graduation-flagged — is in the video in any form. This is the
  video's headline-adjacent claim, so the omission is material
  even though −20.99pp pooled remains correct.

**Cosmetic (visible, not misleading):**
- Decay curve (35s) y-axis 0–100% with empty top band; current
  page caps at 0–80% labelled in subtitle. Same points/labels.
- Age grid (108s) lacks fix5's shaded observed-range band
  (36.7–50.8%) and the points are not yet the interactive
  focusable readout; narration claims neither.
- Newborn exact-values table shown expanded (90s); current page
  collapses it into `<details>` with a summary hint carrying the
  same figures (47.6→45.0 · 50.2→46.0 · pooled −3.4pp). A viewer
  landing on the page must click to see what the video shows —
  friction, not falsehood. Same for replication-2 table.
- Hero (2s) stat label "snapshot-level CI does not exclude 20pp"
  vs current "snapshot CI includes 20pp"; forest/funnel row
  heights and header trim differ slightly. No cited number differs.
- Share section, chart PNGs, embed snippet (fix5) absent from the
  video; beat 8's "search the explorer, download the CSVs" remains
  true, so this is an undemonstrated feature, not a stale claim.
- Scheduled +24h/+72h rows in frames still read "not yet
  collected" — still true at scoring time (13/15 Dec runs pending);
  they become stale the moment those runs land, per the playbook's
  video-freeze rule. Accepted, but the end card will then
  understate the evidence.

**Unchanged defects from rescore4** (all re-confirmed in frames):
narrated screenshot sequence outside the stepped explorer clip;
venue frame half-width text wall, empty right half, no highlight,
phone-unreadable; beats 6/9 terse digit register, ambiguous "500
newborn pools, enrolled twice" (table at 90s shows 500+500),
missing pp units and spoken one-morning/small-n caveat; limits
card last bullet truncated at the caption strip (124s); caption
sync approximate (equal-split beat 6, 7.2s hold), not
forced-aligned.

## Top remaining defects (ranked)

1. **Stale venue interpretation** — video is the only surface
   without the pumpswap-driven correction; close/end-card imply a
   general non-pump cliff the project itself now disavows.
2. **Still a screenshot sequence**; venue frame worst; no
   crop-to-panel, no real recording.
3. **Beats 6/9 terseness** (ambiguity, units, missing spoken
   caveats, slow pace, caption timing) — now compounded by #1,
   and unfixable by re-voice at ~4 TTS credits.
4. **Cosmetic frame drift** (axis cap, age-grid band, collapsed
   tables) — a side-by-side judge notices the video predates the
   page.
5. **Minor:** −14.75 LUFS; 60MB file (transcoded on upload).

## Cheapest point gains (in order)

1. **Upload to YouTube unlisted + qualifier in description**
   (user step, ~5 min): removes the score-0 ceiling, unlocks 8.1
   → ~8.2, and one description line ("non-pump −21pp is
   pumpswap-driven; ex-pumpswap −5.9pp — see page") patches
   defect #1 where a checking judge will see it.
2. **Optional silent text-card patch** (playbook-sanctioned): burn
   a "pumpswap-driven; ex-pumpswap −5.9pp" overlay onto the venue
   frame and end card without touching audio. Worth ~+0.05–0.1;
   only if it can be done without a full re-render introducing
   new defects. Do not re-voice.
3. **Do not re-capture for the cosmetic drift.** Axis cap, band,
   and collapsed tables are worth ~0.0–0.05 combined.

Realistic ceiling as-is with upload: **~8.2**. Verdict FIX is for
the upload gate and the stale venue claim, not the cut:
**upload it, qualify it in the description, submit.**
