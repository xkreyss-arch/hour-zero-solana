#!/usr/bin/env python3
"""Independent recount of data/methodology-robustness.json (0 API calls).

Recomputes, from per-pool rows only and without importing the
generator: all 80 threshold-grid entries (newborn paired deltas by
venue stratum + 65h alive counts), the three venue DiDs, fragility
flips, Holm-adjusted McNemar p-values, cluster counts, input hashes,
the frozen Snapshot 1 sha, and the site mirror's byte identity.
Simulation results are re-run with a DIFFERENT seed (20,000 draws):
the non-pump permutation must again find ~0 exceedances and the
bootstrap CI endpoints must land within 1.5pp of the stored ones —
Monte Carlo agreement, not seed-matching. Finally asserts the key
figures appear, qualified, in site/index.html and README.md so copy
cannot drift from the JSON.

Usage: python3 scripts/verify_methodology.py -> RESULT: ALL OK
"""
import collections
import hashlib
import json
import math
import os
import random
import sys

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FAIL = []


def check(name, ok, detail=""):
    print(("OK  " if ok else "FAIL"), name, detail)
    if not ok:
        FAIL.append(name)


def load(rel):
    with open(os.path.join(REPO, rel)) as f:
        return json.load(f)


def sha256(rel):
    h = hashlib.sha256()
    with open(os.path.join(REPO, rel), "rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def alive(r, v, t, r_min, v_min, t_min):
    return (r is not None and v is not None and t is not None
            and r >= r_min and v >= v_min and t >= t_min)


# --- load raw rows independently -------------------------------------
rows = []
for window, enrol_rel, rq_rel in [
        ("window1", "data/newborn-enrol-20261212T062941Z.json",
         "data/newborn-requery-1h-20261212T072943Z.json"),
        ("window2", "data/newborn2-enrol-20261212T083600Z.json",
         "data/newborn2-requery-1h-20261212T093608Z.json")]:
    enrol = {r["address"]: r for r in load(enrol_rel)["pools"]}
    for r in load(rq_rel)["pools"]:
        e = enrol[r["address"]]
        rows.append((window, e["dex"], e["base_token_id"],
                     e["reserve_in_usd"], e["volume_h24_usd"],
                     e["tx_count_h24"], r["reserve_in_usd"],
                     r["volume_h24_usd"], r["tx_count_h24"]))
check("newborn rows = 1000", len(rows) == 1000, str(len(rows)))
followup = load("data/followup-20261211T181545Z.json")["pools"]
check("followup rows = 489", len(followup) == 489, str(len(followup)))

doc = load("data/methodology-robustness.json")
check("mirror byte-identical",
      sha256("data/methodology-robustness.json")
      == sha256("site/data/methodology-robustness.json"))
check("Snapshot 1 frozen sha",
      sha256("data/latest.json")
      == "59aeac036e94132c3e6fd04d462d466aa358501469aa9d17371905cbca5dcf87")
for rel, stored in doc["inputs"].items():
    check(f"input hash {rel}", sha256(rel) == stored)
check("post-hoc disclosure present",
      "after" in doc["post_hoc_disclosure"]
      and "not a" in doc["post_hoc_disclosure"])

GROUPS = {
    "all": lambda dex: True,
    "pump_fun": lambda dex: dex == "pump-fun",
    "non_pump": lambda dex: dex != "pump-fun",
    "pumpswap": lambda dex: dex == "pumpswap",
    "non_pump_ex_pumpswap": lambda dex: dex not in ("pump-fun", "pumpswap"),
}

# --- threshold grid: every entry recounts ----------------------------
grid = doc["threshold_grid"]
check("grid has 80 definitions", len(grid) == 80, str(len(grid)))
bad = 0
for entry in grid:
    r_min, v_min, t_min = (entry["reserve_min_usd"],
                           entry["volume_min_usd"], entry["tx_min"])
    for name, pred in GROUPS.items():
        sub = [r for r in rows if pred(r[1])]
        k0 = sum(alive(r[3], r[4], r[5], r_min, v_min, t_min) for r in sub)
        k1 = sum(alive(r[6], r[7], r[8], r_min, v_min, t_min) for r in sub)
        got = entry["newborn_paired_1h"][name]
        if (got["n"], got["k_enrolment"], got["k_requery_1h"]) != \
                (len(sub), k0, k1) or got["delta_pp"] != \
                round(100.0 * (k1 - k0) / len(sub), 2):
            bad += 1
    k65 = sum(alive(p["reserve_in_usd"], p["volume_h24_usd"],
                    p["tx_count_h24"], r_min, v_min, t_min)
              for p in followup)
    if entry["followup_65h_alive"] != {"n": 489, "k": k65}:
        bad += 1
check("all 80 grid entries recount exactly", bad == 0, f"bad={bad}")

s = doc["threshold_grid_summary"]
check("DiD grid range -24.45..-20.09",
      s["did_non_pump_minus_pump_pp_range"] == [-24.45, -20.09],
      str(s["did_non_pump_minus_pump_pp_range"]))
check("pump.fun grid range within +/-2.3pp",
      s["newborn_delta_pp_range"]["pump_fun"] == [-2.27, 1.31],
      str(s["newborn_delta_pp_range"]["pump_fun"]))
check("65h adjacent range 3..4",
      s["headline_adjacent_subset"]["followup_65h_alive_k_range"] == [3, 4])

# --- headline-bar paired changes, DiD, fragility, Holm ---------------
d = [(w, dex, base,
      alive(r1, v1, t1, 1000, 10, 2) - alive(r0, v0, t0, 1000, 10, 2))
     for (w, dex, base, r0, v0, t0, r1, v1, t1) in rows]


def mcnemar(b, c):
    n = b + c
    return 1.0 if n == 0 else min(
        1.0, 2 * sum(math.comb(n, i) for i in range(min(b, c) + 1)) / 2 ** n)


raw_p = {}
for name, pred in GROUPS.items():
    sub = [x for x in d if pred(x[1])]
    raw_p[name] = mcnemar(sum(1 for x in sub if x[3] == -1),
                          sum(1 for x in sub if x[3] == 1))
check("McNemar raw p recount",
      all(abs(raw_p[k] - doc["multiple_comparisons"]["raw_p"][k]) < 1e-15
          for k in raw_p))
items = sorted(raw_p.items(), key=lambda kv: kv[1])
adj, running = {}, 0.0
for i, (name, p) in enumerate(items):
    running = max(running, (len(items) - i) * p)
    adj[name] = min(1.0, running)
check("Holm adjusted p recount",
      all(abs(adj[k] - doc["multiple_comparisons"]
              ["holm_adjusted_p"][k]) < 1e-15 for k in adj),
      str({k: f"{v:.3g}" for k, v in adj.items()}))

for key, pred in [("non_pump", GROUPS["non_pump"]),
                  ("pumpswap", GROUPS["pumpswap"]),
                  ("non_pump_ex_pumpswap", GROUPS["non_pump_ex_pumpswap"])]:
    sub = [x for x in d if pred(x[1])]
    down = sum(1 for x in sub if x[3] == -1)
    up = sum(1 for x in sub if x[3] == 1)
    flips = next(k for k in range(down + 1)
                 if mcnemar(down - k, up) >= 0.05)
    got = doc["fragility"][key]
    check(f"fragility {key}: {down} down / {up} up / {flips} flips",
          (got["down_transitions"], got["up_transitions"],
           got["flips_to_mcnemar_p_ge_0.05"]) == (down, up, flips))

pump = [x for x in d if x[1] == "pump-fun"]
for key, pred in [("non_pump_minus_pump_fun", GROUPS["non_pump"]),
                  ("pumpswap_minus_pump_fun", GROUPS["pumpswap"]),
                  ("non_pump_ex_pumpswap_minus_pump_fun",
                   GROUPS["non_pump_ex_pumpswap"])]:
    grp = [x for x in d if pred(x[1])]
    obs = round(100.0 * (sum(x[3] for x in grp) / len(grp)
                         - sum(x[3] for x in pump) / len(pump)), 2)
    got = doc["venue_difference_in_differences"][key]
    check(f"DiD {key} = {obs}pp", got["did_pp"] == obs
          and got["n_group"] == len(grp) and got["n_pump_fun"] == 838)

base_counts = collections.Counter(x[2] for x in d)
check("base-token clusters 951 / 80 pools in multi-pool clusters",
      doc["n_base_token_clusters"] == len(base_counts) == 951
      and doc["n_pools_in_multi_pool_clusters"]
      == sum(c for c in base_counts.values() if c > 1) == 80)

# --- simulations re-run, different seed -------------------------------
rng = random.Random(987654321)
B = 20000
sub = d  # non-pump vs pump uses all 1,000
grp = [x for x in sub if x[1] != "pump-fun"]
obs = 100.0 * (sum(x[3] for x in grp) / len(grp)
               - sum(x[3] for x in pump) / len(pump))
by_window = {}
for w in ("window1", "window2"):
    s_ = [x for x in sub if x[0] == w]
    by_window[w] = ([x[3] for x in s_],
                    sum(1 for x in s_ if x[1] != "pump-fun"))
total = sum(x[3] for x in sub)
exceed = 0
for _ in range(B):
    num_g = sum(sum(rng.sample(ds, k)) for ds, k in by_window.values())
    stat = 100.0 * (num_g / len(grp) - (total - num_g) / len(pump))
    exceed += abs(stat) >= abs(obs) - 1e-9
stored = doc["venue_difference_in_differences"]["non_pump_minus_pump_fun"]
check("permutation re-run (new seed): exceedances ~0",
      exceed <= 2 and stored["permutation_within_window"]
      ["exceedances"] == 0, f"exceed={exceed}/{B}")

strata = {}
for x in sub:
    strata.setdefault((x[0], x[1] != "pump-fun"), []).append(x[3])
boot = []
for _ in range(B):
    sums = {True: 0, False: 0}
    for (_w, is_grp), ds in strata.items():
        n = len(ds)
        x_down = rng.binomialvariate(n, ds.count(-1) / n)
        rest = n - x_down
        p_up = ds.count(1) / (n - ds.count(-1)) if n > ds.count(-1) else 0
        x_up = rng.binomialvariate(rest, p_up) if rest else 0
        sums[is_grp] += x_up - x_down
    boot.append(100.0 * (sums[True] / len(grp) - sums[False] / len(pump)))
boot.sort()
ci = [boot[int(0.025 * B)], boot[int(0.975 * B) - 1]]
stored_ci = stored["bootstrap_stratified_window_x_venue"]["ci95_pp"]
check("bootstrap CI re-run (new seed) within 1.5pp",
      all(abs(a - b) <= 1.5 for a, b in zip(ci, stored_ci)),
      f"rerun={[round(x,2) for x in ci]} stored={stored_ci}")
check("bootstrap CI excludes 0, cluster CI excludes 0",
      stored_ci[1] < 0
      and stored["bootstrap_cluster_base_token"]["ci95_pp"][1] < 0)
exps = doc["venue_difference_in_differences"][
    "non_pump_ex_pumpswap_minus_pump_fun"]
check("ex-pumpswap bootstrap CI honestly includes 0",
      exps["bootstrap_stratified_window_x_venue"]["ci95_pp"][0] < 0
      < exps["bootstrap_stratified_window_x_venue"]["ci95_pp"][1],
      str(exps["bootstrap_stratified_window_x_venue"]["ci95_pp"]))

# --- copy surfaces carry the figures, qualified ----------------------
with open(os.path.join(REPO, "site/index.html"), encoding="utf-8") as f:
    index = f.read()
with open(os.path.join(REPO, "README.md"), encoding="utf-8") as f:
    readme = f.read()
for needle in ("80 alive-bar definitions", "20,000",
               "26 of the 37", "Holm", "post hoc",
               "data/methodology-robustness.json",
               "verify_all.py"):
    check(f"site carries '{needle}'", needle in index)
for needle in ("80 alive-bar definitions", "26 of the 37", "Holm",
               "verify_all.py", "methodology-robustness"):
    check(f"README carries '{needle}'", needle in readme)

print("RESULT:", "ALL OK" if not FAIL else f"{len(FAIL)} FAILURES {FAIL}")
sys.exit(1 if FAIL else 0)
