#!/usr/bin/env python3
"""Independent recount of the collected summary + index (0 API calls).

Recomputes distinct pools/mints/observations, cross-sectional distinct,
venue counts, graduation routes, destination status and the same-method
snapshot history directly from the per-pool panels in data/, without
importing the builder, and checks data/collected-summary.json +
data/collected-index.json against that recount. Also checks the site
mirrors are byte-identical, the source list matches the panels on disk
(a stale index after a new refresh/newborn run fails here), and
data/latest.json is still the frozen sha.

Usage: python3 scripts/verify_collected.py -> RESULT: ALL OK / FAIL
"""
import glob
import hashlib
import json
import os
import statistics
import sys

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FAIL = []
EXCLUDE = {"panels-manifest.json", "pooled-sensitivity.json",
           "newborn-venue-split.json", "pumpswap-fate.json",
           "collected-summary.json", "collected-index.json"}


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


def alive(row):
    vals = [row.get(k) for k in
            ("reserve_in_usd", "volume_h24_usd", "tx_count_h24")]
    if not all(isinstance(v, (int, float)) for v in vals):
        return None
    return vals[0] >= 1000 and vals[1] >= 10 and vals[2] >= 2


def main():
    check("latest.json frozen sha",
          sha256(os.path.join(REPO, "data/latest.json"))
          == "59aeac036e94132c3e6fd04d462d466aa358501469aa9d17371905cbca5dcf87")
    summary = load("data/collected-summary.json")
    index = load("data/collected-index.json")
    for name in ("collected-summary.json", "collected-index.json"):
        check("site mirror byte-identical: " + name,
              sha256(os.path.join(REPO, "data", name))
              == sha256(os.path.join(REPO, "site/data", name)))

    files = []
    for path in sorted(glob.glob(os.path.join(REPO, "data/*.json"))):
        if os.path.basename(path) in EXCLUDE:
            continue
        with open(path) as f:
            panel = json.load(f)
        if isinstance(panel.get("pools"), list) or isinstance(
                panel.get("migrated_destinations"), list):
            files.append(path)
    rels = [os.path.relpath(p, REPO) for p in files]
    check("summary sources match panels on disk (not stale)",
          [s["file"] for s in summary["sources"]] == rels, rels)
    check("index sources match panels on disk",
          [s["file"] for s in index["sources"]] == rels)

    addrs, mints, cross, venues = set(), set(), set(), {}
    observations = 0
    graduated, route_src, dest_obs = set(), {}, {}
    history = []
    last_seen = {}
    for path, rel in zip(files, rels):
        panel = load(rel)
        base = os.path.basename(path)
        rows = [r for r in (panel.get("pools") or [])
                + (panel.get("migrated_destinations") or [])
                if isinstance(r, dict) and r.get("address")]
        srcs = [s for s in summary["sources"] if s["file"] == rel]
        check("source row count " + rel,
              bool(srcs) and srcs[0]["n_rows"] == len(rows),
              "%s vs %d" % (srcs[0]["n_rows"] if srcs else "missing",
                            len(rows)))
        is_cross = (base == "latest.json" or base.startswith("replication")
                    or base.startswith("refresh-"))
        if is_cross:
            windows = [(c.get("id"), c.get("min_pool_created_at"),
                        c.get("max_pool_created_at"))
                       for c in panel.get("cohorts") or []]

            def cid(row, windows=windows):
                if row.get("cohort_id"):
                    return row["cohort_id"]
                created = row.get("pool_created_at")
                for i, lo, hi in windows:
                    if created and lo and hi and lo <= created <= hi:
                        return i
                return None

            kn = {}
            for want in ("0-1h", "1-6h"):
                sel = [r for r in panel.get("pools") or [] if cid(r) == want]
                kn[want] = (sum(1 for r in sel if alive(r)), len(sel))
            history.append((panel.get("generated_at"), rel,
                            len(panel.get("pools") or []), kn))
        for row in rows:
            observations += 1
            addr = row["address"]
            addrs.add(addr)
            if row.get("base_token_id"):
                mints.add(row["base_token_id"].removeprefix("solana_"))
            if is_cross:
                cross.add(addr)
            dex = row.get("dex") or row.get("dex_now") or row.get("original_dex")
            if dex:
                venues.setdefault(dex, set()).add(addr)
            seen = row.get("fetched_at") or panel.get("generated_at")
            if seen and (addr not in last_seen or seen >= last_seen[addr][0]):
                last_seen[addr] = (seen, row)
            if row.get("launchpad_completed") is True:
                graduated.add(addr)
                dest = row.get("migrated_destination_pool_address")
                if dest:
                    route_src[addr] = (row.get("enrolment_dex")
                                       or row.get("original_dex") or dex,
                                       dest)
            if base.startswith("migrated-destinations"):
                dest_obs[addr] = row
        for row in panel.get("migrated_destinations") or []:
            if isinstance(row, dict) and row.get("address"):
                dest_obs[row["address"]] = row

    t = summary["totals"]
    check("distinct pools", t["distinct_pools"] == len(addrs), len(addrs))
    check("distinct base tokens", t["distinct_base_tokens"] == len(mints),
          len(mints))
    check("observation rows", t["observation_rows"] == observations,
          observations)
    check("cross-sectional distinct",
          t["cross_sectional_distinct_pools"] == len(cross), len(cross))
    check("venue count", t["n_venues"] == len(venues), len(venues))
    check("venue distinct-pool counts",
          {v["dex"]: v["distinct_pools"] for v in summary["venues"]}
          == {d: len(a) for d, a in venues.items()})
    check("graduated distinct", t["n_graduated_distinct"] == len(graduated),
          len(graduated))

    routes, dest_alive, dest_reserves, dest_found = {}, 0, [], 0
    for birth_dex, dest in route_src.values():
        drow = dest_obs.get(dest)
        ddex = (drow.get("dex") or drow.get("dex_now")) if drow else None
        key = (birth_dex or "unknown", ddex or "not queried")
        routes[key] = routes.get(key, 0) + 1
        if drow is not None and drow.get("found") is not False:
            dest_found += 1
            if alive(drow):
                dest_alive += 1
            if isinstance(drow.get("reserve_in_usd"), (int, float)):
                dest_reserves.append(drow["reserve_in_usd"])
    mig = summary["migration"]
    check("migration routes",
          {(r["birth_dex"], r["destination_dex"]): r["n_birth_pools"]
           for r in mig["routes"]} == routes, routes)
    check("destinations with traced birth pool",
          mig["n_birth_pools_with_destination"] == len(route_src),
          len(route_src))
    check("destinations found / alive at query",
          mig["n_destinations_found_at_query"] == dest_found
          and mig["n_destinations_active_alive_at_query"] == dest_alive,
          "%d found, %d alive" % (dest_found, dest_alive))
    check("median destination reserve",
          mig["median_destination_reserve_usd"]
          == round(statistics.median(dest_reserves), 4),
          statistics.median(dest_reserves))

    history.sort()
    check("snapshot history length",
          len(summary["snapshot_history"]) == len(history), len(history))
    for entry, (gen, rel, n, kn) in zip(summary["snapshot_history"], history):
        (k0, n0), (k1, n1) = kn["0-1h"], kn["1-6h"]
        check("history " + rel,
              entry["generated_at"] == gen and entry["n"] == n
              and (entry["k_0_1h"], entry["n_0_1h"]) == (k0, n0)
              and (entry["k_1_6h"], entry["n_1_6h"]) == (k1, n1)
              and entry["delta_1h_pp"]
              == round(100 * k0 / n0 - 100 * k1 / n1, 2),
              entry["delta_1h_pp"])

    cols = index["columns"]
    idx = {row[cols.index("address")]: row for row in index["pools"]}
    check("index rows = distinct pools",
          len(index["pools"]) == len(addrs) and set(idx) == addrs)
    check("index totals match summary", index["totals"] == t)
    bad = 0
    for addr, (seen, row) in last_seen.items():
        entry = idx[addr]
        if entry[cols.index("last_seen_at")] != seen:
            bad += 1
        elif entry[cols.index("active_alive_last")] != alive(row):
            bad += 1
        elif entry[cols.index("graduated")] != (addr in graduated):
            bad += 1
    check("index last-observation status recount", bad == 0,
          "%d mismatches" % bad)
    dest_bad = sum(1 for addr, (birth_dex, dest) in route_src.items()
                   if idx[addr][cols.index("destination_address")] != dest)
    check("index destination links", dest_bad == 0, "%d mismatches" % dest_bad)
    check("index mints are bare mints (no solana_ prefix)",
          all(not (row[cols.index("base_token_id")] or "").startswith("solana_")
              for row in index["pools"]))
    check("no LIVE claim in summary/index liveness",
          "not_live" in summary["liveness"]
          and "not_live" in index["liveness"])

    print("RESULT: " + ("ALL OK" if not FAIL else "FAIL (%s)" % ", ".join(FAIL)))
    return 1 if FAIL else 0


if __name__ == "__main__":
    sys.exit(main())
