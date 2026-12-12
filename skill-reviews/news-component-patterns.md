# News-site component patterns — study and Hour Zero application

Studied 12 Dec 2026 at the user's request ("pelajari pola button, headline
dll lalu buat menggunakan repo skill yang unslop dan kawan kawannya").
Companion to `news-palette-study.md` (colour) and `design-references.md`
(charts/tables). Skills applied, in authority order: **unslop** (lead),
impeccable, emil-design-eng, frontend-design, taste-design; guardrails
accessibility-wcag + data-visualization-discipline.

**Evidence quality.** FT Origami/o3, Guardian Source, BBC GEL, Economist
Marber tokens, Reuters Graphics components, OWID Grapher are published
design systems. NYT/Upshot, Bloomberg, WSJ, AP, Vox values marked † are
production-CSS/computed-style extractions — observed, dated,
template-dependent, not house tokens.

## Direction (unslop five lines)

- **Product.** A forensic data story: how Solana pools die, measured from
  frozen CoinGecko snapshots, for researchers and hackathon judges.
- **Character.** Exact, unsentimental, print-disciplined.
- **World.** The broadsheet data desk: newsprint rules, bylines, source
  lines, one accent spent on the finding.
- **Moments.** The hero finding + funnel/forest charts carry the colour
  (alive-green, amber qualification); all chrome stays ink/grey.
- **Signature.** The heavy ink section rule + serif action headline +
  "Source:" line under every figure — a newspaper that happens to be a
  dataset.

## Buttons / CTA

| Site | Shape | Primary vs secondary | Type | Hover |
|---|---|---|---|---|
| FT | 28–44px high, **2px radius** | Teal primary; secondary outline/ghost. **Origami rule: ≤1 primary per page area** | Metric 12–16px/700, sentence case | Darker fill, .15–.3s |
| NYT† | **3px radius**; pill only for share bar | Ink fill primary; white + 1px border default | Franklin 11px/500 uppercase .02em (chrome only) | Border/fill grey shift, .15s |
| Economist† | **0 radius** CTA, 4px small | Chicago blue primary; white + blue outline secondary; red never CTA | 17px/500 sentence case | Darker fill / pale fill |
| Guardian | **Pill 999px, 44px** (the exception); inputs 4px | Navy primary; yellow revenue; tertiary outline; subdued = underlined text | 17px/700 sentence case | Lighter navy; focus ring 3px. "The fewer primaries, the stronger" |
| BBC | **Square, 0 radius** | Black primary; grey secondary; white + 2px black outline | Reith 16px/500 sentence case | Fill #3A3C3E, 150–200ms |
| Vox† | **2px radius**, 40–48px; pills only topic chips | Ink primary; yellow brand; white + ink outline secondary | Balto 16px/700 sentence case | Grey fill / invert |
| Bloomberg†/WSJ†/Reuters†/AP† | Square/near-square | One filled subscribe/donate; sign-in stays text | Sentence case (AP/WSJ chrome uppercase) | Darker fill |

**Pattern:** radius **0–4px** at 7/10 sites; Guardian pill is a branded
exception, NYT/Vox pills are confined to share/topic chips. One solid
primary; secondary = outline, pale fill, or text. Labels sentence case
14–17px/500–700. Hover = colour change 150–300ms, never lift/shadow/scale
of the card. **Hour Zero:** radius 2px everywhere; exactly one filled
primary (Copy embed snippet, ink fill); CSV/share downloads become
outline secondary buttons; explorer selects/search square with ink focus.

## Headlines, kickers, bylines

| Site | Headline | Kicker |
|---|---|---|
| FT | Financier serif, ~40px hero, lh 1.1, weight ~400 | Topic tag, Metric sans, sentence case, claret |
| NYT/Upshot† | Cheltenham serif 40/46, 700; dek 23/30 light | Franklin 11–14px uppercase 700, .02–.05em; LIVE red |
| Economist† | Serif **400** — hierarchy by size, not bold; 40–46px | Fly title: sans 15px/500 **sentence case**, often red |
| Guardian | GH Headline serif 42px/1.15, 500 | Inline before headline, same face, 700, pillar colour |
| BBC | Reith Serif 500, ~40/48, −0.02em | Sans 14px/800 uppercase +.7px; GEL generally avoids all-caps |
| Reuters/AP/Vox/Bloomberg | Sans headlines, compensated by 700 weight + lh 1.0–1.2 | Section label / mono eyebrow 12px uppercase .06em (Vox) |
| OWID | Playfair display, Lato body | No kicker; chart title → subtitle only |

**Patterns:** serif headline + sans furniture is the broadsheet default
(7/11); serif headline weight is restrained (400–500, NYT 700 the
exception) — size and position do hierarchy. Action titles state the
finding as a sentence; subtitle carries measure/unit/window. Kickers have
three grammars (tracked uppercase sans / sentence-case fly title / inline
coloured serif) and are confined to 11–15px — tracked uppercase
*everywhere* is the slop tell, tracked uppercase *only on the kicker* is
the news pattern. Byline = small sans, name bold, date grey; dateline in
the byline block or caps-city opening the lede.
**Hour Zero:** serif display stack for h1/h2/stat values/chart action
title (system serif, no webfont dependency), weight 600 max, tight
leading; eyebrow becomes a sentence-case fly title (no tracking, no
uppercase); snapshot stamp reads as the dateline/source line.

