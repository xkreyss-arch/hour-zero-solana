# Hour Zero — scheduled-runs playbook (written 12 Dec 2026, iteration 5)

Deadline: **15 Dec 2026 23:59 UTC**. No submit in this playbook — submit is
the user's step. Five runs remain. Every run: fire → derive → verify →
mirror → page/README/OG/share → QA → commit/push main + gh-pages →
live byte-check. A half-integrated run ("scheduled" rows with no figures,
or figures with no manifest stamp) is worse than a smaller promise kept:
if integration cannot finish, say so on the page with the actual state.

Collectors refuse to overwrite a horizon, refuse >5 min early (newborn),
and checkpoint every 25 pools. Never use `--allow-early` to hit a nicer
label; if a run fires late, label the actual elapsed/fetch window.
API key: `COINGECKO_API_KEY` env (Pro) or the author's vault surrogate;
never commit a key. Each newborn re-query ≈500 + destination calls,
~7–8 min. Followup2 ≈489 + destination calls, ~7 min.

## 1. Exact runs

```bash
cd ~/workspace/long-tail-hackathon
git pull --ff-only   # start from the deployed main

# --- W1 +24h — 13 Dec 2026 06:29:41 UTC (13:29:41 WIB) ---
python3 scripts/newborn_requery.py --at 24h --prefix newborn \
  --enrol data/newborn-enrol-20261212T062941Z.json
# crash? re-run the same command + --resume

# --- W2 +24h — 13 Dec 2026 08:36:00 UTC (15:36:00 WIB) ---
python3 scripts/newborn_requery.py --at 24h --prefix newborn2 \
  --enrol data/newborn2-enrol-20261212T083600Z.json

# --- Followup2 (original 489, second re-check) — ~14 Dec 2026 ---
# No scheduled instant exists in the manifest (planned_for 2026-12-14);
# fire when the operator is available that day and label the actual
# fetch window. Dry-run first (0 calls):
python3 scripts/followup2_recheck.py --dry-run
python3 scripts/followup2_recheck.py --confirm-full
# crash? python3 scripts/followup2_recheck.py --confirm-full --resume

# --- W1 +72h — 15 Dec 2026 06:29:41 UTC (13:29:41 WIB) ---
python3 scripts/newborn_requery.py --at 72h --prefix newborn \
  --enrol data/newborn-enrol-20261212T062941Z.json

# --- W2 +72h — 15 Dec 2026 08:36:00 UTC (15:36:00 WIB) ---
# ~15.4 h before the 23:59 UTC deadline. This is the squeeze run:
# integration must be mechanical by then (see freeze rules).
python3 scripts/newborn_requery.py --at 72h --prefix newborn2 \
  --enrol data/newborn2-enrol-20261212T083600Z.json
```

Dry-runs (0 calls, safe any time before the run):
`python3 scripts/newborn_requery.py --at 24h --prefix newborn --enrol <file> --dry-run`
(and the 72h/newborn2 equivalents).

## 2. After each newborn run (+24h, then +72h)

1. **Derive (0 calls):**
   ```bash
   python3 scripts/newborn_venue_split.py   # NOTE: +1h only today — see below
   python3 scripts/build_collected_index.py # scale/history/routes/checker index
   python3 scripts/build_panels_manifest.py # auto-detects 24h/72h panels
   python3 scripts/export_csvs.py           # auto-detects new horizon CSVs
   ```
   `newborn_venue_split.py` currently computes the paired **+1h** split
   only. For +24h/+72h, extend it the same way (paired vs enrolment, by
   enrolment dex, pumpswap mechanism + ex-pumpswap) **before** quoting a
   venue split at the new horizon — or quote counts recomputed by an
   independent verify script. Do not reuse the +1h split as if it were
   the +24h split. The pumpswap question to answer at each horizon:
   does pump.fun hold, does pumpswap stay collapsed, any graduation
   flags/destinations now?
2. **Verify (all must print `RESULT: ALL OK`):**
   ```bash
   for v in verify_fix136 verify_fix2 verify_fix3 verify_fix4 verify_fix5; do
     python3 scripts/$v.py | tail -1; done
   ```
   Add/extend a verify for the new horizon (independent recount from
   per-pool rows, stored flags ignored) in the same commit as the data.
