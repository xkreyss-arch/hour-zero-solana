# Hour Zero — Delivery Pass Report (final critic defects)

Date: 12 Dec 2026 (WIB). Deadline 15 Dec 2026 23:59 UTC. Submission HELD
for user QA; no YouTube upload, no submit. No new data panels.

## Status: site/README/hero DONE + verified; video BLOCKED on approval

The ElevenLabs regeneration of Beat 1 (voice CJlEMfhTiz6ruIfdcWB8,
eleven_v4, via /opt/hatch/bin/elevenlabs-connector-cli) timed out waiting
for user approval and was not performed. Retry 12 Dec 02:38 WIB: the
first approval was granted at 02:43:35 WIB (~290s after request) but
gen-beats-v3.py's 180s subprocess timeout had already killed the CLI
before the request was sent; timeout raised to 1200s and retried once —
that approval (requested 02:43:52 WIB) timed out at 02:51:57 WIB during
a service restart. Stopped per instructions, no further loop. Old
beat1/beat9 audio is intact (sha-verified: beat1 ec8e5dc4…, beat9
e056f179…, identical in audio-v3/ and remotion/public/audio/). Everything needed for the
video is prepared (new narration text, end-card line, fresh hero/chart
frames, gen script set to beats [1,9]); once approval is given:
regenerate beats 1+9 only → copy to remotion/public/audio → run
gen-captions-v3.py → Remotion render 1080p → two-pass loudnorm −14 LUFS
→ ffprobe/frame checks ≥8 timestamps → replace demo-video-v1 release
asset (same link, verify HTTP 200+size) → backups
~/workspace/hour-zero-video-backup/demo-video-v4.mp4 + 720p preview →
update README duration if it changes. Until then the live release video
still says "Only four still traded" / end card "still trade" — do not
submit before the video is replaced.

## 1. Headline wording (measured bar everywhere)

Verified from data/followup-20261211T181545Z.json: 4/489 met the full
Active-Alive bar (reserve ≥$1,000 + volume_h24 ≥$10 + tx≥2); 18 pools
had ≥2 trades, 5 had ≥$10 volume, 3/222 originally-Active-Alive still
were, ages at re-check 2.7–9.7 days.

- Site title, meta description, subtitle, hero finding, stat-card label,
  followup panel ("activity mostly stopped", "had $10 or more of 24h
  volume"): "only 4 of 489 pools still clear the alive bar" + bar
  definition adjacent + 18/5 clarification + mixed-age caveat +
  3/222 in the hero finding.
- README headline, section heading, body (18/5, 2.7–9.7d, 3/222),
  "activity mostly stopped".
- README estimand fixes: line ~13 "pool survival by age" → share
  clearing the bar by birth-slice age, not a survival probability;
  line ~105 "% alive is an upper bound on true survival" →
  cross-sectional share among indexed pools, not S(t), overstates share
  among all pools ever created. Same fix in site methodology.
- "Live snapshot" residue: provenance note is rendered from
  data/latest.json snapshot_note; app.js now strips the "Live snapshot
  from the" opening at render time ("Snapshot 1 (frozen, not a live
  feed): Snapshot from the CoinGecko Pro API…"). data/latest.json
  untouched: sha256 59aeac036e94132c… (site mirror identical).
- Video text prepared: Beat 1 "Only four still cleared the alive bar.",
  Beat 9 "almost nothing still cleared the alive bar sixty-five hours
  later", end card "65 hours later, only 4 of 489 pools still clear the
  alive bar." (audio/captions/render pending approval, above).
- Repo description updated via gh to the measured 4/489 claim.

## 2. Hero edit-down, chart in first viewport, OG/Twitter

- Hero finding ~180 → 147 words, all numbers/CIs/disclosures kept;
  disclosure box shortened (mixed-age 2.7–9.7d added); duplicate stat
  cards removed (58%→46% cliff pair and +23pp rise — both in finding +
  chart), leaving 2 cards (4 of 489; Δ1h 0.0pp). CSS tightening
  (hero/finding/badge/stat/chart spacing, mobile finding 1.25→1.02rem).
- Measured headless Chromium 1280×800: decay chart SVG top y=721px
  (critic: 906px; target <800 ✓), chart title visible in first
  viewport. Mobile 390×844: subtitle carries the 4/489 number + bar in
  the first screen, finding starts above the fold.
- OG + Twitter card meta added (title, description with 4/489 finding,
  summary_large_image, image =
  https://xkreyss-arch.github.io/hour-zero-solana/screenshots/desktop-hero.png;
  screenshots/desktop-hero.png published on gh-pages so the URL resolves).

## 3. Video (prepared, blocked)

- Fresh 1920×1080 frames: v3-hero.png, v3-chart.png. Chart frame
  re-scrolled so the snapshot lower-third sits at viewport y=811–886,
  clear of the caption zone (top ≈916 for two-line captions) — both
  readable, no occlusion.
- Narration/end-card text updated (above); gen-beats-v3.py set to
  beats [1,9] only. Regeneration/render/release-asset replacement
  pending ElevenLabs approval (see Status).

## 4. Verification

- Headless Chromium 1280×800 / 390×844 / 360×800: 0 console/page
  errors, 0 horizontal overflow at all widths, chart SVG y=721 @1280.
- DOM: "still traded" 0, "Live snapshot" 0; "still trade" 1× only in
  the MemeFees comparison ("still trade at or above their graduation
  market cap") — not a headline context.
- Fresh screenshots/desktop-hero.png (1280×800),
  desktop-chart-clean.png (1280×800), mobile-hero.png (390×844),
  visually inspected.
- data/latest.json sha256 unchanged 59aeac036e94132c…; CG- grep 0.
- Committed + pushed main and gh-pages; live demo byte-checked
  (index.html/app.js/style.css vs repo) and OG image URL HTTP 200.
- Video ffprobe/loudness/frame checks: pending the blocked render.
