# Hour Zero — Improvement Round 2 Integration Report (12 Dec 2026)

Integration of the two parallel slices (fix2-data-report.md,
fix2-site-report.md): replication 2 + panels manifest wired into the page,
video re-rendered as v5, deployed to main + gh-pages. Nothing submitted —
the user's YouTube upload + own-Chrome submit are still pending.
Deadline 15 Dec 2026 23:59 UTC.

## What integrated

- Mirrored byte-identical into `site/data/`:
  `replication2-20261212T054112Z.json` (sha256 606ed475…),
  `panels-manifest.json` (sha256 31a84054…). The manifest's `file` paths
  (`data/…`) resolve correctly relative to the site root.
- `#replication` restructured, compact: pooled Δ1h across the three
  snapshots is the headline stat (hero stat card + section intro +
  hero finding), replication-2 per-cohort table visible (cohort actual
  age, slice width, n, replication 2 / Snapshot 1 / replication 1
  Active-Alive with Wilson CIs, median reserve), replication-1 detail
  collapsed into `<details>`, sensitivity stays collapsed.
- All figures computed in `app.js` from per-pool rows at render
  (replication2Stats + pooled across Snapshot 1 + replication 1 +
  replication 2); summary blocks in the JSON are never read. Rendered
  values match the independent recount (`scripts/verify_fix2.py` →
  ALL OK; `scripts/verify_fix136.py` → ALL OK) exactly: pooled
  +2.86pp (215/420 vs 203/420, Newcombe CI −3.89 to +9.57pp, excludes
  the 20pp bar), replication 2 Δ1h 0.0pp (108/220 vs 108/220),
  per-cohort 49.09/49.09/51.50/16.82/0.45%, slice widths
  7.6/6.9/3.9/6.6/11.6 min, 0 overlap with earlier snapshots.
- Honest stamps: data-as-of line rendered verbatim from
  `panels-manifest.json` (UTC + WIB per panel); followup2 rendered as
  "planned ~14 Dec 2026, not yet collected", never as measured.
  Birth-slice widths disclosed in the table caption, per-row slice
  width, intro and note; 6–24h pagination ceiling (200) disclosed in
  caption, methodology and README. Do-not-say list honoured: no LIVE
  (0 occurrences in rendered text), pooled labelled descriptive with
  per-snapshot Δ primary, oldest slice 1/220 framed as ≈0 not revival.
- Hero/meta/footer/methodology/cite/provenance updated from "either
  snapshot" to three snapshots; README updated (pooled Δ1h, n=1,080
  replication, 2,036 distinct pools measured = 489+467+1,080 zero
  overlap, plus 489 re-checked; data-as-of line; new scripts/files;
  followup2 14 Dec command). Page: 7,451px @1280 (was 6,861 after
  edit-down, 12,983 before it), 3,619 visible words (was 3,208 /
  12,625) — the growth is the replication-2 table + pooled headline;
  replication 1 collapsed to compensate.
- Fresh screenshots: desktop-hero, desktop-chart-clean,
  desktop-leaderboard (venues details opened), desktop-explorer
  (explorer details opened), mobile-hero — all from the new page.
- `data/latest.json` sha256 still
  59aeac036e94132c3e6fd04d462d466aa358501469aa9d17371905cbca5dcf87
  (repo + site mirror). Key-grep clean (no API keys/secrets in site,
  README, data, scripts, reports).

## Video v5

- Narration wording changed only where replication 2 / pooled numbers
  made v4 untruthful: beat 5 (both replications + pooled 2.9 points)
  and beat 9 ("Three snapshots in…", was "Twice measured…").
  Regenerated only those two beats via ElevenLabs Magellan
  (approval granted): beat 5 = 22.56s, beat 9 = 13.12s. Other beats
  keep v4 audio. Old beat 5/9 audio backed up in
  `~/workspace/hour-zero-video-backup/audio-v4-beat{5,9}.mp3`.
