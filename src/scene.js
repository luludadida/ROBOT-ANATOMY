/* [INPUT]: Three.js、棚拍展示层、模型与双语资料
[OUTPUT]: 取景框投影、光学窗外观、三维场景、关节树、分组取景与分层拆解、足底投影同步和轨道镜头
[POS]: 场景与装配层
[PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md */
const T = THREE, D = window.G1_DATA;
const $ = (s, r = document) => r.querySelector(s);
const DEG = 180 / Math.PI;
const lin = (hex) => new T.Color(hex).convertSRGBToLinear();
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const mm = (m) => (m * 1000).toFixed(1);
const TAG = { urdf: ['Documented · URDF', '#5cb85f'], motor: ['Documented · motor_info.md', '#4f97f0'], teardown: ['Teardown-based', '#d88a35'], docs: ['Documented · Unitree/partner docs', '#5cb85f'], illus: ['Illustrative', '#d96cc4'] };
const tag = (k) => `<span class="tag" style="--c:${TAG[k][1]}">${TAG[k][0]}</span>`;
const OVER = 1; // render layer for diagram overlays (drawn on top of the shell)

const COL = { x: 0xe5574f, y: 0x5cb85f, z: 0x4f97f0, accent: 0xf0a63a, bp: 0x0f3e70, bpLine: 0xd6e9ff,
  power: 0xff6b5a, bus: 0xffd060, eth: 0xe98cff, usb: 0x5fe0ff, pcb: 0x8ff0c0, pcbFill: 0x1d6b48, copper: 0xe8a15a, sensor: 0x3fc98a };
const ASM = {
  leg: { c: 0x4f86c6, label: 'Legs' }, arm: { c: 0x4ea887, label: 'Arms' }, waist: { c: 0xd88a35, label: 'Waist' },
  pelvis: { c: 0xb5679a, label: 'Pelvis' }, torso: { c: 0xaab4bf, label: 'Torso' }, head: { c: 0x7b80d6, label: 'Head' }
};
const MOTOR_SIZE = { '7519': [0.048, 0.046], '6010': [0.040, 0.036], '5019': [0.034, 0.036], '5010': [0.028, 0.030] };

/* ---------------- decode packed meshes ---------------- */
async function decodeBlob() {
  if (!('DecompressionStream' in window)) throw new Error('This browser cannot unpack the model. Open the file in a current version of Chrome, Edge, Firefox or Safari.');
  const bin = atob(D.blob);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
  return new Response(stream).arrayBuffer();
}
function buildGeometries(buf) {
  const S = D.sections;
  return D.meshes.map((m) => {
    const q = new Uint16Array(buf, S.pos + m.p, m.v * 3);
    const pos = new Float32Array(m.v * 3);
    for (let i = 0; i < pos.length; i++) { const k = i % 3; pos[i] = m.lo[k] + (q[i] / 65535) * m.rng[k]; }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(pos, 3));
    g.setAttribute('normal', new T.BufferAttribute(new Int8Array(buf, S.nrm + m.n, m.v * 3), 3, true));
    g.setIndex(new T.BufferAttribute(m.big ? new Uint32Array(buf, S.idx + m.x, m.i) : new Uint16Array(buf, S.idx + m.x, m.i), 1));
    g.computeBoundingBox(); g.computeBoundingSphere();
    return g;
  });
}

/* ---------------- renderer, scene, cameras ---------------- */
const canvas = $('#stage');
const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.outputEncoding = T.sRGBEncoding;
renderer.toneMapping = T.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFSoftShadowMap;
renderer.shadowMap.autoUpdate = false;
renderer.autoClear = false;

const scene = new T.Scene();
const envTex = studioLightMap();

const baseFov = 32;
const persp = new T.PerspectiveCamera(baseFov, 1, 0.01, 60);
const ortho = new T.OrthographicCamera(-1, 1, 1, -1, -20, 60);
[persp, ortho].forEach((c) => c.layers.enable(OVER));
let camera = persp;
persp.position.set(2.0, 1.05, 1.6);
const controls = new T.OrbitControls(persp, canvas);
controls.enableDamping = true; controls.dampingFactor = 0.08;
controls.target.set(0, 0.68, 0);
controls.minDistance = 0.25; controls.maxDistance = 8;
controls.autoRotateSpeed = 1.4;

const hemi = new T.HemisphereLight(0xeaf0fa, 0x262d35, 0.55);
const key = new T.DirectionalLight(0xfff7ec, 1.85);
key.position.set(3.6, 5.4, -2.3); key.castShadow = true;
key.shadow.mapSize.set(1024, 1024);
Object.assign(key.shadow.camera, { left: -1, right: 1, top: 1.6, bottom: -0.8, near: 0.5, far: 10 });
key.shadow.bias = -0.00035; key.shadow.normalBias = 0.006;
const rim = new T.DirectionalLight(0xc8deff, 1.95); rim.position.set(-4, 2.6, 2);
const fill = new T.DirectionalLight(0xe6efff, 0.43); fill.position.set(1, 1, 3);
[hemi, key, rim, fill].forEach((l) => { l.layers.enable(OVER); scene.add(l); });

// backgrounds
function gradientTex(top, bottom) {
  const c = document.createElement('canvas'); c.width = 4; c.height = 256;
  const x = c.getContext('2d'); const g = x.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, top); g.addColorStop(1, bottom); x.fillStyle = g; x.fillRect(0, 0, 4, 256);
  const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; return t;
}
const BG = {
  real: null, // CSS keeps the white backdrop independent of model exposure.
  solid: gradientTex('#f3f5f7', '#d5dce3'),
  skeleton: gradientTex('#121c27', '#070b10'),
  blueprint: new T.Color(COL.bp)
};

// floor pieces
const shadowFloor = new T.Mesh(new T.PlaneGeometry(8, 8), new T.ShadowMaterial({ opacity: 0.38 }));
shadowFloor.rotation.x = -Math.PI / 2; shadowFloor.receiveShadow = true; scene.add(shadowFloor);
const soleShadows=createSoleShadows(shadowFloor);
function grid(size, div, c1, c2, op) {
  const g = new T.GridHelper(size, div, c1, c2);
  g.material.transparent = true; g.material.opacity = op; g.material.toneMapped = false; g.material.depthWrite = false;
  return g;
}
const solidGrid = grid(4, 40, 0x93a1ae, 0xb8c2cc, 0.6); scene.add(solidGrid);
const skelGrid = grid(4, 40, 0x2c4157, 0x1a2836, 0.9); scene.add(skelGrid);
const bpGrids = new T.Group(); scene.add(bpGrids);
{
  const c = lin(COL.bpLine);
  const floor = grid(3, 60, c, c, 0.13); bpGrids.add(floor);
  const back = grid(3, 60, c, c, 0.13); back.rotation.z = Math.PI / 2; back.position.set(-0.7, 1.5, 0); bpGrids.add(back);
  const side = grid(3, 60, c, c, 0.13); side.rotation.x = Math.PI / 2; side.position.set(0, 1.5, 0.7); bpGrids.add(side);
}

