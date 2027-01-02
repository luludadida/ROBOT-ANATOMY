/* [INPUT]: interaction.js 的关节投影和控件进度、icons.js 的线性图标、cinema.js 的拆解播放、工作台、场景、部件目录与教学实验
[OUTPUT]: 取景框同步、界面事件、部件导览、拆解动效和逐帧渲染
[POS]: 浏览器启动入口
[PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md */
/* ---------------- UI wiring ---------------- */
function bindUI() {
  bindInteraction();
  bindCinema();
  bindDesk(); localizeShell();
  $('#home').onclick = $('#guide').onclick = ()=>{
    if (lab.active) closeLab();
    if (!$('#pose').hidden) togglePose();
    closeCatalog();
    revealDetails();
    document.body.classList.remove('brief');
    state.introClosed=false;
    select(null);
  };
  $('#language').onclick=switchLanguage;
  $('#t-lab').onclick=()=>lab.active?closeLab():openLab(lab.action);
  document.querySelectorAll('#modes button').forEach((b) => b.addEventListener('click', () => setMode(b.dataset.mode)));
  document.querySelectorAll('#views [data-view]').forEach((b) => b.addEventListener('click', () => goView(b.dataset.view)));
  $('#v-ortho').addEventListener('click', () => setOrtho(!state.ortho, false));
  const toggle = (btn, fn) => btn.addEventListener('click', fn);
  toggle($('#t-pose'), togglePose);
  toggle($('#t-labels'), toggleLabels);
  toggle($('#t-spin'), toggleSpin);
  toggle($('#t-full'), fullscreen);
  toggle($('#t-about'), () => openAbout(true));
  $('#about').addEventListener('click', (e) => { if (e.target.id === 'about') openAbout(false); });

  $('#t-drive').onclick=()=>showBench('drive');
  let pendingPick, down = null; const tip = $('#tip');
  canvas.addEventListener('pointerdown', (e) => { down = [e.clientX, e.clientY]; });
  canvas.addEventListener('pointerup', (e) => {
    if (cinema || bench.open || !down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 5) return;
    const ud = pickAt(e.clientX, e.clientY);
    const pick=()=>{
      if (ud) { anim.loop = anim.loop === 'walk' ? anim.loop : null; select({ kind: ud.kind, id: ud.id }); }
      else if (state.sel) select(null);
    };
    if(e.pointerType!=='mouse')return pick();
    clearTimeout(pendingPick);
    pendingPick=setTimeout(pick,230);
  });
  canvas.addEventListener('dblclick',()=>{
    clearTimeout(pendingPick);
    if(!bench.open&&!cinema)toggleFocusMode();
  });
  let hoverQ = 0;
  canvas.addEventListener('pointermove', (e) => {
    if (bench.open || e.buttons || e.pointerType === 'touch') { tip.hidden = true; return; }
    if (++hoverQ % 2) return;
    const ud = pickAt(e.clientX, e.clientY);
    canvas.style.cursor = ud ? 'pointer' : 'grab';
    tip.hidden = !ud; if (!ud) return;
    tip.textContent = translate(labelFor(ud));
    const r = $('#app').getBoundingClientRect();
    tip.style.left = Math.min(e.clientX - r.left + 14, r.width - tip.offsetWidth - 8) + 'px';
    tip.style.top = (e.clientY - r.top + 14) + 'px';
  });
  canvas.addEventListener('pointerleave', () => { tip.hidden = true; });
  window.addEventListener('keydown', (e) => {
    if(e.target.matches('textarea, .review-targets input'))return;
    if (deskShortcut(e)) return;
    if (e.target.matches('input') && !/^[1-4]$/.test(e.key)) return;
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const k = e.key.toLowerCase();
    if (/^[1-4]$/.test(k)) setMode(['real', 'solid', 'skeleton', 'blueprint'][+k - 1]);
    else if (k === 'p') togglePose(); else if (k === 'l') toggleLabels(); else if (k === 't') toggleSpin();
    else if (k === 'f') fullscreen(); else if (k === 'o') setOrtho(!state.ortho, false);
    else if (k === 'r') goView('persp');
    else if (k === 'escape') { if (!$('#about').hidden) openAbout(false); else if(lab.active) closeLab(); else { select(null); closeInspector(); } }
    else return;
    e.preventDefault();
  });
  window.addEventListener('resize', resize);
  if (window.ResizeObserver) {
    const observer=new ResizeObserver(resize);
    observer.observe(canvas);
    observer.observe($('#safe-frame'));
  }
}
function togglePose() {
  if(document.body.classList.contains('focused'))setFocusMode(false);
  needsFrame=true;
  if (lab.active) closeLab();
  if ($('#pose').hidden && compact()) {select(null); closeInspector();}
  const p = $('#pose'); p.hidden = !p.hidden;
  document.body.classList.toggle('has-pose', !p.hidden);
  $('#t-pose').setAttribute('aria-pressed', String(!p.hidden));
}
function toggleLabels() { needsFrame = true; state.labels = !state.labels; $('#t-labels').setAttribute('aria-pressed', String(state.labels)); }
function toggleSpin() { controls.autoRotate = !controls.autoRotate; $('#t-spin').setAttribute('aria-pressed', String(controls.autoRotate)); }
function fullscreen() {
  const d = document;
  try {
    if (d.fullscreenElement) d.exitFullscreen && d.exitFullscreen().catch(() => {});
    else { const r = d.documentElement.requestFullscreen && d.documentElement.requestFullscreen(); r && r.catch && r.catch(() => {}); }
  } catch (_) { /* not available in this view */ }
}
function openAbout(on) {
  const a = $('#about');
  if (on) {
    pauseLab();
    $('#aboutBody').innerHTML = `<div class="ins-head"><h2 id="about-h">ROBOT ANATOMY</h2><button class="close" id="about-close" aria-label="${tr('关闭','Close')}">${lineIcon('close')}</button></div>
    <p>${tr('独立双语教学项目，基于宇树 G1 的 29 自由度模型。以骨盆为原点，X 向前、Y 向左、Z 向上。','An independent bilingual explorer for the 29-DOF Unitree G1. Coordinates start at the pelvis. X points forward, Y left and Z up.')} <code>g1_29dof_mode_15</code></p>
    <h3>${tr('如何读图','Reading the model')}</h3>
    <p>${tr('外形、关节轴线、限位和连杆质量来自 URDF，电机型号来自 motor_info.md。电路和执行器结构参考公开拆机资料，内部位置、尺寸和线束走向为示意。动作实验使用预设运动学轨迹，不包含实测数据或动力学求解。','Meshes, axes, limits and link masses come from URDF and motor families from motor_info.md. Electronics and actuators draw on teardown reports. Placement, dimensions and wiring are illustrative. Motion Lab uses authored kinematics without measurements or dynamics.')}</p>
    <p>${tr('快捷键　1–4 切换模式，P 姿态，L 标注，T 旋转，O 正交，R 复位，F 全屏，Esc 关闭。','Keys · 1–4 views, P pose, L labels, T spin, O ortho, R reset, F fullscreen, Esc close.')}</p>
    <h3>${tr('开源署名','Credits')}</h3>
    <p>${tr('改编自','Adapted from')} <a target="_blank" rel="noopener" href="https://github.com/haseeb-engr/unitree-g1-anatomy-explorer">Unitree G1 Anatomy Explorer</a> · Muhammad Haseeb, Fraunhofer IOSB-INA (MIT). Three.js r147 (MIT). Unitree Robotics (BSD-3-Clause).</p>
    <h3>${tr('资料来源','Sources')}</h3>
    <ul>${INFO.sources.map(([t,u])=>`<li><a href="${u}" target="_blank" rel="noopener">${esc(t)}</a></li>`).join('')}</ul>
    <details><summary>${tr('模型授权','Model license')} · BSD-3-Clause</summary><pre>${esc(INFO.license)}</pre></details>`;
    $('#about-close').onclick=()=>openAbout(false);
  }
  a.hidden = !on;
  if (on) $('#about-close').focus();
}

