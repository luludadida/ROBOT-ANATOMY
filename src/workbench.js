/* [INPUT]: 主画布、drive.js 的传动模型、routes.js 的站姿路径
[OUTPUT]: 膝部锚点拆解、单件查看、传动角度、整机路径导航和传动对比入口
[POS]: 复用主渲染器的独立教学场景
[PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md */
const partLessons=[
 ['驱动板','Driver board','功率开关按控制指令调节三相电流。电路板与定子保持静止。','Power switches regulate three-phase current. The board and stator stay still.'],
 ['定子与绕组','Stator','铜线绕组通入多相电流，产生旋转磁场。观察铜色线圈本身是否转动。','Phase currents produce a rotating magnetic field. Watch the copper coils stay in place.'],
 ['永磁转子','Rotor','永磁体与磁场相互作用，带动转轴和太阳轮。观察两者的转速。','Permanent magnets interact with the field. The rotor shaft and sun gear turn together.'],
 ['太阳轮','Sun gear','中央的 12 齿太阳轮是输入端，驱动三颗行星轮。','The 12-tooth central sun is the input. It drives all three planet gears.'],
 ['行星轮组','Planets','三颗 12 齿行星轮同时自转和公转。合拢后，从输出端看它们沿内齿圈滚动。','Each 12-tooth planet spins while orbiting the sun. View the assembled stage end-on to see the wheels roll inside the ring.'],
 ['内齿圈','Ring gear','36 齿的内齿圈固定在壳体上，约束行星轮的运动。播放时留意它始终静止。','The fixed 36-tooth ring constrains the planets. Notice that the ring stays still during playback.'],
 ['行星架与法兰','Output carrier','行星架连接三颗行星轮的轴心。太阳轮转 4 圈，行星架同向转 1 圈。','The carrier connects the three planet centers. It turns once for every four turns of the sun, in the same direction.']
];
const bench=$('#bench'), field=$('#bench-field');
const benchState={mode:'drive', part:4, route:0, stop:0, spread:1, turns:0, playing:false, endOn:false, gearsOnly:false, solo:false, dirty:true};
let lessonScene, lessonCam, orbit, drive, mapData;
function initBench(){
  mapData=captureRoutes();
  lessonScene=new T.Scene();
  lessonScene.environment=envTex;
  lessonScene.background=BG.real;
  lessonCam=new T.OrthographicCamera(-1,1,1,-1,.01,100);
  const main=new T.DirectionalLight(0xfff7ed,1.1);
  main.position.set(5,7,4);
  const rim=new T.DirectionalLight(0x91c8ff,1.4);
  rim.position.set(-3,1,-5);
  lessonScene.add(main,rim,new T.HemisphereLight(0xe7f3ff,0x53637b,.48),mapData.body);
  orbit=new T.OrbitControls(lessonCam,canvas);
  orbit.enablePan=false;
  orbit.enabled=false;
  orbit.minZoom=.6;
  orbit.maxZoom=5;
  orbit.addEventListener('change',()=>benchState.dirty=true);
  new ResizeObserver(()=>{if(bench.open)sizeBench();}).observe(field);
  bench.onclose=()=>{
    finishUnfold();
    if(mission)mission.inDrive=false;
    benchState.playing=false;
    orbit.enabled=false;
    controls.enabled=true;
    $('#app').prepend(canvas);
    resize();
    needsFrame=true;
  };
  $('#bench-close').onclick=()=>bench.close();
  bench.addEventListener('pointerdown',finishUnfold,true);
  bench.addEventListener('keydown',finishUnfold,true);
  bench.addEventListener('wheel',finishUnfold,{passive:true});
  $('#bench-language').onclick=()=>{switchLanguage(); populateBench();};
  $('#bench-reset').onclick=()=>resetBench(false);
  $('#bench-drive').onclick=()=>showBench('drive');
  $('#bench-flow').onclick=()=>showBench('flow');
  let press;
  canvas.addEventListener('pointerdown',e=>{if(bench.open)press=[e.clientX,e.clientY];});
  canvas.addEventListener('pointerup',e=>{
    if(!bench.open||!press||benchState.mode!=='drive'||Math.hypot(e.clientX-press[0],e.clientY-press[1])>5)return;
    const box=canvas.getBoundingClientRect();
    const pointer={x:(e.clientX-box.left)*2/box.width-1,y:1-(e.clientY-box.top)*2/box.height};
    const picker=new T.Raycaster();
    picker.setFromCamera(pointer,lessonCam);
    const hit=picker.intersectObjects(drive.parts.filter(g=>g.visible),true)[0];
    if(hit && Number.isInteger(hit.object.userData.index))choosePart(hit.object.userData.index);
  });
}
function showBench(mode){
  if(!drive){
    drive=createDrive();
    lessonScene.add(drive.root);
  }
  if(!bench.open){
    $('#tip').hidden=true;
    pauseLab();
    anim.loop=anim.tween=anim.sweep=null;
    controls.enabled=false;
    orbit.enabled=true;
    field.prepend(canvas);
    bench.showModal();
  }
  finishUnfold();
  benchState.oneTurn=false;
  benchState.solo=false;
  benchState.mode=mode;
  benchState.playing=false;
  drive.root.visible=mode==='drive';
  mapData.body.visible=!drive.root.visible;
  populateBench();
  resetBench(false);
}
// The axial center and conservative envelope are computed once in each part's local frame.
const partBounds=new WeakMap();
function focusRadius(){
  const part=drive.parts[benchState.part];
  if(!partBounds.has(part)){
    const bounds=new T.Box3();
    part.updateWorldMatrix(true,true);
    const inv=part.matrixWorld.clone().invert();
    part.traverse(o=>{
      if(!o.isMesh)return;
      if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();
      const local=new T.Matrix4().multiplyMatrices(inv,o.matrixWorld);
      const instance=new T.Matrix4();
      for(let i=0;i<(o.isInstancedMesh?o.count:1);i++){
        if(o.isInstancedMesh)o.getMatrixAt(i,instance);
        bounds.union(o.geometry.boundingBox.clone().applyMatrix4(local.clone().multiply(instance)));
      }
    });
    const size=bounds.getSize(new T.Vector3());
    partBounds.set(part,{offset:bounds.getCenter(new T.Vector3()).x,half:Math.max(size.x,size.y,size.z)*.74});
  }
  return partBounds.get(part).half;
}
function sizeBench(){
  const w=field.clientWidth,h=field.clientHeight;
  if(!w||!h)return;
  renderer.setSize(w,h,false);
  const ratio=w/h;
  const half=benchState.mode==='flow'?Math.max(.79,.49/ratio):
    benchState.solo?focusRadius()*Math.max(1,1/ratio):
    Math.max(2.38,(2.45+3.95*benchState.spread)/ratio);
  Object.assign(lessonCam,{left:-half*ratio,right:half*ratio,top:half,bottom:-half});
  lessonCam.updateProjectionMatrix();
  benchState.dirty=true;
}
function resetBench(end){
  benchState.endOn=end;
  lessonCam.position.set(...(benchState.mode==='flow'?[14,1,6]:end?[20,0,0]:benchState.solo?[17,6,10]:[10,4,18]));
  lessonCam.zoom=1;
  orbit.update();
  sizeBench();
}
function populateBench(){
  const s=benchState, inDrive=s.mode==='drive';
  $('#bench-drive').textContent=tr('拆开膝关节','Knee drive');
  $('#bench-flow').textContent=tr('四条路径','System paths');
  $('#bench-close').textContent=tr('返回整机','Back to G1');
  $('#bench-reset').textContent=tr('复位视角','Reset view');
  $('#bench-language').textContent=tr('EN','简中');
  $('#bench-drive').setAttribute('aria-pressed',String(inDrive));
  $('#bench-flow').setAttribute('aria-pressed',String(!inDrive));
  $('#bench-art').hidden=false;
  $('#bench-art').replaceChildren();
  $('#gear-focus').hidden=!inDrive;
  $('#solo-part').hidden=!inDrive;
  $('#bench-card').scrollTop=0;
  if(inDrive)renderDrivePanel();else renderPathPanel();
  if(inDrive && mission?.inDrive)renderCheckpoint();
  s.dirty=true;
}
function renderDrivePanel(){
  const s=benchState;
  $('#bench-card').innerHTML=`
    <div class="eyebrow">01　/　PLANETARY DRIVE</div>
    <h2>${tr('太阳轮转 4 圈，行星架转 1 圈','Four sun gear turns give one carrier turn')}</h2>
    <p>${tr('单级行星传动原理示意。尺寸、齿数和 4∶1 速比均为教学假设，未复原 G1 实物内部。','Single-stage teaching model. Geometry, tooth counts and 4:1 ratio are illustrative, not G1 specifications.')}</p>
    <div class="bench-grid">${partLessons.map((item,i)=>`<button class="btn" data-part="${i}">${i+1}　${tr(item[0],item[1])}</button>`).join('')}</div>
    <div class="lesson-text" id="part-info"></div>
    <div class="lesson-note">${tr('固定内齿圈 · 太阳轮输入 · 行星架输出','Fixed ring · Sun input · Carrier output')}<br>i = 1 + 36 / 12 = 4</div>
    <button class="btn" id="bench-compare">${tr('对比四种传动与制造工艺 →','Compare drives and manufacturing →')}</button>`;
  $('#bench-compare').onclick=openComparison;
  $('#bench-controls').innerHTML=`
    <div><button class="btn" id="assemble">${tr('合拢看啮合','Mesh gears')}</button>
    <label>${tr('拆解','Explode')} <input type="range" id="separation" min="0" max="100" value="${s.spread*100}"></label>
    <output id="spread-val"></output></div>
    <div><button class="btn primary" id="gear-play"></button><label>${tr('输入','Input')} <input id="turns" type="range" min="0" max="1440" step="1"></label>
    <output id="transmission"></output></div>`;
  $('#bench-art').innerHTML='<svg width="100%" height="100%">'+partLessons.map(()=>'<line/>').join('')+'</svg>'+
    partLessons.map(([cn,en],i)=>`<button class="part-tag" data-part="${i}">${i+1}<span>　${tr(cn,en)}</span></button>`).join('');
  $('#solo-part').onclick=()=>{
    s.solo=!s.solo;
    resetBench(s.gearsOnly&&!s.solo);
    updateDriveReadout();
  };
  $('#gear-focus').onclick=()=>{
    s.solo=false;
    s.gearsOnly=!s.gearsOnly;
    if(s.gearsOnly){
      s.spread=0;
      $('#separation').value=0;
      if(![3,4,5].includes(s.part))choosePart(3);
      resetBench(true);
    }
    updateDriveReadout();
  };
  for(const b of bench.querySelectorAll('[data-part]'))b.onclick=()=>choosePart(+b.dataset.part);
  $('#assemble').onclick=()=>{
    s.solo=false;
    const close=s.spread>.01;
    s.gearsOnly=close;
    if(close && ![3,4,5].includes(s.part))choosePart(3);
    s.spread=close?0:1;
    $('#separation').value=s.spread*100;
    resetBench(close);
    updateDriveReadout();
  };
  $('#separation').oninput=e=>{
    s.solo=false;
    s.spread=+e.target.value/100;
    s.gearsOnly=false;
    if(s.endOn && s.spread>0)resetBench(false);else sizeBench();
    updateDriveReadout();
  };
  $('#turns').oninput=e=>{
    s.playing=false;
    s.oneTurn=false;
    s.turns=+e.target.value/360;
    updateDriveReadout();
  };
  $('#gear-play').onclick=()=>{
    s.playing=!s.playing;
    s.last=performance.now();
    updateDriveReadout();
  };
  choosePart(s.part);
  updateDriveReadout();
}
function choosePart(index){
  if(benchState.gearsOnly && ![3,4,5].includes(index)){
    benchState.gearsOnly=false;
    updateDriveReadout();
  }
  benchState.part=index;
  if(benchState.solo){
    lessonCam.zoom=1;
    sizeBench();
    updateDriveReadout();
  }
  for(const b of bench.querySelectorAll('[data-part]'))b.setAttribute('aria-pressed',String(+b.dataset.part===index));
  const [cn,en,zhNote,enNote]=partLessons[index];
  $('#part-info').innerHTML=`<b>${tr(cn,en)}</b>　${tr(zhNote,enNote)}`;
  benchState.dirty=true;
}
function partMotion(part,input,output){
  const degrees=value=>value.toFixed(1)+'°';
  if(part===2||part===3)return tr('输入轴 ','Input ')+degrees(input);
  if(part===4)return tr('公转 ','Orbit ')+degrees(output)+tr(' · 自转 ',' · Spin ')+degrees(2*output-input);
  if(part===6)return tr('输出轴 ','Output ')+degrees(output);
  return tr('固定件 · 不旋转','Fixed · No rotation');
}
function updateDriveReadout(){
  const s=benchState;
  $('#gear-focus').textContent=s.gearsOnly?tr('显示全部','Show all'):tr('只看齿轮','Gears only');
  $('#solo-part').textContent=s.solo?tr('返回装配','Assembly'):tr('单件查看','Isolate');
  $('#solo-part').setAttribute('aria-pressed',String(s.solo));
  $('#separation').parentElement.hidden=s.solo;
  $('#separation').disabled=s.solo;
  $('#gear-focus').disabled=s.solo;
  drive.parts.forEach((part,i)=>part.visible=s.solo?i===s.part:!s.gearsOnly||[3,4,5].includes(i));
  $('#gear-play').textContent=s.playing?tr('暂停','Pause'):tr('播放','Play');
  $('#turns').value=s.turns*360;
  const input=s.turns*360, output=input/drive.reduction;
  $('#spread-val').value=s.solo?partMotion(s.part,input,output):Math.round(s.spread*100)+'%';
  $('#assemble').textContent=s.spread>.01?tr('合拢看啮合','Mesh gears'):tr('展开零件','Separate');
  $('#transmission').value=Math.round(s.turns*360)+'° → '+tr('输出 ','Out ')+output.toFixed(1)+'°';
  s.dirty=true;
}
function renderPathPanel(){
  const s=benchState,route=mapData.routes[s.route];
  const endpoint=([,cn,en])=>tr(cn,en);
  bench.style.setProperty('--trace',route.color);
  $('#bench-card').innerHTML=`<div class="eyebrow">02　/　SYSTEM PATHS</div>
    <h2>${endpoint(route.stops[0])} → ${endpoint(route.stops.at(-1))}</h2>
    <div class="bench-grid">${mapData.routes.map((r,i)=>`<button class="btn" data-route="${i}" style="--trace:${r.color}" aria-pressed="${i===s.route}">${tr(...r.title)}</button>`).join('')}</div>
    <p>${tr(...route.note)}</p>
    <div class="route-list">${route.stops.map(([,cn,en],i)=>`<button class="btn" data-stop="${i}">${i+1}　${tr(cn,en)}</button>`).join('')}</div>
    <div class="lesson-text" id="path-info"></div>
    <div class="lesson-note">${tr('站姿示意。动线只表示传递顺序，不代表精确布线、速度或受力大小。','Standing reference. Lines show sequence only, without measured routing, speed or force.')}</div>`;
  $('#bench-controls').innerHTML=`<div><button class="btn" id="path-play"></button><button class="btn primary" id="path-next">${tr('下一站','Next stop')} →</button><output id="path-counter"></output></div>`;
  $('#bench-art').innerHTML=`<svg width="100%" height="100%"><polyline class="trace-base"/><polyline class="trace-run"/></svg>`+
    route.stops.map((_,i)=>`<button data-stop="${i}">${i+1}</button>`).join('');
  for(const b of bench.querySelectorAll('[data-route]'))b.onclick=()=>{
    s.route=+b.dataset.route; s.stop=0; renderPathPanel();
  };
  for(const b of bench.querySelectorAll('[data-stop]'))b.onclick=()=>setStop(+b.dataset.stop);
  $('#path-next').onclick=()=>setStop((s.stop+1)%route.stops.length);
  $('#path-play').onclick=()=>{s.playing=!s.playing;setStop(s.stop,true);};
  setStop(s.stop,s.playing);
  s.dirty=true;
}
function setStop(i,autoplay=false){
  const s=benchState,stops=mapData.routes[s.route].stops;
  s.stop=i; s.playing=autoplay; s.last=performance.now();
  const [,cn,en,cnNote,enNote]=stops[i];
  for(const b of bench.querySelectorAll('[data-stop]'))b.setAttribute('aria-pressed',String(+b.dataset.stop===i));
  $('#path-info').innerHTML=`<b>${tr(cn,en)}</b>　${tr(cnNote,enNote)}`;
  $('#path-counter').value=(i+1)+' / '+stops.length;
  $('#path-play').textContent=autoplay?tr('暂停','Pause'):tr('逐站播放','Auto tour');
  $('#bench-art').classList.toggle('running',autoplay);
}
function projectParts(){
  const art=$('#bench-art');
  art.hidden=benchState.solo||benchState.spread<.62;
  if(art.hidden)return;
  const w=field.clientWidth,h=field.clientHeight;
  const lines=art.querySelectorAll('line');
  const tags=art.querySelectorAll('.part-tag');
  const reversed=lessonCam.position.z<0;
  drive.parts.forEach((part,i)=>{
    const v=part.getWorldPosition(_v).project(lessonCam);
    const x=(1+v.x)*w/2,y=(1-v.y)*h/2;
    const a=w*((reversed?6-i:i)+.65)/7.3,b=h*(i%2?.80:.20);
    const line=lines[i];
    line.setAttribute('x1',x);
    line.setAttribute('y1',y);
    line.setAttribute('x2',a);
    line.setAttribute('y2',b);
    line.setAttribute('stroke',i===benchState.part?'var(--accent)':'#71859a');
    tags[i].style.transform=`translate(${a}px,${b}px) translate(-50%,-50%)`;
  });
}
function projectRoute(){
  const art=$('#bench-art');
  const points=mapData.routes[benchState.route].stops.map(([pos],i)=>{
    const v=pos.clone().project(lessonCam);
    const x=(1+v.x)*field.clientWidth/2,y=(1-v.y)*field.clientHeight/2;
    art.querySelector('[data-stop="'+i+'"]').style.transform=`translate(${x}px,${y}px) translate(-50%,-50%)`;
    return x+','+y;
  });
  for(const line of art.querySelectorAll('polyline'))line.setAttribute('points',points.join(' '));
}
function paintBench(now){
  if(unfold)stepUnfold(now);
  const s=benchState;
  if(s.playing && s.mode==='drive'){
    s.turns+=Math.max(0,now-s.last)/3000;
    if(s.oneTurn && s.turns>=1){
      s.turns=1;
      s.playing=s.oneTurn=false;
    }else s.turns%=4;
    s.last=now;
    updateDriveReadout();
  }else if(s.playing && now-s.last>=3200){
    setStop((s.stop+1)%mapData.routes[s.route].stops.length,true);
  }
  if(!s.dirty)return;
  s.dirty=false;
  if(s.mode==='drive'){
    drive.update(s.spread,s.turns*2*Math.PI,s.solo?-1:s.part);
    const part=drive.parts[s.part];
    drive.root.position.x=s.solo?-(part.position.x+partBounds.get(part).offset):0;
  }
  renderer.clear();
  const exposure=renderer.toneMappingExposure;
  renderer.toneMappingExposure=.84;
  renderer.render(lessonScene,lessonCam);
  renderer.toneMappingExposure=exposure;
  if(s.mode==='flow')projectRoute();else projectParts();
}

