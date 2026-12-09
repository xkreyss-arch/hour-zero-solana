# Competitive + Positioning Review — Hour Zero

**Reviewer role:** Competitive + Positioning reviewer
**Date:** 10 Dec 2026
**Scope:** `site/index.html` ("How this differs from AfterLaunch" + "How this differs from MemeFees" cards), `discussion/framework-discussion.md` (FROZEN — not edited), checked against `data/latest.json` (live snapshot 2026-12-09T01:19:59Z, 489 pools) and `discussion/b5-evidence.md` (§9 AfterLaunch live-site check, 9 Dec 2026).
**Skills applied:** `competitors-analysis`, `market-research`, `competitive-platform-analysis` (read in full; evidence rules applied: every competitor claim checked against its cited source; inference labelled as inference; unresolved items marked for verification, not promoted into claims).
**Live finding in force:** Scenario B1 — no first-hour cliff: 58.0% Active-Alive at 0–1h (58/100) vs 46.0% at 1–6h (46/100), 12pp apart with overlapping Wilson 95% CIs; largest step 49pp at 1–7d → 7–30d (49.0% → 0.0%, n=89, qualified: single 2.6-minute slice just over 7 days old, no trades in 24h).

## Verdict in one paragraph

The differentiation is **honest in substance and well-evidenced on AfterLaunch's turf** — the concession (longitudinal follow-up, half-life, day-of-death) is verified verbatim in b5-evidence §9, the $1,000 prior-art attribution with its 4 Dec 2026 date is correct, and the MemeFees numbers are exact. The problems are **precision failures, not dishonesty**: the site's AfterLaunch card drops the $100 tier that the framework's canonical sentence includes (F1); the site's methodology blockquote drops $1,000 from its own tier list (F2); and the canonical differentiation sentence **presupposes the very collapse the live B1 finding refutes** — "where inside the first day does the curve collapse" assumes a first-day collapse that the data says did not happen (F3, the sharpest fix in this review). Two delivery gaps weaken the differentiators as actually shipped: "% alive at 1h by venue" is, in the live snapshot, a single-venue number (F4), and the site's venue-ranking gate (n≥30) contradicts the framework's frozen n≥20 rule (F5). Nothing found is unfair to AfterLaunch or MemeFees; the overstated items are all Hour Zero overstating *itself*.

## What is verified honest (no change needed)

- **AfterLaunch concession.** "7/30-day survival with true longitudinal follow-up, half-life and day-of-death" — verified in `discussion/b5-evidence.md` §9 (live site check 9 Dec 2026): survival leaderboard per launchpad (% alive day 7 and 30 + liquidity half-life), survival curves days 0–30, per-token drill-down with daily liquidity and day of death, `collect.py` + `data/live_history.json` accrual. The concession is accurate and generous; keep it.
- **$1,000 prior art.** "The $1,000 reserve floor follows AfterLaunch (4 Dec 2026)… not claimed as novel" — b5 §9 confirms the verbatim definition ("at least $1,000 of liquidity and at least one trade that day") and the 4 Dec 2026 build date. Correctly attributed, correctly disclaimed.
- **MemeFees numbers.** "25.8% of graduated tokens (n=64,576, graduations 3 Sep–8 Dec 2026, data version 2026-12-09)" — exact per b5 §8(c) and framework §3. The "not comparable, neither substitutes for the other" sentence is the right handling and is correctly scoped (graduates-only price measure vs all-pools liquidity measure).
- **"Only entry among the entries reviewed"** (framework §4, line 92). Properly qualified with the reviewed list and the 9 Dec 2026 review date, and the ArrowAlgo (49% dead by 1h, n=1,411) / Belphor (under-1h pools down 80%+ in 99%, n=98) falsifiers are explicitly carved out as price-based studies, not live CoinGecko liquidity dashboards. This is the correct way to carry a uniqueness claim. Do not shorten it by dropping the qualifier or the date.
- **"Daily curves cannot [resolve within the first day]"** — directionally true: AfterLaunch's curves are days 0–30, i.e. one point per day, so day 0 is the whole first 24h as a single point. The mechanism (one point per day) is what makes the claim checkable; F3's replacement states it explicitly.
- **Persona consistency, framework.** §2 ranks researcher primary / creator secondary / degen tertiary-and-explicitly-not-served, and §6's NOT-building list (no signals, no picks, no entry advice, no price prediction) enforces it. The site carries no trader-targeted copy in its headings or methodology. One soft tension only: F12.

