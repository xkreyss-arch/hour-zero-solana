#!/usr/bin/env python3
"""Independent recount for fix round 3 (newborn / age-grid / migrated /
sensitivity). Recomputes every headline number from RAW responses (and,
for sensitivity, from stored per-pool rows) with its own arithmetic —
imports nothing from the collectors. Exits non-zero on any mismatch.

Usage: python3 scripts/verify_fix3.py
"""
import glob
import hashlib
import json
import math
import os
import statistics
import sys
if "--help" in sys.argv or "-h" in sys.argv:
    print(__doc__ or "recount verify (0 API calls)"); sys.exit(0)
from datetime import datetime, timedelta

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
fails = []


def check(label, got, want):
    ok = got == want
    print(f"{'OK ' if ok else 'FAIL'} {label}: recount={got} stored={want}")
    if not ok:
        fails.append(label)


def wilson(k, n):
    if not n or n < 30:
        return None
    z, p = 1.96, k / n
    d = 1 + z * z / n
    c = (p + z * z / (2 * n)) / d
    h = z * math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / d
    return [round(100 * max(0.0, c - h), 2), round(100 * min(1.0, c + h), 2)]


def pct(k, n):
    return None if not n or n < 30 else round(100.0 * k / n, 2)


def num(v):
    return float(v) if v is not None else None


def alive(res, vol, tx, rmin=1000.0, vmin=10.0, txmin=2):
    if res is None or vol is None or tx is None:
        return False
    return res >= rmin and vol >= vmin and tx >= txmin


def row_of(item):
    a = item["attributes"]
    h24 = (a.get("transactions") or {}).get("h24") or {}
    buys, sells = num(h24.get("buys")), num(h24.get("sells"))
    dex = (((item.get("relationships") or {}).get("dex") or {})
           .get("data") or {}).get("id")
    lp = a.get("launchpad_details") or {}
    return {"address": a.get("address"), "dex": dex,
            "pool_created_at": a.get("pool_created_at"),
            "reserve": num(a.get("reserve_in_usd")),
            "volume": num((a.get("volume_usd") or {}).get("h24")),
            "tx": int(buys + sells) if buys is not None and sells is not None else None,
            "completed": lp.get("completed"),
            "dest": lp.get("migrated_destination_pool_address")}


def load(rel):
    with open(os.path.join(REPO, rel)) as f:
        return json.load(f)


def latest(pattern):
    files = sorted(glob.glob(os.path.join(REPO, "data", pattern)))
    return os.path.relpath(files[-1], REPO) if files else None


# --- frozen snapshot -------------------------------------------------------
sha = hashlib.sha256(open(os.path.join(REPO, "data/latest.json"), "rb").read()).hexdigest()
check("latest.json sha256", sha,
      "59aeac036e94132c3e6fd04d462d466aa358501469aa9d17371905cbca5dcf87")

# --- newborn enrolment -----------------------------------------------------
enrol_file = latest("newborn-enrol-*.json")
enrol = load(enrol_file)
raw = load("data/raw/" + os.path.basename(enrol_file))
t0 = datetime.fromisoformat(enrol["fetch_started_at"].replace("Z", "+00:00"))
by_addr = {}
for page in sorted(raw["pages"], key=lambda p: p["page"]):
    for item in (page["response"] or {}).get("data") or []:
        r = row_of(item)
        if r["address"] and r["pool_created_at"] and \
                datetime.fromisoformat(r["pool_created_at"].replace("Z", "+00:00")) <= t0:
            by_addr[r["address"]] = r  # keep-last
youngest = sorted(by_addr.values(), key=lambda r: r["pool_created_at"],
                  reverse=True)[:enrol["n_enrolled"]]
check("enrol n_deduped_le_t0_before_cut", len(by_addr),
      enrol["n_deduped_le_t0_before_cut"])
check("enrol addresses (ordered youngest-500)",
      [r["address"] for r in youngest] == [p["address"] for p in enrol["pools"]],
      True)
check("enrol unique addresses", len({p["address"] for p in enrol["pools"]}),
      enrol["n_enrolled"])
k = sum(alive(r["reserve"], r["volume"], r["tx"]) for r in youngest)
check("enrol (k,pct,wilson)", (k, pct(k, len(youngest)), wilson(k, len(youngest))),
      (enrol["summary_enrolment"]["n_active_alive"],
       enrol["summary_enrolment"]["pct_active_alive"],
       enrol["summary_enrolment"]["wilson95_pct_active_alive"]))
ages = [(t0 - datetime.fromisoformat(r["pool_created_at"].replace("Z", "+00:00"))
         ).total_seconds() / 60.0 for r in youngest]