3. **Mirror to site:** copy the new panel JSON(s),
   `data/newborn-venue-split.json`, `data/panels-manifest.json` to
   `site/data/` (byte-identical; `verify_fix5.py` checks mirrors).
   `build_collected_index.py` already writes both collected mirrors;
   run `python3 scripts/verify_collected.py` (must print ALL OK — it
   fails if the index is stale vs panels on disk).
   New CSVs land in `site/data/` via `export_csvs.py`; link them in the
   explorer CSV line in `site/index.html`.
4. **Page/README/OG/share wording — follow the result, both branches
   pre-written here:**
   - Newborn table: replace the "+24 hours (scheduled)" row with the
     measured row(s) per window + pooled; keep per-window primary and
     the one-morning/within-window CI caveat. Same for +72h. Update the
     collapsed-table summary hint (JS-filled) and intro.
   - Longitudinal step chart (`#newborn-step`, rendered in `app.js`
     `renderStepChart` from the same per-pool stats): at +72h, wire the
     +72h stats in as a fourth point per window, remove/move the
     "+72 h scheduled — not yet collected" zone annotation, update the
     end labels/aria/source/note and regenerate `site/chart-step.png`
     + newborn screenshots. Never draw a future point before collection;
     pooled stays unplotted, descriptive only.
   - If the share is still ≈40–50% at +24h: "the first-day share holds;
     the collapse to ≈0 is a days-2–3 phenomenon in these cohorts" —
     only if both windows agree in direction.
   - If it fell hard by +24h: "the decline is a first-day phenomenon,
     not hour one" — with the paired pp + CI, per window.
   - Venue split at the new horizon replaces/extends the +1h paragraph;
     keep "pumpswap-driven / ex-pumpswap" characterisation honest at
     that horizon. Headline stays venue-qualified.
   - No half-life from 4 timepoints. No survival curve. Destinations
     secondary, never merged into the primary endpoint.
   - README: newborn section, "Data as of" line, scheduled paragraph
     (remove the landed horizon), sensitivity/limits if numbers move.
   - OG card + `site/chart-*.png` + `share/x-thread.md`: regenerate/
     update only if a quoted number moved; otherwise leave byte-stable.
     Meta/OG/Twitter descriptions must match the page headline.
5. **QA:** serve `site/`, headless-check 1280/390/360 (0 console errors,
   0 horizontal overflow, forest above fold at 360, chart labels
   ≥10px at 360), refresh `screenshots/`.
6. **Deploy:**
   ```bash
   git add -A && git commit -m "<run> integration: <headline numbers>"
   git push origin main
   git worktree add /tmp/hour-zero-ghpages gh-pages
   rsync -a --delete --exclude .git --exclude screenshots site/ /tmp/hour-zero-ghpages/
   rsync -a screenshots/ /tmp/hour-zero-ghpages/screenshots/
   cd /tmp/hour-zero-ghpages && git add -A && git commit -m "Deploy <run> (main <sha>)" && git push origin gh-pages
   cd ~/workspace/long-tail-hackathon && git worktree remove /tmp/hour-zero-ghpages
   ```
   Push account must be `xkreyss-arch` (`gh auth status`; switch with
   `gh auth switch` if needed — the other account lacks push rights).
7. **Live byte-check** (~40 s after Pages update): sha256 of live
   `index.html`, `app.js`, `style.css`, `og-card.png`, the new panel
   JSON and `data/panels-manifest.json` must match local `site/`.
   Then a cold clone: clone from GitHub, serve `site/`, run all
   verify scripts in the clone.

## 3. After followup2 (~14 Dec)

Same derive/verify/mirror/QA/deploy chain, plus:
- Run `build_collected_index.py` + `verify_collected.py` in the derive
  chain (scale/history/routes/checker index), then
  `build_panels_manifest.py` auto-detects `followup2-*.json`;
  `export_csvs.py` writes `pools-followup2.csv` — link it in the explorer.
- Wording follows the count: expect a floor effect (0–4 of 489). If
  still ≈0–4: "still ≈0 at ~6–13 days; liquidity/activity split as
  before" with the exact count/CI and median reserve. If materially
  more survive, say so plainly and re-check the 65h framing.
  Destinations in-run, counts only, never merged.
