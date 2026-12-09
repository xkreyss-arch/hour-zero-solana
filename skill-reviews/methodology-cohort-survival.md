# Methodology review — cohort definitions, retention framing, survival-curve methodology, censoring honesty

- **Project:** Hour Zero (Long Tail Hackathon, Analytics track)
- **Reviewer role:** METHODOLOGY reviewer (cohort-analysis + survival-analysis skills)
- **Date:** 10 Dec 2026
- **Scope:** `site/index.html` (Methodology section + headings/hero copy that states method),
  `site/app.js` (cohort assignment, scenario selection, chart rendering, rendered methodology text),
  `discussion/framework-discussion.md` (FROZEN — findings only, no edits made)
- **Skills read in full:** `~/workspace/custom-skills/cohort-analysis/SKILL.md`,
  `examples.md`, `reference.md`; `~/workspace/custom-skills/survival-analysis/SKILL.md`,
  `examples.md`, `reference.md`
- **Data checked:** `data/latest.json` (`generated_at` 2026-12-09T01:19:59Z, source `coingecko`,
  489 deduped pools). All shares, Wilson 95% CIs, birth-slice spans and boundary-pool counts
  below were recomputed from the pool rows, not copied from the site or the framework doc.

## Verified numbers (recomputed from `data/latest.json`)

| Cohort (label) | n | Active-Alive | Wilson 95% CI | Actual pool ages at snapshot | Birth-slice width |
|---|---|---|---|---|---|
| 0–1h | 100 | 58/100 = 58.0% | 48.2–67.2% | 0.02–1.00 h | 59.0 min (spans the bin) |
| 1–6h | 100 | 46/100 = 46.0% | 36.6–55.7% | 1.00–1.06 h | 3.3 min |
| 6–24h | 100 | 69/100 = 69.0% | 59.4–77.2% | 6.00–6.01 h | 0.7 min |
| 1–7d | 100 | 49/100 = 49.0% | 39.4–58.7% | 24.00–24.05 h | 2.7 min |
| 7–30d | 89 | 0/89 = 0.0% | 0–4.1% | 168.00–168.04 h | 2.6 min |

Consequences that follow from these numbers and are used in the findings:

- Δ1h = 58.0 − 46.0 = **12pp**, CIs [48.2, 67.2] vs [36.6, 55.7] **overlap** → no first-hour
  cliff under the §7 bar B(100) = 20pp. Confirmed.
- The 1–6h → 6–24h **rise is +23pp with disjoint CIs** ([36.6, 55.7] vs [59.4, 77.2]) — a
  statistically significant rise, not noise.
- Overall drop 58.0% → 0.0% with disjoint CIs ([48.2, 67.2] vs [0, 4.1]) → B1 fires via the
  overall-drop branch. Confirmed.
- Largest adjacent step is 49pp (1–7d → 7–30d). Confirmed.
- Exact-age bucketing (age = snapshot − `pool_created_at`) gives **58.8% / 44.9%**
  (n = 102 / 98), not the reported 58.0% / 46.0% — because 2 pools created 2026-12-09T00:20:00Z
  (age 59m59s at snapshot, both alive) are counted in 1–6h by the file-window rule. See F3.
- Chart x-positions in `app.js` are bin geometric means (0.5 / 2.449 / 12 / 63.5 / 347.8 h);
  actual pool ages cluster at ~0.5 / ~1.03 / ~6.01 / ~24.02 / ~168.02 h. See F2.
- The word **"censor" appears nowhere** in `site/index.html`, `site/app.js`, or
  `discussion/framework-discussion.md` (verified by grep).

## Verdict summary

- **Findings: 12** (1 critical, 3 high, 4 medium, 4 low/medium-low).
- **Most serious: F1** — four of the five cohorts are 0.7–3.3-minute birth slices at the
  youngest edge of their bins; only the 7–30d slice is disclosed, and the cohort labels plus
  the chart's x-positions imply whole-bin coverage that does not exist.
- **B1 headline: SURVIVES unchanged as a numerical conclusion** (12pp, CIs overlapping;
  overall 58% → 0% with disjoint CIs; largest step 49pp into 7–30d). It survives **only**
  with the qualifications the code already renders in `app.js` (non-monotone rise stated,
  7–30d step qualified as one birth slice, not a survival rate) **plus** the F1 disclosure
  extended to all cohorts. The frozen framework doc's B1 template (§7, line 202) does **not**
  survive as written — see F7.
- **What is already correct and should not be changed:** the suppression rules (n ≥ 30 / n ≥ 10,
  "not measured" never 0%); the "What this data cannot prove" list (`index.html` lines 344–362);
  the "we do not follow the same tokens over time" sentence; the AfterLaunch concession box;
  the `app.js` B1 rendered text (honest about non-monotonicity and the 7–30d slice); the
  denominator stated as "pools CoinGecko still indexes"; the half-open-boundary statement of
  intent. The problems below are gaps and contradictions around those correct parts, not a
  failure of the whole methodology.

---

## F1 — CRITICAL — Only the 7–30d birth slice is disclosed; the other three wide-bin cohorts are the same kind of slice

**File + line:** `site/index.html` lines 359–362 ("Small, newest-first samples" bullet) and
lines 246–259 (methodology blockquote); `discussion/framework-discussion.md` §5.9(a), line 165.

**Exact current text (site):**

