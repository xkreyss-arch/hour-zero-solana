#!/usr/bin/env python3
"""Venue heterogeneity disclosure for newborn paired changes (0 API calls).

Recomputes Active-Alive from per-pool numeric fields (stored flags only
cross-checked) for window 1 (data/newborn-enrol-*.json +
data/newborn-requery-{1h,24h,72h}-*.json) and, if present, window 2
(data/newborn2-*), split by enrolment dex: pump-fun / non-pump /
pumpswap alone / each dex, paired vs enrolment at each collected
horizon. Also pooled two-window paired delta per horizon when both
windows have it. Writes data/newborn-venue-split.json (overwrite:
derived analysis, regenerated as horizons land). See
skill-reviews/fix4-precommit.md for the locked interpretation.

Usage: python3 scripts/newborn_venue_split.py [--dry-run]
"""
import argparse
import glob
import json
import math
import os
import statistics
import sys
from datetime import datetime, timedelta, timezone

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import fix3_common as fc  # noqa: E402

WIB = timezone(timedelta(hours=7), name="WIB")


def active(row, reserve_min=1000.0, volume_min=10.0, tx_min=2):
    r, v, t = row.get("reserve_in_usd"), row.get("volume_h24_usd"), row.get("tx_count_h24")
    if r is None or v is None or t is None:
        return False
    return r >= reserve_min and v >= volume_min and t >= tx_min


def mcnemar_exact(b, c):
    n = b + c
    if n == 0:
        return 1.0
    k = min(b, c)
    tail = sum(math.comb(n, i) for i in range(k + 1)) / 2 ** n
    return min(1.0, 2 * tail)  # unrounded: tiny p must not read 0.0


def paired(pairs):
    """pairs: list of (active_t0, active_t1). Paired delta pp + Wald CI."""
    n = len(pairs)
    k0 = sum(1 for a, _ in pairs if a)
    k1 = sum(1 for _, a in pairs if a)
    b = sum(1 for a, c in pairs if a and not c)   # active -> inactive
    c = sum(1 for a, c_ in pairs if not a and c_)  # inactive -> active
    delta_pp = round(100.0 * (k1 - k0) / n, 2) if n else None
    if n:
        se_pp = 100.0 * math.sqrt(max(b + c - (b - c) ** 2 / n, 0.0)) / n
        ci = [round(delta_pp - 1.96 * se_pp, 2), round(delta_pp + 1.96 * se_pp, 2)]
    else:
        se_pp, ci = None, None
    return {
        "n": n, "n_active_enrolment": k0, "n_active_requery": k1,
        "pct_enrolment": fc.pct(k0, n), "pct_requery": fc.pct(k1, n),
        "wilson95_pct_enrolment": fc.wilson(k0, n),
        "wilson95_pct_requery": fc.wilson(k1, n),
        "delta_pp": delta_pp,
        "paired_wald95_ci_pp": ci,
        "paired_se_pp": round(se_pp, 3) if se_pp is not None else None,
        "transitions": {
            "stayed_active": sum(1 for a, c_ in pairs if a and c_),
            "active_to_inactive": b,
            "inactive_to_active": c,
            "stayed_inactive": sum(1 for a, c_ in pairs if not a and not c_),
        },
        "mcnemar_exact_p": mcnemar_exact(b, c),
        "pct_suppressed_n_lt_30": n < 30,
    }


def load_latest(pattern):
    files = sorted(glob.glob(os.path.join(fc.DATA, pattern)))
    if not files:
        return None, None
    with open(files[-1]) as f:
        return os.path.relpath(files[-1], fc.REPO), json.load(f)


def mechanism(rows):
    """Characterise a subset's paired change: reserve medians, which bar
    component moved, and graduation-flag ascertainment. Counts first."""
    def med(vals):
        vals = [v for v in vals if isinstance(v, (int, float))]
        return round(statistics.median(vals), 2) if vals else None
    down = [r for r in rows if r["a0"] and not r["a1"]]
    return {
        "n": len(rows),
        "median_reserve_enrolment_usd": med([r["reserve0"] for r in rows]),
        "median_reserve_requery_usd": med([r["reserve1"] for r in rows]),
        "n_reserve_ge_1000_enrolment": sum(
            1 for r in rows if (r["reserve0"] or 0) >= 1000),
        "n_reserve_ge_1000_requery": sum(
            1 for r in rows if (r["reserve1"] or 0) >= 1000),
        "n_volume_ge_10_enrolment": sum(
            1 for r in rows if (r["volume0"] or 0) >= 10),
        "n_volume_ge_10_requery": sum(
            1 for r in rows if (r["volume1"] or 0) >= 10),
        "n_tx_ge_2_enrolment": sum(1 for r in rows if (r["tx0"] or 0) >= 2),
        "n_tx_ge_2_requery": sum(1 for r in rows if (r["tx1"] or 0) >= 2),
        "down_transitions": len(down),
        "down_median_reserve_enrolment_usd": med(
            [r["reserve0"] for r in down]),
        "down_median_reserve_requery_usd": med(
            [r["reserve1"] for r in down]),
        "down_n_reserve_lt_1_requery": sum(
            1 for r in down if (r["reserve1"] or 0) < 1),
        "down_n_volume_ge_10_requery": sum(
            1 for r in down if (r["volume1"] or 0) >= 10),
        "down_n_tx_ge_2_requery": sum(
            1 for r in down if (r["tx1"] or 0) >= 2),
        "down_n_graduated_flag_requery": sum(
            1 for r in down if r["graduated1"]),
        "n_graduated_flag_requery": sum(1 for r in rows if r["graduated1"]),
        "note": "Birth-address endpoint. No graduation flag means no "
                "migrated destination was ascertained/queried for that "
                "pool, so active-anywhere is unknown for it.",
    }


