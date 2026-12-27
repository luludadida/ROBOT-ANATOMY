// [INPUT]: 负载谱、帕累托支配与工程筛选公式与 check.cjs 的离线页面、点击与截图工具
// [OUTPUT]: verifySupply 核验分层导航、报价、性能选型、路线、整机与总成预算、替代风险、项目恢复和三维往返
// [POS]: 产业链回归模块，复用主测试的浏览器会话
// [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
const assert=require('node:assert/strict');
const path=require('node:path');
function verifyDriveDemand(){
  const fs=require('node:fs'),vm=require('node:vm');
  const source=['sourcing','engineering','loads','frontier'].map(n=>fs.readFileSync(path.join(__dirname,'src',n+'.js'),'utf8')).join('\n');
  const {newEngineering,driveDemand,readLoadCSV,summarizeLoad,dominatesDesign}=vm.runInNewContext(source+'\n;({newEngineering,driveDemand,readLoadCSV,summarizeLoad,dominatesDesign})',{tr:(cn,en)=>en});
  const header='duration_s,torque_Nm,speed_rad_s\n';
  const wave=summarizeLoad(readLoadCSV(header+'1,20,2\n3,10,-2'));
  assert.equal(wave.positive,10);
  assert.equal(wave.negative,15);
  assert.equal(wave.rms,Math.sqrt(175));
  assert.throws(()=>readLoadCSV(header+'0,20,2\n3,10,-2'));
  const a={cost:1,mass:2,power:3,heat:4,use:5};
  assert(!dominatesDesign(a,a));
  assert(dominatesDesign(a,{...a,cost:2}));
  assert(!dominatesDesign(a,{...a,cost:2,use:4}));
  const engineering=newEngineering(true);
  for(const [side,drives] of Object.entries({rotary:['harmonic','planetary'],linear:['roller','ball']})){
    for(const id of drives)for(const duty of [5,25,75,100]){
      engineering.duty.duty=String(duty);
      const r=driveDemand({engineering},side,id);
      assert(Math.abs(r.torque*r.rpm*Math.PI/30-r.power)<1e-9);
      assert(Math.abs(r.rms*r.rms-r.torque*r.torque*duty/100)<1e-9);
      assert(Math.abs(r.loss-(r.power-r.output)*duty/100)<1e-9);
    }
  }
}
verifyDriveDemand();
module.exports=async function verifySupply(page,click,shot){
    await click('#chain-nav');
    const tab=async view=>{
      const selector='[data-supply-view='+view+']';
      if(!await page.locator(selector).isVisible())await click('#supply-more');
      await click(selector);
    };
    assert.equal(await page.locator('.supply-nav>button[data-supply-view]:visible').count(),3);
    assert.equal(await page.locator('.supply-tools button:visible').count(),0);
    assert.equal(await page.locator('.supply-tools button').count(),12);
    assert.equal(await page.locator('.research-bar').count(),0);
    assert(!await page.locator('.supply-evidence').isVisible());
    await shot('chain');
    await click('#supply-trace summary');
    assert(await page.locator('.supply-evidence').isVisible());
    await click('#supply-trace summary');
    await click('#supply-vendors');
    await shot('suppliers');
    await click('.market-network summary');
    assert.equal(await page.locator('[data-network-part]').count(),18);
    await shot('supplier-network');
    await click('[data-network-part=roller][data-network-index="1"]');
    assert.match(await page.innerText('.market-highlight'),/Rollvis/);
    await click('.market-files summary');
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
    for(const key of ['rating','cost','vendors']){
      await tab(key);
      assert(await page.evaluate(()=>document.querySelector('#chain').scrollWidth<=320),key);
    }
    await page.setViewportSize({width:1440,height:920});
    await click('#chain-language');
    await tab('cost');
    await page.fill(marketField('deadline'),'30');
    await click('#market-next');
    await page.selectOption(firstVendor+marketField('gate'),'pass');
    assert.match(await page.innerText(firstVendor+'.market-out'),/超出交期/);
    await click('.market-files summary');
    const [marketFile]=await Promise.all([page.waitForEvent('download'),click('#market-export')]);
    const reportText=require('node:fs').readFileSync(await marketFile.path(),'utf8');
    assert(reportText.includes('超出交期')&&reportText.includes('125.00')&&reportText.includes('60ZDWF'));

  await tab('risk');
  assert.equal(await page.locator('[data-risk-part]').count(),7);
  const kneeRisk='[data-risk-part=planetary]';
  assert(await page.locator(kneeRisk+' summary [data-risk-level=blocked]').count()>=1);
  await shot('risk');
  await click(kneeRisk+' summary');
  await click(kneeRisk+' [data-risk-view=cost]');
  assert.equal(await page.inputValue('[data-field=deadline]'),'30');
  await page.fill('[data-field=deadline]','45');
  await tab('risk');
  assert.equal(await page.locator(kneeRisk+' summary [data-risk-level=ready]').count(),4);
  await tab('bom');
  const total=s=>page.innerText('[data-bom-total='+s+']');
  assert.equal(await total('rotary'),'—');
  await page.fill('#bom-volume','100');
  const row='[data-bom-side=rotary] [data-bom-id=planetary]';
  await page.selectOption(row+' select','60ZDWF');
  assert.match(await page.innerText(row+' output'),/125\.00/);
  await click('#bom-example');
  assert.equal(await total('rotary'),'¥1,000.00');
  assert.equal(await total('linear'),'¥1,200.00');
  await shot('assembly');
  await tab('loads');
  await click('[data-wave=walk]');
  await shot('load-profile');
  await tab('budget');
  assert.match(await page.innerText('#budget-mass'),/33\.44/);
  await shot('budget');
  const cap='[data-budget-field=maxCost]';
  await page.fill(cap,'1');
  await tab('frontier');
  assert.equal(await page.locator('circle[data-design]').count(),0);
  await tab('budget');
  await page.fill(cap,'');
  await page.fill('[data-budget-field=rollerIdle]','3');
  await tab('frontier');
  assert.equal(await page.locator('#pareto-design option').count(),64);
  assert(await page.locator('circle[data-design]').count()>0);
  assert(await page.locator('circle[data-design]:not(.efficient)').count()>0);
  await shot('frontier');
  await page.selectOption('#pareto-axis','mass');
  await tab('budget');
  await page.fill('[data-budget-field=rollerIdle]','1.5');
  await tab('loads');
  const upload=text=>page.setInputFiles('#wave-file',{name:'synthetic.csv',mimeType:'text/csv',buffer:Buffer.from(text)});
  await upload('duration_s,torque_Nm,speed_rad_s\n1,20,2\n3,10,-2');
  await page.waitForSelector('[data-wave=csv][aria-pressed=true]');
  await upload('invalid');
  await page.waitForSelector('#wave-error:not(:empty)');
  assert.equal(await page.getAttribute('[data-wave=csv]','aria-pressed'),'true');
  await click('[data-wave=point]');
  await tab('performance');
  const eng=(group,key)=>'[data-eng="'+group+'.'+key+'"]';
  const verdict=side=>page.getAttribute('[data-eng-result='+side+'] b[data-level]','data-level');
  assert.equal(await verdict('rotary'),'pass');
  assert.equal(await verdict('linear'),'pass');
  assert.match(await page.innerText('[data-eng-result=rotary]'),/3\.33/);
  assert.match(await page.innerText('[data-eng-result=linear]'),/1,500/);
  await shot('sizing');
  await page.fill(eng('duty','arm'),'');
  assert.equal(await verdict('linear'),'unknown');
  assert.equal(await verdict('rotary'),'pass');
  await page.fill(eng('duty','arm'),'40');
  await page.fill(eng('duty','duty'),'100');
  assert.equal(await verdict('rotary'),'fail');
  await page.fill(eng('duty','duty'),'25');
  await click('#eng-next');
  assert(await page.isDisabled('[data-use-route=harmonic]'));
  assert(await page.isDisabled('[data-use-route=ball]'));
  assert(await page.isEnabled('[data-use-route=planetary]'));
  await shot('decision');
  await click('[data-preset-duty="1"]');
  assert(await page.isEnabled('[data-use-route=harmonic]'));
  assert(await page.isDisabled('[data-use-route=planetary]'));
  await click('[data-preset-duty="2"]');
  assert(await page.isEnabled('[data-use-route=ball]'));
  await click('[data-preset-duty="0"]');
  await page.selectOption('#decision-priority','thermal');
  assert(await page.isVisible('.eng-best [data-use-route=roller]'));
  await click('[data-target=robot]');
  assert.equal(await page.innerText('#robot-total'),'¥25,760.00');
  assert.match(await page.innerText('#robot-gap'),/760\.00/);
  assert.match(await page.innerText('[data-robot-impact=rotary]'),/1,189\.00/);
  await shot('robot-cost');
  await page.fill('[data-robot-field=units]','');
  assert.equal(await page.innerText('#robot-total'),'—');
  await page.fill('[data-robot-field=units]','100');
  await tab('decision');
  await click('[data-use-route=planetary]');
  assert.equal(await page.inputValue('[data-robot-field=rotary]'),'16');
  assert.equal(await page.inputValue('[data-robot-field=linear]'),'0');
  assert.equal(await page.innerText('#robot-total'),'¥24,950.00');
  await tab('history');
  await click('[data-restore="0"]');
  await tab('robot');
  assert.equal(await page.innerText('#robot-total'),'¥25,760.00');

  await tab('history');
  await page.fill('#project-name','执行器 · 批量评审示例');
  await click('#project-editor button');
  await page.fill('#version-label','首批 100 套');
  await click('#version-editor button');
  await tab('bom');
  await page.fill('#bom-volume','200');
  assert.equal(await total('rotary'),'¥995.00');
  await page.reload();
  await page.waitForFunction(()=>window.__g1);
  await click('#chain-nav');
  await tab('bom');
  assert.equal(await total('linear'),'¥1,195.00');
  await tab('history');
  assert.equal(await page.inputValue('#project-name'),'执行器 · 批量评审示例');
  assert.match(await page.innerText('.version-diff'),/995\.00/);
  await shot('versions');
  await click('[data-restore="2"]');
  assert.equal(await page.locator('[data-restore]').count(),4);
  const [backup]=await Promise.all([page.waitForEvent('download'),click('#backup-file')]);
  await click('#project-new');
  await page.fill('#project-name','A <B>');
  await click('#project-editor button');
  assert.equal(await page.innerText('#project-link'),'A <B>');
  await tab('bom');
  assert.equal(await page.inputValue('#bom-volume'),'');
  await tab('history');
  await page.setInputFiles('#research-file',{name:'bad.json',mimeType:'application/json',buffer:Buffer.from('{}')});
  await page.waitForFunction(()=>document.querySelector('#project-notice').textContent.includes('无法导入'));
  assert.equal(await page.locator('#project-select option').count(),2);
  await page.setInputFiles('#research-file',await backup.path());
  await page.waitForFunction(()=>document.querySelector('#project-select').value==='2');
  await tab('bom');
  assert.equal(await total('rotary'),'¥1,000.00');
  await click('#bom-example');
  assert.equal(await page.inputValue('#bom-volume'),'100');
  assert.match(await page.innerText(row+' output'),/125\.00/);
  await click('#chain-language');
  await page.setViewportSize({width:320,height:780});
  for(const view of ['bom','history','risk','performance','decision','robot','loads','budget','frontier']){
    await tab(view);
    assert(await page.evaluate(()=>document.querySelector('#chain').scrollWidth<=320),view);
  }
  await page.setViewportSize({width:1440,height:920});
  await click('#chain-language');
  const [combined]=await Promise.all([page.waitForEvent('download'),click('#research-export')]);
  const projectText=require('node:fs').readFileSync(await combined.path(),'utf8');
  assert(projectText.includes('60ZDWF')&&projectText.includes('国产替代进度')&&projectText.includes('项目预算')&&projectText.includes('性能与路线初筛')&&projectText.includes('整机成本'));
  await tab('map');


    assert.equal(await page.locator('[data-module]').count(),8);
    await click('#supply-systems summary');
    for(let i=1;i<8;i++){
      await click('[data-module="'+i+'"]');
      await page.waitForSelector('.supply-overview');
      if(i<7)assert(await page.locator('#supply-locate').getAttribute('data-id'));
    }
    await click('#chain [data-supply-part=planetary]');
    assert.equal(await page.getAttribute('[data-stage="3"]','aria-pressed'),'true');
    assert(await page.locator('.supply-evidence').isVisible());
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
    await page.selectOption('#supply-picker','encoder');
    assert.match(await page.innerText('.supply-brief h3'),/line count/);
    await click('#supply-vendors');
    await page.selectOption('#supply-picker','motor');
    assert.match(await page.innerText('#chain-heading'),/motor/i);
    await click('#market-map');
    assert(await page.locator('.supply-evidence').isVisible());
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
    await click('#supply-context summary');
    await click('#supply-knee');
    await page.waitForSelector('#study-drive');
    await click('#inspector .supply-entry');
    await click('#supply-context summary');
    await click('#supply-locate');
    await page.waitForSelector('#sheet-overview .supply-entry');
    await page.waitForFunction(()=>document.querySelector('#inspect-near').textContent.includes('返回'));
    await click('#sheet-overview .supply-entry');
    await tab('cases');
    for(let i=0;i<4;i++){
      await click('[data-chain-family="'+i+'"]');
      await click('[data-chain-part="1"]');
    }

    await click('#chain-language');
    await click('#chain-language');
    await click('#chain-exit');
};
