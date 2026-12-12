#!/usr/bin/env python3
"""Hour Zero fix round 3 — re-query the newborn cohort at +1h/+24h/+72h.

Same enrolled addresses (data/newborn-enrol-<stamp>.json, latest by
default), one by one via GET /onchain/networks/solana/pools/{address}.
Primary endpoint: Active-Alive k / n_enrolled (not-found stays in the
denominator: found=false, active_alive=false, never dropped; missing
numeric fields stay None with fields_missing=true, never 0.0).
Graduated/migrated status captured per pool; any exposed
migrated_destination_pool_address is ALSO queried in the same run and
reported separately (graduated-and-active-anywhere), never merged into
the primary endpoint. Transitions vs enrolment (and vs the previous
horizon panel if present) are computed.

Refuses to overwrite an existing panel for the same horizon, refuses to
run >5min before the scheduled time without --allow-early, checkpoints
every 25 pools (data/raw/newborn-requery-<at>-checkpoint.json) so a
network failure can resume with --resume instead of losing the run.
Never touches data/latest.json (sha checked before/after). Key via
Secure Vault surrogate only.

Usage:
    python3 scripts/newborn_requery.py --at 1h|24h|72h|auto [--dry-run]
    python3 scripts/newborn_requery.py --at 1h --resume   # after a crash
Schedule (from enrolment T0): +1h, +24h, +72h — exact UTC/WIB times are
stored in the enrolment file's requery_schedule and printed by --dry-run.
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

SLEEP = 0.2
HORIZONS = {"1h": 1, "24h": 24, "72h": 72}


def latest_enrol(prefix="newborn"):
    files = sorted(glob.glob(os.path.join(fc.DATA, f"{prefix}-enrol-*.json")))
    if not files:
        raise RuntimeError(f"no data/{prefix}-enrol-*.json found; enrol first")
    return files[-1]


def existing_panel(at, prefix="newborn"):
    files = sorted(glob.glob(
        os.path.join(fc.DATA, f"{prefix}-requery-{at}-*.json")))
    return files[-1] if files else None


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--at", required=True, choices=["1h", "24h", "72h", "auto"])
    ap.add_argument("--enrol", default=None, help="enrolment file (default latest)")
    ap.add_argument("--prefix", default="newborn",
                    help="panel file prefix (default newborn; "
                         "second window: newborn2)")
    ap.add_argument("--dry-run", action="store_true")
    ap.add_argument("--resume", action="store_true")
    ap.add_argument("--allow-early", action="store_true")
    args = ap.parse_args(argv)

    sha_before = fc.check_latest_frozen()
    enrol_path = args.enrol or latest_enrol(args.prefix)
    with open(enrol_path) as f:
        enrol = json.load(f)
    t0 = fc.parse_iso(enrol["fetch_started_at"])
    enrolled = enrol["pools"]
    assert len({p["address"] for p in enrolled}) == len(enrolled)

    at = args.at
    if at == "auto":
        elapsed_h = (fc.now() - t0).total_seconds() / 3600.0
        at = "1h" if elapsed_h < 12 else "24h" if elapsed_h < 48 else "72h"
        print(f"auto: elapsed {elapsed_h:.2f}h since enrolment -> --at {at}")
    scheduled = t0 + timedelta(hours=HORIZONS[at])
    print(f"enrolment: {os.path.relpath(enrol_path, fc.REPO)} n={len(enrolled)} "
          f"T0={fc.iso(t0)}")
    print(f"horizon +{at}: scheduled {fc.iso(scheduled)} UTC / "
          f"{fc.iso_wib(scheduled)} WIB; now {fc.iso(fc.now())} UTC")
    prev = existing_panel(at, args.prefix)
    if prev:
        print(f"REFUSING: panel for +{at} already exists: "
              f"{os.path.relpath(prev, fc.REPO)} (never overwrite a horizon)")
        return 2
    if args.dry_run:
        print(f"DRY RUN: would query {len(enrolled)} enrolled addresses "
              f"(+1 call per migrated destination exposed), sleep {SLEEP}s, "
              f"expect ~8 minutes. Writes data/{args.prefix}-requery-{at}-<stamp>.json "
              f"+ data/raw/ twin. No calls made, nothing written.")
        return 0
    if fc.now() < scheduled - timedelta(minutes=5) and not args.allow_early:
        print(f"REFUSING: +{at} is not due until {fc.iso(scheduled)} UTC "
              f"({fc.iso_wib(scheduled)} WIB). Use --allow-early only if the "
              f"actual elapsed time will be labelled honestly.")
        return 2

    ckpt_path = os.path.join(fc.DATA, "raw", f"{args.prefix}-requery-{at}-checkpoint.json")
    rows_by_addr, raw_by_addr = {}, {}
    if os.path.exists(ckpt_path):
        if not args.resume:
            print(f"REFUSING: checkpoint exists ({ckpt_path}); re-run with "
                  f"--resume to continue that run, or move it aside.")
            return 2
        with open(ckpt_path) as f:
            ckpt = json.load(f)
        rows_by_addr = {r["address"]: r for r in ckpt["rows"]}
        raw_by_addr = {e["address"]: e for e in ckpt["raw_entries"]}
        print(f"resuming from checkpoint: {len(rows_by_addr)} pools done")

    start = fc.now()
    calls = 0
    for idx, p in enumerate(enrolled, 1):
        if p["address"] in rows_by_addr:
            continue
        fetched = fc.now()
        status, payload, attempts = fc.get_pool(p["address"])
        calls += attempts
        data = (payload or {}).get("data") if isinstance(payload, dict) else None
        found = status == 200 and isinstance(data, dict) and bool(data.get("attributes"))
        if found:
            row = fc.row_from_item(data, fetched)
        else:
            row = {"address": p["address"], "name": None, "symbol": None,
                   "base_token_id": None, "dex": None, "pool_created_at": None,
                   "fetched_at": fc.iso(fetched), "age_minutes_at_fetch": None,
                   "reserve_in_usd": None, "volume_h24_usd": None,
                   "fdv_usd": None, "tx_count_h24": None,
                   "fields_missing": True, "active_alive": False,
                   "launchpad_completed": None,
                   "migrated_destination_pool_address": None}
        row.update({
            "found": found, "http_status": status,
            "enrolment_pool_created_at": p["pool_created_at"],
            "enrolment_dex": p.get("dex"),
            "enrolment_age_minutes_at_t0": p.get("age_minutes_at_t0"),
            "enrolment_reserve_in_usd": p.get("reserve_in_usd"),
            "enrolment_volume_h24_usd": p.get("volume_h24_usd"),
            "enrolment_tx_count_h24": p.get("tx_count_h24"),
            "enrolment_active_alive": p.get("active_alive"),
            "age_hours_at_requery": (
                round((fetched - fc.parse_iso(p["pool_created_at"])).total_seconds() / 3600.0, 3)),
            "elapsed_hours_since_t0": round((fetched - t0).total_seconds() / 3600.0, 3),
        })
        rows_by_addr[p["address"]] = row
        raw_by_addr[p["address"]] = {"address": p["address"],
                                     "http_status": status,
                                     "fetched_at": fc.iso(fetched),
                                     "response": payload}
        if idx % 25 == 0 or idx == len(enrolled):
            done = [rows_by_addr[q["address"]] for q in enrolled
                    if q["address"] in rows_by_addr]
            with open(ckpt_path, "w") as f:
                json.dump({"kind": "newborn_requery_checkpoint", "at": at,
                           "rows": done,
                           "raw_entries": [raw_by_addr[r["address"]] for r in done]},
                          f, indent=2)
                f.write("\n")
            print(f"  +{at} {len(done)}/{len(enrolled)} "
                  f"found={sum(r['found'] for r in done)} "
                  f"active={sum(r['active_alive'] for r in done)}")
        time.sleep(SLEEP)

    rows = [rows_by_addr[p["address"]] for p in enrolled]

    # Migrated destinations exposed in this run: query each once.
    dest_addrs = sorted({r["migrated_destination_pool_address"] for r in rows
                         if r.get("migrated_destination_pool_address")})
    dest_rows, dest_raw = [], []
    for daddr in dest_addrs:
        fetched = fc.now()
        status, payload, attempts = fc.get_pool(daddr)
        calls += attempts
        data = (payload or {}).get("data") if isinstance(payload, dict) else None
        found = status == 200 and isinstance(data, dict) and bool(data.get("attributes"))
        if found:
            drow = fc.row_from_item(data, fetched)
        else:
            drow = {"address": daddr, "reserve_in_usd": None,
                    "volume_h24_usd": None, "tx_count_h24": None,
                    "fields_missing": True, "active_alive": False,
                    "dex": None, "pool_created_at": None,
                    "fetched_at": fc.iso(fetched)}
        drow.update({"found": found, "http_status": status,
                     "source_birth_pool_addresses": sorted(
                         r["address"] for r in rows
                         if r.get("migrated_destination_pool_address") == daddr)})
        dest_rows.append(drow)
        dest_raw.append({"address": daddr, "http_status": status,
                         "fetched_at": fc.iso(fetched), "response": payload})
        time.sleep(SLEEP)
    dest_by_addr = {r["address"]: r for r in dest_rows}
    n_grad_active_anywhere = sum(
        1 for r in rows if r.get("launchpad_completed") is True and (
            r["active_alive"] or (
                r.get("migrated_destination_pool_address") in dest_by_addr
                and dest_by_addr[r["migrated_destination_pool_address"]]["active_alive"])))

    was_active = [r for r in rows if r["enrolment_active_alive"]]
    was_inactive = [r for r in rows if not r["enrolment_active_alive"]]
    summary = fc.summarise_rows(rows, denominator=len(enrolled))
    summary.update({
        "pct_active_of_found": fc.pct(summary["n_active_alive"], summary["n_found"]),
        "wilson95_pct_of_found": fc.wilson(summary["n_active_alive"], summary["n_found"]),
        "http_status_counts": {str(s): sum(1 for r in rows if r["http_status"] == s)
                               for s in sorted({r["http_status"] for r in rows})},
        "median_age_hours_at_requery": fc.median([r["age_hours_at_requery"] for r in rows]),
        "median_elapsed_hours_since_t0": fc.median(
            [r["elapsed_hours_since_t0"] for r in rows]),
        "transitions_vs_enrolment": {
            "n_was_active_alive_enrolment": len(was_active),
            "n_still_active_of_was_active": sum(1 for r in was_active if r["active_alive"]),
            "n_was_not_active_enrolment": len(was_inactive),
            "n_now_active_of_was_inactive": sum(1 for r in was_inactive if r["active_alive"]),
        },
        "n_migrated_destinations_exposed": len(dest_addrs),
        "n_migrated_destinations_found": sum(1 for r in dest_rows if r["found"]),
        "n_migrated_destinations_active_alive": sum(
            1 for r in dest_rows if r["active_alive"]),
        "n_graduated_and_active_anywhere": n_grad_active_anywhere,
    })
    # Transitions vs previous horizon, if collected.
    prev_at = {"24h": "1h", "72h": "24h"}.get(at)
    if prev_at and existing_panel(prev_at, args.prefix):
        with open(existing_panel(prev_at, args.prefix)) as f:
            prev_rows = {r["address"]: r for r in json.load(f)["pools"]}
        both = [r for r in rows if r["address"] in prev_rows]
        summary["transitions_vs_previous_horizon"] = {
            "previous_horizon": prev_at, "n_matched": len(both),
            "n_active_previous": sum(1 for r in both
                                     if prev_rows[r["address"]]["active_alive"]),
            "n_active_now": sum(1 for r in both if r["active_alive"]),
            "n_active_both": sum(1 for r in both if r["active_alive"]
                                 and prev_rows[r["address"]]["active_alive"]),
        }

    end = fc.now()
    st = fc.stamp(start)
    out_path = os.path.join(fc.DATA, f"{args.prefix}-requery-{at}-{st}.json")
    raw_path = os.path.join(fc.DATA, "raw", f"{args.prefix}-requery-{at}-{st}.json")
    panel = {
        "kind": "newborn_cohort_requery",
        "horizon": at,
        "generated_at": fc.iso(end),
        "generated_at_wib": fc.iso_wib(end),
        "fetch_started_at": fc.iso(start),
        "fetch_ended_at": fc.iso(end),
        "scheduled_at_utc": fc.iso(scheduled),
        "scheduled_at_wib": fc.iso_wib(scheduled),
        "enrolment_file": os.path.relpath(enrol_path, fc.REPO),
        "enrolment_t0_utc": fc.iso(t0),
        "liveness": "static_snapshot_not_live",
        "endpoint": "GET /onchain/networks/solana/pools/{address} "
                    "(pro-api.coingecko.com), same enrolled addresses one by one; "
                    "migrated destinations queried once each when exposed",
        "api_calls_this_run": calls,
        "definition": "Active-Alive = reserve >= $1,000 AND volume_h24 >= $10 "
                      "AND tx_count_h24 >= 2 at re-query. Primary denominator = "
                      "n enrolled; not-found (found=false) and fields-missing "
                      "pools stay in it, active_alive=false. Destination "
                      "activity is reported separately, never merged in. "
                      "Pool inactivity is not token death.",
        "summary": summary,
        "migrated_destinations": dest_rows,
        "original_snapshot_sha256": sha_before,
        "pools": rows,
    }
    fc.write_json_refuse_overwrite(raw_path, {
        "kind": "newborn_cohort_requery_raw", "horizon": at,
        "fetch_started_at": fc.iso(start), "fetch_ended_at": fc.iso(end),
        "count": len(rows), "entries": [raw_by_addr[p["address"]] for p in enrolled],
        "destination_entries": dest_raw})
    fc.write_json_refuse_overwrite(out_path, panel)
    sha_after = fc.check_latest_frozen()
    print(f"+{at} DONE n={len(rows)} found={summary['n_found']} "
          f"active={summary['n_active_alive']}/{len(enrolled)}="
          f"{summary['pct_active_alive']}% wilson={summary['wilson95_pct_active_alive']} "
          f"calls={calls} destinations={len(dest_addrs)} "
          f"dest_active={summary['n_migrated_destinations_active_alive']}")
    print(f"wrote {out_path} raw={raw_path}")
    print(f"latest.json sha unchanged={sha_after == sha_before}")
    print("Next: python3 scripts/build_panels_manifest.py")
    return 0


if __name__ == "__main__":
    sys.exit(main())
