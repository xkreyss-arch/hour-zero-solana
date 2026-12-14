#!/usr/bin/env python3
"""Independent recount for the second longitudinal re-check (followup2).

Recomputes every published figure from the RAW per-pool API responses
(data/raw/followup2-<stamp>.json) — stored summary blocks and stored
active_alive flags are ignored, then cross-checked. Also checks the
489 addresses are exactly Snapshot 1's, data/latest.json is still the
frozen snapshot, the site/data mirror is byte-identical, the CSV has
489 data rows, and the panels manifest lists followup2 as collected.
0 API calls. Prints RESULT: ALL OK or RESULT: FAIL with mismatches.
"""
import csv
import glob
import hashlib
import json
import math
import os
import statistics
import sys

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
fails = []


def check(label, got, want):
    if got != want:
        fails.append(f"{label}: got {got!r} want {want!r}")


def load(path):
    with open(os.path.join(REPO, path)) as f:
        return json.load(f)


def fnum(v):
    try:
        return float(v) if v is not None else None
    except (TypeError, ValueError):
        return None


def wilson(k, n, z=1.96):
    if n == 0 or n < 30:
        return None
    p = k / n
    d = 1 + z * z / n
    centre = (p + z * z / (2 * n)) / d
    half = z * math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / d
    return [round(100 * max(0.0, centre - half), 2),
            round(100 * min(1.0, centre + half), 2)]


def pct(k, n):
    return None if n == 0 or n < 30 else round(100.0 * k / n, 2)


def median(vals):
    vals = [v for v in vals if v is not None]
    return round(statistics.median(vals), 2) if vals else None


def active(reserve, volume, tx):
    if reserve is None or volume is None or tx is None:
        return False
    return reserve >= 1000.0 and volume >= 10.0 and tx >= 2


def parse_raw(entry):
    """(found, reserve, volume, tx, completed, destination) from raw."""
    payload = entry.get("response") or {}
    data = payload.get("data") if isinstance(payload, dict) else None
    found = (entry.get("http_status") == 200 and isinstance(data, dict)
             and bool(data.get("attributes")))
    if not found:
        return False, None, None, None, None, None
    attrs = data["attributes"]
    tx = ((attrs.get("transactions") or {}).get("h24") or {})
    buys, sells = fnum(tx.get("buys")), fnum(tx.get("sells"))
    txc = int(buys + sells) if buys is not None and sells is not None else None
    lp = attrs.get("launchpad_details") or {}
    return (True, fnum(attrs.get("reserve_in_usd")),
            fnum((attrs.get("volume_usd") or {}).get("h24")), txc,
            lp.get("completed"), lp.get("migrated_destination_pool_address"))


def summarise(recs):
    """recs: dicts with found/reserve/volume/tx/completed/destination/
    original_active/age_days/http_status/fields_missing."""
    found = [r for r in recs if r["found"]]
    k = sum(1 for r in recs if r["active"])
    grad_true = [r for r in found if r["completed"] is True]
    return {
        "n_original": len(recs),
        "n_found": len(found),
        "n_not_found": len(recs) - len(found),
        "n_fields_missing_found": sum(1 for r in found if r["fields_missing"]),
        "http_status_counts": {
            str(s): sum(1 for r in recs if r["http_status"] == s)
            for s in sorted({r["http_status"] for r in recs})},
        "n_active_alive": k,
        "pct_active_of_original": pct(k, len(recs)),
        "wilson95_pct_of_original": wilson(k, len(recs)),
        "pct_active_of_found": pct(k, len(found)),
        "wilson95_pct_of_found": wilson(k, len(found)),
        "pct_suppressed_n_lt_30": len(recs) < 30,
        "median_age_days_at_recheck_found": median(
            [r["age_days"] for r in found]),
        "median_reserve_usd_found": median([r["reserve"] for r in found]),
        "median_volume_h24_usd_found": median([r["volume"] for r in found]),
        "median_tx_count_h24_found": median([r["tx"] for r in found]),
        "n_reserve_ge_1000_found": sum(
            1 for r in found if (r["reserve"] or -1) >= 1000),
        "n_volume_h24_ge_10_found": sum(
            1 for r in found if (r["volume"] or -1) >= 10),
        "n_tx_h24_ge_2_found": sum(
            1 for r in found if (r["tx"] or -1) >= 2),
        "n_graduated_completed_true_found": len(grad_true),
        "n_graduated_completed_false_found": sum(
            1 for r in found if r["completed"] is False),
        "n_graduated_completed_null_found": sum(
            1 for r in found if r["completed"] is None),
        "n_migrated_destination_present_found": sum(
            1 for r in found if r["destination"]),
        "n_graduated_and_migrated_found": sum(
            1 for r in grad_true if r["destination"]),
        "n_active_alive_among_graduated": sum(
            1 for r in grad_true if r["active"]),
        "n_was_active_alive_snapshot1": sum(
            1 for r in recs if r["original_active"]),
        "n_still_active_alive_of_was_active": sum(
            1 for r in recs if r["original_active"] and r["active"]),
        "n_was_not_active_alive_snapshot1": sum(
            1 for r in recs if not r["original_active"]),
        "n_newly_active_alive_of_was_inactive": sum(
            1 for r in recs if not r["original_active"] and r["active"]),
    }


