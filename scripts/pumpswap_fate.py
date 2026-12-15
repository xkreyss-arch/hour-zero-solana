#!/usr/bin/env python3
"""PumpSwap fate table: where did the reserve go? (0 API calls.)

Classifies every PumpSwap pool in the already-collected panels --
newborn window 1 (enrol +1h/+24h), newborn window 2 (enrol +1h/+24h),
the two windows pooled at +1h, and Snapshot 1 -> followup -- into
mutually exclusive fate classes from the collected per-pool fields
plus the raw re-query attributes (fdv, locked_liquidity_percentage,
launchpad_details) and a same-base-token destination search over
data/collected-index.json. No new API calls; no on-chain tracing is
in the collected data, so no class claims an on-chain mechanism.

Why this exists: the venue split (data/newborn-venue-split.json)
shows PumpSwap median reserve collapsing ~$11k -> ~$0.01 within an
hour while pump.fun is flat, with 0 graduation-flagged pools and no
destination ascertained. External critics flagged that hole. Two
structural facts the split could not show:

* launchpad_details is null for every PumpSwap pool in the raw
  data (PumpSwap is an AMM destination venue, not a launchpad), so
  "0 graduation-flagged" is a missing-field artefact, not evidence
  that nothing graduated or migrated.
* Reserve -> ~$0 with the pool still indexed splits by price
  signature: FDV roughly preserved while reserve vanishes is the
  proportional-removal (LP-withdrawal) pattern; FDV crashing with
  reserve is the sell-off-drain pattern. Only the former, from a
  >= $1,000 baseline to < $1, still indexed, no destination, is
  labelled LP-withdrawn/rug-like, and only as a pattern consistent
  with withdrawal -- never as a proven rug.

Writes data/pumpswap-fate.json (overwrite: derived analysis).
Reconciliation (classes sum to each denominator) is asserted and
printed. Usage: python3 scripts/pumpswap_fate.py [--dry-run]
"""
import argparse
import collections
import glob
import json
import os
import statistics
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import fix3_common as fc  # noqa: E402

NEAR_ZERO_USD = 1.0          # horizon reserve below this = near-zero
BASELINE_AT_RISK_USD = 1000.0  # Active-Alive reserve leg
FDV_PRESERVED_RATIO = 0.5    # horizon/baseline FDV at/above = preserved

CLASSES = [
    "migrated_graduated_to_destination",
    "not_indexed_anymore",
    "lp_withdrawn_rug_like_strong_pattern",
    "still_indexed_near_zero_reserve_lt_1usd",
    "still_indexed_reserve_1_to_999usd",
    "still_indexed_reserve_ge_1000usd",
    "indeterminate_missing_fields",
]

DEFINITIONS = {
    "migrated_graduated_to_destination":
        "Explicit migrated_destination_pool_address on the pool at the "
        "horizon (the only destination evidence the collected data "
        "carries). launchpad_completed alone does not count: it is "
        "null for every PumpSwap pool because launchpad_details is "
        "absent for this venue in the raw responses.",
    "not_indexed_anymore":
        "found=false at the horizon re-query (HTTP 404 / no data for "
        "the same pool address).",
    "lp_withdrawn_rug_like_strong_pattern":
        "Baseline reserve >= $1,000, horizon reserve < $1 (>= 99.9% "
        "gone), pool still indexed on pumpswap, no destination "
        "address, AND horizon/baseline FDV ratio >= 0.5 (price "
        "roughly preserved while reserve vanished -- the signature "
        "of proportional LP removal; a sell-off drain crashes the "
        "price with the reserve). Pattern consistent with LP "
        "withdrawal, NOT an on-chain-proven rug: the collected data "
        "has no transaction tracing, so who removed what, and "
        "whether holders were harmed, is not ascertained.",
    "still_indexed_near_zero_reserve_lt_1usd":
        "Still indexed, horizon reserve < $1, but not the strong "
        "pattern above: either already below $1,000 at baseline, or "
        "FDV crashed with the reserve (sell-off-drain-consistent), "
        "or FDV was unavailable. Sub-reasons are counted separately.",
    "still_indexed_reserve_1_to_999usd":
        "Still indexed, horizon reserve $1-$999: below the $1,000 "
        "Active-Alive reserve leg but not near-zero.",
    "still_indexed_reserve_ge_1000usd":
        "Still indexed, horizon reserve >= $1,000: reserve leg "
        "retained (Active-Alive also needs volume/tx legs).",
    "indeterminate_missing_fields":
        "Baseline or horizon reserve missing, so no fate can be "
        "assigned from the collected fields.",
}

