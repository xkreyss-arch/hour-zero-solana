#!/usr/bin/env python3
"""Hour Zero — Solana launchpad survival data collector.

Collects Solana pool data from the CoinGecko onchain API and computes
per-cohort survival aggregates, writing data/latest.json (+ a dated copy
under data/snapshots/) and the raw API responses under data/raw/.
The snapshot is also mirrored to site/data/latest.json, which is the
file the page renders — the site never reads data/latest.json directly.

Two modes:
  * Live mode (default): needs a CoinGecko Pro "Analyst" key. The key is
    obtained in memory only via the Secure Vault surrogate
    (connector custom.coingecko), falling back to COINGECKO_API_KEY from
    the environment or a local .env. Calls the Pro API megafilter
    endpoint per age cohort, pages 1-6 per cohort at the documented 20/page
    (120 raw/cohort, 30 calls total), capped at 100 pools/cohort after
    dedup by pool address (keeping the LAST row per address).
  * Sample mode (--sample): no key. Calls the keyless Demo API
  * Sample mode (--sample): no key. Calls the keyless Demo API
    /onchain/networks/solana/new_pools, pages 1-3. This endpoint only
    returns pools created in the past 48h, so cohorts older than 48h
    are reported with n=0 and a note — never invented numbers.
    If the CoinGecko host refuses keyless /onchain calls (401, which
    happens from shared cloud IPs once the keyless allowance is
    spent), it falls back to api.geckoterminal.com — CoinGecko's own
    GeckoTerminal host serving the same onchain dataset keyless, same
    response schema. The snapshot note records which host served it.

Python 3.12, standard library only. The API key is NEVER printed,
logged, or written to any file.

Usage:
    python3 scripts/collect.py            # live mode
    python3 scripts/collect.py --sample   # sample mode (no key)
    python3 scripts/collect.py --out DIR  # override data dir (default: data/)
"""

import argparse
import json
import os
import random
import statistics
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime, timezone

# ---------------------------------------------------------------------------
# Constants
# ---------------------------------------------------------------------------

COHORTS = [
    {"id": "0-1h", "age_label": "0-1h", "age_hours_min": 0, "age_hours_max": 1},
    {"id": "1-6h", "age_label": "1-6h", "age_hours_min": 1, "age_hours_max": 6},
    {"id": "6-24h", "age_label": "6-24h", "age_hours_min": 6, "age_hours_max": 24},
    {"id": "24-168h", "age_label": "1-7d", "age_hours_min": 24, "age_hours_max": 168},
    {"id": "168-720h", "age_label": "7-30d", "age_hours_min": 168, "age_hours_max": 720},
]

MAX_POOLS_PER_COHORT = 100

ALIVE_RESERVE_MIN_USD = 1000.0
ALIVE_VOLUME_MIN_USD = 10.0
ALIVE_TX_MIN = 2
STRICT_VOLUME_MIN_USD = 100.0
STRICT_TX_MIN = 5
RESERVE_TIERS_USD = (100, 1000, 10000, 100000)

# Venue (DEX) -> launchpad where known. Anything not listed here is
# "unknown/AMM" — never guessed. (Framework §5.7: venue = DEX, not launchpad.)
# Venue (DEX) -> launchpad, where known. Versioned static map (framework §5.7),
# conformed to site/app.js 10 Dec 2026. meteora-dbc is NOT a launchpad: DBC is a
# shared bonding-curve program used by many launchpads, so the launchpad behind a
# DBC pool is not identifiable from the venue -> "unknown/AMM".
LAUNCHPAD_MAP = {
    "pump-fun": "Pump.fun",
    "raydium-launchlab": "Raydium LaunchLab",
    "letsbonk-fun": "LetsBonk.fun",
    "stonkfun": "Stonk.fun",
}


def launchpad_for_dex(dex):
    """Launchpad name where known, else 'unknown/AMM' (never guessed)."""
    return LAUNCHPAD_MAP.get(dex or "", "unknown/AMM")

PRO_BASE = "https://pro-api.coingecko.com/api/v3"
DEMO_BASE = "https://api.coingecko.com/api/v3"
GT_BASE = "https://api.geckoterminal.com/api/v2"

LIVE_SLEEP_SECONDS = 1.5         # well under the Analyst 500 RPM limit
LIVE_JITTER_SECONDS = 0.3      # +/- jitter on the live sleep (40 RPM, 8% of cap)
SAMPLE_SLEEP_SECONDS = 20.0     # Demo plan is rate-limited (30 calls/min);
                               # keyless new_pools is gated even harder in
                               # practice (~1 call per short window), so be
                               # gentle and tolerate partial fetches (below).
SAMPLE_MAX_PAGES = 3
LIVE_MAX_PAGES = 6
LIVE_PER_PAGE = 20  # documented megafilter page size is 20; no per_page param exists


