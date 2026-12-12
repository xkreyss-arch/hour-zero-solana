# Hour Zero — Improvement Round 2: Page Edit-Down + Shareability + Solana Depth

Date: 12 Dec 2026. Deadline 15 Dec 2026 23:59 UTC. Scope owned: `site/`,
`README.md`, `screenshots/`. `data/` and `scripts/` untouched (parallel
replication/panels work integrates after). Nothing committed or pushed.

## Before / after measurements (headless Chromium, served over HTTP)

| Metric @1280×800 | Before | After | Δ |
|---|---:|---:|---:|
| Page height | 12,983 px | 6,861 px | −47% |
| Visible words (rendered `innerText`) | 12,625 | 3,208 | −75% |
| Top-level `<section>`s | 7 | 5 | decay, followup, replication, methodology, appendix |
| Tables | 9 | 10 | +1 Solana panel; 6 of 10 now inside collapsed `<details>` |
| `<details>` | 1 | 7 | exact-values, sensitivity, method cards, provenance, venues, explorer (+ endpoints) |
| Hero height | 549 px | 549 px | unchanged — quotable line already led |
| Chart SVG top | y=721 px | y=721 px | in first viewport (<800) |
| Page height @390 / @360 | 21,983 / 23,308 px | 12,520 / 13,362 px | −43% |

Visible-word count drops because collapsed appendix content is out of
`innerText` until opened — that is the point: data stays one click away,
the story reads first. Nothing was deleted from the DOM.

## What was cut / collapsed

