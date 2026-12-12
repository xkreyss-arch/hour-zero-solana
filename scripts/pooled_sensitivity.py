#!/usr/bin/env python3
"""Hour Zero fix round 3 — pooled sensitivity + snapshot-level inference.

0 API calls. Pooled Δ1h (= p(0-1h slice) - p(1-6h slice), pooled over
Snapshot 1 + replication 1 + replication 2) under alternative
Active-Alive definitions, recomputed from the stored per-pool rows and
cross-verified against the raw API responses (raw reconstruction:
age-filter exact vs generated_at, dedupe keep-last, cap; Snapshot 1
1-6h differs by the 2 known 59m59s boundary pools — documented in the
output, with raw-reconstructed Δ shown alongside). Also the
snapshot-level interval treating the 3 per-snapshot Δ values as the
observations (t, df=2), because the pooled-binomial CI understates
calendar/birth-cohort variance.

Writes data/pooled-sensitivity.json (refuses overwrite without --force).
Usage: python3 scripts/pooled_sensitivity.py [--force]
"""
import argparse
import json
import math
import os
import statistics
import sys
from datetime import datetime

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import fix3_common as fc  # noqa: E402

SNAPSHOTS = [
    ("snapshot1", "data/latest.json", "data/raw/20261209T011959Z.json", 100),
    ("replication1", "data/replication-20261211T182212Z.json",
     "data/raw/replication-20261211T182212Z.json", 100),
    ("replication2", "data/replication2-20261212T054112Z.json",
     "data/raw/replication2-20261212T054112Z.json", 220),
]
COHORTS = [("0-1h", 0, 1), ("1-6h", 1, 6), ("6-24h", 6, 24),
           ("24-168h", 24, 168), ("168-720h", 168, 720)]
DEFINITIONS = [
    ("headline_reserve1000_volume10_tx2", 1000.0, 10.0, 2, None),
    ("reserve_ge_500", 500.0, 10.0, 2, None),
    ("reserve_ge_2000", 2000.0, 10.0, 2, None),
    ("volume_ge_100", 1000.0, 100.0, 2, None),
    ("volume_ge_500", 1000.0, 500.0, 2, None),
    ("pump_fun_only_headline", 1000.0, 10.0, 2, "pump-fun"),
]


def stored_rows(path):
    with open(os.path.join(fc.REPO, path)) as f:
        d = json.load(f)
    if d["pools"] and "cohort_id" in d["pools"][0]:
        by = {cid: [p for p in d["pools"] if p["cohort_id"] == cid]
              for cid, _, _ in COHORTS}
    else:
        by, i = {}, 0
        for c in d["cohorts"]:
            by[c["id"]] = d["pools"][i:i + c["n"]]
            i += c["n"]
    rows = {cid: [{"address": p["address"], "dex": p.get("dex"),
                   "reserve": p["reserve_in_usd"],
                   "volume": p["volume_h24_usd"], "tx": p["tx_count_h24"]}
                  for p in by[cid]] for cid, _, _ in COHORTS}
    return d["generated_at"], rows


def raw_rows(snap_generated_at, raw_path, cap):
    """Reconstruct kept rows from raw responses only."""
    with open(os.path.join(fc.REPO, raw_path)) as f:
        raw = json.load(f)
    snap = datetime.fromisoformat(snap_generated_at.replace("Z", "+00:00"))
    pages_by_cohort = {}
    if "pages" in raw:  # replication2 format
        for p in raw["pages"]:
            pages_by_cohort.setdefault(p["cohort_id"], []).append(
                (p["page"], (p["response"] or {}).get("data") or []))
        for cid in pages_by_cohort:
            pages_by_cohort[cid] = [items for _, items in
                                    sorted(pages_by_cohort[cid])]
    else:  # flat 600-item format: 5 cohorts x 6 pages x 20, cohort order
        items = raw["data"]
        for idx, (cid, _, _) in enumerate(COHORTS):
            pages_by_cohort[cid] = [items[idx * 120:(idx + 1) * 120]]
    out = {}
    for cid, lo, hi in COHORTS:
        rows = []
        for items in pages_by_cohort.get(cid, []):
            for it in items:
                a = it["attributes"]
                created = datetime.fromisoformat(
                    a["pool_created_at"].replace("Z", "+00:00"))
                age_h = (snap - created).total_seconds() / 3600.0
                if lo <= age_h < hi:
                    h24 = (a.get("transactions") or {}).get("h24") or {}
                    dex = (((it.get("relationships") or {}).get("dex") or {})
                           .get("data") or {}).get("id")
                    rows.append({
                        "address": a["address"], "dex": dex,
                        "reserve": fc.fnum_or_none(a.get("reserve_in_usd")) or 0.0,
                        "volume": fc.fnum_or_none(
                            (a.get("volume_usd") or {}).get("h24")) or 0.0,
                        "tx": int((fc.fnum_or_none(h24.get("buys")) or 0)
                                  + (fc.fnum_or_none(h24.get("sells")) or 0))})
        ded = {}
        for r in rows:
            ded[r["address"]] = r  # keep-last, first-seen order
        out[cid] = list(ded.values())[:cap]
    return out


