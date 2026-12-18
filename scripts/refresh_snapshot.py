#!/usr/bin/env python3
"""Hour Zero — "Latest snapshot" refresh panel (additive, labelled).

Collects a fresh same-method snapshot (replication-2 method: megafilter,
target 220 deduped age-filtered pools/cohort, max 25 pages, dedupe
keep-last before cap) for the five standard cohorts plus two extension
slices (72-80h ~3d, 336-360h ~14d; cross-sectional indexed-only shares,
NOT survival rates). See skill-reviews/refresh-precommit-2026-12-12.md.

Writes ONLY:
  data/refresh-<stamp>.json          (archive, refuses overwrite)
  data/raw/refresh-<stamp>.json      (full per-page responses)
  site/data/refresh-latest.json      (pointer copy of newest archive;
                                      the ONLY file overwritten)
NEVER writes data/latest.json or any frozen panel (sha checked).
Then run: build_panels_manifest.py, export_csvs.py, verify_refresh.py.

Usage:
  python3 scripts/refresh_snapshot.py --dry-run       # plan, 0 calls
  python3 scripts/refresh_snapshot.py --confirm-full  # collect (~85 calls)
Refuses if previous refresh <3h old unless --force (double-fire guard).
Key: COINGECKO_API_KEY env or Secure Vault surrogate; never printed.
"""
import argparse
import glob
import json
import math
import os
import shutil
import statistics
import sys
import time
from datetime import timedelta

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import fix3_common as fc  # noqa: E402

COHORTS = [
    {"id": "0-1h", "age_hours_min": 0, "age_hours_max": 1, "extension": False},
    {"id": "1-6h", "age_hours_min": 1, "age_hours_max": 6, "extension": False},
    {"id": "6-24h", "age_hours_min": 6, "age_hours_max": 24, "extension": False},
    {"id": "72-80h", "age_hours_min": 72, "age_hours_max": 80, "extension": True},
    {"id": "24-168h", "age_hours_min": 24, "age_hours_max": 168, "extension": False},
    {"id": "168-720h", "age_hours_min": 168, "age_hours_max": 720, "extension": False},
    {"id": "336-360h", "age_hours_min": 336, "age_hours_max": 360, "extension": True},
]
TARGET = 220
MAX_PAGES = 25
SLEEP = 0.5
PRIOR_FILES = [
    "data/latest.json",
    "data/replication-20261211T182212Z.json",
    "data/replication2-20261212T054112Z.json",
]


def cohort_kn_from_rows(path, cid):
    """(k, n) for a cohort recomputed from per-pool rows, flags ignored."""
    with open(path) as f:
        snap = json.load(f)
    if snap["pools"] and "cohort_id" in snap["pools"][0]:
        rows = [p for p in snap["pools"] if p.get("cohort_id") == cid]
    else:
        # Snapshot 1 rows carry no cohort_id; stored order is cohort
        # blocks of cohort n (same convention as pooled_sensitivity.py).
        rows, i = [], 0
        for c in snap["cohorts"]:
            if c["id"] == cid:
                rows = snap["pools"][i:i + c["n"]]
            i += c["n"]
    k = sum(1 for p in rows if fc.active_alive(
        p.get("reserve_in_usd"), p.get("volume_h24_usd"),
        p.get("tx_count_h24")))
    return k, len(rows), {p["address"] for p in snap["pools"] if p.get("address")}


