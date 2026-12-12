const {launch,page,sleep}=require('./cdp'); const fs=require('fs');
(async()=>{
  const url='http://127.0.0.1:8765/'; const out=process.argv[2];
  fs.mkdirSync(out,{recursive:true});
  const {proc,port}=await launch(9334);
  try{
    const pg=await page(port);
    await pg.viewport(1920,1080,false);
    await pg.goto(url); await pg.waitReady(); await sleep(1000);
    await pg.evalJs(`document.documentElement.style.scrollBehavior='auto';const s=document.createElement('style');s.textContent='*{animation:none!important;transition:none!important}';document.head.appendChild(s);`);
    const info=JSON.parse(await pg.evalJs(`(()=>{const q=s=>{const e=document.querySelector(s);if(!e)return null;const r=e.getBoundingClientRect();return{y:r.y+scrollY,h:r.height}};
      return JSON.stringify({docH:document.documentElement.scrollHeight,decay:q('#decay'),followup:q('#followup'),replication:q('#replication'),method:q('#methodology'),
      stat2:document.querySelectorAll('.stat')[1].textContent.trim(),
      live:(document.body.innerText.match(/\\bLIVE\\b/g)||[]).length})})()`));
    console.log(JSON.stringify(info));
    async function shot(name,expr){ await pg.evalJs(expr); await sleep(700); await pg.shot(`${out}/${name}.png`); console.log('saved',name); }
    await shot('v5-hero',`window.scrollTo(0,0)`);
    await shot('v5-chart',`window.scrollTo(0,${info.decay.y-70})`);
    await shot('v5-followup',`window.scrollTo(0,${info.followup.y-70})`);
    await shot('v5-replication',`window.scrollTo(0,${info.replication.y-70})`);
    // sensitivity: open its details
    await shot('v5-sensitivity',`(()=>{const d=document.getElementById('sensitivity-heading').closest('details');d.open=true;const r=d.getBoundingClientRect();window.scrollTo(0,r.y+scrollY-90)})()`);
    await shot('v5-prov',`(()=>{const d=document.getElementById('provenance');d.open=true;const r=d.getBoundingClientRect();window.scrollTo(0,r.y+scrollY-90)})()`);
    await shot('v5-method',`window.scrollTo(0,${info.method.y-70})`);
    await shot('v5-limits',`(()=>{const els=[...document.querySelectorAll('#methodology h3')];const t=els.find(e=>/cannot prove/.test(e.textContent));const r=t.getBoundingClientRect();window.scrollTo(0,r.y+scrollY-110)})()`);
    console.log('errors',pg.errors);
  } finally { proc.kill(); }
})().catch(e=>{console.error(e);process.exit(1)});
