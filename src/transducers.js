/* [INPUT]: component-kit.js 的分组、车削面与材质工厂，Three.js 和 tr
[OUTPUT]: buildEncoder 与 buildForceSensor 的光栅、应变箔栅、装配与读数
[POS]: X 轴光电增量编码器与十字梁六维力传感器的教学几何
[PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md */
function sensorGeometry(kit,names,centers){
  const parts=names.map(name=>kit.part(name));
  const tau=Math.PI*2;
  const circle=(r,y=0,z=0)=>{
    const path=new T.Shape();
    path.absarc(y,z,r,0,tau,false);
    return path;
  };
  function face(part,shape,depth,color,x=0,diameter=0){
    const bevel=diameter ? .005 : 0;
    const geo=new T.ExtrudeGeometry(shape,{
      depth:depth-2*bevel,curveSegments:18,bevelEnabled:!!bevel,bevelSize:bevel,bevelThickness:bevel,bevelSegments:1
    });
    geo.translate(0,0,bevel-depth/2).rotateY(Math.PI/2).rotateX(Math.PI/2);
    if(!diameter)return kit.mesh(part,geo,color,x);
    return kit.turnedMesh(part,geo,color,x);
  }
  function pad(part,x,r,a,depth,length,width,color){
    const geo=new T.BoxGeometry(depth,length,width).rotateX(a);
    return kit.mesh(part,geo,color,x,r*Math.cos(a),r*Math.sin(a));
  }
  // One batch per repeated feature. The parent owns sectioning and picking.
  function radial(seed,count,phase=0){
    const part=seed.parent;
    seed.updateMatrix();
    const repeated=new T.InstancedMesh(seed.geometry,seed.material,count);
    const transform=new T.Matrix4();
    for(let i=0;i<count;i++){
      transform.makeRotationX(tau*i/count+phase);
      repeated.setMatrixAt(i,transform.multiply(seed.matrix));
    }
    part.remove(seed);
    part.add(repeated);
  }
  function flange(part,outer,inner,pitch,bore,count,thick,color,pcb=false){
    const plate=circle(outer);
    plate.holes.push(circle(inner));
    for(let i=0;i<count;i++){
      const a=tau*(i+.5)/count;
      plate.holes.push(circle(bore,pitch*Math.cos(a),pitch*Math.sin(a)));
    }
    face(part,plate,thick,color,0,pcb?0:outer*2);
    const seat=new T.TorusGeometry(bore+.012,.009,6,24).rotateY(Math.PI/2);
    radial(kit.mesh(part,seat,pcb?0xfab047:0x42536b,thick/2,pitch),count,Math.PI/count);
  }
  function spreadParts(spread){
    parts.forEach((p,i)=>p.position.x=centers[i]*(1-spread)+(i-1.5)*2.4*spread);
  }
  return {parts,tau,circle,face,pad,radial,flange,spreadParts};
}

function buildEncoder(kit){
  const {parts,tau,circle,face,pad,radial,flange,spreadParts}=sensorGeometry(kit,
    ['emitter','codewheel','receiver','hub'],[-.37,0,.37,.69]);
  const [emitter,disk,receiver,hub]=parts;
  const slots=24,pitch=tau/slots,track=1.22;
  const pcb=0x06554a,gold=0xfab047,ink=0x111b28;
  flange(emitter,1.5,.35,1.38,.065,8,.09,pcb,true);
  flange(receiver,.83,.35,.694,.048,6,.09,pcb,true);
  for(const board of [emitter,receiver]){
    radial(pad(board,.076,.546,0,.064,.19,.24,ink),6);
    for(const r of [.417,.689]){
      for(let j=-1;j<=1;j++)radial(pad(board,.055,r,.058*j,.019,.103,.018,gold),6);
    }
  }
  radial(pad(emitter,.05,.935,0,.009,.45,.014,gold),6,.18);
  radial(pad(emitter,.066,1.15,0,.036,.062,.09,ink),6,.18);
  // Two stationary optical channels share the same track, a quarter pitch apart.
  pad(receiver,0,1.04,pitch/8,.09,.66,.34,pcb);
  const indicators=[];
  for(const a of [0,pitch/4]){
    pad(emitter,.087,track,a,.09,.16,.072,gold);
    pad(receiver,-.087,track,a,.09,.16,.072,ink);
    const light=pad(receiver,.07,track,a,.05,.16,.055,0x5dedd1);
    light.material=light.material.clone();
    indicators.push(light);
  }
  const wheel=circle(1.44);
  wheel.holes.push(circle(.29));
  for(let i=0;i<slots;i++){
    const hole=new T.Path(),a=(i-.125)*pitch,b=a+pitch/2;
    hole.absarc(0,0,1.36,a,b,false);
    hole.absarc(0,0,1.07,b,a,true);
    hole.closePath();
    wheel.holes.push(hole);
  }
  face(disk,wheel,.064,0x42536b,0,2.9);
  radial(pad(disk,.034,.956,0,.006,.052,.012,0xe7eff7),slots,.625*pitch);
  kit.ring(disk,.376,.29,.132,0xa0afbe);
  kit.ring(disk,1.035,.994,.072,0xe7eff7);
  pad(disk,.041,.87,0,.015,.32,.051,gold);
  kit.ring(hub,.28,.17,1.42,0xa0afbe,-.66);
  flange(hub,.56,.17,.425,.062,6,.18,0xa0afbe);
  pad(hub,.104,.361,0,.034,.34,.063,gold);
  // The first optical edge lies 1/8 pitch from zero, halfway to the next sample.
  const edgeCount=turns=>Math.round(turns*slots*4);
  const phases=[[1,1],[0,1],[0,0],[1,0]];
  const channel=(turns,index)=>phases[edgeCount(turns)%4][index];
  function update(turns,spread){
    spreadParts(spread);
    disk.rotation.x=hub.rotation.x=turns*tau;
    indicators.forEach((led,i)=>{
      const on=channel(turns,i);
      led.material.color.copy(lin(on?0x5dedd1:ink));
      led.material.emissive.copy(lin(on?0x00b888:0));
    });
  }
  function readout(turns){
    return 'A '+channel(turns,0)+' · B '+channel(turns,1)+' · '+edgeCount(turns)+tr(' 计数',' counts');
  }
  return {update,readout};
}

