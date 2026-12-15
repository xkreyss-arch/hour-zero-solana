#!/usr/bin/env python3
"""Build the collected-pool summary + searchable index (0 API calls).

Derived, additive panel (competitive slice, 13 Dec 2026). Reads every
collected per-pool panel in data/*.json (frozen Snapshot 1 included,
never written) and derives:

  data/collected-summary.json  (+ site/data/ mirror, byte-identical)
    totals (distinct pools / mints / observations / cross-sectional
    distinct), venue (CoinGecko dex id) distinct-pool counts,
    graduation -> migration-destination routes, and the same-method
    snapshot / refresh history (stamp, n, delta-1h) so refresh cadence
    is visible on the page, not just claimed.
  data/collected-index.json    (+ site/data/ mirror, byte-identical)
    one compact row per distinct collected pool for the on-page
    "check a collected pool" search. This is a precomputed index over
    pools Hour Zero already collected -- NOT a live checker and NOT
    any-pool-on-Solana coverage. The page labels it as such; a pool
    absent from the index was simply not in our collected slices.

Every figure is recomputed from per-pool rows; stored summary blocks
and stored active_alive flags are ignored. Active-Alive = reserve
>= $1,000 AND volume_h24 >= $10 AND tx_count_h24 >= 2.

Re-run after any new panel lands (refresh, newborn horizon,
followup2); scripts/verify_collected.py fails if the summary's source
list no longer matches the panels on disk, so a stale index cannot
ship silently.

Usage: python3 scripts/build_collected_index.py
"""
import glob
import json
import os
import statistics
from datetime import datetime, timezone

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(REPO, "data")
SITE_DATA = os.path.join(REPO, "site", "data")

# Derived/analysis files with no per-pool observation rows of their own.
EXCLUDE = {"panels-manifest.json", "pooled-sensitivity.json",
           "newborn-venue-split.json", "pumpswap-fate.json",
           "collected-summary.json", "collected-index.json"}


def active_alive(row):
    r, v, t = (row.get("reserve_in_usd"), row.get("volume_h24_usd"),
               row.get("tx_count_h24"))
    if not all(isinstance(x, (int, float)) for x in (r, v, t)):
        return None
    return r >= 1000 and v >= 10 and t >= 2


def dex_of(row):
    return row.get("dex") or row.get("dex_now") or row.get("original_dex")


def source_files():
    """Collected per-pool panels only: derived analyses that happen to
    sit in data/ (no pools/migrated_destinations rows) are not sources."""
    out = []
    for path in sorted(glob.glob(os.path.join(DATA, "*.json"))):
        if os.path.basename(path) in EXCLUDE:
            continue
        with open(path) as f:
            panel = json.load(f)
        if isinstance(panel.get("pools"), list) or isinstance(
                panel.get("migrated_destinations"), list):
            out.append(path)
    return out


def rows_of(panel):
    rows = []
    if isinstance(panel.get("pools"), list):
        rows.extend(panel["pools"])
    if isinstance(panel.get("migrated_destinations"), list):
        rows.extend(panel["migrated_destinations"])
    return [r for r in rows if isinstance(r, dict) and r.get("address")]


def cohort_kn(panel):
    """(k, n) Active-Alive in the 0-1h and 1-6h birth slices.

    Replication/refresh rows carry cohort_id. Snapshot 1 rows do not;
    assign by the snapshot's own cohort pool_created_at windows (the
    same rule app.js uses, reproducing the file's cohort counts)."""
    pools = panel.get("pools") or []
    windows = [(c.get("id"), c.get("min_pool_created_at"),
                c.get("max_pool_created_at"))
               for c in panel.get("cohorts") or []]

    def cohort_id(row):
        if row.get("cohort_id"):
            return row["cohort_id"]
        created = row.get("pool_created_at")
        if created:
            for cid, lo, hi in windows:
                if lo and hi and lo <= created <= hi:
                    return cid
        return None

    out = {}
    for cid in ("0-1h", "1-6h"):
        rows = [r for r in pools if cohort_id(r) == cid]
        out[cid] = (sum(1 for r in rows if active_alive(r)), len(rows))
    return out


