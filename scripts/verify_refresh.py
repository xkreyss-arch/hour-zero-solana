#!/usr/bin/env python3
"""Independent recount of the newest refresh snapshot (0 API calls).

Recomputes every published refresh figure from per-pool rows (stored
flags ignored) and cross-checks the raw pages: cohort n/k/pct/Wilson,
median ages, by-dex counts, Δ1h + Newcombe CI, pooled Δ1h across all
same-method snapshots (prior three + every refresh archive) (prior counts recounted from their per-pool rows),
snapshot-level t-interval, address overlap, pointer byte-identity,
manifest entry, CSV row count, and data/latest.json frozen sha.

Usage: python3 scripts/verify_refresh.py  -> RESULT: ALL OK / FAIL
"""
import csv
import glob
import hashlib
import json
import math
import os
import statistics
import sys
from datetime import datetime

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FAIL = []


def check(name, cond, detail=""):
    print(("OK  " if cond else "FAIL") + " " + name
          + ((" " + str(detail)) if detail else ""))
    if not cond:
        FAIL.append(name)


def load(rel):
    with open(os.path.join(REPO, rel)) as f:
        return json.load(f)


def sha256(path):
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def active(p):
    r, v, t = p.get("reserve_in_usd"), p.get("volume_h24_usd"), p.get("tx_count_h24")
    return None not in (r, v, t) and r >= 1000 and v >= 10 and t >= 2


def wilson(k, n, z=1.96):
    if n < 30:
        return None
    p = k / n
    d = 1 + z * z / n
    c = (p + z * z / (2 * n)) / d
    half = z * math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / d
    return [round(100 * max(0.0, c - half), 2),
            round(100 * min(1.0, c + half), 2)]


