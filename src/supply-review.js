/* [INPUT]: supply.saved、部件风险与来源、marketRows、marketLiteral、项目草稿和本地保存状态
[OUTPUT]: newMinutes、validMinutes、supplyReview、bindMinutes 和 supplyReport
[POS]: 产业链按部件记录会议要点，清单和项目报告共享同一份记录
[PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md */
function newMinutes(){
  return Object.fromEntries(researchParts.map(id=>[id,{supplier:'',owner:'',due:'',note:'',status:'open'}]));
}
function minuteFields(){
  return {supplier:tr('供应商 / 型号','Supplier / model'),owner:tr('负责人','Owner'),due:tr('截止日','Due date'),
    note:tr('证据与下一步','Evidence & next step'),status:tr('进度','Status')};
}
function minuteStates(){
  return {open:tr('待讨论','Open'),waiting:tr('待补证','Awaiting evidence'),done:tr('已核对','Reviewed')};
}
function validMinutes(data){
  if(!matchesResearchShape(data,blankResearch.minutes))return false;
  return Object.values(data).every(m=>Object.hasOwn(minuteStates(),m.status)&&m.owner.length<=60&&m.supplier.length<=120&&
    (!m.due||(/^\d{4}-\d\d-\d\d$/.test(m.due)&&Number.isFinite(Date.parse(m.due))&&new Date(m.due).toISOString().slice(0,10)===m.due)));
}
function supplyReview(parts){
  const saved=parts.filter(p=>supply.saved.has(p.id));
  if(!saved.length)return `<div class="minutes-empty"><h3>${tr('下一次供应商会议，先问什么？','What will you ask your supplier?')}</h3>
    <p>${tr('选一个部件，把关键问题加入清单。开会时可以记录证据、负责人和截止日。','Choose a part to add its key question. Record evidence, an owner and a due date during the meeting.')}</p>
    <button class="btn" data-supply-part="${supply.id}">${tr('查看部件问题','Explore parts')} →</button></div>`;
  const fields=minuteFields();
  return `<div class="minutes-top">
    <div><span>${esc(activeProject().name)}</span><b id="minutes-count" aria-live="polite"></b><progress id="minutes-progress" max="${saved.length}" aria-label="${tr('已核对','Reviewed')}"></progress></div>
    <span id="research-status" role="status">${researchStatus()}</span>
    <button id="supply-export" title="Markdown" class="btn">${tr('导出纪要','Export minutes')} ↓</button>
    </div>${saved.map((p,i)=>{
      const m=supply.minutes[p.id];
      const input=(key,attrs)=>`<label>${fields[key]}<input data-minute="${key}" ${attrs} value="${esc(m[key])}"></label>`;
      return `<section class="minutes-row" data-minutes="${p.id}">
        <div><button class="btn" data-supply-part="${p.id}">${String(i+1).padStart(2,'0')}　${p.name} →</button>
        <h3>${p.ask}</h3>
        <details><summary>${tr('风险与出处','Risk & sources')}</summary><p>${p.risk}</p><div class="chain-links">${p.refs.map(supplySource).join('')}</div></details></div>
        <div class="minutes-form">
          ${input('supplier','maxlength="120" list="models-'+p.id+'"')}
          <datalist id="models-${p.id}">${marketRows(p.id).map(r=>`<option value="${esc(r.company+' · '+r.model)}"></option>`).join('')}</datalist>
          <label>${fields.status}<select data-minute="status">${Object.entries(minuteStates()).map(([id,title])=>`<option value="${id}" ${m.status===id?'selected':''}>${title}</option>`).join('')}</select></label>
          <label class="minutes-note">${fields.note}<textarea rows="2" data-minute="note" maxlength="2000" placeholder="${tr('记录测试报告编号、结论或待补资料','Test report ID, findings or missing evidence')}">${esc(m.note)}</textarea></label>
          ${input('owner','maxlength="60"')}${input('due','type="date" max="9999-12-31"')}
          <button class="btn" data-remove="${p.id}">${tr('移出清单 · 保留记录','Remove and keep notes')}</button>
        </div></section>`;
    }).join('')}`;
}
function bindMinutes(){
  if(!$('#minutes-count'))return;
  function refresh(){
    const done=[...supply.saved].filter(id=>supply.minutes[id].status==='done').length;
    $('#minutes-count').textContent=tr('已核对 ','Reviewed ')+done+' / '+supply.saved.size;
    $('#minutes-progress').value=done;
  }
  for(const el of $('#chain').querySelectorAll('[data-minute]')){
    el.oninput=()=>{
      if(!el.validity.valid)return;
      const m=supply.minutes[el.closest('[data-minutes]').dataset.minutes];
      m[el.dataset.minute]=el.value;
      saveResearch();
      refresh();
    };
  }
  refresh();
}
function supplyReport(parts,full=false){
  const lines=['# '+tr('执行器供应链评审','Actuator supply review'),'',marketLiteral(activeProject().name),'',supplyScope()];
  const saved=parts.filter(p=>supply.saved.has(p.id));
  for(const p of saved){
    const m=supply.minutes[p.id];
    lines.push('','## '+p.name+' · '+minuteStates()[m.status],'','- ['+(m.status==='done'?'x':' ')+'] '+p.ask,'');
    for(const [key,label] of Object.entries(minuteFields())){
      if(key!=='status')lines.push(label,'',marketLiteral(m[key]),'');
    }
    lines.push(tr('量产风险','Risk')+' · '+p.risk,'');
    if(full){
      lines.push(p.role,'');
      const labels=supplyStages();
      p.stages.forEach((s,i)=>lines.push('- '+labels[i]+' · '+s.name+' — '+s.detail+' '+(s.ref==null?tr('待核','Unverified'):'['+(s.ref+1)+']')));
    }
    lines.push('',...p.refs.map((r,i)=>String(i+1)+'. '+r.title+' <'+r.url+'>'));
  }
  return lines;
}
