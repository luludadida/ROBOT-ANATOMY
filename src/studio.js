/* [INPUT]: Three.js、主渲染器、足底边界、站姿与实时关节世界坐标、行走状态
[OUTPUT]: 棚拍反射、分层足底接触阴影、行走时固定文字并跟踪关节的双语导览
[POS]: 整机和拆解视图共用的展示层
[PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md */
function studioLightMap(){
  const room=new T.RoomEnvironment();
  room.traverse(obj=>{
    if(obj.isMesh && obj.material.isMeshStandardMaterial){
      obj.material.color.setRGB(.36,.39,.44);
    }
  });
  // Long narrow reflections make the curvature of machined edges visible.
  for(const [x,y,z,width,height,intensity,tint] of [
    [6,2,-5,1.6,10,8,0xfafcff],[-5,1,4,.62,9,10,0xbcdcff],
    [4,6,3,7,1.8,5,0xfff3e4],[1,0,-8,.45,8,7,0xe2eeff]
  ]){
    const light=new T.Mesh(new T.PlaneGeometry(width,height),new T.MeshBasicMaterial({
      color:lin(tint).multiplyScalar(intensity),side:T.DoubleSide
    }));
    light.position.set(x,y,z);
    light.lookAt(0,0,0);
    room.add(light);
  }
  const generator=new T.PMREMGenerator(renderer);
  const map=generator.fromScene(room,.025).texture;
  generator.dispose();
  room.dispose();
  return map;
}

// A broad soft shadow remains as the tighter heel and toe contacts lift away.
function createSoleShadows(floor){
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=128;
  const ctx=canvas.getContext('2d');
  const gradient=ctx.createRadialGradient(64,64,0,64,64,64);
  gradient.addColorStop(0,'#fff');
  gradient.addColorStop(.45,'rgba(255,255,255,.55)');
  gradient.addColorStop(1,'rgba(255,255,255,0)');
  ctx.fillStyle=gradient;
  ctx.fillRect(0,0,128,128);
  const map=new T.CanvasTexture(canvas);
  const plane=new T.PlaneGeometry(1,1);
  const patches=[];
  const position=new T.Vector3();
  return {
    addSole(link,box){
      const width=box.max.y-box.min.y;
      for(const [fraction,spread,opacity,falloff] of [
        [.5,5,.16,1.7],[1/6,1.95,.47,6],[.5,2.15,.4,6],[5/6,1.95,.47,6]
      ]){
        const local=new T.Vector3(box.min.x+(box.max.x-box.min.x)*fraction,(box.min.y+box.max.y)/2,box.min.z);
        const patch=new T.Mesh(plane,new T.MeshBasicMaterial({
          color:lin(0x182130),map,transparent:true,depthWrite:false,toneMapped:false
        }));
        patch.renderOrder=1;
        floor.add(patch);
        patches.push({link,local,width,patch,spread,opacity,falloff});
      }
    },
    update(){
      for(const {link,local,width,patch,spread,opacity,falloff} of patches){
        position.copy(local).applyMatrix4(link.matrixWorld);
        const height=Math.max(0,position.y);
        // The floor rotates by -90° about X. Its local Y axis points along world -Z.
        patch.position.set(position.x,-position.z,.0005);
        patch.scale.setScalar(width*spread+height);
        patch.material.opacity=opacity*Math.exp(-falloff*height/width);
        patch.visible=patch.material.opacity>1/255;
      }
    }
  };
}