EVIDENCE_STRENGTH = {
    "migrated_graduated_to_destination":
        "strong if present (explicit destination field); absence is "
        "weak evidence because the field is structurally null for "
        "pumpswap pools -- a destination could exist unrecorded. "
        "The same-token search over collected pools is the only "
        "cross-check available offline.",
    "not_indexed_anymore":
        "strong (direct re-query of the same address).",
    "lp_withdrawn_rug_like_strong_pattern":
        "moderate: reserve, indexation, destination absence and "
        "price preservation are all directly observed, but the "
        "removal itself is inferred from the signature, not traced "
        "on-chain. locked_liquidity_percentage semantics are "
        "unverified in the collected data and are reported, not "
        "used as a criterion.",
    "still_indexed_near_zero_reserve_lt_1usd":
        "strong for the state (indexed, reserve < $1); mechanism "
        "(sell-off vs removal vs never-funded) only as labelled "
        "in the sub-reasons.",
    "still_indexed_reserve_1_to_999usd": "strong for the state.",
    "still_indexed_reserve_ge_1000usd": "strong for the state.",
    "indeterminate_missing_fields": "none -- explicitly unassigned.",
}


def load(rel):
    with open(os.path.join(fc.REPO, rel)) as f:
        return json.load(f)


def raw_attrs(rel):
    """address -> raw attributes dict from a raw re-query file."""
    out = {}
    for entry in load(rel).get("entries", []):
        try:
            out[entry["address"]] = entry["response"]["data"]["attributes"]
        except (KeyError, TypeError):
            continue
    return out


def fnum(v):
    try:
        return float(v) if v is not None else None
    except (TypeError, ValueError):
        return None


def classify(base_reserve, horizon):
    """horizon: dict with found/reserve/dex/destination/fdv_ratio."""
    if horizon["destination"]:
        return "migrated_graduated_to_destination", None
    if not horizon["found"]:
        return "not_indexed_anymore", None
    if base_reserve is None or horizon["reserve"] is None:
        return "indeterminate_missing_fields", None
    r = horizon["reserve"]
    if r < NEAR_ZERO_USD:
        if (base_reserve >= BASELINE_AT_RISK_USD
                and horizon["dex"] == "pumpswap"
                and horizon["fdv_ratio"] is not None
                and horizon["fdv_ratio"] >= FDV_PRESERVED_RATIO):
            return "lp_withdrawn_rug_like_strong_pattern", None
        if base_reserve < BASELINE_AT_RISK_USD:
            sub = "already_below_1000usd_at_baseline"
        elif horizon["fdv_ratio"] is None:
            sub = "fdv_unavailable_price_signature_unknown"
        else:
            sub = "fdv_crashed_with_reserve_selloff_consistent"
        return "still_indexed_near_zero_reserve_lt_1usd", sub
    if r < BASELINE_AT_RISK_USD:
        return "still_indexed_reserve_1_to_999usd", None
    return "still_indexed_reserve_ge_1000usd", None


def locked_bucket(v):
    x = fnum(v)
    if x is None:
        return "null"
    if x >= 99.999:
        return "100pct"
    if x < 1.0:
        return "near_zero_lt_1pct"
    return "partial_1_to_99pct"


