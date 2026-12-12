#!/usr/bin/env python3
"""Hour Zero fix round 3 — query the 22 graduated pools' destinations.

Followup-1 (11 Dec) found 22/489 pools with launchpad_details.completed
=true and a migrated_destination_pool_address exposed; 0/22 were
Active-Alive on the birth address and destinations were never queried.
This queries each destination pool once (22 calls) and reports counts
(n=22 < 30, so no % headline). Destination activity now is NOT the
followup-1 horizon — ages/stamps are reported exactly.

Writes ONLY data/migrated-destinations-<stamp>.json + data/raw/ twin
(refuses overwrite). Never touches data/latest.json (sha checked).
Usage: python3 scripts/migrated_destinations.py --dry-run | --confirm-full
(--help/--dry-run: no calls, no writes; key via COINGECKO_API_KEY env
or Secure Vault surrogate, through fix3_common.)
"""
import argparse
import json
import os
import sys
import time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import fix3_common as fc  # noqa: E402

SLEEP = 0.2
FOLLOWUP1 = "data/followup-20261211T181545Z.json"


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--dry-run", action="store_true",
                    help="print plan; no API calls, no writes")
    ap.add_argument("--confirm-full", action="store_true",
                    help="query the 22 destinations and write the panel")
    args = ap.parse_args(argv)
    if args.dry_run:
        print("DRY RUN: no API calls, no writes. Would query the 22 "
              "followup-1 graduated pools' migrated destinations once "
              "each, writing data/migrated-destinations-<stamp>.json + "
              "raw twin. Real run: python3 "
              "scripts/migrated_destinations.py --confirm-full")
        return 0
    if not args.confirm_full:
        print("Refusing: choose --dry-run or --confirm-full.",
              file=sys.stderr)
        return 2
    sha_before = fc.check_latest_frozen()
    with open(os.path.join(fc.REPO, FOLLOWUP1)) as f:
        fu1 = json.load(f)
    graduated = [r for r in fu1["pools"]
                 if r.get("launchpad_completed") is True
                 and r.get("migrated_destination_pool_address")]
    print(f"graduated+migrated in followup-1: {len(graduated)}")
    assert len(graduated) == 22, len(graduated)

    start = fc.now().replace(microsecond=0)
    st = fc.stamp(start)
    out_path = os.path.join(fc.DATA, f"migrated-destinations-{st}.json")
    raw_path = os.path.join(fc.DATA, "raw", f"migrated-destinations-{st}.json")
    for p in (out_path, raw_path):
        if os.path.exists(p):
            raise RuntimeError(f"refusing to overwrite existing {p}")

    rows, raw_entries, calls = [], [], 0
    for src in graduated:
        daddr = src["migrated_destination_pool_address"]
        fetched = fc.now()
        status, payload, attempts = fc.get_pool(daddr)
        calls += attempts
        data = (payload or {}).get("data") if isinstance(payload, dict) else None
        found = status == 200 and isinstance(data, dict) and bool(data.get("attributes"))
        if found:
            row = fc.row_from_item(data, fetched)
        else:
            row = {"address": daddr, "name": None, "symbol": None,
                   "base_token_id": None, "dex": None, "pool_created_at": None,
                   "fetched_at": fc.iso(fetched), "age_minutes_at_fetch": None,
                   "reserve_in_usd": None, "volume_h24_usd": None,
                   "fdv_usd": None, "tx_count_h24": None,
                   "fields_missing": True, "active_alive": False,
                   "launchpad_completed": None,
                   "migrated_destination_pool_address": None}
        row.update({
            "found": found, "http_status": status,
            "birth_pool_address": src["address"],
            "birth_pool_original_cohort_id": src["original_cohort_id"],
            "birth_pool_created_at": src["original_pool_created_at"],
            "birth_pool_dex_at_followup1": src.get("dex_now"),
            "birth_pool_active_alive_at_followup1": src["active_alive"],
            "birth_pool_reserve_at_followup1": src["reserve_in_usd"],
            "age_days_at_query": (
                round(row["age_minutes_at_fetch"] / 1440.0, 3)
                if row.get("age_minutes_at_fetch") is not None else None),
        })
        rows.append(row)
        raw_entries.append({"address": daddr,
                            "birth_pool_address": src["address"],
                            "http_status": status,
                            "fetched_at": fc.iso(fetched),
                            "response": payload})
        print(f"  dest {daddr[:8]}.. http={status} found={found} "
              f"dex={row['dex']} reserve={row['reserve_in_usd']} "
              f"vol={row['volume_h24_usd']} tx={row['tx_count_h24']} "
              f"active={row['active_alive']}")
        time.sleep(SLEEP)

    end = fc.now()
    n_found = sum(1 for r in rows if r["found"])
    n_active = sum(1 for r in rows if r["active_alive"])
    panel = {
        "kind": "migrated_destinations",
        "generated_at": fc.iso(start),
        "generated_at_wib": fc.iso_wib(start),
        "fetch_started_at": fc.iso(start),
        "fetch_ended_at": fc.iso(end),
        "liveness": "static_snapshot_not_live",
        "source": f"22 graduated+migrated pools from {FOLLOWUP1} "
                  f"(followup-1 fetch {fu1['fetch_started_at']}.."
                  f"{fu1['fetch_ended_at']} UTC); destination address from "
                  f"launchpad_details.migrated_destination_pool_address, "
                  f"queried once each now — a later horizon than followup-1.",
        "endpoint": "GET /onchain/networks/solana/pools/{destination_address}",
        "api_calls_this_run": calls,
        "definition": "Active-Alive = reserve >= $1,000 AND volume_h24 >= $10 "
                      "AND tx_count_h24 >= 2 at query time. n=22 < 30: counts "
                      "only, no % headline (suppression rule).",
        "summary": {
            "n_graduated_migrated_source_pools": len(rows),
            "n_destinations_found": n_found,
            "n_destinations_not_found": len(rows) - n_found,
            "n_destinations_active_alive": n_active,
            "pct_suppressed_n_lt_30": True,
            "n_birth_pools_active_alive_at_followup1": sum(
                1 for r in rows if r["birth_pool_active_alive_at_followup1"]),
            "destination_dex_counts": dict(sorted(
                ((d, sum(1 for r in rows if (r["dex"] or "unknown") == d))
                 for d in {r["dex"] or "unknown" for r in rows}),
                key=lambda kv: -kv[1])),
            "median_destination_reserve_usd_found": fc.median(
                [r["reserve_in_usd"] for r in rows if r["found"]]),
            "median_destination_volume_h24_usd_found": fc.median(
                [r["volume_h24_usd"] for r in rows if r["found"]]),
            "median_destination_age_days_found": fc.median(
                [r["age_days_at_query"] for r in rows if r["found"]]),
        },
        "original_snapshot_sha256": sha_before,
        "pools": rows,
    }
    fc.write_json_refuse_overwrite(raw_path, {
        "kind": "migrated_destinations_raw",
        "fetch_started_at": fc.iso(start), "fetch_ended_at": fc.iso(end),
        "count": len(raw_entries), "entries": raw_entries})
    fc.write_json_refuse_overwrite(out_path, panel)
    sha_after = fc.check_latest_frozen()
    print(f"MIGRATED DONE found={n_found}/22 active={n_active}/22 calls={calls}")
    print(f"wrote {out_path} raw={raw_path}")
    print(f"latest.json sha unchanged={sha_after == sha_before}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
