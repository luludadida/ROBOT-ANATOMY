/* [INPUT]: sourcing.js 的报价与准入结果、部件研究资料、visitMarket 的导航
[OUTPUT]: partRisk 计算单部件指标，renderRisk 生成替代验证矩阵，riskReport 导出同口径评审行
[POS]: 采购评审的只读视图，按候选和工况推导证据缺口
[PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md */
function riskLabels(){
  return [tr('大陆候选进度','Mainland progress'),tr('技术验证','Technical fit'),tr('交期余量','Lead buffer'),
    tr('成本核算','Cost inputs'),tr('供应备选','Supply options')];
}
function riskRules(){
  return [
    tr('大陆候选按企业所在地筛选。进度依次为公开候选、技术通过、按期、可评分。产地、国产化比例和量产资格需另核。','Mainland location filters companies. Progress runs from listed to technical pass, timely and scorable. Verify origin, local content and production approval separately.'),
    tr('其余列含所有地区。技术通过需目标工况、通过记录和书面依据。交期取技术通过者中最大余量。天数缺失时，仅凭部分延期记录不判定全部延期。','Other columns cover all regions. Technical pass needs a task, approval and evidence. Buffer is the best known deadline margin among passes. Missing dates prevent an all-late verdict.'),
    tr('成本列统计按期且技术通过者中可核算的数量。供应备选按技术通过且按期的候选数量评估，仍需核实共用上游。','Cost coverage counts complete cost inputs among timely technical passes. Supply options count these passes regardless of cost. Check for shared upstream dependencies.')
  ];
}
function partRisk(part,plan=sourcingPlan(part.id)){
  const rows=marketRows(part.id).map((row,i)=>{
    const entry=plan.entries[i],result=candidateResult(plan,entry);
    const pass=!!plan.task.trim()&&entry.gate==='pass'&&!!entry.notes.trim();
    const failed=!!plan.task.trim()&&entry.gate==='fail'&&!!entry.notes.trim();
    const timely=pass&&result.delivery!==null&&result.delivery>=0;
    return {row,entry,result,pass,failed,timely,level:result.score!==null?3:timely?2:pass?1:0};
  });
  const local=rows.filter(r=>r.row.cn);
  const passed=rows.filter(r=>r.pass);
  const known=passed.filter(r=>r.result.delivery!==null);
  const timely=passed.filter(r=>r.timely);
  const costed=timely.filter(r=>r.result.cost);
  const blocked=rows.length>0&&rows.every(r=>r.failed||(r.pass&&r.result.delivery!==null&&!r.timely));
  const stage=Math.max(0,...local.map(r=>r.level));
  const progress=[tr('公开候选','Listed'),tr('技术通过','Passed'),tr('按期','Timely'),tr('可评分','Scorable')];
  const unknown=['unknown',tr('待核','Unknown')];
  let maturity=local.length?[['unknown','watch','watch','ready'][stage],progress[stage]]:unknown;
  if(local.length&&local.every(r=>r.failed))maturity=['blocked',tr('均未通过','All failed')];
  else if(local.length&&local.every(r=>r.failed||(r.pass&&r.result.delivery!==null&&!r.timely)))maturity=['blocked',tr('无按期项','None timely')];
  const fit=passed.length?['ready',passed.length+' / '+rows.length+tr(' 通过',' passed')]:
    rows.length&&rows.every(r=>r.failed)?['blocked',tr('均未通过','All failed')]:unknown;
  let lead=unknown;
  if(known.length){
    const best=Math.max(...known.map(r=>r.result.delivery));
    if(best>=0||known.length===passed.length)lead=[best<0?'blocked':best===0?'watch':'ready',(best>0?'+':'')+best+tr(' 天',' d')];
  }
  const cost=!costed.length?unknown:[costed.length===timely.length?'ready':'watch',costed.length+' / '+timely.length+tr(' 已核算',' costed')];
  const backup=timely.length? [timely.length===1?'watch':'ready',timely.length+tr(' 项按期',' timely')]:
    blocked?['blocked',tr('无可用项','No options')]:unknown;
  const [bottleneck,conditions,action]=sourcingNotes(part.id);
  return {part,rows,bottleneck,conditions,action,task:plan.task,cells:[maturity,fit,lead,cost,backup]};
}
function riskDetail(data){
  const {part,conditions,action,task,rows}=data;
  return `<div class="risk-detail">
    <div><h4>${tr('工况与瓶颈','Duty and bottleneck')}</h4>
      <p>${esc(task.trim()||tr('尚未录入工况','No duty specified'))}</p>
      <p>${part.risk}</p><h4>${tr('替代验证','Substitution test')}</h4>
      <p>${conditions} ${action}</p><b>${part.ask}</b>
    </div>
    <div><h4>${tr('逐项核对','Evidence by candidate')}</h4>
      ${rows.map(({row,entry,result})=>`<div class="risk-candidate">
        <a href="${esc(row.url)}" target="_blank" rel="noopener noreferrer">${esc(row.company)} · ${esc(row.model)} ↗</a>
        <span>${result.status}</span>
        <small>${entry.notes.trim()?esc(entry.notes):tr('待补书面依据','Reviewer evidence missing')}</small>
      </div>`).join('')}
      <div class="supply-actions">${marketTabs().map(([key,title])=>`<button class="btn" data-risk-view="${key}">${title} →</button>`).join('')}</div>
    </div>
  </div>`;
}
function renderRisk(root,parts){
  const labels=riskLabels();
  const legend={blocked:tr('受阻','Blocked'),watch:tr('关注','Watch'),ready:tr('本项满足','Met'),unknown:tr('待核','Unknown')};
  root.innerHTML=`<section class="risk-matrix">
    <div class="risk-heading"><h3>${tr('国产替代进度与供应瓶颈','Substitution and supply risk')}</h3>
      <div>${Object.entries(legend).map(([level,label])=>`<span data-risk-level="${level}">${label}</span>`).join('')}</div>
    </div>
    <p>${tr('展开部件核对证据。首列仅看中国大陆企业，其余指标覆盖所有候选。灰色表示依据不足。','Expand a part to inspect evidence. Only the first metric filters mainland companies. Grey indicates missing evidence.')}</p>
    <div class="risk-grid risk-head"><b>${tr('部件与关注工序','Part and process')}</b>${labels.map(l=>`<b>${l}</b>`).join('')}</div>
    ${parts.map(part=>{
      const data=partRisk(part);
      return `<details data-risk-part="${part.id}"><summary class="risk-grid">
        <span><b>${part.name}</b><small>${data.bottleneck}</small></span>
        ${data.cells.map(([level,text],i)=>`<span data-risk-level="${level}" aria-label="${labels[i]} · ${legend[level]} · ${text}"><small>${labels[i]}</small>${text}</span>`).join('')}
      </summary>${riskDetail(data)}</details>`;
    }).join('')}
    <details class="risk-rules"><summary>${tr('查看判定依据','How to read the matrix')}</summary>${riskRules().map(rule=>`<p>${rule}</p>`).join('')}</details>
  </section>`;
  for(const b of root.querySelectorAll('[data-risk-view]'))b.onclick=()=>visitMarket(b.closest('[data-risk-part]').dataset.riskPart,b.dataset.riskView);
}
function riskReport(parts){
  const lines=['## '+tr('国产替代进度与供应瓶颈','Substitution and supply risk'),'',...riskRules(),''];
  for(const part of parts){
    const data=partRisk(part);
    lines.push('### '+part.name+' · '+data.bottleneck,'',riskLabels().map((label,i)=>label+' · '+data.cells[i][1]).join(' / '),
      '',part.risk,'',data.conditions+' '+data.action,'','- [ ] '+part.ask,'');
  }
  return lines;
}