def kn(rows, reserve_min, volume_min, tx_min, dex_only):
    sel = [r for r in rows if dex_only is None or r["dex"] == dex_only]
    k = sum(1 for r in sel if fc.active_alive(
        r["reserve"], r["volume"], r["tx"], reserve_min, volume_min, tx_min))
    return k, len(sel)


def delta_block(per_snapshot_kn):
    """per_snapshot_kn: list of ((k_young,n_young),(k_old,n_old))."""
    ky = sum(x[0][0] for x in per_snapshot_kn)
    ny = sum(x[0][1] for x in per_snapshot_kn)
    ko = sum(x[1][0] for x in per_snapshot_kn)
    no = sum(x[1][1] for x in per_snapshot_kn)
    deltas = [round(100.0 * ky_ / ny_ - 100.0 * ko_ / no_, 2)
              for (ky_, ny_), (ko_, no_) in per_snapshot_kn]
    return {
        "per_snapshot": [
            {"k_0_1h": ky_, "n_0_1h": ny_, "pct_0_1h": round(100.0 * ky_ / ny_, 2),
             "k_1_6h": ko_, "n_1_6h": no_, "pct_1_6h": round(100.0 * ko_ / no_, 2),
             "delta_1h_pp": d}
            for ((ky_, ny_), (ko_, no_)), d in zip(per_snapshot_kn, deltas)],
        "pooled": {
            "k_0_1h": ky, "n_0_1h": ny, "pct_0_1h": round(100.0 * ky / ny, 2),
            "wilson95_pct_0_1h": fc.wilson(ky, ny),
            "k_1_6h": ko, "n_1_6h": no, "pct_1_6h": round(100.0 * ko / no, 2),
            "wilson95_pct_1_6h": fc.wilson(ko, no),
            "delta_1h_pp": round(100.0 * ky / ny - 100.0 * ko / no, 2),
            "newcombe95_ci_pp_pooled_binomial": fc.newcombe_pp(ky, ny, ko, no),
        },
        "snapshot_level": snapshot_level(deltas),
    }