def live_sleep():
    """Sleep between live calls: 1.5s +/- 0.3s jitter."""
    time.sleep(LIVE_SLEEP_SECONDS + random.uniform(-LIVE_JITTER_SECONDS, LIVE_JITTER_SECONDS))


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def now_utc():
    return datetime.now(timezone.utc)


def iso_utc(dt):
    return dt.strftime("%Y-%m-%dT%H:%M:%SZ")


def parse_created_at(value):
    """Parse a CoinGecko pool_created_at string to an aware datetime."""
    if not value:
        return None
    try:
        return datetime.fromisoformat(value.replace("Z", "+00:00"))
    except ValueError:
        return None


def to_float(value, default=0.0):
    try:
        if value is None:
            return default
        return float(value)
    except (TypeError, ValueError):
        return default


def median_or_none(values):
    values = [v for v in values if v is not None]
    if not values:
        return None
    return round(statistics.median(values), 2)


def pct(part, whole):
    """Percentage, or None when n=0 (never 0.0% — 'not measured')."""
    if not whole:
        return None
    return round(100.0 * part / whole, 2)


# ---------------------------------------------------------------------------
# HTTP
# ---------------------------------------------------------------------------

def _apply_vault_credential(request):
    """Attach the CoinGecko Analyst key via the Secure Vault surrogate.

    The real key is never in this process: dynamic_credentials returns an
    hsurr: surrogate which authd swaps in on the approved request to
    pro-api.coingecko.com. Raises DynamicCredentialError (surfaced to the
    caller) if the vault cannot supply it.
    """
    sys.path.insert(0, "/opt/muse/skills/custom-connector-setup/bin")
    from dynamic_credentials import add_surrogate_to_request
    add_surrogate_to_request(request, "custom.coingecko",
                             allowed_hosts=["pro-api.coingecko.com"])


def http_get_json(url, headers=None, max_retries=3, keyless=False, vault=False):
    """GET a URL, return parsed JSON.

    Handles 429 by honouring Retry-After (capped at 300s) and retrying;
    raises a clear RuntimeError on 401 or on repeated failure. Never
    logs headers (they may contain the API key). When vault=True the
    credential is attached via the Secure Vault surrogate instead of a
    header value passed in.
    """
    headers = dict(headers or {})
    headers.setdefault("Accept", "application/json")
    last_error = None
    for attempt in range(1, max_retries + 1):
        req = urllib.request.Request(url, headers=headers, method="GET")
        if vault:
            _apply_vault_credential(req)
        try:
            with urllib.request.urlopen(req, timeout=60) as resp:
                return json.loads(resp.read().decode("utf-8"))
        except urllib.error.HTTPError as e:
            body = ""
            try:
                body = e.read().decode("utf-8", "replace")[:300]
            except Exception:
                pass
            if e.code == 401:
                if keyless:
                    raise RuntimeError(
                        "401 Unauthorized from CoinGecko on a keyless call: "
                        "this endpoint refused requests without an API key "
                        "in this window. Server said: " + body
                    )
                raise RuntimeError(
                    "401 Unauthorized from CoinGecko: the API key is missing "
                    "or invalid. Check COINGECKO_API_KEY in .env "
                    "(do not print or share the key). Server said: " + body
                )
            if e.code == 429:
                if attempt == max_retries:
                    raise RuntimeError(
                        "429 rate-limited by CoinGecko after %d attempts; "
                        "aborting. Server said: %s" % (max_retries, body)
                    )
                retry_after = e.headers.get("Retry-After") if e.headers else None
                wait = min(float(retry_after), 300.0) if retry_after else 60.0
                print("  429 rate-limited; waiting %.0fs before retry %d/%d ..."
                      % (wait, attempt + 1, max_retries), file=sys.stderr)
                time.sleep(wait)
                continue
            raise RuntimeError("HTTP %d from CoinGecko: %s" % (e.code, body))
        except urllib.error.URLError as e:
            last_error = e
            if attempt == max_retries:
                raise RuntimeError("Network error calling CoinGecko: %s" % e)
            time.sleep(5.0)
    raise RuntimeError("Failed to fetch %s: %s" % (url, last_error))


# ---------------------------------------------------------------------------
# Pool row normalisation
# ---------------------------------------------------------------------------