/* ---------------- materials ---------------- */
const MAT = {
  real: {
    dark: new T.MeshStandardMaterial({ color: lin(0x343c47), metalness: 0.72, roughness: 0.31, envMapIntensity: 0.72 }),
    white: new T.MeshPhysicalMaterial({ color: lin(0xbfc5cb), metalness: 0.38, roughness: 0.38, clearcoat: 0.24, clearcoatRoughness: 0.24, envMapIntensity: 0.58 }),
    visor: new T.MeshPhysicalMaterial({ color: lin(0x121a25), metalness: 0.33, roughness: 0.22, clearcoat: 0.84, clearcoatRoughness: 0.10, envMapIntensity: 0.58 }),
    sole: new T.MeshStandardMaterial({ color: lin(0x252d36), metalness: 0.04, roughness: 0.74, envMapIntensity: 0.44 })
  },
  realSel: new T.MeshStandardMaterial({ color: lin(0x1668c5), metalness: 0.38, roughness: 0.3, emissive: lin(0x071f42), envMapIntensity: 0.58 }),
  solid: {},
  solidSel: new T.MeshStandardMaterial({ color: lin(0xf0a63a), roughness: 0.55, metalness: 0.05, emissive: lin(0x2a1800) }),
  ghost: new T.MeshStandardMaterial({ color: lin(0x9cc0e4), transparent: true, opacity: 0.09, depthWrite: false, roughness: 0.5 }),
  ghostSel: new T.MeshStandardMaterial({ color: lin(0xf0a63a), transparent: true, opacity: 0.42, depthWrite: false, roughness: 0.5 }),
  bpFill: new T.MeshBasicMaterial({ color: lin(COL.bp), polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1, toneMapped: false }),
  bpFillSel: new T.MeshBasicMaterial({ color: lin(0x23558a), polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1, toneMapped: false }),
  bpEdge: new T.LineBasicMaterial({ color: lin(COL.bpLine), transparent: true, opacity: 0.92, toneMapped: false }),
  skEdge: new T.LineBasicMaterial({ color: lin(0x9cc0e4), transparent: true, opacity: 0.16, depthWrite: false, toneMapped: false }),
  edgeSel: new T.LineBasicMaterial({ color: lin(0xffc56b), toneMapped: false })
};
for (const k in ASM) MAT.solid[k] = new T.MeshStandardMaterial({ color: lin(ASM[k].c), roughness: 0.62, metalness: 0.05, envMapIntensity: 0.6 });

function shellMaterial(link, finish) {
  if (link === 'head_link') return MAT.real.visor;
  if (link.endsWith('_ankle_roll_link')) return MAT.real.sole;
  return MAT.real[finish] || MAT.real.white;
}

/* ---------------- robot hierarchy ---------------- */
const world = new T.Group(); scene.add(world);
const robot = new T.Group(); robot.rotation.x = -Math.PI / 2; world.add(robot); // URDF z-up -> three y-up
const linkObj = {}, linkData = {}, meshesByLink = {}, allMeshes = [];
const jointByName = {}, jointByChild = {}, childJoints = {};
const RJ = []; // revolute joints in URDF order (ids 0..28)

function assemblyOf(n) {
  if (/^(left|right)_(hip|knee|ankle)/.test(n)) return 'leg';
  if (/^(left|right)_(shoulder|elbow|wrist)|rubber_hand/.test(n)) return 'arm';
  if (/^waist/.test(n)) return 'waist';
  if (n === 'pelvis') return 'pelvis';
  if (n === 'head_link') return 'head';
  return 'torso';
}
const sideOf = (n) => (n.startsWith('left_') ? 'Left' : n.startsWith('right_') ? 'Right' : '');
const shortKey = (n) => n.replace(/^(left|right)_/, '').replace(/_joint$/, '');

function buildRobot(geoms) {
  D.links.forEach((L) => {
    const g = new T.Group(); g.name = L.name; linkObj[L.name] = g; linkData[L.name] = L; meshesByLink[L.name] = [];
    L.visuals.forEach((v) => {
      const mesh = new T.Mesh(geoms[v.mesh], shellMaterial(L.name, v.mat));
      mesh.position.fromArray(v.xyz); mesh.rotation.set(v.rpy[0], v.rpy[1], v.rpy[2], 'ZYX');
      mesh.castShadow = true; mesh.receiveShadow = true;
      mesh.userData = { kind: 'link', id: L.name, mat: v.mat, asm: assemblyOf(L.name) };
      g.add(mesh); meshesByLink[L.name].push(mesh); allMeshes.push(mesh);
    });
  });
  D.joints.forEach((J) => {
    J.frame = new T.Group(); J.frame.position.fromArray(J.xyz);
    J.frame.quaternion.setFromEuler(new T.Euler(J.rpy[0], J.rpy[1], J.rpy[2], 'ZYX'));
    J.pivot = new T.Group(); J.frame.add(J.pivot); J.pivot.add(linkObj[J.child]);
    linkObj[J.parent].add(J.frame);
    J.axisV = new T.Vector3().fromArray(J.axis).normalize();
    J.q = 0;
    jointByName[J.name] = J; jointByChild[J.child] = J;
    (childJoints[J.parent] = childJoints[J.parent] || []).push(J);
    if (J.type === 'revolute') { J.id = RJ.length; RJ.push(J); J.key = shortKey(J.name); J.side = sideOf(J.name); }
  });
  robot.add(linkObj.pelvis);
}
let explode=0, spreadAmount=0, spreadTween=null;
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
const jointGaps=D.joints.map(joint=>{
  const key=shortKey(joint.name), rest=new T.Vector3().fromArray(joint.xyz);
  const offset=rest.clone().multiplyScalar(.5);
  if(rest.lengthSq()<1e-8)offset.set(0,0,.025);
  if(key==='head')offset.set(0,0,.08);
  if(key==='shoulder_pitch'||key==='hip_pitch')offset.y+=joint.name.startsWith('left') ? .078 : -.078;
  const layer=/wrist|ankle|hand/.test(key)?3:/elbow|knee/.test(key)?2:/shoulder|hip/.test(key)?1:0;
  return {joint,rest,offset,layer,delay:[0,.07,.15,.22][layer]};
});
function setExplode(k,animate=false){
  explode=clamp(k,0,1);
  if(animate && explode && (nearView||partOrbit)){
    if(nearView)leaveNear();
    restorePartOrbit();
  }
  spreadTween=null;
  if(animate&&!reducedMotion.matches&&spreadAmount!==explode){
    spreadTween={start:performance.now(),from:spreadAmount,duration:110+360*Math.abs(explode-spreadAmount)};
  }else applyExplosion(explode);
}
function stepExplosion(now){
  if(!spreadTween)return;
  const {start,from,duration}=spreadTween;
  const t=reducedMotion.matches?1:clamp((now-start)/duration,0,1);
  if(t===1)spreadTween=null;
  applyExplosion(explode+(from-explode)*(1-t)**3);
}
function applyExplosion(k,peel=null){
  spreadAmount=k;
  persp.fov=2*DEG*Math.atan(Math.tan(baseFov/(2*DEG))*framingScale());
  updateProjection(canvas.clientWidth,canvas.clientHeight);
  // A shared progress curve keeps every slider position reversible across the joint tree.
  for(const {joint,rest,offset,delay,layer} of jointGaps){
    const phase=peel!==null?clamp(peel-layer,0,1):.25*k+.75*T.MathUtils.smoothstep(k,delay,1);
    joint.frame.position.copy(rest).addScaledVector(offset,phase);
  }
  ground();
}
function setQ(J, q) { J.q = clamp(q, J.lower, J.upper); J.pivot.quaternion.setFromAxisAngle(J.axisV, J.q); }
function massBelow(link) { return (linkData[link].mass || 0) + (childJoints[link] || []).reduce((s, J) => s + massBelow(J.child), 0); }

/* ---------------- grounding ---------------- */
const solePts = [];
function initGround() {
  ['left_ankle_roll_link', 'right_ankle_roll_link'].forEach((n) => {
    const b = meshesByLink[n][0].geometry.boundingBox;
    soleShadows.addSole(linkObj[n],b);
    [[b.min.x, b.min.y], [b.min.x, b.max.y], [b.max.x, b.min.y], [b.max.x, b.max.y]].forEach(([x, y]) => solePts.push([n, new T.Vector3(x, y, b.min.z)]));
  });
}
const _v = new T.Vector3();
function ground() {
  world.position.y = 0; world.updateMatrixWorld(true);
  let lo = Infinity;
  solePts.forEach(([n, p]) => { _v.copy(p); linkObj[n].localToWorld(_v); lo = Math.min(lo, _v.y); });
  world.position.y = -lo; world.updateMatrixWorld(true); O.dirty = true;
  soleShadows.update();
  renderer.shadowMap.needsUpdate = true;
}