> `site/index.html:359-362` — "Small, newest-first samples. At most 100 pools per cohort are stored
> (this snapshot: 100 pools in each of the 0–1h, 1–6h, 6–24h and 1–7d cohorts, 89 in 7–30d —
> 489 pools total), taken from the newest pages. A cohort's rate is an estimate from that slice,
> with wide uncertainty when n is small."

> `site/index.html:248-250` — "Pools are grouped by age at snapshot time into 0–1h, 1–6h, 6–24h,
> 1–7d and 7–30d cohorts; within each cohort we take the newest pools (up to 100 per cohort in
> live mode; 89 in the 7–30d cohort of the 9 Dec snapshot)."

**Exact current text (framework doc, the only slice disclosure anywhere):**

> `discussion/framework-discussion.md:165` — "(a) True age range: all 89 pools are just over 7 days
> old (created 2026-12-02T01:17:21Z–01:19:56Z, a 2.6-minute span), not a spread across 7–30 days;
> no pools aged 2–6d or 8–30d were fetched, so survival at those ages is not computable from this
> snapshot. The cohort is labelled 7–30d only because that is the bin its pools fall in, not
> because it samples the bin."

**Problem.** The 7–30d slice is the *least* exceptional case, not the exception. Recomputed from
`data/latest.json`, the newest-first fetch (`sort=pool_created_at_desc`, cap 100) takes the
youngest minutes of every wide bin, so four of the five cohorts are thin slices at the bin
minimum — only 0–1h genuinely spans its bin:

- 1–6h: ages 1.00–1.06 h (3.3-min slice). Nothing aged 1.1–6 h was measured.
- 6–24h: ages 6.00–6.01 h (0.7-min slice). Nothing aged 6.1–24 h was measured.
- 1–7d: ages 24.00–24.05 h (2.7-min slice). Nothing aged 1.1–7 d was measured.
- 7–30d: ages 168.00–168.04 h (2.6-min slice). Nothing aged 7.1–30 d was measured.

Per the cohort-analysis skill, cohort boundaries must be aligned and the readout must state
what each cohort actually contains; a bin label that implies 5 hours / 18 hours / 6 days /
23 days of coverage when the data cover 3 minutes is a cohort-definition failure, not a
footnote. The site's "taken from the newest pages" and "this is a snapshot slice" never say
*how thin* the slice is, and never say *where in the bin* it sits. The framework doc's §5.9(a)
states the fact for 7–30d only, so a reader (and the chart) treats 1–6h, 6–24h and 1–7d as
bin-representative. This also means the age-vs-calendar confounding the doc admits (§5.7) is
far stronger than stated: each point is effectively one birth *minute*, so the 23pp rise
(46% → 69%) and the 49pp drop (49% → 0%) could both be birth-minute effects as much as age
effects. The B1 headline's "largest step" language inherits this: the step is between two
birth minutes ~6 days apart, not between two age ranges.

**Exact replacement text (site, `index.html:359-362` bullet):**

> "Small, newest-first samples — and thin birth slices, not whole bins. At most 100 pools per
> cohort are stored (this snapshot: 100 pools in each of the 0–1h, 1–6h, 6–24h and 1–7d cohorts,
> 89 in 7–30d — 489 pools total), taken newest-first from the newest pages. Because the fetch
> takes the newest pools in each window, each wide-bin cohort is only the youngest minutes of
> its bin: 1–6h pools are all 1.00–1.06 h old, 6–24h pools all 6.00–6.01 h old, 1–7d pools all
> 24.00–24.05 h old, and 7–30d pools all 168.00–168.04 h old (2.6-minute span). Only the 0–1h
> cohort spans its bin (0.02–1.00 h). A cohort's rate is an estimate from that birth slice, not
> from the whole labelled age range, and age effects are confounded with which birth minute the
> slice fell on."

**Exact replacement text (site, methodology blockquote, `index.html:248-250`):**

> "Pools are grouped by age at snapshot time into 0–1h, 1–6h, 6–24h, 1–7d and 7–30d cohorts;
> within each cohort we take the newest pools (up to 100 per cohort in live mode; 89 in the
> 7–30d cohort of the 9 Dec snapshot). Newest-first means each wide-bin cohort is only the
> youngest minutes of its bin — 1–6h is really ~1.0 h old, 6–24h ~6.0 h, 1–7d ~24.0 h and
> 7–30d ~168.0 h — not a spread across the labelled range."

**Exact replacement text (framework doc §5.9, after line 165, for the next unfreeze — the doc is
frozen, so this is a recorded amendment, not an edit):**

> "(a2) The same holds for the other wide bins, and was not stated when §5.9 was written:
> the 1–6h cohort is 100 pools aged 1.00–1.06 h, the 6–24h cohort 100 pools aged 6.00–6.01 h,
> and the 1–7d cohort 100 pools aged 24.00–24.05 h. Only 0–1h spans its bin (0.02–1.00 h).
> Every cohort label in this document and on the site is a bin label, not a description of the
> ages actually sampled."

---

## F2 — HIGH — Chart plots points at bin geometric means; the pools sit 2–2.6× younger

**File + line:** `site/app.js` lines 53–57 (`COHORTS` `rep` values); `discussion/framework-discussion.md`
§9, line 234 (chart spec).

**Exact current text:**

> `site/app.js:53-57` —
> `{ id: "0-1h", label: "0–1h", min: 0, max: 1, rep: 0.5 },`
> `{ id: "1-6h", label: "1–6h", min: 1, max: 6, rep: 2.449 },`
> `{ id: "6-24h", label: "6–24h", min: 6, max: 24, rep: 12 },`
> `{ id: "24-168h", label: "1–7d", min: 24, max: 168, rep: 63.5 },`
> `{ id: "168-720h", label: "7–30d", min: 168, max: 720, rep: 347.8 }`

