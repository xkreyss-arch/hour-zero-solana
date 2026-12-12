#!/usr/bin/env python3
"""Shared helpers for Hour Zero fix round 3 (additive panels only).

Key handling: if COINGECKO_API_KEY is set in the environment (external
clone), it is sent as the x-cg-pro-api-key header and never printed,
logged, or written. Otherwise the Secure Vault surrogate
(custom.coingecko) is used and the real key is never in this process.
Missing numeric fields stay None (never silently 0.0): a pool with a
missing reserve/volume/tx is active_alive=False AND fields_missing=True,
counted separately, kept in every denominator.
"""
import hashlib
import importlib.util
import json
import math
import os
import statistics
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime, timedelta, timezone

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(REPO, "data")
PRO_BASE = "https://pro-api.coingecko.com/api/v3"
EXPECTED_LATEST_SHA256 = (
    "59aeac036e94132c3e6fd04d462d466aa358501469aa9d17371905cbca5dcf87")
WIB = timezone(timedelta(hours=7), name="WIB")
def _attach_auth(req):
    """COINGECKO_API_KEY env (external clone) else Vault surrogate.

    The surrogate import is lazy so --help / dry-runs / external clones
    without the Muse credential helper still work.
    """
    key = os.environ.get("COINGECKO_API_KEY", "").strip()
    if key:
        req.add_header("x-cg-pro-api-key", key)
        return
    sys.path.insert(0, "/opt/muse/skills/custom-connector-setup/bin")
    try:
        from dynamic_credentials import add_surrogate_to_request
    except ImportError as e:
        raise RuntimeError(
            "no COINGECKO_API_KEY env var and Secure Vault surrogate "
            "unavailable; set COINGECKO_API_KEY to your CoinGecko Pro "
            "key (see README)") from e
    add_surrogate_to_request(req, "custom.coingecko",
                             allowed_hosts=["pro-api.coingecko.com"])


def now():
    return datetime.now(timezone.utc)


def iso(dt):
    return dt.strftime("%Y-%m-%dT%H:%M:%SZ")


def iso_wib(dt):
    return dt.astimezone(WIB).strftime("%Y-%m-%dT%H:%M:%S+07:00")


def stamp(dt):
    return dt.strftime("%Y%m%dT%H%M%SZ")


def parse_iso(s):
    return datetime.fromisoformat(s.replace("Z", "+00:00")) if s else None


def sha256(path):
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def check_latest_frozen():
    sha = sha256(os.path.join(DATA, "latest.json"))
    assert sha == EXPECTED_LATEST_SHA256, f"latest.json sha changed: {sha}"
    return sha


def wilson(k, n, z=1.96):
    """Wilson 95% CI in percent; None if n<30 (suppression rule)."""
    if n == 0 or n < 30:
        return None
    p = k / n
    d = 1 + z * z / n
    centre = (p + z * z / (2 * n)) / d
    half = z * math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / d
    return [round(100 * max(0.0, centre - half), 2),
            round(100 * min(1.0, centre + half), 2)]


def wilson_prop(k, n, z=1.96):
    if n == 0:
        return (None, None)
    p = k / n
    d = 1 + z * z / n
    centre = (p + z * z / (2 * n)) / d
    half = z * math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / d
    return (max(0.0, centre - half), min(1.0, centre + half))


def newcombe_pp(k1, n1, k2, n2):
    """Newcombe 95% CI for p1-p2 in pp (no suppression; caller labels)."""
    if not n1 or not n2:
        return None
    p1, p2 = k1 / n1, k2 / n2
    l1, u1 = wilson_prop(k1, n1)
    l2, u2 = wilson_prop(k2, n2)
    diff = p1 - p2
    lo = diff - math.sqrt((p1 - l1) ** 2 + (u2 - p2) ** 2)
    hi = diff + math.sqrt((u1 - p1) ** 2 + (p2 - l2) ** 2)
    return [round(100 * lo, 2), round(100 * hi, 2)]


def pct(k, n):
    return None if n == 0 or n < 30 else round(100.0 * k / n, 2)


def median(vals):
    vals = [v for v in vals if v is not None]
    return round(statistics.median(vals), 4) if vals else None


def fnum_or_none(v):
    try:
        return float(v) if v is not None else None
    except (TypeError, ValueError):
        return None


def active_alive(reserve, volume, tx, reserve_min=1000.0, volume_min=10.0,
                 tx_min=2):
    if reserve is None or volume is None or tx is None:
        return False
    return reserve >= reserve_min and volume >= volume_min and tx >= tx_min


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args):
        raise RuntimeError("redirect refused, verify the endpoint")


OPENER = urllib.request.build_opener(NoRedirect())


def http_get(url):
    """Return (http_status, payload_or_None, attempts). Env key or surrogate."""
    for attempt in range(1, 4):
        req = urllib.request.Request(url, headers={"Accept": "application/json"})
        _attach_auth(req)
        try:
            with OPENER.open(req, timeout=60) as resp:
                return resp.status, json.loads(resp.read().decode("utf-8")), attempt
        except urllib.error.HTTPError as e:
            body = e.read().decode("utf-8", "replace")
            try:
                payload = json.loads(body) if body else None
            except json.JSONDecodeError:
                payload = {"raw_body": body[:500]}
            if e.code == 401:
                raise RuntimeError("401 Unauthorized: key missing/invalid; aborting")
            if e.code == 404:
                return 404, payload, attempt
            if e.code == 429 and attempt < 3:
                ra = e.headers.get("Retry-After") if e.headers else None
                wait = min(float(ra), 300.0) if ra else 60.0
                print(f"  429; waiting {wait:.0f}s", file=sys.stderr)
                time.sleep(wait)
                continue
            if e.code >= 500 and attempt < 3:
                time.sleep(5.0 * attempt)
                continue
            return e.code, payload, attempt
        except urllib.error.URLError:
            if attempt == 3:
                raise
            time.sleep(5.0 * attempt)
    raise RuntimeError("unreachable")