def window(prefix):
    enrol_file, enrol = load_latest(f"{prefix}-enrol-*.json")
    if not enrol:
        return None
    out = {
        "prefix": prefix, "enrolment_file": enrol_file,
        "enrolment_t0_utc": enrol["fetch_started_at"],
        "n_enrolled": enrol["n_enrolled"],
        "birth_window_utc": enrol["birth_window_utc"],
        "age_minutes_at_t0": enrol["age_minutes_at_t0"],
        "by_dex_enrolment": enrol["by_dex"],
        "enrolment_summary_recomputed": paired(
            [(active(r), active(r)) for r in enrol["pools"]]) | {},
    }
    # enrolment-only counts (paired() with identical sides gives k0=k1)
    s = out["enrolment_summary_recomputed"]
    out["enrolment"] = {"n": s["n"], "n_active": s["n_active_enrolment"],
                        "pct": s["pct_enrolment"],
                        "wilson95_pct": s["wilson95_pct_enrolment"]}
    del out["enrolment_summary_recomputed"]
    enrol_by = {r["address"]: r for r in enrol["pools"]}
    assert len(enrol_by) == len(enrol["pools"])
    def build_block(rq):
        rows, mismatches = [], 0
        for r in rq["pools"]:
            e = enrol_by[r["address"]]
            a0, a1 = active(e), active(r)
            if a0 != e["active_alive"] or a1 != r["active_alive"]:
                mismatches += 1
            rows.append({"address": r["address"], "dex": e.get("dex") or "unknown",
                         "a0": a0, "a1": a1, "found": r.get("found"),
                         "reserve0": e.get("reserve_in_usd"),
                         "reserve1": r.get("reserve_in_usd"),
                         "volume0": e.get("volume_h24_usd"),
                         "volume1": r.get("volume_h24_usd"),
                         "tx0": e.get("tx_count_h24"), "tx1": r.get("tx_count_h24"),
                         "graduated1": r.get("launchpad_completed") is True})
        assert len(rows) == len(enrol["pools"])
        def sub(pred):
            return paired([(r["a0"], r["a1"]) for r in rows if pred(r)])
        by_dex = {}
        for dex in sorted({r["dex"] for r in rows},
                          key=lambda d: -sum(1 for r in rows if r["dex"] == d)):
            by_dex[dex] = sub(lambda r, d=dex: r["dex"] == d)
        block = {
            "requery_fetch_started_at": rq["fetch_started_at"],
            "requery_fetch_ended_at": rq["fetch_ended_at"],
            "n_found": sum(1 for r in rows if r["found"]),
            "stored_flag_mismatches_vs_recomputed": mismatches,
            "all": sub(lambda r: True),
            "pump_fun": sub(lambda r: r["dex"] == "pump-fun"),
            "non_pump": sub(lambda r: r["dex"] != "pump-fun"),
            "pumpswap": sub(lambda r: r["dex"] == "pumpswap"),
            "non_pump_ex_pumpswap": sub(
                lambda r: r["dex"] not in ("pump-fun", "pumpswap")),
            "pumpswap_mechanism": mechanism(
                [r for r in rows if r["dex"] == "pumpswap"]),
            "by_dex": by_dex,
            "threshold_sensitivity_all": {
                label: paired([(active(enrol_by[r["address"]], **kw),
                                active(next(q for q in rq["pools"]
                                            if q["address"] == r["address"]), **kw))
                               for r in rows])
                for label, kw in [
                    ("reserve_ge_500", {"reserve_min": 500.0}),
                    ("reserve_ge_2000", {"reserve_min": 2000.0}),
                    ("volume_ge_100", {"volume_min": 100.0}),
                    ("volume_ge_500", {"volume_min": 500.0}),
                ]},
        }
        return block, rows

    for horizon in ("1h", "24h", "72h"):
        rq_file, rq = load_latest(f"{prefix}-requery-{horizon}-*.json")
        out[f"requery_{horizon}_file"] = rq_file
        out[f"paired_{horizon}"] = None
        if not rq:
            out[f"paired_{horizon}_status"] = "pending_not_collected"
            continue
        block, rows = build_block(rq)
        out[f"paired_{horizon}"] = block
        out[f"_rows_{horizon}"] = rows
    out["_rows"] = out.get("_rows_1h")
    return out


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--dry-run", action="store_true",
                    help="compute and print, write nothing")
    args = ap.parse_args(argv)
    sha = fc.check_latest_frozen()
    w1, w2 = window("newborn"), window("newborn2")
    windows = [w for w in (w1, w2) if w]
    pooled = None
    overlap = None
    if w1 and w2:
        a1 = {r["address"] for r in json.load(open(
            os.path.join(fc.REPO, w1["enrolment_file"])))["pools"]}
        a2 = {r["address"] for r in json.load(open(
            os.path.join(fc.REPO, w2["enrolment_file"])))["pools"]}
        overlap = len(a1 & a2)
    def pooled_for(horizon):
        if not (w1 and w2 and w1.get(f"_rows_{horizon}")
                and w2.get(f"_rows_{horizon}")):
            return None
        rows = w1[f"_rows_{horizon}"] + w2[f"_rows_{horizon}"]
        def sub(pred):
            return paired([(r["a0"], r["a1"]) for r in rows if pred(r)])
        return {
            "n_windows": 2, "address_overlap_between_windows": overlap,
            "all": sub(lambda r: True),
            "pump_fun": sub(lambda r: r["dex"] == "pump-fun"),
            "non_pump": sub(lambda r: r["dex"] != "pump-fun"),
            "pumpswap": sub(lambda r: r["dex"] == "pumpswap"),
            "non_pump_ex_pumpswap": sub(
                lambda r: r["dex"] not in ("pump-fun", "pumpswap")),
            "pumpswap_mechanism": mechanism(
                [r for r in rows if r["dex"] == "pumpswap"]),
            "non_pump_down_transitions": sum(
                1 for r in rows if r["dex"] != "pump-fun"
                and r["a0"] and not r["a1"]),
            "window_level_caveat": (
                "Pooled CI is a within-window interval over n=2 enrolment "
                "windows ~2h apart on one morning (12 Dec 2026); it does "
                "not capture calendar/day variance and effective n < "
                "1000 (same-minute births, duplicate base tokens, common "
                "market hours). Always show per-window deltas alongside."),
        }
    pooled_by_horizon = {h: pooled_for(h)
                         for h in ("1h", "24h", "72h")}
    pooled = pooled_by_horizon["1h"]
    for w in windows:
        w.pop("_rows", None)
        for h in ("1h", "24h", "72h"):
            w.pop(f"_rows_{h}", None)

    def fmt(p):
        return (f"{p['n_active_enrolment']}→{p['n_active_requery']}/{p['n']} "
                f"({p['delta_pp']:+.2f}pp, discordant "
                f"{p['transitions']['active_to_inactive']}/"
                f"{p['transitions']['inactive_to_active']})")
    lines = []
    for i, w in enumerate(windows, 1):
        if w["paired_1h"]:
            q = w["paired_1h"]
            lines.append(
                f"Window {i} (enrolled {w['enrolment_t0_utc']}, n=500): "
                f"paired +1h change {fmt(q['all'])} overall; by enrolment "
                f"venue, pump.fun {fmt(q['pump_fun'])}, non-pump.fun "
                f"{fmt(q['non_pump'])}, pumpswap alone {fmt(q['pumpswap'])} "
                f"(small-n: counts, not a precise rate). The pooled "
                f"first-hour change is therefore a dominant-venue "
                f"(pump.fun) result, and the non-pump drop is "
                f"pumpswap-driven: non-pump excluding pumpswap "
                f"{fmt(q['non_pump_ex_pumpswap'])}.")
    if pooled:
        lines.append(
            f"Pooled over the two windows (n=1000, address overlap "
            f"{overlap}): {fmt(pooled['all'])} overall, pump.fun "
            f"{fmt(pooled['pump_fun'])}, non-pump.fun "
            f"{fmt(pooled['non_pump'])} — driven by pumpswap "
            f"{fmt(pooled['pumpswap'])}; non-pump excluding pumpswap "
            f"{fmt(pooled['non_pump_ex_pumpswap'])}. Pumpswap median "
            f"reserve ${pooled['pumpswap_mechanism']['median_reserve_enrolment_usd']:,.0f} "
            f"at enrolment to "
            f"${pooled['pumpswap_mechanism']['median_reserve_requery_usd']:,.2f} "
            f"at +1h; {pooled['pumpswap_mechanism']['down_transitions']} of "
            f"{pooled['non_pump_down_transitions']} non-pump down-transitions "
            f"are pumpswap, none graduation-flagged, so no destination was "
            f"ascertained for them. Caveat: two enrolment windows "
            f"~2h apart on one morning (12 Dec 2026) — the pooled CI is "
            f"a within-window interval and does not capture day-to-day "
            f"calendar variance; per-window deltas above are the primary "
            f"evidence.")
    for horizon in ("24h", "72h"):
        for i, w in enumerate(windows, 1):
            q = w.get(f"paired_{horizon}")
            if q:
                lines.append(
                    f"Window {i} paired +{horizon} change vs enrolment "
                    f"{fmt(q['all'])} overall; pump.fun {fmt(q['pump_fun'])}, "
                    f"non-pump.fun {fmt(q['non_pump'])}, pumpswap alone "
                    f"{fmt(q['pumpswap'])}; non-pump excluding pumpswap "
                    f"{fmt(q['non_pump_ex_pumpswap'])}. Pumpswap median reserve "
                    f"${q['pumpswap_mechanism']['median_reserve_enrolment_usd']:,.0f} "
                    f"at enrolment to "
                    f"${q['pumpswap_mechanism']['median_reserve_requery_usd']:,.2f} "
                    f"at +{horizon}; graduation-flagged at +{horizon}: "
                    f"{q['pumpswap_mechanism']['n_graduated_flag_requery']} of "
                    f"{q['pumpswap_mechanism']['n']} pumpswap pools.")
        pq = pooled_by_horizon[horizon]
        if pq:
            lines.append(
                f"Pooled +{horizon} over the two windows (n=1000): "
                f"{fmt(pq['all'])} overall, pump.fun {fmt(pq['pump_fun'])}, "
                f"non-pump.fun {fmt(pq['non_pump'])}; pumpswap "
                f"{fmt(pq['pumpswap'])}; non-pump excluding pumpswap "
                f"{fmt(pq['non_pump_ex_pumpswap'])}. Same one-morning caveat "
                f"as +1h; per-window deltas are primary.")
    now = fc.now()
    out = {
        "kind": "newborn_venue_split_disclosure",
        "generated_at": fc.iso(now),
        "generated_at_wib": now.astimezone(WIB).strftime("%Y-%m-%dT%H:%M:%S+07:00"),
        "api_calls_this_run": 0,
        "liveness": "derived_analysis_of_static_snapshots_not_live",
        "definition": "Active-Alive = reserve >= $1,000 AND volume_h24 >= $10 "
                      "AND tx_count_h24 >= 2, recomputed from per-pool numeric "
                      "fields at enrolment and each collected re-query horizon "
                      "(+1h/+24h/+72h, paired vs enrolment); split by "
                      "enrolment dex (migrated pools stay in enrolment-venue "
                      "stratum; destination activity is secondary and not "
                      "in this split). Paired Wald 95% CI from discordant "
                      "pairs; exact McNemar p. % suppressed when n<30.",
        "precommitment": "skill-reviews/fix4-precommit.md",
        "critic_numbers_checked": {
            "source": "skill-reviews/rescore3-methodology.md defect 2",
            "pump_fun": "+0.23pp 203→204/426, discordant 3/4",
            "non_pump": "-18.9pp 35→21/74, discordant 15/1",
            "pumpswap": "-29.0pp 24→13/38, discordant 11/0",
            "verdict": "see windows[0].paired_1h — recomputed values "
                       "compared in skill-reviews/fix4-data-report.md",
        },
        "address_overlap_between_windows": overlap,
        "windows": windows,
        "pooled_two_window_paired_1h": pooled,
        "pooled_two_window_paired_24h": pooled_by_horizon["24h"],
        "pooled_two_window_paired_72h": pooled_by_horizon["72h"],
        "copy_ready_text": " ".join(lines),
        "original_snapshot_sha256": sha,
    }
    path = os.path.join(fc.DATA, "newborn-venue-split.json")
    if args.dry_run:
        print(json.dumps({k: out[k] for k in
                          ("address_overlap_between_windows", "copy_ready_text")},
                         indent=2))
        for w in windows:
            if w["paired_1h"]:
                q = w["paired_1h"]
                for key in ("all", "pump_fun", "non_pump", "pumpswap"):
                    print(w["prefix"], key, fmt(q[key]), q[key]["paired_wald95_ci_pp"],
                          "p=", q[key]["mcnemar_exact_p"])
        if pooled:
            print("pooled all", fmt(pooled["all"]), pooled["all"]["paired_wald95_ci_pp"])
        print("DRY RUN: nothing written")
        return 0
    with open(path, "w") as f:
        json.dump(out, f, indent=2)
        f.write("\n")
    print(f"wrote {path}")
    print(out["copy_ready_text"])
    return 0


if __name__ == "__main__":
    sys.exit(main())