def normalise_pool(item, snapshot_time, token_symbols=None):
    """Turn one CoinGecko onchain pool object into our flat pool row.

    token_symbols: optional {base_token_id: symbol} map built from the
    response's `included` array (megafilter with include=base_token).
    new_pools does not return token objects, so symbol stays null there.
    """
    attrs = item.get("attributes") or {}
    rels = item.get("relationships") or {}

    dex_id = None
    dex_rel = (rels.get("dex") or {}).get("data") or {}
    if isinstance(dex_rel, dict):
        dex_id = dex_rel.get("id")

    base_token_rel = (rels.get("base_token") or {}).get("data") or {}
    base_token_id = base_token_rel.get("id") if isinstance(base_token_rel, dict) else None

    created = parse_created_at(attrs.get("pool_created_at"))
    age_hours = None
    if created is not None:
        # Display only, rounded to 3 decimals. Cohort assignment must use
        # exact_age_hours() — rounding flipped 2 boundary pools in the
        # 9 Dec 2026 snapshot (see exact_age_hours).
        age_hours = round((snapshot_time - created).total_seconds() / 3600.0, 3)

    volume = attrs.get("volume_usd") or {}
    price_change = attrs.get("price_change_percentage") or {}
    txs = attrs.get("transactions") or {}
    tx_h24 = txs.get("h24") or {}

    return {
        "address": attrs.get("address"),
        "name": attrs.get("name"),
        "symbol": (token_symbols or {}).get(base_token_id),
        "base_token_id": base_token_id,
        "dex": dex_id,
        "pool_created_at": attrs.get("pool_created_at"),
        "age_hours": age_hours,
        "reserve_in_usd": to_float(attrs.get("reserve_in_usd")),
        "volume_h24_usd": to_float(volume.get("h24")),
        "fdv_usd": to_float(attrs.get("fdv_usd")),
        "price_change_h24": to_float(price_change.get("h24")),
        "tx_count_h24": int(to_float(tx_h24.get("buys")) + to_float(tx_h24.get("sells"))),
    }


def is_alive(pool):
    """Active-Alive (HEADLINE, framework §5.2): reserve >= $1,000 AND
    h24 volume >= $10 AND h24 tx count >= 2 at snapshot time."""
    return (pool["reserve_in_usd"] >= ALIVE_RESERVE_MIN_USD
            and pool["volume_h24_usd"] >= ALIVE_VOLUME_MIN_USD
            and pool["tx_count_h24"] >= ALIVE_TX_MIN)


def is_alive_legacy(pool):
    """Legacy Alive (sensitivity comparator only, never the headline):
    reserve >= $1,000 AND h24 volume > $0."""
    return pool["reserve_in_usd"] >= ALIVE_RESERVE_MIN_USD and pool["volume_h24_usd"] > 0


def is_strict_alive(pool):
    """Strict Alive (robustness check): reserve >= $1,000 AND h24 volume
    >= $100 AND h24 tx count >= 5."""
    return (pool["reserve_in_usd"] >= ALIVE_RESERVE_MIN_USD
            and pool["volume_h24_usd"] >= STRICT_VOLUME_MIN_USD
            and pool["tx_count_h24"] >= STRICT_TX_MIN)


def dedup_pools(rows):
    """Dedup by pool address BEFORE the per-cohort cap, keeping the LAST
    row per address (framework §5.4 tie-break). Rows without an address
    are kept as-is (they cannot collide)."""
    by_address = {}
    order = []
    no_address = []
    for row in rows:
        addr = row.get("address")
        if not addr:
            no_address.append(row)
            continue
        if addr not in by_address:
            order.append(addr)
        by_address[addr] = row  # overwrite: last row wins
    return [by_address[addr] for addr in order] + no_address


def cohort_id_for_age(age_hours):
    if age_hours is None:
        return None
    for c in COHORTS:
        if c["age_hours_min"] <= age_hours < c["age_hours_max"]:
            return c["id"]
    return None


def exact_age_hours(created_at_value, snapshot_time):
    """Unrounded age in hours from a pool_created_at string.

    Cohort assignment MUST use this, never the rounded `age_hours`
    display field: rounding to 3 decimals flipped the 2 boundary pools
    created 2026-12-09T00:20:00Z (age 59m59s = 0.99972h, which rounds to
    1.0h) from 0–1h into 1–6h in the 9 Dec 2026 snapshot. Rounded values
    are for display only.
    """
    created = parse_created_at(created_at_value)
    if created is None:
        return None
    return (snapshot_time - created).total_seconds() / 3600.0


# ---------------------------------------------------------------------------
# Aggregation
# ---------------------------------------------------------------------------

