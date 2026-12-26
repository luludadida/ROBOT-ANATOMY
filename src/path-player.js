/* [INPUT]: icons.js 的线性图标、routes.js 的双语站点、workbench.js 的相机与播放状态
[OUTPUT]: 站姿播放、动作入口与两种视图共用的路径投影
[POS]: 在站姿模型上投影路径，用统一进度驱动标注和教学面板
[PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md */
const pathPlayback={fraction:0,speed:1,segments:[],duration:3000,reading:30};
const routeNow=()=>mapData.routes[benchState.route];
const stationName=stop=>tr(stop[1],stop[2]);
const stationQuantity=stop=>tr(stop[5],stop[6]);
const pathReduced=matchMedia('(prefers-reduced-motion: reduce)');

function renderPathPanel(){
  $('#error-example')?.remove();
  const s=benchState,route=routeNow(),stops=route.stops;
  bench.style.setProperty('--trace',route.color);
  $('#bench-card').innerHTML=`
    <div class="eyebrow">02　/　SYSTEM PATHS</div>
    <h2>${stationName(stops[0])} → ${stationName(stops.at(-1))}</h2>
    <div class="path-choices">${mapData.routes.map((r,i)=>`<button class="btn" data-route="${i}" style="--trace:${r.color}" aria-pressed="${i===s.route}">${tr(...r.title)}</button>`).join('')}</div>
    <button id="sync-motion" class="btn primary">${tr('跟随动作观察','View in motion')} →</button>
    <div id="path-info" aria-live="polite"></div>
    <div class="route-list">${stops.map((stop,i)=>`<button data-stop="${i}"><i>${i+1}</i><span>${stationName(stop)}</span><small>${stationQuantity(stop)}</small></button>`).join('')}</div>
    <p class="path-note">${tr(...route.note)}</p>
    <div class="lesson-note">${tr('站姿模型 · 按功能顺序讲解。路径、播放时间和标记均为示意，不表示实机线束、响应延迟或受力大小。','Standing model · Functional sequence only. Lines and timing do not measure wiring, latency or force.')}</div>`;
  $('#bench-controls').innerHTML=`<div class="path-transport">
    <button class="btn primary" id="path-play"></button>
    <button class="btn" id="path-prev" aria-label="${tr('上一站','Previous stop')}">${lineIcon('prev')}</button>
    <input type="range" id="path-scrub" aria-label="${tr('路径进度','Path progress')}" min="0" max="${stops.length-1}" step="0.01">
    <button class="btn" id="path-next" aria-label="${tr('下一站','Next stop')}">${lineIcon('next')}</button>
    <output id="path-counter"></output>
    <button class="btn" id="path-speed" aria-label="${tr('切换演示速度','Change tour speed')}">${pathPlayback.speed}×</button>
  </div>`;
  $('#bench-art').innerHTML=routeArtwork(stops);
  $('#sync-motion').onclick=()=>{
    bench.addEventListener('close',()=>startMotionPath(s.route),{once:true});
    bench.close();
  };
  if(route.example==='knee-error')renderErrorExample();
  for(const b of bench.querySelectorAll('[data-route]'))b.onclick=()=>{
    s.route=+b.dataset.route;
    s.stop=0; s.playing=false; pathPlayback.fraction=0;
    renderPathPanel();
    $('#bench-card').scrollTop=0;
  };
  for(const b of bench.querySelectorAll('[data-stop]'))b.onclick=()=>seekPath(+b.dataset.stop);
  $('#path-next').onclick=()=>seekPath(s.stop+1);
  $('#path-prev').onclick=()=>seekPath(pathPlayback.fraction?s.stop:s.stop-1);
  $('#path-scrub').oninput=e=>seekPath(+e.target.value);
  $('#path-speed').onclick=e=>{
    pathPlayback.speed=pathPlayback.speed===2 ? .5 : pathPlayback.speed*2;
    e.currentTarget.textContent=pathPlayback.speed+'×';
  };
  $('#path-play').onclick=()=>seekPath(s.stop===stops.length-1?0:s.stop+pathPlayback.fraction,!s.playing);
  pathPlayback.segments=[];
  seekPath(s.stop+pathPlayback.fraction,s.playing);
  s.dirty=true;
}
function seekPath(value,playing=false){
  const s=benchState,stops=routeNow().stops;
  const index=clamp(value,0,stops.length-1);
  s.stop=Math.floor(index);
  pathPlayback.fraction=index-s.stop;
  s.playing=playing && s.stop<stops.length-1;
  s.last=performance.now();
  const stop=stops[s.stop];
  for(const b of bench.querySelectorAll('[data-stop]')){
    b.setAttribute('aria-pressed',String(+b.dataset.stop===s.stop));
    b.classList.toggle('visited',+b.dataset.stop<s.stop);
  }
  $('#path-scrub').setAttribute('aria-valuetext',stationName(stop));
  $('#path-info').innerHTML=`<div><b>${stationName(stop)}</b><strong>${stationQuantity(stop)}</strong></div>${tr(stop[3],stop[4])}`;
  $('#path-counter').value=(s.stop+1)+' / '+stops.length;
  setPlayback($('#path-play'),s.playing,s.stop===stops.length-1);
  $('#path-prev').disabled=index===0;
  $('#path-next').disabled=index===stops.length-1;
  paintPathProgress();
}
function advancePath(now){
  const s=benchState;
  const fraction=pathPlayback.fraction+clamp(now-s.last,0,200)*pathPlayback.speed/pathPlayback.duration;
  if(fraction>=1)return seekPath(s.stop+1,true);
  s.last=now;
  pathPlayback.fraction=fraction;
  $('#path-prev').disabled=false;
  paintPathProgress();
}

