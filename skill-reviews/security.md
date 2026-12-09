# Security Review — Hour Zero (Long Tail Hackathon, Analytics track)

- **Reviewer role:** SECURITY reviewer
- **Date:** 10 Dec 2026, ~04:25–04:40 WIB
- **Scope:** `~/workspace/long-tail-hackathon/` (repo: `https://github.com/xkreyss-arch/hour-zero-solana`), the deployed `gh-pages` branch, `scripts/collect.py`, `site/`, and a full `~/workspace` sweep for CoinGecko key material
- **Skill applied:** `~/workspace/custom-skills/security-review/SKILL.md` (read in full first)
- **Verdict: PASS — after remediation of one critical finding found during this review (see F-01).** The repo and the site themselves were clean; the exposure was in proactivity edition snapshots outside the repo and has been redacted in place. Two low/informational findings remain open (F-02, F-03).

No key value is printed, logged, or written anywhere in this report — only counts and locations. All verification below was done with count-only / filename-only / masked-context checks.

---

## 1. CoinGecko key-material sweep

### 1.1 Prior redaction — VERIFIED HOLDS

- File: `~/workspace/proactivity/hidden_files/1796774202123-122bf2ca9313cc4058b52b3323230917/emails.md`
- Line 37: one `[REDACTED-COINGECKO-KEY]` marker present; `CG-` match count in the file: **0**.
- The file does not appear in any workspace-wide `CG-` match list.

### 1.2 NEW FINDING (F-01): 14 further live plaintext copies — FOUND AND REDACTED IN THIS REVIEW

The workspace-wide ripgrep sweep (`CG-[A-Za-z0-9]{8,}`, filenames only, then per-file masked-context classification) found the same CoinGecko Analyst welcome email — same key value in every copy (verified by internal hash comparison, hashes not recorded), one token per file, line 37, in the "Your API key" table — in **14 additional proactivity edition snapshots** that the earlier redaction had not covered:

| # | Edition directory (under `~/workspace/proactivity/hidden_files/`) | File | Matches |
|---|---|---|---|
| 1 | `1796777801145-5bfcd4d2d5a0251d6f4498c1de3b9486` | `emails.md` (line 37) | 1 |
| 2 | `1796781400650-f736058744434699c0cc7677403f0ed4` | `emails.md` (line 37) | 1 |
| 3 | `1796785001101-ddfbd86f6a7988cf0642d21b43b05848` | `emails.md` (line 37) | 1 |
| 4 | `1796788601638-68ff3705138ed3dfd94c612bf3ded2f9` | `emails.md` (line 37) | 1 |
| 5 | `1796792201550-a01e749825a716fa50cce8a87690776e` | `emails.md` (line 37) | 1 |
| 6 | `1796795801305-753ef8ce53d6c468a9cb9335c72496d5` | `emails.md` (line 37) | 1 |
| 7 | `1796799399884-475fdfd7e4c369da4844b090695fb957` | `emails.md` (line 37) | 1 |
| 8 | `1796803001602-f242e0a97807be69a227bba8f9eecc7c` | `emails.md` (line 37) | 1 |
| 9 | `1796806601311-35f0e44a947c153afba5fbe07e88242e` | `emails.md` (line 37) | 1 |
| 10 | `1796810202927-314a2347cd5dd425e8df385260362be0` | `emails.md` (line 37) | 1 |
| 11 | `1796813801217-5c4f3ed29f3fa32b6225ea07733cb5e6` | `emails.md` (line 37) | 1 |
| 12 | `1796817401820-0a18e4cabb129bc8f4e85b581d108c27` | `emails.md` (line 37) | 1 |
| 13 | `1796821001471-e76c697c32b6d7ff9522a9fb50c51908` | `emails.md` (line 37) | 1 |
| 14 | `1796824601270-4bf43651a047fb309829c6e99df27759` | `emails.md` (line 37) | 1 |

**Remediation (the one edit this task allows):** in each of the 14 files the key token — and only the token — was replaced in place with `[REDACTED-COINGECKO-KEY]`. Post-edit verification per file: 1 replacement, 0 `CG-` matches remaining, exactly 1 marker present. Total live copies in the workspace went from 15 (1 previously redacted + 14 live) to **0 live**.

**Root cause:** each hourly proactivity edition snapshots the Gmail export into its own `hidden_files/<edition>/emails.md`, so the CoinGecko key email (received 9 Dec 2026) was copied once per edition. Redacting a single edition cannot fix the rest. **This sweep is point-in-time:** any proactivity edition created after ~04:35 WIB 10 Dec 2026 will re-copy the same email while it remains in the mailbox — see recommendation R-01.

### 1.3 One remaining `CG-` match — verified NOT key material (no action)

- File: `~/workspace/agents/58c49e66-7b96-40ab-bb6a-188530818c80/exec-logs/proc_4e909b891156.log`, line 16.
- The match is 11 characters; the live key is 27 characters. Programmatic check confirmed the fragment is **not** a substring or prefix of the live key. Masked context shows it is a section header echo from a prior agent's count command ("count of … token in emails.md"), not a credential. Left untouched.

