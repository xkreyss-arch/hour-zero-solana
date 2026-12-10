// Capture driver for the NEW light-theme site at 1920x1080.
// Polls until the hero badge reads LIVE and stat values are populated,
// then takes the same viewport shots as the v1 capture (cdp-shots.js).
// Usage: node capture-light.js <url> <outDir>   (Chrome on CDP port 9222)
const fs = require('fs');
const CDP_PORT = 9222;
const sleep = (ms) => new Promise(r => setTimeout(r, ms));

async function getJson(path, method = 'GET') {
  const res = await fetch(`http://127.0.0.1:${CDP_PORT}${path}`, { method });
  return res.json();
}

async function main() {
  const url = process.argv[2];
  const outDir = process.argv[3];
  fs.mkdirSync(outDir, { recursive: true });
  const target = await getJson(`/json/new?${encodeURIComponent(url)}`, 'PUT');
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  let id = 0;
  const pending = new Map();
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const mid = ++id;
    pending.set(mid, { resolve, reject });
    ws.send(JSON.stringify({ id: mid, method, params }));
  });
  ws.onmessage = (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) reject(new Error(msg.error.message)); else resolve(msg.result);
    }
  };
  await new Promise(r => ws.onopen = r);
  await send('Page.enable');
  await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url });
  // wait for LIVE render: hero badge must contain LIVE and stat-pools a number
  let ready = false;
  for (let i = 0; i < 30; i++) {
    await sleep(1000);
    const r = await send('Runtime.evaluate', { expression: `(() => { const b = document.getElementById('sample-badge-hero')?.textContent || ''; const p = document.getElementById('stat-pools')?.textContent || ''; return JSON.stringify({badge: b, pools: p}); })()`, returnByValue: true });
    const v = JSON.parse(r.result.value);
    console.log('poll', i, JSON.stringify(v));
    if (/LIVE/.test(v.badge) && /n=\d+/.test(v.pools)) { ready = true; break; }
  }
  if (!ready) throw new Error('site did not reach LIVE state in 30s');
  await sleep(1500);
  const info = await send('Runtime.evaluate', {
    expression: `(() => {
      const q = (s) => { const el = document.querySelector(s); if (!el) return null; const r = el.getBoundingClientRect(); return {x: r.x + window.scrollX, y: r.y + window.scrollY, w: r.width, h: r.height}; };
      return JSON.stringify({
        docH: document.documentElement.scrollHeight,
        hero: q('header.site-header'),
        provenance: q('#provenance'),
        provTable: q('#prov-table-body'),
        decay: q('#decay'),
        decayChart: q('#decay-chart'),
        decayTable: q('#decay-table-body'),
        venues: q('#venues'),
        venueBoard: q('#venue-board-body'),
        methodology: q('#methodology'),
        sensitivity: q('#sensitivity-body'),
        notMeasured: q('#not-measured-list'),
        badgeHero: document.getElementById('sample-badge-hero')?.textContent,
        finding: document.getElementById('hero-finding-text')?.textContent,
        pools: document.getElementById('stat-pools')?.textContent,
        fetchChip: document.getElementById('fetch-chip')?.textContent,
        cannotProve: (() => { const h = Array.from(document.querySelectorAll('h3')).find(x => x.textContent.includes('cannot prove')); if (!h) return null; const r = h.closest('div').getBoundingClientRect(); return {x: r.x + window.scrollX, y: r.y + window.scrollY, w: r.width, h: r.height}; })()
      });
    })()`, returnByValue: true
  });
  const layout = JSON.parse(info.result.value);
  fs.writeFileSync(`${outDir}/layout.json`, JSON.stringify(layout, null, 2));
  console.log(JSON.stringify(layout, null, 2));

  await send('Runtime.evaluate', { expression: `document.documentElement.style.scrollBehavior = 'auto'` });
  async function viewportShot(name, scrollY) {
    await send('Runtime.evaluate', { expression: `window.scrollTo(0, ${scrollY})` });
    await sleep(1100);
    const r = await send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(`${outDir}/${name}.png`, Buffer.from(r.data, 'base64'));
    console.log('saved', name);
  }
  const L = layout;
  await viewportShot('v-hero', 0);
  await viewportShot('v-decay', Math.max(0, L.decayChart.y - 260));
  await viewportShot('v-table', Math.max(0, L.decayTable.y - 150));
  await viewportShot('v-venues', Math.max(0, L.venueBoard.y - 350));
  await viewportShot('v-method-top', Math.max(0, L.methodology.y - 60));
  await viewportShot('v-method', Math.max(0, L.sensitivity.y - 450));
  await viewportShot('v-limits', Math.max(0, L.notMeasured.y - 650));
  await viewportShot('v-prov', Math.max(0, L.provenance.y - 60));
  await viewportShot('v-prov-table', Math.max(0, L.provTable.y - 300));
  if (L.cannotProve) await viewportShot('v-cannot-prove', Math.max(0, L.cannotProve.y - 250));
  process.exit(0);
}
main().catch(e => { console.error(e); process.exit(1); });
