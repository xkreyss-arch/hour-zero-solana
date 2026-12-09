> **SUPERSEDED — 10 Dec 2026 (M7).** SAMPLE-STATE branch only; superseded by `../video-work/NARRATION_LIVE.md` for the live demo. Its pre-flight check — demanding the hero read SAMPLE, n=30 pools, 60.0% Active-Alive at 0–1h — must NOT be followed against the live demo (which shows LIVE, n=489 pools, 58.0%); following it literally would halt recording. Kept as the historical record of the sample-state branch.
>
# Video storyboard — Hour Zero demo video (sample-state branch)

**Companion to:** `../VIDEO_SCRIPT.md` (verbatim narration lives there; this file
is the shot-by-shot plan for recording it).
**Canonical spec:** `framework-discussion.md` §9 (video plan) and §5.5
(canonical sample facts). **Branch: SAMPLE-STATE ONLY.** If full live data
arrives, re-record the whole video from the live snapshot — do not splice
full-data narration over sample footage.

## Canonical sample facts (the ONLY numbers this video may use)

Snapshot `2026-12-08T22:15:03Z` (09 Dec 2026 05:15:03 WIB), source `sample`:

- 40 raw rows / **30 unique pools** / 27 tokens, all pools **72–111s** old.
- **1 of 5 cohorts measured** (0–1h, n=30). Cohorts 1–6h, 6–24h, 1–7d, 7–30d
  are **n=0 — "not measured"**, never 0.0%.
- Active-Alive (headline) at 0–1h: **18/30 = 60.0%, Wilson 95% CI 42.3–75.4%**.
- Legacy Alive: 19/30 = 63.3%. Strict Alive: 12/30 = 40.0%.
- Reserve tiers at 0–1h (deduped): ≥ $100 **80.0%**, ≥ $1k **63.3%**,
  ≥ $10k **16.7%**, ≥ $100k **0.0%**.
- Sensitivity (deduped): volume floor $10 → **60.0%** (18/30); $100 → **40.0%**
  (12/30); $500 → **23.3%** (7/30).
- Venues (deduped, 0–1h): pump-fun **19** pools (13 Active-Alive);
  meteora-damm-v2 6 (2); meteora-dbc 3 (1); pumpswap 2 (2). No venue has
  n≥20, so **no venue is ranked**.
- Scenario C (inconclusive — no cliff claim). Gate 0 fails: fewer than 2
  cohorts measurable.

**Do NOT use:** the fresh sample run's 14/20 = 70.0%; the struck v1 "55%";
the legacy 67.5% (raw n=40, volume > $0) — none of these are the canonical
sample.

## ⚠️ Deployment-freshness gate — read before recording

**Verified 2026-12-09 07:40 WIB: the live GitHub Pages deployment is STALE.**
It serves the pre-9-Dec build: hero shows 67.5% alive at n=40 (legacy
definition, raw rows), pump-fun n=26, no $100 tier, no Wilson CI, no
sensitivity table, no provenance strip, no "What we could not measure", and
its page title uses the banned phrase "How Solana Tokens Die". Recording
from that deployment would put wrong numbers on screen and contradict the
script on every beat.

