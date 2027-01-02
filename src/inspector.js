/* [INPUT]: icons.js 的线性图标、knee-study 的场景研究、场景拾取、执行器档案、部件目录和教学资料
[OUTPUT]: jointRegions、部件卡片、拆解目标、实验入口、图层开关和标注
[POS]: 部件交互层
[PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md */
/* ---------------- inspector ---------------- */
const ins = $('#inspector');
function head(eyebrow, title, closable = true) {
  return `<div class="eyebrow">${esc(eyebrow)}</div><div class="ins-head"><h2>${esc(title)}</h2>${closable ? `<button class="close" id="ins-close" aria-label="${tr('关闭','Close')}">${lineIcon('close')}</button>` : ''}</div>`;
}
const chip = (L) => `<span class="axis-chip" style="background:${['var(--x)', 'var(--y)', 'var(--z)']['XYZ'.indexOf(L)]}">${L}</span>`;
const MODE_TEXT = {
  real: 'The official Unitree meshes with a realistic finish: black anodised covers and machined aluminium limbs.',
  solid: 'The same meshes coloured by assembly, so you can see where each body section starts and ends.',
  skeleton: 'The kinematic skeleton: how the 29 joints connect and which way each one turns. Each sphere is a joint axis, coloured by the axis it turns around.',
  blueprint: 'An engineering X-ray. The official outline is drawn in lines, with actuator modules, circuit boards and colour-coded wiring inside. Click any module, board or wire. Internal layouts are illustrative.'
};
const jointRegions=[/^(shoulder|elbow|wrist)/,/^(hip|knee|ankle)/,/^waist/];
function distributionExhibit(){
  const groups=[
    tr('双臂','Arms'),tr('双腿','Legs'),tr('腰部','Waist')
  ].map((label,i)=>({label,n:RJ.filter(j=>jointRegions[i].test(j.key)).length}));
  const limbs=groups[0].n+groups[1].n;
  const maximum=Math.max(...groups.map(g=>g.n));
  return `<figure class="distribution">
    <figcaption>${tr(`${RJ.length} 个自由度中，四肢占 ${limbs} 个`,`Arms and legs account for ${limbs} of ${RJ.length} degrees of freedom`)}</figcaption>
    <div class="chart-unit">${tr('各部位自由度数量','Degrees of freedom by region')}</div>
    ${groups.map((g,i)=>`<div class="dist-row" tabindex="0" data-region="${i}"><span>${g.label}</span><span class="dist-plot"><i style="width:${100*g.n/maximum}%"></i><b>${g.n}</b></span></div>`).join('')}
    <div class="chart-note">${tr('来源：宇树 G1 模型 · 每个旋转关节计 1 个自由度','Source: Unitree G1 URDF · One degree per revolute joint')}</div>
  </figure>`;
}
function renderIntro() {
  document.body.classList.add('has-inspector'); ins.hidden = false;
  ins.innerHTML = head(tr('整机概览　/　URDF','OVERVIEW　/　URDF'),tr('宇树 G1','Unitree G1'),false) + `<div class="ins-body overview">
    ${state.mode==='real'?'':`<p>${MODE_TEXT[state.mode]}</p>`}
    <div class="specs">
      <span>${tr('零位身高','Zero pose')}<b>${Math.round(ZERO.height)} <small>mm</small></b></span>
      <span>${tr('模型质量','URDF mass')}<b>${totalMass.toFixed(1)} <small>kg</small></b></span>
      <span>${tr('驱动关节','Joints')}<b>${RJ.length}</b></span>
    </div>
    ${distributionExhibit()}
    <button id="start-study" class="study-entry">
      <small>${tr('产品研究　/　场景 01','PRODUCT STUDY　/　01')}</small>
      <strong>${tr('低位起身，膝关节够用吗？','Can the knee handle a low rise?')}</strong>
      <span>${tr('比较动作 · 评估选型 · 导出评审清单','Compare poses · Evaluate options · Export review')}</span>
    </button>
    <button class="btn primary" id="start-mission">${tr('跟着一次深蹲，拆懂膝关节 →','Guided tour · From squat to gears →')}</button>
    <h3>${tr('动手实验','Experiments')}</h3>
    <div class="lessons experiments">
      <button id="into-library"><i>01</i><div><b>${tr('核心部件拆解','Component lab')}</b><small>${tr('电机、减速器、丝杠与传感器','Motor, reducer, screw and sensors')}</small></div></button>
      <button id="into-drive"><i>02</i><div><b>${tr('拆开膝关节','Inside the knee')}</b><small>${tr('分离七组零件，观察齿轮啮合','Separate seven groups and mesh the gears')}</small></div></button>
      <button id="into-flow"><i>03</i><div><b>${tr('追踪左腿路径','Trace the leg')}</b><small>${tr('供电、反馈、指令、承载与膝部闭环','Power, feedback, commands, load and control loop')}</small></div></button>
      <button id="try-lab"><i>04</i><div><b>${tr('观察一次深蹲','Explore a squat')}</b><small>${tr('联动关节曲线、质心与系统路径','Link angles, mass center and paths')}</small></div></button>
      <button id="into-comparison"><i>05</i><div><b>${tr('对比四种传动','Compare four drives')}</b><small>${tr('同步转一圈，看原理、工艺与量产难点','Motion, manufacturing and inspection')}</small></div></button>
    </div>
    <h3>${tr('快速定位','Jump to a part')}</h3>
    <div class="lessons links">
      <button data-lesson="joint">${tr('膝关节能弯多大？','How far can the knee bend?')}</button>
      <button data-lesson="module">${tr('关节里面是什么？','What’s inside an actuator?')}</button>
      <button data-lesson="board">${tr('电池如何给全身供电？','How does power reach the limbs?')}</button>
    </div>
    <button class="close" id="intro-hide" aria-label="${tr('隐藏面板','Hide panel')}">${lineIcon('close')}</button>
  </div>`;
  ins.scrollTop=0;
  localize(ins);
  installDensityControl();
  $('#intro-hide').addEventListener('click', closeInspector);
  ins.querySelectorAll('[data-lesson]').forEach(button=>button.onclick=async()=>{
    const kind=button.dataset.lesson;
    const mode=kind==='joint'?'skeleton':'blueprint';
    if(kind==='joint') state.layers.skeleton.joints=true;
    else state.layers.blueprint[kind==='board'?'boards':'modules']=true;
    await setMode(mode);
    if(state.mode===mode)select({kind,id:kind==='board'?'battery':'left_knee_joint'});
  });
  $('#start-study').onclick=()=>openKneeStudy();
  $('#start-mission').onclick=startMission;
  $('#into-library').onclick=()=>showBench('library');
  $('#into-drive').onclick=()=>showBench('drive');
  $('#into-comparison').onclick=openComparison;
  $('#into-flow').onclick=()=>showBench('flow');
  $('#try-lab').onclick = () => openLab('squat');
}
function closeInspector() { needsFrame=true; state.introClosed = true; ins.hidden = true; document.body.classList.remove('has-inspector'); labelLayout(); }

