#!/usr/bin/env python3
"""Hour Zero improvement round 2 — BIGGER replication snapshot (additive only).

Same megafilter method as Snapshot 1 / replication 1 (scripts/collect.py
live logic: networks=solana, sort=pool_created_at_desc,
include=base_token,dex, pool_created_hour_min/max per cohort, 20/page,
age filter vs snapshot start using UNROUNDED age, dedup by pool address
keep-last BEFORE the cap), with two scale changes, pre-specified here:

  * pages are fetched adaptively per cohort until the deduped,
    age-filtered count reaches TARGET_N (220) or MAX_PAGES (25) is hit,
    whichever comes first;
  * the per-cohort cap is TARGET_N (220) instead of 100.

Pagination-limit honesty: fetching also stops for a cohort when a page
returns 0 items, fewer than 20 items (last page), only addresses already
seen on earlier pages of that cohort (all-duplicate page = pagination
ceiling), or an HTTP error (recorded verbatim; earlier pages are kept,
never discarded and never padded). Per-page diagnostics (items, new vs
duplicate addresses, created-at range) are stored in the snapshot and
the raw file, so any pagination limit is visible in the shipped data.

Writes ONLY:
  data/replication2-<stamp>.json        (schema style of replication 1)
  data/raw/replication2-<stamp>.json    (full per-page responses)
NEVER writes data/latest.json or site/data/latest.json (sha256 checked
before/after; abort if changed). The CoinGecko key is obtained via the
Secure Vault surrogate (custom.coingecko) through collect.py's
load_api_key()/http_get_json(vault=...) and is never printed/logged/written.

Usage:
    python3 scripts/replication2_collect.py [--target 220] [--max-pages 25]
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
import urllib.parse
from datetime import datetime, timezone

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(REPO, "data")
SLEEP_SECONDS = 0.5  # ~<=120 RPM incl. latency; Analyst cap is 500 RPM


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
    """Wilson 95% CI in percent; None if n==0."""
    if n == 0:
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


def newcombe_diff_pp(k1, n1, k2, n2):
    """Newcombe 95% CI (method 10) for p1-p2, in percentage points."""
    if not n1 or not n2:
        return None
    p1, p2 = k1 / n1, k2 / n2
    l1, u1 = wilson_prop(k1, n1)
    l2, u2 = wilson_prop(k2, n2)
    diff = p1 - p2
    lo = diff - math.sqrt((p1 - l1) ** 2 + (u2 - p2) ** 2)
    hi = diff + math.sqrt((u1 - p1) ** 2 + (p2 - l2) ** 2)
    return [round(100 * lo, 2), round(100 * hi, 2)]


def load_collect():
    spec = importlib.util.spec_from_file_location(
        "collect", os.path.join(REPO, "scripts", "collect.py"))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--target", type=int, default=220,
                    help="deduped age-filtered pools/cohort to reach; also the cap")
    ap.add_argument("--max-pages", type=int, default=25,
                    help="hard page ceiling per cohort (pagination probe bound)")
    args = ap.parse_args(argv)
    target, max_pages = args.target, args.max_pages

    latest_path = os.path.join(DATA, "latest.json")
    sha_before = sha256(latest_path)
    print(f"latest.json sha256 before: {sha_before}")
    with open(latest_path) as f:
        shipped = json.load(f)

    collect = load_collect()
    api_key, use_vault = collect.load_api_key()
    if not api_key and not use_vault:
        raise RuntimeError("no CoinGecko credential available (vault/env/.env)")
    headers = {} if use_vault else {"x-cg-pro-api-key": api_key}

    # Age-filter reference, as in collect_live; truncated to seconds so
    # generated_at is the exact reference an independent recount uses.
    snapshot_time = now().replace(microsecond=0)
    fetch_started = snapshot_time
    st = stamp(snapshot_time)
    out_path = os.path.join(DATA, f"replication2-{st}.json")
    raw_path = os.path.join(DATA, "raw", f"replication2-{st}.json")
    for p in (out_path, raw_path):
        if os.path.exists(p):
            raise RuntimeError(f"refusing to overwrite existing {p}")

    pools_by_cohort, cohort_meta, raw_pages, endpoints = {}, {}, [], []
    calls = 0
    for cohort in collect.COHORTS:
        cid = cohort["id"]
        kept_rows = []          # age-filtered rows, fetch order
        seen_addresses = set()  # every address seen on any page (raw)
        page_diags = []
        cohort_raw = 0
        created_all = []
        stop_reason = None
        fetch_error = None
        for page in range(1, max_pages + 1):
            params = {
                "networks": "solana",
                "sort": "pool_created_at_desc",
                "include": "base_token,dex",
                "pool_created_hour_min": cohort["age_hours_min"],
                "pool_created_hour_max": cohort["age_hours_max"],
                "page": page,
            }
            url = (collect.PRO_BASE + "/onchain/pools/megafilter?"
                   + urllib.parse.urlencode(params))
            endpoint = ("GET /onchain/pools/megafilter?networks=solana"
                        "&sort=pool_created_at_desc&include=base_token,dex"
                        "&pool_created_hour_min=%d&pool_created_hour_max=%d&page=%d"
                        % (cohort["age_hours_min"], cohort["age_hours_max"], page))
            endpoints.append(endpoint)
            fetched_at = now()
            calls += 1
            try:
                payload = collect.http_get_json(url, headers=headers,
                                                vault=use_vault)
            except RuntimeError as e:
                if "401" in str(e):
                    raise  # 401 aborts the whole run, as in collect_live
                fetch_error = str(e)
                stop_reason = f"http_error_on_page_{page}"
                page_diags.append({"page": page, "fetched_at": iso(fetched_at),
                                   "http_error": fetch_error, "n_items": 0})
                raw_pages.append({"cohort_id": cid, "page": page,
                                  "fetched_at": iso(fetched_at),
                                  "endpoint": endpoint,
                                  "http_error": fetch_error, "response": None})
                print(f"  {cid} page {page}: ERROR {fetch_error}", file=sys.stderr)
                break
            items = payload.get("data") or []
            token_symbols = {}
            for inc in payload.get("included") or []:
                if inc.get("type") == "token":
                    sym = (inc.get("attributes") or {}).get("symbol")
                    if sym:
                        token_symbols[inc.get("id")] = sym
            page_addresses, page_created = [], []
            for item in items:
                row = collect.normalise_pool(item, snapshot_time, token_symbols)
                if row.get("address"):
                    page_addresses.append(row["address"])
                if row.get("pool_created_at"):
                    page_created.append(row["pool_created_at"])
                    created_all.append(row["pool_created_at"])
                if collect.cohort_id_for_age(
                        collect.exact_age_hours(row["pool_created_at"],
                                                snapshot_time)) == cid:
                    kept_rows.append(row)
            n_new = len([a for a in page_addresses if a not in seen_addresses])
            seen_addresses.update(page_addresses)
            cohort_raw += len(items)
            deduped_so_far = len(collect.dedup_pools(kept_rows))
            page_diags.append({
                "page": page, "fetched_at": iso(fetched_at),
                "n_items": len(items),
                "n_new_addresses": n_new,
                "n_duplicate_addresses": len(page_addresses) - n_new,
                "min_pool_created_at": min(page_created) if page_created else None,
                "max_pool_created_at": max(page_created) if page_created else None,
                "deduped_age_filtered_cumulative": deduped_so_far,
            })
            raw_pages.append({"cohort_id": cid, "page": page,
                              "fetched_at": iso(fetched_at),
                              "endpoint": endpoint, "http_error": None,
                              "response": payload})
            print(f"  {cid} page {page}: items={len(items)} new={n_new} "
                  f"dup={len(page_addresses) - n_new} "
                  f"deduped_age_filtered={deduped_so_far}")
            if deduped_so_far >= target:
                stop_reason = "target_reached"
                break
            if len(items) == 0:
                stop_reason = "empty_page"
                break
            if page_addresses and n_new == 0:
                stop_reason = "all_duplicate_page_pagination_ceiling"
                break
            if len(items) < collect.LIVE_PER_PAGE:
                stop_reason = "short_page_last_page"
                break
            time.sleep(SLEEP_SECONDS)
        else:
            stop_reason = "max_pages_reached"

        pools_by_cohort[cid] = kept_rows
        cohort_meta[cid] = {
            "fetch_status": "ok" if fetch_error is None else "fetch_partial",
            "fetch_error": fetch_error,
            "n_raw": cohort_raw,
            "n_deduped": len(seen_addresses),
            "min_pool_created_at": min(created_all) if created_all else None,
            "max_pool_created_at": max(created_all) if created_all else None,
            "_pages_fetched": len(page_diags),
            "_stop_reason": stop_reason,
            "_page_diagnostics": page_diags,
        }
        print(f"  {cid}: raw={cohort_raw} deduped_raw={len(seen_addresses)} "
              f"age_filtered_rows={len(kept_rows)} "
              f"deduped_age_filtered={len(collect.dedup_pools(kept_rows))} "
              f"stop={stop_reason}")
        time.sleep(SLEEP_SECONDS)

    fetch_ended = now()

    # Build snapshot in replication-1 schema style, cap = target.
    cohorts_out, all_pools = [], []
    for cohort in collect.COHORTS:
        cid = cohort["id"]
        rows = collect.dedup_pools(pools_by_cohort[cid])  # keep-last
        n_deduped_age_filtered = len(rows)
        rows = rows[:target]
        for p in rows:
            p["cohort_id"] = cid
        meta = {k: v for k, v in cohort_meta[cid].items()
                if not k.startswith("_")}
        agg = collect.aggregate_cohort(cohort, rows, meta)
        ages = [collect.exact_age_hours(p["pool_created_at"], snapshot_time)
                for p in rows]
        ages = [a for a in ages if a is not None]
        created_kept = sorted(p["pool_created_at"] for p in rows
                              if p.get("pool_created_at"))
        agg["wilson95_pct_active_alive"] = wilson(agg["n_active_alive"],
                                                  agg["n"])
        agg["pct_suppressed_n_lt_30"] = agg["n"] < 30
        if agg["n"] < 30:
            # Suppression rule: never publish a % on n<30.
            agg["pct_active_alive"] = None
            agg["pct_alive"] = None
            agg["wilson95_pct_active_alive"] = None
        agg["pages_fetched"] = cohort_meta[cid]["_pages_fetched"]
        agg["pagination_stop_reason"] = cohort_meta[cid]["_stop_reason"]
        agg["page_diagnostics"] = cohort_meta[cid]["_page_diagnostics"]
        agg["n_deduped_age_filtered_before_cap"] = n_deduped_age_filtered
        agg["median_age_hours"] = (round(statistics.median(ages), 4)
                                   if ages else None)
        agg["min_age_hours"] = round(min(ages), 4) if ages else None
        agg["max_age_hours"] = round(max(ages), 4) if ages else None
        agg["kept_min_pool_created_at"] = created_kept[0] if created_kept else None
        agg["kept_max_pool_created_at"] = created_kept[-1] if created_kept else None
        agg["median_volume_h24_usd"] = collect.median_or_none(
            [p["volume_h24_usd"] for p in rows])
        agg["median_tx_count_h24"] = collect.median_or_none(
            [p["tx_count_h24"] for p in rows])
        cohorts_out.append(agg)
        all_pools.extend(rows)

    c01 = next(c for c in cohorts_out if c["id"] == "0-1h")
    c16 = next(c for c in cohorts_out if c["id"] == "1-6h")
    delta = (None if c01["pct_active_alive"] is None
             or c16["pct_active_alive"] is None else
             round(c01["pct_active_alive"] - c16["pct_active_alive"], 2))

    # Pooled Δ1h across Snapshot 1 + replication 1 + replication 2
    # (descriptive pooling of disjoint birth slices; counts from files).
    repl1_path = os.path.join(DATA, "replication-20261211T182212Z.json")
    with open(repl1_path) as f:
        repl1 = json.load(f)

    def kn(snap, cid):
        c = next(x for x in snap["cohorts"] if x["id"] == cid)
        return c["n_active_alive"], c["n"]

    pooled = {}
    for cid in ("0-1h", "1-6h"):
        ks = [kn(shipped, cid), kn(repl1, cid),
              (next(c for c in cohorts_out if c["id"] == cid)["n_active_alive"],
               next(c for c in cohorts_out if c["id"] == cid)["n"])]
        pooled[cid] = {"k": sum(k for k, _ in ks), "n": sum(n for _, n in ks),
                       "per_snapshot_kn": [list(x) for x in ks]}
        pooled[cid]["pct"] = round(100.0 * pooled[cid]["k"] / pooled[cid]["n"], 2)
        pooled[cid]["wilson95_pct"] = wilson(pooled[cid]["k"], pooled[cid]["n"])
    pooled_delta = round(pooled["0-1h"]["pct"] - pooled["1-6h"]["pct"], 2)
    pooled_ci = newcombe_diff_pp(pooled["0-1h"]["k"], pooled["0-1h"]["n"],
                                 pooled["1-6h"]["k"], pooled["1-6h"]["n"])
    pooled_block = {
        "snapshots": ["snapshot1 data/latest.json (2026-12-09T01:19:59Z)",
                      "replication1 data/replication-20261211T182212Z.json",
                      f"replication2 data/replication2-{st}.json"],
        "cohort_0_1h": pooled["0-1h"],
        "cohort_1_6h": pooled["1-6h"],
        "delta_1h_pp": pooled_delta,
        "newcombe95_ci_pp": pooled_ci,
        "pre_registered_cliff_bar_pp": 20,
        "ci_excludes_20pp_cliff_bar": bool(pooled_ci and pooled_ci[1] < 20),
        "ci_includes_zero": bool(pooled_ci and pooled_ci[0] <= 0 <= pooled_ci[1]),
        "note": "Descriptive pooling of three same-method snapshots on "
                "different calendar days / birth slices; not one larger "
                "random sample. Per-snapshot Δ1h values are primary.",
    }

    note = (
        "Bigger replication snapshot (round 2) from the CoinGecko Pro API "
        "(Analyst plan), Solana pools via /onchain/pools/megafilter, same "
        "method as Snapshot 1 / replication 1 with scale changes: pages "
        f"fetched adaptively per cohort until {target} deduped "
        f"age-filtered pools or {max_pages} pages (20/page), dedup by pool "
        "address keeping the LAST row per address BEFORE the cap of "
        f"{target} pools/cohort. Cohorts are thin birth slices at the "
        "young edge of each age bin (see median_age_hours / kept "
        "pool_created_at ranges per cohort), not uniform coverage of the "
        "bin. Per-cohort pages/stop reasons: "
        + "; ".join("%s pages=%d stop=%s raw=%d n=%d" % (
            c["id"], c["pages_fetched"], c["pagination_stop_reason"],
            c["n_raw"], c["n"]) for c in cohorts_out)
        + ". Figures are point-in-time at fetch time."
    )

    snapshot = {
        "generated_at": iso(snapshot_time),
        "fetch_started_at": iso(fetch_started),
        "fetch_ended_at": iso(fetch_ended),
        "source": "coingecko",
        "snapshot_note": note,
        "cohorts": cohorts_out,
        "pools": all_pools,
        "methodology": {
            "alive_definition": (
                "Active-Alive (headline) = reserve_in_usd >= $1,000 AND "
                "volume_usd.h24 >= $10 AND tx_count_h24 >= 2 at snapshot "
                "time. Legacy Alive (comparator) = reserve >= $1,000 AND "
                "volume_h24 > $0. Strict Alive (robustness) = reserve >= "
                "$1,000 AND volume_h24 >= $100 AND tx_count_h24 >= 5."),
            "thresholds": {
                "alive_reserve_usd_min": collect.ALIVE_RESERVE_MIN_USD,
                "alive_volume_usd_min": collect.ALIVE_VOLUME_MIN_USD,
                "alive_tx_count_min": collect.ALIVE_TX_MIN,
                "strict_volume_usd_min": collect.STRICT_VOLUME_MIN_USD,
                "strict_tx_count_min": collect.STRICT_TX_MIN,
                "reserve_tiers_usd": list(collect.RESERVE_TIERS_USD),
                "max_pools_stored_per_cohort": target,
            },
            "dedup": "by pool address before the cap, keeping the LAST row per address",
            "sort_cap": (
                "megafilter sort=pool_created_at_desc, adaptive pages "
                f"(target {target} deduped age-filtered/cohort, max "
                f"{max_pages} pages) at 20/page, dedup keep-last by pool "
                f"address, cap {target} pools/cohort; stop also on empty / "
                "short / all-duplicate page or HTTP error (recorded)"),
            "suppression": "percentages suppressed (null) when cohort n<30",
            "endpoints_used": endpoints,
        },
        "kind": "replication2_snapshot",
        "api_calls_this_run": calls,
        "target_n_per_cohort": target,
        "max_pages_per_cohort": max_pages,
        "delta_1h_pp": delta,
        "delta_1h_newcombe95_ci_pp": newcombe_diff_pp(
            c01["n_active_alive"], c01["n"], c16["n_active_alive"], c16["n"]),
        "pooled_delta_1h": pooled_block,
        "original_snapshot_generated_at": shipped["generated_at"],
        "original_snapshot_sha256": sha_before,
    }

    with open(raw_path, "w") as f:
        json.dump({"kind": "replication2_raw",
                   "generated_at": iso(snapshot_time),
                   "fetch_started_at": iso(fetch_started),
                   "fetch_ended_at": iso(fetch_ended),
                   "source": "coingecko",
                   "target_n_per_cohort": target,
                   "max_pages_per_cohort": max_pages,
                   "count": sum(len((p["response"] or {}).get("data") or [])
                                for p in raw_pages),
                   "pages": raw_pages}, f, indent=2)
        f.write("\n")
    with open(out_path, "w") as f:
        json.dump(snapshot, f, indent=2)
        f.write("\n")

    sha_after = sha256(latest_path)
    print(f"latest.json sha256 after: {sha_after} unchanged={sha_after == sha_before}")
    assert sha_after == sha_before, "latest.json changed during run!"
    print(f"replication2 written: {out_path} raw={raw_path} calls={calls} "
          f"pools={len(all_pools)} delta_1h_pp={delta}")
    for c in cohorts_out:
        print(f"  {c['id']} n={c['n']} raw={c['n_raw']} pages={c['pages_fetched']} "
              f"stop={c['pagination_stop_reason']} active={c['n_active_alive']} "
              f"pct={c['pct_active_alive']} wilson={c['wilson95_pct_active_alive']} "
              f"median_age_h={c['median_age_hours']}")
    print("pooled:", json.dumps(pooled_block))
    print(json.dumps({"replication2_file": out_path, "raw_file": raw_path,
                      "api_calls": calls, "stamp": st}))


if __name__ == "__main__":
    main()
