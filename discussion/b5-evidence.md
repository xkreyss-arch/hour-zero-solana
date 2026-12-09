# B5 Evidence — CoinGecko docs, Bitquery, MemeFees, AfterLaunch, hackathon rules

Researched 9 Dec 2026 (~00:23–00:35 WIB) by the collector/data-engineer
subagent under the user's research authorisation. Every claim below names
its source and check date. Facts are separated from inferences; nothing here
copies a competitor's product or wording — references are for verification
and differentiation only.

Status: B5 was OPEN in the framework (§8). This file supplies the verbatim
guide text, SDK version, and per-fact Bitquery dates it asked for — plus one
material correction (per_page, see §6) that the coordinator must rule on
before the live fetch.

---

## 1. CoinGecko Megafilter guide — verbatim Pool Age text (B5a)

Source: https://www.coingecko.com/learn/megafilter-endpoint
Published 2025-04-17T13:49:54Z, updated 2025-09-28T10:45:41Z. Fetched 9 Dec 2026.

Verbatim (Pool Age filter list):

> - **Pool Age**: pool_created_hour_min, pool_created_hour_max

Verbatim (worked example, pool age + sort):

> `/v3/onchain/pools/megafilter?page=1&networks=solana&dexes=raydium,orca,meteora&fdv_usd_min=10000&fdv_usd_max=1000000&h24_volume_usd_min=50000&pool_created_hour_min=24`

> `/v3/onchain/pools/megafilter?page=1&networks=solana&dexes=raydium,orca,meteora&fdv_usd_min=1000&fdv_usd_max=100000&h24_volume_usd_min=5000&pool_created_hour_max=24&sort=pool_created_at_desc`

Verbatim (route, tier, page size):

> The Megafilter endpoint … can be called via the following route:
> **https://pro-api.coingecko.com/api/v3/onchain/pools/megafilter**

> The Megafilter is a premium endpoint, and it's available on the Analyst tier or above.

> Remember to paginate accordingly (page=1, page=2, etc.) to get the next set of results, as the Megafilter endpoint will only return 20 records at a time.

Sort options listed in the guide include `pool_created_at_desc`
(under "Pool Data Sorters": `h24_tx_count_desc, h24_volume_usd_desc,
h24_price_change_percentage_desc, pool_created_at_desc`).

## 2. Official TypeScript SDK types (B5a)

Source: https://cdn.jsdelivr.net/npm/@coingecko/coingecko-typescript@2.2.0/resources/onchain/pools/megafilter.d.mts
Fetched 9 Dec 2026 (crawled <1 min before read).

Verbatim parameter descriptions in `MegafilterGetParams`:

- `pool_created_hour_max?: number` — "maximum pool age in hours"
- `pool_created_hour_min?: number` — "minimum pool age in hours"
- `sort?: … | 'pool_created_at_desc'` (default sort is `h6_trending`)
- `include?: string` — available values: `base_token`, `quote_token`, `dex`, `network`
- `page?: number` — "page through results Default value: 1"

Response type confirms `data[]` with `attributes.pool_created_at`,
`reserve_in_usd`, `volume_usd.h24`, `transactions.h24.{buys,sells}`,
and `relationships.{base_token,dex,quote_token}`; `included[]` carries
token `symbol` — i.e. every field the collector reads is in the typed
contract.

**SDK version status (inference + fact):** 2.2.0 is the version the
framework cites. It is NOT current. Multiple sources checked 9 Dec 2026
(npm.io, SatoHub, AnchorTerminal) agree the latest release is **9.1.0,
published 2026-11-16** (9.0.0 on 2026-11-03; 8.3.0 on 2026-10-20 added
"pools-megafilter params"). The framework's B5 citation should be updated
to 9.1.0 and its megafilter types re-checked. I did NOT fetch the 9.1.0
types file in this pass, so whether 9.1.0 adds a `per_page` parameter is
**unverified** — see §6.

## 3. CoinGecko reference docs — onchain patterns

Source: https://docs.coingecko.com/docs/querying-onchain-data.md
Fetched 9 Dec 2026. Source: https://docs.coingecko.com/reference/pools-megafilter
(page updated 2026-11-23T05:55:50Z), fetched 9 Dec 2026.

Verbatim (Common Patterns table):

