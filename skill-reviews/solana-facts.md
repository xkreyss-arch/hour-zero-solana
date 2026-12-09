# Solana Facts Audit — Hour Zero (Long Tail Hackathon, Analytics track)

**Auditor:** SOLANA FACTS auditor, Hour Zero
**Date:** 2026-12-10
**Scope:** `site/` (`index.html`, `app.js`), `README.md`, `discussion/framework-discussion.md` (FROZEN — findings only, no edits made).
**Method:** Read `~/workspace/custom-skills/solana/SKILL.md` in full first. Note: the skill is RPC + CoinGecko-free-API tooling (wallet/portfolio/tx/token/NFT/whale/stats/price); it contains no DEX/launchpad reference data, and its helper script (`~/.hermes/skills/blockchain/solana/scripts/solana_client.py`) is not shipped, so the skill was used as documentation/guidance only and none of its commands were run. DEX/launchpad facts were checked against the shipped snapshot itself (`site/data/latest.json`: 489 pools, dex counts verified by script) and public web sources (see Evidence under each finding).
**Result: 9 findings — 3 HIGH, 3 MEDIUM, 3 LOW. No file was edited.**

Live snapshot dex counts (verified from `site/data/latest.json`, `generated_at` 2026-12-09T01:19:59Z):
`pump-fun` 414, `pumpswap` 26, `meteora-damm-v2` 23, `meteora-dbc` 14, `letsbonk-fun` 4, `raydium-launchlab` 3, `meteora` 2, `stonkfun` 2, `raydium` 1. Total 489.

---

## F1 (HIGH) — `meteora-dbc` is mapped to a launchpad, but Meteora DBC is not a launchpad

**Files:** `site/app.js` lines 63–66; `discussion/framework-discussion.md` line 155 (§5.7).

**Exact current text — `site/app.js` lines 63–66:**
```js
  var LAUNCHPAD_MAP = {
    "pump-fun": "Pump.fun",
    "meteora-dbc": "Meteora DBC"
  };
```

**Exact current text — `discussion/framework-discussion.md` line 155 (§5.7):**
> `"Launchpad (where known)" via a static versioned `LAUNCHPAD_MAP` (pump-fun and meteora-dbc map; damm-v2/pumpswap/raydium/orca = unknown/AMM, not launchpad)`

**Problem:** Meteora's Dynamic Bonding Curve (DBC) is a permissionless launch *program* — a shared bonding-curve mechanism that many independent launchpads build on — not a launchpad itself. Meteora's own framing: "Meteora does not run one launchpad; it supplies the parts that launchpads are built from. … A launchpad, which Meteora's docs call a partner, chooses the curve, the fees and the migration settings." Reported DBC-based launchpads include Believe, Bags, Jupiter Studio and daos.fun. A pool whose CoinGecko `dex` is `meteora-dbc` therefore tells you the *curve program*, not which launchpad launched the token — the launchpad is not identifiable from the dex id. The site's venue table currently shows "Meteora DBC" in the "Launchpad (where known)" column for 14 pools (2.9% of the snapshot), which is a false attribution and directly contradicts the site's own disclaimer ("a DEX is never claimed to *be* a launchpad", `site/index.html` lines 154–157).

**Evidence:** Meteora launch-stack write-up (meteoracrypto.finance/launchpad); Bitquery Meteora DBC API docs ("Launchpads including Jupiter Studio and Believe run on it", DBC program `dbcij3LWUppWqq96dh6gJWwBifmcGfLSB5D4DuSMaqN`).

**Exact replacement text — `site/app.js` lines 63–66:**
```js
  var LAUNCHPAD_MAP = {
    "pump-fun": "Pump.fun",
    "raydium-launchlab": "Raydium LaunchLab",
    "letsbonk-fun": "LetsBonk.fun",
    "stonkfun": "Stonk.fun"
  };
```
(And delete the `"meteora-dbc": "Meteora DBC"` entry; `meteora-dbc` then falls through to `"unknown"`, which is the honest value — the launchpad behind a DBC pool varies by partner and is not in the data. If the team prefers to keep the mechanism visible, the column value should read `"unknown (Meteora DBC curve — launchpad varies)"`, not a launchpad name.)

