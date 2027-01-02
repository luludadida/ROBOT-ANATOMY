/* [INPUT]: icons.js 的线性图标、部件目录、视图控制、动作实验、传动对比与产业链
[OUTPUT]: 工作台布局切换、导航绑定、双语文案、部件聚焦与近景
[POS]: 研究工作台的导航、快捷键与跨面板操作
[PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md */
function closeCatalog(){
  document.body.classList.remove('catalog-open');
  $('#catalog-toggle').setAttribute('aria-expanded','false');
}
function labelDesk(){
  for(const node of document.querySelectorAll('[data-zh]'))node.textContent=tr(node.dataset.zh,node.dataset.en);
  $('#catalog-toggle').setAttribute('aria-label',tr('零部件目录','Parts catalog'));
  $('#search-trigger').setAttribute('aria-label',tr('搜索零件','Search parts'));
  $('#language').textContent=tr('中 / EN','EN / 中');
  renderCatalog();
  decorateDesk();
  labelLayout();
}
function bindDesk(){
  bindLayout();
  $('#inspect-near').onclick=()=>nearView?leaveNear():approachPart();
  $('#inspect-drive').onclick=openKnee;
  $('#catalog-toggle').onclick=()=>{
    if(document.body.classList.contains('catalog-open'))return closeCatalog();
    document.body.classList.add('catalog-open');
    $('#catalog-toggle').setAttribute('aria-expanded','true');
  };
  $('#catalog-shade').onclick=closeCatalog;
  $('#search-trigger').onclick=openPartSearch;
  $('#spec-menu').onclick=()=>openAbout(true);
  $('#anatomy').onclick=()=>$('#home').click();
  $('#factory-nav').onclick=openComparison;
  $('#chain-nav').onclick=()=>openChain();
  $('#reset-view').onclick=async()=>{
    closeCatalog();
    if(controls.autoRotate)toggleSpin();
    $('#home').click();
    anim.loop=anim.tween=anim.sweep=null;
    setExplode(0);
    const q=sym(STAND);
    for(const j of RJ)setQ(j,q[j.name]??0);
    ground(); syncSliders();
    document.querySelectorAll('#presets .btn').forEach((el,i)=>el.classList.toggle('primary',i===1));
    await setMode('real');
    if(state.ortho)setOrtho(false);
    goView('persp');
  };
  $('#layers-toggle').onclick=()=>{
    const panel=$('#legend');
    panel.hidden=!panel.hidden;
    $('#layers-toggle').setAttribute('aria-expanded',String(!panel.hidden));
  };
  $('#app').addEventListener('pointerdown',e=>{
    if(!e.target.closest('#legend,#layers-toggle')){
      $('#legend').hidden=true;
      $('#layers-toggle').setAttribute('aria-expanded','false');
    }
  });
}
function deskShortcut(event){
  if(document.querySelector('dialog[open]'))return true;
  if((event.metaKey||event.ctrlKey)&&event.key.toLowerCase()==='k'){
    event.preventDefault();
    if($('#about').hidden)openPartSearch();
    return true;
  }
  if(event.key==='Escape' && document.body.classList.contains('catalog-open')){
    closeCatalog();
    return true;
  }
  if(event.key==='Escape' && nearView && $('#about').hidden){
    leaveNear();
    return true;
  }
  if(event.key==='Escape' && document.body.classList.contains('focused') && $('#about').hidden && !bench.open){
    setFocusMode(false);
    return true;
  }
  return false;
}

// Keep the marker on the selected frame as the camera or robot moves.
function locatePart(){
  const pin=$('#locator'),sel=state.sel;
  pin.hidden=true;
  if(!sel||ins.hidden||lab.active||sel.kind==='path')return;
  const part=selectedAnchor(sel);
  if(!part)return;
  const p=part.getWorldPosition(_v).project(camera);
  if(Math.max(Math.abs(p.x),Math.abs(p.y),Math.abs(p.z))>1)return;
  const area=stageBounds(),x=(1+p.x)*canvas.clientWidth/2,y=(1-p.y)*canvas.clientHeight/2;
  if(x<area.left||x>area.right||y<area.top||y>area.bottom)return;
  pin.hidden=false;
  pin.style.transform=`translate(${x}px,${y}px)`;
  pin.classList.toggle('flip',area.right-x<175 && x-area.left>area.right-x);
}

