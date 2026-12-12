#!/usr/bin/env python3
"""Hour Zero fix round 3 — enrol a NEWBORN cohort (longitudinal arm).

Pre-committed in skill-reviews/fix3-precommit.md BEFORE enrolment:
youngest 500 deduped Solana pools (megafilter pool_created_hour 0-1,
sort pool_created_at_desc, dedupe by address keep-last = freshest row)
with pool_created_at <= fetch start T0. Indexed birth rate is ~25/min,
so 500 pools span ~20min of births; max enrolment age will exceed
15min and is reported exactly (no <=15min claim unless true).

Writes ONLY data/newborn-enrol-<stamp>.json + data/raw/newborn-enrol-<stamp>.json
(refuses overwrite). Never touches data/latest.json (sha checked).
Re-query the same addresses with scripts/newborn_requery.py at
T0+1h / +24h / +72h (exact times stored in the enrolment file).

Usage: python3 scripts/newborn_enrol.py [--target 500] [--max-pages 40]
       [--prefix newborn|newborn2]  (window 2: --prefix newborn2)
"""
import argparse
import os
import sys
import time
from datetime import timedelta

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import fix3_common as fc  # noqa: E402

SLEEP = 0.2


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--target", type=int, default=500)
    ap.add_argument("--max-pages", type=int, default=40)
    ap.add_argument("--prefix", default="newborn",
                    help="output file prefix (default newborn; "
                         "second window: newborn2)")
    args = ap.parse_args(argv)

    sha_before = fc.check_latest_frozen()
    t0 = fc.now().replace(microsecond=0)
    st = fc.stamp(t0)
    out_path = os.path.join(fc.DATA, f"{args.prefix}-enrol-{st}.json")
    raw_path = os.path.join(fc.DATA, "raw", f"{args.prefix}-enrol-{st}.json")
    for p in (out_path, raw_path):
        if os.path.exists(p):
            raise RuntimeError(f"refusing to overwrite existing {p}")

    rows_by_addr, raw_pages, diags = {}, [], []
    calls = 0
    stop_reason = None
    for page in range(1, args.max_pages + 1):
        fetched = fc.now()
        endpoint, status, payload, attempts = fc.megafilter_page(0, 1, page)
        calls += attempts
        items = (payload or {}).get("data") or [] if status == 200 else []
        symbols = fc.token_symbols_of(payload)
        page_created = []
        n_new = 0
        for item in items:
            row = fc.row_from_item(item, fetched, symbols)
            if row["pool_created_at"]:
                page_created.append(row["pool_created_at"])
            # Cohort births must be <= T0 (pools born during the fetch
            # are excluded so the birth window is a clean [T0-span, T0]).
            if not row["address"] or not row["pool_created_at"]:
                continue
            if fc.parse_iso(row["pool_created_at"]) > t0:
                continue
            if row["address"] not in rows_by_addr:
                n_new += 1
            rows_by_addr[row["address"]] = row  # keep-last = freshest
        diags.append({"page": page, "fetched_at": fc.iso(fetched),
                      "http_status": status, "n_items": len(items),
                      "n_new_addresses_le_t0": n_new,
                      "min_pool_created_at": min(page_created) if page_created else None,
                      "max_pool_created_at": max(page_created) if page_created else None,
                      "deduped_le_t0_cumulative": len(rows_by_addr)})
        raw_pages.append({"page": page, "fetched_at": fc.iso(fetched),
                          "endpoint": endpoint, "http_status": status,
                          "response": payload})
        print(f"  page {page}: items={len(items)} new_le_t0={n_new} "
              f"deduped={len(rows_by_addr)} "
              f"created {diags[-1]['min_pool_created_at']}..{diags[-1]['max_pool_created_at']}")
        if status != 200:
            stop_reason = f"http_{status}_on_page_{page}"
            break
        if len(rows_by_addr) >= args.target + 50:  # buffer for youngest-500 cut
            stop_reason = "target_plus_buffer_reached"
            break
        if not items:
            stop_reason = "empty_page"
            break
        if page_created and fc.parse_iso(max(page_created)) < t0 - timedelta(minutes=45):
            stop_reason = "page_older_than_t0_minus_45min"
            break
        time.sleep(SLEEP)
    else:
        stop_reason = "max_pages_reached"
    fetch_end = fc.now()

    all_rows = sorted(rows_by_addr.values(),
                      key=lambda r: r["pool_created_at"], reverse=True)
    cohort = all_rows[:args.target]
    for r in cohort:
        created = fc.parse_iso(r["pool_created_at"])
        r["age_minutes_at_t0"] = round((t0 - created).total_seconds() / 60.0, 3)
        r["found"] = True
    ages = [r["age_minutes_at_t0"] for r in cohort]
    by_dex = {}
    for r in cohort:
        by_dex[r["dex"] or "unknown"] = by_dex.get(r["dex"] or "unknown", 0) + 1

    panel = {
        "kind": "newborn_cohort_enrolment",
        "generated_at": fc.iso(t0),
        "generated_at_wib": fc.iso_wib(t0),
        "fetch_started_at": fc.iso(t0),
        "fetch_ended_at": fc.iso(fetch_end),
        "liveness": "static_snapshot_not_live",
        "definition": "Active-Alive = reserve >= $1,000 AND volume_h24 >= $10 "
                      "AND tx_count_h24 >= 2 at enrolment fetch. For newborn "
                      "pools volume_h24/tx_count_h24 cover minutes of "
                      "lifetime (trailing window longer than pool age), so "
                      "enrolment % is exposure-limited; see pre-commitment.",
        "selection_rule_precommitted": "Youngest %d deduped Solana pools "
                      "(megafilter pool_created_hour_min=0/max=1, sort "
                      "pool_created_at_desc, dedupe by address keep-last) "
                      "with pool_created_at <= fetch start T0. Indexed birth "
                      "rate ~25/min means %d pools span ~20min of births; "
                      "actual ages reported, no <=15min claim unless true. "
                      "See skill-reviews/%s."
                      % (args.target, args.target,
                         "fix4-precommit.md" if args.prefix == "newborn2"
                         else "fix3-precommit.md"),
        "endpoint": "GET /onchain/pools/megafilter?networks=solana"
                    "&sort=pool_created_at_desc&include=base_token,dex"
                    "&pool_created_hour_min=0&pool_created_hour_max=1&page=N",
        "api_calls_this_run": calls,
        "pages_fetched": len(raw_pages),
        "pagination_stop_reason": stop_reason,
        "page_diagnostics": diags,
        "n_deduped_le_t0_before_cut": len(all_rows),
        "n_enrolled": len(cohort),
        "birth_window_utc": [min(r["pool_created_at"] for r in cohort),
                             max(r["pool_created_at"] for r in cohort)],
        "age_minutes_at_t0": {"min": min(ages), "median": fc.median(ages),
                              "max": max(ages)},
        "by_dex": dict(sorted(by_dex.items(), key=lambda kv: -kv[1])),
        "summary_enrolment": fc.summarise_rows(cohort),
        "requery_schedule": {
            label: {"at_utc": fc.iso(t0 + timedelta(hours=h)),
                    "at_wib": fc.iso_wib(t0 + timedelta(hours=h)),
                    "command": "python3 scripts/newborn_requery.py --at %s "
                               "--prefix %s --enrol data/%s-enrol-%s.json"
                               % (label, args.prefix, args.prefix, st)}
            for label, h in (("1h", 1), ("24h", 24), ("72h", 72))},
        "original_snapshot_sha256": sha_before,
        "pools": cohort,
    }
    fc.write_json_refuse_overwrite(raw_path, {
        "kind": "newborn_cohort_enrolment_raw",
        "fetch_started_at": fc.iso(t0), "fetch_ended_at": fc.iso(fetch_end),
        "count": len(raw_pages), "pages": raw_pages})
    fc.write_json_refuse_overwrite(out_path, panel)
    sha_after = fc.check_latest_frozen()
    s = panel["summary_enrolment"]
    print(f"ENROLLED n={len(cohort)} stamp={st} calls={calls} "
          f"ages_min min/median/max={min(ages)}/{fc.median(ages)}/{max(ages)} "
          f"active={s['n_active_alive']}/{len(cohort)}={s['pct_active_alive']}% "
          f"wilson={s['wilson95_pct_active_alive']}")
    print(f"wrote {out_path} raw={raw_path}")
    print(f"latest.json sha unchanged={sha_after == sha_before}")
    for label, v in panel["requery_schedule"].items():
        print(f"  +{label}: {v['at_utc']} / {v['at_wib']}  {v['command']}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