function buildForceSensor(kit){
  const {parts,tau,flange,pad,spreadParts}=sensorGeometry(kit,
    ['base','flexure','gauges','load'],[-.35,0,.139,.51]);
  const [base,flexure,gauges,load]=parts;
  const steel=0xa0afbe,bright=0xe7eff7,dark=0x42536b;
  flange(base,1.55,1.115,1.36,.085,12,.28,dark);
  kit.ring(base,1.53,1.48,.032,bright,-.147);
  flange(flexure,1.49,1.134,1.36,.085,12,.42,steel);
  const core=kit.ring(flexure,.465,.195,.43,bright);
  const coreRest=core.quaternion.clone();
  kit.ring(load,.437,.195,.36,steel,-.12);
  flange(load,.70,.195,.565,.063,8,.19,bright);
  kit.ring(load,.384,.27,.02,dark,.1);
  kit.ring(load,.689,.668,.014,steel,.098);
  kit.ring(flexure,1.24,1.207,.014,bright,.212);
  pad(load,.105,.476,0,.02,.38,.045,0xfab047);
  for(let i=0;i<4;i++){
    const a=i*tau/4;
    const beam=new T.BoxGeometry(.25,.73,.235,1,16,1).rotateX(a);
    kit.mesh(flexure,beam,steel,0,.79*Math.cos(a),.79*Math.sin(a));
    pad(gauges,0,.812,a,.024,.46,.204,0xd57329);
    // Two termination pads connect the ends of the foil meander to the bridge.
    for(const sign of [-1,1]){
      const terminal=pad(gauges,.018,.815-sign*.186,a,.012,.042,.052,0xfab047);
      terminal.position.y-=sign*.056*Math.sin(a);
      terminal.position.z+=sign*.056*Math.cos(a);
    }
    for(let k=-2;k<=2;k++){
      const foil=pad(gauges,.016,.815,a,.008,.345,.013,0xffde94);
      foil.position.y-=.028*k*Math.sin(a);
      foil.position.z+=.028*k*Math.cos(a);
      if(k<2){
        const bend=pad(gauges,.016,.815+.168*(k%2?1:-1),a,.008,.014,.035,0xffde94);
        bend.position.y-=.028*(k+.5)*Math.sin(a);
        bend.position.z+=.028*(k+.5)*Math.cos(a);
      }
    }
  }
  // Blend the rigid hub displacement into the stationary rim. This is an
  // exaggerated kinematic illustration, with no stiffness or calibration model.
  const deformed=[];
  for(const group of [flexure,gauges])for(const mesh of group.children){
    if(mesh.position.lengthSq()===0)continue;
    const geo=mesh.geometry.clone();
    mesh.geometry=geo;
    const attr=geo.attributes.position;
    const rest=attr.array.slice(),weights=new Float32Array(attr.count);
    for(let i=0;i<attr.count;i++){
      const d=Math.hypot(attr.getY(i)+mesh.position.y,attr.getZ(i)+mesh.position.z);
      const k=Math.max(0,Math.min(1,(1.134-d)/.669));
      weights[i]=k*k*(3-2*k);
    }
    if(weights.some(w=>w>0))deformed.push({mesh,attr,rest,weights});
  }
  const direction=new T.Vector3(),offset=new T.Vector3(),point=new T.Vector3();
  const rotation=new T.Quaternion(),hubOrigin=new T.Vector3(.51,0,0);
  function update(turns,spread,axis=0){
    spreadParts(spread);
    const wave=Math.sin(tau*turns);
    direction.set(0,0,0).setComponent(axis%3,1);
    offset.copy(direction).multiplyScalar(axis<3 ? .095*wave : 0);
    rotation.setFromAxisAngle(direction,axis>=3 ? .17*wave : 0);
    core.position.copy(offset);
    core.quaternion.copy(rotation).multiply(coreRest);
    const x=load.position.x;
    load.quaternion.copy(rotation);
    load.position.copy(hubOrigin).applyQuaternion(rotation).add(offset);
    load.position.x+=x-hubOrigin.x;
    for(const {mesh,attr,rest,weights} of deformed){
      for(let i=0;i<attr.count;i++){
        const u=i*3,w=weights[i];
        point.fromArray(rest,u).add(mesh.position).applyQuaternion(rotation).add(offset).sub(mesh.position);
        attr.setXYZ(i,rest[u]+w*(point.x-rest[u]),rest[u+1]+w*(point.y-rest[u+1]),rest[u+2]+w*(point.z-rest[u+2]));
      }
      attr.needsUpdate=true;
      mesh.geometry.computeVertexNormals();
    }
  }
  function readout(turns,axis=0){
    const amplitude=Math.round(100*Math.sin(tau*turns));
    return ['Fx','Fy','Fz','Mx','My','Mz'][axis]+tr(' 示意 ',' demo ')+(amplitude>0?'+':'')+amplitude+'%';
  }
  return {update,readout};
}
