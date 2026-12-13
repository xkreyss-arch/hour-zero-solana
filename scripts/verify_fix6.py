#!/usr/bin/env python3
"""Iteration 6 surface checks (pumpswap qualifier everywhere residual,
share thumbnails, decay tap/focus hooks, opened-table priority classes,
mobile branding hook, README trim, skill-reviews archive keep-list).

Static checks only, 0 API calls. The numeric recounts stay in
verify_fix136/2/3/4/5; this script guards the copy/UI surfaces fix6
touched so a later scheduled-run integration cannot silently regress
them (e.g. reintroduce an unqualified "non-pump -21pp").

Usage: python3 scripts/verify_fix6.py  ->  RESULT: ALL OK
"""
import os
import re
import sys

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FAIL = []


def check(name, ok, detail=""):
    print(("OK  " if ok else "FAIL"), name, detail)
    if not ok:
        FAIL.append(name)


def read(rel):
    with open(os.path.join(REPO, rel), encoding="utf-8") as f:
        return f.read()


index = read("site/index.html")
app = read("site/app.js")
css = read("site/style.css")
readme = read("README.md")

# 1. Pumpswap qualifier on every residual surface. Each -21pp / -20.99pp
#    mention in shipped copy must carry the qualifier in the same string.
for name, text in [("index.html", index), ("app.js", app), ("README.md", readme)]:
    for m in re.finditer(r"(?:21pp|20\.99pp)", text):
        frag = text[max(0, m.start() - 160):m.end() + 160]
        if "pumpswap" in frag.lower():
            continue
        # venue-split paragraph / table cells state pumpswap in the same
        # block; only flag standalone headline-style fragments.
        if "seg(P.non_pump" in frag or "non_pump" in frag:
            continue
        check(f"{name} qualified: {frag.strip()[:70]}", False)
check("hero stat label qualified (index)",
      "pumpswap-driven &minus;21pp off it (ex-pumpswap &minus;5.88pp)" in index)
check("hero stat label qualified (app.js)",
      "pumpswap-driven −21pp off it (ex-pumpswap −5.88pp)" in app)
check("og:image:alt qualified",
      "non-pump.fun down 21pp pooled, pumpswap-driven (ex-pumpswap down 5.88pp)" in index)
check("twitter:image:alt qualified",
      "non-pump −21pp pooled, pumpswap-driven (ex-pumpswap −5.88pp)" in index)
check("README lead qualified",
      "fell −21pp pooled (64→30/162), pumpswap-driven (ex-pumpswap −5.88pp)" in readme)
check("sensitivity panel scoped + qualified",
      "no \\u226520pp first-hour gap appears" in app
      and "non-pump drop is pumpswap-driven (newborn section)" in app)
check("no unqualified minority-cliff claim",
      "minority venues show a cliff" not in (index + app + readme).lower()
      and "minority-venue cliff" in (index + app + readme).lower())  # negated form only

# 2. Share thumbnails: 5 preview images (chart-step added 13 Dec),
# download links, qualified alt.
thumbs = re.findall(r'class="share-thumbs".*?</div>', index, re.S)
check("share-thumbs block present", len(thumbs) == 1)
if thumbs:
    imgs = re.findall(r'<img src="([^"]+)"[^>]*alt="([^"]+)"', thumbs[0])
    check("share thumbnails = 5", len(imgs) == 5, str([i[0] for i in imgs]))
    for src, alt in imgs:
        check(f"thumbnail file exists {src}",
              os.path.exists(os.path.join(REPO, "site", src)))
        check(f"thumbnail alt non-empty {src}", len(alt) > 40)
    forest_alt = dict(imgs).get("chart-forest.png", "")
    og_alt = dict(imgs).get("og-card.png", "")
    check("forest/OG thumbnail alt pumpswap-qualified",
          "pumpswap-driven" in forest_alt and "pumpswap-driven" in og_alt)

# 2b. Longitudinal step chart (13 Dec): visible in newborn panel, two
# series never pooled, +72h zone annotated, no future point, PNG shipped.
check("step chart figure in index", 'id="newborn-step"' in index
      and 'id="newborn-step-chart"' in index)
check("step chart renderer in app.js", "renderStepChart" in app
      and "not yet collected" in app and "is not plotted" in app)
check("step chart first-hour qualifier", "first hour only" in index
      and "does not " in app and "claim day one is safe" in app)
check("chart-step.png exists",
      os.path.exists(os.path.join(REPO, "site", "chart-step.png")))

# 3. Decay tap/focus exact values (age-grid pattern).
check("decay readout element", 'id="decay-readout"' in index and "aria-live" in index)
check("decay points focusable in app.js",
      'class="decay-point" tabindex="0" role="button"' in app)
check("decay readout wiring", "showPoint" in app and "decay-readout" in app)
check("decay point CSS", ".decay-point:focus .decay-pt" in css)

# 4. Opened-table mobile priority columns.
for cls in ("prio-launchpad", "prio-replication1", "prio-sensitivity",
            "prio-pooled-sens"):
    check(f"table class {cls} in index", cls in index)
    check(f"table class {cls} in CSS", cls in css)

# 5. Mobile eyebrow/branding restored (compact, one line).
check("eyebrow-extra span", 'class="eyebrow-extra"' in index)
check("eyebrow restored <=640px",
      ".eyebrow { display: block; font-size: 0.62rem;" in css)
check("eyebrow not display:none in fix6 block",
      css.rfind(".eyebrow { display: none; }") < css.rfind("fix6:"))

# 6. Newborn intro cut (template proxy: the long discordant clause is gone).
check("newborn intro long clause removed",
      "active→inactive vs" not in app.split("winText")[1].split("enrolRow")[0]
      if "winText" in app else False)

# 7. README trim.
words = len(readme.split())
check("README < 2,200 words (wc-style split)", words < 2200, f"words={words}")

# 8. Skill-reviews keep-list present (archive bulk is gitignore-only;
#    a cold clone must still contain the cited evidence).
for rel in ("skill-reviews/rescore5-competitive.md",
            "skill-reviews/rescore5-dewa.md",
            "skill-reviews/rescore5-methodology.md",
            "skill-reviews/rescore5-video.md",
            "skill-reviews/rescore5-viz.md",
            "skill-reviews/scheduled-runs-playbook.md",
            "skill-reviews/fix5-report.md",
            "skill-reviews/fix6-report.md",
            "skill-reviews/fix3-precommit.md",
            "skill-reviews/fix4-precommit.md",
            "skill-reviews/fix4-data-report.md"):
    check(f"kept {rel}", os.path.exists(os.path.join(REPO, rel)))

print("RESULT:", "ALL OK" if not FAIL else f"{len(FAIL)} FAILURES {FAIL}")
sys.exit(1 if FAIL else 0)
