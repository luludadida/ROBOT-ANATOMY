/* [INPUT]: icons.js 的线性图标、关节树、预设姿态、步态函数、相机和动作路径叠层
[OUTPUT]: 独立深蹲采样、深蹲与步行的角度曲线、极差、测点和质量加权质心
[POS]: 与姿态编辑器互斥的运动学教学控制器
[PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md */
const lab = {active:false, playing:false, action:'squat', phase:0.36, rate:0.5, depth:1, last:0};
const traces = [
  ['left_hip_pitch_joint','#526d8b','髋','Hip'],
  ['left_knee_joint','var(--chart-focus)','膝','Knee'],
  ['left_ankle_pitch_joint','#414653','踝','Ankle']
];
const center = new T.Vector3();
const localMassPoint = new T.Vector3();
function updateCenter(){
  // ground() has already updated the link world transforms.
  center.set(0,0,0);
  for(const link of D.links){
    if(!link.mass) continue;
    localMassPoint.fromArray(link.com).applyMatrix4(linkObj[link.name].matrixWorld);
    center.addScaledVector(localMassPoint,link.mass);
  }
  center.divideScalar(totalMass);
  $('#com-height').value = Math.round(center.y*1000)+' mm';
}
const labPanel = $('#lab');
const pins = document.createElement('div');
pins.id='pins';
$('#app').append(pins);
const standPose = sym(STAND);
const squatPose = PRESETS[3][2]();
const duration = () => lab.action==='walk' ? 1/STEP_HZ : 4;
function sampleLab(phase,depth=lab.depth) {
  if(lab.action==='walk') return walkAt(phase / STEP_HZ);
  return sampleSquat(phase,depth);
}
function sampleSquat(phase,depth){
  const mix = (1 - Math.cos(phase * 2 * Math.PI)) * depth / 2;
  const q = {};
  for(const J of RJ){
    const a = standPose[J.name] ?? 0;
    q[J.name]=a+((squatPose[J.name] ?? 0)-a)*mix;
  }
  return q;
}
function openLab(action) {
  if(!$('#pose').hidden) togglePose();
  if(controls.autoRotate) toggleSpin();
  anim.loop=anim.tween=anim.sweep=null;
  document.querySelectorAll('#presets .btn').forEach(el=>el.classList.remove('primary'));
  closeInspector(); select(null);
  if (explode) {setExplode(0); renderLegend();}
  labPanel.scrollTop=0;
  lab.active=true;
  lab.action=action;
  labPanel.hidden=false;
  document.body.classList.add('has-lab');
  $('#t-lab').setAttribute('aria-pressed','true');
  resize(); goView('side');
  renderLab();
}
function closeLab(){
  mission=null;
  pauseLab();
  stopMotionPath();
  lab.active=false;
  labPanel.hidden=true;
  pins.replaceChildren();
  document.body.classList.remove('has-lab');
  $('#t-lab').setAttribute('aria-pressed','false');
  resize();
}
function pauseLab(){
  lab.playing=false;
  if(lab.active) setPlayback($('#play'),false);
}
function renderLab(){
  const squat=lab.action==='squat';
  labPanel.innerHTML=`
  <div class="ins-head"><div><div class="eyebrow">MOTION LAB / 01</div>
    <h2 id="motion-finding"></h2></div>
    <button id="exit-lab" class="close" aria-label="${tr('关闭','Close')}">${lineIcon('close')}</button></div>
  <div class="lab-row"><button class="btn" id="squat" aria-pressed="${squat}">${tr('深蹲','Squat')}</button>
    <button class="btn" id="walk" aria-pressed="${!squat}">${tr('步行','Walk')}</button>
    ${mission?'':`<button class="btn" id="link-path" aria-pressed="${motionPath.active}">${lineIcon('path')}${tr('路径联动','Paths')}</button>`}
    <span id="phase"></span></div>
  <section class="motion-series">
  <div class="chart-caption">${tr('左腿关节俯仰角，度','Left leg pitch, degrees')}</div>
  <div class="lab-row joint-readings">${traces.map(([id,c,cn,en],i)=>`<button class="metric" style="--trace:${c}" data-index="${i}">${i+1} · ${tr(cn,en)}<b>0°</b></button>`).join('')}</div>
  <svg viewBox="0 0 300 150" id="plot" role="img" aria-label="${tr('左腿三个关节的俯仰角曲线','Pitch angles of three left leg joints')}"></svg>
  <input aria-label="${tr('动作时间轴','Motion timeline')}" id="timeline" type="range" min="0" max="1000">
  </section>
  <div class="lab-row">
    <button id="play" class="btn primary">${lineIcon(lab.playing?'pause':'play')}${lab.playing?tr('暂停','Pause'):tr('播放','Play')}</button>
    ${[.25,.5,1].map(rate=>`<button class="btn speed" aria-pressed="${lab.rate===rate}" data-rate="${rate}">${rate}×</button>`).join('')}
    <output id="time"></output>
  </div>
  ${squat?`<label class="lab-row">${tr('下蹲幅度','Depth')}<input type="range" id="depth" min="10" max="100" value="${lab.depth*100}"><output>${Math.round(lab.depth*100)}%</output></label>`:''}
  <div class="lab-row com-row"><span>${tr('整机质心高度','Center of mass height')}</span><output id="com-height"></output></div>
  <p>${squat?tr('拖到 2 秒，改变下蹲幅度。观察膝角与质心高度的关系。质心按模型中各连杆的质量加权计算。','Scrub to 2 s and vary depth. Compare knee angle with the mass-weighted center of the links.'):tr('拖动时间轴，看屈膝时踝关节的角度怎样变化。试试切换到骨架视图。','Scrub to compare knee flexion and ankle pitch. Try the skeleton view.')}</p>
  <small>${tr('数据来自 G1 模型和预设轨迹，非实测。','G1 model and preset motion. No telemetry.')}</small>`;
  pins.innerHTML=traces.map(([,c,cn,en],i)=>`<button style="--trace:${c}" data-index="${i}" aria-label="${tr('左'+cn,'Left '+en)}">${i+1}</button>`).join('');
  pins.insertAdjacentHTML('beforeend',`<div id="com-point"><span>${tr('质心','CoM')}</span></div>`);
  $('#exit-lab').onclick=closeLab;
  for (const b of document.querySelectorAll('[data-index]')) b.onclick=()=>select({kind:'joint',id:traces[b.dataset.index][0]});
  for(const action of ['walk','squat']) $('#'+action).onclick=()=>{
    mission=null; pauseLab(); lab.action=action; lab.phase=0; renderLab();
  };
  $('#timeline').oninput=e=>{pauseLab(); lab.phase=+e.target.value/1000; applyLab();};
  if(squat) $('#depth').oninput=e=>{
    lab.depth=+e.target.value/100;
    e.target.nextElementSibling.value=e.target.value+'%';
    plotLab(); applyLab();
  };
  $('#play').onclick=()=>{
    if(lab.playing) return pauseLab();
    lab.playing=true; lab.last=performance.now();
    setPlayback($('#play'),true);
  };
  for(const b of document.querySelectorAll('.speed')) b.onclick=()=>{
    lab.rate=+b.dataset.rate;
    for(const item of document.querySelectorAll('.speed')) item.setAttribute('aria-pressed',String(item===b));
  };
  if(mission && squat)renderComparison();
  buildMotionPath();
  plotLab(); applyLab();
}
function pitchDegrees(pose,id){
  const joint=jointByName[id];
  return clamp(pose[id],joint.lower,joint.upper)*DEG;
}
const phaseX=phase=>36+250*phase;
function pitchY(degrees){
  // Keep the scale fixed as depth changes so comparisons stay meaningful.
  return 88-degrees*(lab.action==='squat' ? .6 : 1.2);
}
function plotLab(){
  const samples=Array.from({length:101},(_,i)=>sampleLab(i/100));
  const step=lab.action==='squat'?60:30;
  const grid=[2,1,0,-1].map(n=>{
    const angle=n*step,y=pitchY(angle);
    return `<path d="M36 ${y}H286" stroke="var(--${n?'line':'muted'})"/>
      <text y="${y+4}" x="29" text-anchor="end">${angle}°</text>`;
  });
  const ticks=[0,.5,1].map(phase=>{
    const seconds=Number((duration()*phase).toFixed(2));
    const label=seconds+(phase===1?tr(' 秒',' s'):'');
    return `<text x="${phaseX(phase)}" y="145" text-anchor="${phase===1?'end':'middle'}">${label}</text>`;
  });
  const series=traces.map(([id,color,cn,en],i)=>{
    const values=samples.map(q=>pitchDegrees(q,id));
    const range=Math.max(...values)-Math.min(...values);
    const points=values.map((v,index)=>phaseX(index/100)+','+pitchY(v)).join(' ');
    return {color,range,points,label:tr(cn,en),index:i};
  });
  const largest=series.reduce((a,b)=>a.range>b.range?a:b);
  const delta=largest.range.toFixed(1)+'°';
  const depth=Math.round(lab.depth*100);
  $('#motion-finding').textContent=lab.action==='squat'
    ?tr(`${depth}% 下蹲 · 左${largest.label}角变化最大，达 ${delta}`,`${depth}% squat · Left ${largest.label.toLowerCase()} has the largest range (${delta})`)
    :tr(`一个步态周期内，左${largest.label}角变化最大，达 ${delta}`,`One stride · Left ${largest.label.toLowerCase()} has the largest range (${delta})`);
  const paths=series.map(({points,color,index})=>
    `<polyline points="${points}" stroke="${color}" stroke-width="${index===largest.index?2.6:1.9}"
      stroke-dasharray="${['6 2','none','2 3'][index]}" stroke-linecap="round" fill="none"/>`);
  const markers=series.map(({color})=>`<circle r="4" fill="${color}" stroke="white" stroke-width="1.5"/>`);
  $('#plot').innerHTML=grid.join('')+ticks.join('')+paths.join('')+
    `<g id="cursor"><path d="M0 9V130" stroke="var(--muted)" stroke-dasharray="3 2"/>${markers.join('')}</g>`;
}
function applyLab(){
  if(mission)for(const b of labPanel.querySelectorAll('[data-depth]')){
    b.setAttribute('aria-pressed',String(lab.phase===.5 && lab.depth===Number(b.dataset.depth)/100));
  }
  const q=sampleLab(lab.phase);
  RJ.forEach(j=>setQ(j,q[j.name]??0));
  ground(); syncSliders(); updateCenter();
  document.querySelectorAll('.metric b').forEach((el,i)=>el.textContent=(jointByName[traces[i][0]].q*DEG).toFixed(1)+'°');
  $('#timeline').value=lab.phase*1000;
  $('#time').value=(lab.phase*duration()).toFixed(2)+' s';
  $('#cursor').setAttribute('transform',`translate(${phaseX(lab.phase)} 0)`);
  labPanel.querySelectorAll('#cursor circle').forEach((dot,i)=>{
    dot.setAttribute('cy',pitchY(jointByName[traces[i][0]].q*DEG));
  });
  $('#phase').textContent=lab.action==='walk'?Math.round(lab.phase*100)+'%':
    lab.phase<.02||lab.phase>.98?tr('站立','Standing'):Math.abs(lab.phase-.5)<.025?tr('最低点','Bottom'):lab.phase<.5?tr('下蹲','Lowering'):tr('起身','Rising');
}
function stepLab(now){
  if(!lab.playing)return;
  lab.phase=(lab.phase+Math.max(0,now-lab.last)*lab.rate/(duration()*1000))%1;
  lab.last=now; applyLab();
}
function placePins(){
  if(!lab.active)return;
  if(motionPath.active)return drawMotionPath();
  const projected = _v.copy(center).project(camera);
  const marker = $('#com-point');
  marker.hidden=Math.abs(projected.z)>1;
  marker.style.transform=`translate(${(1+projected.x)*canvas.clientWidth/2}px,${(1-projected.y)*canvas.clientHeight/2}px) translate(-50%,-50%)`;
  traces.forEach(([id],i)=>{
    const v=jointByName[id].frame.getWorldPosition(_v).project(camera);
    const pin=pins.children[i];
    pin.hidden=Math.abs(v.z)>1;
    pin.style.transform=`translate(${(1+v.x)*canvas.clientWidth/2}px,${(1-v.y)*canvas.clientHeight/2}px) translate(-50%,-50%)`;
  });
}
