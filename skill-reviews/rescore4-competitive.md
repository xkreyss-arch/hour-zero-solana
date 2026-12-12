# Hour Zero — Strict Re-Score 4, Competitive Critic (12 Dec 2026)

Evaluation only. Nothing changed, nothing submitted. Read:
rescore3-competitive (7.5/10, top-3 odds 14–20%), fix4 data/site/
integration reports, README. Re-verified this pass: `verify_fix4.py` →
RESULT: ALL OK; 9 CSVs in `site/data/`; commits 683d5a4 + 352886e.
Rivals as live-verified in rescore3 (same day; not re-fetched, no reason
to assume they regressed): MemeSonar live, n=2,908 graduations since
2 Dec, survival 1h/6h/24h/3d/7d recomputed every 10 min, check-any-token,
direct Solana RPC; AfterLaunch 7/30-day + half-life; Atlas n=763; other
survival entries at 3.6k–5.3k scale. Track lens unchanged: usefulness
next week, CoinGecko data, execution, Solana, design/demo; original,
accurate, shareable; prompt idea #1 = liquidity after 7 and 30 days, by
launchpad, as a live dashboard. No inflation toward any target.

## Score: 7.8/10 — Verdict: FIX (execution only; submit-able now, borderline top-5, credible minority top-3 shot)

Fix4 bought a real +0.3, and it is the first round that changed the
*finding*, not just its support. The venue split replicated: pooled
pump.fun 425→425/838 = +0.00pp [−0.94, +0.94] vs non-pump 64→30/162 =
−20.99pp [−27.93, −14.05], pumpswap −37.66pp, same direction and rough
magnitude in both windows. "No first-hour cliff" was a null; "no cliff
on pump.fun, cliff-sized drop off it, twice" is a positive, venue-level
result — the closest Hour Zero has come to the prompt's "by launchpad"
axis, and it was disclosed against interest (it complicates the clean
headline). Second newborn window (−4.2pp, zero overlap) makes the paired
arm n=1,000 across two windows. Page diet (9,602→7,299px integrated,
2,509 words, mobile chart labels ≥10.3px @360, forest in first screen),
repo archive (308→135 tracked), collector env-key portability, and video
v7 (2:31, crop truncation fixed at root, venue-qualified beats) close
most execution debt. What fix4 did not touch is the cap: still static,
still no 7/30-day curve, still no recurring-use surface, share pack
still missing embed/X-thread. +0.3, not +0.6.

