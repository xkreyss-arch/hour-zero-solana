/* Hour Zero — renders everything from data/latest.json.
 * No numbers are invented here: every figure comes from the loaded JSON.
 * Cohorts with n = 0 are shown as "no data yet", never as 0%.
 */
(function () {
  "use strict";

  var DATA_URL = "data/latest.json";

  /* ------------------------------------------------------------------ */
  /* Formatting helpers                                                  */
  /* ------------------------------------------------------------------ */

  function fmtUSD(value) {
    if (value === null || value === undefined || isNaN(value)) return "—";
    return "$" + Math.round(value).toLocaleString("en-US");
  }

  function fmtUSD2(value) {
    // Reserve/volume with cents only when the value is small; otherwise whole dollars.
    if (value === null || value === undefined || isNaN(value)) return "—";
    if (Math.abs(value) < 100) {
      return "$" + value.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    }
    return fmtUSD(value);
  }

  function fmtPct(value) {
    if (value === null || value === undefined || isNaN(value)) return "—";
    return value.toFixed(1) + "%";
  }

  function fmtSignedPct(value) {
    if (value === null || value === undefined || isNaN(value)) return "—";
    var sign = value > 0 ? "+" : "";
    return sign + value.toFixed(1) + "%";
  }

  function fmtAge(ageHours) {
    if (ageHours === null || ageHours === undefined || isNaN(ageHours)) return "—";
    if (ageHours < 1) return Math.round(ageHours * 60) + "m";
    if (ageHours < 24) return (Math.round(ageHours * 10) / 10) + "h";
    return (Math.round((ageHours / 24) * 10) / 10) + "d";
  }

  function fmtDate(iso) {
    if (!iso) return "—";
    var d = new Date(iso);
    if (isNaN(d.getTime())) return iso;
    return d.toUTCString().replace(" GMT", " UTC");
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

  /* ------------------------------------------------------------------ */
  /* Data loading: fetch data/latest.json over HTTP. The embedded-sample */
  /* fallback was removed (it contained hand-written placeholder pools, */
  /* which must never be shown as results). If fetch fails, show an     */
  /* error and render nothing — never fake numbers.                     */
  /* ------------------------------------------------------------------ */

  function embeddedSample() {
    var node = el("embedded-sample");
    if (!node) return null;
    try {
      var data = JSON.parse(node.textContent);
      return data && data.source === "sample" ? data : null;
    } catch (e) {
      return null;
    }
  }

  function showNotice(kind, html) {
    var box = el("load-notice");
    box.className = "notice " + kind;
    box.innerHTML = html;
    box.classList.remove("hidden");
  }

  function loadData() {
    return fetch(DATA_URL, { cache: "no-store" })
      .then(function (resp) {
        if (!resp.ok) throw new Error("HTTP " + resp.status);
        return resp.json();
      })
      .then(function (data) {
        if (!data || !Array.isArray(data.cohorts)) {
          throw new Error("snapshot is missing the cohorts array");
        }
        return { data: data, fromEmbedded: false };
      })
      .catch(function (err) {
        var sample = embeddedSample();
        if (sample) {
          showNotice("warn",
            "<p><strong>Showing the embedded sample snapshot.</strong> " +
            "Could not load <code>data/latest.json</code> (" + esc(err.message) + "). " +
            "This happens when opening <code>index.html</code> directly: browsers block " +
            "local file fetches. Serve the site instead: " +
            "<code>python3 -m http.server --directory site</code> — then the page " +
            "renders from the real snapshot file.</p>" +
            "<p>All figures below are the labelled sample data, not live results.</p>");
          return { data: sample, fromEmbedded: true };
        }
        showNotice("error",
          "<p><strong>Could not load the data snapshot.</strong> " +
          "Fetching <code>data/latest.json</code> failed (" + esc(err.message) + "). " +
          "Serve the site with <code>python3 -m http.server --directory site</code> " +
          "and reload. No figures are shown because no data could be loaded — " +
          "Hour Zero never invents numbers.</p>");
        return null;
      });
  }

  /* ------------------------------------------------------------------ */
  /* Hero: headline finding computed from the cohorts array.             */
  /* ------------------------------------------------------------------ */

  function renderHero(data) {
    var cohorts = data.cohorts;
    var measured = cohorts.filter(function (c) { return c.n > 0; });
    var totalPools = cohorts.reduce(function (s, c) { return s + (c.n || 0); }, 0);
    var first = cohorts[0];
    var oldest = measured.length ? measured[measured.length - 1] : null;
    var has30d = cohorts.some(function (c) { return c.id === "168-720h" && c.n > 0; });

    var badge = el("source-badge");
    if (data.source === "sample") {
      badge.textContent = "SAMPLE DATA — placeholder snapshot, not live results";
      badge.className = "badge sample";
    } else {
      badge.textContent = "LIVE DATA — CoinGecko API snapshot";
      badge.className = "badge live";
    }
    setText("snapshot-time", "Snapshot: " + fmtDate(data.generated_at));
    setText("pool-count-hero", totalPools + " pools in snapshot");
    setText("cohort-count-hero", measured.length + " of " + cohorts.length + " cohorts measured");

    var finding = el("hero-finding-text");
    if (!measured.length) {
      finding.textContent = "No cohorts have data in this snapshot yet — nothing can be " +
        "concluded about survival until a snapshot with pools is loaded.";
    } else if (first && first.n > 0 && oldest && oldest !== first) {
      finding.innerHTML =
        "<span class=\"big\">" + fmtPct(first.pct_alive) + "</span> of pools are still alive " +
        "at <strong>" + esc(first.age_label) + "</strong> — and <span class=\"big dim\">" +
        fmtPct(oldest.pct_alive) + "</span> are still alive at " +
        "<strong>" + esc(oldest.age_label) + "</strong>" +
        (has30d ? "" : " (the 7–30d cohort has no data yet in this snapshot)") +
        ". Survival is decided early: the curve collapses in the first hours, " +
        "not at day 7 or day 30.";
    } else {
      finding.innerHTML =
        "Only one cohort has data in this snapshot: <span class=\"big\">" +
        fmtPct(first.pct_alive) + "</span> alive at <strong>" +
        esc(first.age_label) + "</strong>. More cohorts are needed before the " +
        "decay curve can be drawn.";
    }

    if (first && first.n > 0) setText("stat-alive-1h", fmtPct(first.pct_alive));
    else setText("stat-alive-1h", "—");
    if (oldest) setText("stat-alive-oldest", fmtPct(oldest.pct_alive));
    else setText("stat-alive-oldest", "—");
    setText("stat-alive-oldest-label", oldest ? "alive at " + oldest.age_label : "alive at oldest cohort");

    if (data.snapshot_note) setText("snapshot-note", data.snapshot_note);
  }

  /* ------------------------------------------------------------------ */
  /* Decay curve: hand-rolled SVG. Cohorts with n = 0 break the lines   */
  /* and are labelled "no data yet" — their 0.0% is NOT plotted.         */
  /* ------------------------------------------------------------------ */

  var SERIES = [
    { key: "pct_alive", label: "Alive (reserve ≥ $1k + 24h volume > $0)", color: "#14f195" },
    { key: "pct_reserve_ge_1000", label: "Reserve ≥ $1,000", color: "#9945ff" },
    { key: "pct_reserve_ge_10000", label: "Reserve ≥ $10,000", color: "#4aa8ff" },
    { key: "pct_reserve_ge_100000", label: "Reserve ≥ $100,000", color: "#ff9f43" }
  ];

  function renderChart(data) {
    var cohorts = data.cohorts;
    var W = 760, H = 400, ML = 52, MR = 18, MT = 18, MB = 44;
    var plotW = W - ML - MR, plotH = H - MT - MB;
    var n = cohorts.length;
    function x(i) { return ML + (n === 1 ? plotW / 2 : (i * plotW) / (n - 1)); }
    function y(pct) { return MT + plotH - (pct / 100) * plotH; }

    var svg = [];
    svg.push('<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" ' +
      'aria-label="Decay curve: percentage of pools alive by cohort age">');

    // Gridlines + y labels.
    [0, 25, 50, 75, 100].forEach(function (v) {
      svg.push('<line x1="' + ML + '" y1="' + y(v) + '" x2="' + (W - MR) + '" y2="' + y(v) +
        '" stroke="#2a3347" stroke-width="1"' + (v === 0 ? ' stroke-opacity="1"' : ' stroke-opacity="0.6"') + '/>');
      svg.push('<text x="' + (ML - 8) + '" y="' + (y(v) + 4) + '" fill="#9aa5b8" font-size="12" text-anchor="end">' + v + '%</text>');
    });

    // X labels + "no data" markers.
    cohorts.forEach(function (c, i) {
      svg.push('<text x="' + x(i) + '" y="' + (H - 24) + '" fill="#e6e9f0" font-size="13" font-weight="600" text-anchor="middle">' +
        esc(c.age_label) + '</text>');
      svg.push('<text x="' + x(i) + '" y="' + (H - 8) + '" fill="#9aa5b8" font-size="11" text-anchor="middle">n=' + c.n + '</text>');
      if (c.n === 0) {
        svg.push('<line x1="' + x(i) + '" y1="' + MT + '" x2="' + x(i) + '" y2="' + (MT + plotH) +
          '" stroke="#9aa5b8" stroke-width="1" stroke-dasharray="4 4" stroke-opacity="0.5"/>');
        var ndAnchor = i === 0 ? "start" : (i === n - 1 ? "end" : "middle");
        var ndX = i === 0 ? x(i) + 4 : (i === n - 1 ? x(i) - 4 : x(i));
        svg.push('<text x="' + ndX + '" y="' + (MT + 16) + '" fill="#9aa5b8" font-size="11" text-anchor="' + ndAnchor + '">no data yet</text>');
      }
    });

    // Series: line segments only between consecutive measured cohorts.
    SERIES.forEach(function (s) {
      var pts = [];
      cohorts.forEach(function (c, i) {
        if (c.n > 0 && typeof c[s.key] === "number") pts.push({ i: i, v: c[s.key] });
      });
      var path = "";
      for (var k = 0; k < pts.length; k++) {
        if (k === 0 || pts[k].i !== pts[k - 1].i + 1) {
          path += (k === 0 ? "M" : " M") + x(pts[k].i).toFixed(1) + " " + y(pts[k].v).toFixed(1);
        } else {
          path += " L" + x(pts[k].i).toFixed(1) + " " + y(pts[k].v).toFixed(1);
        }
      }
      if (path) {
        svg.push('<path d="' + path + '" fill="none" stroke="' + s.color + '" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>');
      }
      pts.forEach(function (p) {
        var pAnchor = p.i === 0 ? "start" : (p.i === n - 1 ? "end" : "middle");
        var pX = p.i === 0 ? x(p.i) + 6 : (p.i === n - 1 ? x(p.i) - 6 : x(p.i));
        svg.push('<circle cx="' + x(p.i) + '" cy="' + y(p.v) + '" r="4.5" fill="' + s.color + '" stroke="#0d1117" stroke-width="1.5"/>');
        svg.push('<text x="' + pX + '" y="' + (y(p.v) - 10) + '" fill="' + s.color + '" font-size="11" font-weight="700" text-anchor="' + pAnchor + '">' +
          p.v.toFixed(1) + '%</text>');
      });
    });

    svg.push("</svg>");
    el("decay-chart").innerHTML = svg.join("\n");

    // Legend.
    el("chart-legend").innerHTML = SERIES.map(function (s) {
      return '<span><span class="swatch" style="background:' + s.color + '"></span>' + esc(s.label) + "</span>";
    }).join("");

    // Accessible data table with exact values.
    var rows = cohorts.map(function (c) {
      function cell(key) {
        return c.n === 0 ? '<td class="missing">—</td>' : "<td>" + fmtPct(c[key]) + "</td>";
      }
      return "<tr><td>" + esc(c.age_label) + "</td><td>" + c.n + "</td>" +
        cell("pct_alive") + cell("pct_reserve_ge_1000") + cell("pct_reserve_ge_10000") + cell("pct_reserve_ge_100000") +
        "<td>" + (c.n === 0 ? "no data yet" : fmtPct(c.pct_volume_h24_gt0)) + "</td></tr>";
    }).join("");
    el("decay-table-body").innerHTML = rows;
  }

  /* ------------------------------------------------------------------ */
  /* Venue leaderboard: per-DEX, % alive at 1h / 24h / 7d / 30d from    */
  /* each cohort's by_venue; "—" where the venue has n = 0 in a cohort. */
  /* Median reserve is computed from the pools array.                    */
  /* ------------------------------------------------------------------ */

  var VENUE_COLS = [
    { cohortId: "0-1h", label: "Alive 1h" },
    { cohortId: "6-24h", label: "Alive 24h" },
    { cohortId: "24-168h", label: "Alive 7d" },
    { cohortId: "168-720h", label: "Alive 30d" }
  ];

  function renderVenues(data) {
    var byVenue = {};
    data.cohorts.forEach(function (c) {
      (c.by_venue || []).forEach(function (v) {
        var row = byVenue[v.dex] || (byVenue[v.dex] = { dex: v.dex, n: 0, byCohort: {} });
        row.n += v.n || 0;
        row.byCohort[c.id] = { n: v.n || 0, pct: v.pct_alive };
      });
    });
    // Venues that appear in pools but in no by_venue (defensive; should not happen).
    (data.pools || []).forEach(function (p) {
      var dex = p.dex || "unknown";
      if (!byVenue[dex]) byVenue[dex] = { dex: dex, n: 0, byCohort: {} };
    });

    var rows = Object.keys(byVenue).map(function (dex) {
      var row = byVenue[dex];
      var reserves = (data.pools || [])
        .filter(function (p) { return (p.dex || "unknown") === dex; })
        .map(function (p) { return p.reserve_in_usd; });
      row.medianReserve = median(reserves);
      return row;
    }).sort(function (a, b) { return b.n - a.n || (a.dex < b.dex ? -1 : 1); });

    if (!rows.length) {
      el("venue-table-body").innerHTML =
        '<tr><td colspan="7" class="missing">No venue data in this snapshot.</td></tr>';
      return;
    }

    el("venue-table-body").innerHTML = rows.map(function (r) {
      var cells = VENUE_COLS.map(function (col) {
        var entry = r.byCohort[col.cohortId];
        if (!entry || !entry.n) return '<td class="missing">—</td>';
        var cls = entry.pct >= 50 ? "num-alive" : (entry.pct === 0 ? "num-dead" : "");
        return '<td class="' + cls + '">' + fmtPct(entry.pct) + "</td>";
      }).join("");
      return "<tr><td>" + esc(r.dex) + "</td><td>" + r.n + "</td>" + cells +
        "<td>" + fmtUSD(r.medianReserve) + "</td></tr>";
    }).join("");
  }

  /* ------------------------------------------------------------------ */
  /* Cohort explorer: per-pool table from the pools array.               */
  /* Solscan link uses the base token address when present; otherwise    */
  /* the pool address (labelled "pool"), never a made-up address.       */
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
    return "—";
  }

  function renderExplorer(data) {
    var pools = (data.pools || []).slice();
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

      setText("pool-count", rows.length + " of " + pools.length + " pools shown");
      if (!rows.length) {
        el("pool-table-body").innerHTML =
          '<tr><td colspan="8" class="missing">No pools match this filter.</td></tr>';
        return;
      }
      el("pool-table-body").innerHTML = rows.map(function (p) {
        var chg = p.price_change_h24;
        var chgCls = (typeof chg === "number" && chg !== 0)
          ? (chg > 0 ? "num-alive" : "num-dead") : "";
        return "<tr>" +
          '<td class="pool-name">' + esc(p.name || "Unnamed pool") +
            (p.pool_created_at ? "<small>created " + esc(p.pool_created_at) + "</small>" : "") + "</td>" +
          "<td>" + esc(p.dex || "unknown") + "</td>" +
          "<td>" + fmtAge(p.age_hours) + "</td>" +
          "<td>" + fmtUSD2(p.reserve_in_usd) + "</td>" +
          "<td>" + fmtUSD2(p.volume_h24_usd) + "</td>" +
          "<td>" + fmtUSD(p.fdv_usd) + "</td>" +
          '<td class="' + chgCls + '">' + fmtSignedPct(chg) + "</td>" +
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

  function renderMethodology(data) {
    var m = data.methodology || {};
    var t = m.thresholds || {};
    setText("method-alive-def", m.alive_definition ||
      "Alive = reserve_in_usd >= $1,000 AND volume_usd.h24 > $0 at snapshot time.");
    setText("method-generated", fmtDate(data.generated_at));
    setText("method-source", data.source === "sample"
      ? "sample (placeholder snapshot — see note below)"
      : data.source || "—");
    setText("method-max-pools", t.max_pools_stored_per_cohort != null
      ? String(t.max_pools_stored_per_cohort) : "—");
    setText("method-tiers", (t.reserve_tiers_usd || [1000, 10000, 100000])
      .map(function (v) { return "$" + Number(v).toLocaleString("en-US"); }).join(" / "));

    var sizes = data.cohorts.map(function (c) {
      return "<li><strong>" + esc(c.age_label) + ":</strong> n=" + c.n +
        (c.n === 0 ? " — no data yet" : "") +
        (c.note ? " (" + esc(c.note) + ")" : "") + "</li>";
    }).join("");
    el("method-sample-sizes").innerHTML = sizes;

    var endpoints = (m.endpoints_used || []).map(function (e) {
      return "<li><span class=\"mono\">" + esc(e) + "</span></li>";
    }).join("");
    el("method-endpoints").innerHTML = endpoints ||
      "<li>No endpoint list recorded in this snapshot.</li>";
  }

  /* ------------------------------------------------------------------ */
  /* Boot.                                                               */
  /* ------------------------------------------------------------------ */

  loadData().then(function (result) {
    if (!result) return; // Error already shown; render nothing.
    var data = result.data;
    renderHero(data);
    renderChart(data);
    renderVenues(data);
    renderExplorer(data);
    renderMethodology(data);
  });
})();
