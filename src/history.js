/* [INPUT]: projects.js 项目与版本、会议纪要、任务谱、前沿、总成、性能与整机预算、partRisk、candidateResult、双语部件名称
[OUTPUT]: renderHistory、comparisonLines、researchBar 和 bindResearchBar
[POS]: 产业研究的项目操作、版本对照与本地数据状态
[PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md */
function researchBar(){
  return `<div class="research-bar"><button class="btn" id="project-link">${lineIcon('layers-toggle')}${esc(activeProject().name)}</button>
    <span id="research-status" role="status">${researchStatus()}</span>
    <button class="btn" id="research-export">${tr('导出项目报告','Export project report')} ↓</button></div>`;
}
function bindResearchBar(parts){
  $('#project-link').onclick=()=>visitMarket(supply.id,'history');
  $('#research-export').onclick=()=>{
    const lines=['# '+tr('执行器项目','Actuator project'),'','    '+activeProject().name,'',
      ...loadReport(assembly[assembly.mode]),'',...budgetReport(parts),'',...frontierReport(assembly[assembly.mode],bomPlans()),'',...selectionReport(parts),'',...assemblyReport(parts),'',...robotCostReport(parts),'',...riskReport(parts),'',...parts.flatMap(p=>[...marketReport(p),''])];
    if(supply.saved.size)lines.push(...supplyReport(parts,true));
    downloadReview(lines,'actuator-project.md');
  };
}
function historyChoices(){
  const options=[];
  researchBook.projects.forEach((p,i)=>{
    const prefix=(i+1)+' · '+p.name+' / ';
    options.push({name:prefix+tr('当前草稿','Draft'),draft:p.draft});
    p.versions.forEach((v,n)=>options.push({name:prefix+'V'+(n+1)+' '+v.label,draft:v.draft}));
  });
  return options;
}
function comparisonRows(a,b,parts){
  const rows=[];
  const add=(title,x,y,always=false)=>{
    if(always||x!==y)rows.push([title,x||'—',y||'—']);
  };
  const sides=[['rotary',tr('旋转','Rotary')],['linear',tr('直线','Linear')]];
  const names=Object.fromEntries(parts.map(p=>[p.id,p.name]));
  const [x,y]=[a,b].map(d=>d.assembly[d.assembly.mode]);
  const totals=[a,b].map(d=>assemblyTotals(d.assembly,d.plans));
  const mode=d=>d.assembly.mode==='example'?tr('教学示例','Example'):tr('项目','Project');
  const money=n=>n==null?tr('待补','Incomplete'):marketMoney(n);
  add(tr('数据场景','Scenario'),mode(a),mode(b),true);
  add(tr('目标工况','Task'),x.task,y.task,true);
  add(tr('总成批量','Lot size'),x.volume,y.volume,true);
  const vehicles=[a,b].map(d=>robotCostRows(d.assembly[d.assembly.mode],d.plans));
  add(tr('整机单价','Robot cost'),...vehicles.map(v=>money(v.total)),true);
  add(tr('目标差额','Target gap'),...vehicles.map(v=>robotGapLabel(v.gap)));
  add(tr('优先目标','Objective'),selectionOptions()[x.priority],selectionOptions()[y.priority]);
  for(const [key,label] of Object.entries(robotCostLabels()))add(label,x.robot[key],y.robot[key]);
  add(tr('负载谱','Load profile'),loadLabel(x),loadLabel(y),true);
  const profiles=[x,y].map(loadStats);
  for(const [field,label] of [['seconds','s'],['rms','RMS N·m'],['positive','+ W'],['negative','− W']])
    add(label,...profiles.map(v=>engineeringNumber(v?.[field])));
  const budgets=[a,b].map(d=>budgetResult(d.assembly[d.assembly.mode],d.plans));
  for(const [k,[label]] of Object.entries(budgetMetrics()))if(k!=='cost')add(label,...budgets.map(v=>budgetValue(k,v[k])),true);
  add(tr('预算核验','Constraints'),...budgets.map(budgetStatus));
  for(const [k,label] of Object.entries(budgetFields()))add(label,x.budget[k],y.budget[k]);
  const fieldsByKey=engineeringFields();
  for(const [group,values] of Object.entries(x.engineering)){
    const prefix=group==='duty'?tr('工况','Duty'):names[group]||bomSide(group);
    for(const [key,value] of Object.entries(values))add(prefix+' · '+fieldsByKey[key].join(' '),value,y.engineering[group][key]);
  }
  const extra=bomExtras();
  sides.forEach(([k,title],i)=>{
    add(title+tr('单价',' unit cost'),money(totals[0][i]),money(totals[1][i]),true);
    const left=x[k],right=y[k];
    const verdict=s=>{const r=engineeringVerdict(s,k);return [r.label,r.reason].filter(Boolean).join(' · ');};
    add(title+tr('性能',' performance'),verdict(x),verdict(y),true);
    add(title+tr('传动',' drive'),names[left.drive],names[right.drive]);
    if(a.assembly.mode===b.assembly.mode&&x.task===y.task&&JSON.stringify(x.loads)===JSON.stringify(y.loads)&&JSON.stringify(x.engineering.duty)===JSON.stringify(y.engineering.duty)&&x.volume===y.volume&&totals.every(pair=>pair[i]!=null)){
      const delta=totals[1][i]-totals[0][i];
      add(title+' · B − A','—',(delta>0?'+':'')+marketMoney(delta),true);
    }
    for(const [key,label] of Object.entries(extra))add(title+' · '+label,left[key],right[key]);
    for(const id of new Set([left.drive,right.drive,...bomSupport])){
      const describe=s=>{
        if(![s.drive,...bomSupport].includes(id))return '';
        const line=s[id];
        return (line.model||tr('手填 ¥','Manual ¥')+(line.price||'—'))+' × '+(line.qty||'—');
      };
      add(title+' · '+names[id],describe(left),describe(right));
    }
  });
  const fields=marketFields();
  for(const p of parts){
    const l=a.plans[p.id],r=b.plans[p.id];
    if(JSON.stringify(l)===JSON.stringify(r))continue;
    const prefix=p.name+' · ';
    const [before,after]=[l,r].map(plan=>partRisk(p,plan).cells);
    riskLabels().forEach((label,i)=>add(prefix+label,before[i][1],after[i][1]));
    for(const key of ['volume','deadline','task','weights'])add(prefix+(fields[key]||(key==='task'?tr('工况','Duty'):tr('权重','Weights'))),String(l[key]),String(r[key]));
    marketRows(p.id).forEach((row,i)=>{
      const label=row.model+' · ';
      const result=plan=>{
        const out=candidateResult(plan,plan.entries[i]);
        return [money(out.cost?.unit),out.status,out.score?.toFixed(1)].filter(Boolean).join(' / ');
      };
      add(label+tr('评审','Review'),result(l),result(r));
      const attrs={gate:tr('准入','Gate'),scores:tr('评分','Ratings'),notes:tr('依据','Evidence')};
      for(const key of Object.keys(l.entries[i]))add(label+(fields[key]||attrs[key]),String(l.entries[i][key]),String(r.entries[i][key]));
    });
  }
  add(tr('评审清单','Review list'),a.saved.map(id=>names[id]).join(' · '),b.saved.map(id=>names[id]).join(' · '));
  for(const {id,name} of parts){
    for(const [key,label] of Object.entries(minuteFields())){
      const value=d=>key==='status'?minuteStates()[d.minutes[id][key]]:d.minutes[id][key];
      add(name+' · '+label,value(a),value(b));
    }
  }
  return rows;
}
function comparisonLines(left,right,rows){
  return ['# '+tr('方案对照','Plan comparison'),'','    A · '+left.name,'    B · '+right.name,'',
    ...rows.flatMap(([label,x,y])=>[label,'','    A · '+x.replaceAll('\n','\n    '),'    B · '+y.replaceAll('\n','\n    '),''])];
}
function renderHistory(root,parts){
  const project=activeProject(),projects=researchBook.projects;
  const opts=(items,index)=>items.map((item,i)=>`<option value="${i}" ${i===index?'selected':''}>${esc(item)}</option>`).join('');
  const choices=historyChoices(),current=choices.findIndex(o=>o.draft===project.draft);
  const baseline=project.versions.length?current+project.versions.length:current>0?0:choices.length-1;
  root.innerHTML=`<div class="history-layout"><section>
    <h3>${tr('本机项目','Local projects')}</h3>
    <select id="project-select" aria-label="${tr('切换项目','Switch project')}">${opts(projects.map((p,i)=>(i+1)+' · '+p.name),researchBook.active)}</select>
    <form id="project-editor"><input id="project-name" maxlength="60" value="${esc(project.name)}" required aria-label="${tr('项目名','Project name')}">
      <button class="btn">${tr('改名','Rename')}</button></form>
    <div class="supply-actions"><button class="btn" id="project-new">＋ ${tr('新建','New')}</button>
      <button class="btn" id="project-copy">${tr('复制方案','Duplicate')}</button>
      <button class="btn" id="project-delete">${tr('删除项目','Delete')}</button></div>
    <h3>${tr('版本记录','Versions')}</h3>
    <form id="version-editor"><input maxlength="60" id="version-label" placeholder="${tr('版本说明','Version note')}" aria-label="${tr('版本说明','Version note')}">
      <button class="btn">${tr('保存版本','Snapshot')}</button></form>
    <div class="version-list">${project.versions.map((v,i)=>`<div><span>V${i+1}　${esc(v.label)}<small>${new Date(v.time).toLocaleString(tr('zh-CN','en-US'))}</small></span>
      <button class="btn" data-restore="${i}">${tr('恢复','Restore')}</button></div>`).reverse().join('')||tr('保存首个版本后，可与当前草稿对照。','Save a version to compare against your draft.')}</div>
    <h3>${tr('数据备份','Backup')}</h3>
    <div class="supply-actions"><button class="btn" id="backup-file">${tr('导出当前项目 JSON','Export project JSON')}</button>
    <button class="btn" id="load-file">${tr('导入为新项目','Import as new')}</button><input type="file" id="research-file" accept=".json" hidden></div>
    <p id="project-notice" role="status">${tr('本机明文保存，备份包含报价、评审记录和全部版本。更换浏览器或文件路径前请备份。','Local data is unencrypted. Backups include quotes, notes and versions. Back up before changing browser or file location.')}</p>
    </section><section>
    <h3>${tr('方案与版本对照','Compare projects and versions')}</h3>
    <div class="compare-picks">${[baseline,current].map((idx,i)=>`<label>${i?'B':'A'}<select id="compare-${i}">${opts(choices.map(c=>c.name),idx)}</select></label>`).join('')}</div>
    <p>${tr('使用当前计算规则重算。工况、批量或场景不同，先统一口径。下方列出单价指标和变更项。','Recalculated with current rules. Align duty, volume and scenario before comparing. Unit costs and changes appear below.')}</p>
    <div class="version-diff"></div>
    <button class="btn" id="diff-export">${tr('导出差异','Export comparison')} ↓ Markdown</button></section></div>`;
  function compare(){
    const [left,right]=[0,1].map(i=>choices[+$('#compare-'+i).value]);
    const rows=comparisonRows(left.draft,right.draft,parts);
    root.querySelector('.version-diff').innerHTML=rows.map(([label,x,y])=>`<div><b>${esc(label)}</b><span>${esc(x)}</span><span class="${x!==y?'changed':''}">${esc(y)}</span></div>`).join('');
    $('#diff-export').onclick=()=>downloadReview(comparisonLines(left,right,rows),'actuator-diff.md');
  }
  $('#compare-0').onchange=$('#compare-1').onchange=compare;
  compare();
  const redraw=()=>renderSupply('history');
  function activate(i){chooseProject(i);redraw();}
  $('#project-select').onchange=e=>activate(+e.target.value);
  $('#project-editor').onsubmit=e=>{
    e.preventDefault();
    const name=$('#project-name').value.trim();
    if(name){project.name=name;saveResearch();redraw();}
  };
  $('#version-editor').onsubmit=e=>{
    e.preventDefault();
    addVersion($('#version-label').value.trim()||tr('评审快照','Review snapshot'));
    redraw();
  };
  $('#project-new').onclick=()=>{
    projects.push(newResearchProject(tr('执行器研究 ','Actuator study ')+(projects.length+1)));
    activate(projects.length-1);
  };
  $('#project-copy').onclick=()=>{
    projects.push(newResearchProject(project.name.slice(0,52)+tr(' 副本',' copy'),project.draft));
    activate(projects.length-1);
  };
  $('#project-delete').onclick=()=>{
    if(!confirm(tr('删除此项目及全部版本？','Delete this project and all its versions?')+' '+project.name))return;
    projects.splice(researchBook.active,1);
    if(!projects.length)projects.push(newResearchProject(tr('执行器研究 01','Actuator study 01')));
    activate(0);
  };
  for(const b of root.querySelectorAll('[data-restore]'))b.onclick=()=>{
    restoreVersion(+b.dataset.restore);
    redraw();
  };
  $('#backup-file').onclick=()=>downloadReview([JSON.stringify(researchFile([project],0))],'actuator-project.json','application/json');
  $('#load-file').onclick=()=>$('#research-file').click();
  $('#research-file').onchange=async e=>{
    const file=e.target.files[0];
    if(!file)return;
    try{await importResearch(file);redraw();}
    catch{
      e.target.value='';
      $('#project-notice').textContent=tr('无法导入。请检查文件、版本和候选目录，文件上限 10 MB。','Import failed. Check the file, version and catalog. Maximum 10 MB.');
    }
  };
}
