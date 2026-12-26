/* [INPUT]: lab.js 的动作相位、routes.js 的锚点与 path-player.js 的投影函数
[OUTPUT]: startMotionPath、buildMotionPath、drawMotionPath、stopMotionPath
[POS]: 复用动作实验的渲染帧，把功能路径贴合到当前姿态
[PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md */
const motionPath={active:false,route:null,stop:-1,airborne:false};
const liveArt=document.createElement('div');
liveArt.id='motion-art';
liveArt.hidden=true;
$('#app').append(liveArt);
function startMotionPath(index){
  mission=null;
  setFocusMode(false);
  if(lab.active&&!ins.hidden){select(null);closeInspector();}
  motionPath.route=index;
  motionPath.active=true;
  if(lab.active)renderLab();
  else openLab('squat');
}
function stopMotionPath(){
  motionPath.active=false;
  document.body.classList.remove('sync-path');
  liveArt.hidden=true;
  liveArt.replaceChildren();
  $('#motion-reader')?.remove();
  $('#explode').disabled=false;
}
function buildMotionPath(){
  if(mission){stopMotionPath();return;}
  const toggle=$('#link-path');
  toggle.onclick=()=>{
    if(motionPath.active)stopMotionPath();
    else{
      if(!ins.hidden){select(null);closeInspector();}
      motionPath.active=true;
      buildMotionPath();
    }
    toggle.setAttribute('aria-pressed',String(motionPath.active));
    labPanel.scrollTop=0;
    needsFrame=true;
  };
  if(!motionPath.active)return;
  if(explode){setExplode(0);renderLegend();}
  $('#explode').disabled=true;
  document.body.classList.add('sync-path');
  motionPath.route??=mapData.routes.findIndex(r=>r.example==='knee-error');
  const route=mapData.routes[motionPath.route];
  const reader=document.createElement('section');
  reader.id='motion-reader';
  reader.innerHTML=`
    <div class="reader-head"><b>${tr('系统路径','System paths')}</b>
      <select id="motion-route" aria-label="${tr('选择路径','Choose path')}">
        ${mapData.routes.map((r,i)=>`<option value="${i}" ${i===motionPath.route?'selected':''}>${tr(...r.title)}</option>`).join('')}
      </select>
    </div>
    <div class="live-summary"><span id="live-step"></span><b id="live-quantity"></b></div>
    <div id="live-note"></div>
    <div class="live-stations">${route.stops.map((stop,i)=>`<button data-stop="${i}"><i>${i+1}</i>${stationName(stop)}</button>`).join('')}</div>
    <div class="live-data">
      <div>${tr('左膝角度','Left knee')}<output id="live-knee"></output></div>
      <div>${tr('左脚离地高度','Left foot clearance')}<output id="live-foot"></output></div>
    </div>
    <small>${tr('模型角度与足底高度随动作更新。站点按动作周期依次讲解，不代表真实时序、电流或受力。','Angles and clearance follow the model. Stops illustrate sequence, not measured timing, current or load.')}</small>`;
  $('#motion-reader')?.remove();
  $('.com-row',labPanel).after(reader);
  $('#motion-route').onchange=e=>{
    motionPath.route=Number(e.target.value);
    buildMotionPath();
    $('#motion-route').focus({preventScroll:true});
  };
  for(const el of [reader,liveArt])el.style.setProperty('--trace',route.color);
  liveArt.innerHTML=routeArtwork(route.stops);
  liveArt.hidden=false;
  motionPath.stop=-1;
  for(const b of [...liveArt.querySelectorAll('button'),...reader.querySelectorAll('button')]){
    b.onclick=()=>{
      pauseLab();
      lab.phase=Number(b.dataset.stop)/route.stops.length;
      applyLab();
    };
  }
  needsFrame=true;
}
function drawMotionPath(){
  const route=mapData.routes[motionPath.route];
  const w=canvas.clientWidth,h=canvas.clientHeight;
  const points=route.stops.map(([anchor])=>{
    const p=mapData.livePoint(anchor,_v).project(camera);
    return [(1+p.x)*w/2,(1-p.y)*h/2];
  });
  const segments=placeRoute(liveArt,points,w,h);
  // Each stop owns one equal chapter. There is no separate animation clock.
  const position=lab.phase*points.length;
  const index=Math.min(points.length-1,Math.floor(position));
  const gap=mapData.soleClearance();
  const clearance=Math.round(gap*1000);
  const airborne=!!route.groundedOnly && gap>1e-6;
  const progress=lab.playing&&pathReduced.matches?0:position-index;
  markRouteProgress(liveArt,segments,index,progress);
  $('#live-knee').value=(jointByName.left_knee_joint.q*DEG).toFixed(1)+'°';
  $('#live-foot').value=gap>1e-6 && !clearance?'<1 mm':clearance+' mm';
  if(index===motionPath.stop && airborne===motionPath.airborne)return;
  motionPath.stop=index;
  motionPath.airborne=airborne;
  liveArt.classList.toggle('airborne',airborne);
  const stop=route.stops[index];
  for(const b of document.querySelectorAll('#motion-art button,#motion-reader button')){
    b.setAttribute('aria-pressed',String(+b.dataset.stop===index));
  }
  $('#live-step').textContent=airborne?tr('左脚离地','Foot lifted'):`${index+1} / ${points.length}　${stationName(stop)}`;
  $('#live-quantity').textContent=airborne?stationName(stop)+' · '+(clearance||'<1')+' mm':stationQuantity(stop);
  $('#live-note').textContent=airborne?tr('左脚离地，暂不显示支撑路径。落地后再观察载荷传递。','The left foot is off the ground. The support path returns at ground level.'):tr(stop[3],stop[4]);
}
