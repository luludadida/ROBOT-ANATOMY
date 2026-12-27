/* [INPUT]: 320 × 240 逻辑画布、机构序号和输入圈数
[OUTPUT]: mechanismSpecs 提供教学参数。drawMechanism 绘制行星、谐波、摆线和滚珠丝杠的运动截面。drawSupplyPart 绘制执行器配套件与滚柱丝杠
[POS]: 传动对比与产业链视图的无状态绘图层，齿廓与滚珠回流为示意
[PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md */
const mechanismSpecs=[{sun:12,ring:36},{flex:40,rigid:42},{lobes:10,pins:11},{lead:5}];
function drawMechanism(ctx,index,turns){
  const c=ctx, {sin,cos,PI}=Math, tau=PI*2, input=tau*turns;
  const dark='#091828', edge='#0b1c29', shine='#c6d9ea', white='#ffffff';
  const gold='#ffbc55', mint='#61f4cd';
  c.save();
  c.translate(160,120);
  c.lineJoin='round';
  c.lineCap='round';
  function metal(radius,colors){
    const g=c.createLinearGradient(-radius,-radius,radius,radius);
    colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));
    return g;
  }
  const steel=metal(103,['#b9cede','#50687e','#829aae','#344e63','#97b1c3']);
  const alloy=metal(65,['#d9edff','#90a7b9','#607e95','#a5bfcf']);
  const brass=metal(37,['#fff4bd',gold,'#bf6113']);
  const jade=metal(58,['#cbffed',mint,'#1eb494','#378a85']);
  function finish(fill,stroke=edge,width=1){
    if(fill){c.fillStyle=fill;c.fill('evenodd');}
    if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke();}
  }
  function circle(x,y,r,fill,stroke,width){
    c.beginPath();c.arc(x,y,r,0,tau);finish(fill,stroke,width);
  }
  function line(x,y,u,v,color,width){
    c.beginPath();c.moveTo(x,y);c.lineTo(u,v);finish(null,color,width);
  }
  function around(count,r,phase,draw){
    for(let i=0;i<count;i++){
      const a=phase+i*tau/count;
      draw(r*cos(a),r*sin(a),a,i);
    }
  }
  function hub(x,y,r){
    circle(x,y,r,alloy);
    circle(x,y,r*.63,dark,shine,.6);
    circle(x,y,r*.32,'#314757',null);
  }
  function mark(x,y,angle,r,color){
    const u=cos(angle),v=sin(angle);
    line(x+u*r*.35,y+v*r*.35,x+u*r,y+v*r,edge,5);
    line(x+u*r*.35,y+v*r*.35,x+u*r,y+v*r,color,2.5);
    circle(x+u*r,y+v*r,3.4,white,edge,1.3);
  }
  function housing(){
    circle(0,0,108,steel,shine,1.1);
    circle(0,0,105,null,edge,.6);
    circle(0,0,94,null,shine,.6);
    around(12,99.5,PI/12,(x,y)=>hub(x,y,3.9));
  }
  // Narrow tooth tips and relieved roots make pitch relationships visible at small sizes.
  function gear(x,y,count,r,phase,fill,internal=false,wave=0){
    const h=(internal?-1:1)*r/count*1.68;
    c.beginPath();
    for(let i=0;i<count;i++){
      for(const [fraction,level] of [[-.37,-1.2],[-.15,1],[.15,1],[.37,-1.2]]){
        const a=phase+(i+fraction)*tau/count;
        const d=r+h*level+wave*cos(2*(a-input));
        c.lineTo(x+d*cos(a),y+d*sin(a));
      }
    }
    c.closePath();
    finish(fill,internal?shine:edge,1);
  }
  function planetary(){
    housing();
    const {sun,ring}=mechanismSpecs[index], planet=(ring-sun)/2, unit=84/ring;
    gear(0,0,ring,84,0,dark,true);
    const carrier=input*sun/(ring+sun);
    const spin=carrier-(input-carrier)*sun/planet;
    around(3,(sun+planet)*unit,carrier,(x,y,a,i)=>{
      gear(x,y,planet,planet*unit,PI/planet+spin,alloy);
      circle(x,y,21,null,shine,1);
      around(6,16,spin,(u,v)=>circle(x+u,y+v,2.9,dark,shine,.6));
      line(0,0,x,y,edge,10);
      line(0,0,x,y,mint,6);
      circle(x,y,10,jade);
      hub(x,y,6.5);
      if(!i)circle(x,y,3.4,white);
    });
    gear(0,0,sun,sun*unit,input,brass);
    circle(0,0,20,null,'#9b581d');
    hub(0,0,10);
    mark(0,0,input,17,gold);
  }
  function strainWave(){
    housing();
    const {flex:teeth,rigid}=mechanismSpecs[index];
    gear(0,0,rigid,84,PI/rigid,dark,true);
    const flex=-input*(rigid-teeth)/teeth;
    gear(0,0,teeth,78.5,flex,jade,false,5.5);
    // A two-lobe deformation travels with the wave generator, not the output material.
    function oval(r,fill,stroke){
      c.beginPath();c.ellipse(0,0,r+5.5,r-5.5,input,0,tau);
      finish(fill,stroke);
    }
    oval(69,dark,mint);
    around(36,1,input*.5,(u,v,a)=>{
      const d=63+5.5*cos(2*(a-input));
      circle(u*d,v*d,4.3,alloy,'#637e91',.7);
    });
    oval(57,brass,shine);
    oval(52,null,'#b46212');
    around(2,35,input,(x,y)=>hub(x,y,11));
    around(2,30,input+PI/2,(x,y)=>circle(x,y,7,dark,'#fff0c7'));
    hub(0,0,18);
    mark(0,0,input,45,gold);
    const d=72+5.5*cos(2*(flex-input));
    circle(d*cos(flex),d*sin(flex),5,white,edge,1.7);
  }
  function cycloidal(){
    housing();
    circle(0,0,94,dark,shine);
    const {pins,lobes}=mechanismSpecs[index], R=84, ecc=4.5, roller=8, out=-input/lobes;
    const x=ecc*cos(input),y=ecc*sin(input);
    // Trace one housing pin in the moving disc frame and offset by its radius.
    c.save();
    c.translate(x,y);c.rotate(out);
    c.beginPath();
    for(let i=0;i<440;i++){
      const t=i*tau/440;
      const u=R*cos(t),v=R*sin(t),a=ecc*cos(pins*t),b=ecc*sin(pins*t);
      const nx=u-pins*a,ny=v-pins*b;
      const offset=(roller+.3)/Math.hypot(nx,ny);
      c.lineTo(u-a-offset*nx,v-b-offset*ny);
    }
    c.closePath();finish(steel,shine,1.4);
    circle(0,0,64,null,edge,.8);
    circle(0,0,62,null,shine,.6);
    around(6,45,0,(u,v)=>circle(u,v,10+ecc,dark,shine,1.2));
    c.restore();
    around(pins,R,0,(u,v)=>hub(u,v,roller));
    around(6,45,out,(u,v,a,i)=>{
      circle(u,v,9.6,jade);
      circle(u,v,5,i?dark:white);
    });
    circle(0,0,45,null,'#66ffd764',1.3);
    circle(x,y,26,dark,shine);
    around(14,21,input*.45,(u,v)=>circle(x+u,y+v,3.7,alloy));
    circle(x,y,17,brass);
    hub(0,0,8);
    mark(0,0,input,17,gold);
  }
  function screw(){
    const pitch=mechanismSpecs[index].lead*4.4, nut=pitch*(turns-2);
    function box(x,y,w,h,fill,border=edge){
      c.beginPath();c.rect(x,y,w,h);finish(fill,border);
    }
    const shaft=c.createLinearGradient(0,-20,0,20);
    ['#ad5d19','#ffcd77','#fff1ba','#e3a24b','#98531b'].forEach((color,i)=>shaft.addColorStop(i/4,color));
    // The helix advances by exactly one pitch per turn under the non-rotating nut.
    box(-108,-19,216,38,shaft);
    c.save();c.clip();
    for(let i=-6;i<=6;i++){
      const x=pitch*(i+turns%1);
      c.beginPath();
      for(let j=0;j<=20;j++)c.lineTo(x+pitch*(j/20-.5)/2,19*sin(PI*(j/20-.5)));
      finish(null,'#643c28',6);
      finish(null,'#bd752c',3);
    }
    c.restore();
    for(const x of [-107,96]){
      box(x,-26,11,52,steel,shine);
      box(x+3,-24,2,48,dark);
    }
    line(-105,71,105,71,shine,1);
    for(let i=-2;i<=2;i++)line(i*pitch,66,i*pitch,76,shine,1.6);
    c.save();c.translate(nut,0);
    box(-45,20,90,26,jade);
    box(-45,-46,90,26,jade);
    box(-45,-51,10,102,jade);
    box(37,-46,8,92,jade);
    for(const y of [-34,34])for(const x of [-40,41])hub(x,y,3.5);
    // Unwrapped schematic of the ball return circuit.
    c.beginPath();c.moveTo(-22,-19);c.lineTo(-22,-58);c.lineTo(22,-58);c.lineTo(22,-19);
    finish(null,edge,14);finish(null,steel,11);finish(null,dark,7);
    for(let i=0;i<3;i++){
      circle(pitch*(i-1)-pitch/4,-19,5.7,alloy);
      circle(pitch*(i-1)+pitch/4,19,5.7,alloy);
    }
    for(let i=0;i<10;i++){
      const d=(i*12.2+turns*pitch/2)%122;
      circle(d<39?-22:d<83?d-61:22,d<39?-19-d:d<83?-58:d-141,3.4,shine);
    }
    line(0,49,0,72,mint,2);
    circle(0,71,3.6,white);
    c.restore();
  }
  [planetary,strainWave,cycloidal,screw][index]();
  c.restore();
}

