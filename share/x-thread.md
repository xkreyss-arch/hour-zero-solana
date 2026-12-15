# Hour Zero — X thread draft (author posts; never auto-posted)

Draft only. Post manually, attach the named chart PNG to each post
(`site/chart-funnel.png`, `site/chart-forest.png`, `site/chart-agegrid.png`,
`site/chart-step.png`,
`site/og-card.png` in the repo / Share section of the site). Numbers updated 15 Dec 2026 with +24h/+72h/followup2 landed — do not post
stale figures; re-check the live panel before posting. Alive = reserve ≥$1,000, 24h volume ≥$10, ≥2 trades.
Data by CoinGecko API.

---

**1/** 65 hours later, only 4 of 489 Solana pools still clear the alive bar
(reserve ≥$1k, 24h volume ≥$10, ≥2 trades). Liquidity mostly stayed —
297/489 held ≥$1k — activity didn't. Pool status at re-check, not token
survival. [attach: chart-funnel.png]

**2/** Is there a first-hour cliff? 28 same-method snapshots as of 15 Dec
03:44 UTC: pooled Δ1h +3.82pp, snapshot-level t-interval +0.33 to +6.94pp
(df=27). Honest caveat: two refreshes themselves hit the 20pp bar
(+20.45pp, +21.82pp) — birth-slice noise is real; per-snapshot Δ stays
primary.
[attach: chart-forest.png]

**3/** So we followed the same pools: 1,000 newborn pools, two windows on
12 Dec, enrolment → +1h: 47.6%→45.0% and 50.2%→46.0% (paired −2.6/−4.2pp,
pooled −3.4pp). Two windows one morning — per-window deltas are primary.
First hour only: day one diverges (6/).

**4/** The flat first hour is a pump.fun result: 425→425/838 (+0.00pp).
Off pump.fun: 64→30/162 (−21pp) — but that's pumpswap-driven, not a
minority-venue cliff. Ex-pumpswap non-pump fell only −5.88pp (16→11/85).

**5/** Pumpswap median reserve: $11,297 at enrolment → $0.01 at +1h. All 29
down-transitions lost the reserve bar, none was graduation-flagged, so no
destination was ascertained. Birth-address collapse ≠ proven liquidity
death. We print that, not bury it.

**6/** By age at one moment (8 slices, n=120 each): flat 40–51% from ~19min
to ~16h, 36.7% at ~24h, intervals overlapping. Cross-sectional — different
pools per slice, not a survival curve. At +24h (13 Dec) the two newborn
windows diverge: window 1 219/500 (43.8%), paired −3.80pp (pump.fun flat,
+0.47pp); window 2 131/500 (26.2%), paired −24.00pp (pump.fun −23.30pp,
activity-driven, reserves broadly intact). Pooled 350/1,000 (35.0%),
−13.90pp descriptive only — per-window primary, no uniform first-day
pattern. At +72h (15 Dec) both windows are ≈0: window 1 7/500 (1.4%),
paired −46.20pp; window 2 4/500 (0.8%), paired −49.40pp; pooled
11/1,000 (1.1%). The collapse is between +24h and +72h and
activity-driven — reserve ≥$1k held (249→247, 268→268), volume ≥$10
fell to 8 and 5. Nothing between +24h and +72h was observed.
[attach: chart-step.png — longitudinal step chart, windows separate, pooled not plotted]

**7/** Everything recomputes from frozen per-pool rows: site, CSVs, verify
scripts, limitations included. Frozen panels plus a ~3-hourly latest-snapshot refresh.
https://xkreyss-arch.github.io/hour-zero-solana/
Repo: https://github.com/xkreyss-arch/hour-zero-solana
Data by CoinGecko API. [attach: og-card.png]