> | **Launchpad data** | Use [/pools/megafilter](https://docs.coingecko.com/reference/pools-megafilter.md) Set `sort=pool_created_at_desc` and filter by DEX |

The reference page's example response shows the same pool object shape
(`pool_created_at`, `reserve_in_usd`, `volume_usd.h24`,
`transactions.h24`, `relationships.dex.id`) the collector consumes.
The fetched reference text lists no `per_page` parameter (see §6).

## 4. Analyst plan limits (B5, framework §5.6)

Source: https://www.coingecko.com/en/api/acquisition/entry-plans (CoinGecko's
own pricing page; cached copy crawled 315 days ago, Indonesian locale) plus
independent checks dated Nov–Dec 2026 (fincodelabs, checked 26 Nov 2026;
blog.sandbase.ai, checked 18 Nov 2026; costbench, checked 21 Nov 2026;
inferse, checked 2 Dec 2026). All agree:

- **Analyst: $129/month, or $103.20/month billed annually; 500,000 call
  credits/month; 500 requests/minute; 70–90+ endpoints; history from 2013;
  exclusive (onchain) endpoints.**
- Megafilter is Analyst-tier-or-above (guide, §1 above).

Framework §5.6 ("Analyst plan 500,000 call credits/month, 500 RPM")
is **verified**. Live snapshot cost at 25 calls = 0.005% of the monthly
allowance (unchanged). Note: CoinGecko counts one successful call as one
credit regardless of response size (per secondary sources; not confirmed
from the official page text I read).

## 5. Bitquery article — per-fact dates (B5b)

Source: https://www.bitquery.io/investigations/solana-launchpad-year
Title: "Pump.fun: 1 in 58 Coins Graduate, 79% Die After Day One".
Fetched 9 Dec 2026. Data window stated throughout: **1 Nov 2025–7 Oct 2026**;
method section: "Figures measured from Solana trades, 1 November 2025 to
7 October 2026, **checked on 10 October 2026**." No separate publication
date is shown on the page; use **10 Oct 2026** as the date anchor.

Each framework §3 High fact, mapped:

| Framework §3 fact | Bitquery text (verbatim / close paraphrase) | Status |
|---|---|---|
| ~32,000 new Solana tokens trade on a median day; 11.5M new tokens, 1 Nov 2025–7 Oct 2026 | "11.5 million new tokens traded on Solana from 1 November 2025 to 7 October 2026, about 32,000 on the median day." | VERIFIED |
| Half of Pump.fun launches have their last trade within ~3 minutes | "Half of all Pump.fun launches had their last trade within about 3 minutes of their first, and a third were finished inside a minute." | VERIFIED |
| 79% never trade after launch day | "79% of Pump.fun coins never traded after launch day." (table: 8,984,141 Pump.fun coins, 79% "traded on launch day only") | VERIFIED |
| 1 in 58 graduate | "1 in 58 Pump.fun launches graduated to a full trading pool." | VERIFIED |
| Pump.fun made 78% of all new Solana tokens; share 65% (Nov 2025) → 90% (Aug 2026) | "Pump.fun's share of new tokens rose from 65% in November to 90% in August." / "it made 78% of all new tokens over the 11 months." | VERIFIED |
| Meteora DBC 10%, Raydium LaunchLab 4% (context, not in §3) | FAQ: "Meteora's DBC made 10% and Raydium's LaunchLab 4%." | VERIFIED (extra) |

