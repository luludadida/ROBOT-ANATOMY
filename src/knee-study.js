/* [INPUT]: interaction 的滑杆进度、mission 的角差、lab 的深蹲轨迹、sheet 的角度标尺、执行器选取、证据、产业链与评审记录
[OUTPUT]: openKneeStudy、renderKneeStudy 与低位起身研究导航
[POS]: 通过当前关节选择保留研究步骤，连接整机、传动和评审
[PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md */
const studySteps=[
  ['scene','场景','Task'],['profile','选型','Options'],
  ['evidence','证据','Evidence'],['review','评审','Review']
];
function openKneeStudy(step='scene'){
  if(lab.active)closeLab();
  if(!$('#pose').hidden)togglePose();
  if(controls.autoRotate)toggleSpin();
  if(nearView)leaveNear(true);
  revealDetails();
  document.body.classList.remove('brief');
  if(explode)setExplode(0);
  const study={step,depth:1,phase:.5};
  select({kind:'module',id:traces[1][0],study});
  resize();
  goView('side');
  poseTo(sampleSquat(study.phase,study.depth));
}
function studyScene(sel){
  const {study}=sel;
  const rows=squatComparison(),knee=rows[1];
  const max=Math.max(...rows.map(r=>r.delta));
  const roles=[
    tr('髋关节协调躯干前倾与伸展。检查起身时的躯干姿态和负载位置。','The hip controls trunk inclination. Check the trunk posture and payload location.'),
    tr('膝关节从屈曲转向伸展。先查起始膝角，再查对应速度下的输出扭矩。','The knee extends from flexion. Check its starting angle, then torque at the required speed.'),
    tr('踝关节调整小腿与足部的夹角。检查脚跟是否离地，并核对足底接触。','The ankle sets the shin angle relative to the foot. Check heel lift and foot contact.')
  ];
  return `<div class="study-finding">${evidenceBadge('C')}
    <strong>${tr('深蹲比半蹲多屈膝','Extra knee flexion in a full vs. half squat')}</strong>
    <b>${knee.delta.toFixed(1)}°</b>
    <small>${tr('预设第 2 秒 · 左膝角差在髋、膝、踝中最大','At 2 s · Largest gap among the three left joints')}</small></div>
    <div class="study-depth">${[.5,1].map(d=>`<button class="btn" data-start-depth="${d}" aria-pressed="${study.depth===d}">${d===1?tr('深蹲','Full'):tr('半蹲','Half')} · ${d*100}%</button>`).join('')}</div>
    <label class="study-time">${tr('起身进度','Rise')}<input id="rise-time" type="range" min="200" max="400" value="${study.phase*400}"><output></output></label>
    <div class="study-chart">
      <div><span>${tr('定位','Locate')}</span><span>50%</span><span>100%</span><span>${tr('角度差','Gap')}</span></div>
      ${rows.map((r,i)=>`<button data-study-joint="${i}" aria-pressed="${sel.id===r.id}" style="--bar:${100*r.delta/max}%;--trace:${r.color}">
        <strong>${r.label}</strong><span>${r.low.toFixed(1)}°</span><span>${r.high.toFixed(1)}°</span><b>${r.delta.toFixed(1)}°</b></button>`).join('')}
    </div>
    <p class="study-role">${roles[rows.findIndex(r=>r.id===sel.id)]}</p>
    <p>${tr('角差只反映姿态变化。判断能否起身，还要看负载、起身时间、各关节力矩和足底接触。','Angle gaps describe posture. Assess payload, rise time, joint torques and foot contact before judging feasibility.')}</p>
    <button class="btn" id="study-path">${lineIcon('path')}${tr('追踪足底到骨盆的承载路径','Trace load from foot to pelvis')}</button>`;
}
function bindStudyScene(sel){
  const s=sel.study,slider=$('#rise-time');
  syncRange(slider);
  function update(){
    const pose=sampleSquat(s.phase,s.depth);
    slider.value=Math.round(s.phase*400);
    syncRange(slider);
    slider.nextElementSibling.textContent=(s.phase*4).toFixed(2)+' s';
    for(const b of ins.querySelectorAll('[data-start-depth]'))b.setAttribute('aria-pressed',String(+b.dataset.startDepth===s.depth));
    anim.tween=anim.loop=anim.sweep=null;
    if(nearView)leaveNear(true);
    RJ.forEach(j=>setQ(j,pose[j.name]??0));
    ground();syncSliders();needsFrame=true;
  }
  slider.nextElementSibling.textContent=(s.phase*4).toFixed(2)+' s';
  slider.oninput=()=>{s.phase=+slider.value/400;update();};
  for(const b of ins.querySelectorAll('[data-start-depth]'))b.onclick=()=>{
    s.depth=+b.dataset.startDepth;s.phase=.5;update();
  };
  for(const b of ins.querySelectorAll('[data-study-joint]'))b.onclick=()=>{
    const scroll=ins.scrollTop;
    select({...sel,id:traces[+b.dataset.studyJoint][0]});
    ins.scrollTop=scroll;
    ins.querySelector('[data-study-joint][aria-pressed=true]').focus({preventScroll:true});
  };
  $('#study-path').onclick=()=>{
    Object.assign(benchState,{route:mapData.routes.findIndex(r=>r.groundedOnly),stop:0});
    pathPlayback.fraction=0;
    showBench('flow');
  };
}
function studyProfile(){
  const {range,delta,ratio,actualRatio,torque}=Object.fromEntries(kneeEvidence().map(r=>[r.id,r]));
  return `<h3>${tr('左膝执行器 · 先看行程，再查扭矩','Left knee · Check travel, then torque')}</h3>
    <p>${tr('目标是在给定负载和时间内从深蹲站起。模型能摆出起始姿态，带载能力尚待验证。','The task is to rise from a squat within a target time under load. The model shows the pose. Loaded performance remains open.')}</p>
    ${angleBand(jointByName.left_knee_joint)}
    ${[range,delta,torque,actualRatio].map(r=>`<button class="study-spec" data-verify="${r.id}">${evidenceBadge(r.grade)}<span>${r.label}</span><b>${r.value}</b></button>`).join('')}
    <h3>${tr('选型取舍','Design trade-offs')}</h3>
    <p>${tr('同一电机、相同效率下，增大减速比能提高理论输出扭矩，也会降低输出转速。先把目标起身时间换成关节速度需求。','At fixed motor torque, speed and efficiency, greater reduction increases ideal torque but reduces output speed. Derive the speed requirement from the target rise time.')}</p>
    <div class="study-role">${evidenceBadge(ratio.grade)} ${tr('教学行星传动','Teaching planetary drive')} · ${ratio.value}<br>${tr('连续起身还需核对温升和降额。实际速比待核验。','Check heat and derating for repeated rises. Hardware reduction is unknown.')}</div>
    <div class="study-depth"><button class="btn" id="study-drive">${tr('拆开左膝','Knee drive')}</button><button class="btn" id="study-compare">${tr('对比传动','Compare drives')}</button></div>
    <p>${tr('旋转方案比较关节扭矩与转速。直线方案需先按安装几何把推力换算为关节扭矩。','Compare rotary drives by joint torque and speed. Convert linear thrust using the linkage geometry first.')}</p>`;
}
function renderKneeStudy(sel){
  const {study}=sel;
  const index=studySteps.findIndex(([id])=>id===study.step);
  ins.hidden=false;
  document.body.classList.add('has-inspector');
  ins.innerHTML=`<div class="knee-study">
    <button class="close" id="study-close" aria-label="${tr('返回整机概览','Back to overview')}">${lineIcon('close')}</button>
    <div class="sheet-code">G1　 /　 29 DOF　 /　 MODE 15</div>
    <h2>${tr('低位起身','Rising from a squat')}</h2>
    <nav class="sheet-tabs" aria-label="${tr('研究步骤','Study steps')}">${studySteps.map(([id,cn,en],i)=>`<button data-study-step="${id}" aria-current="${i===index?'step':'false'}">${tr(cn,en)}</button>`).join('')}</nav>
    <section id="study-body"></section>
    ${index<3?`<button class="btn primary" id="study-next">${[tr('评估左膝选型','Evaluate knee options'),tr('核对证据与缺口','Check evidence gaps'),tr('准备研发评审','Prepare review')][index]} →</button>`:''}
    <button id="study-sheet">${tr('查看左膝执行器原始档案','Open left knee actuator details')} ↗</button>
  </div>`;
  const host=$('#study-body');
  function visit(step){
    select({kind:'module',id:traces[1][0],study:{...study,step}});
  }
  if(study.step==='scene'){
    host.innerHTML=studyScene(sel);
    bindStudyScene(sel);
  }else if(study.step==='profile'){
    host.innerHTML=studyProfile();
    syncAngleScale(jointByName.left_knee_joint);
    $('#study-drive').onclick=openKnee;
    $('#study-compare').onclick=openComparison;
    $('#study-compare').parentElement.after(supplyButton());
    for(const b of host.querySelectorAll('[data-verify]'))b.onclick=()=>{
      visit('evidence');
      const row=ins.querySelector('[data-evidence="'+b.dataset.verify+'"]');
      row.classList.add('ev-target');
      row.scrollIntoView({block:'nearest'});
    };
  }else if(study.step==='evidence')host.innerHTML=evidencePanel();
  else renderKneeReview(host);
  for(const b of ins.querySelectorAll('[data-study-step]'))b.onclick=()=>visit(b.dataset.studyStep);
  if(index<3)$('#study-next').onclick=()=>visit(studySteps[index+1][0]);
  $('#study-close').onclick=()=>$('#home').click();
  $('#study-sheet').onclick=()=>select({kind:'module',id:traces[1][0]});
  ins.scrollTop=0;
  labelLayout();
}
