/* [INPUT]: supplier-facts.js 的三个对照维度、sourcing.js 的研究情景、supply.js 的导航、部件选择与下载清单、项目保存
[OUTPUT]: marketTabs、renderMarket、marketLiteral 和 marketReport
[POS]: 企业关系、成本与选型共用同一部件上下文及候选顺序
[PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md */
function marketTabs(){
  return [['vendors',tr('供应商对照','Supplier comparison')],['cost',tr('成本与风险','Cost & risk')],['rating',tr('选型评分','Scorecard')]];
}
function marketCriteria(){
  return [tr('性能余量','Performance'),tr('质量一致性','Quality'),tr('落地成本','Cost'),tr('供应保障','Supply')];
}
function costLabels(){
  return [tr('净需求','Base parts'),tr('损耗与多购','Loss & excess'),tr('物流','Freight'),tr('验证','Qualification')];
}
function marketMoney(n){
  return '¥'+n.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
}
function marketFields(){
  return {
    volume:tr('合格需求量 / 件','Good units needed'),deadline:tr('最晚交期 / 天','Deadline / days'),
    price:tr('采购单价 / 元','Unit price / CNY'),moq:tr('最小起订量 / 件','MOQ / units'),
    yield:tr('可用率 / %','Usable yield / %'),freight:tr('整批物流 / 元','Lot freight / CNY'),
    setup:tr('一次验证 / 元','Qualification / CNY'),days:tr('承诺交期 / 天','Lead time / days')
  };
}
function marketNumber(key,value,label){
  const decimal=['price','yield','freight','setup'].includes(key);
  const min=['freight','setup','weights'].includes(key)?0:decimal?0.01:1;
  const max=({yield:100,weights:100,volume:1e7,moq:1e7,deadline:3650,days:3650})[key]||1e9;
  return `<label>${label}<input type="number" inputmode="${decimal?'decimal':'numeric'}" data-field="${key}" min="${min}" max="${max}" step="${decimal?'any':1}" placeholder="—" value="${esc(value)}"></label>`;
}
function marketChoice(key,value,label,options){
  return `<label>${label}<select data-field="${key}"><option value="">—</option>${options.map(([v,t])=>`<option value="${v}" ${value===v?'selected':''}>${t}</option>`).join('')}</select></label>`;
}
function marketCard(row,i,view,plan){
  const e=plan.entries[i];
  const fields=marketFields();
  const body={
    cost:()=>`<div class="market-inputs">${['price','moq','yield','days','freight','setup'].map(k=>marketNumber(k,e[k],fields[k])).join('')}</div>`,
    rating:()=>`${marketChoice('gate',e.gate,tr('接口、工况与寿命验证','Interface, duty and life tests'),[['pass',tr('通过','Passed')],['fail',tr('不通过','Failed')]])}
      <div class="market-inputs">${marketCriteria().map((c,j)=>marketChoice('scores',e.scores[j],c,[1,2,3,4,5].map(n=>[String(n),n]))).join('')}</div>
      <label>${tr('评审依据 · 型号、报价日期、测试记录','Evidence · SKU, quote date, test ID')}<textarea maxlength="600" data-field="notes" rows="2">${esc(e.notes)}</textarea></label>`
  };
  return `<article data-vendor="${i}">
    <div class="eyebrow">${row.cn?tr('中国大陆企业','MAINLAND CHINA'):tr('其他地区','OTHER REGIONS')}</div>
    <h3>${esc(row.company)}</h3><b>${esc(row.model)}</b>
    ${body[view]()}
    <div class="market-out"></div>
    <a href="${esc(row.url)}" target="_blank" rel="noopener noreferrer">${tr('查看厂商原文','Manufacturer source')} ↗</a>
  </article>`;
}
function marketSetup(view,plan){
  const fields=marketFields();
  if(view==='cost')return `<div class="market-config">${['volume','deadline'].map(k=>marketNumber(k,plan[k],fields[k])).join('')}
      <p>${tr('统一含税人民币、同一批量和交付地点。可用率指到货后可用比例，损耗由买方承担。无费用请填 0。','Use tax-inclusive CNY, one lot and destination. Yield applies after receipt, with buyer-funded losses. Enter 0 for waived fees.')}</p></div>
    <details><summary>${tr('计算口径与限制','Formula and limits')}</summary><p>${tr('采购量取起订量与需求量除以可用率向上取整的较大值。单件成本为采购、物流和验证总额除以需求量。多购不计残值。倍量情景只改变需求量，单价、物流及验证费保持不变。','Order the larger of MOQ and demand divided by yield rounded up. Divide purchasing, freight and qualification by demand. Excess has no residual value. Double volume holds price, lot freight and qualification fixed.')}</p></details>`;
  return `<div class="market-config"><label>${tr('目标工况与准入门槛','Duty and acceptance criteria')}<input data-field="task" maxlength="240" placeholder="${tr('填写接口、负载谱和寿命要求','Interface, duty cycle, life')}" value="${esc(plan.task)}"></label>
    <div class="market-weights">${marketCriteria().map((c,i)=>marketNumber('weights',plan.weights[i],c)).join('')}</div></div>
    <p>${tr('初始权重可改，按总和归一。1 分为较弱，3 分达标，5 分显著超出。满分 100。需技术通过、交期达标、成本完整且填写依据。评分由评审人给出。','Edit the relative weights. Rate 1 for weak, 3 for meets and 5 for exceeds. Weighted mean × 20. Requires technical pass, timely delivery, complete costs and evidence. Ratings are entered by reviewers.')}</p>`;
}
function marketOutput(plan,e,view){
  const {delivery,cost,status,score}=candidateResult(plan,e);
  const timing=delivery===null?tr('交期待核','Lead time missing'):delivery<0?tr('延期 ','Late by ')+(-delivery)+tr(' 天',' d'):tr('余量 ','Buffer ')+delivery+tr(' 天',' d');
  const price=cost?marketMoney(cost.unit):tr('成本待补','Cost missing');
  if(view==='rating')return `<strong>${score===null?'—':score.toFixed(1)+' / 100'}</strong><b>${status}</b><p>${price} · ${timing}</p>`;
  if(!cost)return `<b>${price} · ${timing}</b>`;
  return `<strong>${price} / ${tr('件','unit')}</strong><b>${timing}</b>
    <p>${tr('采购','Order')} ${cost.qty} · ${marketMoney(cost.total)}</p>
    <div class="market-bar">${cost.values.map(v=>`<i style="width:${100*v/cost.unit}%"></i>`).join('')}</div>
    ${costLabels().map((label,i)=>`<div class="market-key"><span>${label}</span>${marketMoney(cost.values[i])}</div>`).join('')}
    <p>${tr('需求翻倍','Double demand')} · ${plan.volume>5e6?'—':marketMoney(lotCost(plan,e,plan.volume*2).unit)}</p>`;
}
function sourcingSummary(plan,rows){
  const results=plan.entries.map(e=>candidateResult(plan,e));
  const ready=results.map((r,i)=>({...r,model:rows[i].model})).filter(r=>r.score!==null).sort((a,b)=>b.score-a.score);
  const count=results.filter((r,i)=>plan.task.trim()&&plan.entries[i].gate==='pass'&&plan.entries[i].notes.trim()&&r.delivery!==null&&r.delivery>=0).length;
  const risk=[tr('暂无经验证且按期的候选','No verified on-time option'),tr('仅一项通过，需验证备选','Only one verified option. Qualify a backup.')][count]||tr('多项通过，仍需核对共用上游','Several options. Check shared upstream dependencies.');
  const rank=ready.map(r=>r.model+' · '+r.score.toFixed(1)).join('　/　');
  return [risk,tr('可评分','Scorable')+' '+ready.length+' / '+rows.length,rank].filter(Boolean).join('　');
}
function supplierMatrix(p,rows){
  const facts=supplierFacts(p.id);
  const [topic,comparison,verification]=sourcingNotes(p.id);
  return `<section class="supplier-matrix">
    <div class="supplier-basis"><b>${tr('比较口径','Comparison basis')}</b><h3>${facts.takeaway}</h3></div>
    ${['bearing','encoder'].includes(p.id)?`<p class="market-limit">${marketBoundary(p.id)}</p>`:''}
    <div class="supplier-columns" style="--columns:${rows.length}">
      <div class="supplier-key" aria-hidden="true"><b>${tr('候选型号','Candidate')}</b>${facts.axes.map(axis=>`<span>${axis}</span>`).join('')}</div>
      ${rows.map((r,i)=>`<article data-vendor="${i}">
        <header>
          <div><strong>${esc(r.company)}</strong><small>${esc(r.model)}</small></div>
          <a href="${esc(r.url)}" target="_blank" rel="noopener noreferrer" aria-label="${tr('厂商原文','Source')} · ${esc(r.company)} ${esc(r.model)}">${tr('厂商原文','Source')} ↗</a>
        </header>
        ${facts.rows[i].map((value,j)=>`<div><span>${facts.axes[j]}</span><b>${esc(value)}</b></div>`).join('')}
      </article>`).join('')}
    </div>
    <p class="market-limit">${tr('公开规格仅供初筛，待核表示资料未说明。候选企业与 G1 的供货关系未确认。','Published specifications only. Verify indicates missing data. G1 supply relationships are unconfirmed.')}</p>
    <details class="supplier-notes supply-deeper"><summary>${tr('核对原始规格与适用条件','Check specifications and conditions')}</summary>
      <dl>
        ${rows.map(r=>`<div><dt>${esc(r.model)}</dt><dd>${r.spec}</dd><dd>${r.limit}</dd></div>`).join('')}
        <div><dt>${topic}</dt><dd>${comparison}</dd><dd>${verification}</dd></div>
      </dl>
    </details>
  </section>`;
}
function renderMarket(view,p,parts){
  const rows=marketRows(p.id),plan=sourcingPlan(p.id);
  const root=$('#market');
  root.innerHTML=`${supplyPicker(parts,p,true)}
    ${view==='vendors'?supplierMatrix(p,rows):marketSetup(view,plan)+
      `<div class="market-cards" style="--columns:${rows.length}">${rows.map((r,i)=>marketCard(r,i,view,plan)).join('')}</div>`}
    <div class="chain-question" aria-live="polite"></div>
    ${view==='vendors'?'':`<p class="market-limit">${marketBoundary(p.id)}</p>`}
    <div class="supply-actions">
      ${view==='vendors'?`<button class="btn" id="market-review">${supply.saved.has(p.id)?tr('查看评审清单','Open review'):tr('加入清单并评审','Add to review')} →</button>`:''}
      <button class="btn" id="market-next">${view==='vendors'?tr('成本与交期','Cost & delivery'):view==='cost'?tr('进入选型评分','Rate candidates'):tr('复核公开规格','Revisit specifications')} →</button>
      <button class="btn" id="market-map">${tr('工艺与来源','Sources')}</button>
    </div>
    ${view==='vendors'?marketNetwork(parts):''}
    <details class="supply-deeper market-files"><summary>${tr('导出供应商评审','Export supplier reviews')}</summary>
    <div class="supply-actions">
      <button class="btn" id="market-export">${tr('导出本部件评审','Export part review')} ↓ Markdown</button>
      <button class="btn" id="market-all">${tr('导出全部部件','Export all parts')} ↓ Markdown</button>
    </div></details>`;
  function refresh(){
    root.querySelectorAll('.market-out').forEach((out,i)=>out.innerHTML=marketOutput(plan,plan.entries[i],view));
    const summary=root.querySelector('.chain-question');
    summary.textContent=view==='vendors'?p.ask:sourcingSummary(plan,rows);
    const tag=document.createElement('b');
    tag.textContent=view==='vendors'?tr('供应商索证','Evidence request'):tr('供应风险','Supply risk');
    summary.prepend(tag);
  }
  for(const el of root.querySelectorAll('[data-field]')){
    el.oninput=()=>{
      const row=el.closest('[data-vendor]'),target=row?plan.entries[+row.dataset.vendor]:plan;
      const k=el.dataset.field;
      const value=el.validity.valid?el.value:'';
      if(Array.isArray(target[k]))target[k][[...(row||root).querySelectorAll('[data-field='+k+']')].indexOf(el)]=value;
      else target[k]=value;
      saveResearch();
      refresh();
    };
  }
  for(const node of root.querySelectorAll('[data-network-part]'))node.onclick=()=>{
    Object.assign(supply,{module:0,id:node.dataset.networkPart});
    renderSupply('vendors');
    const target=$('#market [data-vendor="'+node.dataset.networkIndex+'"]');
    target.classList.add('market-highlight');
    root.querySelector('.supplier-notes').open=true;
    target.querySelector('a').focus({preventScroll:true});
    target.scrollIntoView({block:'center'});
  };
  for(const b of root.querySelectorAll('[data-market-part]'))b.onclick=()=>{
    Object.assign(supply,{module:0,id:b.dataset.marketPart});
    renderSupply(view);
    $('#market [data-market-part][aria-pressed=true]').focus({preventScroll:true});
  };
  if($('#market-review'))$('#market-review').onclick=()=>{
    supply.saved.add(p.id);
    saveResearch();
    visitMarket(p.id,'review');
    const item=$('#chain [data-minutes="'+p.id+'"]');
    item.scrollIntoView({block:'nearest'});
    item.querySelector('input').focus({preventScroll:true});
  };
  $('#market-next').onclick=()=>$('#chain [data-supply-view='+({vendors:'cost',cost:'rating',rating:'vendors'})[view]+']').click();
  $('#market-map').onclick=()=>{
    supply.module=0;
    $('#chain [data-supply-view=map]').click();
    $('#supply-trace').open=true;
    $('#supply-trace').scrollIntoView({block:'nearest'});
  };
  $('#market-all').onclick=()=>downloadReview(parts.flatMap(part=>[...marketReport(part),'','---','']),'actuator-sourcing.md');
  $('#market-export').onclick=()=>downloadReview(marketReport(p),'actuator-'+p.id+'.md');
  refresh();
}
function marketLiteral(value){
  return '    '+(value||'—').replace(/\r\n?|\n/g,'\n    ');
}
function marketReport(p){
  const rows=marketRows(p.id),plan=sourcingPlan(p.id),fields=marketFields();

  const lines=['# '+p.name+' · '+tr('候选评审','Supplier review'),'',marketDisclaimer(),'',
    ...sourcingNotes(p.id).map(n=>'- '+n),marketBoundary(p.id),'- [ ] '+p.ask,'',tr('目标工况','Target duty'),'',marketLiteral(plan.task),'',
    fields.volume+' · '+(plan.volume||'—')+' / '+fields.deadline+' · '+(plan.deadline||'—'),
    tr('权重','Weights')+' · '+marketCriteria().map((c,j)=>c+' '+(plan.weights[j]||'—')).join(' / '),
    tr('评分为人工 1–5 分的加权均值乘 20。单件成本含多购、物流和验证摊销。','Score = weighted reviewer mean (1–5) × 20. Unit cost includes excess, freight and qualification.'),
    '',sourcingSummary(plan,rows)];
  rows.forEach((row,i)=>{
    const e=plan.entries[i],result=candidateResult(plan,e);
    lines.push('','## '+row.company+' · '+row.model,'',row.spec,'',row.limit,'','<'+row.url+'>','',
      ...Object.keys(fields).slice(2).map(k=>'- '+fields[k]+' · '+(e[k]||'—')),
      '- '+tr('准入','Gate')+' · '+({pass:tr('通过','Pass'),fail:tr('未通过','Fail')}[e.gate]||'—'),
      '- '+marketCriteria().map((c,j)=>c+' '+(e.scores[j]||'—')).join(' / '),
      '- '+result.status+' · '+(result.score===null?'—':result.score.toFixed(1)+'/100'));
    if(result.cost)lines.push('- '+tr('采购量','Order')+' '+result.cost.qty+' · '+marketMoney(result.cost.total)+' / '+marketMoney(result.cost.unit)+tr(' 每件',' per unit'));
    lines.push('',tr('评审依据','Evidence'),'',marketLiteral(e.notes));
  });
  return lines;
}
function marketDisclaimer(){
  return tr('厂商公开资料仅作候选筛选，企业所在地不代表产地或 G1 供应关系。报价和评分来自项目输入。','Published candidates only. Company location does not establish production origin or G1 supply. Quotes and ratings are project inputs.');
}

