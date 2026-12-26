/* [INPUT]: 执行器角度标尺、关节树和限位
[OUTPUT]: 姿态插值、步态函数与滑杆同步
[POS]: 运动学层
[PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md */
/* ---------------- poses and animation ---------------- */
const MIRROR = new Set(['hip_roll', 'hip_yaw', 'shoulder_roll', 'shoulder_yaw', 'ankle_roll', 'wrist_roll', 'wrist_yaw']);
function sym(spec) { // {key: leftValue} -> {jointName: value}
  const out = {};
  Object.entries(spec).forEach(([k, v]) => {
    if (k.startsWith('waist') || k.includes('_joint')) { out[k.includes('_joint') ? k : k + '_joint'] = v; return; }
    out[`left_${k}_joint`] = v; out[`right_${k}_joint`] = MIRROR.has(k) ? -v : v;
  });
  return out;
}
const STAND = { hip_pitch: -0.12, knee: 0.3, ankle_pitch: -0.18, shoulder_pitch: 0.12, shoulder_roll: 0.16, elbow: 0.85 };
const PRESETS = [
  ['Zero pose', 'URDF zero: every joint at 0', () => ({})],
  ['Stand', 'Relaxed standing pose', () => sym(STAND)],
  ['Wave', 'Right arm raised, elbow waving', () => Object.assign(sym(STAND), { right_shoulder_roll_joint: -1.35, right_shoulder_yaw_joint: -1.35, right_elbow_joint: -0.1, right_shoulder_pitch_joint: -0.15 }), 'wave'],
  ['Squat', 'Deep knee bend with arms forward', () => sym({ hip_pitch: -1.05, knee: 2.0, ankle_pitch: -0.85, shoulder_pitch: -0.85, elbow: 0.55, waist_pitch: 0.22, shoulder_roll: 0.1 })],
  ['Reach', 'Both arms reaching forward', () => sym({ ...STAND, shoulder_pitch: -1.45, elbow: 1.45, shoulder_roll: 0.08 })],
  ['Walk cycle', 'Looping kinematic demo, not Unitree’s gait controller', null, 'walk']
];
const anim = { tween: null, loop: null, sweep: null };
function poseTo(target, dur = 700) {
  anim.loop = null; anim.sweep = null;
  const from = RJ.map((J) => J.q), to = RJ.map((J) => clamp(target[J.name] ?? 0, J.lower, J.upper));
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) dur = 1;
  anim.tween = { t0: performance.now(), dur, from, to };
}
const STEP_HZ = 0.85;
function walkAt(t) {
  const ph = t * 2 * Math.PI * STEP_HZ, s = Math.sin(ph);
  const q = {};
  [['left', 0], ['right', Math.PI]].forEach(([side, off]) => {
    const sp = Math.sin(ph + off);
    const hip = -0.22 - 0.34 * sp;
    const knee = 0.32 + 0.55 * Math.max(0, Math.sin(ph + off + 0.9));
    q[`${side}_hip_pitch_joint`] = hip; q[`${side}_knee_joint`] = knee;
    q[`${side}_ankle_pitch_joint`] = clamp(-(hip + knee) * 0.85, -0.87, 0.52);
    q[`${side}_shoulder_pitch_joint`] = 0.1 + 0.32 * sp;
    q[`${side}_elbow_joint`] = 0.8 - 0.15 * sp;
    q[`${side}_shoulder_roll_joint`] = side === 'left' ? 0.14 : -0.14;
  });
  q.waist_yaw_joint = 0.07 * s;
  return q;
}
function stepAnim(now) {
  let changed = false;
  if (anim.tween) {
    const a = anim.tween, k = clamp((now - a.t0) / a.dur, 0, 1), e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
    RJ.forEach((J, i) => setQ(J, a.from[i] + (a.to[i] - a.from[i]) * e));
    changed = true;
    if (k >= 1) { anim.tween = null; if (a.then) a.then(); }
  } else if (anim.loop === 'walk') {
    const q = walkAt((now - anim.t0) / 1000);
    RJ.forEach((J) => { if (J.name in q) setQ(J, q[J.name]); });
    changed = true;
  } else if (anim.loop === 'wave') {
    const t = (now - anim.t0) / 1000;
    setQ(jointByName.right_elbow_joint, -0.35 + 0.35 * Math.sin(t * 7));
    setQ(jointByName.right_wrist_roll_joint, 0.3 * Math.sin(t * 7));
    changed = true;
    if (t > 3.2) anim.loop = null;
  } else if (anim.sweep) {
    // q0 -> upper limit -> lower limit -> q0 at a steady speed
    const s = anim.sweep, J = s.J, legs = [[s.q0, J.upper], [J.upper, J.lower], [J.lower, s.q0]];
    let t = (now - s.t0) / 1000, done = true;
    for (const [a, b] of legs) {
      const dur = Math.max(0.3, Math.abs(b - a) / 1.8);
      if (t < dur) { const k = t / dur, e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; setQ(J, a + (b - a) * e); done = false; break; }
      t -= dur;
    }
    if (done) { setQ(J, s.q0); anim.sweep = null; }
    changed = true;
  }
  if (changed) { ground(); syncSliders(); }
}
function runPreset(i) {
  if(lab.active) closeLab();
  const [, , fn, loop] = PRESETS[i];
  if (loop === 'walk') { anim.tween = null; anim.sweep = null; anim.loop = 'walk'; anim.t0 = performance.now(); }
  else { poseTo(fn()); if (loop === 'wave') anim.tween.then = () => { anim.loop = 'wave'; anim.t0 = performance.now(); }; }
  document.querySelectorAll('#presets .btn').forEach((b, k) => b.classList.toggle('primary', k === i));
}

