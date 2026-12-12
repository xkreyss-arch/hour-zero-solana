#!/usr/bin/env python3
"""Independent recount for iteration 4 (second newborn window + venue split).

Recomputes from RAW responses with its own arithmetic; imports nothing
from the collectors. 0 API calls. Exits non-zero on any mismatch.

Usage: python3 scripts/verify_fix4.py
"""
import glob
import hashlib
import json
import math
import os
import statistics
import sys
from datetime import datetime

if "--help" in sys.argv or "-h" in sys.argv:
    print(__doc__)
    sys.exit(0)

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
fails = []


def check(label, got, want):
    ok = got == want
    print(f"{'OK ' if ok else 'FAIL'} {label}: recount={got} stored={want}")
    if not ok:
        fails.append(label)


def load(rel):
    with open(os.path.join(REPO, rel)) as f:
        return json.load(f)


def latest(pattern):
    files = sorted(glob.glob(os.path.join(REPO, "data", pattern)))
    return os.path.relpath(files[-1], REPO) if files else None


def wilson(k, n):
    if not n or n < 30:
        return None
    p, z = k / n, 1.96
    d = 1 + z * z / n
    c = (p + z * z / (2 * n)) / d
    h = z * math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / d
    return [round(100 * max(0.0, c - h), 2), round(100 * min(1.0, c + h), 2)]


def fnum(v):
    try:
        return float(v) if v is not None else None
    except (TypeError, ValueError):
        return None


def active_from_attrs(attrs):
    tx = ((attrs.get("transactions") or {}).get("h24") or {})
    buys, sells = fnum(tx.get("buys")), fnum(tx.get("sells"))
    txc = int(buys + sells) if buys is not None and sells is not None else None
    r = fnum(attrs.get("reserve_in_usd"))
    v = fnum((attrs.get("volume_usd") or {}).get("h24"))
    if r is None or v is None or txc is None:
        return False
    return r >= 1000 and v >= 10 and txc >= 2


def active_row(r):
    if (r.get("reserve_in_usd") is None or r.get("volume_h24_usd") is None
            or r.get("tx_count_h24") is None):
        return False
    return (r["reserve_in_usd"] >= 1000 and r["volume_h24_usd"] >= 10
            and r["tx_count_h24"] >= 2)


def paired(pairs):
    n = len(pairs)
    k0 = sum(1 for a, _ in pairs if a)
    k1 = sum(1 for _, a in pairs if a)
    b = sum(1 for a, c in pairs if a and not c)
    c = sum(1 for a, c_ in pairs if not a and c_)
    delta = round(100.0 * (k1 - k0) / n, 2)
    se = 100.0 * math.sqrt(max(b + c - (b - c) ** 2 / n, 0.0)) / n
    return {"n": n, "k0": k0, "k1": k1, "b": b, "c": c, "delta_pp": delta,
            "ci": [round(delta - 1.96 * se, 2), round(delta + 1.96 * se, 2)]}


def check_paired(label, pairs, stored):
    got = paired(pairs)
    check(f"{label} n/k0/k1", (got["n"], got["k0"], got["k1"]),
          (stored["n"], stored["n_active_enrolment"],
           stored["n_active_requery"]))
    check(f"{label} discordant b/c", (got["b"], got["c"]),
          (stored["transitions"]["active_to_inactive"],
           stored["transitions"]["inactive_to_active"]))
    check(f"{label} delta_pp", got["delta_pp"], stored["delta_pp"])
    check(f"{label} paired CI", got["ci"], stored["paired_wald95_ci_pp"])


# --- window 2 enrolment from raw pages -----------------------------------
enrol_file = latest("newborn2-enrol-*.json")
enrol = load(enrol_file)
raw_enrol = load("data/raw/" + os.path.basename(enrol_file))
t0 = datetime.fromisoformat(enrol["fetch_started_at"].replace("Z", "+00:00"))
by_addr = {}
for page in raw_enrol["pages"]:
    for item in (page["response"] or {}).get("data") or []:
        attrs = item.get("attributes") or {}
        created = attrs.get("pool_created_at")
        if not attrs.get("address") or not created:
            continue
        if datetime.fromisoformat(created.replace("Z", "+00:00")) > t0:
            continue
        by_addr[attrs["address"]] = item  # keep-last
youngest = sorted(by_addr.values(),
                  key=lambda i: i["attributes"]["pool_created_at"],
                  reverse=True)[:500]
check("newborn2 enrol addresses = youngest500(raw) set-equal",
      {i["attributes"]["address"] for i in youngest}
      == {r["address"] for r in enrol["pools"]}, True)
