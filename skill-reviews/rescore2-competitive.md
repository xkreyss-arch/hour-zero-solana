# Hour Zero — Strict Re-Score 2, Competitive Critic (12 Dec 2026)

Evaluation only. Nothing changed, nothing submitted. Judged against the live
listing text (fetched 12 Dec 2026: "live dashboard" launchpad-survival prompt;
judges look for usefulness next week, CoinGecko data at work, execution,
Solana integration, design/demo; track lens = original, accurate, shareable)
and the known field: MemeSonar (longitudinal, n=2,577), AfterLaunch
(longitudinal 7/30-day survival, half-life, day-of-death), Launchpad Survival
Atlas (n=763). Previous competitive scores: 5.5/10 pre-fix, 6.7/10 FIX after
round 1 (liveness/scale named as the defect). User target: panel average
≥8.5. This score is not inflated toward that target.

## Score: 7.1/10 — Verdict: FIX (submit-able, not top-3 competitive yet)

Fix round 2 bought a real +0.4. It did not buy the thing the 6.7 verdict
named first: liveness. Scale and credibility improved materially; the product
is still a frozen study in a track whose prompt, rivals, and "use it next
week" criterion all reward a living one.

| Dimension (track criterion) | Score | Why |
|---|---:|---|
| Insight originality + accuracy | 8.0 | Replicated null is now a finding, not an absence: Δ1h 12.0 / 0.0 / 0.0pp, pooled +2.86pp, CI −3.89 to +9.57pp excludes the pre-registered 20pp bar. 4/489 at ≈65h is quotable and true. Docked: pooled is descriptive across 3 calendar days, CI still includes 0, cohort levels swing wildly (24h slice 49.0/12.9/16.8%). |
| Data scale/depth vs field | 6.5 | 2,036 distinct pools (489+467+1,080, zero overlap) now beats Atlas's 763 on raw count and approaches MemeSonar's 2,577 — but it is a sum of cross-sectional birth slices, not 2,036 pools followed. The longitudinal denominator is still 489 pools at 2 time points, mixed ages 2.7–9.7d. MemeSonar/AfterLaunch follow cohorts through time; Hour Zero revisits once. Bigger n narrowed CIs *inside* 3.9–11.6-min slices; bin coverage did not widen. |
| Liveness / usefulness next week | 4.5 | The decisive gap, unchanged in kind. Static snapshots, honestly stamped, nothing labelled LIVE — honesty prevents a penalty, it does not earn liveness points. Newest panel is 12 Dec; by judging (~22 Dec) it is ~10 days old, Snapshot 1 ~13 days. No refresh, no auto-report, no alert, no embed that stays current. A judge asking "would someone use it next week?" gets: read it once. Rivals refreshing every 10 min/hourly/daily answer yes. |
| Shareability / media | 7.0 | OG card (1200×630, real data, wired og:/twitter:) + one-line finding + captioned, loudness-normalised 2:57 video v5. Docked: OG card still shows the Snapshot 1 curve with the 0.0% endpoint visually dominant (qualification in small type) and no pooled/2,036 figure on the card; no embed snippet, no downloadable chart/CSV, no X thread artefact in a Data & *Media* track. |
| Solana integration | 6.0 | Solana panel is real but thin: 423/489 known-launchpad, 22/489 graduated/migrated, 0/22 alive in birth pool — computed, not hardcoded. But Pump.fun is the only rankable launchpad (414; next is 4), attribution is venue-level, and there is no wallet/RPC/program surface. It answers "what happened to Pump.fun pools," not the prompt's "by launchpad." |
| Execution / design / demo | 8.0 | Edit-down worked: 3,619 visible words (was 12,625), chart in first viewport, mobile curve complete, 0 console errors, cold-clone <1 min, independent recounts ALL OK (re-verified this pass: `verify_fix2.py` → RESULT: ALL OK). Docked: hero is still a dense wall — subtitle, honest-framing box, stamp bar, then a ~150-word finding paragraph repeating the subtitle before any visual. First impression is a methods memo, not a dashboard. |

Weighted toward the track lens (original/accurate/shareable + usefulness),
that is 7.1, not 8.5. No honest weighting of a static, single-revisit study
reaches 8.5 against live longitudinal rivals; reaching the user's target
requires the liveness/longitudinal fixes below, not re-labelling.

## Honest placement odds (estimates, not measurements)

- **Top 3 (USDC $3,000/$2,000/$1,250): ~12–18%.** Up from 5–10% pre-fix.
  Path: a judge weights accuracy/replication over liveness, and at most two
  of MemeSonar/AfterLaunch/Atlas land cleanly. Hour Zero now has the
  strongest *null-result* story in the field, but top-3 requires beating at
  least one live longitudinal entry on its home criteria.
- **4th–5th (API plan only): ~20–28%.** The modal paid outcome. Credible,
  rigorous, shareable enough to place if the field thins below the top 3.
- **Unplaced: ~58–68%.** Still most likely. Plausibly top 10–15% of track.

