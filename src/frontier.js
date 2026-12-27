/* [INPUT]: budgetResult、engineeringVerdict、bomRoutes 与项目版本
[OUTPUT]: frontierStudy、dominatesDesign、renderFrontier 和 frontierReport
[POS]: 固定任务及关节总数下枚举整数配比，筛选可行解并解释支配关系
[PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md */
const frontierKeys=['cost','mass','power','heat','use'];
function dominatesDesign(a,b){
  return frontierKeys.every(k=>a[k]<=b[k])&&frontierKeys.some(k=>a[k]<b[k]);
}
function frontierStudy(s,plans){
  const n=+s.robot.rotary+ +s.robot.linear,rows=[];
  if(s.robot.rotary!==''&&s.robot.linear!==''&&n>0){
    for(let rotary=Math.max(0,n-100);rotary<=Math.min(100,n);rotary++){
      const linear=n-rotary;
      for(const r of rotary?bomRoutes.rotary:[s.rotary.drive]){
        for(const l of linear?bomRoutes.linear:[s.linear.drive]){
          const robot={...s.robot,rotary:String(rotary),linear:String(linear)};
          const trial={...s,robot,rotary:{...s.rotary,drive:r},linear:{...s.linear,drive:l}};
          const result=budgetResult(trial,plans);
          const used=Object.keys(bomRoutes).filter(k=>+robot[k]>0);
          const ratios=used.flatMap(k=>engineeringVerdict(trial,k).checks.map(c=>c.use));
          const use=ratios.every(Number.isFinite)?Math.max(...ratios)*100:null;
          const current=rotary===+s.robot.rotary&&s.rotary.drive===r&&s.linear.drive===l;
          rows.push({...result,robot,r,l,current,use,index:rows.length});
        }
      }
    }
  }
  const eligible=rows.filter(row=>row.feasible&&frontierKeys.every(k=>Number.isFinite(row[k])));
  for(const row of eligible)row.witness=eligible.find(b=>dominatesDesign(b,row))?.index;
  const front=eligible.filter(r=>r.witness===undefined);
  return {rows,eligible,front};
}
function designName(r){
  const labels=budgetDrivers();
  return [+r.robot.rotary?labels[r.r]+' × '+r.robot.rotary:'',+r.robot.linear?labels[r.l]+' × '+r.robot.linear:''].filter(Boolean).join(' + ');
}
function frontierScope(){
  return tr('固定任务、关节总数与电池，分别枚举旋转和直线各一种传动及整数用量。仅在可行方案中同时最小化成本、质量、功率、散热与最高性能利用率。续航随功率反向变化。二维投影不改变前沿。','Fixed task, joint count and battery. Enumerate integer splits with one drive per family. Minimize cost, mass, power, heat and highest limit utilization among feasible designs. Runtime varies inversely with power. Projection does not change membership.');
}
function designValue(key,v){
  return key==='use'?(v==null?'—':engineeringNumber(v)+'%'):budgetValue(key,v);
}
function frontierChart(data,key,chosen){
  const rows=data.eligible;
  if(!rows.length)return `<p>${tr('暂无可行点。请检查任务、用量、限值与物料成本。','No feasible points. Check duty, quantities, limits and BOM.')}</p>`;
  function axis(k){
    const vals=rows.map(r=>r[k]),low=Math.min(...vals),high=Math.max(...vals);
    const pad=(high-low)*.08||Math.max(1,high*.02);
    return {min:low-pad,range:high-low+2*pad};
  }
  const x=axis('cost'),y=axis(key);
  const ticks=Array.from({length:5},(_,i)=>i/4);
  const order=[...rows].sort((a,b)=>(a.index===chosen?2:a.witness==null?1:0)-(b.index===chosen?2:b.witness==null?1:0));
  return `<svg viewBox="0 0 690 320" class="pareto-plot" aria-label="${tr('成本与目标投影','Cost and objective projection')}">
    ${ticks.map(t=>`<path d="M80 ${20+246*t}h574 M${80+t*574} 20v246" stroke="var(--line)"/>
      <text x="70" y="${24+t*246}" text-anchor="end">${engineeringNumber(y.min+(1-t)*y.range)}</text>
      <text x="${80+574*t}" y="286" text-anchor="middle">${engineeringNumber(x.min+t*x.range)}</text>`).join('')}
    <text x="360" y="313" text-anchor="middle">${tr('单机成本','Unit cost')} · CNY</text>
    ${order.map(r=>`<circle data-design="${r.index}" cx="${80+(r.cost-x.min)/x.range*574}" cy="${266-(r[key]-y.min)/y.range*246}" r="${r.index===chosen?8:5}" class="${r.witness==null?'efficient':''} ${r.index===chosen?'chosen':''}"><title>${esc(designName(r))} · ${marketMoney(r.cost)} · ${designValue(key,r[key])}</title></circle>`).join('')}
    </svg>`;
}
function renderFrontier(root){
  const panel=studyFrame(root,'frontier'),s=assembly[assembly.mode],data=frontierStudy(s,bomPlans());
  const {rows,eligible,front}=data;
  const metrics={...budgetMetrics(),use:[tr('最高性能利用率','Peak utilization'),'%']};
  const ordered=[...front,...eligible.filter(r=>r.witness!=null),...rows.filter(r=>!r.feasible)];
  const tag=r=>!r.feasible?tr('排除','Excluded'):r.witness!=null?tr('被支配','Dominated'):tr('前沿','Frontier');
  const options=ordered.map(r=>`<option value="${r.index}">${r.current?'★ ':''}${tag(r)} · ${esc(designName(r))}</option>`).join('');
  panel.innerHTML=`<div class="eng-answer">${tr('枚举','Tested')} ${rows.length}　→　${tr('可行','Feasible')} ${eligible.length}　→　${tr('帕累托前沿','Pareto frontier')} ${front.length}
    <small>${tr('蓝色为前沿，灰色为被支配方案。★ 当前配置','Blue frontier · Grey dominated · ★ Current design')}</small></div>
    <div class="pareto-main"><div><label>${tr('纵轴','Y axis')} <select id="pareto-axis">${['power','mass','heat','use','runtime'].map(k=>`<option value="${k}">${metrics[k].slice(0,2).join(' · ')}</option>`).join('')}</select></label><div id="pareto-chart"></div></div>
    <section><select id="pareto-design" aria-label="${tr('选择配置','Choose a design')}">${options}</select>
    <div id="pareto-detail"></div></section></div>
    <p>${frontierScope()} ${tr('若另一方案各项不差且至少一项更好，当前方案被支配。未核验量产与机构等效性。','A design is dominated if another is no worse on all objectives and better on at least one. Production and physical equivalence remain unverified.')}</p>
    <div class="eng-actions"><button class="btn" id="frontier-budget">${tr('调整预算约束','Adjust constraints')}</button><button class="btn" id="frontier-robot">${tr('调整关节用量','Edit joint counts')}</button>
    <button class="btn" id="frontier-download">${tr('导出全部方案','Export all designs')} ↓ CSV</button></div>`;
  const pick=$('#pareto-design'),axis=$('#pareto-axis');
  function focus(index){
    const r=rows[index];
    $('#pareto-chart').innerHTML=frontierChart(data,axis.value,index);
    if(!r)return;
    pick.value=String(index);
    const better=rows[r.witness];
    $('#pareto-detail').innerHTML=`<h3>${tag(r)}</h3>${Object.entries(metrics).map(([k,[label]])=>`<div><span>${label}</span><b>${designValue(k,r[k])}</b></div>`).join('')}
      <p>${esc(better?tr('支配该方案的示例 · ','Dominated by ')+designName(better):budgetStatus(r))}</p>
      ${better?`<button class="btn" data-design="${better.index}">${tr('查看更优方案','Inspect alternative')}</button>`:''}
      <button class="btn primary" id="pareto-use" ${!r.feasible||r.current?'disabled':''}>${r.current?tr('当前配置','Current'):tr('保存版本并采用','Snapshot & apply')}</button>`;
    $('#pareto-use').onclick=()=>{
      if(!r.feasible||r.current)return;
      addVersion(tr('采用前沿分析方案前','Before applying design'));
      s.rotary.drive=r.r;s.linear.drive=r.l;s.robot=r.robot;
      saveResearch();visitMarket(supply.id,'budget');
    };
  }
  panel.onclick=e=>{
    const node=e.target.closest('[data-design]');
    if(node)focus(+node.dataset.design);
  };
  pick.onchange=axis.onchange=()=>focus(+pick.value);
  $('#frontier-budget').onclick=()=>visitMarket(supply.id,'budget');
  $('#frontier-robot').onclick=()=>visitMarket(supply.id,'robot');
  $('#frontier-download').onclick=()=>{
    const quote=v=>'"'+String(v??'').replaceAll('"','""')+'"';
    downloadReview(['\uFEFFrotary,rotary_count,linear,linear_count,cost_CNY,mass_kg,power_W,heat_W,runtime_h,use_pct,status,reason',
      ...ordered.map(r=>[r.r,r.robot.rotary,r.l,r.robot.linear,r.cost,r.mass,r.power,r.heat,r.runtime,r.use,tag(r),r.witness==null?budgetStatus(r):designName(rows[r.witness])].map(quote).join(','))],'pareto.csv','text/csv');
  };
  focus(eligible.find(r=>r.current)?.index??ordered[0]?.index);
}
function frontierReport(s,plans){
  const {rows,eligible,front}=frontierStudy(s,plans);
  return ['## '+tr('帕累托前沿','Pareto frontier'),'',frontierScope(),'',
    tr('枚举 / 可行 / 前沿','Tested / feasible / frontier')+' · '+[rows.length,eligible.length,front.length].join(' / '),'',
    tr('单机成本 / 整机质量 / 平均电功率 / 平均散热需求 / 最高性能利用率 / 估算续航','Unit cost / mass / mean input / mean heat / peak utilization / runtime'),'',
    ...front.map(r=>'- '+designName(r)+' · '+[...frontierKeys,'runtime'].map(k=>designValue(k,r[k])).join(' / '))];
}
