/* [INPUT]: scene.js 的 Three.js、线性色彩和外部输入轴角度
[OUTPUT]: createDrive 提供七组传动零件、双层绕组、共享车削纹理、轴向分层间距与减速运动
[POS]: 结构实验的单级行星传动几何、材质与实例批次
[PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md */
function createDrive() {
  const tau = 2 * Math.PI;
  const root = new T.Group();
  const parts = ['driver', 'stator', 'rotor', 'sun', 'planets', 'ring', 'carrier'].map((name,index)=>{
    const p = new T.Group();
    p.name = name;
    p.userData.index = index;
    root.add(p);
    return p;
  });
  const [board, stator, rotor, sun, planets, ring, carrier] = parts;
  const steel=0xa0afbe, bright=0xe7eff7, gunmetal=0x42536b, black=0x111b28;
  const amber=0xfab047, mint=0x5dedd1, copper=0xb9461b, pcb=0x06554a;
  const brass=0xe09b48, enamel=0xe37638, north=0x38749c, south=0xb94233;
  // Metalness and roughness are visual presets, not measured G1 finishes.
  const finishes=new Map([
    [steel,[.76,.39]], [bright,[.83,.23]], [gunmetal,[.68,.34]],
    [black,[.15,.47]], [pcb,[.11,.36]], [mint,[.08,.30]],
    [copper,[.78,.28]], [enamel,[.72,.23]], [brass,[.75,.26]],
    [amber,[.60,.29]], [north,[.45,.34]], [south,[.45,.34]]
  ]);
  // Planar extrusion caps receive fine, concentric tool marks. Mipmaps suppress
  // shimmer when zooming out. Red stores tool depth, green stores roughness.
  const resolution=512;
  const pixels=new Uint8Array(resolution*resolution*4);
  for(let i=0;i<pixels.length;i+=4){
    const x=i/4%resolution, y=Math.floor(i/4/resolution);
    const r=Math.hypot(x+.5-resolution/2,y+.5-resolution/2);
    const feed=1.91*r+.35*Math.sin(.21*r);
    const grain=Math.sin(5*x+7*y)*Math.cos(2*y-x);
    pixels[i]=128+67*Math.cos(feed)+16*grain;
    pixels[i+1]=193+39*Math.sin(feed)+16*Math.sin(.22*r)+6*grain;
    pixels[i+3]=255;
  }
  const finishMap=new T.DataTexture(pixels,resolution,resolution,T.RGBAFormat);
  finishMap.generateMipmaps=true;
  finishMap.minFilter=T.LinearMipmapLinearFilter;
  finishMap.magFilter=T.LinearFilter;
  finishMap.needsUpdate=true;
  const turning={roughnessMap:finishMap,bumpMap:finishMap,bumpScale:.002};
  const materials = parts.map(()=>new Map());
  const boxes = new Map();
  const cylinders = new Map();
  const sleeves = new Map();
  const each = (count, fn) => {
    for(let i=0; i<count; i++) fn(i*tau/count,i);
  };
  // All profiles live in the YZ plane. Positive X points toward the output.
  function shapeGeometry(profile, depth, bevel=.005, bevelSegments=2){
    const geo = new T.ExtrudeGeometry(profile,{
      depth:depth-2*bevel, curveSegments:40,
      bevelEnabled:bevel>0, bevelSegments, bevelSize:bevel, bevelThickness:bevel
    });
    geo.translate(0,0,bevel-depth/2).rotateY(Math.PI/2).rotateX(Math.PI/2);
    const {position,uv}=geo.attributes;
    for(let i=0;i<position.count;i++){
      uv.setXY(i,.5+position.getY(i)/3.4,.5+position.getZ(i)/3.4);
    }
    return geo;
  }
  function circle(r, y=0, z=0){
    const shape = new T.Shape();
    shape.absarc(y,z,r,0,tau,false);
    return shape;
  }
  function mount(group, geometry, color, x, y=0, z=0, angle=0){
    const index = group.userData.index;
    const palette = materials[index];
    if(!palette.has(color)){
      const [metalness,roughness]=finishes.get(color) || [.48,.35];
      palette.set(color,new T.MeshStandardMaterial({
        color:lin(color), metalness, roughness,
        ...([steel,bright,gunmetal,amber,brass].includes(color)?turning:{})
      }));
    }
    const m = new T.Mesh(geometry, palette.get(color));
    m.position.set(x,y,z);
    m.rotation.x = angle;
    m.userData.index = index;
    group.add(m);
    return m;
  }
  function box(group,color,x,r,a,depth,height,width){
    const key = [depth,height,width].join();
    if(!boxes.has(key)) boxes.set(key, new T.BoxGeometry(depth,height,width));
    return mount(group,boxes.get(key),color,x,r*Math.cos(a),r*Math.sin(a),a);
  }
  function cylinder(group,color,x,r,depth,y=0,z=0,sides=48){
    const key = [r,depth,sides].join();
    if(!cylinders.has(key)) cylinders.set(key,new T.CylinderGeometry(r,r,depth,sides).rotateZ(Math.PI/2));
    return mount(group,cylinders.get(key),color,x,y,z);
  }
  function sleeve(group,color,x,outer,inner,depth,bevel=.005,y=0,z=0){
    const key=[outer,inner,depth,bevel].join();
    if(!sleeves.has(key)){
      const profile=circle(outer);
      profile.holes.push(circle(inner));
      sleeves.set(key,shapeGeometry(profile,depth,bevel));
    }
    return mount(group,sleeves.get(key),color,x,y,z);
  }
  function bolts(group,x,r,count,radius){
    each(count,a=>{
      const y=r*Math.cos(a), z=r*Math.sin(a);
      cylinder(group,black,x-.012,radius*1.16,.014,y,z,24);
      cylinder(group,bright,x,radius,.038,y,z,24);
      cylinder(group,black,x+.020,radius*.56,.006,y,z,6);
    });
  }

  // Driver board, annular sensor trace, switching devices and connector pins.
  const boardShape=circle(1.36);
  boardShape.holes.push(circle(.255));
  each(6,a=>boardShape.holes.push(circle(.061,1.245*Math.cos(a),1.245*Math.sin(a))));
  mount(board,shapeGeometry(boardShape,.084),pcb,0);
  sleeve(board,amber,.046,.389,.356,.008,0);
  sleeve(board,mint,.046,1.16,1.15,.007,0);
  each(36,a=>box(board,brass,.046,.433,a,.006,.05,.017));
  each(6,a=>{
    const b=a+tau/12;
    sleeve(board,brass,.046,.098,.061,.008,0,1.245*Math.cos(a),1.245*Math.sin(a));
    box(board,black,.115,.87,b,.14,.36,.285);
    for(const offset of [-.13, .13]) box(board,steel,.187,.87+offset,b,.012,.034,.225);
    box(board,amber,.048,.555,b,.008,.31,.035);
    box(board,black,.108,.62,a,.128,.22,.22);
    box(board,bright,.073,1.01,a,.062,.13,.19);
    for(const side of [-1,1]){
      for(const offset of [-.066,-.022,.022,.066]){
        const pin=box(board,steel,.072,.62+offset,a,.048,.023,.064);
        pin.position.y-=side*.135*Math.sin(a);
        pin.position.z+=side*.135*Math.cos(a);
      }
      box(board,brass,.046,.85,a+side*.12,.006,.17,.019);
    }
    box(board,gunmetal,.109,1.01,a,.013,.08,.192);
    box(board,mint,.187,.87,b,.009,.017,.098);
  });
  for(const a of [0,Math.PI]){
    box(board,amber,.135,1.23,a+.28,.205,.21,.34);
    for(const dz of [-.08,.08]){
      cylinder(board,black,.241,.057,.015,1.23*Math.cos(a+.28),1.23*Math.sin(a+.28)+dz,16);
    }
  }

  // Tooth windings loop around radial iron cores. The rotor fits inside the stator.
  // Separate electrical parts share the parent pick ID in the knee assembly.
  function subgroup(parent){
    const g=new T.Group();
    g.userData.index=parent.userData.index;
    parent.add(g);
    return g;
  }
  const windings=subgroup(stator),magnets=subgroup(rotor);
  sleeve(stator,gunmetal,0,1.48,1.26,1.15);
  for(const x of [-.54,.54]) sleeve(stator,steel,x,1.51,1.27,.082);
  for(let i=-5;i<=5;i++) sleeve(stator,black,i*.083,1.483,1.475,.014,.001);
  sleeve(stator,bright,.585,1.485,1.455,.01,.002);
  bolts(stator,.598,1.365,12,.044);
  // Continuous rounded turns around each tooth. The return layer sits half
  // a pitch lower, nested between the wires of the first layer.
  const wireRadius=.021, pitchWire=.044;
  function coilLayer(outer){
    const span=outer?7:8;
    const x=.535+(outer?pitchWire:0), z=.157+(outer?pitchWire:0);
    const bend=outer ? .112 : .068;
    const path=new T.Curve();
    path.getPoint=(t,point=new T.Vector3())=>{
      const quadrant=t*span*4, corner=Math.floor(quadrant);
      const a=(corner+Math.min(1,(quadrant-corner)*2))*Math.PI/2;
      const along=Math.max(0,2*(quadrant-corner)-1);
      const center=axis=>T.MathUtils.lerp(Math.sign(axis((corner+.5)*Math.PI/2)),
        Math.sign(axis((corner+1.5)*Math.PI/2)),along);
      const radial=outer?7.5-t*span:t*span;
      return point.set((x-bend)*center(Math.cos)+bend*Math.cos(a),
        .883+radial*pitchWire,(z-bend)*center(Math.sin)+bend*Math.sin(a));
    };
    // Keep samples concentrated on the four bends instead of the straight runs.
    path.getPointAt=path.getPoint;
    path.getTangentAt=path.getTangent;
    return new T.TubeGeometry(path,span*32,wireRadius,8,false);
  }
  const innerWire=coilLayer(false),outerWire=coilLayer(true);
  each(12,a=>{
    box(stator,steel,0,1.046,a,1.025,.457,.267);
    box(stator,gunmetal,0,.832,a,1.044,.073,.384);
    mount(windings,innerWire,copper,0,0,0,a);
    mount(windings,outerWire,enamel,0,0,0,a);
  });
  sleeve(rotor,gunmetal,0,.64,.195,1.005);
  sleeve(rotor,steel,.48,.578,.196,.084);
  sleeve(rotor,bright,.43,.19,.105,2.12);
  sleeve(rotor,black,.53,.449,.218,.022);
  sleeve(rotor,bright,.546,.284,.256,.012,.002);
  each(14,(a,i)=>{
    box(magnets,i%2?north:south,0,.688,a,.983,.104,.276);
  });
  for(const x of [-.465,.465]) sleeve(rotor,steel,x,.762,.755,.052,.002);
  bolts(rotor,.556,.34,6,.049);
  box(rotor,mint,.529,.53,0,.02,.07,.135);

  // Involute sections share a module and a pressure angle; the tooth roots are simplified.
  const teeth=12, ringTeeth=36, modulePitch=.07, pressure=Math.PI/9;
  // ExtrudeGeometry expands each flank by its bevel. Reserve this width in
  // the involute so the two flanks still clear one another at pitch radius.
  const toothBevel=.003, relief=.002+toothBevel/Math.cos(pressure);
  const orbit = teeth*modulePitch;
  const reduction=1+ringTeeth/teeth;
  function gearProfile(count,internal){
    const profile=new T.Shape();
    const pitch=count*modulePitch/2;
    const base=pitch*Math.cos(pressure);
    const sign=internal?-1:1;
    const tip=pitch+sign*modulePitch;
    const foot=pitch-sign*1.25*modulePitch;
    const involute=phi=>Math.tan(phi)-phi;
    const edge=r=>Math.PI/(2*count)-relief/pitch+
      sign*(involute(pressure)-involute(Math.acos(Math.min(1,base/r))));
    const start=internal?foot:Math.max(base,foot);
    const flank=Array.from({length:9},(_,j)=>start+(tip-start)*j/8);
    const step=(a,r)=>profile.lineTo(r*Math.cos(a),r*Math.sin(a));
    profile.moveTo(foot*Math.cos(-edge(foot)),foot*Math.sin(-edge(foot)));
    each(count,(center,i)=>{
      if(i)step(center-edge(foot),foot);
      for(const r of flank) if(r!==foot)step(center-edge(r),r);
      step(center,tip);
      for(const r of flank.slice().reverse())step(center+edge(r),r);
      if(start!==foot)step(center+edge(foot),foot);
      step(center+Math.PI/count,foot);
    });
    profile.closePath();
    return profile;
  }
  function pinion(hole,relieved=false){
    const shape=gearProfile(teeth,false);
    shape.holes.push(circle(hole));
    if(relieved) each(3,a=>{
      const phase=a+Math.PI/3;
      shape.holes.push(circle(.036,.255*Math.cos(phase),.255*Math.sin(phase)));
    });
    return shapeGeometry(shape,.48,toothBevel,1);
  }
  mount(sun,pinion(.194),amber,0);
  sleeve(sun,gunmetal,.25,.271,.197,.025,.002);
  sleeve(sun,bright,.263,.225,.197,.008,.001);
  sleeve(sun,brass,.244,.313,.298,.01,.001);
  box(sun,mint,.265,.236,0,.009,.059,.048);
  const planetGeometry=pinion(.129,true);
  const wheels=[];
  each(3,a=>{
    const wheel=new T.Group();
    wheel.userData.index=planets.userData.index;
    wheel.position.set(0,orbit*Math.cos(a),orbit*Math.sin(a));
    planets.add(wheel);
    wheels.push(wheel);
    mount(wheel,planetGeometry,steel,0);
    sleeve(wheel,gunmetal,.246,.198,.127,.022,.002);
    sleeve(wheel,bright,.259,.193,.177,.009,.001);
    sleeve(wheel,brass,.259,.147,.125,.009,.001);
    sleeve(wheel,gunmetal,.243,.319,.309,.008,.001);
    box(wheel,0x195b86,.246,.259,0,.014,.093,.035);
  });
  const internal=circle(1.627);
  internal.holes.push(gearProfile(ringTeeth,true));
  each(12,a=>internal.holes.push(circle(.055,1.494*Math.cos(a),1.494*Math.sin(a))));
  mount(ring,shapeGeometry(internal,.575,toothBevel,1),steel,0);
  for(const x of [-.263,.263])sleeve(ring,steel,x,1.66,1.59,.059);
  for(const x of [-.15,0,.15])sleeve(ring,black,x,1.631,1.624,.029,.001);
  each(12,a=>{
    sleeve(ring,bright,.292,.075,.056,.012,.001,1.494*Math.cos(a),1.494*Math.sin(a));
  });
  each(72,(a,i)=>{
    if(i%6!==0)box(ring,steel,.291,1.548,a,.008,i%3===0?.065:.026,.011);
  });
  sleeve(ring,black,.295,1.418,1.383,.018);
  box(ring,mint,.299,1.505,Math.PI/12,.014,.135,.042);

  // A narrow, open spider leaves the tooth engagement visible in axial view.
  sleeve(carrier,steel,0,.46,.19,.18);
  sleeve(carrier,bright,.145,.39,.19,.136);
  sleeve(carrier,gunmetal,.224,.34,.194,.026);
  sleeve(carrier,bright,.237,.213,.195,.014,.002);
  sleeve(carrier,black,.098,.444,.417,.016,.002);
  sleeve(carrier,steel,.205,.38,.354,.019,.002);
  bolts(carrier,.247,.271,6,.042);
  each(3,a=>{
    const y=orbit*Math.cos(a),z=orbit*Math.sin(a);
    box(carrier,steel,0,.608,a,.176,.502,.21);
    box(carrier,gunmetal,.092,.621,a,.008,.29,.059);
    cylinder(carrier,steel,0,.169,.18,y,z);
    sleeve(carrier,bright,.097,.163,.123,.019,.002,y,z);
    cylinder(carrier,gunmetal,-.28,.118,.79,y,z);
    cylinder(carrier,bright,.122,.092,.032,y,z);
    cylinder(carrier,black,.142,.051,.015,y,z,6);
  });
  box(carrier,mint,.102,.595,0,.014,.20,.055);

  // Each rigid body owns its batches. The three planets keep their independent
  // frames, and every picked instance still resolves to its teaching group.
  function batchRepeatedMeshes(group){
    const batches=new Map();
    for(const mesh of group.children){
      if(!mesh.isMesh)continue;
      const key=mesh.geometry.id+':'+mesh.material.id;
      if(!batches.has(key))batches.set(key,[]);
      batches.get(key).push(mesh);
    }
    for(const items of batches.values()){
      if(items.length<2)continue;
      const first=items[0];
      const batch=new T.InstancedMesh(first.geometry,first.material,items.length);
      batch.userData.index=group.userData.index;
      items.forEach((item,i)=>{
        item.updateMatrix();
        batch.setMatrixAt(i,item.matrix);
        group.remove(item);
      });
      batch.instanceMatrix.needsUpdate=true;
      group.add(batch);
    }
  }
  [...parts,...wheels,windings,magnets].forEach(batchRepeatedMeshes);

  const assembled=[-1.39,-.534,-.534,.7,.7,.7,1.123];
  const exploded=[-5.25,-3.48,-1.48,.27,1.66,3.3,5.08];
  const clearance=assembled.slice(1).map((x,i)=>exploded[i+1]-exploded[i]-(x-assembled[i]));
  let lastSelection=-1;
  function update(spread,angle,selected=-1,gaps=null){
    const output=angle/reduction;
    // Open each interface independently while preserving axial order.
    let travel=0;
    const center=gaps?gaps.reduce((sum,t,i)=>sum+t*clearance[i],0)/2:0;
    parts.forEach((part,i)=>{
      if(gaps&&i)travel+=gaps[i-1]*clearance[i-1];
      part.position.x=assembled[i]+(gaps?travel-center:spread*(exploded[i]-assembled[i]));
      if(lastSelection!==selected){
        for(const mat of materials[i].values())mat.emissive.copy(lin(i===selected?0x007f75:0));
      }
    });
    lastSelection=selected;
    rotor.rotation.x=sun.rotation.x=angle;
    planets.rotation.x=carrier.rotation.x=output;
    // Opposite spin in the carrier frame, with half a tooth of initial phase offset.
    for(const wheel of wheels)wheel.rotation.x=Math.PI/teeth-(angle-output);
  }
  update(0,0);
  return {root,parts,update,reduction,turning,motor:{stator,windings,magnets,rotor}};
}