def build_records(panel_id, baseline_rows, horizon_rows, raw):
    """baseline/horizon rows: normalised dicts keyed by address."""
    records = []
    for addr, base in baseline_rows.items():
        hor = horizon_rows[addr]
        attrs = raw.get(addr, {})
        fdv_base, fdv_hor = base.get("fdv"), hor.get("fdv")
        if fdv_hor is None:
            fdv_hor = fnum(attrs.get("fdv_usd"))
        fdv_ratio = (fdv_hor / fdv_base
                     if fdv_base and fdv_hor is not None else None)
        horizon = {
            "found": bool(hor.get("found")),
            "reserve": hor.get("reserve"),
            "dex": hor.get("dex"),
            "destination": hor.get("destination"),
            "fdv_ratio": fdv_ratio,
        }
        fate, sub = classify(base.get("reserve"), horizon)
        records.append({
            "panel": panel_id,
            "address": addr,
            "symbol": base.get("symbol"),
            "name": base.get("name"),
            "base_token_id": base.get("base_token_id"),
            "solscan": f"https://solscan.io/account/{addr}",
            "baseline_reserve_usd": base.get("reserve"),
            "horizon_reserve_usd": hor.get("reserve"),
            "reserve_retained_ratio": (
                round(hor["reserve"] / base["reserve"], 6)
                if base.get("reserve") and hor.get("reserve") is not None
                else None),
            "baseline_fdv_usd": fdv_base,
            "horizon_fdv_usd": fdv_hor,
            "fdv_ratio": round(fdv_ratio, 4) if fdv_ratio is not None else None,
            "found_at_horizon": horizon["found"],
            "http_status_at_horizon": hor.get("http_status"),
            "dex_at_horizon": hor.get("dex"),
            "launchpad_completed_at_horizon": hor.get("launchpad_completed"),
            "migrated_destination_pool_address": hor.get("destination"),
            "locked_liquidity_percentage_at_horizon":
                attrs.get("locked_liquidity_percentage"),
            "volume_h24_usd_at_horizon": hor.get("volume_h24"),
            "tx_count_h24_at_horizon": hor.get("tx_h24"),
            "fate_class": fate,
            "near_zero_subreason": sub,
        })
    return records


def newborn_panel(panel_id, enrol_rel, requery_rel, raw_rel):
    enrol = load(enrol_rel)
    requery = load(requery_rel)
    base = {p["address"]: {
                "symbol": p.get("symbol"), "name": p.get("name"),
                "base_token_id": (p.get("base_token_id") or "")
                    .removeprefix("solana_") or None,
                "reserve": p.get("reserve_in_usd"),
                "fdv": p.get("fdv_usd")}
            for p in enrol["pools"] if p.get("dex") == "pumpswap"}
    hor = {p["address"]: {
               "found": p.get("found"), "reserve": p.get("reserve_in_usd"),
               "dex": p.get("dex"), "fdv": p.get("fdv_usd"),
               "destination": p.get("migrated_destination_pool_address"),
               "launchpad_completed": p.get("launchpad_completed"),
               "http_status": p.get("http_status"),
               "volume_h24": p.get("volume_h24_usd"),
               "tx_h24": p.get("tx_count_h24")}
           for p in requery["pools"] if p["address"] in base}
    assert set(hor) == set(base), f"{panel_id}: horizon/baseline mismatch"
    meta = {
        "baseline_file": enrol_rel, "horizon_file": requery_rel,
        "raw_horizon_file": raw_rel,
        "baseline_at_utc": enrol.get("generated_at"),
        "horizon_fetch_started_utc": requery.get("fetch_started_at"),
        "horizon_label": requery.get("horizon"),
    }
    return meta, build_records(panel_id, base, hor, raw_attrs(raw_rel))


def snapshot_panel():
    latest = load("data/latest.json")
    follow = load("data/followup-20261211T181545Z.json")
    base = {p["address"]: {
                "symbol": p.get("symbol"), "name": p.get("name"),
                "base_token_id": (p.get("base_token_id") or "")
                    .removeprefix("solana_") or None,
                "reserve": p.get("reserve_in_usd"),
                "fdv": p.get("fdv_usd")}
            for p in latest["pools"] if p.get("dex") == "pumpswap"}
    hor = {p["address"]: {
               "found": p.get("found"), "reserve": p.get("reserve_in_usd"),
               "dex": p.get("dex_now"), "fdv": None,
               "destination": p.get("migrated_destination_pool_address"),
               "launchpad_completed": p.get("launchpad_completed"),
               "http_status": p.get("http_status"),
               "volume_h24": p.get("volume_h24_usd"),
               "tx_h24": p.get("tx_count_h24")}
           for p in follow["pools"] if p["address"] in base}
    assert set(hor) == set(base), "snapshot1: horizon/baseline mismatch"
    meta = {
        "baseline_file": "data/latest.json (frozen Snapshot 1, read-only)",
        "horizon_file": "data/followup-20261211T181545Z.json",
        "raw_horizon_file": "data/raw/followup-20261211T181545Z.json",
        "baseline_at_utc": latest.get("generated_at"),
        "horizon_fetch_started_utc": follow.get("fetch_started_at"),
        "horizon_label": "~65h followup; baseline pool ages are mixed "
                         "(cross-sectional cohorts), unlike the newborn "
                         "panels -- not pooled with them",
    }
    return meta, build_records(
        "snapshot1_followup", base, hor,
        raw_attrs("data/raw/followup-20261211T181545Z.json"))


