// Minimal CDP driver: launch headless chromium, run a page function, screenshots.
const {spawn} = require('child_process'); const fs=require('fs');
const CHROME = process.env.HOME + '/.cache/ms-playwright/chromium-1187/chrome-linux/chrome';
const sleep = ms => new Promise(r=>setTimeout(r,ms));
async function launch(port){
  const proc = spawn(CHROME, ['--headless=new','--no-sandbox','--disable-gpu','--disable-dev-shm-usage',
    `--remote-debugging-port=${port}`,'--remote-debugging-address=127.0.0.1','about:blank'],
    {stdio:['ignore','pipe','pipe']});
  let err=''; proc.stderr.on('data',d=>err+=d);
  for(let i=0;i<50;i++){ try{ const r=await fetch(`http://127.0.0.1:${port}/json/version`); if(r.ok) return {proc,port}; }catch(e){} await sleep(200); }
  throw new Error('chrome launch failed: '+err.slice(-500));
}
async function page(port, url){
  const t = await (await fetch(`http://127.0.0.1:${port}/json/new?${encodeURIComponent('about:blank')}`,{method:'PUT'})).json();
  const ws = new WebSocket(t.webSocketDebuggerUrl);
  let id=0; const pending=new Map(); const events=[];
  ws.onmessage = ev=>{ const m=JSON.parse(ev.data);
    if(m.id && pending.has(m.id)){ const p=pending.get(m.id); pending.delete(m.id);
      m.error?p.reject(new Error(JSON.stringify(m.error))):p.resolve(m.result); }
    else if(m.method) events.push(m); };
  await new Promise(r=>ws.onopen=r);
  const send=(method,params={})=>new Promise((resolve,reject)=>{const mid=++id;pending.set(mid,{resolve,reject});ws.send(JSON.stringify({id:mid,method,params}));});
  await send('Page.enable'); await send('Runtime.enable'); await send('Log.enable'); await send('Network.enable');
  const errors=[];
  const origOn = ws.onmessage;
  ws.onmessage = ev=>{ const m=JSON.parse(ev.data);
    if(m.method==='Runtime.consoleAPICalled' && m.params.type==='error') errors.push('console: '+JSON.stringify(m.params.args).slice(0,300));
    if(m.method==='Runtime.exceptionThrown') errors.push('exception: '+JSON.stringify(m.params.exceptionDetails).slice(0,300));
    if(m.method==='Log.entryAdded' && m.params.entry.level==='error') errors.push('log: '+m.params.entry.text.slice(0,300));
    if(m.method==='Network.loadingFailed') errors.push('netfail: '+m.params.errorText);
    origOn(ev); };
  async function evalJs(expr){ const r=await send('Runtime.evaluate',{expression:expr,returnByValue:true,awaitPromise:true});
    if(r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails).slice(0,500)); return r.result.value; }
  async function goto(u){ await send('Page.navigate',{url:u}); await sleep(500); }
  async function waitReady(){ for(let i=0;i<40;i++){ const v=await evalJs(`(()=>{const f=document.getElementById('hero-finding-text');const r=document.getElementById('replication-intro');return JSON.stringify({f:f?f.textContent.slice(0,60):null,r:r?r.textContent.slice(0,60):null})})()`);
    const o=JSON.parse(v); if(o.f && !/Loading/.test(o.f) && o.r && !/Loading/.test(o.r)) return o; await sleep(500);} throw new Error('not ready'); }
  async function shot(path){ const r=await send('Page.captureScreenshot',{format:'png'}); fs.writeFileSync(path,Buffer.from(r.data,'base64')); }
  async function viewport(w,h,mobile=false){ await send('Emulation.setDeviceMetricsOverride',{width:w,height:h,deviceScaleFactor:1,mobile}); }
  return {send,evalJs,goto,waitReady,shot,viewport,errors,close:()=>ws.close()};
}
module.exports={launch,page,sleep};
