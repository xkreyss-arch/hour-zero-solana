#!/usr/bin/env python3
"""Independent recount for newborn +24h/+72h horizons (0 API calls).

For every collected requery file (newborn/newborn2 x 24h/72h), recounts
Active-Alive from per-pool numeric fields only (stored flags ignored,
then cross-checked), paired vs enrolment overall and by enrolment dex,
and compares against data/newborn-venue-split.json paired_<horizon>
blocks and pooled blocks. Also checks site/data mirrors are
byte-identical and data/latest.json is still the frozen snapshot.
Prints RESULT: ALL OK or RESULT: FAIL with each mismatch.
"""
import glob
import hashlib
import json
import os
import sys

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def load(path):
    with open(os.path.join(REPO, path)) as f:
        return json.load(f)


def active(r):
    return (r.get("found") is not False
            and (r.get("reserve_in_usd") or 0) >= 1000
            and (r.get("volume_h24_usd") or 0) >= 10
            and (r.get("tx_count_h24") or 0) >= 2)


fails = []


def check(label, got, want):
    if got != want:
        fails.append(f"{label}: got {got!r} want {want!r}")


def recount(enrol, rq, pred=lambda dex: True):
    by = {r["address"]: r for r in enrol["pools"]}
    rows = [r for r in rq["pools"] if pred(by[r["address"]].get("dex"))]
    k0 = sum(1 for r in rows if active(by[r["address"]]))
    k1 = sum(1 for r in rows if active(r))
    lost = sum(1 for r in rows
               if active(by[r["address"]]) and not active(r))
    became = sum(1 for r in rows
                 if not active(by[r["address"]]) and active(r))
    return len(rows), k0, k1, lost, became


def check_block(label, block, enrol, rq):
    for key, pred in (("all", lambda d: True),
                      ("pump_fun", lambda d: d == "pump-fun"),
                      ("non_pump", lambda d: d != "pump-fun"),
                      ("pumpswap", lambda d: d == "pumpswap"),
                      ("non_pump_ex_pumpswap",
                       lambda d: d not in ("pump-fun", "pumpswap"))):
        n, k0, k1, lost, became = recount(enrol, rq, pred)
        b = block[key]
        check(f"{label} {key} n", b["n"], n)
        check(f"{label} {key} enrol", b["n_active_enrolment"], k0)
        check(f"{label} {key} requery", b["n_active_requery"], k1)
        check(f"{label} {key} delta_pp", b["delta_pp"],
              round(100.0 * (k1 - k0) / n, 2) if n else None)
        check(f"{label} {key} lost",
              b["transitions"]["active_to_inactive"], lost)
        check(f"{label} {key} became",
              b["transitions"]["inactive_to_active"], became)


def main():
    sha = hashlib.sha256(
        open(os.path.join(REPO, "data/latest.json"), "rb").read()).hexdigest()
    check("latest.json frozen sha prefix", sha[:8], "59aeac03")
    vs = load("data/newborn-venue-split.json")
    found_any = False
    pooled_rows = {}
    for wi, prefix in enumerate(("newborn", "newborn2")):
        enrol_files = sorted(glob.glob(
            os.path.join(REPO, f"data/{prefix}-enrol-*.json")))
        enrol = load(os.path.relpath(enrol_files[-1], REPO))
        w = vs["windows"][wi]
        check(f"{prefix} enrolment file", w["enrolment_file"],
              os.path.relpath(enrol_files[-1], REPO))
        for horizon in ("24h", "72h"):
            rq_files = sorted(glob.glob(os.path.join(
                REPO, f"data/{prefix}-requery-{horizon}-*.json")))
            block = w.get(f"paired_{horizon}")
            if not rq_files:
                check(f"{prefix} {horizon} pending block", block, None)
                continue
            found_any = True
            rq_rel = os.path.relpath(rq_files[-1], REPO)
            rq = load(rq_rel)
            check(f"{prefix} {horizon} file",
                  w.get(f"requery_{horizon}_file"), rq_rel)
            check(f"{prefix} {horizon} n pools", len(rq["pools"]),
                  len(enrol["pools"]))
            check(f"{prefix} {horizon} addresses match enrolment",
                  sorted(r["address"] for r in rq["pools"]),
                  sorted(r["address"] for r in enrol["pools"]))
            mism = sum(1 for r in rq["pools"]
                       if active(r) != r["active_alive"])
            check(f"{prefix} {horizon} stored-flag mismatches",
                  block["stored_flag_mismatches_vs_recomputed"],
                  mism + sum(1 for r in enrol["pools"]
                             if active(r) != r["active_alive"]))
            check_block(f"{prefix} {horizon}", block, enrol, rq)
            pooled_rows.setdefault(horizon, []).append((enrol, rq))
            # site mirror byte-identical
            for rel in (rq_rel, "data/newborn-venue-split.json",
                        "data/panels-manifest.json"):
                a = open(os.path.join(REPO, rel), "rb").read()
                mirror = os.path.join(REPO, "site", rel)
                if not os.path.exists(mirror):
                    fails.append(f"mirror missing site/{rel}")
                elif open(mirror, "rb").read() != a:
                    fails.append(f"mirror differs site/{rel}")
    for horizon, pairs in pooled_rows.items():
        block = vs.get(f"pooled_two_window_paired_{horizon}")
        if len(pairs) < 2:
            check(f"pooled {horizon} absent until both windows",
                  block, None)
            continue
        # pooled recount = sum of per-window recounts
        for key, pred in (("all", lambda d: True),
                          ("pump_fun", lambda d: d == "pump-fun"),
                          ("non_pump", lambda d: d != "pump-fun"),
                          ("pumpswap", lambda d: d == "pumpswap")):
            tot = [sum(x) for x in zip(
                *(recount(e, r, pred) for e, r in pairs))]
            b = block[key]
            check(f"pooled {horizon} {key} n", b["n"], tot[0])
            check(f"pooled {horizon} {key} enrol",
                  b["n_active_enrolment"], tot[1])
            check(f"pooled {horizon} {key} requery",
                  b["n_active_requery"], tot[2])
    if not found_any:
        print("no +24h/+72h requery files collected yet")
    if fails:
        print("RESULT: FAIL")
        for f in fails:
            print(" -", f)
        return 1
    print("RESULT: ALL OK")
    return 0


if __name__ == "__main__":
    sys.exit(main())