**Therefore the pre-flight check below is a hard gate, not a formality:**
open the live Pages URL, verify all five canonical values, and if ANY of
them fails, **STOP — do not record from Pages**. Record from a local serve
of the current repo instead (`python3 -m http.server 8000 --directory site`,
open http://localhost:8000) and report the stale deploy to the coordinator
so Pages can be redeployed. Never record a stale page, and never patch a
wrong number in editing.

## Pre-flight checklist (all boxes must tick before beat 1)

- [ ] **Recording source:** open https://xkreyss-arch.github.io/hour-zero-solana/
      in the browser. Never `file://` (the page shows an error panel, no figures).
- [ ] **Freshness gate — hero reads exactly:**
  - [ ] SAMPLE badge: `SAMPLE — n=30 pools · 1 OF 5 COHORTS · NOT A 0–1H CURVE`
  - [ ] Stat row: `n=30 pools` · `40 raw rows · 27 tokens` · `1 of 5` cohorts
        measured · age `72–111s` · Active-Alive `60.0%`
  - [ ] Hero finding starts `We could not measure a curve in this snapshot.`
        (Scenario C) and cites `Rule fired: Scenario C (§7, Gate 0)`.
  - [ ] Snapshot badge: `Snapshot: Mon, 08 Dec 2026 22:15:03 UTC · 09 Dec 2026
        05:15:03 WIB` (timestamp current = the canonical 2026-12-08 snapshot).
  - [ ] **If any of the above reads differently → STOP.** Deployment is stale;
        record localhost from the current repo and report it.
- [ ] **Hero renders with numbers, not "Loading…"** — wait for the snapshot
      to load; every stat shows a figure. If anything still says
      `loading…`, reload once; if it persists, do not record.
- [ ] **SAMPLE badge visible** in the hero before starting.
- [ ] **Record desktop 1080p** (1920×1080 capture), browser window maximised,
      bookmarks bar and unrelated tabs closed, no notifications on screen.
- [ ] **Sound check:** mic on, one test sentence played back, no echo.
- [ ] **Script + this storyboard open** on a second screen or printed — numbers
      are read off the live page, never from memory.

## Number → screen map (what the narrator reads, and where it is)

| Number spoken | Where it is on screen | Rendered value |
|---|---|---|
| 30 pools, 40 raw rows, 27 tokens, 1 of 5 cohorts, 72–111s | Hero stat row + cohort checklist (`#stat-row`, `#checklist-rows`) | `n=30 pools`, `40 raw rows · 27 tokens`, `1 of 5`, `72–111s` |
| $1,000 / $10 / 2 trades (Active-Alive) | Decay chart note under `#decay-chart`; also Methodology Definitions card | `reserve ≥ $1,000 and 24h volume ≥ $10 across at least 2 trades` |
| 60.0%, 18/30, CI 42.3–75.4% | Methodology sensitivity table, headline row (`#sensitivity-body`); also decay table 0–1h row and hero stat label | `60.0% (18/30, 95% CI 42.3–75.4%)` |
| Tiers 80.0 / 63.3 / 16.7 / 0.0% | Decay table (`#decay-table-body`), 0–1h row, tier columns | `80.0%`, `63.3%`, `16.7%`, `0.0%` (each `n=30 · 95% CI …`) |
| Sensitivity 40.0% / 23.3% | Methodology sensitivity table, rows 2–3 | `40.0% (12/30 …)`, `23.3% (7/30 …)` |
| Pump.fun 19 pools | Venue board (`#venue-board-body`), benchmark row, Pools (n) | `19` (share of pools `63.3%`, status `benchmark — pinned, not ranked`) |
| 1 of 5 measured / 4 not yet measured | Provenance strip (`#provenance`): fetch chip `1/5 cohorts OK · 4/5 NOT YET MEASURED` + per-cohort table | `1/5`, `4/5`, per-cohort `OK` / `NOT YET MEASURED` |
| Snapshot time, endpoints | Provenance strip (`#prov-time`, `#prov-endpoints`, `#prov-table-body`) | `08 Dec 2026 22:15:03 UTC · 09 Dec 2026 05:15:03 WIB`; `GET /networks/solana/new_pools?page=1–3 (api.geckoterminal.com)` |
| Four gaps | Methodology "What we could not measure" (`#not-measured-list`) | 1–6h, 6–24h, 1–7d, 7–30d each `not measured (n=0)` |

## Beat-by-beat storyboard

### Beat 1 — 0:00–0:12 — Hook (12s, ~35 words — brisk, rehearse)

- **On-screen visual:** Hero (`header.site-header`): title, subtitle, SAMPLE
  badge (`#sample-badge-hero`), snapshot badge, stat row, cohort checklist.
- **Cursor action:** Still. Mouse parked off to the side, not covering the badge.
- **Must be in frame:** SAMPLE badge (top of hero) + stat row.
- **Verbatim narration:**
  > "Every day, new pools appear on Solana. Everyone quotes a vibe about how
  > fast they go quiet — but nobody says when the share alive falls. Hour
  > Zero measures it, honestly, starting from one age slice."
- **Numbers visible on screen:** n=30 pools, 40 raw rows, 27 tokens, 1 of 5
  cohorts, 72–111s, 60.0% — none spoken in this beat; they are context only.
- **Do not:** say "thousands" or any external market stat (Bitquery 32k/day
  etc.) — nothing not on screen.

### Beat 2 — 0:12–0:32 — Method lead (20s, 51 words)

- **On-screen visual:** Hero first half, then the decay section chart note
  (`#decay` → `.chart-note` under `#decay-chart`).
- **Cursor action:** Point at the stat row (`#stat-row`: 60.0%, n=30, CI
  42.3–75.4%), then at the cohort checklist (`#checklist-rows`: 0–1h
  MEASURED n=30; the other four NOT YET MEASURED n=0). **Mid-beat, scroll
  down to the decay section** and point at the chart note while reading the
  thresholds — the $1,000 / $10 / 2-trades definition is printed there and
  in the Methodology Definitions card, **not in the hero**. Do not read the
  thresholds over the hero.
- **Must be in frame:** SAMPLE badge at the start of the beat (hero); the
  chart note by the time the thresholds are spoken.
- **Verbatim narration:**
  > "One snapshot from the CoinGecko API. Pools grouped by age at snapshot
  > time. A pool counts as Active-Alive if it holds at least a thousand
  > dollars of liquidity, and at least ten dollars of 24-hour volume across
  > at least two trades. Every percentage carries its sample size and a 95%
  > confidence interval."
- **Numbers visible on screen:** $1,000, $10, 2 trades (chart note);
  n=30, 95% CI 42.3–75.4% (hero stat label).

### Beat 3 — 0:32–0:42 — Curve beat, sample state (10s, 32 words — hottest beat)

- **On-screen visual:** Decay curve section (`#decay`): the SVG
  (`#decay-chart`) — single-point marker strip at 0–1h, hatched
  "not measured in this snapshot" band after it, legend note
  "No curve: only 1 of 5 cohorts have n≥30." Plus the chart SAMPLE badge
  (`#sample-badge-chart`) and the video lower-third (`#video-lower-third`).
- **Cursor action:** Slow sweep across the single 0–1h point (60.0% marker
  with CI whisker), then across the hatched band. Do not trace a line —
  there is none.
- **Must be in frame:** SAMPLE badge (chart badge or lower-third) + the
  hatched "not measured" band.
- **Verbatim narration (framework §9 text, with the corrected age range):**
  > "There is no curve yet. Thirty pools, seventy-two to one hundred eleven
  > seconds old — n equals thirty. We will not draw a line through one age
  > slice and call it a trend."
- **Numbers visible on screen:** 30 pools, 72–111s (hero stat; chart x-axis
  shows `n=30` under 0–1h), 60.0% point label.
- **Pacing note:** 32 words in 10s is the fastest beat in the video. Deliver
  as three short bursts with a micro-pause between sentences. If it overruns,
  it borrows from beat 5's slack — never from the 0:20 buffer.

### Beat 4 — 0:42–1:07 — Methodology + audit (25s, ~60 words incl. read-off)

- **On-screen visual:** Methodology section (`#methodology`): Definitions
  card (Active-Alive definition, tiers $100/$1,000/$10,000/$100,000),
  Sample sizes card, and the Sensitivity table (`#sensitivity-body`).
- **Cursor action:** Point at the Definitions card for "thresholds, sample
  sizes, snapshot time", then down to the sensitivity table. **Read the
  headline off the sensitivity table's first row** (60.0%, 18/30, 95% CI
  42.3–75.4%), then point at the $100-floor row (40.0%, 12/30) and the
  $500-floor row (23.3%, 7/30).
