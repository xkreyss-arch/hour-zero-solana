#!/usr/bin/env python3
"""Hour Zero — SECOND longitudinal re-check plumbing (for ~14 Dec 2026).

Re-queries the original 489 pool addresses from the shipped
data/latest.json, one by one, via
GET /onchain/networks/solana/pools/{address} (pro-api.coingecko.com),
exactly as the first re-check (scripts/followup_replication_collect.py,
data/followup-20261211T181545Z.json), and writes an additive panel:

  data/followup2-<stamp>.json       per-pool rows + summaries
  data/raw/followup2-<stamp>.json   full per-pool API responses

Summaries: Active-Alive overall and by original cohort (% of original
AND % of found, Wilson 95% CIs, n<30 suppression), not-found as its own
honest category (found=false, active_alive=false, never dropped from
the original denominator), graduated/migrated status counts
(launchpad_details.completed true/false/null, migrated destination
present/absent), medians, and transitions vs Snapshot 1 status.

NEVER writes data/latest.json or site/data/latest.json (sha256 checked
before/after). Key: COINGECKO_API_KEY env var (external clone) or the
Secure Vault surrogate (custom.coingecko); never printed/logged/written.
Missing numeric fields stay null with fields_missing=true (never 0.0).
Full run checkpoints every 25 pools to
data/raw/followup2-checkpoint.json; after a crash re-run with
--confirm-full --resume. Migrated destinations exposed in the run are
also queried once each and reported separately, never merged into the
primary endpoint.

Modes (the full run is deliberately hard to fire by accident, so the
~14 Dec horizon is not burned early):
  --dry-run           No API calls, no files written. Validates
                      data/latest.json (489 pools, cohort slices,
                      unique addresses, sha256) and prints the plan:
                      exact call count and expected runtime.
  --probe N           N<=5 pools only (first pool of each original
                      cohort, in order). Proves endpoint + schema.
                      Writes NOTHING; probe rows are discarded and are
                      never shipped as a panel.
  --confirm-full      The real 489-pool run. Required flag; without it
                      (and without --dry-run/--probe) the script
                      refuses and exits 2.

Exact command for ~14 Dec 2026 (from the repo root):
    python3 scripts/followup2_recheck.py --confirm-full
Expected: 489 API calls (+retries only on 429/5xx), ~7 minutes at the
0.2s inter-call sleep (first re-check: 489 calls in 6m27s wall).
After it finishes, refresh the liveness manifest:
    python3 scripts/build_panels_manifest.py
"""
import argparse
import hashlib
import json
import math
import os
import statistics
import sys
import time
import urllib.error
import urllib.request
from datetime import datetime, timezone

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(REPO, "data")
PRO_BASE = "https://pro-api.coingecko.com/api/v3"
SLEEP_SECONDS = 0.2
EXPECTED_LATEST_SHA256 = (
    "59aeac036e94132c3e6fd04d462d466aa358501469aa9d17371905cbca5dcf87")

def _attach_auth(req):
    """COINGECKO_API_KEY env (external clone) else Vault surrogate.

    Lazy surrogate import so --help/--dry-run and external clones
    without the Muse credential helper still work. Key never printed.
    """
    key = os.environ.get("COINGECKO_API_KEY", "").strip()
    if key:
        req.add_header("x-cg-pro-api-key", key)
        return
    sys.path.insert(0, "/opt/muse/skills/custom-connector-setup/bin")
    try:
        from dynamic_credentials import add_surrogate_to_request
    except ImportError as e:
        raise RuntimeError(
            "no COINGECKO_API_KEY env var and Secure Vault surrogate "
            "unavailable; set COINGECKO_API_KEY to your CoinGecko Pro "
            "key (see README)") from e
    add_surrogate_to_request(req, "custom.coingecko",
                             allowed_hosts=["pro-api.coingecko.com"])


def now():
    return datetime.now(timezone.utc)


def iso(dt):
    return dt.strftime("%Y-%m-%dT%H:%M:%SZ")


def stamp(dt):
    return dt.strftime("%Y%m%dT%H%M%SZ")


