/* [INPUT]: 工况平均功率与等效扭矩、整机物料成本、采购准入和研究项目
[OUTPUT]: newBudget、validBudget、budgetFields、budgetResult、renderBudget 和 budgetReport
[POS]: 整机约束与能量平衡。多目标视图和方案前沿共用同一计算口径
[PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md */
function budgetDrivers(){
  return {
    planetary:tr('行星减速器','Planetary'),
    harmonic:tr('谐波减速器','Strain wave'),
    roller:tr('行星滚柱丝杠','Roller screw'),
    ball:tr('滚珠丝杠','Ball screw')
  };
}
function budgetMetrics(){
  return {
    cost:[tr('单机成本','Unit cost'),'CNY','maxCost'],
    mass:[tr('整机质量','Robot mass'),'kg','maxMass'],
    power:[tr('平均电功率','Avg. input'),'W','maxPower'],
    heat:[tr('平均散热需求','Avg. heat'),'W','maxHeat'],
    runtime:[tr('估算续航','Runtime'),'h','minRuntime']
  };
}
function budgetFields(){
  const labels={
    baseMass:tr('含电池基体 / kg','Base incl. battery / kg'),
    basePower:tr('非执行器基载 / W','Other loads / W'),
    energy:tr('可用电量 / Wh','Usable energy / Wh'),
    maxCost:tr('成本上限 / 元','Cost cap / CNY'),
    maxMass:tr('质量上限 / kg','Mass cap / kg'),
    maxPower:tr('平均功率上限 / W','Input cap / W'),
    maxHeat:tr('平均散热能力 / W','Cooling capacity / W'),
    minRuntime:tr('最低续航 / h','Runtime floor / h')
  };
  for(const [id,name] of Object.entries(budgetDrivers())){
    labels[id+'Mass']=name+tr('总成 / kg',' assembly / kg');
    labels[id+'Copper']=name+tr('铜耗系数',' copper factor')+' · W/(N·m)²';
    labels[id+'Idle']=name+tr('固定损耗 / W',' fixed loss / W');
  }
  return labels;
}
function newBudget(demo){
  const cfg={
    baseMass:'18.2',basePower:'90',energy:'660',
    maxCost:'',maxMass:'',maxPower:'',maxHeat:'',minRuntime:'',
    planetaryMass:'0.92',planetaryCopper:'3',planetaryIdle:'2',
    harmonicMass:'0.68',harmonicCopper:'5',harmonicIdle:'2',
    rollerMass:'1.05',rollerCopper:'3',rollerIdle:'1.5',
    ballMass:'0.78',ballCopper:'3.5',ballIdle:'1.8'
  };
  if(!demo)for(const k of Object.keys(cfg))cfg[k]='';
  return cfg;
}
function budgetMinimum(k){
  return (k==='energy'||(k.endsWith('Mass')&&k!=='maxMass'))?0.0001:0;
}
function validBudget(cfg){
  return Object.keys(newBudget(false)).every(k=>{
    const v=cfg?.[k];
    return v===''||(typeof v==='string'&&/^[0-9]+(?:\.[0-9]+)?(?:e[-+]?\d+)?$/i.test(v)&&validAmount(v,budgetMinimum(k)));
  });
}
function budgetSum(values){
  return values.every(Number.isFinite)?values.reduce((sum,v)=>sum+v,0):null;
}
function budgetResult(scenario,plans){
  const cfg=scenario.budget,issues=[],drivers=budgetDrivers();
  const read=k=>validAmount(cfg[k],budgetMinimum(k))?+cfg[k]:null;
  const base=read('basePower'),energy=read('energy');
  const rows=[{label:tr('基体与其他系统','Base and auxiliaries'),mass:read('baseMass'),power:base,heat:base}];
  for(const side of Object.keys(bomRoutes)){
    const n=scenario.robot[side],route=scenario[side],id=route.drive;
    if(!validAmount(n,...robotBounds(side))){
      issues.push(bomSide(side)+tr('用量待填',' count missing'));
      rows.push({label:bomSide(side),mass:null,power:null,heat:null});
      continue;
    }
    if(+n===0)continue;
    const d=engineeringVerdict(scenario,side);
    if(d.level!=='pass')issues.push(drivers[id]+' · '+(d.reason||d.label));
    for(const part of [id,...bomSupport]){
      const line=route[part];
      if(!line.model||!+line.qty)continue;
      const plan=plans[part],entry=plan.entries[marketRows(part).findIndex(r=>r.model===line.model)];
      if(!entry)continue;
      const result=candidateResult(plan,entry);
      if(entry.gate==='fail'||result.delivery!==null&&result.delivery<0)issues.push(line.model+' · '+result.status);
    }
    const kg=read(id+'Mass'),factor=read(id+'Copper'),idle=read(id+'Idle');
    const eta=scenario.engineering[id].efficiency/100;
    const copper=factor!==null&&Number.isFinite(d.rms)?factor*d.rms*d.rms:null;
    // Braking heat comes from the load, not from the battery.
    const shaft=eta>0&&Number.isFinite(d.averageOutput)?d.averageOutput/eta:null;
    const input=budgetSum([shaft,copper,idle]),heat=budgetSum([d.loss,d.braking,copper,idle]);
    const scale=v=>v===null?null:v*n;
    rows.push({label:drivers[id]+' × '+n,mass:scale(kg),power:scale(input),heat:scale(heat),
      copper:scale(copper),idle:scale(idle),loss:scale(d.loss??null),braking:scale(d.braking??null)});
  }
  if(rows.length===1)issues.push(tr('至少配置一个执行器','At least one actuator is required'));
  const sum=k=>budgetSum(rows.map(row=>row[k]));
  const power=sum('power');
  const result={rows,cost:robotCostTotal(scenario,plans),mass:sum('mass'),power,heat:sum('heat'),
    runtime:power>0&&energy!==null?energy/power:null};
  const gaps={};
  for(const [k,[name,unit,key]] of Object.entries(budgetMetrics())){
    const limit=read(key),actual=result[k];
    const gap=limit===null||actual===null?null:k==='runtime'?actual-limit:limit-actual;
    gaps[k]=gap;
    if(actual===null)issues.push(name+tr('待核',' missing'));
    else if(gap!==null&&gap < -1e-9)issues.push(name+tr('差额 ',' shortfall ')+engineeringNumber(-gap)+' '+unit);
  }
  return {...result,gaps,issues,feasible:issues.length===0};
}
function budgetScope(){
  return tr('每个在用总成重复相同负载谱。电池与非执行器部件计入基体，仅填写可供使用的电量。总成质量含电机、传动、支承和驱动。更换电池后需同步更新基体质量和整机成本。','Each installed actuator repeats the same duty. Include the battery in base mass. Enter usable energy only. Assembly mass includes motor, drive, support and electronics. Update base mass and cost when changing batteries.');
}
function budgetTheory(){
  return tr('铜耗 = 系数 × 电机等效扭矩²。系数按实测拟合，或由一致电流口径的绕组电阻除以扭矩常数平方估算。电功率计正向机械输出除以传动效率、铜耗、固定损耗和基载。制动不回收，轴端吸收功率与双向传动损耗均按发热计，另加铜耗、固定损耗和全转热基载。续航为可用电量除以平均电功率。仅作稳态估算，需另核峰值电流、局部温升与降额。','Copper loss = factor × squared RMS motor torque. Fit the factor or estimate resistance divided by the squared torque constant using consistent current conventions. Battery draw includes positive output divided by drive efficiency, copper, fixed losses and base loads. No regeneration. Heat includes absorbed braking, bidirectional transmission losses, copper, fixed losses and all base loads. Runtime = usable Wh / mean W. Check peak current, local temperature and derating separately.');
}
function budgetConstraints(){
  return tr('硬约束留空表示不限。整机成本页的目标仅供对照。如需排除超预算方案，请填成本上限。','Blank limits are inactive. The robot cost target is advisory. Enter a cost cap to exclude over-budget options.');
}
function budgetValue(k,v){
  if(v===null)return '—';
  return k==='cost'?marketMoney(v):engineeringNumber(v)+' '+budgetMetrics()[k][1];
}
function budgetStatus(result){
  return result.feasible?tr('通过已设约束','Meets active constraints'):result.issues.join(' · ');
}
function renderBudget(root,parts){
  const s=assembly[assembly.mode],cfg=s.budget,plans=bomPlans(),labels=budgetFields(),metrics=budgetMetrics();
  const input=k=>`<input type="number" data-budget-field="${k}" aria-label="${labels[k]}" min="${budgetMinimum(k)}" max="1000000000" step="any" inputmode="decimal" placeholder="—" value="${esc(cfg[k])}">`;
  const field=k=>`<label>${labels[k]}${input(k)}</label>`;
  root.innerHTML=`<section class="multi-budget">
    <div class="budget-kpis">${Object.entries(metrics).map(([k,[name]])=>`<div>${name}<strong id="budget-${k}"></strong><small></small></div>`).join('')}</div>
    <div id="budget-status" role="status"></div>
    <div class="budget-main">
      <div><h3>${tr('质量与能量分配','Mass and energy breakdown')}</h3>
        <div id="budget-bars"></div>
        <div id="budget-detail"></div>
      </div>
      <div><h3>${tr('负载与电量','Base loads and energy')}</h3>
        <div class="budget-base">${['baseMass','basePower','energy'].map(field).join('')}</div>
        <h3>${tr('单套执行器参数','Per-actuator inputs')}</h3>
        <div class="budget-row"><b>${tr('路线','Drive')}</b><b>kg</b><b>${tr('铜耗系数','Copper factor')}</b><b>${tr('固定损耗','Fixed loss')} W</b></div>
        ${Object.entries(budgetDrivers()).map(([id,name])=>`<div class="budget-row"><span>${name}</span>${input(id+'Mass')}${input(id+'Copper')}${input(id+'Idle')}</div>`).join('')}
        <p>${tr('铜耗系数单位','Copper factor unit')} · W/(N·m)²</p>
      </div>
    </div>
    <h3>${tr('硬约束','Hard limits')}</h3>
    <div class="budget-limits">${Object.values(metrics).map(([, ,key])=>field(key)).join('')}</div>
    <p>${budgetConstraints()}</p>
    <div class="supply-actions">
      <button class="btn primary" data-budget-nav="frontier">${tr('查看帕累托前沿','Explore Pareto frontier')} →</button>
      <button class="btn" data-budget-nav="robot">${tr('调整用量与成本','Edit quantities and costs')}</button>
      <button class="btn" data-budget-nav="loads">${tr('核对负载谱','Review duty cycle')}</button>
    </div>
    <details><summary>${tr('计算依据与适用边界','Model and limitations')}</summary><p>${budgetScope()}</p><p>${budgetTheory()}</p>
      ${supplySource({title:'maxon · '+tr('电机常数','Motor constants'),url:'https://support.maxongroup.com/hc/en-us/articles/360005873794-Motor-constants'})}</details>
  </section>`;
  function refresh(){
    const result=budgetResult(s,plans);
    for(const k of Object.keys(metrics)){
      const value=root.querySelector('#budget-'+k),gap=result.gaps[k];
      value.textContent=budgetValue(k,result[k]);
      value.parentElement.classList.toggle('over',gap!==null&&gap < -1e-9);
      value.nextElementSibling.textContent=gap===null?tr('余量未核','No margin calculated'):
        (gap < -1e-9?tr('缺口 ','Shortfall '):tr('余量 ','Margin '))+budgetValue(k,Math.abs(gap));
    }
    const status=root.querySelector('#budget-status');
    status.textContent=budgetStatus(result);
    status.classList.toggle('over',!result.feasible);
    root.querySelector('#budget-bars').innerHTML=['mass','power','heat'].map(k=>{
      const sum=result.rows.reduce((total,r)=>total+(r[k]??0),0);
      return `<div class="budget-stack"><b>${metrics[k][0]}</b><div>${result[k]===null?tr('待核','Pending'):result.rows.map(r=>`<i style="width:${sum?100*r[k]/sum:0}%"></i>`).join('')}</div></div>`;
    }).join('');
    root.querySelector('#budget-detail').innerHTML=result.rows.map(r=>`<div><b>${esc(r.label)}</b>
      <span>${['mass','power','heat'].map(k=>metrics[k][0]+' '+budgetValue(k,r[k])).join(' · ')}</span>
      ${r.copper===undefined?'':`<small>${tr('铜耗','Copper')} ${engineeringNumber(r.copper)} W · ${tr('传动','Drive')} ${engineeringNumber(r.loss)} W · ${tr('制动','Braking')} ${engineeringNumber(r.braking)} W · ${tr('固定','Fixed')} ${engineeringNumber(r.idle)} W</small>`}</div>`).join('');
  }
  for(const el of root.querySelectorAll('[data-budget-field]'))el.oninput=()=>{
    cfg[el.dataset.budgetField]=el.validity.valid&&el.value!==''?String(Number(el.value)):'';
    refresh();saveResearch();
  };
  for(const button of root.querySelectorAll('[data-budget-nav]'))button.onclick=()=>visitMarket(supply.id,button.dataset.budgetNav);
  refresh();
}
function budgetReport(parts){
  const s=assembly[assembly.mode],r=budgetResult(s,bomPlans()),metrics=budgetMetrics();
  return ['## '+tr('整机多目标预算','Whole-robot budgets')+' · '+bomMode(),'',budgetStatus(r),'',
    ...Object.entries(metrics).map(([k,[name]])=>'- '+name+' · '+budgetValue(k,r[k])),'',
    ...r.rows.map(row=>'- '+row.label+' · '+['mass','power','heat'].map(k=>metrics[k][0]+' '+budgetValue(k,row[k])).join(' / ')),'',
    ...Object.entries(budgetFields()).map(([k,label])=>'- '+label+' · '+(s.budget[k]||'—')),'',
    budgetConstraints(),budgetScope(),budgetTheory(),'https://support.maxongroup.com/hc/en-us/articles/360005873794-Motor-constants',''];
}