- **Must be in frame:** SAMPLE badge — the methodology section has no badge
  of its own, so **open this beat on the hero SAMPLE badge: hold it in frame
  for the first ~2 seconds while delivering the opening line, then scroll to
  the methodology section and continue**. The badge is in frame at the beat's
  opening, which is what §9 requires. See "Known site gap" below.
- **Verbatim narration:**
  > "The method is on the page: thresholds, sample sizes, snapshot time.
  > The headline share alive at 0 to 1 hour is [read the % off the
  > sensitivity table — with its n and confidence interval]. The sensitivity
  > table repeats it at a hundred- and a five-hundred-dollar volume floor —
  > the finding does not depend on one threshold."
- **Numbers visible on screen:** 60.0% (18/30, 95% CI 42.3–75.4%), 40.0%
  (12/30), 23.3% (7/30). Read them exactly as rendered — including the
  "18 of 30" and the full CI.
- **Do not:** read the Legacy 63.3% or Strict 40.0% rows as the headline —
  they are comparators, and the narration does not mention them.

### Beat 5 — 1:07–1:27 — Live-fetch / provenance (20s, 30 words — slack beat)

- **On-screen visual:** Provenance strip (`#provenance`, between hero and
  decay): snapshot time (`#prov-time`), endpoints actually called
  (`#prov-endpoints`), attribution + disclaimer, per-cohort fetch-status
  table (`#prov-table-body`), and the snapshot note.
