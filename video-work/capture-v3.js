// Capture v3 frames from current site at 1920x1080 via CDP (port 9222).
// Usage: node capture-v3.js <url> <outDir>
const fs = require('fs');
const CDP_PORT = 9222;
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
async function getJson(path, method = 'GET') {
  const res = await fetch(`http://127.0.0.1:${CDP_PORT}${path}`, { method });
  return res.json();
}
async function main() {
  const url = process.argv[2], outDir = process.argv[3];
  fs.mkdirSync(outDir, { recursive: true });
  const target = await getJson(`/json/new?${encodeURIComponent(url)}`, 'PUT');
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  let id = 0; const pending = new Map();
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const mid = ++id; pending.set(mid, { resolve, reject });
    ws.send(JSON.stringify({ id: mid, method, params }));
  });
  ws.onmessage = (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id); pending.delete(msg.id);
      if (msg.error) reject(new Error(msg.error.message)); else resolve(msg.result);
    }
  };
  await new Promise(r => ws.onopen = r);
  await send('Page.enable'); await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url });
  let ready = false;
  for (let i = 0; i < 40; i++) {
    await sleep(1000);
    const r = await send('Runtime.evaluate', { expression: `JSON.stringify({pools:document.getElementById('stat-pools')?.textContent,finding:document.getElementById('hero-finding-text')?.textContent?.slice(0,120),follow:document.getElementById('followup-intro')?.textContent?.slice(0,80)})`, returnByValue: true });
    const v = JSON.parse(r.result.value); console.log('poll', i, JSON.stringify(v));
    if (v.pools && !/loading/i.test(v.pools) && v.follow && !/loading/i.test(v.follow)) { ready = true; break; }
  }
  if (!ready) throw new Error('site not ready');
  await sleep(2000);
  const info = await send('Runtime.evaluate', { expression: `(() => {
    const q=(s)=>{const el=document.querySelector(s);if(!el)return null;const r=el.getBoundingClientRect();return{x:r.x+scrollX,y:r.y+scrollY,w:r.width,h:r.height}};
    return JSON.stringify({docH:document.documentElement.scrollHeight,chart:q('#decay-chart'),decay:q('#decay'),followup:q('#followup'),followTable:q('#followup-table-body'),replication:q('#replication'),sens:q('#sensitivity-heading'),prov:q('#provenance'),method:q('#methodology'),limits:q('#not-measured-list'),
    liveBadges:[...document.querySelectorAll('body *')].filter(e=>e.children.length===0&&/\\bLIVE\\b/.test(e.textContent)).map(e=>e.textContent.trim().slice(0,60)).slice(0,10),
    heroStats:[...document.querySelectorAll('.stat')].map(e=>e.textContent.trim())});
  })()`, returnByValue: true });
  const L = JSON.parse(info.result.value);
  fs.writeFileSync(`${outDir}/layout.json`, JSON.stringify(L, null, 2));
  console.log(JSON.stringify(L, null, 2));
  await send('Runtime.evaluate', { expression: `document.documentElement.style.scrollBehavior='auto'; const s=document.createElement('style'); s.textContent='*{animation:none!important;transition:none!important}'; document.head.appendChild(s);` });
  async function shot(name, y) {
    await send('Runtime.evaluate', { expression: `window.scrollTo(0, ${Math.max(0, Math.round(y))})` });
    await sleep(900);
    const r = await send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(`${outDir}/${name}.png`, Buffer.from(r.data, 'base64'));
    console.log('saved', name, 'scrollY', Math.round(y));
  }
  await shot('v3-hero', 0);
  await shot('v3-chart', L.decay.y - 30);
  await shot('v3-followup', L.followup.y - 30);
  await shot('v3-replication', L.replication.y - 30);
  await shot('v3-sensitivity', L.sens.y - 120);
  await shot('v3-prov', L.prov.y - 30);
  await shot('v3-method', L.method.y - 30);
  await shot('v3-limits', (L.limits ? L.limits.y : L.method.y + 1200) - 620);
  process.exit(0);
}
main().catch(e => { console.error(e); process.exit(1); });
