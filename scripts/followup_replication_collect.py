#!/usr/bin/env python3
"""Hour Zero Fix 1+3 data collection (additive only).

1) Longitudinal re-check: re-query every pool address in the shipped
   data/latest.json via GET /onchain/networks/solana/pools/{address}.
2) Replication snapshot: fresh collect.py live logic (megafilter,
   5 cohort windows, pages 1-6) written to data/replication-<stamp>.json.

NEVER writes data/latest.json or site/data/latest.json.
Key: COINGECKO_API_KEY env var (external clone) or the Secure Vault
surrogate (custom.coingecko); never printed, logged, or written.
Missing numeric fields stay null with fields_missing=true (never 0.0).

Usage:
    python3 scripts/followup_replication_collect.py --dry-run
    python3 scripts/followup_replication_collect.py --confirm-full
(--help / --dry-run make no API calls and write nothing; the full
collection requires the explicit --confirm-full flag.)
"""
import argparse
import hashlib
import importlib.util
import json
import math
import os
import statistics
import sys
import time
import urllib.error
import urllib.request
from datetime import datetime, timezone

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(REPO, "data")
PRO_BASE = "https://pro-api.coingecko.com/api/v3"

def _attach_auth(req):
    """COINGECKO_API_KEY env (external clone) else Vault surrogate.

    Lazy surrogate import so --help/--dry-run and external clones
    without the Muse credential helper still work. Key never printed.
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


def stamp(dt):
    return dt.strftime("%Y%m%dT%H%M%SZ")


def sha256(path):
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def wilson(k, n, z=1.96):
    if n == 0:
        return None
    p = k / n
    d = 1 + z * z / n
    centre = (p + z * z / (2 * n)) / d
    half = z * math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / d
    return [round(100 * max(0.0, centre - half), 2),
            round(100 * min(1.0, centre + half), 2)]


def pct(k, n):
    return None if n == 0 else round(100.0 * k / n, 2)


def median(vals):
    vals = [v for v in vals if v is not None]
    return round(statistics.median(vals), 2) if vals else None


def active(reserve, volume, tx):
    if reserve is None or volume is None or tx is None:
        return False
    return reserve >= 1000.0 and volume >= 10.0 and tx >= 2


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args):
        raise RuntimeError("redirect refused, verify the endpoint")


OPENER = urllib.request.build_opener(NoRedirect())


def get_pool(address):
    """Return (http_status, payload_dict_or_None, attempts)."""
    url = f"{PRO_BASE}/onchain/networks/solana/pools/{address}"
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


def fnum(v):
    """Missing/unparseable numeric -> None (never silently 0.0).

    A pool with missing reserve/volume/tx is fields_missing=True,
    active_alive=False, counted separately, kept in denominators.
    """
    try:
        return float(v) if v is not None else None
    except (TypeError, ValueError):
        return None


def summarise_followup(rows):
    found = [r for r in rows if r["found"]]
    k = sum(1 for r in rows if r["active_alive"])
    return {
        "n_original": len(rows),
        "n_found": len(found),
        "n_not_found": len(rows) - len(found),
        "n_fields_missing_found": sum(1 for r in found if r.get("fields_missing")),
        "n_active_alive": k,
        "pct_active_of_original": pct(k, len(rows)),
        "wilson95_pct_of_original": wilson(k, len(rows)),
        "pct_active_of_found": pct(k, len(found)),
        "wilson95_pct_of_found": wilson(k, len(found)),
        "median_reserve_usd_found": median([r["reserve_in_usd"] for r in found]),
        "median_volume_h24_usd_found": median([r["volume_h24_usd"] for r in found]),
        "median_tx_count_h24_found": median([r["tx_count_h24"] for r in found]),
        "n_reserve_ge_1000_found": sum(1 for r in found if (r["reserve_in_usd"] or -1) >= 1000),
        "n_volume_h24_ge_10_found": sum(1 for r in found if (r["volume_h24_usd"] or -1) >= 10),
        "n_tx_h24_ge_2_found": sum(1 for r in found if (r["tx_count_h24"] or -1) >= 2),
        "n_graduated_completed_found": sum(
            1 for r in found if r.get("launchpad_completed") is True),
    }


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--dry-run", action="store_true",
                    help="print plan; no API calls, no writes")
    ap.add_argument("--confirm-full", action="store_true",
                    help="run the real followup + replication collection")
    args = ap.parse_args(argv)
    if args.dry_run:
        print("DRY RUN: no API calls, no files written. Would re-query "
              "the 489 shipped pools one by one, then collect a fresh "
              "replication snapshot (collect.py live logic), writing "
              "data/followup-<stamp>.json + data/replication-<stamp>.json "
              "(+ raw twins). Real run: python3 "
              "scripts/followup_replication_collect.py --confirm-full")
        return 0
    if not args.confirm_full:
        print("Refusing: choose --dry-run or --confirm-full (the real "
              "collection). --help makes no calls.", file=sys.stderr)
        return 2
    latest_path = os.path.join(DATA, "latest.json")
    site_latest = os.path.join(REPO, "site", "data", "latest.json")
    sha_before = sha256(latest_path)
    sha_site_before = sha256(site_latest)
    print(f"latest.json sha256 before: {sha_before}")
    with open(latest_path) as f:
        shipped = json.load(f)
    pools = shipped["pools"]
    # Original cohort = slice of pools[] in cohort order (build_snapshot
    # extends pools cohort by cohort; sizes from cohorts[].n).
    original = []
    i = 0
    for c in shipped["cohorts"]:
        for p in pools[i:i + c["n"]]:
            original.append((c["id"], c["age_label"], p))
        i += c["n"]
    assert len(original) == len(pools) == 489, (len(original), len(pools))
    assert len({p["address"] for _, _, p in original}) == 489

    # ---- 1) Longitudinal re-check -------------------------------------
    start = now()
    st = stamp(start)
    rows, raw_entries, calls = [], [], 0
    for idx, (cid, label, p) in enumerate(original, 1):
        fetched = now()
        status, payload, attempts = get_pool(p["address"])
        calls += attempts
        raw_entries.append({"address": p["address"], "original_cohort_id": cid,
                            "http_status": status, "fetched_at": iso(fetched),
                            "response": payload})
        data = (payload or {}).get("data") if isinstance(payload, dict) else None
        found = status == 200 and isinstance(data, dict) and bool(data.get("attributes"))
        row = {
            "address": p["address"],
            "original_cohort_id": cid,
            "original_cohort_label": label,
            "original_pool_created_at": p["pool_created_at"],
            "original_dex": p.get("dex"),
            "original_reserve_in_usd": p["reserve_in_usd"],
            "original_volume_h24_usd": p["volume_h24_usd"],
            "original_tx_count_h24": p["tx_count_h24"],
            "original_active_alive": active(p["reserve_in_usd"],
                                            p["volume_h24_usd"], p["tx_count_h24"]),
            "found": found,
            "http_status": status,
            "fetched_at": iso(fetched),
            "reserve_in_usd": None, "volume_h24_usd": None, "tx_count_h24": None,
            "active_alive": False,  # not-found counts not-active; found flag separates it
            "fields_missing": True,
            "dex_now": None, "pool_created_at_now": None,
            "age_days_at_recheck": None, "launchpad_completed": None,
            "migrated_destination_pool_address": None,
        }
        if found:
            attrs = data["attributes"]
            tx = ((attrs.get("transactions") or {}).get("h24") or {})
            reserve = fnum(attrs.get("reserve_in_usd"))
            volume = fnum((attrs.get("volume_usd") or {}).get("h24"))
            buys, sells = fnum(tx.get("buys")), fnum(tx.get("sells"))
            txc = int(buys + sells) if buys is not None and sells is not None else None
            created = datetime.fromisoformat(
                p["pool_created_at"].replace("Z", "+00:00"))
            lp = attrs.get("launchpad_details") or {}
            row.update({
                "reserve_in_usd": reserve, "volume_h24_usd": volume,
                "tx_count_h24": txc, "active_alive": active(reserve, volume, txc),
                "fields_missing": reserve is None or volume is None or txc is None,
                "dex_now": (((data.get("relationships") or {}).get("dex") or {})
                            .get("data") or {}).get("id"),
                "pool_created_at_now": attrs.get("pool_created_at"),
                "age_days_at_recheck": round(
                    (fetched - created).total_seconds() / 86400.0, 3),
                "launchpad_completed": lp.get("completed"),
                "migrated_destination_pool_address":
                    lp.get("migrated_destination_pool_address"),
            })
        rows.append(row)
        if idx % 50 == 0 or idx == len(original):
            print(f"  followup {idx}/{len(original)} "
                  f"found={sum(r['found'] for r in rows)} "
                  f"active={sum(r['active_alive'] for r in rows)}")
        time.sleep(0.2)
    end = now()
    by_cohort = {}
    for c in shipped["cohorts"]:
        by_cohort[c["id"]] = summarise_followup(
            [r for r in rows if r["original_cohort_id"] == c["id"]])
        by_cohort[c["id"]]["age_label"] = c["age_label"]
    followup = {
        "kind": "longitudinal_recheck",
        "generated_at": iso(end),
        "fetch_started_at": iso(start),
        "fetch_ended_at": iso(end),
        "original_snapshot_generated_at": shipped["generated_at"],
        "original_snapshot_sha256": sha_before,
        "endpoint": "GET /onchain/networks/solana/pools/{address} (pro-api.coingecko.com)",
        "api_calls_this_run": calls,
        "definition": "Active-Alive = reserve_in_usd >= 1000 AND volume_h24 >= 10 "
                      "AND tx_count_h24 >= 2 at re-check time. Not-found pools "
                      "(HTTP 404 / no data) are their own category: found=false, "
                      "active_alive=false, never dropped from the original denominator.",
        "summary_by_original_cohort": by_cohort,
        "summary_overall": summarise_followup(rows),
        "pools": rows,
    }
    fpath = os.path.join(DATA, f"followup-{st}.json")
    with open(fpath, "w") as f:
        json.dump(followup, f, indent=2)
        f.write("\n")
    raw_path = os.path.join(DATA, "raw", f"followup-{st}.json")
    with open(raw_path, "w") as f:
        json.dump({"kind": "longitudinal_recheck_raw", "fetch_started_at": iso(start),
                   "fetch_ended_at": iso(end), "count": len(raw_entries),
                   "entries": raw_entries}, f, indent=2)
        f.write("\n")
    print(f"followup written: {fpath} calls={calls} "
          f"overall={json.dumps(followup['summary_overall'])}")

    # ---- 2) Replication snapshot (collect.py logic, additive file) ----
    spec = importlib.util.spec_from_file_location(
        "collect", os.path.join(REPO, "scripts", "collect.py"))
    collect = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(collect)
    api_key, use_vault = collect.load_api_key()
    if not api_key and not use_vault:
        raise RuntimeError("no CoinGecko credential available")
    snap_time = now()
    rst = stamp(snap_time)
    pools_by_cohort, raw_items, endpoints, note, meta = collect.collect_live(
        api_key, snap_time, use_vault=use_vault)
    snapshot = collect.build_snapshot("coingecko", pools_by_cohort, snap_time,
                                      endpoints, note, cohort_meta=meta)
    # Tag pools with cohort id (slice order) + Wilson CIs for the report.
    i = 0
    for c in snapshot["cohorts"]:
        for p in snapshot["pools"][i:i + c["n"]]:
            p["cohort_id"] = c["id"]
        i += c["n"]
        c["wilson95_pct_active_alive"] = wilson(c["n_active_alive"], c["n"])
    c01 = next(c for c in snapshot["cohorts"] if c["id"] == "0-1h")
    c16 = next(c for c in snapshot["cohorts"] if c["id"] == "1-6h")
    snapshot["kind"] = "replication_snapshot"
    snapshot["api_calls_this_run"] = len(endpoints)
    snapshot["delta_1h_pp"] = (None if c01["pct_active_alive"] is None
                               or c16["pct_active_alive"] is None else
                               round(c01["pct_active_alive"]
                                     - c16["pct_active_alive"], 2))
    snapshot["original_snapshot_generated_at"] = shipped["generated_at"]
    rpath = os.path.join(DATA, f"replication-{rst}.json")
    with open(rpath, "w") as f:
        json.dump(snapshot, f, indent=2)
        f.write("\n")
    rraw = os.path.join(DATA, "raw", f"replication-{rst}.json")
    with open(rraw, "w") as f:
        json.dump({"generated_at": snapshot["generated_at"], "source": "coingecko",
                   "count": len(raw_items), "data": raw_items}, f, indent=2)
        f.write("\n")
    print(f"replication written: {rpath} calls={len(endpoints)} "
          f"raw={len(raw_items)} delta_1h_pp={snapshot['delta_1h_pp']}")
    for c in snapshot["cohorts"]:
        print(f"  {c['id']} n={c['n']} raw={c['n_raw']} "
              f"active={c['n_active_alive']} pct={c['pct_active_alive']} "
              f"wilson={c['wilson95_pct_active_alive']} status={c['fetch_status']}")

    sha_after, sha_site_after = sha256(latest_path), sha256(site_latest)
    print(f"latest.json sha256 after: {sha_after} unchanged={sha_after == sha_before}")
    print(f"site/data/latest.json unchanged={sha_site_after == sha_site_before}")
    assert sha_after == sha_before and sha_site_after == sha_site_before
    print(json.dumps({"followup_file": fpath, "followup_raw": raw_path,
                      "followup_calls": calls, "replication_file": rpath,
                      "replication_raw": rraw,
                      "replication_calls": len(endpoints)}))


if __name__ == "__main__":
    sys.exit(main())
