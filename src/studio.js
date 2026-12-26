/* [INPUT]: Three.js、主渲染器与关节世界坐标
[OUTPUT]: 棚拍反射、渐变背景、地面参考环与部件导览
[POS]: 整机和拆解视图共用的展示层
[PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md */
function studioLightMap(){
  const room=new T.RoomEnvironment();
  room.traverse(obj=>{
    if(obj.isMesh && obj.material.isMeshStandardMaterial){
      obj.material.color.setRGB(.38,.44,.52);
    }
  });
  // Long narrow reflections make the curvature of machined edges visible.
  for(const [x,y,z,width,height,intensity,tint] of [
    [6,2,-5,1.2,10,7,0xfafcff],[-5,1,4,.72,9,8,0x9ecfff],
    [4,6,3,7,1.5,5,0xffeed7],[1,0,-8,.42,8,6,0xe0fff8]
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

function studioBackdrop(){
  const c=document.createElement('canvas');
  c.width=1536; c.height=1024;
  const ctx=c.getContext('2d');
  const wash=ctx.createRadialGradient(768,436,15,768,435,862);
  wash.addColorStop(0,'#344d60');
  wash.addColorStop(.46,'#1a2c3d');
  wash.addColorStop(1,'#09121c');
  ctx.fillStyle=wash;
  ctx.fillRect(0,0,c.width,c.height);
  const floor=ctx.createLinearGradient(0,625,0,1024);
  floor.addColorStop(0,'rgba(60,87,108,0)');
  floor.addColorStop(.58,'rgba(91,127,147,.2)');
  floor.addColorStop(1,'rgba(4,11,17,.65)');
  ctx.fillStyle=floor;
  ctx.fillRect(0,625,c.width,399);
  const texture=new T.CanvasTexture(c);
  texture.encoding=T.sRGBEncoding;
  return texture;
}

function referenceDial(){
  const c=document.createElement('canvas');
  c.width=c.height=1024;
  const ctx=c.getContext('2d');
  ctx.translate(512,512);
  const circle=Math.PI*2;
  const fade=ctx.createRadialGradient(0,0,45,0,0,500);
  fade.addColorStop(0,'rgba(28,54,66,.25)');
  fade.addColorStop(.72,'rgba(85,153,171,.2)');
  fade.addColorStop(1,'rgba(50,90,115,0)');
  ctx.fillStyle=fade;
  ctx.fillRect(-512,-512,1024,1024);
  for(const radius of [298,378,446]){
    ctx.beginPath();
    ctx.arc(0,0,radius,0,circle);
    ctx.lineWidth=radius===378?2:1;
    ctx.strokeStyle=radius===378?'#97d1de99':'#89abba70';
    ctx.stroke();
  }
  for(let i=0;i<120;i++){
    ctx.fillStyle=i%10?'#d1e9ef80':'#68ebce';
    ctx.fillRect(384,-1,i%10?8:22,i%10?2:4);
    ctx.rotate(circle/120);
  }
  const texture=new T.CanvasTexture(c);
  texture.encoding=T.sRGBEncoding;
  texture.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
  const dial=new T.Mesh(new T.PlaneGeometry(1.48,1.48),new T.MeshBasicMaterial({
    map:texture,transparent:true,toneMapped:false,depthWrite:false
  }));
  dial.rotation.x=-Math.PI/2;
  dial.position.y=.002;
  return dial;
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
  host.innerHTML='<svg width="100%" height="100%">'+tourPoints.map(()=>'<g><path/><circle r="3.5"/></g>').join('')+'</svg>';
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
    host.appendChild(button);
  });
  needsFrame=true;
}
function drawTour(){
  const host=$('#tour');
  const w=canvas.clientWidth,h=canvas.clientHeight;
  host.hidden=state.mode!=='real'||!!state.sel||ins.hidden||lab.active||state.labels||
    !$('#pose').hidden||w<1050||h<660||controls.autoRotate||explode>0;
  if(host.hidden)return;
  const x0=Math.max(165,w*.23);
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