def snapshot_level(deltas):
    n = len(deltas)
    mean = statistics.mean(deltas)
    sd = statistics.stdev(deltas) if n > 1 else 0.0
    se = sd / math.sqrt(n)
    tcrit = 4.303  # t_{0.975, df=2}
    return {"deltas_pp": deltas, "mean_pp": round(mean, 2),
            "sd_pp": round(sd, 2), "se_pp": round(se, 2),
            "t_crit_df2": tcrit,
            "ci95_pp": [round(mean - tcrit * se, 2), round(mean + tcrit * se, 2)]}


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--force", action="store_true")
    args = ap.parse_args(argv)
    sha_before = fc.check_latest_frozen()
    out_path = os.path.join(fc.DATA, "pooled-sensitivity.json")
    if os.path.exists(out_path) and not args.force:
        print(f"REFUSING: {out_path} exists (use --force to regenerate; "
              f"0-call derived file)")
        return 2

    stored, rawcheck = {}, {}
    for name, path, raw_path, cap in SNAPSHOTS:
        generated_at, rows = stored_rows(path)
        stored[name] = rows
        rrows = raw_rows(generated_at, raw_path, cap)
        rawcheck[name] = {}
        for cid, _, _ in COHORTS:
            saddr = [r["address"] for r in rows[cid]]
            raddr = [r["address"] for r in rrows[cid]]
            rawcheck[name][cid] = {
                "stored_n": len(saddr), "raw_recount_n": len(raddr),
                "addresses_match_ordered": saddr == raddr,
                "n_only_in_stored": len(set(saddr) - set(raddr)),
                "n_only_in_raw_recount": len(set(raddr) - set(saddr)),
            }
        stored[name + "__raw"] = rrows
        print(name, {cid: rawcheck[name][cid]["addresses_match_ordered"]
                     for cid, _, _ in COHORTS})

    definitions_out = {}
    for dname, rmin, vmin, txmin, dex_only in DEFINITIONS:
        per = [(kn(stored[name]["0-1h"], rmin, vmin, txmin, dex_only),
                kn(stored[name]["1-6h"], rmin, vmin, txmin, dex_only))
               for name, _, _, _ in SNAPSHOTS]
        per_raw = [(kn(stored[name + "__raw"]["0-1h"], rmin, vmin, txmin, dex_only),
                    kn(stored[name + "__raw"]["1-6h"], rmin, vmin, txmin, dex_only))
                   for name, _, _, _ in SNAPSHOTS]
        block = delta_block(per)
        block["definition"] = {"reserve_min_usd": rmin, "volume_h24_min_usd": vmin,
                               "tx_h24_min": txmin, "dex_only": dex_only}
        block["raw_reconstructed_pooled_delta_1h_pp"] = \
            delta_block(per_raw)["pooled"]["delta_1h_pp"]
        definitions_out[dname] = block
        p = block["pooled"]
        print(f"{dname}: pooled {p['k_0_1h']}/{p['n_0_1h']}={p['pct_0_1h']}% vs "
              f"{p['k_1_6h']}/{p['n_1_6h']}={p['pct_1_6h']}% "
              f"delta={p['delta_1h_pp']}pp CI={p['newcombe95_ci_pp_pooled_binomial']} "
              f"raw_delta={block['raw_reconstructed_pooled_delta_1h_pp']}pp "
              f"per-snapshot={block['snapshot_level']['deltas_pp']}")

    head = definitions_out["headline_reserve1000_volume10_tx2"]
    hp, hs = head["pooled"], head["snapshot_level"]
    def d(name):
        return definitions_out[name]["pooled"]["delta_1h_pp"]
    copy_text = (
        f"Pooled across the three same-method snapshots, the ~1h contrast "
        f"(Active-Alive in the 0-1h birth slice minus the 1-6h slice) is "
        f"{hp['delta_1h_pp']:+.2f}pp ({hp['k_0_1h']}/{hp['n_0_1h']} = "
        f"{hp['pct_0_1h']}% vs {hp['k_1_6h']}/{hp['n_1_6h']} = {hp['pct_1_6h']}%), "
        f"Newcombe 95% CI {hp['newcombe95_ci_pp_pooled_binomial'][0]:+.2f} to "
        f"{hp['newcombe95_ci_pp_pooled_binomial'][1]:+.2f}pp under "
        f"pooled-binomial (within-slice) assumptions. That CI understates "
        f"calendar variance: the three per-snapshot contrasts are "
        f"{hs['deltas_pp'][0]:+.1f} / {hs['deltas_pp'][1]:+.1f} / "
        f"{hs['deltas_pp'][2]:+.1f}pp, and treating snapshots as the "
        f"observations gives mean {hs['mean_pp']:+.1f}pp, 95% t-interval "
        f"(df=2) {hs['ci95_pp'][0]:+.1f} to {hs['ci95_pp'][1]:+.1f}pp — which "
        f"does not exclude a 20pp cliff. The point estimate is also "
        f"definition- and venue-dependent: reserve >= $2,000 gives "
        f"{d('reserve_ge_2000'):+.2f}pp, volume >= $100 gives "
        f"{d('volume_ge_100'):+.2f}pp, and pump.fun-only pools give "
        f"{d('pump_fun_only_headline'):+.2f}pp (sign flip). What survives "
        f"every definition is narrower: no definition shows a >=20pp "
        f"first-hour cliff in the pooled point estimate, and replication 2 "
        f"alone excludes 20pp within its slices. Venue mix changes with age "
        f"(graduation/migration), so venue is a confounder, not just a subset.")

    panel = {
        "kind": "pooled_sensitivity",
        "generated_at": fc.iso(fc.now()),
        "generated_at_wib": fc.iso_wib(fc.now()),
        "liveness": "static_analysis_of_static_snapshots_not_live",
        "api_calls_this_run": 0,
        "snapshots": [f"{name}: {path}" for name, path, _, _ in SNAPSHOTS],
        "delta_definition": "Δ1h = pct Active-Alive in 0-1h birth slice "
                            "minus pct in 1-6h birth slice (positive = decline "
                            "after the first hour). Slices are minutes-wide "
                            "birth slices at bin young edges, median ages "
                            "~4min vs ~1.06h in replication 2.",
        "inference_warning": "Pooled Newcombe/Wilson intervals assume a common "
                             "Δ and independent pools (within-slice binomial). "
                             "Cohort levels swing far beyond binomial noise "
                             "across calendar days, pools cluster by base token "
                             "and birth minute, and pump.fun is 80-85% of each "
                             "snapshot: effective n < nominal n. Per-snapshot "
                             "Δ values are primary; snapshot-level t-interval "
                             "(df=2) is the honest calendar-variance interval.",
        "definitions": definitions_out,
        "raw_verification": {
            "method": "Kept rows reconstructed from raw API responses only "
                      "(exact-age filter vs generated_at, dedupe keep-last, "
                      "cap 100/100/220) and compared to stored per-pool rows.",
            "per_snapshot_cohort": rawcheck,
            "known_discrepancy": "Snapshot 1 1-6h: 2 stored pools created "
                                 "2026-12-09T00:20:00Z (age 59m59s at "
                                 "generated_at, rounded age_hours=1.0) are in "
                                 "the stored 1-6h slice but fall in 0-1h under "
                                 "exact-age reconstruction; the raw recount "
                                 "keeps 2 later pools instead. All other "
                                 "snapshot/cohorts match exactly. Sensitivity "
                                 "headline numbers use stored rows (as "
                                 "shipped); raw-reconstructed pooled Δ is "
                                 "shown per definition.",
        },
        "copy_ready_honest_text": copy_text,
        "original_snapshot_sha256": sha_before,
    }
    with open(out_path, "w") as f:
        json.dump(panel, f, indent=2)
        f.write("\n")
    sha_after = fc.check_latest_frozen()
    print(f"wrote {out_path}")
    print(f"latest.json sha unchanged={sha_after == sha_before}")
    print(copy_text)
    return 0


if __name__ == "__main__":
    sys.exit(main())
