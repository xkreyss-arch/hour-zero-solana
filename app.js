/* Hour Zero — renders everything from data/latest.json.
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
 * (The live snapshot DOES carry a methodology block, and its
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

  /* ------------------------------------------------------------------ */
  /* Canonical constants                                                 */
  /* ------------------------------------------------------------------ */

  /* Canonical Active-Alive definition (§5.2) — the ONLY definition string
   * the page renders. The snapshot file's methodology.alive_definition is
   * deliberately never displayed: the renderer uses this canonical string
   * so the page cannot contradict itself even if a future snapshot carries
   * a stale definition string. (The live snapshot does carry a methodology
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

  /* Largest adjacent drop between consecutive measurable cohorts
   * (share alive, percentage points). Shared by the hero stat card and
   * the scenario logic's "largest step" phrasing. */
  function largestAdjacentDrop(cohorts) {
    var best = null;
    for (var i = 0; i + 1 < cohorts.length; i++) {
      var a = cohorts[i], b = cohorts[i + 1];
      if (a.n >= 30 && b.n >= 30) {
        var delta = ((a.aliveK / a.n) - (b.aliveK / b.n)) * 100;
        if (!best || delta > best.delta) best = { from: a, to: b, delta: delta };
      }
    }
    return best;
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
   * band — computed live from the same k and n, never a new data source. */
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

  function loadData() {
    if (window.location.protocol === "file:") {
      el("file-error").classList.remove("hidden");
    }
    return fetch(DATA_URL, { cache: "no-store" })
      .then(function (resp) {
        if (!resp.ok) throw new Error("HTTP " + resp.status);
        return resp.json();
      })
      .then(function (data) {
        if (!data || !Array.isArray(data.cohorts)) {
          throw new Error("snapshot is missing the cohorts array");
        }
        return data;
      })
      .catch(function (err) {
        if (window.location.protocol === "file:") {
          /* The file:// panel above carries the exact §9 text; nothing else
             to render — the panel is the error state. */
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
       live snapshot), not the deduped/capped pool count. Fall back to the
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
  /* Hero: method lead + scenario headline + sample stats.               */
  /* Hero never shows a "—" stat: the oldest-cohort stat is replaced by  */
  /* the sample-n block whenever the oldest cohort is unmeasured.        */
  /* ------------------------------------------------------------------ */

  function renderHero(model) {
    var data = model.data;
    var measured = model.cohorts.filter(function (c) { return c.n > 0; });
    var measurable = model.measurable;

    var isSample = data.source === "sample";
    var badgeText = isSample
      ? "SAMPLE — n=" + model.pools.length + " pools · " + measurable.length + " OF 5 COHORTS · NOT A 0–1H CURVE"
      : "LIVE — n=" + model.pools.length + " pools · " + measurable.length + " OF 5 COHORTS";
    ["sample-badge-hero", "sample-badge-chart", "video-lower-third"].forEach(function (id) {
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
    heroBadge.className = "sample-badge" + (isSample ? "" : " sample-badge--live");

    setText("snapshot-time", "Snapshot: " + fmtDateUTC(data.generated_at) + " · " + fmtDateWIB(data.generated_at));

    var okCount = model.cohorts.filter(function (c) { return c.fetchStatus === "OK"; }).length;
    var nmCount = model.cohorts.filter(function (c) { return c.fetchStatus === "NOT YET MEASURED"; }).length;
    setText("fetch-chip", nmCount === 0
      ? "● LIVE FETCH: " + okCount + "/5 cohorts OK"
      : "● LIVE FETCH: " + okCount + "/5 cohorts OK · " + nmCount + "/5 NOT YET MEASURED");

    /* Compact LIVE/SAMPLE badges (sticky nav, methodology, provenance) —
       kept in sync with the hero badge so the state is in frame for
       every video beat. */
    var compactBadges = document.querySelectorAll(".js-live-badge");
    for (var bi = 0; bi < compactBadges.length; bi++) {
      compactBadges[bi].textContent = isSample ? "● SAMPLE" : "● LIVE";
    }

    /* Scenario headline (§7). */
    var sc = selectScenario(model);
    var finding = el("hero-finding-text");
    var cited = el("hero-rule-cited");
    if (sc.code === "C") {
      finding.textContent = "We could not measure a curve in this snapshot. Only " +
        measurable.length + " of 5 cohorts has n≥30" +
        (measurable.length === 1 ? " (" + measurable[0].label + ", n=" + measurable[0].n + ")" : "") +
        "; the other cohorts are not measured. One age slice is a point, not a curve — " +
        "no cliff language applies.";
      cited.textContent = "Rule fired: Scenario C (§7, Gate 0) — fewer than 2 cohorts measurable (n≥30 each).";
    } else if (sc.code === "A") {
      finding.textContent = "In this snapshot, the share alive is already at least 20 pp lower by age " +
        "1–6h than at age 0–1h (" + (sc.p01 * 100).toFixed(1) + "% vs " + (sc.p16 * 100).toFixed(1) +
        "%, Wilson 95% CIs non-overlapping), and that is the largest step down in the cross-section. " +
        "This is a cross-sectional difference between different pools at different ages — not proof " +
        "that any individual pool loses liquidity in its first hour.";
      cited.textContent = "Rule fired: Scenario A (§7) — Δ1h " + sc.d1.toFixed(1) + " pp ≥ " + sc.bar.toFixed(0) +
        " pp bar, CIs non-overlapping" + (sc.a3Tested ? ", largest adjacent drop" : ", A3 untestable (only 2 cohorts measurable)") + ".";
    } else if (sc.code === "B1") {
      /* Honest B1 wording: the curve is NON-monotone (it rises 46% → 69%),
         so never "falls gradually" — only "largest step" phrasing, with
         the 7–30d qualification when the largest step lands there. */
      var lg = sc.largest;
      var c01b = model.cohorts[0], c16b = model.cohorts[1];
      var p01b = (c01b.aliveK / c01b.n) * 100, p16b = (c16b.aliveK / c16b.n) * 100;
      var ci01b = wilson(c01b.aliveK, c01b.n), ci16b = wilson(c16b.aliveK, c16b.n);
      var b1text = "No first-hour cliff in this snapshot: " + p01b.toFixed(1) + "% alive at 0–1h vs " +
        p16b.toFixed(1) + "% at 1–6h — " + Math.abs(p01b - p16b).toFixed(1) +
        "pp apart, with overlapping Wilson 95% CIs (" + fmtCI(ci01b) + " vs " + fmtCI(ci16b) +
        "), so the gap is not significant.";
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
        b1text += " The curve is not monotone: it rises " + bestRise.delta.toFixed(1) + "pp from " +
          bestRise.from.label + " (" + ((bestRise.from.aliveK / bestRise.from.n) * 100).toFixed(1) + "%) to " +
          bestRise.to.label + " (" + ((bestRise.to.aliveK / bestRise.to.n) * 100).toFixed(1) + "%).";
      }
      if (lg) {
        b1text += " The largest step in the cross-section is " + lg.delta.toFixed(1) + "pp, " +
          lg.from.label + " → " + lg.to.label + " (" +
          ((lg.from.aliveK / lg.from.n) * 100).toFixed(1) + "% → " +
          ((lg.to.aliveK / lg.to.n) * 100).toFixed(1) + "%).";
        if (lg.to.id === "168-720h" && lg.to.txGt0K === 0 && lg.to.createdMin && lg.to.createdMax) {
          var spanMin = (new Date(lg.to.createdMax).getTime() - new Date(lg.to.createdMin).getTime()) / 60000;
          b1text += " That cohort is " + lg.to.n + " pools from a single " + spanMin.toFixed(1) +
            "-minute slice just over 7 days old, with no trades in the last 24h — " +
            "it is not a survival rate across 7–30 days.";
        }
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

    /* Stat row — four clean cards, never a "—" value. */
    setText("stat-pools", "n=" + model.pools.length + " pools");
    setText("stat-pools-label", model.rawCount + " raw rows · " + model.uniqueTokens + " tokens");
    setText("stat-cohorts", measurable.length + " of 5");
    /* Cliff pair: share alive 0–1h → 1–6h, with the CI-overlap verdict
       that decides whether "cliff" language applies at all. */
    var c01s = model.cohorts[0], c16s = model.cohorts[1];
    if (c01s && c16s && c01s.n >= 30 && c16s.n >= 30) {
      var p01s = (c01s.aliveK / c01s.n) * 100, p16s = (c16s.aliveK / c16s.n) * 100;
      var ci01s = wilson(c01s.aliveK, c01s.n), ci16s = wilson(c16s.aliveK, c16s.n);
      var overlap = !(ci01s[1] < ci16s[0] || ci16s[1] < ci01s[0]);
      setText("stat-cliff", p01s.toFixed(0) + "% \u2192 " + p16s.toFixed(0) + "%");
      setText("stat-cliff-label", "share alive, 0\u20131h \u2192 1\u20136h \u00B7 Wilson CIs " +
        (overlap ? "overlap" : "do not overlap"));
    } else {
      setText("stat-cliff", "not measured");
      setText("stat-cliff-label", "share alive, 0\u20131h \u2192 1\u20136h — a cohort is below n=30");
    }
    /* Largest step: the biggest adjacent fall in the cross-section. */
    var biggest = largestAdjacentDrop(model.cohorts);
    if (biggest) {
      setText("stat-step", biggest.delta.toFixed(0) + " pp");
      setText("stat-step-label", "largest step \u00B7 " + biggest.from.label + " \u2192 " + biggest.to.label);
    } else {
      setText("stat-step", "no step measured");
      setText("stat-step-label", "largest step between cohorts");
    }

    /* 5-row cohort checklist (§9). */
    el("checklist-rows").innerHTML = model.cohorts.map(function (c) {
      var ok = c.n >= 30;
      var cls = ok ? "measured" : (c.n > 0 ? "thin" : "unmeasured");
      var status = c.n === 0 ? "NOT YET MEASURED" : (ok ? "MEASURED" : "MEASURED — n<30, % withheld");
      return '<li class="' + cls + '"><span class="check-mark">' + (ok ? "✓" : "—") + "</span>" +
        "<strong>" + esc(c.label) + "</strong> · " + status + " · n=" + c.n + "</li>";
    }).join("");

    setText("lower-third-date", "snapshot " + fmtDateUTC(data.generated_at));

    /* Age range now lives in the checklist strip, in readable units. */
    if (model.ageRangeSec) {
      setText("checklist-meta", "Pool ages in this snapshot span " +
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

  function renderProvenance(model) {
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
      return '<tr><th scope="row" data-sort="' + ci + '">' + esc(c.label) + "</th>" +
        '<td data-sort="' + c.n + '">' + c.n + "</td>" +
        '<td data-sort="' + esc(c.fetchStatus) + '">' + statusPill + "</td>" +
        barCell(coverage) + "</tr>";
    }).join("");
    makeSortable(el("prov-table-body").closest("table"));
    if (data.snapshot_note) setText("snapshot-note", data.snapshot_note);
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

  /* One accent, one job: green is the Alive series only. The reserve tiers
   * are demoted to a single grey, told apart by dash pattern (legend only —
   * no point labels, no markers), so they can never compete with the
   * headline curve. */
  var TIER_GREY = "#7a879c";
  var SERIES = [
    { key: "alive", label: "Alive (reserve \u2265 $1k + vol \u2265 $10, \u2265 2 trades)", color: "#006b43", width: 3, dash: "" },
    { key: 100, label: "Reserve \u2265 $100", color: TIER_GREY, width: 1, dash: "" },
    { key: 1000, label: "Reserve \u2265 $1,000", color: TIER_GREY, width: 1, dash: "5 3" },
    { key: 10000, label: "Reserve \u2265 $10,000", color: TIER_GREY, width: 1, dash: "2 3" },
    { key: 100000, label: "Reserve \u2265 $100,000", color: TIER_GREY, width: 1, dash: "7 2 2 2" }
  ];

  function seriesValue(cohort, s) {
    if (s.key === "alive") return cohort.n >= 30 ? (cohort.aliveK / cohort.n) * 100 : null;
    return cohort.n >= 30 ? (cohort.tierK[s.key] / cohort.n) * 100 : null;
  }

  function renderChart(model) {
    var cohorts = model.cohorts;
    var measurableCount = model.measurable.length;
    var gate0Pass = cohorts[0].n >= 30 && cohorts[1].n >= 30;
    var drawLine = gate0Pass && measurableCount >= 3;
    /* Phase 2 geometry: wider right margin (MR=150) holds the level-line
       labels and the last-value tag at the figure's right edge. */
    var W = 820, H = 460, ML = 64, MR = 150, MT = 34, MB = 88;
    var plotW = W - ML - MR, plotH = H - MT - MB;
    var baseY = MT + plotH; /* y(0%) */
    /* Log axis starts at 0.01 h (36 s): the 0–1h median age is ~0.03 h, so
       the old 0.25 h floor would push the first point off the plot. */
    var logMin = Math.log10(0.01), logMax = Math.log10(720);
    function xAtAge(ageH) {
      return ML + ((Math.log10(ageH) - logMin) / (logMax - logMin)) * plotW;
    }
    function x(i) { return xAtAge(cohorts[i].rep); }
    function y(pct) { return MT + plotH - (pct / 100) * plotH; }

    /* Peak = highest Alive share among measurable cohorts (live, never
       hardcoded). Level lines sit at 50% / 10% / 1% of that peak. */
    var peak = null, peakIdx = -1;
    cohorts.forEach(function (c, i) {
      if (c.n >= 30) {
        var v = (c.aliveK / c.n) * 100;
        if (peak === null || v > peak) { peak = v; peakIdx = i; }
      }
    });
    /* First cohort below 50% of peak — the honest stand-in for the
       "half-life" marker the research asked for. A half-life cannot be
       labelled here: no pool has an observed time-to-event (Methodology,
       "What this data cannot prove"), so the marker says only what was
       measured: the first cohort found below half the peak. */
    var crossIdx = -1;
    if (peak !== null) {
      for (var ci2 = 0; ci2 < cohorts.length; ci2++) {
        if (cohorts[ci2].n >= 30 && (cohorts[ci2].aliveK / cohorts[ci2].n) * 100 < peak / 2) {
          crossIdx = ci2;
          break;
        }
      }
    }
    var firstIdx = -1;
    for (var fi = 0; fi < cohorts.length; fi++) {
      if (cohorts[fi].n >= 30) { firstIdx = fi; break; }
    }

    /* Chart header: FT/NYT action title + subtitle + source line, all
       generated live from the same model as the hero finding, so the
       numbers cannot disagree with it. */
    var sc = selectScenario(model);
    var titleText, interpText;
    var c01h = cohorts[0], c16h = cohorts[1];
    if (sc.code === "C") {
      titleText = "No curve measurable in this snapshot";
      interpText = "Fewer than two cohorts have n\u226530, so no curve and no cliff claim can be drawn from this snapshot.";
    } else if (sc.code === "A") {
      titleText = "First-hour cliff: " + (sc.p01 * 100).toFixed(1) + "% alive at 0\u20131h vs " +
        (sc.p16 * 100).toFixed(1) + "% at 1\u20136h";
      interpText = "The 0\u20131h to 1\u20136h drop of " + sc.d1.toFixed(1) + " pp clears the " +
        sc.bar.toFixed(0) + " pp bar with non-overlapping Wilson 95% CIs \u2014 a cross-sectional " +
        "difference between different pools, not proof that any individual pool loses liquidity in its first hour.";
    } else if (sc.code === "B1") {
      var p01b = (c01h.aliveK / c01h.n) * 100, p16b = (c16h.aliveK / c16h.n) * 100;
      titleText = "No first-hour cliff \u2014 " + p01b.toFixed(1) + "% alive at 0\u20131h vs " +
        p16b.toFixed(1) + "% at 1\u20136h";
      var lg = sc.largest;
      interpText = "No first-hour cliff: " + p01b.toFixed(1) + "% vs " + p16b.toFixed(1) +
        "% with overlapping CIs; the largest step is " + lg.delta.toFixed(1) + " pp, " +
        lg.from.label + " \u2192 " + lg.to.label + " (" +
        ((lg.from.aliveK / lg.from.n) * 100).toFixed(1) + "% \u2192 " +
        ((lg.to.aliveK / lg.to.n) * 100).toFixed(1) + "%) \u2014 that cohort is " + lg.to.n +
        " pools from a single birth slice with no trades in the last 24h, so the step is inactivity, not survival.";
    } else {
      titleText = "No detectable cliff or decline in this snapshot";
      interpText = "No detectable cliff or decline: the share alive at each age is statistically indistinguishable at these sample sizes.";
    }
    setText("chart-action-title", titleText);
    setText("chart-subtitle", "Share alive (%), by pool age at snapshot \u00B7 " +
      measurableCount + " of 5 cohorts measurable \u00B7 n=" + model.pools.length + " pools");
    setText("chart-source", "Source: CoinGecko API snapshot " + fmtDateUTC(model.data.generated_at) +
      " \u00B7 Data by CoinGecko API");
    setText("reading-definition",
      "Alive means a pool held at least $1,000 of liquidity and at least $10 of 24h volume across at least 2 trades at snapshot time.");
    setText("reading-technical",
      "Points sit at each cohort\u2019s measured median pool age on a log age axis; the green band is the Wilson 95% confidence interval (inner band: 50%); pale bands mark the first hour, the first day, and beyond day 1.");
    setText("reading-interpretation", interpText);

    /* 7–30d qualification callout (drawn beside the point, never buried
       in a footnote). Live values only: the cohort's own n, k, birth-slice
       span and 24h-trade count. Positioned between the 50%-of-peak and
       10%-of-peak level lines so it covers neither. */
    var last7 = cohorts[cohorts.length - 1];
    var callout = null;
    if (last7 && last7.n >= 30) {
      var pct7 = (last7.aliveK / last7.n) * 100;
      var lines7 = [last7.label + ": " + pct7.toFixed(1) + "% alive (" + last7.aliveK + "/" + last7.n + ")"];
      if (last7.txGt0K === 0 && last7.createdMin && last7.createdMax) {
        var spanMin7 = (new Date(last7.createdMax).getTime() - new Date(last7.createdMin).getTime()) / 60000;
        lines7.push(last7.n + " pools, one " + spanMin7.toFixed(1) + "-min slice");
        lines7.push("just over 7 days old \u2014");
        lines7.push("no trades in 24h: inactivity,");
        lines7.push("not survival.");
      } else {
        lines7.push("Covers ages 7\u201330d \u2014 read with the");
        lines7.push("methodology note: one snapshot,");
        lines7.push("not a longitudinal follow-up.");
      }
      callout = { lines: lines7 };
    }

    /* Largest adjacent rise, labelled on its segment so the non-monotone
       shape (46% \u2192 69%) is readable without the hero text. */
    var rise = null;
    if (drawLine) {
      var bestRise = null;
      for (var ri = 0; ri + 1 < cohorts.length; ri++) {
        var ra = cohorts[ri], rb = cohorts[ri + 1];
        if (ra.n >= 30 && rb.n >= 30) {
          var rd = ((rb.aliveK / rb.n) - (ra.aliveK / ra.n)) * 100;
          if (!bestRise || rd > bestRise.delta) bestRise = { i: ri, delta: rd };
        }
      }
      if (bestRise && bestRise.delta > 0) {
        var midX = (x(bestRise.i) + x(bestRise.i + 1)) / 2;
        var midPct = (((cohorts[bestRise.i].aliveK / cohorts[bestRise.i].n) +
          (cohorts[bestRise.i + 1].aliveK / cohorts[bestRise.i + 1].n)) / 2) * 100;
        rise = { x: midX, y: y(midPct) - 26, text: "\u2197 +" + bestRise.delta.toFixed(0) + " pp" };
        /* -26px, not -14: the $1k tier line crosses the -14px band on the
           right half of this segment; -26 clears it and the 6–24h label. */
      }
    }

    /* Chart aria-label, built from the computed series values — never a
       hardcoded narrative, so it cannot contradict a future snapshot. */
    var ariaParts = cohorts.filter(function (c) { return c.n >= 30; }).map(function (c) {
      return ((c.aliveK / c.n) * 100).toFixed(1) + "% alive at " + c.label + " (n=" + c.n + ")";
    });
    var ariaLabel = "Cross-sectional profile across measurable cohorts: share alive, percent from 0 to 100. " +
      (ariaParts.length ? ariaParts.join("; ") + ". " : "") +
      "Each point is a different birth slice at one instant, not a path. " +
      "The green band is the Wilson 95% confidence interval (inner band: 50%). " +
      "Dashed grey lines mark 50%, 10% and 1% of the peak share alive." +
      (drawLine ? "" : " No line is drawn in this snapshot: fewer than 3 cohorts have n of 30 or more, or Gate 0 failed.");

    var svg = [];
    svg.push('<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" ' +
      'aria-label="' + esc(ariaLabel) + '">');
    svg.push('<defs><pattern id="hatch" width="8" height="8" patternTransform="rotate(45)" patternUnits="userSpaceOnUse">' +
      '<rect width="8" height="8" fill="rgba(0,0,0,0.04)"/>' +
      '<line x1="0" y1="0" x2="0" y2="8" stroke="#8a8378" stroke-width="1.5" stroke-opacity="0.45"/></pattern>' +
      '<linearGradient id="areaFill" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0" stop-color="#006b43" stop-opacity="0.28"/>' +
      '<stop offset="1" stop-color="#006b43" stop-opacity="0"/></linearGradient></defs>');

    /* Pale regime shading (Glassnode): first hour / first day / beyond
       day 1. Labels at the top; the bands are explained in the Technical
       line under the chart, so they carry no unexplained encoding. */
    var bandEdges = [ML, xAtAge(1), xAtAge(24), W - MR];
    var bandLabels = ["FIRST HOUR", "FIRST DAY", "BEYOND DAY 1"];
    for (var bi = 0; bi < 3; bi++) {
      if (bi !== 1) {
        svg.push('<rect x="' + bandEdges[bi].toFixed(1) + '" y="' + MT + '" width="' +
          (bandEdges[bi + 1] - bandEdges[bi]).toFixed(1) + '" height="' + plotH +
          '" fill="#8a8378" fill-opacity="0.05"/>');
      }
      svg.push('<text x="' + ((bandEdges[bi] + bandEdges[bi + 1]) / 2).toFixed(1) + '" y="' + (MT + 12) +
        '" fill="#5d564a" font-size="10" letter-spacing="1" text-anchor="middle">' + bandLabels[bi] + "</text>");
    }

    /* Gridlines + y labels (linear 0–100% always — the value axis starts at 0).
       Horizontal only (TradingView recipe): no vertical gridlines. */
    [0, 25, 50, 75, 100].forEach(function (v) {
      svg.push('<line x1="' + ML + '" y1="' + y(v) + '" x2="' + (W - MR) + '" y2="' + y(v) +
        '" stroke="#d9d2c2" stroke-width="1" stroke-opacity="0.6"/>');
      svg.push('<text x="' + (ML - 8) + '" y="' + (y(v) + 4) + '" fill="#5d564a" font-size="12" text-anchor="end">' + v + "%</text>");
    });

    /* Fixed-level lines at 50% / 10% / 1% of peak (Glassnode), dashed
       grey, with direct labels at the right edge (in the margin). */
    if (peak !== null) {
      [50, 10, 1].forEach(function (f) {
        var lv = peak * f / 100;
        svg.push('<line x1="' + ML + '" y1="' + y(lv).toFixed(1) + '" x2="' + (W - MR - 2) + '" y2="' + y(lv).toFixed(1) +
          '" stroke="#8a8378" stroke-width="1" stroke-dasharray="4 3"/>');
        svg.push('<text x="' + (W - MR + 6) + '" y="' + (y(lv) + 4).toFixed(1) +
          '" fill="#5d564a" font-size="11">' + f + "% of peak \u00B7 " + lv.toFixed(1) + "%</text>");
      });
    }

    /* Axis titles — the chart states its own variables. */
    svg.push('<text x="16" y="' + (MT + plotH / 2).toFixed(1) + '" transform="rotate(-90 16 ' +
      (MT + plotH / 2).toFixed(1) + ')" fill="#5d564a" font-size="12" text-anchor="middle">Share alive, %</text>');
    svg.push('<text x="' + (ML + plotW / 2).toFixed(1) + '" y="' + (H - 12) + '" fill="#5d564a" font-size="12" text-anchor="middle">Pool age at snapshot</text>');

    /* Hatched "unmeasured" band after the last measured cohort. */
    var lastMeasuredIdx = -1;
    cohorts.forEach(function (c, i) { if (c.n > 0) lastMeasuredIdx = i; });
    if (lastMeasuredIdx >= 0 && lastMeasuredIdx < cohorts.length - 1) {
      var bandX0 = lastMeasuredIdx === cohorts.length - 1
        ? W - MR
        : (x(lastMeasuredIdx) + x(lastMeasuredIdx + 1)) / 2;
      svg.push('<rect x="' + bandX0.toFixed(1) + '" y="' + MT + '" width="' + (W - MR - bandX0).toFixed(1) +
        '" height="' + plotH + '" fill="url(#hatch)"/>');
      svg.push('<text x="' + ((bandX0 + (W - MR)) / 2).toFixed(1) + '" y="' + (MT + 16) +
        '" fill="#5d564a" font-size="11" text-anchor="middle">not measured in this snapshot</text>');
    }

    /* X labels. n is no longer repeated under the axis — it sits beside
       key Alive points, and the exact-values table below carries n for
       every cohort (one object drawn once). */
    cohorts.forEach(function (c, i) {
      svg.push('<text x="' + x(i) + '" y="' + (H - 46) + '" fill="#211d18" font-size="13" font-weight="600" text-anchor="middle">' +
        esc(c.label) + "</text>");
      if (c.n === 0) {
        svg.push('<text x="' + x(i) + '" y="' + (MT + 34) + '" fill="#5d564a" font-size="11" text-anchor="middle">not measured</text>');
      } else if (c.n < 30) {
        svg.push('<text x="' + x(i) + '" y="' + (MT + 34) + '" fill="#5d564a" font-size="11" text-anchor="middle">n=' + c.n + " · % withheld</text>");
      }
    });

    /* Nested CI band (OWID): outer Wilson 95% (12% opacity), inner Wilson
       50% (18% more, ~28% effective inside), same hue as the series.
       Both computed live from the same k and n as the published CIs.
       Bands (and the area fill below) draw only when the measurable
       points form a single consecutive run — a broken run would fill
       across the gap. */
    var aliveIdx = [];
    cohorts.forEach(function (c, i) { if (c.n >= 30) aliveIdx.push(i); });
    var singleRun = aliveIdx.length >= 2 &&
      aliveIdx.every(function (v, k) { return k === 0 || v === aliveIdx[k - 1] + 1; });
    function bandPath(z, opacity) {
      var pts = [];
      cohorts.forEach(function (c, i) {
        if (c.n >= 30) pts.push({ i: i, ci: wilsonZ(c.aliveK, c.n, z) });
      });
      if (pts.length < 2) return "";
      var d = "";
      for (var k = 0; k < pts.length; k++) {
        if (k === 0 || pts[k].i !== pts[k - 1].i + 1) {
          d += (k === 0 ? "M" : " M") + x(pts[k].i).toFixed(1) + " " + y(pts[k].ci[1] * 100).toFixed(1);
        } else {
          d += " L" + x(pts[k].i).toFixed(1) + " " + y(pts[k].ci[1] * 100).toFixed(1);
        }
      }
      for (var m = pts.length - 1; m >= 0; m--) {
        d += " L" + x(pts[m].i).toFixed(1) + " " + y(pts[m].ci[0] * 100).toFixed(1);
      }
      d += " Z";
      return '<path d="' + d + '" fill="#006b43" fill-opacity="' + opacity + '"/>';
    }
    if (drawLine && singleRun) {
      svg.push(bandPath(1.96, 0.12));
      svg.push(bandPath(0.6745, 0.18));
    }

    /* Series: in line mode, segments only between consecutive measurable
       cohorts; in strip mode, markers only. Tier lines are lines only —
       no markers, no point labels (legend only). The Alive series gets the
       TradingView area fill under its line, down to the 0% baseline. */
    if (drawLine && singleRun) {
      var alivePts = [];
      cohorts.forEach(function (c, i) {
        if (c.n >= 30) alivePts.push({ i: i, v: (c.aliveK / c.n) * 100 });
      });
      var areaD = "";
      for (var ai = 0; ai < alivePts.length; ai++) {
        areaD += (ai === 0 ? "M" : " L") + x(alivePts[ai].i).toFixed(1) + " " + y(alivePts[ai].v).toFixed(1);
      }
      if (areaD) {
        var firstX = x(alivePts[0].i).toFixed(1), lastX = x(alivePts[alivePts.length - 1].i).toFixed(1);
        svg.push('<path d="' + areaD + " L" + lastX + " " + baseY + " L" + firstX + " " + baseY + ' Z" fill="url(#areaFill)"/>');
      }
    }
    SERIES.forEach(function (s) {
      var pts = [];
      cohorts.forEach(function (c, i) {
        var v = seriesValue(c, s);
        if (v !== null) pts.push({ i: i, v: v });
      });
      if (drawLine) {
        var path = "";
        for (var k = 0; k < pts.length; k++) {
          if (k === 0 || pts[k].i !== pts[k - 1].i + 1) {
            path += (k === 0 ? "M" : " M") + x(pts[k].i).toFixed(1) + " " + y(pts[k].v).toFixed(1);
          } else {
            path += " L" + x(pts[k].i).toFixed(1) + " " + y(pts[k].v).toFixed(1);
          }
        }
        if (path) {
          /* TradingView recipe: 2 px headline line (was 3). Tiers stay 1 px. */
          var wdt = s.key === "alive" ? 2 : s.width;
          svg.push('<path d="' + path + '" fill="none" stroke="' + s.color + '" stroke-width="' + wdt +
            '"' + (s.dash ? ' stroke-dasharray="' + s.dash + '"' : "") +
            ' stroke-linejoin="round" stroke-linecap="round"/>');
        }
      }
      if (s.key !== "alive") return; /* tiers: line only, nothing per point */
      /* Alive points: faint observed dots distinct from the fitted line
         (Glassnode) — white-filled markers with a 2 px series-colour
         stroke, so the dot is never mistaken for the line itself. */
      pts.forEach(function (p) {
        var qualified = callout && p.i === cohorts.length - 1;
        var ptColor = qualified ? "#b57e00" : s.color;
        var labelColor = qualified ? "#6d4c00" : s.color;
        /* Wilson CI whisker on every Alive point. */
        var ci = wilson(cohorts[p.i].aliveK, cohorts[p.i].n);
        svg.push('<line x1="' + x(p.i) + '" y1="' + y(ci[0] * 100).toFixed(1) + '" x2="' + x(p.i) +
          '" y2="' + y(ci[1] * 100).toFixed(1) + '" stroke="' + ptColor + '" stroke-width="1.5" stroke-opacity="0.7"/>');
        svg.push('<line x1="' + (x(p.i) - 5) + '" y1="' + y(ci[0] * 100).toFixed(1) + '" x2="' + (x(p.i) + 5) +
          '" y2="' + y(ci[0] * 100).toFixed(1) + '" stroke="' + ptColor + '" stroke-width="1.5" stroke-opacity="0.7"/>');
        svg.push('<line x1="' + (x(p.i) - 5) + '" y1="' + y(ci[1] * 100).toFixed(1) + '" x2="' + (x(p.i) + 5) +
          '" y2="' + y(ci[1] * 100).toFixed(1) + '" stroke="' + ptColor + '" stroke-width="1.5" stroke-opacity="0.7"/>');
        if (qualified) {
          svg.push('<circle cx="' + x(p.i) + '" cy="' + y(p.v) + '" r="9" fill="none" stroke="#b57e00" stroke-width="1" stroke-opacity="0.5"/>');
        }
        svg.push('<circle cx="' + x(p.i) + '" cy="' + y(p.v) + '" r="4.5" fill="#ffffff" stroke="' + ptColor + '" stroke-width="2"/>');
      });
      /* Direct % + n labels on KEY POINTS ONLY (peak, first point,
         50%-of-peak crossing) — every other point's value lives in the
         exact-values table and the hover tooltip. Each label gets a
         paper-coloured halo so no line can strike through its ink (F1).
         Placements were verified against the live snapshot's tier
         geometry: peak label sits centred above its point (the $100 tier
         line passes above it, the $1k tier passes through the point
         itself, below the label); the first label sits above-left; the
         crossing label sits below its point, clear of the falling
         segment, which approaches from upper-left. Re-run the line-hide
         diff test after any change: 0 differing pixels inside all label
         ink bands. */
      function halo(cx, cyTop, w, h) {
        svg.push('<rect x="' + (cx - w / 2).toFixed(1) + '" y="' + cyTop.toFixed(1) + '" width="' + w +
          '" height="' + h + '" fill="#ffffff" fill-opacity="1"/>');
      }
      pts.forEach(function (p) {
        var qualified = callout && p.i === cohorts.length - 1;
        var labelColor = qualified ? "#6d4c00" : s.color;
        var isPeak = p.i === peakIdx, isFirst = p.i === firstIdx, isCross = p.i === crossIdx;
        if (isPeak) {
          /* Two-line peak label, centred above the point. */
          var px = x(p.i), py = y(p.v);
          halo(px, py - 38, 118, 32);
          svg.push('<text x="' + px + '" y="' + (py - 24) + '" fill="' + labelColor +
            '" font-size="12" font-weight="700" text-anchor="middle">' +
            p.v.toFixed(1) + "% \u00B7 n=" + cohorts[p.i].n + "</text>");
          svg.push('<text x="' + px + '" y="' + (py - 10) + '" fill="' + labelColor +
            '" font-size="10" letter-spacing="1.5" text-anchor="middle">PEAK</text>');
        } else if (isFirst) {
          /* First point: above-left, clear of its whisker and the segment. */
          var fx = x(p.i) - 8, fy = y(p.v) - 10;
          halo(fx - 52, fy - 14, 104, 18);
          svg.push('<text x="' + fx + '" y="' + fy + '" fill="' + labelColor +
            '" font-size="12" font-weight="700" text-anchor="end">' +
            p.v.toFixed(1) + "% \u00B7 n=" + cohorts[p.i].n + "</text>");
        }
        if (isCross) {
          /* Crossing / asymptote: below the point — the falling segment
             approaches from upper-left, so below-point is clear of it. */
          var cxp = x(p.i) - 8, cyp = y(p.v) + 18;
          halo(cxp - 52, cyp - 14, 104, 18);
          svg.push('<text x="' + cxp + '" y="' + cyp + '" fill="' + labelColor +
            '" font-size="12" font-weight="700" text-anchor="end">' +
            p.v.toFixed(1) + "% \u00B7 n=" + cohorts[p.i].n + "</text>");
        }
      });
    });

    /* Rise label on the largest rising segment, with a paper halo. */
    if (rise) {
      svg.push('<rect x="' + (rise.x - 35).toFixed(1) + '" y="' + (rise.y - 14).toFixed(1) +
        '" width="70" height="19" fill="#ffffff" fill-opacity="1"/>');
      svg.push('<text x="' + rise.x.toFixed(1) + '" y="' + rise.y.toFixed(1) +
        '" fill="#006b43" font-size="12" font-weight="700" text-anchor="middle">' + esc(rise.text) + "</text>");
    }

    /* Vertical dashed marker at the 50%-of-peak crossing (see note above
       on why this is not labelled a half-life), with a direct label. */
    if (crossIdx >= 0) {
      var crossX = x(crossIdx);
      /* Starts below the regime-label row (MT+22) so the dashed line never
         strikes through the "BEYOND DAY 1" label. */
      svg.push('<line x1="' + crossX + '" y1="' + (MT + 22) + '" x2="' + crossX + '" y2="' + baseY +
        '" stroke="#b57e00" stroke-width="1.5" stroke-dasharray="5 3"/>');
      svg.push('<rect x="' + (crossX + 8) + '" y="209" width="118" height="32" fill="#ffffff" fill-opacity="1"/>');
      svg.push('<text x="' + (crossX + 8) + '" y="222" fill="#6d4c00" font-size="11" font-weight="700">first cohort below</text>');
      svg.push('<text x="' + (crossX + 8) + '" y="237" fill="#6d4c00" font-size="11" font-weight="700">50% of peak</text>');
    }

    /* 7–30d qualification callout beside the point, in the empty
       lower-left of the plot (between the 50% and 10% of-peak lines). */
    if (callout) {
      var bx = 88, by = 258, bw = 240, bh = callout.lines.length * 15 + 20;
      svg.push('<rect x="' + bx + '" y="' + by + '" width="' + bw + '" height="' + bh +
        '" rx="2" fill="#fdf3d0" stroke="#a67c00" stroke-width="1.5"/>');
      callout.lines.forEach(function (ln, li) {
        svg.push('<text x="' + (bx + 12) + '" y="' + (by + 20 + li * 15) + '" fill="' +
          (li === 0 ? "#6d4c00" : "#211d18") + '" font-size="11" font-weight="' +
          (li === 0 ? "700" : "400") + '">' + esc(ln) + "</text>");
      });
    }

    /* Last-value tag (TradingView): the latest cohort's value on the
       value axis at the plot's right edge. */
    var lastPt = null;
    cohorts.forEach(function (c, i) {
      if (c.n >= 30) lastPt = { i: i, v: (c.aliveK / c.n) * 100 };
    });
    if (lastPt) {
      var pillY = y(lastPt.v);
      svg.push('<rect x="612" y="' + (pillY - 10).toFixed(1) + '" width="56" height="20" rx="2" fill="#006b43"/>');
      svg.push('<text x="640" y="' + (pillY + 4).toFixed(1) + '" fill="#ffffff" font-size="11" font-weight="700" text-anchor="middle">' +
        lastPt.v.toFixed(1) + "%</text>");
    }

    /* Hover crosshair (TradingView): vertical + horizontal lines, a ring
       on the snapped point, and an HTML tooltip. The table below the chart
       remains the keyboard/screen-reader equivalent. */
    svg.push('<g id="xh" visibility="hidden">' +
      '<line id="xh-v" y1="' + MT + '" y2="' + baseY + '" stroke="#5d564a" stroke-width="1" stroke-dasharray="3 3"/>' +
      '<line id="xh-h" x1="' + ML + '" x2="' + (W - MR) + '" stroke="#5d564a" stroke-width="1" stroke-dasharray="3 3"/>' +
      '<circle id="xh-ring" r="6" fill="none" stroke="#006b43" stroke-width="2"/></g>');
    /* The zone extends 10px below the 0% baseline so the 7–30d point,
       which sits exactly on the baseline, stays hoverable at its centre. */
    svg.push('<rect id="xh-zone" x="' + ML + '" y="' + MT + '" width="' + plotW + '" height="' + (plotH + 10) +
      '" fill="#ffffff" fill-opacity="0"/>');
    svg.push("</svg>");
    el("decay-chart").innerHTML = svg.join("\n");

    /* Crosshair wiring: snap to the nearest plotted Alive point. */
    (function () {
      var chartSvg = el("decay-chart").querySelector("svg");
      var zone = chartSvg ? chartSvg.querySelector("#xh-zone") : null;
      var tip = el("chart-tip");
      if (!chartSvg || !zone) return;
      var pts = [];
      cohorts.forEach(function (c, i) {
        if (c.n >= 30) pts.push({ i: i, v: (c.aliveK / c.n) * 100, x: x(i), y: y((c.aliveK / c.n) * 100) });
      });
      if (!pts.length) return;
      function hide() {
        var g = chartSvg.querySelector("#xh");
        if (g) g.setAttribute("visibility", "hidden");
        tip.classList.add("hidden");
      }
      zone.addEventListener("pointermove", function (ev) {
        var rect = chartSvg.getBoundingClientRect();
        var scaleX = W / rect.width, scaleY = H / rect.height;
        var px = (ev.clientX - rect.left) * scaleX;
        var best = pts[0];
        pts.forEach(function (p) { if (Math.abs(px - p.x) < Math.abs(px - best.x)) best = p; });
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
        tip.innerHTML = "<strong>" + esc(c.label) + " \u00B7 " + best.v.toFixed(1) + "% alive</strong><br>" +
          "n=" + c.n + " \u00B7 95% CI " + fmtCI(ci);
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
    })();

    /* Legend: the tier swatches reproduce their dash pattern (a solid or
       dashed grey sample), so tiers are identifiable without color. The
       CI band entries show the two nested fills. */
    var DASH_SWATCH = {
      "5 3": "repeating-linear-gradient(90deg, COLOR 0 6px, transparent 6px 10px)",
      "2 3": "repeating-linear-gradient(90deg, COLOR 0 3px, transparent 3px 7px)",
      "7 2 2 2": "repeating-linear-gradient(90deg, COLOR 0 7px, transparent 7px 9px, COLOR 9px 11px, transparent 11px 14px)"
    };
    el("chart-legend").innerHTML = SERIES.map(function (s) {
      var bg = s.dash && DASH_SWATCH[s.dash]
        ? DASH_SWATCH[s.dash].split("COLOR").join(s.color)
        : s.color;
      return '<span><span class="swatch" style="background:' + bg + '"></span>' + esc(s.label) + "</span>";
    }).join("") +
      '<span><span class="swatch" style="background:rgba(0,107,67,0.12)"></span>Alive \u2014 Wilson 95% CI band</span>' +
      '<span><span class="swatch" style="background:rgba(0,107,67,0.28)"></span>Alive \u2014 Wilson 50% CI band (same k, n)</span>' +
      (drawLine ? "" :
      '<span class="legend-note">' + (!gate0Pass
        ? "No curve: Gate 0 failed \u2014 the 0\u20131h/1\u20136h pair is not measurable (Scenario C, \u00A77)."
        : "No curve: only " + measurableCount + " of 5 cohorts have n\u226530.") + "</span>");

    /* Median-age note (F2): points sit at each cohort's measured median
       pool age, computed live above — not at the middle of the labelled
       age range. Rendered from the computed values so it can never go
       stale against a future snapshot. */
    var medianNote = el("median-ages-note");
    if (medianNote) {
      var fmtMedianAge = function (h) {
        if (h < 1) return "\u2248" + Math.round(h * 60) + " min";
        return "\u2248" + h.toFixed(1) + " h";
      };
      medianNote.textContent = "Points are plotted at each cohort\u2019s measured median pool age (" +
        cohorts.map(function (c) { return fmtMedianAge(c.medianAgeHours); }).join(", ") +
        " in this snapshot), not at the middle of the labelled age range \u2014 the wide-bin " +
        "cohorts are thin birth slices at the young edge of their bins (see Methodology).";
    }

    /* Accessible data table with exact values (fallback #1). The final
       column is the Alive share as a bar (0–100%); the precise % + CI
       stays in the Active-Alive column — chart is summary, table is truth. */
    el("decay-table-body").innerHTML = cohorts.map(function (c, ci) {
      var cells = [cohortPctCell(c.aliveK, c.n)];
      TIERS.forEach(function (t) { cells.push(cohortPctCell(c.tierK[t], c.n)); });
      cells.push(cohortPctCell(c.volGt0K, c.n));
      cells.push(barCell(c.n >= 30 ? (c.aliveK / c.n) * 100 : null));
      return '<tr><th scope="row" data-sort="' + ci + '">' + esc(c.label) + '</th><td data-sort="' + c.n + '">' + c.n + "</td>" + cells.join("") + "</tr>";
    }).join("");
    makeSortable(el("decay-table-body").closest("table"));

    /* Per-token note (§5.5): counts, plus % with CI when n>=30; the
       multi-pool example is computed live — the sample's RUMORS example
       (3 pools, alive once) is false on the live snapshot (1 pool, dead). */
    var tokAlive = model.tokenReps.filter(isActiveAlive).length;
    var tokN = model.tokenReps.length;
    var tokNote = "Per-token (max-reserve pool per token): " + tokAlive + " of " + tokN + " tokens alive";
    if (tokN >= 30) {
      var tokCi = wilson(tokAlive, tokN);
      tokNote += " (" + ((tokAlive / tokN) * 100).toFixed(1) + "%, 95% CI " + fmtCI(tokCi) + ")";
    } else {
      tokNote += " — counts only, no % shown (n<30)";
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
      var rows = pools.filter(function (p) { return !venue || (p.dex || "unknown") === venue; });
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

  function renderMethodology(model) {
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
      /* "100" fallback: the live snapshot_note logs a cap of 100 pools/cohort. */

    el("method-sample-sizes").innerHTML = model.cohorts.map(function (c) {
      return "<li><strong>" + esc(c.label) + ":</strong> n=" + c.n +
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

    /* Sensitivity note, computed live (§5.2 B6): boundary volumes among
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
      return "<li><strong>" + esc(c.label) + " cohort:</strong> " +
        (c.n === 0 ? "not measured (n=0) — empty, not thin" : "measured but thin (n=" + c.n + ", % withheld)") +
        " — no percentage, no curve point, no cliff claim from this cohort.</li>";
    });
    var rankedVenues = Object.keys(model.venues).filter(function (d) { return model.venues[d].n >= 30; });
    if (!rankedVenues.length) {
      items.push("<li><strong>Venue ranking:</strong> no venue clears n≥30, so no venue is ranked. " +
        "Pump.fun bonding curve (dex pump-fun) is shown as a pinned benchmark row only.</li>");
    }
    items.push("<li><strong>Within-Pump.fun splits</strong> (bonding-curve vs graduated; Mayhem vs normal; " +
      "dev-buy size): not measurable in this snapshot — the live snapshot does not carry those fields.</li>");
    items.push("<li><strong>Longitudinal follow-up:</strong> not measured — this is one cross-sectional " +
      "snapshot. A second collector run ≥24h later is a repeatability check only, never longitudinal.</li>");
    el("not-measured-list").innerHTML = items.join("");

    /* "Cite this" box (§3). Lists every measured cohort — never claims
       unmeasured cohorts are "not measured" when all five are measured. */
    var cite;
    if (first.n >= 30) {
      var ci0 = wilson(first.aliveK, first.n);
      var measuredCohorts = model.cohorts.filter(function (co) { return co.n >= 30; });
      cite = "In the " + fmtDateUTC(data.generated_at) + " snapshot, " +
        ((first.aliveK / first.n) * 100).toFixed(1) + "% of Solana pools aged " + first.label +
        " were Active-Alive (" + first.aliveK + "/" + first.n + ", Wilson 95% CI " + fmtCI(ci0) +
        "); " + measuredCohorts.slice(1).map(function (co) {
          return ((co.aliveK / co.n) * 100).toFixed(1) + "% at " + co.label +
            " (" + co.aliveK + "/" + co.n + ")";
        }).join(", ") +
        ". Alive = reserve ≥ $1,000 and 24h volume ≥ $10 across ≥ 2 trades.";
    } else {
      cite = "In the " + fmtDateUTC(data.generated_at) + " snapshot, no cohort had n≥30, so no share-alive " +
        "percentage is reported. Alive = reserve ≥ $1,000 and 24h volume ≥ $10 across ≥ 2 trades.";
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
        target.scrollIntoView();
        var heading = target.querySelector("h2");
        if (heading) heading.focus({ preventScroll: true });
        if (history.replaceState) history.replaceState(null, "", this.getAttribute("href"));
      });
    }
  })();

  loadData().then(function (data) {
    if (!data) return; // Error already shown; render nothing.
    var model = buildModel(data);
    renderHero(model);
    renderProvenance(model);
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
          return '<tr><th scope="row" data-sort="' + ci + '">' + esc(c.label) + '</th><td data-sort="' + c.n + '">' + c.n + "</td>" + cells.join("") + "</tr>";
        }).join("");
      } catch (e2) { /* table also failed; the error text above stands. */ }
    }
    renderVenues(model);
    renderExplorer(model);
    renderMethodology(model);
  });
})();