| Dimension (track criterion) | R3 | R4 | Why |
|---|---:|---:|---|
| Insight originality + accuracy | 8.1 | 8.4 | Venue heterogeneity is now the finding and it replicated per-window (W1 non-pump −18.9pp, W2 −22.7pp; pump.fun +0.23/−0.24pp). Pooled paired −3.4pp [−4.85, −1.95], discordant 45/11. Headline venue-qualified everywhere (hero, stat card, OG, meta, README, video beats 6/9). Docked: two windows ~2.1h apart one morning — pooled CI is within-window only, effective n<1,000, no calendar variance; non-pump n=162 pooled with venue-mix/graduation confounders, counts-first; snapshot-level t-interval still does not exclude 20pp cross-sectionally. Accuracy and originality both up; claim is narrower and truer. |
| Data scale/depth vs field | 7.0 | 7.3 | 1,000 newborn pools paired enrolment→+1h in two windows + 2,036 cross-sectional + 489 at ≈65h + 960 age-grid. Longitudinal denominators doubled. Still no 7/30-day curve, half-life, or day-of-death; horizon is 1h paired / 65h single re-check. MemeSonar (n=2,908, 1h–7d, 10-min recompute) and AfterLaunch (7/30d) still deeper on the prompt's exact axis. Gap narrowed, not closed. |
| Liveness / usefulness next week | 5.0 | 5.1 | Essentially unchanged — the honest weak point. Gains are reuse: 9 CSVs (was 7), env-key fallback + `--help`/`--dry-run`/`--confirm-full` guards so a stranger can actually run collectors, cold clone verified with all recounts ALL OK. Still frozen snapshots, no refresh/alert/embed/check-any-token; search covers only frozen pools. After 15 Dec the entry only ages; at ~22 Dec judging newest data is ~7 days old. "Use it next week?" = read it, download it, re-run it yourself. |
| Shareability / media | 7.6 | 7.7 | OG card regenerated with two-window + venue-qualified figure and funnel bars; video v7 reframed (1920×918 captures, no caption-strip truncation, label-free highlights), 2:31, −14.75 LUFS, venue beat included. Docked: rescore3's cheapest ceiling item still not done — no embed snippet (listing names embeddable charts), no X thread artefact, no share buttons, no chart PNG beyond OG. Beats 6/9 narration is quota-compressed terse digit-form; serviceable, not polished. In a Data & *Media* track this remains half-built. |
| Solana integration | 6.3 | 6.6 | Venue split is real Solana-market structure measured pool-by-pool (pump.fun vs pumpswap/meteora), plus graduation destinations in both windows (W2: 21 graduated, 3/21 destinations active). Still venue-level attribution, not launchpad proof; one dominant venue (838/1,000); no wallet/RPC/program surface vs MemeSonar's direct RPC reads. "By launchpad" now partially answered instead of only conceded. |
| Execution / design / demo | 8.4 | 8.6 | Page 7,299px @1280 integrated (≤7,500 target kept after adding window-2 content), 0 errors/overflow at 1280/390/360, mobile labels fixed, repo 135 tracked files, live site byte-matched, cold clone 50.8s all verifies OK, precommit committed with data. Docked: video still a GitHub release .mp4, not YouTube/Loom/X; ElevenLabs quota ~exhausted (~4 credits) freezes narration — see ceiling; one `--help` sweep incident burned ≤22 API calls (disclosed, guarded since). |

Weighted toward the track lens, 7.8 — not 8.5. Fix4 strengthened the
science and the package; it did not change the product category. Static
short-horizon study vs live longitudinal dashboards remains the
structural cap, and no honest fix in the remaining window removes it.

## Honest placement odds (estimates, not measurements)

- **Top 3 (USDC $3,000/$2,000/$1,250): ~16–22%.** Up modestly from
  14–20%. The replicated venue finding gives judges a quotable,
  original result beyond a null, and execution debt is mostly cleared.
  Path unchanged: judges weight accuracy/replication/pre-commitment over
  liveness, and at most two live longitudinal rivals land cleanly.
  Hour Zero still does not beat MemeSonar on usefulness, scale, horizon,
  or Solana depth, nor AfterLaunch on 7/30-day coverage.
- **4th–5th (API plan only): ~24–31%.** Modal paid outcome.
- **Unplaced: ~47–60%.** Still most likely; plausibly top 10–15% of
  track. The modal single outcome remains no prize — say so plainly.

## What fix4 actually changed competitively

1. **The finding upgraded from null to heterogeneity.** Flat-on-pump.fun
   (+0.00pp, n=838, CI ±0.94pp) vs −21pp off it, replicated in two
   independent windows, is the entry's most original claim and its only
   by-venue answer. It also pre-empts the strongest methodology attack
   (pooled average masking venue split) by making the split the headline.
2. **Paired arm doubled.** 1,000 newborn pools, two windows, same-sign
   deltas, pre-committed pooling rule followed, caveat printed next to
   the number. "One morning, one window" dismissal is now "one morning,
   two windows" — weaker, still available to a sceptical judge.
3. **Execution debt largely cleared.** Page length, mobile geometry,
   repo bulk, collector portability, video crop — all measured fixed.
   A judge's first five minutes now encounter the finding, not friction.
4. **Honesty cost paid again.** Venue-qualifying the headline, printing
   effective-n and confounder caveats, disclosing the quota incident and
   the `--help` API burn. Correct trade in an accuracy-lens track; real
   cost in headline punch vs rivals with cleaner curves.

## Top remaining competitive gaps (ranked)