**Problem.** The `rep` values are geometric means of the bin edges, i.e. where a pool *would* sit
if the bin were uniformly sampled on a log scale. It is not (F1). Actual pool ages cluster at
~0.5 / ~1.03 / ~6.01 / ~24.02 / ~168.02 h, so four of five points are plotted 2–2.6× too far
right on the log x-axis (2.449 vs ~1.03; 12 vs ~6.01; 63.5 vs ~24.02; 347.8 vs ~168.02). The
visual effect is to stretch the curve rightward, making the decline look spread over a longer
timescale than measured — the 0% point is drawn at ~348 h (~14.5 days) when the pools are
~168 h (7.0 days) old. The x-axis tick labels (1h, 6h, 24h, 7d, 30d) are bin edges, so a reader
cannot tell from the chart that the points sit at the left edge of each bin. Per the
cohort-analysis skill's visualisation conventions, the x-axis must be the periods actually
observed; plotting at unobserved representative ages is inventing positions.

**Exact replacement text (code, `site/app.js:53-57` — replace the `rep` values with the
snapshot's measured median ages, computed from the pool rows, not hard-coded):**

> Replace the static `rep` fields with a per-cohort median age computed in `buildModel`
> (median of `ageHoursOf(p, data.generated_at)` over the cohort's deduped pools), and use
> that median as the point's x-position. If a static fallback is kept for the no-data case,
> it must be the bin *minimum* (1 / 6 / 24 / 168), never the geometric mean, with this comment:
> `// rep = measured median pool age in this cohort (h). Never the bin midpoint: newest-first
> fetching means the pools sit at the bin minimum (see F1).`

**Exact replacement text (chart note, `site/index.html:115-118` section-intro — append one
sentence):**

> "Points are plotted at each cohort's measured median pool age (≈0.5 h, ≈1.0 h, ≈6.0 h,
> ≈24.0 h, ≈168.0 h in this snapshot), not at the middle of the labelled age range — the
> wide-bin cohorts are thin birth slices at the young edge of their bins (see Methodology)."

---

## F3 — HIGH — Stated cohort rule (exact-age half-open buckets) contradicts implemented rule (file-window membership); 2 boundary pools move the headline

**File + line:** `site/index.html` lines 290–291 (Definitions); `site/app.js` lines 27–33 (header
comment) and lines 305–323 (`cohortIdOf`); `discussion/framework-discussion.md` §5.1, line 110.

**Exact current text:**

> `site/index.html:290-291` — "Cohorts by pool age at snapshot time: 0–1h, 1–6h, 6–24h, 1–7d,
> 7–30d (age from `pool_created_at`; boundaries half-open [min, max))."

> `discussion/framework-discussion.md:110` — "Age = snapshot_time − pool_created_at, re-bucketed
> client-side from `pool_created_at`; cohort boundaries half-open [min, max): 0–1h, 1–6h,
> 6–24h, 24–168h, 168–720h."

> `site/app.js:27-33` — "Cohort assignment: a pool belongs to the cohort whose
> [min_pool_created_at, max_pool_created_at] window in the snapshot's cohorts[] array contains
> its pool_created_at. Those windows ARE the measurement (the collector's megafilter query
> windows); re-bucketing by exact age at generated_at would move 2 pools across the 1h boundary
> (created 2026-12-09T00:20:00Z, age 59m59s at generated_at, both alive) and report 58.8%/44.9%
> instead of the snapshot's own 58.0%/46.0%."

**Problem.** Three contradictions in one place:

1. The site and the framework doc state exact-age, half-open bucketing. The code does
   closed-interval window membership (`pool_created_at >= win.min && <= win.max`) against the
   file's `cohorts[]` windows, with exact-age bucketing only as a fallback. The two rules
   disagree, and the disagreement is material: the 2 pools at 00:20:00Z (age 59m59s, both
   alive) belong to 0–1h under the stated rule and to 1–6h under the implemented rule, moving
   the headline from 58.8%/44.9% to 58.0%/46.0% and Δ1h from 13.9pp to 12.0pp. (Neither
   changes the B1 verdict — 13.9pp is still < B(100) = 20pp and the CIs still overlap — but
   the methodology text describes a computation the page does not perform.)
2. The `app.js` header comment's justification is false: the file's `cohorts[]`
   `[min_pool_created_at, max_pool_created_at]` values are the **observed min/max of the kept
   pools** (e.g. 1–6h: 00:16:22Z–00:20:00Z), not "the collector's megafilter query windows"
   (which were hour ranges such as 1–6 h before the snapshot). Using observed min/max as
   assignment windows is circular — a pool is assigned to a cohort iff it falls inside the
   span of the pools already in that cohort — and it silently inherits whatever boundary
   error the collector made (the 00:20:00Z pools are inside the 1–6h *query* window only if
   the query ran ~1 second late, which is itself undisclosed).
3. The stated rule is half-open `[min, max)`; the implemented rule is closed on both ends.

Per the cohort-analysis skill, "period boundaries aligned" is a validation check and the
denominator policy must be "stated and consistent". Here the stated boundary rule and the
enforced boundary rule are different rules.

**Exact replacement text (site, `index.html:290-291` — state the rule actually enforced):**

> "Cohorts by pool age at snapshot time: 0–1h, 1–6h, 6–24h, 1–7d, 7–30d. Assignment follows
> the snapshot file's own per-cohort `pool_created_at` windows (closed on both ends), which
> reproduce the collector's cohort counts exactly; a pool whose exact age at snapshot time
> would put it in a neighbouring bin stays in its file-window cohort. In this snapshot that
> moves 2 pools created 2026-12-09T00:20:00Z (age 59m59s, both alive) from 0–1h into 1–6h:
> exact-age bucketing would report 58.8% / 44.9% instead of 58.0% / 46.0%. The gap between
> the two rules is 1.9pp on Δ1h and does not change the B1 verdict."

**Exact replacement text (code comment, `site/app.js:27-33`):**

> "Cohort assignment: a pool belongs to the cohort whose [min_pool_created_at,
> max_pool_created_at] window in the snapshot's cohorts[] array contains its pool_created_at.
> Those windows are the OBSERVED min/max of the pools the collector kept in each cohort, not
> the megafilter query windows (the query windows were hour ranges; the observed windows are
> the 0.7–3.3-minute slices actually returned). Window membership is used — not exact-age
> re-bucketing — so the page reproduces the snapshot file's own cohort counts exactly.
> Re-bucketing by exact age at generated_at would move 2 pools across the 1h boundary
> (created 2026-12-09T00:20:00Z, age 59m59s at generated_at, both alive) and report
> 58.8%/44.9% instead of the snapshot's own 58.0%/46.0%. Pools outside every window fall back
> to exact-age bucketing."