def sha256(path):
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def wilson(k, n, z=1.96):
    if n == 0 or n < 30:  # suppression: no % / CI published on n<30
        return None
    p = k / n
    d = 1 + z * z / n
    centre = (p + z * z / (2 * n)) / d
    half = z * math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / d
    return [round(100 * max(0.0, centre - half), 2),
            round(100 * min(1.0, centre + half), 2)]


def pct(k, n):
    return None if n == 0 or n < 30 else round(100.0 * k / n, 2)


def median(vals):
    vals = [v for v in vals if v is not None]
    return round(statistics.median(vals), 2) if vals else None


def active(reserve, volume, tx):
    if reserve is None or volume is None or tx is None:
        return False
    return reserve >= 1000.0 and volume >= 10.0 and tx >= 2


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args):
        raise RuntimeError("redirect refused, verify the endpoint")


OPENER = urllib.request.build_opener(NoRedirect())


def get_pool(address):
    """Return (http_status, payload_dict_or_None, attempts)."""
    url = f"{PRO_BASE}/onchain/networks/solana/pools/{address}"
    for attempt in range(1, 4):
        req = urllib.request.Request(url, headers={"Accept": "application/json"})
        _attach_auth(req)
        try:
            with OPENER.open(req, timeout=60) as resp:
                return resp.status, json.loads(resp.read().decode("utf-8")), attempt
        except urllib.error.HTTPError as e:
            body = e.read().decode("utf-8", "replace")
            try:
                payload = json.loads(body) if body else None
            except json.JSONDecodeError:
                payload = {"raw_body": body[:500]}
            if e.code == 401:
                raise RuntimeError("401 Unauthorized: key missing/invalid; aborting")
            if e.code == 404:
                return 404, payload, attempt
            if e.code == 429 and attempt < 3:
                ra = e.headers.get("Retry-After") if e.headers else None
                wait = min(float(ra), 300.0) if ra else 60.0
                print(f"  429; waiting {wait:.0f}s", file=sys.stderr)
                time.sleep(wait)
                continue
            if e.code >= 500 and attempt < 3:
                time.sleep(5.0 * attempt)
                continue
            return e.code, payload, attempt
        except urllib.error.URLError:
            if attempt == 3:
                raise
            time.sleep(5.0 * attempt)
    raise RuntimeError("unreachable")


def fnum(v):
    """Missing/unparseable numeric -> None (never silently 0.0).

    A pool with missing reserve/volume/tx is fields_missing=True,
    active_alive=False, counted separately, kept in denominators.
    """
    try:
        return float(v) if v is not None else None
    except (TypeError, ValueError):
        return None


def load_original():
    """Original 489 pools with cohort assignment (pools[] slices in
    cohort order, sizes from cohorts[].n — as in the first re-check)."""
    latest_path = os.path.join(DATA, "latest.json")
    sha = sha256(latest_path)
    with open(latest_path) as f:
        shipped = json.load(f)
    pools = shipped["pools"]
    original, i = [], 0
    for c in shipped["cohorts"]:
        for p in pools[i:i + c["n"]]:
            original.append((c["id"], c["age_label"], p))
        i += c["n"]
    assert len(original) == len(pools) == 489, (len(original), len(pools))
    assert len({p["address"] for _, _, p in original}) == 489
    return shipped, original, sha


