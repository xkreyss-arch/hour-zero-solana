# Hour Zero fix round 3 — INTEGRATION + VIDEO ZOOM + DEPLOY report (12 Dec 2026)

Deadline 15 Dec 2026 23:59 UTC. Nothing submitted. Inputs:
`fix3-data-report.md`, `fix3-site-report.md`, `rescore2-video.md`.
Frozen `data/latest.json` sha256
`59aeac036e94132c3e6fd04d462d466aa358501469aa9d17371905cbca5dcf87`
verified unchanged. `python3 scripts/verify_fix3.py` → **ALL OK**
(re-run at integration start; every number below recomputed in JS from
per-pool rows, never summary blocks).

## 1. Page integration

- Mirrored to `site/data/`: newborn enrolment, newborn +1h re-query,
  age grid, migrated destinations, pooled sensitivity, updated
  12-panel manifest (byte-identical copies), plus new CSVs
  `pools-newborn-enrol.csv` (500), `pools-newborn-1h.csv` (500),
  `pools-agegrid.csv` (960), `active_alive_recomputed` recomputed.
- **Hero:** third stat card — newborn 47.6% → 45.0%, paired −2.6pp
  (95% CI −4.47 to −0.73). Forest-plot source line now carries the
  snapshot-level caveat next to the pooled claim: pooled-binomial
  whiskers, snapshot mean +4.0pp, t-interval (df=2) −13.2 to +21.2pp,
  "does not exclude a 20pp cliff". Same qualification in the pooled
  stat label, meta/OG/Twitter descriptions, replication intro,
  methodology (AfterLaunch card + cannot-prove), and README — no
  unqualified "CI excludes 20pp" remains (grep-verified; the two
  remaining "excludes 20pp" strings are explicitly qualified:
  pooled-binomial, and replication-2-within-its-slices).
- **Newborn section** (nav: "Newborn", between 65h and Replication):
  enrolment 238/500 = 47.6% [43.3–52.0], median age 9.2 min;
  +1h 225/500 = 45.0% [40.7–49.4], found 500/500, paired −2.6pp
  CI [−4.47, −0.73] computed from discordant pairs (18 vs 5) in JS;
  transitions 220/238 stayed, 5 became; graduated 14, destinations
  5/14 Active-Alive, active-anywhere 230/500 = 46.0% kept separate
  from the primary endpoint. **+24h (13 Dec 06:29:41 UTC) and +72h
  (15 Dec 06:29:41 UTC) rows shown as "scheduled — not yet
  collected"** with no figures. Exposure-limited enrolment caveat and
  pre-committed ±5pp band stated.
- **Age grid:** SVG chart (log-age x, Wilson whiskers, n=120/slice,
  labelled by measured median age) + exact-values table collapsed.
  Flat 40–51% ~19min→~16h, 36.7% @~24h; cross-sectional warning and
  110/120 overlap with newborn enrolment stated in intro + caption.
- **Pooled sensitivity table** (in Sensitivity details): all six
  definitions recomputed in JS from the three snapshots' cohort rows
  — headline +2.86, reserve ≥$500 +0.71, reserve ≥$2k **+9.76**,
  volume ≥$100 **0.00**, volume ≥$500 0.00, pump.fun-only **−3.12**
  (sign flip) — each with Newcombe pooled-binomial CI, per-snapshot
  Δ, and snapshot-level t-interval. Headline t-interval
  [−13.2, +21.2] does not exclude 20pp, stated in intro, table
  caption, and note.
