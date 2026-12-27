/* [INPUT]: locale.js 的 tr、knee-evidence.js 的 kneeEvidence 与浏览器本地存储
[OUTPUT]: downloadReview 导出共享清单与项目文件，renderKneeReview 在右栏呈现评审清单、记录目标工况和讨论并导出 Markdown
[POS]: G1 低位起身场景的研发评审记录，复用膝关节档案的证据条目
[PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md */
const kneeReviewKey='g1-lab:29dof-mode15:left-knee:rise:v1';
const kneeQuestions=[
  ['scenario','产品｜起身前的膝角、负载和目标用时是多少？怎样判定起身成功？',
    'Product · What starting knee angle, payload and rise time define the task? What counts as success?'],
  ['motion','控制｜同一工况下，髋、膝、踝的实测角度、速度与力矩曲线在哪里？',
    'Controls · Where are the measured hip, knee and ankle angle, speed and torque traces for this task?'],
  ['thermal','电驱｜连续起身时，膝关节的温升、持续扭矩与降额条件如何验证？',
    'Drives · How will we verify temperature rise, continuous torque and derating during repeated rises?'],
  ['hardware','机械｜哪个版本的规格书或拆检记录能确认减速机构与实际速比？',
    'Mechanical · Which revision of the specification or teardown confirms the reducer and its ratio?']
];
function readKneeReview(){
  const draft={discussed:[],notes:'',payload:'',seconds:'',criteria:'',saved:null};
  try{
    const data=JSON.parse(localStorage.getItem(kneeReviewKey));
    if(Array.isArray(data?.discussed)&&typeof data.notes==='string'){
      draft.discussed=kneeQuestions.map(([id])=>id).filter(id=>data.discussed.includes(id));
      for(const field of ['notes','payload','seconds','criteria']){
        if(typeof data[field]==='string')draft[field]=data[field];
      }
      draft.saved=true;
    }
  }catch{draft.saved=false;}
  return draft;
}
const kneeDraft=readKneeReview();

function renderKneeReview(host){
  const summary=tr('优先核对膝关节行程。仅凭预设动作的角度差，无法确定扭矩余量或真机起身能力。',
    'Check knee travel first. Preset angles alone cannot establish torque margin or real-world rise capability.');
  const rule=tr('勾选表示已讨论，验证仍需证据。','Checks record discussion. Verification requires evidence.');
  const questions=kneeQuestions.map(([id,cn,en])=>({id,label:tr(cn,en)}));
  const notesTitle=tr('评审备注','Review notes');
  const targetsTitle=tr('目标工况 · 用户输入','Targets · User input');
  const payloadLabel=tr('负载 (kg)','Payload (kg)');
  const timeLabel=tr('目标用时 (s)','Rise time (s)');
  const criteriaLabel=tr('验收条件','Success criteria');
  const pending=tr('待定义','To define');
  host.innerHTML=`<section class="knee-review">
    <p class="review-summary">${summary}</p>
    <fieldset class="review-targets">
      <legend>${targetsTitle}</legend>
      <label>${payloadLabel}<input type="number" min="0" step="any" id="review-payload" placeholder="${pending}"></label>
      <label>${timeLabel}<input type="number" min="0" step="any" id="review-seconds" placeholder="${pending}"></label>
      <label>${criteriaLabel}<textarea rows="2" id="review-criteria" placeholder="${tr('起始姿态、负载位置、完成姿态和重复次数','Start pose, load position, end pose and repetitions')}"></textarea></label>
    </fieldset>
    <strong id="review-progress"></strong>
    <p>${rule}</p>
    ${questions.map(({id,label})=>`<label class="review-item"><input type="checkbox" data-review-id="${id}"><span>${label}</span></label>`).join('')}
    <label for="review-notes">${notesTitle}</label>
    <textarea id="review-notes" rows="4" placeholder="${tr('记录结论、责任人和补证日期','Decision, owner and evidence due date')}"></textarea>
    <div id="review-save" role="status"></div>
    <button type="button" class="btn primary" id="review-export">${tr('导出评审清单 · Markdown','Export review · Markdown')}</button>
  </section>`;
  const fields=['payload','seconds','criteria','notes'];
  const controls=Object.fromEntries(fields.map(id=>[id,host.querySelector('#review-'+id)]));
  const {payload,seconds,criteria,notes}=controls;
  const boxes=[...host.querySelectorAll('[data-review-id]')];
  for(const id of fields){
    controls[id].value=kneeDraft[id];
    controls[id].oninput=save;
  }
  for(const box of boxes)box.checked=kneeDraft.discussed.includes(box.dataset.reviewId);
  function status(){
    host.querySelector('#review-progress').textContent=tr('已讨论','Discussed')+' '+kneeDraft.discussed.length+' / '+questions.length;
    host.querySelector('#review-save').textContent=kneeDraft.saved===false?
      tr('本地存储不可用，请在离开前导出。','Storage unavailable. Export before leaving.'):
      kneeDraft.saved?tr('已保存在此浏览器','Saved in this browser'):tr('仅在此浏览器保存','Stored in this browser only');
  }
  function save(){
    const discussed=boxes.filter(b=>b.checked).map(b=>b.dataset.reviewId);
    const entries=Object.fromEntries(fields.map(id=>[id,controls[id].value]));
    Object.assign(kneeDraft,{discussed,...entries});
    try{
      localStorage.setItem(kneeReviewKey,JSON.stringify({discussed,...entries}));
      kneeDraft.saved=true;
    }catch{kneeDraft.saved=false;}
    status();
  }
  status();
  for(const box of boxes)box.onchange=save;

  host.querySelector('#review-export').onclick=()=>{
    seconds.setCustomValidity(seconds.value!==''&&seconds.valueAsNumber<=0?tr('用时应大于零','Enter a positive duration'):'');
    if(!payload.reportValidity()||!seconds.reportValidity())return;
    const evidence=kneeEvidence().map(({grade,label,value,basis,url})=>
      `- **${grade} · ${tr(...evidenceTypes[grade])} · ${label}**　${value} — ${basis}${url?' <'+url+'>':''}`);
    // Keep free text literal, including Markdown links, HTML and task markers.
    const literal=text=>text.trim().split('\n').map(line=>'    '+line).join('\n');
    const lines=[
      '# G1 · 29 DOF · Mode 15 · '+tr('低位起身与左膝评审','Rise from a low squat · Left knee review'),
      '',summary,'','## '+targetsTitle,'',
      '- '+payloadLabel+' · '+(payload.value||pending),
      '- '+timeLabel+' · '+(seconds.value||pending),'',criteriaLabel,'',literal(criteria.value||pending),
      '','## '+tr('研发问题','Engineering questions'),'',rule,'',
      ...questions.map(({id,label})=>`- [${kneeDraft.discussed.includes(id)?'x':' '}] ${label}`),
      '','## '+notesTitle,'',notes.value.trim()?literal(notes.value):'—','','## '+tr('证据与待核项','Evidence and open items'),'',...evidence,''
    ];
    downloadReview(lines,'g1-knee-review.md');
  };
}

function downloadReview(lines,filename,mime='text/markdown'){
  const link=document.createElement('a');
  link.href=URL.createObjectURL(new Blob([lines.join('\n')],{type:mime+';charset=utf-8'}));
  link.download=filename;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(()=>URL.revokeObjectURL(link.href),1000);
}
