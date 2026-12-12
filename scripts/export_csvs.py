#!/usr/bin/env python3
"""Export pool-level CSVs to site/data/ from shipped panel JSON (0 API calls).

One CSV per collected panel, including future newborn +24h/+72h and
followup2 panels when they land (auto-detected by filename). The
active_alive_recomputed column is derived from reserve/volume/tx
numerics, never copied from a stored flag.

Usage: python3 scripts/export_csvs.py [--dry-run]
"""
import argparse
import csv
import glob
import json
import os
import sys

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(REPO, "data")
OUT = os.path.join(REPO, "site", "data")

# (csv name, data filename glob) — latest match wins.
PANELS = [
    ("pools-snapshot1.csv", "latest.json"),
    ("pools-followup-65h.csv", "followup-*.json"),
    ("pools-followup2.csv", "followup2-*.json"),
    ("pools-replication1.csv", "replication-*.json"),
    ("pools-replication2.csv", "replication2-*.json"),
    ("pools-newborn-enrol.csv", "newborn-enrol-*.json"),
    ("pools-newborn-1h.csv", "newborn-requery-1h-*.json"),
    ("pools-newborn-24h.csv", "newborn-requery-24h-*.json"),
    ("pools-newborn-72h.csv", "newborn-requery-72h-*.json"),
    ("pools-newborn2-enrol.csv", "newborn2-enrol-*.json"),
    ("pools-newborn2-1h.csv", "newborn2-requery-1h-*.json"),
    ("pools-newborn2-24h.csv", "newborn2-requery-24h-*.json"),
    ("pools-newborn2-72h.csv", "newborn2-requery-72h-*.json"),
    ("pools-agegrid.csv", "agegrid-*.json"),
    ("pools-refresh-latest.csv", "refresh-*.json"),
]

BASE = ["address", "name", "symbol", "base_token_id", "dex",
        "pool_created_at", "age_hours", "reserve_in_usd", "volume_h24_usd",
        "fdv_usd", "price_change_h24", "tx_count_h24"]
EXTRA = ["cohort_id", "slice_id", "found", "launchpad_completed",
         "enrolment_active_alive"]


def active(row):
    r, v, t = (row.get("reserve_in_usd"), row.get("volume_h24_usd"),
               row.get("tx_count_h24"))
    if r is None or v is None or t is None:
        return False
    return r >= 1000 and v >= 10 and t >= 2


def age_hours(row):
    for key in ("age_hours", "age_hours_at_requery",
                "age_hours_at_slice_start"):
        if isinstance(row.get(key), (int, float)):
            return row[key]
    if isinstance(row.get("age_minutes_at_t0"), (int, float)):
        return round(row["age_minutes_at_t0"] / 60, 4)
    return ""


def export(csv_name, src_path, dry_run):
    with open(src_path) as f:
        panel = json.load(f)
    rows = panel["pools"]
    # Followup panels carry original_* fields; keep their full schema.
    if rows and "original_cohort_id" in rows[0]:
        fields = list(rows[0].keys()) + ["active_alive_recomputed"]
        out_rows = [dict(r, active_alive_recomputed=active(r)) for r in rows]
    else:
        extra = [k for k in EXTRA if any(k in r for r in rows)]
        fields = BASE + ["active_alive_recomputed"] + extra
        out_rows = []
        for r in rows:
            o = {k: r.get(k, "") for k in BASE}
            o["age_hours"] = age_hours(r)
            o["active_alive_recomputed"] = active(r)
            for k in extra:
                o[k] = r.get(k, "")
            out_rows.append(o)
    dest = os.path.join(OUT, csv_name)
    if dry_run:
        print(f"DRY RUN {csv_name}: {len(out_rows)} rows from "
              f"{os.path.relpath(src_path, REPO)}")
        return len(out_rows)
    with open(dest, "w", newline="") as f:
        w = csv.DictWriter(f, fieldnames=fields)
        w.writeheader()
        w.writerows(out_rows)
    print(f"wrote site/data/{csv_name}: {len(out_rows)} rows from "
          f"{os.path.relpath(src_path, REPO)}")
    return len(out_rows)


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--dry-run", action="store_true",
                    help="list panels/rows, write nothing")
    args = ap.parse_args(argv)
    total = 0
    for csv_name, pattern in PANELS:
        matches = sorted(glob.glob(os.path.join(DATA, pattern)))
        # followup-*.json must not swallow followup2-*.json
        if pattern == "followup-*.json":
            matches = [m for m in matches
                       if not os.path.basename(m).startswith("followup2-")]
        if not matches:
            print(f"skip {csv_name}: no {pattern} yet (pending panel)")
            continue
        total += export(csv_name, matches[-1], args.dry_run)
    print(f"total rows: {total}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
