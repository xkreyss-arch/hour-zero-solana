# Hour Zero iteration 4 — PAGE slice report (12 Dec 2026)

Scope: `site/`, `README.md`, `screenshots/`, repo archive (`.gitignore` +
`git rm --cached`). `data/`/`scripts/` untouched (parallel agent). No
commit/push/submit. Measured headless Chromium (CDP, cache disabled) at
1280×800 / 390×844 / 360×740 before and after; baseline reproduced
rescore3-viz exactly (9,602px / 3,369 words @1280).

## Before → after (measured)

| Metric | Before | After |
|---|---:|---:|
| Page height @1280 | 9,602px (12.0 scr) | **6,667px (8.3 scr)** — target ≤7,500 ✓ |
| Visible words @1280 | 3,369 | **2,169** |
| Page height @390 / @360 | 13,263 / 14,093 | 9,167 / 9,482 |
| Header @1280 / @360 | 822 / 1,169px | 739 / 1,021px |
| Forest plot @360 | y774–896 (below fold) | **y630–831 (starts in first screen)** |
| Forest @1280 / @390 | y452–646 / y687–821 | y409–602 / y645–866 |
| Stat row @360 | 192px, 3-across | 157px, **1+2 stacked** |
| Console/page errors, h-overflow | 0 / 0 | **0 / 0 at all widths** (also with all 16 `<details>` open) |
| Tracked files | 308 (191 video-work) | **116** after staging evidence (14 video-work) |

Section heights @1280: followup 2,176→1,028px (905→372w) · newborn
1,764→1,468 (541→471w, incl. new venue-split disclosure) · replication
1,719→1,332 (770→592w) · decay 1,185→1,041 · methodology 1,120→523 ·
appendix 325→268. `<details>`: 13→16, 0 open by default.

## 1. Mobile chart geometry (rendered label px, min per chart)

Dedicated 340-wide viewBox variants ≤640px (funnel short labels; forest
stacked label+value rows with full-width whiskers; age-grid 340×262),
re-rendered on breakpoint-crossing resize. Desktop age-grid capped at
780px card (rendered 750px, labels ~14.1px vs ~18.9px) and y-domain
0–60% (empty 0–20% band gone). Decay callout/small labels raised too.
Pooled forest row de-emphasised green→grey (descriptive only).

| Chart min label | @360 before | @360 after | @390 after | @1280 after |
|---|---:|---:|---:|---:|
| Funnel | 7.9px | **11.3px** | 12.4px | 12.6px |
| Forest | 6.8px | **10.8px** | 11.9px | 10.7px |
| Age-grid | 5.7px | **10.8px** | 11.9px | 14.1px |
| Decay | 8.2px | **10.3px** | 11.3px | 12.9px |

All ≥10px @360 ✓. Contrast (computed): ink/bg 15.12, ink/panel 16.75,
muted/bg 6.54, muted/panel 7.25, green/panel 6.60, amber-text/panel
7.82 — all text ≥4.5:1; funnel grey bar is graphic-only at 3.64:1.
Section intros now ink (was muted grey), bold inflation cut in
followup/replication/newborn intros. Nav @360: Appendix right edge
x=351, 11.52px (was 343 @11.2px), all 6 links fit.

## 2. Page edit (no disclosures/findings lost)

