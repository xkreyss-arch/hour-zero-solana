# Hour Zero — Strict Re-Score 3, Competitive Critic (12 Dec 2026)

Evaluation only. Nothing changed, nothing submitted. Read: rescore2-competitive
(7.1/10, top-3 odds 12–18%), fix3 data/site/integration reports, README, hero/
newborn screenshots, OG card. Re-verified this pass: `verify_fix3.py` →
RESULT: ALL OK; 7 CSVs present in `site/data/`; OG/Twitter meta wired.
Listing text fetched live 12 Dec (superteam.fun): track = "dashboards,
research tools, embeddable charts, newsletters, automated reports and data
stories"; prompt idea #1 = follow every token, liquidity after 7 and 30 days,
by launchpad, **as a live dashboard**; judges: usefulness ("Would someone use
it next week?"), CoinGecko data, execution, Solana, design/demo; lens =
original, accurate, shareable. FAQ: "Submit the tool that makes it… A one-off
article doesn't count"; a static site is fine. MemeSonar's judges' page also
fetched live 12 Dec (see below) — the field is stronger than rescore2 assumed,
which offsets part of fix3's gain. No inflation toward any target.

## Score: 7.5/10 — Verdict: FIX (submit-able; borderline top-5, not a top-3 favourite)

Fix3 bought a real +0.4 — roughly what rescore2 priced for the items it
actually landed (age-grid ≈ stratified sub-bin +0.2–0.3, destinations
+0.1–0.2, hero diet +0.1, share pack partial +0.1), plus a newborn
longitudinal arm rescore2 had not priced, minus two honest deductions:
the pooled "CI excludes 20pp" differentiator was correctly retracted at
snapshot level, and MemeSonar live-verified larger/fresher than assumed.
The remaining "FIX" is execution of scheduled runs + user gates, not redesign.

| Dimension (track criterion) | R2 | R3 | Why |
|---|---:|---:|---|
| Insight originality + accuracy | 8.0 | 8.1 | Newborn paired arm is the strongest new evidence: same 500 pools, 47.6% → 45.0%, paired −2.6pp [−4.47, −0.73], inside pre-committed ±5pp band — the first-hour null is now longitudinal, not only cross-sectional. Age-grid flat 40–51% (19min→16h) corroborates. Docked: pooled sensitivity honestly weakens the headline — snapshot-level t-interval [−13.2, +21.2]pp does **not** exclude 20pp, pump.fun-only Δ flips sign (−3.12pp), reserve ≥$2k gives +9.76pp. Accuracy up, claim cleanliness down; net small gain. 4/489 at ≈65h remains the quotable line. |
| Data scale/depth vs field | 6.5 | 7.0 | 2,036 cross-sectional pools + 500 newborn followed enrolment→+1h + 489 re-checked at ≈65h + 960 age-grid rows (110 overlap newborn; do not sum to a fake distinct total). Two longitudinal denominators now, both paired. Still no 7/30-day curve, half-life, or day-of-death. MemeSonar live 12 Dec: n=2,908 graduations since 2 Dec, survival at 1h/6h/24h/3d/7d, recomputed every 10 min — deeper on the prompt's exact axis. AfterLaunch (7/30d, half-life) and Atlas (n=763) unchanged as comparators; Hour Zero now beats Atlas on scale+replication, still trails both live rivals on longitudinal depth. |
| Liveness / usefulness next week | 4.5 | 5.0 | Still static snapshots, honestly stamped, `static_snapshots_not_live`. Gains are reuse, not liveness: 7 downloadable CSVs, client-side pool search, fresher 12 Dec panels, scheduled +24h/+72h/followup-2 runs. But search only covers frozen pools — no paste-any-token check (MemeSonar has one, live), no refresh, alert, embed, or auto-report. If +72h lands 15 Dec, newest data is still ~7 days old at 22 Dec judging and then stops. A judge's "use it next week?" answer remains: read it, download it, once. |
| Shareability / media | 7.0 | 7.6 | OG card regenerated properly: 4-of-489 + pooled Δ1h with snapshot-level qualifier + newborn 47.6%→45.0%, wired og:/twitter: with matching alt text. CSVs + search + video v6 (2:43, zoom/highlight, captions in own strip, real explorer-search clip, −14.40 LUFS). Docked: no embed snippet (listing names embeddable charts explicitly), no X thread artefact, no share buttons, no downloadable chart PNG beyond the OG card. In a Data & *Media* track the share pack is half-built. |
| Solana integration | 6.0 | 6.3 | Migrated destinations measured: 1/22 Active-Alive (median reserve $0.64); newborn graduations 14/500 with 5/14 destinations active, active-anywhere 46.0% kept separate. Caveat shrunk, not closed. Still one rankable launchpad (Pump.fun 414/489; newborn 426/500 pump-fun), venue-level attribution, no wallet/RPC/program surface — MemeSonar reads Solana RPC directly. Prompt says "by launchpad"; Hour Zero still concedes it in its own panel. |
| Execution / design / demo | 8.0 | 8.4 | Hero diet worked: finding headline, 3 stat cards, funnel + forest plot in first viewport desktop and mobile, ~3,370 visible words, methodology collapsed, 0 console errors, deployed byte-identical, cold clone 77s with verify ALL OK. Docked: hero caveat type is dense/small (forest source line is a paragraph), video 2:43 not 2:30, additive collectors still lack env-key fallback (README flags it), README back up to 2,147 words. |

Weighted toward the track lens, 7.5 — not 8.5. The cap is structural:
static + no 7/30-day-by-launchpad curve, against rivals who are live on
exactly those axes. Fix3 narrowed every gap rescore2 named except liveness,
which it did not close in kind.

## Honest placement odds (estimates, not measurements)

- **Top 3 (USDC $3,000/$2,000/$1,250): ~14–20%.** Up only slightly from
  12–18%: the product improved, but so did the verified field (MemeSonar
  live, n=2,908, 10-min recompute, token check; other survival entries at
  3.6k–5.3k scale are visible in search). Path: judges weight
  accuracy/replication/pre-commitment over liveness, and at most two live
  longitudinal rivals land cleanly. Hour Zero has the best-replicated
  first-hour null and the cleanest 4/489 line; it does not beat MemeSonar
  on usefulness, scale, or Solana depth.
- **4th–5th (API plan only): ~22–30%.** Modal paid outcome, slightly up.
- **Unplaced: ~52–62%.** Still most likely; plausibly top 10–15% of track.

## What fix3 actually changed competitively

1. **Longitudinal arm exists.** 500 newborn pools, paired transitions
   (18 out, 5 in), pre-committed interpretation band, +24h/+72h scheduled
   with refuse-early/overwrite scripts. "Cross-sectional only" is no longer
   a true dismissal — "short-horizon longitudinal" is the accurate one.
2. **Age coverage widened.** 8 slices, n=120 each, median-age labelled,
   flat 19min→16h. Birth-slice-minutes-wide criticism now applies to the
   snapshot cohorts, not the whole product.
3. **Honesty got more expensive and was paid anyway.** Snapshot-level
   interval, sign flip, and $2k definition are on the hero/OG/README, not
   buried. This costs headline punch and buys judge trust — correct trade
   in an accuracy-lens track, but it is a real competitive cost vs rivals
   with cleaner curves.
4. **Reuse surface.** 7 CSVs (489/489/467/1,080/500/500/960 rows) + offline
   search. Partial answer to the FAQ's "submit the tool, not the article."
5. **First screen is now a dashboard**, not a methods memo; OG card carries
   all three findings with qualifiers.

## Top remaining competitive gaps (ranked)

1. **Static vs live — still the cap.** Scheduled manual re-queries are not
   liveness; after 15 Dec the entry only ages. Rivals refresh in minutes.
2. **No 7/30-day, by-launchpad answer.** The prompt's literal ask.
   Newborn +72h reaches 3 days for 500 pools; that is not a survival curve.
3. **No recurring-use surface.** No embed, alert, auto-recap, or
   check-any-token tool. Usefulness-next-week remains the weakest criterion.
4. **One rankable launchpad.** Unchanged; conceded honestly.
5. **Delivery gates user-held.** Video is a GitHub release .mp4; listing
   requires YouTube/Loom/X, viewable by anyone. Without upload + submit,
   score is moot. Each scheduled run also needs a human/agent to fire,
   integrate, and redeploy — a missed +72h is a visible broken promise
   ("scheduled" rows with no figures).

## Ceiling pre-deadline (15 Dec 23:59 UTC), incl. scheduled runs + user gates

- **+24h newborn (13 Dec 06:29:41 UTC)** + manifest/verify/mirror/redeploy:
  +0.1. Three-point trajectory; first read on whether 45% holds at a day.
- **Followup-2, original 489 (~14 Dec)** + integrate: +0.1. Second status
  point, pools ~5.7–12.7d old; strengthens or complicates 4/489 — wording
  must follow the result, not precede it.
- **+72h newborn (15 Dec 06:29:41 UTC, 17.5h before deadline)** + integrate:
  +0.1, but squeezes final QA. Decide the freeze point now: site/README/OG
  update after +72h; video either uploads before with "scheduled" wording
  (stale by judging) or gets a beat re-render (upload risk). Do not let
  +72h integration endanger the submit itself.
- **Share pack completion** (embed snippet, X thread text, chart PNG):
  +0.1, hours, no API calls. Cheapest remaining media-lens gain.
- **Automated refresh** (GitHub Actions cron; needs user to add API key as
  repo secret): +0.2–0.3 if landed cleanly, highest variance this late —
  numbers moving after video/submit copy is a real risk; label as separate
  "latest" panel if attempted.

Realistic ceiling with all three scheduled runs + share pack landed and
verified: **~7.7–7.8**. With clean automated refresh also: **~7.9–8.0**.
8.5 would require live refresh *and* a true multi-point 7/30-day curve by
launchpad — not buildable honestly in the remaining window.

## Bottom line

FIX, 7.5/10, top-3 odds ~14–20%. Fix3 made Hour Zero a short-horizon
longitudinal study with the field's best-replicated first-hour null, a
dashboard-grade first screen, and a real share/reuse surface — and paid for
its honesty in headline cleanliness. It is still static, still short of
7/30 days, still one-launchpad. Execute the three scheduled runs, finish
the share pack, upload the video, submit — a rigorous 7.5 with a live
chance at 4th–5th and a real but minority shot at top-3 beats holding for
a liveness rebuild that cannot land honestly before the deadline.
