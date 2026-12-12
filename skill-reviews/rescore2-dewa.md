# Hour Zero — Strict Re-Score 2, Kritik Level Dewa (overall gate)

12 Dec 2026 ~06:27 UTC. Evaluation only — nothing in the package changed.
Method: read pre-submit evaluation + fix2 data/site/integration reports, then
judged the current package myself: served `site/` locally, headless Chromium
(CDP device emulation) at 1280×800 and 390×844 with per-section screenshots,
README + repo structure, video v5 ffprobe + frame grabs at 5/30/65/95/125/155/174s
+ loudnorm measurement, both verify scripts re-run.

## Verdict: FIX — 8.1/10 (was 7.7 FIX, delivery sprawl)

Real improvement, honestly earned — and the named defect is **reduced, not
provably gone**, so by the stated rule this cannot PASS. Page sprawl is largely
fixed; sprawl survives in the hero's redundancy, the README, and the repo tree.
8.1 is also below the user's ≥8.5 average target; inflating to reach it would
repeat the checklist-standard failure the pre-submit panel identified.

| Criterion (Long Tail Analytics/Data & Media) | Score | Why |
|---|---:|---|
| Usefulness | 7.5 | Quotable, decision-relevant finding (4/489; no first-hour cliff, pooled CI excludes 20pp). But read-only report: no pool/token search, no CSV download, no refresh, explorer collapsed in appendix. A judge can cite it, not use it. |
| CoinGecko data at work | 8.5 | Genuinely core: 2,036 distinct pools, 3 snapshots, 489-pool longitudinal re-check, raw responses kept, both recounts re-run by me → `RESULT: ALL OK`. Capped by birth-slice design and frozen dates. |
| Execution / README runnability | 8.0 | Static serve trivial, 0 console errors both widths, verify scripts keyless. Docked: README 3,069 words; re-check collectors hard-import the author's vault helper (below). |
| Solana integration | 6.5 | Launchpad/graduation panel is real (423/489 known-launchpad, 22 graduated, 0/22) but Pump.fun is the only rankable row (414/423); no RPC/on-chain verification, Solscan links only. Depth in labelling, not in Solana mechanics. |
| Design / demo | 7.8 | Clean chart, mobile curve complete, OG card good, video captions + −14.38 LUFS + end card verified. Docked: hero text wall, video is a static-screenshot slideshow with tiny type, still GitHub-hosted not YouTube/Loom/X. |

## What provably improved since 7.7

- **Page edit-down is real, measured by me:** 7,451px @1280 (was 12,983),
  3,619 visible words (was 12,625), 5 sections, 8 collapsed `<details>`,
  appendix demoted. LIVE 0×, "collapse" 0× in rendered text, 0 console errors,
  0 horizontal overflow at 1280 and 390 (proper emulation; a raw
  `--window-size=390` screenshot clips, that is a headless artefact, not the page).
- **Data claim got stronger, not just bigger:** replication 2 (1,080 pools,
  Δ1h 0.0pp, CI −9.26..+9.26) + pooled +2.86pp (CI −3.89..+9.57) excludes the
  pre-registered 20pp cliff bar. That converts the old underpowered null into a
  defensible "no cliff of the claimed size." Pagination ceiling (200) and
  slice widths disclosed in-table.
- **Shareability exists now:** OG/Twitter card (1200×630, real data, 0/89
  qualified on-card; minor: 49.0% label struck through by the line).
- **Video v5 technical defects fixed:** ffprobe 176.80s, 1920×1080/30fps,
  H.264+AAC, 71,309,088 bytes, sha b952c710…; loudnorm input_i −14.38 LUFS,
  TP −0.57; burned captions readable in every grabbed frame; end card with URL;
  no BEAT labels. (One caption at ~125s still says "where the curve collapses"
  — the word the site scrubbed to 0×.)

## Top remaining defects (evidence)

1. **Delivery sprawl moved, not gone.** (a) Hero repeats the finding ~4 times
   before the chart: title line → honest-framing box → stamp → ~180-word
   paragraph → stat cards. Hero is 617px @1280 (chart top y=789, an 11px sliver
   in an 800px viewport) and **1,250px @390 with the chart at y=1,557** — a
   mobile judge scrolls two screens of prose before seeing data. (b) Methodology
   is still 2,025px desktop / **5,175px mobile** of the 13,810px page.
   (c) README is 3,069 words. (d) Repo: **236 tracked files, 160 in
   `video-work/`, 20 `skill-reviews/`, 12 `qa/`, 3 `discussion/`** — the product
   is 9 files in `site/`; the README "Files" map does not even mention those
   four directories, so a cloning judge meets production debris with no map.