**Exact replacement text (framework doc §5.1, line 110, for the next unfreeze):**

> "Age = snapshot_time − pool_created_at. Cohort assignment on the site follows the snapshot
> file's per-cohort `pool_created_at` windows (closed both ends), reproducing the collector's
> counts; exact-age re-bucketing is the fallback only, and the two rules differ for 2 pools
> at the 1h boundary in the 9 Dec snapshot (58.8%/44.9% exact-age vs 58.0%/46.0% as reported).
> Cohort boundaries are therefore the file windows, not half-open [min, max) age buckets."

---

## F4 — HIGH — No censoring concept anywhere; "survival" language is used for a quantity the survival skill says requires longitudinal data with censoring

**File + line:** `site/index.html` lines 6–7, 112, 164, 296–297, 347, 352, 355, 375;
`site/app.js` (no occurrence); `discussion/framework-discussion.md` §4, line 92, and §5.1,
line 109.

**Exact current text (representative instances):**

> `site/index.html:6` — `<title>Hour Zero — Is Solana Pool Survival Decided in the First Hour?</title>`
>
> `site/index.html:7` — "Hour Zero measures liquidity survival of Solana pools by age cohort,
> from CoinGecko API data."
>
> `site/index.html:112` — "The decay curve"
>
> `site/index.html:164` — "Share vs survival — benchmark & challengers"
>
> `site/index.html:296-297` — "Every '% alive' is an upper bound on true survival
> (survivorship bias)."
>
> `site/index.html:347` — "Reported survival is an upper bound: only pools CoinGecko still
> indexes appear in the denominator."

