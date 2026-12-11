# Hour Zero — Pre-Submit Evaluation, 12 Dec 2026

Panel: 5 strict critics, each judging one slice against Long Tail Analytics/Data & Media
criteria. Evaluation only — nothing changed, nothing submitted. Deadline 15 Dec 2026 23:59 UTC.

## Overall verdict: FIX — do not submit as-is

**All five critics returned FIX. None PASS, none REJECT.** The package is real, runnable,
and unusually honest — and not yet competitive for paid places. The user's suspicion is
correct: prior "PASS" verdicts (viz-critic-phase2 PASS 9/9, QA 151 checks) were feature
checklists, not quality gates. Features were added; almost nothing was edited down, and
several known defects from earlier reviews are still live.

| Critic | Verdict | Score | One-line reason |
|---|---|---:|---|
| Kritik level dewa (overall) | FIX | 6.8/10 | Hero/chart/README sell five age ranges; methodology admits five birth-minute slices |
| Viz/design | FIX | 6.0/10 | Competent desktop, mobile chart hides the 0% climax off-screen |
| Methodology/data | FIX | 5/10 | Integrity 9, data strength 3 — 30 of 500,000 API calls used |
| Competitive | FIX | 5.5/10 | Outgunned by live, longitudinal, larger-n rivals in the same idea |
| Video/demo | FIX | 5/10 | No captions, −24 LUFS quiet, GitHub .mp4 vs required YouTube/Loom/X |

## Honest placement odds (estimates, not measurements)

- **Top 3 (paid USDC $3,000/$2,000/$1,250): ~5–10%.** At least three visible rivals
  (MemeSonar, AfterLaunch, Launchpad Survival Atlas) beat Hour Zero on data volume,
  liveness, and headline shareability simultaneously.
- **4th–5th (API package only): ~15–25%.** Plausible if a judge weights accuracy over
  spectacle; not probable.
- **Unplaced: ~65–80%.** Most likely outcome as-is. Plausibly top 10–20% of the track.

With the top fixes below landed and verified, methodology critic estimates 6.5–7/10 with
a genuine top-3 argument. Without them: submit anyway before deadline (a rigorous entry
that places only if the field is weak beats no entry), but expect honesty praised, data
outgunned.

## Where belief stops (convergent findings)

1. **Five birth minutes sold as five age ranges.** All five cohorts are thin slices
   (0.7–3.3 min) at the young edge of their bins; 0–1h is pools aged ~1–4 minutes
   (median ~2 min). Headline is minute-2 vs minute-62 pools. Disclosure exists deep in
   methodology — after hero, chart, stat cards, README table, and video have sold
   whole-bin coverage. (Dewa #1, methodology #1, competitive #3)
2. **The 49pp artifact is merchandised.** Stat card + chart level lines promote the
   7–30d step the text itself disowns (0/89 = last-24h inactivity of one slice;
   55/89 still hold ≥$1,000). (Dewa #2, methodology #2)
3. **Underpowered null as headline.** Δ12pp, CIs overlap, detection bar 20pp — cannot
   distinguish "no cliff" from "a 12pp cliff." Non-monotonic +23pp rise proves
   birth-minute noise dominates. (Methodology #2–3, competitive #1)
4. **Frozen, ageing, labelled LIVE.** Snapshot 9 Dec; "LIVE" in 19 text nodes; judges
   see ~2-week-old data. Rivals refresh every 10 min / hourly / daily. Track prompt
   literally says "live dashboard." (Viz #4, competitive #2, dewa #5)
5. **Self-contradictions still live.** AfterLaunch card presupposes "where does the
   curve collapse" (site/index.html:308-311); SPEC.md:19-20 still claims first hour
   is the cliff; README curve rule omits Gate 0; repo description contradicts null
   headline. Prior FIX items claimed closed, verified NOT closed. (Dewa spot-checks
   6–8, competitive #5)
6. **Mobile chart truncates the story.** min-width 620px in 328px container; 1–7d and
   0.0% 7–30d off-screen, no scroll affordance. (Viz #1, blocking)
7. **Video delivery risk.** No captions (script falsely claims "Captioned in-video"),
   −24.24 LUFS (~10 dB quiet), blank left half at 2:10, "BEAT N" production labels,
   no end card/URL, GitHub .mp4 instead of required YouTube/Loom/X. (Video critic)
8. **Thin differentiators.** Venue board = one rankable venue (pump.fun 414/489);
   Solana integration = network filter + Solscan links, no RPC; no share/embed
   artefact in a Data & Media track. (All critics)

What is genuinely strong, do not touch: arithmetic recomputes exactly (~370 values),
Wilson CIs + suppression gates, raw data preserved, provenance, runnability
(clone→serve ~42s), CoinGecko megafilter genuinely core, refusal to call 0/89 a
survival rate.

## Ranked fix list

### (a) Fixable before deadline by the team alone

1. **Longitudinal re-check of the same 489 pools** (~13–14 Dec, 4–5 day horizon,
   ~489 API calls; probe per-pool endpoint first). Additive panel, Snapshot 1
   untouched. Only fix that changes the kind of claim: real survival statement with
   real denominator. Est. +1.5–2 methodology points. Fallback: stratified
   multi-slice second snapshot (~120 calls, +1–1.5).
2. **Relabel cohorts by actually-sampled age everywhere** (≈2min/≈1h/≈6h/≈24h/≈7d),
   demote 49pp stat card, one hero disclosure line. Hours of copy work; converts
   worst flaw into most defensible framing. Bundle: AfterLaunch card wording,
   SPEC.md superseded header, README Gate 0, repo description.
3. **Replication snapshot near deadline** (30 calls) — report Δ1h per snapshot and
   pooled; pre-register either outcome. Attacks staleness + n + null credibility.
   (Competitive critic's #1; complements #1, do both if time — total <1,000 calls
   of 500,000 allowance.)
4. **Real mobile chart variant** (fits 390px, alive line + one CI band + direct
   labels) and simplify desktop chart (drop tier lines, %-of-peak levels, triple
   CI encoding). Move chart into first viewport; LIVE → one quiet snapshot stamp.
5. **Video re-export**: burned-in captions, normalize to −14 LUFS, fix 2:10 blank
   half, drop "BEAT N", 3s end card with URL, finding in first 10 seconds.
   (Upload itself is (b).)
6. Cheap wins: sensitivity/pump.fun-only panels from existing data (0 calls);
   venue appendix → one sentence + collapsed detail; grey label contrast fix.

Do NOT replace the shipped snapshot (invalidates video/README/370 verified values,
negative expected value). Additive only.

### (b) Needs the user

1. **Upload video to YouTube (unlisted) / Loom / X** — listing requirement; needs
   user's account. Without this the video may score 0.
2. **Submit from user's own Chrome/device** — Cloudflare Turnstile blocks both
   cloud browsers (verified 10 + 12 Dec). Login on user's device does not sign in
   the cloud browser.
3. Decision: approve fix round (a) scope — especially #1/#3 data additions, which
   change numbers shown beside Snapshot 1 (additive, labelled, pre-registered).

## Bottom line

Not "sempurna," not yet layak submit as-is while ~3.7 days remain. The standard the
user called jelek is, on inspection, a checklist standard: gates verified presence,
not quality. Fixes 1–5 are all team-executable before 15 Dec 23:59 UTC; the two
user-only items (YouTube upload, submit from own device) remain the hard path to
entry regardless.