// Radial cross sections illustrate the part category, without a dimensional scale.
function drawSupplyPart(c,id){
  const navy='#122b40',rim='#8199ac',silver='#d4e2eb',gold='#ffbc55',mint='#61f4cd';
  const disk=(radius,fill,x=0,y=0)=>{
    c.beginPath();c.arc(x,y,radius,0,Math.PI*2);
    c.fillStyle=fill;c.fill();c.stroke();
  };
  function repeat(count,paint){
    c.save();
    for(let i=0;i<count;i++){paint(i);c.rotate(Math.PI*2/count);}
    c.restore();
  }
  c.save();
  c.translate(160,120);
  c.lineWidth=2;
  c.strokeStyle=navy;
  disk(111,rim);
  disk(103,silver);
  disk(95,navy);
  if(id==='motor'){
    repeat(18,()=>{
      c.fillStyle=gold;c.fillRect(-10,-94,20,27);
      c.fillStyle=rim;c.fillRect(-3,-96,6,31);
    });
    disk(59,rim);
    repeat(16,i=>{
      c.fillStyle=i%2?mint:silver;c.fillRect(-9,-58,18,12);
    });
    disk(42,navy);
  }else if(id==='encoder'){
    repeat(72,()=>{c.fillStyle=silver;c.fillRect(-1.6,-94,3.2,26);});
    disk(63,rim);
    disk(48,navy);
    c.fillStyle=gold;c.fillRect(-5,-62,10,13);
    c.fillStyle=mint;c.fillRect(-13,-112,26,47);c.strokeRect(-13,-112,26,47);
  }else if(id==='bearing'){
    disk(87,rim);disk(80,navy);
    repeat(12,()=>{disk(16,silver,0,-66);disk(5,'white',-5,-71);});
    disk(50,rim);disk(42,silver);
  }else if(id==='roller'){
    disk(90,mint);disk(83,navy);
    repeat(10,()=>{
      disk(18,gold,0,-64);
      for(let y=-75;y<=-53;y+=5){c.beginPath();c.moveTo(-11,y);c.lineTo(11,y-3);c.stroke();}
    });
    disk(45,gold);disk(37,rim);
  }
  disk(30,'white');
  c.restore();
}