- **Migrated destinations:** Solana-depth note now appends the
  destination query — 22/22 found, 1/22 Active-Alive (counts only),
  median reserve $0.64 / volume $0, ~12h after re-check (computed;
  data report's "~14h" not copied). Caveat shrinks, stays.
- **OG card regenerated** (1200×630): 4-of-489 + pooled Δ1h with
  snapshot-level qualifier + newborn 47.6% → 45.0% card.
- **README** updated: newborn result + schedule, age grid, pooled
  sensitivity + t-interval, destinations 1/22, endpoints, verify_fix3
  + scheduled commands, files map. (Word count in §4.)
- Stale screenshots deleted (`desktop-chart-clean.png`,
  `desktop-leaderboard.png`); fresh `desktop-{hero,followup,newborn,
  replication,chart,explorer}.png`, `mobile-hero.png`,
  `mobile360-hero.png`.

### QA (headless Chromium, CDP, served site)

- 1280×800: funnel y=430–600, forest y=452–646 — both charts fully in
  first viewport; overflowX ≤0; errors [].
- 390×844: funnel y=419–537, forest y=690–824 — both in first screen;
  nav all 6 links fit (Appendix right edge 343 @390 and @360).
- 360×740: funnel y=493–600 in first screen, forest top y=774
  (below fold, as before); overflowX 0; errors [].
- Hero words ≈293 desktop / 282 mobile (was 231/220 — third stat +
  forest caveat; prose still ~70). Visible words ≈3,370 (newborn +
  age-grid sections added; methodology still collapsed).
- No "loading" text left; newborn/age-grid/pooled intros render the
  computed numbers above.

## 2. Video v6

- **Narration** (`video-work/NARRATION_V6.md`): beats 1/2/4 = v5 audio
  unchanged; beats 3/5/6/7/8/9 regenerated via ElevenLabs Magellan
  (approval cards approved). Beat 3 trimmed; beat 5 pooled claim
  corrected ("snapshot by snapshot, twenty points is not excluded");
  **beat 6 = newborn cohort** (47.6% → 45.0%, paired −2.6pp, 14
  graduated / 5 destinations active, +24h/+72h scheduled); beat 7 =
  age grid + pooled sensitivity (+9.8 / 0.0 / −3.1); beat 8 = limits +
  provenance/search (provenance-only beat cut); beat 9 close includes
  newborn. "Curve collapses" wording gone. All beats uniformly
  atempo=1.05 (pitch-preserved) to trim toward 2:30 without cutting
  findings: **162.9s = 2:43** (was 2:57; 2:30 not reached — findings
  kept, disclosed).
- **Zoom/highlight pass:** frames re-captured from the new page at
  1280×720 @1.5× (1920×1080 image, page text 1.5× larger than a 1920
  viewport capture — legible in frame checks). Per-beat slow zoom
  (1.00→1.05–1.08) with focus origin + amber highlight box/label on
  the cited panel (stat row, curve, followup table, forest plot,
  newborn table). **Captions moved to a dedicated strip below the
  image** — they no longer occlude any chart. Burned-in, word-
  proportional timing (not forced-aligned, as before).
- **Real interaction clip:** beat 8 tail (~8.5s) steps through 10
  headless-captured frames of the actual explorer: open, focus
  search, type CLAV, results filter to 22/489, scroll. Honest
  sequence capture, not a screen recording.
- **Stats (ffprobe):** 162.90s, 1920×1080, 30fps, H.264 + AAC stereo
  48kHz/160k (96kHz defect fixed), 96,117,049 bytes, faststart.
  **Loudness measured −14.40 LUFS integrated, TP −1.06 dBTP,
  LRA 2.60** (two-pass loudnorm; TP above −1.5 target, <0,
  YouTube-safe). Silence ≥1s only the 3.7s end card (159.2–162.9s,
  now with newborn line). 13 frame grabs inspected (montage):
  hero/highlight/caption strip, curve, followup, forest caveat,
  newborn, pooled sensitivity, CLAV interaction, end card — all
  legible, no stale frames, AI-voice label on every frame.
- **Release asset replaced:** `demo-video-v1` / `demo-video.mp4` =
  v6 (96,117,049 B, updated 2026-12-12T08:19:28Z). Backups:
  `~/workspace/hour-zero-video-backup/demo-video-v6.mp4` +
  `demo-video-v6-720p.mp4` (44MB).

## 3. Deploy

- main: commit `e4e9ce9` pushed to origin/main (98 files: data,
  scripts, site, screenshots, reports, video-work v6 sources/shots/
  audio). gh-pages: commit `0a4acfe` pushed (site at root incl.
  og-card.png + desktop-hero screenshot). Pushes via gh account
  switched to xkreyss-arch, switched back after.
- **Live byte-check:** index.html, app.js, style.css, og-card.png,
  data/panels-manifest.json, newborn +1h JSON, pooled-sensitivity
  JSON — all sha256 MATCH between local site/ and
  xkreyss-arch.github.io/hour-zero-solana.
- **Cold clone:** 77s, HEAD e4e9ce9, latest.json sha
  59aeac03… intact, verify_fix3 ALL OK in clone, site serves 200
  with newborn stat in HTML.
- Key-grep over repo (excluding node_modules/.git): clean.
- README 2,147 words.

## 4. Remaining defects + scheduled runs still needed

- **+24h newborn re-query: 13 Dec 2026 06:29:41 UTC / 13:29:41 WIB**
  `python3 scripts/newborn_requery.py --at 24h`
  then `python3 scripts/build_panels_manifest.py`,
  `python3 scripts/verify_fix3.py`, mirror JSON+manifest to
  `site/data/`, update newborn table row, README, redeploy.
- **Followup 2 (original 489): ~14 Dec 2026**
  `python3 scripts/followup2_recheck.py --confirm-full`
  then manifest + verify + page/README update + redeploy.
- **+72h newborn re-query: 15 Dec 2026 06:29:41 UTC / 13:29:41 WIB**
  (17.5h before deadline)
  `python3 scripts/newborn_requery.py --at 72h`
  then manifest + verify + mirror + page/README update + redeploy.
  No half-life fitted to four timepoints.
- Each re-query ~500+destination calls, ~8 min. Scripts refuse
  overwrite/early runs; checkpoints retained.
- Video upload to YouTube/Loom/X remains the user's step (listing
  requirement); artifact alone does not satisfy it.
- Collector env-key fallback for additive scripts still absent
  (README flags it honestly).