2. **The weakest snapshot still owns the hero visual.** The main chart is
   Snapshot 1 (n=489, oldest, Δ12pp, 0.0% plunge to ≈7d) while the stronger
   evidence (replication 2 + pooled) is table-only below. The interpolated line
   to 0% is still the most memorable shape on the page and in the OG card,
   annotation notwithstanding — visual hierarchy privileges the artifact the
   text disowns. A pooled Δ1h forest plot / 3-snapshot chart would fix this
   with existing data.
3. **Static and ageing, in a track that asked for live.** Panels are 9/11/12 Dec
   snapshots with honest stamps (good) and a followup2 explicitly "planned
   ~14 Dec, not yet collected" (not yet evidence). By judging, the freshest
   panel is days old; there is no refresh path a reader can trigger. Honesty
   mitigates, competitiveness still pays.
4. **Birth-slice ceiling unchanged.** Bigger n narrowed CIs *within* slices
   (3.9–11.6 min wide in replication 2); bin coverage did not improve, and
   cohort levels still swing ( ≈24h slice 49.0% → 12.9% → 16.8%). Pooled Δ is
   descriptive across three calendar days. The claim is now well-bounded —
   and permanently bounded at "these birth minutes, these days."
5. **Collector portability / footgun.** `scripts/followup2_recheck.py:64-65`
   and `followup_replication_collect.py:29` unconditionally
   `sys.path.insert(0, "/opt/muse/skills/custom-connector-setup/bin")` +
   import the author's vault helper — on any external clone that import fails;
   README admits the adaptation but the code offers no `COINGECKO_API_KEY`
   fallback (unlike `collect.py`). Worse, `followup_replication_collect.py`
   has no argparse: running it with `--help` starts `main()` (I killed it
   immediately; no data changed, `git status` clean for data/site/README).
   A judge probing runnability can burn API calls by asking for help.
6. **Video is compliant, not compelling; delivery gate still open.** Static
   page screenshots, body text unreadable at 1080p, captions occlude the chart
   (5s frame), 2:57 of dense narration, no interaction shown because there is
   little to interact with. And it is still a GitHub Release .mp4 — the
   YouTube/Loom/X upload (user-only) remains the single point where the demo
   could score zero regardless of quality.

## Cheapest remaining point gains (my estimates, dewa score)

| Fix | Cost | Buys |
|---|---|---:|
| 14 Dec followup2 re-check (489 calls, ~7 min) + integrate panel/stamps + video beat | Half day incl. re-render | **+0.3–0.4** — second longitudinal point; the only fix that changes claim kind again |
| Pooled/3-snapshot chart as hero visual (forest plot of Δ1h 12.0/0.0/0.0 + pooled), S1 curve demoted | Hours, existing data | **+0.2** — kills defect 2 |
| Hero cut ~60%: finding + honest line + 2 stat cards only; chart above fold on mobile | Hours of copy; invalidates video hero frame, do before final render/upload | **+0.15** |
| CSV download + pool search/filter in explorer (existing JSON, client-side) | Hours | **+0.15** usefulness |
| Repo tidy: archive `video-work/ skill-reviews/ qa/ discussion/` off main (tag/branch), complete README Files map, README → ~1,800 words | 1–2 h, some rebuild risk | **+0.1** |
| Collector portability: env-key fallback + argparse/`--help` guard in both followup scripts | <1 h | **+0.1** |
| YouTube (unlisted) upload + submit from user's Chrome | User-only | Removes zero-risk; **+0.1–0.2** demo gate, not quality |

Landed together (incl. followup2 + upload), a strict 8.6–8.8 is plausible.
Without followup2, ceiling is ~8.4 — still short of an honest 8.5 from me.

## Bottom line

FIX, 8.1/10. The package is now a rigorous, well-edited research artefact with
a real replicated finding — the best version so far by a clear margin. It is
not yet a live, usable tool, its hero still talks instead of showing, its repo
still sprawls, and its strongest evidence is scheduled for 14 Dec rather than
shipped. Do the cheap editorial fixes now, run followup2 on 14 Dec, upload to
YouTube, then re-score. Do not submit as-is while those are available before
15 Dec 23:59 UTC.
