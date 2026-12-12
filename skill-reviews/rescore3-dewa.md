# Hour Zero — Strict Re-Score 3, Kritik Level Dewa (overall gate)

12 Dec 2026 ~08:23 UTC. Evaluation only — nothing in the package changed.
Method: read `rescore2-dewa.md` (8.1 FIX) + `fix3-integration-report.md`, then
judged the current package myself: served `site/`, headless Chromium (CDP
device emulation) at 1280×800 and 390×844 with screenshots + DOM metrics,
README + repo structure, video v6 ffprobe + frames at 5/40/80/115/145/160s +
loudnorm measurement, `verify_fix2.py` and `verify_fix3.py` both re-run.

## Verdict: FIX — 8.5/10 (was 8.1 FIX)

The ≥8.5 target is met honestly, on evidence, not inflation. It still cannot
PASS under the stated rule: the named defect (delivery sprawl) is **provably
gone from the hero and reduced everywhere else, but not gone** — the repo
grew. And the three scheduled collections plus the YouTube/submit gates are
still in the future, so this is not yet the submittable final form.

| Criterion (Long Tail Analytics/Data & Media) | Score | Why |
|---|---:|---|
| Usefulness | 8.0 | Quotable finding + now usable: explorer search/venue/sort present in DOM, 7 pool-level CSV downloads (489–1,080 rows each, verified line counts). Still a frozen read-only report; no refresh a reader can trigger, explorer in appendix. |
| CoinGecko data at work | 9.0 | Newborn longitudinal cohort is the real upgrade: same 500 pools, 47.6% → 45.0%, paired −2.6pp CI [−4.47, −0.73], inside the pre-committed ±5pp band. Plus 8-slice age grid (n=120), pooled sensitivity under 6 definitions (incl. sign flip −3.12 pump.fun-only), destinations 22/22. Both verify scripts re-run by me → `RESULT: ALL OK`. Honesty upgrade: pooled claim now qualified everywhere (grep-verified; snapshot-level t-interval [−13.2, +21.2] "does not exclude a 20pp cliff" in hero card, forest caption, OG alt, README). |
| Execution / README runnability | 8.2 | 0 console errors, 0 overflow at 1280/390, loading text 0×, README 2,094 words (was 3,069) with complete Files map. Docked: repo sprawl below; collector portability below. |
| Solana integration | 7.0 | Destinations queried (22/22 found, 1/22 Active-Alive), newborn graduation tracked (14, 5/14 destinations active). Still venue-label attribution, Pump.fun the only rankable row, no RPC/on-chain verification. |
| Design / demo | 8.4 | Hero transformed (below), forest plot is now the hero visual, OG card clean (3 cards, qualified claim, no struck-through label). Video v6 verified: 162.90s, 1920×1080/30fps, H.264+AAC 48kHz stereo, 96,117,049 B, loudnorm input_i −14.40 LUFS / TP −1.06 (measured by me), captions in a dedicated strip (no chart occlusion in any grabbed frame), zoom + amber highlights, real explorer interaction sequence (CLAV → 22/489), end card with newborn line, "curve collapses" gone. Docked: still a screenshot slideshow; highlight labels overlap page text in frames at 5s/40s/80s; still GitHub-hosted, not YouTube/Loom/X. |

## What provably improved since 8.1 (measured by me)

- **Hero sprawl is gone.** Funnel y=430–600 and forest y=452–646 @1280 — both
  charts fully inside the first 800px viewport (was: chart top y=789, an 11px
  sliver). @390: funnel y=416–534, forest y=687–821 — both in the first
  844px screen (was: chart at y=1,557, two screens of prose first). Hero is
  title + one definition line + 3 stat cards. Visible words 3,369, 6
  sections, 13 collapsed `<details>`.
- **Weakest-chart defect is gone.** The Snapshot-1 curve (0.0% plunge) is
  demoted below the fold; the hero visual is the Δ1h forest plot
  (12.0/0.0/0.0 + pooled +2.86) with the 20pp bar and the snapshot-level
  caveat printed under it. The OG card no longer shows the plunge at all.
- **Claim kind changed, partially.** The newborn paired cohort is a true
  longitudinal first-hour test — the thing the cross-sectional slices could
  never be. −2.6pp paired, CI excluding both 0 and anywhere near 20pp.
  This is worth more than another cross-section, and it is why 8.5 is
  reachable without followup2 (rescore2's no-followup2 ceiling of ~8.4
  assumed no new longitudinal evidence).
