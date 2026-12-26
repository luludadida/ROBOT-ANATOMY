/* [INPUT]: scene.js 的 Three.js、线性色彩和外部输入轴角度
[OUTPUT]: createDrive 返回可拾取的七组零件和拆解、传动、高亮控制
[POS]: 膝关节教学场景的单级行星传动几何与运动学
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
  const steel=0xadc1d2, bright=0xe6eff6, gunmetal=0x49627a, black=0x162436;
  const amber=0xffb347, mint=0x5dedd1, copper=0xda702d, pcb=0x126855;
  const materials = parts.map(()=>new Map());
  const boxes = new Map();
  const cylinders = new Map();
  const each = (count, fn) => {
    for(let i=0; i<count; i++) fn(i*tau/count,i);
  };
  // All profiles live in the YZ plane. Positive X points toward the output.
  function shapeGeometry(profile, depth, bevel=.005){
    const geo = new T.ExtrudeGeometry(profile,{
      depth:depth-2*bevel, curveSegments:40,
      bevelEnabled:bevel>0, bevelSegments:2, bevelSize:bevel, bevelThickness:bevel
    });
    return geo.translate(0,0,bevel-depth/2).rotateY(Math.PI/2).rotateX(Math.PI/2);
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
      const metal = color!==pcb && color!==black && color!==mint;
      palette.set(color,new T.MeshStandardMaterial({
        color:lin(color), metalness:metal ? .55 : .15, roughness:metal ? .32 : .48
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
  function sleeve(group,color,x,outer,inner,depth,bevel=.005){
    const profile=circle(outer);
    profile.holes.push(circle(inner));
    return mount(group,shapeGeometry(profile,depth,bevel),color,x);
  }
  function bolts(group,x,r,count,radius){
    each(count,a=>{
      const y=r*Math.cos(a), z=r*Math.sin(a);
      cylinder(group,steel,x,radius,.038,y,z,20);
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
  each(6,a=>{
    const b=a+tau/12;
    box(board,black,.115,.87,b,.14,.36,.285);
    for(const offset of [-.13, .13]) box(board,steel,.187,.87+offset,b,.012,.034,.225);
    box(board,amber,.048,.555,b,.008,.31,.035);
    box(board,black,.108,.62,a,.128,.22,.22);
    box(board,bright,.073,1.01,a,.062,.13,.19);
  });
  for(const a of [0,Math.PI]){
    box(board,amber,.135,1.23,a+.28,.205,.21,.34);
    for(const dz of [-.08,.08]){
      cylinder(board,black,.241,.057,.015,1.23*Math.cos(a+.28),1.23*Math.sin(a+.28)+dz,16);
    }
  }

  // Tooth windings loop around radial iron cores. The rotor fits inside the stator.
  sleeve(stator,gunmetal,0,1.48,1.26,1.15);
  for(const x of [-.54,.54]) sleeve(stator,steel,x,1.51,1.27,.082);
  for(const x of [-.29,-.12,.05,.22]) sleeve(stator,black,x,1.49,1.471,.037);
  const turnPath = new T.CurvePath();
  const corners = [[-.465,-.177],[.465,-.177],[.555,-.085],[.555,.085],
    [.465,.177],[-.465,.177],[-.555,.085],[-.555,-.085]].map(([x,z])=>new T.Vector3(x,0,z));
  corners.forEach((p,i)=>turnPath.add(new T.LineCurve3(p,corners[(i+1)%corners.length])));
  const turn = new T.TubeGeometry(turnPath,48,.029,8,true);
  each(12,a=>{
    box(stator,steel,0,1.046,a,1.025,.457,.267);
    box(stator,gunmetal,0,.832,a,1.044,.073,.384);
    for(let i=0;i<6;i++){
      const r=.905+i*.061;
      mount(stator,turn,i%2?copper:0xf39449,0,r*Math.cos(a),r*Math.sin(a),a);
    }
  });
  sleeve(rotor,gunmetal,0,.64,.195,1.005);
  sleeve(rotor,steel,.48,.578,.196,.084);
  sleeve(rotor,bright,.43,.19,.105,2.12);
  sleeve(rotor,black,.53,.449,.218,.022);
  each(14,(a,i)=>{
    box(rotor,i%2?0x357eba:0xcc5446,0,.688,a,.983,.104,.276);
  });
  bolts(rotor,.556,.34,6,.049);
  box(rotor,mint,.529,.53,0,.02,.07,.135);

  // Involute sections share a module and a pressure angle; the tooth roots are simplified.
  const teeth=12, ringTeeth=36, modulePitch=.07, pressure=Math.PI/9;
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
    const edge=r=>Math.PI/(2*count)-.002/pitch+
      sign*(involute(pressure)-involute(Math.acos(Math.min(1,base/r))));
    const start=internal?foot:Math.max(base,foot);
    const flank=Array.from({length:7},(_,j)=>start+(tip-start)*j/6);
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
  function pinion(hole){
    const shape=gearProfile(teeth,false);
    shape.holes.push(circle(hole));
    return shapeGeometry(shape,.48,0);
  }
  mount(sun,pinion(.194),amber,0);
  sleeve(sun,gunmetal,.25,.271,.194,.025);
  box(sun,mint,.265,.236,0,.009,.059,.048);
  const planetGeometry=pinion(.129);
  const wheels=[];
  each(3,a=>{
    const wheel=new T.Group();
    wheel.userData.index=planets.userData.index;
    wheel.position.set(0,orbit*Math.cos(a),orbit*Math.sin(a));
    planets.add(wheel);
    wheels.push(wheel);
    mount(wheel,planetGeometry,steel,0);
    sleeve(wheel,gunmetal,.246,.198,.127,.022);
    box(wheel,0x195b86,.246,.259,0,.014,.114,.057);
    each(3,b=>cylinder(wheel,gunmetal,.242,.037,.01,.255*Math.cos(b+Math.PI/3),.255*Math.sin(b+Math.PI/3),16));
  });
  const internal=circle(1.627);
  internal.holes.push(gearProfile(ringTeeth,true));
  each(12,a=>internal.holes.push(circle(.055,1.494*Math.cos(a),1.494*Math.sin(a))));
  mount(ring,shapeGeometry(internal,.575,0),gunmetal,0);
  for(const x of [-.263,.263])sleeve(ring,steel,x,1.66,1.59,.059);
  sleeve(ring,black,.295,1.418,1.383,.018);
  box(ring,mint,.292,1.505,Math.PI/12,.014,.135,.042);

  // A narrow, open spider leaves the tooth engagement visible in axial view.
  sleeve(carrier,steel,0,.46,.19,.18);
  sleeve(carrier,bright,.145,.39,.19,.136);
  sleeve(carrier,gunmetal,.224,.34,.194,.026);
  bolts(carrier,.247,.271,6,.042);
  each(3,a=>{
    const y=orbit*Math.cos(a),z=orbit*Math.sin(a);
    box(carrier,steel,0,.608,a,.176,.502,.21);
    box(carrier,gunmetal,.092,.621,a,.008,.29,.059);
    cylinder(carrier,steel,0,.169,.18,y,z);
    cylinder(carrier,gunmetal,-.28,.118,.79,y,z);
    cylinder(carrier,bright,.122,.092,.032,y,z);
    cylinder(carrier,black,.142,.051,.015,y,z,6);
  });
  box(carrier,mint,.102,.595,0,.014,.20,.055);

  const assembled=[-1.39,-.534,-.534,.7,.7,.7,1.123];
  const exploded=[-5.25,-3.48,-1.48,.27,1.66,3.3,5.08];
  let lastSelection=-1;
  function update(spread,angle,selected=-1){
    const output=angle/reduction;
    parts.forEach((part,i)=>{
      part.position.x=assembled[i]+spread*(exploded[i]-assembled[i]);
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
  return {root,parts,update};
}
