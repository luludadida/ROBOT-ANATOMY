// [INPUT]: check.cjs 离线浏览器、check-supply.cjs 场景和中英文 README
// [OUTPUT]: captureReadme 生成双语整机首图、定帧拆解演示与案例截图
// [POS]: 发布截图生成与完整性校验
// [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
const assert=require('node:assert/strict');
const fs=require('node:fs');
const verifySupply=require('./check-supply.cjs');

module.exports=async function captureReadme(page,click,faults){
  const expected=new Set();
  for(const file of ['README.md','README.zh-CN.md']){
    const links=fs.readFileSync(file,'utf8').matchAll(/\((docs\/[\w-]+\.png)\)/g);
    for(const [,path] of links)expected.add(path);
  }
  const frames=new Map();
  async function capture(name,lang){
    const path='docs/'+name+'.png';
    assert(expected.has(path)&&!frames.has(path),path+' missing or duplicated');
    assert.equal(await page.getAttribute('html','lang'),lang,path);
    assert.equal(await page.title(),'ROBOT ANATOMY',path);
    await page.mouse.move(1,1);
    await page.evaluate(async()=>{
      await document.fonts.ready;
      await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done())));
    });
    const png=await page.screenshot({animations:'disabled'});
    assert.equal(png.readUInt32BE(16),2160,path);
    assert.equal(png.readUInt32BE(20),page.viewportSize().height*1.5,path);
    frames.set(path,png);
    process.stdout.write('Captured '+path+'\n');
  }
  async function captureFilm(name,lang,position,chapter){
    await click('#'+name);
    await page.locator('.film-rail input').evaluate((el,value)=>{
      el.value=value;
      el.dispatchEvent(new Event('input'));
    },position);
    assert.match(await page.innerText('.film-rail b'),chapter);
    await capture(name+(lang==='en'?'-en':''),lang);
    await page.keyboard.press('Escape');
    await page.waitForSelector('.film-rail',{state:'detached'});
  }
  async function restart(){
    await page.reload();
    await page.waitForFunction(()=>window.__g1);
    if(await page.getAttribute('html','lang')==='en')await click('#language');
  }
  await page.setViewportSize({width:1440,height:1000});
  for(const lang of ['zh-CN','en']){
    const en=lang==='en';
    if(en)await click('#language');
    await capture(en?'home-en':'home',lang);
    await captureFilm('robot-film',lang,3.7,en?/Elbows and knees/:/肘部与膝部/);
    await click('#t-drive');
    await captureFilm('drive-film',lang,4.7,en?/Sun gear/:/太阳轮/);
    await click('#bench-close');
    await page.waitForSelector('#app > #stage');
    await click('#start-study');
    await click('[data-start-depth="1"]');
    assert.equal(await page.innerText('.study-finding b'),'48.7°');
    await page.waitForFunction(()=>window.__g1.state.sel.id==='left_knee_joint' &&
      (window.__g1.RJ.find(j=>j.name==='left_knee_joint').q*180/Math.PI).toFixed(1)==='114.6');
    await capture(en?'rise-en':'knee-study',lang);
    await click('#study-close');
    await click('#into-library');
    await click('#section-toggle');
    await page.waitForSelector('#bench-art',{state:'hidden'});
    await capture(en?'cut-en':'motor-section',lang);
    await click('#component-model label:has(input[value="1"])');
    await click('#bench-art [data-piece="1"]');
    await page.locator('#component-angle').evaluate(el=>{
      el.value=360;
      el.dispatchEvent(new Event('input'));
    });
    await page.waitForFunction(()=>document.querySelector('#component-result').textContent.includes('-18.0'));
    await capture(en?'reducer-en':'strain-wave',lang);
    await restart();
  }
  await page.setViewportSize({width:1440,height:920});
  await click('#chain-nav');
  await click('#chain-language');
  await capture('chain-en','en');
  await click('[data-supply-view=vendors]');
  await capture('suppliers-en','en');
  await restart();
  await verifySupply(page,click,async name=>{
    if(['chain','suppliers','minutes','frontier'].includes(name))await capture(name,'zh-CN');
  });
  assert.deepEqual(faults,[]);
  assert.deepEqual(new Set(frames.keys()),expected);
  for(const [path,png] of frames)fs.writeFileSync(path,png);
};