## What fix round 2 actually changed competitively

1. **Scale parity on paper.** 1,080-pool replication 2 (n=220/220/200/220/220,
   pagination ceiling at 200 disclosed, not padded) makes "2,036 distinct
   pools" a defensible headline against Atlas (763) and within sight of
   MemeSonar (2,577). A judge skimming n no longer dismisses it.
2. **The null became evidence.** Pooled CI excluding 20pp converts the
   weakest claim ("underpowered, cannot distinguish") into the strongest
   differentiator: three snapshots, pre-registered bar, bar excluded.
   Neither rival type (live survival leaderboard) can make this claim.
3. **Share artefact exists.** OG card + pooled stat card + video v5 with
   captions/−14.38 LUFS/end card. The 4/489 line travels.
4. **Solana depth, honestly bounded.** Launchpad/graduation panel with
   n≥30 suppression. It narrows, does not close, the "by launchpad" gap.
5. **Edit-down.** Story-first page; appendix collapsed. Judge time-to-finding
   dropped materially.

## Top remaining competitive gaps (ranked)

1. **Static vs live — the named defect, still open.** Honest stamps are
   table stakes. Every day after 12 Dec the entry ages; rivals do not.
   This alone caps the score near 7.
2. **Longitudinal depth: 1 revisit, mixed ages, no curve.** 4/489 is a
   status at one instant for pools aged 2.7–9.7d. No day-7/day-30 survival,
   no half-life, no day-of-death — exactly the prompt's ask and
   AfterLaunch/MemeSonar's turf. Second re-check is plumbed, not collected.
3. **No launchpad comparison.** One rankable venue. The prompt says "by
   launchpad"; Hour Zero must concede it in its own panel.
4. **Birth-slice coverage.** Slices are minutes wide at bin edges; the
   "≈24h" level reading 49.0/12.9/16.8% across days is disclosed noise,
   but a rival with full-bin or continuous sampling owns the cleaner claim.
5. **No recurring-use surface.** No embed, newsletter, auto-recap, alert,
   or downloadable dataset view. Usefulness-next-week scores near zero
   beyond the one read.
6. **Delivery gates still user-held.** Video is a GitHub release .mp4;
   listing requires YouTube/Loom/X. Without upload + own-Chrome submit,
   competitive score is moot.

## Cheapest point gains (cost → expected competitive gain)

1. **Run the plumbed 14 Dec re-check** (`followup2_recheck.py --confirm-full`,
   489 calls, ~7 min, already probe-validated) + re-integrate + refresh
   stamps/OG/video beat. Second longitudinal point near deadline; pools
   ~5.7–12.7d old. **+0.3–0.4** — the single cheapest real gain. Do not
   pre-write its wording.
2. **Stratified sub-bin snapshot** (~60–120 megafilter calls): narrow
   `pool_created_hour_min/max` windows (e.g. 0–10m, 10–30m, 30–60m, 1–3h,
   3–6h) so the first hour is actually covered, not two edge slices.
   Attacks gap 4 directly and strengthens the headline claim's scope.
   **+0.2–0.3.**
3. **Scheduled refresh** (GitHub Actions cron, daily 60-call replication
   panel appended with stamps; needs user to add the API key as a repo
   secret). Converts "static snapshots" to "living study" — the only fix
   that closes gap 1 in kind. Risk: numbers move after video; mitigate by
   labelling it a separate "latest replication" panel, Snapshot 1 frozen.
   **+0.4–0.6 if landed cleanly; highest variance.**
4. **Follow the 22 migrated pools' destinations** (22 calls): are graduated
   tokens alive in their new pool? Turns "pool death ≠ token death" from
   caveat into measured Solana depth. **+0.1–0.2.**
5. **Share pack** (hours, no calls): embed iframe snippet, downloadable
   chart PNG + cohort CSV, ready X thread text, OG card updated with
   pooled Δ1h / 2,036 pools. **+0.1–0.2** on the media lens.
6. **Hero diet** (hours): cut the duplicated finding paragraph to ~40 words,
   move honest-framing box below the stat cards. First-screen becomes
   finding → stats → chart. **+0.1** design/demo.

Realistic ceiling before 15 Dec 23:59 UTC with 1+2+4+5+6 landed and
verified: **~7.6–7.8**. With 3 also landed cleanly: **~8.0**. An 8.5
competitive score would require live refresh *and* a true multi-point
longitudinal curve by launchpad — not buildable honestly in the remaining
window, and claiming it would be the inflation this re-score refuses.

## Bottom line

FIX, 7.1/10. Round 2 made Hour Zero credible at field scale and gave it the
best-replicated null in the track; it did not make it live, longitudinal,
or launchpad-comparative, and those are the criteria the prompt and the
three named rivals compete on. Submit after the 14 Dec re-check and the
user-held upload/submit steps regardless — a rigorous 7.1 that places
4th–5th beats no entry — but do not budget top-3 money on it.