// The knee is a model anchor. The drive is a separate, illustrative assembly.
let unfold=null;
function openKnee(){
  if(!state.sel?.id.includes('knee'))return;
  if(!selectedAnchor(state.sel))return showBench('drive');
  if(!nearView)return approachPart(openKnee);
  const point=selectedAnchor(state.sel).getWorldPosition(new T.Vector3()).project(camera);
  const rect=canvas.getBoundingClientRect();
  const x=rect.left+(1+point.x)*rect.width/2;
  const y=rect.top+(1-point.y)*rect.height/2;
  Object.assign(benchState,{gearsOnly:false,spread:1,part:4,turns:0});
  showBench('drive');
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const area=field.getBoundingClientRect();
  unfold={last:performance.now(),elapsed:0,x:clamp((x-area.left)/area.width,.12,.88),y:clamp((y-area.top)/area.height,.12,.88)};
  stepUnfold(unfold.last);
}
function finishUnfold(){
  if(!unfold)return;
  unfold=null;
  benchState.spread=1;
  lessonCam.zoom=1;
  $('#separation').value=100;
  sizeBench();
  updateDriveReadout();
}
function stepUnfold(now){
  // Shader compilation can stall the first frame. Keep intermediate positions visible.
  unfold.elapsed+=clamp(now-unfold.last,0,120);
  unfold.last=now;
  const t=Math.min(1,unfold.elapsed/1150);
  if(t>=1)return finishUnfold();
  const smooth=v=>v*v*(3-2*v);
  const opening=smooth(Math.min(1,t/.38));
  benchState.spread=smooth(Math.max(0,(t-.2)/.8));
  lessonCam.zoom=.34+.66*opening;
  sizeBench();
  const dx=(.5-unfold.x)*(lessonCam.right-lessonCam.left)*(1-opening)/lessonCam.zoom;
  const dy=(unfold.y-.5)*(lessonCam.top-lessonCam.bottom)*(1-opening)/lessonCam.zoom;
  lessonCam.left+=dx; lessonCam.right+=dx;
  lessonCam.top+=dy; lessonCam.bottom+=dy;
  lessonCam.updateProjectionMatrix();
  const percent=Math.round(100*benchState.spread);
  $('#separation').value=percent;
  $('#spread-val').value=percent+'%';
}
