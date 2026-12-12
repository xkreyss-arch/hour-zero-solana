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
import argparse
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


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.parse_args(argv)  # --help exits here; no other flags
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

    # --- Fix round 3 panels (newborn longitudinal, age-grid, migrated
    # destinations, pooled sensitivity). Auto-detected; uncollected
    # re-query horizons are pending with their scheduled times, never
    # back-dated. See skill-reviews/fix3-precommit.md.
    for prefix, label_suffix in (("newborn", ""),
                                 ("newborn2", " window 2")):
        enrol_file = latest(prefix + "-enrol-*.json")
        enrol = load(enrol_file) if enrol_file else None
        if enrol_file:
            raw_enrol = "data/raw/" + os.path.basename(enrol_file)
            s = enrol["summary_enrolment"]
            panels.append(panel(
                prefix + "-enrol", "Newborn cohort enrolment%s (12 Dec 2026)" % label_suffix,
                "newborn_enrolment", "collected", enrol_file,
                raw_enrol if os.path.exists(os.path.join(REPO, raw_enrol)) else None,
                enrol["generated_at"], enrol["n_enrolled"],
                "CoinGecko Pro API megafilter (Solana), youngest 500 deduped "
                "pools born <= enrolment T0, re-queried at +1h/+24h/+72h",
                "Ages at enrolment min/median/max %s/%s/%s min; Active-Alive "
                "%d/%d = %s%% at enrolment (exposure-limited: volume_h24 is "
                "minutes of lifetime)."
                % (enrol["age_minutes_at_t0"]["min"],
                   enrol["age_minutes_at_t0"]["median"],
                   enrol["age_minutes_at_t0"]["max"],
                   s["n_active_alive"], enrol["n_enrolled"],
                   s["pct_active_alive"])))
            for horizon in ("1h", "24h", "72h"):
                sched = enrol["requery_schedule"][horizon]
                rq_file = latest("%s-requery-%s-*.json" % (prefix, horizon))
                if rq_file:
                    rq = load(rq_file)
                    raw_rq = "data/raw/" + os.path.basename(rq_file)
                    rs = rq["summary"]
                    panels.append(panel(
                        "%s-requery-%s" % (prefix, horizon),
                        "Newborn cohort re-query%s +%s" % (label_suffix, horizon),
                        "newborn_requery", "collected", rq_file,
                        raw_rq if os.path.exists(os.path.join(REPO, raw_rq)) else None,
                        rq["generated_at"], rs["n_denominator"],
                        "CoinGecko Pro API GET /onchain/networks/solana/pools/"
                        "{address}, same enrolled addresses one by one",
                        "Fetch window %s to %s UTC; found %d/%d; Active-Alive "
                        "%d/%d = %s%% of enrolled."
                        % (rq["fetch_started_at"], rq["fetch_ended_at"],
                           rs["n_found"], rs["n_denominator"],
                           rs["n_active_alive"], rs["n_denominator"],
                           rs["pct_active_alive"])))
                else:
                    panels.append(panel(
                        "%s-requery-%s-pending" % (prefix, horizon),
                        "Newborn cohort re-query%s +%s (planned)" % (label_suffix, horizon),
                        "newborn_requery", "pending", None, None, None,
                        enrol["n_enrolled"],
                        "CoinGecko Pro API GET /onchain/networks/solana/pools/"
                        "{address}, same enrolled addresses one by one (planned)",
                        "NOT collected yet — no data, no stamp. Scheduled %s "
                        "UTC / %s WIB; do not display as measured."
                        % (sched["at_utc"], sched["at_wib"]),
                        extra={"planned_for_utc": sched["at_utc"],
                               "planned_for_wib": sched["at_wib"],
                               "command": sched["command"],
                               "expected_api_calls": enrol["n_enrolled"],
                               "expected_runtime": "~8 minutes"}))

    agegrid_file = latest("agegrid-*.json")
    if agegrid_file:
        ag = load(agegrid_file)
        raw_ag = "data/raw/" + os.path.basename(agegrid_file)
        panels.append(panel(
            "agegrid", "Age-grid snapshot (12 Dec 2026)",
            "agegrid_snapshot", "collected", agegrid_file,
            raw_ag if os.path.exists(os.path.join(REPO, raw_ag)) else None,
            ag["generated_at"], len(ag["pools"]),
            "CoinGecko Pro API megafilter, narrow fractional age windows "
            "[t,t+w]h for t=0.25/0.5/1/2/4/8/16/24h, target %d/slice"
            % ag["target_n_per_slice"],
            "Fetch window %s to %s UTC; per-slice n=%s; slices cluster "
            "near window young edges — label by measured median age."
            % (ag["fetch_started_at"], ag["fetch_ended_at"],
               "/".join(str(s["n"]) for s in ag["slices"]))))

    mig_file = latest("migrated-destinations-*.json")
    if mig_file:
        mig = load(mig_file)
        raw_mig = "data/raw/" + os.path.basename(mig_file)
        ms = mig["summary"]
        panels.append(panel(
            "migrated-destinations", "Graduated pools' destinations",
            "migrated_destinations", "collected", mig_file,
            raw_mig if os.path.exists(os.path.join(REPO, raw_mig)) else None,
            mig["generated_at"],
            ms["n_graduated_migrated_source_pools"],
            "CoinGecko Pro API GET /onchain/networks/solana/pools/"
            "{destination_address} for the 22 followup-1 graduated pools",
            "Destinations found %d/22, Active-Alive %d/22 at query time "
            "(counts only, n<30; later horizon than followup-1)."
            % (ms["n_destinations_found"],
               ms["n_destinations_active_alive"])))

    if os.path.exists(os.path.join(DATA, "pooled-sensitivity.json")):
        ps = load("data/pooled-sensitivity.json")
        panels.append(panel(
            "pooled-sensitivity", "Pooled sensitivity + snapshot-level CI",
            "pooled_sensitivity_analysis", "collected",
            "data/pooled-sensitivity.json", None, ps["generated_at"], 840,
            "Derived analysis (0 API calls) of Snapshot 1 + replication 1 "
            "+ replication 2 per-pool rows, cross-verified vs raw",
            "Pooled Δ1h under alternative definitions + snapshot-level "
            "t-interval; copy-ready honest text inside the file."))

    if os.path.exists(os.path.join(DATA, "newborn-venue-split.json")):
        vs = load("data/newborn-venue-split.json")
        panels.append(panel(
            "newborn-venue-split", "Newborn venue split + pooled two-window",
            "newborn_venue_split_analysis", "collected",
            "data/newborn-venue-split.json", None, vs["generated_at"],
            1000 if vs.get("pooled_two_window_paired_1h") else 500,
            "Derived analysis (0 API calls) of newborn enrolment/+1h "
            "per-pool rows, split by enrolment dex",
            "Copy-ready disclosure text inside the file; pooled CI is "
            "within-window over n=2 windows ~2h apart on 12 Dec."))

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

    refresh_files = [f for f in sorted(glob.glob(os.path.join(DATA, "refresh-*.json")))
                     if "refresh-latest" not in f]
    if refresh_files:
        rf = os.path.relpath(refresh_files[-1], REPO)
        rp = load(rf)
        raw_rf = "data/raw/" + os.path.basename(rf)
        panels.append(panel(
            "refresh-latest", "Latest snapshot (refresh panel)",
            "refresh_snapshot", "collected", rf,
            raw_rf if os.path.exists(os.path.join(REPO, raw_rf)) else None,
            rp["generated_at"], len(rp["pools"]),
            "CoinGecko Pro API megafilter, replication-2 method "
            "(target %d/cohort) + 72-80h/336-360h extension slices; "
            "refreshed about every 3h, pointer site/data/refresh-latest.json"
            % rp["target_n_per_cohort"],
            "Refresh #%d archived; fetch window %s to %s UTC; "
            "per-cohort n=%s; \u03941h = %spp. Cross-sectional "
            "indexed-only shares, not survival rates; frozen panels "
            "unchanged."
            % (len(refresh_files), rp["fetch_started_at"],
               rp["fetch_ended_at"],
               "/".join(str(c["n"]) for c in rp["cohorts"]),
               rp.get("delta_1h_pp"))))


    if os.path.exists(os.path.join(DATA, "collected-summary.json")):
        cs = load("data/collected-summary.json")
        panels.append(panel(
            "collected-summary", "Collected pools: scale, history, routes",
            "collected_summary_analysis", "collected",
            "data/collected-summary.json", None, cs["derived_at_utc"],
            cs["totals"]["distinct_pools"],
            "Derived analysis (0 API calls) of every collected panel; "
            "searchable index data/collected-index.json (collected pools "
            "only, last observation, not live)",
            "Distinct pools %d, observations %d, cross-sectional distinct "
            "%d; rebuild with scripts/build_collected_index.py after any "
            "new panel, recount scripts/verify_collected.py."
            % (cs["totals"]["distinct_pools"],
               cs["totals"]["observation_rows"],
               cs["totals"]["cross_sectional_distinct_pools"])))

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
