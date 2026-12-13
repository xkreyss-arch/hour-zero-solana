/* Hour Zero — Live Pool Checker (browser-side, keyless).
 *
 * Paste a Solana pool address (or token mint): the browser queries only
 * keyless public endpoints -- GeckoTerminal public API first
 * (api.geckoterminal.com/api/v2, Access-Control-Allow-Origin: *), with
 * DexScreener public API (api.dexscreener.com, also ACAO: *) as fallback.
 * No API key of any kind is embedded or sent; the frozen panels on this
 * page remain CoinGecko-API data and are not touched by this checker.
 *
 * Verdict uses the frozen Active-Alive definition: reserve >= $1,000 AND
 * 24h volume >= $10 AND tx_count_h24 >= 2. Reserve/liquidity and volume
 * are the live source's own fields (GeckoTerminal reserve_in_usd /
 * DexScreener liquidity.usd), so a live verdict can differ from a panel
 * verdict for definitional as well as timing reasons -- the source and
 * fetch time are always shown. All rendering is textContent /
 * createElement: API strings are never injected as HTML. */
(function () {
  "use strict";
  var GT = "https://api.geckoterminal.com/api/v2/networks/solana";
  var DS = "https://api.dexscreener.com/latest/dex";
  var BASE58 = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;
  var EXAMPLE = "5YKGbzxj6pu3tvoFXi4hvNfA8hNWKhq7ruFqvsco5kh4"; /* CONCENTRIC / SOL, pumpswap, collected pool */

  function el(id) { return document.getElementById(id); }
  var input = el("live-input"), button = el("live-button"),
      exampleBtn = el("live-example"), status = el("live-status"),
      result = el("live-result");
  if (!input || !button || !status || !result) return;

  var seq = 0, collectedPromise = null;

  function fmtUSD(v) {
    if (v === null || v === undefined || !isFinite(v)) return "not reported";
    if (v !== 0 && Math.abs(v) < 0.01) return "$" + v.toFixed(4);
    return "$" + v.toLocaleString("en-US",
      { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }
  function num(v) {
    var n = (v === null || v === undefined || v === "") ? NaN : Number(v);
    return isFinite(n) ? n : null;
  }
  function ageText(iso) {
    if (!iso) return null;
    var t = Date.parse(iso);
    if (!isFinite(t)) return null;
    var mins = Math.max(0, (Date.now() - t) / 60000);
    var age = mins < 90 ? Math.round(mins) + " min"
      : mins < 2880 ? (mins / 60).toFixed(1) + " h"
      : (mins / 1440).toFixed(1) + " days";
    return new Date(t).toISOString().replace("T", " ").replace(/\.\d+Z$/, " UTC") +
      " (age " + age + ")";
  }
  function mk(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  }
  function link(href, text) {
    var a = mk("a", null, text);
    a.href = href; a.target = "_blank"; a.rel = "noopener";
    return a;
  }

  /* fetch with timeout; resolves {status, json} or rejects {kind} where
   * kind is "network" (offline/CORS/DNS/timeout). HTTP errors resolve so
   * the caller can tell 404 (not found) from 429 (rate-limited). */
  function getJson(url) {
    var ctrl = ("AbortController" in window) ? new AbortController() : null;
    var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, 15000) : null;
    return fetch(url, ctrl ? { signal: ctrl.signal } : undefined)
      .then(function (r) {
        return r.json().catch(function () { return null; })
          .then(function (json) { return { status: r.status, json: json }; });
      })
      .catch(function () { throw { kind: "network" }; })
      .then(function (v) { if (timer) clearTimeout(timer); return v; },
            function (e) { if (timer) clearTimeout(timer); throw e; });
  }

  function gtPool(data, included) {
    var a = data.attributes || {};
    var inc = {};
    (included || []).forEach(function (i) {
      if (i && i.type === "token" && i.attributes) inc[i.attributes.address] = i.attributes;
      if (i && i.type === "dex" && i.attributes) inc["dex:" + i.id] = i.attributes.name;
    });
    var rel = data.relationships || {};
    function relAddr(k) {
      var id = rel[k] && rel[k].data && rel[k].data.id;
      return id ? String(id).replace(/^solana_/, "") : null;
    }
    var base = relAddr("base_token"), quote = relAddr("quote_token");
    var tx = (a.transactions && a.transactions.h24) || {};
    return {
      address: a.address, name: a.name || null,
      baseSymbol: (inc[base] && inc[base].symbol) || null, baseMint: base,
      quoteSymbol: (inc[quote] && inc[quote].symbol) || null,
      venue: inc["dex:" + (rel.dex && rel.dex.data && rel.dex.data.id)] ||
        (rel.dex && rel.dex.data && rel.dex.data.id) || null,
      reserve: num(a.reserve_in_usd),
      volume: num(a.volume_usd && a.volume_usd.h24),
      txCount: (num(tx.buys) === null && num(tx.sells) === null) ? null
        : (num(tx.buys) || 0) + (num(tx.sells) || 0),
      createdAt: a.pool_created_at || null,
      source: "GeckoTerminal public API"
    };
  }
  function dsPool(p) {
    var tx = (p.txns && p.txns.h24) || {};
    return {
      address: p.pairAddress,
      name: ((p.baseToken && p.baseToken.symbol) || "?") + " / " +
            ((p.quoteToken && p.quoteToken.symbol) || "?"),
      baseSymbol: p.baseToken && p.baseToken.symbol,
      baseMint: p.baseToken && p.baseToken.address,
      quoteSymbol: p.quoteToken && p.quoteToken.symbol,
      venue: p.dexId || null,
      reserve: num(p.liquidity && p.liquidity.usd),
      volume: num(p.volume && p.volume.h24),
      txCount: (num(tx.buys) === null && num(tx.sells) === null) ? null
        : (num(tx.buys) || 0) + (num(tx.sells) || 0),
      createdAt: p.pairCreatedAt ? new Date(p.pairCreatedAt).toISOString() : null,
      source: "DexScreener public API (GeckoTerminal fallback)"
    };
  }
  function topByReserve(list) {
    return list.slice().sort(function (x, y) {
      return (y.reserve === null ? -1 : y.reserve) - (x.reserve === null ? -1 : x.reserve);
    })[0];
  }

  /* Returns {pool, viaMint, nPools} or throws {kind: notfound|ratelimit|network|http} */
  function lookup(addr) {
    var sawRateLimit = false;
    function gt() {
      return getJson(GT + "/pools/" + addr + "?include=base_token,quote_token,dex")
        .then(function (r) {
          if (r.status === 200 && r.json && r.json.data)
            return { pool: gtPool(r.json.data, r.json.included), viaMint: false, nPools: 1 };
          if (r.status === 429) { sawRateLimit = true; return null; }
          if (r.status !== 404) return null; /* other HTTP: try token route, then fallback */
          /* Not a pool address -- maybe a token mint. */
          return getJson(GT + "/tokens/" + addr + "/pools?include=base_token,quote_token,dex")
            .then(function (r2) {
              if (r2.status === 429) { sawRateLimit = true; return null; }
              if (r2.status === 200 && r2.json && r2.json.data && r2.json.data.length) {
                var pools = r2.json.data.map(function (d) { return gtPool(d, r2.json.included); });
                return { pool: topByReserve(pools), viaMint: true, nPools: pools.length };
              }
              return null;
            });
        })
        .catch(function () { return null; }); /* network: fall through to DexScreener */
    }
    function ds() {
      return getJson(DS + "/pairs/solana/" + addr).then(function (r) {
        if (r.status === 429) { sawRateLimit = true; return null; }
        var pairs = r.json && (r.json.pairs || (r.json.pair ? [r.json.pair] : null));
        if (r.status === 200 && pairs && pairs.length)
          return { pool: dsPool(pairs[0]), viaMint: false, nPools: 1 };
        return getJson(DS + "/tokens/" + addr).then(function (r2) {
          if (r2.status === 429) { sawRateLimit = true; return null; }
          var ps = (r2.json && r2.json.pairs || []).filter(function (p) {
            return p.chainId === "solana";
          });
          if (r2.status === 200 && ps.length) {
            var pools = ps.map(dsPool);
            return { pool: topByReserve(pools), viaMint: true, nPools: pools.length };
          }
          return null;
        });
      });
    }
    return gt().then(function (hit) {
      if (hit) return hit;
      return ds().then(function (hit2) {
        if (hit2) return hit2;
        throw { kind: sawRateLimit ? "ratelimit" : "notfound" };
      }, function () {
        throw { kind: sawRateLimit ? "ratelimit" : "network" };
      });
    });
  }

  /* Collected-index comparison: same static search index the collected
   * search uses, loaded lazily once. Failure here never blocks the live
   * verdict -- it just omits the comparison. */
  function collectedMatch(addr, mint) {
    if (!collectedPromise) {
      collectedPromise = fetch("data/collected-search.json")
        .then(function (r) { if (!r.ok) throw new Error("http"); return r.json(); })
        .catch(function () { collectedPromise = null; return null; });
    }
    return collectedPromise.then(function (index) {
      if (!index || !index.pools) return null;
      var c = {};
      index.columns.forEach(function (name, i) { c[name] = i; });
      var best = null;
      index.pools.forEach(function (row) {
        if (row[c.address] === addr || (mint && row[c.base_token_id] === mint &&
            row[c.address] === addr)) best = row;
      });
      if (!best) return null;
      return {
        symbol: best[c.symbol], venue: best[c.last_dex],
        reserve: num(best[c.reserve_in_usd]), volume: num(best[c.volume_h24_usd]),
        tx: best[c.tx_count_h24], alive: best[c.active_alive_last],
        observations: best[c.observations],
        lastSeen: best[c.last_seen_at]
          ? new Date(best[c.last_seen_at] * 1000).toISOString() : null
      };
    });
  }

  function barRow(label, valueText, pass) {
    var li = mk("li", "live-bar " + (pass === null ? "live-bar--unknown"
      : pass ? "live-bar--pass" : "live-bar--fail"));
    li.appendChild(mk("span", "live-bar-mark",
      pass === null ? "?" : pass ? "PASS" : "FAIL"));
    li.appendChild(mk("span", null, label + ": " + valueText));
    return li;
  }

  function render(hit, fetchedAt) {
    var p = hit.pool;
    var bars = [
      { label: "Reserve ≥ $1,000", text: fmtUSD(p.reserve),
        pass: p.reserve === null ? null : p.reserve >= 1000 },
      { label: "24h volume ≥ $10", text: fmtUSD(p.volume),
        pass: p.volume === null ? null : p.volume >= 10 },
      { label: "Trades 24h ≥ 2",
        text: p.txCount === null ? "not reported" : String(p.txCount),
        pass: p.txCount === null ? null : p.txCount >= 2 }
    ];
    var alive = bars.every(function (b) { return b.pass === true; });
    var unknown = bars.some(function (b) { return b.pass === null; });

    result.textContent = "";
    var card = mk("article", "live-card");
    var head = mk("h3", null, (p.name || ((p.baseSymbol || "?") + " / " +
      (p.quoteSymbol || "?"))) + (p.venue ? " · " + p.venue : ""));
    card.appendChild(head);
    var verdict = mk("p", "live-verdict " + (alive ? "live-verdict--alive" : "live-verdict--dead"),
      alive ? "ACTIVE-ALIVE now (all three bars pass)"
        : unknown ? "NOT ACTIVE-ALIVE on reported data (a bar is unreported — see below)"
        : "NOT ACTIVE-ALIVE now");
    card.appendChild(verdict);
    var ul = mk("ul", "live-bars");
    bars.forEach(function (b) { ul.appendChild(barRow(b.label, b.text, b.pass)); });
    card.appendChild(ul);

    var meta = mk("p", "live-meta");
    if (hit.viaMint) meta.appendChild(mk("span", null,
      "That was a token mint: showing its largest-reserve pool of " +
      hit.nPools + " pool(s) found. "));
    var created = ageText(p.createdAt);
    meta.appendChild(mk("span", null,
      "Pool created " + (created || "not reported") + ". "));
    meta.appendChild(mk("span", null, "Live via " + p.source +
      ", fetched " + fetchedAt + " from your browser (no API key). " +
      "Reserve/volume are that source's fields, not the frozen panels' " +
      "CoinGecko fields, so values can differ slightly by definition."));
    card.appendChild(meta);

    var addr = mk("p", "live-addr");
    addr.appendChild(mk("span", null, "Pool "));
    addr.appendChild(mk("code", null, p.address || ""));
    addr.appendChild(mk("span", null, " · "));
    if (p.address) addr.appendChild(link(
      "https://solscan.io/account/" + encodeURIComponent(p.address), "Solscan pool"));
    if (p.baseMint) {
      addr.appendChild(mk("br"));
      addr.appendChild(mk("span", null, "Mint "));
      addr.appendChild(mk("code", null, p.baseMint));
      addr.appendChild(mk("span", null, " · "));
      addr.appendChild(link(
        "https://solscan.io/token/" + encodeURIComponent(p.baseMint), "Solscan token"));
    }
    card.appendChild(addr);
    var cmp = mk("p", "live-compare", "Checking Hour Zero's collected index…");
    card.appendChild(cmp);
    result.appendChild(card);

    collectedMatch(p.address, p.baseMint).then(function (m) {
      if (!m) {
        cmp.textContent = "Not in Hour Zero's collected index — it was not in " +
          "our collected slices (that absence proves nothing about the pool).";
        return;
      }
      var was = m.alive === 1 ? "Active-Alive" : m.alive === 0 ? "not Active-Alive"
        : "status not measurable";
      cmp.textContent = "In Hour Zero's collected index (" + m.observations +
        " observation(s), last seen " +
        (m.lastSeen ? m.lastSeen.replace("T", " ").replace(/\.\d+Z$/, " UTC") : "unknown") +
        ", venue " + (m.venue || "unknown") + "): reserve " + fmtUSD(m.reserve) +
        ", 24h volume " + fmtUSD(m.volume) + ", trades " +
        (m.tx === null || m.tx === undefined ? "unknown" : m.tx) + " — " + was +
        " at last observation. Collected panels are CoinGecko-API data; the " +
        "live figures above are not.";
    });
  }

  function check(addr) {
    var my = ++seq;
    addr = (addr || "").trim();
    result.textContent = "";
    if (!BASE58.test(addr)) {
      status.textContent = "That is not a Solana address: expected 32–44 " +
        "base58 characters (a pool address or token mint). Nothing was queried.";
      return;
    }
    button.disabled = true;
    status.textContent = "Checking live via GeckoTerminal public API " +
      "(DexScreener fallback)…";
    var fetchedAt = new Date().toISOString().replace("T", " ")
      .replace(/\.\d+Z$/, " UTC");
    lookup(addr).then(function (hit) {
      if (my !== seq) return;
      button.disabled = false;
      status.textContent = "";
      render(hit, fetchedAt);
    }, function (err) {
      if (my !== seq) return;
      button.disabled = false;
      status.textContent = err && err.kind === "ratelimit"
        ? "Rate-limited by the public APIs (HTTP 429). Wait a minute and retry — " +
          "no verdict is shown rather than a guessed one."
        : err && err.kind === "network"
        ? "Network error: neither public API could be reached from your browser " +
          "(offline, DNS, or a blocker). No verdict is shown."
        : "Not found: neither GeckoTerminal nor DexScreener indexes a Solana " +
          "pool or token at that address. It may be too new, de-indexed, or " +
          "not a pool/mint. No verdict is shown.";
    });
  }

  button.addEventListener("click", function () { check(input.value); });
  input.addEventListener("keydown", function (ev) {
    if (ev.key === "Enter") { ev.preventDefault(); check(input.value); }
  });
  if (exampleBtn) exampleBtn.addEventListener("click", function () {
    input.value = EXAMPLE;
    check(EXAMPLE);
  });
})();