def aggregate_cohort(cohort_def, pools, cohort_meta=None):
    """Compute the per-cohort aggregates for one cohort's pool rows.

    pools must already be deduped and capped by the caller. cohort_meta
    (from collect_live) carries n_raw, n_deduped (true deduped count
    before cap/age filter), fetch_status, fetch_error and the
    min/max pool_created_at of the raw rows.
    """
    n = len(pools)
    reserves = [p["reserve_in_usd"] for p in pools]
    fdvs = [p["fdv_usd"] for p in pools if p["fdv_usd"] > 0]

    n_active = sum(1 for p in pools if is_alive(p))
    n_legacy = sum(1 for p in pools if is_alive_legacy(p))
    n_strict = sum(1 for p in pools if is_strict_alive(p))

    by_venue = {}
    for p in pools:
        venue = p["dex"] or "unknown"
        by_venue.setdefault(venue, []).append(p)
    venue_rows = [
        {
            "dex": dex,
            "launchpad": launchpad_for_dex(dex),
            "n": len(rows),
            "n_active_alive": sum(1 for p in rows if is_alive(p)),
            "pct_alive": pct(sum(1 for p in rows if is_alive(p)), len(rows)),
            "pct_active_alive": pct(sum(1 for p in rows if is_alive(p)), len(rows)),
        }
        for dex, rows in sorted(by_venue.items(), key=lambda kv: -len(kv[1]))
    ]

    created = sorted(p["pool_created_at"] for p in pools if p.get("pool_created_at"))
    meta = cohort_meta or {}
    result = {
        "id": cohort_def["id"],
        "age_label": cohort_def["age_label"],
        "age_hours_min": cohort_def["age_hours_min"],
        "age_hours_max": cohort_def["age_hours_max"],
        "n": n,
        "n_raw": meta.get("n_raw", n),
        "n_deduped": meta.get("n_deduped", n),
        "fetch_status": meta.get("fetch_status", "ok"),
        "fetch_error": meta.get("fetch_error"),
        "min_pool_created_at": meta.get("min_pool_created_at") or (created[0] if created else None),
        "max_pool_created_at": meta.get("max_pool_created_at") or (created[-1] if created else None),
        "median_reserve_usd": median_or_none(reserves),
        "median_fdv_usd": median_or_none(fdvs),
        "pct_reserve_ge_100": pct(sum(1 for r in reserves if r >= 100), n),
        "pct_reserve_ge_1000": pct(sum(1 for r in reserves if r >= 1000), n),
        "pct_reserve_ge_10000": pct(sum(1 for r in reserves if r >= 10000), n),
        "pct_reserve_ge_100000": pct(sum(1 for r in reserves if r >= 100000), n),
        "pct_volume_h24_gt0": pct(sum(1 for p in pools if p["volume_h24_usd"] > 0), n),
        "n_active_alive": n_active,
        "pct_active_alive": pct(n_active, n),
        "pct_alive": pct(n_active, n),
        "n_alive_legacy": n_legacy,
        "pct_alive_legacy": pct(n_legacy, n),
        "n_strict_alive": n_strict,
        "pct_strict_alive": pct(n_strict, n),
        "by_venue": venue_rows,
    }
    return result


def build_snapshot(source, pools_by_cohort, snapshot_time, endpoints_used, snapshot_note,
                   cohort_meta=None):
    """Dedup by pool address BEFORE the cap (keep-last), then cap at
    MAX_POOLS_PER_COHORT per cohort. Sort/cap semantics are logged in the
    snapshot note: megafilter sort=pool_created_at_desc, pages 1-6 at
    20/page (120 raw/cohort), dedup keep-last, cap 100.
    """
    cohorts = []
    all_pools = []
    for cohort_def in COHORTS:
        rows = pools_by_cohort.get(cohort_def["id"], [])
        n_raw = len(rows)
        rows = dedup_pools(rows)
        # True deduped count, BEFORE the cap (and, in live mode, before
        # the age filter — collect_live passes that via cohort_meta).
        # Previously this field recorded the post-cap count (M10).
        n_deduped = len(rows)
        rows = rows[:MAX_POOLS_PER_COHORT]
        meta = dict(cohort_meta or {}).get(cohort_def["id"], {})
        meta.setdefault("n_raw", n_raw)
        meta.setdefault("n_deduped", n_deduped)
        cohorts.append(aggregate_cohort(cohort_def, rows, meta))
        all_pools.extend(rows)

    return {
        "generated_at": iso_utc(snapshot_time),
        "source": source,
        "snapshot_note": snapshot_note,
        "cohorts": cohorts,
        "pools": all_pools,
        "methodology": {
            "alive_definition": (
                "Active-Alive (headline) = reserve_in_usd >= $1,000 AND "
                "volume_usd.h24 >= $10 AND tx_count_h24 >= 2 at snapshot "
                "time. Legacy Alive (comparator) = reserve >= $1,000 AND "
                "volume_h24 > $0. Strict Alive (robustness) = reserve >= "
                "$1,000 AND volume_h24 >= $100 AND tx_count_h24 >= 5."
            ),
            "thresholds": {
                "alive_reserve_usd_min": ALIVE_RESERVE_MIN_USD,
                "alive_volume_usd_min": ALIVE_VOLUME_MIN_USD,
                "alive_tx_count_min": ALIVE_TX_MIN,
                "strict_volume_usd_min": STRICT_VOLUME_MIN_USD,
                "strict_tx_count_min": STRICT_TX_MIN,
                "reserve_tiers_usd": list(RESERVE_TIERS_USD),
                "max_pools_stored_per_cohort": MAX_POOLS_PER_COHORT,
            },
            "dedup": "by pool address before the cap, keeping the LAST row per address",
            "sort_cap": (
                "megafilter sort=pool_created_at_desc, pages 1-6 per cohort "
                "at 20/page (120 raw/cohort), dedup keep-last by pool "
                "address, cap 100 pools/cohort"
            ),
            "endpoints_used": endpoints_used,
        },
    }


