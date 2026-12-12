# Hour Zero fix3 — PAGE slice report (12 Dec 2026)

Scope honoured: `site/`, `README.md`, `screenshots/` only. `data/` and
`scripts/` untouched (parallel agent). No commit/push/submit.
Method: served `site/` on :8766, headless Chromium (Playwright build 1187)
via CDP, device emulation 1280×800 / 390×844 / 360×740, reduced-motion
emulated. Before-numbers re-measured by me and matched rescore2 exactly
(hero 617px/364w, chart SVG y=789, mobile hero 1,250px chart y=1,557,
Appendix right edge x=468 @390, methodology 1,201 visible words).

## Before → after (measured)

| Metric | Before | After |
|---|---:|---:|
| Hero words (header innerText) | 364 | **231 desktop / 220 mobile** (incl. both chart labels, sources, stamp; prose-only ≈70) |
| First chart data @1280×800 | decay SVG y=789 (11px sliver, first point ≈955) | **funnel+forest SVG y=411, ends y≈605 — fully in first viewport** |
| First chart @390×844 | y=1,557 (1.8 screens) | **funnel y=377, forest y=627–761 — both in first screen** |
| First chart @360×740 | y=1,644 | funnel y=421, forest y=660 (top visible, ends 782) |
| Header height | 617 / 1,250 / 1,337px | 741 / 941 / 961px (taller desktop because it now *contains* both charts; prose wall gone) |
| H1 / lede | 31.2px "Hour Zero" / 16.8px muted | **46.4px finding headline / 18.1px ink lede** (mobile 27.5/16.3) |
| Prose measure | ~995px (~115 ch) | **≤68ch** (method block 548px; captions padded to 68ch) |
| Visible words (page) | 3,619 | **2,544 desktop / 2,521 mobile** |
| Methodology visible words | 1,201 | **259** (full text, finding statement, cannot-prove, could-not-measure collapsed; 4-line disclosure summary stays visible) |
| Page height | 7,451 / 13,810 / 14,695px | 7,265 / 10,203 / 10,709px |
| Nav Appendix right edge | x=468 @390 (clipped) | **x=351 @390 and @360 — all 5 links fit, no scroll needed** |
| Tables mobile | 566/755/560px in 360 client, clipped captions, no cue | same intrinsic widths (honest columns) + **sticky first column (computed `position:sticky`), "scroll →" pill on the 10 overflowing wraps @390/360 (0 @1280), sticky caption capped at viewport−56px** |
| Console/page errors | 0 | **0 at all three widths** |
| Horizontal page overflow | 0 | **0** (overflowX ≤0 everywhere) |
| README | 3,069 words | **1,637 words** |

## What changed

1. **Hero cut to OG discipline.** H1 = the finding (JS recomputes hours/k/n
   from followup rows; static fallback identical), one lede line
   (definition + birth-slice + pool≠token), 2 stat cards, then the visual.
   The ~170-word finding box, honest-framing box and "Rule fired" line moved
   verbatim into Methodology as collapsed "Full finding statement &
   pre-registered rule". Finding stated once in prose before the chart
   (stat cards repeat the two headline numbers as data, by design).
2. **Strongest evidence owns the visual.** Hero = two computed SVG panels:
   funnel 489 → 297 reserve ≥$1k → 5 volume ≥$10 → 4 alive (labelled
   "counts meeting each part of the bar, not sequential survivors"; 18 ≥2
   trades in subtitle) and Δ1h forest plot (Snapshot 1 +12.0, Replication 1
   0.0, Replication 2 0.0, Pooled +2.86pp; Newcombe 95% whiskers, 0 line,
   dashed amber 20pp cliff bar). Both have full aria-labels with values.
   Sections reordered 65h → Replication → Curve; Snapshot 1 curve intact and
   reachable via nav "Curve" (decay SVG unchanged, y=4,473 desktop).
3. **Mobile affordance** as table above; nav type/padding shrunk to fit.
4. **Type/measure:** clamp H1, ink lede, H2 1.5rem, 68ch prose/captions,
   methodology collapsed (259 visible words, disclosures preserved).
5. **CSV + search.** `site/data/pools-{snapshot1,followup-65h,replication1,
   replication2}.csv` (489/489/467/1,080 rows, generated from shipped JSONs,
   `active_alive_recomputed` column recomputed, not copied) linked in the
   explorer; client-side search over address/name/symbol/base-token/venue,
   offline, no CDN. Verified in-browser: "CLAV" → 22 rows, address prefix
   "9UywzG" → 1 row, count line updates.
6. **README** 1,637 words, judge-in-2-minutes order, Files map now honestly
   covers `video-work/ skill-reviews/ qa/ discussion/ screenshots/` as
   production/evidence history. Collector honesty: verified in
   `scripts/collect.py` that env/`.env` `COINGECKO_API_KEY` fallback is real
   (env → vault-try → .env) and documented it; the additive collectors'
   vault-only key path is flagged in README as **no env fallback yet** —
   fix belongs to the parallel scripts agent, not edited here.
7. **OG card regenerated** (1200×630, 96,653 B): funnel + pooled Δ1h
   +2.86pp card, no curve, no 49.0%/0.0% label collisions (labels gone with
   the S1 curve); og/twitter alt text updated to match.

## Verification

- 0 errors, 0 overflow @1280/390/360; skip links present (2);
  reduced-motion emulated `matches=true` (existing CSS kills reveal/smooth
  scroll); contrast computed: ink/paper 15.12, muted/paper 6.54,
  muted/white 7.25, green/white 6.60, amber-dark/white 7.82, pill
  paper/ink 16.11, link/paper 7.06 — all ≥4.5:1.
- Fresh screenshots: `screenshots/desktop-{hero,followup,replication,chart,
  explorer}.png`, `mobile-hero.png`, `mobile360-hero.png` (new).
  `desktop-chart-clean.png` and `desktop-leaderboard.png` are pre-fix3 and
  now stale (curve position/caption measure) — left in place, integration
  may delete; not deleted here (evidence caution).

## Video beats that go stale (re-capture before final render/upload)

Narration numbers all still true; frames/order stale:
- **Beat 1 (hero)** — new headline/funnel/forest hero; old frame shows
  "Hour Zero" + finding box.
- **Beat 3 (curve)** — curve is now the third section ("Curve" nav), after
  followup/replication; capture scroll target/order changes.
- **Beats 4–5 (followup/replication)** — same tables, new 68ch prose,
  caption measure, sticky first column; frames differ.
- **Beat 8 (limits)** — "What this data cannot prove" is now a collapsed
  `<details>`; capture must open it (old scroll-to-h3 lands on a summary).
- Beats 2/6/7/9 frames largely unchanged (method/sensitivity/provenance/
  close), except nav order visible in frame. Pre-existing: beat 6 caption
  still says "curve collapses" (word scrubbed from site).

## Left for integration / parallel agent

- Collector env-key fallback + `--help` guard in followup scripts (flagged
  in README, not edited — scripts/ owned elsewhere).
- Newborn cohort + age-grid integration will change hero numbers if panels
  change; funnel/forest/headline recompute from JSONs automatically, but
  OG card + README numbers + CSVs must be regenerated then.
- No commit/push done, per brief.
