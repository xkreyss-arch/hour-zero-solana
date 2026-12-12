# Hour Zero — STRICT RE-SCORE 5, Viz/Design Critic (12 Dec 2026)

Evaluation only. Nothing changed. Method: served `site/` locally, headless
Chromium (Playwright build 1187) via CDP, cache disabled, DOM/geometry +
screenshots at 1280×800, 390×844, 360×740, measured independently of the
fix5 report. 0 console/page/log/network errors, 0 horizontal page overflow
at all widths. Previous viz score: **8.2 PASS**. Target avg ≥8.5 — no
inflation applied; fix5's claims and rescore4's predicted gains (items
1–4 → ~8.4–8.5, item 5 → +0.1) are tested against measurement.

## Score: 8.4/10 — Verdict: PASS (not 8.5)

All five cheapest gains from rescore4 **provably landed** — forest is now
fully in the first mobile screen, the page is 6,641px/8.3 screens, the
only visible table fits a phone exactly, decay is capped at 0–80%, and
the age-grid is genuinely interactive (keyboard + click verified). That
is +0.2. It is not 8.5 because part of the gain is concealment rather
than edit (19 collapsed `<details>`, mobile columns `display:none`,
mobile eyebrow/branding hidden), interaction covers 1 of 4 charts, the
page is still 8.3 desktop / 12.8 mobile screens at ~2,277 visible words,
and tables a reader actually opens still pan up to 3.1× on a phone.
Rescore4's 8.4–8.5 prediction for items 1–4 lands at its low end even
with item 5 added, because item 5's scope is narrow. 8.4 = "legible,
edited, shareable, one interactive chart — still a long report, not an
FT-tier visual story."

| Dimension | r4 | **r5** | Evidence in one line |
|---|---:|---:|---|
| Hero / first viewport | 8.5 | **9.0** | Funnel+forest fully in first screen at 1280/390/360; mobile loses eyebrow branding |
| Chart craft (4 visuals) | 8.5 | **8.5** | Decay 0–80% + age-grid band help; age-grid bottom half still empty, funnel slivers unchanged |
| Page architecture / edit | 7.5 | **8.0** | 6,641px / 8.3 scr / ~2,277w; still 2.3× FT words, 19 details hiding content |
| Mobile | 8.0 | **8.5** | Forest above fold, labels ≥10.3px, visible table 1.00×; opened tables pan, columns hidden |
| Typography / visual system | 8.0 | **8.0** | Bold ≤14%, clean system; still generic system sans, dense prose walls |
| Tables | 7.5 | **8.0** | Visible table fits phone; opened replication/appendix tables 1.8–3.1× wide @360 |
| Shareability | 8.5 | **8.5** | OG + 3 qualified chart PNGs + embed; in-page share section is bare text links, no previews |
| Contrast / accessibility / interaction | 8.5 | **8.5** | 8 focusable age-grid points, aria-live readout verified; other 3 charts static, nav 11.52px |

## Measured now vs rescore4 / fix5 claims

