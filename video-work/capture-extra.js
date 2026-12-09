// Extra shot: "What this data cannot prove" card, for beat 8.
const fs = require('fs');
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
async function getJson(path, method = 'GET') {
  const res = await fetch(`http://127.0.0.1:9222${path}`, { method });
  return res.json();
}
async function main() {
  const target = await getJson(`/json/new?${encodeURIComponent('http://127.0.0.1:8123/')}`, 'PUT');
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  let id = 0; const pending = new Map();
  const send = (m, p = {}) => new Promise((res, rej) => { const i = ++id; pending.set(i, {res, rej}); ws.send(JSON.stringify({id: i, method: m, params: p})); });
  ws.onmessage = (ev) => { const msg = JSON.parse(ev.data); if (msg.id && pending.has(msg.id)) { const {res, rej} = pending.get(msg.id); pending.delete(msg.id); msg.error ? rej(new Error(msg.error.message)) : res(msg.result); } };
  await new Promise(r => ws.onopen = r);
  await send('Page.enable'); await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: 'http://127.0.0.1:8123/' });
  for (let i = 0; i < 30; i++) { await sleep(1000);
    const r = await send('Runtime.evaluate', { expression: `document.getElementById('sample-badge-hero')?.textContent || ''`, returnByValue: true });
    if (/LIVE/.test(r.result.value)) break; }
  await sleep(1200);
  const y = await send('Runtime.evaluate', { expression: `(() => { const h = [...document.querySelectorAll('h3')].find(e => e.textContent.includes('cannot prove')); if (!h) return -1; h.scrollIntoView({block: 'start'}); return h.getBoundingClientRect().top + window.scrollY; })()`, returnByValue: true });
  console.log('cannot-prove y =', y.result.value);
  await send('Runtime.evaluate', { expression: `window.scrollTo(0, ${Math.max(0, y.result.value - 350)})` });
  await sleep(1100);
  const shot = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync('shots-light/v-cannot-prove.png', Buffer.from(shot.data, 'base64'));
  console.log('saved shots-light/v-cannot-prove.png');
  process.exit(0);
}
main().catch(e => { console.error(e); process.exit(1); });
