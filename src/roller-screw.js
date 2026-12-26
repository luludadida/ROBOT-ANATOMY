/* [INPUT]: 零件工坊 kit、Three.js 与中英文 tr
[OUTPUT]: buildRollerScrew 返回轴向拆解、旋转联动与直线行程读数
[POS]: 行星滚柱丝杠示意。防转螺母开窗显示滚柱与保持架
[PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md */
function buildRollerScrew(kit){
  const [shaft,left,rollers,right,nut]=['screw','left-cage','rollers','right-cage','nut'].map(name=>kit.part(name));
  const tau=2*Math.PI,leadMM=5,pitch=.12,starts=5,lead=pitch*starts;
  const steel=0xa0afbe,bright=0xe7eff7,dark=0x42536b,black=0x111b28;
  const gold=0xfab047,bronze=0xc67a37,teal=0x147f83,mint=0x5dedd1;
  const pinRadius=.15,shaftRadius=.45,orbitRadius=shaftRadius+pinRadius;
  const count=10;
  function cylinder(r,length,sides=48){
    return new T.CylinderGeometry(r,r,length,sides).rotateZ(-Math.PI/2);
  }
  // Sweep a trapezoidal crest around X. Negative winding advances toward +X.
  function thread(radius,length,ways){
    const vertices=[],indices=[];
    const turns=length/(pitch*ways),steps=Math.ceil(turns*48);
    for(let way=0;way<ways;way++){
      const base=vertices.length/3;
      for(let j=0;j<=steps;j++){
        const angle=tau*(way/ways-turns*j/steps),x=length*(j/steps-.5);
        for(const offset of [-.44,-.13,.13,.44]){
          const r=radius+(Math.abs(offset)<.2?.027:-.032);
          vertices.push(x+offset*pitch,r*Math.cos(angle),r*Math.sin(angle));
        }
        if(j===steps)continue;
        for(let k=0;k<3;k++){
          const a=base+4*j+k;
          indices.push(a,a+1,a+4,a+4,a+1,a+5);
        }
      }
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  }
  // The removed sector faces the default oblique view.
  function sector(outer,inner,length){
    const a=2.54,b=tau+.22;
    const profile=new T.Shape();
    profile.absarc(0,0,outer,a,b,false);
    profile.absarc(0,0,inner,b,a,true);
    profile.closePath();
    const bevel=.009;
    const geo=new T.ExtrudeGeometry(profile,{
      depth:length-2*bevel,curveSegments:48,bevelEnabled:true,
      bevelSegments:2,bevelSize:bevel,bevelThickness:bevel
    });
    return geo.translate(0,0,bevel-length/2).rotateY(Math.PI/2).rotateX(Math.PI/2);
  }
  kit.mesh(shaft,cylinder(shaftRadius-.03,4.14),dark);
  kit.mesh(shaft,thread(shaftRadius,4,starts),bright);
  for(const side of [-1,1]){
    kit.mesh(shaft,cylinder(.32,.45),steel,side*2.275);
    kit.ring(shaft,.365,.318,.09,gold,side*2.12);
    kit.ring(shaft,.33,.318,.035,dark,side*2.4);
    kit.mesh(shaft,cylinder(.125,.008,6),black,side*2.502);
    kit.mesh(shaft,new T.BoxGeometry(.29,.04,.1),gold,side*2.34,.31);
  }

  // Identical rollers share meshes' geometries. Axial journals enter the two cages.
  const core=cylinder(pinRadius-.03,1.46),crest=thread(pinRadius,1.34,1);
  const journal=cylinder(.068,.14,24),socket=cylinder(.08,.016,24);
  const cap=cylinder(.055,.02,24),slot=new T.BoxGeometry(.023,.018,.08);
  const spinners=[];
  for(const cage of [left,right])kit.ring(cage,.742,.49,.112,teal);
  for(let i=0;i<count;i++){
    const a=i*tau/count,y=orbitRadius*Math.cos(a),z=orbitRadius*Math.sin(a);
    kit.mesh(rollers,core,bronze,0,y,z);
    spinners.push([kit.mesh(rollers,crest,gold,0,y,z),a]);
    for(const side of [-1,1]){
      const cage=side<0?left:right;
      kit.mesh(rollers,journal,steel,.80*side,y,z);
      kit.mesh(cage,socket,black,.059*side,y,z);
      kit.mesh(cage,cap,i===0?mint:bright,.072*side,y,z);
      spinners.push([kit.mesh(cage,slot,dark,.083*side,y,z),a]);
    }
  }
  kit.mesh(nut,sector(1.07,.798,1.98),steel);
  kit.mesh(nut,sector(1.11,1.064,1.22),dark);
  for(const side of [-1,1]){
    kit.mesh(nut,sector(1.11,1.066,.05),mint,.68*side);
    kit.mesh(nut,sector(1.09,.79,.08),dark,.945*side);
  }
  // Sectioned liner grooves indicate the internal thread, without contact solving.
  const groove=sector(.796,.777,.035);
  for(let i=-5;i<=5;i++)kit.mesh(nut,groove,bright,i*pitch);
  kit.mesh(nut,sector(1.35,.8,.16),teal,.81);
  const bore=cylinder(.085,.164,32),lip=cylinder(.108,.162,32);
  for(let i=0;i<6;i++){
    const a=2.88+i*.65,y=1.21*Math.cos(a),z=1.21*Math.sin(a);
    kit.mesh(nut,lip,bright,.81,y,z);
    kit.mesh(nut,bore,black,.81,y,z);
  }

  function update(turns,spread){
    const angle=tau*turns;
    const travel=lead*(turns-1);
    const place=(group,assembled,apart)=>group.position.x=assembled+(apart-assembled)*spread;
    place(shaft,0,-2.97);
    place(left,travel-.822,-.2+travel*.25);
    place(rollers,travel,1.03+travel*.25);
    place(right,travel+.822,2.26+travel*.25);
    place(nut,travel,3.85+travel);
    shaft.rotation.x=angle;
    // Ideal rolling at the pitch radii. Spin is relative to the orbiting carrier.
    const orbit=angle*shaftRadius/(2*orbitRadius);
    left.rotation.x=right.rotation.x=rollers.rotation.x=orbit;
    const spin=-orbit*orbitRadius/pinRadius;
    for(const [mesh,phase] of spinners)mesh.rotation.x=spin+phase;
  }
  function readout(turns){
    return tr('螺母行程 ','Nut travel ')+(turns*leadMM).toFixed(1)+' mm';
  }
  return {update,readout};
}
