# Hour Zero — Synthesis Report

**Project:** Hour Zero — Liquidity Survival in the First Hour on Solana (Long Tail Hackathon, Analytics, Data & Media track)
**Synthesized:** 2026-12-10 ~04:40 WIB by the Research Synthesizer (method of `research-synthesize` applied manually; its MCP tools do not run in Muse)
**Deadline:** submit 15 Dec 2026 23:59 UTC = 16 Dec 2026 06:59 WIB; winners 22 Dec 2026
**Build under review:** main HEAD `b185f3f` (QA final) + video commit `c9b63c8`; live snapshot `data/latest.json` 2026-12-09T01:19:59Z

## Summary

Hour Zero is a forensic, cross-sectional study of Solana pool liquidity survival by age — 489 live CoinGecko Pro pools across five age cohorts (0–1h to 7–30d) — answering whether the share alive collapses in the first hour, and its honest finding is Scenario B1: no first-hour cliff (58.0% alive at 0–1h vs 46.0% at 1–6h, with overlapping Wilson 95% CIs), with the largest step at 1–7d → 7–30d. Yes, it is submittable: the live data, site, QA (B1–B6 all pass), and 2:35 video are all in place and every headline number recomputes exactly from the shipped snapshot — but the submission itself has not yet been made, and the video script/storyboard files still describe the superseded sample branch.

## Key Findings

### High evidence

