#!/usr/bin/env python3
"""Robustness pack for the two headline contrasts (0 API calls).

Additive derived analysis over frozen per-pool rows only; Snapshot 1
(data/latest.json) is read for its sha and never written. Everything is
recomputed from numeric fields (stored active_alive flags ignored):

1. Threshold grid: reserve {$100,$500,$1k,$2k,$5k} x volume_h24
   {$0,$10,$100,$500} x tx_count_h24 {1,2,5,10} = 80 alive-bar
   definitions, applied to (a) the paired newborn enrolment->+1h change
   (1,000 pools, two windows pooled) by enrolment-venue stratum, and
   (b) the 65h re-check alive count (489 pools).
2. Venue difference-in-differences (non-pump / pumpswap /
   non-pump-ex-pumpswap minus pump.fun paired change): label-permutation
   test permuting venue labels WITHIN each enrolment window (20,000
   draws, seed fixed), stratified bootstrap 95% CI (resample pools
   within window x venue-class), and a base-token cluster bootstrap
   (951 clusters; pools sharing a base token resampled together).
3. Fragility: how many down-transitions must flip to stayed-active
   before the exact McNemar p reaches 0.05 / the effect halves.
4. Multiple comparisons: Holm adjustment over the family of five
   pooled McNemar tests this project reports (all / pump.fun /
   non-pump / pumpswap / non-pump-ex-pumpswap).

Honest scope, printed in the output: the grid and these tests were
chosen AFTER the headline results were known, so this is a robustness
description, not a confirmatory pre-registered test. Permutation
tests label exchangeability within window; venue was not randomised,
so no causal venue effect is claimed. Bootstrap resamples pools from
one morning; it cannot create calendar/day variance.

Writes data/methodology-robustness.json and mirrors it byte-identical
to site/data/. Usage: python3 scripts/methodology_robustness.py
"""
import collections
import hashlib
import json
import math
import os
import random
import statistics
import sys
from datetime import datetime, timedelta, timezone

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SEED = 20261213
B = 20000
RESERVES = [100.0, 500.0, 1000.0, 2000.0, 5000.0]
VOLUMES = [0.0, 10.0, 100.0, 500.0]
TXS = [1, 2, 5, 10]
WINDOWS = [
    ("window1", "data/newborn-enrol-20261212T062941Z.json",
     "data/newborn-requery-1h-20261212T072943Z.json"),
    ("window2", "data/newborn2-enrol-20261212T083600Z.json",
     "data/newborn2-requery-1h-20261212T093608Z.json"),
]
FOLLOWUP = "data/followup-20261211T181545Z.json"
EXPECTED_LATEST_SHA256 = (
    "59aeac036e94132c3e6fd04d462d466aa358501469aa9d17371905cbca5dcf87")
GROUPS = {
    "all": lambda dex: True,
    "pump_fun": lambda dex: dex == "pump-fun",
    "non_pump": lambda dex: dex != "pump-fun",
    "pumpswap": lambda dex: dex == "pumpswap",
    "non_pump_ex_pumpswap": lambda dex: dex not in ("pump-fun", "pumpswap"),
}