**Exact replacement text — `discussion/framework-discussion.md` line 155 (§5.7), same sentence:**
> `"Launchpad (where known)" via a static versioned `LAUNCHPAD_MAP` (pump-fun, raydium-launchlab, letsbonk-fun and stonkfun map; meteora-dbc = unknown — DBC is a shared bonding-curve program used by many launchpads (Believe, Bags, Jupiter Studio, daos.fun), so the launchpad is not identifiable from the venue; damm-v2/pumpswap/raydium/meteora = unknown/AMM, not launchpad)`

---

## F2 (HIGH) — Three genuine launchpad venues are labelled "unknown"

**Files:** `site/app.js` lines 63–66 (`LAUNCHPAD_MAP` omissions); `discussion/framework-discussion.md` line 155 (§5.7).

**Exact current text — `site/app.js` lines 63–66:** (same `LAUNCHPAD_MAP` block as F1 — only `pump-fun` and `meteora-dbc` are mapped; `raydium-launchlab`, `letsbonk-fun` and `stonkfun` are absent, so `launchpad()` at line 768 returns `"unknown"` for all three.)

**Problem:** Three venues in the live snapshot *are* launchpads, and the map misses all of them (9 pools, 1.8% of the snapshot):
- `raydium-launchlab` (3 pools) — Raydium LaunchLab is Raydium's own token launchpad: a token trades on a bonding curve first, then graduates to a Raydium CPMM pool.
- `letsbonk-fun` (4 pools) — LetsBonk.fun (Bonk.fun) is the BONK community's memecoin launchpad, built in partnership with Raydium.
- `stonkfun` (2 pools) — Stonk.fun is categorised as a Launchpad by DefiLlama's Solana revenue rankings.

**Evidence:** Raydium LaunchLab guides/docs (raydium.io/launchpad; "LaunchLab is Raydium's token launchpad"); LetsBonk.fun reviews (madeonsol.com; "a meme coin launchpad built by the BONK community in partnership with Raydium"); DefiLlama Solana revenue page lists "StonkFun … Launchpad".

**Exact replacement text:** Add the three entries to the map (combined with the F1 fix, the map becomes):
```js
  var LAUNCHPAD_MAP = {
    "pump-fun": "Pump.fun",
    "raydium-launchlab": "Raydium LaunchLab",
    "letsbonk-fun": "LetsBonk.fun",
    "stonkfun": "Stonk.fun"
  };
```
(Caveat for the parent: the `stonkfun` → "Stonk.fun" entry rests on DefiLlama's categorisation; confirm against Stonk.fun's own site/docs before shipping. `raydium-launchlab` and `letsbonk-fun` are confirmed by multiple sources.)

**Exact replacement text — `discussion/framework-discussion.md` line 155 (§5.7):** same replacement sentence as F1 (it lists all four mapped venues).

---

## F3 (HIGH) — Framework value proposition promises "which launchpads survive it" — a question the product cannot answer

**File:** `discussion/framework-discussion.md` line 20 (§1, Value proposition).

**Exact current text:**
> **Value proposition:** Hour Zero turns "most tokens die" into a dated, checkable curve: what share of Solana pools are still alive at 1h, 6h, 24h, 7d and 30d, by venue — so you can see whether the first hour is the cliff, and which launchpads survive it.

**Problem:** This contradicts the product's own binding rule stated three sections later (§5.7, line 155: "venue = DEX, not launchpad") and the site disclaimer (`site/index.html` lines 154–157). The leaderboard ranks DEX venues, not launchpads; launchpad attribution is a separate, mostly-unknown mapping (7 of 9 venue ids unmapped even after the F1/F2 fixes, and `meteora-dbc`/`meteora-damm-v2`/`pumpswap`/`raydium`/`meteora` pools can never yield a launchpad from the venue alone). The product therefore cannot show "which launchpads survive it" — promising that in the positioning brief is a venue/launchpad conflation at the exact place (the value prop) where a judge reads what the product does. Note the neighbouring sentence in §1 ("launchpads can't prove their pools last") is fine as motivation; only the "which launchpads survive it" clause overclaims.

