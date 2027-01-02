/* [INPUT]: component-kit 的车削面与分组、Three.js、输入圈数与拆解量
[OUTPUT]: buildBearing 提供滚道、保持架、钢球与公转角
[POS]: 部件库的固定外圈深沟球轴承教学模型
[PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md */
function buildBearing(kit){
  const groups=['inner','cage','balls','outer'].map(kit.part);
  const [inner,cage,balls,outer]=groups;
  const pitch=1,radius=.2,count=10,tau=2*Math.PI,brass=0xc78e49;
  // Revolve a circular groove with clearance at the shoulders.
  function race(parent,sign,back){
    const lip=pitch+sign*.1;
    const profile=[[lip+sign*.02,-.31],[lip,-.29]];
    for(let i=-8;i<=8;i++){
      const x=i*.0225;
      profile.push([pitch+sign*(radius-.21+Math.sqrt(.21**2-x*x)),x]);
    }
    profile.push([lip,.29],[lip+sign*.02,.31],[back-sign*.03,.31],
      [back,.28],[back,-.28],[back-sign*.03,-.31],profile[0]);
    if(sign<0)profile.reverse();
    const geo=new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),96).rotateZ(-Math.PI/2);
    kit.turnedMesh(parent,geo,0xa0afbe);
  }
  race(inner,-1,.58);
  race(outer,1,1.47);
  kit.ring(outer,1.39,1.37,.009,0x42536b,.314);
  kit.mesh(inner,new T.BoxGeometry(.012,.19,.045),0x30cbbd,.315,.74);
  for(const x of [-.22,.22])kit.ring(cage,1.067,.933,.03,brass,x);
  const sphere=new T.SphereGeometry(radius,28,18),bridge=new T.BoxGeometry(.42,.117,.12);
  for(let i=0;i<count;i++){
    const a=tau*i/count,b=a+Math.PI/count;
    kit.mesh(balls,sphere,0xe7eff7,0,pitch*Math.cos(a),pitch*Math.sin(a));
    kit.mesh(cage,bridge,brass,0,pitch*Math.cos(b),pitch*Math.sin(b)).rotation.x=b;
  }
  // Fixed outer race, zero contact angle and pure rolling at both contacts.
  const ratio=(1-radius/pitch)/2;
  function update(turns,spread){
    groups.forEach((p,i)=>p.position.x=(i-1.5)*2.1*spread);
    inner.rotation.x=tau*turns;
    cage.rotation.x=balls.rotation.x=inner.rotation.x*ratio;
    for(const ball of balls.children)ball.rotation.x=-balls.rotation.x*(1+pitch/radius);
  }
  return {update,readout:t=>tr('保持架 ','Cage ')+(t*360*ratio).toFixed(0)+'°'};
}