function buildRail(groups){
  const rail=document.createElement('div');
  rail.className='part-rail';
  for(const {key,title} of groups){
    const b=document.createElement('button');
    b.title=title;
    b.setAttribute('aria-label',title);
    b.innerHTML=lineIcon(key==='structure'?'home':key);
    b.onclick=()=>{
      $('#fold-left').click();
      const group=partCatalog.querySelector(`[data-group="${key}"]`);
      group.open=true;
      group.querySelector('summary').focus();
      group.scrollIntoView({block:'start'});
    };
    rail.append(b);
  }
  partCatalog.append(rail);
}
function labelLayout(){
  const cls=document.body.classList;
  const focused=cls.contains('focused');
  const left=!cls.contains('left-folded'),right=!cls.contains('right-folded')&&!ins.hidden;
  for(const [id,open,title] of [
    ['fold-left',left,left?tr('收起目录','Collapse catalog'):tr('展开目录','Expand catalog')],
    ['fold-right',right,right?tr('收起资料','Hide details'):tr('展开资料','Show details')],
    ['focus-view',focused,focused?tr('退出专注','Exit focus'):tr('专注','Focus')]
  ]){
    const b=$('#'+id);
    b.title=title;
    b.setAttribute('aria-label',title);
    b.setAttribute(id==='focus-view'?'aria-pressed':'aria-expanded',String(open));
  }
  $('#focus-view span').textContent=$('#focus-view').title;
}
function setFocusMode(on){
  closeCatalog();
  document.body.classList.toggle('focused',on);
  $('#tip').hidden=true;
  labelLayout();
}
function toggleFocusMode(){
  if(!lab.active && $('#pose').hidden)setFocusMode(!document.body.classList.contains('focused'));
}
function revealDetails(){
  setFocusMode(false);
  document.body.classList.remove('right-folded');
  labelLayout();
}
function bindLayout(){
  const cls=document.body.classList;
  $('#fold-left').onclick=()=>{
    cls.toggle('left-folded');
    labelLayout();
    syncCatalog(state.sel);
  };
  $('#fold-right').onclick=()=>{
    if(ins.hidden){
      revealDetails();
      state.introClosed=false;
      select(state.sel);
    }else cls.toggle('right-folded');
    labelLayout();
  };
  $('#focus-view').onclick=toggleFocusMode;
  for(const id of ['t-lab','catalog-toggle']){
    $('#'+id).addEventListener('click',()=>{if(cls.contains('focused'))setFocusMode(false);},true);
  }
}
function installDensityControl(){
  const b=document.createElement('button');
  b.id='density';
  const refresh=()=>{
    const brief=document.body.classList.contains('brief');
    for(const tab of ins.querySelectorAll('[data-sheet]')){
      const current=brief?tab.dataset.sheet==='overview':tab.getAttribute('aria-selected')==='true';
      $('#sheet-'+tab.dataset.sheet).hidden=!current;
    }
    b.textContent=brief?tr('展开详情  ↓','Full details  ↓'):tr('收为摘要  ↑','Summary  ↑');
    b.setAttribute('aria-expanded',String(!brief));
  };
  b.onclick=()=>{
    document.body.classList.toggle('brief');
    ins.scrollTop=0;
    refresh();
  };
  refresh();
  ins.prepend(b);
  labelLayout();
}

// Keep the original orbit separate from the temporary inspection camera.
let nearView=null;
function selectedAnchor(sel){
  if(!sel||sel.kind==='path')return null;
  return jointByName[sel.id]?.frame||linkObj[sel.id]||O.boards.find(o=>o.userData.id===sel.id);
}
let partOrbit=null, focusId=null;
function captureOrbit(){
  return camTween
    ? {end:camTween.end.clone(),tgt:camTween.tgt.clone(),zoom:camTween.zoom}
    : {end:camera.position.clone(),tgt:controls.target.clone(),zoom:camera.zoom};
}
function restorePartOrbit(immediate=false){
  if(!partOrbit)return;
  const {end,tgt,zoom}=partOrbit;
  partOrbit=null;
  moveCamera(end,tgt,zoom);
  if(immediate){stepCam(Infinity);controls.update();}
}
function focusSelection(sel){
  const anchor=selectedAnchor(sel);
  const id=anchor&&!sel.study?sel.id:null;
  if(focusId===id)return;
  focusId=id;
  if(!id||lab.active||explode||controls.autoRotate||anim.loop||!$('#pose').hidden){
    restorePartOrbit();
    return;
  }
  // Switch parts against one saved orbit so magnification never compounds.
  partOrbit??=captureOrbit();
  const tgt=partOrbit.tgt.clone().lerp(anchor.getWorldPosition(new T.Vector3()),.72);
  const end=tgt.clone().add(partOrbit.end).sub(partOrbit.tgt);
  moveCamera(end,tgt,partOrbit.zoom*(compact()?1.23:1.5));
}
function updatePartTools(){
  const sel=state.sel;
  focusSelection(sel);
  $('#part-tools').hidden=!selectedAnchor(sel);
  $('#inspect-near').textContent=nearView?tr('← 返回原视角','← Previous view'):tr('近看部件','Zoom to part');
  $('#inspect-drive').hidden=!sel?.id.includes('knee');
}
function approachPart(done){
  const anchor=selectedAnchor(state.sel);
  if(!anchor)return;
  if(controls.autoRotate)toggleSpin();
  if(lab.active)pauseLab();
  anim.loop=anim.tween=anim.sweep=null;
  nearView=captureOrbit();
  const tgt=anchor.getWorldPosition(new T.Vector3());
  const dir=camera.position.clone().sub(controls.target).normalize();
  // A lateral view keeps the far leg from covering the selected knee.
  const knee=state.sel.id.includes('knee');
  if(knee)dir.set(.55,.12,state.sel.id.startsWith('left')?-1:1).normalize();
  const area=stageBounds();
  const halfHeight=(knee ? .21 : .28)*Math.max(1,area.height/area.width);
  const distance=camera.isOrthographicCamera?5:halfHeight/Math.tan(camera.fov/(2*DEG));
  moveCamera(tgt.clone().addScaledVector(dir,distance),tgt,camera.isOrthographicCamera?ortho.top/halfHeight:1,done);
  updatePartTools();
}
function leaveNear(immediate=false){
  const previous=nearView;
  if(!previous)return;
  nearView=null;
  moveCamera(previous.end,previous.tgt,previous.zoom);
  if(immediate){stepCam(Infinity);controls.update();}
  updatePartTools();
}
controls.addEventListener('start',()=>{camTween=null;});