**Exact replacement text:**
> **Value proposition:** Hour Zero turns "most tokens die" into a dated, checkable curve: what share of Solana pools are still alive at 1h, 6h, 24h, 7d and 30d, by venue — so you can see whether the first hour is the cliff, and which DEX venues' pools survive it. (Launchpad survival is not measured: venue is the DEX where a pool trades, not the launchpad that created the token — see §5.7.)

---

## F4 (MEDIUM) — README claims all tokens are "born on Solana launchpads"

**File:** `README.md` lines 80–84 ("How Solana is used").

**Exact current text:**
> Hour Zero is built entirely on **Solana on-chain data**: the pools are Solana
> DEX pools, the tokens are Solana tokens born on Solana launchpads, and
> liquidity/volume are on-chain activity read through CoinGecko's Solana
> onchain endpoints (network id `solana`).

**Problem:** Not all Solana tokens are born on launchpads. Any SPL token can be minted directly (Solana Token Program / Token-2022, no launchpad involved) and listed on a general AMM; the snapshot itself contains plain-AMM pools (`raydium` 1 pool, `meteora` 2 pools) whose tokens need not be launchpad-born, and a `meteora-damm-v2` pool's token may have been launched on any DBC-based platform or elsewhere. "Born on Solana launchpads" as a universal claim about the dataset is false.

**Exact replacement text:**
> Hour Zero is built entirely on **Solana on-chain data**: the pools are Solana
> DEX pools, the tokens are Solana SPL tokens — most of them launched via Solana launchpads, though a token can also be minted and listed without any launchpad — and
> liquidity/volume are on-chain activity read through CoinGecko's Solana
> onchain endpoints (network id `solana`).

---

## F5 (MEDIUM) — README "most venues are unknown" is misleading as written

**File:** `README.md` lines 53–55 ("What it shows", venue leaderboard bullet).

**Exact current text:**
> - **Venue (DEX) leaderboard:** cohort size, % alive at 1h, and median
>   liquidity per venue, where "venue" means the DEX where a pool trades —
>   not the launchpad that created the token. "Launchpad (where known)" is a
>   separate, versioned mapping on the site; most venues are unknown.

**Problem:** "Most venues are unknown" is true only if "venues" means distinct DEX ids (7 of 9 ids unmapped under the current map; 5 of 9 after the F1/F2 fixes). By pools — what a reader of the leaderboard actually sees — the opposite is true: under the site's own current map, 428 of 489 pools (87.5%) have a known launchpad (`pump-fun` 414 + `meteora-dbc` 14); under the corrected F1/F2 map it is 423 of 489 (86.5%). The sentence as written invites the reader to think launchpad attribution is mostly missing, when the dominant row (Pump.fun, 84.7% of pools) is attributed. The per-pool figure is the informative one.

**Exact replacement text:**
> - **Venue (DEX) leaderboard:** cohort size, % alive at 1h, and median
>   liquidity per venue, where "venue" means the DEX where a pool trades —
>   not the launchpad that created the token. "Launchpad (where known)" is a
>   separate, versioned mapping on the site; most *distinct venue ids* are unmapped, but by pool count most pools (423 of 489, 86.5% in the shipped snapshot) map to a known launchpad, because the dominant venue is Pump.fun.

---

## F6 (MEDIUM) — Framework's "below the 80% bar" rationale for withholding a launchpad ranking is stale on live data

**File:** `discussion/framework-discussion.md` line 155 (§5.7).

**Exact current text:**
> no "Top launchpads" ranking until ≥80% of pools have a known launchpad (sample 73.3%, below bar).