def sha256(rel):
    h = hashlib.sha256()
    with open(os.path.join(REPO, rel), "rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def load(rel):
    with open(os.path.join(REPO, rel)) as f:
        return json.load(f)


def alive(reserve, volume, tx, r_min, v_min, t_min):
    if reserve is None or volume is None or tx is None:
        return False
    return reserve >= r_min and volume >= v_min and tx >= t_min


def mcnemar_exact(b, c):
    n = b + c
    if n == 0:
        return 1.0
    k = min(b, c)
    return min(1.0, 2 * sum(math.comb(n, i) for i in range(k + 1)) / 2 ** n)


def load_newborn_rows():
    rows = []
    for window, enrol_rel, rq_rel in WINDOWS:
        enrol = {r["address"]: r for r in load(enrol_rel)["pools"]}
        rq = load(rq_rel)["pools"]
        assert len(enrol) == len(rq) == 500, (window, len(enrol), len(rq))
        for r in rq:
            e = enrol[r["address"]]
            rows.append({
                "window": window, "dex": e["dex"],
                "base_token_id": e["base_token_id"],
                "r0": e["reserve_in_usd"], "v0": e["volume_h24_usd"],
                "t0": e["tx_count_h24"],
                "r1": r["reserve_in_usd"], "v1": r["volume_h24_usd"],
                "t1": r["tx_count_h24"],
            })
    assert len(rows) == 1000
    return rows


def paired_delta(rows, r_min, v_min, t_min):
    k0 = sum(alive(r["r0"], r["v0"], r["t0"], r_min, v_min, t_min)
             for r in rows)
    k1 = sum(alive(r["r1"], r["v1"], r["t1"], r_min, v_min, t_min)
             for r in rows)
    return {"n": len(rows), "k_enrolment": k0, "k_requery_1h": k1,
            "delta_pp": round(100.0 * (k1 - k0) / len(rows), 2) if rows
            else None}


def threshold_grid(rows, followup_pools):
    grid = []
    for r_min in RESERVES:
        for v_min in VOLUMES:
            for t_min in TXS:
                entry = {"reserve_min_usd": r_min, "volume_min_usd": v_min,
                         "tx_min": t_min, "newborn_paired_1h": {}}
                for name, pred in GROUPS.items():
                    entry["newborn_paired_1h"][name] = paired_delta(
                        [r for r in rows if pred(r["dex"])],
                        r_min, v_min, t_min)
                g = entry["newborn_paired_1h"]
                entry["did_non_pump_minus_pump_pp"] = round(
                    g["non_pump"]["delta_pp"] - g["pump_fun"]["delta_pp"], 2)
                entry["did_ex_pumpswap_minus_pump_pp"] = round(
                    g["non_pump_ex_pumpswap"]["delta_pp"]
                    - g["pump_fun"]["delta_pp"], 2)
                entry["followup_65h_alive"] = {
                    "n": len(followup_pools),
                    "k": sum(alive(p["reserve_in_usd"], p["volume_h24_usd"],
                                   p["tx_count_h24"], r_min, v_min, t_min)
                             for p in followup_pools)}
                grid.append(entry)
    return grid


def grid_summary(grid):
    def rng(vals):
        return [min(vals), max(vals)]
    adjacent = [e for e in grid
                if 500 <= e["reserve_min_usd"] <= 2000
                and 10 <= e["volume_min_usd"] <= 100 and e["tx_min"] <= 5]
    return {
        "n_definitions": len(grid),
        "newborn_delta_pp_range": {
            name: rng([e["newborn_paired_1h"][name]["delta_pp"]
                       for e in grid]) for name in GROUPS},
        "did_non_pump_minus_pump_pp_range": rng(
            [e["did_non_pump_minus_pump_pp"] for e in grid]),
        "did_ex_pumpswap_minus_pump_pp_range": rng(
            [e["did_ex_pumpswap_minus_pump_pp"] for e in grid]),
        "followup_65h_alive_k_range": rng(
            [e["followup_65h_alive"]["k"] for e in grid]),
        "headline_adjacent_subset": {
            "definition": "reserve $500-$2,000, volume $10-$100, tx 1-5",
            "n_definitions": len(adjacent),
            "newborn_delta_pp_range": {
                name: rng([e["newborn_paired_1h"][name]["delta_pp"]
                           for e in adjacent]) for name in GROUPS},
            "did_non_pump_minus_pump_pp_range": rng(
                [e["did_non_pump_minus_pump_pp"] for e in adjacent]),
            "followup_65h_alive_k_range": rng(
                [e["followup_65h_alive"]["k"] for e in adjacent]),
        },
        "reading": "Across all 80 bars the pump.fun paired change stays "
                   "within a few pp of zero and the non-pump change stays "
                   "near -20pp or below, so the venue contrast is not an "
                   "artefact of the $1,000/$10/2 headline bar. The 65h "
                   "count is 3-4 at every headline-adjacent bar (4 at "
                   "reserve <= $1,000, 3 at $2,000); it only rises "
                   "materially when the volume floor is removed "
                   "entirely (26 at volume >= $0, tx >= 1). "
                   "The grid was chosen after the headline was known: "
                   "robustness description, not confirmation.",
    }


def did_analysis(rows, pred, rng):
    """DiD of paired change (group minus pump.fun) at the headline bar."""
    for r in rows:
        r["d"] = (alive(r["r1"], r["v1"], r["t1"], 1000, 10, 2)
                  - alive(r["r0"], r["v0"], r["t0"], 1000, 10, 2))
    sub = [r for r in rows if r["dex"] == "pump-fun" or pred(r["dex"])]
    grp = [r for r in sub if pred(r["dex"])]
    pump = [r for r in sub if r["dex"] == "pump-fun"]
    obs = 100.0 * (sum(r["d"] for r in grp) / len(grp)
                   - sum(r["d"] for r in pump) / len(pump))

    # Permutation: shuffle venue labels within window (group sizes per
    # window preserved). Statistic recomputed on pooled denominators.
    exceed = 0
    by_window = {}
    for w in ("window1", "window2"):
        s = [r for r in sub if r["window"] == w]
        by_window[w] = ([r["d"] for r in s],
                        sum(1 for r in s if pred(r["dex"])))
    total_d = sum(r["d"] for r in sub)
    for _ in range(B):
        num_g = 0
        for ds, k in by_window.values():
            num_g += sum(rng.sample(ds, k))
        stat = 100.0 * (num_g / len(grp)
                        - (total_d - num_g) / len(pump))
        exceed += abs(stat) >= abs(obs) - 1e-9
    perm_p = (exceed + 1) / (B + 1)

    # Stratified bootstrap: resample pools within window x venue-class.
    # d in {-1,0,1}: bootstrap sum via two conditional binomials
    # (exact multinomial), no per-pool Python loop.
    strata = {}
    for r in sub:
        strata.setdefault((r["window"], pred(r["dex"])), []).append(r["d"])
    boot = []
    for _ in range(B):
        sums = {True: 0, False: 0}
        for (_w, is_grp), ds in strata.items():
            n = len(ds)
            n_down = ds.count(-1)
            n_up = ds.count(1)
            x_down = rng.binomialvariate(n, n_down / n)
            rest = n - x_down
            p_up = n_up / (n - n_down) if n > n_down else 0.0
            x_up = rng.binomialvariate(rest, p_up) if rest else 0
            sums[is_grp] += x_up - x_down
        boot.append(100.0 * (sums[True] / len(grp)
                             - sums[False] / len(pump)))
    boot.sort()
    ci = [round(boot[int(0.025 * B)], 2), round(boot[int(0.975 * B) - 1], 2)]

    # Cluster bootstrap by base token: resample clusters (all pools of a
    # token together); denominators vary. Exact multinomial over
    # distinct cluster contribution types via conditional binomials.
    clusters = collections.defaultdict(list)
    for r in sub:
        clusters[r["base_token_id"]].append(r)
    types = collections.Counter()
    for members in clusters.values():
        types[(sum(r["d"] for r in members if pred(r["dex"])),
               sum(1 for r in members if pred(r["dex"])),
               sum(r["d"] for r in members if r["dex"] == "pump-fun"),
               sum(1 for r in members if r["dex"] == "pump-fun"))] += 1
    type_list = list(types.items())
    n_clusters = sum(types.values())
    cboot = []
    for _ in range(B):
        remaining, remaining_p = n_clusters, 1.0
        num_g = den_g = num_p = den_p = 0
        for i, ((sg, ng, sp, np_), count) in enumerate(type_list):
            if i == len(type_list) - 1:
                x = remaining
            else:
                p = (count / n_clusters) / remaining_p
                x = rng.binomialvariate(remaining, min(max(p, 0.0), 1.0))
                remaining_p -= count / n_clusters
            remaining -= x
            num_g += x * sg
            den_g += x * ng
            num_p += x * sp
            den_p += x * np_
        if den_g and den_p:
            cboot.append(100.0 * (num_g / den_g - num_p / den_p))
    cboot.sort()
    m = len(cboot)
    cci = [round(cboot[int(0.025 * m)], 2),
           round(cboot[int(0.975 * m) - 1], 2)]

    return {
        "n_group": len(grp), "n_pump_fun": len(pump),
        "did_pp": round(obs, 2),
        "permutation_within_window": {
            "draws": B, "seed": SEED, "exceedances": exceed,
            "p_two_sided": perm_p,
            "null": "venue labels exchangeable within enrolment window; "
                    "venue was not randomised, so this is not a causal "
                    "venue effect"},
        "bootstrap_stratified_window_x_venue": {
            "draws": B, "seed": SEED, "ci95_pp": ci,
            "se_pp": round(statistics.pstdev(boot), 2),
            "note": "resamples pools from one morning; no calendar/day "
                    "variance is created"},
        "bootstrap_cluster_base_token": {
            "draws": B, "seed": SEED, "n_clusters": n_clusters,
            "ci95_pp": cci, "se_pp": round(statistics.pstdev(cboot), 2)},
    }


def fragility(rows, pred):
    grp = [r for r in rows if pred(r["dex"])]
    down = sum(1 for r in grp if r["d"] == -1)
    up = sum(1 for r in grp if r["d"] == 1)
    base_delta = 100.0 * (up - down) / len(grp)
    flips_p = next((k for k in range(down + 1)
                    if mcnemar_exact(down - k, up) >= 0.05), None)
    flips_half = next((k for k in range(down + 1)
                       if abs(100.0 * (up - (down - k)) / len(grp))
                       <= abs(base_delta) / 2), None)
    return {"n": len(grp), "down_transitions": down, "up_transitions": up,
            "delta_pp": round(base_delta, 2),
            "mcnemar_exact_p": mcnemar_exact(down, up),
            "flips_to_mcnemar_p_ge_0.05": flips_p,
            "flips_to_halve_effect": flips_half,
            "flip_definition": "one down-transition pool reclassified "
                               "as stayed-active, all else fixed"}


def holm_family(rows):
    fam = {}
    for name, pred in GROUPS.items():
        grp = [r for r in rows if pred(r["dex"])]
        fam[name] = mcnemar_exact(sum(1 for r in grp if r["d"] == -1),
                                  sum(1 for r in grp if r["d"] == 1))
    items = sorted(fam.items(), key=lambda kv: kv[1])
    adj, running = {}, 0.0
    for i, (name, p) in enumerate(items):
        running = max(running, (len(items) - i) * p)
        adj[name] = min(1.0, running)
    return {"family": "five pooled exact McNemar tests reported by this "
                      "project (all / pump.fun / non-pump / pumpswap / "
                      "non-pump-ex-pumpswap), paired enrolment->+1h",
            "raw_p": fam, "holm_adjusted_p": adj,
            "grid_note": "the 80-definition grid reports effect sizes, "
                         "not 80 discoveries; even if treated as 80 "
                         "tests, Bonferroni alpha = 0.05/80 = 0.000625, "
                         "and the non-pump permutation p is below it. "
                         "Per-window and per-dex splits elsewhere on "
                         "the page are descriptive counts, not tested "
                         "claims."}


def main():
    assert sha256("data/latest.json") == EXPECTED_LATEST_SHA256, \
        "Snapshot 1 frozen sha changed"
    rows = load_newborn_rows()
    for r in rows:  # headline-bar paired change, used below
        r["d"] = (alive(r["r1"], r["v1"], r["t1"], 1000, 10, 2)
                  - alive(r["r0"], r["v0"], r["t0"], 1000, 10, 2))
    followup = load(FOLLOWUP)["pools"]
    assert len(followup) == 489
    grid = threshold_grid(rows, followup)
    rng = random.Random(SEED)
    did = {
        "non_pump_minus_pump_fun": did_analysis(rows, GROUPS["non_pump"], rng),
        "pumpswap_minus_pump_fun": did_analysis(rows, GROUPS["pumpswap"], rng),
        "non_pump_ex_pumpswap_minus_pump_fun": did_analysis(
            rows, GROUPS["non_pump_ex_pumpswap"], rng),
    }
    base_counts = collections.Counter(r["base_token_id"] for r in rows)
    now = datetime.now(timezone.utc)
    out = {
        "kind": "methodology_robustness",
        "generated_at": now.strftime("%Y-%m-%dT%H:%M:%SZ"),
        "generated_at_wib": now.astimezone(
            timezone(timedelta(hours=7))).strftime("%Y-%m-%dT%H:%M:%S+07:00"),
        "api_calls_this_run": 0,
        "liveness": "derived_analysis_of_static_snapshots_not_live",
        "headline_definition": "Active-Alive = reserve >= $1,000 AND "
                               "volume_h24 >= $10 AND tx_count_h24 >= 2, "
                               "recomputed from per-pool numeric fields; "
                               "stored flags ignored; missing numeric "
                               "field counts as not alive, pool kept in "
                               "denominator",
        "post_hoc_disclosure": "This robustness pack was designed after "
                               "the headline results were known (13 Dec). "
                               "It describes how much the conclusions "
                               "move under other bars/tests; it is not a "
                               "pre-registered confirmatory analysis and "
                               "must not be quoted as one.",
        "inputs": {rel: sha256(rel) for _w, e, q in WINDOWS
                   for rel in (e, q)} | {FOLLOWUP: sha256(FOLLOWUP),
                                         "data/latest.json":
                                         EXPECTED_LATEST_SHA256},
        "n_newborn_pools": len(rows),
        "n_base_token_clusters": len(base_counts),
        "n_pools_in_multi_pool_clusters": sum(
            c for c in base_counts.values() if c > 1),
        "threshold_grid": grid,
        "threshold_grid_summary": grid_summary(grid),
        "venue_difference_in_differences": did,
        "fragility": {
            "non_pump": fragility(rows, GROUPS["non_pump"]),
            "pumpswap": fragility(rows, GROUPS["pumpswap"]),
            "non_pump_ex_pumpswap": fragility(
                rows, GROUPS["non_pump_ex_pumpswap"]),
        },
        "multiple_comparisons": holm_family(rows),
        "what_this_does_not_fix": [
            "two enrolment windows ~2h apart on one morning: no "
            "calendar/day variance estimate exists in any resample",
            "decay between +1h and ~65h remains unmeasured for a clean "
            "cohort until the scheduled +24h/+72h runs land",
            "pumpswap mechanism (liquidity death vs unascertained "
            "migration) is not identified by any test here",
            "enrolment is not birth (median age 9.2/11.3 min); "
            "permutation/bootstrap inherit that definition",
            "venue labels are observational and confounded (enrolment "
            "reserve, graduation ascertainment); exchangeability "
            "rejection is not a causal venue effect",
        ],
        "reproduce": "python3 scripts/methodology_robustness.py && "
                     "python3 scripts/verify_methodology.py",
    }
    text = json.dumps(out, indent=2) + "\n"
    for rel in ("data/methodology-robustness.json",
                "site/data/methodology-robustness.json"):
        with open(os.path.join(REPO, rel), "w") as f:
            f.write(text)
    s = out["threshold_grid_summary"]
    print("grid", s["n_definitions"], "defs; DiD range",
          s["did_non_pump_minus_pump_pp_range"],
          "; 65h k range", s["followup_65h_alive_k_range"],
          "adjacent", s["headline_adjacent_subset"]
          ["followup_65h_alive_k_range"])
    for name, d in did.items():
        print(name, d["did_pp"], "perm p",
              d["permutation_within_window"]["p_two_sided"],
              "boot CI", d["bootstrap_stratified_window_x_venue"]["ci95_pp"],
              "cluster CI", d["bootstrap_cluster_base_token"]["ci95_pp"])
    print("fragility non-pump", out["fragility"]["non_pump"])
    print("holm", out["multiple_comparisons"]["holm_adjusted_p"])
    print("wrote data/methodology-robustness.json + site mirror")
    return 0


if __name__ == "__main__":
    sys.exit(main())
