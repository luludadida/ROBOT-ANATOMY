/* [INPUT]: 任务谱、engineering.js 工作点、bom.js 物料、robot-cost.js 整机模型和项目保存
[OUTPUT]: renderEngineering、renderDecision、renderRobotStudy、selectionReport
[POS]: 性能约束、路线选择与整机预算的交互和报告入口
[PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md */
function taskPresets(){
  return [
    [tr('间歇屈伸','Intermittent'),60,3,25,40],
    [tr('低速重载','Slow & heavy'),80,1,80,40],
    [tr('快速摆动','Fast swing'),24,7,15,40]
  ];
}
function studyFrame(root,view){
  const s=assembly[assembly.mode];
  root.innerHTML=`<div class="eng">
    <div class="eng-tools"><b>${bomMode()}</b>
      <label>${tr('共同任务','Shared task')}<input id="eng-task" maxlength="160" value="${esc(s.task)}" placeholder="${tr('描述负载与动作','Describe load and motion')}"></label>
      <button class="btn" id="eng-demo">${assembly.mode==='example'?tr('返回项目','Back to project'):tr('教学试算','Try example')}</button>
    </div><div id="eng-body"></div></div>`;
  $('#eng-task').oninput=e=>{s.task=e.target.value;saveResearch();};
  $('#eng-demo').onclick=()=>{
    assembly.mode=assembly.mode==='example'?'project':'example';
    saveResearch();renderSupply(view);
  };
  if(view!=='loads'){
    const trace=document.createElement('button');
    trace.className='btn';
    trace.textContent=loadLabel(s);
    trace.id='active-profile';
    trace.onclick=()=>visitMarket(supply.id,'loads');
    $('#eng-demo').before(trace);
  }
  if(assembly.mode==='example'&&['performance','decision'].includes(view)&&!loadStats(s)){
    const presets=document.createElement('div');
    presets.className='eng-presets';
    presets.innerHTML=`<small>${tr('替换示例工况','Set practice duty')}</small>`+taskPresets().map(([name],i)=>
      `<button class="btn" data-preset-duty="${i}">${name}</button>`).join('');
    $('#eng-body').before(presets);
    for(const b of presets.querySelectorAll('button'))b.onclick=()=>{
      const [,torque,speed,duty,arm]=taskPresets()[+b.dataset.presetDuty];
      s.engineering.duty={torque:String(torque),speed:String(speed),duty:String(duty),arm:String(arm)};
      saveResearch();
      renderSupply(view);
    };
  }
  return $('#eng-body');
}
function renderRobotStudy(root,parts){
  renderRobotCost(studyFrame(root,'robot'),parts);
}
function engineeringInputs(group,values){
  const fields=engineeringFields();
  return `<div class="eng-fields">${Object.entries(values).map(([key,value])=>{
    const [name,unit]=fields[key];
    return `<label>${name} · ${unit}<input type="number" step="any" min="0.0001" max="${engineeringMax(key)}" inputmode="decimal" placeholder="—" data-eng="${group}.${key}" value="${esc(value)}"></label>`;
  }).join('')}</div>`;
}
function engineeringBars(result){
  return result.checks.map(c=>`<div class="eng-meter" data-level="${c.use==null?'unknown':c.use>1+1e-10?'fail':'pass'}">
    <span>${c.name}</span><i><em style="width:${Math.min(100,(c.use||0)*100)}%"></em></i>
    <span>${engineeringNumber(c.value)} / ${c.limit||'—'} ${c.unit}</span>
    <b>${c.use==null?'—':engineeringNumber(100*c.use)+'%'}</b></div>`).join('');
}
function renderEngineering(root,parts){
  const panel=studyFrame(root,'performance'),scenario=assembly[assembly.mode],e=scenario.engineering;
  const name=id=>parts.find(p=>p.id===id).name;
  panel.innerHTML=`<div class="eng-duty">${engineeringInputs('duty',loadStats(scenario)?{arm:e.duty.arm}:e.duty)}</div>
    <div class="eng-columns">${Object.entries(bomRoutes).map(([side,ids])=>{
      const id=scenario[side].drive;
      return `<section><div class="eng-title"><h3>${bomSide(side)}</h3>
        <select data-eng-side="${side}" aria-label="${bomSide(side)}">${ids.map(key=>`<option value="${key}" ${key===id?'selected':''}>${name(key)}</option>`).join('')}</select></div>
        ${engineeringInputs(id,e[id])}
        <h4>${tr('电机工作点限值','Motor limits at duty point')} · ${esc(scenario[side].motor.model||tr('手填','Manual'))}</h4>
        ${engineeringInputs(side,e[side])}
        <div data-eng-result="${side}" aria-live="polite"></div></section>`;
    }).join('')}</div>
    <div class="eng-actions"><button class="btn primary" id="eng-next">${tr('对照四条技术路线','Compare four routes')} →</button>
      <button class="btn" id="eng-bom">${tr('查看总成物料','Assembly BOM')} →</button></div>
    <p>${engineeringScope(scenario)} ${tr('限值均需自行核实，更换型号后请复核。切换传动同步更新物料表。','Verify limits for each model. Changing a drive also updates the BOM.')}</p>
    <details><summary>${tr('计算口径与参考资料','Equations and sources')}</summary>
      <p>${tr('旋转路线取减速比 i。丝杠按直联、恒定有效力臂 r 估算，推力 F = T/r，等效速比 i = 2πr/导程。r 与导程使用相同长度单位，算推力时 r 用米。','Rotary uses ratio i. For a direct screw and constant arm r, F = T/r and i = 2πr/lead. Use metres for thrust and matching units for r and lead.')}</p>
      ${loadStats(scenario)?`<p>${loadScope()} · Tₘ = T/(iη) ⇄ Tη/i　·　RMS = √(ΣTₘ²Δt / ΣΔt)</p>`:`<p>Tₘ = T/(iη)　·　n = 30ωi/π　·　Pₘ = Tω/η　·　Tᵣₘₛ = Tₘ√D　·　Pₗₒₛₛ = (Pₘ − Tω)D</p>`}
      <p>${tr('η 与 D 为效率和占空比的小数值。损耗只计传动，不含电机及驱动器。','η and D are fractional efficiency and duty. Loss excludes motor and inverter.')}</p>
      <div class="chain-links">${engineeringSources().map(([title,url])=>supplySource({title,url})).join('')}</div></details>`;
  function refresh(){
    panel.querySelectorAll('[data-eng-result]').forEach(el=>{
      const a=engineeringVerdict(scenario,el.dataset.engResult);
      el.innerHTML=`<div class="eng-title"><b data-level="${a.level}">${a.label}</b><small>${tr('需求 / 上限 · 利用率','Demand / limit · Use')}</small></div>
        ${engineeringBars(a)}
        <p>${tr('输出','Output')} ${engineeringNumber(a.output)} W　·　${tr('平均传动损耗','Mean drive loss')} ${engineeringNumber(a.loss)} W</p>`;
    });
  }
  for(const input of panel.querySelectorAll('[data-eng]'))input.oninput=()=>{
    const [group,key]=input.dataset.eng.split('.');
    e[group][key]=input.validity.valid?input.value:'';
    refresh();saveResearch();
  };
  for(const select of panel.querySelectorAll('[data-eng-side]'))select.onchange=()=>{
    scenario[select.dataset.engSide].drive=select.value;
    saveResearch();renderEngineering(root,parts);
  };
  $('#eng-next').onclick=()=>visitMarket(supply.id,'decision');
  $('#eng-bom').onclick=()=>visitMarket(supply.id,'bom');
  refresh();
}
function selectionRows(s,plans,parts){
  return Object.entries(bomRoutes).flatMap(([side,ids])=>ids.map(id=>{
    const config={...s,[side]:{...s[side],drive:id}};
    const part=parts.find(p=>p.id===id),result=driveDemand(s,side,id);
    const {unit}=bomBreakdown(config,side,plans);
    return {side,id,part,result,unit};
  }));
}
function selectionMoney(v){
  return v==null?tr('待补','Pending'):marketMoney(v);
}
function routeGate(result){
  return result.reason||tr('复核接口、寿命及实测曲线','Verify fit, life and measured curves');
}

