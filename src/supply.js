/* [INPUT]: supplyMap、supply-art.js 的部件图、supply-review.js 的会议记录、market.js 的企业评审、工艺案例、含轴承的模型目录、教学场景、负载谱、多目标预算与前沿、性能选型、总成、整机成本、供应风险与本地项目
[OUTPUT]: openChain、supplyButton、supplyNav、supplyPicker、visitMarket
[POS]: 执行器评审问题、图例与分层导航，联动三维场景、工序来源和项目评审清单
[PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md */
const supplyModels=['motor','harmonic','roller','encoder','force','bearing'];
const supply={module:0,id:'planetary',stage:1,released:false,saved:new Set()};
const supplyScope=()=>tr('插图与工艺为教学示例。G1 配置以标注的官方规格为准，候选企业与宇树的供应关系未核实。','Illustrative parts and processes. Refer to cited Unitree specifications for G1 features. Supplier relationships are unverified.');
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
    ['motion',tr('验证性能','Performance'),['loads','performance','decision']],
    ['layers-toggle',tr('核算整机','Robot economics'),['bom','robot','budget','frontier']],
    ['factory',tr('评估供方','Sourcing'),['cases','cost','rating','risk']],
    ['t-about',tr('整理研究','Workspace'),['history']]
  ];
  return `<nav class="supply-nav">
    ${button('map',tr('看懂部件','Parts'))}
    ${button('vendors',tr('找供应商','Suppliers'))}
    ${button('review',tr('评审清单','Review')+(supply.saved.size?' · '+supply.saved.size:''))}
    <button id="supply-more" aria-expanded="false" aria-controls="supply-tools">${tr('进阶工具','Tools')}</button>
    <div class="supply-tools" id="supply-tools" hidden>${groups.map(([icon,name,keys])=>`<section><b>${lineIcon(icon)}${name}</b>${keys.map(k=>button(k)).join('')}</section>`).join('')}</div>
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
  const groups=[
    ['power',tr('动力与控制','Power & control'),['motor','driver']],
    ['drive',tr('机械传动','Transmission'),['planetary','harmonic','roller','ball']],
    ['sense',tr('感知反馈','Feedback'),['encoder','torque','force']],
    ['support',tr('支承与制动','Support & brakes'),['bearing','brake']]
  ];
  const current=groups.find(([, ,ids])=>ids.includes(p.id));
  const compact={power:tr('动力','Power'),drive:tr('传动','Drives'),sense:tr('反馈','Sensing'),support:tr('支承制动','Support & brakes')};
  const attribute=market?'data-market-part':'data-supply-part';
  return `<nav class="supply-picker" aria-label="${tr('选择执行器部件','Choose an actuator part')}">
    <b class="picker-label">${tr('分类','Category')}</b>
    <div class="part-groups" role="group" aria-label="${tr('分类','Category')}">${groups.map(([id,title,ids])=>
      `<button data-part-group="${id}" data-first="${ids[0]}" aria-pressed="${id===current[0]}" aria-label="${title}"><span>${title}</span><span>${compact[id]}</span></button>`).join('')}</div>
    <b class="picker-label">${tr('部件','Part')}</b>
    <div class="supply-parts" role="group" aria-label="${current[1]}">${current[2].map(id=>{
      const item=parts.find(x=>x.id===id);
      return `<button class="btn" ${attribute}="${id}" aria-pressed="${id===p.id}">${item.name}${market?' · '+marketRows(id).length:''}</button>`;
    }).join('')}</div></nav>`;
}
function jointEvidence(part){
  if(!['encoder','bearing'].includes(part.id))return '';
  const dual=part.id==='encoder';
  const heading=dual?tr('G1 规格 · 双编码器如何配合？','G1 spec · How do two encoders work together?'):
    tr('G1 规格 · 交叉滚子怎样承载？','G1 spec · How do crossed rollers carry loads?');
  const drawing=dual?`
    <path d="M42 42H290" stroke="#9aaec2" stroke-width="7"/>
    <rect x="8" y="23" width="76" height="38" rx="6"/><rect x="124" y="23" width="80" height="38" rx="6"/><rect x="244" y="23" width="76" height="38" rx="6"/>
    <g fill="white"><text x="46" y="47">${tr('电机','Motor')}</text><text x="164" y="47">${tr('减速器','Reducer')}</text><text x="282" y="47">${tr('输出轴','Output')}</text></g>
    <path d="M104 42V74H65M224 42V74H263" fill="none" stroke="currentColor" stroke-width="1.5"/>
    <g fill="currentColor"><circle cx="104" cy="42" r="5"/><circle cx="224" cy="42" r="5"/>
    <text x="65" y="94">${tr('电机侧测角','Motor angle')}</text><text x="263" y="94">${tr('输出侧测角','Output angle')}</text></g>`:`
    <path d="M12 18H316V27H12ZM12 69H316V78H12Z" fill="#9aaec2"/>
    ${Array.from({length:8},(_,i)=>`<g transform="translate(${31+i*38} 48) rotate(${i%2?45:-45})">
      <rect x="-10" y="-15" width="20" height="30" rx="4" fill="${i%2?'#536b86':'currentColor'}"/>
      <path d="M0 -12V12" stroke="white" stroke-width="1.6"/></g>`).join('')}
    <text x="164" y="100">${tr('相邻滚子轴线互成 90°','Adjacent roller axes at 90°')}</text>`;
  const explanation=dual?tr('按减速比把电机角换算为预期输出角，再与输出侧实测角比较。两路读数要对齐时间、转向和零点。宇树未在该规格表中说明具体测点。','Convert motor angle to expected output angle using the ratio. Compare with the output reading after aligning time, direction and zero. Unitree does not specify sensor locations in this table.'):
    tr('相邻滚子交替排列，支承径向力、轴向力和倾覆力矩。相同的力作用在更远处，力矩就更大。上方深沟球轴承仅作制造示例。','Alternating rollers support radial and axial forces and overturning moments. A longer perpendicular lever arm increases the moment for the same force. The ball bearing above illustrates manufacturing only.');
  return `<details class="supply-deeper" id="joint-evidence"><summary>${heading}</summary>
    <div class="joint-evidence"><svg viewBox="0 0 328 112" fill="#243950" aria-hidden="true" text-anchor="middle">${drawing}</svg>
    <div><b>${tr('通用原理示意','General principle')}</b><p>${explanation}</p>
    <div class="chain-links">${part.refs.slice(-2).map(supplySource).join('')}</div></div></div></details>`;
}
function supplyDetail(p,parts){
  const labels=supplyStages(),stage=p.stages[supply.stage];
  const family=({planetary:0,harmonic:1,ball:3})[p.id]??-1;
  const model=supplyModels.includes(p.id)||p.id==='planetary';
  const joint=state.sel?.kind==='module'?state.sel.id:'left_knee_joint';
  const insight={
    planetary:tr('齿轮都合格，组装后能均匀分担载荷吗？','Do individually qualified gears share the load when assembled?'),
    harmonic:tr('柔轮松开夹具后，还能保持精度吗？','Does the flexspline stay accurate after unclamping?'),
    motor:tr('对地绝缘合格，能排除线匝之间的缺陷吗？','Can a ground test miss faults between turns?'),
    driver:tr('同一台电机，换了驱动器为什么持续输出会变？','Why can a new drive change the same motor’s continuous output?'),
    torque:tr('电机电流能直接当作关节输出力矩吗？','Does motor current tell us the actual joint torque?'),
    force:tr('腕部推力没变，为什么力矩读数变了？','Why does the wrist moment change when the force stays the same?'),
    encoder:tr('电机转到位，关节也转到位了吗？','If the motor reaches its target, does the joint?'),
    brake:tr('断电后能抱住，运动中也能刹停吗？','Can a brake that holds a load also stop it in motion?'),
    bearing:tr('关节输出端为什么要关注倾覆力矩？','Why does overturning moment matter at the joint output?'),
    roller:tr('磨削时如何保持空心轴薄壁端的尺寸稳定？','How does the thin shaft end stay in tolerance during grinding?'),
    ball:tr('滚道足够光滑，定位就一定准确吗？','Does a smooth raceway guarantee accurate positioning?')
  };
  return `${supplyPicker(parts,p)}
    <div class="supply-lesson">
      <section class="supply-part">
        <div class="supply-plate"><canvas width="640" height="480" data-diagram="${p.id}" aria-hidden="true"></canvas></div>
        <h3>${p.name}</h3><span>${supplyCaption(p.id,supply.released)}</span>
        <div class="supply-actions">
          ${p.id==='brake'?[tr('失电抱紧','Power off'),tr('通电释放','Power on')].map((name,i)=>
            `<button class="btn" data-brake="${i}" aria-pressed="${!!i===supply.released}">${name}</button>`).join(''):''}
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
          <button class="btn" id="supply-save" aria-pressed="${supply.saved.has(p.id)}">${supply.saved.has(p.id)?tr('已加入 · 移除','Saved · Remove'):tr('＋ 加入评审清单','＋ Add to review')}</button>
          <button class="btn" id="supply-vendors">${tr('对照供应商','See suppliers')} →</button>
        </div>
      </section>
    </div>
    ${jointEvidence(p)}
    <details class="supply-deeper" id="supply-trace"><summary>${lineIcon('chain')}<strong>${tr('上游追溯与资料来源','Upstream inputs and sources')}</strong>
        <span>${labels.map(label=>`<small>${label}</small>`).join('')}</span></summary>
      <div class="supply-inputs">${p.stages.map((s,i)=>`<button data-stage="${i}" aria-pressed="${s===stage}"><small>${labels[i]}</small>${s.name}</button>`).join('')}</div>
      <div class="supply-evidence" aria-live="polite"><h3>${stage.name}</h3><div>${stage.detail}<br>${supplySource(p.refs[stage.ref])}</div></div>
      <div class="chain-links">${p.refs.filter(ref=>ref.url!==p.refs[stage.ref].url).map(supplySource).join('')}</div>
    </details>
    <details class="supply-deeper" id="supply-context"><summary>${tr('在 G1 上定位关节','Locate the joint on G1')}</summary>
      <div class="supply-actions">${supplyLocate(joint)}<button class="btn" id="supply-knee">${tr('左膝选型与证据','Left knee evidence')} →</button></div>
    </details>`;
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
      <div><div class="eyebrow">ROBOT ANATOMY / ${tr('产业链','SUPPLY CHAIN')}</div>
        <h2 id="chain-heading">${research?research[1]:market?p.name+' · '+market[1]:map?m.name+tr('产业链',' supply chain'):tr('执行器评审清单','Actuator review')}</h2></div>
      <button class="btn" id="chain-language">${lineIcon('language')}${tr('EN','简中')}</button>
      <button class="btn" id="chain-exit" autofocus>${lineIcon('back')}${tr('返回','Back')}</button>
    </div>
    ${supplyNav(view)}
    ${basic?(researchState==='conflict'||researchState==='unavailable'?`<p role="alert">${researchStatus()}</p>`:''):researchBar()}
    ${market&&view!=='vendors'?`<p class="chain-note">${marketDisclaimer()}</p>`:''}
    ${research?'<div id="research-panel"></div>':market?'<div id="market"></div>':map?`
      ${supply.module?supplyOverview(m,parts):supplyDetail(p,parts)}
      <details class="supply-deeper" id="supply-systems" ${supply.module?'open':''}><summary>${tr('其他系统 · 研究提纲','Other systems · Outlines')}</summary>
      <div class="supply-modules">${modules.map((x,i)=>`<button data-module="${i}" aria-pressed="${x===m}">${lineIcon(x.icon)}${x.name}</button>`).join('')}</div></details>`:supplyReview(parts)}
    ${map||view==='review'?`<p class="chain-note">${supplyScope()}</p>`:''}
    </div>`;
  bindSupplyNav(view);
  if(view==='review')bindMinutes();
  if(!basic)bindResearchBar(parts);
  if(view==='budget')return renderBudget(studyFrame($('#research-panel'),view),parts);
  if(research)return ({loads:renderLoads,frontier:renderFrontier,performance:renderEngineering,decision:renderDecision,robot:renderRobotStudy,bom:renderAssembly,risk:renderRisk,history:renderHistory})[view]($('#research-panel'),parts);
  if(market)renderMarket(view,p,parts);
  for(const summary of dialog.querySelectorAll('#supply-trace summary,.supplier-notes summary')){
    summary.addEventListener('click',()=>{
      const panel=summary.parentElement;
      if(!panel.open)requestAnimationFrame(()=>{
        if(panel.open&&panel.isConnected)panel.scrollIntoView({block:'nearest'});
      });
    });
  }
  for(const group of dialog.querySelectorAll('[data-part-group]'))group.onclick=()=>{
    if(group.getAttribute('aria-pressed')==='true')return;
    const traceOpen=$('#supply-trace')?.open;
    supply.id=group.dataset.first;
    renderSupply(view);
    if(traceOpen)$('#supply-trace').open=true;
    dialog.querySelector('[data-part-group][aria-pressed=true]').focus({preventScroll:true});
  };
  if(market)return;
  const diagram=dialog.querySelector('[data-diagram]');
  if(diagram){
    const ctx=diagram.getContext('2d');
    ctx.scale(2,2);
    drawSupplyArt(ctx,p.id,supply.released);
    const controls=dialog.querySelectorAll('[data-brake]');
    for(const button of controls)button.onclick=()=>{
      supply.released=button.dataset.brake==='1';
      for(const option of controls)option.setAttribute('aria-pressed',String(option===button));
      ctx.clearRect(0,0,320,240);
      drawSupplyArt(ctx,p.id,supply.released);
      dialog.querySelector('.supply-part span').textContent=supplyCaption(p.id,supply.released);
    };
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
    dialog.querySelector('.supply-evidence').scrollIntoView({block:'nearest'});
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
