# Hour Zero iteration 5 — cheap-gains polish report (12 Dec 2026)

No submit. Deadline 15 Dec 23:59 UTC. Inputs: rescore4-viz (8.2 PASS),
rescore4-competitive (7.8), rescore4-methodology (8.3 PASS); avg 8.24,
target ≥8.5. All figures recomputed from per-pool rows; frozen
`data/latest.json` sha256 `59aeac03…` unchanged. Commits: main
`8002ec0`, gh-pages `e52ffe6`.

## 1. Viz (rescore4-viz cheapest gains 1–5, all landed)

Measured headless Chromium, cache off, before → after:

| Metric | Before | After |
|---|---:|---:|
| Page @1280 | 7,299px / 9.1 scr / 2,509w | **6,641px / 8.3 scr / 2,226w** |
| Page @390 / @360 | 10,230 / 10,598px | **8,930 / 9,471px** (2,088w) |
| Forest card @360×740 | y591–913 (below fold) | **y460–718 — fully above fold** |
| Forest card @390×844 | y589–931 | **y450–724** |
| Header @360 | 1,037px | **842px** |
| Newborn section @1280 | 1,969px | **1,616px** |
| Replication section @1280 | 1,463px | **1,006px** |
| Story tables @360 (scroll/client) | 1.7–2.5× | **followup 1.00×, newborn 1.13×, replication2 1.08×, age-grid 1.00×** |
| Chart min label @360 | ≥10.3px | **≥10.3px** (funnel 11.4, forest 10.9, age-grid 10.9, decay 10.3) |
| Errors / h-overflow | 0 / 0 | **0 / 0 at 1280/390/360** |
| `<details>` / buttons | 16 / 0 | **19 / 1** (+ embed copy) |

- **Collapsed one table per heavy section:** newborn exact-values table
  and replication-2 table → `<details>` with JS-filled summary hints
  carrying the headline figures (47.6→45.0% · 50.2→46.0% · pooled
  −3.4pp; Δ1h 0.0pp · per-cohort %). Intros/venue disclosure stay visible.
- **Mobile priority columns (≤640px):** secondary columns hide
  (followup age/found/median-vol; newborn when/found; replication
  rep1/median-reserve; age-grid window; decay $10k/$100k/bar), priority
  tables `min-width:0` + wrapping cells. Appendix explorer/venue/
  pooled-sensitivity tables remain scrollable by design (collapsed).
- **Axis caps:** decay y-axis 0–100% → **0–80%** (labelled in subtitle +
  aria; max point 69%, empty top band gone). Age-grid keeps 0–60% and
  gains a shaded **observed-range band 36.7–50.8%** with annotation.
- **Mobile header trim:** eyebrow hidden ≤640px (attribution repeats in
  footer/sections), H1 1.45rem, tighter stat cards/labels, funnel rows
  40→30, forest rows 42→33, forest caption qualifier hidden on phones.
- **One honest interactive element:** age-grid points are focusable
  (`tabindex=0`, `role=button`, full aria-labels), tap/click/Enter/Space
  updates an `aria-live` readout with exact slice values (k/n, %, Wilson
  CI, query window) from the same shipped rows — offline, no new data.
  Verified: 8 points, readout for 24h slice exact. Container role
  changed `img`→`group` so interactive children are exposed correctly.

## 2. Share pack (rescore4-competitive gap 4)

- `site/chart-funnel.png` (1100×746, 90,360 B), `site/chart-forest.png`
  (1100×746, 87,787 B), `site/chart-agegrid.png` (1632×948, 140,855 B):
  rendered from the live cards at 2× with Hour Zero header + qualifier/
  URL footer; visually checked. Linked from a compact Share section
  (152px @1280) with the OG card.
- Embed snippet (iframe, frozen-snapshot wording) in a collapsed
  details with a **Copy embed snippet** button (Clipboard API +
  execCommand fallback + honest failure status; headless Chromium denies
  clipboard, fallback message verified — snippet remains selectable).
- `share/x-thread.md`: 7-post draft, 205–258 chars/post, venue-qualified,
  pumpswap mechanism included, chart-attach notes, "update if scheduled
  runs land" warning. **Draft only — not posted.**