/* ---------------- overlay: joints, rods, sensors, motors, linkage, wiring, internals, dims ---------------- */
const O = { markers: [], hits: [], arcs: [], rods: [], sensors: [], dims: [], pick: [] };
const axisIdx = (a) => { const v = [Math.abs(a.x), Math.abs(a.y), Math.abs(a.z)]; return v.indexOf(Math.max(...v)); };
const AXIS_COL = [COL.x, COL.y, COL.z];
const markerMats = AXIS_COL.map((c) => new T.MeshStandardMaterial({ color: lin(c), roughness: 0.35, metalness: 0.1, emissive: lin(c), emissiveIntensity: 0.25 }));
const markerBp = new T.MeshBasicMaterial({ color: lin(COL.bpLine), toneMapped: false });
const markerSel = new T.MeshBasicMaterial({ color: lin(COL.accent), toneMapped: false });
const rodMat = new T.MeshStandardMaterial({ color: lin(0xc9d4df), roughness: 0.45, metalness: 0.4 });
const rodBp = new T.MeshBasicMaterial({ color: lin(0x8fb8e6), toneMapped: false });
const hitMat = new T.MeshBasicMaterial({ visible: false });
const onTop = (o, order = 5) => { o.traverse((c) => { c.layers.set(OVER); c.renderOrder = order; }); return o; };

function cylBetween(a, b, r, mat) {
  const d = new T.Vector3().subVectors(b, a); const len = d.length();
  if (len < 1e-4) return null;
  const m = new T.Mesh(new T.CylinderGeometry(r, r, 1, 10), mat);
  m.scale.y = len; m.position.copy(a).addScaledVector(d, 0.5);
  m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize());
  return m;
}
function placeCyl(m, a, b) {
  const d = _d.subVectors(b, a); const len = d.length();
  m.scale.y = Math.max(len, 1e-4); m.position.copy(a).addScaledVector(d, 0.5);
  m.quaternion.setFromUnitVectors(_up, d.normalize());
}
const _d = new T.Vector3(), _up = new T.Vector3(0, 1, 0);

