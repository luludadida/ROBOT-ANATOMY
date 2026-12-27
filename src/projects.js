/* [INPUT]: sourcingStudy、supply.saved、会议纪要、BOM、任务谱与整机预算情景及浏览器本地存储
[OUTPUT]: assembly、saveResearch、researchBook、captureResearch 与项目切换、版本恢复、旧目录备份迁移
[POS]: 产业研究的本地存储边界。按产品型号核对候选顺序，快照独立于工作副本
[PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md */
const researchKey='robot-anatomy:actuator-projects:v1';
const researchParts=supplyMap().parts.map(p=>p.id);
const researchCatalog=researchParts.map(id=>[id,...marketRows(id).map(r=>r.model)]);
let assembly=newAssembly();
supply.minutes=newMinutes();
function copyResearch(value){
  return JSON.parse(JSON.stringify(value));
}
function captureResearch(){
  return copyResearch({assembly,plans:Object.fromEntries(researchParts.map(id=>[id,sourcingPlan(id)])),saved:[...supply.saved],minutes:supply.minutes});
}
const blankResearch=captureResearch();
function loadDraft(draft){
  const snapshot=copyResearch(draft);
  assembly=snapshot.assembly;
  sourcingStudy.clear();
  for(const id of researchParts)sourcingStudy.set(id,snapshot.plans[id]);
  supply.saved=new Set(snapshot.saved);
  supply.minutes=snapshot.minutes;
}
function newResearchProject(name,draft=blankResearch){
  return {name,draft:copyResearch(draft),versions:[]};
}
const researchBook={active:0,projects:[newResearchProject(tr('执行器研究 01','Actuator study 01'))]};
const activeProject=()=>researchBook.projects[researchBook.active];
let lastResearchText=null,researchState='empty';
function matchesResearchShape(value,shape,key=''){
  if(typeof shape==='string')return typeof value==='string'&&value.length<=(key==='csv'?300000:2000);
  if(!value||typeof value!=='object'||Array.isArray(value)!==Array.isArray(shape))return false;
  const keys=Object.keys(shape);
  return keys.length===Object.keys(value).length&&keys.every(k=>Object.hasOwn(value,k)&&matchesResearchShape(value[k],shape[k],k));
}
function validResearchDraft(d){
  if(!d||!matchesResearchShape(d.plans,blankResearch.plans)||!matchesResearchShape(d.assembly,blankResearch.assembly)||!validAssembly(d.assembly))return false;
  if(!validMinutes(d.minutes)||!Array.isArray(d.saved)||d.saved.length>researchParts.length||!d.saved.every(id=>researchParts.includes(id)))return false;
  const number=v=>v===''||(/^[0-9.eE+-]+$/.test(v)&&Number.isFinite(+v));
  return Object.values(d.plans).every(p=>number(p.volume)&&number(p.deadline)&&p.weights.every(number)&&p.entries.every(e=>
    ['','pass','fail'].includes(e.gate)&&['price','freight','days','yield','moq','setup'].every(k=>number(e[k]))&&e.scores.every(number)));
}
function validateResearchFile(data){
  const title=v=>typeof v==='string'&&v.trim()&&v.length<=100;
  if(data?.schema===1){
    for(const project of data.projects){
      for(const {draft} of [project,...project.versions]){
        for(const mode of ['project','example']){
          const s=draft.assembly[mode];
          s.engineering=newEngineering(mode==='example');
          s.robot=newRobotCost(mode==='example');
          s.priority='budget';
        }
      }
    }
    data.schema=2;
  }
  if(data?.schema===2){
    for(const project of data.projects)for(const {draft} of [project,...project.versions]){
      for(const mode of ['project','example']){
        const scenario=draft.assembly[mode];
        scenario.loads=newLoads();
        scenario.budget=newBudget(mode==='example');
      }
    }
    data.schema=3;
  }
  if(data?.schema===3){
    for(const project of data.projects)for(const {draft} of [project,...project.versions])draft.minutes=newMinutes();
    data.schema=4;
  }
  if(data?.schema===4||data?.schema===5){
    const prior=['planetary','harmonic','motor','encoder','bearing','roller','ball'];
    if(data.schema===5)prior.push('driver','torque','force');
    const oldCatalog=researchCatalog.filter(([id])=>prior.includes(id));
    if(JSON.stringify(data.catalog)!==JSON.stringify(oldCatalog))throw Error('Unknown catalog');
    for(const project of data.projects)for(const {draft} of [project,...project.versions]){
      for(const id of researchParts){
        if(prior.includes(id))continue;
        draft.plans[id]=copyResearch(blankResearch.plans[id]);
        draft.minutes[id]=copyResearch(blankResearch.minutes[id]);
      }
    }
    data.catalog=researchCatalog;
    data.schema=6;
  }
  if(data?.schema!==6||JSON.stringify(data.catalog)!==JSON.stringify(researchCatalog)||
    !Array.isArray(data.projects)||!Number.isInteger(data.active)||!data.projects[data.active]||
    !data.projects.every(p=>title(p.name)&&validResearchDraft(p.draft)&&Array.isArray(p.versions)&&
      p.versions.every(v=>title(v.label)&&typeof v.time==='string'&&Number.isFinite(new Date(v.time).getTime())&&validResearchDraft(v.draft))))throw Error('Invalid project');
  return data;
}
function researchFile(projects=researchBook.projects,active=researchBook.active){
  return {schema:6,catalog:researchCatalog,projects,active};
}
function startResearch(){
  try{
    const raw=localStorage.getItem(researchKey);
    if(raw===null)return;
    const data=validateResearchFile(JSON.parse(raw));
    researchBook.projects=data.projects;
    researchBook.active=data.active;
    loadDraft(activeProject().draft);
    lastResearchText=raw;
    researchState='saved';
  }catch{researchState='unavailable';}
}
function researchStatus(){
  if(researchState==='conflict')return tr('其他页面已更新，当前更改未写入。请备份后刷新。','Another tab saved changes. Back up this draft before reloading.');
  if(researchState==='unavailable')return tr('本地保存不可用，请导出备份','Local save unavailable. Export a backup.');
  return researchState==='saved'?tr('已保存到本机','Saved locally'):tr('本机自动保存','Local autosave');
}
function saveResearch(){
  activeProject().draft=captureResearch();
  try{
    if(localStorage.getItem(researchKey)!==lastResearchText)researchState='conflict';
    else{
      const raw=JSON.stringify(researchFile());
      localStorage.setItem(researchKey,raw);
      lastResearchText=raw;
      researchState='saved';
    }
  }catch{researchState='unavailable';}
  const badge=$('#research-status');
  if(badge)badge.textContent=researchStatus();
}
function chooseProject(index){
  researchBook.active=index;
  loadDraft(activeProject().draft);
  saveResearch();
}
function addVersion(label){
  activeProject().versions.push({label,time:new Date().toISOString(),draft:captureResearch()});
  saveResearch();
}
function restoreVersion(index){
  const draft=activeProject().versions[index].draft;
  addVersion(tr('恢复前自动备份','Before restore'));
  loadDraft(draft);
  saveResearch();
}
async function importResearch(file){
  if(file.size>10*1024*1024)throw Error('File too large');
  const data=validateResearchFile(JSON.parse(await file.text()));
  const offset=researchBook.projects.length;
  researchBook.projects.push(...data.projects);
  chooseProject(offset+data.active);
}
startResearch();