# ---------------------------------------------------------------------------
# Modes
# ---------------------------------------------------------------------------

_VAULT_ERROR = ""


def load_api_key():
    """Return (api_key, use_vault).

    Priority: COINGECKO_API_KEY env var, then the Secure Vault surrogate
    (connector custom.coingecko — key in memory only, never on disk),
    then a local .env file. use_vault=True means the credential is
    attached per-request via the surrogate, so api_key is "".
    On vault failure _VAULT_ERROR records the exact block for reporting.
    """
    global _VAULT_ERROR
    key = os.environ.get("COINGECKO_API_KEY", "").strip()
    if key:
        return key, False
    try:
        sys.path.insert(0, "/opt/muse/skills/custom-connector-setup/bin")
        from dynamic_credentials import dynamic_credential_entry
        dynamic_credential_entry("custom.coingecko")
        return "", True
    except Exception as e:  # noqa: BLE001 - vault unavailable; fall through
        _VAULT_ERROR = str(e)
    env_path = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), ".env")
    if os.path.exists(env_path):
        with open(env_path, "r", encoding="utf-8") as f:
            for line in f:
                line = line.strip()
                if line.startswith("COINGECKO_API_KEY="):
                    return line.split("=", 1)[1].strip().strip('"').strip("'"), False
    return "", False


def collect_live(api_key, snapshot_time, use_vault=False):
    """Live mode: megafilter per cohort, pages 1-6 at 20/page (documented page size), Pro API.

    Sort/cap semantics (framework §5.4/§5.6): sort=pool_created_at_desc,
    120 raw/cohort max, dedup by pool address keeping the LAST row per
    address BEFORE the 100/cohort cap (dedup happens in build_snapshot).
    429 -> honour Retry-After (max 3 attempts) then mark that cohort
    fetch_failed, never n=0; 401 aborts the whole run. Returns
    (pools_by_cohort, raw_items, endpoints_used, note, cohort_meta).
    """
    headers = {} if use_vault else {"x-cg-pro-api-key": api_key}
    pools_by_cohort = {c["id"]: [] for c in COHORTS}
    cohort_meta = {c["id"]: {"fetch_status": "ok", "fetch_error": None,
                             "n_raw": 0, "min_pool_created_at": None,
                             "max_pool_created_at": None} for c in COHORTS}
    raw_items = []
    endpoints_used = []

    for cohort in COHORTS:
        cohort_raw = 0
        cohort_rows_all = []  # every fetched row for this cohort, before the age filter
        created = []
        failed = None
        for page in range(1, LIVE_MAX_PAGES + 1):
            params = {
                "networks": "solana",
                "sort": "pool_created_at_desc",
                "include": "base_token,dex",
                "pool_created_hour_min": cohort["age_hours_min"],
                "pool_created_hour_max": cohort["age_hours_max"],
                "page": page,
            }
            url = PRO_BASE + "/onchain/pools/megafilter?" + urllib.parse.urlencode(params)
            endpoints_used.append(
                "GET /onchain/pools/megafilter?networks=solana"
                "&sort=pool_created_at_desc&include=base_token,dex"
                "&pool_created_hour_min=%d&pool_created_hour_max=%d&page=%d"
                % (cohort["age_hours_min"], cohort["age_hours_max"], page)
            )
            print("  live: cohort %s page %d ..." % (cohort["id"], page))
            try:
                payload = http_get_json(url, headers=headers, vault=use_vault)
            except RuntimeError as e:
                if "401" in str(e):
                    raise  # 401 aborts the whole run
                failed = str(e)
                print("  cohort %s FAILED: %s" % (cohort["id"], failed), file=sys.stderr)
                break
            items = payload.get("data") or []
            raw_items.extend(items)
            cohort_raw += len(items)
            # Map base_token id -> symbol from the `included` array
            # (megafilter include=base_token).
            token_symbols = {}
            for inc in payload.get("included") or []:
                if inc.get("type") == "token":
                    sym = (inc.get("attributes") or {}).get("symbol")
                    if sym:
                        token_symbols[inc.get("id")] = sym
            for item in items:
                row = normalise_pool(item, snapshot_time, token_symbols)
                cohort_rows_all.append(row)
                if row.get("pool_created_at"):
                    created.append(row["pool_created_at"])
                # Cohort assignment uses the UNROUNDED age (exact_age_hours),
                # never the rounded age_hours display field.
                if cohort_id_for_age(exact_age_hours(row["pool_created_at"], snapshot_time)) == cohort["id"]:
                    pools_by_cohort[cohort["id"]].append(row)
            if len(items) < LIVE_PER_PAGE:
                break  # last page for this cohort
            live_sleep()
        meta = cohort_meta[cohort["id"]]
        meta["n_raw"] = cohort_raw
        # True deduped count: unique pool addresses across ALL rows fetched
        # for this cohort, before the age filter and before the cap (M10).
        meta["n_deduped"] = len(dedup_pools(cohort_rows_all))
        if created:
            meta["min_pool_created_at"] = min(created)
            meta["max_pool_created_at"] = max(created)
        if failed is not None:
            meta["fetch_status"] = "fetch_failed"
            meta["fetch_error"] = failed
        print("  live: cohort %s raw=%d kept=%d fetch=%s min_created=%s max_created=%s"
              % (cohort["id"], cohort_raw, len(pools_by_cohort[cohort["id"]]),
                 meta["fetch_status"], meta["min_pool_created_at"],
                 meta["max_pool_created_at"]))
        live_sleep()

    failed_cohorts = [c for c, m in cohort_meta.items() if m["fetch_status"] == "fetch_failed"]
    note = (
        "Live snapshot from the CoinGecko Pro API (Analyst plan), "
        "Solana pools via /onchain/pools/megafilter, cohorts by pool age "
        "at snapshot time. Sort/cap: sort=pool_created_at_desc, pages 1-6 "
        "per cohort at 20/page (120 raw/cohort, 30 calls total), dedup "
        "by pool address keeping the LAST row per address BEFORE the cap "
        "of %d pools/cohort. Per-cohort pool_created_at ranges: %s. "
        "Figures are point-in-time: reserve and h24 volume as reported "
        "by CoinGecko at snapshot time.%s"
        % (MAX_POOLS_PER_COHORT,
           "; ".join("%s %s..%s (raw %d, %s)" % (
               c["id"], cohort_meta[c["id"]]["min_pool_created_at"],
               cohort_meta[c["id"]]["max_pool_created_at"],
               cohort_meta[c["id"]]["n_raw"], cohort_meta[c["id"]]["fetch_status"])
               for c in COHORTS),
           (" Failed cohorts (fetch_failed, no data — never n=0): %s."
            % ", ".join(failed_cohorts)) if failed_cohorts else "")
    )
    return pools_by_cohort, raw_items, endpoints_used, note, cohort_meta