function selectionOptions(){
  return {budget:tr('整机成本最低','Lowest robot cost'),thermal:tr('热负荷利用率最低','Lowest RMS utilization'),loss:tr('平均传动损耗最低','Lowest drive loss')};
}
function routePlan(s,plans,parts){
  const count=s.robot.rotary!==''&&s.robot.linear!==''?Number(s.robot.rotary)+Number(s.robot.linear):null;
  const usable=count>0&&validAmount(count,...robotBounds('rotary'))&&validAmount(count*s.robot.units,...bomBounds('volume'));
  const rows=selectionRows(s,plans,parts);
  for(const r of rows){
    const {side,id,result}=r;
    const robot={...s.robot,rotary:'0',linear:'0',[side]:String(count)};
    const config={...s,robot,[side]:{...s[side],drive:id}};
    r.robot=usable?robot:null;
    r.cost=usable?robotCostTotal(config,plans):null;
    const checks=[id,...bomSupport].filter(k=>+s[side][k].qty>0&&s[side][k].model).map(k=>{
      const row=plans[k].entries[marketRows(k).findIndex(v=>v.model===s[side][k].model)];
      return {model:s[side][k].model,gate:row.gate,result:candidateResult(plans[k],row)};
    });
    r.blocks=checks.filter(c=>c.gate==='fail'||(c.result.delivery!==null&&c.result.delivery<0)).map(c=>c.model);
    r.eligible=result.level==='pass'&&!r.blocks.length;
    r.metric={budget:r.cost,thermal:result.rms!=null&&s.engineering[side].continuous?result.rms/s.engineering[side].continuous:null,loss:result.loss}[s.priority];
    r.reason=r.blocks.length?tr('报价候选不符或延期','Candidate failed or late')+' · '+r.blocks.join(', '):routeGate(result);
  }
  const feasible=rows.filter(r=>r.eligible&&r.metric!=null).sort((a,b)=>a.metric-b.metric);
  const best=feasible.filter(r=>Math.abs(r.metric-feasible[0].metric)<1e-8);
  return {count,rows,best};
}
function decisionSummary(plan){
  const passed=plan.rows.filter(r=>r.eligible).length;
  return [
    tr('通过初筛','Screened in')+' '+passed+' / 4',
    plan.best.length?tr('已知方案优先复核','Review first among knowns')+' · '+plan.best.map(r=>r.part.name).join(' / '):
      tr('暂无可排序路线，检查限值与预算','No rankable route. Check limits and budgets')
  ].join('　→　');
}
function decisionScope(){
  return tr('假设全部目标关节工况相同，将两类用量之和全部换成一种路线。仅比较已知项。已关联且技术不符或延期的候选会阻止采用。其余仍须核对整合空间、实际报价与试验记录。','What-if only. All modeled joints share one duty and switch to one route. Rank known results only. Linked technical failures and late deliveries block adoption. Verify packaging, quotes and test records separately.');
}
function renderDecision(root,parts){
  const panel=studyFrame(root,'decision'),s=assembly[assembly.mode];
  const plan=routePlan(s,bomPlans(),parts);
  const d=s.engineering.duty;
  panel.innerHTML=`<div class="eng-title"><label>${tr('优先目标','Objective')} <select id="decision-priority">${Object.entries(selectionOptions()).map(([k,v])=>`<option value="${k}" ${s.priority===k?'selected':''}>${v}</option>`).join('')}</select></label>
    <span>${tr('单机目标关节','Target joints')} · ${plan.count??'—'}　/　${tr('整机批量','Robot lot')} · ${s.robot.units||'—'}</span></div>
    <div class="eng-answer">${decisionSummary(plan)}<small>${loadStats(s)?esc(loadLabel(s)):`${d.torque||'—'} N·m　/　${d.speed||'—'} rad/s　/　${tr('占空比','Duty')} ${d.duty||'—'}%　/　${d.arm||'—'} mm`}</small></div>
    <div class="eng-routes">${plan.rows.map(r=>{
      const {side,id,part,result,unit}=r;
      const badge=r.blocks.length?tr('供应受阻','Supply blocked'):result.label;
      return `<section class="${plan.best.includes(r)?'eng-best':''}">
        <div class="eyebrow">${bomSide(side)}</div><h3>${part.name}</h3>
        <b data-level="${r.blocks.length?'fail':result.level}">${badge}</b>
        <p>${r.reason}</p>
        <div>${tr('热负荷利用率','RMS use')}<b>${result.checks[4].use==null?'—':engineeringNumber(result.checks[4].use*100)+'%'}</b></div>
        <div>${tr('平均传动损耗','Mean loss')}<b>${engineeringNumber(result.loss)} W</b></div>
        <div>${tr('每套 · 批量 ','Per set · Lot ')}${s.volume||'—'}<b>${selectionMoney(unit)}</b></div>
        <div>${tr('整机 / 台','Per robot')}<b>${selectionMoney(r.cost)}</b></div>
        <p>${sourcingNotes(id)[1]}</p>
        <button class="btn" data-use-route="${id}" ${r.eligible&&r.robot?'':'disabled'}>${tr('全量采用并查看预算','Use for all & budget')} →</button>
      </section>`;
    }).join('')}</div>
    <p>${decisionScope()} ${plan.rows[0].robot?'':tr('请在整机页填写台数和两类用量，合计每台 1–100 套，合计批量不超过 10 万套。','Enter robot lot and both counts. Combined count 1–100 per robot, up to 100,000 sets per lot.')}</p>
    <div class="eng-actions"><button class="btn" data-target="performance">${tr('调整工况与限值','Adjust duty and limits')}</button>
      <button class="btn" data-target="bom">${tr('补充总成报价','Edit BOM')}</button>
      <button class="btn" data-target="robot">${tr('保留混合用量，查看整机','Keep mix and view robot')} →</button></div>`;
  $('#decision-priority').onchange=event=>{
    s.priority=event.target.value;
    saveResearch();renderDecision(root,parts);
  };
  for(const b of panel.querySelectorAll('[data-target]'))b.onclick=()=>visitMarket(supply.id,b.dataset.target);
  for(const b of panel.querySelectorAll('[data-use-route]'))b.onclick=()=>{
    const r=plan.rows.find(item=>item.id===b.dataset.useRoute);
    if(!r?.eligible||!r.robot)return;
    addVersion(tr('切换整机路线前','Before route change'));
    s[r.side].drive=r.id;
    s.robot=r.robot;
    saveResearch();
    visitMarket(r.id,'robot');
  };
}
function selectionReport(parts){
  const s=assembly[assembly.mode],plan=routePlan(s,bomPlans(),parts),fields=engineeringFields();
  const lines=['## '+tr('性能与路线初筛','Performance and routes')+' · '+bomMode(),'',engineeringScope(s),decisionScope(),'',
    selectionOptions()[s.priority]+' · '+decisionSummary(plan),'',
    tr('总成批量','Assembly lot')+' · '+(s.volume||'—')+' / '+tr('全量替换关节数','Joints switched')+' · '+(plan.count??'—'),''];
  for(const [group,params] of Object.entries(s.engineering)){
    const values=group==='duty'&&loadStats(s)?{arm:params.arm}:params;
    const label=group==='duty'?tr('工况','Duty'):parts.find(p=>p.id===group)?.name||bomSide(group);
    lines.push('- '+label+' · '+Object.entries(values).map(([key,v])=>fields[key][0]+' '+(v||'—')+' '+fields[key][1]).join(' / '));
  }
  for(const r of plan.rows)lines.push('','### '+r.part.name+' · '+r.result.label,'',r.reason,'',
    ...r.result.checks.map(c=>'- '+c.name+' · '+engineeringNumber(c.value)+' / '+(c.limit||'—')+' '+c.unit),
    '- '+tr('平均传动损耗','Mean loss')+' · '+engineeringNumber(r.result.loss)+' W',
    '- '+tr('每套 / 全量替换后每台','Per set / per robot after switch')+' · '+selectionMoney(r.unit)+' / '+selectionMoney(r.cost));
  return [...lines,'',...engineeringSources().map(([title,url])=>title+' <'+url+'>')];
}
