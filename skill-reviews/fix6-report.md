# Fix 6 report — micro-iteration 6 (last cheap gains, 12 Dec 2026)

Scope: rescore5 residual gains only. No new data, no re-voice (TTS untouched),
no submit. Frozen Snapshot 1 unchanged (`data/latest.json` sha256
`59aeac036e94132c3e6fd04d462d466aa358501469aa9d17371905cbca5dcf87`).
Deployed: main `8a65054`, gh-pages `1c32cc7`; live byte-check passed first
poll (12 files sha256-identical: index/app/style, og + 3 chart PNGs,
newborn-venue-split, panels-manifest, latest.json, 2 screenshots).

## 1. Pumpswap qualifier — residual surfaces closed

Facts (unchanged, recomputed in rescore5): non-pump pooled 64→30/162
(−20.99pp) is pumpswap-driven (48→19/77, −37.66pp; median reserve
$11,297→$0.01; 29/37 down-transitions; 0/77 graduation-flagged);
ex-pumpswap 16→11/85 (−5.88pp). Reserve collapse at the birth address,
destination unknown — not proven liquidity death.

- Hero stat card (static + JS): "pump.fun flat; pumpswap-driven −21pp off
  it (ex-pumpswap −5.88pp)" (was "non-pump −21pp").
- `og:image:alt` / `twitter:image:alt`: both now end pumpswap-driven +
  ex-pumpswap −5.88pp.
- README lead: "Off pump.fun the same pools fell −21pp pooled (64→30/162),
  pumpswap-driven (ex-pumpswap −5.88pp)".
- Sensitivity panel: "no first-hour cliff appears" → "In Snapshot 1's
  cross-section, under every bar we tried, no ≥20pp first-hour gap appears
  — that is a Snapshot 1 statement, not a venue claim: the newborn
  cohorts' non-pump drop is pumpswap-driven (newborn section)."
- Two extra methodology residuals qualified the same way.
- `scripts/verify_fix6.py` (new, 0 API calls) asserts every 21pp/20.99pp
  mention in index/app/README carries pumpswap/ex-pumpswap context within
  ±160 chars, plus the exact strings above. ALL OK (see §5).

## 2. Viz cheap gains (headless Chromium, local server)

| measure | before | after |
|---|---|---|
| page height @1280 / @390 / @360 | 6,641 / 8,930 / 9,471px | 6,704 / 9,032 / 9,571px |
| page words @1280 / mobile | 2,226 / 2,088 | 2,184 / 2,053 |
| share-section PNG thumbnails | 0 (text links) | 4 linked previews (funnel/forest/age-grid/OG, lazy, alt text; natural widths 1100/1100/1632/1200 verified loaded) |
| decay chart exact values | hover tooltip only | 5 tap/click/focus points (tabindex 0, role button, aria-live readout), e.g. "≈6 h old slice (query bin 6–24h): 69/100 (69.0% alive, Wilson 95% CI 59.4–77.2%). Cross-sectional birth slice — different pools from its neighbours, not a survival step." Age-grid readout still works. |
| opened-table pan @360: launchpad | 2.48× | 1.22× (pools + Alive-S1 cols hidden ≤640px) |
| opened replication-1 | 1.84× | 1.08× (median reserve/vol hidden) |
| opened sensitivity | 1.84× | 1.00× ($100 floor hidden; $10/$500/pump-only kept) |
| opened pooled sensitivity | 3.10× | 1.00× (definition/Δ/t-interval kept) |
| opened decay table | 1.37× | 1.11× |
| newborn intro | 145 words | 78 words (discordant/found counts stay in exact-values table) |
| mobile eyebrow/branding | `display:none` | visible one line "HOUR ZERO · COINGECKO API × SUPERTEAM" (h12px) |
| forest @360×740 | y460–718 | y477–734 (still fully above the 740 fold) |
| forest @390 / @1280 | y450–724 / y366–661 | y467–740 / y366–661 |
| chart min label @360 | 10.3px | 10.3px (unchanged) |
| console errors / h-overflow | [] / 0 | [] / 0 at 1280/390/360 |

