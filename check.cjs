// [INPUT]: Playwright、Chromium 与 docs/index.html
// [OUTPUT]: 离线渲染、双语和运动学回归检查
// [POS]: 浏览器验收入口
// [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const {pathToFileURL} = require('node:url');
const path = require('node:path');
async function verify(){
  const browser = await chromium.launch({args:['--enable-unsafe-swiftshader']});
  try{
    const page=await browser.newPage({viewport:{width:1440,height:920},offline:true,reducedMotion:'reduce'});
    const faults=[];
    page.on('pageerror',e=>{faults.push(e.message);console.error(e);});
    page.on('request',r=>{if(/^https?:/.test(r.url()))faults.push(r.url());});
    page.setDefaultTimeout(12000);
    const click=s=>page.locator(s).click();
    const shot=async name=>{
      if(process.env.G1_SHOTS) await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))));
      if(process.env.G1_SHOTS)await page.screenshot({path:path.join(process.env.G1_SHOTS,name+'.png')});
    };
    const mode=async name=>{
      await click('[data-mode='+name+']');
      await page.waitForFunction(m=>window.__g1.state.mode===m,name);
    };
    await page.goto(pathToFileURL(path.resolve('docs/index.html')).href);
    await page.waitForFunction(()=>window.__g1);
    await shot('home');
    await click('#t-pose');
    await click('#language');
    assert.match(await page.innerText('#pose'),/Left leg/i);
    await click('#language');
    assert.match(await page.innerText('#pose'),/左腿/);
    await click('#t-pose');
    await page.locator('#explode').evaluate(el=>{el.value=0.5;el.dispatchEvent(new Event('input'));});
    assert.equal(await page.innerText('.explode output'),'50%');
    assert.equal(await page.locator('.jrow').count(),29);
    assert.equal(await page.locator('html').getAttribute('lang'),'zh-CN');
    await click('[data-lesson=module]');
    await page.waitForSelector('#inspector .foc');
    assert(await page.evaluate(()=>window.__g1.cam().top>1.1));
    await shot('exploded');
    await page.locator('#explode').evaluate(el=>{el.value=0;el.dispatchEvent(new Event('input'));});
    await shot('module');
    await click('#home');
    await mode('real');
    await click('#try-lab');
    const scrub=async value=>page.locator('#timeline').evaluate((el,v)=>{el.value=v;el.dispatchEvent(new Event('input'));},value);
    const knee=()=>page.evaluate(()=>window.__g1.RJ.find(j=>j.name==='left_knee_joint').q);
    await scrub(500);
    assert.equal(await knee(),2);
    const height=()=>page.locator('#com-height').evaluate(el=>parseInt(el.value));
    const bottom=await height();
    await shot('squat');
    await scrub(0);
    assert((await height())>bottom);
    await scrub(500);
    await page.locator('#depth').evaluate(el=>{el.value=50;el.dispatchEvent(new Event('input'));});
    assert(Math.abs(await knee()-1.15)<1e-6);
    await page.locator('#depth').evaluate(el=>{el.value=100;el.dispatchEvent(new Event('input'));});
    await click('#language');
    assert.equal(await page.locator('#timeline').inputValue(),'500');
    assert.equal(await knee(),2);
    await click('#pins button:nth-child(2)');
    assert.match(await page.innerText('#inspector'),/knee/i);
    await click('#ins-close');
    await click('#walk');
    await scrub(320);
    await click('#play');
    await page.waitForFunction(()=>document.querySelector('#timeline').value!=='320');
    await click('#play');
    await click('#exit-lab');
    await mode('solid');
    await mode('skeleton');
    await page.evaluate(()=>window.__g1.select({kind:'joint',id:'left_knee_joint'}));
    assert.match(await page.innerText('#inspector'),/knee/i);
    await click('#language');
    assert.match(await page.innerText('#inspector'),/左膝/);
    await shot('joint');
    await mode('blueprint');
    await page.evaluate(()=>window.__g1.select({kind:'board',id:'battery'}));
    await shot('board');
    assert.match(await page.innerText('#inspector'),/电池/);
    await click('#language');
    assert.match(await page.innerText('#inspector'),/battery/i);
    await shot('english');
    await click('#language');
    await page.evaluate(()=>{
      const a=window.G1_INFO, b=window.G1_INFO_ZH, g=window.__g1;
      for(const key of Object.keys(a)){
        if(typeof a[key]==='object' && Object.keys(a[key]).sort().join()!==Object.keys(b[key]).sort().join())throw Error('Locale mismatch '+key);
      }
      for(const j of g.RJ)for(const kind of ['joint','module'])g.select({kind,id:j.name});
      for(const l of window.G1_DATA.links)g.select({kind:'link',id:l.name});
      for(const id of Object.keys(b.sensors))g.select({kind:'sensor',id});
      for(const id of Object.keys(b.boards)){
        g.select({kind:'board',id});
        for(const el of document.querySelectorAll('#inspector [data-path]'))g.select({kind:'path',id:el.dataset.path});
      }
    });
    await click('#ins-close');
    await click('#t-about');await click('#about-close');
    await mode('real');
    for(const width of [390,320]){
      await page.setViewportSize({width,height:844});
      await click('#language');
      assert(await page.evaluate(()=>document.querySelector('.tools').getBoundingClientRect().right<=innerWidth));
      await shot('mobile'+width);
      await click('#t-lab');await click('#squat');await scrub(500);
      await shot('mobile-lab'+width);
      await click('#exit-lab');
    }
    await click('#guide');
    await click('[data-lesson=board]');
    await page.waitForSelector('#inspector [data-path]');
    await page.locator('#inspector [data-path]').first().click();
    assert.match(await page.innerText('#inspector'),/线路/);
    assert.deepEqual(faults,[]);
    process.stdout.write('All browser checks passed.\n');
  }finally{await browser.close();}
}
verify().catch(err=>{console.error(err);process.exitCode=1;});
