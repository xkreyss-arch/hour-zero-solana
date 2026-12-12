#!/usr/bin/env python3
"""Independent recount for improvement round 2 (data scale + liveness).

Recomputes replication2 cohort n / Active-Alive / % / Wilson CI / Δ1h
and the pooled Δ1h (Snapshot 1 + replication 1 + replication 2) from
RAW per-page responses only, checks page diagnostics and the
all-duplicate pagination ceiling, verifies data/panels-manifest.json
against the panel files, and checks data/latest.json is still the
frozen shipped snapshot. Imports nothing from the collectors.
Exits non-zero on any mismatch.

Usage: python3 scripts/verify_fix2.py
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
from datetime import datetime

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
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


def wilson_prop(k, n):
    z, p = 1.96, k / n
    d = 1 + z * z / n
    c = (p + z * z / (2 * n)) / d
    h = z * math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / d
    return max(0.0, c - h), min(1.0, c + h)


def newcombe(k1, n1, k2, n2):
    p1, p2 = k1 / n1, k2 / n2
    l1, u1 = wilson_prop(k1, n1)
    l2, u2 = wilson_prop(k2, n2)
    diff = p1 - p2
    return [round(100 * (diff - math.sqrt((p1 - l1) ** 2 + (u2 - p2) ** 2)), 2),
            round(100 * (diff + math.sqrt((u1 - p1) ** 2 + (p2 - l2) ** 2)), 2)]


def pct(k, n):
    return None if not n else round(100.0 * k / n, 2)


def num(v):
    return float(v) if v is not None else 0.0


def alive(res, vol, tx):
    return res >= 1000 and vol >= 10 and tx >= 2


repl2_files = sorted(glob.glob(os.path.join(REPO, "data/replication2-*.json")))
assert repl2_files, "no replication2 file"
repl2_path = repl2_files[-1]
raw_path = os.path.join(REPO, "data/raw", os.path.basename(repl2_path))
r = json.load(open(repl2_path))
raw = json.load(open(raw_path))
print("replication2:", os.path.relpath(repl2_path, REPO),
      "raw:", os.path.relpath(raw_path, REPO))
snap = datetime.fromisoformat(r["generated_at"].replace("Z", "+00:00"))
target = r["target_n_per_cohort"]
check("raw count field", raw["count"],
      sum(len((p["response"] or {}).get("data") or []) for p in raw["pages"]))
check("api_calls_this_run == raw pages", r["api_calls_this_run"],
      len(raw["pages"]))

recount_kn = {}
for cid, lo, hi in COHORTS:
    pages = [p for p in raw["pages"] if p["cohort_id"] == cid]
    pages.sort(key=lambda p: p["page"])
    rows, seen, diags = [], set(), []
    for p in pages:
        items = (p["response"] or {}).get("data") or []
        addrs = []
        for it in items:
            a = it["attributes"]
            addrs.append(a["address"])
            created = datetime.fromisoformat(
                a["pool_created_at"].replace("Z", "+00:00"))
            age_h = (snap - created).total_seconds() / 3600.0
            if lo <= age_h < hi:
                h24 = (a.get("transactions") or {}).get("h24") or {}
                rows.append({
                    "address": a["address"], "age_h": age_h,
                    "res": num(a.get("reserve_in_usd")),
                    "vol": num((a.get("volume_usd") or {}).get("h24")),
                    "tx": int(num(h24.get("buys")) + num(h24.get("sells"))),
                })
        n_new = len([a for a in addrs if a not in seen])
        seen.update(addrs)
        dedup_cum = len({x["address"] for x in rows})
        diags.append((p["page"], len(items), n_new, len(addrs) - n_new,
                      dedup_cum))
    dedup = {}
    for row in rows:  # keep-last, first-seen order
        dedup[row["address"]] = row
    kept = list(dedup.values())[:target]
    k = sum(alive(x["res"], x["vol"], x["tx"]) for x in kept)
    recount_kn[cid] = (k, len(kept))
    stored = next(c for c in r["cohorts"] if c["id"] == cid)
    check(f"{cid} (n,active,pct,wilson)",
          (len(kept), k, pct(k, len(kept)), wilson(k, len(kept))),
          (stored["n"], stored["n_active_alive"], stored["pct_active_alive"],
           stored["wilson95_pct_active_alive"]))
    check(f"{cid} n_deduped_age_filtered_before_cap",
          len(dedup), stored["n_deduped_age_filtered_before_cap"])
    check(f"{cid} pages_fetched", len(pages), stored["pages_fetched"])
    check(f"{cid} median_age_hours",
          round(statistics.median([x["age_h"] for x in kept]), 4),
          stored["median_age_hours"])
    stored_diags = [(d["page"], d["n_items"], d["n_new_addresses"],
                     d["n_duplicate_addresses"],
                     d["deduped_age_filtered_cumulative"])
                    for d in stored["page_diagnostics"]]
    check(f"{cid} page diagnostics", diags, stored_diags)
    # Stored pool rows for this cohort must be exactly the recount kept set.
    stored_addrs = [p["address"] for p in r["pools"]
                    if p.get("cohort_id") == cid]
    check(f"{cid} stored pool addresses == recount kept (ordered)",
          stored_addrs == [x["address"] for x in kept], True)

k01, n01 = recount_kn["0-1h"]
k16, n16 = recount_kn["1-6h"]
check("replication2 delta_1h_pp", round(pct(k01, n01) - pct(k16, n16), 2),
      r["delta_1h_pp"])
check("replication2 delta Newcombe CI", newcombe(k01, n01, k16, n16),
      r["delta_1h_newcombe95_ci_pp"])

# Pooled Δ1h: Snapshot 1 + replication 1 counts recomputed from their
# stored pools; replication 2 from the raw recount above.
def kn_from_pools(path, cid):
    d = json.load(open(path))
    if d["pools"] and "cohort_id" in d["pools"][0]:
        rows = [p for p in d["pools"] if p["cohort_id"] == cid]
    else:
        rows, i = [], 0
        for c in d["cohorts"]:
            if c["id"] == cid:
                rows = d["pools"][i:i + c["n"]]
            i += c["n"]
    return (sum(alive(p["reserve_in_usd"], p["volume_h24_usd"],
                      p["tx_count_h24"]) for p in rows), len(rows))


pooled = {}
for cid in ("0-1h", "1-6h"):
    parts = [kn_from_pools(os.path.join(REPO, "data/latest.json"), cid),
             kn_from_pools(os.path.join(
                 REPO, "data/replication-20261211T182212Z.json"), cid),
             recount_kn[cid]]
    pooled[cid] = (sum(k for k, _ in parts), sum(n for _, n in parts), parts)
    stored = r["pooled_delta_1h"][
        "cohort_0_1h" if cid == "0-1h" else "cohort_1_6h"]
    check(f"pooled {cid} (k,n,per-snapshot)",
          (pooled[cid][0], pooled[cid][1], [list(x) for x in parts]),
          (stored["k"], stored["n"], stored["per_snapshot_kn"]))
    check(f"pooled {cid} pct/wilson",
          (pct(pooled[cid][0], pooled[cid][1]),
           wilson(pooled[cid][0], pooled[cid][1])),
          (stored["pct"], stored["wilson95_pct"]))
pk01, pn01, _ = pooled["0-1h"]
pk16, pn16, _ = pooled["1-6h"]
check("pooled delta_1h_pp",
      round(pct(pk01, pn01) - pct(pk16, pn16), 2),
      r["pooled_delta_1h"]["delta_1h_pp"])
check("pooled Newcombe CI", newcombe(pk01, pn01, pk16, pn16),
      r["pooled_delta_1h"]["newcombe95_ci_pp"])
check("pooled CI excludes 20pp bar",
      r["pooled_delta_1h"]["newcombe95_ci_pp"][1] < 20,
      r["pooled_delta_1h"]["ci_excludes_20pp_cliff_bar"])

# Manifest consistency.
man = json.load(open(os.path.join(REPO, "data/panels-manifest.json")))
check("manifest liveness", man["liveness"], "static_snapshots_not_live")
ids = [p["id"] for p in man["panels"]]
print("manifest panels:", ids)
for p in man["panels"]:
    if p["status"] == "collected":
        path = os.path.join(REPO, p["file"])
        check(f"manifest {p['id']} file exists", os.path.exists(path), True)
        check(f"manifest {p['id']} sha256",
              hashlib.sha256(open(path, "rb").read()).hexdigest(),
              p["file_sha256"])
        d = json.load(open(path))
        check(f"manifest {p['id']} generated_at_utc",
              p["generated_at_utc"], d["generated_at"])
    else:
        check(f"manifest {p['id']} pending has no stamp/file",
              (p["generated_at_utc"], p["file"]), (None, None))

sha = hashlib.sha256(
    open(os.path.join(REPO, "data/latest.json"), "rb").read()).hexdigest()
check("latest.json sha256 (frozen Snapshot 1)", sha,
      "59aeac036e94132c3e6fd04d462d466aa358501469aa9d17371905cbca5dcf87")
print("RESULT:", "ALL OK" if not fails else f"{len(fails)} FAILURES {fails}")
sys.exit(1 if fails else 0)
