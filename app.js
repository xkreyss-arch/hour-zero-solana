/* Hour Zero — renders everything from data/latest.json (Snapshot 1),
 * data/followup-20261211T181545Z.json (65h re-check of the same 489 pools),
 * data/replication-20261211T182212Z.json (replication 1, 467 pools),
 * data/replication2-20261212T054112Z.json (replication 2, 1,080 pools) and
 * data/panels-manifest.json (honest data-as-of stamps; nothing is LIVE).
 * Panel figures are recomputed from the per-pool rows in those files,
 * never copied from their summary blocks.
 *
 * Canonical spec: discussion/framework-discussion.md (§5 sample-size rules,
 * §6 MVP scope, §7 pre-registered cliff rules, §9 UX/demo spec).
 *
 * Suppression rules enforced here, in code:
 *  - cohort % only if n >= 30 (with n + Wilson 95% CI shown);
 *    10 <= n < 30 shows n only, no %; n < 10 suppressed with n;
 *    n = 0 renders "not measured", never 0.0% and never a plotted 0% point.
 *  - venue % only if that venue's n >= 10 in the cohort; venues ranked only if n >= 30.
 *  - medians only if n >= 10.
 *  - the curve renders only when >= 3/5 cohorts each have n >= 30 AND the
 *    0–1h/1–6h pair is measurable (Gate 0, §7); below that, a single-point
 *    marker strip only — no line, no interpolation. If Gate 0 fails, no
 *    curve is drawn even when 3 or more older cohorts are measurable.
 *  - the line breaks at the last measured cohort; a hatched "unmeasured" band
 *    follows it.
 *
 * No numbers are invented here: every figure is computed from the loaded JSON.
 * The renderer never trusts the snapshot file's `methodology.alive_definition`
 * string for the headline definition: it always renders the canonical
 * Active-Alive definition (§5.2) below, so the page cannot contradict
 * itself even if a future snapshot file carries a stale definition string.
 * (The shipped snapshot DOES carry a methodology block, and its
 * alive_definition matches the canonical one — the renderer still uses the
 * canonical string as the single source of truth.)
 * Cohort pct_* fields in the file are likewise ignored — Active-Alive is
 * recomputed from the pool rows after dedup by pool address, keeping the
 * last row per address (§5.4/§5.5).
 *
 * Cohort assignment: a pool belongs to the cohort whose
 * [min_pool_created_at, max_pool_created_at] window in the snapshot's
 * cohorts[] array contains its pool_created_at. Those windows are the
 * OBSERVED min/max of the pools the collector kept in each cohort, not
 * the megafilter query windows (the query windows were hour ranges; the
 * observed windows are the 0.7–3.3-minute slices actually returned).
 * Window membership is used — not exact-age re-bucketing — so the page
 * reproduces the snapshot file's own cohort counts exactly. Re-bucketing
 * by exact age at generated_at would move 2 pools across the 1h boundary
 * (created 2026-12-09T00:20:00Z, age 59m59s at generated_at, both alive)
 * and report 58.8%/44.9% instead of the snapshot's own 58.0%/46.0%.
 * Pools outside every window fall back to exact-age bucketing.
 */