def main():
    pools = {}          # address -> aggregate
    observations = 0
    sources = []
    cross_sectional = set()
    venue_pools = {}    # dex id -> set(address)
    history = []        # same-method snapshots, chronological
    # birth address -> (birth dex, destination address) at graduation
    routes_src = {}
    # destination address -> destination observation row (query time)
    dest_obs = {}

    for path in source_files():
        rel = os.path.relpath(path, REPO)
        with open(path) as f:
            panel = json.load(f)
        generated = panel.get("generated_at")
        rows = rows_of(panel)
        sources.append({"file": rel, "generated_at": generated,
                        "n_rows": len(rows)})
        base = os.path.basename(path)
        is_cross = (base == "latest.json" or base.startswith("replication")
                    or base.startswith("refresh-"))
        if is_cross:
            label = {"latest.json": "Snapshot 1"}.get(base)
            if label is None and base.startswith("replication2"):
                label = "Replication 2"
            elif label is None and base.startswith("replication"):
                label = "Replication 1"
            elif label is None:
                label = "Refresh"
            kn = cohort_kn(panel)
            (k0, n0), (k1, n1) = kn["0-1h"], kn["1-6h"]
            history.append({
                "label": label, "file": rel, "generated_at": generated,
                "n": len(panel.get("pools") or []),
                "k_0_1h": k0, "n_0_1h": n0, "k_1_6h": k1, "n_1_6h": n1,
                "delta_1h_pp": (round(100 * k0 / n0 - 100 * k1 / n1, 2)
                                if n0 and n1 else None),
            })
        for row in rows:
            observations += 1
            addr = row["address"]
            if is_cross:
                cross_sectional.add(addr)
            dex = dex_of(row)
            if dex:
                venue_pools.setdefault(dex, set()).add(addr)
            seen_at = row.get("fetched_at") or generated
            agg = pools.setdefault(addr, {
                "address": addr, "symbol": None, "name": None,
                "base_token_id": None, "dexes": set(), "observations": 0,
                "first_seen_at": None, "last_seen_at": None,
                "last": None, "graduated": False,
                "destination_address": None,
            })
            agg["observations"] += 1
            if row.get("symbol"):
                agg["symbol"] = row["symbol"]
            if row.get("name"):
                agg["name"] = row["name"]
            if row.get("base_token_id"):
                # CoinGecko id is "solana_<mint>"; store the mint itself
                # so search-by-mint and Solscan token links are correct.
                agg["base_token_id"] = row["base_token_id"].removeprefix(
                    "solana_")
            if dex:
                agg["dexes"].add(dex)
            if seen_at:
                if agg["first_seen_at"] is None or seen_at < agg["first_seen_at"]:
                    agg["first_seen_at"] = seen_at
                if agg["last_seen_at"] is None or seen_at >= agg["last_seen_at"]:
                    agg["last_seen_at"] = seen_at
                    agg["last"] = {
                        "dex": dex, "seen_at": seen_at, "source_file": rel,
                        "reserve_in_usd": row.get("reserve_in_usd"),
                        "volume_h24_usd": row.get("volume_h24_usd"),
                        "tx_count_h24": row.get("tx_count_h24"),
                        "active_alive": active_alive(row),
                        "found": row.get("found"),
                    }
            if row.get("launchpad_completed") is True:
                agg["graduated"] = True
                dest = row.get("migrated_destination_pool_address")
                if dest:
                    agg["destination_address"] = dest
                    birth_dex = (row.get("enrolment_dex")
                                 or row.get("original_dex") or dex)
                    routes_src[addr] = (birth_dex, dest)
            # Destination-query observations: the migrated-destinations
            # panel's pools and newborn re-queries' migrated_destinations.
            if base.startswith("migrated-destinations"):
                dest_obs[addr] = row
        for row in panel.get("migrated_destinations") or []:
            if isinstance(row, dict) and row.get("address"):
                dest_obs[row["address"]] = row

    history.sort(key=lambda h: h["generated_at"] or "")
    refreshes = [h for h in history if h["label"] == "Refresh"]
    intervals_h = []
    for prev, cur in zip(refreshes, refreshes[1:]):
        t0 = datetime.fromisoformat(prev["generated_at"].replace("Z", "+00:00"))
        t1 = datetime.fromisoformat(cur["generated_at"].replace("Z", "+00:00"))
        intervals_h.append(round((t1 - t0).total_seconds() / 3600, 2))

    # Migration routes: birth venue -> destination venue, distinct
    # birth pools. Destination venue/alive/reserve from the destination
    # query observation (mixed horizons: newborn +1h destinations and
    # the 22 followup destinations queried 12 Dec -- counts only).
    route_counts = {}
    dest_alive = 0
    dest_reserves = []
    dest_found = 0
    for birth_addr, (birth_dex, dest_addr) in routes_src.items():
        dest_row = dest_obs.get(dest_addr)
        dest_dex = dex_of(dest_row) if dest_row else None
        key = (birth_dex or "unknown", dest_dex or "not queried")
        route_counts[key] = route_counts.get(key, 0) + 1
        if dest_row is not None and dest_row.get("found") is not False:
            dest_found += 1
            if active_alive(dest_row):
                dest_alive += 1
            if isinstance(dest_row.get("reserve_in_usd"), (int, float)):
                dest_reserves.append(dest_row["reserve_in_usd"])
    routes = [{"birth_dex": b, "destination_dex": d, "n_birth_pools": n}
              for (b, d), n in sorted(route_counts.items(),
                                      key=lambda kv: -kv[1])]

    # Compact array rows (columns named in the payload) so the lazy-
    # loaded index stays small enough for a phone on first search.
    columns = ["address", "symbol", "name", "base_token_id", "dexes",
               "observations", "first_seen_at", "last_seen_at", "last_dex",
               "last_source_file", "reserve_in_usd", "volume_h24_usd",
               "tx_count_h24", "active_alive_last", "found_last",
               "graduated", "destination_address", "destination_dex"]
    def num(x):
        return round(x, 2) if isinstance(x, (int, float)) else x
    index_rows = []
    for addr in sorted(pools):
        agg = pools[addr]
        last = agg["last"] or {}
        dest = agg["destination_address"]
        dest_agg = pools.get(dest) if dest else None
        index_rows.append([
            addr, agg["symbol"], agg["name"], agg["base_token_id"],
            "|".join(sorted(agg["dexes"])), agg["observations"],
            agg["first_seen_at"], agg["last_seen_at"], last.get("dex"),
            last.get("source_file"), num(last.get("reserve_in_usd")),
            num(last.get("volume_h24_usd")), last.get("tx_count_h24"),
            last.get("active_alive"), last.get("found"),
            agg["graduated"], dest,
            (sorted(dest_agg["dexes"])[0]
             if dest_agg and dest_agg["dexes"] else None),
        ])

    derived_at = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    totals = {
        "distinct_pools": len(pools),
        "distinct_base_tokens": len({p["base_token_id"] for p in pools.values()
                                     if p["base_token_id"]}),
        "observation_rows": observations,
        "cross_sectional_distinct_pools": len(cross_sectional),
        "n_venues": len(venue_pools),
        "n_graduated_distinct": sum(1 for p in pools.values() if p["graduated"]),
    }
    summary = {
        "kind": "collected_summary",
        "generated_at": derived_at,
        "derived_at_utc": derived_at,
        "liveness": "derived_from_static_snapshots_not_live",
        "definition": "Active-Alive = reserve >= $1,000 AND volume_h24 "
                      ">= $10 AND tx_count_h24 >= 2, recomputed from "
                      "per-pool rows (stored flags/summaries ignored).",
        "note": "Distinct pools = distinct pool addresses across every "
                "collected panel below (re-queried pools counted once); "
                "observation rows count repeats. Cross-sectional "
                "distinct = Snapshot 1 + replications + refreshes only. "
                "Venue = CoinGecko dex id where a pool trades, not a "
                "launchpad and not a Solana program id (program ids are "
                "not in the collected data). The searchable index covers "
                "only these collected pools at their last observation; "
                "it is not a live checker.",
        "totals": totals,
        "venues": [{"dex": dex, "distinct_pools": len(addrs)}
                   for dex, addrs in sorted(venue_pools.items(),
                                            key=lambda kv: -len(kv[1]))],
        "migration": {
            "n_birth_pools_with_destination": len(routes_src),
            "n_destinations_found_at_query": dest_found,
            "n_destinations_active_alive_at_query": dest_alive,
            "median_destination_reserve_usd": (
                round(statistics.median(dest_reserves), 4)
                if dest_reserves else None),
            "routes": routes,
            "horizon_note": "Destination status at destination-query "
                            "time, mixed horizons (newborn "
                            "+1h/+24h/+72h destinations; 22 followup "
                            "destinations queried 12 Dec). Counts only.",
        },
        "snapshot_history": history,
        "refresh_intervals_hours": intervals_h,
        "sources": sources,
    }
    index = {
        "kind": "collected_pool_index",
        "generated_at": derived_at,
        "derived_at_utc": derived_at,
        "liveness": "precomputed_index_of_collected_pools_not_live",
        "note": summary["note"],
        "totals": totals,
        "sources": sources,
        "columns": columns,
        "pools": index_rows,
    }
    for name, payload in (("collected-summary.json", summary),
                          ("collected-index.json", index)):
        text = json.dumps(payload, indent=1 if name.endswith("summary.json") else None,
                          separators=None if name.endswith("summary.json") else (",", ":"),
                          ensure_ascii=False) + "\n"
        for folder in (DATA, SITE_DATA):
            with open(os.path.join(folder, name), "w") as f:
                f.write(text)
        print("wrote data/%s + site/data/%s (%d bytes)"
              % (name, name, len(text)))
    print("distinct pools=%d mints=%d observations=%d cross-sectional=%d "
          "venues=%d graduated=%d routes=%s refresh intervals h=%s"
          % (totals["distinct_pools"], totals["distinct_base_tokens"],
             observations, len(cross_sectional), len(venue_pools),
             totals["n_graduated_distinct"],
             [(r["birth_dex"], r["destination_dex"], r["n_birth_pools"])
              for r in routes], intervals_h))


if __name__ == "__main__":
    main()