- **Cursor action:** Slow point at snapshot time, then the endpoints, then
  down the fetch-status table: 0–1h OK (n=30); 1–6h, 6–24h, 1–7d, 7–30d
  NOT YET MEASURED (n=0). End on the fetch chip
  (`#fetch-chip`: `1/5 cohorts OK · 4/5 NOT YET MEASURED`).
- **Must be in frame:** SAMPLE badge — the provenance strip has no badge, so
  **open this beat on the hero SAMPLE badge: hold it in frame for the first
  ~2 seconds while delivering the opening line, then scroll to the strip**.
  Beat 5 has ~8s of slack, so the scroll is unhurried. See "Known site gap"
  below.
- **Verbatim narration:**
  > "Provenance is on the page, not in devtools: snapshot time, the
  > endpoints actually called, and fetch status per cohort. One of five
  > cohorts measured; four not yet measured. Data by CoinGecko API."
- **Numbers visible on screen:** 1 of 5 / 4 of 5; snapshot
  08 Dec 2026 22:15:03 UTC; endpoints `GET /networks/solana/new_pools?page=1–3
  (api.geckoterminal.com)`.
- **Pacing note:** only 30 words in 20s — this is the slack beat. Use the
  spare seconds for slow, deliberate scrolling and pointing. Do not rush it
  to "catch up" other beats.

### Beat 6 — 1:27–1:47 — Tiers, definitions only (20s, ~44 words incl. read-off)

- **On-screen visual:** Decay table (`#decay-table-body`), 0–1h row, the
  four tier columns (Reserve ≥ $100 / ≥ $1k / ≥ $10k / ≥ $100k).
- **Cursor action:** Point across the four tier cells in the 0–1h row, left
  to right, pausing on each as its number is read.
- **Must be in frame:** SAMPLE badge — the chart badge (`#sample-badge-chart`)
  sits directly above the table; keep it in frame by not scrolling the
  section heading out of view.
- **Verbatim narration:**
  > "We also report the share of pools holding at least a hundred, a
  > thousand, ten thousand, and a hundred thousand dollars of liquidity.
  > Those are reserve-only shares — definitions, not a ranking. [Read the
  > four tier percentages for the 0–1h row off the table.]"
- **Numbers visible on screen:** 80.0%, 63.3%, 16.7%, 0.0% (each with
  `n=30 · 95% CI …` underneath). Read the four percentages only, in order.
- **Do not:** assign any tier to a token, rank the tiers, or call the $1k
  tier "the" survival rate — the tiers are reserve-only shares.

### Beat 7 — 1:47–2:07 — Venues, sample venue only (20s, ~45 words incl. read-off)

- **On-screen visual:** Venue leaderboard (`#venues`): the share-vs-survival
  board (`#venue-board-body`) — Pump.fun pinned benchmark row, challengers
  below — and the switch note (`#venue-switch-note`).
- **Cursor action:** Point at the Pump.fun row's Pools (n) cell (**19**),
  then at its Status cell (`benchmark — pinned, not ranked`). Do not linger
  on the share-alive column.
