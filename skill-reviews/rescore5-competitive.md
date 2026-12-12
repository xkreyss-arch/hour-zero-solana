# Hour Zero — Strict Re-Score 5, Competitive Critic (12 Dec 2026)

Evaluation only. Nothing changed, nothing submitted. Read:
rescore4-competitive (7.8/10, top-3 odds 16–22%), fix5-report (share
pack + viz diet + pumpswap disclosure). Re-verified this pass:
`verify_fix5.py` → RESULT: ALL OK; `site/chart-funnel.png` /
`chart-forest.png` (1100×746) / `chart-agegrid.png` (1632×948) present;
Share section with embed iframe + copy button in `site/index.html`;
`share/x-thread.md` 7-post draft, venue-qualified, not posted; README
headline now pumpswap-driven. Rivals as live-verified in rescore3 (same
day; not re-fetched, no reason to assume they regressed): MemeSonar
live, n=2,908 graduations since 2 Dec, survival 1h/6h/24h/3d/7d
recomputed every 10 min, check-any-token, direct Solana RPC;
AfterLaunch 7/30-day + half-life; Atlas n=763; other survival entries
at 3.6k–5.3k scale. Track lens unchanged: usefulness next week,
CoinGecko data, execution, Solana, design/demo; original, accurate,
shareable; prompt idea #1 = liquidity after 7 and 30 days, by
launchpad, as a live dashboard. No inflation toward the ≥8.5 average
target named in fix5's inputs — that target is not evidence.

## Score: 7.9/10 — Verdict: FIX (scheduled runs + user gates only; submit-able now, borderline top-5, credible minority top-3 shot)

Fix5 bought +0.1, exactly what rescore4 pre-priced the share pack at,
and no more. That is not a criticism — it closed the cheapest media
gap cleanly — but competitively it changes packaging, not position:
no new data, no new horizon, no liveness. The two other fix5 items
roughly cancel on the competitive lens. Pumpswap disclosure
(non-pump ex-pumpswap only −5.88pp, 16→11/85; 29/37 down-transitions
are pumpswap; median reserve $11,297→$0.01 while volume/trades still
pass; 0/77 graduation-flagged, destination unknown) raises accuracy
and pre-empts the methodology attack, but it also narrows the
quotable finding from "cliff off pump.fun" to "flat on pump.fun,
birth-address reserve collapse on pumpswap, cause unascertained" —
truer, less punchy against rivals with clean survival curves. Viz
diet (7,299→6,641px @1280, forest fully above fold @360, story tables
1.00–1.13× scroll/client, interactive age-grid readout) improves the
judge's first five minutes; execution was already the strongest
dimension, so the marginal competitive gain is small. +0.1 total.
Awarding +0.2–0.3 would spend the rescore4 ceiling (~8.0–8.1 with
share pack *and* all scheduled runs) before a single scheduled run
has landed. That would be inflation.