- Stale frames re-captured from the new page at 1920×1080
  (`video-work/capture-v5.js` → `v5-hero/chart/followup/replication/
  sensitivity/prov/method/limits.png`; sensitivity + provenance
  details opened for their beats, limits beat shows
  "What this data cannot prove").
- Rendered Remotion (5302 frames) + two-pass loudnorm (I=-14, TP=-1.5,
  LRA=11; raw -23.87 LUFS): final **176.80s (2:57), 1920x1080, 30fps,
  H.264 + AAC 160k, faststart, 71,309,088 bytes, measured -14.38 LUFS
  integrated, true peak -0.57 dBTP, LRA 2.70 LU** (ffprobe verified).
  Burned-in captions + Magellan label + 3.5s end card retained.
- Backups: `~/workspace/hour-zero-video-backup/demo-video-v5.mp4` +
  `demo-video-v5-720p.mp4` (1280x720, 22,908,641 bytes).
- GitHub Release `demo-video-v1` asset `demo-video.mp4` replaced with
  v5 (same direct link); verified size 71,309,088 + sha256
  b952c710... matching local, HTTP 200 Content-Length 71309088.
  gh account switched to xkreyss-arch for upload, back after.
- Frame checks: 10 timestamps (6/22/45/72/95/118/132/150/167/175s)
  visually inspected as montage — captions readable every beat,
  correct panel per beat, pooled +2.86pp stat + replication-2 table
  on screen in beat 5, sensitivity/provenance details open, limits
  card in beat 8, end card legible, no LIVE/BEAT labels.

## Deploy evidence

- main: commit 9e574b3 pushed to origin/main. gh-pages: commit
  f7f6faa pushed (site at root, `og-card.png` at gh-pages root).
  Pushes done with gh account switched to xkreyss-arch, switched
  back to NaufalFairuzZaini after each.
- Live byte-check (curl, after Pages picked up the deploy):
  index.html, app.js, style.css, og-card.png, data/latest.json
  (59aeac03...), data/replication2-20261212T054112Z.json,
  data/panels-manifest.json, followup + replication1 JSON all
  BYTE-MATCH local site/; demo URL HTTP 200; og-card URL HTTP 200
  (78,008 bytes).
- QA re-run (headless Chromium, local serve of the exact deployed
  bytes + cold clone): 1280x800 / 390x844 / 360x740 — 0 console/page
  errors, 0 horizontal overflow, mobile curve complete (no SVG text
  outside viewport), LIVE 0x, "collapse" 0x. Page 7,451px @1280.
  Note: headless Chromium in this VM cannot reach github.io through
  the egress proxy (ERR_TUNNEL_CONNECTION_FAILED), so live rendering
  was verified by byte-match + identical-bytes local QA, not by a
  live browser render.
- Cold-clone test: `git clone --depth 1` of origin/main in 46s
  (<5 min), served `site/` over HTTP 200 with manifest + replication2
  data present; QA on the cold clone identical to above.
- Key-grep clean; data/latest.json sha256 still 59aeac03...

## Remaining known defects / honest limits

- Birth-slice limitation unchanged and now measured wider in
  replication 2 (3.9–11.6 min slices): bigger n narrows CIs within
  slices, bin coverage does not improve. Cohort levels still swing
  (24h slice 49.0/12.9/16.8%).
- Pooled Δ1h is descriptive (three calendar days); per-snapshot Δ
  values are primary. The pooled CI includes 0 — "no cliff detected
  and 20pp excluded", not "Δ is exactly 0".
- Second longitudinal re-check not yet collected (planned ~14 Dec,
  `python3 scripts/followup2_recheck.py --confirm-full`, 489 calls,
  then `python3 scripts/build_panels_manifest.py` + re-integrate).
  Until then the page/README/video say planned, not measured.
- OG card still shows Snapshot 1 curve + 4/489 (truthful; pooled
  Δ1h is in og:description text, not on the card image).
- Video captions are word-proportional within each beat, not
  forced-aligned; beat 5 is denser than v4 (46 words).
- Submission still pending user actions: YouTube upload + submit
  from user's own Chrome. Nothing was submitted by this round.
