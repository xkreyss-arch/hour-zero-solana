# Hour Zero — Strict Re-Score 7, Competitive Critic (12 Dec 2026, part 1)

> **Numbers superseded:** pooled 4-snapshot +1.88pp and the 12h cadence
> below were current at writing; as of 13 Dec six snapshots pool to
> Δ1h +4.91pp at ~3h cadence (README "Latest snapshot"). Dated report,
> otherwise unedited.

Attack executed, not just evaluated: latest-snapshot refresh panel
built, collected, verified, deployed, scheduled. Nothing submitted;
scheduled newborn/followup2 runs untouched. Baseline rescore6 7.9.

## What landed (evidence)

- **Refresh pipeline** (`scripts/refresh_snapshot.py`, pre-commitment
  `refresh-precommit-2026-12-12.md` written before collecting):
  replication-2 method, target 220/cohort, five standard cohorts +
  72–80h/336–360h extension slices, raw archived, archive
  refuse-overwrite, <3h double-fire guard, `data/latest.json` sha
  checked (unchanged `59aeac03…`). Only
  `site/data/refresh-latest.json` pointer changes per run; frozen
  panels/video numbers never move. Independent recount
  `scripts/verify_refresh.py` ALL OK (raw + per-pool rows, flags
  ignored); verify_fix136/2/3/4/5 ALL OK, verify_fix6 = same 3
  pre-existing HEAD failures (news rebuild), no new ones.
- **Refresh #1, 12 Dec 12:29 UTC**: n=1,479, 80 calls, Δ1h **0.0pp**
  (101/220 ≈3min vs 101/220 ≈1h; third consecutive 0.0). Pooled
  4-snapshot Δ1h **+1.88pp** (316/640 vs 304/640); snapshot-level
  t-interval (df=3) **−6.55 to +12.55pp — now excludes the 20pp bar**
  (3-snapshot interval did not). Zero overlap with prior snapshots:
  cross-sectional distinct pools 2,036 → 3,515. Extension slices
  ≈3d 1.89% (3/159, pagination ceiling), ≈7d 0.45% (1/220),
  ≈14d 10.91% (24/220) — 14d > 7d presented on-page as index
  forgetting, not revival. One derived-block bug (Snapshot 1 pooled
  as 0/0) was caught by recount logic, fixed via `--rederive-pooled`
  with correction stamped in-file; rows/raw unchanged, no recollect.
- **60-second surface**: hero strip (data-as-of + age, n, Δ1h, cadence,
  same-pool/venue/CSV/embed differentiators), Latest section + table,
  CSV link; all numbers render from JSON so future refreshes need no
  copy edits. Headless 1280/390/360: 0 errors, 0 overflow. Commit
  `467344a` main, `835d22c` gh-pages, live byte-check 6/6 MATCH.
- **Cadence scheduled**: cron `hour-zero-refresh-12h`, ~01:17/13:17
  UTC through judging, guards skip ±2h around newborn/followup2
  integration and 15 Dec 12:00–23:59 UTC submit freeze; stop after
  22 Dec 12:00 UTC. Playbook §5. Existing Hour Zero crons verified
  intact (newborn +24h A/B 13 Dec, followup2 14 Dec, +72h 15 Dec).
- **Competition re-check (12 Dec ~12:27 UTC, listing + rival pages)**:
  MemeSonar computed 12:13 UTC today, n=2,943 graduations, survival
  1h 55% / 24h 16% / 7d 2.2% (n=979), 10-min recompute, 171,946
  CoinGecko calls, check-any-token + direct Solana RPC. New since
  earlier reviews: Launchpad Survival Study (letiggo) — census of
  three 1h slices 2 Dec, 3,699 tokens, token-level aggregate reserve,
  7-day by launchpad, honest 30d index-memory refusal; SatoHub daily
  reads (pump.fun 30d n=2,502). AfterLaunch hourly + checker +
  on-chain snapshot hashes. Listing unchanged; submissions not
  visible in listing text.

## Score: 8.1/10 (was 7.9) — FIX (scheduled runs + user gates)

| Dimension | R6 | R7 | Why |
|---|---:|---:|---|
| Insight originality + accuracy | 8.5 | 8.6 | 4th Δ1h=0.0; t-interval now excludes 20pp; 14d>7d index-forgetting shown, not hidden. Still venue-qualified headline, one-morning newborn windows. |
| Data scale/depth | 7.3 | 7.6 | +1,479 fresh distinct pools (3,515 cross-sectional), pooled Δ n=640/side, 3d/14d slices. Still no true 7/30-day longitudinal curve; 14d is indexed-only. |
| Liveness / usefulness next week | 5.2 | 6.4 | Proven 12h pipeline + scheduled through judging + hero data-as-of/age. Still 12h vs rivals' 10min/hourly; future runs unproven, agent-cron dependent, not automated in-repo. |
| Shareability / media | 8.1 | 8.2 | Latest CSV + differentiator strip. Thread unposted, video unuploaded (user gates). |
| Solana integration | 6.7 | 6.7 | No new Solana surface; no RPC/checker. |
| Execution / design / demo | 8.8 | 8.8 | Verified/deployed/byte-checked, news design intact; offset by added moving part. |

+0.2 is the automated-refresh gain rescore6 priced, earned by landing
it as a separate labelled panel plus extension-slice data — not
double-counted with scheduled-run headroom. Odds: top-3 ~19–26%,
4th–5th ~26–33%, unplaced ~41–55% (still modal).

## Ceiling proof: 8.5 not honestly reachable pre-deadline

Remaining priced gains: +24h/followup2/+72h landed +0.2, refresh
cadence proven over multiple runs +0.1, thread+video+submit +0.1 →
**ceiling ≈8.3–8.4** with everything landing cleanly. 8.5 would need
at least two of: (a) near-live (<1h) refresh proven through judging
— GitHub Actions needs the user's API-key secret and still leaves
numbers moving under submit copy; agent-cron at 12h is the honest
static-site cadence; (b) true multi-point 7/30-day longitudinal curve
by launchpad — newborn reaches 3d on 15 Dec, 30d is calendar-
impossible, cross-sectional 14d is index-biased by construction;
(c) check-any-token/RPC surface — needs a keyless data path with a
different definition, untested this late. Rivals already hold all
three (MemeSonar live n=2,943 + checker + RPC; letiggo 3,699 census;
AfterLaunch hourly + checker). Pretending any of these into existence
would cost the accuracy credibility that is the entry's edge.
Only ceiling-breaker candidate for a later part: pool OHLCV
activity-by-hour reconstruction for the 489+1,000 enrolled pools
(secondary definition, ~1,489 calls) — real multi-point curve to
3–7d, but definition drift + integration risk beside the submit
freeze; not built in part 1.
