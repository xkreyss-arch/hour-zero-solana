const {launch,page,sleep}=require('./cdp'); const fs=require('fs');
// v7 reframe: capture 1280x612 @1.5x = 1920x918, exactly the image area above
// the caption strip in Beat.tsx (IMG_H=918). v6 captured 1280x720 and
// objectFit:cover truncated the bottom ~15% (table rows / x-axis cut).
// Scroll offsets chosen from measured geometry so cited rows/axes are in frame.
(async()=>{
  const url='http://127.0.0.1:8767/';
  const out='remotion/public/shots'; fs.mkdirSync(out,{recursive:true});
  const {proc,port}=await launch(9344);
  try{
    const pg=await page(port);
    await pg.send('Emulation.setDeviceMetricsOverride',{width:1280,height:612,deviceScaleFactor:1.5,mobile:false});
    await pg.goto(url); await pg.waitReady(); await sleep(1200);
    await pg.evalJs(`document.documentElement.style.scrollBehavior='auto';const s=document.createElement('style');s.textContent='*{animation:none!important;transition:none!important}';document.head.appendChild(s);`);
    async function shot(name,expr){ await pg.evalJs(expr); await sleep(650); await pg.shot(`${out}/${name}.png`); console.log('saved',name); }
    const to=(sel,off)=>`(()=>{const e=document.querySelector('${sel}');window.scrollTo(0,e.getBoundingClientRect().y+scrollY-${off})})()`;
    await shot('v7-hero',`window.scrollTo(0,0)`);
    await shot('v7-heroforest',`window.scrollTo(0,240)`);
    // follow-up table (561px tall) fills the frame: all cohort rows visible
    await shot('v7-followup',to('#followup table',20));
    // newborn table (600px): both windows + pooled + scheduled rows visible
    await shot('v7-newborn',to('#newborn table',10));
    // venue-split paragraph with pooled table row above it
    await shot('v7-venue',to('#newborn-venue-split',293));
    await shot('v7-agegrid',to('#agegrid-heading',15));
    await shot('v7-replication',to('#replication table',20));
    // decay chart incl. x-axis labels (chart 491px, source line below)
    await shot('v7-chart',to('#decay .chart-card',22));
    // sensitivity pooled table is 853px tall (cells wrap): zoom page to 0.7
    // for this shot so every definition row (+9.8 / 0.0 / -3.1) fits one frame
    await pg.evalJs(`(()=>{const d=document.getElementById('sensitivity-heading').closest('details');d.open=true;document.body.style.zoom='0.7'})()`);
    await sleep(600);
    const sensGeom=await pg.evalJs(`(()=>{const t=document.getElementById('pooled-sensitivity-body').closest('table');const r=t.getBoundingClientRect();return JSON.stringify({tableY:Math.round(r.y+scrollY),tableH:Math.round(r.height),rows:t.rows.length})})()`);
    console.log('sensitivity geometry zoom0.7',sensGeom);
    await shot('v7-sensitivity',`(()=>{const t=document.getElementById('pooled-sensitivity-body').closest('table');window.scrollTo(0,t.getBoundingClientRect().y+scrollY-8)})()`);
    await pg.evalJs(`document.body.style.zoom=''`); await sleep(500);
    // limits: the actual "cannot prove" card (match summary text exactly;
    // v6 showed the AfterLaunch/MemeFees comparison cards instead)
    await shot('v7-limits',`(()=>{const ds=[...document.querySelectorAll('#methodology details')];const d=ds.find(e=>e.querySelector('summary').textContent.includes('cannot prove'));d.open=true;window.scrollTo(0,d.getBoundingClientRect().y+scrollY-16)})()`);
    // --- interaction sequence: open explorer, search CLAV, scroll results ---
    await pg.evalJs(`(()=>{const d=document.getElementById('explorer');d.open=true;const i=document.getElementById('pool-search');window.scrollTo(0,i.getBoundingClientRect().y+scrollY-200);i.focus()})()`);
    await sleep(700);
    let fi=0;
    const frame=async()=>{ await pg.shot(`${out}/v7-interact-${String(fi++).padStart(2,'0')}.png`); };
    await frame(); await sleep(500); await frame();
    for(const ch of 'CLAV'){ await pg.send('Input.insertText',{text:ch}); await sleep(420); await frame(); }
    await sleep(600); await frame();
    await pg.evalJs(`window.scrollBy(0,240)`); await sleep(500); await frame();
    await pg.evalJs(`window.scrollBy(0,240)`); await sleep(500); await frame(); await sleep(500); await frame();
    const cnt=await pg.evalJs(`document.getElementById('pool-count').textContent`);
    console.log('interaction frames',fi,'pool-count:',cnt);
    // --- screenshots/ refresh (desktop + mobile) ---
    const S='../screenshots';
    await pg.send('Emulation.setDeviceMetricsOverride',{width:1280,height:800,deviceScaleFactor:1,mobile:false});
    await pg.goto(url); await pg.waitReady(); await sleep(1000);
    await pg.evalJs(`document.documentElement.style.scrollBehavior='auto'`);
    async function sshot(name,expr){ await pg.evalJs(expr); await sleep(550); await pg.shot(`${S}/${name}.png`); console.log('shot',name); }
    await sshot('desktop-hero',`window.scrollTo(0,0)`);
    await sshot('desktop-followup',to('#followup',56));
    await sshot('desktop-newborn',to('#newborn',56));
    await sshot('desktop-replication',to('#replication',56));
    await sshot('desktop-chart',to('#decay',56));
    await sshot('desktop-explorer',`(()=>{const d=document.getElementById('explorer');d.open=true;window.scrollTo(0,d.getBoundingClientRect().y+scrollY-56)})()`);
    await pg.send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});
    await pg.goto(url); await pg.waitReady(); await sleep(900);
    await pg.evalJs(`window.scrollTo(0,0)`); await sleep(400); await pg.shot(`${S}/mobile-hero.png`); console.log('shot mobile-hero');
    await pg.send('Emulation.setDeviceMetricsOverride',{width:360,height:740,deviceScaleFactor:1,mobile:true});
    await pg.goto(url); await pg.waitReady(); await sleep(900);
    await pg.evalJs(`window.scrollTo(0,0)`); await sleep(400); await pg.shot(`${S}/mobile360-hero.png`); console.log('shot mobile360-hero');
    await pg.evalJs(to('#newborn',56)); await sleep(500); await pg.shot(`${S}/mobile360-newborn.png`); console.log('shot mobile360-newborn');
    await pg.evalJs(to('#agegrid-heading',70)); await sleep(500); await pg.shot(`${S}/mobile360-agegrid.png`); console.log('shot mobile360-agegrid');
    console.log('errors',pg.errors);
  } finally { proc.kill(); }
})().catch(e=>{console.error(e);process.exit(1)});