def _fetch_new_pools_pages(url_for_page, endpoint_for_page, label, snapshot_time):
    """Fetch new_pools pages 1..N from one host.

    Returns (pools_by_cohort, raw_items, pages_fetched, endpoints_used,
    failure_note). A 401/429 after at least one successful page stops
    the fetch gracefully and is reported in failure_note instead of
    aborting — the pools actually received are kept.
    """
    pools_by_cohort = {c["id"]: [] for c in COHORTS}
    raw_items = []
    endpoints_used = []
    pages_fetched = 0
    failure_note = ""

    for page in range(1, SAMPLE_MAX_PAGES + 1):
        url = url_for_page(page)
        endpoints_used.append(endpoint_for_page(page))
        print("  sample (%s): page %d ..." % (label, page))
        try:
            payload = http_get_json(url, max_retries=2, keyless=True)
        except RuntimeError as e:
            if raw_items:
                failure_note = (
                    "Only %d of %d planned pages could be fetched from %s: "
                    "page %d failed (%s). The snapshot below uses only the "
                    "%d pools actually received; no numbers were estimated "
                    "to fill the gap."
                    % (pages_fetched, SAMPLE_MAX_PAGES, label, page, e,
                       len(raw_items))
                )
                print("  WARNING: " + failure_note, file=sys.stderr)
                break
            raise
        items = payload.get("data") or []
        raw_items.extend(items)
        pages_fetched += 1
        for item in items:
            row = normalise_pool(item, snapshot_time)
            # Cohort assignment uses the UNROUNDED age (exact_age_hours),
            # never the rounded age_hours display field.
            cid = cohort_id_for_age(exact_age_hours(row["pool_created_at"], snapshot_time))
            if cid:
                pools_by_cohort[cid].append(row)
        if len(items) < 20:
            break
        time.sleep(SAMPLE_SLEEP_SECONDS)
    return pools_by_cohort, raw_items, pages_fetched, endpoints_used, failure_note


