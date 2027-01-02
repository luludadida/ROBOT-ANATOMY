// [INPUT]: readme-shots.cjs、check-supply.cjs、Playwright、Chromium、独立部件、传动模型与 docs/index.html
// [OUTPUT]: 姿态目录互斥、专注全屏边界、全幅取景、导览避让、双场景拆解演示与复位、关节投影、滑杆进度、自由度图配色、深色视图标题对比度、图形单选栏键盘导航、线性图标、折叠与专注还原、近景与连续拆解、检索、产业链来源、报价、准入评分与评审导出、离线、双语、四种传动与制造、低位起身评审、深蹲任务、部件导览、单件查看、动态剖切、路径播放、动作联动与闭环误差回归检查
// [POS]: 浏览器验收与 README 截图入口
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
  const axialRest=drive.parts.map(p=>p.position.x);
  for(let step=1;step<=6;step++){
    drive.update(0,0,-1,Array.from({length:6},(_,i)=>+(i>=6-step)));
    const x=drive.parts.map(p=>p.position.x);
    for(let i=0;i<6;i++)assert.equal(x[i+1]-x[i]>axialRest[i+1]-axialRest[i]+.001,i>=6-step);
  }
  drive.update(0,0,-1,Array(6).fill(0));
  drive.parts.forEach((p,i)=>near(p.position.x,axialRest[i]));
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
  const source=['component-kit','strain-wave','roller-screw','transducers','bearing'].map(name=>
    require('node:fs').readFileSync(path.join(__dirname,'src',name+'.js'),'utf8')).join('\n');
  const models=require('node:vm').runInNewContext(source+`
    [buildMotor,buildStrainWave,buildRollerScrew,buildEncoder,buildForceSensor,buildBearing].map(build=>{
      const kit=createComponentKit();
      return {...kit,...build(kit)};
    })`,{T,drive,tr:(_,en)=>en,lin:hex=>new T.Color(hex).convertSRGBToLinear()});
  const [motor,wave,screw,encoder,sensor,bearing]=models;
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
    bearing.parts.forEach((p,i)=>near(p.rotation.x,angle*[1,.4,.4,0][i]));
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
  process.stdout.write('Six component models passed.\n');
  process.stdout.write('Drive geometry checks passed.\n');
}
verifyDrive();
async function verify(){
  const browser = await chromium.launch({channel:process.env.G1_CHANNEL,args:['--enable-unsafe-swiftshader']});
  try{
    const publishing=process.argv.includes('--readme');
    const page=await browser.newPage({deviceScaleFactor:publishing?1.5:1,viewport:{width:1440,height:920},offline:true,reducedMotion:'reduce'});
    const faults=[];
    page.on('console',msg=>{if(msg.type()==='error'&&msg.text().includes('Shader Error'))faults.push(msg.text());});
    page.on('pageerror',e=>{faults.push(e.message);console.error(e);});
    page.on('request',r=>{if(/^https?:/.test(r.url()))faults.push(r.url());});
    page.setDefaultTimeout(publishing?45000:12000);
    const click=s=>page.locator(s).click();
    const shot=async name=>{
      if(process.env.G1_SHOTS)await page.mouse.move(1,1);
      if(process.env.G1_SHOTS) await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))));
      if(process.env.G1_SHOTS)await page.screenshot({path:path.join(process.env.G1_SHOTS,name+'.png')});
    };
    const mode=async name=>{
      await click('#modes [data-mode='+name+']');
      await page.waitForFunction(m=>window.__g1.state.mode===m,name);
      const dark=['skeleton','blueprint'].includes(name);
      const contrast=await page.locator('#model-caption > *, #hint').evaluateAll((labels,dark)=>{
        const luminance=rgb=>rgb.map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4)
          .reduce((sum,v,i)=>sum+v*[.2126,.7152,.0722][i],0);
        const bg=luminance(dark?[15,62,112]:[220,228,237]);
        return labels.map(el=>{
          const fg=luminance(getComputedStyle(el).color.match(/\d+/g).slice(0,3));
          return (Math.max(fg,bg)+.05)/(Math.min(fg,bg)+.05);
        });
      },dark);
      assert(contrast.length>=4 && contrast.every(ratio=>ratio>=4.5),name+' caption contrast: '+contrast);
    };
    await page.goto(pathToFileURL(path.resolve('docs/index.html')).href);
    await page.waitForFunction(()=>window.__g1);
    if(publishing){
      await require('./readme-shots.cjs')(page,click,faults);
      return;
    }
    const fillsViewport=()=>page.evaluate(()=>{
      const r=document.querySelector('#stage').getBoundingClientRect();
      return !r.x && !r.y && r.bottom===innerHeight && r.right===innerWidth;
    });
    await shot('home');
    await click('#t-pose');
    assert(await page.isVisible('#pose') && !await page.isVisible('#catalog'));
    await click('#t-pose');
    assert(await page.isVisible('#catalog'));
    await click('#focus-view');
    await mode('skeleton');
    assert(await fillsViewport(),'the focused skeleton must cover the area behind the dock');
    await mode('real');
    await click('#focus-view');
    await page.waitForSelector('#tour button:visible');
    const withinFrame=()=>page.evaluate(()=>{
      const frame=document.querySelector('#safe-frame').getBoundingClientRect();
      const stops=[...document.querySelectorAll('#tour button:not([hidden])')].map(el=>el.getBoundingClientRect());
      return stops.length===5 && stops.every((r,i)=>r.left>=frame.left && r.right<=frame.right &&
        r.top>=frame.top && r.bottom<=frame.bottom && (!i || stops[i-1].bottom<=r.top));
    });
    assert(await withinFrame(),'initial tour labels must clear panels and each other');
    await page.emulateMedia({reducedMotion:'no-preference'});
    const motion=await page.evaluate(async()=>{
      const g=window.__g1;
      const knee=g.RJ.find(j=>j.name==='right_knee_joint').frame;
      const rest=knee.position.clone();
      const slider=document.querySelector('#explode');
      const set=value=>{slider.value=value;slider.dispatchEvent(new Event('input'));};
      set(1);
      const initial=knee.position.distanceTo(rest);
      const wait=()=>new Promise(resolve=>requestAnimationFrame(resolve));
      const start=performance.now();
      while(performance.now()-start<550)await wait();
      const expanded=knee.position.distanceTo(rest);
      set(0);
      while(knee.position.distanceTo(rest)>1e-8 && performance.now()-start<3500)await wait();
      return [initial,expanded,knee.position.distanceTo(rest)];
    });
    assert(motion[0]===0 && motion[1]>.01 && motion[2]<1e-8,'explode must animate and restore joint placement');
    await page.emulateMedia({reducedMotion:'reduce'});
    const filmSeek=value=>page.locator('.film-rail input').evaluate((el,v)=>{
      el.value=v;el.dispatchEvent(new Event('input'));
    },value);
    const jointPositions=()=>page.evaluate(()=>window.__g1.RJ.flatMap(j=>j.frame.position.toArray()));
    const assembled=await jointPositions();
    await click('#robot-film');
    assert.equal(await page.locator('.film-rail input').inputValue(),'0');
    await click('[data-film=next]');
    await filmSeek(3.72);
    assert.notDeepEqual(await jointPositions(),assembled);
    await click('[data-film=restore]');
    assert.deepEqual(await jointPositions(),assembled);
    const regions=page.locator('.dist-row');
    await regions.first().hover();
    await page.waitForSelector('#joint-marks i:visible');
    assert.equal(await page.locator('#joint-marks i').count(),14);
    await page.mouse.move(1,1);
    for(const [i,n] of [[1,12],[2,3]]){
      await regions.nth(i).focus();
      assert.equal(await page.locator('#joint-marks i').count(),n);
    }
    await regions.last().blur();
    assert.equal(await page.locator('#joint-marks i').count(),0);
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
    assert.equal(await page.locator('#rise-time').evaluate(el=>el.style.getPropertyValue('--progress')),'100%');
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
    const selectModel=i=>click('#component-model label:has(input[value="'+i+'"])');
    assert.equal(await page.locator('#component-model canvas').count(),6);
    assert.equal(await page.locator('#bench select').count(),0);
    await page.locator('#component-model input:checked').press('ArrowRight');
    assert.equal(await page.inputValue('#component-model input:checked'),'1');
    await page.keyboard.press('ArrowLeft');
    assert.equal(await page.inputValue('#component-model input:checked'),'0');
    await shot('component-guide');
    const setAngle=async degrees=>{
      await page.locator('#component-angle').evaluate((el,n)=>{
        el.value=n;
        el.dispatchEvent(new Event('input'));
      },degrees);
    };
    for(const [i,count] of [4,3,5,4,4,4].entries()){
      await selectModel(i);
      assert.equal(await page.locator('#bench-art [data-piece]').count(),count);
      assert.equal(await page.locator('#bench-art .part-leader circle').count(),count);
      await click('#bench-art [data-piece="1"]');
      const sliderWidth=async()=> (await page.locator('#component-angle').boundingBox()).width;
      const initialWidth=await sliderWidth();
      await setAngle(i===4?90:360);
      await page.waitForFunction(s=>document.querySelector('#component-result').textContent.includes(s),
        ['360°','-18.0°','5.0 mm','96','+100%','144°'][i]);
      assert.equal(await sliderWidth(),initialWidth);
      assert.equal(await page.locator('#bench-art .part-leader.selected').count(),1);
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
      await click('#section-axis label:has(input[value="'+i%2+'"])');
      assert.equal(await page.inputValue('#section-axis input:checked'),String(i%2));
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
    await selectModel(4);
    await click('[data-axis="5"]');
    await click('#bench-language');
    await page.waitForFunction(()=>document.querySelector('#component-result').textContent.includes('Mz demo'));
    await click('#bench-language');
    await click('#bench-close');
    await page.waitForSelector('#app canvas');
    await page.locator('#inspector').evaluate(e=>e.scrollTop=0);

    assert.deepEqual(await page.locator('.dist-row b').allTextContents(),['14','12','3']);
    const bars=await page.locator('.dist-plot i').evaluateAll(nodes=>
      nodes.map(node=>getComputedStyle(node).backgroundColor));
    const accent=await page.locator('#start-mission').evaluate(el=>getComputedStyle(el).backgroundColor);
    assert.deepEqual(bars,[accent,accent,'rgb(149, 168, 190)']);
    assert.equal(await page.locator('#swatches,[data-pick]').count(),0);
    assert.equal(await page.evaluate(()=>getComputedStyle(document.querySelector('#inspector')).backgroundColor),'rgb(255, 255, 255)');
    assert.equal(await page.locator('#catalog [data-kind=module]').count(),29);
    assert(await page.evaluate(()=>{
      const [left,stage,right,safe,top,dock]=['catalog','stage','inspector','safe-frame','top','dock'].map(id=>document.getElementById(id).getBoundingClientRect());
      return !stage.left && !stage.top && stage.width===innerWidth && stage.height===innerHeight &&
        left.right<=safe.left+1 && safe.right<=right.left+1 && safe.width>600 &&
        top.bottom<=safe.top && safe.bottom<=dock.top;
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
    assert(await fillsViewport());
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
    await require('./check-supply.cjs')(page,click,shot);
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
    const savedSpread=await page.inputValue('#separation');
    await page.emulateMedia({reducedMotion:'no-preference'});
    await click('#drive-film');
    await page.waitForFunction(()=>+document.querySelector('.film-rail input').value>0);
    await click('[data-film=toggle]');
    await filmSeek(4.7);
    assert.match(await page.innerText('.film-rail b'),/太阳轮/);
    assert.equal(await page.inputValue('#separation'),'67');
    await page.keyboard.press('Escape');
    assert.equal(await page.inputValue('#separation'),savedSpread);
    await click('#drive-film');
    await filmSeek(8.94);
    await click('[data-film=toggle]');
    await page.waitForSelector('.film-rail',{state:'detached'});
    assert.equal(await page.inputValue('#separation'),'0');
    await click('#assemble');
    await page.emulateMedia({reducedMotion:'reduce'});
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
      if(i===4){
        const nodes=await page.locator('.route-list button').evaluateAll(list=>list.map(b=>b.getBoundingClientRect()));
        assert(nodes[0].right<nodes[1].left && nodes[1].bottom<nodes[2].top &&
          nodes[3].right<nodes[2].left && nodes[0].bottom<nodes[3].top);
      }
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
      assert(await page.evaluate(()=>{
        const buttons=[...document.querySelectorAll('#top button')].filter(b=>b.offsetWidth)
          .map(b=>b.getBoundingClientRect());
        return buttons.every((b,i)=>b.right<=innerWidth && (!i || buttons[i-1].right<=b.left));
      }),'mobile navigation buttons overlap');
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
      assert(await fillsViewport());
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