**Problem.** The survival-analysis skill defines survival as S(t) = P(T > t), estimated from a
duration table with an event indicator and a censoring rule (right censoring = still at risk
at end of observation). None of that exists here, and it *cannot* exist: no pool has an
observed event time (we never see when a pool stops being alive — only whether it is alive
at one instant), and no pool is right-censored in the skill's sense (an alive pool at snapshot
time is not "still at risk at end of observation" of a followed cohort; it is a point-in-time
state of an unfollowed pool). The site nevertheless calls the quantity "survival" in the
title, the meta description, a section heading, and two methodology bullets, and calls the
cross-sectional profile a "decay curve". A reader who knows survival analysis will read
"survival" + a connected curve + CIs as a Kaplan–Meier-style estimate; nothing on the page
says "no survival analysis was performed". The title-as-question is explicitly retained by
the framework doc (§7 note), so the title itself is acceptable — but the *unqualified*
uses ("measures liquidity survival", "Reported survival is an upper bound", "Share vs
survival") are not questions and are not qualified. The framework doc's banned-phrase list
(§7) bans "chance of surviving to day 7" and "how long tokens live" but not the bare noun
"survival", so the doc is technically compliant while the site still misleads on the exact
point the survival skill guards: S(t) language without event times or censoring.

**Exact replacement text (site, `index.html:7` meta description):**

> "Hour Zero measures the share of Solana pools still alive at each age in one snapshot, by
> age cohort, from CoinGecko API data. One snapshot, five age cohorts, every percentage with
> its sample size. This is a cross-sectional share, not a survival curve: no pool is followed
> over time and no survival analysis is performed."

**Exact replacement text (site, `index.html:164`):**

> "Share vs share alive — benchmark & challengers"

**Exact replacement text (site, `index.html:296-297` — see also F8 for the "upper bound" half):**

> "Denominator: pools CoinGecko still indexes in that age window. Every '% alive' is a
> cross-sectional share among indexed pools at one instant — it is not a survival probability
> S(t): no pool is followed over time, no event times are observed, and no censoring framework
> applies (see 'What this data cannot prove')."

**Exact replacement text (site, `index.html:347`):**

> "Survivorship bias. The reported share alive is an upper bound on the share alive among all
> pools ever created in that age window: only pools CoinGecko still indexes appear in the
> denominator, and delisted pools are disproportionately dead."

**Exact replacement text (new bullet to add to "What this data cannot prove",
`index.html` after line 348, i.e. after the "Cross-sectional" bullet):**

> "No survival analysis. No Kaplan–Meier curve, no median survival time, no hazard and no
> half-life is estimated here, because no pool has an observed time-to-event and no pool is
> right-censored: 'alive' is a state at snapshot time, not an event with a date. The curve
> above is a cross-sectional age profile — five different birth slices at one instant — not
> a survival function S(t)."

**Exact replacement text (framework doc §7 banned phrases, add one line — for the next
unfreeze):**

> Add to the banned list: bare "survival" / "survival rate" / "Reported survival" as nouns
> for the cross-sectional share (allowed only inside the retained headline *question* and
> inside the AfterLaunch contrast, where it refers to AfterLaunch's longitudinal estimates).
> Approved replacement everywhere else: "share alive at age X in this snapshot".

---

## F5 — MEDIUM-HIGH — "The curve shows when pools stop being alive" claims observed stopping times that were never observed

**File + line:** `site/index.html` lines 355–356.

**Exact current text:**

> "No causality. The curve shows *when* pools stop being alive, never *why*."

**Problem.** Nothing in the data shows *when* any pool stopped being alive. For every
not-alive pool we know only that it fails the bar at snapshot time; its stopping time is
unobserved and could be any time since creation (interval censoring at best, and not even
that — the interval's left end is unknown for pools whose reserve was never ≥ $1,000). The
sentence also appears in the framework doc (§1, §5.7) as the canonical "never why" line, so
the error is in the frozen spec too. The correct claim is about *at which ages* pools are
found not-alive, which is a strictly weaker statement and is all a cross-section supports.

**Exact replacement text (`site/index.html:355-356`):**

> "No causality — and no stopping times. The curve shows at which ages pools are found not
> alive in this snapshot, never *why*, and never *when* any individual pool stopped: no
> pool's time-to-death is observed."

---

## F6 — MEDIUM — The Alive definition's 24h-volume window means different things at different ages; the site never says so

**File + line:** `site/index.html` lines 250–253 (methodology blockquote definition of Alive);
`discussion/framework-discussion.md` §5.9, lines ~160–163 (stated for 7–30d only).

**Exact current text:**

> `site/index.html:250-253` — "Alive means a pool held at least $1,000 of liquidity
> (`reserve_in_usd`) and at least $10 of 24h volume across at least 2 trades at snapshot time."

**Problem.** Per the cohort-analysis skill, the retention event must be defined precisely and
identically across cohorts. Here the *same words* denote different measurements by cohort
age: for a 0–1h pool the 24h volume window covers its entire lifetime (any trade it ever made
counts); for a 7–30d pool the same window covers only the last 24h (a pool that traded
heavily for 6 days then went quiet for 1 day fails). The framework doc states this asymmetry
in §5.9 — but only as a property of the 7–30d cohort ("the activity bar is a last-24-hours
test, so for pools this old it measures recent trading only, whereas for pools under a day
old the same 24-hour window covers their whole lifetime"). The site's Methodology section,
which is where a reader checks the definition, never states it at all. The consequence is
that the 49pp step into 7–30d and the 23pp rise at 6–24h are partly definitional: the bar
gets strictly harder (in the sense of "recent activity") as pools age, so the curve confounds
age with a changing measurement window. That does not invalidate the numbers, but it must be
next to the definition, not buried in a §5.9 paragraph about one cohort.

**Exact replacement text (site, append to the Alive sentence in the blockquote,
`index.html:250-253`):**

> "Alive means a pool held at least $1,000 of liquidity (`reserve_in_usd`) and at least $10 of
> 24h volume across at least 2 trades at snapshot time. Note the 24h window is the same clock
> for every cohort but a different fraction of each pool's life: for a pool under a day old it
> covers its whole lifetime, while for a pool a week old it covers only the last 24 hours —
> so for older cohorts 'alive' means 'traded recently', not 'traded at some point since
> creation'. The 0% in the 7–30d cohort is a statement about the last 24 hours only (see the
> B1 note in the hero)."

---

## F7 — MEDIUM — The frozen B1 headline template says the share "falls"; the data significantly rise mid-curve, and the B1 trigger itself rests on the degenerate last cohort

**File + line:** `discussion/framework-discussion.md` §7, line 202 (B1 headline template);
§13 judging lens, line 376.

**Exact current text:**

> `discussion/framework-discussion.md:202` — "B1 — Decline exists, but no first-hour cliff:
> Gate 0 passes, A fails, AND (overall drop p(first measurable) − p(last measurable) ≥ 15 pp
> with non-overlapping Wilson CIs OR any adjacent drop meets the n-adjusted B(n) bar (§5.4)
> with non-overlapping CIs). Headline: 'No first-hour cliff in this snapshot: the share alive
> falls [gradually / with the largest step at {ages}], not at hour 1.' (State which adjacent
> pair is largest.)"

**Problem.** Two defects, both already fixed in the *code* (`site/app.js` lines ~525–551 render
an honest B1 text) but not in the frozen *template* the code is supposed to implement:

1. "Falls" is false for this snapshot. The curve is non-monotone: 58% → 46% → **69%** → 49% →
   0%, and the 46% → 69% rise is +23pp with **disjoint** Wilson CIs ([36.6, 55.7] vs
   [59.4, 77.2]) — a statistically significant rise. A template with only "falls gradually /
   largest step" has no slot for a significant rise and would misdescribe the data if
   followed literally. The code already handles this ("The curve is not monotone: it rises
   23.0pp…"), which means the site currently *contradicts its own frozen spec* in the
   direction of honesty — the spec should be amended to match the code, not the reverse.
2. The B1 trigger that fires here is the overall-drop branch (58% → 0%, CIs disjoint), and
   its "last measurable" endpoint is the 7–30d cohort — the degenerate 2.6-minute slice whose
   0% measures recent inactivity (F1, F6). The rule as written does not flag that its own
   trigger endpoint is a single birth slice. The rendered headline qualifies the step; the
   rule does not require the qualification.

**Exact replacement text (framework doc §7, line 202 — for the next unfreeze):**

> "B1 — Decline exists, but no first-hour cliff: Gate 0 passes, A fails, AND (overall drop
> p(first measurable) − p(last measurable) ≥ 15 pp with non-overlapping Wilson CIs OR any
> adjacent drop meets the n-adjusted B(n) bar (§5.4) with non-overlapping CIs). Headline:
> 'No first-hour cliff in this snapshot: the share alive is [X]% at 0–1h vs [Y]% at 1–6h
> ([Z]pp apart, Wilson 95% CIs [overlapping / non-overlapping]).' Then state, in this order:
> (a) whether the cross-section is monotone — if any adjacent rise has disjoint CIs, state
> the rise and its size (in the 9 Dec snapshot: +23pp, 46% → 69%, CIs [36.6%, 55.7%] vs
> [59.4%, 77.2%], disjoint); (b) the largest adjacent step and its pair; (c) if the largest
> step lands on a cohort that is a single birth slice (see §5.9), say so and say the step
> measures recent inactivity of that slice, not a survival rate across the labelled range.
> Never use the word 'falls' for a non-monotone cross-section."

**Note for the parent:** no site change is needed for F7 — `app.js` already renders the honest
version. This finding is a spec-vs-code drift flag: the frozen doc must be amended to match
the code before the next snapshot is judged against §7, or a future builder "fixing" the code
to match the template would reintroduce the false "falls" wording.

---

## F8 — MEDIUM — "Upper bound on true survival" overstates what the bound bounds

**File + line:** `site/index.html` lines 296–297 (Definitions) and 347 (Survivorship bias bullet);
`discussion/framework-discussion.md` §5.1, line 109.

**Exact current text:**

> `site/index.html:296-297` — "Denominator: pools CoinGecko still indexes in that age window.
> Every '% alive' is an upper bound on true survival (survivorship bias)."

**Problem.** Two overstatements in one sentence:

1. "True survival" invokes S(t) = P(T > t), a longitudinal quantity over a birth cohort.
   The cross-sectional share among indexed pools is not an estimate of S(t) at all — even with
   complete indexing it would be a different estimand, because each age group is a different
   birth cohort (different calendar minutes) and age effects are confounded with cohort
   effects (admitted in the very next section, lines 357–358). A bound on the wrong estimand
   is not a bound on survival.
2. The bound that *is* valid is narrower and needs its assumption stated: **if** delisted pools
   are disproportionately dead, the indexed share is an upper bound on the share alive among
   *all pools ever created in that age window*. The page states the conclusion without the
   condition, so a reader cannot tell the bound assumes something about the missing pools.

Replacement text is given in F4 (lines 296–297 and 347). The F4 replacement covers this
finding as well; it is listed separately here because it is a distinct error (wrong estimand)
from F4's (survival vocabulary without censoring).

---

## F9 — LOW-MEDIUM — Remaining survival-noun instances: venue heading, "Venue survival", footer, meta description

**File + line:** `site/index.html` lines 164, 352, 375 (and 7, covered in F4).

**Exact current text:**

> `site/index.html:352` — "Venue survival describes where pools trade, not which launchpad
> 'caused' it."
>
> `site/index.html:375` — "Hour Zero — Solana pool survival by age, from the first hour."

**Problem.** Same issue as F4 at lower stakes: "survival" as a noun for a cross-sectional
share, in three more places. The footer line is the site's self-description and will be
quoted; "pool survival by age" reads as a survival analysis. (The title question on line 6
is *not* listed here — it is a question, explicitly retained by framework §7, and is
acceptable as written.)

**Exact replacement text:**

> `site/index.html:352` — "Venue share-alive describes where pools trade, not which launchpad
> 'caused' it."
>
> `site/index.html:375` — "Hour Zero — share of Solana pools still alive, by pool age, from
> the first hour."

---

## F10 — LOW — "The decay curve" heading + connected line imply a longitudinal trajectory the text disclaims

**File + line:** `site/index.html` lines 109–118 (section heading + intro); `site/app.js`
lines 666–667 and 724 (`drawLine`).

**Exact current text:**

> `site/index.html:112` — "The decay curve"
>
> `site/index.html:115-118` — "Share of pools still alive in each age cohort, plus the share
> holding at least $100 / $1k / $10k / $100k of liquidity. A curve is drawn only when at least
> 3 of the 5 cohorts each have n≥30. Below that, single points only — no line, no interpolation.
> Cohorts with no pools are 'not measured', never 0%."

**Problem.** "Decay" is a process word: it implies one thing decaying over time. The section's
own methodology text says the points are five different sets of pools at one instant. A
connected line between independent cross-sectional points is the standard visual lie the
cohort-analysis skill warns about in reverse: under a cohort-fixed denominator a retention
curve can only go down, so a line that goes *up* 23pp (46% → 69%) is proof the chart is not
a retention curve — yet it is drawn as one. The honest visual is five points at measured
ages with no implication of a path; if a line is kept, it must be labelled as a
connect-the-dots aid between independent slices, not a trajectory. (The aria-label in
`app.js` already says "Decay curve across measurable cohorts" — same issue.)

**Exact replacement text (`site/index.html:112` and `115-118`):**

> "Share alive by pool age — a cross-sectional profile, not a survival curve"
>
> "Share of pools still alive in each age cohort, plus the share holding at least $100 / $1k /
> $10k / $100k of liquidity. Each point is a different set of pools — a different birth slice
> — at one instant; the line only joins the points in age order and is not a path any pool
> follows (the profile is not monotone: it rises 23pp from 1–6h to 6–24h). A line is drawn
> only when at least 3 of the 5 cohorts each have n≥30 and the 0–1h/1–6h pair is measurable
> (Gate 0, §7). Below that, single points only — no line, no interpolation. Cohorts with no
> pools are 'not measured', never 0%."

**Exact replacement text (`site/app.js:679` aria-label):**

> Replace `"Decay curve across measurable cohorts."` with `"Cross-sectional profile across
> measurable cohorts: each point is a different birth slice at one instant, not a path."`

---

## F11 — LOW — Curve-draw rule in site text and code omits Gate 0 (contradicts frozen §7 after R4)

**File + line:** `site/index.html` lines 116–117; `site/app.js` lines 666–667.

**Exact current text:**

> `site/index.html:116-117` — "A curve is drawn only when at least 3 of the 5 cohorts each have
> n≥30."
>
> `site/app.js:666-667` — `var measurableCount = model.measurable.length;`
> `var drawLine = measurableCount >= 3;`

**Problem.** Framework §7 after amendment R4 states: "If Gate 0 passes and ≥3 cohorts are
measurable, a curve may be drawn… If Gate 0 fails, Scenario C applies and no curve is drawn
even when ≥3 cohorts are measurable." The site text and the code implement only the "≥3"
half. In the live snapshot Gate 0 passes, so there is no live impact — but on any future
snapshot where 0–1h or 1–6h is unmeasured while three older cohorts are measurable, the hero
would say "We could not measure a curve" (Scenario C) while the chart draws one. The code
and the text must encode the same rule as the frozen spec.

**Exact replacement text (`site/index.html:116-117`):**

> "A curve is drawn only when at least 3 of the 5 cohorts each have n≥30 **and** the 0–1h and
> 1–6h cohorts are both measurable (Gate 0, §7); if that pair is not measurable, no curve is
> drawn even when 3 or more older cohorts are measurable."

**Exact replacement text (`site/app.js:666-667`):**

> `var measurableCount = model.measurable.length;`
> `var gate0Pass = model.cohorts[0].n >= 30 && model.cohorts[1].n >= 30;`
> `var drawLine = gate0Pass && measurableCount >= 3;`
>
> And in the strip-mode legend note (`app.js:762-763`), replace
> `'No curve: only ' + measurableCount + ' of 5 cohorts have n≥30.'` with a branch: if
> `!gate0Pass`, `'No curve: Gate 0 failed — the 0–1h/1–6h pair is not measurable (Scenario C,
> §7).'`; else `'No curve: only ' + measurableCount + ' of 5 cohorts have n≥30.'`

---

## F12 — LOW — 7–30d cohort is below the n = 100 live target and the site never says a fetch was owed

**File + line:** `site/index.html` lines 249–250 (blockquote) and 359–362 (sample bullet);
`discussion/framework-discussion.md` §5.9(c).

**Exact current text:**

> `site/index.html:249-250` — "within each cohort we take the newest pools (up to 100 per cohort
> in live mode; 89 in the 7–30d cohort of the 9 Dec snapshot)."

**Problem.** The framework doc (§5.9(c)) records that the live target is n = 100 per cohort, the
7–30d cohort landed at 89, and a page-7 fetch was owed and not run (the snapshot predates the
10 Dec page-7 amendment). The site states "89" with no target, so a reader cannot tell 89 is
a shortfall rather than the design. Per the cohort-analysis skill's validation check ("recent
incomplete cohorts flagged as provisional"), a below-target cohort should be flagged as such.
Low severity: n = 89 still clears the n ≥ 30 gate and the 0/89 finding does not depend on the
missing 11 pools (Wilson upper bound would move from 4.1% to ~3.7% at n = 100, same conclusion).

**Exact replacement text (`site/index.html:249-250`):**

> "within each cohort we take the newest pools (up to 100 per cohort in live mode; 89 in the
> 7–30d cohort of the 9 Dec snapshot — below the n = 100 live target, because the page-7
> headroom fetch was not run for that cohort; it still clears the n ≥ 30 reporting gate)."