def collect_sample(snapshot_time):
    """Sample mode: keyless new_pools, pages 1-3 (past 48h only).

    Primary source is the CoinGecko Demo host, as specified. In
    practice keyless /onchain calls from a shared cloud IP are gated
    hard: after a few calls the host answers 429 and then 401
    ("requests without API key are not allowed"). If the CoinGecko
    host yields zero pages, the collector falls back to
    api.geckoterminal.com — CoinGecko's own GeckoTerminal host serving
    the same onchain dataset keyless by design, same response schema.
    The snapshot note records which host actually served the data.

    Keyless access is a data limit, not a reason to fabricate: if a
    host fails after at least one successful page, the snapshot is
    built from the pools actually received and the note records
    exactly how many pages succeeded. Only a total failure (zero
    pages from both hosts) aborts the run.
    """
    def cg_url(page):
        return DEMO_BASE + "/onchain/networks/solana/new_pools?page=%d" % page

    def cg_endpoint(page):
        return "GET /onchain/networks/solana/new_pools?page=%d (api.coingecko.com)" % page

    def gt_url(page):
        return GT_BASE + "/networks/solana/new_pools?page=%d" % page

    def gt_endpoint(page):
        return "GET /networks/solana/new_pools?page=%d (api.geckoterminal.com)" % page

    try:
        pools_by_cohort, raw_items, pages, endpoints, failure_note = (
            _fetch_new_pools_pages(cg_url, cg_endpoint, "coingecko", snapshot_time)
        )
        host = "CoinGecko Demo API (api.coingecko.com)"
    except RuntimeError as e:
        print("  CoinGecko host refused keyless new_pools (%s)." % e,
              file=sys.stderr)
        print("  Falling back to GeckoTerminal host (same onchain dataset, "
              "keyless by design) ...", file=sys.stderr)
        pools_by_cohort, raw_items, pages, endpoints, failure_note = (
            _fetch_new_pools_pages(gt_url, gt_endpoint, "geckoterminal", snapshot_time)
        )
        host = ("GeckoTerminal API (api.geckoterminal.com) — CoinGecko's "
                "own onchain host, same dataset as /onchain/new_pools")
        failure_note = (
            "The CoinGecko Demo host refused keyless /onchain/new_pools "
            "calls (401: requests without an API key are not allowed "
            "from this shared IP), so this sample was fetched from "
            "GeckoTerminal instead. " + failure_note
        ).strip()

    note = (
        "SAMPLE snapshot from the keyless %s "
        "(new_pools endpoint, past 48h only). Only the "
        "youngest cohorts can be measured from the newest pools, and "
        "the sample covers only the newest %d pools (minutes old), so "
        "older cohorts are unmeasured here — their n=0 is a data "
        "limit, NOT a finding and NOT an estimate. Cohorts older "
        "than 48h cannot be reached by this endpoint at all. A full "
        "live snapshot needs the CoinGecko Analyst key "
        "(see .env.example). Up to %d pools stored per cohort. "
        % (host, len(raw_items), MAX_POOLS_PER_COHORT)
    )
    if failure_note:
        note += failure_note
    else:
        note += "All %d planned pages fetched successfully." % pages
    return pools_by_cohort, raw_items, endpoints, note


# ---------------------------------------------------------------------------
# Output
# ---------------------------------------------------------------------------

def write_outputs(snapshot, raw_items, data_dir):
    """Write latest.json + dated snapshot + raw file, and mirror the
    snapshot to site/data/latest.json (the file the page renders).

    The mirror target is <parent-of-data_dir>/site/data/latest.json;
    it is written only when that site/data directory already exists
    (e.g. it is skipped for --out scratch directories with no site
    tree next to them). Returns (latest, dated, raw, mirrored_or_None).
    """
    data_dir = os.path.abspath(data_dir)
    snapshots_dir = os.path.join(data_dir, "snapshots")
    raw_dir = os.path.join(data_dir, "raw")
    os.makedirs(snapshots_dir, exist_ok=True)
    os.makedirs(raw_dir, exist_ok=True)

    latest_path = os.path.join(data_dir, "latest.json")
    with open(latest_path, "w", encoding="utf-8") as f:
        json.dump(snapshot, f, indent=2, ensure_ascii=False)
        f.write("\n")

    stamp = snapshot["generated_at"].replace(":", "").replace("-", "")
    dated_path = os.path.join(snapshots_dir, "%s.json" % stamp)
    with open(dated_path, "w", encoding="utf-8") as f:
        json.dump(snapshot, f, indent=2, ensure_ascii=False)
        f.write("\n")

    raw_path = os.path.join(raw_dir, "%s.json" % stamp)
    with open(raw_path, "w", encoding="utf-8") as f:
        json.dump(
            {"generated_at": snapshot["generated_at"], "source": snapshot["source"],
             "count": len(raw_items), "data": raw_items},
            f, indent=2, ensure_ascii=False,
        )
        f.write("\n")

    site_data_dir = os.path.join(os.path.dirname(data_dir), "site", "data")
    mirrored_path = None
    if os.path.isdir(site_data_dir):
        mirrored_path = os.path.join(site_data_dir, "latest.json")
        with open(mirrored_path, "w", encoding="utf-8") as f:
            json.dump(snapshot, f, indent=2, ensure_ascii=False)
            f.write("\n")

    return latest_path, dated_path, raw_path, mirrored_path