---

## Findings

### F1 — HIGH — Site AfterLaunch card drops the $100 tier (framework canonical includes it)

**Current text — `site/index.html:266–267`:**
> "Hour Zero answers the question AfterLaunch's daily curves cannot: where inside the first day does the curve collapse — 0–1h bins, $1k/$10k/$100k tiers, % alive at 1h by venue, for all pools including never-graduated tokens."

**Problem:** The framework's canonical sentence (`discussion/framework-discussion.md:96`) lists the tiers as "$100/$1k/$10k/$100k tiers". The site drops the $100 tier, so the card understates the tier ladder and diverges from the frozen spec — the exact class of drift the framework doc exists to prevent (cf. FIX-1 / D7, which verified the canonical 4-tier list everywhere). A judge comparing card to methodology finds a 3-tier ladder in one place and a 4-tier ladder in the Definitions card (`site/index.html:288`, "$100 / $1,000 / $10,000 / $100,000").

**Exact replacement (`site/index.html:266–267`):**
> "Hour Zero answers the question AfterLaunch's daily curves cannot: whether the curve collapses inside the first day at all — and if so, where: sub-day bins (0–1h, 1–6h, 6–24h), $100/$1k/$10k/$100k reserve tiers, % alive at 1h by venue, for all pools including never-graduated tokens. In this snapshot it does not: 58.0% alive at 0–1h vs 46.0% at 1–6h, with overlapping Wilson 95% CIs."

(This replacement also fixes F3 and F13; see F3 for the reasoning.)

---

### F2 — HIGH — Site methodology blockquote omits $1,000 from the tier list

**Current text — `site/index.html:250–252`:**
> "We also report the share above $100, $10,000 and $100,000 so the finding does not depend on one threshold."

**Problem:** The framework's §5.8 paste-ready methodology text (`framework-discussion.md:158`, and §5.2) reads "$100, $1,000, $10,000 and $100,000". The site omits the $1,000 tier — the headline threshold itself — from the sentence that exists to prove the finding does not depend on one threshold. A reader can reasonably ask whether the $1,000 share is even reported (it is: the decay table's "Reserve ≥ $1k" column). This is a site-vs-framework divergence, not a framework error.

**Exact replacement (`site/index.html:251`):**
> "We also report the share above $100, $1,000, $10,000 and $100,000 so the finding does not depend on one threshold."

---

### F3 — HIGH — The canonical differentiation sentence presupposes a first-day collapse the live data refutes

**Current text — `discussion/framework-discussion.md:96` (canonical) and `site/index.html:264–267` (card):**
> "Hour Zero answers the question AfterLaunch's daily curves cannot: where inside the first day does the curve collapse — 0–1h bins, $100/$1k/$10k/$100k tiers, % alive at 1h by venue, for all pools including never-graduated tokens."

**Problem:** "Where inside the first day does the curve collapse" presupposes the curve *does* collapse inside the first day. The live finding is Scenario B1: it does not — 58.0% vs 46.0% (Δ1h = 12pp < the B(100) = 20pp bar, Wilson CIs overlapping), and the curve is not even monotone (it rises 46% → 69% at 6–24h). The differentiation is framed as a *where* question whose premise the product's own headline answer rejects. This is the single most important wording defect in the positioning: it makes Hour Zero sound as if it found the cliff it set out to find, when its actual (honest, submittable) result is that there is no first-hour cliff. The question must be an open *whether*-question, and the card should carry the answer, because a differentiation claim that only poses a question invites the judge to assume the answer is the one the question presupposes. The "daily curves cannot" limb is fair (AfterLaunch: one point per day, days 0–30 — b5 §9), but the mechanism should be stated so the claim is checkable rather than asserted.

**Exact replacement — framework (`framework-discussion.md:96`, canonical sentence only):**
> *"AfterLaunch answers 7/30-day survival with true longitudinal follow-up, half-life and day-of-death — we do not replicate that. Hour Zero answers the question AfterLaunch's daily curves cannot, because they have one point per day: whether the curve collapses inside the first day at all — and if so, where: sub-day bins (0–1h, 1–6h, 6–24h), $100/$1k/$10k/$100k tiers, % alive at 1h by venue, for all pools including never-graduated tokens. In the 9 Dec 2026 snapshot the answer is no: 58.0% alive at 0–1h vs 46.0% at 1–6h, Wilson 95% CIs overlapping — no first-hour cliff."*