function routeArtwork(stops){
  return `<svg width="100%" height="100%" aria-hidden="true">
    <polyline class="trace-base"/><polyline class="trace-run"/>
    <polyline class="path-progress"/><g class="path-arrows">${stops.slice(1).map(()=>'<path d="M-5 -5L2 0L-5 5"/>').join('')}</g>
    ${stops.map(()=>'<path class="path-leader"/><circle class="path-pin" r="4"/>').join('')}
    <circle class="path-dot" r="7"/></svg>
    ${stops.map((stop,i)=>`<button data-stop="${i}" aria-label="${stationName(stop)}"><i>${i+1}</i><span>${stationName(stop)}</span></button>`).join('')}`;
}

// Polylines use screen coordinates. Only camera changes require another WebGL render.
function projectRoute(){
  const w=field.clientWidth,h=field.clientHeight,art=$('#bench-art');
  const points=routeNow().stops.map(([pos])=>{
    const v=pos.clone().project(lessonCam);
    return [(1+v.x)*w/2,(1-v.y)*h/2];
  });
  pathPlayback.segments=placeRoute(art,points,w,h);
  paintPathProgress();
}
function placeRoute(art,points,w,h){
  const segments=[],arrows=art.querySelectorAll('.path-arrows path');
  for(let i=1;i<points.length;i++){
    const [x,y]=points[i-1],[u,v]=points[i];
    const dx=u-x,dy=v-y,length=Math.hypot(dx,dy);
    // A return channel needs its own lane. Co-located stages use a local loop.
    const reverse=i>1 && Math.hypot(points[i-2][0]-u,points[i-2][1]-v)<2;
    const lane=Math.min(38,w*.065);
    const via=length<5?[[x+lane,y-lane],[x+1.6*lane,y],[x+lane,y+lane]]:
      reverse?[[x+lane,y+dy*.16],[u+lane,v-dy*.16]]:[];
    const seg=[points[i-1],...via,points[i]];
    segments.push(seg);
    const mid=Math.floor(seg.length/2),a=seg[mid-1],b=seg[mid];
    const angle=Math.atan2(b[1]-a[1],b[0]-a[0])*180/Math.PI;
    arrows[i-1].setAttribute('transform',`translate(${(a[0]+b[0])/2} ${(a[1]+b[1])/2}) rotate(${angle})`);
  }
  const line=segments.flat().join(' ');
  for(const el of art.querySelectorAll('.trace-base,.trace-run'))el.setAttribute('points',line);
  const labels=art.querySelectorAll('button'),leaders=art.querySelectorAll('.path-leader'),pins=art.querySelectorAll('.path-pin');
  const spacing=Math.min(54,Math.max(0,h-72)/points.length);
  const order=points.map((p,i)=>i).sort((a,b)=>points[a][1]-points[b][1]);
  let bottom=h-22;
  for(let rank=order.length-1;rank>=0;rank--){
    const i=order[rank];
    const [x,y]=points[i],b=labels[i],width=b.offsetWidth;
    const left=12,cy=Math.min(bottom,y);
    bottom=cy-spacing;
    const anchor=Math.max(48+spacing*rank,cy);
    b.style.transform=`translate(${left}px,${anchor}px) translateY(-50%)`;
    leaders[i].setAttribute('d',`M${left+width} ${anchor} H${(left+width+x)/2} L${x} ${y}`);
    pins[i].setAttribute('cx',x);pins[i].setAttribute('cy',y);
  }
  return segments;
}
function paintPathProgress(){
  const {stop,playing}=benchState,{segments,fraction}=pathPlayback;
  const progress=playing&&pathReduced.matches?0:fraction;
  $('#path-scrub').value=stop+progress;
  markRouteProgress($('#bench-art'),segments,stop,progress);
}
function markRouteProgress(art,segments,stop,progress){
  if(!segments.length)return;
  const completed=segments.slice(0,stop).flat();
  const active=segments[stop];
  if(active){
    const t=progress*(active.length-1);
    const j=Math.floor(t),u=t-j,a=active[j],b=active[j+1];
    completed.push(...active.slice(0,j+1),[a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u]);
  }
  $('.path-progress',art).setAttribute('points',completed.join(' '));
  const [x,y]=completed.at(-1);
  $('.path-dot',art).setAttribute('cx',x);
  $('.path-dot',art).setAttribute('cy',y);
}

