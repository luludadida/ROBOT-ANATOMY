/* [INPUT]: Three.js、主渲染器、足底边界与关节世界坐标
[OUTPUT]: 棚拍反射、动态足底接触阴影、部件导览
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

// Three samples per sole let heel and forefoot lift independently during a step.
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
      for(const fraction of [1/6,.5,5/6]){
        const local=new T.Vector3(box.min.x+(box.max.x-box.min.x)*fraction,(box.min.y+box.max.y)/2,box.min.z);
        const patch=new T.Mesh(plane,new T.MeshBasicMaterial({
          color:lin(0x192840),map,transparent:true,depthWrite:false,toneMapped:false
        }));
        patch.renderOrder=1;
        floor.add(patch);
        patches.push({link,local,width,patch});
      }
    },
    update(){
      for(const {link,local,width,patch} of patches){
        position.copy(local).applyMatrix4(link.matrixWorld);
        const height=Math.max(0,position.y);
        // The floor rotates by -90° about X. Its local Y axis points along world -Z.
        patch.position.set(position.x,-position.z,.0005);
        patch.visible=height<width*2;
        patch.scale.setScalar(width*2.85+height);
        patch.material.opacity=.32*Math.exp(-3*height/width);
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
function buildTour(){
  const host=$('#tour');
  host.innerHTML='<svg width="100%" height="100%">'+tourPoints.map(()=>'<g><path/><circle r="4"/></g>').join('')+'</svg>';
  tourPoints.forEach(([kind,id,cn,en],i)=>{
    const button=document.createElement('button');
    button.innerHTML=`<small>0${i+1}</small>${tr(cn,en)}`;
    button.onclick=async()=>{
      if(kind==='sensor') {
        state.layers.skeleton.sensors=true;
        await setMode('skeleton');
      }
      select({kind,id});
    };
    const mark=host.querySelectorAll('g')[i];
    const highlight=()=>mark.classList.toggle('highlight',button.matches(':hover,:focus-visible'));
    for(const event of ['pointerenter','pointerleave','focus','blur'])button.addEventListener(event,highlight);
    host.appendChild(button);
  });
  needsFrame=true;
}
function drawTour(){
  const host=$('#tour');
  const w=canvas.clientWidth,h=canvas.clientHeight;
  host.hidden=state.mode!=='real'||!!state.sel||ins.hidden||lab.active||state.labels||
    !$('#pose').hidden||w<590||h<510||controls.autoRotate||explode>0;
  if(host.hidden)return;
  const x0=Math.max(137,w*.22);
  const buttons=host.querySelectorAll('button');
  const marks=host.querySelectorAll('g');
  tourPoints.forEach(([kind,id],i)=>{
    const obj=kind==='sensor'?linkObj[id]:jointByName[id].frame;
    const v=obj.getWorldPosition(_v).project(camera);
    const x=w*(1+v.x)/2,y=h*(1-v.y)/2;
    const row=h*(.19+.125*i);
    const hide=x<x0+30||x>w-100||y<75||y>h-50||Math.abs(v.z)>1;
    buttons[i].hidden=hide;
    marks[i].style.display=hide?'none':'';
    if(hide)return;
    buttons[i].style.transform=`translate(${x0}px,${row}px) translate(-100%,-50%)`;
    const [line,dot]=marks[i].children;
    line.setAttribute('d',`M${x0+9} ${row}H${x0+(x-x0)*.56} L${x} ${y}`);
    dot.setAttribute('cx',x);dot.setAttribute('cy',y);
  });
}