---

## B1 headline — does it survive?

**Yes, unchanged as a numerical conclusion, with the qualifications already rendered by the
code plus F1's disclosure.**

- No first-hour cliff: Δ1h = 12pp < B(100) = 20pp; Wilson CIs [48.2%, 67.2%] vs [36.6%, 55.7%]
  overlap. **Holds.** (Under exact-age bucketing Δ1h = 13.9pp — still < 20pp, CIs still
  overlap — so F3 does not change the verdict either.)
- B1 fires via the overall-drop branch: 58.0% → 0.0%, CIs disjoint. **Holds.**
- Largest adjacent step 49pp, 1–7d → 7–30d. **Holds numerically.**
- The qualification in the task brief ("recent inactivity of one birth slice, not survival
  across 7–30 days") is rendered honestly by `app.js` lines ~543–551. **Holds on the site.**

What does **not** survive unchanged:

1. The frozen framework doc's B1 template (§7, line 202) — see F7. It says the share
   "falls"; the data rise significantly mid-curve, and the template has no slot for the rise
   or for the slice qualification. The site is currently *more honest than its own frozen
   spec*; amend the spec to match the code.
2. The headline's framing as a statement about the labelled age ranges ("1–6h", "6–24h",
   "1–7d", "7–30d") — see F1. The numbers are comparisons between birth slices at ~1.0 h,
   ~6.0 h, ~24.0 h and ~168.0 h. The B1 sentence should carry the F1 disclosure (or sit
   directly above it) so "largest step at 1–7d → 7–30d" is not read as a statement about
   pools aged anywhere in 1–30 days.

