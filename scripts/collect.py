#!/usr/bin/env python3
"""Hour Zero — Solana launchpad survival data collector.

Collects Solana pool data from the CoinGecko onchain API and computes
per-cohort survival aggregates, writing data/latest.json (+ a dated copy
under data/snapshots/) and the raw API responses under data/raw/.

Two modes:
  * Live mode (default): needs a CoinGecko Pro "Analyst" key in .env
    (COINGECKO_API_KEY) or the environment. Calls the Pro API megafilter
    endpoint per age cohort, pages 1-2 per cohort.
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

MAX_POOLS_PER_COHORT = 40

ALIVE_RESERVE_MIN_USD = 1000.0
RESERVE_TIERS_USD = (1000, 10000, 100000)

PRO_BASE = "https://pro-api.coingecko.com/api/v3"
DEMO_BASE = "https://api.coingecko.com/api/v3"
GT_BASE = "https://api.geckoterminal.com/api/v2"

LIVE_SLEEP_SECONDS = 1.0        # well under the Analyst 500 RPM limit
SAMPLE_SLEEP_SECONDS = 20.0     # Demo plan is rate-limited (30 calls/min);
                               # keyless new_pools is gated even harder in
                               # practice (~1 call per short window), so be
                               # gentle and tolerate partial fetches (below).
SAMPLE_MAX_PAGES = 3
LIVE_MAX_PAGES = 2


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
    if not whole:
        return 0.0
    return round(100.0 * part / whole, 2)


# ---------------------------------------------------------------------------
# HTTP
# ---------------------------------------------------------------------------

def http_get_json(url, headers=None, max_retries=3, keyless=False):
    """GET a URL, return parsed JSON.

    Handles 429 by honouring Retry-After (or waiting 60s) and retrying;
    raises a clear RuntimeError on 401 or on repeated failure. Never
    logs headers (they may contain the API key).
    """
    headers = dict(headers or {})
    headers.setdefault("Accept", "application/json")
    last_error = None
    for attempt in range(1, max_retries + 1):
        req = urllib.request.Request(url, headers=headers, method="GET")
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
                wait = float(retry_after) if retry_after else 60.0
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
    """Alive = reserve >= $1,000 AND h24 volume > $0 (see SPEC.md)."""
    return pool["reserve_in_usd"] >= ALIVE_RESERVE_MIN_USD and pool["volume_h24_usd"] > 0


def cohort_id_for_age(age_hours):
    if age_hours is None:
        return None
    for c in COHORTS:
        if c["age_hours_min"] <= age_hours < c["age_hours_max"]:
            return c["id"]
    return None


# ---------------------------------------------------------------------------
# Aggregation
# ---------------------------------------------------------------------------

def aggregate_cohort(cohort_def, pools):
    """Compute the per-cohort aggregates for one cohort's pool rows."""
    n = len(pools)
    reserves = [p["reserve_in_usd"] for p in pools]
    fdvs = [p["fdv_usd"] for p in pools if p["fdv_usd"] > 0]

    by_venue = {}
    for p in pools:
        venue = p["dex"] or "unknown"
        by_venue.setdefault(venue, []).append(p)
    venue_rows = [
        {
            "dex": dex,
            "n": len(rows),
            "pct_alive": pct(sum(1 for p in rows if is_alive(p)), len(rows)),
        }
        for dex, rows in sorted(by_venue.items(), key=lambda kv: -len(kv[1]))
    ]

    result = {
        "id": cohort_def["id"],
        "age_label": cohort_def["age_label"],
        "age_hours_min": cohort_def["age_hours_min"],
        "age_hours_max": cohort_def["age_hours_max"],
        "n": n,
        "median_reserve_usd": median_or_none(reserves),
        "median_fdv_usd": median_or_none(fdvs),
        "pct_reserve_ge_1000": pct(sum(1 for r in reserves if r >= 1000), n),
        "pct_reserve_ge_10000": pct(sum(1 for r in reserves if r >= 10000), n),
        "pct_reserve_ge_100000": pct(sum(1 for r in reserves if r >= 100000), n),
        "pct_volume_h24_gt0": pct(sum(1 for p in pools if p["volume_h24_usd"] > 0), n),
        "pct_alive": pct(sum(1 for p in pools if is_alive(p)), n),
        "by_venue": venue_rows,
    }
    return result


def build_snapshot(source, pools_by_cohort, snapshot_time, endpoints_used, snapshot_note):
    cohorts = []
    all_pools = []
    for cohort_def in COHORTS:
        rows = pools_by_cohort.get(cohort_def["id"], [])
        rows = rows[:MAX_POOLS_PER_COHORT]
        cohorts.append(aggregate_cohort(cohort_def, rows))
        all_pools.extend(rows)

    return {
        "generated_at": iso_utc(snapshot_time),
        "source": source,
        "snapshot_note": snapshot_note,
        "cohorts": cohorts,
        "pools": all_pools,
        "methodology": {
            "alive_definition": (
                "Alive = reserve_in_usd >= $1,000 AND volume_usd.h24 > $0 "
                "at snapshot time."
            ),
            "thresholds": {
                "alive_reserve_usd_min": ALIVE_RESERVE_MIN_USD,
                "reserve_tiers_usd": list(RESERVE_TIERS_USD),
                "max_pools_stored_per_cohort": MAX_POOLS_PER_COHORT,
            },
            "endpoints_used": endpoints_used,
        },
    }


