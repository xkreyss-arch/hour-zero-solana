# Hour Zero iteration 4 — INTEGRATION + VIDEO v7 + DEPLOY report (12 Dec 2026)

No submit. Deadline 15 Dec 23:59 UTC. Inputs: fix4-data-report.md,
fix4-site-report.md, rescore3-video.md. Frozen `data/latest.json` sha256
`59aeac036e94132c3e6fd04d462d466aa358501469aa9d17371905cbca5dcf87`
unchanged (verified in repo, site mirror, live site, cold clone).

## 1. Page integration

- Mirrored to `site/data/`: `newborn2-enrol-20261212T083600Z.json`,
  `newborn2-requery-1h-20261212T093608Z.json`, `newborn-venue-split.json`,
  `panels-manifest.json` (17 panels, byte-identical to `data/`), plus new
  CSVs `pools-newborn2-enrol.csv` / `pools-newborn2-1h.csv` (500 rows each,
  same schema, linked in explorer).
- Newborn section now shows BOTH windows + pooled: W1 238→225/500
  (47.6%→45.0%, paired −2.6pp [−4.47,−0.73]), W2 251→230/500
  (50.2%→46.0%, paired −4.2pp [−6.42,−1.98]), pooled 489→455/1000
  (48.9%→45.5%, paired −3.4pp [−4.85,−1.95]) in intro + 7-row table
  (enrol/+1h per window, pooled, +24h/+72h scheduled both windows), with
  the window caveat in the intro (two windows ~2h apart one morning;
  pooled CI within-window only, effective n<1000, per-window primary).
  All figures recomputed in app.js from per-pool rows; venue split rendered
  from shipped `data/newborn-venue-split.json` (pooled pump-fun
  425→425/838 +0.00pp [−0.94,+0.94] vs non-pump 64→30/162 −20.99pp
  [−27.93,−14.05], pumpswap 48→19/77; per-window replication counts;
  counts-first/small-n/confounder caveats).
- Venue-qualified copy everywhere the headline appears: hero forest caption
  "No first-hour cliff on pump.fun", stat card 48.9%→45.5% "1,000 newborn,
  2 windows +1h · −3.4pp · pump.fun flat, non-pump −21pp", meta/OG/Twitter
  descriptions + alt text, methodology/cannot-prove, README lead + newborn
  section (copy_ready_text numbers). OG card regenerated 1200×630
  (83,500 B): funnel 489/297/5/4, Δ1h +2.86pp card, newborn card
  48.9%→45.5% "1,000 newborn pools, 2 windows, first hour · paired −3.4pp /
  pump.fun flat · non-pump −21pp".
- Measured (headless Chromium, cache off): page **7,299px @1280** (≤7,500 ✓;
  was 6,667 pre-integration, +632 for window-2/venue content), 2,509 visible
  words; @390 10,230px, @360 10,598px; header 739px @1280; 0 console/page
  errors, 0 horizontal overflow at 1280/390/360; stat/forest in first screen.
- `fix4-precommit.md` committed with the data (provenance).

## 2. Video v7 (reframe)

- **Crop truncation fixed at the root**: captures at 1280×612 @1.5x =
  1920×918, exactly the image area above the 162px caption strip (v6
  captured 1920×1080 and cover-cropped the bottom ~15%). Scroll offsets from
  measured geometry: follow-up table (all cohort rows), newborn table (both
  windows + pooled + scheduled), venue-split paragraph, decay chart incl.
  x-axis labels, replication rows, age grid; sensitivity pooled table at
  page-zoom 0.7 so all definition rows (+9.8/0.0/−3.1) fit one frame;
  limits beat now shows the actual "cannot prove" card (v6 showed
  AfterLaunch/MemeFees cards); explorer CLAV interaction recaptured.
- **Highlights**: boxes only, no labels (caption strip carries the words;
  v6 labels occluded text), framing stat row / decay plot / follow-up table
  from measured rects; zoom gentled to 1.02–1.03 (no left-edge letter crop).
