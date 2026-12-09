# Skill review: README rewrite + humanize — Hour Zero

Date: 10 Dec 2026. Reviewer: README + COPY lead (subagent).
Skills read in full before work: `~/workspace/custom-skills/readme-writer/SKILL.md`
(+ `evals/evals.json`) and `~/workspace/custom-skills/humanize/SKILL.md`
(+ `references/research.md`).

## readme-writer — what changed

Full rewrite of `README.md` (123 lines, one `#` H1). Old README replaced in
place; no numbers, CIs, or B1 headline meaning changed. All figures
re-verified against `data/latest.json` before writing (see Verification).

- `README.md:1-11` — Hero: name, one-line tagline naming the stakes ("Do new
  Solana pools die in the first hour?"), live demo + repo links, two shields.io
  badges (Live, Data by CoinGecko API). No awards row: nothing has been won.
  No demo poster: there is no YouTube URL, so the repo's `demo-video.mp4`
  is linked as a file instead of a faked poster. No license badge: the repo
  has no LICENSE file. No team cards: no verified handles beyond the repo
  owner.
- `README.md:13-27` — "What the snapshot found": B1 headline first (no
  first-hour cliff, 58.0% vs 46.0%, 12-point gap, overlapping Wilson CIs),
  the non-monotone rise (23 points to 69.0%), the 49-point step into 7-30d
  with the single 2.6-minute-slice qualification, and a 5-row cohort table
  (n, %, Wilson 95% CI). Active-Alive definition stated with the table.
- `README.md:29-42` — "Run it": cold clone, serve, open. Cold clone to
  rendered page about 5 seconds, measured 10 Dec 2026 (QA B1). Keeps the
  serve-it-don't-double-click note, shortened.
- `README.md:44-61` — "How CoinGecko API is used": endpoints table
  (megafilter Pro, new_pools keyless sample), attribution, no key in the
  browser, plus a small Mermaid flow (API to collector to JSON to site).
- `README.md:63-67` — "How Solana is used": Solana DEX pools, Solana
  tokens, network id `solana`, Solscan links, no wallet, read-only.
- `README.md:69-76` — "What the site shows": decay curve, venue leaderboard
  (Pump.fun benchmark row: 414 pools, 84.7%, 57.6% alive at 0-1h, n=85,
  CI 47.0-67.6%), cohort explorer, methodology. Per-token line included
  (222/473, 46.9%, CI 42.5-51.4%).
- `README.md:78-88` — "How to read the numbers": suppression rules
  (cohort % n>=30, venue % n>=10, ranked n>=30, medians n>=10), the three
  limits (cross-sectional, survivorship bias, pool death is not token
  death), and the threshold sensitivity ($9.96 / $10.35, 1 pool binds the
  2-trade bar).
- `README.md:90-105` — "Collect fresh data": live collect and sample mode
  with the `--sample` overwrite guard (exit 2) and `--force`.
- `README.md:107-123` — "Files" tree and "Built during the hackathon"
  (from scratch, 1-15 Dec 2026; Kit used only to learn endpoints).

## humanize — what changed

Applied to every line of the new README and to the site strings below.
Gate counts on the finished README, counted from the file, not from memory:

- Em dashes: 0. Semicolons: 0 (two found in drafting, both split into
  plain sentences). Curly quotes/apostrophes: 0. Banned vocabulary
  (delve, leverage, utilize, robust, comprehensive, streamline,
  furthermore, moreover, "it is important to note", "not just", "in
  conclusion"): 0 hits.
- Sentence case headings throughout ("What the snapshot found",
  "How CoinGecko API is used"). Plain verbs, specific numbers instead of
  adjectives. No filler, no templated phrasing, no closing summary.
- One deliberate keep: "not significant" stays, because it is the
  statistical claim (overlapping CIs), not a hedge. It matches the frozen
  B1 wording on the site.

## Site copy — three fixed bugs

Note on provenance: my first read of these files (start of this task)
showed the old strings below. When I went to edit them, the edits failed:
the parallel redesign had already landed the same fixes in the uncommitted
working tree. I did not re-edit the strings. I verified each fix against
`git diff` and against a live render instead. Before/after is from the diff.

1. Hero subtitle — `site/index.html:35-36`.
   - Before: "Hour Zero: what happens in the first hour after launch —
     measured honestly, starting from one age slice."
   - After: "Hour Zero: what happens in the first hour after launch —
     measured honestly, across five age cohorts in a single snapshot."
   - Why: "one age slice" was sample-era wording (n=30, 1 of 5 cohorts).
     The live snapshot measures all five cohorts.
2. Age stat as raw seconds — `site/app.js:121-131` (new `fmtAgeSec`
   helper) + `site/app.js:604-609` (render) + `site/index.html:69`
   (new `#checklist-meta` line).
   - Before: stat card rendered `58–604958s` (`site/app.js`, old
     `setText("stat-age", ... ageRangeSec[0] + "–" + ageRangeSec[1] + "s")`).
   - After: "Pool ages in this snapshot span 58 s – 7 days (youngest to
     oldest pool)." Helper renders seconds as "58 s", minutes, hours, and
     whole days as "7 days", never "7.0 d". Verified live (see below).
3. Age stat label and card — `site/index.html:57-62`.
   - Before: a stat card labelled "age of every pool in snapshot" holding
     the raw-seconds value, plus an "Active-Alive at 0–1h" card.
   - After: the age card is gone. The stat row now shows the cliff pair
     ("share alive, 0–1h → 1–6h", renders "58% → 46%", "Wilson CIs
     overlap") and the largest step ("largest step between cohorts",
     renders "49 pp", "1–7d → 7–30d"). The age range lives in the
     checklist line from fix 2, where a full sentence fits it.

No other strings in `site/index.html` or `site/app.js` were touched by
this task. The B1 hero finding text is unchanged in the diff. Layout and
chart code were not touched.

## Verification

- Numbers recomputed from `data/latest.json` with Python (dedup by pool
  address, Wilson 95%): 0–1h 58.0% CI 48.2–67.2%; 1–6h 46.0% CI
  36.6–55.7%; 6–24h 69.0% CI 59.4–77.2%; 1–7d 49.0% CI 39.4–58.7%;
  7–30d 0.0% CI 0.0–4.1%; Pump.fun 414 pools, 84.7%, 0–1h n=85, 57.6%
  CI 47.0–67.6%; per-token 222/473, 46.9% CI 42.5–51.4%; age range
  58–604958 s; 7–30d window 2026-12-02T01:17:21Z to 01:20:59Z (2.6 min).
- Site served locally (`python3 -m http.server`, port 8123): index.html,
  app.js, data/latest.json all HTTP 200. Served HTML contains the new
  subtitle. `node --check site/app.js` passes.
- `site/app.js` executed in Node against the real `data/latest.json`
  with a minimal DOM shim (`/tmp/render-check.js`, ephemeral): badge
  "LIVE — n=489 pools · 5 OF 5 COHORTS"; B1 finding text renders with
  all frozen numbers intact; checklist-meta renders exactly "Pool ages
  in this snapshot span 58 s – 7 days (youngest to oldest pool).";
  no `stat-age` element remains; decay table, venue board, pool table,
  methodology endpoints, and cite text all render.
- README: exactly one H1; 0 em dashes, 0 semicolons, 0 curly quotes;
  no banned-word hits; all linked local files exist
  (`screenshots/*.png`, `demo-video.mp4`, `scripts/collect.py`,
  `.env.example`, `SPEC.md`, `VIDEO_SCRIPT.md`); default branch is
  `main`, so the demo-video blob URL is correct.
- Not touched, as instructed: `data/latest.json`,
  `discussion/framework-discussion.md`.

## Open item (out of scope, for the parent)

`data/README.md` still describes the old sample snapshot (generated
2026-12-08T22:15:03Z, n=30, 1 of 5 cohorts). It contradicts the live
snapshot the site and README now describe. Left untouched: it lives
under `data/`, and the task forbade touching `data/latest.json` — the
parent should say whether `data/README.md` is in scope for a refresh.