def row_for(cid, label, p, fetched, status, payload):
    data = (payload or {}).get("data") if isinstance(payload, dict) else None
    found = status == 200 and isinstance(data, dict) and bool(data.get("attributes"))
    row = {
        "address": p["address"],
        "original_cohort_id": cid,
        "original_cohort_label": label,
        "original_pool_created_at": p["pool_created_at"],
        "original_dex": p.get("dex"),
        "original_reserve_in_usd": p["reserve_in_usd"],
        "original_volume_h24_usd": p["volume_h24_usd"],
        "original_tx_count_h24": p["tx_count_h24"],
        "original_active_alive": active(p["reserve_in_usd"],
                                        p["volume_h24_usd"], p["tx_count_h24"]),
        "found": found,
        "http_status": status,
        "fetched_at": iso(fetched),
        "reserve_in_usd": None, "volume_h24_usd": None, "tx_count_h24": None,
        "active_alive": False,  # not-found counts not-active; found flag separates it
        "fields_missing": True,
        "dex_now": None, "pool_created_at_now": None,
        "age_days_at_recheck": None, "launchpad_completed": None,
        "migrated_destination_pool_address": None,
    }
    if found:
        attrs = data["attributes"]
        tx = ((attrs.get("transactions") or {}).get("h24") or {})
        reserve = fnum(attrs.get("reserve_in_usd"))
        volume = fnum((attrs.get("volume_usd") or {}).get("h24"))
        buys, sells = fnum(tx.get("buys")), fnum(tx.get("sells"))
        txc = int(buys + sells) if buys is not None and sells is not None else None
        created = datetime.fromisoformat(
            p["pool_created_at"].replace("Z", "+00:00"))
        lp = attrs.get("launchpad_details") or {}
        row.update({
            "reserve_in_usd": reserve, "volume_h24_usd": volume,
            "tx_count_h24": txc, "active_alive": active(reserve, volume, txc),
            "fields_missing": reserve is None or volume is None or txc is None,
            "dex_now": (((data.get("relationships") or {}).get("dex") or {})
                        .get("data") or {}).get("id"),
            "pool_created_at_now": attrs.get("pool_created_at"),
            "age_days_at_recheck": round(
                (fetched - created).total_seconds() / 86400.0, 3),
            "launchpad_completed": lp.get("completed"),
            "migrated_destination_pool_address":
                lp.get("migrated_destination_pool_address"),
        })
    return row


