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
