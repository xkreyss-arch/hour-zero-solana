# News headline and dek writing — study and Hour Zero rewrite

Studied 12 Dec 2026 after the user's complaint that the title text was too
long for a news landing page. Companion to `news-palette-study.md` and
`news-component-patterns.md`.

## What the desks do

### One idea, with a verb

Reuters' headline rule is the cleanest statement of the form: “It is better
to convey one idea crisply and clearly rather than cram in two ideas
awkwardly.” Reuters wire headlines are capped at 50 characters after the tag;
the cap is not our constraint, but the discipline is. AP-style guidance adds
the mechanics: specific subject, active verb, present tense for the immediate
past, numerals, sentence case, no terminal full stop.
Sources: https://citizenanalyst.ai/knowledge-base/investigative-toolkit/ai-skills/patriot-headline-style/
and https://media.defense.gov/2020/Jun/05/2002311128/-1/-1/1/Headline%20Writing%20Guidelines%20Checklist.PDF
(accessed 12 Dec 2026; the first quotes/summarises Reuters, AP and Bloomberg
house rules rather than reproducing a public Reuters stylebook).

Newsroom limits collected from BBC/Guardian/Reuters guidance cluster around
50–64 characters, with print headlines often six or seven words. Guardian
headlines are sentence case with no full stop; standfirsts are a separate,
lighter line below. Source:
https://edcitation.com/newsletter/how-to-write-a-headline and
https://brands.nickharty.com/the-guardian (accessed 12 Dec 2026).

Measured examples:

| Example | Words | Chars | Lesson |
|---|---:|---:|---|
| “Who Will Win the Senate?” (Upshot) | 5 | 24 | Question only when the piece answers it |
| “School Phone Bans Are Gradually Improving Test Scores, New Evidence Shows” (Upshot) | 11 | 73 | Even a long data headline is one claim; method sits in the dek |
| Hour Zero before | 14 | 69 | Time, denominator, place and jargon all compete |
| Hour Zero after | 7 | 32 | Number-led claim; scope moves to kicker/dek |

Upshot example source:
https://www.facebook.com/slamafornebraska/posts/pfbid02vU8QWG1pcjzirLYJiGToMUoPY9EArZYACJCFkxXLzmpWEnXAJYLUuiCL9hCsX2Xzl
(screenshot post, accessed 12 Dec 2026).

### The dek carries what the headline drops

The Economist separates the jobs typographically: a small sentence-case fly
title above, a short serif headline, then a one-sentence rubric/standfirst
below. Its editors describe the rubric as the sentence that captures the
argument; pitching a topic instead of that sentence is the red flag.
Sources: https://brands.nickharty.com/the-economist and
https://www.pathwayreview.com/p/lane-greene-on-breaking-into-journalism
(accessed 12 Dec 2026).

For Hour Zero the dek therefore carries, in order: same-pool scope, elapsed
time, the alive-bar definition, and the pool-status-not-token-survival
qualification. The headline carries only the result.

### Kicker / fly title

The kicker names the desk or subject, not another finding: “Solana pools”
plus the project name. It does not repeat the hackathon, API and sponsor
stack. Those credits belong in the dateline/source line and footer.

### Chart titles and subtitles

FT/Upshot-style chart furniture is: action title makes the claim; deck gives
metric, period and population; annotation marks the hinge point; source note
closes the chart. Source:
https://leadafrik.com/learn/data-analysis/data-visualization/publication-graphics
(accessed 12 Dec 2026).

Our World in Data makes the division explicit in its Grapher schema: title,
longer subtitle beneath it, note and source in the footer. Its live metadata
shows the pattern at full strength — “Child mortality rate” (3 words,
20 chars) over “Share of newborns who die before reaching the age of five.”
(11 words, 58 chars). Sources:
https://docs.owid.io/projects/grapher/schema-reference/ and
https://ourworldindata.org/grapher/child-mortality-around-the-world.metadata.json?csvType=full
(accessed 12 Dec 2026).

Applied here: chart title = finding; subtitle = unit, population, window and
the birth-slice qualification; source line = snapshot and CoinGecko.

### Section heads

Section heads are signposts, not miniature abstracts. Dates, sample sizes and
method clauses move to the first sentence, caption or summary hint. Target:
2–7 words, sentence case, no stacked em-dash clauses.

| Before | Words/chars | After | Words/chars |
|---|---:|---|---:|
| 65 hours later — we re-checked the same 489 pools | 10 / 49 | The same 489 pools, 65 hours on | 7 / 31 |
| Newborn cohorts — two windows of 500 pools, enrolment → +1 hour | 12 / 63 | 1,000 newborn pools, one hour on | 6 / 32 |
| Replication — same method, twice more (11 + 12 Dec 2026) | 11 / 56 | The same test, twice more | 5 / 25 |
| Snapshot 1 curve — share alive by actual pool age (five birth slices, not a survival curve) | 17 / 91 | Share alive by pool age | 5 / 23 |
| Share — charts, embed, thread draft | 6 / 35 | Share the charts | 3 / 16 |
| Appendix — data behind the story | 6 / 32 | Appendix | 1 / 8 |

### Stat labels, buttons and captions

- Stat value first; label is one short noun phrase or clause. Confidence
  intervals and venue qualifications belong in the adjacent chart/note, not
  squeezed into the label.
- Buttons are verbs: “Copy embed”, not “Copy embed snippet”. Download links
  name the file once.
- Captions state what the table is and the denominator rule. Method detail
  already in the intro, note or methodology is not repeated in the caption.
- Source lines start “Source:” and stay separate from interpretation.

## Honesty map for the rewrite

Shorter display text does not delete qualifications:

- **Alive-bar definition:** hero dek, chart reading definition, methodology.
- **Pool status, not token survival:** hero dek, follow-up note, methodology.
- **Birth-minute slices, not age ranges:** decay subtitle, section intro,
  methodology and limitations.
- **65-hour follow-up scope:** hero dek, follow-up intro/note, methodology.
- **Pump.fun flat / pumpswap-driven split:** forest chart, newborn venue
  note, methodology and limitations.
- **Snapshot-level interval does not exclude 20pp:** replication intro/note,
  pooled-sensitivity note and limitations.