- **Narration**: beats 2/3 trimmed, beat 6 = two windows + venue
  qualification, beat 9 = venue-qualified close; beats 1/4/5/7/8 = v6 audio.
  **ElevenLabs quota incident (honest)**: after beats 2/3 the account had
  246 credits left (1 credit/char); full-length beats 6+9 (363+198 chars)
  and trimmed 4/7 exceeded it (beat 4 generation failed on quota). Beats
  6/9 were rewritten terse with digits (138+104=242 chars) and generated
  with the same Magellan voice; beats 4/7 kept v6 audio. Captions show the
  digit form as spoken. ~4 credits remain — no further TTS possible without
  top-up/reset.
- **Artifact**: 150.57s (**2:31**, was 2:43; atempo 1.05/beat + 1.03 global),
  1920×1080@30 H.264, AAC stereo 48kHz, faststart (moov@36), 60,264,732 B.
  Loudness measured **−14.75 LUFS, TP −1.73 dBTP, LRA 2.50** (two-pass
  loudnorm). Silence detect: only 147.0–150.55s (3.5s end card, venue-
  qualified text + URLs). 17 frames grabbed/inspected (hero, curve, follow-up
  rows, replication, newborn table, venue, age grid, sensitivity rows,
  limits, interaction CLA→rows, close, end card) — cited rows/axes above the
  caption strip in all.
- Release asset `demo-video.mp4` replaced on release `demo-video-v1`
  (60,264,732 B, matches local); backups
  `~/workspace/hour-zero-video-backup/demo-video-v7.mp4` + `-720p.mp4` (26MB).
  YouTube/Loom upload remains the user's step (rescore3 ceiling note).

## 3. Deploy

- Commits: main `683d5a4` (page/data/archive/portability; staged archive
  work respected — 308→135 tracked, gitignored intermediates stayed out,
  untracked `verify-v2/` frames gitignored) + video/report commit on top;
  gh-pages `1621bb2` (site/ + screenshots). Pushed as xkreyss-arch
  (gh account switched; NaufalFairuzZaini lacks push permission).
- Live byte-check: index.html, app.js, style.css, og-card.png,
  data/newborn-venue-split.json, data/panels-manifest.json, data/latest.json
  all sha256-MATCH local site/ after Pages update (~40s).
- **True cold clone** from GitHub (50.8s, 135 tracked files, 83MB): served
  site + venue JSON HTTP 200; verify_fix136 / verify_fix2 / verify_fix3 /
  verify_fix4 all `RESULT: ALL OK` in the clone; collector `--help` guards OK.
- QA 1280/390/360 (above), screenshots refreshed (desktop hero/followup/
  newborn/replication/chart/explorer, mobile 390/360 hero, mobile360
  newborn/agegrid), key-grep clean (no API-key patterns in tree).

## 4. Exact remaining scheduled runs

```bash
# W1 +24h — 13 Dec 06:29:41Z
python3 scripts/newborn_requery.py --at 24h --prefix newborn --enrol data/newborn-enrol-20261212T062941Z.json
# W2 +24h — 13 Dec 08:36:00Z
python3 scripts/newborn_requery.py --at 24h --prefix newborn2 --enrol data/newborn2-enrol-20261212T083600Z.json
# followup2 (second 65h-cohort re-check) — ~14 Dec
python3 scripts/followup2_recheck.py --confirm-full   # --resume after a crash
# W1 +72h — 15 Dec 06:29:41Z
python3 scripts/newborn_requery.py --at 72h --prefix newborn --enrol data/newborn-enrol-20261212T062941Z.json
# W2 +72h — 15 Dec 08:36:00Z (~15.4h before 23:59 UTC deadline)
python3 scripts/newborn_requery.py --at 72h --prefix newborn2 --enrol data/newborn2-enrol-20261212T083600Z.json
# after each newborn run:
python3 scripts/newborn_venue_split.py && python3 scripts/build_panels_manifest.py && python3 scripts/verify_fix4.py
# then mirror new panels to site/data, update page/README/OG if numbers move,
# commit + push main + gh-pages, byte-check live.
```

Each re-query ~500+destination calls, ~7 min; refuses >5min early and
overwrite; checkpoints every 25. No multi-day replication claim until
+24h/+72h land; headline stays venue-qualified.
