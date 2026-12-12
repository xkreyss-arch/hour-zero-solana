#!/usr/bin/env python3
"""Independent recount for Fix 1+3+6. Recomputes every summary number
from RAW files only (data/raw/followup-*.json, data/raw/replication-*.json)
plus the shipped data/latest.json for original cohorts/sensitivity.
Imports nothing from the collector. Exits non-zero on any mismatch."""
import hashlib
import json
import math
import os
import statistics
import sys
if "--help" in sys.argv or "-h" in sys.argv:
    print(__doc__ or "recount verify (0 API calls)"); sys.exit(0)
from datetime import datetime

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FOLLOWUP = os.path.join(REPO, "data/followup-20261211T181545Z.json")
FOLLOWUP_RAW = os.path.join(REPO, "data/raw/followup-20261211T181545Z.json")
REPL = os.path.join(REPO, "data/replication-20261211T182212Z.json")
REPL_RAW = os.path.join(REPO, "data/raw/replication-20261211T182212Z.json")
LATEST = os.path.join(REPO, "data/latest.json")
COHORTS = [("0-1h", 0, 1), ("1-6h", 1, 6), ("6-24h", 6, 24),
           ("24-168h", 24, 168), ("168-720h", 168, 720)]
fails = []


def check(label, got, want):
    ok = got == want
    print(f"{'OK ' if ok else 'FAIL'} {label}: recount={got} stored={want}")
    if not ok:
        fails.append(label)


def wilson(k, n):
    if not n:
        return None
    z, p = 1.96, k / n
    d = 1 + z * z / n
    c = (p + z * z / (2 * n)) / d
    h = z * math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / d
    return [round(100 * max(0.0, c - h), 2), round(100 * min(1.0, c + h), 2)]


def pct(k, n):
    return None if not n else round(100.0 * k / n, 2)


def med(vals):
    vals = [v for v in vals if v is not None]
    return round(statistics.median(vals), 2) if vals else None


def num(v):
    return float(v) if v is not None else 0.0


def alive(res, vol, tx, floor=10.0):
    return res >= 1000 and vol >= floor and tx >= 2


shipped = json.load(open(LATEST))
orig_cohort, i = {}, 0
for c in shipped["cohorts"]:
    for p in shipped["pools"][i:i + c["n"]]:
        orig_cohort[p["address"]] = c["id"]
    i += c["n"]

# --- Followup from raw ---
f = json.load(open(FOLLOWUP))
raw = json.load(open(FOLLOWUP_RAW))["entries"]
check("followup raw count", len(raw), 489)
check("followup addresses == shipped (count, symmetric diff)",
      (len({e["address"] for e in raw}),
       len({e["address"] for e in raw} ^ set(orig_cohort))), (489, 0))
recs = []
for e in raw:
    data = (e["response"] or {}).get("data")
    found = e["http_status"] == 200 and isinstance(data, dict)
    rec = {"cid": orig_cohort[e["address"]], "found": found,
           "res": None, "vol": None, "tx": None, "active": False, "grad": None}
    if found:
        a = data["attributes"]
        rec["res"] = num(a.get("reserve_in_usd"))
        rec["vol"] = num((a.get("volume_usd") or {}).get("h24"))
        h24 = (a.get("transactions") or {}).get("h24") or {}
        rec["tx"] = int(num(h24.get("buys")) + num(h24.get("sells")))
        rec["active"] = alive(rec["res"], rec["vol"], rec["tx"])
        rec["grad"] = (a.get("launchpad_details") or {}).get("completed")
    recs.append(rec)


def fsummary(rows):
    found = [r for r in rows if r["found"]]
    k = sum(r["active"] for r in rows)
    return {
        "n_original": len(rows), "n_found": len(found),
        "n_not_found": len(rows) - len(found), "n_active_alive": k,
        "pct_active_of_original": pct(k, len(rows)),
        "wilson95_pct_of_original": wilson(k, len(rows)),
        "pct_active_of_found": pct(k, len(found)),
        "wilson95_pct_of_found": wilson(k, len(found)),
        "median_reserve_usd_found": med([r["res"] for r in found]),
        "median_volume_h24_usd_found": med([r["vol"] for r in found]),
        "median_tx_count_h24_found": med([r["tx"] for r in found]),
        "n_reserve_ge_1000_found": sum(r["res"] >= 1000 for r in found),
        "n_volume_h24_ge_10_found": sum(r["vol"] >= 10 for r in found),
        "n_tx_h24_ge_2_found": sum(r["tx"] >= 2 for r in found),
        "n_graduated_completed_found": sum(r["grad"] is True for r in found),
    }