function buildOverlay() {
  // joint markers + limit arcs
  RJ.forEach((J) => {
    const a = J.axisV, ai = axisIdx(a); J.axisLetter = 'XYZ'[ai];
    const r = J.key.startsWith('wrist') ? 0.010 : 0.014;
    const s = new T.Mesh(new T.SphereGeometry(r, 20, 14), markerMats[ai]);
    s.userData = { kind: 'joint', id: J.name, ai };
    const axisRod = new T.Mesh(new T.CylinderGeometry(0.0025, 0.0025, r * 5.2, 8), markerMats[ai]);
    axisRod.quaternion.setFromUnitVectors(_up, a); axisRod.userData = s.userData;
    const hit = new T.Mesh(new T.SphereGeometry(r * 2, 8, 6), hitMat); hit.userData = s.userData;
    const grp = new T.Group(); grp.add(s, axisRod, hit); J.frame.add(onTop(grp, 6));
    J.marker = s; J.axisRod = axisRod; J.markerGrp = grp;
    O.markers.push(grp); O.hits.push(hit);
    // arc of allowed motion, in the joint frame, starting from reference direction u
    const c = Math.abs(a.z) > 0.9 ? new T.Vector3(1, 0, 0) : new T.Vector3(0, 0, -1);
    const u = c.clone().addScaledVector(a, -a.dot(c)).normalize();
    const w = new T.Vector3().crossVectors(a, u);
    const basis = new T.Matrix4().makeBasis(u, w, a);
    const arcMat = new T.MeshBasicMaterial({ color: lin(COL.accent), transparent: true, opacity: 0.55, side: T.DoubleSide, depthTest: false, toneMapped: false });
    const arc = new T.Mesh(new T.RingGeometry(0.038, 0.05, 64, 1, J.lower, J.upper - J.lower), arcMat);
    arc.quaternion.setFromRotationMatrix(basis);
    const zeroTick = new T.Line(new T.BufferGeometry().setFromPoints([u.clone().multiplyScalar(0.034), u.clone().multiplyScalar(0.054)]),
      new T.LineBasicMaterial({ color: 0xffffff, depthTest: false, toneMapped: false }));
    const needle = new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(), u.clone().multiplyScalar(0.058)]),
      new T.LineBasicMaterial({ color: lin(0xfff1d6), depthTest: false, toneMapped: false, linewidth: 2 }));
    const arcGrp = new T.Group(); arcGrp.add(arc, zeroTick); J.frame.add(onTop(arcGrp, 9));
    J.pivot.add(onTop(needle, 10));
    J.arc = arcGrp; J.needle = needle; O.arcs.push(arcGrp, needle);
  });
  // rods: link origin -> each child joint origin
  Object.keys(childJoints).forEach((ln) => {
    childJoints[ln].forEach((J) => {
      if (J.type !== 'revolute' && !/hand_palm/.test(J.name)) return;
      const m = cylBetween(new T.Vector3(), new T.Vector3().fromArray(J.xyz), 0.0045, rodMat);
      if (m) { linkObj[ln].add(onTop(m, 4)); O.rods.push(m); }
    });
  });
  { // spine up to the head sensors
    const m = cylBetween(new T.Vector3(), new T.Vector3(0, 0, 0.43), 0.0045, rodMat);
    linkObj.torso_link.add(onTop(m, 4)); O.rods.push(m);
  }
  // sensors
  const sensMat = new T.MeshStandardMaterial({ color: lin(COL.sensor), emissive: lin(COL.sensor), emissiveIntensity: 0.35, roughness: 0.4 });
  Object.keys(INFO.sensors).forEach((n) => {
    const s = new T.Mesh(new T.OctahedronGeometry(0.013), sensMat); s.userData = { kind: 'sensor', id: n };
    linkObj[n].add(onTop(s, 6)); O.sensors.push(s);
  });
  // ================= Blueprint internals (illustrative layouts) =================
  const LM = (c, op = 1) => new T.LineBasicMaterial({ color: lin(c), transparent: op < 1, opacity: op, toneMapped: false });
  const BM = (c, op) => new T.MeshBasicMaterial({ color: lin(c), transparent: true, opacity: op, depthWrite: false, toneMapped: false, side: T.DoubleSide });
  const M = O.M = { line: LM(COL.bpLine), dim: LM(COL.bpLine, 0.5), fill: BM(0x3a78bd, 0.45), copper: BM(COL.copper, 0.9), pcb: BM(COL.pcbFill, 0.9),
    pcbL: LM(COL.pcb), chip: BM(0x0a1c2e, 0.95), sel: LM(COL.accent), bat: BM(0xe25b4f, 0.2), batL: LM(0xff8a7a), sens: BM(COL.usb, 0.22), sensL: LM(COL.usb), xt: LM(COL.bus), copperL: LM(COL.copper), cap: BM(0xd6e9ff, 0.25),
    center: new T.LineDashedMaterial({ color: lin(COL.bpLine), dashSize: 0.006, gapSize: 0.004, transparent: true, opacity: 0.6, toneMapped: false }) };
  const circle = (r, y, mat, seg = 40) => {
    const pts = []; for (let i = 0; i <= seg; i++) { const a = (i / seg) * Math.PI * 2; pts.push(new T.Vector3(Math.cos(a) * r, y, Math.sin(a) * r)); }
    return new T.Line(new T.BufferGeometry().setFromPoints(pts), mat);
  };
  const outline = (mesh, mat, th = 1) => { const e = new T.LineSegments(new T.EdgesGeometry(mesh.geometry, th), mat); e.position.copy(mesh.position); e.quaternion.copy(mesh.quaternion); return e; };
  const tagAll = (g, ud) => { g.userData = ud; g.traverse((o) => { if (o.isMesh) o.userData = ud; }); return g; };
  O.modules = []; O.boards = []; O.linkage = []; O.paths = []; O.rodsDyn = [];

  function buildModule(r, h, ud) { // cylinder along local Y; +Y = output side
    const g = new T.Group();
    g.add(new T.Mesh(new T.CylinderGeometry(r, r, h, 40, 1, true), M.fill));
    g.add(circle(r, h / 2, M.line), circle(r, -h / 2, M.line));
    const coil = new T.Mesh(new T.TorusGeometry(r * 0.72, r * 0.1, 8, 36), M.copper); coil.rotation.x = Math.PI / 2; coil.position.y = -h * 0.05; g.add(coil);
    g.add(circle(r * 0.56, -h * 0.05, M.line)); // rotor
    const gy = h * 0.3; // planetary stage
    g.add(circle(r * 0.5, gy, M.dim), circle(r * 0.11, gy, M.line));
    for (let i = 0; i < 3; i++) { const a = (i * 2 * Math.PI) / 3, c = circle(r * 0.17, gy, M.line, 20); c.position.set(Math.cos(a) * r * 0.29, 0, Math.sin(a) * r * 0.29); g.add(c); }
    for (let i = 0; i < 6; i++) { const a = (i * Math.PI) / 3, c = circle(r * 0.055, h / 2, M.dim, 12); c.position.set(Math.cos(a) * r * 0.8, 0, Math.sin(a) * r * 0.8); g.add(c); }
    const py = -h * 0.42; // driver PCB on the back face
    const pcb = new T.Mesh(new T.CylinderGeometry(r * 0.86, r * 0.86, 0.0016, 40), M.pcb); pcb.position.y = py; g.add(pcb, circle(r * 0.86, py, M.pcbL));
    [[0.3, 0.1, 0.24, 0.24], [-0.38, 0.05, 0.2, 0.12], [0.0, -0.45, 0.3, 0.1], [-0.12, 0.42, 0.12, 0.12]].forEach(([x, z, w, d]) => {
      const c = new T.Mesh(new T.BoxGeometry(r * w, 0.0025, r * d), M.chip); c.position.set(r * x, py - 0.002, r * z); g.add(c, outline(c, M.pcbL));
    });
    [[0.56, 0.5], [-0.56, -0.5]].forEach(([x, z]) => { // XT30 2+2 in/out
      const c = new T.Mesh(new T.BoxGeometry(r * 0.24, 0.005, r * 0.15), M.chip); c.position.set(r * x, py - 0.003, r * z); g.add(c, outline(c, M.xt));
    });
    g.add(circle(r * 0.26, -h * 0.33, M.pcbL)); // encoder
    g.add(circle(r * 0.14, h / 2, M.line), circle(r * 0.14, -h / 2, M.line)); // hollow shaft
    const cl = new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(0, -h * 0.9, 0), new T.Vector3(0, h * 0.9, 0)]), M.center);
    cl.computeLineDistances(); g.add(cl);
    return tagAll(g, ud);
  }
  RJ.forEach((J) => {
    if (J.key.startsWith('ankle')) return;
    const [r, h] = MOTOR_SIZE[INFO.motorOf[J.key].slice(0, 4)];
    const m = buildModule(r, h, { kind: 'module', id: J.name });
    m.quaternion.setFromUnitVectors(_up, J.axisV);
    J.frame.add(onTop(m, 3)); O.modules.push(m); J.module = m;
  });
  // ankle: two calf motors driving push rods to the heel
  const rodFill = BM(COL.bpLine, 0.85);
  ['left', 'right'].forEach((side) => {
    const knee = linkObj[side + '_knee_link'], foot = linkObj[side + '_ankle_roll_link'];
    const yc = jointByName[side + '_ankle_pitch_joint'].xyz[1];
    [-1, 1].forEach((k) => {
      const y = yc + k * 0.021, ud = { kind: 'module', id: side + '_ankle_pitch_joint', ankle: true };
      const m = buildModule(0.023, 0.02, ud); m.position.set(-0.03, y, -0.1); knee.add(onTop(m, 3)); O.modules.push(m);
      const top = new T.Vector3(-0.062, y, -0.1), footPin = new T.Vector3(-0.05, y, 0.012);
      const crank = cylBetween(new T.Vector3(-0.03, y, -0.1), top, 0.0035, rodFill); knee.add(onTop(crank, 4));
      const rod = new T.Mesh(new T.CylinderGeometry(0.003, 0.003, 1, 8), rodFill); rod.userData = ud; knee.add(onTop(rod, 4));
      const b1 = new T.Mesh(new T.SphereGeometry(0.006, 12, 8), rodFill); b1.position.copy(top); knee.add(onTop(b1, 4));
      const b2 = new T.Mesh(new T.SphereGeometry(0.006, 12, 8), rodFill); b2.position.copy(footPin); foot.add(onTop(b2, 4));
      O.linkage.push(crank, rod, b1, b2); O.rodsDyn.push({ rod, knee, foot, top, footPin });
    });
  });
  // circuit boards: board plane = local YZ, components on the +X face
  const torso = linkObj.torso_link, headL = linkObj.head_link;
  function board(id, w, hgt, chips, parent, pos, kind = 'board') {
    const g = new T.Group();
    const b = new T.Mesh(new T.BoxGeometry(0.0016, w, hgt), M.pcb); g.add(b, outline(b, M.pcbL));
    chips.forEach(([y, z, cw, ch, t = 0.003]) => {
      const c = new T.Mesh(new T.BoxGeometry(t, cw, ch), M.chip); c.position.set(0.0008 + t / 2, (y * w) / 2, (z * hgt) / 2); g.add(c, outline(c, M.pcbL));
    });
    g.position.fromArray(pos); parent.add(onTop(tagAll(g, { kind, id }), 3)); O.boards.push(g); return g;
  }
  const loco = board('loco', 0.11, 0.075, [[-0.5, -0.5, 0.02, 0.016], [0.6, -0.55, 0.018, 0.012], [-0.75, 0.7, 0.012, 0.01, 0.006]], torso, [-0.028, 0, 0.245]);
  { // RK3588S cooler: finned heatsink + fan on the board's front face
    const fins = new T.Group();
    for (let k = 0; k < 9; k++) { const f = new T.Mesh(new T.BoxGeometry(0.012, 0.0012, 0.05), M.fill); f.position.set(0.0075, -0.024 + k * 0.006, 0.006); fins.add(f, outline(f, M.line)); }
    const fan = circle(0.019, 0, M.line, 32); fan.rotation.z = Math.PI / 2; fan.position.set(0.0145, 0.0, 0.006);
    fins.add(fan);
    for (let k = 0; k < 5; k++) { const a = (k * 2 * Math.PI) / 5; const b = new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(0.0146, 0, 0.006), new T.Vector3(0.0146, Math.cos(a) * 0.017, 0.006 + Math.sin(a) * 0.017)]), M.line); fins.add(b); }
    loco.add(fins); tagAll(loco, loco.userData); loco.traverse((o) => o.layers.set(OVER));
  }
  const dev = board('dev', 0.1, 0.08, [[-0.75, -0.75, 0.014, 0.008, 0.006], [0.75, -0.75, 0.014, 0.008, 0.006], [0.6, 0.75, 0.02, 0.008, 0.006]], torso, [0.03, 0, 0.14]);
  { // Orin NX module + copper thermal block
    const mod = new T.Mesh(new T.BoxGeometry(0.004, 0.07, 0.045), M.pcb); mod.position.set(0.003, 0, 0.004);
    const cu = new T.Mesh(new T.BoxGeometry(0.008, 0.05, 0.032), M.copper); cu.position.set(0.009, 0, 0.004);
    dev.add(mod, outline(mod, M.pcbL), cu, outline(cu, M.copperL)); tagAll(dev, dev.userData); dev.traverse((o) => o.layers.set(OVER));
  }
  board('power', 0.12, 0.045, [[-0.5, 0, 0.025, 0.02, 0.01], [0.5, 0, 0.025, 0.02, 0.01], [0, 0.4, 0.03, 0.01], [0, -0.55, 0.05, 0.008, 0.008]], torso, [0.05, 0, 0.06]);
  board('bms', 0.05, 0.03, [[-0.3, 0.2, 0.012, 0.012], [0.4, -0.3, 0.01, 0.008]], torso, [-0.038, 0, 0.035]);
  board('headmcu', 0.03, 0.02, [[0, 0, 0.01, 0.01]], headL, [0.02, 0, 0.405]);
  { // neck I/O panel (faces the rear)
    const io = board('io', 0.085, 0.035, [[-0.62, 0.2, 0.016, 0.013, 0.012], [-0.2, 0.2, 0.016, 0.013, 0.012], [0.2, 0.35, 0.009, 0.0035, 0.004], [0.42, 0.35, 0.009, 0.0035, 0.004], [0.64, 0.35, 0.009, 0.0035, 0.004],
      [-0.55, -0.55, 0.008, 0.008, 0.008], [-0.15, -0.55, 0.008, 0.008, 0.008], [0.25, -0.55, 0.008, 0.008, 0.008], [0.62, -0.55, 0.008, 0.008, 0.008]], torso, [-0.06, 0, 0.3]);
    io.rotation.z = Math.PI;
  }
  board('switch', 0.045, 0.025, [[0, 0, 0.014, 0.014], [0.7, 0, 0.008, 0.012, 0.008]], torso, [0.03, 0.045, 0.285]);
  board('imu_in_torso', 0.022, 0.022, [[0, 0, 0.008, 0.008]], linkObj.imu_in_torso, [0, 0, 0], 'sensor');
  board('imu_in_pelvis', 0.022, 0.022, [[0, 0, 0.008, 0.008]], linkObj.imu_in_pelvis, [0, 0, 0], 'sensor');
  { // battery pack with cells
    const g = new T.Group(); const box = new T.Mesh(new T.BoxGeometry(0.024, 0.15, 0.2), M.bat); g.add(box, outline(box, M.batL));
    for (let k = 0; k < 13; k++) { // 13 series groups (13S)
      const row = k < 7 ? 0 : 1, iy = row ? k - 7 : k;
      const c = new T.Mesh(new T.CylinderGeometry(0.0085, 0.0085, 0.085, 16)); c.rotation.x = Math.PI / 2;
      c.position.set(0, -0.06 + iy * 0.02 + row * 0.01, row ? 0.047 : -0.047); g.add(outline(c, M.batL, 30));
    }
    g.position.set(-0.054, 0, 0.15); torso.add(onTop(tagAll(g, { kind: 'board', id: 'battery' }), 3)); O.boards.push(g);
  }
  { // head: depth camera, LiDAR, microphones, speaker
    const cam = new T.Group(); const cb = new T.Mesh(new T.BoxGeometry(0.025, 0.09, 0.025), M.sens); cam.add(cb, outline(cb, M.sensL));
    [-0.03, 0, 0.03].forEach((y) => { const l = circle(0.006, 0, M.sensL, 20); l.rotation.z = Math.PI / 2; l.position.set(0.0126, y, 0); cam.add(l); });
    linkObj.d435_link.add(onTop(tagAll(cam, { kind: 'sensor', id: 'd435_link' }), 3)); O.boards.push(cam);
    // The STL leaves an opening for the LiDAR. Reuse the diagram envelope,
    // extending down from the inverted sensor frame, only for the exterior.
    const housing=new T.CylinderGeometry(.0325,.0325,.065,48);
    O.lidar=new T.Mesh(housing,MAT.real.visor);
    O.lidar.rotation.x=Math.PI/2;
    O.lidar.position.z=.0325;
    // Smoked optical window approximates the inset inside the STL rim.
    O.windowCover=new T.Mesh(new T.SphereGeometry(1,32,20),MAT.real.visor);
    O.windowCover.scale.set(.057,.055,.055);
    O.windowCover.position.set(.006,0,.428);
    O.windowCover.userData={kind:'link',id:'head_link'};
    headL.add(O.windowCover);
    O.lidar.userData={kind:'sensor',id:'mid360_link'};
    linkObj.mid360_link.add(O.lidar);
    const lid = new T.Group(); const lb = new T.Mesh(housing, M.sens); lb.rotation.x = Math.PI / 2; lid.add(lb, outline(lb, M.sensL, 20));
    const win = circle(0.0327, 0, M.sensL); win.rotation.x = Math.PI / 2; win.position.z = 0.012; lid.add(win);
    linkObj.mid360_link.add(onTop(tagAll(lid, { kind: 'sensor', id: 'mid360_link' }), 3)); O.boards.push(lid);
    const mic = new T.Group(); const md = new T.Mesh(new T.CylinderGeometry(0.03, 0.03, 0.0016, 32), M.pcb); md.rotation.x = Math.PI / 2; mic.add(md, outline(md, M.pcbL, 20));
    for (let i = 0; i < 6; i++) { const a = (i * Math.PI) / 3, c = circle(0.003, 0, M.pcbL, 10); c.rotation.x = Math.PI / 2; c.position.set(Math.cos(a) * 0.022, Math.sin(a) * 0.022, 0.001); mic.add(c); }
    mic.position.set(0.0, 0, 0.44); headL.add(onTop(tagAll(mic, { kind: 'board', id: 'mic' }), 3)); O.boards.push(mic);
    const spk = new T.Group(); const sb = new T.Mesh(new T.CylinderGeometry(0.018, 0.018, 0.012, 24), M.fill); sb.rotation.z = Math.PI / 2; spk.add(sb, outline(sb, M.line, 20));
    spk.position.set(0.035, 0, 0.37); headL.add(onTop(tagAll(spk, { kind: 'board', id: 'speaker' }), 3)); O.boards.push(spk);
  }
  // distal capacitor buffers: one teaching example per limb
  ['left', 'right'].forEach((s) => {
    const yc = jointByName[`${s}_ankle_pitch_joint`].xyz[1];
    [[linkObj[`${s}_wrist_roll_link`], [0.02, 0, 0.016]], [linkObj[`${s}_knee_link`], [-0.035, yc, -0.16]]].forEach(([parent, p]) => {
      const g = new T.Group();
      const plate = new T.Mesh(new T.BoxGeometry(0.03, 0.012, 0.0015), M.fill); g.add(plate, outline(plate, M.line));
      [-0.009, 0, 0.009].forEach((x) => { const c = new T.Mesh(new T.CylinderGeometry(0.0045, 0.0045, 0.014, 16), M.cap); c.rotation.x = Math.PI / 2; c.position.set(x, 0, 0.008); g.add(c, outline(c, M.line, 30)); });
      g.position.fromArray(p); parent.add(onTop(tagAll(g, { kind: 'board', id: 'caps' }), 3)); O.boards.push(g);
    });
  });
  // ================= wiring network (Line2: wide, clickable, follows the pose) =================
  const WT = { power: [COL.power, 3.2], bus: [COL.bus, 2.4], eth: [COL.eth, 2.4], data: [COL.usb, 2.2] };
  const at = (o, p = [0, 0, 0]) => [o, p];
  const jf = (n, dx = 0) => at(jointByName[n].frame, [dx, 0, 0]);
  const ARM = ['shoulder_pitch', 'shoulder_roll', 'shoulder_yaw', 'elbow', 'wrist_roll', 'wrist_pitch', 'wrist_yaw'];
  const LEG = ['hip_pitch', 'hip_roll', 'hip_yaw', 'knee'];
  const paths = [
    { id: 'pw-batt', type: 'power', conf: false, title: 'Battery to power distribution', from: 'Battery pack (13S, 46.8 V nominal)', to: 'Battery management board, then power distribution board',
      pts: [at(torso, [-0.042, 0, 0.1]), at(torso, [-0.038, 0, 0.035]), at(torso, [0.049, 0, 0.06])] },
    { id: 'pw-comp', type: 'power', conf: false, title: 'Computer power feed', from: 'Power distribution board', to: 'PC2 (Jetson) and PC1 (RK3588S)', note: 'Regulation and voltages are not specified.',
      pts: [at(torso, [0.049, 0.05, 0.06]), at(torso, [0.031, 0.05, 0.14]), at(torso, [-0.026, 0.05, 0.245])] },
    { id: 'eth-loco', type: 'eth', conf: true, title: 'Ethernet: PC1 to switch', from: 'PC1, RK3588S (192.168.123.161)', to: 'Internal Ethernet switch',
      pts: [at(torso, [-0.026, 0.04, 0.265]), at(torso, [0.03, 0.045, 0.275])] },
    { id: 'eth-dev', type: 'eth', conf: true, title: 'Ethernet: switch to PC2', from: 'Internal Ethernet switch', to: 'PC2, Jetson Orin NX (192.168.123.164)',
      pts: [at(torso, [0.031, 0.03, 0.28]), at(torso, [0.031, 0.03, 0.175])] },
    { id: 'eth-lidar', type: 'eth', conf: true, title: 'Ethernet: switch to LiDAR', from: 'Internal Ethernet switch', to: 'Livox MID-360 (192.168.123.20)',
      pts: [at(torso, [0.03, 0.05, 0.293]), at(torso, [0.0, 0.01, 0.33]), at(linkObj.mid360_link)] },
    { id: 'eth-ext', type: 'eth', conf: true, title: 'Ethernet: switch to external RJ45 ports', from: 'Internal Ethernet switch', to: 'Two RJ45 ports on the neck I/O panel, for an external laptop',
      pts: [at(torso, [0.03, 0.04, 0.29]), at(torso, [-0.02, 0.03, 0.305]), at(torso, [-0.058, 0.03, 0.3])] },
    { id: 'usb-cam-pc2', type: 'data', conf: false, title: 'Depth camera USB, newer batches', from: 'RealSense D435i', to: 'PC2, Jetson Orin NX', note: 'Batch-dependent: newer production batches connect the camera to the development computer. Earlier batches use PC1 instead.',
      pts: [at(linkObj.d435_link), at(torso, [0.01, -0.01, 0.33]), at(torso, [0.031, -0.03, 0.17])] },
    { id: 'usb-cam-pc1', type: 'data', conf: false, title: 'Depth camera USB, earlier batches', from: 'RealSense D435i', to: 'PC1, RK3588S', note: 'Batch-dependent: earlier production batches connect the camera to the locomotion computer. Newer batches use PC2 instead.',
      pts: [at(linkObj.d435_link, [0, 0.006, 0]), at(torso, [0.0, -0.015, 0.33]), at(torso, [-0.026, -0.03, 0.26])] },
    { id: 'imu-torso', type: 'data', conf: false, title: 'Torso IMU data', from: 'Torso IMU', to: 'PC1, locomotion computer',
      pts: [at(linkObj.imu_in_torso), at(torso, [-0.026, -0.02, 0.23])] },
    { id: 'imu-pelvis', type: 'data', conf: false, title: 'Pelvis IMU data', from: 'Pelvis IMU', to: 'PC1, through the waist',
      pts: [at(linkObj.imu_in_pelvis), jf('waist_yaw_joint', 0.012), jf('waist_pitch_joint', 0.012), at(torso, [-0.026, -0.035, 0.23])] },
    { id: 'audio', type: 'data', conf: false, title: 'Head audio and control wiring', from: 'Speaker and microphone array', to: 'Head controller board, then PC2', note: 'A head MCU and communication wiring are reported; the exact board and pinout are not confirmed.',
      pts: [at(headL, [0.035, 0, 0.37]), at(headL, [0.02, 0, 0.405]), at(headL, [0, 0, 0.44]), at(torso, [0.0, -0.02, 0.33]), at(torso, [0.031, -0.04, 0.17])] }
  ];
  ['left', 'right'].forEach((s) => {
    const sg = s === 'left' ? 1 : -1, S = s[0].toUpperCase() + s.slice(1);
    const arm = (dx) => ARM.map((k) => jf(`${s}_${k}_joint`, dx));
    const knee = linkObj[`${s}_knee_link`], yc = jointByName[`${s}_ankle_pitch_joint`].xyz[1];
    const leg = (dx) => [jf('waist_pitch_joint', dx), jf('waist_yaw_joint', dx), ...LEG.map((k) => jf(`${s}_${k}_joint`, dx)),
      at(knee, [-0.03 + dx, yc - 0.021, -0.1]), at(knee, [-0.03 + dx, yc + 0.021, -0.1])];
    paths.push(
      { id: `pw-arm-${s}`, type: 'power', conf: false, title: `${S} arm power`, from: 'Power distribution board', to: `${S} arm motor drivers, shoulder to wrist`,
        pts: [at(torso, [0.049, sg * 0.03, 0.06]), at(torso, [-0.004, sg * 0.06, 0.2]), at(torso, [-0.004, sg * 0.09, 0.25]), ...arm(-0.005)] },
      { id: `bus-arm-${s}`, type: 'bus', conf: false, title: `${S} arm low-level motor bus`, from: 'PC1, RK3588S', to: `${S} arm driver boards, chained shoulder to wrist`,
        pts: [at(torso, [-0.026, sg * 0.03, 0.245]), at(torso, [0.006, sg * 0.09, 0.25]), ...arm(0.005)] },
      { id: `pw-leg-${s}`, type: 'power', conf: false, title: `${S} leg power`, from: 'Power distribution board', to: `Waist and ${s} leg motor drivers, down to the ankle motors`,
        pts: [at(torso, [0.049, sg * 0.02, 0.06]), at(torso, [0.005, sg * 0.02, 0.01]), ...leg(-0.005)] },
      { id: `bus-leg-${s}`, type: 'bus', conf: false, title: `${S} leg low-level motor bus`, from: 'PC1, RK3588S', to: `Waist and ${s} leg driver boards, chained hip to ankle`,
        pts: [at(torso, [-0.026, sg * 0.02, 0.22]), at(torso, [0.012, sg * 0.02, 0.03]), ...leg(0.005)] }
    );
  });
  paths.forEach((p) => {
    const [c, w] = WT[p.type];
    const mat = new T.LineMaterial({ linewidth: w, dashed: !p.conf, dashSize: 0.012, gapSize: 0.007, toneMapped: false });
    mat.color.copy(lin(c)); mat.userData = { base: mat.color.clone(), w };
    const geo = new T.LineGeometry(); geo.setPositions(new Array(p.pts.length * 3).fill(0));
    const line = new T.Line2(geo, mat); line.frustumCulled = false;
    line.userData = { kind: 'path', id: p.id, path: p };
    scene.add(onTop(line, 7)); O.paths.push(line);
  });
  O.pathById = Object.fromEntries(paths.map((p) => [p.id, p]));
  O.pick = [...O.hits, ...O.sensors, ...O.linkage.filter((m) => m.userData.kind), ...O.paths];
  [...O.modules, ...O.boards].forEach((g) => g.traverse((o) => { if (o.isMesh) O.pick.push(o); }));
  O.dirty = true;
}