def main(argv=None):
    parser = argparse.ArgumentParser(description="Hour Zero data collector")
    parser.add_argument("--sample", action="store_true",
                        help="sample mode: keyless Demo API, past 48h only")
    parser.add_argument("--force", action="store_true",
                        help="allow --sample even when a live (source: "
                        "coingecko) snapshot exists")
    parser.add_argument("--out", default=None,
                        help="data directory (default: <repo>/data)")
    args = parser.parse_args(argv)

    repo_root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    data_dir = args.out or os.path.join(repo_root, "data")
    snapshot_time = now_utc()

    if args.sample:
        # Guard (framework §5.6): never overwrite live with sample.
        latest_path = os.path.join(data_dir, "latest.json")
        if not args.force and os.path.exists(latest_path):
            try:
                with open(latest_path, "r", encoding="utf-8") as f:
                    existing = json.load(f)
                if existing.get("source") == "coingecko":
                    print("ERROR: refusing --sample: a live (source: "
                          "coingecko) snapshot already exists at %s "
                          "(generated_at %s). Re-run with --force to "
                          "overwrite it with sample data."
                          % (latest_path, existing.get("generated_at")),
                          file=sys.stderr)
                    return 2
            except (json.JSONDecodeError, OSError):
                pass
        print("Sample mode: keyless CoinGecko Demo API (new_pools, past 48h).")
        pools_by_cohort, raw_items, endpoints, note = collect_sample(snapshot_time)
        source = "sample"
        cohort_meta = None
    else:
        api_key, use_vault = load_api_key()
        if not api_key and not use_vault:
            print("ERROR: no CoinGecko API key found.\n"
                  "  Set COINGECKO_API_KEY in a .env file (see .env.example) "
                  "or as an environment variable,\n"
                  "  or run with --sample for a keyless sample snapshot.",
                  file=sys.stderr)
            if _VAULT_ERROR:
                print("  Secure Vault (custom.coingecko) was also "
                      "unavailable: %s" % _VAULT_ERROR, file=sys.stderr)
            return 2
        print("Live mode: CoinGecko Pro API (megafilter, Solana)%s."
              % (" via Secure Vault surrogate" if use_vault else ""))
        pools_by_cohort, raw_items, endpoints, note, cohort_meta = collect_live(
            api_key, snapshot_time, use_vault=use_vault)
        source = "coingecko"

    snapshot = build_snapshot(source, pools_by_cohort, snapshot_time, endpoints, note,
                              cohort_meta=cohort_meta)

    # Mark cohorts that could not be measured in sample mode.
    if source == "sample":
        for cohort in snapshot["cohorts"]:
            if cohort["age_hours_min"] >= 48:
                cohort["note"] = (
                    "Not measurable in sample mode: new_pools only covers "
                    "the past 48h, so n=0 here is a data limit, not a finding."
                )

    latest_path, dated_path, raw_path, mirrored_path = write_outputs(
        snapshot, raw_items, data_dir)

    total = sum(c["n"] for c in snapshot["cohorts"])
    print("\nSnapshot written:")
    print("  latest : %s" % latest_path)
    print("  mirror : %s" % (mirrored_path or "(skipped — no site/data next to %s)" % data_dir))
    print("  dated  : %s" % dated_path)
    print("  raw    : %s (%d pool objects)" % (raw_path, len(raw_items)))
    print("  source : %s | generated_at: %s | pools: %d"
          % (source, snapshot["generated_at"], total))
    print("  sort/cap: sort=pool_created_at_desc, dedup keep-last by pool "
          "address BEFORE cap %d/cohort" % MAX_POOLS_PER_COHORT)
    for c in snapshot["cohorts"]:
        print("    %-9s n=%-3d raw=%-3d active_alive=%s/%s (%s%%) "
              "legacy=%s strict=%s status=%s min_created=%s max_created=%s"
              % (c["id"], c["n"], c["n_raw"], c["n_active_alive"], c["n"],
                 c["pct_active_alive"], c["n_alive_legacy"],
                 c["n_strict_alive"], c["fetch_status"],
                 c["min_pool_created_at"], c["max_pool_created_at"]))
    return 0


if __name__ == "__main__":
    sys.exit(main())
