#!/usr/bin/env python3
"""Hour Zero fix round 3 — AGE-GRID snapshot (additive panel).

Narrow megafilter age windows across the first day+ : fractional
pool_created_hour_min/max is honoured by the API (probed 12 Dec 2026:
window 0.25-0.5h returned pools aged 15.9-16.9min). Slices are
[t, t+w] hours for t = 0.25/0.5/1/2/4/8/16/24, target n=120/slice,
sort pool_created_at_desc, dedupe by address keep-last, exact-age
filter to the window at slice fetch start, cap = youngest 120 in
window. Each slice is still a thin birth slice near the young edge of
its window (paging desc cannot sample a whole hour: ~25 indexed
births/min, 20/page, pagination ceiling ~200-220) — actual age
min/median/max is reported per slice and slices must be labelled by
their measured median age, not the nominal window. Cross-sectional,
single calendar moment: adjacent-slice jumps are birth-cohort noise
until proven otherwise (see skill-reviews/fix3-precommit.md).
Address overlap with the newborn enrolment cohort is counted per slice.

Writes ONLY data/agegrid-<stamp>.json + data/raw/agegrid-<stamp>.json
(refuses overwrite). Never touches data/latest.json (sha checked).
Usage: python3 scripts/agegrid_collect.py [--target 120] [--max-pages 10]
"""
import argparse
import glob
import json
import os
import sys
import time
from datetime import timedelta

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import fix3_common as fc  # noqa: E402

SLICES = [(0.25, 0.25), (0.5, 0.5), (1, 0.5), (2, 1), (4, 2), (8, 4),
          (16, 8), (24, 8)]
