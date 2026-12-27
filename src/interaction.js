/* [INPUT]: inspector 的部位分组、lab 关节轨迹、工作台相机与控件
[OUTPUT]: bindInteraction、drawJointPreview、syncRange、syncBenchRanges
[POS]: 三维关节预览与控件状态同步
[PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md */
const jointMarks=document.createElement('div');
jointMarks.id='joint-marks';
jointMarks.setAttribute('aria-hidden','true');
let jointSource=null;
const projectionPoint=new T.Vector3();

function previewJoints(row){
  if(jointSource===row)return;
  jointSource=row;
  jointMarks.replaceChildren();
  if(!row)return;
  const joints=row.matches('.dist-row')
    ? RJ.filter(j=>jointRegions[row.dataset.region].test(j.key))
    : [jointByName[traces[row.dataset.studyJoint][0]]];
  for(const j of joints){
    const dot=document.createElement('i');
    dot.anchor=j.frame;
    jointMarks.append(dot);
  }
  needsFrame=true;
}

function drawJointPreview(){
  if(!jointSource)return;
  if(!jointSource.isConnected||!jointSource.getClientRects().length)return previewJoints(null);
  const {left,top,width,height}=canvas.getBoundingClientRect();
  for(const dot of jointMarks.children){
    const p=dot.anchor.getWorldPosition(projectionPoint).project(camera);
    dot.hidden=Math.max(Math.abs(p.x),Math.abs(p.y),Math.abs(p.z))>1;
    dot.style.transform='translate('+(left+(1+p.x)*width/2)+'px,'+(top+(1-p.y)*height/2)+'px)';
  }
}

function syncRange(input){
  const min=Number(input.min||0),max=Number(input.max||100);
  const percent=(input.valueAsNumber-min)/(max-min)*100+'%';
  if(input.style.getPropertyValue('--progress')!==percent)input.style.setProperty('--progress',percent);
}
const benchRanges=bench.getElementsByTagName('input');
function syncBenchRanges(){
  for(const input of benchRanges)if(input.type==='range')syncRange(input);
}

function bindInteraction(){
  document.body.append(jointMarks);
  const rowFor=node=>node?.closest?.('.dist-row,[data-study-joint]');
  for(const type of ['pointerover','focusin'])ins.addEventListener(type,event=>{
    const row=rowFor(event.target);
    if(row)previewJoints(row);
  });
  for(const type of ['pointerout','focusout'])ins.addEventListener(type,event=>{
    if(jointSource&&rowFor(event.target)===jointSource&&rowFor(event.relatedTarget)!==jointSource)previewJoints(null);
  });
  ins.addEventListener('scroll',()=>previewJoints(null));
  const modes=$('#modes');
  function positionMode(){
    const active=modes.querySelector('[aria-pressed=true]');
    if(!active||!active.offsetWidth)return;
    modes.style.setProperty('--offset',active.offsetLeft+'px');
    modes.style.setProperty('--size',active.offsetWidth+'px');
  }
  const resizeModes=new ResizeObserver(positionMode);
  for(const el of [modes,...modes.children])resizeModes.observe(el);
  new MutationObserver(positionMode).observe(modes,{subtree:true,attributeFilter:['aria-pressed']});
}