| Dimension (track criterion) | R4 | R5 | Why |
|---|---:|---:|---|
| Insight originality + accuracy | 8.4 | 8.5 | Accuracy up: minority-venue overclaim corrected everywhere (grep-verified, 0 unqualified claims), pumpswap mechanism characterised from per-pool rows, "collapse ≠ proven liquidity death" printed. Docked back: headline finding is narrower and more caveated than R4's; ex-pumpswap non-pump −5.88pp (n=85) is not itself a cliff, so heterogeneity is now one venue's unexplained reserve collapse. Still two windows ~2.1h apart one morning, effective n<1,000, snapshot t-interval does not exclude 20pp cross-sectionally. Net +0.1 for removing a falsifiable overclaim before a judge found it. |
| Data scale/depth vs field | 7.3 | 7.3 | Unchanged — fix5 collected nothing. 1,000 newborn paired to +1h, 2,036 cross-sectional, 489 at ≈65h, 960 age-grid. Still no 7/30-day curve, half-life, or day-of-death. MemeSonar (n=2,908, 1h–7d, 10-min recompute) and AfterLaunch (7/30d) still deeper on the prompt's exact axis. CSV export normalised (5,485 rows) is hygiene, not scale. |
| Liveness / usefulness next week | 5.1 | 5.2 | Embed snippet is the first recurring-use surface, but it iframes the whole frozen page (720px), not a live chart, and its own label says "not live data." Scheduled-runs playbook + submit/video freeze rules reduce operational risk; they are not liveness. Still no refresh/alert/check-any-token; search covers only frozen pools. At ~22 Dec judging, newest data is ~7 days old unless scheduled runs land. |
| Shareability / media | 7.7 | 8.0 | The R4 gap is closed as specified: 3 chart PNGs rendered from live cards with header + qualifier/URL footer, OG card linked, embed snippet with copy button, 7-post X thread draft (205–258 chars, pumpswap mechanism, chart-attach notes, stale-number warning). Docked: thread is a draft, not posted — artefact, not distribution; embed is whole-page, not per-chart as the listing's "embeddable charts" implies; copy-button success path unverified in a real browser (headless denies clipboard, fallback verified); no share buttons. In a Data & *Media* track this is now adequate, not leading. |
| Solana integration | 6.6 | 6.7 | Pumpswap mechanism is genuine Solana-market structure: enrolment reserve profile unlike pump.fun newborns ($11,297 vs ≈$1,285 median), reserve-bar-only failure, zero graduation flags. Still venue-level attribution, not launchpad proof; one dominant venue (838/1,000); no wallet/RPC/program surface vs MemeSonar's direct RPC reads. |
| Execution / design / demo | 8.6 | 8.8 | Page 6,641px @1280 / 8,930 @390 / 9,471 @360, 2,226 words, forest above fold on phones, priority columns, axis caps with observed-range band, focusable age-grid points with aria-live exact readout, 0 errors/overflow at 1280/390/360, live byte-check matched, cold clone 53.9s all verifies OK. Docked: video still a GitHub release .mp4, not YouTube/Loom/X; ElevenLabs ~4 credits freezes narration; appendix tables still pan on phones; copy success unverified. |

Weighted toward the track lens, 7.9 — not 8.5, and not yet 8.0.
Fix5 finished the package; it did not change the product category.
Static short-horizon study vs live longitudinal dashboards remains
the structural cap.

## Honest placement odds (estimates, not measurements)

- **Top 3 (USDC $3,000/$2,000/$1,250): ~17–23%.** Up ~1pp from
  16–22%. Share pack removes a media-track deduction and the pumpswap
  correction removes a downside tail (judge finds overclaim first);
  neither beats MemeSonar on usefulness/scale/horizon/Solana depth
  nor AfterLaunch on 7/30-day coverage. Path unchanged: judges weight
  accuracy/replication/pre-commitment over liveness, and at most two
  live longitudinal rivals land cleanly.
- **4th–5th (API plan only): ~25–32%.** Modal paid outcome.
- **Unplaced: ~45–58%.** Still most likely; plausibly top 10–15% of
  track. The modal single outcome remains no prize — say so plainly.

## What fix5 actually changed competitively

1. **Media deduction removed.** Chart PNGs + embed + thread draft mean
   a judge scoring "shareable" no longer finds an empty box. This was
   the last gap fixable in hours with no API calls; it is now fixed.
2. **Overclaim tail cut.** "Minority venues show a cliff" would not
   have survived a careful judge recomputing ex-pumpswap (−5.88pp).
   Correcting it proactively, with mechanism, converts a potential
   accuracy penalty into accuracy evidence — at real headline cost.
3. **First-impression friction near zero.** Forest above the fold on a
   phone, 8.3 screens desktop, tables that fit. A judge now reaches
   the finding before any annoyance. Diminishing returns from here:
   further diet buys ~nothing competitively.
4. **Operational risk documented, not eliminated.** Playbook with
   exact commands, both outcome wordings, video freeze, submit freeze
   (submit last verified state if +72h isn't byte-checked by 15 Dec
   18:00 UTC). Good; the five runs still have to fire and integrate.