1. **Live snapshot is real and complete.** `data/latest.json` (generated 2026-12-09T01:19:59Z, source `coingecko`): 489 pools, 473 unique tokens, all 5 cohorts measured (n=100/100/100/100/89), raw responses preserved in `data/raw/20261209T011959Z.json`, mirrored byte-identically to `site/data/latest.json`. Gate 0-Live (§8) is met.
2. **Every headline number recomputes exactly from the pool rows** (independent recomputation by this synthesizer, using the snapshot's own cohort created-at windows): Active-Alive 58/100 = 58.0%, 46/100 = 46.0%, 69/100 = 69.0%, 49/100 = 49.0%, 0/89 = 0.0%; Wilson 95% CIs [48.2–67.2], [36.6–55.7], [59.4–77.2], [39.4–58.7], [0–4.1]; legacy 71/53/69/61/0; strict 45/33/54/31/0; $100-floor sensitivity 50/34/64/37/0; $500-floor 34/21/48/24/0; reserve tiers 86/71/7/1, 72/53/0/0, 90/69/0/0, 73/61/2/0, 69.7/61.8/1.1/0. All match `cohorts[]`, the framework §5.2 live re-check, the README, and the QA hero text.
3. **Scenario B1 fires correctly under the frozen §7 rules.** Δ1h = 58% − 46% = 12pp < B(100) = 20pp and the two CIs overlap, so Scenario A fails; overall drop 58% → 0% with non-overlapping CIs, so B1 (not B2) applies; largest adjacent step is 49.0pp at 1–7d → 7–30d; the curve is non-monotone (46% → 69%, +23.0pp). The site's hero states exactly this with its rule citation.
4. **The 7–30d zero is activity, not drainage — verified.** All 89 pools created 2026-12-02T01:17:21Z–01:19:56Z (a 2m35s slice just over 7 days old); 55/89 still hold ≥ $1,000 reserve (median $1,528, highest of all cohorts) while max 24h volume is $0 and max tx count is 0. The site, README, QA report, and video narration all carry this qualification; it is not presented as a 7–30d survival rate.
5. **Final QA: B1–B6 ALL PASS (6/6)** on HEAD `b185f3f` (2026-12-10 00:48 WIB): cold clone→serve→render ≈ 5 s (limit 5 min); 0 console/page/failed-request errors at 1280/390/360 px; no page-wide horizontal scroll; file:// trap shows the exact §9 error panel; SVG-fallback renders the table with identical live numbers. Deployed demo verified byte-identical to main at end of the QA run.
6. **Video is within limits and numerically correct.** `demo-video.mp4` is 155.2 s (2:35) — inside the 2:40 target with 0:25 slack to the 3:00 hard limit. `video-work/NARRATION_LIVE.md` numbers all match the live snapshot (58/46/69/49/0, CIs, sensitivity 50/34, tiers 86/71/7/1, pump-fun 414 pools / 84.7%). A spot-check of video frame `f6.jpg` shows the live hero rendering correctly: LIVE badge "n=489 pools · 5 OF 5 COHORTS", B1 headline, 58.0% (n=100, CI 48.2–67.2%), all 5 cohorts MEASURED.
7. **Competitive differentiation is honestly qualified.** The "only entry among the entries reviewed" claim carries its reviewed list and the 9 Dec 2026 review date (§4), concedes AfterLaunch's longitudinal turf in the same breath, and the $1,000 bar is retained for comparability, not claimed as novel. AfterLaunch is cited once in Methodology, never in hero or video.

### Medium evidence

8. **Framework is FROZEN by team decision, not by critic PASS.** The critic's last rendered verdict was FIX on D-1–D-4 (10 Dec 2026); those four fixes are present in the document as read (§5.4 in-window stop rule, §5.6 page-7 trigger, §9 curve rule, §5.2 live sensitivity re-check), and the team froze the document on diminishing-returns grounds against the 16 Dec deadline. The residual risk is wording-level in an internal document, and §13 records the FIX-not-PASS status honestly rather than inventing a PASS.
9. **Venue concentration is disclosed, not hidden.** Pump.fun is 414/489 pools (84.7%, above the 80% switch bar), so the challenger board is the default view; no venue below n≥20 is ranked; "venue (DEX) ≠ launchpad" is disclaimed under the heading. This matches framework §3/§9.
10. **7–30d cohort missed the n=100 live target (n=89).** The page-7 fetch was owed (trigger counts in-window deduped pools) and was not run because the 9 Dec snapshot predates the 10 Dec page-7 amendment. The cohort still clears the n≥30 gate, so the finding stands; the miss is documented in framework §5.9(c), not concealed.

### Low evidence / open items

11. **Repeatability check (2nd live run ≥24h later) has not been done.** `data/snapshots/` contains only the 8 Dec sample (×2) and the 9 Dec live snapshot; no second live run exists. The framework's Build-row deliverable for this is unmet, but it is a repeatability check, not a submission blocker.
12. **Collector `round(age_hours, 3)` footgun is still open (QA finding L1, follow-up).** The page now assigns cohorts from the snapshot's own created-at windows so page == file, but two pools aged 59m59s are reported in 1–6h rather than 0–1h under exact-age half-open boundaries. QA judged the resolution defensible; the collector fix is still pending before any next live collect.
13. **Clone→serve <5 min is verified, not assumed.** QA timed the literal README commands from a fresh clone (≈ 5 s total). The framework's "UNTESTED" flag on this is now stale.

## Contradictions

- **C1 — VIDEO_SCRIPT.md + video-storyboard.md (sample branch) vs shipped video (live branch): UNRESOLVED in docs, resolved in product.** The script and storyboard are written for the SAMPLE snapshot only: Scenario C ("We could not measure a curve"), 18/30 = 60.0%, pools 72–111s old, "If full live data arrives, RE-RECORD". The shipped `demo-video.mp4` (commit `c9b63c8`, 2:35) and `video-work/NARRATION_LIVE.md` are the live branch: Scenario B1, 58.0%, 489 pools. The live video exists and its numbers check out, but neither script file carries a header noting it is superseded. A judge reading VIDEO_SCRIPT.md against the video will see a mismatch.
- **C2 — Framework §9 video plan is also sample-branch: UNRESOLVED in doc.** §9's beat timings and "sample-data branch only until live data lands; if full data arrives, re-record" were never amended to record that the live re-record happened. Same family as C1; the product is correct, the spec text is stale.
- **C3 — Live hero subtitle still says "starting from one age slice": UNRESOLVED, minor.** Visible in video frame `f6.jpg`: "Hour Zero: what happens in the first hour after launch — measured honestly, starting from one age slice." The live page measures 5 cohorts, not one age slice. Sample-era copy surviving in the live hero.
- **C4 — README curve rule omits the Gate 0 condition: UNRESOLVED, minor, no visible effect.** README "What it shows" says a curve is drawn when ≥3/5 cohorts each have n≥30; framework §9 requires ≥3/5 n≥30 AND Gate 0 passes (0–1h/1–6h both measurable). In the live snapshot Gate 0 passes, so the rendered curve is correct either way; the README's rule is looser than the frozen spec.
- **C5 — Framework header ("Pre-Build gate document… PASS requires…") vs §13 freeze on a FIX verdict: RESOLVED by explicit decision, recorded honestly.** The document never achieved a critic PASS; the team froze it anyway on 10 Dec 2026 and §13 states this plainly ("No verdict is invented here: the critic's last rendered verdict was FIX on D-1–D-4"). Not a product defect, but the submission proceeds on a FIX-verdict framework frozen by decision — worth knowing, not worth reopening.
- **C6 — Cohort assignment: snapshot windows vs §5.1 exact-age boundaries: PARTIALLY RESOLVED.** QA L1: the page trusts the collector's fetch windows (page == file, what an auditor checks) while §5.1 specifies exact-age half-open boundaries; 2 pools aged 59m59s sit in 1–6h. QA judged it defensible; the collector rounding that caused it is unfixed (see finding 12).
- **C7 — Storyboard "Known site gap" (no SAMPLE badge in methodology/provenance) vs QA final (compact ● LIVE badges ×3 now present): RESOLVED in build, stale in doc.** The storyboard's 2-second hero-badge-hold workaround for beats 4–5 is obsolete for the live build; the storyboard was not updated.
- **C8 — Framework §5.9(c) says a re-fetch "should top [7–30d] to 100": UNRESOLVED, low impact.** No re-fetch has happened; the cohort remains n=89. It clears the n≥30 gate, so nothing in the headline depends on it.
- **C9 — Deployed demo verified only via curl + headless Chromium: OPEN verification gap, low.** QA could not reach github.io from its Chromium (egress proxy); deploy match was verified byte-identical via curl. A real-browser spot-check of the deployed demo has not been done by anyone in the sources reviewed.

## Recommendations

1. **Submit before 15 Dec 2026 23:59 UTC (16 Dec 06:59 WIB).** Nothing in this synthesis blocks submission. ~6 days remain as of 10 Dec 04:40 WIB. No submission to Superteam Earn has been made yet (QA held per user instruction); a submission receipt does not exist in the reviewed sources.
2. **Add a supersession header to VIDEO_SCRIPT.md and discussion/video-storyboard.md** pointing to `video-work/NARRATION_LIVE.md` and `demo-video.mp4` as the canonical live-branch video (doc-only; do NOT re-record). This closes C1/C2, the largest remaining doc-vs-product mismatch a judge could notice.
3. **Fix the live hero subtitle ("starting from one age slice")** — one-line frontend change, redeploy, re-verify a frame — only if it can be done and re-verified before the 14 Dec freeze; weigh it against re-render cost if the video was cut from that hero. Closes C3.
4. **Fix the collector's `round(age_hours, 3)` before any next live collect** (use unrounded age for cohort assignment). Do NOT re-collect the shipped snapshot — that would change shipped data. Closes the L1 latent footgun (C6).
5. **Optional, not required: run the repeatability check** (second live run ≥24h after 9 Dec) to top the 7–30d cohort to 100 and confirm stability. Only if key access and time allow; the submission does not depend on it.
6. **Real-browser spot-check of the deployed demo** (https://xkreyss-arch.github.io/hour-zero-solana/) by the user — closes C9, the last QA gap.
7. **One-line README fix:** add the Gate 0 clause to the decay-curve sentence ("…and Gate 0 passes, i.e. 0–1h/1–6h both measurable"). Closes C4.
8. **Do not touch `discussion/framework-discussion.md`.** It is FROZEN by team decision (10 Dec 2026); C2/C5 are recorded here instead.

## Limitations

- **No parallel skill-review reports existed to synthesize.** `~/workspace/long-tail-hackathon/skill-reviews/` did not exist when this synthesis ran (created by this task); no skill-review report was present. This synthesis is therefore built from the named sources only, not from the parallel reviews.
- **No live CoinGecko fetch was re-run** (no key used, printed, or stored); data verification is recomputation from the shipped snapshot + preserved raw responses, not a fresh fetch.
- **Video verified by narration file + duration + one frame only.** The full 2:35 video was not watched end-to-end; on-screen numbers in beats beyond the hero frame were checked against `NARRATION_LIVE.md` and the QA-verified site render, not against the video frames themselves.
- **Competitor and market claims were not re-verified independently.** AfterLaunch/MemeFees/Bitquery figures are taken as verified by the B5 evidence file (`discussion/b5-evidence.md`) as cited in the framework; the evidence file itself was not re-read line-by-line in this pass.
- **QA findings are taken from the QA report, not re-executed.** B1–B6 were not re-run; the QA report's own evidence (screenshots, timings, commit hashes) is quoted.
- **Framework R1–R7/D1–D11 application was spot-verified, not exhaustively re-audited.** The four D-1–D-4 fixes and the §5.5 table values were checked as read; the full critic defect trail was not recomputed.

## Methodology

Sources read in full: `discussion/framework-discussion.md` (389 lines, FROZEN), `discussion/video-storyboard.md`, `VIDEO_SCRIPT.md`, `README.md`, `data/latest.json` (489 pools), `qa/qa-report-final-2026-12-10.md`. Additional checks performed by this synthesizer: independent recomputation of all five cohort Active-Alive counts, legacy/strict counts, $100/$500 sensitivities, reserve tiers, and Wilson 95% CIs directly from the 489 pool rows; verification that `site/data/latest.json` is byte-identical to `data/latest.json`; `ffprobe` duration of `demo-video.mp4` (155.211 s); visual read of video frame `f6.jpg`; `git log`/`git status` (framework doc, QA reports, and video-work are untracked in the repo; the video is committed as `c9b63c8`). Evidence graded High (multiple independent sources agree / directly recomputed), Medium (single credible source, indirectly supported), Low (anecdotal / single unverified source / speculative).

## Sources

- `discussion/framework-discussion.md` — frozen canonical spec (positioning, personas, methodology, critic verdicts, team decisions §13)
- `discussion/video-storyboard.md` — sample-branch shot plan + freshness gate (stale vs live video; see C1/C7)
- `VIDEO_SCRIPT.md` — sample-branch narration script (stale vs live video; see C1)
- `video-work/NARRATION_LIVE.md` — live-branch narration actually used in `demo-video.mp4` (not in the task's source list; consulted to resolve the video contradiction)
- `README.md` — runnability, live-snapshot summary, CoinGecko/Solana usage
- `data/latest.json` — live snapshot 2026-12-09T01:19:59Z, 489 pools (independently recomputed)
- `data/raw/20261209T011959Z.json` — preserved raw megafilter responses
- `qa/qa-report-final-2026-12-10.md` — final QA, B1–B6 all PASS, HEAD `b185f3f`
- `demo-video.mp4` — 155.2 s live demo video (commit `c9b63c8`)
- `site/app.js` — cohort-window assignment (L1 fix, verified present at line 26–27, 281)
- `~/workspace/long-tail-hackathon/skill-reviews/` — did not exist at synthesis time; no parallel skill-review reports were available
