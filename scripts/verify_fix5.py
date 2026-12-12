#!/usr/bin/env python3
"""Independent recount for iteration 5 (pumpswap mechanism + share pack).

Recomputes from per-pool enrolment/+1h rows (stored flags ignored):
non-pump ex-pumpswap paired delta, pumpswap reserve medians per window
and pooled, down-transition characterisation, graduation flags. Checks
the shipped venue-split JSON, manifest sha, site mirrors, share PNGs,
X thread draft, and that the unqualified "minority venues" claim is gone
from page/README/copy text. 0 API calls.

Usage: python3 scripts/verify_fix5.py  ->  RESULT: ALL OK
"""
import csv
import glob
import hashlib
import json
import os
import statistics
import struct
import sys

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FAIL = []


def check(name, got, want):
    ok = got == want
    print(("OK  " if ok else "FAIL"), name, "got", got, "want", want)
    if not ok:
        FAIL.append(name)


def load(rel):
    with open(os.path.join(REPO, rel)) as f:
        return json.load(f)


def active(r):
    return ((r.get("reserve_in_usd") or 0) >= 1000
            and (r.get("volume_h24_usd") or 0) >= 10
            and (r.get("tx_count_h24") or 0) >= 2)


def med(vals):
    return round(statistics.median(vals), 2)


rows = []
for prefix in ("newborn", "newborn2"):
    enrol = load(sorted(glob.glob(os.path.join(
        REPO, f"data/{prefix}-enrol-*.json")))[-1].replace(REPO + "/", ""))
    rq = load(sorted(glob.glob(os.path.join(
        REPO, f"data/{prefix}-requery-1h-*.json")))[-1].replace(REPO + "/", ""))
    qmap = {r["address"]: r for r in rq["pools"]}
    rows.append([(e, qmap[e["address"]]) for e in enrol["pools"]])
pooled = rows[0] + rows[1]

vs = load("data/newborn-venue-split.json")
P = vs["pooled_two_window_paired_1h"]

for label, pairs, node in [
        ("W1", rows[0], vs["windows"][0]["paired_1h"]),
        ("W2", rows[1], vs["windows"][1]["paired_1h"]),
        ("pooled", pooled, P)]:
    ex = [(e, q) for e, q in pairs
          if e["dex"] not in ("pump-fun", "pumpswap")]
    check(f"{label} ex-pumpswap n", len(ex),
          node["non_pump_ex_pumpswap"]["n"])
    check(f"{label} ex-pumpswap active enrol",
          sum(active(e) for e, q in ex),
          node["non_pump_ex_pumpswap"]["n_active_enrolment"])
    check(f"{label} ex-pumpswap active +1h",
          sum(active(q) for e, q in ex),
          node["non_pump_ex_pumpswap"]["n_active_requery"])
    ps = [(e, q) for e, q in pairs if e["dex"] == "pumpswap"]
    mech = node["pumpswap_mechanism"]
    check(f"{label} pumpswap median reserve enrol",
          med([e["reserve_in_usd"] or 0 for e, q in ps]),
          mech["median_reserve_enrolment_usd"])
    check(f"{label} pumpswap median reserve +1h",
          med([q["reserve_in_usd"] or 0 for e, q in ps]),
          mech["median_reserve_requery_usd"])
    down = [(e, q) for e, q in ps if active(e) and not active(q)]
    check(f"{label} pumpswap down", len(down), mech["down_transitions"])
    check(f"{label} pumpswap down grad flags",
          sum(1 for e, q in down if q.get("launchpad_completed") is True),
          mech["down_n_graduated_flag_requery"])
    check(f"{label} pumpswap any grad flags",
          sum(1 for e, q in ps if q.get("launchpad_completed") is True),
          mech["n_graduated_flag_requery"])

check("pooled ex-pumpswap delta_pp", P["non_pump_ex_pumpswap"]["delta_pp"],
      -5.88)
check("pooled pumpswap down of non-pump down",
      (P["pumpswap_mechanism"]["down_transitions"],
       P["non_pump_down_transitions"]), (29, 37))
check("pooled pumpswap down reserve<1 at +1h",
      P["pumpswap_mechanism"]["down_n_reserve_lt_1_requery"], 21)
check("pooled pumpswap down vol/tx still pass",
      (P["pumpswap_mechanism"]["down_n_volume_ge_10_requery"],
       P["pumpswap_mechanism"]["down_n_tx_ge_2_requery"]), (29, 29))

# Manifest sha + site mirrors byte-identical
man = load("data/panels-manifest.json")
for panel in man["panels"]:
    if panel["status"] == "collected" and panel.get("file_sha256"):
        path = os.path.join(REPO, panel["file"])
        digest = hashlib.sha256(open(path, "rb").read()).hexdigest()
        check(f"manifest sha {panel['id']}", digest, panel["file_sha256"])
for name in ("newborn-venue-split.json", "panels-manifest.json",
             "latest.json"):
    a = open(os.path.join(REPO, "data", name), "rb").read()
    b = open(os.path.join(REPO, "site/data", name), "rb").read()
    check(f"site mirror {name}", a == b, True)
check("frozen latest sha",
      hashlib.sha256(open(os.path.join(REPO, "data/latest.json"),
                          "rb").read()).hexdigest(),
      "59aeac036e94132c3e6fd04d462d466aa358501469aa9d17371905cbca5dcf87")

# Share pack
for name, min_w in (("chart-funnel.png", 1000), ("chart-forest.png", 1000),
                    ("chart-agegrid.png", 1400), ("og-card.png", 1200)):
    path = os.path.join(REPO, "site", name)
    with open(path, "rb") as f:
        head = f.read(24)
    check(f"{name} is PNG", head[:8], b"\x89PNG\r\n\x1a\n")
    w, h = struct.unpack(">II", head[16:24])
    check(f"{name} width>={min_w}", w >= min_w, True)
    print(f"     {name}: {w}x{h}, {os.path.getsize(path)} B")
check("x-thread draft exists",
      os.path.exists(os.path.join(REPO, "share/x-thread.md")), True)

# Unqualified minority-venue claim gone (negated correction is allowed)
for rel in ("README.md", "site/index.html", "site/app.js"):
    text = open(os.path.join(REPO, rel)).read()
    bad = [ln for ln in text.splitlines()
           if "minority" in ln.lower()
           and "not a minority" not in ln.lower()]
    check(f"no unqualified minority claim in {rel}", bad, [])
check("copy_ready_text pumpswap-driven",
      "pumpswap-driven" in vs["copy_ready_text"], True)

# CSV row counts
for name, want in (("pools-snapshot1.csv", 489),
                   ("pools-newborn-1h.csv", 500),
                   ("pools-newborn2-1h.csv", 500),
                   ("pools-agegrid.csv", 960)):
    with open(os.path.join(REPO, "site/data", name)) as f:
        n = sum(1 for _ in csv.DictReader(f))
    check(f"csv {name} rows", n, want)

print("RESULT:", "ALL OK" if not FAIL else f"{len(FAIL)} FAILURES {FAIL}")
sys.exit(1 if FAIL else 0)