- **Must be in frame:** the venue disclaimer under the heading
  ("Venue (DEX) is not a launchpad").
- **Verbatim narration:**
  > "By venue: Pump.fun is the biggest venue in this one age slice —
  > [read its pool count off the table]. But with fewer than twenty pools we
  > do not rank venues, and the other cohorts are not yet measured, so there
  > is no venue leaderboard to read a winner from yet."
- **Numbers visible on screen:** Pump.fun 19 pools (63.3% of pools). Read
  the count only.
- **Do not:** read Pump.fun's 68.4% share-alive cell aloud, compare venues
  by %, or name a "best" or "worst" venue. The other venues' cells show
  `suppressed (n=6)` / `suppressed (n=3)` / `suppressed (n=2)` — do not
  read a % for them either. No 7-day venue survival exists in this snapshot
  at all.

### Beat 8 — 2:07–2:27 — Limits + weakest point (20s, 55 words — brisk)

- **On-screen visual:** Methodology section (`#methodology`): "What we could
  not measure" card (`#not-measured-list`) and "What this data cannot prove"
  card.
- **Cursor action:** Point at the four unmeasured-cohort lines in "What we
  could not measure" (1–6h, 6–24h, 1–7d, 7–30d — each `not measured (n=0)`),
  then at the "Cross-sectional, not longitudinal" and "Pool death is not
  token death" lines in "What this data cannot prove".
- **Must be in frame:** the "What we could not measure" list.
- **Verbatim narration:**
  > "The weakest point, stated plainly: this is one cross-sectional
  > snapshot, one age slice, four gaps. It compares pools of different ages
  > at one instant — it does not follow the same pools over time, and pool
  > death is not token death. The site proves the method and the integrity,
  > not the insight, until the live snapshot lands."
- **Numbers visible on screen:** four gaps (n=0 each). "Pool death is not
  token death" is the site's own wording (§5.8) — it is not a banned phrase.
- **Do not:** soften the limits, promise the live fetch will confirm a
  cliff, or add any finding the snapshot does not contain.

### Beat 9 — 2:27–2:40 — Close (13s, 40 words — brisk)

- **On-screen visual:** Back to the hero (`header.site-header`): title,
  SAMPLE badge, hero finding (Scenario C headline).
- **Cursor action:** Still. Mouse parked off to the side.
- **Must be in frame:** SAMPLE badge + hero finding text
  ("We could not measure a curve in this snapshot.").
- **Verbatim narration:**
  > "Hour Zero — is the share alive already much lower by age 1 to 6 hours
  > than at 0 to 1 hour? We could not measure a curve in this snapshot. The
  > method is ready. Built for the Long Tail Hackathon."
- **Numbers visible on screen:** none spoken; the hero's 60.0% / n=30 are
  context only.
- **Do not:** answer the question — it is a question, not a claim. Do not
  say "decided in the first hour" as a statement about any token's fate.

## Recording rules

- **One continuous capture per beat.** Start recording, deliver the whole
  beat in one take, stop. No jump cuts inside a beat. If a beat is flubbed,
  re-record that whole beat — do not splice sentences.
- **Slow, deliberate mouse.** Move the cursor, pause, then speak the number
  it points at. Never chase the cursor with the voiceover.
- **Numbers read off the live chart/table, never from memory.** If the
  number on screen differs from the script's "Numbers on screen" box, read
  the screen — and stop after the beat if the difference means the snapshot
  changed (see the freshness gate).
- **Re-record a beat on a misread number — do not patch in editing.** A
  misread percentage, n, or CI invalidates that beat's take.
- **No slides, no B-roll, no stock footage.** The video is a screen capture
  of the live demo site throughout.
- **Do not open the cohort explorer** (`#explorer`) in any beat — individual
  pool/token names are not part of this video.
- **Audio:** one voice, no background music (music would fight the
  word-count budget), no captions burned in over the numbers.
