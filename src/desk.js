/* [INPUT]: 部件目录、视图控制、动作实验、传动对比与产业链
[OUTPUT]: 工作台导航绑定、双语文案、抽屉关闭与部件定位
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
}
function bindDesk(){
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
  return false;
}

// Keep the marker on the selected frame as the camera or robot moves.
function locatePart(){
  const pin=$('#locator'),sel=state.sel;
  pin.hidden=true;
  if(!sel||ins.hidden||lab.active||sel.kind==='path')return;
  const joint=jointByName[sel.id];
  const part=joint?.frame||linkObj[sel.id]||O.boards.find(o=>o.userData.id===sel.id);
  if(!part)return;
  const p=part.getWorldPosition(_v).project(camera);
  if(Math.max(Math.abs(p.x),Math.abs(p.y),Math.abs(p.z))>1)return;
  pin.hidden=false;
  pin.style.transform=`translate(${(1+p.x)*canvas.clientWidth/2}px,${(1-p.y)*canvas.clientHeight/2}px)`;
  pin.classList.toggle('flip',p.x>.38);
}

const toolGlyphs={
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