Launchpad table+intro+note, decay "how to read" dl, and methodology
Cite card collapsed into `<details>` (launchpad summary hint is
JS-filled: "423/489 known-launchpad venue · graduation +
destinations"). Followup/replication/newborn/age-grid intros and notes
re-edited shorter with every figure/qualifier kept (CIs, not-found
denominator, snapshot-level t-interval, exposure limit, scheduled
horizons, no-half-life, sources). Captions and footer trimmed (file
list lives under Cite). Hero de-triplicated: stat labels shortened to
one qualifier each (charts carry detail), raw filenames out of hero
source lines, forest source keeps the t-interval qualifier. Mobile:
stat 1+2 stack, header shrink (eyebrow/H1/lede; lede second sentence
hidden ≤640px, still in methodology), funnel source hidden on mobile
(repeated in followup note; forest qualifier stays visible).

## 3. OG card

Regenerated 1200×630 (79,834 B, was 89,699 B): funnel bars
(489/297/5/4, "not sequential survivors") fill the dead bottom-left;
Δ1h and newborn cards stacked right; "47.6% → 45.0%" on one line;
qualifiers kept (snapshot-level CI does not exclude 20pp, paired
−2.6pp, alive definition, URL). Existing og:image:alt remains accurate.

## 4. Repo archive (no history rewrite)

`git rm --cached` on 200 files + `.gitignore` patterns verified to
cover all 200 (and none of the kept files), so a later `git add -A`
cannot re-add them. Files remain on disk and in history.
308 → 108 after untracking, **116 tracked** after staging rescore3 (5) +
this report + 2 new mobile screenshots: data 25, site 21, skill-reviews 24,
scripts 14, video-work 14, screenshots 10,
qa 2, discussion 1, root 5.
Kept tracked: final video source (`NARRATION_V6.md`, `capture-v6.js`,
`cdp.js`, `gen-beats-v6.py`, `gen-captions-v6.py`, `qa-v6.js`,
`remotion/` src+config+lockfile), rescore/fix evidence reports
(incl. rescore3-*.md + this report, staged), final/fix-round QA,
framework discussion, current screenshots.
Archived: video audio/shots/frames/segments/verify-frames,
`remotion/public/`, motion-canvas, superseded narrations/captures/
generators, early skill reviews, QA screenshots + old QA reports,
b5-evidence/storyboard. README Files map rewritten to match, with the
cold-clone caveat (site+recounts run; video re-render needs
capture/TTS re-run, shipped video is the release asset).
Cold-copy test: tracked tree copied fresh (108 files, 30MB), served —
site + `data/latest.json` HTTP 200. (True cold clone only possible
after integration commits; uncommitted slice staged, not committed.)

## 5. Venue-split disclosure

Newborn rows carry venue (`dex` enrolment, `enrolment_dex` at +1h —
verified), so the disclosure is **computed in app.js from shipped
rows**, not hardcoded, at `#newborn-venue-split` under the newborn
note, marked `VENUE-SPLIT-INTEGRATION` in HTML for integration to
replace/augment with `data/newborn-venue-split.json` (window 2;
file appeared during this slice, not read/touched here):
pump-fun (n=426) 47.7%→47.9% flat; pumpswap (n=38) 63.2%→34.2%;
meteora-damm-v2 (n=21) 28.6%→14.3%; n<10 venues (15 pools) no %;
confounder/no-ranking caveat included. Same paragraph added to README.

## Screenshots

Fresh: desktop hero/followup/newborn/replication/chart/explorer,
mobile-hero (390), mobile360-hero, plus new mobile360-agegrid and
mobile360-newborn (venue split visible). Visually checked hero
(1280/360), age-grid (360), OG card.

## Stale video beats (for final render)

Narration v6 numbers all still true; no beat references page length,
stat-label wording, or the launchpad table being visible. Recapture
needed anyway at final render: hero (shorter stat labels, grey pooled
row), age-grid (capped card, 0–60% axis), followup/newborn/replication
(shorter intros, launchpad collapsed — capture-v6 selectors all still
exist; sensitivity/limits details-open logic unaffected). Optional:
beat 6 could add the venue split (pump-fun flat, pumpswap fell) —
currently undisclosed in video. `capture-v6.js` writes to ignored
`shots-v6/`/`remotion/public/` — files stay on disk for the render,
just untracked; don't `git add -f` them.

## Integration notes / risks

- My slice is staged (`git rm --cached` deletions + site/README/
  .gitignore/screenshots/rescore3/fix4 report); parallel agent's
  `data/`/`scripts/` changes left unstaged/untouched — commit must
  include both, and must not use `git add -A` blindly until their
  new files are reviewed (gitignore now blocks the archived bulk).
- Window-2 newborn data will change hero/newborn numbers + OG card
  (47.6%→45.0%, paired −2.6pp, venue split) — regenerate OG then.
- `/tmp` was 100% full during this slice (video files); QA used a
  workspace profile. Clean `/tmp/demo-video*.mp4` before final render.