Recommended B1 hero text (no change to the numbers; adds the F1 disclosure the current
`app.js` text lacks):

> "No first-hour cliff in this snapshot: 58.0% alive at 0–1h vs 46.0% at 1–6h — 12.0pp
> apart, with overlapping Wilson 95% CIs (48.2–67.2% vs 36.6–55.7%), so the gap is not
> significant. The curve is not monotone: it rises 23.0pp from 1–6h (46.0%) to 6–24h
> (69.0%), a significant rise (CIs do not overlap). The largest step in the cross-section is
> 49.0pp, 1–7d → 7–30d (49.0% → 0.0%). That cohort is 89 pools from a single 2.6-minute
> slice just over 7 days old, with no trades in the last 24h — it is not a survival rate
> across 7–30 days. The same thin-slice caveat applies to the other wide-bin cohorts: 1–6h
> is really ~1.0 h old, 6–24h ~6.0 h, 1–7d ~24.0 h (see Methodology)."

## Skill-checklist scorecard

Against `cohort-analysis` validation checks:

| Check | Verdict |
|---|---|
| Each pool appears in exactly one cohort | **Pass** (dedup keep-last by address; one cohort per pool). |
| Denominator policy stated and consistent | **Partial** — "pools CoinGecko still indexes" is stated, but the policy is not cohort-fixed in the skill's sense (no birth cohort is followed; each cell is a fresh slice). The site should state that explicitly (F1/F4 replacements do). |
| Recent incomplete cohorts flagged as provisional | **Fail** — 7–30d at n = 89 vs target 100 is not flagged on the site (F12). |
| Period boundaries aligned | **Fail** — stated half-open exact-age boundaries vs implemented closed file-window membership; 2 pools cross the 1h boundary (F3). |
| Late-arriving events caveat | **N/A** (single snapshot, no pipeline lag) — but the analogous caveat, that the 24h-volume window means different things by cohort age, is missing (F6). |
| Sparse-cohort handling (n < 100 unstable) | **Pass in the gates** (n ≥ 30 for %, CIs shown) — but the bins are labelled as ranges while sampled as minute slices (F1). |
| "Smile curve" / asymptote interpretation | **N/A, and correctly not claimed** — no asymptote is claimed. Note the profile has no asymptote phase at all; it ends at 0% on a degenerate slice. |