def table(records, denominator_label):
    n = len(records)
    counts = collections.Counter(r["fate_class"] for r in records)
    assert sum(counts.values()) == n, (
        f"reconciliation failed {denominator_label}: "
        f"{sum(counts.values())} != {n}")
    out = {"denominator": n, "denominator_label": denominator_label,
           "classes": {}}
    for cls in CLASSES:
        rows = [r for r in records if r["fate_class"] == cls]
        entry = {
            "n": len(rows),
            "pct_of_denominator": fc.pct(len(rows), n),
            "pct_suppressed_n_lt_30": n < 30,
            "median_baseline_reserve_usd":
                fc.median([r["baseline_reserve_usd"] for r in rows]),
            "median_horizon_reserve_usd":
                fc.median([r["horizon_reserve_usd"] for r in rows]),
            "median_fdv_ratio":
                fc.median([r["fdv_ratio"] for r in rows]),
        }
        if cls == "still_indexed_near_zero_reserve_lt_1usd":
            entry["subreasons"] = dict(collections.Counter(
                r["near_zero_subreason"] for r in rows))
        out["classes"][cls] = entry
    out["memo_still_indexed_near_zero_incl_strong_pattern_n"] = (
        counts["lp_withdrawn_rug_like_strong_pattern"]
        + counts["still_indexed_near_zero_reserve_lt_1usd"])
    out["reconciliation"] = (
        f"sum(classes)={sum(counts.values())} == denominator={n}")
    return out


def examples(records, per_class=3):
    out = {}
    for cls in CLASSES:
        rows = sorted(
            (r for r in records if r["fate_class"] == cls),
            key=lambda r: -(r["baseline_reserve_usd"] or 0))[:per_class]
        out[cls] = [{
            "symbol": r["symbol"], "address": r["address"],
            "solscan": r["solscan"],
            "baseline_reserve_usd": r["baseline_reserve_usd"],
            "horizon_reserve_usd": r["horizon_reserve_usd"],
            "fdv_ratio": r["fdv_ratio"],
            "locked_liquidity_percentage_at_horizon":
                r["locked_liquidity_percentage_at_horizon"],
        } for r in rows]
    return out