def main():
    archives = sorted(glob.glob(os.path.join(REPO, "data", "refresh-*.json")))
    archives = [a for a in archives if "refresh-latest" not in a]
    check("refresh archive exists", bool(archives))
    if not archives:
        print("RESULT: FAIL")
        return 1
    archive = archives[-1]
    rel = os.path.relpath(archive, REPO)
    panel = load(rel)
    print("verifying", rel, "generated_at", panel["generated_at"])

    check("latest.json frozen sha",
          sha256(os.path.join(REPO, "data/latest.json"))
          == "59aeac036e94132c3e6fd04d462d466aa358501469aa9d17371905cbca5dcf87")
    pointer = os.path.join(REPO, "site/data/refresh-latest.json")
    check("pointer byte-identical to archive",
          os.path.exists(pointer) and sha256(pointer) == sha256(archive))

    raw_rel = "data/raw/" + os.path.basename(archive)
    raw = load(raw_rel)
    raw_addrs = set()
    for page in raw["pages"]:
        for item in ((page.get("response") or {}).get("data") or []):
            addr = (item.get("attributes") or {}).get("address")
            if addr:
                raw_addrs.add(addr)
    rows = panel["pools"]
    check("every kept pool present in raw pages",
          all(r["address"] in raw_addrs for r in rows),
          "%d rows, %d raw addresses" % (len(rows), len(raw_addrs)))
    check("no duplicate addresses within cohort",
          len({(r["cohort_id"], r["address"]) for r in rows}) == len(rows))

    start = datetime.fromisoformat(
        panel["generated_at"].replace("Z", "+00:00"))
    for c in panel["cohorts"]:
        crows = [r for r in rows if r["cohort_id"] == c["id"]]
        k = sum(1 for r in crows if active(r))
        check("%s n/k recount" % c["id"],
              len(crows) == c["n"] and k == c["n_active_alive"],
              "%d/%d" % (k, len(crows)))
        pct = None if len(crows) < 30 else round(100.0 * k / len(crows), 2)
        check("%s pct+wilson recount" % c["id"],
              pct == c["pct_active_alive"]
              and wilson(k, len(crows)) == c["wilson95_pct_active_alive"])
        ages = sorted((start - datetime.fromisoformat(
            r["pool_created_at"].replace("Z", "+00:00"))
            ).total_seconds() / 3600.0 for r in crows)
        median_ok = (c["median_age_hours"] is None if not ages else
                     c["median_age_hours"] is not None
                     and abs(statistics.median(ages)
                             - c["median_age_hours"]) < 0.01)
        check("%s ages inside window + median" % c["id"],
              all(c["age_hours_min"] <= a < c["age_hours_max"] for a in ages)
              and median_ok,
              "median %s" % ("None (empty cohort)" if not ages
                             else "%.3fh" % statistics.median(ages)))
        dex = {}
        for r in crows:
            d = r["dex"] or "unknown"
            dex.setdefault(d, [0, 0])
            dex[d][0] += 1
            dex[d][1] += 1 if active(r) else 0
        stored = {v["dex"]: [v["n"], v["n_active_alive"]]
                  for v in c["by_dex"]}
        check("%s by-dex recount" % c["id"], dex == stored)

    c01 = next(c for c in panel["cohorts"] if c["id"] == "0-1h")
    c16 = next(c for c in panel["cohorts"] if c["id"] == "1-6h")
    delta = round(c01["pct_active_alive"] - c16["pct_active_alive"], 2)
    check("delta_1h recount", delta == panel["delta_1h_pp"], delta)

    pooled = panel["pooled_delta_1h"]
    expected_files = (["data/latest.json",
                       "data/replication-20261211T182212Z.json",
                       "data/replication2-20261212T054112Z.json"]
                      + sorted(os.path.relpath(p, REPO) for p in
                               glob.glob(os.path.join(REPO, "data",
                                                      "refresh-*.json"))
                               if "refresh-latest" not in p
                               and os.path.relpath(p, REPO) <= rel))
    check("pooled includes every snapshot up to this refresh",
          [s["file"] for s in pooled["per_snapshot"]] == expected_files,
          [s["file"] for s in pooled["per_snapshot"]])
    deltas = []
    for snap in pooled["per_snapshot"]:
        if snap["file"] == rel:
            k1, n1 = c01["n_active_alive"], c01["n"]
            k2, n2 = c16["n_active_alive"], c16["n"]
        else:
            prior = load(snap["file"])
            def kn(cid):
                if prior["pools"] and "cohort_id" in prior["pools"][0]:
                    pr = [p for p in prior["pools"]
                          if p.get("cohort_id") == cid]
                else:  # Snapshot 1: cohort-block stored order
                    pr, i = [], 0
                    for c in prior["cohorts"]:
                        if c["id"] == cid:
                            pr = prior["pools"][i:i + c["n"]]
                        i += c["n"]
                return sum(1 for p in pr if active(p)), len(pr)
            k1, n1 = kn("0-1h")
            k2, n2 = kn("1-6h")
        check("pooled source %s kn recount" % snap["file"],
              [k1, n1] == snap["cohort_0_1h_kn"]
              and [k2, n2] == snap["cohort_1_6h_kn"],
              "%d/%d vs %d/%d" % (k1, n1, k2, n2))
        deltas.append(round(100.0 * k1 / n1 - 100.0 * k2 / n2, 2))
    pk1 = sum(s["cohort_0_1h_kn"][0] for s in pooled["per_snapshot"])
    pn1 = sum(s["cohort_0_1h_kn"][1] for s in pooled["per_snapshot"])
    pk2 = sum(s["cohort_1_6h_kn"][0] for s in pooled["per_snapshot"])
    pn2 = sum(s["cohort_1_6h_kn"][1] for s in pooled["per_snapshot"])
    check("pooled delta recount",
          round(100.0 * pk1 / pn1 - 100.0 * pk2 / pn2, 2)
          == pooled["delta_1h_pp"],
          "%d/%d vs %d/%d" % (pk1, pn1, pk2, pn2))
    mean_d = statistics.mean(deltas)
    tcrit = {1: 12.706, 2: 4.303, 3: 3.182, 4: 2.776, 5: 2.571, 6: 2.447}
    half = (tcrit.get(len(deltas) - 1, 1.96)
            * statistics.stdev(deltas) / math.sqrt(len(deltas)))
    check("snapshot-level t-interval recount",
          [round(mean_d - half, 2), round(mean_d + half, 2)]
          == pooled["snapshot_level_t_interval_pp"],
          "deltas=%s" % deltas)

    refresh_addrs = {r["address"] for r in rows}
    for prior_rel, stored_overlap in \
            pooled["address_overlap_with_prior_snapshots"].items():
        prior = load(prior_rel)
        overlap = len(refresh_addrs
                      & {p["address"] for p in prior["pools"]})
        check("overlap vs %s" % prior_rel, overlap == stored_overlap, overlap)

    manifest = load("data/panels-manifest.json")
    entry = [p for p in manifest["panels"] if p["id"] == "refresh-latest"]
    check("manifest refresh-latest entry matches archive",
          len(entry) == 1 and entry[0]["file"] == rel
          and entry[0]["generated_at_utc"] == panel["generated_at"]
          and entry[0]["n"] == len(rows)
          and entry[0].get("file_sha256") == sha256(archive))

    csv_path = os.path.join(REPO, "site/data/pools-refresh-latest.csv")
    if os.path.exists(csv_path):
        with open(csv_path, newline="") as f:
            csv_rows = list(csv.DictReader(f))
        check("CSV rows = panel rows, active recount",
              len(csv_rows) == len(rows)
              and sum(1 for r in csv_rows
                      if r["active_alive_recomputed"] == "True")
              == sum(1 for r in rows if active(r)),
              "%d csv rows" % len(csv_rows))
    else:
        check("CSV exists", False, csv_path)

    print("RESULT:", "ALL OK" if not FAIL else "FAIL %s" % FAIL)
    return 0 if not FAIL else 1


if __name__ == "__main__":
    sys.exit(main())