const widePathView=matchMedia('(min-width:1250px) and (min-height:650px)');
function placeExample(box){
  if(widePathView.matches)field.append(box);
  else $('#path-info').after(box);
}
widePathView.addEventListener('change',()=>{
  const box=$('#error-example');
  if(box)placeExample(box);
});

// An independent scalar exercise. The standing reference and motor state stay fixed.
function renderErrorExample(){
  const target=40;
  const box=document.createElement('section');
  box.id='error-example';
  box.innerHTML=`<small>${tr('教学算例 · 非实测','EXAMPLE · NOT MEASURED')}</small>
    <h3>${tr('膝角还差多少？','How far from target?')}</h3>
    <div><span>${tr('目标角度','Target')}</span><b>${target}°</b></div>
    <label for="sample-angle">${tr('模拟读数','Sample angle')}<output id="sample-readout"></output></label>
    <input id="sample-angle" type="range" min="0" max="${2*target}" step="1" value="${pathPlayback.reading}">
    <div class="sample-scale"><span>0°</span><span>${target}°</span><span>${2*target}°</span></div>
    <div class="error-value"><span>${tr('角度误差','Angle error')}</span><output id="angle-error"></output></div>
    <p id="error-note"></p>`;
  placeExample(box);
  const input=$('#sample-angle');
  input.oninput=()=>{
    const reading=pathPlayback.reading=+input.value;
    const error=target-reading;
    $('#sample-readout').value=reading+'°';
    $('#angle-error').value=target+'° − '+reading+'° = '+(error>0?'+':'')+error+'°';
    $('#error-note').textContent=error===0?tr('读数等于目标。维持姿态仍可能需要力矩。','At target. Holding the pose may still require torque.'):
      error>0?tr('读数低于目标，误差为正。','Below target. The error is positive.'):tr('读数超过目标，误差为负。','Above target. The error is negative.');
  };
  input.oninput();
}
