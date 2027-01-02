/* [INPUT]: component-kit 的车削端面与环体、Three.js、双语文案和输入圈数
[OUTPUT]: buildStrainWave 提供三组谐波传动、柔性轴承滚动、杯口形变和输出角
[POS]: 固定刚轮、波发生器输入和柔轮输出的教学模型
[PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md */
function buildStrainWave(kit){
  const wave=kit.part('wave-generator');
  const cup=kit.part('flexspline');
  const fixed=kit.part('circular-spline');
  const tau=2*Math.PI,flexTeeth=40,rigidTeeth=42;
  const ratio=(flexTeeth-rigidTeeth)/flexTeeth;
  const steel=0x8296ac,polish=0xe1eaf3,dark=0x273b54;
  const input=0xf3a436,output=0x30cbbd;
  const lift=.09;
  const radial=(r,a)=>[r*Math.cos(a),r*Math.sin(a)];
  // Each tooth has a flat crest and two tapered flanks. The circular spline
  // has a gap at angle zero, opposite the first external tooth.
  const profile=[1,1,0,0,0,0,0,1];
  const count=flexTeeth*profile.length;
  function solid(shape,depth){
    return new T.ExtrudeGeometry(shape,{
      depth:depth-.008,bevelThickness:.004,bevelSize:.004,bevelSegments:2,curveSegments:32
    }).translate(0,0,.004-depth/2).rotateY(Math.PI/2).rotateX(Math.PI/2);
  }
  function annulus(outer,inner,holes,boltCircle,bore){
    const shape=new T.Shape();
    shape.absarc(0,0,outer,0,tau,false);
    function drill(y,z,r){
      const hole=new T.Path();
      hole.absarc(y,z,r,0,tau,true);
      shape.holes.push(hole);
    }
    if(inner)drill(0,0,inner);
    for(let i=0;i<holes;i++)drill(...radial(boltCircle,i*tau/holes),bore);
    return shape;
  }
  const housing=annulus(1.595,0,12,1.465,.072);
  const bore=new T.Path();
  for(let i=0;i<rigidTeeth*profile.length;i++){
    const a=-tau*i/(rigidTeeth*profile.length);
    const p=radial(1.309-.079*profile[(i+4)%profile.length],a);
    if(i)bore.lineTo(...p);else bore.moveTo(...p);
  }
  bore.closePath();
  housing.holes.push(bore);
  kit.turnedMesh(fixed,solid(housing,.46),steel);
  for(const x of [-.235,.235]){
    kit.ring(fixed,1.583,1.562,.01,polish,x);
    kit.ring(fixed,1.354,1.333,.01,dark,x);
  }

  // The cam and two bearing races share the major axis of the input.
  const cam=annulus(.818,.247,6,.57,.122);
  const camMesh=kit.turnedMesh(wave,solid(cam,.45),input);
  camMesh.scale.set(1,1+lift/.818,1-lift/.818);
  kit.ring(wave,.356,.232,.53,dark);
  kit.ring(wave,.316,.245,.55,polish);
  function race(outer,inner,depth,color,x=0){
    const mesh=kit.ring(wave,outer,inner,depth,color,x);
    mesh.scale.set(1,1+lift/outer,1-lift/outer);
  }
  race(.86,.827,.325,steel);
  race(1.021,.983,.325,steel);
  for(const side of [-1,1]){
    race(.854,.839,.007,polish,side*.166);
    race(1.014,.993,.007,polish,side*.166);
  }
  // Instances stay round as their centers follow the elliptical pitch path.
  const ballCount=32,ballRadius=.059,pitch=.921,brass=0xc78e49;
  function row(geometry,color){
    const sample=kit.mesh(wave,geometry,color);
    wave.remove(sample);
    const batch=new T.InstancedMesh(geometry,sample.material,ballCount);
    batch.instanceMatrix.setUsage(T.DynamicDrawUsage);
    wave.add(batch);
    return batch;
  }
  const balls=row(new T.SphereGeometry(ballRadius,16,12),polish);
  const separators=row(new T.BoxGeometry(.126,.083,.029),brass);
  race(.957,.884,.026,brass,.003);
  const transform=new T.Matrix4();
  function rollBearing(angle){
    // First-order cage speed from the two race surface speeds, in cam coordinates.
    const phase=.5*(ratio-1)*(1+ballRadius/pitch)*angle;
    for(let i=0;i<ballCount;i++){
      const a=tau*i/ballCount+phase,b=a+Math.PI/ballCount;
      transform.makeTranslation(-.072,(pitch+lift)*Math.cos(a),(pitch-lift)*Math.sin(a));
      balls.setMatrixAt(i,transform);
      transform.makeRotationX(b).setPosition(-.072,(pitch+lift)*Math.cos(b),(pitch-lift)*Math.sin(b));
      separators.setMatrixAt(i,transform);
    }
    balls.instanceMatrix.needsUpdate=separators.instanceMatrix.needsUpdate=true;
  }
  const pointer=new T.BoxGeometry(.024,.31,.06);
  kit.mesh(wave,pointer,dark,-.237,...radial(.592,tau/12)).rotation.x=tau/12;

  // Axial sections store x, radius, deformation weight and tooth height.
  // The cup tapers to a rigid output flange. Radial deflection is exaggerated.
  const sections=[
    [-.22,1.035,1,0],[-.22,1.109,1,.075],[-.209,1.12,1,.075],
    [.206,1.12,1,.075],[.22,1.109,1,.075],[.22,1.109,1,0],
    [.31,1.108,.87,0],[.54,1.103,.48,0],[.82,1.099,.1,0],
    [1,1.098,0,0],[1,1.028,0,0],[.82,1.028,.1,0],
    [.54,1.032,.48,0],[.31,1.035,.87,0],[.22,1.035,1,0]
  ];
  const shell=new T.BufferGeometry();
  const positions=new T.BufferAttribute(new Float32Array(count*sections.length*3),3);
  const indices=[];
  for(let row=0;row<sections.length;row++){
    const next=(row+1)%sections.length;
    for(let i=0;i<count;i++){
      const j=(i+1)%count;
      const a=row*count+i,b=row*count+j,c=next*count+i,d=next*count+j;
      indices.push(a,b,c,b,d,c);
    }
  }
  shell.setAttribute('position',positions);
  shell.setIndex(indices);
  kit.mesh(cup,shell,0x348991);
  kit.turnedMesh(cup,solid(annulus(1.1,.277,10,.805,.069),.145),steel,1.069);
  kit.ring(cup,1.024,.978,.018,polish,.988);
  kit.ring(cup,.378,.279,.018,dark,.988);
  kit.ring(cup,.613,.275,.132,output,1.203);
  kit.ring(cup,1.061,1.017,.016,polish,1.15);
  kit.mesh(cup,new T.BoxGeometry(.018,.32,.076),output,1.154,...radial(.84,tau/20)).rotation.x=tau/20;
  const witness=kit.mesh(cup,new T.BoxGeometry(.024,.14,.072),output,-.233);
  const directions=Array.from({length:count},(_,i)=>radial(1,tau*i/count));
  let lastTurns;
  function update(turns,spread){
    wave.position.x=-3.6*spread;
    fixed.position.x=3.6*spread;
    if(lastTurns===turns)return;
    lastTurns=turns;
    const angle=tau*turns,relative=angle*(1-ratio);
    wave.rotation.x=angle;
    rollBearing(angle);
    cup.rotation.x=angle*ratio;
    const u=Math.cos(2*relative),v=Math.sin(2*relative);
    for(let i=0;i<count;i++){
      const [y,z]=directions[i];
      // Match the race ellipse at the cup mouth and fade into the rigid flange.
      const cos2=(y*y-z*z)*u+2*y*z*v;
      const rim=sections[0][1];
      const delta=(rim*rim-lift*lift)/Math.sqrt(rim*rim+lift*lift-2*rim*lift*cos2)-rim;
      for(let row=0;row<sections.length;row++){
        const [x,base,weight,tooth]=sections[row];
        const r=base+weight*delta+tooth*profile[i%profile.length];
        positions.setXYZ(row*count+i,x,r*y,r*z);
      }
    }
    witness.position.y=positions.getY(0)+.075;
    positions.needsUpdate=true;
    shell.computeVertexNormals();
    shell.computeBoundingSphere();
  }
  update(0,0);
  return {update,readout:turns=>tr('柔轮 ','Output ')+(turns*360*ratio).toFixed(1)+'°'};
}
