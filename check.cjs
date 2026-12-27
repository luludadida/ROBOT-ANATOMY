// [INPUT]: Playwright、Chromium、独立部件、传动模型与 docs/index.html
// [OUTPUT]: 三栏工作台、线性图标、折叠与专注还原、近景与连续拆解、检索、产业链来源、报价、准入评分与评审导出、离线、双语、四种传动与制造、低位起身评审、深蹲任务、部件导览、单件查看、动态剖切、路径播放、动作联动与闭环误差回归检查
// [POS]: 浏览器验收入口
// [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const {pathToFileURL} = require('node:url');
const path = require('node:path');
function verifyDrive(){
  const three=require('node:fs').readFileSync(path.join(__dirname,'vendor/three.min.js'),'utf8');
  const T=require('node:vm').runInNewContext(three+'\nTHREE');
  const code=require('node:fs').readFileSync(path.join(__dirname,'src/drive.js'),'utf8');
  const drive=require('node:vm').runInNewContext(code+'\ncreateDrive()',{
    T,lin:hex=>new T.Color(hex).convertSRGBToLinear()
  });
  const [board,stator,rotor,sun,planets,ring,carrier]=drive.parts;
  const near=(a,b)=>assert(Math.abs(a-b)<1e-9, a+' != '+b);
  assert.equal(planets.children.length,3);
  const start=planets.children[0].rotation.x;
  for(const spread of [0,.5,1]){
    for(const angle of [0,.9,2*Math.PI,8*Math.PI]){
      drive.update(spread,angle,3);
      for(const fixed of [board,stator,ring])near(fixed.rotation.x,0);
      near(rotor.rotation.x,angle);
      near(sun.rotation.x,angle);
      near(carrier.rotation.x,angle/4);
      near(planets.rotation.x,carrier.rotation.x);
      for(const planet of planets.children)near(planet.rotation.x+planets.rotation.x-start,-angle/2);
    }
  }
  const source=['component-kit','strain-wave','roller-screw','transducers'].map(name=>
    require('node:fs').readFileSync(path.join(__dirname,'src',name+'.js'),'utf8')).join('\n');
  const models=require('node:vm').runInNewContext(source+`
    [buildMotor,buildStrainWave,buildRollerScrew,buildEncoder,buildForceSensor].map(build=>{
      const kit=createComponentKit();
      return {...kit,...build(kit)};
    })`,{T,drive,tr:(_,en)=>en,lin:hex=>new T.Color(hex).convertSRGBToLinear()});
  const [motor,wave,screw,encoder,sensor]=models;
  for(const m of models)m.update(0,0,0);
  const origin=screw.parts[4].position.x;
  const flange=sensor.parts[3],rest=flange.position.clone();
  for(const t of [.25,1,2]){
    for(const m of models)m.update(t,0,0);
    const angle=2*Math.PI*t;
    motor.parts.forEach((p,i)=>near(p.rotation.x,i<2?0:angle));
    near(wave.parts[1].rotation.x,-angle/20);
    near(wave.parts[2].rotation.x,0);
    near(screw.parts[4].position.x-origin,.6*t);
    near(encoder.parts[1].rotation.x,angle);
  }
  let previous,edges=0;
  for(let degree=0;degree<=720;degree++){
    const [a,b,count]=encoder.readout(degree/360).match(/\d+/g).map(Number);
    if(previous)edges+=Math.abs(previous[0]-a)+Math.abs(previous[1]-b);
    assert.equal(count,edges);
    previous=[a,b];
  }
  assert.equal(edges,192);
  for(let axis=0;axis<6;axis++){
    sensor.update(.25,0,axis);
    if(axis<3)assert(flange.position.getComponent(axis)>rest.getComponent(axis));
    else assert(flange.rotation.toArray()[axis-3]>0);
    sensor.update(0,0,axis);
    near(flange.position.distanceTo(rest),0);
    near(flange.quaternion.w,1);
  }
  process.stdout.write('Five component models passed.\n');
  process.stdout.write('Drive geometry checks passed.\n');
}
verifyDrive();
async function verify(){
  const browser = await chromium.launch({args:['--enable-unsafe-swiftshader']});
  try{
    const page=await browser.newPage({viewport:{width:1440,height:920},offline:true,reducedMotion:'reduce'});
    const faults=[];
    page.on('console',msg=>{if(msg.type()==='error'&&msg.text().includes('Shader Error'))faults.push(msg.text());});
    page.on('pageerror',e=>{faults.push(e.message);console.error(e);});
    page.on('request',r=>{if(/^https?:/.test(r.url()))faults.push(r.url());});
    page.setDefaultTimeout(12000);
    const click=s=>page.locator(s).click();
    const shot=async name=>{
      if(process.env.G1_SHOTS)await page.mouse.move(1,1);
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
    const checkIcons=async selector=>assert(await page.evaluate(selector=>{
      const buttons=[...document.querySelectorAll(selector)];
      return buttons.length>0&&buttons.every(b=>{
        const icons=b.querySelectorAll(':scope > svg.line-icon');
        return icons.length===1&&icons[0].getAttribute('stroke-width')==='1.5'&&
          icons[0].getAttribute('aria-hidden')==='true'&&icons[0].querySelector('path').getTotalLength()>0;
      });
    },selector),selector);
    await checkIcons('#sections button,#layout-tools button,#catalog-toggle,#reset-view');
    await page.setViewportSize({width:768,height:850});
    await page.waitForFunction(()=>document.querySelector('#stage-tools').getBoundingClientRect().right<=
      document.querySelector('#inspector').getBoundingClientRect().left);
    await page.setViewportSize({width:1440,height:920});
    await click('#start-study');
    assert.equal(await page.innerText('.study-finding b'),'48.7°');
    const kneeDeg=()=>page.evaluate(()=>+(window.__g1.RJ.find(j=>j.name==='left_knee_joint').q*180/Math.PI).toFixed(1));
    await click('[data-start-depth="0.5"]');
    assert.equal(await kneeDeg(),65.9);
    await click('[data-start-depth="1"]');
    assert.equal(await kneeDeg(),114.6);
    await shot('study');
    await page.locator('#rise-time').press('End');
    assert.equal(await kneeDeg(),17.2);
    await page.locator('#rise-time').press('Home');
    await click('[data-study-joint="2"]');
    assert.equal(await page.evaluate(()=>window.__g1.state.sel.id),'left_ankle_pitch_joint');
    await click('#study-path');
    assert.equal(await page.getAttribute('[data-route="3"]','aria-pressed'),'true');
    await click('#bench-close');
    await page.waitForSelector('#app canvas');
    await click('#study-next');
    assert.equal(await page.evaluate(()=>window.__g1.state.sel.id),'left_knee_joint');
    assert.equal(await page.innerText('#angle-now'),'114.6°');
    await shot('profile');
    await click('#study-drive');
    await page.waitForSelector('#bench[open]');
    await click('#bench-close');
    await page.waitForSelector('#app canvas');
    await click('#study-compare');
    await click('#cmp-exit');
    await click('[data-verify="torque"]');
    assert.deepEqual(await page.locator('.ev-list [data-grade]').evaluateAll(nodes=>nodes.map(n=>n.dataset.grade)),['A','C','D','?','?']);
    assert.match(await page.getAttribute('.ev-list a','href'),/deeb607f3a8945/);
    await shot('evidence-study');
    await click('#study-next');
    await page.fill('#review-payload','2.5');
    await page.fill('#review-seconds','1.8');
    await page.fill('#review-criteria','Repeat x 5');
    await click('[data-review-id="scenario"]');
    await page.locator('#review-notes').pressSequentially('G1 1234');
    assert.equal(await page.evaluate(()=>window.__g1.state.mode),'real');
    await shot('review');
    await click('#language');
    assert.equal(await page.inputValue('#review-notes'),'G1 1234');
    assert.match(await page.innerText('#review-progress'),/Discussed 1/);
    const downloaded=page.waitForEvent('download');
    await click('#review-export');
    const report=require('node:fs').readFileSync(await (await downloaded).path(),'utf8');
    for(const value of ['G1 1234','2.5','1.8','Repeat x 5','48.7°','4:1','Unknown','[x]','deeb607f3a8945'])assert(report.includes(value),value);
    assert.equal(await page.inputValue('#review-seconds'),'1.8');
    await click('#study-sheet');
    await click('#knee-study-link');
    await click('[data-study-step=scene]');
    await page.setViewportSize({width:320,height:760});
    for(const step of ['scene','profile','evidence','review']){
      await click('[data-study-step='+step+']');
      assert(await page.evaluate(()=>document.querySelector('#inspector').scrollWidth<=document.querySelector('#inspector').clientWidth+1),step);
      await shot('study-mobile-'+step);
    }
    await page.setViewportSize({width:1440,height:920});
    await click('#language');
    await click('#study-close');
    await click('#reset-view');
    await page.reload();
    await page.waitForFunction(()=>window.__g1);
    await click('#start-study');
    await click('[data-study-step=review]');
    assert.equal(await page.inputValue('#review-notes'),'G1 1234');
    await click('#study-close');
    await click('#reset-view');
    await click('#into-library');
    const selectModel=i=>page.selectOption('#component-model',String(i));
    const setAngle=async degrees=>{
      await page.locator('#component-angle').evaluate((el,n)=>{
        el.value=n;
        el.dispatchEvent(new Event('input'));
      },degrees);
    };
    for(const [i,count] of [4,3,5,4,4].entries()){
      await selectModel(i);
      assert.equal(await page.locator('#bench-art [data-piece]').count(),count);
      await click('#bench-art [data-piece="1"]');
      await setAngle(i===4?90:360);
      await page.waitForFunction(s=>document.querySelector('#component-result').textContent.includes(s),
        ['360°','-18.0°','5.0 mm','96','+100%'][i]);
      await shot('component'+i);
      await click('#section-toggle');
      assert(await page.isVisible('#section-axis'));
      await page.waitForSelector('#bench-art',{state:'hidden'});
      await shot('section'+i);
      await checkIcons('.bench-top button,#bench-reset,#section-toggle,#component-play');
      if(i===0){
        await page.locator('#bench-field canvas').click();
        assert.match(await page.innerText('#piece-info'),/转子轮毂/);
        await click('#solo-part');
        await click('#component-play');
        await page.waitForFunction(()=>+document.querySelector('#component-angle').value>360);
        assert.equal(await page.getAttribute('#component-play svg','data-glyph'),'pause');
        await click('#component-play');
        await page.waitForSelector('#component-play [data-glyph=play]',{state:'attached'});
        await click('#solo-part');
        await setAngle(360);
      }
      await page.selectOption('#section-axis',String(i%2));
      await page.locator('#section-offset').press('ArrowRight');
      assert.equal(await page.innerText('#section-value'),'1%');
      await click('#section-flip');
      await click('#bench-language');
      assert.equal(await page.getAttribute('#section-flip','aria-pressed'),'true');
      assert.equal(await page.inputValue('#section-offset'),'1');
      await click('#bench-language');
      await click('#section-toggle');
      await page.waitForSelector('#bench-art',{state:'visible'});
      await click('#solo-part');
      await page.waitForSelector('#bench-art',{state:'hidden'});
      await click('#solo-part');
      await click('#component-assemble');
      await page.waitForFunction(()=>document.querySelector('#component-percent').textContent==='0%');
      await shot('assembled'+i);
      await click('#component-assemble');
      await click('#component-play');
      await page.waitForFunction(n=>+document.querySelector('#component-angle').value>n,i===4?90:360);
      await click('#component-play');
    }
    await click('[data-axis="5"]');
    await click('#bench-language');
    await page.waitForFunction(()=>document.querySelector('#component-result').textContent.includes('Mz demo'));
    await click('#bench-language');
    await click('#bench-close');
    await page.waitForSelector('#app canvas');
    await page.locator('#inspector').evaluate(e=>e.scrollTop=0);

    assert.deepEqual(await page.locator('.dist-row b').allTextContents(),['14','12','3']);
    assert.equal(await page.locator('#swatches,[data-pick]').count(),0);
    assert.equal(await page.evaluate(()=>getComputedStyle(document.querySelector('#inspector')).backgroundColor),'rgb(255, 255, 255)');
    assert.equal(await page.locator('#catalog [data-kind=module]').count(),29);
    assert(await page.evaluate(()=>{
      const [left,stage,right]=['catalog','stage','inspector'].map(id=>document.getElementById(id).getBoundingClientRect());
      return left.right<=stage.left+1 && stage.right<=right.left+1 && stage.width>600;
    }));
    await click('#catalog [data-id=left_knee_joint]');
    await page.waitForSelector('#angle-now');
    await page.waitForSelector('#locator span');
    await shot('desk');
    const orbitState=()=>page.evaluate(()=>{
      const g=window.__g1;
      return [...g.cam().position.toArray(),...g.controls.target.toArray(),g.cam().zoom];
    });
    const before=await orbitState();
    await click('#inspect-drive');
    await page.waitForSelector('#bench[open]');
    assert.equal(await page.inputValue('#separation'),'100');
    await click('#bench-close');
    await page.waitForSelector('#app > #stage');
    await shot('closeup');
    await click('#inspect-near');
    await page.waitForFunction(()=>window.__g1.cam().position.distanceTo(window.__g1.controls.target)>2.8);
    const after=await orbitState();
    assert(before.every((value,i)=>Math.abs(value-after[i])<1e-5));
    assert.equal(await page.evaluate(()=>window.__g1.state.sel.id),'left_knee_joint');
    await page.emulateMedia({reducedMotion:'no-preference'});
    await click('#inspect-drive');
    await page.waitForFunction(()=>{
      const scale=document.querySelector('#separation');
      return scale && +scale.value>0 && +scale.value<100;
    });
    await page.waitForFunction(()=>document.querySelector('#spread-val').value==='100%');
    await page.emulateMedia({reducedMotion:'reduce'});
    await click('#bench-close');
    await page.waitForSelector('#app > #stage');
    await click('#inspect-near');
    await page.waitForFunction(()=>window.__g1.cam().position.distanceTo(window.__g1.controls.target)>2.8);
    await click('#density');
    await click('#fold-left');
    await shot('brief');
    assert.equal((await page.locator('#catalog').boundingBox()).width,50);
    await click('#fold-right');
    assert(!(await page.isVisible('#inspector')));
    await page.locator('#stage').dblclick({position:{x:155,y:230}});
    await page.waitForSelector('body.focused');
    await shot('focus');
    assert.equal((await page.locator('#stage').boundingBox()).width,1440);
    await page.keyboard.press('Escape');
    await page.waitForSelector('body.left-folded.right-folded.brief:not(.focused)');
    await click('#fold-right');
    await click('.part-rail button:nth-child(2)');
    await click('#density');
    await page.waitForSelector('#catalog [aria-current=true][data-id=left_knee_joint]');
    await page.locator('#explode').press('ArrowRight');
    assert.equal(await page.innerText('#separate output'),'1%');
    await page.locator('#explode').press('Home');
    assert.match(await page.innerText('#angle-now'),/17.2°/);
    for(const tab of ['structure','specs','sources','overview']){
      await click('[data-sheet="'+tab+'"]');
      assert(await page.isVisible('#sheet-'+tab));
      if(tab==='structure')assert(await page.isVisible('#inspector .foc'));
    }
    await page.keyboard.press('Control+k');
    await page.fill('#part-query','battery');
    await shot('search');
    await page.keyboard.press('Enter');
    await page.waitForSelector('#catalog [data-id=battery][aria-current=true]');
    await click('#reset-view');
    await click('#chain-nav');
    await shot('chain');
    await click('#supply-vendors');
    await shot('suppliers');
    await click('.market-network summary');
    assert.equal(await page.locator('[data-network-part]').count(),18);
    await shot('supplier-network');
    await click('[data-network-part=roller][data-network-index="1"]');
    assert.match(await page.innerText('.market-highlight'),/Rollvis/);
    const [allParts]=await Promise.all([page.waitForEvent('download'),click('#market-all')]);
    const allText=require('node:fs').readFileSync(await allParts.path(),'utf8');
    assert.equal(allText.match(/^## /gm).length,18);
    assert.equal(allText.match(/^# /gm).length,7);
    if(process.env.G1_SHOTS)await allParts.saveAs(path.join(process.env.G1_SHOTS,'actuator-sourcing.md'));
    let marketCount=0;
    for(const key of ['harmonic','motor','encoder','bearing','roller','ball','planetary']){
      await click('[data-market-part='+key+']');
      const sources=await page.locator('#market article a').evaluateAll(links=>links.map(a=>a.href));
      assert(sources.length>=2&&sources.every(url=>url.startsWith('https://')));
      marketCount+=sources.length;
      assert(!/undefined|null/.test(await page.innerText('#market')));
    }
    assert.equal(marketCount,18);
    await click('#market-next');
    const firstVendor='[data-vendor="0"] ';
    const marketField=k=>'[data-field='+k+']';
    await page.fill(marketField('volume'),'100');
    await page.fill(marketField('deadline'),'45');
    for(const [k,v] of Object.entries({moq:120,price:100,yield:90,freight:200,setup:300,days:35}))
      await page.fill(firstVendor+marketField(k),String(v));
    assert.match(await page.innerText(firstVendor+'.market-out'),/125\.00/);
    await page.fill(firstVendor+marketField('yield'),'101');
    assert.doesNotMatch(await page.innerText(firstVendor+'.market-out'),/125\.00/);
    await page.fill(firstVendor+marketField('yield'),'90');
    await click('#market-next');
    await page.fill(marketField('task'),'5:1');
    await page.selectOption(firstVendor+marketField('gate'),'pass');
    for(const select of await page.locator(firstVendor+marketField('scores')).all())await select.selectOption('4');
    assert.match(await page.innerText(firstVendor+'.market-out'),/待补评审依据/);
    await page.fill(firstVendor+marketField('notes'),'Test <b>only</b>');
    assert.match(await page.innerText(firstVendor+'.market-out'),/80\.0 \/ 100/);
    await click('#chain-language');
    assert.equal(await page.inputValue(firstVendor+marketField('notes')),'Test <b>only</b>');
    await page.selectOption(firstVendor+marketField('gate'),'fail');
    assert.match(await page.innerText(firstVendor+'.market-out'),/Technical fail/);
    await page.setViewportSize({width:320,height:760});
    for(const tab of ['rating','cost','vendors']){
      await click('[data-supply-view='+tab+']');
      assert(await page.evaluate(()=>document.querySelector('#chain').scrollWidth<=320),tab);
    }
    await page.setViewportSize({width:1440,height:920});
    await click('#chain-language');
    await click('[data-supply-view=cost]');
    await page.fill(marketField('deadline'),'30');
    await click('#market-next');
    await page.selectOption(firstVendor+marketField('gate'),'pass');
    assert.match(await page.innerText(firstVendor+'.market-out'),/超出交期/);
    const [marketFile]=await Promise.all([page.waitForEvent('download'),click('#market-export')]);
    const reportText=require('node:fs').readFileSync(await marketFile.path(),'utf8');
    assert(reportText.includes('超出交期')&&reportText.includes('125.00')&&reportText.includes('60ZDWF'));
    await click('#market-map');

    assert.equal(await page.locator('[data-module]').count(),8);
    for(let i=1;i<8;i++){
      await click('[data-module="'+i+'"]');
      await page.waitForSelector('.supply-overview');
      if(i<7)assert(await page.locator('#supply-locate').getAttribute('data-id'));
    }
    await click('#chain [data-supply-part=planetary]');
    assert.equal(await page.getAttribute('[data-stage="3"]','aria-pressed'),'true');
    for(const id of ['planetary','harmonic','motor','encoder','bearing','roller','ball']){
      await click('#chain [data-supply-part='+id+']');
      for(let i=0;i<4;i++){
        await click('[data-stage="'+i+'"]');
        assert.match(await page.getAttribute('.supply-evidence a','href'),/^https:\/\//);
      }
      if(id==='planetary'||id==='motor')await click('#supply-save');
    }
    await click('#chain-language');
    assert.match(await page.innerText('.supply-part'),/ball screw/i);
    await page.setViewportSize({width:320,height:760});
    assert(await page.evaluate(()=>document.querySelector('#chain').scrollWidth<=320));
    await shot('supply-phone');
    await page.setViewportSize({width:1440,height:920});
    await click('[data-supply-view=review]');
    const [file]=await Promise.all([page.waitForEvent('download'),click('#supply-export')]);
    const supplyReport=require('node:fs').readFileSync(await file.path(),'utf8');
    assert.equal(supplyReport.match(/^- \[ \]/gm).length,2);
    assert.match(supplyReport,/https:\/\/www.emag.com/);
    await click('[data-remove=motor]');
    await click('#chain [data-supply-part=planetary]');
    await click('#chain-language');
    await click('#supply-save');
    await click('#chain [data-supply-part=harmonic]');
    await click('#supply-model');
    assert.equal(await page.inputValue('#component-model'),'1');
    await click('#bench .supply-entry');
    assert.equal(await page.getAttribute('#chain [data-supply-part=harmonic]','aria-pressed'),'true');
    await click('#supply-knee');
    await page.waitForSelector('#study-drive');
    await click('#inspector .supply-entry');
    await click('#supply-locate');
    await page.waitForSelector('#sheet-overview .supply-entry');
    await page.waitForFunction(()=>document.querySelector('#inspect-near').textContent.includes('返回'));
    await click('#sheet-overview .supply-entry');
    await click('[data-supply-view=cases]');
    for(let i=0;i<4;i++){
      await click('[data-chain-family="'+i+'"]');
      await click('[data-chain-part="1"]');
    }

    await click('#chain-language');
    await click('#chain-language');
    await click('#chain-exit');
    await click('#factory-nav');
    await click('#cmp-exit');
    await page.reload();
    await page.waitForFunction(()=>window.__g1);
    await click('#into-comparison');
    const outputs=()=>page.locator('.mechanism-result output').allTextContents();
    const images=()=>page.locator('.compare-grid canvas').evaluateAll(nodes=>nodes.map(el=>el.toDataURL()));
    const oneTurn=['+90.0°','-18.0°','-36.0°','+5.00 mm'];
    assert.deepEqual(await outputs(),oneTurn);
    await shot('transmissions');
    const stills=await images();
    await click('#cmp-zero');
    assert.deepEqual(await outputs(),['0.0°','0.0°','0.0°','0.00 mm']);
    (await images()).forEach((image,i)=>assert.notEqual(image===stills[i],true));
    await click('#cmp-once');
    await page.waitForFunction(()=>document.querySelector('#cmp-input').value==='1' && document.querySelector('#cmp-play').textContent==='播放');
    assert.deepEqual(await outputs(),oneTurn);
    for(let lang=0;lang<2;lang++){
      for(let i=0;i<4;i++){
        await click('[data-mechanism="'+i+'"]');
        assert(await page.locator('#factory a[href^="https://"]').count()>=1);
        for(let k=0;k<2;k++){
          await click('[data-component="'+k+'"]');
          const fields=await page.locator('#factory dd').allTextContents();
          assert.equal(fields.length,4);
          assert(fields.every(t=>t.length>5 && !t.includes('undefined')));
        }
        if(!lang && i===1)await shot('manufacturing');
      }
      await click('#cmp-language');
    }
    await page.locator('#cmp-input').evaluate(el=>{el.value=4;el.dispatchEvent(new Event('input'));});
    assert.deepEqual(await outputs(),['+360.0°','-72.0°','-144.0°','+20.00 mm']);
    await click('#cmp-exit');
    await click('#start-mission');
    await click('#next-drive');
    assert.match(await page.innerText('.mission table'),/65.9°.*114.6°/s);
    assert.equal(await page.locator('.pitch-delta').nth(1).innerText(),'48.7°');
    await shot('compare');
    await click('#next-drive');
    await click('[data-answer="0"]');
    await page.waitForFunction(()=>document.querySelector('#turns').value==='360' && document.querySelector('#gear-play').textContent==='播放');
    assert.match(await page.innerText('#transmission'),/90.0°/);
    await click('[data-answer="0"]');
    assert.match(await page.innerText('.mission [role=status]'),/再试一次/);
    await click('[data-answer="1"]');
    await click('#bench-language');
    assert.match(await page.innerText('#bench-card .mission'),/G1 spec/);
    await click('[data-answer="1"]');
    await click('#bench-language');
    await shot('evidence');
    await click('[data-answer="0"]');
    assert.match(await page.innerText('#bench-card .mission'),/完成/);
    await click('[data-answer="0"]');
    await page.waitForSelector('#app > #stage');
    assert.equal(await page.inputValue('#depth'),'50');
    await click('#home');
    await page.reload();
    await page.waitForFunction(()=>window.__g1);
    await page.locator('#tour button').last().click();
    assert.match(await page.innerText('#inspector'),/右膝/);
    await click('#home');
    await click('#into-drive');
    await shot('drive');
    await click('#bench-compare');
    await click('#cmp-play');
    await page.waitForFunction(()=>Number(document.querySelector('#cmp-input').value)<4);
    await click('#cmp-play');
    await page.keyboard.press('Escape');
    await page.waitForSelector('#comparison',{state:'hidden'});
    assert(await page.isVisible('#bench'));
    await click('#solo-part');
    assert(await page.isHidden('#separation'));
    await page.locator('#turns').evaluate(el=>{el.value=360;el.dispatchEvent(new Event('input'));});
    for(let i=0;i<7;i++){
      await click('#bench-card [data-part="'+i+'"]');
      assert.equal(await page.getAttribute('#solo-part','aria-pressed'),'true');
      const motion=await page.innerText('#spread-val');
      if(i===4)assert.match(motion,/公转 90.0° · 自转 -180.0°/);
      if([0,1,5].includes(i))assert.match(motion,/固定件/);
      if([0,1,4,6].includes(i))await shot('solo'+i);
    }
    await click('#solo-part');
    assert(await page.isEnabled('#separation'));
    await click('#assemble');
    await shot('mesh');
    await click('#gear-focus');
    await shot('assembled');
    await page.locator('#turns').evaluate(el=>{el.value=1440;el.dispatchEvent(new Event('input'));});
    assert.match(await page.innerText('#transmission'),/360.0°/);
    await click('#gear-play');
    await page.waitForFunction(()=>document.querySelector('#turns').value!=='1440');
    await click('#gear-play');
    await click('#bench-language');
    assert.match(await page.innerText('#part-info'),/sun gear/i);
    await click('#bench-flow');
    await shot('flow');
    await click('#path-play');
    await page.waitForFunction(()=>document.querySelector('#path-counter').value.startsWith('2'));
    await click('#path-play');
    const stationCounts=[4,3,3,5,4];
    assert.equal(await page.locator('[data-route]').count(),stationCounts.length);
    for(const [i,count] of stationCounts.entries()){
      await click('[data-route="'+i+'"]');
      assert.equal(await page.locator('.route-list button').count(),count);
      await click('#path-next');
      assert.match(await page.innerText('#path-counter'),/^2/);
      await page.waitForFunction(()=>document.querySelector('.trace-run').hasAttribute('points'));
      assert(!/NaN/.test(await page.getAttribute('.trace-run','points')));
      assert(!(await page.innerText('.route-list')).includes('undefined'));
      await click('#path-prev');
      assert.match(await page.innerText('#path-counter'),/^1/);
    }
    await page.emulateMedia({reducedMotion:'no-preference'});
    await click('#path-speed');
    await click('#path-play');
    await page.waitForFunction(()=>+document.querySelector('#path-scrub').value>.15);
    await click('#path-play');
    const paused=await page.inputValue('#path-scrub');
    await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
    assert.equal(await page.inputValue('#path-scrub'),paused);
    for(const [angle,error] of [[30,'+10°'],[40,'0°'],[55,'-15°']]){
      await page.locator('#sample-angle').evaluate((el,n)=>{el.value=n;el.dispatchEvent(new Event('input'));},angle);
      assert((await page.innerText('#angle-error')).endsWith('= '+error));
    }
    await page.locator('#path-scrub').evaluate(el=>{el.value=1.5;el.dispatchEvent(new Event('input'));});
    await click('#bench-language');
    assert.equal(await page.inputValue('#sample-angle'),'55');
    assert.equal(await page.inputValue('#path-scrub'),'1.5');
    assert(await page.evaluate(()=>{
      const box=document.querySelector('#sample-angle').getBoundingClientRect();
      return document.elementFromPoint(box.left+box.width/2,box.top+box.height/2)?.id==='sample-angle';
    }));
    await shot('loop');
    await click('#path-play');
    await page.waitForFunction(()=>document.querySelector('#path-play').textContent==='重播');
    await page.emulateMedia({reducedMotion:'reduce'});
    await click('[data-route="3"]');
    await click('#path-next');
    await shot('load-path');
    await click('#bench-close');
    await page.waitForSelector('#app > #stage');
    await shot('return');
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
    await page.waitForSelector('#angle-now');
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
    assert.equal(await page.locator('#cursor circle').count(),3);
    assert.match(await page.innerText('#motion-finding'),/97.4°/);
    await shot('squat');
    await click('#link-path');
    await page.waitForSelector('#motion-art .path-dot');
    const motionRoute=i=>page.selectOption('#motion-route',String(i));
    for(const [i,count] of stationCounts.entries()){
      await motionRoute(i);
      await page.waitForFunction(n=>document.querySelectorAll('#motion-art button').length===n &&
        !!document.querySelector('#motion-art .trace-run')?.getAttribute('points'),count);
      assert.equal(await page.inputValue('#timeline'),'500');
      assert.equal(await page.innerText('#live-knee'),'114.6°');
      assert(!/NaN/.test(await page.getAttribute('#motion-art .trace-run','points')));
    }
    await shot('motion-loop');
    const lastPoint=()=>page.getAttribute('#motion-art .trace-run','points');
    const deep=await lastPoint();
    await click('#motion-art [data-stop="0"]');
    await page.waitForFunction(()=>document.querySelector('#live-knee').value==='17.2°');
    assert.notEqual(await lastPoint(),deep);
    await click('#motion-reader [data-stop="2"]');
    assert.equal(await page.inputValue('#timeline'),'500');
    await click('#language');
    await page.waitForSelector('#motion-art .path-dot');
    assert.equal(await page.inputValue('#motion-route'),'4');
    await page.waitForFunction(()=>document.querySelector('#live-step').textContent.includes('Knee drive'));
    await click('#language');
    await click('#walk');
    await motionRoute(3);
    await page.waitForSelector('#motion-art.airborne');
    assert(parseInt(await page.innerText('#live-foot'))>0);
    assert(!(await page.isVisible('#motion-art .trace-run')));
    await shot('lifted');
    await scrub(625);
    await page.waitForSelector('#motion-art:not(.airborne) .trace-run');
    assert.equal(await page.innerText('#live-foot'),'0 mm');
    await shot('motion-load');
    await click('#play');
    await page.waitForFunction(()=>document.querySelector('#timeline').value!=='625');
    await click('#play');
    await click('#squat');
    await click('#link-path');
    assert(await page.isVisible('#pins button:nth-child(2)'));
    assert(await page.isEnabled('#explode'));
    await scrub(0);
    assert((await height())>bottom);
    await scrub(500);
    await page.locator('#depth').evaluate(el=>{el.value=50;el.dispatchEvent(new Event('input'));});
    assert.match(await page.innerText('#motion-finding'),/48.7°/);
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
    await checkIcons('#sections button,#layout-tools button,#catalog-toggle,#reset-view');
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
      await click('#catalog-toggle');
      await shot('catalog'+width);
      await click('#catalog-close');
      await click('#search-trigger');
      await page.fill('#part-query','left_knee_joint');
      await page.keyboard.press('Enter');
      await page.waitForSelector('#angle-now');
      await shot('knee'+width);
      await click('#density');
      await shot('mobile-brief'+width);
      assert(await page.evaluate(()=>document.querySelector('#angle-now').getBoundingClientRect().bottom<document.querySelector('#dock').getBoundingClientRect().top));
      await click('#focus-view');
      assert(!(await page.isVisible('#inspector')));
      assert(await page.evaluate(()=>Math.abs(document.querySelector('#stage').getBoundingClientRect().bottom-document.querySelector('#dock').getBoundingClientRect().top)<1));
      await click('#focus-view');
      await click('#density');
      assert(await page.evaluate(()=>['#top','#dock'].every(s=>document.querySelector(s).scrollWidth<=innerWidth)));
      await click('#ins-close');
      await click('#guide');
      await click('#into-comparison');
      await click('[data-mechanism="3"]');
      await shot('drives'+width);
      assert(await page.evaluate(()=>document.querySelector('#comparison').scrollWidth<=innerWidth));
      await click('[data-component="1"]');
      await click('#cmp-exit');
      await click('#intro-hide');
      await click('#t-drive');
      assert(await page.evaluate(()=>document.querySelector('#bench-close').getBoundingClientRect().right<=innerWidth));
      assert(await page.evaluate(()=>document.querySelector('#transmission').getBoundingClientRect().right<=innerWidth));
      await shot('drive'+width);
      await click('#bench-library');
      await selectModel(4);
      await click('[data-axis="2"]');
      await shot('sensor'+width);
      await click('#section-toggle');
      await shot('section-mobile'+width);
      assert(await page.evaluate(()=>['.bench-top','#bench-controls','#bench-card'].every(s=>{
        const el=document.querySelector(s);
        return el.scrollWidth<=el.clientWidth+1;
      })));
      await click('#bench-drive');
      await click('#solo-part');
      await shot('single'+width);
      await click('#solo-part');
      await click('#bench-flow');
      await shot('flow'+width);
      await click('[data-route="4"]');
      assert(await page.evaluate(()=>['#bench','#bench-card','#bench-controls'].every(s=>{
        const el=document.querySelector(s);
        return el.scrollWidth<=el.clientWidth+1;
      })));
      await click('#bench-art [data-stop="3"]');
      assert.match(await page.innerText('#path-counter'),/^4/);
      await click('#sync-motion');
      await page.waitForSelector('#motion-art .path-dot');
      await click('#squat');await scrub(500);
      await shot('sync'+width);
      assert.equal(await page.inputValue('#motion-route'),'4');
      assert(await page.evaluate(()=>['#play','#timeline','#motion-route','#exit-lab'].every(s=>{
        const el=document.querySelector(s),r=el.getBoundingClientRect();
        return el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
      })));
      await click('#link-path');
      await shot('mobile-lab'+width);
      assert(await page.evaluate(()=>document.querySelector('#stage').getBoundingClientRect().bottom<=document.querySelector('#lab').getBoundingClientRect().top+1));
      await click('#exit-lab');
    }
    await click('#guide');
    await click('#start-mission');
    await click('[data-depth="50"]');
    await shot('compare320');
    await click('#next-drive');
    await shot('lesson320');
    await click('#bench-close');
    await page.waitForSelector('#app > #stage');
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