def summarise(rows):
    found = [r for r in rows if r["found"]]
    k = sum(1 for r in rows if r["active_alive"])
    grad_true = [r for r in found if r.get("launchpad_completed") is True]
    grad_false = [r for r in found if r.get("launchpad_completed") is False]
    grad_null = [r for r in found if r.get("launchpad_completed") is None]
    migrated = [r for r in found
                if r.get("migrated_destination_pool_address")]
    was_active = [r for r in rows if r["original_active_alive"]]
    was_inactive = [r for r in rows if not r["original_active_alive"]]
    return {
        "n_original": len(rows),
        "n_found": len(found),
        "n_not_found": len(rows) - len(found),
        "n_fields_missing_found": sum(1 for r in found if r.get("fields_missing")),
        "http_status_counts": {
            str(s): sum(1 for r in rows if r["http_status"] == s)
            for s in sorted({r["http_status"] for r in rows})},
        "n_active_alive": k,
        "pct_active_of_original": pct(k, len(rows)),
        "wilson95_pct_of_original": wilson(k, len(rows)),
        "pct_active_of_found": pct(k, len(found)),
        "wilson95_pct_of_found": wilson(k, len(found)),
        "pct_suppressed_n_lt_30": len(rows) < 30,
        "median_age_days_at_recheck_found": median(
            [r["age_days_at_recheck"] for r in found]),
        "median_reserve_usd_found": median([r["reserve_in_usd"] for r in found]),
        "median_volume_h24_usd_found": median([r["volume_h24_usd"] for r in found]),
        "median_tx_count_h24_found": median([r["tx_count_h24"] for r in found]),
        "n_reserve_ge_1000_found": sum(1 for r in found if (r["reserve_in_usd"] or -1) >= 1000),
        "n_volume_h24_ge_10_found": sum(1 for r in found if (r["volume_h24_usd"] or -1) >= 10),
        "n_tx_h24_ge_2_found": sum(1 for r in found if (r["tx_count_h24"] or -1) >= 2),
        "n_graduated_completed_true_found": len(grad_true),
        "n_graduated_completed_false_found": len(grad_false),
        "n_graduated_completed_null_found": len(grad_null),
        "n_migrated_destination_present_found": len(migrated),
        "n_graduated_and_migrated_found": sum(
            1 for r in grad_true if r.get("migrated_destination_pool_address")),
        "n_active_alive_among_graduated": sum(
            1 for r in grad_true if r["active_alive"]),
        "n_was_active_alive_snapshot1": len(was_active),
        "n_still_active_alive_of_was_active": sum(
            1 for r in was_active if r["active_alive"]),
        "n_was_not_active_alive_snapshot1": len(was_inactive),
        "n_newly_active_alive_of_was_inactive": sum(
            1 for r in was_inactive if r["active_alive"]),
    }


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--dry-run", action="store_true",
                    help="validate inputs + print plan; no calls, no writes")
    ap.add_argument("--probe", type=int, default=0, metavar="N",
                    help="probe N<=5 pools (endpoint/schema proof); writes nothing")
    ap.add_argument("--confirm-full", action="store_true",
                    help="run the real 489-pool re-check and write the panel")
    ap.add_argument("--resume", action="store_true",
                    help="with --confirm-full: resume from "
                         "data/raw/followup2-checkpoint.json after a crash")
    args = ap.parse_args(argv)
    modes = sum([args.dry_run, bool(args.probe), args.confirm_full])
    if modes != 1:
        print("Refusing: choose exactly one of --dry-run, --probe N (N<=5), "
              "or --confirm-full (the real ~14 Dec run).", file=sys.stderr)
        return 2
    if args.probe and not (1 <= args.probe <= 5):
        print("Refusing: --probe N must be 1..5 (probe rows are discarded, "
              "never a panel).", file=sys.stderr)
        return 2

    shipped, original, sha_before = load_original()
    print(f"latest.json sha256: {sha_before} "
          f"(expected {EXPECTED_LATEST_SHA256}, match={sha_before == EXPECTED_LATEST_SHA256})")
    print(f"original pools: {len(original)} "
          f"cohorts={[(c['id'], c['n']) for c in shipped['cohorts']]}")

    if args.dry_run:
        print("DRY RUN: no API calls, no files written.")
        print(f"Plan: {len(original)} GET /onchain/networks/solana/pools/{{address}} "
              f"calls (1/pool, retries only on 429/5xx), sleep {SLEEP_SECONDS}s "
              f"between calls; first re-check took 6m27s for 489 calls, "
              f"expect ~7 minutes.")
        print("Would write: data/followup2-<stamp>.json + "
              "data/raw/followup2-<stamp>.json (checkpoint every 25 pools "
              "to data/raw/followup2-checkpoint.json; migrated "
              "destinations queried once each, reported separately)")
        print("Real run command: python3 scripts/followup2_recheck.py --confirm-full")
        return 0

    if args.probe:
        # First pool of each original cohort, in cohort order.
        picks, seen = [], set()
        for cid, label, p in original:
            if cid not in seen:
                picks.append((cid, label, p))
                seen.add(cid)
            if len(picks) == args.probe:
                break
        print(f"PROBE: {len(picks)} pools, rows discarded, nothing written.")
        for cid, label, p in picks:
            fetched = now()
            status, payload, attempts = get_pool(p["address"])
            row = row_for(cid, label, p, fetched, status, payload)
            schema_ok = bool(row["found"] and row["reserve_in_usd"] is not None
                             and row["volume_h24_usd"] is not None
                             and row["tx_count_h24"] is not None)
            print(f"  cohort={cid} http={status} attempts={attempts} "
                  f"found={row['found']} schema_ok={schema_ok} "
                  f"reserve={row['reserve_in_usd']} "
                  f"volume_h24={row['volume_h24_usd']} tx_h24={row['tx_count_h24']} "
                  f"active_alive={row['active_alive']} "
                  f"launchpad_completed={row['launchpad_completed']} "
                  f"migrated={'yes' if row['migrated_destination_pool_address'] else 'no'} "
                  f"age_days={row['age_days_at_recheck']}")
        print("PROBE DONE: no panel written; full run remains for ~14 Dec: "
              "python3 scripts/followup2_recheck.py --confirm-full")
        return 0

    # ---- Full run (checkpoint/resume; destinations in-run) --------------
    ckpt_path = os.path.join(DATA, "raw", "followup2-checkpoint.json")
    rows_by_addr, raw_by_addr, calls = {}, {}, 0
    if os.path.exists(ckpt_path):
        if not args.resume:
            print(f"REFUSING: checkpoint exists ({ckpt_path}); re-run with "
                  f"--confirm-full --resume, or move it aside.",
                  file=sys.stderr)
            return 2
        with open(ckpt_path) as f:
            ckpt = json.load(f)
        start = datetime.fromisoformat(
            ckpt["fetch_started_at"].replace("Z", "+00:00"))
        rows_by_addr = {r["address"]: r for r in ckpt["rows"]}
        raw_by_addr = {e["address"]: e for e in ckpt["raw_entries"]}
        calls = ckpt.get("api_calls_so_far", 0)
        print(f"resuming from checkpoint: {len(rows_by_addr)} pools done, "
              f"fetch_started_at={ckpt['fetch_started_at']}")
    else:
        if args.resume:
            print("REFUSING: --resume but no checkpoint exists.",
                  file=sys.stderr)
            return 2
        start = now()
    st = stamp(start)
    fpath = os.path.join(DATA, f"followup2-{st}.json")
    raw_path = os.path.join(DATA, "raw", f"followup2-{st}.json")
    for pth in (fpath, raw_path):
        if os.path.exists(pth):
            raise RuntimeError(f"refusing to overwrite existing {pth}")
    for idx, (cid, label, p) in enumerate(original, 1):
        if p["address"] in rows_by_addr:
            continue
        fetched = now()
        status, payload, attempts = get_pool(p["address"])
        calls += attempts
        raw_by_addr[p["address"]] = {
            "address": p["address"], "original_cohort_id": cid,
            "http_status": status, "fetched_at": iso(fetched),
            "response": payload}
        rows_by_addr[p["address"]] = row_for(cid, label, p, fetched,
                                             status, payload)
        done = [rows_by_addr[q["address"]] for _, _, q in original
                if q["address"] in rows_by_addr]
        if len(done) % 25 == 0 or len(done) == len(original):
            with open(ckpt_path, "w") as f:
                json.dump({"kind": "followup2_checkpoint",
                           "fetch_started_at": iso(start),
                           "api_calls_so_far": calls, "rows": done,
                           "raw_entries": [raw_by_addr[r["address"]]
                                           for r in done]}, f, indent=2)
                f.write("\n")
            print(f"  followup2 {len(done)}/{len(original)} "
                  f"found={sum(r['found'] for r in done)} "
                  f"active={sum(r['active_alive'] for r in done)}")
        time.sleep(SLEEP_SECONDS)
    rows = [rows_by_addr[p["address"]] for _, _, p in original]
    raw_entries = [raw_by_addr[p["address"]] for _, _, p in original]

    # Migrated destinations exposed in this run: query each once,
    # reported separately, never merged into the primary endpoint.
    dest_addrs = sorted({r["migrated_destination_pool_address"] for r in rows
                         if r.get("migrated_destination_pool_address")})
    dest_rows, dest_raw = [], []
    for daddr in dest_addrs:
        fetched = now()
        status, payload, attempts = get_pool(daddr)
        calls += attempts
        data = (payload or {}).get("data") if isinstance(payload, dict) else None
        found = (status == 200 and isinstance(data, dict)
                 and bool(data.get("attributes")))
        if found:
            attrs = data["attributes"]
            tx = ((attrs.get("transactions") or {}).get("h24") or {})
            reserve = fnum(attrs.get("reserve_in_usd"))
            volume = fnum((attrs.get("volume_usd") or {}).get("h24"))
            buys, sells = fnum(tx.get("buys")), fnum(tx.get("sells"))
            txc = (int(buys + sells)
                   if buys is not None and sells is not None else None)
            drow = {"address": daddr, "found": True, "http_status": status,
                    "fetched_at": iso(fetched), "reserve_in_usd": reserve,
                    "volume_h24_usd": volume, "tx_count_h24": txc,
                    "fields_missing": (reserve is None or volume is None
                                       or txc is None),
                    "active_alive": active(reserve, volume, txc),
                    "dex": (((data.get("relationships") or {}).get("dex")
                             or {}).get("data") or {}).get("id"),
                    "pool_created_at": attrs.get("pool_created_at")}
        else:
            drow = {"address": daddr, "found": False, "http_status": status,
                    "fetched_at": iso(fetched), "reserve_in_usd": None,
                    "volume_h24_usd": None, "tx_count_h24": None,
                    "fields_missing": True, "active_alive": False,
                    "dex": None, "pool_created_at": None}
        drow["source_birth_pool_addresses"] = sorted(
            r["address"] for r in rows
            if r.get("migrated_destination_pool_address") == daddr)
        dest_rows.append(drow)
        dest_raw.append({"address": daddr, "http_status": status,
                         "fetched_at": iso(fetched), "response": payload})
        time.sleep(SLEEP_SECONDS)
    dest_by_addr = {r["address"]: r for r in dest_rows}
    n_grad_active_anywhere = sum(
        1 for r in rows if r.get("launchpad_completed") is True and (
            r["active_alive"] or (
                r.get("migrated_destination_pool_address") in dest_by_addr
                and dest_by_addr[r["migrated_destination_pool_address"]]
                ["active_alive"])))
    end = now()
    by_cohort = {}
    for c in shipped["cohorts"]:
        by_cohort[c["id"]] = summarise(
            [r for r in rows if r["original_cohort_id"] == c["id"]])
        by_cohort[c["id"]]["age_label"] = c["age_label"]
    panel = {
        "kind": "longitudinal_recheck_2",
        "generated_at": iso(end),
        "fetch_started_at": iso(start),
        "fetch_ended_at": iso(end),
        "original_snapshot_generated_at": shipped["generated_at"],
        "original_snapshot_sha256": sha_before,
        "previous_recheck_file": "data/followup-20261211T181545Z.json",
        "endpoint": "GET /onchain/networks/solana/pools/{address} (pro-api.coingecko.com)",
        "api_calls_this_run": calls,
        "definition": "Active-Alive = reserve_in_usd >= 1000 AND volume_h24 >= 10 "
                      "AND tx_count_h24 >= 2 at re-check time. Not-found pools "
                      "(HTTP 404 / no data) are their own category: found=false, "
                      "active_alive=false, never dropped from the original "
                      "denominator. Graduated = launchpad_details.completed "
                      "is true; migrated = migrated_destination_pool_address "
                      "present. Missing numerics stay null, "
                      "fields_missing=true, active_alive=false. Destination "
                      "activity reported separately, never merged in. "
                      "Pool inactivity is not token death.",
        "summary_by_original_cohort": by_cohort,
        "summary_overall": summarise(rows) | {
            "n_migrated_destinations_exposed": len(dest_addrs),
            "n_migrated_destinations_found": sum(
                1 for r in dest_rows if r["found"]),
            "n_migrated_destinations_active_alive": sum(
                1 for r in dest_rows if r["active_alive"]),
            "n_graduated_and_active_anywhere": n_grad_active_anywhere,
        },
        "migrated_destinations": dest_rows,
        "pools": rows,
    }
    with open(raw_path, "w") as f:
        json.dump({"kind": "longitudinal_recheck_2_raw",
                   "fetch_started_at": iso(start), "fetch_ended_at": iso(end),
                   "count": len(raw_entries), "entries": raw_entries,
                   "destination_entries": dest_raw}, f, indent=2)
        f.write("\n")
    with open(fpath, "w") as f:
        json.dump(panel, f, indent=2)
        f.write("\n")
    sha_after = sha256(os.path.join(DATA, "latest.json"))
    print(f"followup2 written: {fpath} raw={raw_path} calls={calls} "
          f"overall={json.dumps(panel['summary_overall'])}")
    print(f"latest.json sha256 after: {sha_after} unchanged={sha_after == sha_before}")
    assert sha_after == sha_before
    print("Next: python3 scripts/build_panels_manifest.py")
    return 0


if __name__ == "__main__":
    sys.exit(main())