- **Pacing:** full script ≈ 392 words. At 150 wpm ≈ 2:37, at 160 wpm ≈ 2:27
  — inside the 2:40 target. Beats 1, 3, 8, and 9 run hot (165–192 wpm) and
  beat 5 runs cool (~90 wpm); rehearse beats 1/3/8/9 twice before recording.
  Beats 4–5's badge-hold scroll is delivered over the opening line, so beat
  4's 144 wpm budget is preserved.
  **If rehearsal lands over 2:50, cut beats 6–7 first** — never beats 3, 4,
  5 or 8, and never plan to consume the 0:20 slack.

## Upload checklist

- [ ] **Final export timed before upload:** probe the exported file's
      duration (e.g. `ffprobe` / editor timeline). It must be **≤ 2:40**
      (target) and **never over 3:00** (hard limit). Slack to the limit
      must be **≥ 0:20** — i.e. a 2:40 export leaves exactly 0:20; a shorter
      export leaves more. If the export is 2:41–3:00, re-time (trim beats
      6–7) and re-export — do not upload an over-target cut hoping it passes.
- [ ] **Upload to YouTube (unlisted) or Loom.** Title: `Hour Zero — Solana
      pool survival by age (demo)`.
- [ ] **Link viewable by anyone with the link:** no sign-in required, no
      "private" / "restricted" setting. Verify by opening the link in a
      logged-out / private browser window before handing it over.
- [ ] **Watch the uploaded copy once through** and confirm: SAMPLE badge
      visible in beats 1–5, every spoken number matches the number on screen
      at that moment, no "Loading…" frame anywhere, audio in sync.
- [ ] Hand the link to the coordinator for the submission; do not submit
      anything yourself.

## What the video must NOT show or say

- **No curve.** One age slice is a point, not a curve — no line is drawn,
  no trend is described, no interpolation across the hatched band.
- **No cliff.** No first-hour cliff, no "collapse", no drop between cohorts
  (there is no second measured cohort to drop from). Scenario C only.
- **No best/worst venue by 7-day survival.** No venue ranking at all
  (no venue clears n≥20); no 7-day survival figure exists in this snapshot.
- **No "decided in the first hour" as a claim.** The headline question
  ("is the share alive already much lower by age 1–6h than at 0–1h?") is
  asked, never answered. Never state that a token's fate is decided early.
- **No banned phrase from framework §7:** "when tokens die", "tokens die in
  the first hour", "how long tokens live / lifespan", "mortality",
  "death rate", "hazard", "chance of surviving to day 7", "follow cohorts
  from birth", "tokens that survive". (Note: "pool death is not token death"
  is the site's own §5.8 wording and is allowed; "How Solana Tokens Die"
  as a title is banned — the stale Pages deployment still carries it, which
  is one more reason for the freshness gate.)
- **No numbers from any other snapshot:** no 14/20 = 70.0% (fresh sample
  run), no 67.5% (legacy definition, raw n=40), no struck "55%", no
  live-data figures. If live data lands, the whole video is re-recorded.
- **No minute bins, no token names as findings, no trading advice, no
  prediction** ("will survive", "buy/avoid"). No AfterLaunch comparison in
  the video (it belongs in Methodology only, per §4).

## Known site gap (for the coordinator, not the recorder)

The site has SAMPLE badges in the hero, the decay section, and the video
lower-third — but **none in the methodology or provenance sections, and
none in the sticky nav**. Framework §9 requires the badge in frame for
beats 1–5, so beats 4 and 5 above open with a 2-second hero-badge hold as a
workaround. The clean fix is a small frontend change: put a compact SAMPLE
badge in the sticky nav so it is in frame in every beat. If that ships
before recording, drop the 2-second holds from beats 4 and 5.

## Verification log

- 2026-12-09 ~07:40 WIB — storyboard author verified against the local
  `site/` build and `site/data/latest.json` (canonical 2026-12-08 snapshot):
  every script number maps to a rendered on-screen value (table above);
  no banned phrase remains in `VIDEO_SCRIPT.md`; the 112→111, "thousands",
  and chart→sensitivity-table fixes are applied in the script.
- Same check — **live Pages deployment verified STALE** (see the gate
  above): it renders 67.5% / n=40 / pump-fun 26 with the legacy definition
  and no sensitivity table, provenance strip, or Scenario C headline.
  Recording must not start from Pages until the freshness gate passes.
