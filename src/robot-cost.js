/* [INPUT]: bom.js 的分路线批量成本、工程筛选结果与项目存储
[OUTPUT]: newRobotCost、validRobotCost、robotCostLabels、robotCostTotal、renderRobotCost 与 robotCostReport
[POS]: 将总成用量折算为整机采购批量，统一瀑布图、敏感性和版本口径
[PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md */
function robotCostLabels(){
  return {
    units:tr('整机批量 / 台','Robot lot size'),
    rotary:tr('旋转执行器','Rotary actuators'),linear:tr('直线执行器','Linear actuators'),
    target:tr('目标成本 / 元每台','Target CNY / robot'),cut:tr('单项降幅 / %','Reduction / %'),
    sensors:tr('感知系统','Sensors'),compute:tr('计算与控制','Compute & control'),
    power:tr('能源与配电','Power'),structure:tr('结构与外壳','Frame & covers'),
    hands:tr('末端与其他','End effectors & other'),integration:tr('整机装配与测试','Integration & testing')
  };
}
const robotOverheads=['sensors','compute','power','structure','hands','integration'];
function newRobotCost(demo){
  const inputs={units:'100',rotary:'12',linear:'4',target:'25000',cut:'10',sensors:'1200',
    compute:'2500',power:'1600',structure:'1800',hands:'1200',integration:'800'};
  if(!demo)for(const key of Object.keys(inputs))if(key!=='cut')inputs[key]='';
  return inputs;
}
function robotBounds(key){
  if(key==='units')return bomBounds('volume');
  if(Object.hasOwn(bomRoutes,key))return bomBounds('qty');
  if(key==='cut')return [0,100,false];
  return [0,1e9,false];
}
function validRobotCost(cfg){
  return Object.keys(newRobotCost(false)).every(key=>{
    const v=cfg?.[key];
    return v===''||(typeof v==='string'&&/^[0-9]+(?:\.[0-9]+)?(?:e[-+]?\d+)?$/i.test(v)&&validAmount(v,...robotBounds(key)));
  });
}
function robotCostRows(scenario,plans){
  const cfg=scenario.robot,labels=robotCostLabels();
  const lotKnown=validAmount(cfg.units,...robotBounds('units'));
  const rows=Object.keys(bomRoutes).map(key=>{
    const row={key,label:labels[key],amount:null,lot:null};
    if(!validAmount(cfg[key],...robotBounds(key)))return row;
    const count=Number(cfg[key]);
    if(count===0)return {...row,amount:0,lot:0};
    if(!lotKnown)return row;
    row.lot=count*Number(cfg.units);
    const {unit}=bomBreakdown({...scenario,volume:String(row.lot)},key,plans);
    if(unit!==null)row.amount=unit*count;
    return row;
  });
  for(const key of robotOverheads){
    rows.push({key,label:labels[key],amount:validAmount(cfg[key],...robotBounds(key))?Number(cfg[key]):null});
  }
  const total=lotKnown&&rows.every(r=>r.amount!==null)?rows.reduce((sum,r)=>sum+r.amount,0):null;
  const gap=total!==null&&validAmount(cfg.target,...robotBounds('target'))?total-cfg.target:null;
  const impacts=total!==null&&validAmount(cfg.cut,...robotBounds('cut'))?
    rows.filter(r=>r.amount>0).map(r=>({...r,saving:r.amount*cfg.cut/100})).sort((a,b)=>b.saving-a.saving):[];
  return {rows,total,gap,impacts};
}
function robotCostTotal(scenario,plans){
  return robotCostRows(scenario,plans).total;
}
function robotScope(){
  return tr('两类执行器分别按整机批量 × 每台用量重算，独立采购。其他系统仅填未计入总成的每台成本。空白待核，未使用填 0。教学数据为虚构假设，非 G1 物料清单。','Each actuator family is ordered separately at robot lot × units per robot. Enter other costs once per robot, excluding assembly BOM items. Blank means unknown, zero means unused. Practice values are fictional and do not describe the G1 BOM.');
}
function robotSensitivityNote(){
  return tr('每次仅将一项含摊销的总成本降低指定比例，其他不变。节省额按每台计算，不能视作供应商报价。','Reduce one category at a time, including allocated charges. Savings are per robot, not vendor quotes.');
}
function robotGapLabel(gap){
  if(gap===null)return tr('待核','Pending');
  if(Math.abs(gap)<.005)return tr('达到目标','On target');
  return (gap>0?tr('需降 ','Over by '):tr('余量 ','Under by '))+marketMoney(Math.abs(gap));
}
function robotCostValue(n){
  return n===null?'—':marketMoney(n);
}
function robotRouteNote(scenario,row){
  if(row.lot===0)return tr('未使用','Unused');
  const limit=bomBounds('volume')[1];
  if(row.lot>limit)return tr('总成批量超出上限 ','Assembly lot exceeds ')+limit;
  const count=row.lot===null?'—':row.lot;
  return tr('采购 ','Order ')+count+tr(' 套',' sets')+' · '+engineeringVerdict(scenario,row.key).label;
}
function renderRobotCost(root,parts){
  const scenario=assembly[assembly.mode],cfg=scenario.robot,plans=bomPlans(),labels=robotCostLabels();
  const input=key=>{
    const [min,max,whole]=robotBounds(key);
    const suffix=Object.hasOwn(bomRoutes,key)?tr(' / 套每台',' / robot'):'';
    return `<label>${labels[key]}${suffix}<input type="number" inputmode="${whole?'numeric':'decimal'}" data-robot-field="${key}" min="${min}" max="${max}" step="${whole?1:'any'}" value="${esc(cfg[key])}" placeholder="—"></label>`;
  };
  root.innerHTML=`<section class="robot-budget">
    <div class="robot-inputs">${['units','rotary','linear','target','cut'].map(input).join('')}</div>
    <p>${robotScope()}</p>
    <div class="robot-metrics" aria-live="polite">
      <div>${tr('每台成本','Per robot')}<strong id="robot-total"></strong></div>
      <div>${tr('整批预算','Lot budget')}<strong id="robot-lot"></strong></div>
      <div>${tr('目标差额','Target gap')}<strong id="robot-gap"></strong></div>
    </div>
    <div class="robot-plots">
      <section><h3>${tr('整机成本瀑布 · 元 / 台','Cost waterfall · CNY per robot')}</h3><div id="robot-waterfall"></div></section>
      <section><h3>${tr('降本敏感性 · 节省额','Sensitivity · Savings')}</h3><div id="robot-impacts"></div><p>${robotSensitivityNote()}</p></section>
    </div>
    <h3>${tr('其他系统 · 元 / 台','Other systems · CNY per robot')}</h3>
    <div class="robot-inputs robot-extras">${robotOverheads.map(input).join('')}</div>
    <p>${tr('性能预筛和预算分别判断。未通过或待核的路线仍计入预算。','Budget includes selected routes even if performance checks fail or remain open.')}</p>
    <div class="supply-actions"><button class="btn" data-robot-nav="bom">${tr('调整总成物料','Edit actuator BOM')} →</button>
      <button class="btn" data-robot-nav="decision">${tr('复核路线决策','Review decision')} →</button></div>
    </section>`;
  function refresh(){
    const {rows,total,gap,impacts}=robotCostRows(scenario,plans);
    root.querySelector('#robot-total').textContent=robotCostValue(total);
    root.querySelector('#robot-lot').textContent=robotCostValue(total===null?null:total*cfg.units);
    root.querySelector('#robot-gap').textContent=robotGapLabel(gap);
    const known=rows.reduce((sum,r)=>sum+(r.amount??0),0);
    const scale=n=>known?100*n/known:0;
    let start=0;
    const bars=rows.map(row=>{
      const linked=Object.hasOwn(bomRoutes,row.key);
      const bar=`<div class="robot-step" data-robot-item="${row.key}">
        <span>${row.label}</span><div aria-hidden="true"><i style="left:${scale(start)}%;width:${scale(row.amount??0)}%"></i></div><b>${robotCostValue(row.amount)}</b>
        ${linked?`<small>${esc(robotRouteNote(scenario,row))}</small>`:''}</div>`;
      start+=row.amount??0;
      return bar;
    });
    root.querySelector('#robot-waterfall').innerHTML=bars.join('')+`<div class="robot-step robot-sum">
      <span>${total===null?tr('已知小计','Known only'):tr('合计','Total')}</span>
      <div aria-hidden="true"><i style="width:${known?100:0}%"></i></div><b>${rows.some(r=>r.amount!==null)?marketMoney(known):'—'}</b></div>`;
    root.querySelector('#robot-impacts').innerHTML=impacts.length?impacts.map(r=>`<div class="robot-step" data-robot-impact="${r.key}">
      <span>${r.label}</span><div aria-hidden="true"><i style="width:${impacts[0].saving?100*r.saving/impacts[0].saving:0}%"></i></div><b>${marketMoney(r.saving)}</b></div>`).join(''):
      `<p>${tr('填写批量、全部成本和降幅后，按节省额排列非零项目。','Complete the lot size, all costs and reduction rate to rank nonzero categories.')}</p>`;
  }
  for(const field of root.querySelectorAll('[data-robot-field]'))field.oninput=()=>{
    cfg[field.dataset.robotField]=field.validity.valid&&field.value!==''?String(Number(field.value)):'';
    refresh();
    saveResearch();
  };
  for(const button of root.querySelectorAll('[data-robot-nav]'))button.onclick=()=>visitMarket(supply.id,button.dataset.robotNav);
  refresh();
}
function robotCostReport(parts){
  const scenario=assembly[assembly.mode],cfg=scenario.robot;
  const {rows,total,gap,impacts}=robotCostRows(scenario,bomPlans()),labels=robotCostLabels();
  return ['## '+tr('整机成本','Robot budget')+' · '+bomMode(),'',robotScope(),'',
    labels.units+' · '+(cfg.units||'—')+' / '+labels.target+' · '+(cfg.target||'—'),'',
    ...rows.map(row=>{
      const note=Object.hasOwn(bomRoutes,row.key)?' · '+(cfg[row.key]||'—')+tr(' 套每台',' per robot')+' · '+robotRouteNote(scenario,row):'';
      return '- '+row.label+' · '+robotCostValue(row.amount)+note;
    }),'',tr('每台成本','Per robot')+' · '+robotCostValue(total)+' / '+tr('整批预算','Lot budget')+' · '+robotCostValue(total===null?null:total*cfg.units)+' / '+robotGapLabel(gap),'',
    labels.cut+' · '+(cfg.cut||'—'),robotSensitivityNote(),'',...impacts.map(r=>'- '+r.label+' · '+marketMoney(r.saving)),''];
}