Story order is now: hero (one-line quotable finding: "65 hours later, only
4 of 489 pools still clear the alive bar… And no first-hour cliff in either
snapshot") → #decay chart → #followup (incl. Solana depth) → #replication →
#methodology → #appendix. Nav: Curve / 65 h later / Replication / Method /
Appendix.

Collapsed into `<details>` (accessible, deep-linkable — nav/deep-link JS
opens a targeted `<details>` and focuses its summary):
- Exact-values table + cohort checklist (was ~half the decay section).
- Sensitivity table under replication.
- Methodology card grid (AfterLaunch/MemeFees comparisons, definitions,
  sample sizes, endpoints, threshold-sensitivity card). The "how we
  measured" blockquote, "what we could not measure", "cite this" and
  "what this data cannot prove" stay visible.
- Appendix section: provenance, venue leaderboard (+ full venue table),
  cohort explorer (489 rows + Solscan links) — demoted from equal billing.

Cut / de-duplicated (disclosures kept exactly once, prominently):
- Duplicate Active-Alive definition paragraph under the chart (definition
  lives in chart reading + hero + methodology).
- Decay intro trimmed; Gate 0, non-monotone +23pp, "not measured ≠ 0%"
  kept.
- Hero finding trimmed (median-reserve detail now only in follow-up panel);
  all numbers, CIs, 18/5 clarification, mixed-age 2.7–9.7d, 3/222,
  297/489 ≥$1k, 22 graduated/migrated, birth-slice and 0/89 qualifications
  kept in the hero.
- Hardcoded 423/489 (86.5%) removed from venue disclaimer and methodology
  bullet — now computed once in the Solana panel, referenced elsewhere.
- Sensitivity intro "where the curve collapses" → "no first-hour cliff
  appears" (rendered DOM: "collapse" 0×, "LIVE" 0×).

## Solana depth panel (existing data only, recomputed in app.js)

One tight panel at the end of #followup ("Solana depth — launchpads &
graduation"), computed from per-pool rows at render time — no hardcoded
numbers. Launchpad via `LAUNCHPAD_MAP` {pump-fun, raydium-launchlab,
letsbonk-fun, stonkfun}; meteora-dbc and all other venues = unknown/AMM.
Percentages only at n≥30; smaller rows show counts with "% withheld".

| Launchpad (venue) | Pools S1 | Active-Alive S1 | Graduated/migrated | Active-Alive re-check |
|---|---:|---:|---:|---:|
| Pump.fun (pump-fun) | 414 (84.7%) | 49.8% (206/414) | 2.7% (11/414) | 0.2% (1/414) |
| Raydium LaunchLab | 3 | 2/3 withheld | 0/3 | 0/3 |
| LetsBonk.fun | 4 | 0/4 withheld | 0/4 | 0/4 |
| Stonk.fun (stonkfun) | 2 | 2/2 withheld | 0/2 | 0/2 |
| Unknown / AMM (pumpswap 26, meteora-damm-v2 23, meteora-dbc 14, meteora 2, raydium 1) | 66 (13.5%) | 18.2% (12/66) | 16.7% (11/66) | 4.5% (3/66) |

Headline: known-launchpad share **423/489 = 86.5%**; no launchpad ranking
(venue-level attribution, all non-Pump.fun rows below n≥30). Graduation
from the longitudinal check: **22/489 (4.5%)** `launchpad_completed=true`
with migrated destination (11 pump-fun + 11 meteora-dbc); in the birth
pool 0/22 still cleared the alive bar and 0/22 held ≥$1,000.
Sources: `site/data/latest.json` (venue per pool) +
`site/data/followup-20261211T181545Z.json` (graduation/migration per
pool), independently recomputed in Python before wiring — identical.

## Shareability

- `site/og-card.png` — 1200×630, 78,008 bytes, rendered with PIL from the
  real data (Snapshot 1 cohort k/n + Wilson CIs from `site/data/latest.json`,
  4/489 + CI from the follow-up summary): quotable finding left, real
  58.0/46.0/69.0/49.0/0.0% curve with CI band right, 0/89 qualification on
  the card. Visually inspected.
- Meta wired to the GitHub Pages absolute URL
  `https://xkreyss-arch.github.io/hour-zero-solana/og-card.png` for both
  `og:image` and `twitter:image`, plus `og:image:width/height` (1200/630)
  and alt text. Verified present in served HTML. Note for integration:
  the URL resolves only after `site/og-card.png` is published to gh-pages
  root (same step that publishes the site) — not done here, per no-push.

## README

Reordered "What the site shows" to the new story order with appendix
collapsed; added Solana-depth paragraph (423/489, 22 graduated, 0/22) and
OG-card note; trimmed intro/run-it/threshold prose. "How CoinGecko API is
used" and "How Solana is used" kept; honest stamps kept; no LIVE claims
(only "Nothing here is a live feed"). 2,469 → 2,608 words (growth is the
new Solana section; everything else tightened).

## Verification (headless Chromium 1187, Playwright-core)

- 1280×800 / 390×844 / 360×740: **0 console errors, 0 page errors,
  0 horizontal overflow** at every width.
- Mobile curve fully visible at 390 and 360: all five labels
  (58.0/46.0/69.0/49.0/0.0%), zero SVG text outside SVG/viewport.
- Contrast (computed from CSS vars): ink/cream 15.12, muted/cream 6.54,
  muted/white 7.25, green/white 6.60, green/cream 5.95, amber/white 7.82,
  link/cream 7.06, muted/panel-2 6.04 — all ≥4.5:1.
- `prefers-reduced-motion` emulated: scroll-behavior auto, 0 animations.
- Skip link: first Tab → skip link, Enter → `#main` focused. Appendix nav
  → `#appendix`, heading focused. Opening venues/explorer details renders
  9 + 9 venue rows, 489 pool rows, 5 provenance rows, 5 exact-value rows.
- Offline: no CDN/external resources in index.html/app.js/style.css
  (only outbound links + meta URLs); vanilla JS+SVG unchanged.
- Fresh screenshots: `screenshots/desktop-hero.png` (1280×800),
  `screenshots/desktop-chart-clean.png` (1280×800),
  `screenshots/mobile-hero.png` (390×844) — visually inspected.
  (`desktop-explorer.png` / `desktop-leaderboard.png` are stale — those
  sections are now collapsed appendix; integration may refresh or drop.)

## Video v4 frames made stale by this round (not re-rendered here)

- `v3-hero.png` (Beat 1/2): nav now Curve/65 h later/Replication/Method/
  Appendix; hero finding text trimmed (median-reserve clause removed).
- `v3-chart.png` (Beat 3): nav changed; chart itself unchanged.
- `v3-prov.png` (Beat 5): provenance is now a collapsed appendix
  `<details>` — frame must open it or re-shoot.
- `v3-sensitivity.png`: sensitivity table now collapsed under replication.
- `v3-method.png` / `v3-limits.png` (Beats 4/8): method card grid
  collapsed; methodology now sits before the appendix.
- `v3-followup.png` / `v3-replication.png`: top of panel unchanged, but
  follow-up gained the Solana panel below and replication's sensitivity
  collapsed — stale only if the frame scrolls that far.