const tourPoints=[
  ['sensor','d435_link','深度相机','Depth camera'],
  ['joint','right_shoulder_pitch_joint','肩关节','Shoulder'],
  ['joint','right_elbow_joint','肘关节','Elbow'],
  ['joint','right_hip_pitch_joint','髋关节','Hip'],
  ['joint','right_knee_joint','膝关节','Knee']
];
let tourItems=[],tourOnRight=false;
function buildTour(){
  const host=$('#tour');
  host.innerHTML='<svg aria-hidden="true" width="100%" height="100%">'+tourPoints.map(()=>
    '<g><path/><circle class="halo" r="8"/><circle class="dot" r="3.5"/></g>').join('')+'</svg>';
  const marks=host.querySelectorAll('g');
  tourItems=tourPoints.map(([kind,id,cn,en],i)=>{
    const button=document.createElement('button');
    button.innerHTML=`<small>0${i+1}</small><span>${tr(cn,en)}</span>`;
    button.onclick=async()=>{
      if(kind==='sensor') {
        state.layers.skeleton.sensors=true;
        await setMode('skeleton');
      }
      select({kind,id});
    };
    const mark=marks[i];
    const highlight=()=>mark.classList.toggle('highlight',button.matches(':hover,:focus-visible'));
    for(const event of ['pointerenter','pointerleave','focus','blur'])button.addEventListener(event,highlight);
    host.appendChild(button);
    const anchor=kind==='sensor'?linkObj[id]:jointByName[id].frame;
    // First built after grounding the standing pose. Language switches reuse it.
    const standing=tourItems[i]?.standing ?? anchor.getWorldPosition(new T.Vector3());
    return {anchor,standing,kind,id,button,mark,line:mark.firstElementChild,dots:mark.querySelectorAll('circle')};
  });
  needsFrame=true;
}
function drawTour(){
  const host=$('#tour');
  const area=stageBounds();
  const w=canvas.clientWidth,h=canvas.clientHeight;
  const narrow=area.width<540;
  host.hidden=state.mode!=='real'||!!state.sel||(ins.hidden&&!compact())||lab.active||state.labels||
    document.body.classList.contains('focused')||!$('#pose').hidden||
    area.width<300||area.height<395||explode>0||spreadAmount>0;
  if(host.hidden)return;
  // Keep the rail on the near side of the right limbs. Hysteresis avoids
  // alternating sides when the camera rests close to a profile view.
  const {x:forward,z:lateral}=camera.getWorldDirection(_v);
  if(Math.abs(forward)>.12)tourOnRight=forward>0;
  const sign=tourOnRight?-1:1;
  const inset=narrow?Math.min(118,area.width*.29):Math.max(tourOnRight?210:154,area.width*.5-228);
  host.classList.toggle('compact-tour',narrow);
  const rail=tourOnRight?area.right-inset:area.left+inset;
  const visible=[];
  for(const item of tourItems){
    const {kind,anchor,standing}=item;
    const v=anchor.getWorldPosition(_v).project(camera);
    // Project a stable rail through the current camera, keeping the live tip.
    item.tipX=w*(1+v.x)/2;item.tipY=h*(1-v.y)/2;
    if(anim.loop==='walk')v.copy(standing).project(camera);
    const x=w*(1+v.x)/2,y=h*(1-v.y)/2;
    const farSide=kind==='sensor'?forward>.18:lateral>.82;
    const hide=farSide||Math.abs(v.z)>1||sign*(x-rail)<(narrow?18:30)||
      x<area.left+10||x>area.right-10||y<area.top+10||y>area.bottom-10||
      visible.some(p=>Math.hypot(x-p.x,y-p.y)<18);
    if(item.button.hidden!==hide){
      item.button.hidden=hide;
      item.mark.style.display=hide?'none':'';
    }
    if(hide)continue;
    item.x=x;item.y=y;
    visible.push(item);
  }
  // Solve in screen order without changing keyboard or DOM order.
  visible.sort((a,b)=>a.y-b.y);
  const bottom=area.bottom-28;
  let next=area.top+(narrow?76:126);
  const gap=Math.min(68,(bottom-next)/Math.max(1,visible.length-1));
  visible.forEach(({x,y,tipX,tipY,button,line,dots},i)=>{
    const row=clamp(y,next,bottom-(visible.length-1-i)*gap);
    next=row+gap;
    button.style.transform=`translate(${rail}px,${row}px) translate(${tourOnRight?'0':'-100%'},-50%)`;
    const elbow=rail+(x-rail)*.48;
    line.setAttribute('d',`M${rail+sign*6} ${row}H${elbow}L${tipX} ${tipY}`);
    for(const dot of dots){
      dot.setAttribute('cx',tipX);dot.setAttribute('cy',tipY);
    }
  });
}