**Problem:** The 73.3% figure is from the 30-pool sample (22/30, verified in §13 line 365). On the live snapshot the known-launchpad share is 87.5% under the current map (428/489) and 86.5% under the corrected F1/F2 map (423/489) — above the 80% bar either way. The framework's stated reason for not ranking launchpads therefore no longer holds on the shipped data. The site correctly does not rank launchpads, but the justification recorded in the frozen spec is out of date; if the rule is kept, it needs a different ground (e.g. attribution uncertainty for DBC/DAMM/PumpSwap pools), not the 80% bar. Flagged for the parent to decide — the framework doc is FROZEN, so this is a decision note, not an applied edit.

**Exact replacement text (if the parent accepts the update):**
> no "Top launchpads" ranking: even though 86.5% of live-snapshot pools map to a known launchpad (423/489; the sample was 73.3%, below the bar), the mapping is venue-level attribution, not per-token proof of origin — DBC/DAMM/PumpSwap pools cannot be attributed to a launchpad from the venue alone — so no launchpad ranking is drawn from it.

---

## F7 (LOW) — Framework "How Solana is used" DEX examples include a venue with zero pools and collapse three Meteora venues into one

**File:** `discussion/framework-discussion.md` line 31 (§1, "How Solana is used").

**Exact current text:**
> every age, reserve and volume figure is a Solana onchain fact — pool creation time, DEX venue (PumpSwap, Raydium, Orca, Meteora), `reserve_in_usd`, 24h volume and trade count.

**Problem:** Two inaccuracies in the parenthetical: (a) Orca has **zero** pools in the live snapshot (no `orca` dex id in `site/data/latest.json`) — listing it as an example venue misdescribes the dataset; (b) "Meteora" collapses three distinct CoinGecko dex ids present in the data — `meteora` (2 pools), `meteora-dbc` (14) and `meteora-damm-v2` (23) — which are different programs/venues (plain AMM, bonding-curve launch program, DAMM v2 AMM). The same collapse would also mislead a reader about which Meteora surface is being measured.

**Exact replacement text:**
> every age, reserve and volume figure is a Solana onchain fact — pool creation time, DEX venue (pump-fun, PumpSwap, Meteora DBC, Meteora DAMM v2, Meteora, Raydium, Raydium LaunchLab, LetsBonk.fun, Stonk.fun — the nine CoinGecko dex ids in the snapshot), `reserve_in_usd`, 24h volume and trade count.

---

## F8 (LOW) — "Pump.fun pinned as benchmark row" overstates the row's coverage

**Files:** `discussion/framework-discussion.md` line 238 (§9); `site/index.html` lines 159–160; `site/app.js` lines 754–755 and 1005–1006.

**Exact current text — `site/index.html` lines 159–160:**
> Share of pools vs share alive, with Pump.fun pinned as the
> benchmark row (not ranked).

**Exact current text — `site/app.js` line 754:**
> /* Pump.fun pinned as benchmark row, not ranked; venues ranked only    */

**Problem:** The benchmark row is the CoinGecko dex id `pump-fun` — i.e. Pump.fun **bonding-curve** pools only (414 pools). Tokens that graduated from Pump.fun trade on PumpSwap (26 pools) and Raydium, and are *not* in that row. Calling the row "Pump.fun" without qualification presents it as Pump.fun-launched tokens as a whole, when it is only the pre-graduation bonding-curve surface. This is a venue/launchpad-adjacent conflation: the launchpad's full footprint spans several venues.

**Exact replacement text — `site/index.html` lines 159–160:**
> Share of pools vs share alive, with the Pump.fun bonding curve (venue `pump-fun`, pre-graduation pools only — graduated Pump.fun tokens trade on PumpSwap/Raydium and are not in this row) pinned as the
> benchmark row (not ranked).

**Exact replacement text — `site/app.js` line 754:**
> /* Pump.fun bonding curve (dex pump-fun) pinned as benchmark row, not   */

**Exact replacement text — `site/app.js` lines 1005–1006:**
```js
        "Pump.fun bonding curve (dex pump-fun) is shown as a pinned benchmark row only.</li>");
```

---

## F9 (LOW) — `app.js` launchpad comment omits the three launchpad venues and names an absent one

**File:** `site/app.js` lines 60–62.

