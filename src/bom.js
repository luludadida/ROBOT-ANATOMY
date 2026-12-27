/* [INPUT]: sourcing.js 的候选报价和批量核算、marketMoney、任务谱、工程与整机预算情景、候选评审与研究项目的 assembly 与 saveResearch
[OUTPUT]: newAssembly、validAssembly、assemblyTotals、renderAssembly 和 assemblyReport
[POS]: 执行器双路线物料与工装摊销模型，供方案历史和采购评审复用
[PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md */
const bomRoutes={rotary:['planetary','harmonic'],linear:['roller','ball']};
const bomSupport=['motor','encoder','bearing'];
function bomExtras(){
  return {
    housing:tr('壳体与辅料','Housing & supplies'),
    electronics:tr('驱动与线束','Drive & wiring'),
    labor:tr('装配与检测','Assembly & testing'),
    setup:tr('整批工装','Lot tooling')
  };
}
function newAssembly(){
  function scenario(demo){
    const sample={planetary:300,harmonic:350,roller:500,ball:380,motor:250,encoder:100,bearing:50};
    const cfg={volume:demo?'100':'',task:'',engineering:newEngineering(demo),loads:newLoads(),budget:newBudget(demo),robot:newRobotCost(demo),priority:'budget'};
    for(const [side,drives] of Object.entries(bomRoutes)){
      const route={drive:drives[0]};
      for(const id of [...drives,...bomSupport]){
        route[id]={model:'',qty:id==='bearing'?'2':'1',price:demo?String(sample[id]):''};
      }
      cfg[side]={...route,housing:demo?'80':'',electronics:demo?'100':'',labor:demo?'60':'',setup:demo?'1000':''};
    }
    return cfg;
  }
  return {mode:'project',project:scenario(false),example:scenario(true)};
}
function bomBounds(key){
  if(key==='volume')return [1,100000,true];
  if(key==='qty')return [0,100,true];
  if(key==='driveQty')return [1,100,true];
  return [0,1e9,false];
}
function validAssembly(config){
  if(!['project','example'].includes(config.mode))return false;
  const valid=(k,v)=>v===''||(/^[0-9]+(?:\.[0-9]+)?(?:e[-+]?\d+)?$/i.test(v)&&validAmount(v,...bomBounds(k)));
  for(const name of ['project','example']){
    const scenario=config[name];
    if(!valid('volume',scenario.volume)||!validEngineering(scenario.engineering)||!validLoads(scenario.loads)||!validBudget(scenario.budget)||!validRobotCost(scenario.robot)||
       !Object.hasOwn(selectionOptions(),scenario.priority))return false;
    for(const [side,drives] of Object.entries(bomRoutes)){
      const route=scenario[side];
      if(!drives.includes(route.drive))return false;
      for(const k of Object.keys(bomExtras()))if(!valid(k,route[k]))return false;
      for(const id of [...drives,...bomSupport]){
        const line=route[id];
        if(!valid(drives.includes(id)?'driveQty':'qty',line.qty)||!valid('price',line.price))return false;
        if(line.model&&(name==='example'||!marketRows(id).some(r=>r.model===line.model)))return false;
      }
    }
  }
  return true;
}
function bomPlans(){
  return Object.fromEntries([...Object.values(bomRoutes).flat(),...bomSupport].map(id=>[id,sourcingPlan(id)]));
}
function bomBreakdown(scenario,side,plans){
  const route=scenario[side],n=+scenario.volume;
  const volumeOK=validAmount(scenario.volume,...bomBounds('volume'));
  const rows=[route.drive,...bomSupport].map(id=>{
    const line=route[id],qty=+line.qty;
    const result={id,cost:null};
    if(!validAmount(line.qty,...bomBounds('qty')))return result;
    if(qty===0){
      if(bomSupport.includes(id))result.cost=0;
      return result;
    }
    if(!line.model){
      if(validAmount(line.price,...bomBounds('price')))result.cost=qty*line.price;
      return result;
    }
    const idx=marketRows(id).findIndex(r=>r.model===line.model);
    const plan=plans[id],quote=plan?.entries[idx];
    if(!quote||!volumeOK)return result;
    result.review=candidateResult(plan,quote).status;
    if(+plan.volume!==n*qty)result.review+=' · '+tr('批量需复核','Recheck volume');
    const order=lotCost(plan,quote,n*qty);
    if(order){
      result.cost=order.total/n;
      result.order=order.qty;
    }
    return result;
  });
  for(const id of Object.keys(bomExtras())){
    const divisor=id==='setup'?n:1;
    const value=route[id];
    rows.push({id,cost:divisor&&validAmount(value,...bomBounds(id))?value/divisor:null});
  }
  const missing=rows.filter(row=>row.cost===null).length;
  const unit=!volumeOK||missing?null:rows.reduce((sum,row)=>sum+row.cost,0);
  return {rows,missing,unit};
}
function assemblyTotals(config,plans){
  return Object.keys(bomRoutes).map(side=>bomBreakdown(config[config.mode],side,plans).unit);
}
function bomSide(side){
  return side==='rotary'?tr('旋转执行器','Rotary actuator'):tr('直线执行器','Linear actuator');
}
function bomDelta(rotary,linear){
  if(rotary===null||linear===null)return tr('补齐批量及两套物料表后显示差额','Complete both bills and lot size to see the difference');
  const difference=linear-rotary;
  return tr('直线 − 旋转','Linear − rotary')+'　'+(difference<0?'−':difference>0?'+':'')+marketMoney(Math.abs(difference));
}
function bomNumber(key,value,label,bounds=key){
  const [min,max,whole]=bomBounds(bounds);
  return `<input type="number" inputmode="${whole?'numeric':'decimal'}" aria-label="${esc(label)}" data-bom-field="${key}" min="${min}" max="${max}" step="${whole?'1':'any'}" value="${esc(value)}" placeholder="—">`;
}
function bomPanel(scenario,side,parts,demo){
  const route=scenario[side];
  const name=id=>parts.find(p=>p.id===id).name;
  const selected=(v,current,label)=>`<option value="${esc(v)}" ${current===v?'selected':''}>${esc(label)}</option>`;
  const row=id=>{
    const {qty,price,model}=route[id];
    const options=marketRows(id).map(r=>selected(r.model,model,r.company+' · '+r.model)).join('');
    return `<div data-bom-id="${id}" class="bom-row">
      <div><b>${name(id)}</b>
      ${demo?'':`<button class="bom-quote" data-bom-quote="${id}">${tr('报价','Quote')} ↗</button>
      <select data-bom-field="model" aria-label="${name(id)} · ${tr('价格来源','Price source')}">${selected('',model,tr('手填含费单价','Manual landed price'))}${options}</select>`}</div>
      ${bomNumber('qty',qty,name(id)+' · '+tr('数量','Qty'),id===route.drive?'driveQty':'qty')}
      ${model?`<small>${tr('报价联动','Linked')}<br>${esc(model)}</small>`:bomNumber('price',price,name(id)+' · '+tr('含费单价','Landed unit price'))}
      <output></output></div>`;
  };
  return `<section data-bom-side="${side}">
    <div class="bom-head"><h3>${bomSide(side)}</h3><select data-bom-field="drive" aria-label="${bomSide(side)}">${bomRoutes[side].map(id=>selected(id,route.drive,name(id))).join('')}</select></div>
    <div class="bom-result"><strong data-bom-total="${side}"></strong><span></span></div>
    <div class="bom-stack" aria-hidden="true"></div>
    <div class="bom-row bom-label"><span>${tr('物料与来源','Part & source')}</span><span>${tr('用量','Qty')}</span><span>${tr('单价','Price')}</span><span>${tr('每套成本','Per set')}</span></div>
    ${[route.drive,...bomSupport].map(row).join('')}
    ${Object.entries(bomExtras()).map(([id,label])=>`<div class="bom-row bom-extra" data-bom-id="${id}"><span>${label}</span>${bomNumber(id,route[id],label)}<output></output></div>`).join('')}
  </section>`;
}
function bomScope(){
  return tr('同任务下比较预算，须另核行程、推力、扭矩及安装空间。两种路线独立采购，未计整机成本。','Compare budgets for one task. Validate travel, force, torque and packaging separately. Each route is purchased independently. Robot-level costs are excluded.');
}
function bomMode(){
  return assembly.mode==='example'?tr('教学试算 · 虚构价格','Practice · Fictional prices'):tr('项目预算','Project budget');
}
function renderAssembly(root,parts){
  const scenario=assembly[assembly.mode],demo=assembly.mode==='example';
  const plans=bomPlans();
  root.innerHTML=`<div class="bom-lab">
    <div class="bom-settings">
      <label>${tr('共同任务与工况','Shared task and duty')}<input id="bom-task" maxlength="160" value="${esc(scenario.task)}" placeholder="${tr('例如，负载下连续屈伸','Repeated flexion under load')}"></label>
      <label id="bom-volume-label">${tr('总成批量 / 套','Lot / sets')}${bomNumber('volume',scenario.volume,tr('总成批量','Lot size'))}</label>
      <button class="btn" id="bom-example">${demo?tr('返回项目','Back to project'):tr('教学试算','Try example')}</button>
    </div>
    <div class="bom-summary"><b>${bomMode()}</b><strong id="bom-delta" aria-live="polite"></strong></div>
    <p>${bomScope()}</p>
    <div class="bom-grid">${Object.keys(bomRoutes).map(side=>bomPanel(scenario,side,parts,demo)).join('')}</div>
    <p>${tr('人民币计价。手填单价含物流、验证与损耗。联动报价按批量 × 用量重算起订量和损耗，不代表技术准入。壳体、驱动与装配按每套填，工装按整批填。已集成的配套件用量填 0，空白表示待核。','CNY. Manual prices include freight, qualification and losses. Linked quotes recalculate MOQ and losses at lot × quantity, independent of technical clearance. Enter housing, electronics and labor per set, tooling per lot. Use zero for integrated support parts. Blank means unknown.')}</p>
    </div>`;
  root.querySelector('[data-bom-field=volume]').id='bom-volume';
  function refresh(){
    const totals=[];
    for(const panel of root.querySelectorAll('[data-bom-side]')){
      const {rows,missing,unit}=bomBreakdown(scenario,panel.dataset.bomSide,plans);
      totals.push(unit);
      panel.querySelector('[data-bom-total]').textContent=unit===null?'—':marketMoney(unit);
      panel.querySelector('.bom-result span').textContent=unit===null?
        (scenario.volume?tr('待补项','Missing')+' · '+missing:tr('待填批量','Enter lot size')):
        tr('整批','Lot')+' · '+marketMoney(unit*scenario.volume);
      panel.querySelector('.bom-stack').innerHTML=unit?rows.map(({cost},i)=>`<i class="bom-color-${i}" style="width:${100*cost/unit}%"></i>`).join(''):'';
      rows.forEach(({id,cost,order,review},i)=>{
        const row=panel.querySelector('[data-bom-id="'+id+'"]');
        row.classList.add('bom-color-'+i);
        row.querySelector('output').innerHTML=cost===null?tr('待核','Pending'):marketMoney(cost)+(order?`<small>${tr('采购','Buy')} ${order}</small>`:'');
        if(review){
          const note=document.createElement('small');
          note.textContent=review;
          row.querySelector('output').append(note);
        }
      });
    }
    root.querySelector('#bom-delta').textContent=bomDelta(...totals);
  }
  root.querySelector('#bom-example').onclick=()=>{
    assembly.mode=demo?'project':'example';
    saveResearch();
    renderAssembly(root,parts);
  };
  root.querySelector('#bom-task').oninput=e=>{
    scenario.task=e.target.value;
    saveResearch();
  };
  for(const button of root.querySelectorAll('[data-bom-quote]'))button.onclick=()=>visitMarket(button.dataset.bomQuote,'cost');
  for(const field of root.querySelectorAll('[data-bom-field]')){
    const k=field.dataset.bomField;
    const side=field.closest('[data-bom-side]')?.dataset.bomSide;
    const row=field.closest('[data-bom-id]')?.dataset.bomId;
    const target=side?scenario[side]:scenario;
    const holder=['qty','price','model'].includes(k)?target[row]:target;
    field.oninput=()=>{
      if(field.tagName==='SELECT'){
        holder[k]=field.value;
        saveResearch();
        renderAssembly(root,parts);
        const panel=root.querySelector('[data-bom-side="'+side+'"]');
        (row?panel.querySelector('[data-bom-id="'+row+'"]'):panel).querySelector('[data-bom-field="'+k+'"]').focus({preventScroll:true});
      }else{
        holder[k]=field.validity.valid&&field.value!==''?String(+field.value):'';
        refresh();
        saveResearch();
      }
    };
  }
  refresh();
}
function assemblyReport(parts){
  const scenario=assembly[assembly.mode],plans=bomPlans(),extras=bomExtras();
  const lines=['## '+bomMode(),'',bomScope(),'',tr('任务','Task'),'',...scenario.task.split('\n').map(line=>'    '+(line||'—')),'',
    tr('批量','Lot')+' · '+(scenario.volume||'—'),bomDelta(...assemblyTotals(assembly,plans))];
  for(const side of Object.keys(bomRoutes)){
    const {rows,unit}=bomBreakdown(scenario,side,plans);
    lines.push('','### '+bomSide(side),'',unit===null?tr('待补成本','Costs pending'):marketMoney(unit)+' / '+tr('套','set')+' · '+tr('整批','Lot')+' '+marketMoney(unit*scenario.volume),'');
    for(const {id,cost,order,review} of rows){
      const row=scenario[side][id];
      const label=extras[id]||parts.find(p=>p.id===id).name;
      const detail=extras[id]?(row||'—'):(row.qty||'—')+' × '+(row.model||tr('手填','Manual')+' '+(row.price||'—'));
      lines.push('- '+label+' · '+detail+(order?' · '+tr('采购','Order')+' '+order:'')+' → '+(cost===null?'—':marketMoney(cost))+(review?' · '+review:''));
    }
  }
  return lines;
}