| Metric | rescore4 | fix5 claim | **Measured now** |
|---|---:|---:|---:|
| Page @1280 | 7,299px / 9.1 scr / 2,509w | 6,641 / 8.3 / 2,226w | **6,641px / 8.3 scr / 2,277w** ✓ height (word count +51 vs claim, counting method) |
| Page @390 / @360 | 10,230 / 10,598px | 8,930 / 9,471 | **8,930 (10.6 scr) / 9,471 (12.8 scr)** ✓ |
| Forest card @360×740 | y460–718 claimed vs r4 chart y647–848 | fully above fold | **card y460–718, fold 740 ✓** (22px margin; header total 842px, nav y842 below fold) |
| Forest card @390×844 | chart y645–866 | y450–724 | **card y450–724 ✓** (header 849px) |
| Header @360 | 1,037px | 842px | **842px** ✓ (still 1.14 screens; charts fit, nav doesn't) |
| Funnel+forest @1280×800 | y430–600 / y409–602 | — | **unchanged, both fully in viewport** ✓ |
| Min chart label @360 | ≥10.3px | ≥10.3 (11.4/10.9/10.9/10.3) | **funnel 11.4, forest 10.9, age-grid 10.9, decay 10.3** ✓ exact |
| Min chart label @390 | 11.3–12.4px | — | **11.3–12.5px** ✓ |
| Newborn / replication @1280 | 1,969 / 1,463px | 1,616 / 1,006 | **1,616 / 1,006px** ✓ (mobile: 2,389 / 1,693px) |
| Visible tables @360 | 1.7–2.5× wide | story 1.00–1.13× | **only 1 table visible (followup), 1.00× (330/330)** ✓ — rest collapsed |
| Opened tables @360 | — | appendix scrollable by design | **newborn 1.13×, replication-2 1.08×, age-grid 1.00×; but followup venue 2.48×, replication detail 1.84×, sensitivity 3.10×, appendix 1.22–3.06×** |
| Decay axis | 0–100%, top ~25% empty | 0–80% labelled | **0–80% in subtitle + plot; max point 69%, top band gone** ✓ |
| Age-grid band | bottom ~half empty | shaded 36.7–50.8% + annotation | **band + annotation present; annotation right edge x=341 vs card 346 @360 (5px margin, not clipped); 0–20% zone still empty** |
| Interactive | 0 buttons, 0 interactive viz | 8 focusable points + readout | **8 points, tabindex=0/role=button, Enter + click update aria-live readout with exact k/n, %, CI, window — verified live @360** ✓ |
| `<details>` / buttons | 16 / 0 | 19 / 1 | **19 (0 open) / 1 (copy-embed, inside closed details)** ✓ |
| Share PNGs | OG only | funnel/forest/agegrid + embed | **1100×746 / 1100×746 / 1632×948, qualified footers; OG 1200×630 unchanged** ✓ |
| Stat row @360 | 174px, 1+2 | tighter | **144px, 1+2 (332 + 163+163)** ✓ |
| Hero words | 245 @1280 / 199 mobile | — | **242 @1280 / 176 mobile** (eyebrow + qualifier hidden ≤640px) |
| "95% CI" visible | 53× | — | **28×** (collapsed tables excluded) |
| Errors / h-overflow | 0 / 0 | 0 / 0 | **0 / 0 at all widths** ✓ |

Section geometry @1280: followup y792 h1,028 · newborn y1,819 h1,616 ·
replication y3,436 h1,006 · decay y4,441 h1,041 · share y5,483 h152 ·
methodology y5,635 h523 · appendix y6,158 h268.

## What is provably fixed (credit where due)

1. **Mobile hero is complete.** At 360×740 the full finding, stat cards,
   funnel (y296–452) and forest (y460–718) sit in the first screen —
   verified in screenshot, labels ≥10.9px. Rescore4's defect 3 is gone.
2. **The edit survived this time.** 7,299→6,641px and newborn/
   replication shrank by collapsing one table each, with summary hints
   carrying the headline figures (47.6→45.0% · pooled −3.4pp; Δ1h 0.0pp)
   so the collapsed content still informs. No integration regrowth.
3. **Visible mobile tables fit.** Priority columns + `min-width:0`:
   the one visible table is exactly 1.00× @360, and the two newly
   collapsed story tables open at 1.08–1.13×. Rescore4's worst mobile
   surface is fixed for the default reading path.
4. **Interaction is real, not decorative.** Age-grid points are
   focusable `<g>` elements (31px-wide hit area, full-height), Enter/
   click update an `aria-live=polite` readout with exact slice values
   from shipped rows; container role `group` is correct. First
   interactive viz in five rounds.
5. **Share assets exist.** Three chart PNGs with header + qualifier/URL
   footer (age-grid card checked visually: clean, qualified), embed
   snippet with copy button (191×43px) and honest fallback.

## Remaining defects (measured)

### 1. Part of the gain is concealment, and it has costs
19 `<details>` (was 16), all closed; mobile secondary table columns are
`display:none` (unreachable on a phone, not just deprioritised); the
mobile hero hides the eyebrow, so a phone screenshot of the first screen
carries no "Hour Zero / CoinGecko" branding; forest caption qualifier is
hidden ≤640px. The page reads shorter partly because more of it is
behind taps. A judge who opens things finds the length again — opened
tables @360 pan 1.84× (replication detail), 2.48× (launchpad),
3.10× (sensitivity), up to 3.06× (appendix).

### 2. Architecture still caps the score
8.3 desktop / 12.8 mobile screens, ~2,277 visible words (2.3× an FT
visual story). Newborn is still a 145-word intro wall + 1,616px desktop
(2,389px mobile); replication 1,006/1,693px. Headline numbers still
repeat H1 → stat card → funnel/forest → section intro → OG card.
Decay section is 1,041px for one chart whose story the hero partly told.

### 3. Interaction is one chart of four
Decay (the biggest chart, 1,006×491px desktop), forest and funnel have
no hover/tap values; the explorer is still search-only with no
mini-chart. Age-grid readout duplicates the point's aria-label. This is
a first step toward Dune tier, not arrival — rescore4 priced item 5 at
+0.1 for exactly this scope, and that pricing holds.

### 4. Chart polish residuals
Age-grid points span 36.7–50.8% on a 0–60% axis: the shaded band now
explains the range, but the bottom ~third of the plot (0–20%) is still
empty at every width, and mobile point labels crowd (42.5/43.3%
touching @360). Funnel's 5 and 4 remain indistinguishable slivers with
the card's right half empty — honest scale, least ink on the numbers
that matter. Desktop age-grid labels 14.1px still exceed body text.

### 5. Share section + visual system are plain
Share is 152px of bare text links (funnel · forest · age grid · OG
card) with no thumbnails — the PNG quality is invisible until clicked,
and inline links are small tap targets on mobile. System sans
throughout, nav 11.52px with 9px right margin @360, stat-card qualifier
wraps awkwardly ("2 windows +1 / h") @360. Clean, generic — nothing a
judge screenshots for craft alone.

## Honest comparison vs Dune / FT / TradingView tier

Closer again, still not there. FT: chart in first viewport (now true at
every width), legible at 360px (true), ≤~1,000 visible words (here
~2,277), tables that fit phones (true until opened). Dune/TradingView:
interactive exploration (here: 8 points on one chart). What this page
is now: a well-edited, honest, fully legible data report with a
complete mobile hero, real share assets and one interactive chart —
strong PASS for a hackathon slice. Awarding 8.5 would require ignoring
the 12.8-screen mobile length, concealment costs and 1-of-4
interaction. 8.4 is the measured result, +0.2 on rescore4.

## Cheapest remaining gains (in order)

1. **Share thumbnails** (preview the 3 PNGs + OG in the share section,
   ~30min): makes existing assets visible to judges. **+0.05**
2. **Decay hover/tap values** (reuse age-grid pattern, ~1h): interaction
   on the hero-adjacent big chart, not just age-grid. **+0.05**
3. **Opened-table mobile columns** for replication-detail/sensitivity
   (~1h): nothing a reader opens pans >1.3×. **+0.05**
4. **Restore mobile branding** (compact eyebrow line ≤640px, ~10min,
   forest has 22px fold margin @360 — spend ~14px of it). **+0.0–0.05**
5. **Cut newborn intro wall** (145w → ~80w, numbers already in summary
   hint + stat card, ~20min). **+0.05**

Items 1–3 + 5 plausibly reach ~8.5. Beyond that needs a shorter page
or a second interactive surface, not polish.

## Bottom line

Forest above mobile fold: **fixed, measured y460–718 @360×740**. Page:
**6,641px / 8.3 screens / ~2,277 words**. Visible mobile table:
**1.00×**. Decay: **0–80%**. Age-grid: **interactive, verified**.
Remaining: concealment costs (19 details, hidden columns/branding),
opened tables pan to 3.1×, interaction 1-of-4 charts, 2.3× FT word
count, bare share section. Score **8.4/10, PASS** — short of 8.5, and
the gap is now length/interaction-scope, not legibility or mobile hero.
