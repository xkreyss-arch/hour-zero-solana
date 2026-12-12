const {launch,page,sleep}=require('./cdp'); const fs=require('fs');
(async()=>{
  const url='http://127.0.0.1:8767/';
  const out='remotion/public/shots'; fs.mkdirSync(out,{recursive:true});
  fs.mkdirSync('shots-v6',{recursive:true});
  const {proc,port}=await launch(9342);
  try{
    const pg=await page(port);
    // 1280x720 @1.5x = 1920x1080 image, page text 1.5x larger than a 1920 viewport capture
    await pg.send('Emulation.setDeviceMetricsOverride',{width:1280,height:720,deviceScaleFactor:1.5,mobile:false});
    await pg.goto(url); await pg.waitReady(); await sleep(1200);
    await pg.evalJs(`document.documentElement.style.scrollBehavior='auto';const s=document.createElement('style');s.textContent='*{animation:none!important;transition:none!important}';document.head.appendChild(s);`);
    async function shot(name,expr){ await pg.evalJs(expr); await sleep(650); await pg.shot(`${out}/${name}.png`); console.log('saved',name); }
    const to=(sel,off)=>`(()=>{const e=document.querySelector('${sel}');window.scrollTo(0,e.getBoundingClientRect().y+scrollY-${off})})()`;
    await shot('v6-hero',`window.scrollTo(0,0)`);
    await shot('v6-followup',to('#followup',56));
    await shot('v6-replication',to('#replication',56));
    await shot('v6-newborn',to('#newborn',56));
    await shot('v6-agegrid',to('#agegrid-heading',70));
    await shot('v6-chart',to('#decay',56));
    await shot('v6-sensitivity',`(()=>{const d=document.getElementById('sensitivity-heading').closest('details');d.open=true;const h=[...d.querySelectorAll('h3')].find(e=>/Pooled sensitivity/.test(e.textContent));window.scrollTo(0,h.getBoundingClientRect().y+scrollY-70)})()`);
    await shot('v6-limits',`(()=>{const ds=[...document.querySelectorAll('#methodology details')];const d=ds.find(e=>/cannot prove/.test(e.textContent));d.open=true;window.scrollTo(0,d.getBoundingClientRect().y+scrollY-70)})()`);
    // --- real interaction sequence: open explorer, search CLAV, scroll results ---
    await pg.evalJs(`(()=>{const d=document.getElementById('explorer');d.open=true;const i=document.getElementById('pool-search');window.scrollTo(0,i.getBoundingClientRect().y+scrollY-260);i.focus()})()`);
    await sleep(700);
    let fi=0;
    const frame=async()=>{ await pg.shot(`${out}/v6-interact-${String(fi++).padStart(2,'0')}.png`); };
    await frame(); await sleep(500); await frame();
    for(const ch of 'CLAV'){ await pg.send('Input.insertText',{text:ch}); await sleep(420); await frame(); }
    await sleep(600); await frame();
    await pg.evalJs(`window.scrollBy(0,240)`); await sleep(500); await frame();
    await pg.evalJs(`window.scrollBy(0,240)`); await sleep(500); await frame(); await sleep(500); await frame();
    const cnt=await pg.evalJs(`document.getElementById('pool-count').textContent`);
    console.log('interaction frames',fi,'pool-count:',cnt);
    // --- screenshots/ refresh ---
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
    const nav390=await pg.evalJs(`JSON.stringify([...document.querySelectorAll('.sticky-nav a')].map(a=>a.textContent.trim()+':'+Math.round(a.getBoundingClientRect().right)))`);
    console.log('nav390',nav390);
    await pg.send('Emulation.setDeviceMetricsOverride',{width:360,height:740,deviceScaleFactor:1,mobile:true});
    await pg.goto(url); await pg.waitReady(); await sleep(900);
    await pg.evalJs(`window.scrollTo(0,0)`); await sleep(400); await pg.shot(`${S}/mobile360-hero.png`); console.log('shot mobile360-hero');
    const nav360=await pg.evalJs(`JSON.stringify([...document.querySelectorAll('.sticky-nav a')].map(a=>a.textContent.trim()+':'+Math.round(a.getBoundingClientRect().right)))`);
    console.log('nav360',nav360);
    console.log('errors',pg.errors);
  } finally { proc.kill(); }
})().catch(e=>{console.error(e);process.exit(1)});
