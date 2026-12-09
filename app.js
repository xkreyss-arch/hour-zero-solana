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
 *  - the curve renders only when >= 3/5 cohorts each have n >= 30; below that,
 *    a single-point marker strip only — no line, no interpolation.
 *  - the line breaks at the last measured cohort; a hatched "unmeasured" band
 *    follows it.
 *
 * No numbers are invented here: every figure is computed from the loaded JSON.
 * The renderer never trusts the snapshot file's `methodology.alive_definition`
 * string for the headline definition: it always renders the canonical
 * Active-Alive definition (§5.2) below, so the page cannot contradict
 * itself even if an older snapshot file carries a stale definition string.
 * Cohort pct_* fields in the file are likewise ignored — Active-Alive is
 * recomputed from the pool rows after dedup by pool address, keeping the
 * last row per address (§5.4/§5.5).
 *
 * Cohort assignment: a pool belongs to the cohort whose
 * [min_pool_created_at, max_pool_created_at] window in the snapshot's
 * cohorts[] array contains its pool_created_at. Those windows ARE the
 * measurement (the collector's megafilter query windows); re-bucketing by
 * exact age at generated_at would move 2 pools across the 1h boundary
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
   * deliberately never displayed: an older snapshot carries the struck
   * legacy definition (volume > $0) and displaying it would contradict
   * the blockquote and chart note on the same page (QA F8). */
  var ACTIVE_ALIVE_DEF =
    "Active-Alive (headline) = reserve_in_usd \u2265 $1,000 AND volume_usd.h24 \u2265 $10 AND tx_count_h24 \u2265 2 at snapshot time.";

  var COHORTS = [
    { id: "0-1h", label: "0–1h", min: 0, max: 1, rep: 0.5 },
    { id: "1-6h", label: "1–6h", min: 1, max: 6, rep: 2.449 },
    { id: "6-24h", label: "6–24h", min: 6, max: 24, rep: 12 },
    { id: "24-168h", label: "1–7d", min: 24, max: 168, rep: 63.5 },
    { id: "168-720h", label: "7–30d", min: 168, max: 720, rep: 347.8 }
  ];

  /* Venue (DEX) -> launchpad, where known. Versioned static map (§5.7).
   * pump-fun and meteora-dbc map; damm-v2 / pumpswap / raydium / orca are
   * unknown / AMM, never a launchpad. */
  var LAUNCHPAD_MAP = {
    "pump-fun": "Pump.fun",
    "meteora-dbc": "Meteora DBC"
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

  /* Wilson 95% score interval (z = 1.96). Returns [lo, hi] as fractions. */
  function wilson(k, n) {
    var z = 1.96, ph = k / n, den = 1 + (z * z) / n;
    var c = (ph + (z * z) / (2 * n)) / den;
    var h = z * Math.sqrt((ph * (1 - ph)) / n + (z * z) / (4 * n * n)) / den;
    return [Math.max(0, c - h), Math.min(1, c + h)];
  }

  function fmtCI(ci) {
    return (ci[0] * 100).toFixed(1) + "–" + (ci[1] * 100).toFixed(1) + "%";
  }

  /* ------------------------------------------------------------------ */
  /* Suppression helpers (§5.4)                                          */
  /* ------------------------------------------------------------------ */

  /* Cohort-level percentage cell. Returns HTML. */
  function cohortPctCell(k, n) {
    if (n === 0) return '<td class="missing">not measured</td>';
    if (n < 10) return '<td class="missing">suppressed (n=' + n + ")</td>";
    if (n < 30) return '<td class="missing">n=' + n + " · % withheld</td>";
    var ci = wilson(k, n);
    return '<td><strong>' + ((k / n) * 100).toFixed(1) + "%</strong>" +
      "<small>n=" + n + " · 95% CI " + fmtCI(ci) + "</small></td>";
  }

  /* Venue-level percentage cell: % only if the venue's n in the cohort >= 10. */
  function venuePctCell(k, n) {
    if (n === 0) return '<td class="missing">not measured</td>';
    if (n < 10) return '<td class="missing">suppressed (n=' + n + ")</td>";
    var ci = wilson(k, n);
    return '<td><strong>' + ((k / n) * 100).toFixed(1) + "%</strong>" +
      "<small>n=" + n + " · 95% CI " + fmtCI(ci) + "</small></td>";
  }

  /* Median cell: only if n >= 10. */
  function medianCell(values, n) {
    if (n === 0) return '<td class="missing">not measured</td>';
    if (n < 10) return '<td class="missing">suppressed (n=' + n + ")</td>";
    return "<td>" + fmtUSD(median(values)) + "</td>";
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
      return {
        id: def.id, label: def.label, min: def.min, max: def.max, rep: def.rep,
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
      data: data, rawCount: rawPools.length, pools: pools,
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
    /* n-dependent bar: ~35pp at n=30, 20pp at n=100 (§7). */
    var bar = nMin >= 100 ? 20 : 20 + 15 * (100 - nMin) / 70;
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

    /* Stat row — never a "—". */
    setText("stat-pools", "n=" + model.pools.length + " pools");
    setText("stat-pools-label", model.rawCount + " raw rows · " + model.uniqueTokens + " tokens");
    setText("stat-cohorts", measurable.length + " of 5");
    setText("stat-age", model.ageRangeSec
      ? model.ageRangeSec[0] + "–" + model.ageRangeSec[1] + "s"
      : "unknown — see README");
    var first = model.cohorts[0];
    if (first && first.n >= 30) {
      var ci = wilson(first.aliveK, first.n);
      setText("stat-alive", ((first.aliveK / first.n) * 100).toFixed(1) + "%");
      setText("stat-alive-label", "Active-Alive at " + first.label + " · n=" + first.n + " · 95% CI " + fmtCI(ci));
    } else if (first && first.n > 0) {
      setText("stat-alive", "n=" + first.n);
      setText("stat-alive-label", "pools at " + first.label + " — % withheld (n<30)");
    } else {
      setText("stat-alive", "not measured");
      setText("stat-alive-label", "Active-Alive at " + first.label);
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
      /* The live snapshot file carries no methodology block; the endpoint
         is named in its snapshot_note and in scripts/collect.py. */
      endpoints = ["GET /onchain/pools/megafilter?networks=solana (CoinGecko Pro API, Analyst plan)"];
    }
    setText("prov-endpoints", endpoints.length ? endpoints.join(" · ") : "unknown — see README");
    el("prov-table-body").innerHTML = model.cohorts.map(function (c) {
      return "<tr><td>" + esc(c.label) + "</td><td>" + c.n + "</td><td>" + esc(c.fetchStatus) + "</td></tr>";
    }).join("");
    if (data.snapshot_note) setText("snapshot-note", data.snapshot_note);
  }

  /* ------------------------------------------------------------------ */
  /* Decay curve: hand-rolled SVG, log-spaced age axis. Curve renders    */
  /* only when >= 3/5 cohorts each have n >= 30; below that, a           */
  /* single-point marker strip only — no line, no interpolation.         */
  /* The line breaks at the last measured cohort; a hatched "unmeasured" */
  /* band follows it. n = 0 is never plotted as 0%.                      */
  /* ------------------------------------------------------------------ */

  var SERIES = [
    { key: "alive", label: "Alive (reserve ≥ $1k + vol ≥ $10, ≥ 2 trades)", color: "#14f195", width: 3 },
    { key: 100, label: "Reserve ≥ $100", color: "#9945ff", width: 1.5 },
    { key: 1000, label: "Reserve ≥ $1,000", color: "#4aa8ff", width: 1.5 },
    { key: 10000, label: "Reserve ≥ $10,000", color: "#ff9f43", width: 1.5 },
    { key: 100000, label: "Reserve ≥ $100,000", color: "#ff6b9d", width: 1.5 }
  ];

  function seriesValue(cohort, s) {
    if (s.key === "alive") return cohort.n >= 30 ? (cohort.aliveK / cohort.n) * 100 : null;
    return cohort.n >= 30 ? (cohort.tierK[s.key] / cohort.n) * 100 : null;
  }

  function renderChart(model) {
    var cohorts = model.cohorts;
    var measurableCount = model.measurable.length;
    var drawLine = measurableCount >= 3;
    var W = 760, H = 400, ML = 56, MR = 20, MT = 26, MB = 52;
    var plotW = W - ML - MR, plotH = H - MT - MB;
    var logMin = Math.log10(0.25), logMax = Math.log10(720);
    function x(i) {
      return ML + ((Math.log10(cohorts[i].rep) - logMin) / (logMax - logMin)) * plotW;
    }
    function y(pct) { return MT + plotH - (pct / 100) * plotH; }

    var svg = [];
    svg.push('<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" ' +
      'aria-label="Share of pools alive by cohort age. ' +
      (drawLine ? "Decay curve across measurable cohorts." : "Single-point marker strip: fewer than 3 cohorts have n of 30 or more, so no curve is drawn.") + '">');
    svg.push('<defs><pattern id="hatch" width="8" height="8" patternTransform="rotate(45)" patternUnits="userSpaceOnUse">' +
      '<rect width="8" height="8" fill="rgba(154,165,184,0.06)"/>' +
      '<line x1="0" y1="0" x2="0" y2="8" stroke="#9aa5b8" stroke-width="1.5" stroke-opacity="0.45"/></pattern></defs>');

    /* Gridlines + y labels (linear 0–100% always). */
    [0, 25, 50, 75, 100].forEach(function (v) {
      svg.push('<line x1="' + ML + '" y1="' + y(v) + '" x2="' + (W - MR) + '" y2="' + y(v) +
        '" stroke="#2a3347" stroke-width="1" stroke-opacity="0.6"/>');
      svg.push('<text x="' + (ML - 8) + '" y="' + (y(v) + 4) + '" fill="#9aa5b8" font-size="12" text-anchor="end">' + v + "%</text>");
    });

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
        '" fill="#9aa5b8" font-size="11" text-anchor="middle">not measured in this snapshot</text>');
    }

    /* X labels + n + "not measured" markers. */
    cohorts.forEach(function (c, i) {
      svg.push('<text x="' + x(i) + '" y="' + (H - 26) + '" fill="#e6e9f0" font-size="13" font-weight="600" text-anchor="middle">' +
        esc(c.label) + "</text>");
      svg.push('<text x="' + x(i) + '" y="' + (H - 10) + '" fill="#9aa5b8" font-size="11" text-anchor="middle">n=' + c.n + "</text>");
      if (c.n === 0) {
        svg.push('<text x="' + x(i) + '" y="' + (MT + 34) + '" fill="#9aa5b8" font-size="11" text-anchor="middle">not measured</text>');
      } else if (c.n < 30) {
        svg.push('<text x="' + x(i) + '" y="' + (MT + 34) + '" fill="#9aa5b8" font-size="11" text-anchor="middle">n=' + c.n + " · % withheld</text>");
      }
    });

    /* Series: in line mode, segments only between consecutive measurable
       cohorts; in strip mode, markers only. */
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
          svg.push('<path d="' + path + '" fill="none" stroke="' + s.color + '" stroke-width="' + s.width +
            '" stroke-linejoin="round" stroke-linecap="round"/>');
        }
      }
      pts.forEach(function (p) {
        var pAnchor = p.i === 0 ? "start" : (p.i === cohorts.length - 1 ? "end" : "middle");
        var pX = p.i === 0 ? x(p.i) + 6 : (p.i === cohorts.length - 1 ? x(p.i) - 6 : x(p.i));
        /* Wilson CI whisker on the Alive series. */
        if (s.key === "alive") {
          var ci = wilson(cohorts[p.i].aliveK, cohorts[p.i].n);
          svg.push('<line x1="' + x(p.i) + '" y1="' + y(ci[0] * 100).toFixed(1) + '" x2="' + x(p.i) +
            '" y2="' + y(ci[1] * 100).toFixed(1) + '" stroke="' + s.color + '" stroke-width="1.5" stroke-opacity="0.7"/>');
          svg.push('<line x1="' + (x(p.i) - 5) + '" y1="' + y(ci[0] * 100).toFixed(1) + '" x2="' + (x(p.i) + 5) +
            '" y2="' + y(ci[0] * 100).toFixed(1) + '" stroke="' + s.color + '" stroke-width="1.5" stroke-opacity="0.7"/>');
          svg.push('<line x1="' + (x(p.i) - 5) + '" y1="' + y(ci[1] * 100).toFixed(1) + '" x2="' + (x(p.i) + 5) +
            '" y2="' + y(ci[1] * 100).toFixed(1) + '" stroke="' + s.color + '" stroke-width="1.5" stroke-opacity="0.7"/>');
        }
        svg.push('<circle cx="' + x(p.i) + '" cy="' + y(p.v) + '" r="4.5" fill="' + s.color + '" stroke="#0d1117" stroke-width="1.5"/>');
        svg.push('<text x="' + pX + '" y="' + (y(p.v) - 10) + '" fill="' + s.color + '" font-size="11" font-weight="700" text-anchor="' + pAnchor + '">' +
          p.v.toFixed(1) + "%</text>");
      });
    });

    svg.push("</svg>");
    el("decay-chart").innerHTML = svg.join("\n");

    el("chart-legend").innerHTML = SERIES.map(function (s) {
      return '<span><span class="swatch" style="background:' + s.color + '"></span>' + esc(s.label) + "</span>";
    }).join("") + (drawLine ? "" :
      '<span class="legend-note">No curve: only ' + measurableCount + ' of 5 cohorts have n≥30.</span>');

    /* Accessible data table with exact values (fallback #1). */
    el("decay-table-body").innerHTML = cohorts.map(function (c) {
      var cells = [cohortPctCell(c.aliveK, c.n)];
      TIERS.forEach(function (t) { cells.push(cohortPctCell(c.tierK[t], c.n)); });
      cells.push(cohortPctCell(c.volGt0K, c.n));
      return "<tr><td>" + esc(c.label) + "</td><td>" + c.n + "</td>" + cells.join("") + "</tr>";
    }).join("");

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
  /* Venue leaderboard: share-vs-survival gap + challenger board.        */
  /* Pump.fun pinned as benchmark row, not ranked; venues ranked only    */
  /* if n >= 30. Full venue table as appendix.                           */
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
      if (n === 0) return '<td class="missing">not measured</td>';
      if (n < 10) return '<td class="missing">n=' + n + " of " + total + "</td>";
      return "<td>" + ((n / total) * 100).toFixed(1) + "%</td>";
    }
    function gapCell(sharePct, alivePct) {
      if (sharePct === null || alivePct === null) return '<td class="missing">n too small</td>';
      var gap = alivePct - sharePct;
      var sign = gap > 0 ? "+" : "";
      return "<td>" + sign + gap.toFixed(1) + " pp</td>";
    }

    function boardRow(v, isBench) {
      var c0 = v.byCohort[first.id];
      var sharePct = v.n >= 10 ? (v.n / total) * 100 : null;
      var alivePct = c0.n >= 10 ? (c0.aliveK / c0.n) * 100 : null;
      var status = isBench ? "benchmark — pinned, not ranked"
        : (v.n >= 30 ? "ranked" : "n too small to rank");
      return "<tr" + (isBench ? ' class="benchmark-row"' : "") + "><td>" + esc(v.dex) + "</td>" +
        "<td>" + esc(launchpad(v.dex)) + "</td>" +
        "<td>" + v.n + "</td>" + shareCell(v.n) +
        venuePctCell(c0.aliveK, c0.n) +
        gapCell(sharePct, alivePct) +
        medianCell(v.pools.map(function (p) { return p.reserve_in_usd; }), v.n) +
        "<td>" + status + "</td></tr>";
    }

    var boardHtml = "";
    if (bench) boardHtml += boardRow(bench, true);
    boardHtml += challengers.map(function (v) { return boardRow(v, false); }).join("");
    if (!boardHtml) {
      boardHtml = '<tr><td colspan="8" class="missing">No venue data in this snapshot.</td></tr>';
    }
    el("venue-board-body").innerHTML = boardHtml;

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
        '<tr><td colspan="9" class="missing">No venue data in this snapshot.</td></tr>';
      return;
    }
    var sorted = venues.slice().sort(function (a, b) { return b.n - a.n || (a.dex < b.dex ? -1 : 1); });
    el("venue-table-body").innerHTML = sorted.map(function (v) {
      var cells = model.cohorts.map(function (co) {
        var entry = v.byCohort[co.id];
        return venuePctCell(entry.aliveK, entry.n);
      }).join("");
      return "<tr><td>" + esc(v.dex) + "</td><td>" + esc(launchpad(v.dex)) + "</td><td>" + v.n + "</td>" +
        cells + medianCell(v.pools.map(function (p) { return p.reserve_in_usd; }), v.n) + "</tr>";
    }).join("");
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
    if (mint) {
      return '<a href="https://solscan.io/token/' + encodeURIComponent(mint) +
        '" target="_blank" rel="noopener">token ↗</a>';
    }
    if (pool.address) {
      return '<a href="https://solscan.io/account/' + encodeURIComponent(pool.address) +
        '" target="_blank" rel="noopener">pool ↗</a>';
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
      rows.sort(function (a, b) {
        switch (sortKey) {
          case "age-desc": return num(b, "age_hours") - num(a, "age_hours");
          case "reserve-desc": return num(b, "reserve_in_usd") - num(a, "reserve_in_usd");
          case "volume-desc": return num(b, "volume_h24_usd") - num(a, "volume_h24_usd");
          case "fdv-desc": return num(b, "fdv_usd") - num(a, "fdv_usd");
          case "change-desc": return num(b, "price_change_h24") - num(a, "price_change_h24");
          case "change-asc": return num(a, "price_change_h24") - num(b, "price_change_h24");
          default: return num(a, "age_hours") - num(b, "age_hours"); // age-asc
        }
      });

      setText("pool-count", rows.length + " of " + pools.length + " unique pools shown (" +
        model.rawCount + " raw rows in snapshot; duplicates by pool address removed, keeping the last row)");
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
        return "<tr>" +
          '<td class="pool-name">' + esc(p.name || "Unnamed pool") +
            (p.pool_created_at ? "<small>created " + esc(p.pool_created_at) + "</small>" : "") + "</td>" +
          "<td>" + esc(p.dex || "unknown") + "</td>" +
          "<td>" + fmtAge(p.age_hours) + "</td>" +
          "<td>" + fmtUSD2(p.reserve_in_usd) + "</td>" +
          "<td>" + fmtUSD2(p.volume_h24_usd) + "</td>" +
          "<td>" + fmtUSD(p.fdv_usd) + "</td>" +
          '<td class="' + chgCls + '">' + fmtSignedPct(chg) + "</td>" +
          '<td class="' + (alive ? "num-alive" : "") + '">' + (alive ? "✓ alive" : "—") + "</td>" +
          "<td>" + solscanLink(p) + "</td>" +
          "</tr>";
      }).join("");
    }

    venueSel.addEventListener("change", draw);
    sortSel.addEventListener("change", draw);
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

    /* Sensitivity table, computed from the deduped pools (§5.5). */
    var first = model.cohorts[0];
    var rows = first.rows;
    function sensRow(label, pred) {
      var k = rows.filter(pred).length, n = rows.length;
      if (n === 0) return "<tr><td>" + label + "</td><td>not measured</td></tr>";
      if (n < 30) return "<tr><td>" + label + "</td><td>" + k + " of " + n + " pools — % withheld (n&lt;30)</td></tr>";
      var ci = wilson(k, n);
      return "<tr><td>" + label + "</td><td><strong>" + ((k / n) * 100).toFixed(1) + "%</strong> (" + k + "/" + n +
        ", 95% CI " + fmtCI(ci) + ")</td></tr>";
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
        "Pump.fun is shown as a pinned benchmark row only.</li>");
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
        el("decay-table-body").innerHTML = model.cohorts.map(function (c) {
          var cells = [cohortPctCell(c.aliveK, c.n)];
          TIERS.forEach(function (t) { cells.push(cohortPctCell(c.tierK[t], c.n)); });
          cells.push(cohortPctCell(c.volGt0K, c.n));
          return "<tr><td>" + esc(c.label) + "</td><td>" + c.n + "</td>" + cells.join("") + "</tr>";
        }).join("");
      } catch (e2) { /* table also failed; the error text above stands. */ }
    }
    renderVenues(model);
    renderExplorer(model);
    renderMethodology(model);
  });
})();