function updateDynamic() {
  if (!O.dirty) return;
  O.dirty = false;
  if (O.linkage[0] && O.linkage[0].visible) O.rodsDyn.forEach((r) => {
    const b = r.knee.worldToLocal(r.foot.localToWorld(_v.copy(r.footPin)));
    placeCyl(r.rod, r.top, b.clone());
  });
  O.paths.forEach((l) => {
    if (!l.visible) return;
    const arr = [];
    l.userData.path.pts.forEach(([o, p]) => { _v.set(p[0], p[1], p[2]); o.localToWorld(_v); arr.push(_v.x, _v.y, _v.z); });
    l.geometry.setPositions(arr); l.computeLineDistances();
  });
}

/* dimensions for the blueprint, measured at zero pose, built in the URDF (pelvis) frame */
const dimLabels = [];
function buildDims(zero) {
  const mat = new T.LineBasicMaterial({ color: lin(COL.bpLine), toneMapped: false, depthTest: false });
  const grp = new T.Group(); robot.add(grp);
  const X = 0.0;
  function dim(a, b, off, text) { // a,b in URDF frame [y,z]; offset vector [dy,dz] for the dimension line
    const A = new T.Vector3(X, a[0], a[1]), B = new T.Vector3(X, b[0], b[1]);
    const o = new T.Vector3(0, off[0], off[1]);
    const A2 = A.clone().add(o), B2 = B.clone().add(o);
    const dir = B2.clone().sub(A2).normalize(); const n = new T.Vector3(0, -dir.z, dir.y).multiplyScalar(0.008);
    const t = dir.clone().multiplyScalar(0.012);
    const pts = [A, A2.clone().add(o.clone().normalize().multiplyScalar(0.01)), B, B2.clone().add(o.clone().normalize().multiplyScalar(0.01)),
      A2, B2, A2.clone().add(t).add(n), A2, A2.clone().add(t).sub(n), A2, B2.clone().sub(t).add(n), B2, B2.clone().sub(t).sub(n), B2];
    const l = new T.LineSegments(new T.BufferGeometry().setFromPoints(pts), mat);
    grp.add(onTop(l, 8)); O.dims.push(l);
    const mid = A2.clone().add(B2).multiplyScalar(0.5);
    const el = document.createElement('div'); el.className = 'lbl dim'; el.textContent = text; $('#labels').appendChild(el);
    dimLabels.push({ el, obj: grp, p: mid });
  }
  const z = (n) => zero[n][2], y = (n) => zero[n][1];
  const sole = zero.sole, top = zero.top;
  dim([-0.3, sole], [-0.3, top], [-0.05, 0], `${Math.round((top - sole) * 1000)} overall`);
  dim([-0.3, sole], [-0.3, 0], [-0.13, 0], `${Math.round(-sole * 1000)} pelvis`);
  const L = 'left_', R = 'right_';
  dim([y(R + 'shoulder_pitch_joint'), z(R + 'shoulder_pitch_joint')], [y(L + 'shoulder_pitch_joint'), z(L + 'shoulder_pitch_joint')], [0, top - z(L + 'shoulder_pitch_joint') + 0.035],
    `${mm(y(L + 'shoulder_pitch_joint') - y(R + 'shoulder_pitch_joint'))} shoulder`);
  dim([y(R + 'hip_pitch_joint'), z(R + 'hip_pitch_joint')], [y(L + 'hip_pitch_joint'), z(L + 'hip_pitch_joint')], [0, -0.06], `${mm(y(L + 'hip_pitch_joint') - y(R + 'hip_pitch_joint'))} hip`);
  dim([y(R + 'ankle_roll_joint'), z(R + 'ankle_roll_joint')], [y(L + 'ankle_roll_joint'), z(L + 'ankle_roll_joint')], [0, sole - z(L + 'ankle_roll_joint') - 0.06],
    `${mm(y(L + 'ankle_roll_joint') - y(R + 'ankle_roll_joint'))} feet`);
  const yl = 0.3;
  dim([yl, z(L + 'hip_pitch_joint')], [yl, z(L + 'knee_joint')], [0.03, 0], `${mm(z(L + 'hip_pitch_joint') - z(L + 'knee_joint'))} thigh`);
  dim([yl, z(L + 'knee_joint')], [yl, z(L + 'ankle_pitch_joint')], [0.03, 0], `${mm(z(L + 'knee_joint') - z(L + 'ankle_pitch_joint'))} shank`);
  dim([yl, z(L + 'shoulder_pitch_joint')], [yl, z(L + 'elbow_joint')], [0.03, 0], `${mm(z(L + 'shoulder_pitch_joint') - z(L + 'elbow_joint'))} upper arm`);
  // centre line
  const cl = new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(X, 0, sole - 0.03), new T.Vector3(X, 0, top + 0.03)]),
    new T.LineDashedMaterial({ color: lin(COL.bpLine), dashSize: 0.03, gapSize: 0.012, toneMapped: false, transparent: true, opacity: 0.5 }));
  cl.computeLineDistances(); grp.add(onTop(cl, 2)); O.dims.push(cl);
  O.dimGrp = grp;
}