function jointHTML(J) {
  const I = INFO.joints[J.key], fam = INFO.motorOf[J.key], F = INFO.motorFamilies[fam];
  const z = ZERO[J.name];
  const chain = J.name.includes('waist') ? 'Waist' : (J.side + (/(hip|knee|ankle)/.test(J.key) ? ' leg' : ' arm'));
  const inChain = RJ.filter((j) => (j.name.includes('waist') && J.name.includes('waist')) || (j.side === J.side && /(hip|knee|ankle)/.test(j.key) === /(hip|knee|ankle)/.test(J.key) && j.side));
  const pos = inChain.indexOf(J) + 1;
  return head(`${chain} · joint ${pos} of ${inChain.length} · id ${J.id}`, (J.side ? J.side + ' ' : '') + I.title) + `<div class="ins-body">
    <p>${esc(I.does)}</p>
    <div class="ctrl">
      <div class="row"><input type="range" id="ins-q" min="${J.lower}" max="${J.upper}" step="0.005" value="${J.q}" aria-label="Joint angle"><output id="ins-qv">${(J.q * DEG).toFixed(1)}°</output></div>
      <div class="btns"><button class="btn primary" id="ins-sweep">Sweep range</button><button class="btn" id="ins-zero">Set to 0°</button></div>
    </div>
    <dl class="kv">
      <dt>Source</dt><dd>${tag('urdf')} ${tag('motor')}</dd>
      <dt>SDK motor</dt><dd>index ${J.id} · ${(J.side ? J.side[0] + '_' : '') + J.key.toUpperCase()}</dd>
      <dt>Turns around</dt><dd>${chip(J.axisLetter)} local ${J.axisLetter} axis (${J.key.includes('pitch') || J.key === 'knee' || J.key === 'elbow' ? 'pitch' : J.key.includes('roll') ? 'roll' : 'yaw'})</dd>
      <dt>Range</dt><dd>${(J.lower * DEG).toFixed(0)}° to ${(J.upper * DEG).toFixed(0)}° (${((J.upper - J.lower) * DEG).toFixed(0)}° total)</dd>
      <dt>Torque limit</dt><dd>${J.effort} N·m (URDF)</dd>
      <dt>Speed limit</dt><dd>${J.velocity} rad/s (URDF)</dd>
      <dt>Motor family</dt><dd>${fam} · ${F.size}<br>${F.effort} N·m, ${F.velocity} rad/s (motor_info.md)</dd>
      <dt>Position</dt><dd>x ${mm(z[0])} · y ${mm(z[1])} · z ${mm(z[2])} mm<br><span style="color:var(--muted)">from pelvis, zero pose</span></dd>
      <dt>Local origin</dt><dd>xyz ${J.xyz.map((v) => mm(v)).join(', ')} mm<br>rpy ${J.rpy.map((v) => v.toFixed(4)).join(', ')} rad</dd>
      <dt>Carries</dt><dd>${massBelow(J.child).toFixed(2)} kg of robot beyond it</dd>
      <dt>Connects</dt><dd><button class="linklike" data-link="${J.parent}">${esc(J.parent)}</button> → <button class="linklike" data-link="${J.child}">${esc(J.child)}</button></dd>
    </dl>
    <h3>How it is built ${tag('teardown')}</h3><p style="margin-top:0">${esc(I.build)}</p>
    ${I.note ? `<div class="note">${esc(I.note)}</div>` : ''}
    <h3>Inside a G1 joint actuator ${tag('teardown')}</h3>
    <ol class="stack">${INFO.actuatorStack.map((s) => `<li>${esc(s)}</li>`).join('')}</ol>
    <div class="src">Parts list from teardowns; the exact stacking order varies by motor size. The orange arc on the model shows the allowed range, and the white tick marks 0°.</div>
  </div>`;
}
function linkHTML(n) {
  const key = n.replace(/^(left|right)_/, ''), I = INFO.links[key] || { title: n, group: '', does: '' };
  const L = linkData[n], pj = jointByChild[n], side = sideOf(n);
  const kids = (childJoints[n] || []).filter((J) => J.type === 'revolute');
  return head(`Part · ${ASM[assemblyOf(n)].label}`, (side ? side + ' ' : '') + I.title) + `<div class="ins-body">
    <p>${esc(I.does)}</p>
    <dl class="kv">
      <dt>Source</dt><dd>${tag('urdf')}</dd>
      <dt>URDF link</dt><dd>${esc(n)}</dd>
      <dt>Mass</dt><dd>${L.mass != null ? L.mass.toFixed(3) + ' kg' : '—'}</dd>
      <dt>Mesh</dt><dd>${L.visuals.length ? esc(D.meshes[L.visuals[0].mesh].file) : '—'}</dd>
      <dt>Moved by</dt><dd>${pj && pj.type === 'revolute' ? `<button class="linklike" data-joint="${pj.name}">${esc((pj.side ? pj.side + ' ' : '') + INFO.joints[pj.key].title)}</button>` : pj ? 'Fixed to ' + esc(pj.parent) : 'Root of the robot'}</dd>
      ${kids.length ? `<dt>Drives</dt><dd>${kids.map((J) => `<button class="linklike" data-joint="${J.name}">${esc((J.side ? J.side + ' ' : '') + INFO.joints[J.key].title)}</button>`).join('<br>')}</dd>` : ''}
    </dl>
    <div class="src">Shape and mass from Unitree's official URDF and mesh files.</div>${refsHTML(['urdf'])}
  </div>`;
}
const refsHTML = (keys) => (keys && keys.length ? `<div class="src">Sources: ${keys.map((k) => `<a href="${INFO.refs[k][1]}" target="_blank" rel="noopener">${esc(INFO.refs[k][0])}</a>`).join(' · ')}</div>` : '');
function simpleHTML(eyebrow, I, extra = '') {
  const rows = I.rows ? `<dl class="kv">${I.rows.map(([k, v]) => `<dt>${esc(k)}</dt><dd style="font-family:var(--body)">${esc(v)}</dd>`).join('')}</dl>` : '';
  return head(eyebrow, I.title) + `<div class="ins-body"><p>${esc(I.does)}</p>${rows}${extra}${I.conf ? `<dl class="kv"><dt>Confidence</dt><dd style="font-family:var(--body)">${esc(I.conf)}</dd></dl>` : ''}${I.note ? `<div class="note">${esc(I.note)}</div>` : ''}${refsHTML(I.refs)}</div>`;
}
const FOC_SVG = `<svg class="foc" viewBox="0 0 320 196" role="img" aria-label="Driver board block diagram: DC bus, DC-link capacitors, MOSFET inverter, motor, current shunts, microcontroller, encoders and differential bus">
  <defs><marker id="ah" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0,0 L8,4 L0,8z" fill="currentColor"></path></marker></defs>
  <g class="b"><rect x="4" y="14" width="70" height="34" rx="4" style="stroke:#ff6b5a"></rect><text x="39" y="29">DC+ / DC−</text><text x="39" y="41">from harness</text></g>
  <g class="b"><rect x="92" y="14" width="66" height="34" rx="4"></rect><text x="125" y="29">DC-link</text><text x="125" y="41">capacitors</text></g>
  <g class="b"><rect x="176" y="14" width="72" height="34" rx="4"></rect><text x="212" y="29">3-phase MOSFET</text><text x="212" y="41">inverter</text></g>
  <g class="b"><rect x="266" y="14" width="50" height="34" rx="4" style="stroke:#e8a15a"></rect><text x="291" y="29">PMSM</text><text x="291" y="41">U V W</text></g>
  <g class="b"><rect x="176" y="80" width="72" height="30" rx="4"></rect><text x="212" y="93">Current</text><text x="212" y="104">shunts</text></g>
  <g class="b"><rect x="92" y="80" width="66" height="30" rx="4" style="stroke:#8ff0c0"></rect><text x="125" y="93">Local MCU</text><text x="125" y="104">FOC</text></g>
  <g class="b"><rect x="4" y="80" width="70" height="30" rx="4" style="stroke:#ffd060"></rect><text x="39" y="93">Diff. pair</text><text x="39" y="104">CAN reported</text></g>
  <g class="b"><rect x="92" y="146" width="66" height="30" rx="4"></rect><text x="125" y="159">Dual</text><text x="125" y="170">encoders</text></g>
  <g class="w"><path d="M74,31 H90" marker-end="url(#ah)"></path><path d="M158,31 H174" marker-end="url(#ah)"></path><path d="M248,31 H264" marker-end="url(#ah)"></path>
    <path d="M212,48 V78" marker-end="url(#ah)"></path><path d="M176,95 H160" marker-end="url(#ah)"></path><path d="M140,80 V62 H196 V50" marker-end="url(#ah)"></path>
    <path d="M76,95 H90" marker-start="url(#ah)" marker-end="url(#ah)"></path><path d="M125,146 V112" marker-end="url(#ah)"></path><path d="M291,48 V161 H160" marker-end="url(#ah)"></path></g>
  <text class="t" x="166" y="58">gate drive</text>
</svg>`;
const SW = { xt30: '#ffd060', housing: '#3a78bd', copper: '#e8a15a', rotor: '#d6e9ff', gear: '#d6e9ff', pcb: '#1d6b48', encoder: '#8ff0c0', shaft: '#d6e9ff' };
function moduleHTML(J) {
  const fam = INFO.motorOf[J.key], F = INFO.motorFamilies[fam], ankle = J.key.startsWith('ankle');
  const side = J.side ? J.side + ' ' : '';
  const [r, h] = MOTOR_SIZE[fam.slice(0, 4)];
  const chain = J.name.includes('waist') || /(hip|knee|ankle)/.test(J.key) ? (J.side ? J.side.toLowerCase() + ' leg' : 'leg') : J.side.toLowerCase() + ' arm';
  return head(`Actuator module · ${fam}`, ankle ? `${side}ankle drive motors` : `${side}${INFO.joints[J.key].title} actuator`) + `<div class="ins-body">
    <p>${esc(ankle ? INFO.module.ankle : INFO.module.intro)}</p>
    <p>${esc(INFO.module.official)} <span class="tag" style="--c:#5cb85f">Documented · Unitree</span></p>
    <h3>What the drawing shows ${tag('teardown')}</h3>
    <ul class="parts">${INFO.module.parts.map(([k, t, d]) => `<li><b><i style="background:${SW[k]}"></i>${esc(t)}</b>${esc(d)}</li>`).join('')}</ul>
    <h3>Numbers</h3>
    <dl class="kv">
      <dt>Motor family</dt><dd>${fam} · ${F.size} ${tag('motor')}</dd>
      <dt>Rated</dt><dd>${F.effort} N·m, ${F.velocity} rad/s (motor_info.md)</dd>
      <dt>URDF limits</dt><dd>${J.effort} N·m, ${J.velocity} rad/s ${tag('urdf')}</dd>
      <dt>Drawn size</dt><dd>⌀${Math.round(r * 2000)} × ${Math.round(h * 1000)} mm ${tag('illus')}</dd>
      <dt>Wired to</dt><dd>Power and low-level motor bus of the ${esc(chain)} chain</dd>
    </dl>
    <h3>How the driver board works ${tag('teardown')}</h3>
    ${FOC_SVG}
    <div class="src">Educational block diagram, not an official circuit. Pin numbers, bus termination, phase map, transistor types and component values are not published.</div>
    <div class="note">Drawn size is a guess from the family name (for example, 7519 is commonly read as a 75 mm stator, 19 mm thick). Unitree does not publish the module dimensions or internal layout.</div>
    <div class="btns"><button class="btn primary" data-joint="${J.name}">Open joint details</button></div>
    ${refsHTML(['g1d', 'amass', 'cps', 'urdf'])}
  </div>`;
}
function connectionsHTML(sel) {
  const near = { loco: ['bus', 'eth-loco', 'imu', 'pw-comp', 'usb-cam-pc1'], dev: ['eth-dev', 'usb-cam-pc2', 'audio', 'pw-comp'], power: ['pw-'], bms: ['pw-batt'], battery: ['pw-batt'], switch: ['eth-'],
    io: ['eth-ext'], headmcu: ['audio'], caps: ['pw-arm', 'pw-leg'], mic: ['audio'], speaker: ['audio'], d435_link: ['usb-cam'], mid360_link: ['eth-lidar'], imu_in_torso: ['imu-torso'], imu_in_pelvis: ['imu-pelvis'] }[sel.id] || [];
  const list = Object.values(O.pathById).filter((p) => near.some((k) => p.id.startsWith(k)));
  if (!list.length) return '';
  return `<div class="ins-body"><h3>Connections</h3><dl class="kv">${list.map((p) => `<dt><i style="display:inline-block;width:14px;height:3px;background:${INFO.wireTypes[p.type].colour};vertical-align:3px;margin-right:6px"></i>${INFO.wireTypes[p.type].title}</dt><dd><button class="linklike" data-path="${p.id}">${esc(p.title)}</button></dd>`).join('')}</dl></div>`;
}
function pathHTML(p) {
  const W = INFO.wireTypes[p.type];
  return head(`Wiring · ${W.title}`, p.title) + `<div class="ins-body">
    <p>${esc(W.does)}</p>
    <dl class="kv">
      <dt>From</dt><dd style="font-family:var(--body)">${esc(p.from)}</dd>
      <dt>To</dt><dd style="font-family:var(--body)">${esc(p.to)}</dd>
      <dt>Connection</dt><dd>${p.conf ? '<span class="tag" style="--c:#5cb85f">Documented</span> solid line' : '<span class="tag" style="--c:#d88a35">Inferred</span> dashed line'}</dd>
      <dt>Route</dt><dd>${tag('illus')}</dd>
    </dl>
    ${p.note ? `<div class="note">${esc(p.note)}</div>` : ''}${W.note ? `<div class="note">${esc(W.note)}</div>` : ''}${refsHTML(W.refs)}
    <div class="src">Cables in the G1 run through the hollow centres of the joints. This line shows what connects to what, not the measured cable path, gauge or connector pins.</div>
  </div>`;
}
function select(sel) {
  if(sel && !$('#pose').hidden && compact()) togglePose();
  if(sel && lab.active && compact()) closeLab();
  if(sel && lab.active && state.sel!==sel) pauseLab();
  if(nearView && sel?.id!==state.sel?.id)leaveNear();
  state.sel = sel;
  updatePartTools();
  syncCatalog(sel);
  $('#locator span').textContent=partCatalog.querySelector('[aria-current=true]')?.textContent||translate(labelFor(sel));
  if (!sel) { refreshMaterials(); if (state.introClosed) closeInspector(); else renderIntro(); return; }
  if(sel.study){
    renderKneeStudy(sel);
    refreshMaterials();
    return;
  }
  let html;
  if (sel.kind === 'joint') html = jointHTML(jointByName[sel.id]);
  else if (sel.kind === 'link') html = linkHTML(sel.id);
  else if (sel.kind === 'sensor') {
    const p = ZERO[sel.id];
    html = simpleHTML('Sensor · fixed frame', INFO.sensors[sel.id], `<dl class="kv"><dt>Source</dt><dd>${tag('urdf')}</dd><dt>URDF frame</dt><dd>${sel.id}</dd><dt>Position</dt><dd>x ${mm(p[0])} · y ${mm(p[1])} · z ${mm(p[2])} mm</dd></dl>`);
    html += connectionsHTML(sel);
  } else if (sel.kind === 'module') html = moduleHTML(jointByName[sel.id]);
  else if (sel.kind === 'board') {
    const B = INFO.boards[sel.id], r = B.refs || [];
    const tags = `${r.includes('weston') || r.includes('qre') ? tag('docs') : ''} ${r.includes('cps') ? tag('teardown') : ''} ${tag('illus')}`;
    html = simpleHTML('Circuit · illustrative layout', B, `<div style="margin-top:10px;display:flex;gap:6px;flex-wrap:wrap">${tags}</div>`) + connectionsHTML(sel);
  }
  else if (sel.kind === 'path') html = pathHTML(O.pathById[sel.id]);
  document.body.classList.add('has-inspector'); ins.hidden = false; ins.innerHTML = html;
  if(sel.id.includes('knee') || sel.kind==='board' || sel.kind==='path'){
    const isKnee=sel.id.includes('knee');
    const action=document.createElement('button');
    action.className='btn primary';
    action.textContent=isKnee?'Inside the knee':'Trace the leg';
    action.onclick=isKnee?openKnee:()=>showBench('flow');
    ins.querySelector('.ins-body').prepend(action);
  }
  if(sel.kind==='module'||sel.kind==='joint'){
    const related=document.createElement('div');
    related.className='part-links';
    related.innerHTML=`<b>${tr('关联部件','Related parts')}</b>
      <div>${tr('驱动板 → 电机 → 减速器','Driver → Motor → Reducer')}<br>${tr('编码器 → 控制器','Encoder → Controller')}</div>
      <button class="btn" data-route-drive>${tr('对比技术方案','Compare drives')} ↗</button>
      <button class="btn" data-refs>${tr('资料来源','Sources')} ↗</button>`;
    related.querySelector('[data-route-drive]').onclick=openComparison;
    related.querySelector('[data-refs]').onclick=()=>openAbout(true);
    const body=ins.querySelector('.ins-body');
    const summary=body.querySelector('p');
    if(summary)summary.after(related);else body.prepend(related);
  }
  ins.scrollTop=0;
  localize(ins);
  $('#ins-close').addEventListener('click', () => { select(null); closeInspector(); });
  ins.querySelectorAll('[data-joint]').forEach((b) => b.addEventListener('click', () => select({ kind: 'joint', id: b.dataset.joint })));
  ins.querySelectorAll('[data-path]').forEach((b) => b.addEventListener('click', () => select({ kind: 'path', id: b.dataset.path })));
  ins.querySelectorAll('[data-link]').forEach((b) => b.addEventListener('click', () => select({ kind: 'link', id: b.dataset.link })));
  if (sel.kind === 'joint') {
    const J = jointByName[sel.id];
    $('#ins-q').addEventListener('input', (e) => { if(lab.active) closeLab(); anim.tween = anim.loop = anim.sweep = null; setQ(J, +e.target.value); ground(); syncSliders(); });
    $('#ins-sweep').addEventListener('click', () => { if(lab.active) closeLab(); anim.tween = anim.loop = null; anim.sweep = { J, t0: performance.now(), q0: J.q }; });
    $('#ins-zero').addEventListener('click', () => { if(lab.active) closeLab(); const t = {}; RJ.forEach((j) => { t[j.name] = j === J ? 0 : j.q; }); poseTo(t, 500); });
  }
  if(sel.kind==='module')enhanceSheet(sel);
  if(sel.id==='left_knee_joint' && (sel.kind==='module'||sel.kind==='joint')){
    const study=document.createElement('button');
    study.className='btn study-link';
    study.id='knee-study-link';
    study.textContent=tr('产品研究 · 低位起身与膝关节选型 →','Study · Rising and knee selection →');
    study.onclick=()=>openKneeStudy('profile');
    ins.querySelector('#sheet-overview,.ins-body').prepend(study);
  }
  installDensityControl();
  refreshMaterials();
}

