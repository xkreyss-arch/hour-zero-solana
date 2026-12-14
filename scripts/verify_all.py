#!/usr/bin/env python3
"""One-command reproducibility check (0 API calls, stdlib only).

Runs every numeric recount verify script and reports one summary.
Core scripts must all print RESULT: ALL OK. verify_fix6.py is run and
reported separately: it guards fix6-era copy surfaces and 4 of its
checks were superseded by the later redesign/README growth (see
README), so its known failures are shown, not hidden, and do not
fail this command — any NEW failure beyond the documented set does.

Usage: python3 scripts/verify_all.py -> RESULT: ALL OK (core)
"""
import os
import subprocess
import sys

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CORE = ["verify_fix136", "verify_fix2", "verify_fix3", "verify_fix4",
        "verify_fix5", "verify_methodology", "verify_refresh",
        "verify_collected", "verify_newborn_horizons", "verify_followup2"]
# Documented superseded fix6 checks (README "Collect fresh data /
# verify"): hero label, eyebrow span, README <2,200 words era checks.
KNOWN_SUPERSEDED_MARKERS = ("hero stat label", "eyebrow", "README <")


def run(name):
    proc = subprocess.run(
        [sys.executable, os.path.join(REPO, "scripts", name + ".py")],
        capture_output=True, text=True, cwd=REPO)
    lines = [ln for ln in proc.stdout.splitlines() if ln.strip()]
    result = lines[-1] if lines else "(no output)"
    fails = [ln for ln in lines if ln.startswith("FAIL")]
    return proc.returncode, result, fails, proc.stderr.strip()


def main():
    core_ok = True
    for name in CORE:
        code, result, fails, err = run(name)
        ok = code == 0 and result == "RESULT: ALL OK"
        core_ok &= ok
        print(f"{'OK  ' if ok else 'FAIL'} {name}: {result}")
        for ln in fails:
            print("     ", ln)
        if err:
            print("      stderr:", err.splitlines()[-1])
    code, result, fails, err = run("verify_fix6")
    new_fails = [ln for ln in fails
                 if not any(m in ln for m in KNOWN_SUPERSEDED_MARKERS)]
    print(f"{'OK  ' if not new_fails else 'FAIL'} verify_fix6 "
          f"(superseded-era surface checks, reported not hidden): "
          f"{result}")
    for ln in fails:
        tag = "known-superseded" if ln not in new_fails else "NEW"
        print(f"      [{tag}] {ln}")
    if err:
        print("      stderr:", err.splitlines()[-1])
    ok = core_ok and not new_fails
    print("RESULT:", "ALL OK (core)" if ok else "FAILURES ABOVE")
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main())