/* ---------------- boot ---------------- */
const ZERO = {}; let totalMass = 0;
function render() {
  renderer.clear();
  camera.layers.set(0);
  renderer.render(scene, camera);
  renderer.shadowMap.needsUpdate = false;
  const bg = scene.background; scene.background = null;
  renderer.clearDepth(); camera.layers.set(OVER);
  renderer.render(scene, camera);
  scene.background = bg;
}
let needsFrame = true;
controls.addEventListener('change', () => { needsFrame = true; });
canvas.addEventListener('webglcontextrestored', () => { needsFrame = true; });
function frame(now) {
  requestAnimationFrame(frame);
  if($('#chain').open)return;
  if(comparison.open){paintComparison(now);return;}
  stepCinema(now);
  if(bench.open){paintBench(now);syncBenchRanges();return;}
  if(lab.active) stepLab(now); else stepAnim(now);
  stepExplosion(now);
  stepCam(now);
  if(bench.open)return;
  if (controls.autoRotate) renderer.shadowMap.needsUpdate = true;
  controls.update();
  if(!needsFrame && !O.dirty) return;
  needsFrame=false;
  updateDynamic();
  render();
  updateLabels(); placePins(); drawTour(); locatePart(); drawJointPreview();
}

async function boot() {
  try {
    const buf = await decodeBlob();
    $('#loadmsg').textContent = translate('Building the robot…');
    await new Promise((r) => setTimeout(r, 0));
    const geoms = buildGeometries(buf);
    buildRobot(geoms);
    // zero-pose reference numbers in the pelvis frame
    robot.updateMatrixWorld(true);
    const inv = new T.Matrix4().copy(linkObj.pelvis.matrixWorld).invert();
    D.joints.forEach((J) => { const p = J.frame.getWorldPosition(new T.Vector3()).applyMatrix4(inv); ZERO[J.name] = [p.x, p.y, p.z]; ZERO[J.child] = ZERO[J.name]; });
    const box = new T.Box3();
    allMeshes.forEach((m) => { const b = m.geometry.boundingBox.clone().applyMatrix4(new T.Matrix4().multiplyMatrices(inv, m.matrixWorld)); box.union(b); });
    ZERO.sole = box.min.z; ZERO.top = box.max.z; ZERO.height = (box.max.z - box.min.z) * 1000;
    totalMass = D.links.reduce((s, L) => s + (L.mass || 0), 0);
    initGround(); buildOverlay(); buildDims(ZERO); localize($("#labels")); buildLabels(); buildTour(); buildPosePanel(); bindUI();
    resize();
    RJ.forEach((J) => setQ(J, sym(STAND)[J.name] || 0));
    ground(); syncSliders(); initBench();
    document.querySelectorAll('#presets .btn')[1].classList.add('primary');
    if (compact()) { state.introClosed = true; closeInspector(); }
    { const F = fit(); controls.target.set(0, F.ty, 0); persp.position.set(VIEWS.persp[0] * F.k, F.ty + (VIEWS.persp[1] - 0.68) * F.k, VIEWS.persp[2] * F.k); controls.update(); }
    const HASH = { real: 'real', '3d': 'solid', skeleton: 'skeleton', blueprint: 'blueprint' };
    const fromHash = () => HASH[location.hash.slice(1).toLowerCase()];
    await setMode(fromHash() || 'real');
    window.addEventListener('hashchange', () => { stopCinema(false); const m = fromHash(); if (m) setMode(m); });
    window.__g1 = { RJ, state, select, setMode, setExplode, runPreset, goView, controls, cam: () => camera }; // test hook
    $('#loading').hidden = true;
    requestAnimationFrame(frame);
  } catch (err) {
    console.error(err);
    $('#loadmsg').textContent = translate(err.message || String(err));
  }
}
boot();
