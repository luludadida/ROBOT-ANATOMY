/* [INPUT]: icons.js 的线性图标、双语教材、模型关节和连杆，工作台的 closeCatalog 与检视器的 select
[OUTPUT]: renderCatalog、syncCatalog、openPartSearch 和 locateCatalogItem
[POS]: 从同一组部件生成目录和搜索结果，将选中项映射到三维图层
[PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md */
const partCatalog=$('#catalog');
const partSearch=$('#part-search');
let catalogEntries=[];

function catalogGroups(){
  const cn=window.G1_INFO_ZH,en=window.G1_INFO;
  const jointGroups=[
    ['shoulder','肩关节','Shoulder'],['elbow','肘关节','Elbow'],['wrist','腕关节','Wrist'],
    ['waist','腰关节','Waist'],['hip','髋关节','Hip'],['knee','膝关节','Knee'],['ankle','踝关节','Ankle']
  ];
  function entry(kind,id,zhTitle,enTitle,aliases=''){
    const side=sideOf(id);
    const leftRight=side==='Left'?'左':side==='Right'?'右':'';
    const chinese=leftRight+zhTitle;
    const english=(side?side+' ':'')+enTitle;
    const name=tr(chinese,english).replace(/[（(].*$/,'').trim().replace('惯性测量单元',' IMU');
    return {kind,id,name,search:[id,chinese,english,aliases].join(' ')};
  }
  const boards=Object.keys(en.boards).map(id=>entry('board',id,cn.boards[id].title,en.boards[id].title));
  const energy=new Set(['battery','bms','power','caps']);
  const groups=[
    {key:'sensors',title:tr('感知系统','Perception'),open:true,items:
      Object.keys(en.sensors).map(id=>entry('sensor',id,cn.sensors[id].title,en.sensors[id].title))},
    {key:'actuators',title:tr('执行系统','Actuation'),open:true,items:RJ.map(j=>{
      const [axis,zhGroup,enGroup]=jointGroups.find(([key])=>j.key.startsWith(key));
      return {...entry('module',j.name,cn.joints[j.key].title,en.joints[j.key].title,
        `${zhGroup} ${enGroup} 执行器 电机 actuator motor ${en.motorOf[j.key]}`),axis};
    }),jointGroups},
    {key:'computing',title:tr('计算与通信','Compute & I/O'),items:boards.filter(b=>!energy.has(b.id))},
    {key:'energy',title:tr('能源系统','Power'),items:boards.filter(b=>energy.has(b.id))},
    {key:'structure',title:tr('结构系统','Structure'),items:D.links.filter(l=>l.visuals.length).map(l=>{
      const key=l.name.replace(/^(left|right)_/,'');
      return entry('link',l.name,cn.links[key]?.title||l.name,en.links[key]?.title||l.name);
    })}
  ];
  for(const group of groups)for(const item of group.items)item.category=group.title;
  return groups;
}

function catalogButton(item,result=false){
  return `<button data-kind="${item.kind}" data-id="${esc(item.id)}"><span>${esc(item.name)}</span>${result?`<small>${esc(item.category)}</small>`:''}</button>`;
}
function renderCatalog(){
  const groups=catalogGroups();
  catalogEntries=groups.flatMap(group=>group.items);
  const expanded=new Map([...partCatalog.querySelectorAll('details')].map(el=>[el.dataset.group,el.open]));
  function branch(key,title,items,open=false,children=''){
    return `<details data-group="${key}" ${(expanded.get(key)??open)?'open':''}>
      <summary>${esc(title)}<small>${items.length}</small></summary>
      ${children||items.map(item=>catalogButton(item)).join('')}</details>`;
  }
  partCatalog.innerHTML=`<div class="catalog-head"><h2>${tr('零部件目录','Parts catalog')}</h2>
    <button id="catalog-close" aria-label="${tr('关闭目录','Close catalog')}">${lineIcon('close')}</button></div>
    <div class="catalog-tree">${groups.map(group=>{
      const nested=group.jointGroups?.map(([axis,cn,en])=>branch(axis,tr(cn,en),
        group.items.filter(item=>item.axis===axis),axis==='knee')).join('');
      return branch(group.key,group.title,group.items,group.open,nested);
    }).join('')}</div>`;
  buildRail(groups);
  $('#catalog-close').onclick=closeCatalog;
  $('.catalog-tree').onclick=activateCatalogItem;
  syncCatalog(state.sel);
}
function syncCatalog(sel){
  partCatalog.querySelector('[aria-current]')?.removeAttribute('aria-current');
  if(!sel)return;
  const kind=sel.kind==='joint'?'module':sel.kind;
  const active=partCatalog.querySelector(`[data-kind="${kind}"][data-id="${CSS.escape(sel.id)}"]`);
  if(!active)return;
  active.setAttribute('aria-current','true');
  for(let group=active.closest('details');group;group=group.parentElement.closest('details'))group.open=true;
  if(partCatalog.clientWidth)active.scrollIntoView({block:'nearest',inline:'nearest'});
}
async function activateCatalogItem(event){
  const button=event.target.closest('button[data-id]');
  if(!button)return;
  return locateCatalogItem(button.dataset);
}
async function locateCatalogItem({kind,id}){
  revealDetails();
  if(partSearch.open)partSearch.close();
  closeCatalog();
  if(lab.active)closeLab();
  if(!$('#pose').hidden)togglePose();
  const mode=kind==='module'&&state.mode==='real'?'real':kind==='link'?(state.mode==='solid'?'solid':'real'):'blueprint';
  if(mode==='blueprint')state.layers.blueprint[kind==='module'?'modules':'boards']=true;
  await setMode(mode);
  if(state.mode===mode)select({kind,id});
}
function openPartSearch(){
  if(partSearch.open)return;
  const label=tr('搜索零件','Search parts');
  partSearch.setAttribute('aria-label',label);
  partSearch.innerHTML=`<div class="search-head"><input type="search" autocomplete="off" id="part-query"
      aria-label="${label}" placeholder="${tr('名称、型号或 URDF 标识','Name, model or URDF ID')}">
    <button id="search-close" aria-label="${tr('关闭搜索','Close search')}">Esc</button></div>
    <div id="part-results"></div>`;
  const input=$('#part-query'),results=$('#part-results');
  const normalize=text=>text.toLowerCase().replace(/[\s_-]+/g,'');
  let index=0;
  function highlight(next){
    const items=results.children;
    if(!items.length||!items[0].matches('button'))return;
    items[index].removeAttribute('aria-selected');
    index=(next+items.length)%items.length;
    items[index].setAttribute('aria-selected','true');
    items[index].scrollIntoView({block:'nearest'});
  }
  function filter(){
    const terms=input.value.trim().split(/\s+/).map(normalize);
    const matches=catalogEntries.filter(item=>terms.every(term=>normalize(item.search+' '+item.category).includes(term)));
    results.innerHTML=matches.map(item=>catalogButton(item,true)).join('')||
      `<p>${tr('未找到零件，请试试膝关节或 IMU。','No matches. Try knee or IMU.')}</p>`;
    index=0;
    highlight(0);
  }
  input.oninput=filter;
  input.onkeydown=e=>{
    if(e.isComposing)return;
    if(e.key==='ArrowDown'||e.key==='ArrowUp'){
      e.preventDefault();
      highlight(index+(e.key==='ArrowDown'?1:-1));
    }else if(e.key==='Enter'){
      e.preventDefault();
      results.querySelector('[aria-selected=true]')?.click();
    }else if(e.key==='Escape'){
      e.preventDefault();
      partSearch.close();
    }
  };
  results.onclick=activateCatalogItem;
  $('#search-close').onclick=()=>partSearch.close();
  partSearch.showModal();
  input.focus();
  filter();
}