def panel_summary(meta, records):
    at_risk = [r for r in records
               if (r["baseline_reserve_usd"] or 0) >= BASELINE_AT_RISK_USD]
    collapse = [r for r in at_risk
                if r["fate_class"] in (
                    "migrated_graduated_to_destination",
                    "not_indexed_anymore",
                    "lp_withdrawn_rug_like_strong_pattern",
                    "still_indexed_near_zero_reserve_lt_1usd",
                    "still_indexed_reserve_1_to_999usd",
                    "indeterminate_missing_fields")]
    near_zero_collapse = [r for r in at_risk
                          if r["found_at_horizon"]
                          and (r["horizon_reserve_usd"] is not None)
                          and r["horizon_reserve_usd"] < NEAR_ZERO_USD]
    return {
        **meta,
        "reserve_trajectory_medians_usd": {
            "all_pumpswap_baseline":
                fc.median([r["baseline_reserve_usd"] for r in records]),
            "all_pumpswap_horizon":
                fc.median([r["horizon_reserve_usd"] for r in records]),
            "baseline_ge_1000_baseline":
                fc.median([r["baseline_reserve_usd"] for r in at_risk]),
            "baseline_ge_1000_horizon":
                fc.median([r["horizon_reserve_usd"] for r in at_risk]),
            "collapse_to_lt_1_baseline":
                fc.median([r["baseline_reserve_usd"]
                           for r in near_zero_collapse]),
            "collapse_to_lt_1_horizon":
                fc.median([r["horizon_reserve_usd"]
                           for r in near_zero_collapse]),
        },
        "fate_all_pumpswap_at_baseline":
            table(records, "all pumpswap pools at baseline"),
        "fate_baseline_reserve_ge_1000usd":
            table(at_risk, "pumpswap pools with baseline reserve "
                           ">= $1,000 (reserve leg at risk)"),
        "fate_collapse_subset":
            table(collapse, "baseline >= $1,000 AND horizon reserve "
                            "< $1,000 / not indexed / destination "
                            "present (the collapse pools)"),
        "sensitivity_collapse_to_lt_1usd": {
            "n_baseline_ge_1000_to_horizon_lt_1usd": len(near_zero_collapse),
            "n_fdv_ratio_ge_0_1": sum(
                1 for r in near_zero_collapse
                if (r["fdv_ratio"] or 0) >= 0.1),
            "n_fdv_ratio_ge_0_5_strong_pattern_threshold": sum(
                1 for r in near_zero_collapse
                if (r["fdv_ratio"] or 0) >= FDV_PRESERVED_RATIO),
            "n_fdv_ratio_ge_0_9": sum(
                1 for r in near_zero_collapse
                if (r["fdv_ratio"] or 0) >= 0.9),
            "n_fdv_ratio_lt_0_1_price_crashed": sum(
                1 for r in near_zero_collapse
                if r["fdv_ratio"] is not None and r["fdv_ratio"] < 0.1),
            "locked_liquidity_buckets_at_horizon": dict(collections.Counter(
                locked_bucket(
                    r["locked_liquidity_percentage_at_horizon"])
                for r in near_zero_collapse)),
            "locked_liquidity_note":
                "Reported, not a classification criterion: the field's "
                "semantics for pumpswap are unverified in the collected "
                "data (100pct and near-zero values both occur among "
                "collapsed pools).",
        },
        "launchpad_field_check": {
            "n_launchpad_completed_true": sum(
                1 for r in records
                if r["launchpad_completed_at_horizon"] is True),
            "n_launchpad_completed_null": sum(
                1 for r in records
                if r["launchpad_completed_at_horizon"] is None),
            "n_destination_address_present": sum(
                1 for r in records
                if r["migrated_destination_pool_address"]),
            "note": "launchpad_details is null in the raw response for "
                    "pumpswap pools; null is structural, not a "
                    "'not graduated' observation.",
        },
        "example_pools_by_class": examples(records),
    }


def same_token_destination_search(records):
    """Cross-check: another collected pool for the same base token?"""
    index = load("data/collected-index.json")
    cols = {c: i for i, c in enumerate(index["columns"])}
    by_token = collections.defaultdict(list)
    destination_of = {}
    for row in index["pools"]:
        by_token[row[cols["base_token_id"]]].append(row)
        if row[cols["destination_address"]]:
            destination_of[row[cols["destination_address"]]] = row
    collapse = [r for r in records
                if (r["baseline_reserve_usd"] or 0) >= BASELINE_AT_RISK_USD
                and r["found_at_horizon"]
                and r["horizon_reserve_usd"] is not None
                and r["horizon_reserve_usd"] < NEAR_ZERO_USD]
    n_other, n_other_ge_1000, max_other = 0, 0, None
    for r in collapse:
        others = [row for row in by_token.get(r["base_token_id"], [])
                  if row[cols["address"]] != r["address"]]
        if others:
            n_other += 1
            reserves = [row[cols["reserve_in_usd"]] for row in others
                        if row[cols["reserve_in_usd"]] is not None]
            if reserves:
                m = max(reserves)
                max_other = m if max_other is None else max(max_other, m)
                if m >= BASELINE_AT_RISK_USD:
                    n_other_ge_1000 += 1
    return {
        "source": "data/collected-index.json (last observation per "
                  "collected pool; coverage = collected panels only, "
                  "not a live or complete destination search)",
        "n_collapse_to_lt_1usd_pools_checked": len(collapse),
        "n_with_another_collected_pool_same_base_token": n_other,
        "n_with_same_token_pool_reserve_ge_1000usd_at_last_observation":
            n_other_ge_1000,
        "max_same_token_other_pool_reserve_usd_at_last_observation":
            max_other,
        "n_pumpswap_pools_that_are_recorded_destination_of_a_"
        "graduated_birth_pool": sum(
            1 for r in records if r["address"] in destination_of),
        "note": "Same-token pools elsewhere in the collected data are "
                "themselves near-zero at last observation, so no "
                "liquidity destination is visible offline; that does "
                "not prove none exists on-chain.",
    }