# ---------------------------------------------------------------------------
# Modes
# ---------------------------------------------------------------------------

def load_api_key():
    """Read COINGECKO_API_KEY from the environment or a local .env file.

    The key is returned in memory only and is never printed or written.
    """
    key = os.environ.get("COINGECKO_API_KEY", "").strip()
    if key:
        return key
    env_path = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), ".env")
    if os.path.exists(env_path):
        with open(env_path, "r", encoding="utf-8") as f:
            for line in f:
                line = line.strip()
                if line.startswith("COINGECKO_API_KEY="):
                    return line.split("=", 1)[1].strip().strip('"').strip("'")
    return ""


def collect_live(api_key, snapshot_time):
    """Live mode: megafilter per cohort, pages 1-2, Pro API."""
    headers = {"x-cg-pro-api-key": api_key}
    pools_by_cohort = {c["id"]: [] for c in COHORTS}
    raw_items = []
    endpoints_used = []

    for cohort in COHORTS:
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
            payload = http_get_json(url, headers=headers)
            items = payload.get("data") or []
            raw_items.extend(items)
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
                if cohort_id_for_age(row["age_hours"]) == cohort["id"]:
                    pools_by_cohort[cohort["id"]].append(row)
            if len(items) < 20:
                break  # last page for this cohort
            time.sleep(LIVE_SLEEP_SECONDS)
        time.sleep(LIVE_SLEEP_SECONDS)

    note = (
        "Live snapshot from the CoinGecko Pro API (Analyst plan), "
        "Solana pools via /onchain/pools/megafilter, cohorts by pool age "
        "at snapshot time. Up to %d pools stored per cohort "
        "(pages 1-2 per cohort, newest first). Figures are point-in-time: "
        "reserve and h24 volume as reported by CoinGecko at snapshot time."
        % MAX_POOLS_PER_COHORT
    )
    return pools_by_cohort, raw_items, endpoints_used, note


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
            cid = cohort_id_for_age(row["age_hours"])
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

    return latest_path, dated_path, raw_path


def main(argv=None):
    parser = argparse.ArgumentParser(description="Hour Zero data collector")
    parser.add_argument("--sample", action="store_true",
                        help="sample mode: keyless Demo API, past 48h only")
    parser.add_argument("--out", default=None,
                        help="data directory (default: <repo>/data)")
    args = parser.parse_args(argv)

    repo_root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    data_dir = args.out or os.path.join(repo_root, "data")
    snapshot_time = now_utc()

    if args.sample:
        print("Sample mode: keyless CoinGecko Demo API (new_pools, past 48h).")
        pools_by_cohort, raw_items, endpoints, note = collect_sample(snapshot_time)
        source = "sample"
    else:
        api_key = load_api_key()
        if not api_key:
            print("ERROR: no CoinGecko API key found.\n"
                  "  Set COINGECKO_API_KEY in a .env file (see .env.example) "
                  "or as an environment variable,\n"
                  "  or run with --sample for a keyless sample snapshot.",
                  file=sys.stderr)
            return 2
        print("Live mode: CoinGecko Pro API (megafilter, Solana).")
        pools_by_cohort, raw_items, endpoints, note = collect_live(api_key, snapshot_time)
        source = "coingecko"

    snapshot = build_snapshot(source, pools_by_cohort, snapshot_time, endpoints, note)

    # Mark cohorts that could not be measured in sample mode.
    if source == "sample":
        for cohort in snapshot["cohorts"]:
            if cohort["age_hours_min"] >= 48:
                cohort["note"] = (
                    "Not measurable in sample mode: new_pools only covers "
                    "the past 48h, so n=0 here is a data limit, not a finding."
                )

    latest_path, dated_path, raw_path = write_outputs(snapshot, raw_items, data_dir)

    total = sum(c["n"] for c in snapshot["cohorts"])
    print("\nSnapshot written:")
    print("  latest : %s" % latest_path)
    print("  dated  : %s" % dated_path)
    print("  raw    : %s (%d pool objects)" % (raw_path, len(raw_items)))
    print("  source : %s | generated_at: %s | pools: %d"
          % (source, snapshot["generated_at"], total))
    for c in snapshot["cohorts"]:
        print("    %-9s n=%-3d pct_alive=%s%% median_reserve=%s"
              % (c["id"], c["n"], c["pct_alive"], c["median_reserve_usd"]))
    return 0


if __name__ == "__main__":
    sys.exit(main())