/* ---------------- pose panel ---------------- */
const sliders = {};
function buildPosePanel() {
  const pre = $('#presets');
  PRESETS.forEach(([name, title], i) => {
    const b = document.createElement('button'); b.className = 'btn'; b.textContent = name; b.title = title;
    b.addEventListener('click', () => runPreset(i)); pre.appendChild(b);
  });
  const groups = [['Left leg', /^left_(hip|knee|ankle)/], ['Right leg', /^right_(hip|knee|ankle)/], ['Waist', /^waist/], ['Left arm', /^left_(shoulder|elbow|wrist)/], ['Right arm', /^right_(shoulder|elbow|wrist)/]];
  const host = $('#jointGroups');
  groups.forEach(([gname, re], gi) => {
    const det = document.createElement('details'); det.className = 'grp'; if (gi === 0) det.open = true;
    det.innerHTML = `<summary>${gname}</summary>`;
    RJ.filter((J) => re.test(J.name)).forEach((J) => {
      const row = document.createElement('div'); row.className = 'jrow';
      const id = 'q-' + J.name;
      row.innerHTML = `<button type="button" title="Show details">${esc(INFO.joints[J.key].title)}</button>
        <input type="range" id="${id}" min="${J.lower}" max="${J.upper}" step="0.005" value="0" aria-label="${esc(J.side + ' ' + INFO.joints[J.key].title)} angle">
        <output for="${id}">0°</output>`;
      const [btn, inp, out] = row.children;
      btn.addEventListener('click', () => select({ kind: 'joint', id: J.name }));
      inp.addEventListener('input', () => { anim.tween = anim.loop = anim.sweep = null; setQ(J, +inp.value); ground(); syncSliders(); });
      sliders[J.name] = { inp, out };
      det.appendChild(row);
    });
    host.appendChild(det);
  });
  localize($("#pose"));
}
function syncSliders() {
  if(state.sel?.kind==='module')syncAngleScale(jointByName[state.sel.id]);
  RJ.forEach((J) => {
    const s = sliders[J.name]; if (!s) return;
    if (document.activeElement !== s.inp) s.inp.value = J.q;
    s.out.textContent = Math.round(J.q * DEG) + '°';
  });
  const ins = $('#ins-q');
  if (ins && state.sel && state.sel.kind === 'joint') {
    const J = jointByName[state.sel.id];
    if (document.activeElement !== ins) ins.value = J.q;
    $('#ins-qv').textContent = (J.q * DEG).toFixed(1) + '°';
  }
}
