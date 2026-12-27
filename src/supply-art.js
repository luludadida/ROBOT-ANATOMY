/* [INPUT]: 320 × 240 逻辑画布、部件标识、tr 与 mechanisms.js 的 mechanismSpecs
[OUTPUT]: supplyCaption 标识图中部位。drawSupplyArt 绘制执行器部件和测力传感器缩图
[POS]: 产业链与部件实验室共用的静态绘图层。径向剖面展示传动与感知，纵剖面区分丝杠接触形式
[PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md */
function supplyCaption(id){
  return {
    planetary:tr('中央蓝色齿轮是太阳轮','The blue center gear is the sun gear'),
    harmonic:tr('蓝色薄壁齿圈是柔轮','The thin blue gear is the flexspline'),
    motor:tr('铜色部分是定子绕组','Copper indicates the stator windings'),
    encoder:tr('光学码盘示意 · 上方是读头','Optical disc example · read head at top'),
    bearing:tr('深沟球轴承示意 · 钢球位于内外圈之间','Deep groove bearing · balls between the rings'),
    roller:tr('蓝色带螺纹的滚柱传递载荷','Blue threaded rollers carry the load'),
    ball:tr('蓝色钢球沿回流通道循环','Blue balls circulate through the return path')
  }[id];
}
function drawSupplyArt(c,id){
  const {PI,sin,cos}=Math,turn=2*PI;
  const ink='#243950',edge='#526980',light='#f8fcff',blue='#1662ce',voidColor='#14273b';
  function gradient(g,colors){
    colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));
    return g;
  }
  function brushed(r){
    return gradient(c.createLinearGradient(-r,-r,r,r),
      ['#68859e','#f7fbff','#b6c9db','#8198ac','#dfeafa','#fff','#6f889d']);
  }
  function cylinder(y,r){
    return gradient(c.createLinearGradient(0,y-r,0,y+r),
      ['#4e657e','#b9d0e2','#fff','#c5d6e5','#9bb1c5','#526a83','#334c65','#dbe7f4']);
  }
  const enamel=gradient(c.createLinearGradient(-42,-68,58,62),['#85c8ff','#266dd6','#134d9b','#508be3']);
  function finish(fill,stroke=edge,width=.75){
    if(fill){c.fillStyle=fill;c.fill('evenodd');}
    if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke();}
  }
  function disk(r,fill,stroke,width,x=0,y=0){
    c.beginPath();c.arc(x,y,r,0,turn);finish(fill,stroke,width);
  }
  function line(x,y,u,v,color,width=1){
    c.beginPath();c.moveTo(x,y);c.lineTo(u,v);finish(null,color,width);
  }
  function box(x,y,w,h,fill,stroke){
    c.beginPath();c.rect(x,y,w,h);finish(fill,stroke);
  }
  function radial(count,offset,draw){
    for(let i=0;i<count;i++){
      c.save();c.rotate(turn*i/count);c.translate(offset,0);draw(i);c.restore();
    }
  }
  function ball(x,y,r,accent=false){
    const g=c.createRadialGradient(x-r*.35,y-r*.47,0,x,y,r);
    disk(r,gradient(g,accent?[light,'#65b5ff',blue,'#093871','#81b3f1']:
      ['#fff','#d4e5f6','#839bb3',ink,'#cbd8e6']),voidColor,.6,x,y);
  }
  function socket(r){
    disk(r,ink,light,.85);disk(r*.8,brushed(r),edge,.5);
    c.beginPath();
    for(let i=0;i<6;i++)c.lineTo(.5*r*cos(turn*i/6),.5*r*sin(turn*i/6));
    c.closePath();finish(voidColor,edge,.5);
  }
  function housing(){
    for(let d=9;d>0;d--)disk(105,d===7?ink:brushed(105),null,0,0,d);
    disk(105,brushed(105),edge);
    disk(103,null,light);disk(94,null,edge);
    radial(12,98.5,()=>socket(3.6));
    disk(92,brushed(92),light);
  }
  function bore(r){
    disk(r+3,brushed(r),ink);disk(r+1,ink,light);
    disk(r,'#f3f5f7',edge,.7,0,3);
  }
  function gear(teeth,r,phase,fill,inward=false,wave=0){
    const height=(inward?-1:1)*r/teeth*1.64;
    c.beginPath();
    for(let i=0;i<teeth;i++){
      for(const [f,h] of [[-.37,-1.2],[-.15,1],[.15,1],[.37,-1.2]]){
        const a=phase+(i+f)*turn/teeth,d=r+height*h+wave*cos(2*a);
        c.lineTo(d*cos(a),d*sin(a));
      }
    }
    c.closePath();finish(fill,ink,2);finish(null,light,.7);
  }
  function planetary(){
    const {sun,ring}=mechanismSpecs[0],planet=(ring-sun)/2,unit=84/ring;
    gear(ring,84,0,voidColor,true);
    c.save();c.rotate(-PI/2);
    radial(3,(sun+planet)*unit,()=>{
      gear(planet,planet*unit,PI/planet,brushed(27));
      disk(20,null,light);disk(19,null,edge);
      radial(6,15,()=>disk(3.1,ink,light,.65));
      disk(9,brushed(9),ink);socket(6);
    });
    c.restore();
    gear(sun,sun*unit,0,enamel);disk(20,null,'#91caff');
    radial(6,16,()=>disk(2.1,'#0e3c78','#7eb6ff',.6));
    bore(8);
  }
  function harmonic(){
    const {rigid,flex}=mechanismSpecs[1];
    function oval(r,fill,stroke){c.beginPath();c.ellipse(0,0,r+5.5,r-5.5,0,0,turn);finish(fill,stroke);}
    gear(rigid,84,PI/rigid,voidColor,true);
    gear(flex,78.5,0,enamel,false,5.5);
    oval(71,null,'#88beff');oval(68,voidColor,light);
    for(let i=0;i<36;i++){
      const a=turn*i/36;ball(68*cos(a),57*sin(a),4.6);
    }
    oval(57,brushed(58),light);oval(53,null,edge);
    radial(2,40,()=>socket(7));
    c.rotate(PI/2);radial(2,32,()=>disk(6,ink,light));c.rotate(-PI/2);
    bore(18);
  }
  function motor(){
    disk(88,ink,edge);
    const copper=gradient(c.createLinearGradient(65,0,87,0),['#ae6338','#ffd3a0','#c3753f','#99512e']);
    radial(18,0,()=>{
      box(65,-10,23,20,copper,ink);
      for(let i=68;i<88;i+=3)line(i,-10,i,10,'#ffdda4',.75);
      box(63,-3,26,6,brushed(20));box(62,-9,3,18,'#adbed0');
    });
    disk(60,voidColor);disk(57,brushed(52));
    radial(16,0,i=>box(45,-8,12,16,i%2?enamel:'#c6d8e6',ink));
    disk(44,brushed(44),ink);radial(8,37,()=>disk(2.7,ink,light));
    bore(27);
  }
  function encoder(){
    disk(89,voidColor,ink);
    radial(120,0,()=>box(74,-.95,13,1.9,'#d4e7fc',null));
    radial(60,0,()=>box(64,-1.6,8,3.2,'#98b9d9',null));
    disk(61,brushed(61),light);disk(54,ink,edge);disk(48,brushed(48),light);
    box(-3,-55,6,8,blue,null);
    radial(6,40,()=>socket(4.3));bore(27);
    box(-17,-108,34,43,enamel,ink);box(-13,-101,26,29,ink,light);
    for(let x=-8;x<=8;x+=4)line(x,-95,x,-78,'#94caff',1.7);
    line(-11,-68,11,-68,light);
  }
  function force(){
    disk(86,voidColor,edge);
    radial(4,0,()=>{
      box(22,-10,66,20,brushed(70),ink);
      box(44,-8,22,16,enamel,light);
    });
    disk(33,brushed(33),light);
    radial(8,24,()=>socket(4));
    bore(12);
  }
  function bearing(){
    disk(88,brushed(88),ink);disk(82,voidColor,light);
    disk(66,null,enamel,16);
    for(let i=0;i<12;i++){
      const a=i*turn/12;ball(66*cos(a),66*sin(a),15.8);
    }
    disk(50,brushed(50),light);disk(45,null,edge);bore(35);
  }
  function screw(rollers){
    c.rotate(-PI/10);
    box(-145,-12,290,24,cylinder(0,12));
    box(-130,-19,260,38,cylinder(0,19),ink);
    const pitch=rollers?10:mechanismSpecs[3].lead*4;
    c.save();c.clip();
    for(let x=-130;x<=130;x+=pitch){
      c.beginPath();
      for(let i=-10;i<=10;i++)c.lineTo(x+pitch*i/40,19*sin(PI*i/20));
      finish(null,light,rollers?3:6);finish(null,edge,rollers?2:4);finish(null,ink,.8);
    }
    c.restore();
    for(const sign of [-1,1]){
      c.save();c.scale(1,sign);
      box(-64,20,128,35,cylinder(35,24),ink);
      box(-54,20,108,19,voidColor);
      box(-70,20,12,45,brushed(50),ink);
      box(53,20,10,35,brushed(42),ink);
      for(let x=-50;x<52;x+=5)line(x,54,x+9,40,'#607e9a',.55);
      if(rollers){
        box(-53,20,106,18,enamel,light);
        for(let x=-47;x<47;x+=5){
          line(x,21,x-3,37,ink,2);line(x+1,21,x-2,37,'#89c7ff');
        }
        box(-52,20,6,18,brushed(52));box(46,20,6,18,brushed(52));
      }else{
        for(let i=-2;i<=2;i++)ball(i*pitch+5,26,8,true);
      }
      c.restore();
    }
    if(!rollers){
      c.beginPath();c.moveTo(-35,-26);c.lineTo(-35,-61);c.lineTo(45,-61);c.lineTo(45,-26);
      finish(null,ink,17);finish(null,'#c7dbee',14);finish(null,voidColor,11);
      for(let x=-35;x<=45;x+=10)ball(x,-61,4.6,true);
      for(const x of [-35,45])for(let y=-51;y<=-41;y+=10)ball(x,y,4.6,true);
    }
  }
  c.save();
  c.translate(160,116);
  c.lineJoin='round';c.lineCap='round';
  const linear=id==='roller'||id==='ball';
  c.save();c.shadowColor='#132e5038';c.shadowBlur=18;c.shadowOffsetY=10;
  if(linear){c.rotate(-PI/10);box(-62,-53,124,106,ink,null);}
  else disk(103,ink,null);
  c.restore();
  if(linear)screw(id==='roller');
  else{
    housing();
    ({planetary,harmonic,motor,bearing,encoder,force})[id]();
  }
  c.restore();
}
