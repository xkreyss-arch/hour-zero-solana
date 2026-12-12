# Hour Zero — Strict Re-Score 8, Competitive slice (13 Dec 2026)

User authorization on record: 13 Dec 02:54 WIB "perbaiki lah…" (process
this repo). Nothing submitted; submit remains the user's step.
Deadline 15 Dec 23:59 UTC. Frozen `data/latest.json` untouched
(sha256 `59aeac03…`, verified). Additive panel only; no API key in the
browser or the repo. Scheduled newborn +24h runs today 13:29/15:36 WIB
untouched; this work integrated well clear of them (~03:47–04:00 WIB).

Baseline: competitive 8.1 (rescore7 + refreshes since: #2 Δ1h
+20.45pp kept/flagged, #3 −1.82pp, pooled six snapshots +4.91pp, ~3h
cadence). Sub-scores in: insight 8.6, execution 8.8, share 8.2, scale
7.6, Solana 6.7, liveness 6.4. Target 8.5, honest ceiling allowed.
No inflation: every number below recount-verified from per-pool rows
(`scripts/verify_collected.py`, independent of the builder, ALL OK;
verify_fix136/2/3/4/5 + verify_refresh ALL OK; verify_fix6 same 4
superseded failures as before, README now longer).

## What landed (evidence)

New visible section "Everything collected so far" (`#collected`),
derived by `scripts/build_collected_index.py` (0 API calls) into
`data/collected-summary.json` + `data/collected-index.json` (site
mirrors byte-identical), wired into the playbook refresh/newborn/
followup2 chains and the panels manifest; `verify_collected.py`
fails if the index is stale vs panels on disk, so a future refresh
cannot silently leave it behind.

- **Scale surfaced, recount-verified:** 7,795 distinct pools across
  all panels (9,811 observations, 7,404 distinct base tokens,
  6,143 distinct in cross-sectional snapshots alone — up from the
  3,515 cross-sectional figure at rescore7), 16 venues with
  distinct-pool counts (pump-fun 6,291, pumpswap 651,
  meteora-damm-v2 397, meteora-dbc 225, …). Distinct = distinct
  addresses, re-queried pools counted once; the page says so.
- **Liveness proof in 60 seconds:** refresh-history table — all six
  same-method snapshots with stamp (UTC), n, k/n both slices, Δ1h
  (+12.00 / 0.00 / 0.00 / 0.00 / +20.45 / −1.82pp), plus honest
  refresh-to-refresh gaps (3.26 h, 4.18 h — "about every 3 hours,
  not exactly"). Never labelled LIVE.
- **Solana linkage:** all 57 graduation-flagged followed pools traced
  to a queried destination: routes meteora-dbc→meteora-damm-v2 (32),
  pump-fun→pumpswap (22), bags-fm→meteora-damm-v2 (3); destinations
  57/57 found, 9/57 Active-Alive at destination-query time, median
  destination reserve $0.59 (mixed horizons, counts only — stated).
  Venue = CoinGecko DEX id, explicitly not a launchpad and not a
  Solana program id (program ids are not in the collected data; we
  did not invent them).
- **Check a collected pool:** precomputed searchable index over all
  7,795 collected pools (pool address / mint / symbol / name; mint
  normalized from CoinGecko's `solana_<mint>` id so pasting a real
  mint works), showing last-observation status, reserve/volume/
  trades, venue, first/last seen, graduation destination, and
  Solscan pool/token/destination deep links. Lazy-loaded (~2.1 MB,
  size stated on-page), no key used or exposed. Labelled on-page as
  NOT a live checker and NOT any-pool coverage; absence proves
  nothing. A live any-pool checker was evaluated and not built: it
  needs a keyless path whose reserve/volume definitions match
  CoinGecko's, and mixing definitions under one "alive" label would
  break comparability with every panel; a public-RPC account check
  would prove existence only, not the alive bar. That is a
  definition-integrity refusal, not an oversight.
- **QA:** headless Chromium 1280/390/360 — 0 console errors,
  0 horizontal overflow at all widths, history 6 rows, routes 3
  rows; checker exact-address (graduated pool, destination shown),
  symbol, and absent-pool searches all behave as labelled.

## Score: 8.2/10 (was 8.1) — strict, ceiling ≈8.5 only if everything lands

| Dimension | In | Out | Why |
|---|---:|---:|---|
| Insight originality + accuracy | 8.6 | 8.6 | Routes (9/57 destinations alive) corroborate "graduation ≠ rescue" but are mixed-horizon counts; no new headline. Venue-qualified, one-morning newborn windows unchanged. |
| Data scale/depth | 7.6 | 7.9 | 7,795 distinct / 6,143 cross-sectional surfaced + searchable; still birth slices, no 7/30-day longitudinal curve, 14d indexed-only. Rivals: calonraja 5,322 tracked with daily longitudinal curve, letiggo 3,699 census. |
| Liveness / usefulness next week | 6.4 | 6.7 | Cadence now visible/provable on-page (3 refreshes, gaps shown), index rebuild + stale-guard wired into scheduled chains. Still ~3h vs MemeSonar 10-min / kaivorn hourly; agent-cron dependent, not in-repo automation. |
| Shareability / media | 8.2 | 8.3 | Checker + history strip are shareable utility. Thread unposted, video unuploaded (user gates). |
| Solana integration | 6.7 | 7.0 | Full destination tracing (57/57), routes, venue ids, per-pool/mint/destination Solscan links, mint search. Still no RPC, no program ids, no live checker — rivals hold all three. |
| Execution / design / demo | 8.8 | 8.8 | Verified/deployed/byte-checked, additive, frozen panels untouched; offset by a 2.1 MB lazy index and one more derived artifact to keep fresh. |

Overall is the same judgment scale as rescore7 (not a sub-score
mean): +0.1, not the +0.4 the target wanted. The three weakest
sub-scores each moved +0.3 on real substance; claiming more would
require pretending a collected-pool index is a live checker or that
surfacing existing data is new data. It is not.

## Ceiling proof: 8.5 not reachable now; ≈8.5 only at the ceiling

Remaining priced gains, updated (cadence-proven and checker gains
are now partly earned above, so they cannot be counted again):

| Remaining gain | Price | Condition |
|---|---:|---|
| Newborn +24h (13 Dec) + followup2 (~14 Dec) + +72h (15 Dec) landed clean | +0.2 | All three integrate + verify + byte-check before the 15 Dec 18:00 UTC submit freeze; +72h W2 is the squeeze run |
| Refresh cadence proven through judging (~22 Dec) | +0.05 | ~3h runs keep landing post-submit; gaps stay honest |
| Thread posted + video uploaded + submitted | +0.1 | User gates |
| **Ceiling** | **≈8.5** | 8.2 + 0.35, only if every row lands |

8.5 today would need at least two of the rescore7 ceiling-breakers,
none honestly available pre-deadline: (a) near-live (<1h) refresh
proven through judging — needs the user's API-key secret in
automation and moves numbers under submit copy; (b) true multi-point
7/30-day longitudinal curve by launchpad — calendar-impossible
(newborn reaches 3d on 15 Dec); (c) live check-any-token/RPC surface
with matching definitions — untested keyless path, definition drift
risk beside the freeze. MemeSonar (10-min recompute, n=2,943, live
checker + RPC) and kaivorn (hourly + checker) already hold these;
faking parity would cost the accuracy credibility that is the
entry's edge. Odds unchanged in spirit: unplaced still modal,
top-3 requires the scheduled horizons to land and the field to
reward auditability over liveness.