/* ---------------- legend ---------------- */
function renderLegend() {
  const lg = $('#legend'); let h = '';
  const L = state.layers[state.mode] || {};
  const tog = (k, label) => `<label><input type="checkbox" data-layer="${k}" ${L[k] ? 'checked' : ''}>${label}</label>`;
  const wire = (t, dashed) => `<span><i style="background:${INFO.wireTypes[t].colour};height:3px;width:16px;border-radius:2px"></i>${INFO.wireTypes[t].title}</span>`;
  if (state.mode === 'real') h = `<div class="lg-title">Real</div><div class="sw"><span><i style="background:#26292e;border:1px solid #444"></i>Black covers</span><span><i style="background:#878d94"></i>Aluminium structure</span></div>`;
  else if (state.mode === 'solid') h = `<div class="lg-title">3D · assemblies</div><div class="sw">${Object.values(ASM).map((a) => `<span><i style="background:#${a.c.toString(16).padStart(6, '0')}"></i>${a.label}</span>`).join('')}</div>`;
  else if (state.mode === 'skeleton') h = `<div class="lg-title">Skeleton · kinematics</div><div class="sw"><span><i style="background:var(--x)"></i>X roll</span><span><i style="background:var(--y)"></i>Y pitch</span><span><i style="background:var(--z)"></i>Z yaw</span><span><i style="background:#3fc98a"></i>Sensor frame</span></div>
    <div class="layers">${tog('shell', 'Shell')}${tog('joints', 'Joints')}${tog('rods', 'Links')}${tog('sensors', 'Sensors')}</div>`;
  else h = `<div class="lg-title">Blueprint · internals</div><div class="sw">${wire('power')}${wire('bus')}${wire('eth')}${wire('data')}<span><i style="background:#1d6b48;border:1px solid #8ff0c0"></i>Circuit board</span><span><i style="background:#e8a15a"></i>Motor windings</span></div>
    <div class="src" style="margin-top:6px">Solid line: documented connection. Dashed: inferred. All routes and layouts are illustrative.</div>
    <div class="layers">${tog('outline', 'Outline')}${tog('modules', 'Actuators')}${tog('boards', 'Circuits')}${tog('power', 'Power')}${tog('bus', 'Motor bus')}${tog('data', 'Network + sensors')}${tog('linkage', 'Ankle linkage')}${tog('dims', 'Dimensions')}${tog('skeleton', 'Skeleton')}</div>`;
  const explodeRow = `<div class="explode"><label for="explode">Explode</label><input type="range" id="explode" min="0" max="1" step="0.01" value="${explode}"><output>${Math.round(explode * 100)}%</output></div>`;
  const dock=$('#separate');
  dock.innerHTML=explodeRow;
  const scale=document.createElement('div');
  scale.className='scale';
  scale.setAttribute('aria-hidden','true');
  scale.innerHTML=[0,25,50,75,100].map(n=>`<span>${n}</span>`).join('');
  dock.querySelector('.explode').append(scale);
  dock.style.setProperty('--progress',explode*100+'%');
  localize(dock);
  h += '<div class="lg-credit">Original viewer by Muhammad Haseeb</div>';
  lg.innerHTML = h;
  localize(lg);
  const ex = $('#explode', dock);
  ex.disabled=motionPath.active;
  ex.addEventListener('input', () => { setExplode(+ex.value,true); dock.style.setProperty('--progress',ex.value*100+'%'); ex.nextElementSibling.textContent = Math.round(ex.value * 100) + '%'; });
  lg.querySelectorAll('[data-layer]').forEach((c) => c.addEventListener('change', () => { L[c.dataset.layer] = c.checked; refreshMaterials(); }));
}

