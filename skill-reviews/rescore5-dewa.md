# Hour Zero — Strict Re-Score 5, Kritik Level Dewa (overall gate)

12 Dec 2026 ~10:42 UTC. Evaluation only — nothing in the package changed
(this file is untracked). Method: read `rescore4-dewa.md` (8.7 FIX) +
`fix5-report.md`, then judged the current package myself: `git ls-files`
breakdown + tracked size, all five verify scripts re-run
(`verify_fix136/2/3/4/5.py` → `RESULT: ALL OK` ×5), desktop + mobile360
hero screenshots and `site/chart-forest.png` read visually, README/site/
share grep for pumpswap qualification and YouTube/Loom URLs, CSV line
counts, venue-split JSON keys inspected.

## Verdict: FIX — 8.8/10 (was 8.7 FIX)

A real but small gain, no inflation. Fix5's best item is scientific, not
cosmetic: the pumpswap mechanism disclosure retracts an overclaim before a
judge finds it ("minority venues cliff" → pumpswap-driven reserve collapse,
ex-pumpswap −5.88pp, destination unascertained). The mobile forest plot now
finishes above the fold at 360px (verified in my screenshot read: funnel +
full forest + caption visible), and the share pack is real product. It
still cannot PASS: (1) the longitudinal story is still 1 hour long —
+24h/followup2/+72h are scheduled rows, not evidence; (2) tracked sprawl
**regressed** this round (below), so the rescore4 condition "provably gone"
is further away, not closer; (3) YouTube/submit user gates still open
(grep: no youtube/loom URL in README or site).

| Criterion (Long Tail Analytics/Data & Media) | Score | Why |
|---|---:|---|
| Usefulness | 8.3 (was 8.1) | Share pack landed: 3 chart PNGs with qualifier/URL footers (forest PNG read by me — honest caption travels with the image), embed snippet + copy button, 7-post X thread draft (venue-qualified, pumpswap included, stale-number warning). Interactive age-grid points (focusable, aria-live readout from shipped rows). 9 CSVs, 5,494 lines counted by me. Still a frozen read-only report; no reader-triggerable refresh; copy-button success path unverified in a real browser (headless clipboard denial, fallback verified — disclosed). |
| CoinGecko data at work | 9.3 (was 9.2) | No new collection, but the interpretation got more honest and more interesting: non-pump ex-pumpswap 16→11/85 = −5.88pp vs pumpswap 48→19/77, median reserve $11,297→$0.01, 29/37 down-transitions are pumpswap, 0/77 graduation-flagged, named a birth-address reserve collapse with active-anywhere unknown. Meta/OG/README/thread corrected (grep-verified). Docked: hero stat card still reads "pump.fun flat, non-pump −21pp" with no pumpswap qualifier in the single most-visible slot, and og/twitter image alt text is likewise unqualified — the correction did not reach every surface. Both windows still one morning; pooled CI within-window only. |
| Execution / README runnability | 8.6 (was 8.6) | Gains: `verify_fix5.py` + `export_csvs.py` (future panels auto-detected), scheduled-runs playbook with exact commands, freeze rules, pre-written outcome wordings — this genuinely de-risks 13–15 Dec. Offsets: tracked files **137 → 151**, `skill-reviews/` **27 → 34**, README **2,474 → 2,669 words**. Net flat; the playbook buys risk reduction, not score. |
| Solana integration | 7.5 (was 7.3) | Pumpswap reserve-collapse mechanism is the most Solana-specific finding yet (venue-dependent destination ascertainment, graduation flags checked and absent). Still venue-label attribution, no RPC/on-chain verification, destination activity unknown exactly where the drop is. |
| Design / demo | 8.8 (was 8.6) | Page 7,299→6,641px @1280, forest card fully above fold @360 (my screenshot), story tables 1.00–1.13× scroll width, decay axis 0–80%, age-grid observed-range band. Video unchanged since v7 (badge overlap at 80s, screenshot-slideshow form, GitHub-release-hosted, no YouTube/Loom URL) — the demo gate remains the single point that could score zero, and it is user-only. |

## Sprawl defect: regressed, not gone