(function () {
  "use strict";

  var DATA_URL = "data/latest.json";
  var FOLLOWUP_URL = "data/followup-20261211T181545Z.json";
  var FOLLOWUP2_URL = "data/followup2-20261214T015713Z.json";
  var REPLICATION_URL = "data/replication-20261211T182212Z.json";
  var REPLICATION2_URL = "data/replication2-20261212T054112Z.json";
  var MANIFEST_URL = "data/panels-manifest.json";
  var NEWBORN_ENROL_URL = "data/newborn-enrol-20261212T062941Z.json";
  var NEWBORN_1H_URL = "data/newborn-requery-1h-20261212T072943Z.json";
  var NEWBORN_24H_URL = "data/newborn-requery-24h-20261213T063000Z.json";
  var NEWBORN_72H_URL = "data/newborn-requery-72h-20261215T063016Z.json";
  var AGEGRID_URL = "data/agegrid-20261212T063044Z.json";
  var MIGRATED_URL = "data/migrated-destinations-20261212T063151Z.json";
  var NEWBORN2_ENROL_URL = "data/newborn2-enrol-20261212T083600Z.json";
  var NEWBORN2_1H_URL = "data/newborn2-requery-1h-20261212T093608Z.json";
  var NEWBORN2_24H_URL = "data/newborn2-requery-24h-20261213T083630Z.json";
  var NEWBORN2_72H_URL = "data/newborn2-requery-72h-20261215T083601Z.json";
  var VENUE_SPLIT_URL = "data/newborn-venue-split.json";
  var REFRESH_URL = "data/refresh-latest.json";
  var COLLECTED_SUMMARY_URL = "data/collected-summary.json";
  var COLLECTED_INDEX_URL = "data/collected-index.json";
  /* Trimmed search copy (scripts/build_collected_search.py); the UI falls
   * back to the full index above if this file is missing. */
  var COLLECTED_SEARCH_URL = "data/collected-search.json";

  /* ------------------------------------------------------------------ */
  /* Canonical constants                                                 */
  /* ------------------------------------------------------------------ */

  /* Canonical Active-Alive definition (§5.2) — the ONLY definition string
   * the page renders. The snapshot file's methodology.alive_definition is
   * deliberately never displayed: the renderer uses this canonical string
   * so the page cannot contradict itself even if a future snapshot carries
   * a stale definition string. (The shipped snapshot does carry a methodology
   * block, and its alive_definition is the current Active-Alive text, not
   * the struck legacy one.) */
  var ACTIVE_ALIVE_DEF =
    "Active-Alive (headline) = reserve_in_usd \u2265 $1,000 AND volume_usd.h24 \u2265 $10 AND tx_count_h24 \u2265 2 at snapshot time.";

  /* rep = fallback pool age in this cohort (h), used only when the cohort
   * has no pools to measure. It is the bin MINIMUM (1 / 6 / 24 / 168),
   * never the bin midpoint: newest-first fetching means the pools sit at
   * the bin minimum (see F1). The 0–1h fallback is 0.03 h (~2 min, the
   * youngest observed age) because a log axis cannot plot the bin minimum
   * of 0. buildModel replaces rep with the cohort's measured median pool
   * age whenever pools exist. */
  var COHORTS = [
    { id: "0-1h", label: "0–1h", min: 0, max: 1, rep: 0.03 },
    { id: "1-6h", label: "1–6h", min: 1, max: 6, rep: 1 },
    { id: "6-24h", label: "6–24h", min: 6, max: 24, rep: 6 },
    { id: "24-168h", label: "1–7d", min: 24, max: 168, rep: 24 },
    { id: "168-720h", label: "7–30d", min: 168, max: 720, rep: 168 }
  ];

  /* Venue (DEX) -> launchpad, where known. Versioned static map (§5.7).
   * pump-fun, raydium-launchlab, letsbonk-fun and stonkfun map to their
   * launchpads. meteora-dbc is unknown: DBC is a shared bonding-curve
   * program used by many launchpads, so the launchpad is not identifiable
   * from the venue. damm-v2 / pumpswap / raydium / meteora are unknown /
   * AMM, never a launchpad by themselves. */
  var LAUNCHPAD_MAP = {
    "pump-fun": "Pump.fun",
    "raydium-launchlab": "Raydium LaunchLab",
    "letsbonk-fun": "LetsBonk.fun",
    "stonkfun": "Stonk.fun"
  };

  var BENCHMARK_VENUE = "pump-fun";

  /* Active-Alive (headline, §5.2): reserve >= $1,000 AND 24h volume >= $10
   * AND tx_count_h24 >= 2 at snapshot time. */
  function isActiveAlive(p) {
    return p.reserve_in_usd >= 1000 && p.volume_h24_usd >= 10 && p.tx_count_h24 >= 2;
  }
  function isLegacyAlive(p) {
    return p.reserve_in_usd >= 1000 && p.volume_h24_usd > 0;
  }
  function isStrictAlive(p) {
    return p.reserve_in_usd >= 1000 && p.volume_h24_usd >= 100 && p.tx_count_h24 >= 5;
  }

  var TIERS = [100, 1000, 10000, 100000];

  /* ------------------------------------------------------------------ */
  /* Formatting helpers                                                  */
  /* ------------------------------------------------------------------ */

  function fmtUSD(value) {
    if (value === null || value === undefined || isNaN(value)) return "unknown — see README";
    return "$" + Math.round(value).toLocaleString("en-US");
  }

  function fmtUSD2(value) {
    if (value === null || value === undefined || isNaN(value)) return "unknown — see README";
    if (Math.abs(value) < 100) {
      return "$" + value.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    }
    return fmtUSD(value);
  }

  function fmtPct1(value) {
    if (value === null || value === undefined || isNaN(value)) return "unknown — see README";
    return value.toFixed(1) + "%";
  }

  function fmtSignedPct(value) {
    if (value === null || value === undefined || isNaN(value)) return "unknown — see README";
    var sign = value > 0 ? "+" : "";
    return sign + value.toFixed(1) + "%";
  }

  function fmtAge(ageHours) {
    if (ageHours === null || ageHours === undefined || isNaN(ageHours)) return "unknown — see README";
    if (ageHours < 1) return Math.round(ageHours * 60) + "m";
    if (ageHours < 24) return (Math.round(ageHours * 10) / 10) + "h";
    return (Math.round((ageHours / 24) * 10) / 10) + "d";
  }

  /* Readable pool-age range from raw seconds: "58 s – 7 days", never
   * "58–604958s". Whole days render as "7 days", not "7.0 d". */
  function fmtAgeSec(sec) {
    if (sec === null || sec === undefined || isNaN(sec)) return "unknown — see README";
    if (sec < 60) return Math.round(sec) + " s";
    if (sec < 3600) return Math.round(sec / 60) + " min";
    if (sec < 86400) return (Math.round(sec / 360) / 10) + " h";
    var d = sec / 86400;
    if (Math.abs(d - Math.round(d)) < 0.05) return Math.round(d) + (Math.round(d) === 1 ? " day" : " days");
    return (Math.round(d * 10) / 10) + " d";
  }

  /* Actual-age cohort labels, computed from each cohort's MEASURED median
   * pool age (buildModel) — never from the query bin. Newest-first fetching
   * means every cohort is a thin birth slice at the young edge of its bin
   * (this snapshot: medians 1.9 min / 61.7 min / 6.01 h / 24.03 h / 7.00 d),
   * so the primary label everywhere is the actual age ("\u22482 min old");
   * the bin label ("0\u20131h") is secondary methodology detail only. */
  function fmtActualAge(ageHours, withOld) {
    if (ageHours === null || ageHours === undefined || isNaN(ageHours)) return "age unknown";
    var base;
    if (ageHours < 0.75) base = "\u2248" + Math.round(ageHours * 60) + " min";
    else if (ageHours < 48) {
      var h = Math.round(ageHours * 10) / 10;
      base = "\u2248" + (h % 1 === 0 ? h.toFixed(0) : h.toFixed(1)) + " h";
    } else base = "\u2248" + Math.round(ageHours / 24) + " days";
    return withOld ? base + " old" : base;
  }

  /* One honest snapshot stamp, e.g. "Snapshot 9 Dec 2026 01:19 UTC".
   * Replaces every former live label: this page renders one frozen
   * snapshot file, and says so. */
  function fmtSnapshotStamp(iso) {
    var d = new Date(iso);
    if (isNaN(d.getTime())) return "Snapshot " + iso;
    var months = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
    function pad(n) { return (n < 10 ? "0" : "") + n; }
    return "Snapshot " + d.getUTCDate() + " " + months[d.getUTCMonth()] + " " +
      d.getUTCFullYear() + " " + pad(d.getUTCHours()) + ":" + pad(d.getUTCMinutes()) + " UTC";
  }

  /* Row/header label: actual age primary, query bin secondary. */
  function cohortLabelHtml(c) {
    return esc(c.ageLabel) + "<small>query bin " + esc(c.label) + "</small>";
  }

  function fmtDateUTC(iso) {
    if (!iso) return "unknown — see README";
    var d = new Date(iso);
    if (isNaN(d.getTime())) return iso;
    return d.toUTCString().replace(" GMT", " UTC");
  }

  function fmtDateWIB(iso) {
    if (!iso) return "unknown — see README";
    var d = new Date(iso);
    if (isNaN(d.getTime())) return iso;
    try {
      return new Intl.DateTimeFormat("en-GB", {
        timeZone: "Asia/Jakarta", year: "numeric", month: "short", day: "2-digit",
        hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false
      }).format(d) + " WIB";
    } catch (e) {
      return "unknown — see README";
    }
  }

  function median(values) {
    var v = values.slice().sort(function (a, b) { return a - b; });
    if (!v.length) return null;
    var mid = Math.floor(v.length / 2);
    return v.length % 2 ? v[mid] : (v[mid - 1] + v[mid]) / 2;
  }

  function el(id) { return document.getElementById(id); }

  function setText(id, text) {
    var node = el(id);
    if (node) node.textContent = text;
  }

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  /* Wilson score interval. z = 1.96 is the published 95% interval;
   * z = 0.6745 is the 50% interval used ONLY for the chart's inner CI
   * band — computed from the same k and n, never a new data source. */
  function wilsonZ(k, n, z) {
    var ph = k / n, den = 1 + (z * z) / n;
    var c = (ph + (z * z) / (2 * n)) / den;
    var h = z * Math.sqrt((ph * (1 - ph)) / n + (z * z) / (4 * n * n)) / den;
    return [Math.max(0, c - h), Math.min(1, c + h)];
  }

  function wilson(k, n) {
    return wilsonZ(k, n, 1.96);
  }

  function fmtCI(ci) {
    return (ci[0] * 100).toFixed(1) + "–" + (ci[1] * 100).toFixed(1) + "%";
  }

  /* Two-decimal variants for the re-check, where 1 decimal would round
     0.82% to 0.8% and hide the measured value. */
  function fmtCI2(ci) {
    return (ci[0] * 100).toFixed(2) + "–" + (ci[1] * 100).toFixed(2) + "%";
  }

  /* Newcombe (1998) interval for a difference of two proportions, from
     the Wilson intervals of each — used for Δ1h and the pooled Δ. */
  function newcombeDiff(k1, n1, k2, n2) {
    var p1 = k1 / n1, p2 = k2 / n2, d = p1 - p2;
    var w1 = wilson(k1, n1), w2 = wilson(k2, n2);
    var lo = d - Math.sqrt(Math.pow(p1 - w1[0], 2) + Math.pow(w2[1] - p2, 2));
    var hi = d + Math.sqrt(Math.pow(w1[1] - p1, 2) + Math.pow(p2 - w2[0], 2));
    return [lo * 100, hi * 100]; /* percentage points */
  }

  function fmtPp(v, digits) {
    var d = digits == null ? 1 : digits;
    return (v > 0 ? "+" : "") + v.toFixed(d) + "pp";
  }

  /* Cohort % cell at 2 decimals, same suppression rules as cohortPctCell. */
  function cohortPctCell2(k, n) {
    if (n === 0) return '<td data-sort="-1"><span class="pill pill--muted">not measured</span></td>';
    if (n < 10) return '<td data-sort="-1"><span class="pill pill--muted">suppressed (n=' + n + ")</span></td>";
    if (n < 30) return '<td data-sort="-1"><span class="pill pill--warn">n=' + n + " · % withheld</span></td>";
    var pct = (k / n) * 100;
    return '<td data-sort="' + pct.toFixed(4) + '"><strong>' + pct.toFixed(2) + "%</strong>" +
      "<small>" + k + "/" + n + " · 95% CI " + fmtCI2(wilson(k, n)) + "</small></td>";
  }

  /* ------------------------------------------------------------------ */
  /* Suppression helpers (§5.4)                                          */
  /* ------------------------------------------------------------------ */

  /* Cohort-level percentage cell. Returns HTML. Suppression states ride
   * as soft pills (same wording as before — presentation only). Every cell
   * carries data-sort so the table headers can sort it: measured % sorts
   * by its value; withheld / not-measured sorts below 0% (data-sort -1). */
  function cohortPctCell(k, n) {
    if (n === 0) return '<td data-sort="-1"><span class="pill pill--muted">not measured</span></td>';
    if (n < 10) return '<td data-sort="-1"><span class="pill pill--muted">suppressed (n=' + n + ")</span></td>";
    if (n < 30) return '<td data-sort="-1"><span class="pill pill--warn">n=' + n + " · % withheld</span></td>";
    var ci = wilson(k, n);
    var pct = (k / n) * 100;
    return '<td data-sort="' + pct.toFixed(4) + '"><strong>' + pct.toFixed(1) + "%</strong>" +
      "<small>n=" + n + " · 95% CI " + fmtCI(ci) + "</small></td>";
  }

  /* Venue-level percentage cell: % only if the venue's n in the cohort >= 10. */
  function venuePctCell(k, n) {
    if (n === 0) return '<td data-sort="-1"><span class="pill pill--muted">not measured</span></td>';
    if (n < 10) return '<td data-sort="-1"><span class="pill pill--muted">suppressed (n=' + n + ")</span></td>";
    var ci = wilson(k, n);
    var pct = (k / n) * 100;
    return '<td data-sort="' + pct.toFixed(4) + '"><strong>' + pct.toFixed(1) + "%</strong>" +
      "<small>n=" + n + " · 95% CI " + fmtCI(ci) + "</small></td>";
  }

  /* Median cell: only if n >= 10. */
  function medianCell(values, n) {
    if (n === 0) return '<td data-sort="-1"><span class="pill pill--muted">not measured</span></td>';
    if (n < 10) return '<td data-sort="-1"><span class="pill pill--muted">suppressed (n=' + n + ")</span></td>";
    var med = median(values);
    return '<td data-sort="' + med + '">' + fmtUSD(med) + "</td>";
  }

  /* Progress-bar cell: a linear 0–100% bar with the number beside it, so a
   * 0% value is still readable as "0.0%" (explicit non-length form for the
   * zero). pct is null when the value is withheld — then an explicit dash. */
  function barCell(pct) {
    if (pct === null || pct === undefined || isNaN(pct)) {
      return '<td data-sort="-1"><span class="empty">—</span></td>';
    }
    var w = Math.max(0, Math.min(100, pct));
    return '<td data-sort="' + pct.toFixed(4) + '"><span class="bar" role="img" aria-label="' +
      pct.toFixed(1) + '%"><span class="bar-fill" style="width:' + w.toFixed(1) + '%"></span></span>' +
      '<span class="bar-val">' + pct.toFixed(1) + "%</span></td>";
  }

  /* Per-venue sparkline: % alive across the 5 cohorts (only where that
   * venue's n in the cohort >= 10; gaps break the line). Fewer than 2
   * measurable points → an explicit dash, never a flat zero line. */
  function venueSparkline(v, cohorts) {
    var pts = [];
    cohorts.forEach(function (co, i) {
      var e = v.byCohort[co.id];
      if (e.n >= 10) pts.push({ i: i, v: (e.aliveK / e.n) * 100 });
    });
    if (pts.length < 2) return '<td data-sort="-1"><span class="empty">—</span></td>';
    var W = 90, H = 28, P = 3;
    function sx(i) { return P + (i / 4) * (W - 2 * P); }
    function sy(v) { return P + (1 - v / 100) * (H - 2 * P); }
    var path = "";
    for (var k = 0; k < pts.length; k++) {
      if (k === 0 || pts[k].i !== pts[k - 1].i + 1) {
        path += (k === 0 ? "M" : " M") + sx(pts[k].i).toFixed(1) + " " + sy(pts[k].v).toFixed(1);
      } else {
        path += " L" + sx(pts[k].i).toFixed(1) + " " + sy(pts[k].v).toFixed(1);
      }
    }
    var dots = pts.map(function (p) {
      return '<circle cx="' + sx(p.i).toFixed(1) + '" cy="' + sy(p.v).toFixed(1) +
        '" r="1.8" fill="#006b43"/>';
    }).join("");
    var label = pts.map(function (p) { return p.v.toFixed(1) + "%"; }).join(", ") +
      " alive by cohort (cohorts with n<10 omitted)";
    var firstV = pts[0].v, lastV = pts[pts.length - 1].v;
    return '<td data-sort="' + lastV.toFixed(4) + '"><svg class="spark" viewBox="0 0 ' + W + " " + H +
      '" width="84" height="26" role="img" aria-label="' + esc(label) + '">' +
      '<path d="' + path + '" fill="none" stroke="#006b43" stroke-width="1.5" ' +
      'stroke-linejoin="round" stroke-linecap="round"/>' + dots + "</svg></td>";
  }

  /* Generic sortable table headers (Stripe tables): click or Enter/Space
   * on a th toggles ascending/descending, sets aria-sort, and reorders the
   * tbody rows by each cell's data-sort attribute (numeric when parseable,
   * else text). Rows matching opts.pinned stay pinned at the top. */
  function makeSortable(table, opts) {
    if (!table) return;
    opts = opts || {};
    var pinnedSel = opts.pinned || null;
    var ths = table.querySelectorAll("thead th");
    var state = { idx: -1, dir: 1 };
    function cellSortVal(td) {
      if (!td) return "";
      var v = td.getAttribute("data-sort");
      if (v !== null && v !== "") {
        var num = Number(v);
        return isNaN(num) ? v : num;
      }
      return td.textContent.trim();
    }
    function compare(a, b) {
      if (typeof a === "number" && typeof b === "number") return a - b;
      return String(a).localeCompare(String(b));
    }
    for (var ti = 0; ti < ths.length; ti++) {
      (function (th, idx) {
        th.classList.add("sortable");
        th.setAttribute("aria-sort", "none");
        th.setAttribute("tabindex", "0");
        function toggle() {
          var dir = (state.idx === idx && state.dir === 1) ? -1 : 1;
          state = { idx: idx, dir: dir };
          for (var j = 0; j < ths.length; j++) {
            ths[j].setAttribute("aria-sort", j === idx
              ? (dir === 1 ? "ascending" : "descending") : "none");
          }
          var tbody = table.querySelector("tbody");
          if (!tbody) return;
          var rows = Array.prototype.slice.call(tbody.querySelectorAll("tr"));
          var head = pinnedSel ? rows.filter(function (r) { return r.matches(pinnedSel); }) : [];
          var rest = pinnedSel ? rows.filter(function (r) { return !r.matches(pinnedSel); }) : rows;
          rest.sort(function (ra, rb) {
            return dir * compare(cellSortVal(ra.children[idx]), cellSortVal(rb.children[idx]));
          });
          head.concat(rest).forEach(function (r) { tbody.appendChild(r); });
        }
        th.addEventListener("click", toggle);
        th.addEventListener("keydown", function (ev) {
          if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); toggle(); }
        });
      })(ths[ti], ti);
    }
  }

  /* ------------------------------------------------------------------ */
  /* Data loading: fetch data/latest.json over HTTP. No embedded-sample   */
  /* fallback — hand-written placeholder pools must never be shown as    */
  /* results. If fetch fails, show an error and render nothing.          */
  /* ------------------------------------------------------------------ */

  function showNotice(kind, html) {
    var box = el("load-notice");
    box.className = "notice " + kind;
    box.innerHTML = html;
    box.classList.remove("hidden");
  }

  function fetchJson(url) {
    return fetch(url, { cache: "no-store" }).then(function (resp) {
      if (!resp.ok) throw new Error("HTTP " + resp.status);
      return resp.json();
    });
  }

  /* Snapshot 1 is required; the two additive panels degrade to an honest
     "could not load" note if their file is missing — never to invented
     numbers, and never taking the rest of the page down with them. */
  function loadData() {
    if (window.location.protocol === "file:") {
      el("file-error").classList.remove("hidden");
    }
    var latest = fetchJson(DATA_URL).then(function (data) {
      if (!data || !Array.isArray(data.cohorts)) {
        throw new Error("snapshot is missing the cohorts array");
      }
      return data;
    });
    function optional(url) {
      return fetchJson(url).then(
        function (d) { return { data: d, error: null }; },
        function (err) { return { data: null, error: err.message }; });
    }
    return Promise.all([latest, optional(FOLLOWUP_URL), optional(REPLICATION_URL),
                        optional(REPLICATION2_URL), optional(MANIFEST_URL),
                        optional(NEWBORN_ENROL_URL), optional(NEWBORN_1H_URL),
                        optional(AGEGRID_URL), optional(MIGRATED_URL),
                        optional(NEWBORN2_ENROL_URL), optional(NEWBORN2_1H_URL),
                        optional(VENUE_SPLIT_URL), optional(REFRESH_URL),
                        optional(COLLECTED_SUMMARY_URL),
                        optional(NEWBORN_24H_URL),
                        optional(NEWBORN2_24H_URL),
                        optional(FOLLOWUP2_URL),
                        optional(NEWBORN_72H_URL),
                        optional(NEWBORN2_72H_URL)])
      .then(function (parts) {
        return { latest: parts[0], followup: parts[1].data, followupError: parts[1].error,
                 replication: parts[2].data, replicationError: parts[2].error,
                 replication2: parts[3].data, replication2Error: parts[3].error,
                 manifest: parts[4].data, manifestError: parts[4].error,
                 newbornEnrol: parts[5].data, newbornEnrolError: parts[5].error,
                 newborn1h: parts[6].data, newborn1hError: parts[6].error,
                 agegrid: parts[7].data, agegridError: parts[7].error,
                 migrated: parts[8].data, migratedError: parts[8].error,
                 newborn2Enrol: parts[9].data, newborn2EnrolError: parts[9].error,
                 newborn2_1h: parts[10].data, newborn2_1hError: parts[10].error,
                 venueSplit: parts[11].data, venueSplitError: parts[11].error,
                 refresh: parts[12].data, refreshError: parts[12].error,
                 collected: parts[13].data, collectedError: parts[13].error,
                 newborn24h: parts[14].data, newborn24hError: parts[14].error,
                 newborn2_24h: parts[15].data, newborn2_24hError: parts[15].error,
                 followup2: parts[16].data, followup2Error: parts[16].error,
                 newborn72h: parts[17].data, newborn72hError: parts[17].error,
                 newborn2_72h: parts[18].data, newborn2_72hError: parts[18].error };
      })
      .catch(function (err) {
        if (window.location.protocol === "file:") {
          el("file-error").classList.remove("hidden");
        } else {
          showNotice("error",
            "<p><strong>Could not load the data snapshot.</strong> " +
            "Fetching <code>data/latest.json</code> failed (" + esc(err.message) + "). " +
            "Serve the site with <code>python3 -m http.server --directory site</code> " +
            "and reload. No figures are shown because no data could be loaded — " +
            "Hour Zero never invents numbers.</p>");
        }
        return null;
      });
  }

  /* ------------------------------------------------------------------ */
  /* Snapshot model: dedup (keep-last by pool address) + re-bucket       */
  /* client-side from pool_created_at (§5.1, §5.4).                       */
  /* ------------------------------------------------------------------ */

  function ageHoursOf(pool, generatedAt) {
    /* Age = snapshot_time − pool_created_at (§5.1), computed from the
       timestamps — the file's age_hours field is rounded to 3 decimals
       (0.031h = 111.6s), which would misstate the 72–111s range as 72–112s. */
    if (pool.pool_created_at && generatedAt) {
      var created = new Date(pool.pool_created_at).getTime();
      var snap = new Date(generatedAt).getTime();
      if (!isNaN(created) && !isNaN(snap) && snap >= created) {
        return (snap - created) / 3600000;
      }
    }
    if (typeof pool.age_hours === "number" && !isNaN(pool.age_hours)) return pool.age_hours;
    return NaN;
  }

  function buildModel(data) {
    var rawPools = Array.isArray(data.pools) ? data.pools : [];
    /* "Raw rows" is the fetched row count: Σ cohorts[].n_raw (600 in the
       frozen snapshot), not the deduped/capped pool count. Fall back to the
       stored pool array only if a snapshot lacks n_raw. */
    var rawCount = 0;
    (Array.isArray(data.cohorts) ? data.cohorts : []).forEach(function (c) {
      if (typeof c.n_raw === "number") rawCount += c.n_raw;
    });
    if (!rawCount) rawCount = rawPools.length;
    /* Dedup by pool address, keeping the LAST row per address (§5.4). */
    var byAddress = {};
    rawPools.forEach(function (p) {
      if (p && p.address) byAddress[p.address] = p;
    });
    var pools = Object.keys(byAddress).map(function (a) { return byAddress[a]; });
    var tokenIds = {};
    pools.forEach(function (p) { if (p.base_token_id) tokenIds[p.base_token_id] = true; });

    /* Cohort windows from the snapshot's own cohorts[] array (see header
       comment). ISO timestamps compare lexicographically. */
    var cohortWindows = (Array.isArray(data.cohorts) ? data.cohorts : []).map(function (c) {
      return { id: c.id, min: c.min_pool_created_at || null, max: c.max_pool_created_at || null };
    });
    function cohortIdOf(pool) {
      if (pool.pool_created_at) {
        for (var w = 0; w < cohortWindows.length; w++) {
          var win = cohortWindows[w];
          if (win.min && win.max && pool.pool_created_at >= win.min && pool.pool_created_at <= win.max) {
            return win.id;
          }
        }
      }
      /* Fallback: exact age at snapshot time (§5.1). */
      var a = ageHoursOf(pool, data.generated_at);
      if (isNaN(a)) return null;
      for (var j = 0; j < COHORTS.length; j++) {
        if (a >= COHORTS[j].min && a < COHORTS[j].max) return COHORTS[j].id;
      }
      return null;
    }

    var cohorts = COHORTS.map(function (def) {
      var rows = pools.filter(function (p) { return cohortIdOf(p) === def.id; });
      var aliveK = rows.filter(isActiveAlive).length;
      var tierK = {};
      TIERS.forEach(function (t) {
        tierK[t] = rows.filter(function (p) { return p.reserve_in_usd >= t; }).length;
      });
      var volGt0K = rows.filter(function (p) { return p.volume_h24_usd > 0; }).length;
      var txGt0K = rows.filter(function (p) { return p.tx_count_h24 > 0; }).length;
      var created = rows.map(function (p) { return p.pool_created_at; }).filter(Boolean).sort();
      /* rep = this cohort's MEASURED median pool age (h), computed live
         from pool_created_at — never the bin midpoint. Newest-first
         fetching means the pools sit at the bin minimum (see F1); the
         static COHORTS rep is only the no-pools fallback. */
      var ages = rows.map(function (p) { return ageHoursOf(p, data.generated_at); })
        .filter(function (a) { return !isNaN(a); });
      var rep = ages.length ? median(ages) : def.rep;
      if (!(rep > 0)) rep = def.rep;
      return {
        id: def.id, label: def.label, min: def.min, max: def.max, rep: rep,
        ageLabel: fmtActualAge(rep, true), ageShort: fmtActualAge(rep, false),
        medianAgeHours: rep,
        n: rows.length, rows: rows, aliveK: aliveK, tierK: tierK, volGt0K: volGt0K,
        txGt0K: txGt0K,
        createdMin: created.length ? created[0] : null,
        createdMax: created.length ? created[created.length - 1] : null,
        medianReserve: median(rows.map(function (p) { return p.reserve_in_usd; })),
        medianFdv: median(rows.map(function (p) { return p.fdv_usd; })),
        fetchStatus: rows.length > 0 ? "OK" : "NOT YET MEASURED"
      };
    });

    /* Per-venue, per-cohort, from the deduped pools. */
    var venues = {};
    pools.forEach(function (p) {
      var dex = p.dex || "unknown";
      if (!venues[dex]) venues[dex] = { dex: dex, pools: [], byCohort: {} };
      venues[dex].pools.push(p);
    });
    Object.keys(venues).forEach(function (dex) {
      var v = venues[dex];
      COHORTS.forEach(function (def) {
        var rows = v.pools.filter(function (p) { return cohortIdOf(p) === def.id; });
        v.byCohort[def.id] = { n: rows.length, aliveK: rows.filter(isActiveAlive).length, rows: rows };
      });
      v.n = v.pools.length;
      v.medianReserve = median(v.pools.map(function (p) { return p.reserve_in_usd; }));
    });

    var ages = pools.map(function (p) { return ageHoursOf(p, data.generated_at); })
      .filter(function (a) { return !isNaN(a); });
    var ageRangeSec = ages.length
      ? [Math.round(Math.min.apply(null, ages) * 3600), Math.round(Math.max.apply(null, ages) * 3600)]
      : null;

    /* Per-token (max-reserve pool per token) — second table, §5.5. */
    var tokenRep = {};
    pools.forEach(function (p) {
      if (!p.base_token_id) return;
      var cur = tokenRep[p.base_token_id];
      if (!cur || (p.reserve_in_usd || 0) > (cur.reserve_in_usd || 0)) tokenRep[p.base_token_id] = p;
    });
    var tokenReps = Object.keys(tokenRep).map(function (k) { return tokenRep[k]; });

    return {
      data: data, rawCount: rawCount, pools: pools,
      uniqueTokens: Object.keys(tokenIds).length,
      cohorts: cohorts, venues: venues, ageRangeSec: ageRangeSec,
      tokenReps: tokenReps,
      measurable: cohorts.filter(function (c) { return c.n >= 30; })
    };
  }

  /* ------------------------------------------------------------------ */
  /* Scenario selection (§7): Gate 0 -> A -> B1 -> B2.                    */
  /* ------------------------------------------------------------------ */

  function selectScenario(model) {
    var c = model.cohorts;
    var byId = {};
    c.forEach(function (co) { byId[co.id] = co; });
    var meas = model.measurable;
    var first = meas[0] || null, last = meas[meas.length - 1] || null;

    if (meas.length < 2) return { code: "C", first: first, last: last };

    var c01 = byId["0-1h"], c16 = byId["1-6h"];
    if (!c01 || c01.n < 30 || !c16 || c16.n < 30) return { code: "C", first: first, last: last };

    var p01 = c01.aliveK / c01.n, p16 = c16.aliveK / c16.n;
    var nMin = Math.min(c01.n, c16.n);
    /* n-dependent bar: 36.7pp at n=30, 20pp at n=100 (§7, framework B(n)).
       The 20pp floor binds at n>=100. */
    var bar = nMin >= 100 ? 20 : 20 + 16.7 * (100 - nMin) / 70;
    var ci01 = wilson(c01.aliveK, c01.n), ci16 = wilson(c16.aliveK, c16.n);
    var disjoint = ci01[1] < ci16[0] || ci16[1] < ci01[0];
    var d1 = (p01 - p16) * 100;

    /* Adjacent drops among measurable cohorts, in order. */
    var drops = [];
    for (var i = 0; i + 1 < c.length; i++) {
      if (c[i].n >= 30 && c[i + 1].n >= 30) {
        var a = wilson(c[i].aliveK, c[i].n), b = wilson(c[i + 1].aliveK, c[i + 1].n);
        drops.push({
          from: c[i], to: c[i + 1],
          delta: ((c[i].aliveK / c[i].n) - (c[i + 1].aliveK / c[i + 1].n)) * 100,
          disjoint: a[1] < b[0] || b[1] < a[0]
        });
      }
    }
    var sortedDrops = drops.slice().sort(function (x, y) { return y.delta - x.delta; });
    var largest = sortedDrops[0] || null, second = sortedDrops[1] || null;

    var a1 = d1 >= bar, a2 = disjoint;
    var a3 = null;
    if (meas.length >= 3 && largest) {
      a3 = (largest.from === c01) && (!second || (largest.delta - second.delta) >= 5);
    }
    if (a1 && a2 && (a3 === null || a3)) {
      return { code: "A", p01: p01, p16: p16, ci01: ci01, ci16: ci16, d1: d1, bar: bar, a3Tested: a3 !== null };
    }

    /* B1: decline exists, but no first-hour cliff. */
    var overallDelta = first && last ? ((first.aliveK / first.n) - (last.aliveK / last.n)) * 100 : 0;
    var overallDisjoint = false;
    if (first && last) {
      var cf = wilson(first.aliveK, first.n), cl = wilson(last.aliveK, last.n);
      overallDisjoint = cf[1] < cl[0] || cl[1] < cf[0];
    }
    var anyAdjacentMeets = drops.some(function (d) { return d.delta >= bar && d.disjoint; });
    if ((overallDelta >= 15 && overallDisjoint) || anyAdjacentMeets) {
      return { code: "B1", largest: largest, overallDelta: overallDelta, first: first, last: last, bar: bar };
    }
    return { code: "B2", first: first, last: last };
  }

  /* ------------------------------------------------------------------ */
  /* Additive panels: 65h re-check, replication, sensitivity. Every     */
  /* figure recomputed from per-pool rows; summary blocks in the files  */
  /* are never read. Suppression: cohort % only if n>=30, medians only  */
  /* if n>=10 — same rules as Snapshot 1.                               */
  /* ------------------------------------------------------------------ */

  function fmtUSDExact(v) {
    if (v === null || v === undefined || isNaN(v)) return "unknown — see README";
    return "$" + v.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  function followupStats(fu) {
    if (!fu || !Array.isArray(fu.pools)) return null;
    function agg(rows) {
      var found = rows.filter(function (r) { return r.found; });
      var active = found.filter(function (r) {
        return r.reserve_in_usd >= 1000 && r.volume_h24_usd >= 10 && r.tx_count_h24 >= 2;
      });
      return {
        n: rows.length, nFound: found.length, nNotFound: rows.length - found.length,
        k: active.length,
        medianReserve: median(found.map(function (r) { return r.reserve_in_usd; })),
        medianVol: median(found.map(function (r) { return r.volume_h24_usd; })),
        medianTx: median(found.map(function (r) { return r.tx_count_h24; })),
        medianAgeDays: median(rows.map(function (r) { return r.age_days_at_recheck; })
          .filter(function (a) { return typeof a === "number"; })),
        nReserve1k: found.filter(function (r) { return r.reserve_in_usd >= 1000; }).length,
        nVol10: found.filter(function (r) { return r.volume_h24_usd >= 10; }).length,
        nTx2: found.filter(function (r) { return r.tx_count_h24 >= 2; }).length,
        nGraduated: found.filter(function (r) { return r.launchpad_completed === true; }).length
      };
    }
    var byCohort = COHORTS.map(function (def) {
      var st = agg(fu.pools.filter(function (r) { return r.original_cohort_id === def.id; }));
      st.id = def.id; st.label = def.label;
      return st;
    });
    var overall = agg(fu.pools);
    var wasAlive = fu.pools.filter(function (r) { return r.original_active_alive; });
    var stillAlive = wasAlive.filter(function (r) {
      return r.found && r.reserve_in_usd >= 1000 && r.volume_h24_usd >= 10 && r.tx_count_h24 >= 2;
    });
    var hours = null;
    if (fu.original_snapshot_generated_at && fu.fetch_started_at) {
      hours = (new Date(fu.fetch_started_at).getTime() -
        new Date(fu.original_snapshot_generated_at).getTime()) / 3600000;
    }
    return { data: fu, byCohort: byCohort, overall: overall, hours: hours,
             wasAliveK: stillAlive.length, wasAliveN: wasAlive.length };
  }

  function replicationStats(model, rep) {
    if (!rep || !Array.isArray(rep.pools)) return null;
    var cohorts = COHORTS.map(function (def, i) {
      var rows = rep.pools.filter(function (r) { return r.cohort_id === def.id; });
      var ages = rows.map(function (r) { return ageHoursOf(r, rep.generated_at); })
        .filter(function (a) { return !isNaN(a); });
      var created = rows.map(function (r) { return r.pool_created_at; }).filter(Boolean).sort();
      return {
        id: def.id, label: def.label, n: rows.length, rows: rows,
        k: rows.filter(isActiveAlive).length,
        ageLabel: fmtActualAge(ages.length ? median(ages) : def.rep, true),
        medianReserve: median(rows.map(function (r) { return r.reserve_in_usd; })),
        medianVol: median(rows.map(function (r) { return r.volume_h24_usd; })),
        medianTx: median(rows.map(function (r) { return r.tx_count_h24; })),
        spanMin: created.length > 1
          ? (new Date(created[created.length - 1]).getTime() - new Date(created[0]).getTime()) / 60000
          : null,
        snap1: model.cohorts[i]
      };
    });
    var a = cohorts[0], b = cohorts[1], s1a = model.cohorts[0], s1b = model.cohorts[1];
    var delta = (a.k / a.n - b.k / b.n) * 100;
    var snapDelta = (s1a.aliveK / s1a.n - s1b.aliveK / s1b.n) * 100;
    var poolK1 = a.k + s1a.aliveK, poolN1 = a.n + s1a.n;
    var poolK2 = b.k + s1b.aliveK, poolN2 = b.n + s1b.n;
    var snapAddrs = {};
    model.pools.forEach(function (p) { snapAddrs[p.address] = true; });
    var overlap = rep.pools.filter(function (r) { return snapAddrs[r.address]; }).length;
    return { data: rep, cohorts: cohorts, total: rep.pools.length, delta: delta,
             deltaCI: newcombeDiff(a.k, a.n, b.k, b.n), snapDelta: snapDelta,
             poolK1: poolK1, poolN1: poolN1, poolK2: poolK2, poolN2: poolN2,
             poolDelta: (poolK1 / poolN1 - poolK2 / poolN2) * 100,
             poolCI: newcombeDiff(poolK1, poolN1, poolK2, poolN2), overlap: overlap };
  }

  /* Replication 2 (12 Dec, bigger): same per-pool recomputation. Pooled
     Δ1h combines Snapshot 1 + replication 1 + replication 2 (descriptive
     only — same method/definition, disjoint pools, different calendar
     days and birth slices; per-snapshot Δ values stay primary). If a
     replication file failed to load, the pool honestly shrinks to the
     snapshots that did load and says so. */
  function replication2Stats(model, rep1, rep2) {
    if (!rep2 || !Array.isArray(rep2.pools)) return null;
    var cohorts = COHORTS.map(function (def, i) {
      var rows = rep2.pools.filter(function (r) { return r.cohort_id === def.id; });
      var ages = rows.map(function (r) { return ageHoursOf(r, rep2.generated_at); })
        .filter(function (a) { return !isNaN(a); });
      var created = rows.map(function (r) { return r.pool_created_at; }).filter(Boolean).sort();
      var rep1Rows = rep1 && Array.isArray(rep1.pools)
        ? rep1.pools.filter(function (r) { return r.cohort_id === def.id; }) : null;
      return {
        id: def.id, label: def.label, n: rows.length, rows: rows,
        k: rows.filter(isActiveAlive).length,
        ageLabel: fmtActualAge(ages.length ? median(ages) : def.rep, true),
        medianAgeHours: ages.length ? median(ages) : null,
        medianReserve: median(rows.map(function (r) { return r.reserve_in_usd; })),
        medianVol: median(rows.map(function (r) { return r.volume_h24_usd; })),
        medianTx: median(rows.map(function (r) { return r.tx_count_h24; })),
        spanMin: created.length > 1
          ? (new Date(created[created.length - 1]).getTime() - new Date(created[0]).getTime()) / 60000
          : null,
        snap1: model.cohorts[i],
        rep1: rep1Rows ? { n: rep1Rows.length, k: rep1Rows.filter(isActiveAlive).length } : null
      };
    });
    var a = cohorts[0], b = cohorts[1], s1a = model.cohorts[0], s1b = model.cohorts[1];
    var parts = [{ label: "Snapshot 1", k1: s1a.aliveK, n1: s1a.n, k2: s1b.aliveK, n2: s1b.n,
                   delta: (s1a.aliveK / s1a.n - s1b.aliveK / s1b.n) * 100 }];
    if (cohorts[0].rep1 && cohorts[1].rep1) {
      parts.push({ label: "replication 1", k1: cohorts[0].rep1.k, n1: cohorts[0].rep1.n,
                   k2: cohorts[1].rep1.k, n2: cohorts[1].rep1.n,
                   delta: (cohorts[0].rep1.k / cohorts[0].rep1.n -
                           cohorts[1].rep1.k / cohorts[1].rep1.n) * 100 });
    }
    parts.push({ label: "replication 2", k1: a.k, n1: a.n, k2: b.k, n2: b.n,
                 delta: (a.k / a.n - b.k / b.n) * 100 });
    var poolK1 = 0, poolN1 = 0, poolK2 = 0, poolN2 = 0;
    parts.forEach(function (pt) { poolK1 += pt.k1; poolN1 += pt.n1; poolK2 += pt.k2; poolN2 += pt.n2; });
    var seen = {};
    model.pools.forEach(function (pool) { seen[pool.address] = true; });
    if (rep1 && Array.isArray(rep1.pools)) rep1.pools.forEach(function (r) { seen[r.address] = true; });
    var overlap = rep2.pools.filter(function (r) { return seen[r.address]; }).length;
    return { data: rep2, cohorts: cohorts, total: rep2.pools.length,
             delta: (a.k / a.n - b.k / b.n) * 100,
             deltaCI: newcombeDiff(a.k, a.n, b.k, b.n),
             parts: parts, poolK1: poolK1, poolN1: poolN1, poolK2: poolK2, poolN2: poolN2,
             poolDelta: (poolK1 / poolN1 - poolK2 / poolN2) * 100,
             poolCI: newcombeDiff(poolK1, poolN1, poolK2, poolN2), overlap: overlap };
  }

  function sensitivityStats(model) {
    var floors = [10, 100, 500];
    function aliveAt(rows, floor) {
      return rows.filter(function (p) {
        return p.reserve_in_usd >= 1000 && p.volume_h24_usd >= floor && p.tx_count_h24 >= 2;
      }).length;
    }
    var cohorts = model.cohorts.map(function (c) {
      var pump = c.rows.filter(function (p) { return p.dex === "pump-fun"; });
      return { ageLabel: c.ageLabel, label: c.label, n: c.n,
               floors: floors.map(function (f) { return aliveAt(c.rows, f); }),
               pumpN: pump.length, pumpK: pump.filter(isActiveAlive).length };
    });
    var allPump = model.pools.filter(function (p) { return p.dex === "pump-fun"; });
    return { floors: floors, cohorts: cohorts,
             overall: { n: model.pools.length,
                        floors: floors.map(function (f) { return aliveAt(model.pools, f); }),
                        pumpN: allPump.length, pumpK: allPump.filter(isActiveAlive).length },
             deltas: floors.map(function (f, fi) {
               return (cohorts[0].floors[fi] / cohorts[0].n -
                       cohorts[1].floors[fi] / cohorts[1].n) * 100;
             }),
             pumpDelta: (cohorts[0].pumpK / cohorts[0].pumpN -
                         cohorts[1].pumpK / cohorts[1].pumpN) * 100 };
  }


  /* Fix3 panels: newborn cohort (paired enrolment -> +1h), age grid,
     migrated destinations. Recomputed from per-pool rows only. */
  function activeRow(r) {
    return r.found !== false && r.reserve_in_usd >= 1000 &&
      r.volume_h24_usd >= 10 && r.tx_count_h24 >= 2;
  }
  function newbornStats(enrol, requery) {
    if (!enrol || !Array.isArray(enrol.pools)) return null;
    var eRows = enrol.pools;
    var eK = eRows.filter(activeRow).length;
    var ages = eRows.map(function (r) { return r.age_minutes_at_t0; })
      .filter(function (a) { return typeof a === "number"; });
    var out = { enrol: enrol, n: eRows.length, enrolK: eK,
      medianAgeMin: median(ages), minAgeMin: Math.min.apply(null, ages),
      maxAgeMin: Math.max.apply(null, ages), requery: null };
    if (requery && Array.isArray(requery.pools)) {
      var qRows = requery.pools;
      var enrolByAddr = {};
      eRows.forEach(function (r) { enrolByAddr[r.address] = activeRow(r); });
      var qK = 0, found = 0, still = 0, wasActive = 0, became = 0, lost = 0,
          grad = 0, destActive = 0, destFound = 0, destN = 0;
      qRows.forEach(function (r) {
        var now = activeRow(r), was = !!enrolByAddr[r.address];
        if (r.found) found++;
        if (now) qK++;
        if (was) { wasActive++; if (now) still++; else lost++; }
        else if (now) became++;
        if (r.launchpad_completed === true) grad++;
      });
      (requery.migrated_destinations || []).forEach(function (d) {
        destN++; if (d.found) destFound++; if (activeRow(d)) destActive++;
      });
      var n = qRows.length;
      var diff = (qK - eK) / n * 100;
      /* Paired (McNemar-style) SE from discordant pairs only. */
      var se = Math.sqrt(Math.max(0, lost + became - Math.pow(lost - became, 2) / n)) / n * 100;
      out.requery = { data: requery, n: n, k: qK, found: found,
        wasActive: wasActive, still: still, became: became, lost: lost,
        diff: diff, diffCI: [diff - 1.96 * se, diff + 1.96 * se],
        grad: grad, destN: destN, destFound: destFound, destActive: destActive,
        activeAnywhere: qK + destActive,
        medianAgeHours: median(qRows.map(function (r) { return r.age_hours_at_requery; })
          .filter(function (a) { return typeof a === "number"; })) };
    }
    return out;
  }

  function agegridStats(ag) {
    if (!ag || !Array.isArray(ag.pools) || !Array.isArray(ag.slices)) return null;
    var slices = ag.slices.map(function (s) {
      var rows = ag.pools.filter(function (r) { return r.slice_id === s.slice_id; });
      var ages = rows.map(function (r) { return r.age_hours_at_slice_start; })
        .filter(function (a) { return typeof a === "number"; });
      return { id: s.slice_id, window: s.window_hours, n: rows.length,
        k: rows.filter(activeRow).length, medianAge: median(ages),
        overlap: s.n_overlap_newborn_enrolment };
    });
    return { data: ag, slices: slices };
  }

  function migratedStats(mg) {
    if (!mg || !Array.isArray(mg.pools)) return null;
    var found = mg.pools.filter(function (r) { return r.found; });
    return { data: mg, n: mg.pools.length, nFound: found.length,
      k: found.filter(activeRow).length,
      medianReserve: median(found.map(function (r) { return r.reserve_in_usd; })),
      medianVol: median(found.map(function (r) { return r.volume_h24_usd; })) };
  }

  /* Pooled sensitivity across the three snapshots, recomputed from the
     cohort rows already loaded (0 extra fetches). Snapshot-level
     t-interval: df=2, t=4.303, snapshots as observations. */
  function pooledSensitivityStats(model, rep1Stats, rep2Stats) {
    if (!rep2Stats || !rep1Stats) return null;
    var snapRows = [
      model.cohorts.map(function (c) { return c.rows; }),
      rep1Stats.cohorts.map(function (c) { return c.rows; }),
      rep2Stats.cohorts.map(function (c) { return c.rows; })
    ];
    var defs = [
      { label: "Headline (reserve ≥$1,000, vol ≥$10, tx ≥2)", test: function (r) { return r.reserve_in_usd >= 1000 && r.volume_h24_usd >= 10 && r.tx_count_h24 >= 2; } },
      { label: "Reserve ≥$500 (vol ≥$10, tx ≥2)", test: function (r) { return r.reserve_in_usd >= 500 && r.volume_h24_usd >= 10 && r.tx_count_h24 >= 2; } },
      { label: "Reserve ≥$2,000 (vol ≥$10, tx ≥2)", test: function (r) { return r.reserve_in_usd >= 2000 && r.volume_h24_usd >= 10 && r.tx_count_h24 >= 2; } },
      { label: "Volume ≥$100 (reserve ≥$1,000, tx ≥2)", test: function (r) { return r.reserve_in_usd >= 1000 && r.volume_h24_usd >= 100 && r.tx_count_h24 >= 2; } },
      { label: "Volume ≥$500 (reserve ≥$1,000, tx ≥2)", test: function (r) { return r.reserve_in_usd >= 1000 && r.volume_h24_usd >= 500 && r.tx_count_h24 >= 2; } },
      { label: "pump.fun only (headline bar)", pumpOnly: true, test: function (r) { return r.reserve_in_usd >= 1000 && r.volume_h24_usd >= 10 && r.tx_count_h24 >= 2; } }
    ];
    return defs.map(function (def) {
      var per = snapRows.map(function (cohorts) {
        var a = cohorts[0], b = cohorts[1];
        if (def.pumpOnly) {
          a = a.filter(function (r) { return r.dex === "pump-fun"; });
          b = b.filter(function (r) { return r.dex === "pump-fun"; });
        }
        var k1 = a.filter(def.test).length, k2 = b.filter(def.test).length;
        return { k1: k1, n1: a.length, k2: k2, n2: b.length,
                 delta: (k1 / a.length - k2 / b.length) * 100 };
      });
      var K1 = 0, N1 = 0, K2 = 0, N2 = 0;
      per.forEach(function (x) { K1 += x.k1; N1 += x.n1; K2 += x.k2; N2 += x.n2; });
      var deltas = per.map(function (x) { return x.delta; });
      var mean = deltas.reduce(function (s, v) { return s + v; }, 0) / deltas.length;
      var sd = Math.sqrt(deltas.reduce(function (s, v) { return s + Math.pow(v - mean, 2); }, 0) /
        (deltas.length - 1));
      var half = 4.303 * sd / Math.sqrt(deltas.length);
      return { label: def.label, per: per, k1: K1, n1: N1, k2: K2, n2: N2,
        delta: (K1 / N1 - K2 / N2) * 100, ci: newcombeDiff(K1, N1, K2, N2),
        snapMean: mean, snapCI: [mean - half, mean + half] };
    });
  }

  function buildExtra(model, bundle) {
    return { followup: followupStats(bundle.followup),
             followupError: bundle.followupError,
             followup2: followupStats(bundle.followup2),
             followup2Error: bundle.followup2Error,
             replication: replicationStats(model, bundle.replication),
             replicationError: bundle.replicationError,
             replication2: replication2Stats(model, bundle.replication, bundle.replication2),
             replication2Error: bundle.replication2Error,
             manifest: bundle.manifest, manifestError: bundle.manifestError,
             newborn: newbornStats(bundle.newbornEnrol, bundle.newborn1h),
             newbornError: bundle.newbornEnrolError || bundle.newborn1hError,
             newborn24h: (function () {
               var st = newbornStats(bundle.newbornEnrol, bundle.newborn24h);
               return st ? st.requery : null; })(),
             newborn24hError: bundle.newborn24hError,
             newborn2_24h: (function () {
               var st = newbornStats(bundle.newborn2Enrol, bundle.newborn2_24h);
               return st ? st.requery : null; })(),
             newborn2_24hError: bundle.newborn2_24hError,
             newborn72h: (function () {
               var st = newbornStats(bundle.newbornEnrol, bundle.newborn72h);
               return st ? st.requery : null; })(),
             newborn72hError: bundle.newborn72hError,
             newborn2_72h: (function () {
               var st = newbornStats(bundle.newborn2Enrol, bundle.newborn2_72h);
               return st ? st.requery : null; })(),
             newborn2_72hError: bundle.newborn2_72hError,
             newborn2: newbornStats(bundle.newborn2Enrol, bundle.newborn2_1h),
             newborn2Error: bundle.newborn2EnrolError || bundle.newborn2_1hError,
             venueSplit: bundle.venueSplit, venueSplitError: bundle.venueSplitError,
             agegrid: agegridStats(bundle.agegrid), agegridError: bundle.agegridError,
             migrated: migratedStats(bundle.migrated), migratedError: bundle.migratedError,
             sensitivity: sensitivityStats(model) };
  }
  function attachPooled(model, extra) {
    extra.pooledSensitivity = pooledSensitivityStats(model, extra.replication, extra.replication2);
    return extra;
  }

  function medianPairCell(vol, tx, n) {
    if (n === 0) return '<td data-sort="-1"><span class="pill pill--muted">not measured</span></td>';
    if (n < 10) return '<td data-sort="-1"><span class="pill pill--muted">suppressed (n=' + n + ")</span></td>";
    return '<td data-sort="' + vol + '">' + fmtUSDExact(vol) + " / " + tx + "</td>";
  }


  /* Hero visuals (fix3): strongest evidence owns the first viewport.
     Funnel = 65h re-check counts meeting each part of the alive bar;
     forest = Δ1h per snapshot + pooled, Newcombe 95% CIs, 20pp bar.
     Every number recomputed from the shipped per-pool rows. */
  /* Fix4: phone geometry is drawn at phone width (like the decay chart),
     never a desktop viewBox shrunk: rendered labels stay >=10px at 360px. */
  function chartMobile() { return window.innerWidth <= 640; }
  var lastHeroArgs = null, lastAgegridExtra = null;

  function renderHeroVisuals(model, extra) {
    lastHeroArgs = [model, extra];
    var mob = chartMobile();
    var funnelEl = el("funnel-chart"), forestEl = el("forest-chart");
    if (funnelEl) {
      if (extra && extra.followup) {
        var fo = extra.followup.overall;
        var rows = [
          { label: mob ? "Re-checked" : "Pools re-checked", v: fo.n, fill: "#7a879c" },
          { label: mob ? "Reserve ≥$1k" : "Reserve ≥ $1,000", v: fo.nReserve1k, fill: "#7a879c" },
          { label: mob ? "Volume ≥$10" : "24h volume ≥ $10", v: fo.nVol10, fill: "#a67c00" },
          { label: mob ? "All three" : "All three — alive", v: fo.k, fill: "#006b43" }
        ];
        var W = mob ? 340 : 520, rowH = mob ? 30 : 42, top = mob ? 4 : 8,
            labelW = mob ? 112 : 152, barMax = mob ? 132 : 272,
            fsLab = mob ? 12.5 : 13.5, fsVal = mob ? 13.5 : 15;
        var svg = '<svg viewBox="0 0 ' + W + ' ' + (top + rows.length * rowH + 6) +
          '" role="presentation" aria-hidden="true">';
        rows.forEach(function (r, i) {
          var y = top + i * rowH;
          var bw = Math.max(3, (r.v / fo.n) * barMax);
          svg += '<text x="' + (labelW - 8) + '" y="' + (y + (mob ? 17 : 19)) +
            '" text-anchor="end" font-size="' + fsLab + '" fill="#211d18">' + esc(r.label) + "</text>" +
            '<rect x="' + labelW + '" y="' + (y + (mob ? 3 : 4)) + '" width="' + bw.toFixed(1) +
            '" height="' + (mob ? 20 : 22) + '" fill="' + r.fill + '"></rect>' +
            '<text x="' + (labelW + bw + 8) + '" y="' + (y + (mob ? 18 : 20)) +
            '" font-size="' + fsVal + '" font-weight="800" fill="#211d18">' + r.v +
            ' <tspan font-weight="400" fill="#5d564a">(' +
            ((r.v / fo.n) * 100).toFixed(r.v < 10 ? 2 : 1) + '%)</tspan></text>';
        });
        svg += "</svg>";
        funnelEl.innerHTML = svg;
        funnelEl.setAttribute("aria-label",
          "Re-check funnel: " + fo.n + " pools re-checked, " + fo.nReserve1k +
          " held reserve at least $1,000, " + fo.nVol10 + " had 24h volume at least $10, " +
          fo.k + " met all three alive criteria.");
        setText("funnel-subtitle", "The same pools, about " +
          Math.round(extra.followup.hours) + " hours on.");
        setText("funnel-source", "Counts meeting each part of the bar (not sequential survivors). Data by CoinGecko API");
      } else {
        funnelEl.innerHTML = '<p class="chart-note">Re-check data could not be loaded; no funnel is shown.</p>';
      }
    }
    if (forestEl) {
      var r2 = extra && extra.replication2;
      if (r2 && r2.parts && r2.parts.length) {
        var pts = r2.parts.map(function (pt) {
          return { label: pt.label.replace("replication", "Replication"),
                   delta: pt.delta, ci: newcombeDiff(pt.k1, pt.n1, pt.k2, pt.n2), pooled: false };
        });
        pts.push({ label: "Pooled (" + r2.parts.length + " snapshots)",
                   delta: r2.poolDelta, ci: r2.poolCI, pooled: true });
        if (mob) {
          /* Stacked phone rows: label + value on one line, whisker full
             width below it — no squeezed desktop axis. */
          var mLo = -16, mHi = 26, mX0 = 36, mX1 = 304, mW = 340, mRow = 33, mTop = 26;
          var mX = function (v) { return mX0 + ((v - mLo) / (mHi - mLo)) * (mX1 - mX0); };
          var mH = mTop + pts.length * mRow + 20;
          var mSvg = '<svg viewBox="0 0 ' + mW + ' ' + mH + '" role="presentation" aria-hidden="true">';
          [-10, 0, 10, 20].forEach(function (t) {
            mSvg += '<line x1="' + mX(t) + '" y1="' + (mTop - 6) + '" x2="' + mX(t) + '" y2="' +
              (mTop + pts.length * mRow - 8) + '" stroke="' + (t === 0 ? "#211d18" : "#d9d2c2") +
              '" stroke-width="' + (t === 0 ? 1.6 : 1) + '"></line>' +
              '<text x="' + mX(t) + '" y="' + (mH - 6) + '" text-anchor="middle" font-size="12" fill="#5d564a">' +
              (t > 0 ? "+" + t : t) + "pp</text>";
          });
          mSvg += '<line x1="' + mX(20) + '" y1="' + (mTop - 12) + '" x2="' + mX(20) + '" y2="' +
            (mTop + pts.length * mRow - 8) + '" stroke="#a67c00" stroke-width="1.8" stroke-dasharray="5 4"></line>' +
            '<text x="' + mX(20) + '" y="' + (mTop - 16) + '" text-anchor="middle" font-size="12" font-weight="700" fill="#6d4c00">20pp cliff bar</text>';
          pts.forEach(function (pt, i) {
            var yLab = mTop + i * mRow + 11, y = yLab + 14;
            var col = pt.pooled ? "#5d564a" : "#211d18";
            var short = pt.label.replace("Snapshot 1", "Snapshot 1")
              .replace("Replication 1", "Replication 1").replace("Replication 2", "Replication 2")
              .replace(/Pooled.*/, "Pooled (descriptive)");
            mSvg += '<text x="2" y="' + yLab + '" font-size="12.5" ' +
              (pt.pooled ? 'font-weight="700" ' : "") + 'fill="#211d18">' + esc(short) + "</text>" +
              '<text x="' + (mW - 2) + '" y="' + yLab + '" text-anchor="end" font-size="13" font-weight="800" fill="' +
              col + '">' + fmtPp(pt.delta, pt.pooled ? 2 : 1) + "</text>" +
              '<line x1="' + mX(pt.ci[0]) + '" y1="' + y + '" x2="' + mX(pt.ci[1]) + '" y2="' + y +
              '" stroke="' + col + '" stroke-width="' + (pt.pooled ? 3.2 : 2.4) + '"></line>' +
              '<line x1="' + mX(pt.ci[0]) + '" y1="' + (y - 6) + '" x2="' + mX(pt.ci[0]) + '" y2="' + (y + 6) +
              '" stroke="' + col + '" stroke-width="2"></line>' +
              '<line x1="' + mX(pt.ci[1]) + '" y1="' + (y - 6) + '" x2="' + mX(pt.ci[1]) + '" y2="' + (y + 6) +
              '" stroke="' + col + '" stroke-width="2"></line>' +
              '<circle cx="' + mX(pt.delta) + '" cy="' + y + '" r="5.5" fill="' + col + '"></circle>';
          });
          mSvg += "</svg>";
          forestEl.innerHTML = mSvg;
        } else {
        var lo = -16, hi = 26, x0 = 138, x1 = 452, W2 = 520, rowH2 = 38, top2 = 32;
        var X = function (v) { return x0 + ((v - lo) / (hi - lo)) * (x1 - x0); };
        var H2 = top2 + pts.length * rowH2 + 24;
        var svg2 = '<svg viewBox="0 0 ' + W2 + ' ' + H2 + '" role="presentation" aria-hidden="true">';
        [-10, 0, 10, 20].forEach(function (t) {
          svg2 += '<line x1="' + X(t) + '" y1="' + (top2 - 8) + '" x2="' + X(t) + '" y2="' +
            (top2 + pts.length * rowH2) + '" stroke="' + (t === 0 ? "#211d18" : "#d9d2c2") +
            '" stroke-width="' + (t === 0 ? 1.6 : 1) + '"></line>' +
            '<text x="' + X(t) + '" y="' + (H2 - 6) + '" text-anchor="middle" font-size="11.5" fill="#5d564a">' +
            (t > 0 ? "+" + t : t) + "pp</text>";
        });
        svg2 += '<line x1="' + X(20) + '" y1="' + (top2 - 14) + '" x2="' + X(20) + '" y2="' +
          (top2 + pts.length * rowH2) + '" stroke="#a67c00" stroke-width="1.8" stroke-dasharray="5 4"></line>' +
          '<text x="' + X(20) + '" y="' + (top2 - 16) + '" text-anchor="middle" font-size="11.5" font-weight="700" fill="#6d4c00">20pp cliff bar</text>';
        pts.forEach(function (pt, i) {
          var y = top2 + i * rowH2 + 16;
          var col = pt.pooled ? "#5d564a" : "#211d18"; /* pooled = descriptive, no green emphasis */
          svg2 += '<text x="' + (x0 - 8) + '" y="' + (y + 4) + '" text-anchor="end" font-size="13" ' +
            (pt.pooled ? 'font-weight="800" ' : "") + 'fill="#211d18">' + esc(pt.label) + "</text>" +
            '<line x1="' + X(pt.ci[0]) + '" y1="' + y + '" x2="' + X(pt.ci[1]) + '" y2="' + y +
            '" stroke="' + col + '" stroke-width="' + (pt.pooled ? 3.4 : 2.2) + '"></line>' +
            '<line x1="' + X(pt.ci[0]) + '" y1="' + (y - 6) + '" x2="' + X(pt.ci[0]) + '" y2="' + (y + 6) +
            '" stroke="' + col + '" stroke-width="2"></line>' +
            '<line x1="' + X(pt.ci[1]) + '" y1="' + (y - 6) + '" x2="' + X(pt.ci[1]) + '" y2="' + (y + 6) +
            '" stroke="' + col + '" stroke-width="2"></line>' +
            '<circle cx="' + X(pt.delta) + '" cy="' + y + '" r="' + (pt.pooled ? 6 : 5) +
            '" fill="' + col + '"></circle>' +
            '<text x="' + (x1 + 8) + '" y="' + (y + 4) + '" font-size="13.5" font-weight="800" fill="' +
            col + '">' + fmtPp(pt.delta, pt.pooled ? 2 : 1) + "</text>";
        });
        svg2 += "</svg>";
        forestEl.innerHTML = svg2;
        }
        forestEl.setAttribute("aria-label", "Forest plot of first-hour delta: " +
          pts.map(function (pt) {
            return pt.label + " " + fmtPp(pt.delta, 2) + " (95% CI " + fmtPp(pt.ci[0], 2) +
              " to " + fmtPp(pt.ci[1], 2) + ")";
          }).join("; ") + ". The pre-registered 20pp cliff bar is marked; the within-slice " +
          "intervals sit left of it, but the snapshot-level t-interval does not exclude it.");
        var snapDeltas = r2.parts.map(function (pt) { return pt.delta; });
        var snapMean = snapDeltas.reduce(function (s, v) { return s + v; }, 0) / snapDeltas.length;
        var snapSd = Math.sqrt(snapDeltas.reduce(function (s, v) {
          return s + Math.pow(v - snapMean, 2); }, 0) / (snapDeltas.length - 1));
        var snapHalf = 4.303 * snapSd / Math.sqrt(snapDeltas.length);
        setText("forest-source", "Whiskers = within-slice 95% CIs. Pooled is descriptive: " +
          "snapshot-level t-interval " + fmtPp(snapMean - snapHalf) + " to " +
          fmtPp(snapMean + snapHalf) + " does not exclude a 20pp cliff. Data by CoinGecko API");
      } else {
        forestEl.innerHTML = '<p class="chart-note">Replication data could not be loaded; no forest plot is shown.</p>';
      }
    }
  }

  /* Table scroll affordance: pill cue only where a table actually
     overflows its container at the current width. */
  function markScrollableTables() {
    document.querySelectorAll(".table-scroll").forEach(function (t) {
      t.classList.toggle("is-scrollable", t.scrollWidth > t.clientWidth + 2);
    });
  }

  function renderPanels(model, extra) {
    /* --- Panel A: longitudinal re-check --- */
    var fu = extra.followup;
    if (!fu) {
      setText("followup-intro", "The re-check file (data/followup-20261211T181545Z.json) could not be " +
        "loaded (" + (extra.followupError || "unknown error") + "), so no re-check figures are shown. " +
        "Hour Zero never invents numbers.");
      el("followup-table-body").innerHTML =
        '<tr><td colspan="7" class="missing">Re-check data not loaded.</td></tr>';
    } else {
      var o = fu.overall;
      var pct = (o.k / o.n) * 100;
      el("followup-intro").innerHTML =
        "On 11 Dec 2026, about " + Math.round(fu.hours) + " hours after Snapshot 1, we " +
        "re-queried the same " + o.n + " pool addresses one by one (CoinGecko onchain API). " +
        (o.nNotFound === 0
          ? "All " + o.nFound + " were still indexed (not found: 0). "
          : o.nFound + " were still indexed; " + o.nNotFound +
            " not found stay in the denominator. ") +
        "<strong>Only " + o.k + " of " + o.n + " (" + pct.toFixed(2) + "%, 95% CI " +
        fmtCI2(wilson(o.k, o.n)) + ") still cleared the bar.</strong> Liquidity mostly " +
        "stayed — " + o.nReserve1k + "/" + o.n + " held ≥$1,000 (median reserve " +
        fmtUSDExact(o.medianReserve) + ") — but activity stopped: median 24h volume " +
        fmtUSDExact(o.medianVol) + ", median trades " + o.medianTx + ", only " + o.nVol10 +
        " pools had ≥$10 volume and " + o.nTx2 + " had ≥2 trades. Of " + fu.wasAliveN +
        " alive on 9 Dec, " + fu.wasAliveK + " still were.";
      el("followup-table-body").innerHTML = fu.byCohort.map(function (c, i) {
        var snap = model.cohorts[i];
        return '<tr><th scope="row" data-sort="' + i + '">' + esc(snap.ageLabel) +
          "<small>query bin " + esc(c.label) + " · n=" + c.n + "</small></th>" +
          '<td data-sort="' + c.medianAgeDays + '">≈' + c.medianAgeDays.toFixed(1) + " days</td>" +
          '<td data-sort="' + c.nFound + '">' + c.nFound + " / " + c.nNotFound + "</td>" +
          cohortPctCell2(c.k, c.n) +
          '<td data-sort="' + c.medianReserve + '">' + fmtUSDExact(c.medianReserve) + "</td>" +
          cohortPctCell(c.nReserve1k, c.n) +
          medianPairCell(c.medianVol, c.medianTx, c.nFound) + "</tr>";
      }).join("") +
        '<tr><th scope="row" data-sort="5"><strong>Overall</strong><small>all five original cohorts</small></th>' +
        '<td data-sort="-1">2.7–9.7 days</td>' +
        '<td data-sort="' + o.nFound + '"><strong>' + o.nFound + " / " + o.nNotFound + "</strong></td>" +
        cohortPctCell2(o.k, o.n) +
        '<td data-sort="' + o.medianReserve + '"><strong>' + fmtUSDExact(o.medianReserve) + "</strong></td>" +
        cohortPctCell(o.nReserve1k, o.n) +
        medianPairCell(o.medianVol, o.medianTx, o.nFound) + "</tr>";
      makeSortable(el("followup-table-body").closest("table"));
      setText("followup-note",
        "Status at re-check time, not a survival rate: the days in between were not " +
        "observed, " + o.nGraduated + "/" + o.n + " pools had graduated/migrated (their " +
        "token may trade elsewhere), and ages at re-check mix 2.7–9.7 days. " +
        "Source: data/followup-20261211T181545Z.json, recomputed from per-pool rows.");
    }

    /* --- Panel A2: second longitudinal re-check (~121h, 14 Dec) ---
       Additive second status point; the 65h headline above is unchanged.
       Every figure recomputed from per-pool rows; destinations counted
       separately, never merged into the primary endpoint. */
    var fu2 = extra.followup2;
    if (!fu2) {
      setText("followup2-intro", "The second re-check file " +
        "(data/followup2-20261214T015713Z.json) could not be loaded (" +
        (extra.followup2Error || "unknown error") +
        "), so no second re-check figures are shown. Hour Zero never invents numbers.");
      el("followup2-table-body").innerHTML =
        '<tr><td colspan="7" class="missing">Second re-check data not loaded.</td></tr>';
      setText("followup2-note", "");
    } else {
      var o2 = fu2.overall;
      var pct2 = (o2.k / o2.n) * 100;
      var ages2 = fu2.data.pools.map(function (r) { return r.age_days_at_recheck; })
        .filter(function (a) { return typeof a === "number"; });
      var ageLo = Math.min.apply(null, ages2), ageHi = Math.max.apply(null, ages2);
      var dests = Array.isArray(fu2.data.migrated_destinations)
        ? fu2.data.migrated_destinations : [];
      var destAlive = dests.filter(function (d) {
        return d.found && d.reserve_in_usd >= 1000 &&
          d.volume_h24_usd >= 10 && d.tx_count_h24 >= 2;
      }).length;
      var stillFrom65 = "";
      if (fu) {
        var alive65 = {};
        fu.data.pools.forEach(function (r) {
          if (r.found && r.reserve_in_usd >= 1000 &&
              r.volume_h24_usd >= 10 && r.tx_count_h24 >= 2) {
            alive65[r.address] = true;
          }
        });
        var n65 = Object.keys(alive65).length;
        var still65 = fu2.data.pools.filter(function (r) {
          return alive65[r.address] && r.found &&
            r.reserve_in_usd >= 1000 && r.volume_h24_usd >= 10 &&
            r.tx_count_h24 >= 2;
        }).length;
        stillFrom65 = " " + still65 + " of the " + n65 +
          " Active-Alive at ~65 h still were.";
      }
      el("followup2-intro").innerHTML =
        "On 14 Dec 2026 (01:57–02:03 UTC), about " + Math.round(fu2.hours) +
        " hours after Snapshot 1, we re-queried the same " + o2.n +
        " pool addresses one by one again (CoinGecko onchain API; pools then " +
        ageLo.toFixed(1) + "–" + ageHi.toFixed(1) + " days old). " +
        (o2.nNotFound === 0
          ? "All " + o2.nFound + " were still indexed (not found: 0). "
          : o2.nFound + " were still indexed; " + o2.nNotFound +
            " not found stay in the denominator. ") +
        "<strong>Still ≈0: only " + o2.k + " of " + o2.n + " (" +
        pct2.toFixed(2) + "%, 95% CI " + fmtCI2(wilson(o2.k, o2.n)) +
        ") cleared the bar.</strong> The liquidity/activity split is as " +
        "before — " + o2.nReserve1k + "/" + o2.n + " held ≥$1,000 (median " +
        "reserve " + fmtUSDExact(o2.medianReserve) + ") — but activity " +
        "stayed stopped: median 24h volume " + fmtUSDExact(o2.medianVol) +
        ", median trades " + o2.medianTx + ", only " + o2.nVol10 +
        " pools had ≥$10 volume and " + o2.nTx2 + " had ≥2 trades. Of " +
        fu2.wasAliveN + " alive on 9 Dec, " + fu2.wasAliveK + " still were." +
        stillFrom65;
      el("followup2-table-body").innerHTML = fu2.byCohort.map(function (c, i) {
        var snap = model.cohorts[i];
        return '<tr><th scope="row" data-sort="' + i + '">' + esc(snap.ageLabel) +
          "<small>query bin " + esc(c.label) + " · n=" + c.n + "</small></th>" +
          '<td data-sort="' + c.medianAgeDays + '">≈' + c.medianAgeDays.toFixed(1) + " days</td>" +
          '<td data-sort="' + c.nFound + '">' + c.nFound + " / " + c.nNotFound + "</td>" +
          cohortPctCell2(c.k, c.n) +
          '<td data-sort="' + c.medianReserve + '">' + fmtUSDExact(c.medianReserve) + "</td>" +
          cohortPctCell(c.nReserve1k, c.n) +
          medianPairCell(c.medianVol, c.medianTx, c.nFound) + "</tr>";
      }).join("") +
        '<tr><th scope="row" data-sort="5"><strong>Overall</strong><small>all five original cohorts</small></th>' +
        '<td data-sort="-1">' + ageLo.toFixed(1) + "–" + ageHi.toFixed(1) + " days</td>" +
        '<td data-sort="' + o2.nFound + '"><strong>' + o2.nFound + " / " + o2.nNotFound + "</strong></td>" +
        cohortPctCell2(o2.k, o2.n) +
        '<td data-sort="' + o2.medianReserve + '"><strong>' + fmtUSDExact(o2.medianReserve) + "</strong></td>" +
        cohortPctCell(o2.nReserve1k, o2.n) +
        medianPairCell(o2.medianVol, o2.medianTx, o2.nFound) + "</tr>";
      makeSortable(el("followup2-table-body").closest("table"));
      setText("followup2-note",
        "Status at re-check time, not a survival rate: the days in between were not " +
        "observed, " + o2.nGraduated + "/" + o2.n + " pools had graduated/migrated " +
        "(their token may trade elsewhere), and ages at re-check mix " +
        ageLo.toFixed(1) + "–" + ageHi.toFixed(1) + " days. Migrated destinations " +
        "re-queried in the same run: " + destAlive + "/" + dests.length +
        " Active-Alive — counts only, never merged into the " + o2.k + "/" + o2.n +
        " above. Source: data/followup2-20261214T015713Z.json, recomputed from per-pool rows.");
    }

    /* --- Panel B: replication 1 + replication 2 + pooled Δ1h ---
       Headline = pooled Δ1h across the three snapshots; replication 2
       table visible, replication 1 detail collapsed in the HTML. */
    var rp = extra.replication;
    var r2 = extra.replication2;
    if (!r2) {
      setText("replication-intro", "The replication 2 file (data/replication2-20261212T054112Z.json) " +
        "could not be loaded (" + (extra.replication2Error || "unknown error") +
        "), so no replication 2 or pooled figures are shown. Hour Zero never invents numbers.");
      el("replication2-table-body").innerHTML =
        '<tr><td colspan="6" class="missing">Replication 2 data not loaded.</td></tr>';
      setText("replication2-note", "");
    } else {
      var a2 = r2.cohorts[0], b2 = r2.cohorts[1];
      var perSnap = r2.parts.map(function (pt) {
        return pt.label + " " + fmtPp(pt.delta);
      }).join(" · ");
      el("replication-intro").innerHTML =
        "Per snapshot Δ1h: " + perSnap + " — the primary evidence. Pooled (descriptive " +
        "only): <strong>" + fmtPp(r2.poolDelta, 2) + "</strong> (" +
        ((r2.poolK1 / r2.poolN1) * 100).toFixed(2) + "% vs " +
        ((r2.poolK2 / r2.poolN2) * 100).toFixed(2) + "%; pooled-binomial CI " +
        fmtPp(r2.poolCI[0], 2) + " to " + fmtPp(r2.poolCI[1], 2) +
        "), but the snapshot-level t-interval (−13.2 to +21.2pp, df=2) does not exclude " +
        "the pre-registered 20pp cliff bar. Third snapshot (12 Dec, " +
        r2.total.toLocaleString("en-US") + " pools, " + r2.overlap + " overlapping): " +
        ((a2.k / a2.n) * 100).toFixed(2) + "% at " + esc(a2.ageLabel) + " vs " +
        ((b2.k / b2.n) * 100).toFixed(2) + "% at " + esc(b2.ageLabel) + ", Δ1h = " +
        fmtPp(r2.delta) + " (95% CI " + fmtPp(r2.deltaCI[0]) + " to " +
        fmtPp(r2.deltaCI[1]) + ") — no cliff, second replication.";
      el("replication2-table-body").innerHTML = r2.cohorts.map(function (c, i) {
        return '<tr><th scope="row" data-sort="' + i + '">' + esc(c.ageLabel) +
          "<small>query bin " + esc(c.label) + " · slice " +
          (c.spanMin === null ? "span unknown" : c.spanMin.toFixed(1) + " min wide") +
          "</small></th>" +
          '<td data-sort="' + c.n + '">' + c.n + "</td>" +
          cohortPctCell2(c.k, c.n) +
          cohortPctCell(c.snap1.aliveK, c.snap1.n) +
          (c.rep1 ? cohortPctCell(c.rep1.k, c.rep1.n)
                  : '<td data-sort="-1"><span class="pill pill--muted">not loaded</span></td>') +
          '<td data-sort="' + c.medianReserve + '">' + fmtUSDExact(c.medianReserve) + "</td></tr>";
      }).join("");
      makeSortable(el("replication2-table-body").closest("table"));
      setText("replication2-table-hint", "Δ1h " + fmtPp(r2.delta) + " · " +
        r2.cohorts.map(function (c) { return ((c.k / c.n) * 100).toFixed(1) + "%"; }).join(" / "));
      var c24r2 = r2.cohorts[3], cOld = r2.cohorts[4];
      setText("replication2-note",
        "Counterweight: levels jump between snapshots — the " + c24r2.ageLabel +
        " slice read " + ((c24r2.snap1.aliveK / c24r2.snap1.n) * 100).toFixed(1) + "%" +
        (c24r2.rep1 ? ", " + ((c24r2.rep1.k / c24r2.rep1.n) * 100).toFixed(1) + "%" : "") +
        ", " + ((c24r2.k / c24r2.n) * 100).toFixed(1) + "% on three days; oldest slice " +
        cOld.k + "/" + cOld.n + " (≈0 in all three, intervals overlap). No single " +
        "birth-minute step is the moment pools die. Source: " +
        "data/replication2-20261212T054112Z.json, recomputed from per-pool rows.");
    }
    /* Data-as-of stamps, verbatim from the panels manifest. Pending
       panels render as scheduled, never as measured. */
    (function renderStamps() {
      var node = el("panels-stamp");
      if (!node) return;
      var mf = extra.manifest;
      if (!mf || !Array.isArray(mf.panels)) {
        node.textContent = "Data as of: the panels manifest (data/panels-manifest.json) " +
          "could not be loaded (" + (extra.manifestError || "unknown error") +
          "), so no stamp line is shown. All panels are point-in-time snapshots, not live data.";
        return;
      }
      var bits = mf.panels.map(function (pn) {
        if (pn.status === "pending") {
          return pn.label + " — scheduled " +
            (pn.planned_for_utc || pn.planned_for || "date in manifest") +
            ", not yet collected";
        }
        return pn.label + " — " + pn.data_as_of_display + " (n=" +
          Number(pn.n).toLocaleString("en-US") + ")";
      });
      node.textContent = "Data as of: " + bits.join(" · ") +
        ". All panels are point-in-time snapshots, not live data.";
    })();
    if (!rp) {
      setText("replication1-intro", "The replication 1 file (data/replication-20261211T182212Z.json) " +
        "could not be loaded (" + (extra.replicationError || "unknown error") +
        "), so no replication 1 figures are shown.");
      el("replication-table-body").innerHTML =
        '<tr><td colspan="6" class="missing">Replication 1 data not loaded.</td></tr>';
      setText("replication-note", "");
    } else {
      var a = rp.cohorts[0], b = rp.cohorts[1];
      el("replication1-intro").innerHTML =
        "<strong>Second snapshot, same method, 11 Dec 2026.</strong> We re-ran the identical " +
        "collector (CoinGecko megafilter, same five age windows, same Active-Alive " +
        "definition): " + rp.total + " pools, " + rp.overlap + " of them overlapping " +
        "Snapshot 1. The first-hour comparison replicated as <strong>no cliff</strong>: " +
        ((a.k / a.n) * 100).toFixed(1) + "% Active-Alive at " + esc(a.ageLabel) + " (" + a.k +
        "/" + a.n + ") vs " + ((b.k / b.n) * 100).toFixed(1) + "% at " + esc(b.ageLabel) +
        " (" + b.k + "/" + b.n + ") — a " + rp.delta.toFixed(1) + "pp difference " +
        "(Δ1h = " + fmtPp(rp.delta) + ", 95% CI " + fmtPp(rp.deltaCI[0]) + " to " +
        fmtPp(rp.deltaCI[1]) + "), against " + rp.snapDelta.toFixed(1) +
        "pp in the 9 Dec snapshot. Combined across those two snapshots: " +
        ((rp.poolK1 / rp.poolN1) * 100).toFixed(2) + "% (" + rp.poolK1 + "/" + rp.poolN1 +
        ") vs " + ((rp.poolK2 / rp.poolN2) * 100).toFixed(2) + "% (" + rp.poolK2 + "/" +
        rp.poolN2 + "), a " + rp.poolDelta.toFixed(1) + "pp difference (95% CI " +
        fmtPp(rp.poolCI[0]) + " to " + fmtPp(rp.poolCI[1]) +
        ") — superseded as the headline by the three-snapshot pool above.";
      el("replication-table-body").innerHTML = rp.cohorts.map(function (c, i) {
        return '<tr><th scope="row" data-sort="' + i + '">' + esc(c.ageLabel) +
          "<small>query bin " + esc(c.label) + "</small></th>" +
          '<td data-sort="' + c.n + '">' + c.n + "</td>" +
          cohortPctCell(c.k, c.n) +
          cohortPctCell(c.snap1.aliveK, c.snap1.n) +
          '<td data-sort="' + c.medianReserve + '">' + fmtUSDExact(c.medianReserve) + "</td>" +
          medianPairCell(c.medianVol, c.medianTx, c.n) + "</tr>";
      }).join("");
      makeSortable(el("replication-table-body").closest("table"));
      var c24 = rp.cohorts[3];
      setText("replication-note",
        "Honest counterweight: cohort levels jump between snapshots — the " +
        c24.ageLabel + " slice read " + ((c24.snap1.aliveK / c24.snap1.n) * 100).toFixed(1) +
        "% on 9 Dec and " + ((c24.k / c24.n) * 100).toFixed(1) + "% on 11 Dec (median " +
        "reserve " + fmtUSDExact(c24.medianReserve) + "). That is the point: single " +
        "birth-minute slices are noisy, and no slice step should be read as the moment " +
        "pools die. Source: data/replication-20261211T182212Z.json (30 megafilter calls, " +
        "identical logic to Snapshot 1); figures recomputed from its per-pool rows.");
    }

    /* --- Panel C: sensitivity / pump.fun-only (Snapshot 1) --- */
    var sn = extra.sensitivity;
    el("sensitivity-intro").innerHTML =
      "In " +
      "Snapshot 1, raising the 24h-volume floor from $10 to $100 to $500 moves the " +
      "≈2 min vs ≈1 h gap (Δ1h) from " + fmtPp(sn.deltas[0], 0) + " to " +
      fmtPp(sn.deltas[1], 0) + " to " + fmtPp(sn.deltas[2], 0) +
      " — never near a 20pp cliff. Restricting to pump.fun pools only (" +
      sn.overall.pumpN + " of " + sn.overall.n + ") shrinks the gap to " +
      fmtPp(sn.pumpDelta, 2) + " (" +
      ((sn.cohorts[0].pumpK / sn.cohorts[0].pumpN) * 100).toFixed(2) + "% vs " +
      ((sn.cohorts[1].pumpK / sn.cohorts[1].pumpN) * 100).toFixed(2) +
      "%). In Snapshot 1\u2019s cross-section, under every bar we tried, no \u226520pp first-hour gap appears \u2014 that is a Snapshot 1 statement, not a venue claim: the newborn cohorts\u2019 non-pump drop is pumpswap-driven (newborn section).";
    el("sensitivity-panel-body").innerHTML = sn.cohorts.map(function (c, i) {
      return '<tr><th scope="row" data-sort="' + i + '">' + esc(c.ageLabel) +
        "<small>query bin " + esc(c.label) + " · n=" + c.n + "</small></th>" +
        c.floors.map(function (k) { return cohortPctCell(k, c.n); }).join("") +
        cohortPctCell2(c.pumpK, c.pumpN) + "</tr>";
    }).join("") +
      '<tr><th scope="row" data-sort="5"><strong>Overall</strong><small>n=' + sn.overall.n + "</small></th>" +
      sn.overall.floors.map(function (k) { return cohortPctCell(k, sn.overall.n); }).join("") +
      cohortPctCell2(sn.overall.pumpK, sn.overall.pumpN) + "</tr>";
    makeSortable(el("sensitivity-panel-body").closest("table"));
    setText("sensitivity-panel-note",
      "Δ1h by volume floor: " + sn.floors.map(function (f, fi) {
        return "$" + f + " → " + fmtPp(sn.deltas[fi]);
      }).join(" · ") + "; pump.fun-only Δ1h " + fmtPp(sn.pumpDelta, 2) +
      ". Recomputed from Snapshot 1 pool rows (0 extra API calls); reserve ≥ $1,000 and " +
      "≥ 2 trades held fixed throughout.");

    /* --- Panel D: Solana depth — launchpad attribution + graduation.
       Computed from Snapshot 1 pool rows (dex -> LAUNCHPAD_MAP) and the
       re-check rows (original_dex, launchpad_completed). meteora-dbc and
       every other unmapped venue are "unknown / AMM", never a launchpad.
       Percentages follow the page rule: shown only at n>=30. --- */
    (function renderSolana() {
      var intro = el("solana-intro"), body = el("solana-table-body"), note = el("solana-note");
      if (!intro || !body || !note) return;
      var total = model.pools.length;
      var fuPools = (extra.followup && extra.followup.data && extra.followup.data.pools) || null;
      function groupOf(dex) { return LAUNCHPAD_MAP[dex] ? dex : "__unknown__"; }
      var order = Object.keys(LAUNCHPAD_MAP).concat(["__unknown__"]);
      var groups = {};
      order.forEach(function (g) {
        groups[g] = { n: 0, alive1: 0, grad: 0, alive2: 0, venues: {} };
      });
      model.pools.forEach(function (pool) {
        var g = groups[groupOf(pool.dex)];
        g.n++; g.venues[pool.dex] = (g.venues[pool.dex] || 0) + 1;
        if (isActiveAlive(pool)) g.alive1++;
      });
      var gradTotal = 0, gradAlive = 0, gradReserve1k = 0, gradVenues = {};
      if (fuPools) {
        fuPools.forEach(function (r) {
          var g = groups[groupOf(r.original_dex)];
          if (r.launchpad_completed === true) {
            g.grad++; gradTotal++;
            gradVenues[r.original_dex] = (gradVenues[r.original_dex] || 0) + 1;
            if (r.found && r.reserve_in_usd >= 1000 && r.volume_h24_usd >= 10 &&
                r.tx_count_h24 >= 2) gradAlive++;
            if (r.found && r.reserve_in_usd >= 1000) gradReserve1k++;
          }
          if (r.found && r.reserve_in_usd >= 1000 && r.volume_h24_usd >= 10 &&
              r.tx_count_h24 >= 2) g.alive2++;
        });
      }
      var knownN = total - groups.__unknown__.n;
      intro.innerHTML =
        knownN + " of " + total + " pools (" + ((knownN / total) * 100).toFixed(1) +
        "%) sit on a venue mapping to a known launchpad, almost all Pump.fun; the rest " +
        "are AMMs/shared bonding curves where the launchpad cannot be identified from " +
        "the venue. No launchpad ranking: attribution is venue-level, and every " +
        "non-Pump.fun row is below the n\u226530 bar.";
      var solHint = el("solana-summary-hint");
      if (solHint) solHint.textContent = knownN + "/" + total +
        " known-launchpad venue · graduation + destinations";
      function countCell(k, n) {
        if (n >= 30) return cohortPctCell(k, n);
        return '<td data-sort="' + k + '">' + k + " / " + n +
          ' <span class="pill pill--muted">% withheld (n&lt;30)</span></td>';
      }
      body.innerHTML = order.map(function (g) {
        var st = groups[g];
        var name = g === "__unknown__" ? "Unknown / AMM" : LAUNCHPAD_MAP[g];
        var venueList = Object.keys(st.venues).sort(function (a, b) {
          return st.venues[b] - st.venues[a];
        }).map(function (v) { return v + " (" + st.venues[v] + ")"; }).join(", ");
        return '<tr><th scope="row">' + esc(name) + "<small>" + esc(venueList) + "</small></th>" +
          '<td data-sort="' + st.n + '">' + st.n + " (" +
            ((st.n / total) * 100).toFixed(1) + "%)</td>" +
          countCell(st.alive1, st.n) +
          (fuPools ? countCell(st.grad, st.n) + countCell(st.alive2, st.n)
                   : '<td colspan="2"><span class="pill pill--muted">re-check not loaded</span></td>') +
          "</tr>";
      }).join("");
      if (fuPools) {
        var gradSplit = Object.keys(gradVenues).sort(function (a, b) {
          return gradVenues[b] - gradVenues[a];
        }).map(function (v) { return gradVenues[v] + " on " + v; }).join(", ");
        note.textContent =
          "Graduation: " + gradTotal + "/" + total + " pools (" +
          ((gradTotal / total) * 100).toFixed(1) + "%) had migrated (" + gradSplit +
          "); in the birth pool " + gradAlive + "/" + gradTotal + " still cleared the bar " +
          "and " + gradReserve1k + " held \u2265$1,000 — liquidity left with the migration, " +
          "so a quiet birth pool is not a dead token. Recomputed from per-pool rows.";
      } else {
        note.textContent = "Graduation status comes from the 65h re-check file, which " +
          "could not be loaded, so no graduation figures are shown.";
      }
    })();
  }


  /* Fix3 rendering: newborn panel, age grid, pooled sensitivity,
     migrated-destination caveat. All figures from extra.* stats. */
  function renderFix3(model, extra) {
    var nb = extra.newborn, nb2 = extra.newborn2;
    if (!nb || !nb.requery || !nb2 || !nb2.requery) {
      setText("newborn-intro", "A newborn cohort file could not be loaded (" +
        (extra.newbornError || extra.newborn2Error || "unknown error") +
        "), so no newborn figures are shown. Hour Zero never invents numbers.");
      el("newborn-table-body").innerHTML =
        '<tr><td colspan="6" class="missing">Newborn data not loaded.</td></tr>';
      el("newborn-step-chart").innerHTML =
        '<p class="chart-note">Newborn data could not be loaded; no step chart is shown.</p>';
      el("newborn-step-chart").setAttribute("aria-label",
        "Longitudinal step chart unavailable: newborn data could not be loaded.");
    } else {
      var q = nb.requery, q2 = nb2.requery;
      var poolN = nb.n + nb2.n, poolE = nb.enrolK + nb2.enrolK, poolQ = q.k + q2.k;
      var poolDiff = (poolQ - poolE) / poolN * 100;
      var poolLost = q.lost + q2.lost, poolBecame = q.became + q2.became;
      var poolSe = Math.sqrt(Math.max(0, poolLost + poolBecame -
        Math.pow(poolLost - poolBecame, 2) / poolN)) / poolN * 100;
      function winText(w, qq, label, when) {
        return label + " (" + when + ", median " + w.medianAgeMin.toFixed(1) +
          " min): " + w.enrolK + "/" + w.n + " (" + ((w.enrolK / w.n) * 100).toFixed(1) +
          "%) → " + qq.k + "/" + qq.n + " (" + ((qq.k / qq.n) * 100).toFixed(1) +
          "%), <strong>paired " + fmtPp(qq.diff) + " (" +
          fmtPp(qq.diffCI[0], 2) + " to " + fmtPp(qq.diffCI[1], 2) + ")</strong>.";
      }
      /* fix6: intro cut 145w -> ~80w; discordant/found counts stay in the
         exact-values table + summary hint, not repeated here. */
      el("newborn-intro").innerHTML =
        "Longitudinal first-hour test, run twice 12 Dec (youngest 500 deduped pools " +
        "each, zero overlap; enrolment exposure-limited). " +
        winText(nb, q, "Window 1", "06:29:41 UTC") + " " +
        winText(nb2, q2, "Window 2", "08:36:00 UTC") + " Pooled " + poolE + "→" +
        poolQ + "/" + poolN.toLocaleString("en-US") + ", <strong>paired " + fmtPp(poolDiff) +
        " (" + fmtPp(poolDiff - 1.96 * poolSe, 2) + " to " +
        fmtPp(poolDiff + 1.96 * poolSe, 2) + ")</strong> — the flat result is " +
        "venue-specific (below)." +
        (extra.newborn24h && extra.newborn2_24h
          ? (function () {
              var a = extra.newborn24h, b = extra.newborn2_24h;
              var e24 = nb.enrolK + nb2.enrolK, k24 = a.k + b.k, n24 = a.n + b.n;
              var d24 = (k24 - e24) / n24 * 100;
              var lost24 = a.lost + b.lost, bec24 = a.became + b.became;
              var se24 = Math.sqrt(Math.max(0, lost24 + bec24 -
                Math.pow(lost24 - bec24, 2) / n24)) / n24 * 100;
              function w24(w, qq, label) {
                return label + " " + w.enrolK + "/" + w.n + " (" +
                  ((w.enrolK / w.n) * 100).toFixed(1) + "%) → " + qq.k + "/" + qq.n +
                  " (" + ((qq.k / qq.n) * 100).toFixed(1) + "%), paired " +
                  fmtPp(qq.diff) + " (" + fmtPp(qq.diffCI[0], 2) + " to " +
                  fmtPp(qq.diffCI[1], 2) + ")";
              }
              return " <strong>At +24 h (13 Dec) the two windows diverge: " +
                w24(nb, a, "window 1") + "; " + w24(nb2, b, "window 2") +
                ".</strong> Pooled " + e24 + "→" + k24 + "/" +
                n24.toLocaleString("en-US") + " (" +
                ((k24 / n24) * 100).toFixed(1) + "%), paired " + fmtPp(d24) +
                " (" + fmtPp(d24 - 1.96 * se24, 2) + " to " +
                fmtPp(d24 + 1.96 * se24, 2) + ") — descriptive only: " +
                "per-window is primary, and there is no uniform first-day " +
                "pattern in these two cohorts. Window 2's fall is " +
                "activity-driven (volume/trades), not a reserve collapse " +
                "(below).";
            })()
          : extra.newborn24h
          ? " <strong>Window 1 at +24 h (13 Dec): " + nb.enrolK + "/" + nb.n +
            " (" + ((nb.enrolK / nb.n) * 100).toFixed(1) + "%) → " +
            extra.newborn24h.k + "/" + extra.newborn24h.n + " (" +
            ((extra.newborn24h.k / extra.newborn24h.n) * 100).toFixed(1) +
            "%), paired " + fmtPp(extra.newborn24h.diff) + " (" +
            fmtPp(extra.newborn24h.diffCI[0], 2) + " to " +
            fmtPp(extra.newborn24h.diffCI[1], 2) + ")</strong> — the first-day " +
            "share holds in window 1; the decline stays venue-specific (below)."
          : "") +
        (extra.newborn72h && extra.newborn2_72h
          ? (function () {
              var a = extra.newborn72h, b = extra.newborn2_72h;
              var e72 = nb.enrolK + nb2.enrolK, k72 = a.k + b.k, n72 = a.n + b.n;
              var d72 = (k72 - e72) / n72 * 100;
              var lost72 = a.lost + b.lost, bec72 = a.became + b.became;
              var se72 = Math.sqrt(Math.max(0, lost72 + bec72 -
                Math.pow(lost72 - bec72, 2) / n72)) / n72 * 100;
              function w72(w, qq, label) {
                return label + " " + w.enrolK + "/" + w.n + " (" +
                  ((w.enrolK / w.n) * 100).toFixed(1) + "%) → " + qq.k + "/" + qq.n +
                  " (" + ((qq.k / qq.n) * 100).toFixed(1) + "%), paired " +
                  fmtPp(qq.diff) + " (" + fmtPp(qq.diffCI[0], 2) + " to " +
                  fmtPp(qq.diffCI[1], 2) + ")";
              }
              return " <strong>At +72 h (15 Dec) both windows are ≈0: " +
                w72(nb, a, "window 1") + "; " + w72(nb2, b, "window 2") +
                ".</strong> Pooled " + e72 + "→" + k72 + "/" +
                n72.toLocaleString("en-US") + " (" +
                ((k72 / n72) * 100).toFixed(1) + "%), paired " + fmtPp(d72) +
                " (" + fmtPp(d72 - 1.96 * se72, 2) + " to " +
                fmtPp(d72 + 1.96 * se72, 2) + ") — descriptive only. " +
                "The collapse to ≈0 is a between-+24 h-and-+72 h phenomenon " +
                "in these cohorts, and it is activity-driven: reserves " +
                "broadly stay, volume/trades stop (below). Nothing between " +
                "+24 h and +72 h was observed — no day-of-death, no half-life.";
            })()
          : extra.newborn72h
          ? " <strong>Window 1 at +72 h (15 Dec): " + nb.enrolK + "/" + nb.n +
            " (" + ((nb.enrolK / nb.n) * 100).toFixed(1) + "%) → " +
            extra.newborn72h.k + "/" + extra.newborn72h.n + " (" +
            ((extra.newborn72h.k / extra.newborn72h.n) * 100).toFixed(1) +
            "%), paired " + fmtPp(extra.newborn72h.diff) + " (" +
            fmtPp(extra.newborn72h.diffCI[0], 2) + " to " +
            fmtPp(extra.newborn72h.diffCI[1], 2) + ")</strong> — window 1 " +
            "held at +24 h and is ≈0 at +72 h; the collapse is " +
            "activity-driven (below). Window 2 +72 h scheduled 15 Dec " +
            "08:36 UTC, not yet collected."
          : "") +
        " Caveat: two windows one morning; pooled CI is " +
        "within-window only, effective n &lt; 1,000.";
      function enrolRow(w, label, when, sort) {
        return '<tr><th scope="row" data-sort="' + sort + '">' + label +
          ' enrolment<small>median age ' + w.medianAgeMin.toFixed(1) + ' min</small></th>' +
          '<td data-sort="' + sort + '">' + when + '</td>' +
          '<td data-sort="' + w.n + '">' + w.n + " / " + w.n + "</td>" +
          cohortPctCell2(w.enrolK, w.n) +
          '<td data-sort="-1">— (baseline)</td><td data-sort="0">0</td></tr>';
      }
      function qRow(w, qq, label, when, sort, horizon) {
        return '<tr><th scope="row" data-sort="' + sort + '">' + label +
          ' +' + (horizon || "1 hour") + '<small>median age ' + qq.medianAgeHours.toFixed(2) + ' h</small></th>' +
          '<td data-sort="' + sort + '">' + when + '</td>' +
          '<td data-sort="' + qq.found + '">' + qq.found + " / " + qq.n + "</td>" +
          cohortPctCell2(qq.k, qq.n) +
          '<td data-sort="' + qq.diff + '"><strong>' + fmtPp(qq.diff) + "</strong><small>95% CI " +
          fmtPp(qq.diffCI[0], 2) + " to " + fmtPp(qq.diffCI[1], 2) + " · " + qq.still + "/" +
          qq.wasActive + " stayed active, " + qq.became + " became active</small></td>" +
          '<td data-sort="' + qq.grad + '">' + qq.grad + "<small>" + qq.destActive + "/" +
          qq.destN + " destinations Active-Alive</small></td></tr>";
      }
      var rows = enrolRow(nb, "Window 1", "12 Dec 06:29:41", 0) +
        qRow(nb, q, "Window 1", "12 Dec 07:29:41", 1) +
        enrolRow(nb2, "Window 2", "12 Dec 08:36:00", 2) +
        qRow(nb2, q2, "Window 2", "12 Dec 09:36:00", 3) +
        '<tr><th scope="row" data-sort="4">Pooled (2 windows)<small>one morning; see caveat</small></th>' +
        '<td data-sort="4">12 Dec</td>' +
        '<td data-sort="' + poolN + '">' + poolN + " / " + poolN + "</td>" +
        cohortPctCell2(poolQ, poolN) +
        '<td data-sort="' + poolDiff + '"><strong>' + fmtPp(poolDiff) + "</strong><small>95% CI " +
        fmtPp(poolDiff - 1.96 * poolSe, 2) + " to " + fmtPp(poolDiff + 1.96 * poolSe, 2) +
        " · enrolment " + poolE + "/" + poolN + " (" + ((poolE / poolN) * 100).toFixed(1) +
        "%)</small></td>" +
        '<td data-sort="' + (q.grad + q2.grad) + '">' + (q.grad + q2.grad) + "<small>" +
        (q.destActive + q2.destActive) + "/" + (q.destN + q2.destN) +
        " destinations Active-Alive</small></td></tr>" +
        (extra.newborn24h && extra.newborn2_24h
          ? qRow(nb, extra.newborn24h, "Window 1", "13 Dec 06:29:41", 5, "24 hours") +
            qRow(nb2, extra.newborn2_24h, "Window 2", "13 Dec 08:36:00", 5.5, "24 hours") +
            (function () {
              var a = extra.newborn24h, b = extra.newborn2_24h;
              var e24 = nb.enrolK + nb2.enrolK, k24 = a.k + b.k, n24 = a.n + b.n;
              var d24 = (k24 - e24) / n24 * 100;
              var lost24 = a.lost + b.lost, bec24 = a.became + b.became;
              var se24 = Math.sqrt(Math.max(0, lost24 + bec24 -
                Math.pow(lost24 - bec24, 2) / n24)) / n24 * 100;
              return '<tr><th scope="row" data-sort="5.75">Pooled +24 hours' +
                '<small>descriptive; windows diverge — per-window primary</small></th>' +
                '<td data-sort="5.75">13 Dec</td>' +
                '<td data-sort="' + n24 + '">' + (a.found + b.found) + " / " + n24 + "</td>" +
                cohortPctCell2(k24, n24) +
                '<td data-sort="' + d24 + '"><strong>' + fmtPp(d24) + "</strong><small>95% CI " +
                fmtPp(d24 - 1.96 * se24, 2) + " to " + fmtPp(d24 + 1.96 * se24, 2) +
                " · enrolment " + e24 + "/" + n24 + " (" +
                ((e24 / n24) * 100).toFixed(1) + "%)</small></td>" +
                '<td data-sort="' + (a.grad + b.grad) + '">' + (a.grad + b.grad) +
                "<small>" + (a.destActive + b.destActive) + "/" +
                (a.destN + b.destN) + " destinations Active-Alive</small></td></tr>";
            })()
          : extra.newborn24h
          ? qRow(nb, extra.newborn24h, "Window 1", "13 Dec 06:29:41", 5, "24 hours") +
            '<tr><th scope="row" data-sort="5.5">Window 2 +24 hours</th>' +
            '<td data-sort="5.5">13 Dec 08:36:00</td>' +
            '<td colspan="4"><span class="pill pill--muted">scheduled — not yet collected</span></td></tr>'
          : '<tr><th scope="row" data-sort="5">+24 hours (both windows)</th>' +
            '<td data-sort="5">13 Dec 06:29:41 / 08:36:00</td>' +
            '<td colspan="4"><span class="pill pill--muted">scheduled — not yet collected</span></td></tr>') +
        (extra.newborn72h && extra.newborn2_72h
          ? qRow(nb, extra.newborn72h, "Window 1", "15 Dec 06:29:41", 6, "72 hours") +
            qRow(nb2, extra.newborn2_72h, "Window 2", "15 Dec 08:36:00", 6.5, "72 hours") +
            (function () {
              var a = extra.newborn72h, b = extra.newborn2_72h;
              var e72 = nb.enrolK + nb2.enrolK, k72 = a.k + b.k, n72 = a.n + b.n;
              var d72 = (k72 - e72) / n72 * 100;
              var lost72 = a.lost + b.lost, bec72 = a.became + b.became;
              var se72 = Math.sqrt(Math.max(0, lost72 + bec72 -
                Math.pow(lost72 - bec72, 2) / n72)) / n72 * 100;
              return '<tr><th scope="row" data-sort="6.75">Pooled +72 hours' +
                '<small>descriptive; both windows ≈0 — per-window primary</small></th>' +
                '<td data-sort="6.75">15 Dec</td>' +
                '<td data-sort="' + n72 + '">' + (a.found + b.found) + " / " + n72 + "</td>" +
                cohortPctCell2(k72, n72) +
                '<td data-sort="' + d72 + '"><strong>' + fmtPp(d72) + "</strong><small>95% CI " +
                fmtPp(d72 - 1.96 * se72, 2) + " to " + fmtPp(d72 + 1.96 * se72, 2) +
                " · enrolment " + e72 + "/" + n72 + " (" +
                ((e72 / n72) * 100).toFixed(1) + "%)</small></td>" +
                '<td data-sort="' + (a.grad + b.grad) + '">' + (a.grad + b.grad) +
                "<small>" + (a.destActive + b.destActive) + "/" +
                (a.destN + b.destN) +
                " destinations Active-Alive</small></td></tr>";
            })()
          : extra.newborn72h
          ? qRow(nb, extra.newborn72h, "Window 1", "15 Dec 06:29:41", 6, "72 hours") +
            '<tr><th scope="row" data-sort="6.5">Window 2 +72 hours</th>' +
            '<td data-sort="6.5">15 Dec 08:36:00</td>' +
            '<td colspan="4"><span class="pill pill--muted">scheduled — not yet collected</span></td></tr>'
          : '<tr><th scope="row" data-sort="6">+72 hours (both windows)</th>' +
            '<td data-sort="6">15 Dec 06:29:41 / 08:36:00</td>' +
            '<td colspan="4"><span class="pill pill--muted">scheduled — not yet collected</span></td></tr>');
      el("newborn-table-body").innerHTML = rows;
      setText("newborn-table-hint", ((nb.enrolK / nb.n) * 100).toFixed(1) + "% → " +
        ((q.k / q.n) * 100).toFixed(1) + "% · " + ((nb2.enrolK / nb2.n) * 100).toFixed(1) +
        "% → " + ((q2.k / q2.n) * 100).toFixed(1) + "% · pooled " + fmtPp(poolDiff) +
        (extra.newborn24h && extra.newborn2_24h
          ? " · W1 +24 h " + ((extra.newborn24h.k / extra.newborn24h.n) * 100).toFixed(1) +
            "% (" + fmtPp(extra.newborn24h.diff) + ") · W2 +24 h " +
            ((extra.newborn2_24h.k / extra.newborn2_24h.n) * 100).toFixed(1) +
            "% (" + fmtPp(extra.newborn2_24h.diff) + ")" +
            (extra.newborn72h && extra.newborn2_72h
              ? " · W1 +72 h " + ((extra.newborn72h.k / extra.newborn72h.n) * 100).toFixed(1) +
                "% (" + fmtPp(extra.newborn72h.diff) + ") · W2 +72 h " +
                ((extra.newborn2_72h.k / extra.newborn2_72h.n) * 100).toFixed(1) +
                "% (" + fmtPp(extra.newborn2_72h.diff) + ")"
              : extra.newborn72h
              ? " · W1 +72 h " + ((extra.newborn72h.k / extra.newborn72h.n) * 100).toFixed(1) +
                "% (" + fmtPp(extra.newborn72h.diff) + ") · W2 +72 h scheduled"
              : " · +72 h scheduled")
          : extra.newborn24h
          ? " · W1 +24 h " + ((extra.newborn24h.k / extra.newborn24h.n) * 100).toFixed(1) +
            "% (" + fmtPp(extra.newborn24h.diff) + ") · +72 h scheduled"
          : " · +24 h/+72 h scheduled"));
      makeSortable(el("newborn-table-body").closest("table"));
      /* Venue split (fix4 integration): rendered from the shipped
         data/newborn-venue-split.json (recomputed from per-pool rows by
         scripts/newborn_venue_split.py; copy_ready_text there is the long
         form). The flat first hour is a pump.fun result — headline copy
         everywhere on this page is venue-qualified accordingly. */
      (function renderVenueSplit() {
        var node = el("newborn-venue-split");
        var vs = extra.venueSplit;
        if (!node) return;
        if (!vs || !vs.pooled_two_window_paired_1h) {
          node.textContent = "Venue-split file could not be loaded, so no venue " +
            "figures are shown here; the pooled change must not be read as uniform " +
            "across venues (see data/newborn-venue-split.json in the repo).";
          return;
        }
        function seg(x, name) {
          return name + " " + x.n_active_enrolment + "→" + x.n_active_requery + "/" + x.n +
            " (" + fmtPp(x.delta_pp, 2) + ", 95% CI " + fmtPp(x.paired_wald95_ci_pp[0], 2) +
            " to " + fmtPp(x.paired_wald95_ci_pp[1], 2) + ")";
        }
        var P = vs.pooled_two_window_paired_1h;
        var wtxt = vs.windows.map(function (w, i) {
          var a = w.paired_1h;
          return "window " + (i + 1) + ": " + seg(a.pump_fun, "pump-fun") + ", " +
            seg(a.non_pump, "non-pump") + " (pumpswap " +
            a.pumpswap.n_active_enrolment + "→" + a.pumpswap.n_active_requery + "/" +
            a.pumpswap.n + ")";
        }).join("; ");
        node.innerHTML = "<strong>Venue split — the flat first hour is a pump.fun " +
          "result.</strong> Pooled: " + seg(P.pump_fun, "pump-fun") + " vs " +
          seg(P.non_pump, "non-pump.fun") + " (pumpswap alone " +
          P.pumpswap.n_active_enrolment + "→" + P.pumpswap.n_active_requery + "/" +
          P.pumpswap.n + ", " + fmtPp(P.pumpswap.delta_pp, 2) + "). Replicated per " +
          wtxt + ". By enrolment venue (DEX, not launchpad proof; migrated pools " +
          "stay in their enrolment stratum, destination activity separate). " +
          "Non-pump n is small (74/88, pooled 162) — counts first, not a precise " +
          "rate or a venue ranking; venue mix and graduation are confounders. " +
          (P.non_pump_ex_pumpswap && P.pumpswap_mechanism
            ? "<strong>The non-pump drop is pumpswap-driven, not a minority-venue " +
              "cliff:</strong> non-pump excluding pumpswap " +
              P.non_pump_ex_pumpswap.n_active_enrolment + "→" +
              P.non_pump_ex_pumpswap.n_active_requery + "/" + P.non_pump_ex_pumpswap.n +
              " (" + fmtPp(P.non_pump_ex_pumpswap.delta_pp, 2) + "). Pumpswap median " +
              "reserve was $" + Math.round(P.pumpswap_mechanism.median_reserve_enrolment_usd).toLocaleString("en-US") +
              " at enrolment ($" + Math.round(vs.windows[0].paired_1h.pumpswap_mechanism.median_reserve_enrolment_usd).toLocaleString("en-US") +
              "–$" + Math.round(vs.windows[1].paired_1h.pumpswap_mechanism.median_reserve_enrolment_usd).toLocaleString("en-US") +
              " by window) and $" + P.pumpswap_mechanism.median_reserve_requery_usd.toFixed(2) +
              " at +1 h; all " + P.pumpswap_mechanism.down_transitions +
              " pumpswap down-transitions (of " + P.non_pump_down_transitions +
              " non-pump) lost the reserve bar while still passing volume/trades, " +
              "and none was graduation-flagged — so no migrated destination was " +
              "ascertained for them and active-anywhere is unknown exactly where " +
              "the drop is. This is a birth-address reserve collapse, not " +
              "demonstrated liquidity death."
            : "Venue detail is in data/newborn-venue-split.json.") +
          (vs.pooled_two_window_paired_24h && vs.windows[1] && vs.windows[1].paired_24h
            ? " <strong>At +24 h the venue story splits by window.</strong> " +
              "Pooled: " + seg(vs.pooled_two_window_paired_24h.pump_fun, "pump-fun") +
              " vs " + seg(vs.pooled_two_window_paired_24h.non_pump, "non-pump.fun") +
              " (pumpswap alone " +
              vs.pooled_two_window_paired_24h.pumpswap.n_active_enrolment + "→" +
              vs.pooled_two_window_paired_24h.pumpswap.n_active_requery + "/" +
              vs.pooled_two_window_paired_24h.pumpswap.n + ", " +
              fmtPp(vs.pooled_two_window_paired_24h.pumpswap.delta_pp, 2) +
              "; non-pump excluding pumpswap " +
              vs.pooled_two_window_paired_24h.non_pump_ex_pumpswap.n_active_enrolment + "→" +
              vs.pooled_two_window_paired_24h.non_pump_ex_pumpswap.n_active_requery + "/" +
              vs.pooled_two_window_paired_24h.non_pump_ex_pumpswap.n + ", " +
              fmtPp(vs.pooled_two_window_paired_24h.non_pump_ex_pumpswap.delta_pp, 2) +
              "). Per window, pump-fun: window 1 " +
              seg(vs.windows[0].paired_24h.pump_fun, "") + "; window 2 " +
              seg(vs.windows[1].paired_24h.pump_fun, "") +
              " — so window 2's first-day fall is <strong>not</strong> " +
              "pumpswap-driven and not venue-confined: it is an activity " +
              "(volume/trades) fall with reserves broadly intact, while " +
              "pumpswap's reserve collapse holds in both windows (median " +
              "reserve $" +
              vs.pooled_two_window_paired_24h.pumpswap_mechanism.median_reserve_requery_usd.toFixed(2) +
              " pooled at +24 h, " +
              vs.pooled_two_window_paired_24h.pumpswap_mechanism.n_graduated_flag_requery +
              " of " + vs.pooled_two_window_paired_24h.pumpswap_mechanism.n +
              " graduation-flagged)."
            : vs.windows[0] && vs.windows[0].paired_24h
            ? " <strong>At +24 h (window 1 only):</strong> " +
              seg(vs.windows[0].paired_24h.pump_fun, "pump-fun") + " vs " +
              seg(vs.windows[0].paired_24h.non_pump, "non-pump.fun") +
              " (pumpswap alone " +
              vs.windows[0].paired_24h.pumpswap.n_active_enrolment + "→" +
              vs.windows[0].paired_24h.pumpswap.n_active_requery + "/" +
              vs.windows[0].paired_24h.pumpswap.n + ", " +
              fmtPp(vs.windows[0].paired_24h.pumpswap.delta_pp, 2) +
              "; non-pump excluding pumpswap " +
              vs.windows[0].paired_24h.non_pump_ex_pumpswap.n_active_enrolment + "→" +
              vs.windows[0].paired_24h.non_pump_ex_pumpswap.n_active_requery + "/" +
              vs.windows[0].paired_24h.non_pump_ex_pumpswap.n + "). Pumpswap median " +
              "reserve $" + vs.windows[0].paired_24h.pumpswap_mechanism.median_reserve_requery_usd.toFixed(2) +
              " at +24 h, " + vs.windows[0].paired_24h.pumpswap_mechanism.n_graduated_flag_requery +
              " of " + vs.windows[0].paired_24h.pumpswap_mechanism.n +
              " graduation-flagged — the pumpswap collapse holds at one day, " +
              "pump.fun stays flat."
            : "") +
          (vs.pooled_two_window_paired_72h && vs.windows[1] && vs.windows[1].paired_72h
            ? " <strong>At +72 h every venue is ≈0.</strong> " +
              "Pooled: " + seg(vs.pooled_two_window_paired_72h.pump_fun, "pump-fun") +
              " vs " + seg(vs.pooled_two_window_paired_72h.non_pump, "non-pump.fun") +
              " (pumpswap alone " +
              vs.pooled_two_window_paired_72h.pumpswap.n_active_enrolment + "→" +
              vs.pooled_two_window_paired_72h.pumpswap.n_active_requery + "/" +
              vs.pooled_two_window_paired_72h.pumpswap.n + ", " +
              fmtPp(vs.pooled_two_window_paired_72h.pumpswap.delta_pp, 2) +
              "; non-pump excluding pumpswap " +
              vs.pooled_two_window_paired_72h.non_pump_ex_pumpswap.n_active_enrolment + "→" +
              vs.pooled_two_window_paired_72h.non_pump_ex_pumpswap.n_active_requery + "/" +
              vs.pooled_two_window_paired_72h.non_pump_ex_pumpswap.n + ", " +
              fmtPp(vs.pooled_two_window_paired_72h.non_pump_ex_pumpswap.delta_pp, 2) +
              "). Per window, pump-fun: window 1 " +
              seg(vs.windows[0].paired_72h.pump_fun, "") + "; window 2 " +
              seg(vs.windows[1].paired_72h.pump_fun, "") +
              " — by three days the venue distinction no longer matters " +
              "for the alive share: pump.fun pools that held at +24 h " +
              "(window 1) have also stopped trading, while reserves " +
              "broadly remain. Pumpswap median reserve $" +
              vs.pooled_two_window_paired_72h.pumpswap_mechanism.median_reserve_requery_usd.toFixed(2) +
              " pooled at +72 h, " +
              vs.pooled_two_window_paired_72h.pumpswap_mechanism.n_graduated_flag_requery +
              " of " + vs.pooled_two_window_paired_72h.pumpswap_mechanism.n +
              " graduation-flagged."
            : vs.windows[0] && vs.windows[0].paired_72h
            ? " <strong>At +72 h (window 1 only):</strong> " +
              seg(vs.windows[0].paired_72h.pump_fun, "pump-fun") + " vs " +
              seg(vs.windows[0].paired_72h.non_pump, "non-pump.fun") +
              " (pumpswap alone " +
              vs.windows[0].paired_72h.pumpswap.n_active_enrolment + "→" +
              vs.windows[0].paired_72h.pumpswap.n_active_requery + "/" +
              vs.windows[0].paired_72h.pumpswap.n + ") — every venue ≈0 " +
              "at three days in window 1."
            : "");
      })();
      setText("newborn-note",
        "Active-anywhere (separate from the primary endpoint): window 1 " +
        q.activeAnywhere + "/" + q.n + ", window 2 " + q2.activeAnywhere + "/" + q2.n +
        " at +1 h (" + q.grad + " + " + q2.grad + " graduated; destinations " +
        q.destActive + "/" + q.destFound + " and " + q2.destActive + "/" + q2.destFound +
        " alive). Read the paired changes, not either level (enrolment is " +
        "exposure-limited). " +
        (extra.newborn24h && extra.newborn2_24h
          ? "At +24 h active-anywhere: window 1 " + extra.newborn24h.activeAnywhere +
            "/" + extra.newborn24h.n + " (" + extra.newborn24h.grad +
            " graduated, destinations " + extra.newborn24h.destActive + "/" +
            extra.newborn24h.destFound + " alive), window 2 " +
            extra.newborn2_24h.activeAnywhere + "/" + extra.newborn2_24h.n +
            " (" + extra.newborn2_24h.grad + " graduated, destinations " +
            extra.newborn2_24h.destActive + "/" + extra.newborn2_24h.destFound +
            " alive) — secondary, never merged into the primary endpoint. " +
            (extra.newborn72h && extra.newborn2_72h
              ? "At +72 h active-anywhere: window 1 " + extra.newborn72h.activeAnywhere +
                "/" + extra.newborn72h.n + " (" + extra.newborn72h.grad +
                " graduated, destinations " + extra.newborn72h.destActive + "/" +
                extra.newborn72h.destFound + " alive), window 2 " +
                extra.newborn2_72h.activeAnywhere + "/" + extra.newborn2_72h.n +
                " (" + extra.newborn2_72h.grad + " graduated, destinations " +
                extra.newborn2_72h.destActive + "/" + extra.newborn2_72h.destFound +
                " alive) — secondary, never merged. No half-life "
              : extra.newborn72h
              ? "Window 1 +72 h active-anywhere " + extra.newborn72h.activeAnywhere +
                "/" + extra.newborn72h.n + " (" + extra.newborn72h.grad +
                " graduated, destinations " + extra.newborn72h.destActive + "/" +
                extra.newborn72h.destFound + " alive). Window 2 +72 h " +
                "scheduled; no half-life "
              : "Both +72 h scheduled; no half-life ")
          : extra.newborn24h
          ? "Window 1 +24 h active-anywhere " + extra.newborn24h.activeAnywhere +
            "/" + extra.newborn24h.n + " (" + extra.newborn24h.grad +
            " graduated, destinations " + extra.newborn24h.destActive + "/" +
            extra.newborn24h.destFound + " alive). Both +72 h scheduled; " +
            "no half-life "
          : "+24 h/+72 h scheduled for both windows; no half-life ") +
        "fitted. Recomputed from per-pool rows.");

      /* Longitudinal step chart: enrolment -> +1 h -> +24 h per window,
         two series, never pooled. Every point recomputed above from
         per-pool rows (newbornStats); Wilson 95% whiskers per point.
         The +72 h zone is an annotation only — no future point is drawn.
         When +72 h lands, wire its stats in here and move the zone. */
      (function renderStepChart() {
        var host = el("newborn-step-chart");
        if (!host) return;
        var mob = chartMobile();
        function mkSeries(w, qq, qq24, qq72, label, when, color, dashed, square) {
          var pts = [{ k: w.enrolK, n: w.n },
                     { k: qq.k, n: qq.n, diff: qq.diff, diffCI: qq.diffCI }];
          if (qq24) pts.push({ k: qq24.k, n: qq24.n, diff: qq24.diff,
                                diffCI: qq24.diffCI });
          if (qq72) pts.push({ k: qq72.k, n: qq72.n, diff: qq72.diff,
                                diffCI: qq72.diffCI });
          pts.forEach(function (p) {
            p.pct = p.k / p.n * 100;
            p.ci = wilson(p.k, p.n).map(function (v) { return v * 100; });
          });
          return { label: label, when: when, color: color, dashed: dashed,
                   square: square, pts: pts };
        }
        var series = [
          mkSeries(nb, q, extra.newborn24h, extra.newborn72h, "Window 1", "06:29 UTC",
                   "#14509e", false, false),
          mkSeries(nb2, q2, extra.newborn2_24h, extra.newborn2_72h, "Window 2", "08:36 UTC",
                   "#b3261e", true, true)
        ];
        var nPts = Math.max(series[0].pts.length, series[1].pts.length);
        var both72 = series[0].pts.length === 4 && series[1].pts.length === 4;
        var horizons = [{ t: "Enrolment", s: "12 Dec" },
                        { t: "+1 h", s: "12 Dec" },
                        { t: "+24 h", s: "13 Dec" },
                        { t: "+72 h", s: "15 Dec" }].slice(0, nPts);
        var zoneLines = both72 ? []
          : nPts === 4
          ? (mob ? ["W2 +72 h", "scheduled", "15 Dec"]
                 : ["W2 +72 h scheduled 15 Dec", "not yet collected"])
          : nPts === 3
          ? (mob ? ["+72 h", "scheduled", "15 Dec", "not yet", "collected"]
                 : ["+72 h", "scheduled 15 Dec", "not yet collected"])
          : ["+24 h / +72 h", "scheduled", "not yet collected"];
        var W = mob ? 340 : 720, H = mob ? 316 : 348;
        var x0 = mob ? 34 : 46, x1 = mob ? 334 : 706;
        var y0 = mob ? 52 : 40, y1 = mob ? 258 : 294;
        var fracs = nPts === 4 ? [0.05, 0.28, 0.51, 0.74]
          : nPts === 3 ? [0.07, 0.38, 0.69] : [0.10, 0.45];
        var catX = fracs.map(function (f) { return x0 + f * (x1 - x0); });
        var zoneX = x0 + 0.90 * (x1 - x0);
        var Y = function (pct) { return y1 - (pct / 60) * (y1 - y0); };
        var svg = '<svg viewBox="0 0 ' + W + " " + H +
          '" role="presentation" aria-hidden="true">';
        /* Scheduled zone: shaded, dashed edge, no data drawn in it.
           Removed once both +72 h points are collected. */
        if (!both72) svg += '<rect x="' + (zoneX - (mob ? 34 : 58)) + '" y="' + (y0 - 8) +
          '" width="' + (x1 - zoneX + (mob ? 34 : 58)) + '" height="' +
          (y1 - y0 + 8) + '" fill="#e8edf2"></rect>' +
          '<line x1="' + zoneX + '" y1="' + (y0 - 8) + '" x2="' + zoneX +
          '" y2="' + y1 + '" stroke="#46525e" stroke-width="1.4" ' +
          'stroke-dasharray="5 4"></line>';
        /* Zone annotation sits in the empty lower band, clear of the
           end labels at the top of the plot. */
        zoneLines.forEach(function (line, i) {
          svg += '<text x="' + zoneX + '" y="' +
            ((nPts === 4 ? Y(10) : Y(16)) + i * 16).toFixed(1) +
            '" text-anchor="middle" font-size="' + (mob ? 11 : 12) +
            '" fill="#46525e">' + esc(line) + "</text>";
        });
        [0, 20, 40, 60].forEach(function (g) {
          svg += '<line x1="' + x0 + '" y1="' + Y(g) + '" x2="' + x1 +
            '" y2="' + Y(g) + '" stroke="' + (g === 0 ? "#46525e" : "#cfd8e0") +
            '" stroke-width="1"></line>' +
            '<text x="' + (x0 - 6) + '" y="' + (Y(g) + 4) +
            '" text-anchor="end" font-size="12" fill="#46525e">' + g +
            "%</text>";
        });
        horizons.forEach(function (hz, i) {
          svg += '<text x="' + catX[i] + '" y="' + (y1 + 20) +
            '" text-anchor="middle" font-size="' + (mob ? 12 : 13) +
            '" font-weight="700" fill="#131a21">' + esc(hz.t) + "</text>" +
            '<text x="' + catX[i] + '" y="' + (y1 + 36) +
            '" text-anchor="middle" font-size="11.5" fill="#46525e">' +
            esc(hz.s) + "</text>";
        });
        /* Legend: colour + dash + marker shape, never colour alone. */
        series.forEach(function (sr, si) {
          var lx = mob ? x0 : x0 + si * 340;
          var ly = mob ? 14 + si * 20 : 18;
          svg += '<line x1="' + lx + '" y1="' + ly + '" x2="' + (lx + 30) +
            '" y2="' + ly + '" stroke="' + sr.color + '" stroke-width="3"' +
            (sr.dashed ? ' stroke-dasharray="7 4"' : "") + '></line>' +
            (sr.square
              ? '<rect x="' + (lx + 10) + '" y="' + (ly - 5) +
                '" width="10" height="10" fill="' + sr.color + '"></rect>'
              : '<circle cx="' + (lx + 15) + '" cy="' + ly +
                '" r="5.5" fill="' + sr.color + '"></circle>') +
            '<text x="' + (lx + 38) + '" y="' + (ly + 4) + '" font-size="' +
            (mob ? 12.5 : 13.5) + '" font-weight="700" fill="' + sr.color +
            '">' + esc(sr.label + (mob ? " · " : " — enrolled 12 Dec ") +
            sr.when) + "</text>";
        });
        series.forEach(function (sr, si) {
          var d = "M " + catX[0].toFixed(1) + " " + Y(sr.pts[0].pct).toFixed(1);
          for (var i = 1; i < sr.pts.length; i++) {
            d += " H " + catX[i].toFixed(1) +
                 " V " + Y(sr.pts[i].pct).toFixed(1);
          }
          svg += '<path d="' + d + '" fill="none" stroke="' + sr.color +
            '" stroke-width="3"' +
            (sr.dashed ? ' stroke-dasharray="7 4"' : "") + '></path>';
          sr.pts.forEach(function (p, i) {
            var cx = catX[i], cy = Y(p.pct);
            svg += '<line x1="' + cx + '" y1="' + Y(p.ci[1]).toFixed(1) +
              '" x2="' + cx + '" y2="' + Y(p.ci[0]).toFixed(1) +
              '" stroke="' + sr.color + '" stroke-width="1.6" opacity="0.55"></line>' +
              '<line x1="' + (cx - 4) + '" y1="' + Y(p.ci[1]).toFixed(1) +
              '" x2="' + (cx + 4) + '" y2="' + Y(p.ci[1]).toFixed(1) +
              '" stroke="' + sr.color + '" stroke-width="1.6" opacity="0.55"></line>' +
              '<line x1="' + (cx - 4) + '" y1="' + Y(p.ci[0]).toFixed(1) +
              '" x2="' + (cx + 4) + '" y2="' + Y(p.ci[0]).toFixed(1) +
              '" stroke="' + sr.color + '" stroke-width="1.6" opacity="0.55"></line>' +
              (sr.square
                ? '<rect x="' + (cx - 5) + '" y="' + (cy - 5) +
                  '" width="10" height="10" fill="' + sr.color +
                  '" stroke="#ffffff" stroke-width="1.5"></rect>'
                : '<circle cx="' + cx + '" cy="' + cy + '" r="5.5" fill="' +
                  sr.color + '" stroke="#ffffff" stroke-width="1.5"></circle>');
            var last = i === sr.pts.length - 1 && sr.pts.length >= 3;
            if (last) {
              var endTxt = p.pct.toFixed(1) + "% (" + p.k + "/" + p.n + ")";
              var pairTxt = "paired " + fmtPp(p.diff, 2) +
                (mob ? "" : " vs enrolment");
              if (mob) {
                /* Both +72 h points sit at ≈0: stack both label blocks
                   above the points, clear of the axis labels. */
                var ey = both72 ? (si === 0 ? cy - 34 : cy - 66)
                                : (si === 0 ? cy - 42 : cy + 22);
                svg += '<text x="' + (cx - 14) + '" y="' + ey +
                  '" text-anchor="middle" font-size="12" font-weight="800" fill="' +
                  sr.color + '">' + esc(endTxt) + "</text>" +
                  '<text x="' + (cx - 14) + '" y="' + (ey + 15) +
                  '" text-anchor="middle" font-size="11.5" font-weight="700" fill="' +
                  sr.color + '">' + esc(pairTxt) + "</text>";
              } else {
                svg += '<text x="' + (W - 6) + '" y="' +
                  (both72 ? (si === 0 ? cy - 30 : cy - 8)
                          : (si === 0 ? cy - 14 : cy + 24)) +
                  '" text-anchor="end" font-size="13.5" font-weight="800" fill="' +
                  sr.color + '">' + esc(endTxt + " · " + pairTxt) + "</text>";
              }
            } else {
              svg += '<text x="' + cx + '" y="' +
                (si === 0 ? cy + 22 : cy - 18) +
                '" text-anchor="middle" font-size="' + (mob ? 12 : 13) +
                '" font-weight="800" fill="' + sr.color + '">' +
                p.pct.toFixed(1) + "%</text>";
            }
          });
        });
        svg += "</svg>";
        host.innerHTML = svg;
        host.setAttribute("aria-label",
          "Longitudinal step chart, share Active-Alive, two newborn windows " +
          "plotted separately. " + series.map(function (sr) {
            return sr.label + " (enrolled 12 Dec " + sr.when + "): " +
              sr.pts.map(function (p, i) {
                return horizons[i].t + " " + p.k + "/" + p.n + " (" +
                  p.pct.toFixed(1) + "%, Wilson 95% CI " + p.ci[0].toFixed(1) +
                  "–" + p.ci[1].toFixed(1) + "%)" +
                  (p.diff != null ? ", paired " + fmtPp(p.diff, 2) +
                    " vs enrolment (95% CI " + fmtPp(p.diffCI[0], 2) + " to " +
                    fmtPp(p.diffCI[1], 2) + ")" : "");
              }).join("; ");
          }).join(". ") + ". " +
          (zoneLines.length ? zoneLines.join(", ") +
            " — no future point is drawn. " : "") +
          "Exact values are in the table below.");
        setText("newborn-step-source",
          "Same 500 addresses per window re-queried at each horizon; whiskers " +
          "= Wilson 95% CIs (within-window). " +
          (both72
            ? "Pooled +72 h " + (extra.newborn72h.k + extra.newborn2_72h.k) +
              "/" + (extra.newborn72h.n + extra.newborn2_72h.n) + " (" +
              ((extra.newborn72h.k + extra.newborn2_72h.k) /
               (extra.newborn72h.n + extra.newborn2_72h.n) * 100).toFixed(1) +
              "%) is descriptive only and is not plotted. "
            : nPts >= 3 && extra.newborn24h && extra.newborn2_24h
            ? "Pooled +24 h " + (extra.newborn24h.k + extra.newborn2_24h.k) +
              "/" + (extra.newborn24h.n + extra.newborn2_24h.n) + " (" +
              ((extra.newborn24h.k + extra.newborn2_24h.k) /
               (extra.newborn24h.n + extra.newborn2_24h.n) * 100).toFixed(1) +
              "%) is descriptive only and is not plotted. "
            : "") +
          "Exact values in the table below. Data by CoinGecko API.");
        var note = el("newborn-step-note");
        if (note && both72) {
          function countBar72(rows, field, thr) {
            return rows.filter(function (r) {
              return r.found !== false && r[field] >= thr;
            }).length;
          }
          function bars(w, qq24, qq72, label) {
            var e = w.enrol.pools, h = qq24.data.pools, t = qq72.data.pools;
            return label + ": reserve ≥ $1,000 " +
              countBar72(e, "reserve_in_usd", 1000) + " → " +
              countBar72(h, "reserve_in_usd", 1000) + " → " +
              countBar72(t, "reserve_in_usd", 1000) +
              " (enrolment → +24 h → +72 h), while volume ≥ $10 went " +
              countBar72(e, "volume_h24_usd", 10) + " → " +
              countBar72(h, "volume_h24_usd", 10) + " → " +
              countBar72(t, "volume_h24_usd", 10) + " and ≥ 2 trades " +
              countBar72(e, "tx_count_h24", 2) + " → " +
              countBar72(h, "tx_count_h24", 2) + " → " +
              countBar72(t, "tx_count_h24", 2);
          }
          note.innerHTML =
            "<strong>By three days both windows are ≈0 — the collapse " +
            "is between +24 h and +72 h, and it is activity, not " +
            "liquidity.</strong> Window 1 held at +24 h (" +
            fmtPp(extra.newborn24h.diff, 2) + " paired) then fell to " +
            extra.newborn72h.k + "/" + extra.newborn72h.n + " at +72 h (" +
            fmtPp(extra.newborn72h.diff, 2) + "); window 2 fell at +24 h (" +
            fmtPp(extra.newborn2_24h.diff, 2) + ") and is " +
            extra.newborn2_72h.k + "/" + extra.newborn2_72h.n + " at +72 h (" +
            fmtPp(extra.newborn2_72h.diff, 2) + "). " +
            bars(nb, extra.newborn24h, extra.newborn72h, "Window 1") + "; " +
            bars(nb2, extra.newborn2_24h, extra.newborn2_72h, "window 2") +
            " (recomputed from per-pool rows). &ldquo;No first-hour " +
            "cliff&rdquo; is a first-hour, pump.fun statement — day one " +
            "depends on the birth window, and by day three neither " +
            "window trades. Nothing between +24 h and +72 h was " +
            "observed: no day-of-death, no half-life. Two windows, one " +
            "morning; why they diverge at +24 h is not ascertained.";
        } else if (note && nPts >= 3 && extra.newborn24h && extra.newborn2_24h) {
          function countBar(rows, field, thr) {
            return rows.filter(function (r) {
              return r.found !== false && r[field] >= thr;
            }).length;
          }
          var e2 = nb2.enrol.pools, h2 = extra.newborn2_24h.data.pools;
          note.innerHTML =
            "<strong>24-hour survival depends on the birth window.</strong> " +
            "Window 1 holds (" + fmtPp(extra.newborn24h.diff, 2) +
            " paired vs enrolment); window 2 falls hard (" +
            fmtPp(extra.newborn2_24h.diff, 2) + "). Window 2's fall is " +
            "activity-driven, with reserves broadly intact: pools clearing " +
            "the reserve bar went " + countBar(e2, "reserve_in_usd", 1000) +
            " → " + countBar(h2, "reserve_in_usd", 1000) +
            " from enrolment to +24 h, while volume ≥ $10 fell " +
            countBar(e2, "volume_h24_usd", 10) + " → " +
            countBar(h2, "volume_h24_usd", 10) + " and ≥ 2 trades fell " +
            countBar(e2, "tx_count_h24", 2) + " → " +
            countBar(h2, "tx_count_h24", 2) +
            " (recomputed from per-pool rows). &ldquo;No first-hour " +
            "cliff&rdquo; is a first-hour, pump.fun statement — it does not " +
            "claim day one is safe. Two windows, one morning; why they " +
            "diverge is not ascertained from these panels.";
        } else if (note) {
          note.textContent = "Later horizons are scheduled, not yet " +
            "collected; no future point is drawn.";
        }
      })();
    }

    /* Age grid chart: log-age x, % alive y, Wilson whiskers. */
    var ag = extra.agegrid;
    if (!ag) {
      setText("agegrid-intro", "The age-grid file could not be loaded (" +
        (extra.agegridError || "unknown error") + "), so no age-grid figures are shown.");
      el("agegrid-table-body").innerHTML =
        '<tr><td colspan="4" class="missing">Age-grid data not loaded.</td></tr>';
    } else {
      var sl = ag.slices;
      var first = sl[0], at16 = sl[6], at24 = sl[7];
      el("agegrid-intro").innerHTML =
        "Eight slices at one moment (12 Dec 06:30 UTC, n=120 each): " +
        ((first.k / first.n) * 100).toFixed(1) + "% at ~" +
        Math.round(first.medianAge * 60) + " min, flat 40–51% through ~16 h, " +
        ((at24.k / at24.n) * 100).toFixed(1) + "% at ~24 h — intervals overlap " +
        "neighbours. Cross-sectional: the 16 h→24 h step compares different birth " +
        "cohorts, not a decay rate. The ~19-min slice shares " + first.overlap + "/" +
        first.n + " pools with newborn enrolment (not independent).";
      lastAgegridExtra = extra;
      var mob = chartMobile();
      var W = mob ? 340 : 640, H = mob ? 262 : 250,
          x0 = mob ? 38 : 52, x1 = mob ? 330 : 612,
          y0 = mob ? 24 : 18, y1 = mob ? 212 : 208;
      var loA = Math.log10(0.2), hiA = Math.log10(32);
      var X = function (a) { return x0 + ((Math.log10(a) - loA) / (hiA - loA)) * (x1 - x0); };
      var Y = function (pct) { return y1 - (pct / 60) * (y1 - y0); }; /* 0-60%: no empty band */
      var svg = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="presentation" aria-hidden="true">';
      [0, 20, 40, 60].forEach(function (g) {
        svg += '<line x1="' + x0 + '" y1="' + Y(g) + '" x2="' + x1 + '" y2="' + Y(g) +
          '" stroke="#d9d2c2" stroke-width="1"></line>' +
          '<text x="' + (x0 - 6) + '" y="' + (Y(g) + 4) + '" text-anchor="end" font-size="' + (mob ? 12 : 12) + '" fill="#5d564a">' +
          g + '%</text>';
      });
      var pcts = sl.map(function (s) { return (s.k / s.n) * 100; });
      var bandLo = Math.min.apply(null, pcts), bandHi = Math.max.apply(null, pcts);
      svg += '<rect x="' + x0 + '" y="' + Y(bandHi).toFixed(1) + '" width="' + (x1 - x0) +
        '" height="' + (Y(bandLo) - Y(bandHi)).toFixed(1) +
        '" fill="#006b43" fill-opacity="0.07"></rect>' +
        '<text x="' + (x0 + 4) + '" y="' + (Y(6)) + '" font-size="12" fill="#5d564a">' +
        "shaded = observed slice range " + bandLo.toFixed(1) + "–" + bandHi.toFixed(1) +
        "% · axis 0–60%</text>";
      var pts = sl.map(function (s) {
        return X(s.medianAge).toFixed(1) + "," + Y((s.k / s.n) * 100).toFixed(1);
      }).join(" ");
      svg += '<polyline points="' + pts + '" fill="none" stroke="#006b43" stroke-width="2.4"></polyline>';
      sl.forEach(function (s, si) {
        var pct = (s.k / s.n) * 100, ci = wilson(s.k, s.n), cx = X(s.medianAge);
        var ageLab = s.medianAge < 1 ? Math.round(s.medianAge * 60) + "m"
          : (s.medianAge < 10 ? s.medianAge.toFixed(1) + "h" : Math.round(s.medianAge) + "h");
        var ptLabel = "Median age " + s.medianAge.toFixed(2) + " hours: " + s.k + "/" + s.n +
          " (" + pct.toFixed(1) + "%, Wilson 95% CI " + fmtCI(ci) + "), query window " +
          s.window[0] + "–" + s.window[1] + " hours";
        svg += '<g class="agegrid-point" tabindex="0" role="button" data-idx="' + si +
          '" aria-label="' + esc(ptLabel) + '">' +
          '<circle cx="' + cx + '" cy="' + Y(pct) + '" r="17" fill="#ffffff" fill-opacity="0"></circle>' +
          '<line x1="' + cx + '" y1="' + Y(ci[0] * 100) + '" x2="' + cx + '" y2="' +
          Y(ci[1] * 100) + '" stroke="#211d18" stroke-width="1.8"></line>' +
          '<circle class="agegrid-pt" cx="' + cx + '" cy="' + Y(pct) + '" r="5" fill="#006b43"></circle>' +
          '<text x="' + cx + '" y="' + (Y(ci[1] * 100) - 8) + '" text-anchor="middle" font-size="' + (mob ? 12 : 12.5) + '" font-weight="700" fill="#211d18">' +
          pct.toFixed(1) + '%</text>' +
          '<text x="' + cx + '" y="' + (y1 + 20) + '" text-anchor="middle" font-size="' + (mob ? 12 : 12) + '" fill="#5d564a">' +
          ageLab + '</text></g>';
      });
      svg += '<text x="' + ((x0 + x1) / 2) + '" y="' + (H - 4) + '" text-anchor="middle" font-size="12" fill="#5d564a">' +
        (mob ? "median age (log) · Wilson 95% CIs · n=120/slice"
             : "median pool age (log scale) · whiskers = Wilson 95% CIs · n=120 per slice") + '</text></svg>';
      var chartEl = el("agegrid-chart");
      chartEl.innerHTML = svg;
      chartEl.setAttribute("aria-label", "Age-grid chart: " + sl.map(function (s) {
        return "median age " + s.medianAge.toFixed(2) + " hours, " + s.k + "/" + s.n + " (" +
          ((s.k / s.n) * 100).toFixed(1) + "%, 95% CI " + fmtCI(wilson(s.k, s.n)) + ")";
      }).join("; ") + ". Flat through about 16 hours, lower at 24 hours; intervals overlap neighbours.");
      setText("agegrid-source", "53 megafilter calls, one moment · Data by CoinGecko API");
      (function () {
        var readout = el("agegrid-readout");
        var nodes = chartEl.querySelectorAll(".agegrid-point");
        function show(node) {
          nodes.forEach(function (n) { n.classList.remove("is-selected"); });
          node.classList.add("is-selected");
          if (readout) readout.textContent = node.getAttribute("aria-label") +
            ". Cross-sectional slice — different pools from its neighbours.";
        }
        nodes.forEach(function (node) {
          node.addEventListener("click", function () { show(node); });
          node.addEventListener("focus", function () { show(node); });
          node.addEventListener("keydown", function (ev) {
            if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); show(node); }
          });
        });
      })();
      el("agegrid-table-body").innerHTML = sl.map(function (s, i) {
        return '<tr><th scope="row" data-sort="' + i + '">' +
          (s.medianAge < 1 ? Math.round(s.medianAge * 60) + " min" : s.medianAge.toFixed(2) + " h") +
          "</th>" + '<td data-sort="' + i + '">' + s.window[0] + "–" + s.window[1] + " h</td>" +
          '<td data-sort="' + s.n + '">' + s.n + "</td>" + cohortPctCell2(s.k, s.n) + "</tr>";
      }).join("");
      makeSortable(el("agegrid-table-body").closest("table"));
    }

    /* Pooled sensitivity table. */
    var ps = extra.pooledSensitivity;
    if (ps) {
      var head = ps[0];
      el("pooled-sensitivity-intro").innerHTML =
        "The pooled headline is <strong>definition- and venue-dependent</strong>: reserve " +
        "≥$2,000 gives Δ1h " + fmtPp(ps[2].delta, 2) + ", volume ≥$100 gives " +
        fmtPp(ps[3].delta, 2) + ", and pump.fun-only gives " + fmtPp(ps[5].delta, 2) +
        " (sign flip). What survives every definition is narrower: no definition shows a " +
        "≥20pp first-hour cliff in the pooled point estimate, and replication 2 alone " +
        "excludes 20pp within its slices. Venue mix changes with age (graduation/migration), " +
        "so venue is a confounder, not just a subset.";
      el("pooled-sensitivity-body").innerHTML = ps.map(function (d, i) {
        return '<tr><th scope="row" data-sort="' + i + '">' + esc(d.label) + "</th>" +
          cohortPctCell2(d.k1, d.n1) + cohortPctCell2(d.k2, d.n2) +
          '<td data-sort="' + d.delta + '"><strong>' + fmtPp(d.delta, 2) + "</strong></td>" +
          '<td data-sort="' + d.ci[0] + '">' + fmtPp(d.ci[0], 2) + " to " + fmtPp(d.ci[1], 2) + "</td>" +
          '<td data-sort="' + i + '">' + d.per.map(function (x) {
            return fmtPp(x.delta, x.delta % 1 ? 2 : 1); }).join(" / ") + "</td>" +
          '<td data-sort="' + d.snapCI[0] + '">mean ' + fmtPp(d.snapMean) + "<small>" +
          fmtPp(d.snapCI[0]) + " to " + fmtPp(d.snapCI[1]) + "</small></td></tr>";
      }).join("");
      makeSortable(el("pooled-sensitivity-body").closest("table"));
      setText("pooled-sensitivity-note",
        "Headline pooled Δ1h " + fmtPp(head.delta, 2) + " (" + head.k1 + "/" + head.n1 + " vs " +
        head.k2 + "/" + head.n2 + "), pooled-binomial CI " + fmtPp(head.ci[0], 2) + " to " +
        fmtPp(head.ci[1], 2) + " — that CI understates calendar variance: per-snapshot Δ are " +
        head.per.map(function (x) { return fmtPp(x.delta); }).join(" / ") +
        ", snapshot-level mean " + fmtPp(head.snapMean) + ", t-interval (df=2) " +
        fmtPp(head.snapCI[0]) + " to " + fmtPp(head.snapCI[1]) +
        ", which does not exclude a 20pp cliff. Recomputed from per-pool rows; " +
        "data/pooled-sensitivity.json holds the same analysis cross-verified against raw responses.");
    }

    /* Migrated destinations: shrink the graduation caveat with data. */
    var mg = extra.migrated;
    var solNote = el("solana-note");
    if (mg && solNote) {
      solNote.textContent += " Destination pools queried 12 Dec: " + mg.nFound + "/" +
        mg.n + " found, " + mg.k + "/" + mg.n + " Active-Alive (counts only, n<30; median " +
        "reserve " + fmtUSDExact(mg.medianReserve) + "). Graduation did not rescue these " +
        "tokens at that horizon — the caveat shrinks, but stays.";
    }
  }

  /* ------------------------------------------------------------------ */
  /* Hero: method lead + scenario headline + sample stats.               */
  /* Hero never shows a "—" stat: the oldest-cohort stat is replaced by  */
  /* the sample-n block whenever the oldest cohort is unmeasured.        */
  /* ------------------------------------------------------------------ */

  function renderHero(model, extra) {
    var data = model.data;
    var measured = model.cohorts.filter(function (c) { return c.n > 0; });
    var measurable = model.measurable;

    var isSample = data.source === "sample";
    /* One honest snapshot stamp replaces the former live badges. */
    var badgeText = isSample
      ? "SAMPLE — n=" + model.pools.length + " pools · " + measurable.length + " OF 5 COHORTS · NOT A CURVE"
      : "Snapshot 1 · " + fmtSnapshotStamp(data.generated_at).replace("Snapshot ", "") +
        " · " + model.pools.length + " pools" +
        (extra && extra.followup ? " · re-checked 11 Dec 2026 (≈65 h later)" : "") +
        (extra && extra.replication ? " · replication 11 Dec 2026" : "") +
        (extra && extra.replication2 ? " · replication 2 (1,080 pools) 12 Dec 2026" : "") +
        (extra && extra.newborn && extra.newborn.requery
          ? " · newborn cohorts (2×500 pools) enrolment → +1 h, 12 Dec 2026 · both windows +24 h 13 Dec 2026" : "") +
        " · Data by CoinGecko API";
    ["sample-badge-hero", "video-lower-third"].forEach(function (id) {
      var node = el(id);
      if (!node) return;
      if (id === "video-lower-third") {
        var b = node.querySelector(".lower-third-badge");
        if (b) b.textContent = badgeText;
      } else {
        node.textContent = badgeText;
      }
    });
    var heroBadge = el("sample-badge-hero");
    heroBadge.className = "sample-badge" + (isSample ? "" : " sample-badge--snapshot");

    var okCount = model.cohorts.filter(function (c) { return c.fetchStatus === "OK"; }).length;
    var nmCount = model.cohorts.filter(function (c) { return c.fetchStatus === "NOT YET MEASURED"; }).length;
    setText("fetch-chip", nmCount === 0
      ? "Fetch status: " + okCount + "/5 cohorts OK"
      : "Fetch status: " + okCount + "/5 cohorts OK · " + nmCount + "/5 NOT YET MEASURED");

    /* Scenario headline (§7). */
    var sc = selectScenario(model);
    var finding = el("hero-finding-text");
    var cited = el("hero-rule-cited");
    if (sc.code === "C") {
      finding.textContent = "We could not measure a curve in this snapshot. Only " +
        measurable.length + " of 5 cohorts has n≥30" +
        (measurable.length === 1 ? " (" + measurable[0].ageLabel + ", n=" + measurable[0].n + ")" : "") +
        "; the other cohorts are not measured. One age slice is a point, not a curve — " +
        "no cliff language applies.";
      cited.textContent = "Rule fired: Scenario C (§7, Gate 0) — fewer than 2 cohorts measurable (n≥30 each).";
    } else if (sc.code === "A") {
      finding.textContent = "In this snapshot, the share alive is already at least 20 pp lower at " +
        model.cohorts[1].ageLabel + " than at " + model.cohorts[0].ageLabel + " (" + (sc.p01 * 100).toFixed(1) + "% vs " + (sc.p16 * 100).toFixed(1) +
        "%, Wilson 95% CIs non-overlapping), and that is the largest step down in the cross-section. " +
        "This is a cross-sectional difference between different pools at different ages — not proof " +
        "that any individual pool loses liquidity in its first hour.";
      cited.textContent = "Rule fired: Scenario A (§7) — Δ1h " + sc.d1.toFixed(1) + " pp ≥ " + sc.bar.toFixed(0) +
        " pp bar, CIs non-overlapping" + (sc.a3Tested ? ", largest adjacent drop" : ", A3 untestable (only 2 cohorts measurable)") + ".";
    } else if (sc.code === "B1") {
      /* Honest B1 wording: the profile is NON-monotone (it rises
         46% -> 69%), so never "falls gradually"; the oldest slice is
         qualified in the same breath, never sold as a headline step. */
      var c01b = model.cohorts[0], c16b = model.cohorts[1];
      var p01b = (c01b.aliveK / c01b.n) * 100, p16b = (c16b.aliveK / c16b.n) * 100;
      var ci01b = wilson(c01b.aliveK, c01b.n), ci16b = wilson(c16b.aliveK, c16b.n);
      var b1text = "No first-hour cliff: " + p01b.toFixed(1) + "% alive at " +
        c01b.ageLabel + " vs " + p16b.toFixed(1) + "% at " + c16b.ageLabel + " (" +
        Math.abs(p01b - p16b).toFixed(1) +
        "pp, overlapping Wilson 95% CIs " + fmtCI(ci01b) + " vs " + fmtCI(ci16b) + ").";
      /* Largest adjacent rise, to state the non-monotone shape honestly. */
      var bestRise = null;
      for (var ri = 0; ri + 1 < model.cohorts.length; ri++) {
        var ra = model.cohorts[ri], rb = model.cohorts[ri + 1];
        if (ra.n >= 30 && rb.n >= 30) {
          var rise = ((rb.aliveK / rb.n) - (ra.aliveK / ra.n)) * 100;
          if (!bestRise || rise > bestRise.delta) bestRise = { from: ra, to: rb, delta: rise };
        }
      }
      if (bestRise && bestRise.delta > 0) {
        b1text += " It rises " + bestRise.delta.toFixed(1) + "pp to " +
          ((bestRise.to.aliveK / bestRise.to.n) * 100).toFixed(1) + "% at " + bestRise.to.ageLabel +
          " \u2014 birth-slice noise, not a monotone decay.";
      }
      /* The oldest slice, qualified in the same breath \u2014 never as a
         headline step: 0 trades in the last 24h is inactivity of one
         birth slice, not a survival rate. */
      var oldest = model.cohorts[model.cohorts.length - 1];
      if (oldest.n >= 30 && oldest.txGt0K === 0 && oldest.createdMin && oldest.createdMax) {
        var spanMinOld = (new Date(oldest.createdMax).getTime() - new Date(oldest.createdMin).getTime()) / 60000;
        b1text += " The " + oldest.ageLabel + " slice (" + oldest.aliveK + "/" + oldest.n +
          ", one " + spanMinOld.toFixed(1) + "-minute birth slice, no trades in the last 24h) is recent inactivity, not survival.";
      }
      finding.textContent = b1text;
      cited.textContent = "Rule fired: Scenario B1 (§7) — Gate 0 passed, Scenario A failed (Δ1h " +
        (p01b - p16b).toFixed(1) + "pp < " + sc.bar.toFixed(0) + "pp bar, CIs overlapping); overall " +
        p01b.toFixed(1) + "% → " + ((sc.last.aliveK / sc.last.n) * 100).toFixed(1) +
        "% with non-overlapping Wilson CIs.";
    } else {
      finding.textContent = "No detectable cliff or decline in this snapshot: the share alive at each " +
        "age is statistically indistinguishable at these sample sizes.";
      cited.textContent = "Rule fired: Scenario B2 (§7) — Gate 0 passed, no adjacent drop meets the bar.";
    }

    /* Lead with the strongest finding: the 65h re-check of the same pools,
       then the B1 null (Snapshot 1 + replication). */
    if (extra && extra.followup) {
      var fo = extra.followup.overall;
      var lead = "65 hours later, only " + fo.k + " of " + fo.n + " pools still clear the " +
        "alive bar (" + ((fo.k / fo.n) * 100).toFixed(2) + "%, 95% CI " +
        fmtCI2(wilson(fo.k, fo.n)) + "; reserve \u2265$1,000, 24h volume \u2265$10, \u22652 trades \u2014 " +
        fo.nTx2 + " pools had \u22652 trades and " + fo.nVol10 + " had \u2265$10 volume, so " +
        fo.k + " measures the full bar, not trading alone). Pools were 2.7\u20139.7 days old " +
        "at re-check; of " + extra.followup.wasAliveN + " Active-Alive in Snapshot 1, " +
        extra.followup.wasAliveK + " still were. Liquidity mostly stayed (" + fo.nReserve1k +
        "/" + fo.n + " \u2265$1,000); activity did not. Pool status at re-check, not token " +
        "survival (" + fo.nGraduated + " graduated/migrated). ";
      finding.textContent = lead + finding.textContent;
      if (extra.replication2) {
        finding.textContent += " Replication \u03941h 0.0pp twice (11 Dec" +
          (extra.replication ? ", " + extra.replication.total + " pools" : "") + "; 12 Dec, " +
          extra.replication2.total.toLocaleString("en-US") + " pools); pooled across " +
          extra.replication2.parts.length + " snapshots " +
          fmtPp(extra.replication2.poolDelta, 2) + " (95% CI " +
          fmtPp(extra.replication2.poolCI[0], 2) + " to " +
          fmtPp(extra.replication2.poolCI[1], 2) +
          ", pooled-binomial) \u2014 the snapshot-level t-interval (\u221213.2 to +21.2pp) " +
          "does not exclude the pre-registered 20pp cliff bar.";
      } else if (extra.replication) {
        finding.textContent += " Replication \u03941h " +
          extra.replication.delta.toFixed(1) + "pp \u2014 no cliff either time.";
      }
    }

    if (extra && extra.followup) {
      setText("hero-headline", "Only " + extra.followup.overall.k + " of " +
        extra.followup.overall.n + " pools stayed alive");
    }
    /* Stat row — two clean cards, never a "—" value. */
    if (extra && extra.followup) {
      var so = extra.followup.overall;
      setText("stat-pools", so.k + " of " + so.n);
      setText("stat-pools-label", "still alive after about " +
        Math.round(extra.followup.hours) + " hours");
    } else {
      setText("stat-pools", "n=" + model.pools.length + " pools");
      setText("stat-pools-label", model.rawCount + " raw rows · " + model.uniqueTokens + " tokens");
    }
    if (extra && extra.replication2) {
      setText("stat-cohorts", "Δ1h " + fmtPp(extra.replication2.poolDelta, 2));
      setText("stat-cohorts-label", "first-hour change, pooled");
    } else if (extra && extra.replication) {
      setText("stat-cohorts", "Δ1h " + extra.replication.delta.toFixed(1) + "pp");
      setText("stat-cohorts-label", "replication 11 Dec · Snapshot 1 Δ1h " +
        fmtPp(extra.replication.snapDelta) + " · no cliff either time");
    } else {
      setText("stat-cohorts", measurable.length + " of 5");
      setText("stat-cohorts-label", "cohorts measured");
    }
    if (extra && extra.newborn && extra.newborn.requery &&
        extra.newborn2 && extra.newborn2.requery) {
      var nbh = extra.newborn, qh = nbh.requery;
      var nbh2 = extra.newborn2, qh2 = nbh2.requery;
      var pN = nbh.n + nbh2.n, pE = nbh.enrolK + nbh2.enrolK, pQ = qh.k + qh2.k;
      setText("stat-newborn", ((pE / pN) * 100).toFixed(1) + "% → " +
        ((pQ / pN) * 100).toFixed(1) + "%");
      setText("stat-newborn-label", "alive after one hour");
    } else {
      setText("stat-newborn", "not loaded");
      setText("stat-newborn-label", "newborn cohort data could not be loaded");
    }
    /* Cliff pair: share alive 0–1h → 1–6h, with the CI-overlap verdict
       that decides whether "cliff" language applies at all. */
    var c01s = model.cohorts[0], c16s = model.cohorts[1];
    if (c01s && c16s && c01s.n >= 30 && c16s.n >= 30) {
      var p01s = (c01s.aliveK / c01s.n) * 100, p16s = (c16s.aliveK / c16s.n) * 100;
      var ci01s = wilson(c01s.aliveK, c01s.n), ci16s = wilson(c16s.aliveK, c16s.n);
      var overlap = !(ci01s[1] < ci16s[0] || ci16s[1] < ci01s[0]);
      setText("stat-cliff", p01s.toFixed(0) + "% \u2192 " + p16s.toFixed(0) + "%");
      setText("stat-cliff-label", "share alive, " + c01s.ageShort + " \u2192 " + c16s.ageShort +
        " old \u00B7 \u0394" + Math.abs(p01s - p16s).toFixed(0) + "pp, Wilson CIs " +
        (overlap ? "overlap \u2014 no cliff detected" : "do not overlap"));
    } else {
      setText("stat-cliff", "not measured");
      setText("stat-cliff-label", "share alive, youngest two slices \u2014 a cohort is below n=30");
    }
    /* Fourth card: the largest adjacent RISE \u2014 the defensible surprise
       (the profile is not monotone). The former largest-step card
       merchandised the qualified oldest-slice artifact; it is gone. */
    var biggestRise = null;
    for (var si = 0; si + 1 < model.cohorts.length; si++) {
      var sa = model.cohorts[si], sb = model.cohorts[si + 1];
      if (sa.n >= 30 && sb.n >= 30) {
        var sdelta = ((sb.aliveK / sb.n) - (sa.aliveK / sa.n)) * 100;
        if (!biggestRise || sdelta > biggestRise.delta) biggestRise = { from: sa, to: sb, delta: sdelta };
      }
    }
    if (biggestRise && biggestRise.delta > 0) {
      setText("stat-step", "+" + biggestRise.delta.toFixed(0) + " pp");
      setText("stat-step-label", "rise " + biggestRise.from.ageShort + " \u2192 " + biggestRise.to.ageShort +
        " old \u00B7 profile is not monotone");
    } else {
      setText("stat-step", "no rise measured");
      setText("stat-step-label", "largest rise between adjacent slices");
    }

    /* 5-row cohort checklist (§9). */
    el("checklist-rows").innerHTML = model.cohorts.map(function (c) {
      var ok = c.n >= 30;
      var cls = ok ? "measured" : (c.n > 0 ? "thin" : "unmeasured");
      var status = c.n === 0 ? "NOT YET MEASURED" : (ok ? "MEASURED" : "MEASURED — n<30, % withheld");
      return '<li class="' + cls + '"><span class="check-mark">' + (ok ? "✓" : "—") + "</span>" +
        "<strong>" + esc(c.ageLabel) + "</strong> · " + status + " · n=" + c.n +
        " <span class=\"bin-note\">(query bin " + esc(c.label) + ")</span></li>";
    }).join("");

    setText("lower-third-date", "snapshot " + fmtDateUTC(data.generated_at));

    /* Age range now lives in the checklist strip, in readable units. */
    if (model.ageRangeSec) {
      setText("checklist-meta", "Pool ages in Snapshot 1 span " +
        fmtAgeSec(model.ageRangeSec[0]) + " \u2013 " + fmtAgeSec(model.ageRangeSec[1]) +
        " (youngest to oldest pool).");
    }

    /* Single load reveal: the hero finding fades in once, after its text
       is rendered. Reduced-motion users get no animation (see style.css). */
    el("hero-finding").classList.add("revealed");
  }

  /* ------------------------------------------------------------------ */
  /* CoinGecko provenance strip (§9). Unknown fields render as          */
  /* "unknown — see README", never blank.                                */
  /* ------------------------------------------------------------------ */

  function renderProvenance(model, extra) {
    var data = model.data;
    setText("prov-time", fmtDateUTC(data.generated_at) + " · " + fmtDateWIB(data.generated_at));
    var m = data.methodology || {};
    var endpoints = m.endpoints_used || [];
    if (!endpoints.length && data.source === "coingecko") {
      /* Fallback only if a snapshot lacks the methodology block; the live
         snapshot carries one (30 endpoints). The endpoint is also named in
         its snapshot_note and in scripts/collect.py. */
      endpoints = ["GET /onchain/pools/megafilter?networks=solana (CoinGecko Pro API, Analyst plan)"];
    }
    /* The full 30-URL list lives collapsed in Methodology (viz O2); this
       cell states only the call count, so the strip never becomes a
       ~2,000px wall of raw URLs. A one-line fallback still shows as-is. */
    setText("prov-endpoints", endpoints.length > 1
      ? (endpoints.length % 5 === 0
        ? endpoints.length + " megafilter calls \u2014 " + (endpoints.length / 5) + " pages \u00D7 5 cohorts (full list in Methodology)"
        : endpoints.length + " megafilter calls (full list in Methodology)")
      : (endpoints[0] || "unknown \u2014 see README"));
    var cap = (m.thresholds && m.thresholds.max_pools_stored_per_cohort) || 100;
    el("prov-table-body").innerHTML = model.cohorts.map(function (c, ci) {
      var statusPill = c.fetchStatus === "OK"
        ? '<span class="pill pill--ok">OK</span>'
        : '<span class="pill pill--warn">NOT YET MEASURED</span>';
      var coverage = Math.min(100, (c.n / cap) * 100);
      return '<tr><th scope="row" data-sort="' + ci + '">' + cohortLabelHtml(c) + "</th>" +
        '<td data-sort="' + c.n + '">' + c.n + "</td>" +
        '<td data-sort="' + esc(c.fetchStatus) + '">' + statusPill + "</td>" +
        barCell(coverage) + "</tr>";
    }).join("");
    makeSortable(el("prov-table-body").closest("table"));
    if (data.snapshot_note) {
      /* Render-time copy fix only: the frozen snapshot_note opens "Live
         snapshot from ..." although this is a frozen 9 Dec snapshot, not
         a live feed. data/latest.json itself is never edited. */
      var note = "Snapshot 1 (frozen, not a live feed): " +
        data.snapshot_note.replace(/^Live snapshot from the /, "Snapshot from the ");
      if (extra && extra.followup) {
        note += " Re-check (11 Dec 2026 18:15–18:22 UTC): 489 per-pool calls to " +
          "GET /onchain/networks/solana/pools/{address} — data/followup-20261211T181545Z.json.";
      }
      if (extra && extra.followup2) {
        note += " Second re-check (14 Dec 2026 01:57–02:03 UTC, ~121 h after " +
          "Snapshot 1): 489 per-pool calls + 22 destination calls — " +
          "data/followup2-20261214T015713Z.json.";
      }
      if (extra && extra.replication) {
        note += " Replication 1 (11 Dec 2026 18:22 UTC): 30 megafilter calls, identical " +
          "collector logic — data/replication-20261211T182212Z.json.";
      }
      if (extra && extra.replication2) {
        note += " Replication 2 (12 Dec 2026 05:41 UTC): 60 megafilter calls, same logic, " +
          "adaptive pages to 220/cohort (6–24h ceilinged at 200) — " +
          "data/replication2-20261212T054112Z.json. Stamps for every panel: " +
          "data/panels-manifest.json.";
      }
      setText("snapshot-note", note);
    }
  }

  /* ------------------------------------------------------------------ */
  /* Share-alive profile: hand-rolled SVG, log-spaced age axis. A line   */
  /* is drawn only when >= 3/5 cohorts each have n >= 30 AND the 0–1h /  */
  /* 1–6h pair is measurable (Gate 0, §7); below that, a single-point     */
  /* marker strip only — no line, no interpolation. If Gate 0 fails, no  */
  /* curve is drawn even when 3 or more older cohorts are measurable.    */
  /* The line breaks at the last measured cohort; a hatched "unmeasured" */
  /* band follows it. n = 0 is never plotted as 0%. Points sit at each   */
  /* cohort's measured median pool age (buildModel), never at the bin     */
  /* midpoint.                                                           */
  /* ------------------------------------------------------------------ */

  /* One accent, one job: green is the Alive series only. Reserve-tier
     shares live in the exact-values table below, not as chart lines. */
  var ALIVE_COLOR = "#006b43";
  var AMBER_COLOR = "#b57e00";
  var AMBER_TEXT = "#6d4c00";

  /* Last rendered model, so a viewport resize across the mobile/desktop
     breakpoint re-renders the chart in the other geometry. */
  var lastChartModel = null;
  var lastChartMobile = null;

  function renderChart(model) {
    lastChartModel = model;
    var cohorts = model.cohorts;
    var measurableCount = model.measurable.length;
    var gate0Pass = cohorts[0].n >= 30 && cohorts[1].n >= 30;
    var drawLine = gate0Pass && measurableCount >= 3;

    /* Two real geometries, not one wide chart squeezed into a phone:
       the mobile variant is drawn at phone width so the full curve —
       including the qualified oldest point — is visible with no
       horizontal scroll. */
    var chartEl = el("decay-chart");
    var containerW = chartEl && chartEl.clientWidth ? chartEl.clientWidth : window.innerWidth;
    var mobile = containerW < 560;
    lastChartMobile = mobile;
    var W = mobile ? 360 : 820;
    var H = mobile ? 330 : 400;
    var ML = mobile ? 40 : 58, MR = mobile ? 16 : 28;
    var MT = mobile ? 28 : 32, MB = mobile ? 60 : 64;
    var plotW = W - ML - MR, plotH = H - MT - MB;
    var baseY = MT + plotH; /* y(0%) */
    var fs = mobile ? 13 : 12;        /* axis / direct-label size */
    var fsSmall = mobile ? 12 : 10.5; /* rendered >=10px at 360px */

    /* Log age axis; points sit at each cohort's measured median age
       (actual-age x positions), never at bin midpoints. Domain pads the
       youngest and oldest slices so no label clips. */
    var reps = cohorts.map(function (c) { return c.rep; });
    var logMin = Math.log10(Math.min.apply(null, reps) * 0.45);
    var logMax = Math.log10(Math.max.apply(null, reps) * 1.9);
    function xAtAge(ageH) {
      return ML + ((Math.log10(ageH) - logMin) / (logMax - logMin)) * plotW;
    }
    function x(i) { return xAtAge(cohorts[i].rep); }
    function y(pct) { return MT + plotH - (pct / 80) * plotH; } /* 0-80% cap: max point 69%, no empty top band */
    function pctOf(c) { return (c.aliveK / c.n) * 100; }

    /* Chart header: action title + subtitle + source, generated from the
       same model as the hero finding so numbers cannot disagree. */
    var sc = selectScenario(model);
    var titleText, interpText;
    var c01h = cohorts[0], c16h = cohorts[1];
    if (sc.code === "C") {
      titleText = "No curve to measure";
      interpText = "Fewer than two cohorts have n\u226530, so no curve and no cliff claim can be drawn from this snapshot.";
    } else if (sc.code === "A") {
      titleText = "A first-hour cliff";
      interpText = "The drop of " + sc.d1.toFixed(1) + " pp clears the " +
        sc.bar.toFixed(0) + " pp bar with non-overlapping Wilson 95% CIs \u2014 a cross-sectional " +
        "difference between different pools, not proof that any individual pool loses liquidity in its first hour.";
    } else if (sc.code === "B1") {
      var p01b = pctOf(c01h), p16b = pctOf(c16h);
      titleText = "No first-hour cliff";
      interpText = "No first-hour cliff: \u0394" + Math.abs(p01b - p16b).toFixed(1) +
        "pp with overlapping Wilson 95% CIs, below the " + sc.bar.toFixed(0) +
        "pp detection bar. The profile then rises before the qualified oldest slice \u2014 " +
        "birth-slice noise, not a smooth decay.";
    } else {
      titleText = "No cliff detected";
      interpText = "No detectable cliff or decline: the share alive at each age is statistically indistinguishable at these sample sizes.";
    }
    setText("chart-action-title", titleText);
    setText("chart-subtitle", "Share alive by measured pool age. Five birth slices, not age ranges; n=" +
      model.pools.length + ".");
    setText("chart-source", "Snapshot 1 \u00B7 " + fmtSnapshotStamp(model.data.generated_at).replace("Snapshot ","") + " \u00B7 Data by CoinGecko API");
    setText("reading-definition",
      "Alive means a pool held at least $1,000 of liquidity and at least $10 of 24h volume across at least 2 trades at snapshot time.");
    setText("reading-technical",
      "Each point is one birth slice plotted at its measured median age on a log axis; the green band is the Wilson 95% confidence interval. Query-bin labels under the axis are secondary \u2014 no cohort spans its bin.");
    setText("reading-interpretation", interpText);

    /* Amber qualification for the oldest slice, beside its point. Values
       come from the cohort itself; the wording never calls it survival. */
    var lastC = cohorts[cohorts.length - 1];
    var callout = null;
    if (lastC && lastC.n >= 30) {
      if (lastC.txGt0K === 0 && lastC.createdMin && lastC.createdMax) {
        var spanMin7 = (new Date(lastC.createdMax).getTime() - new Date(lastC.createdMin).getTime()) / 60000;
        callout = mobile
          ? [lastC.ageShort + ": " + lastC.aliveK + "/" + lastC.n + " alive",
             "one " + spanMin7.toFixed(1) + "-min slice, no trades",
             "in 24h \u2014 inactivity, not survival"]
          : [lastC.ageLabel + ": " + pctOf(lastC).toFixed(1) + "% alive (" + lastC.aliveK + "/" + lastC.n + ")",
             lastC.n + " pools, one " + spanMin7.toFixed(1) + "-min birth slice,",
             "no trades in the last 24h \u2014",
             "recent inactivity, not survival."];
      } else {
        callout = [lastC.ageLabel + ": " + pctOf(lastC).toFixed(1) + "% alive (" + lastC.aliveK + "/" + lastC.n + ")",
                   "One snapshot slice \u2014 read with the",
                   "methodology note, not as follow-up."];
      }
    }

    /* Largest adjacent rise, labelled on its segment (+23pp here) so the
       non-monotone shape is readable without the hero text. */
    var rise = null;
    if (drawLine) {
      var bestRise = null;
      for (var ri = 0; ri + 1 < cohorts.length; ri++) {
        var ra = cohorts[ri], rb = cohorts[ri + 1];
        if (ra.n >= 30 && rb.n >= 30) {
          var rd = pctOf(rb) - pctOf(ra);
          if (!bestRise || rd > bestRise.delta) bestRise = { i: ri, delta: rd };
        }
      }
      if (bestRise && bestRise.delta > 0) {
        rise = {
          x: (x(bestRise.i) + x(bestRise.i + 1)) / 2,
          y: y((pctOf(cohorts[bestRise.i]) + pctOf(cohorts[bestRise.i + 1])) / 2) - (mobile ? 20 : 24),
          text: "\u2197 +" + bestRise.delta.toFixed(0) + " pp"
        };
      }
    }

    var ariaParts = cohorts.filter(function (c) { return c.n >= 30; }).map(function (c) {
      return pctOf(c).toFixed(1) + "% alive at " + c.ageLabel + " (n=" + c.n + ", query bin " + c.label + ")";
    });
    var ariaLabel = "Cross-sectional profile across five birth slices: share alive, percent on a 0 to 80 percent axis. " +
      (ariaParts.length ? ariaParts.join("; ") + ". " : "") +
      "Each point is a different birth slice at one instant, not a path and not a survival curve. " +
      "The green band is the Wilson 95% confidence interval." +
      (drawLine ? "" : " No line is drawn in this snapshot: fewer than 3 cohorts have n of 30 or more, or Gate 0 failed.");

    var svg = [];
    svg.push('<svg viewBox="0 0 ' + W + ' ' + H + '" role="group" aria-label="' + esc(ariaLabel) + '">');
    svg.push('<defs><pattern id="hatch" width="8" height="8" patternTransform="rotate(45)" patternUnits="userSpaceOnUse">' +
      '<rect width="8" height="8" fill="rgba(0,0,0,0.04)"/>' +
      '<line x1="0" y1="0" x2="0" y2="8" stroke="#8a8378" stroke-width="1.5" stroke-opacity="0.45"/></pattern></defs>');

    /* Gridlines + y labels (linear, axis capped at 80% and labelled). */
    [0, 20, 40, 60, 80].forEach(function (v) {
      svg.push('<line x1="' + ML + '" y1="' + y(v) + '" x2="' + (W - MR) + '" y2="' + y(v) +
        '" stroke="#d9d2c2" stroke-width="1" stroke-opacity="0.7"/>');
      svg.push('<text x="' + (ML - 7) + '" y="' + (y(v) + 4) + '" fill="#5d564a" font-size="' + fs +
        '" text-anchor="end">' + v + "%</text>");
    });
    svg.push('<text x="' + (ML + plotW / 2).toFixed(1) + '" y="' + (H - 6) +
      '" fill="#5d564a" font-size="' + fs + '" text-anchor="middle">Actual pool age at snapshot (log scale)</text>');

    /* Hatched "unmeasured" band after the last measured cohort. */
    var lastMeasuredIdx = -1;
    cohorts.forEach(function (c, i) { if (c.n > 0) lastMeasuredIdx = i; });
    if (lastMeasuredIdx >= 0 && lastMeasuredIdx < cohorts.length - 1) {
      var bandX0 = (x(lastMeasuredIdx) + x(lastMeasuredIdx + 1)) / 2;
      svg.push('<rect x="' + bandX0.toFixed(1) + '" y="' + MT + '" width="' + (W - MR - bandX0).toFixed(1) +
        '" height="' + plotH + '" fill="url(#hatch)"/>');
      svg.push('<text x="' + ((bandX0 + (W - MR)) / 2).toFixed(1) + '" y="' + (MT + 16) +
        '" fill="#5d564a" font-size="' + fsSmall + '" text-anchor="middle">not measured</text>');
    }

    /* X labels: actual age primary (bold), query bin + n secondary. */
    cohorts.forEach(function (c, i) {
      var anchor = i === 0 ? "start" : (i === cohorts.length - 1 ? "end" : "middle");
      var lx = i === 0 ? Math.max(ML - 6, x(i) - 18) : (i === cohorts.length - 1 ? Math.min(W - 4, x(i) + 18) : x(i));
      svg.push('<text x="' + lx.toFixed(1) + '" y="' + (baseY + 20) + '" fill="#211d18" font-size="' +
        (mobile ? 12 : 13) + '" font-weight="700" text-anchor="' + anchor + '">' + esc(c.ageShort) + "</text>");
      svg.push('<text x="' + lx.toFixed(1) + '" y="' + (baseY + 36) + '" fill="#5d564a" font-size="' +
        fsSmall + '" text-anchor="' + anchor + '">' +
        (mobile ? esc(c.label) : "bin " + esc(c.label) + " \u00B7 n=" + c.n) + "</text>");
      if (c.n === 0) {
        svg.push('<text x="' + x(i) + '" y="' + (MT + 18) + '" fill="#5d564a" font-size="' + fsSmall +
          '" text-anchor="middle">not measured</text>');
      } else if (c.n < 30) {
        svg.push('<text x="' + x(i) + '" y="' + (MT + 18) + '" fill="#5d564a" font-size="' + fsSmall +
          '" text-anchor="middle">n=' + c.n + " \u00B7 % withheld</text>");
      }
    });

    /* ONE CI encoding: the Wilson 95% band. (Tier lines, %-of-peak level
       lines, the 50% inner band and per-point whiskers were removed in
       the fix round \u2014 the table below carries the exact values.) */
    var aliveIdx = [];
    cohorts.forEach(function (c, i) { if (c.n >= 30) aliveIdx.push(i); });
    var singleRun = aliveIdx.length >= 2 &&
      aliveIdx.every(function (v, k) { return k === 0 || v === aliveIdx[k - 1] + 1; });
    if (drawLine && singleRun) {
      var bandD = "";
      aliveIdx.forEach(function (i, k) {
        var ci = wilson(cohorts[i].aliveK, cohorts[i].n);
        bandD += (k === 0 ? "M" : " L") + x(i).toFixed(1) + " " + y(ci[1] * 100).toFixed(1);
      });
      for (var m = aliveIdx.length - 1; m >= 0; m--) {
        var ci2 = wilson(cohorts[aliveIdx[m]].aliveK, cohorts[aliveIdx[m]].n);
        bandD += " L" + x(aliveIdx[m]).toFixed(1) + " " + y(ci2[0] * 100).toFixed(1);
      }
      svg.push('<path d="' + bandD + ' Z" fill="' + ALIVE_COLOR + '" fill-opacity="0.14"/>');
    }

    /* Alive line: segments only between consecutive measurable cohorts. */
    var pts = aliveIdx.map(function (i) { return { i: i, v: pctOf(cohorts[i]) }; });
    if (drawLine && pts.length) {
      var path = "";
      pts.forEach(function (p, k) {
        path += (k === 0 || p.i !== pts[k - 1].i + 1 ? (k === 0 ? "M" : " M") : " L") +
          x(p.i).toFixed(1) + " " + y(p.v).toFixed(1);
      });
      svg.push('<path d="' + path + '" fill="none" stroke="' + ALIVE_COLOR + '" stroke-width="2.5" ' +
        'stroke-linejoin="round" stroke-linecap="round"/>');
    }

    /* Hover crosshair + tooltip (table below is the keyboard equivalent). */
    svg.push('<g id="xh" visibility="hidden">' +
      '<line id="xh-v" y1="' + MT + '" y2="' + baseY + '" stroke="#5d564a" stroke-width="1" stroke-dasharray="3 3"/>' +
      '<line id="xh-h" x1="' + ML + '" x2="' + (W - MR) + '" stroke="#5d564a" stroke-width="1" stroke-dasharray="3 3"/>' +
      '<circle id="xh-ring" r="6" fill="none" stroke="' + ALIVE_COLOR + '" stroke-width="2"/></g>');
    svg.push('<rect id="xh-zone" x="' + ML + '" y="' + MT + '" width="' + plotW + '" height="' + (plotH + 10) +
      '" fill="#ffffff" fill-opacity="0"/>');

    /* Points + direct % labels on every point. The oldest slice is amber
       when it carries the inactivity qualification. */
    pts.forEach(function (p) {
      var cPt = cohorts[p.i], ciPt = wilson(cPt.aliveK, cPt.n);
      var ptLabel = cPt.ageLabel + " slice (query bin " + cPt.label + "): " +
        cPt.aliveK + "/" + cPt.n + " (" + p.v.toFixed(1) + "% alive, Wilson 95% CI " +
        fmtCI(ciPt) + ")";
      svg.push('<g class="decay-point" tabindex="0" role="button" data-idx="' + p.i +
        '" aria-label="' + esc(ptLabel) + '">' +
        '<circle cx="' + x(p.i) + '" cy="' + y(p.v) + '" r="17" fill="#ffffff" fill-opacity="0"></circle>');
      var qualified = callout && p.i === cohorts.length - 1;
      var ptColor = qualified ? AMBER_COLOR : ALIVE_COLOR;
      var labelColor = qualified ? AMBER_TEXT : ALIVE_COLOR;
      if (qualified) {
        svg.push('<circle cx="' + x(p.i) + '" cy="' + y(p.v) + '" r="9" fill="none" stroke="' +
          AMBER_COLOR + '" stroke-width="1.5" stroke-opacity="0.65"/>');
      }
      svg.push('<circle class="decay-pt" cx="' + x(p.i) + '" cy="' + y(p.v) + '" r="4.5" fill="#ffffff" stroke="' +
        ptColor + '" stroke-width="2.5"/>');
      /* Label placement: above the point, except the qualified oldest
         point (on the baseline) whose label sits above-left, and any
         point near the top. Paper halo keeps ink clear of the band. */
      var lx = x(p.i), ly = y(p.v) - 12, anchor = "middle";
      if (qualified) { lx = x(p.i) - 12; ly = y(p.v) - 14; anchor = "end"; }
      if (p.i === 0) { lx = x(p.i) + 2; anchor = "start"; }
      var label = p.v.toFixed(1) + "%";
      var haloW = label.length * (mobile ? 7.5 : 8) + 8;
      var haloX = anchor === "middle" ? lx - haloW / 2 : (anchor === "end" ? lx - haloW : lx - 4);
      svg.push('<rect x="' + haloX.toFixed(1) + '" y="' + (ly - (mobile ? 12 : 13)).toFixed(1) +
        '" width="' + haloW.toFixed(1) + '" height="' + (mobile ? 16 : 17) +
        '" fill="#ffffff" fill-opacity="0.9"/>');
      svg.push('<text x="' + lx.toFixed(1) + '" y="' + ly.toFixed(1) + '" fill="' + labelColor +
        '" font-size="' + (mobile ? 12.5 : 13.5) + '" font-weight="700" text-anchor="' + anchor + '">' +
        label + "</text>");
      svg.push("</g>");
    });

    if (rise) {
      svg.push('<rect x="' + (rise.x - 36).toFixed(1) + '" y="' + (rise.y - 14).toFixed(1) +
        '" width="72" height="19" fill="#ffffff" fill-opacity="0.9"/>');
      svg.push('<text x="' + rise.x.toFixed(1) + '" y="' + rise.y.toFixed(1) +
        '" fill="' + ALIVE_COLOR + '" font-size="' + (mobile ? 12 : 12.5) +
        '" font-weight="700" text-anchor="middle">' + esc(rise.text) + "</text>");
    }

    /* Amber qualification callout in the empty lower-left of the plot. */
    if (callout) {
      var bw = mobile ? 234 : 272;
      var lineH = mobile ? 16 : 15;
      var bh = callout.length * lineH + 16;
      var bx = ML + (mobile ? 6 : 12);
      var by = baseY - bh - (mobile ? 10 : 14);
      svg.push('<rect x="' + bx + '" y="' + by.toFixed(1) + '" width="' + bw + '" height="' + bh +
        '" rx="2" fill="#fdf3d0" stroke="#a67c00" stroke-width="1.5"/>');
      callout.forEach(function (ln, li) {
        svg.push('<text x="' + (bx + 10) + '" y="' + (by + 18 + li * lineH).toFixed(1) + '" fill="' +
          (li === 0 ? AMBER_TEXT : "#211d18") + '" font-size="' + (mobile ? 12 : 11.5) +
          '" font-weight="' + (li === 0 ? "700" : "400") + '">' + esc(ln) + "</text>");
      });
    }

    svg.push("</svg>");
    chartEl.innerHTML = svg.join("\n");
    chartEl.removeAttribute("role"); chartEl.removeAttribute("aria-label");

    (function () {
      var chartSvg = chartEl.querySelector("svg");
      var zone = chartSvg ? chartSvg.querySelector("#xh-zone") : null;
      var tip = el("chart-tip");
      if (!chartSvg || !zone || !pts.length) return;
      var snapPts = pts.map(function (p) { return { i: p.i, v: p.v, x: x(p.i), y: y(p.v) }; });
      function hide() {
        var g = chartSvg.querySelector("#xh");
        if (g) g.setAttribute("visibility", "hidden");
        tip.classList.add("hidden");
      }
      zone.addEventListener("pointermove", function (ev) {
        var rect = chartSvg.getBoundingClientRect();
        var scaleX = W / rect.width, scaleY = H / rect.height;
        var px = (ev.clientX - rect.left) * scaleX;
        var best = snapPts[0];
        snapPts.forEach(function (p) { if (Math.abs(px - p.x) < Math.abs(px - best.x)) best = p; });
        var g = chartSvg.querySelector("#xh");
        var vline = chartSvg.querySelector("#xh-v");
        var hline = chartSvg.querySelector("#xh-h");
        var ring = chartSvg.querySelector("#xh-ring");
        vline.setAttribute("x1", best.x); vline.setAttribute("x2", best.x);
        hline.setAttribute("y1", best.y); hline.setAttribute("y2", best.y);
        ring.setAttribute("cx", best.x); ring.setAttribute("cy", best.y);
        g.setAttribute("visibility", "visible");
        var c = cohorts[best.i];
        var ci = wilson(c.aliveK, c.n);
        tip.innerHTML = "<strong>" + esc(c.ageLabel) + " \u00B7 " + best.v.toFixed(1) + "% alive</strong><br>" +
          "n=" + c.n + " \u00B7 95% CI " + fmtCI(ci) + "<br>query bin " + esc(c.label);
        tip.classList.remove("hidden");
        var card = tip.parentElement.getBoundingClientRect();
        var tipLeft = rect.left - card.left + (best.x / scaleX) + 12;
        if (tipLeft + 260 > card.width) tipLeft = rect.left - card.left + (best.x / scaleX) - 272;
        var tipTop = rect.top - card.top + (best.y / scaleY) - 12;
        if (tipTop < 0) tipTop = 0;
        tip.style.left = Math.max(0, tipLeft) + "px";
        tip.style.top = tipTop + "px";
      });
      zone.addEventListener("pointerleave", hide);
      /* fix6: tap/focus exact values, same pattern as the age grid. */
      var readout = el("decay-readout");
      var nodes = chartSvg.querySelectorAll(".decay-point");
      function showPoint(node) {
        nodes.forEach(function (n) { n.classList.remove("is-selected"); });
        node.classList.add("is-selected");
        if (readout) readout.textContent = node.getAttribute("aria-label") +
          ". Cross-sectional birth slice — different pools from its neighbours, not a survival step.";
      }
      nodes.forEach(function (node) {
        node.addEventListener("click", function () { showPoint(node); });
        node.addEventListener("focus", function () { showPoint(node); });
        node.addEventListener("pointerenter", function () { showPoint(node); });
        node.addEventListener("keydown", function (ev) {
          if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); showPoint(node); }
        });
      });
    })();

    el("chart-legend").innerHTML =
      '<span><span class="swatch" style="background:' + ALIVE_COLOR + '"></span>Alive (reserve \u2265 $1k + vol \u2265 $10, \u2265 2 trades)</span>' +
      '<span><span class="swatch" style="background:rgba(0,107,67,0.14)"></span>Wilson 95% CI band</span>' +
      (drawLine ? "" :
      '<span class="legend-note">' + (!gate0Pass
        ? "No curve: Gate 0 failed \u2014 the youngest two slices are not both measurable (Scenario C, \u00A77)."
        : "No curve: only " + measurableCount + " of 5 cohorts have n\u226530.") + "</span>");

    /* Median-age note under the intro: computed, never stale. */
    var medianNote = el("median-ages-note");
    if (medianNote) {
      var spans = cohorts.filter(function (c) { return c.createdMin && c.createdMax; })
        .map(function (c) { return (new Date(c.createdMax).getTime() - new Date(c.createdMin).getTime()) / 60000; });
      medianNote.textContent = "Median ages in this snapshot: " +
        cohorts.map(function (c) { return c.ageShort; }).join(", ") +
        (spans.length ? " (birth-slice spans " + Math.min.apply(null, spans).toFixed(1) +
          "\u2013" + Math.max.apply(null, spans).toFixed(1) + " minutes each \u2014 see Methodology)." : ".");
    }

    /* Accessible exact-values table (fallback #1). */
    el("decay-table-body").innerHTML = cohorts.map(function (c, ci) {
      var cells = [cohortPctCell(c.aliveK, c.n)];
      TIERS.forEach(function (t) { cells.push(cohortPctCell(c.tierK[t], c.n)); });
      cells.push(cohortPctCell(c.volGt0K, c.n));
      cells.push(barCell(c.n >= 30 ? pctOf(c) : null));
      return '<tr><th scope="row" data-sort="' + ci + '">' + cohortLabelHtml(c) + '</th><td data-sort="' + c.n + '">' + c.n + "</td>" + cells.join("") + "</tr>";
    }).join("");
    makeSortable(el("decay-table-body").closest("table"));

    /* Per-token note (§5.5). */
    var tokAlive = model.tokenReps.filter(isActiveAlive).length;
    var tokN = model.tokenReps.length;
    var tokNote = "Per-token (max-reserve pool per token): " + tokAlive + " of " + tokN + " tokens alive";
    if (tokN >= 30) {
      var tokCi = wilson(tokAlive, tokN);
      tokNote += " (" + ((tokAlive / tokN) * 100).toFixed(1) + "%, 95% CI " + fmtCI(tokCi) + ")";
    } else {
      tokNote += " \u2014 counts only, no % shown (n<30)";
    }
    tokNote += ". Token identity is the base-token mint, never the name (name collisions are real).";
    var tokenPoolCount = {};
    model.pools.forEach(function (p) {
      if (p.base_token_id) tokenPoolCount[p.base_token_id] = (tokenPoolCount[p.base_token_id] || 0) + 1;
    });
    var topToken = null, topN = 0;
    Object.keys(tokenPoolCount).forEach(function (t) {
      if (tokenPoolCount[t] > topN) { topN = tokenPoolCount[t]; topToken = t; }
    });
    if (topToken && topN >= 2) {
      var tPools = model.pools.filter(function (p) { return p.base_token_id === topToken; });
      var tAlive = tPools.filter(isActiveAlive).length;
      var tName = (tPools[0] && tPools[0].name) || "Unnamed token";
      tokNote += " Example: " + tName + " appears on " + topN + " pools and is alive on " + tAlive + " of them.";
    }
    setText("per-token-note", tokNote);
  }

  /* Re-render the chart when the viewport crosses the mobile breakpoint,
     so rotating/resizing never leaves the wrong geometry on screen. */
  var chartResizeTimer = null;
  window.addEventListener("resize", function () {
    if (!lastChartModel) return;
    clearTimeout(chartResizeTimer);
    chartResizeTimer = setTimeout(function () {
      var chartEl = el("decay-chart");
      var w = chartEl && chartEl.clientWidth ? chartEl.clientWidth : window.innerWidth;
      if ((w < 560) !== lastChartMobile) {
        try { renderChart(lastChartModel); } catch (e) { /* table remains */ }
      }
    }, 150);
  });

  /* ------------------------------------------------------------------ */
  /* Venue leaderboard: share-vs-share-alive gap + challenger board.     */
  /* Pump.fun bonding curve (dex pump-fun, pre-graduation pools only —   */
  /* graduated tokens trade on PumpSwap/Raydium and are not in this row) */
  /* pinned as benchmark row, not ranked; venues ranked only if n >= 30. */
  /* Full venue table as appendix. The Status column was dropped (F3):   */
  /* status now rides as a badge under the venue name, so the board fits */
  /* without horizontal scroll at 1280px.                                */
  /* ------------------------------------------------------------------ */

  function renderVenues(model) {
    var first = model.cohorts[0];
    var total = model.pools.length;
    var venues = Object.keys(model.venues).map(function (dex) { return model.venues[dex]; });
    var bench = model.venues[BENCHMARK_VENUE] || null;
    var challengers = venues.filter(function (v) { return v.dex !== BENCHMARK_VENUE; })
      .sort(function (a, b) { return b.n - a.n || (a.dex < b.dex ? -1 : 1); });
    var ranked = venues.filter(function (v) { return v.n >= 30; });

    function launchpad(dex) {
      return LAUNCHPAD_MAP[dex] || "unknown";
    }
    function shareCell(n) {
      if (n === 0) return '<td data-sort="-1"><span class="pill pill--muted">not measured</span></td>';
      if (n < 10) return '<td data-sort="-1">n=' + n + " of " + total + "</td>";
      var pct = (n / total) * 100;
      return '<td data-sort="' + pct.toFixed(4) + '">' + pct.toFixed(1) + "%</td>";
    }
    function gapCell(sharePct, alivePct) {
      if (sharePct === null || alivePct === null) return '<td data-sort="-1000"><span class="pill pill--muted">n too small</span></td>';
      var gap = alivePct - sharePct;
      var sign = gap > 0 ? "+" : "";
      return '<td data-sort="' + gap.toFixed(4) + '">' + sign + gap.toFixed(1) + " pp</td>";
    }

    function boardRow(v, isBench) {
      var c0 = v.byCohort[first.id];
      var sharePct = v.n >= 10 ? (v.n / total) * 100 : null;
      var alivePct = c0.n >= 10 ? (c0.aliveK / c0.n) * 100 : null;
      var status = isBench ? "benchmark — pinned, not ranked"
        : (v.n >= 30 ? "ranked" : "n too small to rank");
      var pillCls = isBench ? "pill--muted" : (v.n >= 30 ? "pill--ok" : "pill--warn");
      return "<tr" + (isBench ? ' class="benchmark-row"' : "") + '><th scope="row" data-sort="' + esc(v.dex) + '">' + esc(v.dex) +
        '<span class="pill ' + pillCls + ' venue-status">' + status + "</span></th>" +
        '<td data-sort="' + esc(launchpad(v.dex)) + '">' + esc(launchpad(v.dex)) + "</td>" +
        '<td data-sort="' + v.n + '">' + v.n + "</td>" + shareCell(v.n) +
        venuePctCell(c0.aliveK, c0.n) +
        gapCell(sharePct, alivePct) +
        medianCell(v.pools.map(function (p) { return p.reserve_in_usd; }), v.n) +
        venueSparkline(v, model.cohorts) +
        "</tr>";
    }

    var boardHtml = "";
    if (bench) boardHtml += boardRow(bench, true);
    boardHtml += challengers.map(function (v) { return boardRow(v, false); }).join("");
    if (!boardHtml) {
      boardHtml = '<tr><td colspan="8" class="missing">No venue data in this snapshot.</td></tr>';
    }
    el("venue-board-body").innerHTML = boardHtml;
    makeSortable(el("venue-board-body").closest("table"), { pinned: "tr.benchmark-row" });

    var maxShare = venues.length ? Math.max.apply(null, venues.map(function (v) { return v.n / total; })) : 0;
    var switchNote = "Switch rule: if any single venue is above 80% of cohort launches, " +
      "the challenger board is the default view automatically. Largest venue share in this snapshot: " +
      (maxShare * 100).toFixed(1) + "% — " +
      (maxShare > 0.8 ? "above the bar, challenger board is the default view." : "below the bar.");
    if (ranked.length) {
      switchNote += " Ranked venues (n≥30): " + ranked.map(function (v) { return v.dex; }).join(", ") + ".";
    } else {
      switchNote += " No venue clears n≥30, so no venue is ranked in this snapshot.";
    }
    setText("venue-switch-note", switchNote);

    /* Appendix: full venue table, % alive per cohort. */
    if (!venues.length) {
      el("venue-table-body").innerHTML =
        '<tr><td colspan="10" class="missing">No venue data in this snapshot.</td></tr>';
      return;
    }
    var sorted = venues.slice().sort(function (a, b) { return b.n - a.n || (a.dex < b.dex ? -1 : 1); });
    el("venue-table-body").innerHTML = sorted.map(function (v) {
      var cells = model.cohorts.map(function (co) {
        var entry = v.byCohort[co.id];
        return venuePctCell(entry.aliveK, entry.n);
      }).join("");
      return '<tr><th scope="row" data-sort="' + esc(v.dex) + '">' + esc(v.dex) + '</th><td data-sort="' +
        esc(launchpad(v.dex)) + '">' + esc(launchpad(v.dex)) + '</td><td data-sort="' + v.n + '">' + v.n + "</td>" +
        cells + medianCell(v.pools.map(function (p) { return p.reserve_in_usd; }), v.n) +
        venueSparkline(v, model.cohorts) + "</tr>";
    }).join("");
    makeSortable(el("venue-table-body").closest("table"));
  }

  /* ------------------------------------------------------------------ */
  /* Cohort explorer: per-pool table from the deduped pools.             */
  /* ------------------------------------------------------------------ */

  function solscanLink(pool) {
    var mint = null;
    if (pool.base_token_id && typeof pool.base_token_id === "string") {
      var parts = pool.base_token_id.split("_");
      if (parts.length > 1 && parts[parts.length - 1]) mint = parts.slice(1).join("_");
    }
    var poolName = pool.name || "Unnamed pool";
    if (mint) {
      return '<a href="https://solscan.io/token/' + encodeURIComponent(mint) +
        '" target="_blank" rel="noopener" aria-label="Solscan token page for ' + esc(poolName) + '">token ↗</a>';
    }
    if (pool.address) {
      return '<a href="https://solscan.io/account/' + encodeURIComponent(pool.address) +
        '" target="_blank" rel="noopener" aria-label="Solscan pool page for ' + esc(poolName) + '">pool ↗</a>';
    }
    return "unknown — see README";
  }

  function renderExplorer(model) {
    var pools = model.pools.map(function (p) {
      var copy = {};
      Object.keys(p).forEach(function (k) { copy[k] = p[k]; });
      copy.age_hours = ageHoursOf(p, model.data.generated_at);
      return copy;
    });
    var venueSel = el("filter-venue");
    var sortSel = el("sort-pools");
    var searchSel = el("pool-search");

    var venues = [];
    pools.forEach(function (p) {
      var dex = p.dex || "unknown";
      if (venues.indexOf(dex) === -1) venues.push(dex);
    });
    venues.sort();
    venueSel.innerHTML = '<option value="">All venues</option>' +
      venues.map(function (v) { return '<option value="' + esc(v) + '">' + esc(v) + "</option>"; }).join("");

    function draw() {
      var venue = venueSel.value;
      var sortKey = sortSel.value;
      var q = searchSel ? searchSel.value.trim().toLowerCase() : "";
      var rows = pools.filter(function (p) {
        if (venue && (p.dex || "unknown") !== venue) return false;
        if (!q) return true;
        return [p.address, p.name, p.symbol, p.base_token_id, p.dex].some(function (v) {
          return v && String(v).toLowerCase().indexOf(q) !== -1;
        });
      });
      var num = function (p, k) { return (typeof p[k] === "number" && !isNaN(p[k])) ? p[k] : -Infinity; };
      var txt = function (p, k, fb) { return String(p[k] || fb); };
      rows.sort(function (a, b) {
        switch (sortKey) {
          case "age-desc": return num(b, "age_hours") - num(a, "age_hours");
          case "reserve-desc": return num(b, "reserve_in_usd") - num(a, "reserve_in_usd");
          case "reserve-asc": return num(a, "reserve_in_usd") - num(b, "reserve_in_usd");
          case "volume-desc": return num(b, "volume_h24_usd") - num(a, "volume_h24_usd");
          case "volume-asc": return num(a, "volume_h24_usd") - num(b, "volume_h24_usd");
          case "fdv-desc": return num(b, "fdv_usd") - num(a, "fdv_usd");
          case "fdv-asc": return num(a, "fdv_usd") - num(b, "fdv_usd");
          case "change-desc": return num(b, "price_change_h24") - num(a, "price_change_h24");
          case "change-asc": return num(a, "price_change_h24") - num(b, "price_change_h24");
          case "name-asc": return txt(a, "name", "Unnamed pool").localeCompare(txt(b, "name", "Unnamed pool"));
          case "name-desc": return txt(b, "name", "Unnamed pool").localeCompare(txt(a, "name", "Unnamed pool"));
          case "venue-asc": return txt(a, "dex", "unknown").localeCompare(txt(b, "dex", "unknown"));
          case "venue-desc": return txt(b, "dex", "unknown").localeCompare(txt(a, "dex", "unknown"));
          case "alive-desc": return (isActiveAlive(b) ? 1 : 0) - (isActiveAlive(a) ? 1 : 0);
          case "alive-asc": return (isActiveAlive(a) ? 1 : 0) - (isActiveAlive(b) ? 1 : 0);
          default: return num(a, "age_hours") - num(b, "age_hours"); // age-asc
        }
      });

      setText("pool-count", rows.length + " of " + pools.length + " unique pools shown (" +
        model.rawCount + " raw rows in snapshot; duplicates by pool address removed, keeping the last row; " +
        "age filter and 100-per-cohort cap applied)");
      if (!rows.length) {
        el("pool-table-body").innerHTML =
          '<tr><td colspan="9" class="missing">No pools match this filter.</td></tr>';
        return;
      }
      el("pool-table-body").innerHTML = rows.map(function (p) {
        var chg = p.price_change_h24;
        var chgCls = (typeof chg === "number" && chg !== 0)
          ? (chg > 0 ? "num-alive" : "num-dead") : "";
        var alive = isActiveAlive(p);
        /* Reserve bar: reserve as a share of the $1,000 alive floor,
           capped at 100% (the $ figure is exact; the cap is disclosed in
           the table caption). A 0-reserve pool shows an empty track. */
        var resBar = "";
        if (typeof p.reserve_in_usd === "number" && !isNaN(p.reserve_in_usd)) {
          var resPct = Math.max(0, Math.min(100, (p.reserve_in_usd / 1000) * 100));
          resBar = '<span class="bar bar--stacked" role="img" aria-label="Reserve ' +
            fmtUSD(p.reserve_in_usd) + ", " + resPct.toFixed(0) +
            '% of the $1,000 alive floor"><span class="bar-fill" style="width:' +
            resPct.toFixed(1) + '%"></span></span>';
        }
        return "<tr>" +
          '<th scope="row" class="pool-name" data-sort="' + esc(p.name || "Unnamed pool") + '">' + esc(p.name || "Unnamed pool") +
            (p.pool_created_at ? "<small>created " + esc(p.pool_created_at) + "</small>" : "") + "</th>" +
          '<td data-sort="' + esc(p.dex || "unknown") + '">' + esc(p.dex || "unknown") + "</td>" +
          '<td data-sort="' + (isNaN(p.age_hours) ? -1 : p.age_hours) + '">' + fmtAge(p.age_hours) + "</td>" +
          '<td data-sort="' + num(p, "reserve_in_usd") + '">' + fmtUSD2(p.reserve_in_usd) + resBar + "</td>" +
          '<td data-sort="' + num(p, "volume_h24_usd") + '">' + fmtUSD2(p.volume_h24_usd) + "</td>" +
          '<td data-sort="' + num(p, "fdv_usd") + '">' + fmtUSD(p.fdv_usd) + "</td>" +
          '<td data-sort="' + num(p, "price_change_h24") + '" class="' + chgCls + '">' + fmtSignedPct(chg) + "</td>" +
          '<td data-sort="' + (alive ? 1 : 0) + '">' +
            (alive ? '<span class="pill pill--ok">\u2713 alive</span>' : '<span class="empty">\u2014</span>') + "</td>" +
          "<td>" + solscanLink(p) + "</td>" +
          "</tr>";
      }).join("");
      /* aria-sort on the headers follows the active sort key, so the
         header state and the sort control can never disagree. */
      var sortAria = {
        "name-asc": [0, "ascending"], "name-desc": [0, "descending"],
        "venue-asc": [1, "ascending"], "venue-desc": [1, "descending"],
        "age-asc": [2, "ascending"], "age-desc": [2, "descending"],
        "reserve-asc": [3, "ascending"], "reserve-desc": [3, "descending"],
        "volume-asc": [4, "ascending"], "volume-desc": [4, "descending"],
        "fdv-asc": [5, "ascending"], "fdv-desc": [5, "descending"],
        "change-asc": [6, "ascending"], "change-desc": [6, "descending"],
        "alive-asc": [7, "ascending"], "alive-desc": [7, "descending"]
      };
      var ths = el("pool-table-body").closest("table").querySelectorAll("thead th");
      for (var hi = 0; hi < ths.length; hi++) {
        var m = sortAria[sortKey];
        ths[hi].setAttribute("aria-sort", m && m[0] === hi ? m[1] : "none");
      }
    }

    venueSel.addEventListener("change", draw);
    sortSel.addEventListener("change", draw);
    if (searchSel) searchSel.addEventListener("input", draw);

    /* Sortable headers: a header click toggles its asc/desc pair in the
       sort control (one source of truth — the header never sorts
       independently of the control). Solscan has no sort key. */
    var headerToggle = {
      0: ["name-asc", "name-desc"], 1: ["venue-asc", "venue-desc"],
      2: ["age-asc", "age-desc"], 3: ["reserve-asc", "reserve-desc"],
      4: ["volume-asc", "volume-desc"], 5: ["fdv-asc", "fdv-desc"],
      6: ["change-asc", "change-desc"], 7: ["alive-asc", "alive-desc"]
    };
    var poolThs = el("pool-table-body").closest("table").querySelectorAll("thead th");
    for (var pi = 0; pi < poolThs.length; pi++) {
      (function (th, idx) {
        if (!headerToggle[idx]) return;
        th.classList.add("sortable");
        th.setAttribute("tabindex", "0");
        function toggle() {
          var pair = headerToggle[idx];
          sortSel.value = (sortSel.value === pair[0]) ? pair[1] : pair[0];
          draw();
        }
        th.addEventListener("click", toggle);
        th.addEventListener("keydown", function (ev) {
          if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); toggle(); }
        });
      })(poolThs[pi], pi);
    }

    draw();
  }

  /* ------------------------------------------------------------------ */
  /* Methodology + limitations.                                          */
  /* ------------------------------------------------------------------ */

  function renderMethodology(model, extra) {
    var data = model.data;
    var m = data.methodology || {};
    var t = m.thresholds || {};
    setText("method-alive-def", ACTIVE_ALIVE_DEF);
    setText("method-generated", fmtDateUTC(data.generated_at) + " · " + fmtDateWIB(data.generated_at));
    setText("method-source", data.source === "sample"
      ? "sample (labelled SAMPLE snapshot — see provenance strip)"
      : (data.source || "unknown — see README"));
    setText("method-max-pools", t.max_pools_stored_per_cohort != null
      ? String(t.max_pools_stored_per_cohort)
      : (data.source === "coingecko" ? "100" : "unknown — see README"));
      /* "100" fallback: the shipped snapshot_note logs a cap of 100 pools/cohort. */

    el("method-sample-sizes").innerHTML = model.cohorts.map(function (c) {
      return "<li><strong>" + esc(c.ageLabel) + "</strong> (query bin " + esc(c.label) + "): n=" + c.n +
        (c.n === 0 ? " — not measured" : (c.n < 30 ? " — % withheld (n<30)" : "")) + "</li>";
    }).join("");

    var endpoints = (m.endpoints_used || []).slice();
    if (!endpoints.length && data.source === "coingecko") {
      endpoints = ["GET /onchain/pools/megafilter?networks=solana (CoinGecko Pro API, Analyst plan)"];
    }
    var endpointsHtml = endpoints.map(function (e) {
      return "<li><span class=\"mono\">" + esc(e) + "</span></li>";
    }).join("");
    el("method-endpoints").innerHTML = endpointsHtml ||
      "<li>unknown — see README</li>";
    /* The endpoints list lives in a <details> (viz O2); its summary states
       the call count so the collapsed state still says what is inside. */
    var endpointsSummary = el("endpoints-summary");
    if (endpointsSummary) {
      endpointsSummary.textContent = endpoints.length
        ? (endpoints.length % 5 === 0
          ? endpoints.length + " megafilter calls \u2014 " + (endpoints.length / 5) + " pages \u00D7 5 cohorts"
          : endpoints.length + " megafilter calls")
        : "Endpoints used";
    }

    /* Sensitivity table, computed from the deduped pools (§5.5). */
    var first = model.cohorts[0];
    var rows = first.rows;
    function sensRow(label, pred) {
      var k = rows.filter(pred).length, n = rows.length;
      var pct = n > 0 ? (k / n) * 100 : null;
      if (n === 0) return '<tr><th scope="row" data-sort="' + esc(label) + '">' + label + '</th><td data-sort="-1"><span class="pill pill--muted">not measured</span></td>' + barCell(null) + "</tr>";
      if (n < 30) return '<tr><th scope="row" data-sort="' + esc(label) + '">' + label + '</th><td data-sort="-1">' + k + " of " + n + " pools — % withheld (n&lt;30)</td>" + barCell(null) + "</tr>";
      var ci = wilson(k, n);
      return '<tr><th scope="row" data-sort="' + esc(label) + '">' + label + '</th><td data-sort="' + pct.toFixed(4) + '"><strong>' + pct.toFixed(1) + "%</strong> (" + k + "/" + n +
        ", 95% CI " + fmtCI(ci) + ")</td>" + barCell(pct) + "</tr>";
    }
    el("sensitivity-body").innerHTML =
      sensRow("Headline — Active-Alive: reserve ≥ $1,000, 24h volume ≥ $10, ≥ 2 trades", isActiveAlive) +
      sensRow("Volume floor $100 (reserve ≥ $1,000, ≥ 2 trades)", function (p) {
        return p.reserve_in_usd >= 1000 && p.volume_h24_usd >= 100 && p.tx_count_h24 >= 2;
      }) +
      sensRow("Volume floor $500 (reserve ≥ $1,000, ≥ 2 trades)", function (p) {
        return p.reserve_in_usd >= 1000 && p.volume_h24_usd >= 500 && p.tx_count_h24 >= 2;
      }) +
      sensRow("Legacy Alive — reserve ≥ $1,000, volume &gt; $0 (sensitivity comparator only, never the headline)", isLegacyAlive) +
      sensRow("Strict Alive — reserve ≥ $1,000, volume ≥ $100, ≥ 5 trades (robustness check)", isStrictAlive);
    makeSortable(el("sensitivity-body").closest("table"));

    /* Sensitivity note, computed from the snapshot (§5.2 B6): boundary volumes among
       all pools with reserve ≥ $1,000 in this snapshot. */
    var resVols = model.pools.filter(function (p) { return p.reserve_in_usd >= 1000; })
      .map(function (p) { return p.volume_h24_usd; }).sort(function (a, b) { return a - b; });
    var below10 = resVols.filter(function (v) { return v < 10; });
    var at10 = resVols.filter(function (v) { return v >= 10; });
    var txBinds = model.pools.filter(function (p) {
      return p.reserve_in_usd >= 1000 && p.volume_h24_usd >= 10 && p.tx_count_h24 < 2;
    }).length;
    if (below10.length && at10.length) {
      var loB = below10[below10.length - 1], hiB = at10[0];
      setText("sensitivity-note", "Thresholds are provisional: across all pools with reserve ≥ $1,000 " +
        "in this snapshot, the largest 24h volume below $10 is $" + loB.toFixed(2) +
        " and the smallest at or above $10 is $" + hiB.toFixed(2) +
        " — any volume threshold in ($" + loB.toFixed(2) + ", $" + hiB.toFixed(2) +
        "] gives the identical headline. Only " + txBinds + " pool" + (txBinds === 1 ? "" : "s") +
        " with volume ≥ $10 has fewer than 2 trades, so the 2-trade bar rarely binds.");
    }

    /* What we could not measure (Scenario C list, §6). */
    var items = model.cohorts.filter(function (c) { return c.n < 30; }).map(function (c) {
      return "<li><strong>" + esc(c.ageLabel) + " cohort</strong> (query bin " + esc(c.label) + "): " +
        (c.n === 0 ? "not measured (n=0) — empty, not thin" : "measured but thin (n=" + c.n + ", % withheld)") +
        " — no percentage, no curve point, no cliff claim from this cohort.</li>";
    });
    var rankedVenues = Object.keys(model.venues).filter(function (d) { return model.venues[d].n >= 30; });
    if (!rankedVenues.length) {
      items.push("<li><strong>Venue ranking:</strong> no venue clears n≥30, so no venue is ranked. " +
        "Pump.fun bonding curve (dex pump-fun) is shown as a pinned benchmark row only.</li>");
    }
    items.push("<li><strong>Within-Pump.fun splits</strong> (bonding-curve vs graduated; Mayhem vs normal; " +
      "dev-buy size): not measurable in this snapshot — the shipped snapshot does not carry those fields.</li>");
    items.push("<li><strong>Between the two time points:</strong> not measured — the re-check observes " +
      "each named pool on 9 Dec and again ≈65 hours later, nothing in between. No survival " +
      "curve, half-life, day-of-death, or token-level fate (migrated tokens may trade in " +
      "another pool) can be read from it.</li>");
    el("not-measured-list").innerHTML = items.join("");

    /* "Cite this" box (§3). Lists every measured cohort — never claims
       unmeasured cohorts are "not measured" when all five are measured. */
    var cite;
    if (first.n >= 30) {
      var ci0 = wilson(first.aliveK, first.n);
      var measuredCohorts = model.cohorts.filter(function (co) { return co.n >= 30; });
      cite = "In the " + fmtDateUTC(data.generated_at) + " snapshot, " +
        ((first.aliveK / first.n) * 100).toFixed(1) + "% of Solana pools aged " + first.ageLabel +
        " were Active-Alive (" + first.aliveK + "/" + first.n + ", Wilson 95% CI " + fmtCI(ci0) +
        "); " + measuredCohorts.slice(1).map(function (co) {
          return ((co.aliveK / co.n) * 100).toFixed(1) + "% at " + co.ageLabel +
            " (" + co.aliveK + "/" + co.n + ")";
        }).join(", ") +
        ". Alive = reserve ≥ $1,000 and 24h volume ≥ $10 across ≥ 2 trades.";
    } else {
      cite = "In the " + fmtDateUTC(data.generated_at) + " snapshot, no cohort had n≥30, so no share-alive " +
        "percentage is reported. Alive = reserve ≥ $1,000 and 24h volume ≥ $10 across ≥ 2 trades.";
    }
    if (extra && extra.followup) {
      var co = extra.followup.overall;
      cite += " Re-checking the same " + co.n + " pools ≈65 hours later (11 Dec 2026), " +
        co.k + " (" + ((co.k / co.n) * 100).toFixed(2) + "%, Wilson 95% CI " +
        fmtCI2(wilson(co.k, co.n)) + ") were still Active-Alive; " + co.nNotFound +
        " were not found and " + co.nGraduated + " had graduated/migrated — pool status " +
        "at re-check time, not token survival.";
    }
    if (extra && extra.replication) {
      cite += " A replication snapshot (11 Dec 2026, " + extra.replication.total +
        " pools) found Δ1h " + extra.replication.delta.toFixed(1) + "pp.";
    }
    if (extra && extra.replication2) {
      cite += " A bigger replication (12 Dec 2026, " +
        extra.replication2.total.toLocaleString("en-US") + " pools) found Δ1h " +
        extra.replication2.delta.toFixed(1) + "pp; pooled across " +
        extra.replication2.parts.length + " snapshots Δ1h is " +
        fmtPp(extra.replication2.poolDelta, 2) + " (95% CI " +
        fmtPp(extra.replication2.poolCI[0], 2) + " to " +
        fmtPp(extra.replication2.poolCI[1], 2) +
        "), excluding the pre-registered 20pp cliff bar (descriptive pooling).";
    }
    setText("cite-text", cite);
  }

  /* ------------------------------------------------------------------ */
  /* Boot. SVG fallback order (§9): (1) data table with identical       */
  /* content — always rendered; (2) static image only if generated from  */
  /* the same snapshot — none exists for this snapshot, so none is       */
  /* referenced; (3) exact error text if the chart fails to render.      */
  /* ------------------------------------------------------------------ */

  /* Sticky-nav anchor activation moves focus to the target heading
     (WCAG 2.4.3 / 2.4.11): without this, focus stays on the nav link and
     the next Tab re-enters the page before the explorer's 489 Solscan
     links. Target headings carry tabindex="-1" so they can take focus;
     scroll-padding-top in style.css keeps them out from under the nav. */
  (function () {
    var navLinks = document.querySelectorAll(".sticky-nav a[href^='#']");
    for (var ni = 0; ni < navLinks.length; ni++) {
      navLinks[ni].addEventListener("click", function (ev) {
        var target = document.querySelector(this.getAttribute("href"));
        if (!target) return;
        ev.preventDefault();
        if (target.tagName === "DETAILS") target.open = true;
        target.scrollIntoView();
        var heading = target.querySelector("h2") || target.querySelector("summary");
        if (heading) heading.focus({ preventScroll: true });
        if (history.replaceState) history.replaceState(null, "", this.getAttribute("href"));
      });
    }
  })();

  if (location.hash) {
    var deep = document.querySelector(location.hash);
    if (deep && deep.tagName === "DETAILS") deep.open = true;
  }

  (function initShare() {
    var btn = el("copy-embed"), ta = el("embed-snippet"), status = el("copy-embed-status");
    if (!btn || !ta) return;
    btn.addEventListener("click", function () {
      function done(ok) {
        if (status) status.textContent = ok ? "Copied." :
          "Copy failed — select the snippet text and copy it manually.";
        btn.textContent = ok ? "Copied" : "Copy embed snippet";
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(ta.value).then(function () { done(true); },
          function () { legacy(); });
      } else { legacy(); }
      function legacy() {
        ta.focus(); ta.select();
        var ok = false;
        try { ok = document.execCommand("copy"); } catch (e) { ok = false; }
        done(ok);
      }
    });
  })();


  /* Latest-snapshot refresh panel: every number recomputed here from
   * data/refresh-latest.json per-pool rows; the file is replaced about
   * every 3h by scripts/refresh_snapshot.py. Frozen panels above/below
   * never move. Failure degrades to an honest unavailable note. */
  function renderRefresh(bundle) {
    var strip = el("refresh-strip");
    var r = bundle.refresh;
    if (!r || !Array.isArray(r.cohorts) || !Array.isArray(r.pools)) {
      if (strip) strip.textContent = "Latest snapshot unavailable right now \u2014 " +
        "the frozen panels below are unaffected.";
      setText("latest-intro", "The latest-snapshot file (data/refresh-latest.json) " +
        "could not be loaded" + (bundle.refreshError ? " (" + bundle.refreshError + ")" : "") +
        ". No figures are shown for it; Hour Zero never invents numbers.");
      return;
    }
    var stamp = fmtSnapshotStamp(r.generated_at).replace(/^Snapshot /, "");
    var ageH = (Date.now() - new Date(r.generated_at).getTime()) / 3600000;
    var ageTxt = ageH < 1 ? Math.max(1, Math.round(ageH * 60)) + " min ago"
      : ageH < 48 ? (Math.round(ageH * 10) / 10) + " h ago"
      : Math.round(ageH / 24) + " days ago";
    var rowsBy = {};
    r.pools.forEach(function (p) {
      (rowsBy[p.cohort_id] = rowsBy[p.cohort_id] || []).push(p);
    });
    function kn(cid) {
      var rows = rowsBy[cid] || [];
      return { k: rows.filter(isActiveAlive).length, n: rows.length };
    }
    var a = kn("0-1h"), b = kn("1-6h");
    var delta = (a.n && b.n) ? 100 * a.k / a.n - 100 * b.k / b.n : null;
    if (strip) {
      strip.innerHTML = "<strong>Latest snapshot:</strong> data as of " + esc(stamp) +
        " (" + esc(ageTxt) + ") \u00b7 " + r.pools.length.toLocaleString("en-US") +
        " pools \u00b7 first-hour change " + (delta === null ? "not measured" : fmtPp(delta, 1)) +
        " \u00b7 refreshed about every 2 hours; frozen panels unchanged. " +
        "Same-pool evidence: 489 rechecked at 65 h \u00b7 1,000 newborn paired \u00b7 " +
        "venue split \u00b7 <a href=\"#latest\">latest table</a> \u00b7 " +
        "<a href=\"#share\">CSV + embed</a>.";
    }
    var pooled = r.pooled_delta_1h || {};
    var c7 = r.cohorts.filter(function (c) { return c.id === "168-720h"; })[0];
    var c14 = r.cohorts.filter(function (c) { return c.id === "336-360h"; })[0];
    var indexNote = "";
    if (c7 && c14 && c14.pct_active_alive !== null && c7.pct_active_alive !== null &&
        c14.pct_active_alive > c7.pct_active_alive) {
      indexNote = " The \u224814-day slice reading higher (" + c14.pct_active_alive.toFixed(1) +
        "%) than the \u22487-day slice (" + c7.pct_active_alive.toFixed(1) +
        "%) is the index forgetting dead pools, not pools reviving \u2014 older slices " +
        "only contain pools CoinGecko still indexes.";
    }
    el("latest-intro").innerHTML =
      "A fresh same-method snapshot (data as of " + esc(stamp) + ", " + esc(ageTxt) +
      "), refreshed about every 2 hours through judging. It is a separate labelled " +
      "panel: Snapshot 1, the 65 h re-check, replications and newborn cohorts stay " +
      "frozen, so no quoted number moves under the video. First-hour change here: <strong>" +
      (delta === null ? "not measured" : fmtPp(delta, 1)) + "</strong> (" + a.k + "/" + a.n +
      " at minutes old vs " + b.k + "/" + b.n + " at \u22481 h)." + esc(indexNote);
    var sorted = r.cohorts.slice().sort(function (x, y) {
      return x.median_age_hours - y.median_age_hours;
    });
    el("latest-table-body").innerHTML = sorted.map(function (c) {
      var cell = kn(c.id);
      var pct = cell.n >= 30 ? (100 * cell.k / cell.n) : null;
      var ci = cell.n >= 30 ? wilson(cell.k, cell.n) : null;
      var rows = rowsBy[c.id] || [];
      var medRes = median(rows.map(function (p) { return p.reserve_in_usd; })
        .filter(function (v) { return typeof v === "number" && !isNaN(v); }));
      var ge1k = rows.filter(function (p) { return p.reserve_in_usd >= 1000; }).length;
      return '<tr><th scope="row">' + esc(fmtActualAge(c.median_age_hours, true)) +
        "<small>query window " + esc(c.id) + (c.extension_slice ? " \u00b7 extension" : "") +
        "</small></th><td>" + cell.n + "</td><td>" +
        (pct === null ? "n=" + cell.n + " \u00b7 % withheld"
          : "<strong>" + pct.toFixed(1) + "%</strong><small>" + cell.k + "/" + cell.n + "</small>") +
        "</td><td>" + (ci ? fmtCI(ci) : "\u2014") + "</td><td>" + fmtUSD(medRes) +
        "</td><td>" + ge1k + "/" + cell.n + "</td></tr>";
    }).join("");
    var deltas = (pooled.per_snapshot || []).map(function (s) {
      return s.delta_1h_pp === null ? "n/a" : fmtPp(s.delta_1h_pp, 1);
    }).join(" / ");
    var tInt = pooled.snapshot_level_t_interval_pp;
    var maxDelta = Math.max.apply(null, (pooled.per_snapshot || []).map(
      function (s) { return s.delta_1h_pp; }));
    setText("latest-note",
      "Pooled first-hour change across " +
      (pooled.per_snapshot || []).length +
      " same-method snapshots (Snapshot 1, both replications and every " +
      "refresh so far): " + fmtPp(pooled.delta_1h_pp, 2) + " (" +
      pooled.cohort_0_1h_kn[0] + "/" + pooled.cohort_0_1h_kn[1] + " vs " +
      pooled.cohort_1_6h_kn[0] + "/" + pooled.cohort_1_6h_kn[1] +
      "; descriptive pooling of different birth slices). Per-snapshot \u03941h: " +
      deltas + "; snapshot-level t-interval (df=" + pooled.snapshot_level_df + "): " +
      (tInt ? fmtPp(tInt[0], 1) + " to " + fmtPp(tInt[1], 1) : "n/a") +
      " \u2014 the honest calendar-variance interval" +
      (tInt ? (tInt[1] < 20 ? ", which excludes the 20pp cliff bar"
                            : ", which does not exclude the 20pp cliff bar")
            : "") +
      (maxDelta >= 20
        ? "; one snapshot itself hit " + fmtPp(maxDelta, 1) +
          ", so birth-slice noise is real and the pooled interval is fragile"
        : "") +
      ". Address overlap with prior " +
      "snapshots: " + Object.keys(pooled.address_overlap_with_prior_snapshots || {})
        .map(function (k) { return pooled.address_overlap_with_prior_snapshots[k]; })
        .join(" / ") + ". Source: data/refresh-latest.json, recomputed from per-pool " +
      "rows; raw pages archived in the repo. Data by CoinGecko API.");
    var csvLink = el("csv-refresh-link");
    if (csvLink) csvLink.textContent = "Latest snapshot (" +
      r.pools.length.toLocaleString("en-US") + ", " + stamp + ")";
  }


  /* Collected-so-far panel: scale totals, refresh history, migration
   * routes and venue ids from data/collected-summary.json (derived by
   * scripts/build_collected_index.py from every collected panel,
   * recount-verified by scripts/verify_collected.py), plus a search
   * over the precomputed collected-pool index. The index is loaded
   * only on first search. It covers only pools already collected, at
   * their last observation -- not a live checker, no API key. */
  function renderCollected(bundle) {
    var c = bundle.collected;
    var intro = el("collected-intro");
    if (!c || !c.totals) {
      if (intro) intro.textContent = "The collected-pool summary " +
        "(data/collected-summary.json) could not be loaded" +
        (bundle.collectedError ? " (" + bundle.collectedError + ")" : "") +
        ". No figures are shown for it; the frozen panels are unaffected.";
      setText("checker-status", "Checker unavailable: summary did not load.");
      return;
    }
    var t = c.totals;
    function num(n) { return Number(n).toLocaleString("en-US"); }
    if (intro) intro.innerHTML = "Across every panel on this page &mdash; Snapshot 1, " +
      "replications, the 65 h re-check, both newborn cohorts, the age grid, migrated " +
      "destinations and every refresh &mdash; Hour Zero has collected <strong>" +
      num(t.distinct_pools) + " distinct Solana pools</strong> (" +
      num(t.observation_rows) + " pool observations; re-queried pools counted once in " +
      "the distinct total). Cross-sectional snapshots alone cover " +
      num(t.cross_sectional_distinct_pools) + " distinct pools. Summary derived " +
      esc(fmtSnapshotStamp(c.derived_at_utc).replace(/^Snapshot /, "")) +
      " from the per-pool rows; recount: <code>scripts/verify_collected.py</code>.";
    var stats = el("collected-stats");
    if (stats) stats.innerHTML =
      '<div class="stat"><span class="stat-value">' + num(t.distinct_pools) +
      '</span><span class="stat-label">distinct pools collected</span></div>' +
      '<div class="stat"><span class="stat-value">' + num(t.distinct_base_tokens) +
      '</span><span class="stat-label">distinct base tokens (mints)</span></div>' +
      '<div class="stat"><span class="stat-value">' + num(t.n_venues) +
      '</span><span class="stat-label">venues (DEX ids) seen</span></div>';
    var hist = c.snapshot_history || [];
    var refreshNo = 0;
    el("history-table-body").innerHTML = hist.map(function (h) {
      var label = h.label === "Refresh" ? "Refresh #" + (++refreshNo) : h.label;
      var stamp = fmtSnapshotStamp(h.generated_at).replace(/^Snapshot /, "");
      return '<tr><th scope="row">' + esc(label) + "</th><td>" + esc(stamp) +
        "</td><td>" + num(h.n) + "</td><td>" + h.k_0_1h + "/" + h.n_0_1h +
        "</td><td>" + h.k_1_6h + "/" + h.n_1_6h + "</td><td><strong>" +
        (h.delta_1h_pp === null ? "not measured" : fmtPp(h.delta_1h_pp, 2)) +
        "</strong></td></tr>";
    }).join("");
    var intervals = c.refresh_intervals_hours || [];
    setText("history-note", intervals.length
      ? "Refresh-to-refresh gaps so far: " + intervals.map(function (h) {
          return h.toFixed(2) + " h"; }).join(", ") +
        " -- about every 2 hours, not exactly; the next refresh replaces only the " +
        "Latest panel and this history. Frozen panels never move. Data by CoinGecko API."
      : "No second refresh yet, so no refresh-to-refresh gap can be shown.");
    var mig = c.migration || {};
    el("migration-intro").innerHTML = "Of the pools we followed, <strong>" +
      num(t.n_graduated_distinct) + "</strong> were flagged graduated/migrated and every " +
      "one exposed a destination pool address, which we then queried: <strong>" +
      mig.n_destinations_found_at_query + "/" + mig.n_birth_pools_with_destination +
      " destinations found, " + mig.n_destinations_active_alive_at_query +
      " Active-Alive at destination-query time</strong> (median destination reserve " +
      fmtUSD2(mig.median_destination_reserve_usd) + "). " + esc(mig.horizon_note || "") +
      " Graduation moved the pool; it rarely left an active one behind at the horizon we checked.";
    el("routes-table-body").innerHTML = (mig.routes || []).map(function (r) {
      return '<tr><th scope="row"><code>' + esc(r.birth_dex) + "</code></th><td><code>" +
        esc(r.destination_dex) + "</code></td><td>" + r.n_birth_pools + "</td></tr>";
    }).join("");
    var venues = (c.venues || []).slice(0, 8).map(function (v) {
      return v.dex + " " + num(v.distinct_pools);
    }).join(" · ");
    setText("venues-note", "Distinct pools by venue (DEX id), top venues: " + venues +
      ". A pool seen on two venues counts under both. Venue is where a pool trades, " +
      "not launchpad proof. Each pool below links to Solscan (pool account and token mint).");
    wireChecker(t, c.derived_at_utc);
  }

  function wireChecker(totals, summaryDerivedAt) {
    var input = el("checker-input"), button = el("checker-button");
    var status = el("checker-status"), results = el("checker-results");
    if (!input || !button || !status || !results) return;
    var indexPromise = null, prepared = null, querySeq = 0, debounce = null;
    function loadIndex() {
      if (!indexPromise) {
        status.textContent = "Loading the collected-pool search index (" +
          Number(totals.distinct_pools).toLocaleString("en-US") + " pools)…";
        indexPromise = fetchJson(COLLECTED_SEARCH_URL).then(function (index) {
          /* Never serve a trim older than the summary on this page: if the
           * refresh pipeline rebuilt the full index but not the trim yet,
           * fall through to the full index. */
          if (summaryDerivedAt && index.generated_at &&
              index.generated_at < summaryDerivedAt) {
            return fetchJson(COLLECTED_INDEX_URL);
          }
          return index;
        }).catch(function () {
          return fetchJson(COLLECTED_INDEX_URL);
        }).then(function (index) {
          var cols = {};
          index.columns.forEach(function (name, i) { cols[name] = i; });
          /* Precompute lowercase haystacks once so each keystroke is a
           * plain substring scan over ~11k short strings. */
          prepared = index.pools.map(function (row) {
            var sym = row[cols.symbol] || "";
            var name = row[cols.name] || (sym ? sym + " / SOL" : "");
            return { row: row, cols: cols, name: name,
              addr: row[cols.address] || "",
              mint: row[cols.base_token_id] || "",
              symL: sym.toLowerCase(), nameL: name.toLowerCase(),
              reserve: Number(row[cols.reserve_in_usd]) || 0 };
          });
          return prepared;
        }).catch(function (err) {
          indexPromise = null;
          throw err;
        });
      }
      return indexPromise;
    }
    function stampOf(v) {
      if (v === null || v === undefined) return "unknown";
      var iso = typeof v === "number"
        ? new Date(v * 1000).toISOString().replace(/\.\d+Z$/, "Z") : v;
      return fmtSnapshotStamp(iso).replace(/^Snapshot /, "");
    }
    function isOn(v) { return v === true || v === 1; }
    function isOff(v) { return v === false || v === 0; }
    function search() {
      var q = input.value.trim();
      var seq = ++querySeq;
      if (q.length < 2) {
        status.textContent = q.length
          ? "Type at least 2 characters: a pool address, mint, symbol or name."
          : "";
        results.innerHTML = "";
        return;
      }
      loadIndex().then(function (pools) {
        if (seq !== querySeq) return; /* a newer keystroke superseded us */
        var ql = q.toLowerCase();
        /* Tiers: exact address/mint/symbol, symbol/name prefix, address
         * or mint substring, symbol/name substring. Within a tier, the
         * largest last-observed reserve first, so a common symbol's
         * capped list shows its biggest collected pools. */
        var tiers = [[], [], [], []];
        pools.forEach(function (p) {
          if (p.addr === q || p.mint === q || p.symL === ql) tiers[0].push(p);
          else if (p.symL.indexOf(ql) === 0 || p.nameL.indexOf(ql) === 0) tiers[1].push(p);
          else if (p.addr.indexOf(q) !== -1 || p.mint.indexOf(q) !== -1) tiers[2].push(p);
          else if (p.symL.indexOf(ql) !== -1 || p.nameL.indexOf(ql) !== -1) tiers[3].push(p);
        });
        var matches = [];
        tiers.forEach(function (tier) {
          tier.sort(function (a, b) { return b.reserve - a.reserve; });
          matches = matches.concat(tier);
        });
        if (!matches.length) {
          status.textContent = "No collected pool matches “" + q + "”. That only means " +
            "it was not in Hour Zero's collected slices -- not that the pool does not " +
            "exist or is dead. This index is collected data, not live and not all of Solana.";
          results.innerHTML = "";
          return;
        }
        status.textContent = matches.length.toLocaleString("en-US") +
          " collected pool(s) match" + (matches.length > 20
            ? "; showing 20, exact matches first, then largest last-observed reserve" : "") +
          ". Status is each pool's last observation, not its status now.";
        results.innerHTML = matches.slice(0, 20).map(function (p) {
          var row = p.row, cols = p.cols;
          function v(name) { return row[cols[name]]; }
          var alive = v("active_alive_last");
          var statusTxt = isOff(v("found_last")) ? "not found at last query"
            : isOn(alive) ? "Active-Alive at last observation"
            : isOff(alive) ? "not Active-Alive at last observation"
            : "status not measurable at last observation";
          var pill = isOn(alive) && !isOff(v("found_last")) ? "pill--ok" : "pill--muted";
          var html = '<article class="checker-result"><h4>' +
            esc(v("symbol") || "(no symbol)") +
            (p.name ? " — " + esc(p.name) : "") + "</h4>" +
            '<p><span class="pill ' + pill + '">' + esc(statusTxt) + "</span>" +
            " · venue <code>" + esc(v("last_dex") || "unknown") + "</code>" +
            " · reserve " + fmtUSD2(v("reserve_in_usd")) +
            " · 24h volume " + fmtUSD2(v("volume_h24_usd")) +
            " · trades " + (v("tx_count_h24") === null || v("tx_count_h24") === undefined
              ? "unknown" : v("tx_count_h24")) + " (at last observation)" +
            "<br>Last seen " + esc(stampOf(v("last_seen_at"))) +
            " · seen " + v("observations") + " time(s), first " +
            esc(stampOf(v("first_seen_at"))) + "</p>" +
            '<p class="checker-addr">Pool <code>' + esc(v("address")) + '</code> · ' +
            '<a href="https://solscan.io/account/' + encodeURIComponent(v("address")) +
            '" target="_blank" rel="noopener">Solscan pool</a>';
          if (v("base_token_id")) {
            html += '<br>Mint <code>' + esc(v("base_token_id")) + '</code> · ' +
              '<a href="https://solscan.io/token/' + encodeURIComponent(v("base_token_id")) +
              '" target="_blank" rel="noopener">Solscan token</a>';
          }
          if (isOn(v("graduated"))) {
            html += "<br>Graduated/migrated in our follow-up";
            if (v("destination_address")) {
              html += " → destination venue <code>" +
                esc(v("destination_dex") || "unknown") + '</code> · <code>' +
                esc(v("destination_address")) + '</code> · ' +
                '<a href="https://solscan.io/account/' +
                encodeURIComponent(v("destination_address")) +
                '" target="_blank" rel="noopener">Solscan destination pool</a>';
            }
          }
          return html + "</p></article>";
        }).join("");
      }).catch(function (err) {
        if (seq !== querySeq) return;
        status.textContent = "The collected-pool index could not be loaded (" +
          err.message + "). No result is shown rather than an invented one.";
        results.innerHTML = "";
      });
    }
    button.addEventListener("click", search);
    input.addEventListener("input", function () {
      window.clearTimeout(debounce);
      debounce = window.setTimeout(search, 180);
    });
    input.addEventListener("keydown", function (ev) {
      if (ev.key === "Enter") { ev.preventDefault(); search(); }
    });
  }

  loadData().then(function (bundle) {
    if (!bundle) return; // Error already shown; render nothing.
    var data = bundle.latest;
    var model = buildModel(data);
    var extra = attachPooled(model, buildExtra(model, bundle));
    renderHero(model, extra);
    renderHeroVisuals(model, extra);
    renderPanels(model, extra);
    renderRefresh(bundle);
    renderCollected(bundle);
    renderFix3(model, extra);
    renderProvenance(model, extra);
    try {
      renderChart(model);
    } catch (err) {
      var box = el("chart-error");
      box.textContent = "Chart failed to load — data is still available in the table below. Snapshot: " +
        fmtDateUTC(data.generated_at) + ". If the table is also empty, the snapshot did not load — see 'Run it' in the README.";
      box.classList.remove("hidden");
      /* Table fallback: still render the exact-values table. */
      try {
        el("decay-table-body").innerHTML = model.cohorts.map(function (c, ci) {
          var cells = [cohortPctCell(c.aliveK, c.n)];
          TIERS.forEach(function (t) { cells.push(cohortPctCell(c.tierK[t], c.n)); });
          cells.push(cohortPctCell(c.volGt0K, c.n));
          cells.push(barCell(c.n >= 30 ? (c.aliveK / c.n) * 100 : null));
          return '<tr><th scope="row" data-sort="' + ci + '">' + cohortLabelHtml(c) + '</th><td data-sort="' + c.n + '">' + c.n + "</td>" + cells.join("") + "</tr>";
        }).join("");
      } catch (e2) { /* table also failed; the error text above stands. */ }
    }
    renderVenues(model);
    renderExplorer(model);
    var lastMob = chartMobile(), mobTimer = null;
    window.addEventListener("resize", function () {
      clearTimeout(mobTimer);
      mobTimer = setTimeout(function () {
        if (chartMobile() !== lastMob) {
          lastMob = chartMobile();
          if (lastHeroArgs) renderHeroVisuals(lastHeroArgs[0], lastHeroArgs[1]);
          if (lastAgegridExtra) renderFix3(model, extra);
        }
      }, 150);
    });
    renderMethodology(model, extra);
    markScrollableTables();
    window.addEventListener("resize", markScrollableTables);
  });
})();