/* ---------------- labels + picking ---------------- */
const jointLabels = [];
function buildLabels() {
  RJ.forEach((J) => {
    const el = document.createElement('div'); el.className = 'lbl'; el.hidden = true;
    el.textContent = jointLabel(J);
    $('#labels').appendChild(el); jointLabels.push({ el, J });
  });
}
const _p = new T.Vector3();
function place(el, wpos, w, h) {
  _p.copy(wpos).project(camera);
  const off = _p.z > 1 || _p.z < -1;
  el.style.visibility = off ? 'hidden' : 'visible';
  if (!off) el.style.transform = `translate(${((_p.x + 1) / 2) * w}px, ${((1 - _p.y) / 2) * h}px) translate(-50%, -150%)`;
}
function updateLabels() {
  const w = canvas.clientWidth, h = canvas.clientHeight;
  jointLabels.forEach(({ el, J }) => {
    el.hidden = !state.labels; if (el.hidden) return;
    place(el, J.frame.getWorldPosition(_v), w, h);
  });
  dimLabels.forEach((d) => {
    if (d.el.hidden) return;
    _v.copy(d.p); d.obj.localToWorld(_v); _p.copy(_v).project(camera);
    d.el.style.transform = `translate(${((_p.x + 1) / 2) * w}px, ${((1 - _p.y) / 2) * h}px) translate(-50%, -50%)`;
  });
}
const ray = new T.Raycaster(); ray.layers.enableAll();
const ndc = new T.Vector2();
const shown = (o) => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };
function pickAt(cx, cy) {
  const r = canvas.getBoundingClientRect();
  ndc.set(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  ray.params.Line.threshold = 0.006;
  const over = ray.intersectObjects(O.pick.filter(shown), false);
  if (over.length) return over[0].object.userData;
  const hits = ray.intersectObjects([...allMeshes,O.lidar,O.windowCover].filter(shown), false);
  return hits.length ? hits[0].object.userData : null;
}
function labelFor(ud) {
  if (!ud) return '';
  if (ud.kind === 'joint') { const J = jointByName[ud.id]; return (J.side ? J.side + ' ' : '') + INFO.joints[J.key].title; }
  if (ud.kind === 'link') { const k = ud.id.replace(/^(left|right)_/, ''); return (sideOf(ud.id) ? sideOf(ud.id) + ' ' : '') + ((INFO.links[k] || {}).title || ud.id); }
  if (ud.kind === 'sensor') return INFO.sensors[ud.id].title;
  if (ud.kind === 'board') return INFO.boards[ud.id].title;
  if (ud.kind === 'module') { const J = jointByName[ud.id]; return ud.ankle ? `${J.side} ankle drive motor` : `${J.side ? J.side + ' ' : ''}${INFO.joints[J.key].title} actuator`; }
  if (ud.kind === 'path') return O.pathById[ud.id].title;
  return '';
}
