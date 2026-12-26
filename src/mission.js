/* [INPUT]: lab.js 的深蹲采样、workbench.js 的传动视图与双语词条
[OUTPUT]: startMission、renderComparison、renderCheckpoint 和任务状态
[POS]: 串联姿态对照、传动实验与证据判断
[PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md */
let mission=null;
function startMission(){
  mission={compared:false,stage:0,retry:false,inDrive:false};
  lab.depth=1;
  lab.phase=.5;
  openLab('squat');
  labPanel.scrollTop=0;
}
function renderComparison(){
  const lesson=document.createElement('section');
  lesson.className='mission';
  labPanel.querySelector('.ins-head').after(lesson);
  const angles=depth=>sampleLab(.5,depth);
  const half=angles(.5), full=angles(1);
  const rows=traces.map(([id,color,cn,en])=>{
    const joint=jointByName[id];
    const angle=pose=>(clamp(pose[id],joint.lower,joint.upper)*DEG).toFixed(1)+'°';
    return `<tr><th style="color:${color}">${tr(cn,en)}</th><td>${angle(half)}</td><td>${angle(full)}</td></tr>`;
  });
  lesson.innerHTML=`<strong>01 / 03　${tr('蹲得更深，哪个关节变化最大？','Which joint changes most?')}</strong>
    <table><thead><tr><th>${tr('幅度 · 2 秒','Depth · 2 s')}</th>
    ${[50,100].map(n=>`<th><button class="btn" data-depth="${n}">${n}%</button></th>`).join('')}</tr></thead>
    <tbody>${rows.join('')}</tbody></table>
    <div id="comparison-note"></div>
    <button class="btn primary" id="next-drive"></button>`;
  for(const button of lesson.querySelectorAll('[data-depth]')){
    button.onclick=()=>{
      pauseLab();
      lab.phase=.5;
      lab.depth=Number(button.dataset.depth)/100;
      if(lab.depth===.5)mission.compared=true;
      renderLab();
    };
  }
  const next=$('#next-drive');
  $('#comparison-note').textContent=mission.compared?
    tr('这组三个俯仰角里，左膝变化最大。关节怎样把电机的转动传给小腿？','Knee pitch changes most. How does the motor drive the lower leg?'):
    tr('切到 50%，比较两次下蹲的最低点。','Select 50% to compare the two lowest poses.');
  next.textContent=mission.compared?tr('拆开膝关节 →','Inspect the knee →'):tr('对比半蹲 · 50%','Compare at 50%');
  next.onclick=()=>{
    if(!mission.compared)return lesson.querySelector('[data-depth="50"]').click();
    mission.inDrive=true;
    mission.stage=0;
    mission.retry=false;
    Object.assign(benchState,{gearsOnly:false,spread:1,turns:0,part:2});
    showBench('drive');
  };
}
function renderCheckpoint(){
  const card=$('#bench-card');
  let section=card.querySelector('.mission');
  if(!section){
    section=document.createElement('section');
    section.className='mission';
    card.prepend(section);
  }
  const {stage,retry}=mission;
  const questions=[
    [tr('先找出动力怎么传递','Follow the rotation'),
     tr('沿轴线看永磁转子、太阳轮和行星架。合拢后，让输入轴转一圈。','Find the rotor, sun and carrier. Mesh them and turn the input once.'),
     [tr('合拢并转一圈 →','Mesh and turn once →')]],
    [tr('哪一端转得更慢？','Which turns more slowly?'),
     tr('比较刚才的输入角和输出角。','Compare the input and output angles.'),
     [tr('太阳轮','Sun'),tr('行星架','Carrier')]],
    [tr('能写进 G1 的规格表吗？','Can we cite this as a G1 spec?'),
     tr('教学模型中，太阳轮转 360°，行星架转 90°。能据此认定真机速比是 4∶1 吗？','The model converts 360° to 90°. Does that establish a 4:1 ratio for the real G1?'),
     [tr('不能，还需实物证据','No, we need hardware evidence'),tr('可以','Yes')]],
    [tr('完成 · 从动作到零件','Complete · Motion to parts'),
     tr('这次深蹲中，左膝俯仰角变化最大。教学模型里，转子驱动太阳轮，行星架减速输出。要确认真机速比，还需对应版本的规格书或实测记录。','Knee pitch changed most in this squat. In the example the rotor drives the sun and the carrier turns more slowly. Confirm the actual ratio with variant-specific data or measurements.'),
     [tr('回到深蹲对照','Return to squat')]]
  ];
  const [title,note,choices]=questions[stage];
  section.innerHTML=`<strong>${stage<2?'02':'03'} / 03　${title}</strong>
    <div>${note}</div>
    <div class="answers">${choices.map((label,i)=>`<button class="btn ${choices.length===1?'primary':''}" data-answer="${i}">${label}</button>`).join('')}</div>
    <div role="status">${!retry?'':stage===1?tr('再试一次。太阳轮是输入端，转一圈时输出端只转了四分之一圈。','Try again. One sun turn produces a quarter turn at the output.'):tr('再想想。12 齿和 36 齿是为了演示而选的。','Try again. The tooth counts were chosen for this demonstration.')}</div>`;
  card.scrollTop=0;
  for(const button of section.querySelectorAll('button'))button.onclick=()=>{
    if(stage===3)return bench.close();
    if(stage===0){
      Object.assign(benchState,{solo:false,playing:true,last:performance.now(),spread:0,gearsOnly:false,turns:0,part:6,oneTurn:true});
      mission.stage=1;
      populateBench();
      resetBench(false);
      return;
    }
    mission.retry=Number(button.dataset.answer)!==(stage===1?1:0);
    if(!mission.retry)mission.stage++;
    renderCheckpoint();
  };
}