k = sum(1 for i in youngest if active_from_attrs(i["attributes"]))
s = enrol["summary_enrolment"]
check("newborn2 enrol n_active", k, s["n_active_alive"])
check("newborn2 enrol pct", round(100 * k / 500, 2), s["pct_active_alive"])
check("newborn2 enrol wilson", wilson(k, 500), s["wilson95_pct_active_alive"])
ages = sorted(r["age_minutes_at_t0"] for r in enrol["pools"])
check("newborn2 enrol median age", round(statistics.median(ages), 4),
      enrol["age_minutes_at_t0"]["median"])
check("newborn2 enrol by_dex total", sum(enrol["by_dex"].values()), 500)

# overlap window1/window2
w1_enrol = load(latest("newborn-enrol-*.json"))
overlap = len({r["address"] for r in w1_enrol["pools"]}
              & {r["address"] for r in enrol["pools"]})
check("window overlap addresses", overlap, 0)

# --- venue split file ------------------------------------------------------
vs = load("data/newborn-venue-split.json")
check("venue-split overlap", vs["address_overlap_between_windows"], overlap)
windows_rows = []
for w in vs["windows"]:
    e = load(w["enrolment_file"])
    rq = load(w["requery_1h_file"]) if w["requery_1h_file"] else None
    if not rq:
        print(f".... {w['prefix']} +1h pending; paired checks skipped")
        windows_rows.append(None)
        continue
    # +1h active from raw responses, enrolment active from enrol rows
    raw_rq = load("data/raw/" + os.path.basename(w["requery_1h_file"]))
    raw_active = {}
    for entry in raw_rq["entries"]:
        data = (entry["response"] or {}).get("data") or {}
        raw_active[entry["address"]] = bool(
            entry["http_status"] == 200 and data.get("attributes")
            and active_from_attrs(data["attributes"]))
    rows = [{"dex": r.get("dex") or "unknown", "a0": active_row(r),
             "a1": raw_active[r["address"]]} for r in e["pools"]]
    windows_rows.append(rows)
    q = w["paired_1h"]
    check_paired(f"{w['prefix']} all", [(r["a0"], r["a1"]) for r in rows],
                 q["all"])
    check_paired(f"{w['prefix']} pump-fun",
                 [(r["a0"], r["a1"]) for r in rows if r["dex"] == "pump-fun"],
                 q["pump_fun"])
    check_paired(f"{w['prefix']} non-pump",
                 [(r["a0"], r["a1"]) for r in rows if r["dex"] != "pump-fun"],
                 q["non_pump"])
    check_paired(f"{w['prefix']} pumpswap",
                 [(r["a0"], r["a1"]) for r in rows if r["dex"] == "pumpswap"],
                 q["pumpswap"])
    check(f"{w['prefix']} stored-flag mismatches",
          q["stored_flag_mismatches_vs_recomputed"], 0)

if vs.get("pooled_two_window_paired_1h") and all(windows_rows):
    rows = windows_rows[0] + windows_rows[1]
    pooled = vs["pooled_two_window_paired_1h"]
    check_paired("pooled all", [(r["a0"], r["a1"]) for r in rows],
                 pooled["all"])
    check_paired("pooled pump-fun",
                 [(r["a0"], r["a1"]) for r in rows if r["dex"] == "pump-fun"],
                 pooled["pump_fun"])
    check_paired("pooled non-pump",
                 [(r["a0"], r["a1"]) for r in rows if r["dex"] != "pump-fun"],
                 pooled["non_pump"])

# --- manifest + frozen snapshot -------------------------------------------
man = load("data/panels-manifest.json")
check("manifest liveness", man["liveness"], "static_snapshots_not_live")
ids = [p["id"] for p in man["panels"]]
for want in ("newborn2-enrol", "newborn-venue-split"):
    check(f"manifest has {want}", want in ids, True)
for p in man["panels"]:
    if p["status"] == "pending":
        check(f"manifest {p['id']} pending null stamps",
              (p["generated_at_utc"], p["file"]), (None, None))
    elif p["file"]:
        digest = hashlib.sha256(
            open(os.path.join(REPO, p["file"]), "rb").read()).hexdigest()
        check(f"manifest {p['id']} file sha", digest, p.get("file_sha256"))
sha = hashlib.sha256(open(os.path.join(REPO, "data/latest.json"), "rb")
                     .read()).hexdigest()
check("latest.json sha256 (frozen)", sha,
      "59aeac036e94132c3e6fd04d462d466aa358501469aa9d17371905cbca5dcf87")

print()
if fails:
    print(f"RESULT: {len(fails)} FAILURES: {fails}")
    sys.exit(1)
print("RESULT: ALL OK")
