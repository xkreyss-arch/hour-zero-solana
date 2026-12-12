#!/usr/bin/env python3
"""Build data/panels-manifest.json — honest "data as of" stamps.

Lists every Hour Zero data panel with generated_at in UTC and WIB
(Asia/Jakarta, UTC+7), n, source, and file paths, so the page can show
exactly how old each panel is. These are static snapshots/re-checks,
NOT live data; the manifest says so explicitly and never emits a
"LIVE" claim. A panel that has not been collected yet is listed as
status="pending" with generated_at=null — never back-dated or faked.

Re-run after any new panel lands (e.g. after the ~14 Dec followup2
run); replication2/followup2 files are auto-detected (latest stamp).

Usage: python3 scripts/build_panels_manifest.py
Writes only data/panels-manifest.json.
"""
import glob
import hashlib
import json
import os
from datetime import datetime, timedelta, timezone

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(REPO, "data")
WIB = timezone(timedelta(hours=7), name="WIB")


def sha256(path):
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def stamps(iso_utc):
    """(generated_at_utc, generated_at_wib, display) from an ISO Z string."""
    if not iso_utc:
        return None, None, None
    dt = datetime.fromisoformat(iso_utc.replace("Z", "+00:00"))
    wib = dt.astimezone(WIB)
    display = (dt.strftime("%d %b %Y %H:%M UTC")
               + " / " + wib.strftime("%d %b %Y %H:%M WIB"))
    return iso_utc, wib.strftime("%Y-%m-%dT%H:%M:%S+07:00"), display


def load(rel):
    with open(os.path.join(REPO, rel)) as f:
        return json.load(f)


def latest(pattern):
    files = sorted(glob.glob(os.path.join(DATA, pattern)))
    return os.path.relpath(files[-1], REPO) if files else None


def panel(pid, label, kind, status, rel_file, raw_file, generated_at,
          n, source, note, extra=None):
    utc, wib, display = stamps(generated_at)
    entry = {
        "id": pid,
        "label": label,
        "kind": kind,
        "status": status,  # "collected" | "pending"
        "generated_at_utc": utc,
        "generated_at_wib": wib,
        "data_as_of_display": display,
        "n": n,
        "source": source,
        "file": rel_file,
        "raw_file": raw_file,
        "note": note,
    }
    if rel_file and os.path.exists(os.path.join(REPO, rel_file)):
        entry["file_sha256"] = sha256(os.path.join(REPO, rel_file))
    if extra:
        entry.update(extra)
    return entry