check("enrol age min/median/max (min)",
      (round(min(ages), 3), round(statistics.median(ages), 4), round(max(ages), 3)),
      (enrol["age_minutes_at_t0"]["min"], enrol["age_minutes_at_t0"]["median"],
       enrol["age_minutes_at_t0"]["max"]))
for label, h in (("1h", 1), ("24h", 24), ("72h", 72)):
    want = (t0 + timedelta(hours=h)).strftime("%Y-%m-%dT%H:%M:%SZ")
    check(f"enrol schedule +{label}", enrol["requery_schedule"][label]["at_utc"], want)
enrol_addrs = {p["address"] for p in enrol["pools"]}

# --- newborn re-queries (any collected) ------------------------------------
for horizon in ("1h", "24h", "72h"):
    rq_file = latest(f"newborn-requery-{horizon}-*.json")
    if not rq_file:
        print(f".... newborn-requery-{horizon}: not collected yet (pending)")
        continue
    rq = load(rq_file)
    rraw = load("data/raw/" + os.path.basename(rq_file))
    rows = []
    for e in rraw["entries"]:
        data = (e["response"] or {}).get("data") if isinstance(e["response"], dict) else None
        found = e["http_status"] == 200 and isinstance(data, dict) and bool(data.get("attributes"))
        r = row_of(data) if found else {"address": e["address"], "reserve": None,
                                        "volume": None, "tx": None,
                                        "completed": None, "dest": None}
        r["found"] = found
        rows.append(r)
    check(f"requery {horizon} addresses == enrolled set",
          {r["address"] for r in rows} == enrol_addrs, True)
    kk = sum(alive(r["reserve"], r["volume"], r["tx"]) for r in rows)
    check(f"requery {horizon} (found,k,pct,wilson)",
          (sum(r["found"] for r in rows), kk, pct(kk, len(rows)), wilson(kk, len(rows))),
          (rq["summary"]["n_found"], rq["summary"]["n_active_alive"],
           rq["summary"]["pct_active_alive"],
           rq["summary"]["wilson95_pct_active_alive"]))
    enrol_active = {p["address"]: p["active_alive"] for p in enrol["pools"]}
    was = [r for r in rows if enrol_active[r["address"]]]
    wasnt = [r for r in rows if not enrol_active[r["address"]]]
    tr = rq["summary"]["transitions_vs_enrolment"]
    check(f"requery {horizon} transitions",
          (len(was), sum(alive(r["reserve"], r["volume"], r["tx"]) for r in was),
           len(wasnt), sum(alive(r["reserve"], r["volume"], r["tx"]) for r in wasnt)),
          (tr["n_was_active_alive_enrolment"], tr["n_still_active_of_was_active"],
           tr["n_was_not_active_enrolment"], tr["n_now_active_of_was_inactive"]))
    dests = [row_of(e["response"]["data"]) if e["http_status"] == 200
             and isinstance((e["response"] or {}).get("data"), dict)
             else {"address": e["address"], "reserve": None, "volume": None, "tx": None}
             for e in rraw.get("destination_entries", [])]
    check(f"requery {horizon} destinations active",
          sum(alive(r["reserve"], r["volume"], r["tx"]) for r in dests),
          rq["summary"]["n_migrated_destinations_active_alive"])

# --- age-grid ---------------------------------------------------------------
ag_file = latest("agegrid-*.json")
ag = load(ag_file)
agraw = load("data/raw/" + os.path.basename(ag_file))
for s in ag["slices"]:
    t, w = s["window_hours"]
    slice_start = datetime.fromisoformat(s["fetch_started_at"].replace("Z", "+00:00"))
    by = {}
    for page in sorted([p for p in agraw["pages"] if p["slice_id"] == s["slice_id"]],
                       key=lambda p: p["page"]):
        for item in (page["response"] or {}).get("data") or []:
            r = row_of(item)
            if not r["address"] or not r["pool_created_at"]:
                continue
            age_h = (slice_start - datetime.fromisoformat(
                r["pool_created_at"].replace("Z", "+00:00"))).total_seconds() / 3600.0
            if t <= age_h < t + w:
                # Stored median derives from per-row ages rounded to 4dp.
                r["age_h"] = round(age_h, 4)
                by[r["address"]] = r
    kept = sorted(by.values(), key=lambda r: r["pool_created_at"],
                  reverse=True)[:ag["target_n_per_slice"]]
    kk = sum(alive(r["reserve"], r["volume"], r["tx"]) for r in kept)
    check(f"agegrid {s['slice_id']} (n,k,pct,wilson,overlap)",
          (len(kept), kk, pct(kk, len(kept)), wilson(kk, len(kept)),
           sum(1 for r in kept if r["address"] in enrol_addrs)),
          (s["n"], s["summary"]["n_active_alive"],
           s["summary"]["pct_active_alive"],
           s["summary"]["wilson95_pct_active_alive"],
           s["n_overlap_newborn_enrolment"]))
    # Median age: collector used microsecond slice-start, stored stamp is
    # truncated to seconds, so recount ages differ by <1s. Tolerance
    # 0.001h = 3.6s, labelled — everything else above is exact.
    med = round(statistics.median([r["age_h"] for r in kept]), 4)
    stored_med = s["age_hours_at_slice_start"]["median"]
    ok = abs(med - stored_med) <= 0.001
    print(f"{'OK ' if ok else 'FAIL'} agegrid {s['slice_id']} median_age "
          f"(tol 0.001h): recount={med} stored={stored_med}")
    if not ok:
        fails.append(f"agegrid {s['slice_id']} median_age")