/* ---------------- edges (built on first use) ---------------- */
let edgeTask;
function ensureEdges() {
  if (edgeTask) return edgeTask;
  $('#busy').hidden = false;
  return edgeTask = new Promise((res) => setTimeout(() => {
    const cache = new Map();
    allMeshes.forEach((m) => {
      let e = cache.get(m.geometry); if (!e) { e = new T.EdgesGeometry(m.geometry, 24); cache.set(m.geometry, e); }
      const ls = new T.LineSegments(e, MAT.bpEdge); ls.userData.edge = true; ls.raycast = () => {};
      ls.visible = false; m.add(ls); m.userData.edges = ls;
    });
    $('#busy').hidden = true; res();
  }, 30));
}

/* ---------------- state ---------------- */
const state = { mode: 'real', sel: null, labels: false, ortho: false,
  layers: { skeleton: { shell: true, joints: true, rods: true, sensors: true },
    blueprint: { outline: true, modules: true, boards: true, power: true, bus: true, data: true, linkage: true, dims: false, skeleton: false } } };
const isDiagram = () => state.mode === 'skeleton' || state.mode === 'blueprint';
const selIs = (kind, id) => !!(state.sel && state.sel.kind === kind && state.sel.id === id);
const vis = (arr, v) => arr.forEach((o) => { o.visible = v; });