## Section rules, nav, badges, links

- **Heavy rule = brand, once per section.** Economist: short red flag
  40×6px + 3px black/red rule atop front blocks. NYT: thick-over-thin
  double masthead rule. BBC: 4px red only under active nav. Everyone
  else: 1px grey hairline (#D9D9D9–#E9E9E9) + whitespace. Full-width
  coloured bars are not the norm. **Hour Zero:** 3px ink rule above each
  main section head; card borders demoted to a single top hairline.
- **Nav/masthead** identity is typographic: centred wordmark + section
  row (NYT/WSJ/BBC) or left logo + sparse sections + one CTA
  (FT/Economist/Vox). Active = bar/colour/weight, never a filled rounded
  tab. **Hour Zero:** sticky nav stays text links, hover = inset ink
  underline bar, no pill backgrounds.
- **Badges:** LIVE is red text + dot or a red kicker (NYT/BBC/Guardian),
  filled badges small and square-ish, reserved for live/breaking. Labels
  encode section/status — no decorative pastel chips. **Hour Zero:**
  status pills stay semantic-only (alive/qualified/not-measured), square,
  quiet; snapshot stamp is a dateline, not a badge.
- **Links, two legitimate families:** (a) ink text + 1px muted underline,
  offset ~.1em (NYT/Guardian/BBC; Vox highlight variant), or (b) one
  muted functional colour (FT teal, Economist/WSJ blue). **Hour Zero:**
  family (a) — ink + muted underline, blue only on hover — so green/amber
  remain the only hues with jobs.

## Stats, tables, captions, spacing

- **Stat = number first, sentence label below** (FT BigNumber is the
  clearest spec). Tabular/lining figures whenever numbers stack.
  **Hour Zero:** stat cards lose their boxes; heavy top rule, serif
  tabular value, label below — a newspaper key-figure, not a SaaS KPI card.
- **Table header:** small sans, medium/bold, aligned with its column,
  unit stated once, 1px–2px rule under header, no zebra/vertical grid.
  Sentence case in editorial tables (Bloomberg terminal uppercase is the
  exception). **Hour Zero:** thead drops uppercase/tracking, ink text,
  2px ink rule under header, hairline rows.
- **Caption/source:** 12–14px sans, grey #545658–#707070, directly below
  the visual; chart source is its own footer line starting "Source:",
  "Note:" above it when methodology matters (Reuters/OWID/FT/Economist).
  **Hour Zero:** attribution lines lose the ▸ glyph and read as source
  lines; chart-source already follows the pattern.
- **Spacing:** gutters 20–24px, section gaps 24–56px reinforced by a
  rule, article measure 600–700px, 4px base scale everywhere.
  **Hour Zero:** already on a 4px rhythm; section padding opened to
  news rhythm (rule + 20px), measure stays ≤68ch.

## Slop audit of the pre-rebuild page (unslop signs found)

1. Eyebrow tracked uppercase 0.14em — template chrome (news confines
   tracking to ≤.06em kickers, or uses sentence-case fly titles).
2. Uppercase tracked labels repeated: thead, provenance dt, chart-reading
   dt — tracked uppercase everywhere.
3. Stat values weight 800 in identical bordered cards — SaaS KPI kit.
4. Every surface a bordered white card (hero, stats, charts, method,
   appendix) — card-and-shadow school; news uses rules + whitespace.
5. Blue links + blue-ish slate tint + green + amber — accent with no
   single job.
6. Decorative glyphs: attribution "▸", scroll-cue "scroll →" pill.
7. Nav links with pill hover backgrounds — filled-tab chrome.
8. Caption band filled panel-2 — furniture louder than the figure.

Not slop, kept: radius 2px, one semantic green + one amber, tabular
numerals, action titles, source lines, no gradients/glows/emoji,
reduced-motion handling, skip links, visible focus.

## Sources

FT o3/Origami https://socket.dev/npm/package/@financial-times/o3-editorial-typography ·
Guardian Source https://www.theguardian.design/2a1e5182b/p/435225-button/b/2a1e5182b ·
BBC GEL https://bbc.github.io/gel/foundations/typography/ ·
Economist Marber† https://brands.nickharty.com/the-economist ·
NYT† https://brands.nickharty.com/new-york-times ·
Reuters Graphics https://reuters-graphics.github.io/graphics-svelte-components/components/headline/ ·
AP Maple https://www.eitangoldstein.com/work/maple-ap-news-design-system ·
Vox Overtone https://www.nancopeland.com/overtone-design-system/ ·
Bloomberg† https://www.webdesignhot.com/design.md/bloomberg/ ·
WSJ fonts https://mattstromawn.com/writing/wsjfonts/ ·
OWID Grapher https://docs.owid.io/projects/grapher/schema-reference/
(accessed 12 Dec 2026; † = production extraction, not house token)