def migrated_destination_context():
    d = load("data/migrated-destinations-20261212T063151Z.json")
    pools = d["pools"]
    return {
        "source": "data/migrated-destinations-20261212T063151Z.json",
        "what": "22 graduated birth pools from Snapshot 1 followup "
                "(pump-fun / meteora-dbc) and their recorded "
                "destination pools, queried 2026-12-12T06:31:51Z. "
                "Context only -- these birth pools are not pumpswap "
                "pools and are in no fate denominator.",
        "destination_dex_counts": dict(collections.Counter(
            p["dex"] for p in pools)),
        "n_destinations_found": sum(1 for p in pools if p["found"]),
        "n_destinations_active_alive":
            sum(1 for p in pools if p["active_alive"]),
        "median_destination_reserve_usd":
            fc.median([p["reserve_in_usd"] for p in pools if p["found"]]),
        "median_destination_age_days":
            fc.median([p.get("age_days_at_query") for p in pools]),
        "note": "PumpSwap is a graduation destination venue; even "
                "recorded destinations are mostly near-zero reserve "
                "days later. Counts only (n=22 < 30, no % headline).",
    }


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--dry-run", action="store_true",
                    help="print reconciliation + copy-ready text, "
                         "write nothing")
    args = ap.parse_args()
    sha = fc.check_latest_frozen()

    panels = {}
    records_by_panel = {}
    specs = [
        ("newborn_w1_1h", "data/newborn-enrol-20261212T062941Z.json",
         "data/newborn-requery-1h-20261212T072943Z.json",
         "data/raw/newborn-requery-1h-20261212T072943Z.json"),
        ("newborn_w1_24h", "data/newborn-enrol-20261212T062941Z.json",
         "data/newborn-requery-24h-20261213T063000Z.json",
         "data/raw/newborn-requery-24h-20261213T063000Z.json"),
        ("newborn_w2_1h", "data/newborn2-enrol-20261212T083600Z.json",
         "data/newborn2-requery-1h-20261212T093608Z.json",
         "data/raw/newborn2-requery-1h-20261212T093608Z.json"),
        ("newborn_w2_24h", "data/newborn2-enrol-20261212T083600Z.json",
         "data/newborn2-requery-24h-20261213T083630Z.json",
         "data/raw/newborn2-requery-24h-20261213T083630Z.json"),
    ]
    # +72h panels land later (15 Dec); include each window once its
    # re-query file exists, never before.
    for panel_id, enrol_rel, prefix in (
            ("newborn_w1_72h", "data/newborn-enrol-20261212T062941Z.json",
             "newborn"),
            ("newborn_w2_72h", "data/newborn2-enrol-20261212T083600Z.json",
             "newborn2")):
        hits = sorted(glob.glob(os.path.join(
            fc.REPO, f"data/{prefix}-requery-72h-*.json")))
        if hits:
            rel = os.path.relpath(hits[-1], fc.REPO)
            specs.append((panel_id, enrol_rel, rel,
                          "data/raw/" + os.path.basename(rel)))
    for panel_id, enrol_rel, requery_rel, raw_rel in specs:
        meta, records = newborn_panel(panel_id, enrol_rel, requery_rel,
                                      raw_rel)
        records_by_panel[panel_id] = records
        panels[panel_id] = panel_summary(meta, records)

    w1 = {r["address"] for r in records_by_panel["newborn_w1_1h"]}
    w2 = {r["address"] for r in records_by_panel["newborn_w2_1h"]}
    pooled = records_by_panel["newborn_w1_1h"] + records_by_panel["newborn_w2_1h"]
    records_by_panel["newborn_pooled_1h"] = pooled
    panels["newborn_pooled_1h"] = panel_summary({
        "baseline_file": "W1 + W2 enrolment files (see per-window panels)",
        "horizon_file": "W1 + W2 +1h re-query files",
        "raw_horizon_file": "W1 + W2 raw +1h files",
        "baseline_at_utc": "2026-12-12T06:29:41Z and 2026-12-12T08:36:00Z",
        "horizon_fetch_started_utc": None,
        "horizon_label": "+1h, pooled over two enrolment windows ~2h "
                         "apart on one morning; per-window panels are "
                         "the primary evidence",
        "address_overlap_between_windows": len(w1 & w2),
    }, pooled)

    meta, records = snapshot_panel()
    records_by_panel["snapshot1_followup"] = records
    panels["snapshot1_followup"] = panel_summary(meta, records)

    pooled_collapse = panels["newborn_pooled_1h"]["fate_collapse_subset"]
    pooled_at_risk = panels["newborn_pooled_1h"][
        "fate_baseline_reserve_ge_1000usd"]
    w1_24_collapse = panels["newborn_w1_24h"]["fate_collapse_subset"]
    w2_24_collapse = panels["newborn_w2_24h"]["fate_collapse_subset"]
    pc = pooled_collapse["classes"]
    wc = w1_24_collapse["classes"]
    w2c = w2_24_collapse["classes"]
    copy_ready = (
        f"PumpSwap fate table (existing collected data only, 0 new API "
        f"calls). Pooled newborn windows at +1h: "
        f"{pooled_at_risk['denominator']} PumpSwap pools enrolled with "
        f"reserve >= $1,000; {pooled_collapse['denominator']} of them "
        f"collapsed below $1,000 within the hour. Of those "
        f"{pooled_collapse['denominator']}: "
        f"{pc['lp_withdrawn_rug_like_strong_pattern']['n']} show the "
        f"strong LP-withdrawal pattern (reserve >= $1,000 -> < $1, "
        f"still indexed, no destination, FDV preserved -- consistent "
        f"with proportional LP removal, not an on-chain-proven rug), "
        f"{pc['still_indexed_near_zero_reserve_lt_1usd']['n']} are "
        f"still indexed near-zero without that signature (FDV crashed "
        f"with reserve: sell-off-consistent), "
        f"{pc['still_indexed_reserve_1_to_999usd']['n']} are still "
        f"indexed at $1-$999, "
        f"{pc['migrated_graduated_to_destination']['n']} have a "
        f"recorded migration destination and "
        f"{pc['not_indexed_anymore']['n']} are no longer indexed. "
        f"Window 1 at +24h: {w1_24_collapse['denominator']} collapsed, "
        f"{wc['lp_withdrawn_rug_like_strong_pattern']['n']} strong "
        f"pattern, "
        f"{wc['still_indexed_near_zero_reserve_lt_1usd']['n']} "
        f"near-zero without it, "
        f"{wc['still_indexed_reserve_1_to_999usd']['n']} at $1-$999, "
        f"0 destination, 0 de-indexed. Window 2 at +24h: "
        f"{w2_24_collapse['denominator']} collapsed, "
        f"{w2c['lp_withdrawn_rug_like_strong_pattern']['n']} strong "
        f"pattern, "
        f"{w2c['still_indexed_near_zero_reserve_lt_1usd']['n']} "
        f"near-zero without it, "
        f"{w2c['still_indexed_reserve_1_to_999usd']['n']} at $1-$999, "
        f"0 destination, 0 de-indexed. '0 graduation-flagged' is "
        f"structural: launchpad_details is null for every PumpSwap "
        f"pool in the raw data (destination venue, not a launchpad), "
        f"so the flag cannot ascertain a destination either way; a "
        f"same-token search over all collected pools also finds no "
        f"destination holding >= $1,000. Who removed the liquidity, "
        f"and whether that was a rug, is not ascertained without "
        f"on-chain transaction tracing, which the collected data "
        f"does not contain."
    )

    now = fc.now()
    out = {
        "kind": "pumpswap_fate_table",
        "generated_at": fc.iso(now),
        "generated_at_wib": fc.iso_wib(now),
        "api_calls_this_run": 0,
        "liveness": "derived_analysis_of_static_snapshots_not_live",
        "definition": (
            "Fate of PumpSwap pools between baseline and horizon, "
            "mutually exclusive classes by precedence: destination "
            "present > not indexed > strong LP-withdrawal pattern "
            "(baseline >= $1,000, horizon < $1, still indexed on "
            "pumpswap, no destination, FDV ratio >= 0.5) > still "
            "indexed near-zero (< $1) > still indexed $1-$999 > "
            "still indexed >= $1,000 > indeterminate. Denominators: "
            "all pumpswap at baseline; baseline reserve >= $1,000; "
            "collapse subset (baseline >= $1,000 and horizon "
            "< $1,000 / not indexed / destination). % suppressed "
            "when denominator < 30 (repo rule)."),
        "class_definitions": DEFINITIONS,
        "evidence_strength_by_class": EVIDENCE_STRENGTH,
        "thresholds": {
            "near_zero_usd": NEAR_ZERO_USD,
            "baseline_at_risk_usd": BASELINE_AT_RISK_USD,
            "fdv_preserved_ratio": FDV_PRESERVED_RATIO,
        },
        "panels": panels,
        "same_token_destination_search_pooled_1h":
            same_token_destination_search(pooled),
        "same_token_destination_search_w1_24h":
            same_token_destination_search(
                records_by_panel["newborn_w1_24h"]),
        "same_token_destination_search_w2_24h":
            same_token_destination_search(
                records_by_panel["newborn_w2_24h"]),
        "migrated_destination_context": migrated_destination_context(),
        "caveats": [
            "No on-chain transaction tracing in the collected data: "
            "LP-withdrawal is a price/reserve signature, not a traced "
            "removal; 'rug' (intent/harm) is never claimed.",
            "launchpad_details/graduation flag is structurally null "
            "for pumpswap pools, so migration absence is weak "
            "evidence; the same-token collected-pool search is the "
            "only offline cross-check and covers collected panels "
            "only, at last observation.",
            "FDV ratio uses CoinGecko fdv_usd at baseline and horizon; "
            "wash volume and stale pricing in dust pools can distort "
            "it, hence the 0.1/0.5/0.9 sensitivity counts.",
            "locked_liquidity_percentage semantics unverified for "
            "pumpswap; reported per pool, never a criterion.",
            "Two newborn windows ~2h apart on one morning (12 Dec "
            "2026); Snapshot 1 baseline ages are mixed. Small-n "
            "panels are counts, not precise rates.",
            "Reserve is CoinGecko reserve_in_usd for the pool address "
            "only; liquidity for the same token elsewhere on-chain "
            "outside collected panels is invisible here.",
        ],
        "copy_ready_text": copy_ready,
        "original_snapshot_sha256": sha,
        "pools": [r for panel_id in (
            "newborn_w1_1h", "newborn_w1_24h", "newborn_w2_1h",
            "newborn_w2_24h",
            "snapshot1_followup") for r in records_by_panel[panel_id]],
    }

    for panel_id, panel in panels.items():
        for key in ("fate_all_pumpswap_at_baseline",
                    "fate_baseline_reserve_ge_1000usd",
                    "fate_collapse_subset"):
            t = panel[key]
            counts = {c: t["classes"][c]["n"] for c in CLASSES}
            print(f"RECONCILE {panel_id} {key}: "
                  f"sum={sum(counts.values())} "
                  f"denominator={t['denominator']} {counts}")
            assert sum(counts.values()) == t["denominator"]
    print(copy_ready)
    if args.dry_run:
        print("DRY RUN: nothing written")
        return 0
    path = os.path.join(fc.DATA, "pumpswap-fate.json")
    with open(path, "w") as f:
        json.dump(out, f, indent=2, ensure_ascii=False)
        f.write("\n")
    print(f"wrote {path}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
