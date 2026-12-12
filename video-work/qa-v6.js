const {launch,page,sleep}=require('./cdp'); const fs=require('fs');
(async()=>{
  const url='http://127.0.0.1:8767/';
  const {proc,port}=await launch(9341);
  try{
    const pg=await page(port);
    for(const [w,h,mobile,name] of [[1280,800,false,'1280'],[390,844,true,'390'],[360,740,true,'360']]){
      await pg.viewport(w,h,mobile);
      await pg.goto(url); await pg.waitReady(); await sleep(1200);
      const info=JSON.parse(await pg.evalJs(`(()=>{
        const q=s=>{const e=document.querySelector(s);if(!e)return null;const r=e.getBoundingClientRect();return{y:Math.round(r.y+scrollY),h:Math.round(r.height),bottom:Math.round(r.bottom+scrollY)}};
        const nav=[...document.querySelectorAll('.sticky-nav a')].map(a=>{const r=a.getBoundingClientRect();return a.textContent.trim()+':'+Math.round(r.right)});
        return JSON.stringify({
          docH:document.documentElement.scrollHeight,
          overflowX:document.documentElement.scrollWidth-innerWidth,
          header:q('header'), funnel:q('#funnel-chart'), forest:q('#forest-chart'),
          heroWords:document.querySelector('header').innerText.split(/\\s+/).filter(Boolean).length,
          visibleWords:document.body.innerText.split(/\\s+/).filter(Boolean).length,
          statNewborn:document.getElementById('stat-newborn').textContent,
          statNewbornLabel:document.getElementById('stat-newborn-label').textContent,
          forestSource:document.getElementById('forest-source').textContent,
          newbornIntro:document.getElementById('newborn-intro').textContent.slice(0,400),
          agegridIntro:document.getElementById('agegrid-intro').textContent.slice(0,300),
          pooledIntro:(document.getElementById('pooled-sensitivity-intro')||{}).textContent?.slice(0,300),
          navRight:nav,
          scrollablePills:document.querySelectorAll('.table-scroll.is-scrollable').length,
          loadingLeft:(document.body.innerText.match(/loading…|Loading/g)||[]).length
        })})()`));
      console.log(name, JSON.stringify(info,null,1));
      await pg.evalJs(`window.scrollTo(0,0)`); await sleep(400);
      await pg.shot(`/tmp/qa-hero-${name}.png`);
      if(name==='1280'){
        for(const [id,file] of [['#newborn','/tmp/qa-newborn-1280.png'],['#agegrid-heading','/tmp/qa-agegrid-1280.png']]){
          await pg.evalJs(`(()=>{const e=document.querySelector('${id}');window.scrollTo(0,e.getBoundingClientRect().y+scrollY-70)})()`);
          await sleep(500); await pg.shot(file);
        }
      }
    }
    console.log('errors',pg.errors);
  } finally { proc.kill(); }
})().catch(e=>{console.error(e);process.exit(1)});