Trade-off, stated plainly: share thumbnails cost ~+100px page height on
mobile (share section 442px @390, 467px @360); newborn cut and word trims
offset part of it. Appendix venue-leaderboard (3.06×) and pool-explorer
(2.82×) opened tables still pan on mobile — out of this round's scope.

Screenshots refreshed (11): desktop hero/followup/newborn/replication/
chart/share/explorer, mobile-hero @390, mobile360 hero/newborn/agegrid.
Hero/share/mobile360 visually checked: qualifier readable on stat card,
4 thumbnails render, eyebrow restored, forest above fold.

## 3. Video v8 — silent overlay patch (no re-voice)

- v7 → v8: pumpswap qualifier card overlaid on the empty right half of the
  venue frame (99.6–104.6s, 0.3s fades): "Pumpswap-driven — not a
  minority-venue cliff", ex-pumpswap 16→11/85 (−5.88pp), median reserve
  $11,297→$0.01, 29/37 down-transitions, 0/77 graduation-flagged, reserve
  collapse/destination unknown. End-card pill from 147.9s: "−21pp off
  pump.fun is pumpswap-driven · ex-pumpswap −5.88pp". No underlying text
  covered (frames at 98/100/149s visually checked).
- Audio stream bit-identical v7=v8 (stream sha256
  `a73e51959a8950edc1a55e9062c045a7b64790ad6b3f1f5c01f2f9f912d86d03`);
  burned-in captions unchanged; TTS quota untouched.
- Loudness re-measured: −14.75 LUFS, −1.73 dBTP, LRA 2.50 (identical to
  v7). Only silence: 147.004–150.550s end card.
- v8: 150.55s, 1920×1080/30fps, 57,563,703 B, sha256
  `4ee0c7d95c6e55210901f74494c7179a99d1a3a38b4208e2e9c0c62c37945c61`,
  faststart. Release asset `demo-video.mp4` (tag `demo-video-v1`)
  replaced; GitHub digest matches v8 sha256. Release title corrected to
  2:31 and notes carry the pumpswap qualifier + canonical live URL.
- Backups: `~/workspace/hour-zero-video-backup/demo-video-v8.mp4`,
  `demo-video-v8-720p.mp4` (25M, sha256 `beee25df…`), `demo-video.mp4`
  now v8; v7 kept.
- Honest limit: narration/caption text itself still says the unqualified
  venue line — the overlay corrects it on screen; re-voicing stays
  blocked by quota (~4). YouTube/Loom/X upload remains the user's gate.

## 4. README + repo sprawl

- README 2,669 → 2,112 words (`wc -w`; 2,163 by split count, both
  <2,200), pumpswap lead, v8 video line, archive wording. Key numbers and
  caveats preserved; dropped detail remains in data/page/playbook.
- Skill-reviews archive: 28 files `git rm --cached` + `.gitignore`
  (rescore2/3/4, fix/fix2/fix3/fix4 bulk reports, pre-submit evaluation).
  Kept tracked: rescore5×5, scheduled-runs-playbook, fix5-report, and
  cited fix-data-report / fix3-precommit / fix4-precommit /
  fix4-data-report. Files remain on disk and in history; no history
  rewrite.
- Tracked files 151 → 129 at `8a65054` (130 with this report);
  skill-reviews tracked 34 → 11 (12 with this report).

## 5. Verification

- `verify_fix136/2/3/4/5.py` re-run: ALL OK. `verify_fix6.py`: ALL OK
  with this report present (cold clone at `8a65054` failed only the
  then-missing fix6-report check, as expected).
- Cold clone from GitHub: 53s, 129 tracked files, 87MB, README 2,112w,
  keep-list present, all verify scripts pass without archived files.
- Key-pattern grep over shipped site/README/share: clean.
- QA 1280/390/360: errors [], overflow 0, chart labels ≥10.3px @360,
  decay + age-grid interaction exact, share thumbnails loaded.

## Remaining gaps (not this round)

Scheduled +24h (13 Dec) / +72h (15 Dec) / followup2 runs per
`skill-reviews/scheduled-runs-playbook.md`; submit freeze 15 Dec 18:00
UTC if +72h not byte-checked. Video upload + submit are user steps.
Appendix opened tables still pan on mobile. Narration text unqualified
(overlay only). Page grew ~100px on mobile for share thumbnails.