1. **Static vs live — still the cap.** Scheduled manual re-queries are
   not liveness. Rivals refresh in minutes; Hour Zero freezes 15 Dec.
2. **No 7/30-day answer.** +72h reaches 3 days for 1,000 pools; that is
   not the prompt's survival curve, and 30 days is unreachable honestly.
3. **No recurring-use surface.** No embed, alert, auto-recap, or
   check-any-token. Usefulness-next-week remains the weakest criterion.
4. **Share pack incomplete.** Embed snippet + X thread + chart PNG:
   hours of work, no API calls, still not done. Cheapest media gain left.
5. **Delivery gates user-held + narration frozen.** YouTube/Loom/X
   upload and submit are the user's steps; without them the score is
   moot. ElevenLabs ~4 credits left means +24h/+72h/followup-2 results
   cannot be narrated without top-up/reset — video either ships as v7
   (true now, "scheduled" wording stale by judging) or gets a
   text/end-card-only patch. Decide before 13 Dec, not on 15 Dec.
6. **Scheduled-run load doubled.** Five runs remain (W1/W2 +24h 13 Dec,
   followup-2 ~14 Dec, W1/W2 +72h 15 Dec, last ~15.4h before deadline),
   each needing fire → venue-split → manifest → verify → mirror →
   page/README/OG → commit/push → byte-check. A missed or half-integrated
   run leaves "scheduled" rows with no figures — a visible broken promise
   worse than a smaller promise kept.

## Ceiling pre-deadline (15 Dec 23:59 UTC), incl. scheduled runs + user gates

- **+24h both windows (13 Dec 06:29/08:36 UTC)** + integrate: +0.1.
  First day-horizon paired read on 1,000 pools; venue split at 24h is
  the number to watch (does non-pump keep falling, does pump.fun hold?).
- **Followup-2, original 489 (~14 Dec)** + integrate: +0.1. Second
  status point at ~5.7–12.7d pool age; strengthens or complicates
  4/489 — wording must follow the result.
- **+72h both windows (15 Dec 06:29/08:36 UTC)** + integrate: +0.1, but
  squeezes final QA and cannot enter the video narration (quota).
  Freeze rule needed now: page/README/OG update after +72h; video ships
  as v7 uploaded before, or text-card patch only. Do not let +72h
  integration endanger the submit itself — submitting with +24h landed
  beats missing the deadline chasing +72h.
- **Share pack completion** (embed snippet, X thread text, chart PNG):
  +0.1, hours, no API calls. Do it before 13 Dec while runs are pending.
- **Automated refresh** (GitHub Actions cron; user adds API key as repo
  secret): +0.2–0.3 if landed cleanly, highest variance this late —
  numbers moving after video/submit copy, secret handling, and a broken
  cron at judging all cut the other way. Only as a separate labelled
  "latest" panel, never overwriting frozen panels.

Realistic ceiling with all five scheduled runs + share pack landed and
verified, video v7 uploaded, submitted: **~8.0–8.1**. With clean
automated refresh also: **~8.2–8.3**. 8.5 would require live refresh
*and* a true multi-point 7/30-day curve by launchpad — not buildable
honestly in the remaining window, and pretending otherwise would cost
the accuracy credibility that is this entry's actual edge.

## Bottom line

FIX (execution only), 7.8/10, top-3 odds ~16–22%, 4th–5th ~24–31%,
unplaced still modal at ~47–60%. Fix4 turned a well-replicated null
into a replicated venue finding, doubled the paired arm, and cleared
the execution debt — the entry is now as strong as a static
short-horizon study in this field reasonably gets. It remains static,
short of 7/30 days, and without a recurring-use surface, against live
rivals built on exactly those axes. Remaining work is not redesign:
finish the share pack, fire and integrate the five scheduled runs,
upload video v7 to YouTube/Loom/X, submit before the +72h squeeze can
threaten the deadline. A rigorous 7.8 with a real minority shot at
top-3 beats holding for a liveness rebuild that cannot land honestly.