function highlight(g, on) {
  g.traverse((o) => { if (o.isLine && !o.isLineSegments2) { if (!o.userData.base) o.userData.base = o.material; o.material = on ? O.M.sel : o.userData.base; } });
}
function refreshMaterials() {
  const sel = state.sel, SK = state.layers.skeleton, BL = state.layers.blueprint;
  const sk = state.mode === 'skeleton', bp = state.mode === 'blueprint';
  const selLinks = new Set();
  if (sel && sel.kind === 'link') selLinks.add(sel.id);
  O.windowCover.visible=O.lidar.visible=state.mode==='real';
  MAT.bpEdge.opacity = BL.modules || BL.boards ? 0.42 : 0.92;
  allMeshes.forEach((m) => {
    const ud = m.userData, hi = selLinks.has(ud.id);
    if (state.mode === 'real') m.material = hi ? MAT.realSel : shellMaterial(ud.id, ud.mat);
    else if (state.mode === 'solid') m.material = hi ? MAT.solidSel : MAT.solid[ud.asm];
    else if (sk) m.material = hi ? MAT.ghostSel : MAT.ghost;
    else m.material = hi ? MAT.bpFillSel : MAT.bpFill;
    m.visible = (!sk || SK.shell || hi) && (!bp || BL.outline || hi);
    m.castShadow = state.mode === 'real' || state.mode === 'solid';
    if (ud.edges) {
      ud.edges.visible = bp || (sk && SK.shell);
      ud.edges.material = hi ? MAT.edgeSel : bp ? MAT.bpEdge : MAT.skEdge;
    }
  });
  const selId = sel && (sel.kind === 'joint' || sel.kind === 'module') ? sel.id : null;
  RJ.forEach((J) => {
    const on = selIs('joint', J.name);
    J.marker.material = on ? markerSel : bp ? markerBp : markerMats[axisIdx(J.axisV)];
    J.axisRod.material = J.marker.material;
    J.markerGrp.visible = (sk && SK.joints) || (bp && BL.skeleton) || on;
    J.markerGrp.scale.setScalar(on ? 1.35 : 1);
    J.arc.visible = on; J.needle.visible = on;
  });
  O.rods.forEach((r) => { r.material = bp ? rodBp : rodMat; });
  vis(O.rods, (sk && SK.rods) || (bp && BL.skeleton));
  vis(O.sensors, sk && SK.sensors);
  vis(O.modules, bp && BL.modules);
  vis(O.boards, bp && BL.boards);
  vis(O.linkage, bp && BL.linkage);
  O.modules.forEach((g) => highlight(g, g.userData.id === selId));
  O.boards.forEach((g) => highlight(g, !!sel && g.userData.kind === sel.kind && g.userData.id === sel.id));
  O.paths.forEach((l) => {
    const t = l.userData.path.type, on = selIs('path', l.userData.id);
    l.visible = bp && BL[t === 'eth' ? 'data' : t];
    l.material.color.copy(on ? lin(COL.accent) : l.material.userData.base);
    l.material.linewidth = l.material.userData.w * (on ? 1.8 : 1);
  });
  vis(O.dims, bp && BL.dims);
  dimLabels.forEach((d) => { d.el.hidden = !(bp && BL.dims); });
  O.dirty = true;
  renderer.shadowMap.needsUpdate = true;
}