def main():
    panels = []

    snap1 = load("data/latest.json")
    panels.append(panel(
        "snapshot1", "Snapshot 1 (9 Dec 2026)", "snapshot", "collected",
        "data/latest.json", "data/raw/20261209T011959Z.json",
        snap1["generated_at"], len(snap1["pools"]),
        "CoinGecko Pro API megafilter (Solana), 5 birth-slice cohorts, "
        "pages 1-6 @20/page, cap 100/cohort",
        "Frozen shipped snapshot; byte-identical since 9 Dec."))

    fu1 = load("data/followup-20261211T181545Z.json")
    panels.append(panel(
        "followup1", "Longitudinal re-check 1 (~65h later)",
        "longitudinal_recheck", "collected",
        "data/followup-20261211T181545Z.json",
        "data/raw/followup-20261211T181545Z.json",
        fu1["generated_at"], fu1["summary_overall"]["n_original"],
        "CoinGecko Pro API GET /onchain/networks/solana/pools/{address}, "
        "same 489 pools one by one",
        "Fetch window %s to %s UTC." % (fu1["fetch_started_at"],
                                        fu1["fetch_ended_at"])))

    repl1 = load("data/replication-20261211T182212Z.json")
    panels.append(panel(
        "replication1", "Replication snapshot 1 (11 Dec 2026)",
        "replication_snapshot", "collected",
        "data/replication-20261211T182212Z.json",
        "data/raw/replication-20261211T182212Z.json",
        repl1["generated_at"], len(repl1["pools"]),
        "CoinGecko Pro API megafilter, identical method to Snapshot 1 "
        "(pages 1-6, cap 100/cohort)",
        "Δ1h = %spp." % repl1.get("delta_1h_pp")))

    repl2_file = latest("replication2-*.json")
    if repl2_file:
        repl2 = load(repl2_file)
        raw2 = "data/raw/" + os.path.basename(repl2_file)
        panels.append(panel(
            "replication2", "Replication snapshot 2, bigger (12 Dec 2026)",
            "replication2_snapshot", "collected",
            repl2_file, raw2 if os.path.exists(os.path.join(REPO, raw2)) else None,
            repl2["generated_at"], len(repl2["pools"]),
            "CoinGecko Pro API megafilter, same method, adaptive pages "
            "to target %d/cohort (max %d pages), cap %d/cohort"
            % (repl2["target_n_per_cohort"], repl2["max_pages_per_cohort"],
               repl2["target_n_per_cohort"]),
            "Fetch window %s to %s UTC; Δ1h = %spp; per-cohort n=%s."
            % (repl2["fetch_started_at"], repl2["fetch_ended_at"],
               repl2.get("delta_1h_pp"),
               "/".join(str(c["n"]) for c in repl2["cohorts"]))))
    else:
        panels.append(panel(
            "replication2", "Replication snapshot 2, bigger",
            "replication2_snapshot", "pending", None, None, None, None,
            "CoinGecko Pro API megafilter (planned)",
            "Not collected yet."))

    fu2_file = latest("followup2-*.json")
    if fu2_file:
        fu2 = load(fu2_file)
        raw_fu2 = "data/raw/" + os.path.basename(fu2_file)
        panels.append(panel(
            "followup2", "Longitudinal re-check 2",
            "longitudinal_recheck_2", "collected",
            fu2_file,
            raw_fu2 if os.path.exists(os.path.join(REPO, raw_fu2)) else None,
            fu2["generated_at"], fu2["summary_overall"]["n_original"],
            "CoinGecko Pro API GET /onchain/networks/solana/pools/{address}, "
            "same 489 pools one by one",
            "Fetch window %s to %s UTC." % (fu2["fetch_started_at"],
                                            fu2["fetch_ended_at"])))
    else:
        panels.append(panel(
            "followup2-pending", "Longitudinal re-check 2 (planned ~14 Dec 2026)",
            "longitudinal_recheck_2", "pending", None, None, None, 489,
            "CoinGecko Pro API GET /onchain/networks/solana/pools/{address}, "
            "same 489 pools one by one (planned)",
            "NOT collected yet — no data, no stamp. Planned for ~14 Dec 2026; "
            "do not display as measured.",
            extra={"planned_for": "2026-12-14",
                   "command": "python3 scripts/followup2_recheck.py --confirm-full",
                   "expected_api_calls": 489,
                   "expected_runtime": "~7 minutes"}))

    manifest_now = datetime.now(timezone.utc)
    manifest = {
        "kind": "panels_manifest",
        "manifest_generated_at_utc": manifest_now.strftime("%Y-%m-%dT%H:%M:%SZ"),
        "manifest_generated_at_wib": manifest_now.astimezone(WIB).strftime(
            "%Y-%m-%dT%H:%M:%S+07:00"),
        "liveness": "static_snapshots_not_live",
        "liveness_note": "Every panel is a point-in-time snapshot or re-check "
                         "with the generated_at stamp shown. Nothing here is "
                         "live/streaming data; do not label any panel LIVE.",
        "definition": "Active-Alive = reserve >= $1,000 AND volume_h24 >= $10 "
                      "AND tx_count_h24 >= 2. Wilson 95% CIs; % suppressed "
                      "when n<30. Cohorts are thin birth slices at the "
                      "young edge of each age bin.",
        "panels": panels,
    }
    out = os.path.join(DATA, "panels-manifest.json")
    with open(out, "w") as f:
        json.dump(manifest, f, indent=2)
        f.write("\n")
    print(f"wrote {out}")
    for p in panels:
        print(f"  {p['id']}: status={p['status']} n={p['n']} "
              f"as_of={p['data_as_of_display']} file={p['file']}")


if __name__ == "__main__":
    main()