Measured by me: **151 tracked files** (rescore4: 137), tracked tree 39MB,
`.git` 52MB. Production history = `skill-reviews/` 34 + `video-work/` 19 +
`screenshots/` 11 + `qa/` 2 + `discussion/` 1 + `share/` 1 = **68/151
(45%)**, up from 43%. Every fix/rescore round adds reports faster than
anything is archived — this round alone netted +14 tracked files. The
README Files map still mitigates (evidence labelled as evidence), and a
judge reading the map will not be lost. But the trend line is now the
defect: the process that improves the package also fattens it. If PASS is
ever claimed, the explicit call rescore4 asked for (accept evidence reports
as provenance, or archive off main) must be made — silently drifting from
137 to 151 is neither.

## Remaining defects (evidence)

1. **Longitudinal story is still 1 hour long.** +24h (13 Dec 06:29:41 /
   08:36:00 UTC), followup2 (~14 Dec), +72h (15 Dec, W2 ~15.4h before the
   23:59 UTC deadline) remain scheduled rows with no figures. Whether
   pump.fun flatness and the pumpswap collapse persist at +24h/+72h is
   still the untested prediction that matters most.
2. **Hero qualifier gap (new, small, cheap):** stat card + og/twitter image
   alt say "non-pump −21pp" unqualified while meta/README/thread say
   pumpswap-driven. One-line fix each; do it with the +24h integration,
   not as its own round.
3. **Sprawl regression** as above; README regrowth to 2,669 words.
4. **Video frozen by TTS quota (~4 ElevenLabs credits).** Playbook's
   freeze decision (v7 ships, or text-card patch only) is the right call
   and removes a 15-Dec decision — but it also caps the demo: v7 numbers
   will be stale if +72h moves the story, with site/README carrying the
   update. Badge overlap + slideshow form + no YouTube URL unchanged.
5. **Birth-slice ceiling unchanged** for cross-sections (snapshot-level
   t-interval [−13.2,+21.2] does not exclude a 20pp cliff — disclosed in
   hero and now in the shareable forest PNG). Newborn windows escape it
   for Δ1h on one morning only.
6. **Static vs live** remains the competitive cap; fix5 correctly did not
   manufacture liveness. Appendix tables still pan on phones (by design,
   collapsed).

## What the scheduled runs + user gates add

| Item | When | Buys |
|---|---|---:|
| +24h both windows + venue split + integrate/redeploy (+ hero qualifier fix) | 13 Dec 06:29/08:36 UTC | **+0.1** — first decay point on the same 1,000; tests pump.fun flatness and pumpswap persistence over a day |
| Followup2 (original 489) + integrate | ~14 Dec | **+0.1** — second longitudinal point on the hero cohort |
| +72h both windows + integrate (video stays v7 per freeze) | 15 Dec 06:29/08:36 UTC | **+0.1** — completes the paired curve; playbook + submit-freeze (18:00 UTC byte-check cutoff) make this mechanical, which is worth more than the +0.1 in risk terms |
| YouTube (unlisted) upload of v7 now as placeholder | User-only, before 15 Dec | Removes zero-risk on the demo gate; **+0** quality |
| Post X thread (after final numbers) | User-only | Distribution, **+0 to +0.05**; posting before +72h risks stale figures the draft itself warns against |
| Submit from user's Chrome | User-only, after +72h integration | The gate itself; submitting early forfeits ~+0.3 already designed and paid for |

All landed + uploaded: strict **9.0–9.1** plausible (base 8.8 + 0.3,
capped by static form, frozen video, and sprawl). PASS becomes arguable
only then — and only with the explicit sprawl call. The playbook is the
round's quiet win: it converts three future scrambles into checklists.
Do not spend the +72h day on repo surgery or a first upload.

## Bottom line

FIX, 8.8/10. Round 5 did cheap things well: it corrected its own headline
before a judge could, put the forest plot above the mobile fold, shipped a
share pack whose captions carry their caveats, and wrote the playbook that
de-risks the remaining schedule. It also grew the repo it was supposed to
shrink (137→151 tracked, 45% production history) and left the hero stat
card one qualifier short. What remains is time (three scheduled
collections), the user's upload/post/submit gates, and one explicit
decision about evidence-file sprawl. Hold the submit until +72h lands.