def main():
    sha = hashlib.sha256(
        open(os.path.join(REPO, "data/latest.json"), "rb").read()).hexdigest()
    check("latest.json frozen sha", sha,
          "59aeac036e94132c3e6fd04d462d466aa358501469aa9d17371905cbca5dcf87")

    files = sorted(glob.glob(os.path.join(REPO, "data/followup2-*.json")))
    if not files:
        print("FAIL no data/followup2-*.json panel collected")
        print("RESULT: FAIL")
        return 1
    rel = os.path.relpath(files[-1], REPO)
    panel = load(rel)
    stamp = os.path.basename(rel)[len("followup2-"):-len(".json")]
    raw = load(f"data/raw/followup2-{stamp}.json")
    latest = load("data/latest.json")

    check("panel pools", len(panel["pools"]), 489)
    check("raw entries", len(raw["entries"]), 489)
    check("addresses == Snapshot 1 (sorted)",
          sorted(r["address"] for r in panel["pools"]),
          sorted(p["address"] for p in latest["pools"]))
    check("raw addresses == panel (sorted)",
          sorted(e["address"] for e in raw["entries"]),
          sorted(r["address"] for r in panel["pools"]))
    check("original_snapshot_sha256", panel["original_snapshot_sha256"], sha)

    raw_by = {e["address"]: e for e in raw["entries"]}
    recs = []
    mismatches = 0
    for row in panel["pools"]:
        found, reserve, volume, tx, completed, dest = parse_raw(
            raw_by[row["address"]])
        act = found and active(reserve, volume, tx)
        if (found != row["found"] or reserve != row["reserve_in_usd"]
                or volume != row["volume_h24_usd"]
                or tx != row["tx_count_h24"]
                or act != row["active_alive"]
                or completed != row["launchpad_completed"]
                or dest != row["migrated_destination_pool_address"]):
            mismatches += 1
        recs.append({
            "cohort": row["original_cohort_id"], "found": found,
            "reserve": reserve, "volume": volume, "tx": tx,
            "completed": completed, "destination": dest, "active": act,
            "original_active": row["original_active_alive"],
            "age_days": row["age_days_at_recheck"],
            "http_status": row["http_status"],
            "fields_missing": reserve is None or volume is None or tx is None,
        })
    check("per-pool raw-vs-shipped mismatches", mismatches, 0)

    # Original-active flags recount from Snapshot 1 numerics.
    orig = {p["address"]: active(p["reserve_in_usd"], p["volume_h24_usd"],
                                  p["tx_count_h24"])
            for p in latest["pools"]}
    check("original_active_alive mismatches",
          sum(1 for r in panel["pools"]
              if r["original_active_alive"] != orig[r["address"]]), 0)

    overall = summarise(recs)
    dest_raw = {e["address"]: e for e in raw.get("destination_entries", [])}
    dest_recs = {}
    for addr, entry in dest_raw.items():
        found, reserve, volume, tx, _, _ = parse_raw(entry)
        dest_recs[addr] = (found, found and active(reserve, volume, tx))
    exposed = sorted({r["destination"] for r in recs if r["destination"]})
    overall["n_migrated_destinations_exposed"] = len(exposed)
    overall["n_migrated_destinations_found"] = sum(
        1 for a in exposed if dest_recs.get(a, (False, False))[0])
    overall["n_migrated_destinations_active_alive"] = sum(
        1 for a in exposed if dest_recs.get(a, (False, False))[1])
    overall["n_graduated_and_active_anywhere"] = sum(
        1 for r in recs if r["completed"] is True and (
            r["active"] or dest_recs.get(r["destination"],
                                         (False, False))[1]))
    check("summary_overall recount", panel["summary_overall"], overall)
    for c in latest["cohorts"]:
        want = summarise([r for r in recs if r["cohort"] == c["id"]])
        want["age_label"] = c["age_label"]
        check(f"summary cohort {c['id']}",
              panel["summary_by_original_cohort"][c["id"]], want)
    check("migrated_destinations rows",
          sorted(d["address"] for d in panel["migrated_destinations"]),
          exposed)
    check("destination stored-flag mismatches",
          sum(1 for d in panel["migrated_destinations"]
              if d["active_alive"] != dest_recs[d["address"]][1]
              or d["found"] != dest_recs[d["address"]][0]), 0)

    # Site mirror byte-identical; CSV row count; manifest collected.
    mirror = os.path.join(REPO, "site", rel)
    if not os.path.exists(mirror):
        fails.append(f"mirror missing site/{rel}")
    elif open(mirror, "rb").read() != open(files[-1], "rb").read():
        fails.append(f"mirror differs site/{rel}")
    csv_path = os.path.join(REPO, "site/data/pools-followup2.csv")
    if not os.path.exists(csv_path):
        fails.append("site/data/pools-followup2.csv missing")
    else:
        with open(csv_path, newline="") as f:
            rows = list(csv.reader(f))
        check("pools-followup2.csv data rows", len(rows) - 1, 489)
    manifest = load("data/panels-manifest.json")
    fu2 = [p for p in manifest["panels"] if p.get("id") == "followup2"]
    check("manifest followup2 entries", len(fu2), 1)
    if fu2:
        check("manifest followup2 status", fu2[0].get("status"), "collected")
        check("manifest followup2 file", fu2[0].get("file"), rel)

    print(f"followup2 {rel}: {overall['n_active_alive']}/"
          f"{overall['n_original']} Active-Alive "
          f"({overall['pct_active_of_original']}%, Wilson "
          f"{overall['wilson95_pct_of_original']}), found "
          f"{overall['n_found']}, reserve>=1k "
          f"{overall['n_reserve_ge_1000_found']}, median reserve "
          f"${overall['median_reserve_usd_found']}, destinations "
          f"{overall['n_migrated_destinations_active_alive']}/"
          f"{overall['n_migrated_destinations_exposed']} Active-Alive")
    for f in fails:
        print("FAIL", f)
    print("RESULT:", "ALL OK" if not fails else "FAIL")
    return 0 if not fails else 1


if __name__ == "__main__":
    sys.exit(main())
