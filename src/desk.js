/* [INPUT]: 部件目录、视图控制、动作实验、传动对比与产业链
[OUTPUT]: 工作台布局切换、导航绑定、双语文案与部件近景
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
  $('#chain-nav').onclick=openChain;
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
  pin.hidden=false;
  pin.style.transform=`translate(${(1+p.x)*canvas.clientWidth/2}px,${(1-p.y)*canvas.clientHeight/2}px)`;
  pin.classList.toggle('flip',p.x>.38);
}

const toolGlyphs={
  'fold-left':'M3 4H21V20H3ZM9 4V20',
  'fold-right':'M3 4H21V20H3ZM15 4V20',
  'focus-view':'M9 3H4V8M15 3H20V8M9 21H4V16M15 21H20V16M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  'search-trigger':'M16 16l5 5M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0',
  't-pose':'M9 5a3 3 0 1 0 6 0 3 3 0 1 0-6 0M3 9l9 2 9-2M12 11v4l-5 7m5-7 5 7',
  't-labels':'M3 4h9l9 9-8 8-10-10ZM7 8h1',
  't-spin':'M5 10a9 5 0 1 1-1 6m-2 3 1-5 5 1M12 2v8m0 6v6',
  't-about':'M4 3h12a3 3 0 0 1 3 3v15H6a2 2 0 0 1-2-2Zm0 16a2 2 0 0 1 2-2h13M8 7h7m-7 4h4',
  'layers-toggle':'m2 7 10-5 10 5-10 5ZM2 12l10 5 10-5M2 17l10 5 10-5',
  'reset-view':'M3 10a9 9 0 1 1 2 8M3 4v6h6',
  't-full':'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',
  'home':'m12 2 9 5v10l-9 5-9-5V7Zm-9 5 9 5 9-5m-9 5v10M7.5 4.5l9 5V14'
};
function decorateDesk(){
  for(const [id,d] of Object.entries(toolGlyphs)){
    const button=$('#'+id);
    if(!button.querySelector('svg'))button.insertAdjacentHTML('afterbegin',`<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`);
  }
}

const railGlyphs={
  sensors:'M2 12Q12-3 22 12Q12 27 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  actuators:'M4 18l5-10 10 8M7 18a3 3 0 1 1-6 0 3 3 0 1 1 6 0M12 6a3 3 0 1 1-6 0 3 3 0 1 1 6 0M22 16a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  computing:'M5 5H19V19H5ZM9 9H15V15H9ZM9 2V5M15 2V5M9 19V22M15 19V22M2 9H5M2 15H5M19 9H22M19 15H22',
  energy:'M14 2L4 14H11L10 22L20 10H13Z',
  structure:toolGlyphs.home
};
function buildRail(groups){
  const rail=document.createElement('div');
  rail.className='part-rail';
  for(const {key,title} of groups){
    const b=document.createElement('button');
    b.title=title;
    b.setAttribute('aria-label',title);
    b.innerHTML=`<svg viewBox="0 0 24 24" width="19" height="19" stroke="currentColor" stroke-width="1.6" fill="none" stroke-linejoin="round" aria-hidden="true"><path d="${railGlyphs[key]}"/></svg>`;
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
function updatePartTools(){
  const sel=state.sel;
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
  nearView={end:camera.position.clone(),tgt:controls.target.clone(),zoom:camera.zoom};
  const tgt=anchor.getWorldPosition(new T.Vector3());
  const dir=camera.position.clone().sub(controls.target).normalize();
  // A lateral view keeps the far leg from covering the selected knee.
  const knee=state.sel.id.includes('knee');
  if(knee)dir.set(.55,.12,state.sel.id.startsWith('left')?-1:1).normalize();
  const halfHeight=(knee ? .21 : .28)*Math.max(1,canvas.clientHeight/canvas.clientWidth);
  const distance=camera.isOrthographicCamera?5:halfHeight/Math.tan(camera.fov/(2*DEG));
  moveCamera(tgt.clone().addScaledVector(dir,distance),tgt,ortho.top/halfHeight,done);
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