SLEEP = 0.2


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--target", type=int, default=120)
    ap.add_argument("--max-pages", type=int, default=10)
    args = ap.parse_args(argv)

    sha_before = fc.check_latest_frozen()
    enrol_addrs = set()
    enrol_files = sorted(glob.glob(os.path.join(fc.DATA, "newborn-enrol-*.json")))
    if enrol_files:
        with open(enrol_files[-1]) as f:
            enrol_addrs = {p["address"] for p in json.load(f)["pools"]}

    start = fc.now().replace(microsecond=0)
    st = fc.stamp(start)
    out_path = os.path.join(fc.DATA, f"agegrid-{st}.json")
    raw_path = os.path.join(fc.DATA, "raw", f"agegrid-{st}.json")
    for p in (out_path, raw_path):
        if os.path.exists(p):
            raise RuntimeError(f"refusing to overwrite existing {p}")

    slices_out, all_rows, raw_pages, calls = [], [], [], 0
    for t, w in SLICES:
        slice_start = fc.now()
        rows_by_addr, diags, stop_reason = {}, [], None
        seen = set()
        for page in range(1, args.max_pages + 1):
            fetched = fc.now()
            endpoint, status, payload, attempts = fc.megafilter_page(t, t + w, page)
            calls += attempts
            items = (payload or {}).get("data") or [] if status == 200 else []
            symbols = fc.token_symbols_of(payload)
            page_created, page_addrs = [], []
            for item in items:
                row = fc.row_from_item(item, fetched, symbols)
                if row["pool_created_at"]:
                    page_created.append(row["pool_created_at"])
                if not row["address"] or not row["pool_created_at"]:
                    continue
                page_addrs.append(row["address"])
                age_h = (slice_start - fc.parse_iso(row["pool_created_at"])
                         ).total_seconds() / 3600.0
                if t <= age_h < t + w:
                    row["slice_id"] = f"{t}h"
                    row["age_hours_at_slice_start"] = round(age_h, 4)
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
            raw_pages.append({"slice_id": f"{t}h", "page": page,
                              "fetched_at": fc.iso(fetched),
                              "endpoint": endpoint, "http_status": status,
                              "response": payload})
            if status != 200:
                stop_reason = f"http_{status}_on_page_{page}"
                break
            if len(rows_by_addr) >= args.target:
                stop_reason = "target_reached"
                break
            if not items:
                stop_reason = "empty_page"
                break
            if page_addrs and n_new == 0:
                stop_reason = "all_duplicate_page_pagination_ceiling"
                break
            if page_created and fc.parse_iso(max(page_created)) < \
                    slice_start - timedelta(hours=t + w):
                stop_reason = "page_older_than_window"
                break
            time.sleep(SLEEP)
        else:
            stop_reason = "max_pages_reached"

        rows = sorted(rows_by_addr.values(),
                      key=lambda r: r["pool_created_at"], reverse=True)[:args.target]
        ages = [r["age_hours_at_slice_start"] for r in rows]
        summary = fc.summarise_rows(rows)
        slices_out.append({
            "slice_id": f"{t}h",
            "window_hours": [t, t + w],
            "fetch_started_at": fc.iso(slice_start),
            "pages_fetched": len(diags),
            "pagination_stop_reason": stop_reason,
            "page_diagnostics": diags,
            "n_deduped_in_window_before_cap": len(rows_by_addr),
            "n": len(rows),
            "age_hours_at_slice_start": {
                "min": min(ages) if ages else None,
                "median": fc.median(ages),
                "max": max(ages) if ages else None},
            "birth_window_utc": ([min(r["pool_created_at"] for r in rows),
                                  max(r["pool_created_at"] for r in rows)]
                                 if rows else None),
            "n_overlap_newborn_enrolment": sum(
                1 for r in rows if r["address"] in enrol_addrs),
            "by_dex": dict(sorted(
                ((d, sum(1 for r in rows if (r["dex"] or "unknown") == d))
                 for d in {r["dex"] or "unknown" for r in rows}),
                key=lambda kv: -kv[1])),
            "summary": summary,
        })
        all_rows.extend(rows)
        print(f"  slice {t}h window[{t},{t+w}] n={len(rows)} "
              f"median_age={fc.median(ages)}h active={summary['n_active_alive']}"
              f"={summary['pct_active_alive']}% wilson={summary['wilson95_pct_active_alive']} "
              f"stop={stop_reason} overlap_enrol={slices_out[-1]['n_overlap_newborn_enrolment']}")
        time.sleep(SLEEP)

    end = fc.now()
    panel = {
        "kind": "agegrid_snapshot",
        "generated_at": fc.iso(start),
        "generated_at_wib": fc.iso_wib(start),
        "fetch_started_at": fc.iso(start),
        "fetch_ended_at": fc.iso(end),
        "liveness": "static_snapshot_not_live",
        "definition": "Active-Alive = reserve >= $1,000 AND volume_h24 >= $10 "
                      "AND tx_count_h24 >= 2. Wilson 95% CIs are within-slice "
                      "only; % suppressed when n<30.",
        "method_note": "Narrow fractional megafilter windows [t,t+w]h, sort "
                       "pool_created_at_desc, dedupe keep-last, exact-age "
                       "filter, youngest-%d cap. Slices cluster near the "
                       "young edge of each window (paging desc; ~25 indexed "
                       "births/min) — label by measured median age. Single "
                       "calendar moment, cross-sectional: adjacent-slice "
                       "differences confound age with birth cohort."
                       % args.target,
        "endpoint": "GET /onchain/pools/megafilter?networks=solana"
                    "&sort=pool_created_at_desc&include=base_token,dex"
                    "&pool_created_hour_min=<t>&pool_created_hour_max=<t+w>&page=N",
        "api_calls_this_run": calls,
        "target_n_per_slice": args.target,
        "slices": slices_out,
        "original_snapshot_sha256": sha_before,
        "pools": all_rows,
    }
    fc.write_json_refuse_overwrite(raw_path, {
        "kind": "agegrid_snapshot_raw", "fetch_started_at": fc.iso(start),
        "fetch_ended_at": fc.iso(end), "count": len(raw_pages),
        "pages": raw_pages})
    fc.write_json_refuse_overwrite(out_path, panel)
    sha_after = fc.check_latest_frozen()
    print(f"AGEGRID DONE slices={len(slices_out)} n_total={len(all_rows)} calls={calls}")
    print(f"wrote {out_path} raw={raw_path}")
    print(f"latest.json sha unchanged={sha_after == sha_before}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