## 3. Pumpswap disclosure (rescore4-methodology defects 3–4)

Recomputed from enrolment/+1h per-pool rows; generator extended
(`scripts/newborn_venue_split.py` now emits `non_pump_ex_pumpswap` +
`pumpswap_mechanism` per window and pooled; derived JSON + manifest
regenerated and mirrored byte-identical):

- Non-pump ex-pumpswap: **16→11/85 = −5.88pp** pooled (discordant 8/3;
  W1 11→8/36 −8.33pp, W2 5→3/49 −4.08pp). "Minority venues show a
  cliff" corrected everywhere (page, README, meta/OG lead-ins now
  "No first-hour cliff on pump.fun", copy_ready_text) to
  **pumpswap-driven**.
- Pumpswap median reserve **$11,297 pooled at enrolment ($10,864 W1,
  $12,495 W2) → $0.01 at +1h** ($3.28 W1); 48/77 Active-Alive at
  enrolment vs pump.fun median reserve ≈$1,285.
- **29 of 37** non-pump down-transitions are pumpswap; all 29 lost the
  reserve bar (21 fell below $1; median $21,185→$0.01) while still
  passing volume/trades; **0/29 graduation-flagged (0/77 overall)** —
  no destination ascertained, active-anywhere unknown where the drop
  is. Page + README name it a birth-address reserve collapse, not
  demonstrated liquidity death.
- `scripts/verify_fix5.py` recounts all of the above independently
  (+ manifest sha, mirrors, share PNGs, minority-claim grep, CSV rows):
  **RESULT: ALL OK**. verify_fix136/2/3/4 also ALL OK.
- `scripts/export_csvs.py` added (0 calls, auto-detects future
  +24h/+72h/followup2 panels); regenerating normalised 6 CSVs
  (column order, age_hours rounding, `enrolment_active_alive` now in
  newborn2-1h too) — row counts unchanged (5,485 total).

## 4. Scheduled-runs playbook

`skill-reviews/scheduled-runs-playbook.md`: exact commands/times for
W1/W2 +24h (13 Dec 06:29:41Z / 08:36:00Z), followup2 ~14 Dec
(`--dry-run` then `--confirm-full`, `--resume` after crash), W1/W2 +72h
(15 Dec 06:29:41Z / 08:36:00Z); derive→verify→mirror→page/README/OG/
share→QA→deploy→byte-check→cold-clone steps per run, both outcome
wordings pre-written, venue-split-script +1h-only limitation flagged;
**video freeze** (ElevenLabs ~4 credits, no re-narration, v7 ships or
text-card patch only) and **submit freeze** (submit last verified state
if +72h integration isn't byte-checked by 15 Dec 18:00 UTC).

## 5. Deploy evidence

- Main `8002ec0` pushed; gh-pages `e52ffe6` pushed (site/ + screenshots/).
- **Live byte-check:** index.html, app.js, style.css, og-card.png,
  chart-funnel/forest/agegrid.png, data/newborn-venue-split.json,
  data/panels-manifest.json, data/latest.json — all sha256-MATCH local
  `site/` (second poll, ~30 s after Pages update).
- **Cold clone** from GitHub: 53.9 s, 150 tracked files, 86 MB; site +
  chart PNG HTTP 200; verify_fix136/2/3/4/5 all `RESULT: ALL OK` in
  the clone; `export_csvs.py --dry-run` OK.
- Screenshots refreshed (desktop hero/followup/newborn/replication/
  chart/share/explorer, mobile 390 hero, mobile360 hero/newborn/
  age-grid), 0 errors each; hero/decay/mobile360 visually checked.
- Key-grep clean (no API-key patterns in shipped files).

## Honest remaining gaps

Static vs live and no 7/30-day curve remain the competitive cap
(rescore4 ceiling ~8.0–8.1 with scheduled runs + share pack); this
round closes the share-pack and disclosure items and the viz cheap
gains, it does not manufacture liveness. Copy-button success path is
unverified in a real browser (headless denies clipboard; fallback
verified). Appendix tables still pan on phones. Scheduled runs and
the user's video-upload/submit steps remain.