Extra facts from the same article (not in §3; usable as context, not as
Hour Zero claims): Meteora DBC graduates 75% of its coins ("35% of all
its coins on a single trade"); 451,402 curve-skip pools to 5 Jul 2026,
"99% were later emptied", median 12 minutes to first withdrawal; 1 in 437
Pump.fun coins still had ten trades in its fifth week. Method limits the
article itself states: full-history archive misses ~1.6% of blocks;
Pump.fun v2 trades missing 7–26 May 2026; v3 trades missing from 7 Oct
2026 15:45 UTC; Meteora DBC transfer-hook coins after June 2026 are a
floor; survival counts trades, not holders or price.

## 6. ⚠️ MATERIAL CORRECTION — `per_page` is NOT a documented megafilter parameter

**Fact:** the Megafilter guide (§1), the SDK 2.2.0 types (§2), the
reference docs (§3), the readme.io reference ("This endpoint returns up
to 20 pools per page. Use the `page` param to navigate more results"),
and the coins-megafilter reference ("Returns up to 20 coins per page")
all agree: **megafilter returns 20 records per page and exposes only
`page`, not `per_page`. No `per_page` parameter appears in any of these
sources.**

**What this breaks (inference, to be confirmed on the first live call):**
the framework (§5.4/§5.6, incl. nit N-4) and `scripts/collect.py` as
fixed this session assume `per_page=25` → 125 raw/cohort over 5 pages.
If the API ignores `per_page`, 5 pages yield **100 raw/cohort**, and
dedup (keep-last) can net **below 100** — and below the n=100 target,
possibly below n=30 only in pathological cases. Worse, the collector's
stop condition is `len(items) < LIVE_PER_PAGE (25)`: a 20-item page
would satisfy `20 < 25` and **stop after page 1 of every cohort (20 raw
each)**. That interaction must be fixed before the live run.

**Recommended coordinator ruling (not applied — research turn only):**
(a) verify on the first live probe whether `per_page=25` is honoured
(returned page size tells you immediately); (b) if not honoured, change
the collector to pages 1–6 or 1–7 at 20/page (120–140 raw/cohort) and
change the stop condition to `len(items) < 20`; (c) update framework
§5.4/§5.6 and the snapshot note to the corrected arithmetic. Do NOT
assume `per_page` works — the docs say otherwise.

## 7. MemeFees method (B5c)

Source: https://memefees.com/research/memecoin-survival-2026
Fetched 9 Dec 2026. Data version **2026-12-09** (snapshot 2026-12-09
00:06 UTC, last ingest 00:05 UTC); published 1 Oct 2026; definitions
version 2026-10-01.2. Suggested citation (verbatim from the page):
"MemeFees (2026). Memecoin survival study 2026 (data version 2026-12-09).
https://memefees.com/research/memecoin-survival-2026" — data licensed
CC BY 4.0.

Live numbers at data version 2026-12-09 (graduations 3 Sep–8 Dec 2026):

- **1h: 25.8% of 64,576** still at/above graduation market cap
  (pump.fun 25.8% of 63,313, median 0.14×)
- **24h: 8.5% of 63,951** (pump.fun 8.4% of 62,699, median 0.04×)
- **7d: 4.0% of 20,499** (graduations to 2 Dec 2026; 69,123 checks found
  no pool — "More checks found no pool than found a price")

**Correction to framework §3:** it says "n≈64,523 at 1h". The live page
says **n=64,576 at 1h** (data version 2026-12-09). Update the figure and
attach the data-version date; the 25.8% itself is unchanged.

Method (verbatim essence): "A token survives a check when its market cap
is at or above its graduation market cap." Graduations from launchpad
feeds + Jupiter, read every 5 min; follow-up caps from DexScreener.
Exclusions: graduation market cap under $1,000 excluded; **Meteora DBC
left out of every total**; missing check = excluded, not failed. "A rate
needs at least 30 measured tokens." Graduates only — "Most launches
never graduate, and they are not in these shares." This confirms the
framework §4 differentiation sentence is accurate; keep it.

## 8. Jumpbit wallet figures (framework §3)

Source: https://jumpbit.io/en/resources/research/best-solana-wallets-to-track-live-ranked-by-realised-pnl
"How profitable are Solana wallets? Realised PnL", updated **6 Dec 2026**.
Fetched via search 9 Dec 2026 (page text via search snippets, not a full
page open — treat as snippet-verified).

- "Of about 1.2 to 1.5 million active wallets a month in September and
  October 2026, 21% to 24% made money on closed trades…"
- Table: wallets with 20–3,000 trades: **1,527,919 (September)**;
  **1,203,924 (1–22 October)**. Ledger: dydt's trade ledger, queried
  23 Oct 2026.

Framework §3 ("1.20–1.53M wallets with 20–3,000 trades/month … Sep–Oct
2026 (Jumpbit/dydt ledger, updated 6 Dec 2026)") is **verified**.

Related Jumpbit page (same search): "pump.fun statistics: launches,
graduation, survival" — launches Aug 1–Oct 15 2026, queried 23 Oct 2026:
graduation 2.82% Aug / 3.38% Sep / 2.35% Oct 1–15; last trade ≥1h after
launch 26.0% / 31.4% / 25.8%; ≥24h 15.9% / 17.8% / 11.5%; ≥7d 8.9% /
8.8% / 4.0%. Different window/method from Bitquery's 1-in-58 — do not
mix the two; both are activity-based, not liquidity-based, so neither
substitutes for Hour Zero's reserve-based measure.

## 9. AfterLaunch — live site check (framework §4)

Source: https://wandicavtiaa-eng.github.io/afterlaunch/
Fetched 9 Dec 2026 (crawled 00:11 UTC).

Verbatim definition confirmed:

> "A token counts as **alive** on a day when its pool holds at least
> **$1,000 of liquidity** *and* it recorded **at least one trade** that day."

Confirmed as stated in the framework: survival leaderboard per launchpad
(% alive day 7 and 30 + liquidity half-life), survival curves days 0–30,
per-token drill-down (daily liquidity, alive/dead, day of death, Solscan
link), `collect.py` + `data/live_history.json` accrual, megafilter
`pages 1–5` sorted by `pool_created_at_desc`, and the token-info call:
"`GET /onchain/networks/solana/tokens/{address}/info` | Token metadata;
its GeckoTerminal category ids identify the launchpad for tokens born on
shared bonding-curve infrastructure (e.g. Meteora DBC)". Built 4 Dec 2026
during the hackathon. Framework §4's characterisation is accurate.

**Not verified:** whether the rendered site currently shows live data
values — the text fetch returns the README-style page content, and the
JS-rendered numbers were not visible. Do not cite AfterLaunch live
figures without a rendered-page check.

Other live competitors spotted in the same search (context only, not
framework claims): SatoHub launch-survival page — pump.fun 30-day swap
share 0.1% of 2,110 as of 2026-12-08, with per-launchpad cohort tables
(https://satohub.ai/numbers/launch-survival); Dune query 8714752 exists
(May 2026 cohort, survival at days 30/90, calibrated vs query 7755022) —
search-snippet verified only, page not opened; "Launchpad Survival" page
(mxn-11.github.io) uses a ≥$10,000 reserve bar on sampled tokens.

## 10. Long Tail hackathon rules (official page)

Source: https://superteam.fun/earn/hackathon/long-tail (official)
Fetched 9 Dec 2026. Verbatim: "Build window 1–15 Dec"; "Results 22 Dec";
"$31,250 in USDC, Coingecko API plans worth $90,432 and 8 Seeker phones,
across five tracks and 25 winners"; "5 winners per track"; "Every
registered builder gets free Analyst plan access".

Corroborated by secondary sources (SolanaCompass, SolanaHub.de, Builder
Kit KIT.md): submissions close **15 Dec 2026, 23:59 UTC** (= 16 Dec 06:59
WIB); demo video **at most 3 minutes**; public GitHub repo required;
Analyst API access runs **until 31 Dec 2026**; API-access form closes
**12 Dec 2026, 23:59 UTC**. Tracks are now FIVE (Analytics, Data & Media;
AI Agents; Consumer Apps; Trading & Financial Markets; Seeker Mobile Apps)
— the Seeker track was added 4 Dec 2026, so older "four tracks / $25,000
USDC" figures are superseded by the official page's $31,250 / five tracks.
Use the official page for any prize/track claim.

## 11. What is still open / not verified

- Whether the live megafilter honours `per_page` (§6) — decidable on the
  first live call (page size in the response); blocked until the vault
  403 is resolved (see collector report, same session).
- Whether SDK 9.1.0's megafilter types add `per_page` or new filters
  (v8.3.0 added "pools-megafilter params"; changelog 22 Jan 2026 added
  price-change filters for megafilter) — types file not fetched.
- AfterLaunch live data values (§9) — needs a rendered-page check.
- Dune 8714752 page contents — snippet-verified only.
- Jumpbit wallet page — snippet-verified only (search result, not a full
  page open).
- The `total` response header on megafilter (coins-megafilter reference
  mentions one for coins) — unknown for pools; would let the collector
  know the true cohort size before paging.

## 12. B5 close-out checklist for the coordinator

- [ ] Paste §1 verbatim Pool Age text + guide URL + published/updated
      dates into framework §3/§5.6 and the §5.8 methodology text.
- [ ] Update SDK citation 2.2.0 → 9.1.0 (2026-11-16); re-check 9.1.0
      megafilter types for `per_page`.
- [ ] Rule on §6 (`per_page` correction): probe live, then fix collector
      page count + stop condition + framework arithmetic.
- [ ] Update MemeFees 1h n 64,523 → 64,576 (data version 2026-12-09).
- [ ] Attach Bitquery date anchor 10 Oct 2026 (window 1 Nov 2025–7 Oct 2026)
      to each §3 High fact.
- [ ] Attach Jumpbit date anchor 6 Dec 2026 to the wallets fact.
- [ ] Update hackathon prize/track figures to the official page ($31,250
      USDC, five tracks, 25 winners) wherever the old $25,000/four-track
      figures appear.