Against `survival-analysis` validation checks:

| Check | Verdict |
|---|---|
| Event definition exact (date or threshold) | **Fail by design** — no event times exist; "stops being alive" has no observed date (F5). This is a property of the design, not a fixable bug — but it must be stated (F4 replacement). |
| Censoring rule documented | **Fail** — no censoring rule exists and none is documented; the word "censor" appears nowhere (F4). Correct statement: no censoring framework applies. |
| KM curves include CI bands | **N/A** — no KM is fit, correctly. The Wilson CIs on the shares are shown; they are binomial CIs, not Greenwood bands, and must not be described as survival-curve bands. |
| Log-rank test when comparing groups | **N/A** — no groups are compared with a survival test; adjacent-cohort comparisons use Wilson CI overlap, which is the correct cross-sectional analogue and is applied consistently. |
| Cox PH / PH assumption / concordance | **N/A** — no model is fit, correctly. |
| "Survival" vocabulary used only where S(t) is estimated | **Fail** — see F4, F8, F9. |

## Appendix — passages checked and found honest (no finding)

- `site/index.html:344-346` — "Cross-sectional, not longitudinal. Each cohort is a different set
  of pools at a different age… it cannot prove an individual pool's fate." Correct; keep.
- `site/index.html:357-358` — "Age effects and cohort (calendar) effects are confounded." Correct;
  keep (F1 strengthens it: each point is one birth minute, so confounding is maximal).
- `site/index.html:264-268` — AfterLaunch concession ("true longitudinal follow-up, half-life and
  day-of-death — we do not replicate that"). Correct; keep.
- `site/app.js` B1 rendered text (~lines 525–551) — states non-monotonicity, the rise, the largest
  step, and the 7–30d slice qualification. Correct; keep as the model for the F7 template fix.
- Suppression rules in code and text (n ≥ 30 / n ≥ 10 / "not measured" never 0%). Correct; keep.
- `discussion/framework-discussion.md` §5.1 correct sentence ("among pools aged 7–30d at snapshot
  time, X% were alive — never X% of tokens survive to 30 days"). Correct; keep — and note the
  site violates its spirit in F4/F8/F9 while complying with its letter.