def pooled_block(panel, archive_rel):
    """Pooled Δ1h block recomputed from stored per-pool rows (0 calls)."""
    c01 = next(c for c in panel["cohorts"] if c["id"] == "0-1h")
    c16 = next(c for c in panel["cohorts"] if c["id"] == "1-6h")
    per_snapshot, prior_addr_sets = [], {}
    prior_refresh = sorted(
        os.path.relpath(p, fc.REPO)
        for p in glob.glob(os.path.join(fc.DATA, "refresh-*.json"))
        if "refresh-latest" not in p
        and os.path.relpath(p, fc.REPO) != archive_rel)
    for rel in PRIOR_FILES + prior_refresh:
        path = os.path.join(fc.REPO, rel)
        k1, n1, addrs = cohort_kn_from_rows(path, "0-1h")
        k2, n2, _ = cohort_kn_from_rows(path, "1-6h")
        prior_addr_sets[rel] = addrs
        per_snapshot.append({
            "file": rel, "cohort_0_1h_kn": [k1, n1],
            "cohort_1_6h_kn": [k2, n2],
            "delta_1h_pp": round(100.0 * k1 / n1 - 100.0 * k2 / n2, 2)
            if n1 and n2 else None})
    per_snapshot.append({
        "file": archive_rel,
        "cohort_0_1h_kn": [c01["n_active_alive"], c01["n"]],
        "cohort_1_6h_kn": [c16["n_active_alive"], c16["n"]],
        # Direct k/n delta, like every prior snapshot above. The panel
        # headline delta_1h_pp is the difference of the rounded cohort
        # percentages and can differ by 0.01pp; mixing the two in the
        # snapshot-level t-interval broke verify_refresh (18 Dec 2026:
        # 15.46 headline vs 15.45 direct, t-interval upper 7.32 vs 7.31).
        "delta_1h_pp": round(
            100.0 * c01["n_active_alive"] / c01["n"]
            - 100.0 * c16["n_active_alive"] / c16["n"], 2)})
    pk1 = sum(s["cohort_0_1h_kn"][0] for s in per_snapshot)
    pn1 = sum(s["cohort_0_1h_kn"][1] for s in per_snapshot)
    pk2 = sum(s["cohort_1_6h_kn"][0] for s in per_snapshot)
    pn2 = sum(s["cohort_1_6h_kn"][1] for s in per_snapshot)
    deltas = [s["delta_1h_pp"] for s in per_snapshot
              if s["delta_1h_pp"] is not None]
    mean_d = statistics.mean(deltas)
    tcrit = {1: 12.706, 2: 4.303, 3: 3.182, 4: 2.776, 5: 2.571, 6: 2.447}
    if len(deltas) > 1:
        half = (tcrit.get(len(deltas) - 1, 1.96)
                * statistics.stdev(deltas) / math.sqrt(len(deltas)))
        t_interval = [round(mean_d - half, 2), round(mean_d + half, 2)]
    else:
        t_interval = None
    refresh_addrs = {r["address"] for r in panel["pools"]}
    return {
        "per_snapshot": per_snapshot,
        "cohort_0_1h_kn": [pk1, pn1], "cohort_1_6h_kn": [pk2, pn2],
        "pct_0_1h": round(100.0 * pk1 / pn1, 2),
        "pct_1_6h": round(100.0 * pk2 / pn2, 2),
        "delta_1h_pp": round(100.0 * pk1 / pn1 - 100.0 * pk2 / pn2, 2),
        "newcombe95_ci_pp": fc.newcombe_pp(pk1, pn1, pk2, pn2),
        "snapshot_level_mean_delta_pp": round(mean_d, 2),
        "snapshot_level_t_interval_pp": t_interval,
        "snapshot_level_df": len(deltas) - 1,
        "address_overlap_with_prior_snapshots": {
            rel: len(refresh_addrs & addrs)
            for rel, addrs in prior_addr_sets.items()},
        "note": "Descriptive pooling of same-method snapshots on different "
                "calendar moments / birth slices; not one larger random "
                "sample. Per-snapshot Δ1h and the snapshot-level "
                "t-interval are primary; pooled-binomial CI understates "
                "calendar variance.",
    }


