/* [INPUT]: supplyMap、market.js 的企业评审、工艺案例、模型目录、教学场景、负载谱、多目标预算与前沿、性能选型、总成、整机成本、供应风险与本地项目
[OUTPUT]: openChain、supplyButton、supplyNav、supplyPicker、visitMarket 与 supplyReport
[POS]: 执行器评审问题与分层导航，联动三维场景、工序来源和项目评审清单
[PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md */
const supplyModels=['motor','harmonic','roller','encoder'];
const supply={module:0,id:'planetary',stage:1,saved:new Set()};
const supplyScope=()=>tr('通用工艺案例，来源仅支持所述环节。G1 仅作位置参照，装机配置与供应关系待核。','General process examples. Sources apply to individual steps. G1 locations do not establish installed parts or suppliers.');
function supplyButton(id){
  const button=document.createElement('button');
  button.className='btn supply-entry';
  button.innerHTML=lineIcon('chain')+tr('追溯执行器产业链','Trace actuator supply chain');
  button.onclick=()=>openChain(id||supply.id);
  return button;
}
function openChain(id){
  pauseLab();
  if(id){
    supply.module=0;
    if(id!==supply.id)Object.assign(supply,{id,stage:1});
  }
  const dialog=$('#chain');
  dialog.setAttribute('aria-labelledby','chain-heading');
  renderSupply();
  dialog.showModal();
  dialog.scrollTop=0;
}
function researchTabs(){
  return [['loads',tr('任务负载谱','Load profile')],['performance',tr('性能选型','Sizing')],['decision',tr('路线决策','Routes')],
    ['bom',tr('总成模拟','Assembly')],['robot',tr('整机成本','Robot cost')],['budget',tr('整机预算','Budgets')],['frontier',tr('帕累托前沿','Pareto')],['risk',tr('替代与风险','Risk map')],['history',tr('项目与版本','Projects')]];
}
function visitMarket(id,view){
  Object.assign(supply,{module:0,id});
  renderSupply(view);
  $('#chain').scrollTop=0;
}
function supplyNav(view){
  const tabs=new Map([...marketTabs(),...researchTabs(),['cases',tr('工艺案例','Processes')]]);
  const button=(key,label=tabs.get(key))=>`<button data-supply-view="${key}" aria-pressed="${key===view}">${label}</button>`;
  const groups=[
    [tr('验证性能','Performance'),['loads','performance','decision']],
    [tr('核算整机','Robot economics'),['bom','robot','budget','frontier']],
    [tr('评估供方','Sourcing'),['cases','cost','rating','risk']],
    [tr('整理研究','Workspace'),['history']]
  ];
  return `<nav class="supply-nav">
    ${button('map',tr('看懂部件','Parts'))}
    ${button('vendors',tr('找供应商','Suppliers'))}
    ${button('review',tr('评审清单','Review')+(supply.saved.size?' · '+supply.saved.size:''))}
    <button id="supply-more" aria-expanded="false" aria-controls="supply-tools">${tr('进阶工具','Tools')} ⌄</button>
    <div class="supply-tools" id="supply-tools" hidden>${groups.map(([name,keys])=>`<section><b>${name}</b>${keys.map(k=>button(k)).join('')}</section>`).join('')}</div>
  </nav>`;
}
function bindSupplyNav(view){
  const more=$('#supply-more'),tools=$('#supply-tools');
  more.onclick=()=>{
    tools.hidden=!tools.hidden;
    more.setAttribute('aria-expanded',String(!tools.hidden));
  };
  for(const b of document.querySelectorAll('[data-supply-view]'))b.onclick=()=>{
    renderSupply(b.dataset.supplyView);
    $('#chain').scrollTop=0;
    const current=$('#chain [data-supply-view][aria-pressed=true]');
    (tools.contains(current)?more:current).focus({preventScroll:true});
  };
  $('#chain-language').onclick=()=>{
    const expanded=Array.from($('#chain').querySelectorAll('.supply-deeper[open]'),el=>el.id).filter(Boolean);
    switchLanguage();
    if(bench.open)populateBench();
    renderSupply(view);
    for(const id of expanded)if(document.getElementById(id))document.getElementById(id).open=true;
    $('#chain-language').focus({preventScroll:true});
  };
  $('#chain-exit').onclick=()=>$('#chain').close();
}
function supplySource(ref){
  return ref?`<a href="${esc(ref.url)}" target="_blank" rel="noopener noreferrer">${esc(ref.title)} ↗</a>`:tr('待核实','Unverified');
}
function supplyUse(id){
  if(['roller','ball'].includes(id))return tr('直线执行器 · 推拉负载','Linear actuator · Push / pull');
  if(['planetary','harmonic'].includes(id))return tr('旋转执行器 · 关节传动','Rotary actuator · Joint drive');
  return tr('执行器配套 · 关节模组','Supporting part · Joint module');
}
function supplyLocate(id){
  const item=catalogEntries.find(x=>x.id===id);
  return `<button class="btn" id="supply-locate" data-id="${id}" data-kind="${item.kind}">${lineIcon('focus-view')}G1 · ${esc(item.name)}</button>`;
}
function supplyOverview(m,parts){
  const manufacturing=m.icon==='factory';
  return `<section class="supply-overview">
    <div class="eyebrow">${tr('研究提纲 · 待验证','DISCOVERY · TO VERIFY')}</div>
    <h3>${m.path}</h3><p>${m.ask}</p>
    ${manufacturing?'':supplyLocate(m.target)}
    <div class="chain-links">${(manufacturing?parts:parts.filter(p=>p.id===m.related)).map(p=>
      `<button class="btn" data-supply-part="${p.id}">${manufacturing?p.stages[3].name:tr('关联执行器','Related part')} · ${p.name} →</button>`).join('')}</div>
    </section>`;
}
function supplyPicker(parts,p,market=false){
  const label=x=>market?x.name+' · '+marketRows(x.id).length:x.name;
  const attribute=market?'data-market-part':'data-supply-part';
  return `<div class="supply-parts">
    <select id="supply-picker" aria-label="${tr('切换部件','Choose a part')}">${parts.map(x=>`<option value="${x.id}" ${x.id===p.id?'selected':''}>${label(x)}</option>`).join('')}</select>
    ${parts.map(x=>`<button class="btn" ${attribute}="${x.id}" aria-pressed="${x.id===p.id}">${label(x)}</button>`).join('')}</div>`;
}
function supplyDetail(p,parts){
  const labels=supplyStages(),stage=p.stages[supply.stage];
  const family=({planetary:0,harmonic:1,ball:3})[p.id]??-1;
  const model=supplyModels.includes(p.id)||p.id==='planetary';
  const joint=state.sel?.kind==='module'?state.sel.id:'left_knee_joint';
  const insight={
    planetary:tr('单个齿轮合格，装在一起能均匀分担载荷吗？','Do individually qualified gears share the load when assembled?'),
    harmonic:tr('柔轮松开夹具后，还能保持精度吗？','Does the flexspline stay accurate after unclamping?'),
    motor:tr('对地绝缘合格，能排除线匝之间的缺陷吗？','Can a ground test miss faults between turns?'),
    encoder:tr('码盘线数相同，测角精度就相同吗？','Does equal line count mean equal accuracy?'),
    bearing:tr('尺寸合格的轴承，装机后为什么还会发热？','Why can a bearing within tolerance still run hot?'),
    roller:tr('磨削时如何保持空心轴薄壁端的尺寸稳定？','How does the thin shaft end stay in tolerance during grinding?'),
    ball:tr('滚道足够光滑，定位就一定准确吗？','Does a smooth raceway guarantee accurate positioning?')
  };
  return `${supplyPicker(parts,p)}
    <div class="supply-lesson">
      <section class="supply-part">
        <span>${supplyUse(p.id)}</span>
        <canvas width="640" height="480" data-diagram="${family}" aria-hidden="true"></canvas>
        <h3>${p.name}</h3>
        <div class="supply-actions">
          ${model?`<button class="btn" id="supply-model">${lineIcon('explode')}${tr('3D 拆解','3D model')}</button>`:''}
          ${family>=0?`<button class="btn" data-process="${family}">${lineIcon('factory')}${tr('加工案例','Process')}</button>`:''}
        </div>
      </section>
      <section class="supply-brief">
        <h3>${insight[p.id]}</h3>
        <dl><dt>${tr('部件作用','Function')}</dt><dd>${p.role}</dd>
        <dt>${tr('量产风险','Production risk')}</dt><dd>${p.risk}</dd>
        <dt>${tr('向供应商索证','Ask the supplier')}</dt><dd>${p.ask}</dd></dl>
        <div class="supply-actions">
          <button class="btn" id="supply-save" aria-pressed="${supply.saved.has(p.id)}">${supply.saved.has(p.id)?tr('已加入清单 · 移除','Saved · Remove'):tr('＋ 加入评审清单','＋ Add to review')}</button>
          <button class="btn" id="supply-vendors">${tr('查看候选企业','See suppliers')} →</button>
        </div>
      </section>
    </div>
    <details class="supply-deeper" id="supply-trace"><summary>${tr('上游追溯与资料来源','Upstream inputs and sources')}</summary>
      <div class="supply-inputs">${p.stages.map((s,i)=>`<button data-stage="${i}" aria-pressed="${s===stage}"><small>${labels[i]}</small>${s.name}</button>`).join('')}</div>
      <div class="supply-evidence" aria-live="polite"><h3>${stage.name}</h3><div>${stage.detail}<br>${supplySource(p.refs[stage.ref])}</div></div>
      <div class="chain-links">${p.refs.map(supplySource).join('')}</div>
    </details>
    <details class="supply-deeper" id="supply-context"><summary>${tr('在 G1 上定位关节','Locate the joint on G1')}</summary>
      <div class="supply-actions">${supplyLocate(joint)}<button class="btn" id="supply-knee">${tr('左膝选型与证据','Left knee evidence')} →</button></div>
    </details>`;
}
function supplyReview(parts){
  const saved=parts.filter(p=>supply.saved.has(p.id));
  if(!saved.length)return `<p class="chain-note">${tr('在「看懂部件」中加入评审清单，即可导出问题和资料。','Add a part from Parts to export questions and sources.')}</p>`;
  return `<button id="supply-export" class="btn">${tr('导出评审清单','Export review')} ↓ Markdown</button>`+saved.map(p=>
    `<section class="supply-overview"><button class="btn" data-supply-part="${p.id}">${p.name} →</button><p>${p.risk}</p><b>${p.ask}</b>
    <div class="chain-links">${p.refs.map(supplySource).join('')}<button class="btn" data-remove="${p.id}">${tr('移除','Remove')}</button></div></section>`).join('');
}
function supplyReport(parts){
  const labels=supplyStages();
  const lines=['# '+tr('执行器供应链评审','Actuator supply review'),'',supplyScope()];
  for(const p of parts.filter(x=>supply.saved.has(x.id))){
    lines.push('','## '+p.name+' · '+supplyUse(p.id),'',p.role,'');
    p.stages.forEach((s,i)=>lines.push('- '+labels[i]+' · '+s.name+' — '+s.detail+' '+(s.ref==null?tr('待核','Unverified'):'['+(s.ref+1)+']')));
    lines.push('',tr('量产风险 · 待验证','Risk to verify')+' · '+p.risk,'','- [ ] '+p.ask,'',...p.refs.map((r,i)=>(i+1)+'. '+r.title+' <'+r.url+'>'));
  }
  return lines;
}
function renderSupply(view='map'){
  if(view==='cases')return renderChain();
  const dialog=$('#chain'),{parts,modules}=supplyMap();
  const p=parts.find(x=>x.id===supply.id),m=modules[supply.module];
  const research=researchTabs().find(([key])=>key===view);
  const basic=['map','vendors','review'].includes(view);
  const map=view==='map',market=marketTabs().find(([key])=>key===view);
  dialog.innerHTML=`<div class="chain-wrap${basic?' supply-basic':''}">
    <div class="chain-head">
      <div><div class="eyebrow">ROBOT ANATOMY　 /　 ${tr('产业链','SUPPLY CHAIN')}</div>
        <h2 id="chain-heading">${research?research[1]:market?p.name+' · '+market[1]:map?m.name+tr('产业链',' supply chain'):tr('执行器评审清单','Actuator review')}</h2></div>
      <button class="btn" id="chain-language">${lineIcon('language')}${tr('EN','简中')}</button>
      <button class="btn" id="chain-exit" autofocus>${lineIcon('back')}${tr('返回','Back')}</button>
    </div>
    ${supplyNav(view)}
    ${basic?(researchState==='conflict'||researchState==='unavailable'?`<p role="alert">${researchStatus()}</p>`:''):researchBar()}
    ${research?'':market?`<p class="chain-note">${marketDisclaimer()}</p>`:''}
    ${research?'<div id="research-panel"></div>':market?'<div id="market"></div>':map?`
      ${supply.module?supplyOverview(m,parts):supplyDetail(p,parts)}
      <details class="supply-deeper" id="supply-systems" ${supply.module?'open':''}><summary>${tr('其他系统 · 研究提纲','Other systems · Outlines')}</summary>
      <div class="supply-modules">${modules.map((x,i)=>`<button data-module="${i}" aria-pressed="${x===m}">${lineIcon(x.icon)}${x.name}</button>`).join('')}</div></details>`:supplyReview(parts)}
    ${map||view==='review'?`<p class="chain-note">${supplyScope()}</p>`:''}
    </div>`;
  bindSupplyNav(view);
  if(!basic)bindResearchBar(parts);
  if(view==='budget')return renderBudget(studyFrame($('#research-panel'),view),parts);
  if(research)return ({loads:renderLoads,frontier:renderFrontier,performance:renderEngineering,decision:renderDecision,robot:renderRobotStudy,bom:renderAssembly,risk:renderRisk,history:renderHistory})[view]($('#research-panel'),parts);
  if(market)renderMarket(view,p,parts);
  const picker=$('#supply-picker');
  if(picker)picker.onchange=()=>{
    const traceOpen=$('#supply-trace')?.open;
    visitMarket(picker.value,view);
    if(traceOpen)$('#supply-trace').open=true;
    $('#supply-picker').focus({preventScroll:true});
  };
  if(market)return;
  const diagram=dialog.querySelector('[data-diagram]');
  if(diagram){
    const ctx=diagram.getContext('2d'),family=+diagram.dataset.diagram;
    ctx.scale(2,2);
    if(family>=0)drawMechanism(ctx,family,.125);
    else drawSupplyPart(ctx,p.id);
  }
  function redraw(selector,next=view){
    const traceOpen=$('#supply-trace')?.open;
    renderSupply(next);
    if((traceOpen||m.icon==='factory')&&$('#supply-trace'))$('#supply-trace').open=true;
    dialog.querySelector(selector)?.focus({preventScroll:true});
  }
  for(const b of dialog.querySelectorAll('[data-module]'))b.onclick=()=>{
    supply.module=+b.dataset.module;
    redraw('[data-module][aria-pressed=true]');
    dialog.scrollTop=0;
  };
  for(const b of dialog.querySelectorAll('[data-supply-part]'))b.onclick=()=>{
    supply.stage=m.icon==='factory'?3:supply.stage;
    Object.assign(supply,{module:0,id:b.dataset.supplyPart});
    redraw('[data-supply-part][aria-pressed=true]','map');
    if(!map||m!==modules[0])dialog.scrollTop=0;
  };
  for(const b of dialog.querySelectorAll('[data-stage]'))b.onclick=()=>{
    supply.stage=+b.dataset.stage;
    redraw('[data-stage][aria-pressed=true]');
    if(matchMedia('(max-width: 800px)').matches)dialog.querySelector('.supply-evidence').scrollIntoView({block:'nearest'});
  };
  for(const b of dialog.querySelectorAll('[data-remove]'))b.onclick=()=>{
    supply.saved.delete(b.dataset.remove);
    saveResearch();
    redraw('[data-supply-view=review]');
  };
  if($('#supply-vendors'))$('#supply-vendors').onclick=()=>$('#chain [data-supply-view=vendors]').click();
  if($('#supply-save'))$('#supply-save').onclick=()=>{
    if(!supply.saved.delete(p.id))supply.saved.add(p.id);
    saveResearch();
    redraw('#supply-save');
  };
  if($('#supply-export'))$('#supply-export').onclick=()=>downloadReview(supplyReport(parts),'actuator-supply-review.md');
  const process=dialog.querySelector('[data-process]');
  if(process)process.onclick=()=>{
    Object.assign(chainState,{family:+process.dataset.process,part:0});
    renderChain();
    dialog.scrollTop=0;
  };
  if($('#supply-model'))$('#supply-model').onclick=()=>{
    dialog.close();
    if(p.id==='planetary'){
      Object.assign(benchState,{gearsOnly:false,spread:1,part:4,turns:0});
      showBench('drive');
    }else{
      Object.assign(library,{index:supplyModels.indexOf(p.id),selected:0,spread:1,turns:0,axis:0});
      showBench('library');
    }
  };
  function onRobot(action){
    dialog.close();
    document.body.classList.remove('brief');
    if(!bench.open)return action();
    bench.addEventListener('close',action,{once:true});
    bench.close();
  }
  const locate=$('#supply-locate');
  if(locate)locate.onclick=()=>onRobot(async()=>{
    if(nearView)leaveNear(true);
    await locateCatalogItem(locate.dataset);
    if(state.sel?.id===locate.dataset.id)approachPart();
  });
  if($('#supply-knee'))$('#supply-knee').onclick=()=>onRobot(()=>openKneeStudy('profile'));
}