- **Usefulness fixes landed:** pool search + 7 CSVs (rescore2's +0.15 item).
- **README:** 3,069 → 2,094 words; Files map now names `video-work/`,
  `skill-reviews/`, `qa/`, `discussion/` and labels them production history,
  not product.

## Remaining defects (evidence)

1. **Repo sprawl grew.** 308 tracked files (was 236), 191 in `video-work/`
   (was 160), 29 `skill-reviews/`, 12 `qa/`, 3 `discussion/`; the product is
   21 files in `site/`. The README map mitigates; it does not shrink. This
   alone blocks PASS under the "defect provably gone" rule.
2. **The longitudinal story is 1 hour long.** +24h (13 Dec 06:29:41 UTC),
   followup2 (~14 Dec), +72h (15 Dec 06:29:41 UTC, 17.5h before deadline)
   are scheduled rows with no figures — correctly labelled, not yet
   evidence. By judging, panels are 9–12 Dec snapshots in a track that
   asked for live; no reader-triggerable refresh exists.
3. **Collector portability unchanged, arguably worse.**
   `scripts/fix3_common.py:29-30` unconditionally inserts
   `/opt/muse/skills/custom-connector-setup/bin` and imports the author's
   vault helper at module top — every fix3 collector now hard-depends on it,
   with no `COINGECKO_API_KEY` fallback (unlike `collect.py:489`).
   `followup_replication_collect.py` still has no argparse (no `--help`
   guard; I did not run it). Newer scripts (`newborn_requery.py --help`)
   are fine.
4. **Birth-slice ceiling unchanged for the cross-sections** (slices minutes
   wide; ≈24h level 49.0% → 12.9% → 16.8% across snapshots; age-grid
   16h→24h step is different cohorts, disclosed). The newborn cohort
   escapes this for Δ1h only.
5. **Video polish defects:** amber highlight labels overlap page text
   (5s frame: label sits on the definition line; 40s: on the section
   heading; 80s: highlight box covers mostly empty panel, adjacent text
   clipped at frame edge). 2:43, dense narration, AI voice labelled.
   Delivery gate open: no YouTube/Loom/X URL in README or site (grep 0×) —
   user-only step, single point where the demo could score zero.
6. **Mobile stat cards are cramped** @390 (three columns, CI text wrapping
   to 5 lines, forest labels small) — readable, not comfortable. Page
   height grew to 9,602px @1280 / 13,263px @390 with the new sections;
   justified content, but the page is long again.

## Cheapest remaining gains before 15 Dec 23:59 UTC

| Fix | Cost | Buys |
|---|---|---:|
| +24h newborn re-query, 13 Dec 06:29:41 UTC (`newborn_requery.py --at 24h`) + integrate/redeploy | ~8 min collect + integration | **+0.1** — first decay point on the same 500 |
| Followup2 (original 489), ~14 Dec (`followup2_recheck.py --confirm-full`) + integrate | ~7 min collect + integration | **+0.15** — second longitudinal point on the hero cohort |
| +72h newborn, 15 Dec 06:29:41 UTC + integrate + final video re-render (one render after all three, not per run) | Half day incl. render | **+0.1** — completes the 4-point paired curve; fix highlight overlaps in the same render |
| Collector env-key fallback in `fix3_common.py` + argparse guard in `followup_replication_collect.py` | <1 h | **+0.05–0.1** |
| Repo tidy: archive `video-work/ skill-reviews/ qa/ discussion/` off main (tag/branch) | 1–2 h, some rebuild risk — do only if deploy re-verified after | **+0.05**; removes the PASS blocker |
| YouTube (unlisted) upload + submit from user's Chrome | User-only | Removes zero-risk on the demo gate; not a quality gain |

Landed together (all three scheduled runs + final render + upload), a strict
8.8–8.9 is plausible and PASS becomes arguable if the repo is tidied.
Sequence risk to watch: +72h lands 17.5h before the deadline — integration,
video re-render, upload, and submit must all fit in that window; pre-stage
everything else (collector fallback, repo tidy, upload of v6 as placeholder)
before 15 Dec so the last day is data + one render only.

## Bottom line

FIX, 8.5/10. Round 3 did the two things that mattered — it made the hero
show instead of talk, and it replaced the weakest inference with a paired
longitudinal measurement — and it downgraded its own pooled claim in public,
which is what rigorous looks like. What remains is time (three scheduled
collections), tidiness (308 files), portability (vault import), and the
user's upload/submit gates. Do not submit before the scheduled runs; they
are the cheapest points left and they are already paid for in design.