for cid, _, _ in COHORTS:
    want = {k: v for k, v in f["summary_by_original_cohort"][cid].items()
            if k != "age_label"}
    check(f"followup summary {cid}",
          fsummary([r for r in recs if r["cid"] == cid]), want)
check("followup summary overall", fsummary(recs), f["summary_overall"])
# per-pool rows vs raw
by_addr = {r["address"]: r for r in f["pools"]}
mismatch = 0
for e, rec in zip(raw, recs):
    row = by_addr[e["address"]]
    if (row["found"], row["reserve_in_usd"], row["volume_h24_usd"],
            row["tx_count_h24"], row["active_alive"]) != \
       (rec["found"], rec["res"], rec["vol"], rec["tx"], rec["active"]):
        mismatch += 1
check("followup per-pool mismatches", mismatch, 0)

# --- Replication from raw (600 items, 120/cohort in fetch order) ---
r = json.load(open(REPL))
items = json.load(open(REPL_RAW))["data"]
check("replication raw count", len(items), 600)
snap = datetime.fromisoformat(r["generated_at"].replace("Z", "+00:00"))
for ci, (cid, lo, hi) in enumerate(COHORTS):
    rows = []
    for it in items[ci * 120:(ci + 1) * 120]:
        a = it["attributes"]
        created = datetime.fromisoformat(
            a["pool_created_at"].replace("Z", "+00:00"))
        age_h = (snap - created).total_seconds() / 3600.0
        if lo <= age_h < hi:
            h24 = (a.get("transactions") or {}).get("h24") or {}
            rows.append({
                "address": a["address"],
                "res": num(a.get("reserve_in_usd")),
                "vol": num((a.get("volume_usd") or {}).get("h24")),
                "tx": int(num(h24.get("buys")) + num(h24.get("sells"))),
            })
    dedup = {}
    for row in rows:  # keep-last, first-seen order
        dedup[row["address"]] = row
    kept = list(dedup.values())[:100]
    k = sum(alive(x["res"], x["vol"], x["tx"]) for x in kept)
    stored = next(c for c in r["cohorts"] if c["id"] == cid)
    check(f"replication {cid} (n,active,pct,wilson)",
          (len(kept), k, pct(k, len(kept)), wilson(k, len(kept))),
          (stored["n"], stored["n_active_alive"], stored["pct_active_alive"],
           stored["wilson95_pct_active_alive"]))
check("replication delta_1h_pp",
      round(r["cohorts"][0]["pct_active_alive"]
            - r["cohorts"][1]["pct_active_alive"], 2), r["delta_1h_pp"])

# --- Sensitivity + pump.fun-only from shipped pools ---
slices, i = {}, 0
for c in shipped["cohorts"]:
    slices[c["id"]] = shipped["pools"][i:i + c["n"]]
    i += c["n"]
expected = {  # framework-discussion §5.2 live re-check values
    10: [58, 46, 69, 49, 0], 100: [50, 34, 64, 37, 0],
    500: [34, 21, 48, 24, 0]}
for floor, want in expected.items():
    got = [sum(alive(p["reserve_in_usd"], p["volume_h24_usd"],
                      p["tx_count_h24"], floor) for p in slices[cid])
           for cid, _, _ in COHORTS]
    check(f"sensitivity floor ${floor} active counts", got, want)
pump = {cid: [p for p in rows if p["dex"] == "pump-fun"]
        for cid, rows in slices.items()}
print("pump.fun-only (k/n/pct/wilson):",
      {cid: (sum(alive(p["reserve_in_usd"], p["volume_h24_usd"],
                        p["tx_count_h24"]) for p in rows), len(rows),
             pct(sum(alive(p["reserve_in_usd"], p["volume_h24_usd"],
                           p["tx_count_h24"]) for p in rows), len(rows)),
             wilson(sum(alive(p["reserve_in_usd"], p["volume_h24_usd"],
                              p["tx_count_h24"]) for p in rows), len(rows)))
       for cid, rows in pump.items()})

sha = hashlib.sha256(open(LATEST, "rb").read()).hexdigest()
check("latest.json sha256", sha,
      "59aeac036e94132c3e6fd04d462d466aa358501469aa9d17371905cbca5dcf87")
print("RESULT:", "ALL OK" if not fails else f"{len(fails)} FAILURES {fails}")
sys.exit(1 if fails else 0)
