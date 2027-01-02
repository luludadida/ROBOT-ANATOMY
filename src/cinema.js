/* [INPUT]: scene.js 关节树、workbench.js 教学镜头、drive-focus.js 景深缓存、drive.js 轴向间距及 icons.js
[OUTPUT]: bindCinema、stepCinema、stopCinema、frameDrivePart
[POS]: 共享主渲染循环的整机与行星传动演示
[PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md */
let cinema=null;
const bodyShots=[
  ['整机结构','Assembly',.48,.19],
  ['头部与腰部','Head and waist',-.32,.12],
  ['肩部与髋部','Shoulders and hips',.41,.24],
  ['肘部与膝部','Elbows and knees',.87,.13],
  ['手腕与脚踝','Wrists and ankles',.26,.08],
  ['装配复原','Reassembly',.48,.19]
];
const shotMs=3200;
const rail=document.createElement('div');
rail.className='film-rail';
rail.innerHTML='<button data-film="toggle"></button><div><b aria-live="polite"></b><input type="range" min="0" step="0.01"></div><button data-film="next"></button><button data-film="restore"></button>';
const scrub=rail.querySelector('input');
function bindCinema(){
  for(const launch of document.querySelectorAll('.film-start')){
    launch.insertAdjacentHTML('afterbegin',lineIcon('play'));
    launch.onclick=()=>startCinema(launch);
  }
  rail.querySelector('[data-film=toggle]').onclick=()=>{
    cinema.playing=!cinema.playing;
    cinema.last=performance.now();
    filmControls();
  };
  rail.querySelector('[data-film=next]').onclick=()=>{
    cinema.playing=false;
    seekFilm(Math.min(Math.floor(cinema.time)+1.78,cinema.count));
  };
  rail.querySelector('[data-film=restore]').onclick=()=>stopCinema(true);
  scrub.oninput=()=>{cinema.playing=false;seekFilm(+scrub.value);};
  const interrupt=e=>{
    if(!cinema||rail.contains(e.target))return;
    if(e.target===canvas){
      cinema.playing=false;
      filmControls();
    }else stopCinema(false);
  };
  document.addEventListener('pointerdown',interrupt,true);
  document.addEventListener('click',interrupt,true);
  canvas.addEventListener('wheel',interrupt,{passive:true});
  window.addEventListener('keydown',e=>{
    if(!cinema)return;
    if(e.key==='Escape'){
      e.preventDefault();e.stopImmediatePropagation();
      const button=cinema.launch;
      stopCinema(false);
      button.focus({preventScroll:true});
    }else if(e.key!=='Tab'&&!rail.contains(e.target))stopCinema(false);
    else if(rail.contains(e.target))e.stopPropagation();
  },true);
  document.addEventListener('visibilitychange',()=>{
    if(cinema&&document.hidden){cinema.playing=false;filmControls();}
  });
}
function startCinema(launch){
  if(cinema)return;
  const isDrive=launch.id==='drive-film';
  if(isDrive)finishUnfold();
  const lens=isDrive?lessonCam:camera, control=isDrive?orbit:controls;
  const s=benchState;
  const saved=isDrive?{spread:s.spread,turns:s.turns,part:s.part,solo:s.solo,gearsOnly:s.gearsOnly,endOn:s.endOn,playing:s.playing,oneTurn:s.oneTurn}:
    {spread:explode,spin:controls.autoRotate,pose:{loop:anim.loop,tween:anim.tween,sweep:anim.sweep}};
  cinema={launch,saved,lens,control,position:lens.position.clone(),target:control.target.clone(),zoom:lens.zoom,
    count:isDrive?9:bodyShots.length,gaps:isDrive?Array(6).fill(0):null,playing:!reducedMotion.matches,
    time:0,last:performance.now(),index:-1};
  if(isDrive){
    Object.assign(s,{playing:false,solo:false,gearsOnly:false,oneTurn:false,endOn:false});
    updateDriveReadout();
  }else{
    camTween=spreadTween=null;
    if(controls.autoRotate)toggleSpin();
    anim.loop=anim.tween=anim.sweep=null;
  }
  launch.parentElement.append(rail);
  launch.parentElement.classList.add('filming');
  scrub.max=cinema.count;
  scrub.setAttribute('aria-label',tr('演示进度','Presentation progress'));
  for(const [name,icon,text] of [['next','next',tr('下一步','Next step')],['restore','assemble',tr('装配复原','Reassemble')]]){
    const b=rail.querySelector('[data-film='+name+']');
    b.innerHTML=lineIcon(icon);b.title=text;b.setAttribute('aria-label',text);
  }
  seekFilm(0);
  rail.querySelector('button').focus({preventScroll:true});
}
function filmControls(){
  const b=rail.querySelector('button');
  const glyph=cinema.playing?'pause':'play';
  if(b.firstElementChild?.dataset.glyph!==glyph)b.innerHTML=lineIcon(glyph);
  b.title=cinema.playing?tr('暂停','Pause'):tr('播放','Play');
  b.setAttribute('aria-label',b.title);
}
function stepCinema(now){
  if(!cinema?.playing)return;
  const t=cinema;
  t.time+=clamp(now-t.last,0,120)/shotMs;
  t.last=now;
  seekFilm(t.time);
}
function seekFilm(time){
  const t=cinema;
  if(time>=t.count)return stopCinema(true);
  t.time=time;
  const index=Math.floor(time),u=time-index;
  const smooth=T.MathUtils.smootherstep;
  const phase=smooth(u,0,.65);
  const linger=Math.sin(Math.PI*smooth(u,.42,1));
  const end=index===t.count-1;
  const part=7-index;
  if(t.index!==index){
    t.index=index;
    const title=t.gaps?(index===0?tr('传动总成','Drive assembly'):end?tr('装配复原','Reassembly'):tr(...partLessons[part])):tr(...bodyShots[index]);
    rail.querySelector('b').textContent=String(index+1).padStart(2,'0')+'  /  '+title;
    if(t.gaps)choosePart(index===0||end?4:part);
  }
  filmControls();
  scrub.value=time;
  if(t.gaps){
    for(let i=0;i<t.gaps.length;i++){
      t.gaps[i]=index===0?t.saved.spread*(1-phase):
        end?1-smooth(phase,i*.08,i*.08+.6):clamp(index-6+i+phase,0,1);
    }
    t.lift=end||index===0?0:linger;
    benchState.spread=t.gaps.reduce((a,b)=>a+b,0)/6;
    $('#separation').value=benchState.spread*100;
    $('#spread-val').value=Math.round(benchState.spread*100)+'%';
    sizeBench();
    const yaw=.51+.28*Math.cos(time*.88);
    lessonCam.position.set(20*Math.sin(yaw),4+2*Math.sin(time*.82),20*Math.cos(yaw));
    const ratio=field.clientWidth/field.clientHeight;
    lessonCam.zoom=(ratio<1.35?.86:.96)+Math.min(.16,ratio*.08)*t.lift;
    if(index===0){
      lessonCam.position.lerp(t.position,1-phase);
      lessonCam.zoom=T.MathUtils.lerp(lessonCam.zoom,t.zoom,1-phase);
    }else if(end){
      lessonCam.position.lerp(new T.Vector3(10,4,18),phase);
      lessonCam.zoom=T.MathUtils.lerp(lessonCam.zoom,1,phase);
    }
    t.reframe=true;
    orbit.target.set(0,0,0);
    orbit.update();
    lessonCam.updateProjectionMatrix();
  }else{
    const layer=end?4*(1-phase):Math.max(0,index-1+phase);
    explode=index===0?t.saved.spread*(1-phase):layer/4;
    applyExplosion(explode,index===0?null:layer);
    const input=$('#explode');
    input.value=explode;
    input.nextElementSibling.textContent=Math.round(explode*100)+'%';
    $('#separate').style.setProperty('--progress',explode*100+'%');
    const a=bodyShots[Math.max(0,index-1)],b=bodyShots[index];
    const yaw=T.MathUtils.lerp(a[2],b[2],smooth(u,0,1));
    const pitch=T.MathUtils.lerp(a[3],b[3],smooth(u,0,1));
    const f=fit();
    controls.target.set(0,f.ty+.20*explode,0);
    camera.position.setFromSphericalCoords(camera===ortho?5:2.65*f.k,Math.PI/2-pitch,Math.PI/2-yaw).add(controls.target);
    camera.zoom=.90+.06*linger;
    if(index===0||end){
      const blend=end?phase:1-phase;
      controls.target.lerp(t.target,blend);
      camera.position.lerp(t.position,blend);
      camera.zoom=T.MathUtils.lerp(camera.zoom,t.zoom,blend);
    }
    camera.updateProjectionMatrix();
    controls.update();
    needsFrame=true;
  }
}
function frameDrivePart(t){
  if(!t.reframe)return;
  t.reframe=false;
  const active=drive.parts[benchState.part];
  for(const part of drive.parts)part.position.y=part===active ? .84*t.lift : 0;
  orbit.target.set(active.position.x*.24*t.lift,.28*t.lift,0);
  lessonCam.position.add(orbit.target);
  orbit.update();
}
function stopCinema(assembled){
  if(!cinema)return;
  const {launch,saved,lens,control,position,target,zoom,gaps}=cinema;
  cinema=null;
  rail.remove();
  launch.parentElement.classList.remove('filming');
  if(gaps){
    releaseDriveFocus();
    for(const part of drive.parts)part.position.y=0;
    Object.assign(benchState,saved,{last:performance.now()});
    if(assembled)Object.assign(benchState,{solo:false,gearsOnly:false,spread:0,playing:false,oneTurn:false});
    $('#separation').value=benchState.spread*100;
    choosePart(saved.part);
    updateDriveReadout();
    sizeBench();
  }else{
    setExplode(assembled?0:saved.spread);
    const slider=$('#explode');
    slider.value=explode;
    slider.nextElementSibling.textContent=Math.round(explode*100)+'%';
    $('#separate').style.setProperty('--progress',explode*100+'%');
    if(saved.spin!==controls.autoRotate)toggleSpin();
    Object.assign(anim,saved.pose);
  }
  control.target.copy(target);
  lens.position.copy(position);
  lens.zoom=zoom;
  lens.updateProjectionMatrix();
  control.update();
  if(assembled&&gaps){orbit.target.set(0,0,0);resetBench(false);}
  if(launch.isConnected&&assembled)launch.focus({preventScroll:true});
}