**Exact replacement — site (`site/index.html:264–267`):** as given in F1 (same wording, without the framework's snapshot-date clause duplicated — the snapshot date is already on the page; the live numbers are in the hero).

**Note for the redesign (not an edit):** the framework doc is FROZEN, so this replacement is a proposed amendment for the parent to approve, not something applied here. If the freeze holds, at minimum apply the site-side replacement (F1), which does not touch the frozen doc.

---

### F4 — MEDIUM — "% alive at 1h by venue" overpromises the delivered comparison: in the live snapshot it is one venue

**Current text — `site/index.html:266–267` (and framework `:96`):**
> "…% alive at 1h by venue…"

**Problem:** The capability exists structurally (venue board, "Share alive at 0–1h" column), but in the live snapshot only **one** venue clears the n≥10 cell gate in the 0–1h cohort. Computed from `data/latest.json` (489 pools, deduped): pump-fun n=85 in 0–1h, 49 Active-Alive (57.6%); pumpswap n=8 (percentage withheld under the n≥10 rule); meteora-dbc n=3, meteora-damm-v2 n=2, meteora n=2; all other venues n=0 in 0–1h. So the differentiator as written implies a multi-venue 1h comparison that the shipped snapshot cannot show — the board's 0–1h column is effectively a single pump-fun row. This is not a false claim (the board is real and the gate is honest), but it is the thinnest of the four differentiators as delivered, and a judge who opens the venue table will notice. The venue-concentration weakness is already admitted in framework §3 (Pump.fun 78–90% of launches; "one row plus noise"), which makes the unqualified card copy inconsistent with the framework's own contrarian evidence.

**Exact replacement — append to the AfterLaunch card (`site/index.html`, after line 267, as a new sentence in the same paragraph):**
> "In this snapshot only pump.fun clears the n≥10 bar in the 0–1h cohort (85 pools, 57.6% alive); every other venue is shown with its n and its percentage withheld."

**Alternative (if the card must stay short):** change "% alive at 1h by venue" to "% alive at 1h by venue, where n allows" in both the site card and the framework canonical sentence. The first option is better: it turns a thin spot into an auditable number, which is the product's own register.

---

### F5 — MEDIUM — Site venue-ranking gate (n≥30) contradicts the framework's frozen n≥20 rule

**Current text — `site/index.html:157–159`:**
> "Venues are ranked only when their n≥30; smaller venues are listed as "n too small to rank" with their n visible."

(Implemented in `site/app.js:765`: `ranked = venues.filter(function (v) { return v.n >= 30; })`.)

**Problem:** The framework freezes the venue gate at n≥20 in three places: §5.4 (`framework-discussion.md:126`, "rank venues only if n ≥ 20"), §6 (`:173`, "venue row n≥20 total, cell n≥10"), and §9 (`:238`, "only venues n≥20 ranked") — and §13 D3 explicitly verified all three as consistent. The site implements n≥30. The practical effect in the live snapshot is small (pump-fun n=414 and pumpswap n=26 rank under either rule; meteora-damm-v2 n=23 ranks under the framework rule but not the site's), but a frozen-rule contradiction on the very board that carries the "% alive at 1h by venue" differentiator is exactly the kind of inconsistency a careful judge or critic will catch. One of the two must change; the framework is frozen, so the site should conform — unless the parent deliberately re-freezes the gate at 30, in which case §5.4, §6, §9 and D3 all need the same amendment.

**Exact replacement (`site/index.html:157–159` + `site/app.js:765`):**
> Site text: "Venues are ranked only when their n≥20; smaller venues are listed as "n too small to rank" with their n visible."
> Code: `ranked = venues.filter(function (v) { return v.n >= 20; });`

---

### F6 — MEDIUM — Hero subtitle is still sample-state copy ("starting from one age slice") on a 5-cohort live snapshot

**Current text — `site/index.html:33–36`:**
> "Hour Zero: what happens in the first hour after launch — measured honestly, starting from one age slice."

**Problem:** This is the framework §9 sample-state hero lead, correct when the snapshot was n=30 pools in a single 72–111s age slice. The shipped snapshot measures all five cohorts (100/100/100/100/89). The subtitle is static HTML — `site/app.js` never rewrites it — so the live page still tells a visitor the product starts "from one age slice" while the hero finding directly below it reports a five-cohort B1 result. It understates the shipped product and contradicts the page's own numbers. (The SAMPLE badges are JS-driven and correctly flip to LIVE; the subtitle was missed.)

**Exact replacement (`site/index.html:33–36`):**
> "Hour Zero: what happens in the first hour after launch — measured honestly, across five age cohorts in one snapshot."

---

### F7 — MEDIUM — "Cite this" box omits the MemeFees differentiation sentence the framework requires

**Current text — `site/app.js:1014–1033` (`cite-text`):** lists the per-cohort shares, date, n, and the Alive definition only. No MemeFees sentence.

**Problem:** Framework §3 (`framework-discussion.md:69`), artefact (4), specifies the "Cite this" box carries "the one-line finding, date, n, definition, repo URL, **and the MemeFees differentiation sentence**." The site's Cite box delivers everything except that sentence. The MemeFees differentiation is the single most likely source of a judge's "aren't these the same number?" confusion (25.8% at 1h vs Hour Zero's 58.0% at 0–1h), so its absence from the box designed for citers is a real gap, not a nit.

**Exact replacement — append to the cite text in `site/app.js` (after the Alive definition sentence):**
> " MemeFees reports 25.8% of graduated tokens still at/above graduation market cap 1h after graduation (n=64,576); Hour Zero measures liquidity survival for all pools including never-graduated tokens — the two numbers are not comparable."

---

### F8 — LOW — MemeFees card understates the bin range ("in age bins across the first day")

**Current text — `site/index.html:275–277` (and framework `:94`, verbatim differentiation):**
> "…on whether they still hold ≥ $1,000 liquidity with 24h volume ≥ $10 across at least 2 trades, in age bins across the first day."

**Problem:** The bins run 0–1h to 7–30d, not just across the first day. "Across the first day" is true of the sub-day bins but understates the curve's full range, and it slightly blurs the MemeFees contrast (MemeFees' horizons are 1h/24h/7d; Hour Zero's extend to 30d). Low severity; the sentence is not wrong, just narrower than the product.

**Exact replacement (`site/index.html:276` and framework `:94`):**
> "…in age bins from the first hour to 30 days."

---

### F9 — LOW — "The wider pump.fun yardstick" is unsourced

**Current text — `framework-discussion.md:96` and `site/index.html:268–269`:**
> "The $1,000 reserve floor follows AfterLaunch (4 Dec 2026) and the wider pump.fun yardstick…"

**Problem:** The AfterLaunch half is sourced (b5 §9, verbatim definition). The "wider pump.fun yardstick" half has no evidence in `b5-evidence.md` — no citation that pump.fun uses, publishes, or endorses a $1,000 liquidity bar. Per the competitors-analysis evidence rules, an unsourced qualifier should not ride on a sourced claim. Either source it or drop it; the sentence survives fine without it.

**Exact replacement (both locations):**
> "The $1,000 reserve floor follows AfterLaunch (4 Dec 2026); it is retained for comparability and is **not claimed as novel**."

---

### F10 — LOW — "Same stdlib static stack" (framework competitor table) is not evidenced in b5

**Current text — `framework-discussion.md:79` (AfterLaunch row, Overlap column):**
> "…same CoinGecko Pro megafilter, same stdlib static stack, same track idea #1"

**Problem:** b5-evidence §9 verifies the megafilter use (pages 1–5, `pool_created_at_desc`), the GitHub Pages hosting, and `collect.py` + `live_history.json` — but nothing in b5 establishes that AfterLaunch's collector is stdlib-only, or that its stack matches Hour Zero's. "Same stack" is a minor overlap claim, but the table's own credibility rubric demands checkability, and this cell is the one overlap item without a cited check. Soften it or verify it against the AfterLaunch repo before submission.

**Exact replacement (`framework-discussion.md:79`):**
> "…same CoinGecko Pro megafilter, same static-site-plus-collector shape, same track idea #1"

---

### F11 — LOW — Framework §1 problem sentence still centres launchpads, whom §2 drops as a persona

**Current text — `framework-discussion.md:16`:**
> "…so traders chase dead tokens, launchpads can't prove their pools last, and researchers quote a vibe instead of a curve."

**Problem:** §2 drops launchpad teams as a persona ("subject of measurement only", return likelihood ~none — "they have better internal data"). The one-sentence problem still names launchpads as a beneficiary class alongside traders (tertiary, explicitly not served) and researchers (primary). The sentence should reflect the locked ranking: researchers first, creators second, nobody else promised value.

**Exact replacement (`framework-discussion.md:16`):**
> "…so researchers quote a vibe instead of a curve, creators launch blind into it, and traders chase dead tokens."

---

### F12 — LOW — Persona tension in the site: explorer sorts are trader affordances; README states no audience at all

**Evidence — `site/index.html:210–224`:** the cohort explorer offers sorts by "FDV — highest first" and "Price change 24h — highest first / lowest first". **Evidence — `README.md`:** no persona or audience statement anywhere (grep for researcher/analyst/trader/creator returns nothing).

**Problem:** Sorting a forensic snapshot by 24h price change is a trader's affordance in a product whose locked persona ranking says the degen trader is "tertiary / explicitly not served" and whose NOT-building list forbids buy-avoid calls and token scores. The sorts are defensible as explorer utility (they sort the same audited rows; they do not rank, score, or recommend), so this is a tension to note, not a violation — but if the redesign touches the explorer, the price-change sorts are the first thing a positioning purist would cut, and the README should carry one line locking the audience ("Built for researchers and onchain analysts; not a trading signal") so the positioning survives outside the site. No exact replacement text proposed for the sorts (a product decision); the README line is:

**Exact replacement (addition, `README.md`, after the opening description):**
> "Audience: researchers and onchain analysts first, token creators second. Not a trading signal — no picks, no entry advice, no buy/avoid calls."

---

### F13 — LOW — "0–1h bins" (plural) misdescribes the sub-day bin set

**Current text — `framework-discussion.md:96` and `site/index.html:266`:** "0–1h bins".

**Problem:** There is one 0–1h bin; the sub-day resolution is the set 0–1h, 1–6h, 6–24h. "0–1h bins" reads as multiple bins inside the first hour, which the product does not have (minute bins were struck in §5.3). Fixed by the F1/F3 replacement, which names all three sub-day bins explicitly. No separate replacement needed.

---

### F14 — NOTE (out of scope, flagged, not counted as a site/framework defect) — SPEC.md still claims the first hour IS the cliff

**Current text — `SPEC.md:19–20`:**
> "…the insight is new: the first hour, not day 7, is the cliff."

**Problem:** The live B1 finding refutes this: no first-hour cliff (58% vs 46%, CIs overlapping); the largest step is at 1–7d → 7–30d. SPEC.md is a pre-framework document and was not in the review's scope (site + framework doc), but it is in the repo a judge may read, and it directly contradicts the frozen finding. It should be corrected or marked superseded by the framework doc before submission.

**Exact replacement (`SPEC.md:19–20`):**
> "…the insight is new: the first hour is put to the test, not assumed. (Live finding, 9 Dec 2026: no first-hour cliff — see framework-discussion.md §7, Scenario B1.)"

---

## What is NOT overstated (checked and cleared)

- **"AfterLaunch's daily curves cannot [answer this]"** — not unfair. AfterLaunch's curves are days 0–30 (b5 §9); a daily curve structurally cannot resolve within-day movement. The concession that precedes it ("we do not replicate that") is equally fair.
- **"For all pools including never-graduated tokens"** — accurate. The snapshot includes every indexed pool in the age windows regardless of graduation status; ~98% never graduate per Bitquery's 1-in-58 graduation rate (framework §3). The "~98%" figure in the MemeFees card is consistent (1 − 1/58 ≈ 98.3%).
- **The "only entry among the entries reviewed" claim** — see "verified honest" above; the qualifier, date, and ArrowAlgo/Belphor carve-out are all present and correct.
- **No unfairness to GeckoTerminal / DexScreener / Birdeye / RugCheck / Dune** — the framework table rates them Adjacent/Aspirational with Low–Med overlap and does not claim they attempt the survival question. Birdeye's "Launchpad Trending" is correctly noted as the closest terminal without being misdescribed as a cohort study.
- **No claim that Hour Zero is longitudinal** — the cross-sectional limitation is stated in the site's methodology blockquote, the "What this data cannot prove" card, and the "not measured" list (repeatability check, never longitudinal). The concession to AfterLaunch on this axis is complete.

## Tiering (competitive-platform-analysis lens)

| Competitor | Tier | Contest |
|---|---|---|
| AfterLaunch | Direct | Same survival question, same $1,000 bar, same megafilter, same track idea #1. Contests the originality claim head-on; differentiation rests entirely on sub-day resolution + tiers + venue-at-1h + all-pools scope. |
| MemeFees | Direct (benchmark) | Same 1h horizon, different measure (price vs graduation mcap, graduates only). Contests the "1h" novelty; the defence is the measure, not the horizon — keep the "not comparable" sentence verbatim everywhere it appears. |
| Dune query 8714752 | Aspirational | Same cohort-survival question, activity proxy, frozen May 2026 cohort. Sets the rigour bar; Hour Zero beats it on live liquidity data and sub-day bins. |
| GeckoTerminal, DexScreener, Birdeye | Adjacent | Feeds and terminals, not cohort studies. Do not over-claim against them; the framework correctly doesn't. |
| pump.fun, RugCheck | Adjacent / subject | Venue and per-token safety respectively; pump.fun is the measured subject, not a rival. |

## Risks and open verifications

1. **AfterLaunch live data values were never verified** (b5 §9, §11: "JS-rendered numbers were not visible… Do not cite AfterLaunch live figures without a rendered-page check"). The site and framework cite no AfterLaunch figures — only its method — so this is contained. Do not add any AfterLaunch number without that check.
2. **Dune 8714752** was snippet-verified only (b5 §9). The framework's characterisation ("activity proxy at days 30/90, frozen May 2026 cohort") rests on that snippet; acceptable for an Aspirational row, but do not promote it to a Direct comparison without opening the query.
3. **F4's single-venue reality is structural, not a data error.** Pump.fun concentration (78–90% of launches) means any 1h venue comparison will usually be one ranked venue plus withheld cells. If the redesign wants the venue differentiator to land harder, the honest lever is the share-vs-survival gap framing (already in §9), not a looser n-gate — loosening the gate to manufacture a multi-venue comparison would violate the framework's own suppression rules.
4. **Framework freeze vs F3/F9/F10/F11.** Four findings touch the FROZEN framework doc. They are proposed amendments for the parent to approve or reject; none was applied. The site-side equivalents (F1, F2, F5, F6, F7) can be applied by the redesign without touching the frozen doc.

## Summary table

| # | Severity | Location | Issue |
|---|---|---|---|
| F1 | HIGH | `site/index.html:266–267` | AfterLaunch card drops the $100 tier |
| F2 | HIGH | `site/index.html:251` | Methodology blockquote omits $1,000 from tier list |
| F3 | HIGH | `framework-discussion.md:96`, `site/index.html:264–267` | Canonical sentence presupposes a first-day collapse the B1 finding refutes |
| F4 | MEDIUM | `site/index.html:266–267` | "% alive at 1h by venue" is one venue in the live snapshot (pump-fun only, n=85) |
| F5 | MEDIUM | `site/index.html:157–159`, `site/app.js:765` | Venue rank gate n≥30 contradicts frozen n≥20 (§5.4/§6/§9, D3) |
| F6 | MEDIUM | `site/index.html:33–36` | Hero subtitle still sample-state copy ("one age slice") on a 5-cohort live snapshot |
| F7 | MEDIUM | `site/app.js:1014–1033` | "Cite this" box omits the required MemeFees differentiation sentence |
| F8 | LOW | `site/index.html:275–277`, `framework-discussion.md:94` | "Across the first day" understates bins (run to 7–30d) |
| F9 | LOW | `framework-discussion.md:96`, `site/index.html:268–269` | "Wider pump.fun yardstick" unsourced |
| F10 | LOW | `framework-discussion.md:79` | "Same stdlib static stack" not evidenced in b5 |
| F11 | LOW | `framework-discussion.md:16` | Problem sentence centres launchpads, dropped as a persona in §2 |
| F12 | LOW | `site/index.html:210–224`, `README.md` | Price-change/FDV sorts are trader affordances; README states no audience |
| F13 | LOW | `framework-discussion.md:96`, `site/index.html:266` | "0–1h bins" misdescribes the sub-day bin set (fixed by F1/F3 replacement) |
| F14 | NOTE | `SPEC.md:19–20` | Out of scope; SPEC still claims the first hour IS the cliff, refuted by B1 |