let viewRequest=0;
async function setMode(mode) {
  const ticket = ++viewRequest;
  if (mode === 'blueprint' || mode === 'skeleton') await ensureEdges();
  if (ticket !== viewRequest) return;
  state.mode = mode;
  document.body.classList.toggle('bp', mode === 'blueprint');
  document.querySelectorAll('#modes button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.mode === mode)));
  scene.background = BG[mode];
  scene.environment = mode === 'real' || mode === 'solid' ? envTex : null;
  shadowFloor.visible = mode === 'real' || mode === 'solid';
  shadowFloor.material.opacity = mode === 'real' ? .055 : .12;
  document.documentElement.dataset.mode=mode;
  solidGrid.visible = mode === 'solid';
  skelGrid.visible = mode === 'skeleton';
  bpGrids.visible = mode === 'blueprint';
  renderer.toneMappingExposure = mode === 'solid' ? 0.95 : mode === 'real' ? 0.95 : 1.05;
  hemi.intensity = mode === 'skeleton' ? 0.9 : 0.55;
  $('#titleblock').hidden = mode !== 'blueprint';
  if (mode === 'blueprint' && !state.ortho) { setOrtho(true); goView('front'); }
  if (mode !== 'blueprint' && state.ortho && state.autoOrtho) setOrtho(false);
  refreshMaterials(); renderLegend();
  if (!state.sel && !state.introClosed) renderIntro();
}

/* ---------------- camera views ---------------- */
let camTween = null;
function framingScale(){return 1+spreadAmount*1.1;}
function updateProjection(w,h){
  const b=stageBounds();
  const vh=Math.min(h,b.height*(b.width<650?1.03:1.10)), vw=vh*w/h;
  const x=(vw-b.width)/2-b.left, y=(vh-b.height)/2-b.top;
  persp.setViewOffset(vw,vh,x,y,w,h);
  const hh=fit().hh*framingScale(), halfWidth=hh*w/h;
  Object.assign(ortho,{left:-halfWidth, right:halfWidth, top:hh, bottom:-hh});
  ortho.setViewOffset(vw,vh,x,y,w,h);
}
function resize() {
  if(bench.open)return;
  needsFrame = true;
  const w = canvas.clientWidth, h = canvas.clientHeight;
  renderer.setSize(w, h, false);
  updateProjection(w,h);
  (O.paths || []).forEach((l) => l.material.resolution.set(w, h));

  // phone rotated or window resized into another size class: reframe the robot
  const cls = JSON.stringify(fit());
  if (!nearView && !partOrbit && state.fitCls && state.fitCls !== cls && RJ.length) goView(state.view || 'persp');
  state.fitCls = cls;

}
function setOrtho(on, auto = true) {
  if(nearView)leaveNear(true);
  restorePartOrbit(true);
  camTween=null;
  needsFrame = true;
  state.ortho = on; state.autoOrtho = auto;
  const from = camera, to = on ? ortho : persp;
  const dir = from.position.clone().sub(controls.target).normalize();
  controls.target.y = fit().ty;
  to.position.copy(controls.target).addScaledVector(dir, on ? 5 : 2.6 * fit().k);
  to.up.set(0, 1, 0); to.lookAt(controls.target);
  to.zoom=1; to.updateProjectionMatrix();
  camera = to; controls.object = to; controls.update();
  $('#v-ortho').setAttribute('aria-pressed', String(on));
}
const VIEWS = { persp: [2.28, 1.18, 1.24], front: [1, 0, 0], side: [0, 0, -1], back: [-1, 0, 0], top: [0, 1, 0.0001] };
const compact = () => window.innerWidth <= 760 || window.innerHeight <= 520;
// phones: panels cover the top and bottom of the screen, so pull the camera back and aim a bit lower
function stageBounds(){
  const frame=$('#safe-frame');
  const left=frame.offsetLeft, top=frame.offsetTop;
  const width=Math.max(1,frame.clientWidth), height=Math.max(1,frame.clientHeight);
  return {left,top,width,height,right:left+width,bottom:top+height};
}
function fit(){
  const b=stageBounds();
  const aspect=b.width/b.height;
  if(window.innerWidth<=760 && (!ins.hidden||lab.active))return {k:Math.max(1.23,.85/aspect),ty:.73,hh:Math.max(1.03,.72/aspect)};
  if(window.innerWidth<=760 && aspect<1){
    // Allow space for outstretched arms in a side view on narrow phones.
    const k=Math.max(1.37, .73/aspect);
    return {k,ty:.62,hh:Math.max(1.14,.67/aspect)};
  }
  if(window.innerHeight<=520) return {k:1.25,ty:.64,hh:1};
  return {k:Math.max(1.12,.62/aspect),ty:.68,hh:Math.max(.91,.5/aspect)};
}
function goView(name) {
  partOrbit=null;
  if(nearView)leaveNear(true);
  const F = fit(), tgt = new T.Vector3(0, F.ty, 0);
  let end;
  if (name === 'persp') end = new T.Vector3(VIEWS.persp[0] * F.k, 0.68 + (VIEWS.persp[1] - 0.68) * F.k, VIEWS.persp[2] * F.k).add(new T.Vector3(0, F.ty - 0.68, 0));
  else end = new T.Vector3(...VIEWS[name]).normalize().multiplyScalar(camera.isOrthographicCamera ? 5 : 2.9 * F.k).add(tgt);
  if (name === 'top') end.y = tgt.y + (camera.isOrthographicCamera ? 5 : 2.9 * F.k);
  moveCamera(end,tgt,1);
  state.view = name;
  document.querySelectorAll('#views [data-view]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.view === name)));
}
function moveCamera(end,tgt,zoom,done){
  const st=controls.target.clone();
  // Follow the shortest orbit, including when the destination is behind the model.
  const a=new T.Spherical().setFromVector3(camera.position.clone().sub(st));
  const b=new T.Spherical().setFromVector3(end.clone().sub(tgt));
  const turn=b.theta-a.theta;
  b.theta=a.theta+Math.atan2(Math.sin(turn),Math.cos(turn));
  camTween={t0:performance.now(),dur:520,a,b,end,st,tgt,z0:camera.zoom,zoom,done};
}
function stepCam(now) {
  if(!camTween)return;
  needsFrame=true;
  const {t0,dur,a,b,st,tgt,z0,zoom}=camTween;
  const k=reducedMotion.matches?1:clamp((now-t0)/dur,0,1);
  const e=k*k*k*(10+k*(6*k-15));
  const mix=(from,to)=>from+(to-from)*e;
  controls.target.lerpVectors(st,tgt,e);
  camera.position.setFromSphericalCoords(mix(a.radius,b.radius),mix(a.phi,b.phi),mix(a.theta,b.theta)).add(controls.target);
  camera.zoom=k===1?zoom:mix(z0,zoom);
  camera.updateProjectionMatrix();
  if (k >= 1) {
    camera.position.copy(camTween.end);
    controls.target.copy(camTween.tgt);
    const done=camTween.done;
    camTween=null;
    if(done){controls.update(); camera.updateMatrixWorld(); done();}
  }
}
