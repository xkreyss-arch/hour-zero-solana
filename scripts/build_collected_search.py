#!/usr/bin/env python3
"""Build site/data/collected-search.json: a trimmed copy of the collected-pool
index for the client-side "Search collected pools" UI.

Source of truth stays data/collected-index.json (mirrored byte-identical to
site/data/collected-index.json by build_collected_index.py and checked by
verify_collected.py). This script only derives a smaller search file from
that mirror: it drops fields the search UI never shows (dexes -- identical
to last_dex in every row; last_source_file), stores timestamps as epoch
seconds, booleans as 1/0/null, and nulls a name that is exactly
"<symbol> / SOL" (the UI reconstructs it). No pool is added, removed or
re-valued. Re-run after every build_collected_index.py run; the UI falls
back to the full index if this file is missing.

Usage: python3 scripts/build_collected_search.py
"""
import json
import os
from datetime import datetime, timezone

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(REPO, "site", "data", "collected-index.json")
DST = os.path.join(REPO, "site", "data", "collected-search.json")

KEEP = ["address", "symbol", "name", "base_token_id", "observations",
        "first_seen_at", "last_seen_at", "last_dex", "reserve_in_usd",
        "volume_h24_usd", "tx_count_h24", "active_alive_last", "found_last",
        "graduated", "destination_address", "destination_dex"]


def epoch(iso):
    if not iso:
        return None
    return int(datetime.strptime(iso, "%Y-%m-%dT%H:%M:%SZ")
               .replace(tzinfo=timezone.utc).timestamp())


def flag(v):
    return None if v is None else (1 if v else 0)


def main():
    with open(SRC) as f:
        index = json.load(f)
    cols = {name: i for i, name in enumerate(index["columns"])}
    pools = []
    for row in index["pools"]:
        def v(name):
            return row[cols[name]]
        name = v("name")
        if name is not None and name == (v("symbol") or "") + " / SOL":
            name = None  # UI reconstructs "<symbol> / SOL"
        pools.append([
            v("address"), v("symbol"), name, v("base_token_id"),
            v("observations"), epoch(v("first_seen_at")),
            epoch(v("last_seen_at")), v("last_dex"), v("reserve_in_usd"),
            v("volume_h24_usd"), v("tx_count_h24"),
            flag(v("active_alive_last")), flag(v("found_last")),
            flag(v("graduated")), v("destination_address"),
            v("destination_dex"),
        ])
    out = {
        "kind": "trimmed_search_copy_of_collected_index_not_live",
        "generated_at": index.get("generated_at"),
        "derived_from": "data/collected-index.json",
        "note": ("Search-only trim of the collected-pool index: same pools, "
                 "same last-observation values; dexes/last_source_file "
                 "dropped, timestamps as epoch seconds, flags as 1/0/null, "
                 "name null means '<symbol> / SOL'. Collected data, not a "
                 "live checker."),
        "columns": KEEP,
        "pools": pools,
    }
    with open(DST, "w") as f:
        json.dump(out, f, separators=(",", ":"), ensure_ascii=False)
        f.write("\n")
    print("wrote %s: %d pools, %d bytes (source %d bytes)"
          % (os.path.relpath(DST, REPO), len(pools), os.path.getsize(DST),
             os.path.getsize(SRC)))


if __name__ == "__main__":
    main()
