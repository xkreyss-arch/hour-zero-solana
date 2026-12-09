// capture one extra frame: "What this data cannot prove" card
const fs = require('fs');
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
async function getJson(path, method='GET'){ const r = await fetch(`http://127.0.0.1:9222${path}`, {method}); return r.json(); }
async function main(){
  const target = await getJson(`/json/new?${encodeURIComponent('http://localhost:8124/')}`, 'PUT');
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  let id=0; const pending=new Map();
  const send=(m,p={})=>new Promise((res,rej)=>{const i=++id;pending.set(i,{res,rej});ws.send(JSON.stringify({id:i,method:m,params:p}));});
  ws.onmessage=(ev)=>{const msg=JSON.parse(ev.data);if(msg.id&&pending.has(msg.id)){const{res,rej}=pending.get(msg.id);pending.delete(msg.id);msg.error?rej(new Error(msg.error.message)):res(msg.result);}};
  await new Promise(r=>ws.onopen=r);
  await send('Page.enable'); await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride',{width:1920,height:1080,deviceScaleFactor:1,mobile:false});
  await send('Page.navigate',{url:'http://localhost:8124/'});
  for(let i=0;i<30;i++){ await sleep(1000); const r=await send('Runtime.evaluate',{expression:`document.getElementById('stat-alive')?.textContent||'?'`,returnByValue:true}); if(r?.result?.value && !/loading/i.test(r.result.value)) break; }
  await sleep(1200);
  const info = await send('Runtime.evaluate',{expression:`(()=>{const q=s=>{const el=document.querySelector(s);if(!el)return null;const r=el.getBoundingClientRect();return{y:r.y+window.scrollY,h:r.height};};return JSON.stringify({nm:q('#not-measured-list')});})()`,returnByValue:true});
  const L=JSON.parse(info.result.value);
  await send('Runtime.evaluate',{expression:`document.documentElement.style.scrollBehavior='auto'`});
  await send('Runtime.evaluate',{expression:`window.scrollTo(0, ${L.nm.y - 250})`});
  await sleep(1100);
  const shot = await send('Page.captureScreenshot',{format:'png'});
  fs.writeFileSync('./shots3/v-cannot-prove.png', Buffer.from(shot.data,'base64'));
  console.log('saved v-cannot-prove, nm.y=', L.nm.y);
  process.exit(0);
}
main().catch(e=>{console.error(e);process.exit(1);});