function marketNetwork(parts){
  const node=(p,row,i)=>`<button data-network-part="${p.id}" data-network-index="${i}">
    <b>${esc(row.company)}</b><small>${esc(row.model)}</small></button>`;
  return `<details class="market-network"><summary>${lineIcon('chain')}${tr('展开执行器企业关系图','Explore supplier relationships')} · ${parts.length} ${tr('类部件','parts')} / ${parts.reduce((n,p)=>n+marketRows(p.id).length,0)} ${tr('条候选','candidates')}</summary>
    <p>${tr('按用途查找企业与型号。点击候选定位原始规格。连线只表示产品类别。','Select a candidate to inspect its specifications. Links indicate product categories only.')}</p>
    ${parts.map(p=>`<div class="market-branch"><span>${supplyUse(p.id)}</span><strong>${p.name}</strong><div>${marketRows(p.id).map((r,i)=>node(p,r,i)).join('')}</div></div>`).join('')}
    </details>`;
}
function marketBoundary(id){
  if(id==='encoder')return tr('上游案例是光学码盘，候选为磁编码器。替代时需重新确认磁环、标定设备及抗干扰能力。','The process example uses an optical disc. Magnetic candidates require separate ring, calibration and interference checks.');
  if(id==='bearing')return tr('工艺案例引用深沟球轴承，候选是交叉滚子轴承。须重新验证滚道与预紧工艺。','The process example includes deep-groove ball bearings. Verify raceway and preload processes for these crossed rollers.');
  return tr('通用加工案例与各候选实际生产线需分别核验。','Validate each production line independently of generic process examples.');
}