- Update followup section, README 65h section + "Data as of", hero
  only if the headline number actually changes (it is the 65h figure;
  followup2 is a second status point, not a replacement headline
  unless the author decides otherwise).

## 4. Freeze rules

- **Video freeze:** ElevenLabs quota is ~4 credits — **no re-narration**
  without top-up/reset. Video v8 (2:31, release asset `demo-video.mp4`;
  v7 + silent pumpswap-qualifier overlay on venue frame/end card, audio
  stream bit-identical) ships as-is. +24h/+72h/followup2
  results go on the page/README/OG, not into narration. Upload
  (YouTube/Loom/X) is the user's step; do it before the +72h squeeze,
  not after. If page numbers move after upload, the video's "scheduled"
  wording is stale — the page is canonical; note it in the submission
  text rather than re-rendering under deadline pressure.
- **Submit freeze:** submitting with +24h (+ followup2) landed beats
  missing the deadline chasing +72h. Hard rule: if W2 +72h integration
  is not deployed and byte-checked by **15 Dec 18:00 UTC**, submit the
  last verified deployed state and stop integrating. No new panels,
  no copy rewrites, no OG regeneration after that point — only
  submit-form mechanics. Never submit a state whose live byte-check
  has not passed.
- **Data freeze:** `data/latest.json` (Snapshot 1) is frozen
  (sha256 `59aeac03…`); collectors are additive-only and refuse
  overwrites. A failed/partial run is reported as failed/partial —
  never back-filled, back-dated, or silently dropped from the manifest.

## 5. Latest-snapshot refresh (added 12 Dec 2026, competitive part 1)

Separate labelled panel; frozen panels/video numbers never move.
Pre-commitment: `skill-reviews/refresh-precommit-2026-12-12.md`.
First refresh landed 12 Dec 12:29 UTC (n=1,479, 80 calls, Δ1h 0.0pp).
Refreshes since: 12 Dec 15:44 UTC (n=1,410, Δ1h +20.45pp) and
19:55 UTC (n=1,380, Δ1h −1.82pp); pooled across all six same-method
snapshots +4.91pp (565/1,080 vs 512/1,080), t-interval df=5
−4.39 to +14.60pp. (Earlier pooled figures in dated reports —
4-snapshot +1.88pp — are superseded; README "Latest snapshot" is
the current record.)

Cadence: about every 3h through judging (~22 Dec), superseding the
original 12h plan in the pre-commitment. Mechanical chain per run, abort =
leave previous pointer live and report, never back-fill:

```bash
cd ~/workspace/long-tail-hackathon && git pull --ff-only
python3 scripts/refresh_snapshot.py --confirm-full   # ~80 calls, ~2 min
python3 scripts/build_collected_index.py  # history/scale/checker stay current
python3 scripts/build_panels_manifest.py
cp data/panels-manifest.json site/data/panels-manifest.json
python3 scripts/export_csvs.py
python3 scripts/verify_refresh.py   # must print RESULT: ALL OK
python3 scripts/verify_collected.py # must print RESULT: ALL OK
# then commit/push main + gh-pages + live byte-check exactly as §2.6-2.7
# (files: data/refresh-*.json, data/raw/refresh-*.json,
#  data/panels-manifest.json, site/data/refresh-latest.json,
#  site/data/panels-manifest.json, site/data/pools-refresh-latest.csv,
#  data/collected-{summary,index}.json + site/data mirrors)
```

Guards (skip the occurrence, do not queue a catch-up):
- Skip if a newborn/followup2 scheduled run is integrating within
  ±2h of the refresh time — those runs win, always.
- Skip 15 Dec 12:00–23:59 UTC (submit freeze); resume 16 Dec.
- Collector itself refuses if previous refresh <3h old (double-fire)
  and refuses to overwrite archives; `data/latest.json` sha checked.
- After 22 Dec 12:00 UTC: stop refreshing, remove the cron job, and
  leave the last verified pointer live with its exact stamp.
- Page copy needs no edits per run: strip/table/pooled note render
  from `site/data/refresh-latest.json`. If Δ1h ever reads ≥10pp, the
  run report must flag it plainly (pre-commitment) — do not drop or
  delay the panel because it complicates the story.