# --- migrated destinations ---------------------------------------------------
mig_file = latest("migrated-destinations-*.json")
mig = load(mig_file)
migraw = load("data/raw/" + os.path.basename(mig_file))
fu1 = load("data/followup-20261211T181545Z.json")
want_dests = sorted(r["migrated_destination_pool_address"] for r in fu1["pools"]
                    if r.get("launchpad_completed") is True
                    and r.get("migrated_destination_pool_address"))
check("migrated source count", len(want_dests), 22)
check("migrated destination addresses == followup-1 graduated set",
      sorted(e["address"] for e in migraw["entries"]) == want_dests, True)
mrows = []
for e in migraw["entries"]:
    data = (e["response"] or {}).get("data") if isinstance(e["response"], dict) else None
    found = e["http_status"] == 200 and isinstance(data, dict) and bool(data.get("attributes"))
    r = row_of(data) if found else {"reserve": None, "volume": None, "tx": None}
    r["found"] = found
    mrows.append(r)
check("migrated (found,active)",
      (sum(r["found"] for r in mrows),
       sum(alive(r["reserve"], r["volume"], r["tx"]) for r in mrows)),
      (mig["summary"]["n_destinations_found"],
       mig["summary"]["n_destinations_active_alive"]))

# --- pooled sensitivity -------------------------------------------------------
ps = load("data/pooled-sensitivity.json")
snap_files = ["data/latest.json", "data/replication-20261211T182212Z.json",
              "data/replication2-20261212T054112Z.json"]
cohort_rows = []
for path in snap_files:
    d = load(path)
    if d["pools"] and "cohort_id" in d["pools"][0]:
        by = {cid: [p for p in d["pools"] if p["cohort_id"] == cid]
              for cid in ("0-1h", "1-6h")}
    else:
        by, i = {}, 0
        for c in d["cohorts"]:
            if c["id"] in ("0-1h", "1-6h"):
                by[c["id"]] = d["pools"][i:i + c["n"]]
            i += c["n"]
    cohort_rows.append(by)
for name, block in ps["definitions"].items():
    dfn = block["definition"]
    per = []
    for by in cohort_rows:
        pair = []
        for cid in ("0-1h", "1-6h"):
            sel = [p for p in by[cid]
                   if dfn["dex_only"] is None or p.get("dex") == dfn["dex_only"]]
            pair.append((sum(alive(p["reserve_in_usd"], p["volume_h24_usd"],
                                   p["tx_count_h24"], dfn["reserve_min_usd"],
                                   dfn["volume_h24_min_usd"], dfn["tx_h24_min"])
                             for p in sel), len(sel)))
        per.append(pair)
    ky, ny = sum(x[0][0] for x in per), sum(x[0][1] for x in per)
    ko, no = sum(x[1][0] for x in per), sum(x[1][1] for x in per)
    deltas = [round(100.0 * a / b - 100.0 * c / e, 2) for (a, b), (c, e) in per]
    mean = statistics.mean(deltas)
    se = statistics.stdev(deltas) / math.sqrt(3)
    check(f"sensitivity {name} pooled delta + snapshot-level",
          (round(100.0 * ky / ny - 100.0 * ko / no, 2), deltas,
           [round(mean - 4.303 * se, 2), round(mean + 4.303 * se, 2)]),
          (block["pooled"]["delta_1h_pp"], block["snapshot_level"]["deltas_pp"],
           block["snapshot_level"]["ci95_pp"]))

# --- manifest -----------------------------------------------------------------
man = load("data/panels-manifest.json")
check("manifest liveness", man["liveness"], "static_snapshots_not_live")
for p in man["panels"]:
    if p["status"] == "pending":
        check(f"manifest {p['id']} pending null stamps",
              (p["generated_at_utc"], p["file"]), (None, None))
    elif p["file"]:
        path = os.path.join(REPO, p["file"])
        digest = hashlib.sha256(open(path, "rb").read()).hexdigest()
        check(f"manifest {p['id']} file sha", digest, p.get("file_sha256"))

print()
if fails:
    print(f"RESULT: {len(fails)} FAILURES: {fails}")
    sys.exit(1)
print("RESULT: ALL OK")