## Top remaining competitive gaps (ranked)

1. **Static vs live — still the cap.** Embed of a frozen page is not
   liveness. Rivals refresh in minutes; Hour Zero freezes 15 Dec.
2. **No 7/30-day answer.** +72h reaches 3 days for 1,000 pools; that
   is not the prompt's survival curve, and 30 days is unreachable
   honestly in the window.
3. **Distribution not executed.** X thread drafted, not posted; video
   v7 not on YouTube/Loom/X; submit not done. All three are user-held
   gates — without them the score is moot, and a posted thread with
   stale numbers after scheduled runs land would be worse than none.
4. **Scheduled-run load.** Five runs remain (W1/W2 +24h 13 Dec,
   followup-2 ~14 Dec, W1/W2 +72h 15 Dec, last ~15.4h before
   deadline), each fire → derive → verify → mirror → page/README/OG/
   share → QA → deploy → byte-check. A missed or half-integrated run
   leaves "scheduled" rows with no figures — a visible broken promise.
   Venue-split script is +1h-only; +24h/+72h splits need that flagged
   limitation handled, not discovered mid-run.
5. **Narration frozen.** ElevenLabs ~4 credits: +24h/+72h/followup-2
   cannot enter video narration. Ship v7 as-is (uploaded early) or
   text/end-card patch only. Decide before 13 Dec, not on 15 Dec.

## Ceiling pre-deadline (15 Dec 23:59 UTC), incl. scheduled runs + user gates

- **+24h both windows (13 Dec 06:29/08:36 UTC)** + integrate: +0.1.
  First day-horizon paired read on 1,000 pools; venue split at 24h is
  the number to watch (does pumpswap stay collapsed, does pump.fun
  hold, does ex-pumpswap non-pump move?).
- **Followup-2, original 489 (~14 Dec)** + integrate: +0.1. Second
  status point at ~5.7–12.7d pool age; strengthens or complicates
  4/489 — wording must follow the result.
- **+72h both windows (15 Dec 06:29/08:36 UTC)** + integrate: +0.0–0.1,
  squeezes final QA, cannot enter video narration. Submit freeze in
  the playbook (18:00 UTC byte-check cutoff) is correct; submitting
  with +24h landed beats missing the deadline chasing +72h.
- **Thread posted + video uploaded** (user gates): +0.0–0.1
  competitively — distribution evidence in a media track, provided
  numbers are updated to the final landed state first.
- **Automated refresh** (GitHub Actions cron; user adds API key as
  repo secret): +0.2 if landed cleanly, highest variance this late —
  numbers moving after video/submit copy, secret handling, and a
  broken cron at judging all cut the other way. Only as a separate
  labelled "latest" panel, never overwriting frozen panels.

Realistic ceiling with all five scheduled runs landed and verified,
thread posted, video v7 uploaded, submitted: **~8.1–8.2**. With clean
automated refresh also: **~8.3**. 8.5 would require live refresh *and*
a true multi-point 7/30-day curve by launchpad — not buildable
honestly in the remaining window, and pretending otherwise would cost
the accuracy credibility that is this entry's actual edge. Any panel
average reaching 8.5 before the scheduled runs land is averaging
lenses, not measuring competitive position.

## Bottom line

FIX (scheduled runs + user gates only), 7.9/10, top-3 odds ~17–23%,
4th–5th ~25–32%, unplaced still modal at ~45–58%. Fix5 closed the
share pack, cut an overclaim tail, and polished first impressions —
worth +0.1, pre-priced, honestly earned. It added no data, no
horizon, and no liveness, so the competitive position against live
longitudinal rivals is essentially where rescore4 left it: a rigorous,
well-packaged static study with a real minority shot at top-3.
Remaining work is execution, not redesign: fire and integrate the
five scheduled runs, post the thread with final numbers, upload video
v7 to YouTube/Loom/X, submit before the +72h squeeze can threaten the
15 Dec 23:59 UTC deadline.