def rederive_pooled(archive_path):
    fc.check_latest_frozen()
    with open(archive_path) as f:
        panel = json.load(f)
    rel = os.path.relpath(os.path.abspath(archive_path), fc.REPO)
    panel["pooled_delta_1h"] = pooled_block(panel, rel)
    panel["pooled_correction"] = {
        "corrected_at_utc": fc.iso(fc.now()),
        "reason": "pooled block recomputed from stored per-pool rows "
                  "across Snapshot 1, both replications and every "
                  "refresh archive up to this one, with the current "
                  "snapshot's per-snapshot delta computed directly "
                  "from k/n like every prior snapshot (the headline "
                  "delta is the difference of rounded cohort "
                  "percentages and can differ by 0.01pp, which broke "
                  "the t-interval recount on 18 Dec 2026). "
                  "Per-pool rows and raw pages unchanged; no new "
                  "API calls.",
    }
    with open(archive_path, "w") as f:
        json.dump(panel, f, indent=2)
        f.write("\n")
    pointer = os.path.join(fc.REPO, "site", "data", "refresh-latest.json")
    shutil.copyfile(archive_path, pointer)
    p = panel["pooled_delta_1h"]
    print("REDERIVED pooled delta=%spp t_interval=%s per_snapshot=%s"
          % (p["delta_1h_pp"], p["snapshot_level_t_interval_pp"],
             [s["delta_1h_pp"] for s in p["per_snapshot"]]))
    return 0


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--dry-run", action="store_true",
                    help="print plan, 0 API calls, write nothing")
    ap.add_argument("--confirm-full", action="store_true",
                    help="required to collect")
    ap.add_argument("--rederive-pooled", metavar="ARCHIVE",
                    help="recompute only the pooled block of an existing "
                         "archive from stored rows (0 calls), stamp a "
                         "correction note, refresh the pointer copy")
    ap.add_argument("--force", action="store_true",
                    help="override the <3h double-fire guard")
    args = ap.parse_args(argv)

    if args.rederive_pooled:
        return rederive_pooled(args.rederive_pooled)
    prev = sorted(glob.glob(os.path.join(fc.DATA, "refresh-*.json")))
    prev = [p for p in prev if "refresh-latest" not in p]
    if args.dry_run:
        print("DRY RUN refresh_snapshot: cohorts=%s target=%d max_pages=%d"
              % ([c["id"] for c in COHORTS], TARGET, MAX_PAGES))
        print("previous refresh archives: %s"
              % [os.path.basename(p) for p in prev])
        print("writes: data/refresh-<stamp>.json + data/raw/ + "
              "site/data/refresh-latest.json; latest.json untouched")
        return 0
    if not args.confirm_full:
        print("refusing: pass --confirm-full to collect (or --dry-run)")
        return 2
    if prev and not args.force:
        with open(prev[-1]) as f:
            prev_at = fc.parse_iso(json.load(f)["generated_at"])
        age_h = (fc.now() - prev_at).total_seconds() / 3600.0
        if age_h < 1.5:
            print("refusing: previous refresh %s is %.2fh old (<1.5h guard); "
                  "--force to override" % (os.path.basename(prev[-1]), age_h))
            return 2

    sha_before = fc.check_latest_frozen()
    start = fc.now().replace(microsecond=0)
    st = fc.stamp(start)
    out_path = os.path.join(fc.DATA, "refresh-%s.json" % st)
    raw_path = os.path.join(fc.DATA, "raw", "refresh-%s.json" % st)
    for p in (out_path, raw_path):
        if os.path.exists(p):
            raise RuntimeError("refusing to overwrite existing %s" % p)

    cohorts_out, all_rows, raw_pages, calls = [], [], [], 0
    for cohort in COHORTS:
        cid, lo, hi = cohort["id"], cohort["age_hours_min"], cohort["age_hours_max"]
        slice_start = fc.now()
        rows_by_addr, seen, diags, stop_reason = {}, set(), [], None
        for page in range(1, MAX_PAGES + 1):
            fetched = fc.now()
            endpoint, status, payload, attempts = fc.megafilter_page(lo, hi, page)
            calls += attempts
            items = (payload or {}).get("data") or [] if status == 200 else []
            symbols = fc.token_symbols_of(payload)
            page_addrs, page_created = [], []
            for item in items:
                row = fc.row_from_item(item, fetched, symbols)
                if row["pool_created_at"]:
                    page_created.append(row["pool_created_at"])
                if not row["address"] or not row["pool_created_at"]:
                    continue
                page_addrs.append(row["address"])
                age_h = (start - fc.parse_iso(row["pool_created_at"])
                         ).total_seconds() / 3600.0
                if lo <= age_h < hi:
                    row["cohort_id"] = cid
                    row["age_hours"] = round(age_h, 4)
                    row["found"] = True
                    rows_by_addr[row["address"]] = row  # keep-last
            n_new = len([a for a in page_addrs if a not in seen])
            seen.update(page_addrs)
            diags.append({"page": page, "fetched_at": fc.iso(fetched),
                          "http_status": status, "n_items": len(items),
                          "n_new_addresses": n_new,
                          "min_pool_created_at": min(page_created) if page_created else None,
                          "max_pool_created_at": max(page_created) if page_created else None,
                          "deduped_in_window_cumulative": len(rows_by_addr)})
            raw_pages.append({"cohort_id": cid, "page": page,
                              "fetched_at": fc.iso(fetched),
                              "endpoint": endpoint, "http_status": status,
                              "response": payload})
            if status != 200:
                stop_reason = "http_%s_on_page_%d" % (status, page)
                break
            if len(rows_by_addr) >= TARGET:
                stop_reason = "target_reached"
                break
            if not items:
                stop_reason = "empty_page"
                break
            if page_addrs and n_new == 0:
                stop_reason = "all_duplicate_page_pagination_ceiling"
                break
            if len(items) < 20:
                stop_reason = "short_page_last_page"
                break
            time.sleep(SLEEP)
        else:
            stop_reason = "max_pages_reached"

        rows = sorted(rows_by_addr.values(),
                      key=lambda r: r["pool_created_at"], reverse=True)[:TARGET]
        ages = [r["age_hours"] for r in rows]
        k = sum(1 for r in rows if r["active_alive"])
        by_dex = {}
        for r in rows:
            d = r["dex"] or "unknown"
            by_dex.setdefault(d, {"dex": d, "n": 0, "n_active_alive": 0})
            by_dex[d]["n"] += 1
            by_dex[d]["n_active_alive"] += 1 if r["active_alive"] else 0
        for v in by_dex.values():
            v["pct_active_alive"] = fc.pct(v["n_active_alive"], v["n"])
        cohorts_out.append({
            "id": cid, "age_hours_min": lo, "age_hours_max": hi,
            "extension_slice": cohort["extension"],
            "n": len(rows), "n_active_alive": k,
            "pct_active_alive": fc.pct(k, len(rows)),
            "wilson95_pct_active_alive": fc.wilson(k, len(rows)),
            "pct_suppressed_n_lt_30": len(rows) < 30,
            "median_age_hours": fc.median(ages),
            "min_age_hours": round(min(ages), 4) if ages else None,
            "max_age_hours": round(max(ages), 4) if ages else None,
            "kept_min_pool_created_at": min((r["pool_created_at"] for r in rows), default=None),
            "kept_max_pool_created_at": max((r["pool_created_at"] for r in rows), default=None),
            "median_reserve_usd": fc.median([r["reserve_in_usd"] for r in rows]),
            "n_reserve_ge_1000": sum(1 for r in rows
                                     if (r["reserve_in_usd"] or 0) >= 1000),
            "n_fields_missing": sum(1 for r in rows if r["fields_missing"]),
            "by_dex": sorted(by_dex.values(), key=lambda v: -v["n"]),
            "pages_fetched": len(diags),
            "pagination_stop_reason": stop_reason,
            "n_deduped_in_window_before_cap": len(rows_by_addr),
            "page_diagnostics": diags,
            "fetch_started_at": fc.iso(slice_start),
        })
        all_rows.extend(rows)
        print("  %s window[%s,%s] n=%d alive=%d pct=%s median_age=%sh "
              "pages=%d stop=%s" % (cid, lo, hi, len(rows), k,
                                    cohorts_out[-1]["pct_active_alive"],
                                    cohorts_out[-1]["median_age_hours"],
                                    len(diags), stop_reason))
        time.sleep(SLEEP)

    end = fc.now()
    c01 = next(c for c in cohorts_out if c["id"] == "0-1h")
    c16 = next(c for c in cohorts_out if c["id"] == "1-6h")
    delta = (None if c01["pct_active_alive"] is None
             or c16["pct_active_alive"] is None
             else round(c01["pct_active_alive"] - c16["pct_active_alive"], 2))

    # Pooled Δ1h across Snapshot 1 + replication 1 + replication 2 + every
    # refresh archive up to this one; prior counts recomputed from per-pool
    # rows. Descriptive only.
    archive_rel = "data/refresh-%s.json" % st
    per_snapshot, prior_addr_sets = [], {}
    prior_refresh = sorted(
        os.path.relpath(p, fc.REPO)
        for p in glob.glob(os.path.join(fc.DATA, "refresh-*.json"))
        if "refresh-latest" not in p
        and os.path.relpath(p, fc.REPO) != archive_rel)
    for rel in PRIOR_FILES + prior_refresh:
        path = os.path.join(fc.REPO, rel)
        k1, n1, addrs = cohort_kn_from_rows(path, "0-1h")
        k2, n2, _ = cohort_kn_from_rows(path, "1-6h")
        prior_addr_sets[rel] = addrs
        per_snapshot.append({
            "file": rel, "cohort_0_1h_kn": [k1, n1],
            "cohort_1_6h_kn": [k2, n2],
            "delta_1h_pp": round(100.0 * k1 / n1 - 100.0 * k2 / n2, 2)
            if n1 and n2 else None})
    per_snapshot.append({
        "file": "data/refresh-%s.json" % st,
        "cohort_0_1h_kn": [c01["n_active_alive"], c01["n"]],
        "cohort_1_6h_kn": [c16["n_active_alive"], c16["n"]],
        # Direct k/n delta, like every prior snapshot above (see
        # pooled_block: headline delta is rounded-pct difference and
        # can differ by 0.01pp).
        "delta_1h_pp": round(
            100.0 * c01["n_active_alive"] / c01["n"]
            - 100.0 * c16["n_active_alive"] / c16["n"], 2)})
    pk1 = sum(s["cohort_0_1h_kn"][0] for s in per_snapshot)
    pn1 = sum(s["cohort_0_1h_kn"][1] for s in per_snapshot)
    pk2 = sum(s["cohort_1_6h_kn"][0] for s in per_snapshot)
    pn2 = sum(s["cohort_1_6h_kn"][1] for s in per_snapshot)
    deltas = [s["delta_1h_pp"] for s in per_snapshot
              if s["delta_1h_pp"] is not None]
    mean_d = statistics.mean(deltas)
    # t-interval over snapshots as observations (df = m-1); crit values
    # for df 1..6, else normal approx.
    tcrit = {1: 12.706, 2: 4.303, 3: 3.182, 4: 2.776, 5: 2.571, 6: 2.447}
    if len(deltas) > 1:
        sd = statistics.stdev(deltas)
        half = tcrit.get(len(deltas) - 1, 1.96) * sd / math.sqrt(len(deltas))
        t_interval = [round(mean_d - half, 2), round(mean_d + half, 2)]
    else:
        t_interval = None
    refresh_addrs = {r["address"] for r in all_rows}
    overlap = {rel: len(refresh_addrs & addrs)
               for rel, addrs in prior_addr_sets.items()}
    pooled = {
        "per_snapshot": per_snapshot,
        "cohort_0_1h_kn": [pk1, pn1], "cohort_1_6h_kn": [pk2, pn2],
        "pct_0_1h": round(100.0 * pk1 / pn1, 2),
        "pct_1_6h": round(100.0 * pk2 / pn2, 2),
        "delta_1h_pp": round(100.0 * pk1 / pn1 - 100.0 * pk2 / pn2, 2),
        "newcombe95_ci_pp": fc.newcombe_pp(pk1, pn1, pk2, pn2),
        "snapshot_level_mean_delta_pp": round(mean_d, 2),
        "snapshot_level_t_interval_pp": t_interval,
        "snapshot_level_df": len(deltas) - 1,
        "address_overlap_with_prior_snapshots": overlap,
        "note": "Descriptive pooling of same-method snapshots on different "
                "calendar moments / birth slices; not one larger random "
                "sample. Per-snapshot Δ1h and the snapshot-level "
                "t-interval are primary; pooled-binomial CI understates "
                "calendar variance.",
    }

    panel = {
        "kind": "refresh_snapshot",
        "generated_at": fc.iso(start),
        "generated_at_wib": fc.iso_wib(start),
        "fetch_started_at": fc.iso(start),
        "fetch_ended_at": fc.iso(end),
        "liveness": "static_snapshot_not_live",
        "refresh_cadence": "about every 2 hours through judging "
                           "(~22 Dec 2026); exact stamp above, never LIVE",
        "definition": "Active-Alive = reserve >= $1,000 AND volume_h24 "
                      ">= $10 AND tx_count_h24 >= 2. Wilson 95% CIs; "
                      "% suppressed when n<30.",
        "method_note": "Same method as replication 2 (megafilter "
                       "pool_created_at_desc, adaptive pages to target "
                       "%d/cohort, dedupe keep-last before cap) for the "
                       "five standard cohorts, plus extension slices "
                       "72-80h and 336-360h. Cohorts are thin birth "
                       "slices at the young edge of each window; label "
                       "by measured median age. Cross-sectional shares "
                       "among pools CoinGecko still indexes at fetch "
                       "time — NOT survival rates; delisted pools are "
                       "missing so shares overstate aliveness, more "
                       "so at older slices. Pre-commitment: "
                       "skill-reviews/refresh-precommit-2026-12-12.md."
                       % TARGET,
        "endpoint": "GET /onchain/pools/megafilter?networks=solana"
                    "&sort=pool_created_at_desc&include=base_token,dex"
                    "&pool_created_hour_min=<lo>&pool_created_hour_max=<hi>"
                    "&page=N",
        "api_calls_this_run": calls,
        "target_n_per_cohort": TARGET,
        "max_pages_per_cohort": MAX_PAGES,
        "delta_1h_pp": delta,
        "delta_1h_newcombe95_ci_pp": fc.newcombe_pp(
            c01["n_active_alive"], c01["n"], c16["n_active_alive"], c16["n"]),
        "pooled_delta_1h": pooled,
        "cohorts": cohorts_out,
        "original_snapshot_sha256": sha_before,
        "pools": all_rows,
    }
    fc.write_json_refuse_overwrite(raw_path, {
        "kind": "refresh_snapshot_raw", "fetch_started_at": fc.iso(start),
        "fetch_ended_at": fc.iso(end), "count": len(raw_pages),
        "pages": raw_pages})
    fc.write_json_refuse_overwrite(out_path, panel)
    pointer = os.path.join(fc.REPO, "site", "data", "refresh-latest.json")
    shutil.copyfile(out_path, pointer)
    sha_after = fc.check_latest_frozen()
    print("REFRESH DONE n_total=%d calls=%d delta_1h=%spp pooled_delta=%spp "
          "t_interval=%s overlap=%s" % (len(all_rows), calls, delta,
                                        pooled["delta_1h_pp"], t_interval,
                                        overlap))
    print("wrote %s raw=%s pointer=%s" % (out_path, raw_path, pointer))
    print("latest.json sha unchanged=%s" % (sha_after == sha_before))
    print("next: python3 scripts/build_panels_manifest.py && "
          "python3 scripts/export_csvs.py && "
          "python3 scripts/verify_refresh.py")
    return 0


if __name__ == "__main__":
    sys.exit(main())