**Exact current text:**
```js
  /* Venue (DEX) -> launchpad, where known. Versioned static map (§5.7).
   * pump-fun and meteora-dbc map; damm-v2 / pumpswap / raydium / orca are
   * unknown / AMM, never a launchpad. */
```

**Problem:** The comment is stale relative to the data and to F1/F2: it lists `orca` (zero pools in the snapshot) among the unknown venues, omits `raydium-launchlab`, `letsbonk-fun` and `stonkfun` entirely, and asserts the `meteora-dbc` mapping that F1 shows is wrong. A reader maintaining the map from this comment would reproduce both errors.

**Exact replacement text:**
```js
  /* Venue (DEX) -> launchpad, where known. Versioned static map (§5.7).
   * pump-fun, raydium-launchlab, letsbonk-fun and stonkfun map to their
   * launchpads. meteora-dbc is unknown: DBC is a shared bonding-curve
   * program used by many launchpads, so the launchpad is not identifiable
   * from the venue. damm-v2 / pumpswap / raydium / meteora are unknown /
   * AMM, never a launchpad by themselves. */
```

---

## Verified correct — no finding

- **DEX names in the data match CoinGecko's dex ids** (`pump-fun`, `pumpswap`, `meteora-dbc`, `meteora-damm-v2`, `meteora`, `raydium`, `raydium-launchlab`, `letsbonk-fun`, `stonkfun`); the task brief's venue list is exactly the live snapshot's list.
- **"Venue = DEX, not launchpad" is stated everywhere it matters:** `site/index.html` lines 154–157 (disclaimer directly under the Venue heading — correct and complete), the methodology "What this data cannot prove" list (`site/index.html`, "Venue = DEX, not launchpad"), `README.md` lines 53–55, framework §5.7. The only place it is violated is F3 (value prop) and F1/F2 (the map itself).
- **Graduation / migration wording is accurate:** "a token that graduates leaves a dead birth pool behind" (framework §5.7; `site/index.html` methodology) correctly describes Pump.fun bonding-curve graduation — the curve fills, reserves migrate to a PumpSwap/Raydium AMM pool, and the birth pool stops trading. "Pool death is not token death" is likewise correct.
- **"How Solana is used" narratives are accurate** apart from F4/F7: all-Solana dataset, `networks=solana`, CoinGecko onchain pool data, no RPC call, no wallet (framework §1 line 31, §5.8; `README.md` "How Solana is used"). The claim that Solana is where tokens are created by the thousands per day and die within hours is consistent with the sourced Bitquery figures (~32,000 new tokens/day median).
- **Solscan links are correct:** Solscan is a Solana explorer; `site/app.js` `solscanLink()` opens the token page (`solscan.io/token/<mint>`) when the base-token mint is known and the pool account page (`solscan.io/account/<pool address>`) otherwise, labelled accordingly — matching `site/index.html`'s description.
- **"Mayhem vs normal" split (framework §9, line 238) is a real Pump.fun concept:** DefiLlama's Solana revenue page references Pump's "Mayhem-mode fees". No finding.
- **Market-context Solana figures are sourced, not invented:** Bitquery window 1 Nov 2025–7 Oct 2026 ("1 in 58 graduate", "79% never trade after launch day", "~32,000/day") and MemeFees graduation figures are attributed with dates/versions in framework §3/§4; the "~98% that never graduate" follows arithmetically from 1-in-58.
- **No wallet/program-address claims were found to check:** the product makes no Solana program-ID, wallet, or RPC claims anywhere in scope (correctly — it uses only CoinGecko indexed data). Nothing to correct there.

## Out of scope — noticed, not audited

- `site/index.html` methodology blockquote lists the reserve tiers as "$100, $10,000 and $100,000", omitting $1,000, while framework §5.8 says "$100, $1,000, $10,000 and $100,000". A methodology wording discrepancy, not a Solana fact; left for the methodology auditor.
- Framework §5.6's "Sample: keyless `new_pools`, past 48h only" is a CoinGecko-endpoint claim, not a Solana-mechanism claim; not verified here.