def megafilter_page(hour_min, hour_max, page):
    params = {"networks": "solana", "sort": "pool_created_at_desc",
              "include": "base_token,dex",
              "pool_created_hour_min": hour_min,
              "pool_created_hour_max": hour_max, "page": page}
    url = PRO_BASE + "/onchain/pools/megafilter?" + urllib.parse.urlencode(params)
    endpoint = ("GET /onchain/pools/megafilter?networks=solana"
                "&sort=pool_created_at_desc&include=base_token,dex"
                f"&pool_created_hour_min={hour_min}"
                f"&pool_created_hour_max={hour_max}&page={page}")
    status, payload, attempts = http_get(url)
    return endpoint, status, payload, attempts


def get_pool(address):
    url = f"{PRO_BASE}/onchain/networks/solana/pools/{address}"
    return http_get(url)


def row_from_item(item, fetched_at, token_symbols=None):
    """Flat per-pool row; missing numerics stay None."""
    attrs = item.get("attributes") or {}
    rels = item.get("relationships") or {}
    dex_id = ((rels.get("dex") or {}).get("data") or {}).get("id")
    base_id = ((rels.get("base_token") or {}).get("data") or {}).get("id")
    tx = ((attrs.get("transactions") or {}).get("h24") or {})
    buys, sells = fnum_or_none(tx.get("buys")), fnum_or_none(tx.get("sells"))
    txc = int(buys + sells) if buys is not None and sells is not None else None
    reserve = fnum_or_none(attrs.get("reserve_in_usd"))
    volume = fnum_or_none((attrs.get("volume_usd") or {}).get("h24"))
    lp = attrs.get("launchpad_details") or {}
    created = parse_iso(attrs.get("pool_created_at"))
    return {
        "address": attrs.get("address"),
        "name": attrs.get("name"),
        "symbol": (token_symbols or {}).get(base_id),
        "base_token_id": base_id,
        "dex": dex_id,
        "pool_created_at": attrs.get("pool_created_at"),
        "fetched_at": iso(fetched_at),
        "age_minutes_at_fetch": (round((fetched_at - created).total_seconds() / 60.0, 3)
                                 if created else None),
        "reserve_in_usd": reserve,
        "volume_h24_usd": volume,
        "fdv_usd": fnum_or_none(attrs.get("fdv_usd")),
        "tx_count_h24": txc,
        "fields_missing": reserve is None or volume is None or txc is None,
        "active_alive": active_alive(reserve, volume, txc),
        "launchpad_completed": lp.get("completed"),
        "migrated_destination_pool_address":
            lp.get("migrated_destination_pool_address"),
    }


def token_symbols_of(payload):
    out = {}
    for inc in (payload or {}).get("included") or []:
        if inc.get("type") == "token":
            sym = (inc.get("attributes") or {}).get("symbol")
            if sym:
                out[inc.get("id")] = sym
    return out


def summarise_rows(rows, denominator=None):
    """Active-Alive summary; denominator defaults to len(rows)."""
    n = denominator if denominator is not None else len(rows)
    found = [r for r in rows if r.get("found", True)]
    k = sum(1 for r in rows if r.get("active_alive"))
    return {
        "n_denominator": n,
        "n_found": len(found),
        "n_not_found": n - len(found),
        "n_active_alive": k,
        "pct_active_alive": pct(k, n),
        "wilson95_pct_active_alive": wilson(k, n),
        "pct_suppressed_n_lt_30": n < 30,
        "n_fields_missing_found": sum(1 for r in found if r.get("fields_missing")),
        "median_reserve_usd_found": median([r.get("reserve_in_usd") for r in found]),
        "median_volume_h24_usd_found": median([r.get("volume_h24_usd") for r in found]),
        "median_tx_count_h24_found": median([r.get("tx_count_h24") for r in found]),
        "n_reserve_ge_1000_found": sum(1 for r in found
                                       if (r.get("reserve_in_usd") or -1) >= 1000),
        "n_volume_h24_ge_10_found": sum(1 for r in found
                                        if (r.get("volume_h24_usd") or -1) >= 10),
        "n_tx_h24_ge_2_found": sum(1 for r in found
                                   if (r.get("tx_count_h24") or -1) >= 2),
        "n_graduated_completed_true_found": sum(
            1 for r in found if r.get("launchpad_completed") is True),
        "n_migrated_destination_present_found": sum(
            1 for r in found if r.get("migrated_destination_pool_address")),
    }


def write_json_refuse_overwrite(path, obj):
    if os.path.exists(path):
        raise RuntimeError(f"refusing to overwrite existing {path}")
    with open(path, "w") as f:
        json.dump(obj, f, indent=2)
        f.write("\n")