### 1.4 Post-remediation re-sweep — CLEAN

- Full `~/workspace` ripgrep re-sweep after redaction: only the benign exec-log fragment above matches. **0 live key copies remain.**
- Supplementary scan of plaintext files under every `.git/` directory workspace-wide: **0 matches**.

## 2. Repo sweep (working tree, git history, gh-pages)

All counts below are match counts; no values were printed at any step.

| Check | Result |
|---|---|
| Binary-inclusive `CG-[A-Za-z0-9]{8,}` scan of the whole repo tree (incl. `.mp4`, `.png`, `.mp3`, `.pyc`) | **0 files with hits** |
| `git log --all -p` — `CG-` key-pattern matches | **0** |
| `git log --all -p` — `x-cg-pro-api-key` / `COINGECKO_API_KEY=` lines | All name/placeholder references only (header name + variable name, `your_key_here` placeholder, empty `.env.example` assignment); no values. Verified via masked-line inspection |
| `git grep` on `main` and on `gh-pages` for the `CG-` pattern | **0** on both branches |
| `gh-pages` tree (`app.js`, `data/latest.json`, `index.html`, `style.css`) | No key material; snapshot contains public pool data only |
| `data/` (latest + raw + snapshots) `CG-` count | **0** |
| `site/data/latest.json` key/secret-word count | **0** |
| `.env` file present in the repo | **No** (absent) |
| `.env` ever committed (`git log --all -- .env`, added or otherwise) | **0 commits** |
| `.env` tracked now (`git ls-files`) | **No** |
| `.gitignore` | Contains `.env` since the first commit (`ab88c25`); also ignores `__pycache__/` and `*.pyc` |
| `.env.example` | `COINGECKO_API_KEY=` — empty assignment (placeholder only) |
| `.pyc` (`scripts/__pycache__/collect.cpython-312.pyc`) | 0 `CG-` matches; 6 occurrences of the identifier string `COINGECKO_API_KEY` (compiled code constants, no value) |
| README.md / SPEC.md / qa-report references to the key name | Placeholder only (`your_key_here`, empty, or `$COINGECKO_API_KEY` variable reference) — verified by token classification, not by reading values |
| Git commands in this review | Worked normally; no execution-risk block encountered |

## 3. Collector secret handling (`scripts/collect.py`)

- **Key source priority:** `COINGECKO_API_KEY` env var → Secure Vault surrogate (`custom.coingecko`, via `dynamic_credentials`, `hsurr:` surrogate swapped in on the approved request to `pro-api.coingecko.com` only) → local `.env`. The key is never written to any file by the collector; the module docstring and code comments state this explicitly.
- **No key logging:** `http_get_json` never logs headers; 401/429 error bodies are truncated to 300 chars and contain server text, not the key. Per-cohort progress prints contain counts and timestamps only.
- **Header use:** `x-cg-pro-api-key` is set from the variable, never from a literal. The Vault path attaches the credential per-request via the surrogate, so the key value is never in the process.
- **Sample mode (`--sample`):** keyless (Demo API / GeckoTerminal fallback); no credential involved.
- Cosmetic only: the module docstring repeats the `--sample` bullet twice (lines ~13–14). Not a security issue.

## 4. Frontend security review (`site/`)

### 4.1 Network — exactly one fetch, no external calls

