# Hour Zero — refresh-panel pre-commitment (12 Dec 2026, ~12:28 UTC)

> **Cadence superseded:** the 12h cadence below was later tightened to
> ~3-hourly; current numbers (six snapshots pooled Δ1h +4.91pp) are in
> README "Latest snapshot". Text below is the original pre-commitment,
> unedited.

Written BEFORE the first refresh collection. Competitive attack, part 1:
honest liveness + scale for a static GitHub Pages site. No score claim
is pre-committed; interpretation rules below bind whatever comes back.

## Design (fixed before seeing results)

- A separate, labelled **"Latest snapshot"** panel. It never overwrites
  Snapshot 1 (`data/latest.json`, sha256 `59aeac03…`, checked before/
  after every run), the 65h re-check, replications 1–2, newborn panels,
  or any number quoted in the video/README headline. Frozen panels stay
  frozen; only `site/data/refresh-latest.json` (a pointer copy of the
  newest archived `data/refresh-<stamp>.json`) changes between runs.
- Same collector method as replication 2 for comparability: CoinGecko
  megafilter, Solana, `pool_created_at_desc`, 20/page, adaptive pages to
  target 220 deduped age-filtered pools/cohort (max 25 pages), dedupe
  keep-last before cap, exact-age filter vs fetch start, Active-Alive =
  reserve ≥$1,000 AND volume_h24 ≥$10 AND tx_count_h24 ≥2, % suppressed
  n<30, Wilson 95% CIs, birth-slice labelling by measured median age.
- Five standard cohorts (0–1h, 1–6h, 6–24h, 24–168h, 168–720h query
  windows) **plus two extension slices** fixed now: 72–80h (≈3d) and
  336–360h (≈14d), same target/method. Extension slices are
  cross-sectional shares among pools CoinGecko still indexes at fetch
  time — **not survival rates** (denominator of all pools born then is
  unknowable; delisted pools are missing, so shares overstate
  aliveness, more so at 14d). No 30d slice: index memory there is too
  lossy to label honestly. No half-life, no survival curve fitted.
- Cadence: about every 12h through judging (~22 Dec), offset from the
  scheduled newborn/followup2 runs; skip an occurrence rather than
  collide with a scheduled-run integration or the 15 Dec submit freeze
  (12:00–23:59 UTC). Page shows exact "data as of" + age, never "LIVE".
- Every run archives raw pages (`data/raw/refresh-<stamp>.json`),
  refuses to overwrite an archive, refuses to run if the previous
  refresh is <3h old (double-fire guard, `--force` overrides), and is
  recounted by `scripts/verify_refresh.py` from raw + per-pool rows
  before deploy. A failed/partial run is reported as such and the
  previous pointer stays live — never back-filled or back-dated.

## Interpretation rules (either outcome reported)

- Δ1h of the refresh snapshot is reported as-is beside Snapshot 1 /
  replication 1 / replication 2 Δ1h (12.0 / 0.0 / 0.0pp), whatever its
  sign or size. Pooled Δ1h across the four snapshots is descriptive
  only; per-snapshot Δ and the snapshot-level t-interval (df=3) are
  primary. If the refresh Δ1h is large (≥10pp), the pooled/headline
  wording must say so plainly — the refresh panel may not be quietly
  dropped because it complicates the story.
- Extension slices (3d/14d) are reported with n, median age, CI and the
  indexed-only caveat in the same breath, whatever they read. A high
  14d share is survivorship/index bias until proven otherwise, not a
  finding that pools revive.
- Address overlap with prior snapshots is counted and shown; pooled n
  claims must use distinct-pool counts where overlap is non-zero.
