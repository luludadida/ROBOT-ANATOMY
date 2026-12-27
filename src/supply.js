/* [INPUT]: supplyMap、market.js 的企业评审、工艺案例、模型目录、教学场景、负载谱、多目标预算与前沿、性能选型、总成、整机成本、供应风险与本地项目
[OUTPUT]: openChain、supplyButton、supplyNav、visitMarket 与 supplyReport
[POS]: 产业研究导航，联动三维场景、工序来源和项目评审清单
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
  const items=[['map',tr('产业全景','Industry map')],['cases',tr('工艺案例','Processes')],...marketTabs(),...researchTabs(),['review',tr('研究清单','Review')+' · '+supply.saved.size]];
  return '<nav class="supply-nav">'+items.map(([key,label])=>`<button data-supply-view="${key}" aria-pressed="${key===view}">${label}</button>`).join('')+'</nav>';
}
function bindSupplyNav(view){
  for(const b of document.querySelectorAll('[data-supply-view]'))b.onclick=()=>{
    renderSupply(b.dataset.supplyView);
    $('#chain').scrollTop=0;
    $('#chain [data-supply-view][aria-pressed=true]').focus({preventScroll:true});
  };
  $('#chain-language').onclick=()=>{
    switchLanguage();
    if(bench.open)populateBench();
    renderSupply(view);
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
function supplyDetail(p,parts){
  const labels=supplyStages(),stage=p.stages[supply.stage];
  const family=({planetary:0,harmonic:1,ball:3})[p.id]??-1;
  const model=supplyModels.includes(p.id)||p.id==='planetary';
  const joint=state.sel?.kind==='module'?state.sel.id:'left_knee_joint';
  return `<div class="supply-parts">${parts.map(x=>`<button class="btn" data-supply-part="${x.id}" aria-pressed="${x.id===p.id}">${x.name}</button>`).join('')}</div>
    <div class="supply-grid">
      <section><div class="eyebrow">01　${tr('上游依赖','UPSTREAM INPUTS')}</div>
        <div class="supply-inputs">${p.stages.map((s,i)=>`<button data-stage="${i}" aria-pressed="${s===stage}"><small>${labels[i]}</small>${s.name}</button>`).join('')}</div>
      </section>
      <section><div class="eyebrow">02　${tr('部件与应用','PART & APPLICATION')}</div>
        <div class="supply-part">
          <canvas width="320" height="240" data-diagram="${family}" aria-hidden="true"></canvas>
          <h3>${p.name}</h3><b>${supplyUse(p.id)}</b><p>${p.role}</p>
          <div class="supply-actions">
          ${model?`<button class="btn" id="supply-model">${lineIcon('explode')}${tr('3D 拆解','3D model')}</button>`:''}
          ${family>=0?`<button class="btn" data-process="${family}">${lineIcon('factory')}${tr('加工案例','Process')}</button>`:''}
          </div>
        </div>
      </section>
      <section><div class="eyebrow">03　${tr('产品评审','PRODUCT REVIEW')}</div>
        <h4>${tr('量产风险 · 待验证','Risk to verify')}</h4><p>${p.risk}</p>
        <h4>${tr('向供应商索证','Ask the supplier')}</h4><p>${p.ask}</p>
        <button class="btn" id="supply-save" aria-pressed="${supply.saved.has(p.id)}">${supply.saved.has(p.id)?tr('已加入 · 移除','Saved · Remove'):tr('＋ 加入研究清单','＋ Add to review')}</button>
        <button class="btn" id="supply-vendors">${tr('查看候选企业','Suppliers')} →</button>
      </section>
    </div>
    <div class="supply-evidence" aria-live="polite">
      <div><div class="eyebrow">${tr('厂商资料','VENDOR SOURCE')}　/　${labels[supply.stage]}</div><h3>${stage.name}</h3></div>
      <div>${stage.detail}<br>${supplySource(p.refs[stage.ref])}</div>
    </div>
    <div class="chain-links">${tr('路线参考 · 联网查看','Route sources · Online')}${p.refs.map(supplySource).join('')}</div>
    <div class="supply-actions">${tr('返回整机参照','Locate on robot')}${supplyLocate(joint)}<button class="btn" id="supply-knee">${tr('左膝选型与证据','Left knee evidence')} →</button></div>`;
}
function supplyReview(parts){
  const saved=parts.filter(p=>supply.saved.has(p.id));
  if(!saved.length)return `<p>${tr('从产业全景选择部件，加入研究清单后可导出评审问题与资料。','Choose a part on the map and add it to export questions and sources.')}</p>`;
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
  const map=view==='map',market=marketTabs().find(([key])=>key===view);
  dialog.innerHTML=`<div class="chain-wrap">
    <div class="chain-head">
      <div><div class="eyebrow">ROBOT ANATOMY　 /　 ${tr('产业链','SUPPLY CHAIN')}</div>
        <h2 id="chain-heading">${research?research[1]:market?p.name+' · '+market[1]:map?tr('机器人产业链','Robot supply chain'):tr('执行器研究清单','Actuator review')}</h2></div>
      <button class="btn" id="chain-language">${lineIcon('language')}${tr('EN','简中')}</button>
      <button class="btn" id="chain-exit" autofocus>${lineIcon('back')}${tr('返回','Back')}</button>
    </div>
    ${supplyNav(view)}
    ${researchBar()}
    <p class="chain-note">${research?'':market?marketDisclaimer():map?tr('执行器已展开，其他模块为研究提纲。','Actuation is detailed. Other modules are outlines. '):''}${market||research?'':supplyScope()}</p>
    ${research?'<div id="research-panel"></div>':market?'<div id="market"></div>':map?`<div class="supply-modules">${modules.map((x,i)=>`<button data-module="${i}" aria-pressed="${x===m}">${lineIcon(x.icon)}${x.name}</button>`).join('')}</div>
      ${supply.module?supplyOverview(m,parts):supplyDetail(p,parts)}`:supplyReview(parts)}
    </div>`;
  bindSupplyNav(view);
  bindResearchBar(parts);
  if(view==='budget')return renderBudget(studyFrame($('#research-panel'),view),parts);
  if(research)return ({loads:renderLoads,frontier:renderFrontier,performance:renderEngineering,decision:renderDecision,robot:renderRobotStudy,bom:renderAssembly,risk:renderRisk,history:renderHistory})[view]($('#research-panel'),parts);
  if(market)return renderMarket(view,p,parts);
  const diagram=dialog.querySelector('[data-diagram]');
  if(diagram){
    const ctx=diagram.getContext('2d'),family=+diagram.dataset.diagram;
    if(family>=0)drawMechanism(ctx,family,.125);
    else drawSupplyPart(ctx,p.id);
  }
  function redraw(selector,next=view){
    renderSupply(next);
    dialog.querySelector(selector)?.focus({preventScroll:true});
  }
  for(const b of dialog.querySelectorAll('[data-module]'))b.onclick=()=>{
    supply.module=+b.dataset.module;
    redraw('[data-module][aria-pressed=true]');
  };
  for(const b of dialog.querySelectorAll('[data-supply-part]'))b.onclick=()=>{
    supply.stage=m.icon==='factory'?3:supply.stage;
    Object.assign(supply,{module:0,id:b.dataset.supplyPart});
    redraw('[data-supply-part][aria-pressed=true]','map');
    if(!map)dialog.scrollTop=0;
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