- **One `fetch()` call in the whole site** (`site/app.js:219`): `fetch("data/latest.json", { cache: "no-store" })` — relative URL, same-origin, no headers, no credentials, no body. No `XMLHttpRequest`, `WebSocket`, `EventSource`, `sendBeacon`, dynamic `import()`, or `require()` anywhere in `site/`.
- **No external scripts / CDN:** `index.html` loads only local `style.css` and local `app.js`. No `<script src>` to any third party, no CDN, no fonts, no analytics. The only external URLs in the HTML are `https://github.com/xkreyss-arch/hour-zero-solana` links (repo) and a `data:` SVG favicon.
- **No storage / cookies:** no `localStorage`, `sessionStorage`, `document.cookie`, or `indexedDB` in `site/`. No auth, no forms, no user input beyond the venue filter / sort `<select>`s (values come from a fixed list built from the snapshot's own venue names).

### 4.2 Injection — `innerHTML` audit (17 sites, all checked)

`app.js` builds HTML strings and assigns them via `innerHTML` at 17 sites. Every value interpolated from the untrusted snapshot (pool names, DEX/venue strings, cohort labels, token names, endpoint strings, error messages) passes through the `esc()` helper (`&` `<` `>` `"` escaped) before interpolation; all other interpolations are numbers computed in code, booleans, or hardcoded strings:

| Site | Dynamic content | Escaping |
|---|---|---|
| `showNotice` (L211) | `err.message` only | `esc()` |
| Checklist rows (L559), provenance table (L586), decay table (L715, L1056 fallback), venue board (L803), venue table (L824), method lists (L941, L953, L1012) | Cohort labels, venue/DEX names, fetch status, endpoint strings | `esc()` on every string; counts are numbers |
| Chart SVG (L707) | Series labels, cohort labels, computed numbers | `esc()` on labels; SVG attributes are numbers or hardcoded colours |
| Chart legend (L709) | Static series labels | `esc()` |
| Venue `<option>` values (L871) | Venue names | `esc()` in both `value="…"` and display text |
| Pool explorer rows (L898) | Pool name, created-at, DEX, formatted numbers | `esc()` on all strings |
| Sensitivity rows (L967) | Hardcoded definition labels only | — (no snapshot strings) |

- **Caveats checked:** `esc()` does not escape single quotes, but there is no single-quoted attribute context in the generated HTML (all attributes use double quotes; `esc()` covers `"`). `fmtDateUTC`/`fmtDateWIB` return a raw string only when the date is invalid, and are only ever consumed via `setText` → `textContent`, never via `innerHTML`.
- **Solscan links** (`solscanLink`, L838–853): the mint/pool address is passed through `encodeURIComponent()`; links are `target="_blank" rel="noopener"`. The link is user-clicked only — the page never fetches Solscan or any third-party host itself.
- **No `eval` / `new Function` / `document.write` / `outerHTML`** anywhere in `site/`.

### 4.3 Secrets and sensitive data

- No API key, secret, token, or password string in `site/` (the word "token" appears only as "base-token mint" / "per-token" analytics wording).
- **No sensitive data in URLs:** the only outbound URLs are user-clicked Solscan links carrying public on-chain identifiers (token mint / pool address — already public on Solana) and GitHub repo links. Nothing credential-like, personal, or wallet-related is ever placed in a URL, and the page makes no request carrying such data.

### 4.4 What is out of scope / noted, not failed

- **No CSP / security headers:** the site is static on GitHub Pages, which does not support custom response headers from the repo, so no CSP can be shipped this way. Risk is low (no inline scripts, no external resources, all rendering from a same-origin JSON file, all untrusted strings escaped), but a CSP would be the next hardening step if hosting ever moves somewhere headers can be set. Informational only — see F-02.
- **No Subresource Integrity needed:** there are no third-party resources to pin.

## 5. Findings

| ID | Severity | Finding | Status |
|---|---|---|---|
| F-01 | **Critical** | Live CoinGecko Analyst key in plaintext in **14** proactivity edition snapshots (`~/workspace/proactivity/hidden_files/<edition>/emails.md`, line 37, 1 token each) — copies the earlier single-file redaction had missed. Same key value in all copies. | **Fixed in this review** — token replaced in place with `[REDACTED-COINGECKO-KEY]` in all 14 files; re-sweep confirms 0 live copies remain workspace-wide (as of ~04:35 WIB 10 Dec 2026) |
| F-02 | Low / info | No CSP or other security headers on the static site (GitHub Pages limitation; no inline/external scripts exist to constrain). | Open — informational; revisit only if hosting changes |
| F-03 | Info | One benign 11-char `CG-` fragment in an agent exec-log (`agents/58c49e66…/exec-logs/proc_4e909b891156.log:16`); verified not part of the live key (not a substring/prefix; key is 27 chars). | No action — left as-is |

**Findings count:** 3 total (1 critical, fixed; 1 low; 1 informational). **Key-material exposures found:** 14 live copies (plus the 1 previously redacted copy, verified still redacted) — all now remediated.

## 6. Recommendations

- **R-01 — Stop the re-copy at the source (highest value):** the key email still sits in the mailbox, so every new proactivity edition will snapshot it again. Either delete / archive the CoinGecko key email out of the mailbox the proactivity worker reads, or add a redaction step to the proactivity snapshot pipeline so `CG-…` tokens are masked when `emails.md` is written. Otherwise this review's fix will silently regress within hours.
- **R-02 — Consider rotating the CoinGecko Analyst key:** the key existed in plaintext in 15 local files (14 + 1). Those files were never committed to git and never published (verified: 0 matches in git history, both branches, and the deployed `gh-pages` tree), so exposure was confined to this VM's workspace — but the key is still valid until 31 Dec 2026, and rotation is cheap (new key via CoinGecko dashboard → Secure Vault `custom.coingecko`; no code change needed, the collector reads it from the vault). Recommended as a precaution; not required for the PASS verdict.
- **R-03 — Re-sweep after the next proactivity edition:** confirm no fresh copy appears (validates R-01). A one-line filename-only `rg` for the `CG-` pattern over `~/workspace/proactivity/` is sufficient.
- **R-04 — If hosting moves off GitHub Pages:** add a strict CSP (`default-src 'self'`, no `unsafe-inline`/`unsafe-eval`) — the site needs nothing else.

## 7. Method note

- Skill `security-review` read in full before any checks.
- All secret-pattern searches were count-only / filename-only, or used masked context (`[TOKEN]`) — no key value was ever printed, logged, or written by this reviewer, including in shell history of the commands run (patterns were passed as regexes, values never echoed).
- Git history inspection used `git log --all -p` piped through counting/masking only.
- One earlier `grep -r` sweep of `~/workspace` was superseded by the faster ripgrep sweep (same pattern, same scope minus `.git/` internals and binary media); `.git/` plaintext was covered by a separate targeted scan (0 matches). Packed git objects are compressed and cannot contain plaintext key material.
