/* [INPUT]: 320 × 240 逻辑画布、部件标识、tr 与 mechanisms.js 的 mechanismSpecs 与 transmissionFinish
[OUTPUT]: supplyCaption 提供部位说明与传动图例，drawSupplyArt 绘制执行器部件与测力传感器示意图
[POS]: 产业链与部件实验室共用绘图层，展示制动器轴向剖面、关节驱动板、传动剖面和传感器弹性体
[PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md */
function supplyCaption(id,released=false){
  if(id==='planetary'||id==='harmonic'){
    const planetary=id==='planetary';
    const input=planetary?tr('太阳轮输入','Sun input'):tr('波发生器输入','Wave generator input');
    const output=planetary?tr('行星架输出','Carrier output'):tr('柔轮输出','Flexspline output');
    return `<i style="--swatch:${transmissionFinish.input[1]}">${input}</i><i style="--swatch:${transmissionFinish.output[1]}">${output}</i>`;
  }
  return {
    motor:tr('铜色部分是定子绕组','Copper indicates the stator windings'),
    driver:tr('上方三对功率管，下方是控制芯片','Three power switch pairs above · controller below'),
    torque:tr('橙色应变片感知辐条形变，箭头表示扭转方向','Orange gauges sense spoke strain · arrow shows twist'),
    force:tr('十字弹性梁 · 蓝色区域为应变测量区','Cross flexure · blue areas indicate strain sensing'),
    encoder:tr('光学码盘示意 · 上方是读头','Optical disc example · read head at top'),
    brake:released?tr('线圈吸回蓝色衔铁，摩擦盘两侧出现间隙','Coil retracts the blue armature · disc free'):
      tr('弹簧推动蓝色衔铁，夹紧摩擦盘','Springs press the blue armature against the disc'),
    bearing:tr('深沟球轴承示意 · 钢球位于内外圈之间','Deep groove bearing · balls between the rings'),
    roller:tr('滚柱在橙色丝杠与青色螺母间传力','Rollers carry load between the orange screw and teal nut'),
    ball:tr('钢球沿青色螺母上的回流通道循环','Balls recirculate through the teal nut')
  }[id];
}
function drawSupplyArt(c,id,released=false){
  const {PI,sin,cos}=Math,turn=2*PI;
  const ink='#243950',edge='#526980',light='#f8fcff',blue='#32577b',voidColor='#14273b';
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
  const enamel=gradient(c.createLinearGradient(-42,-68,58,62),['#95c0db','#436886','#263f5c','#7396b3']);
  function transmissionMetal(radius,colors){
    return gradient(c.createLinearGradient(-radius,-radius,radius,radius),colors);
  }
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
  function ball(x,y,r){
    const g=c.createRadialGradient(x-r*.35,y-r*.47,0,x,y,r);
    disk(r,gradient(g,['#fff','#d4e5f6','#839bb3',ink,'#cbd8e6']),voidColor,.6,x,y);
  }
  function socket(r){
    disk(r,ink,light,.85);disk(r*.8,brushed(r),edge,.5);
    c.beginPath();
    for(let i=0;i<6;i++)c.lineTo(.5*r*cos(turn*i/6),.5*r*sin(turn*i/6));
    c.closePath();finish(voidColor,edge,.5);
  }
  function housing(){
    for(let d=9;d>0;d--)disk(105,d===7?ink:brushed(105),null,0,0,d);
    disk(105,transmissionMetal(105,transmissionFinish.fixed),edge);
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
      const arm=-(sun+planet)*unit;
      line(arm,0,0,0,ink,10);
      line(arm,0,0,0,transmissionFinish.output[1],6);
      disk(10,transmissionMetal(10,transmissionFinish.output),ink);socket(6);
    });
    c.restore();
    gear(sun,sun*unit,0,transmissionMetal(37,transmissionFinish.input));disk(20,null,'#9b581d');
    radial(6,16,()=>disk(2.1,'#643c28','#fff0c7',.6));
    bore(8);
  }
  function harmonic(){
    const {rigid,flex}=mechanismSpecs[1];
    function oval(r,fill,stroke){c.beginPath();c.ellipse(0,0,r+5.5,r-5.5,0,0,turn);finish(fill,stroke);}
    gear(rigid,84,PI/rigid,voidColor,true);
    gear(flex,78.5,0,transmissionMetal(58,transmissionFinish.output),false,5.5);
    oval(71,null,transmissionFinish.output[1]);oval(68,voidColor,light);
    for(let i=0;i<36;i++){
      const a=turn*i/36;ball(68*cos(a),57*sin(a),4.6);
    }
    oval(57,transmissionMetal(58,transmissionFinish.input),light);oval(53,null,edge);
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
  function driver(){
    const gold='#f3c37a',trace='#61b5b2';
    disk(89,transmissionMetal(89,['#19697b','#0e4854','#113c51']),ink);
    disk(85,null,trace);
    disk(30,null,trace);
    for(const angle of [-PI/2-PI/3,-PI/2,-PI/2+PI/3]){
      c.save();c.rotate(angle);
      for(const sign of [-1,1]){
        c.save();c.scale(1,sign);
        line(29,6,47,6,trace,2);
        line(65,12,73,4,gold,3);
        for(let x=47;x<=62;x+=5)box(x,1,2.4,23,brushed(24),null);
        box(43,4,22,17,voidColor,light);
        line(46,6,62,6,edge);
        disk(1.2,gold,null,0,47,17);
        box(32,17,8,6,brushed(9),ink);
        box(34,17,4,6,ink,null);
        c.restore();
      }
      disk(7,gold,ink,.8,76,0);
      disk(3,voidColor,light,.6,76,0);
      c.restore();
    }
    for(const sign of [-1,1]){
      c.save();c.scale(sign,1);
      for(let i=0;i<4;i++){
        line(20,39+i*4,38,39+i*4,trace);
        line(38,39+i*4,53+i*4,24,trace);
        box(44+i*6,12,4,10,brushed(10),ink);
        box(44+i*6,14,4,6,gold,null);
      }
      box(36,46,22,14,brushed(20),ink);
      box(38,48,18,10,voidColor,edge);
      for(let x=41;x<56;x+=4)line(x,50,x,55,gold,1.8);
      disk(8,brushed(8),ink,.8,74,7);
      disk(6,ink,light,.6,74,7);
      c.restore();
    }
    c.save();c.translate(0,51);
    radial(4,0,()=>{for(let y=-12;y<=12;y+=3)line(15,y,21,y,light,1.4);});
    box(-16,-16,32,32,voidColor,light);
    box(-12,-12,24,24,ink,edge);
    disk(1.7,gold,null,0,-9,-9);
    c.restore();
    bore(20);
  }
  function torque(){
    disk(86,voidColor,ink);
    radial(6,0,()=>{
      box(36,-10,52,20,brushed(50),ink);
      line(43,-9,84,-9,light);
      box(52,-8,21,16,'#c87429',ink);
      for(let y=-5;y<=5;y+=2)line(55,y,70,y,'#ffe7a7',.9);
      for(let i=0;i<5;i++){
        const x=i%2?55:70,y=i*2-5;
        line(x,y,x,y+2,'#ffe7a7',.9);
      }
    });
    disk(45,brushed(45),ink);
    disk(43,null,light);
    radial(6,36,()=>socket(5));
    bore(23);
    c.beginPath();c.arc(0,2,14,-PI,PI/6);finish(null,blue,2.6);
    c.translate(14*cos(PI/6),9);c.rotate(PI/6);
    c.beginPath();c.moveTo(-5,-2);c.lineTo(5,-2);c.lineTo(0,6);c.closePath();finish(blue,null);
  }
  function force(){
    disk(86,voidColor,edge);
    radial(4,0,()=>{
      box(22,-10,66,20,brushed(70),ink);
      box(44,-8,22,16,enamel,light);
      for(const x of [47,58]){
        box(x,-5,5,10,blue,light);
        line(x+2.5,-3,x+2.5,3,'#bbdeff',1.5);
      }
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
    box(-130,-19,260,38,gradient(c.createLinearGradient(0,-19,0,19),transmissionFinish.shaft),ink);
    const pitch=rollers?10:mechanismSpecs[3].lead*4;
    c.save();c.clip();
    for(let x=-130;x<=130;x+=pitch){
      c.beginPath();
      for(let i=-10;i<=10;i++)c.lineTo(x+pitch*i/40,19*sin(PI*i/20));
      finish(null,'#643c28',rollers?3:6);finish(null,'#bd752c',rollers?1.5:3);
    }
    c.restore();
    const nut=transmissionMetal(58,transmissionFinish.output);
    for(const sign of [-1,1]){
      c.save();c.scale(1,sign);
      box(-64,20,128,35,nut,ink);
      box(-54,20,108,19,voidColor);
      box(-70,20,12,45,nut,ink);
      box(53,20,10,35,nut,ink);
      for(let x=-50;x<52;x+=5)line(x,54,x+9,40,'#607e9a',.55);
      if(rollers){
        box(-53,20,106,18,cylinder(29,9),light);
        for(let x=-47;x<47;x+=5){
          line(x,21,x-3,37,ink,2);line(x+1,21,x-2,37,light);
        }
        box(-52,20,6,18,brushed(52));box(46,20,6,18,brushed(52));
      }else{
        for(let i=-2;i<=2;i++)ball(i*pitch+5,26,8);
      }
      c.restore();
    }
    if(!rollers){
      c.beginPath();c.moveTo(-35,-26);c.lineTo(-35,-61);c.lineTo(45,-61);c.lineTo(45,-26);
      finish(null,ink,17);finish(null,'#c7dbee',14);finish(null,voidColor,11);
      for(let x=-35;x<=45;x+=10)ball(x,-61,4.6);
      for(const x of [-35,45])for(let y=-51;y<=-41;y+=10)ball(x,y,4.6);
    }
  }
  function brake(){
    // Axial cutaway. Only the armature and the free length of the springs move.
    const arm=released?38:18;
    const copper=gradient(c.createLinearGradient(0,-20,0,20),['#aa5527','#ffb964','#bc5920']);
    box(-135,-12,270,24,cylinder(0,12),ink);
    box(-35,-25,32,50,cylinder(0,25),ink);
    box(-21,-85,11,170,brushed(90),ink);
    for(const sign of [1,-1]){
      c.save();c.scale(1,sign);
      box(-82,94,193,13,brushed(105),ink);
      box(-82,30,22,64,enamel,ink);
      box(-60,33,26,58,brushed(90),ink);
      box(-34,33,6,58,'#62788e',ink);
      // The floating rotor slides along the splined hub.
      const float=released?5:0;
      box(-28+float,32,46,61,ink,ink);
      box(-22+float,30,34,63,cylinder(63,33),ink);
      box(-21+float,25,11,12,brushed(30),ink);
      for(let i=0;i<6;i++)line(-20+float,35+i*10,10+float,35+i*10,'#ffffff72',.8);
      box(arm,29,19,65,released?'#5b9cbc':'#43839f',ink);
      line(arm+3,32,arm+3,91,'#cde9ff',1.4);
      box(64,21,47,73,enamel,ink);
      box(64,34,36,31,voidColor,ink);
      for(let j=0;j<7;j++)box(66+j*4.6,36,4,27,j%2?'#d78037':copper,ink);
      box(64,71,34,16,voidColor,ink);
      const start=arm+19,stop=97;
      for(let j=0;j<12;j++){
        const x=start+(stop-start)*j/12,y=j===0?79:j%2?73:85;
        const end=j===11?79:j%2?85:73;
        line(x,y,x+(stop-start)/12,end,ink,3.2);
        line(x,y,x+(stop-start)/12,end,light,1.6);
      }
      for(const x of [-69,99]){c.save();c.translate(x,100);socket(4);c.restore();}
      c.restore();
    }
    const direction=released?1:-1;
    c.save();c.translate(31,0);c.scale(direction,1);
    line(-16,0,14,0,ink,3);
    line(7,-5,14,0,ink,3);line(7,5,14,0,ink,3);
    c.restore();
  }
  c.save();
  c.translate(160,116);
  if(id==='brake'){
    c.lineJoin='round';c.lineCap='round';
    brake();c.restore();return;
  }
  c.lineJoin='round';c.lineCap='round';
  const linear=id==='roller'||id==='ball';
  c.save();c.shadowColor='#132e5038';c.shadowBlur=18;c.shadowOffsetY=10;
  if(linear){c.rotate(-PI/10);box(-62,-53,124,106,ink,null);}
  else disk(103,ink,null);
  c.restore();
  if(linear)screw(id==='roller');
  else{
    housing();
    ({planetary,harmonic,motor,bearing,encoder,driver,torque,force})[id]();
  }
  c.restore();
}
