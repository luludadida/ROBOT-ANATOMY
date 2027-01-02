/* [INPUT]: supplyModels 的索引、supply-art.js 的部件缩图、icons.js 的线性图标、component-kit、传动、传感与轴承模型、workbench 共用场景
[OUTPUT]: 图形单选栏、部件切换、拾取、拆解、单件视角、动态剖切与原理播放
[POS]: 通用教学模型与 G1 整机之间的界面边界
[PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md */
const componentLessons=[
  {
    build:buildMotor,short:['电机','Motor'],name:['无框力矩电机','Frameless torque motor'],
    source:['Kollmorgen','https://www.kollmorgen.com/en-us/products/motors/technologies-explained/what-is-a-frameless-motor'],
    principle:['铜线圈和磁体，谁在转？绕组通电后产生旋转磁场，带动永磁转子。','What turns, the coils or the magnets? The windings create a rotating field that drives the permanent-magnet rotor.'],
    pieces:[
      ['定子铁芯','Stator core','铁芯引导磁通，齿间留出绕线空间。','The teeth guide flux and leave slots for coils.'],
      ['铜绕组','Windings','三相电流依次变化，线圈本身固定。','Phase currents vary while the coils stay fixed.'],
      ['永磁体','Magnets','磁极沿圆周交替排列，与旋转磁场相互作用。','Alternating poles interact with the rotating field.'],
      ['转子轮毂','Rotor hub','轮毂把转矩传给轴。图中轴为装配示例。','The hub transfers torque to a shaft, shown here as an integration example.']]
  },{
    build:buildStrainWave,short:['减速器','Gear'],name:['谐波减速器','Strain wave reducer'],
    source:['Harmonic Drive','https://www.harmonicdrive.net/_hd/content/documents/FB_Component.pdf#page=3'],
    principle:['刚轮固定，柔轮比刚轮少 2 齿。波发生器每转一圈，柔轮反转 2 个齿距，即 18°。','With the circular spline fixed, one input turn shifts the 40-tooth flexspline back two teeth, or 18°.'],
    pieces:[
      ['波发生器','Wave generator','椭圆长轴两端把柔轮推向刚轮。','The long axis pushes the flexspline into mesh at two opposite points.'],
      ['柔轮','Flexspline','杯口随长轴变形。观察标记点缓慢反转。','The cup rim flexes. Its marker turns slowly in reverse.'],
      ['刚轮','Circular spline','42 个内齿固定，提供啮合基准。','The 42 internal teeth provide a stationary reference.']]
  },{
    build:buildRollerScrew,short:['丝杠','Screw'],name:['行星滚柱丝杠','Planetary roller screw'],
    source:['Ewellix','https://medialibrary.ewellix.com/asset/16174#page=86'],
    principle:['丝杠转动，螺母沿轴移动。示例导程为每圈 5 mm，螺纹与滚柱运动已简化。','The nut travels 5 mm per shaft turn in this example. Threads and roller motion are simplified.'],
    pieces:[
      ['丝杠轴','Screw shaft','螺旋滚道把旋转输入传给滚柱。','Helical threads transmit rotation to the rollers.'],
      ['左保持架','Left cage','保持架均匀分隔滚柱端部。','The cage spaces the roller ends evenly.'],
      ['螺纹滚柱','Rollers','多个滚柱在丝杠与螺母间分担载荷。','Multiple rollers share the load between shaft and nut.'],
      ['右保持架','Right cage','两端保持架共同维持滚柱平行。','Both cages keep the rollers parallel.'],
      ['剖开螺母','Cutaway nut','限制螺母转动后，观察它沿轴向移动。','The nut is constrained against rotation and moves along the shaft.']]
  },{
    build:buildEncoder,short:['编码器','Encoder'],name:['增量式编码器','Incremental encoder'],
    source:['Dynapar','https://www.dynapar.com/knowledge/encoder-basics/encoder-output/quadrature-encoders/'],
    principle:['24 槽码盘每圈产生 24 个周期。A、B 两路的上升沿和下降沿都计数，每圈共 96 次。','A 24-slot wheel gives 24 cycles per turn. Counting both edges of A and B gives 96 counts.'],
    pieces:[
      ['光源板','Emitter','光源从码盘一侧照向接收器。','Light shines through the wheel toward the receiver.'],
      ['码盘','Code wheel','槽孔交替透光与遮光，把转动变成脉冲。','Passing slots turn rotation into pulses of light.'],
      ['双通道接收板','A/B receiver','A、B 相差四分之一周期，先后顺序可区分方向。','A and B differ by a quarter cycle. Their order indicates direction.'],
      ['轴套','Hub','轴套把被测轴的转动传给码盘。','The hub couples the measured shaft to the wheel.']]
  },{
    build:buildForceSensor,short:['测力','Force'],name:['六维力传感器','Six-axis force/torque sensor'],
    source:['ATI','https://www.ati-ia.com/products/ft/ft_productDesc.aspx'],
    principle:['切换力 F 与力矩 M，比较弹性体的变形。形变已放大，百分比表示示意载荷幅值。','Switch between force F and moment M. Deformation is exaggerated. Percentages show illustrative load levels.'],
    pieces:[
      ['固定法兰','Fixed flange','固定端提供形变参考。','The fixed end provides a reference for deformation.'],
      ['十字弹性体','Flexure','载荷通过弹性梁传递，不同方向产生不同形变。','The beams deflect differently for each loading direction.'],
      ['应变片组','Strain gauges','应变改变电阻，标定后可从多路信号求出六个分量。','Strain changes resistance. Calibration maps the signals to six components.'],
      ['加载法兰','Load flange','外力或力矩从这里传入弹性体。','This flange transfers loads into the flexure.']]
  },{
    build:buildBearing,short:['轴承','Ball'],name:['深沟球轴承','Deep groove ball bearing'],
    source:['NTN','https://www.ntn.co.jp/english/products/catalog/pdf/9012E.pdf#page=9'],
    principle:['外圈固定，内圈每转一圈，保持架转 144°。本例按零接触角、无滑动计算，区别于 G1 输出端的交叉滚子轴承。','With the outer ring fixed, the cage travels 144° per turn at zero contact angle without slip. G1 uses crossed rollers at its output.'],
    pieces:[
      ['内圈','Inner ring','内圈随轴转动。青色刻线标记输入角。','The inner ring turns with the shaft. The teal mark tracks the input.'],
      ['保持架','Cage','保持架隔开钢球，随球心一起公转。','The cage separates the balls and follows their centers.'],
      ['钢球','Balls','钢球沿两条滚道滚动，传递载荷。','The balls roll between the races and carry the load.'],
      ['外圈','Outer ring','外圈固定在座孔内。剖切可见弧形滚道。','The outer ring sits in the housing. Section it to see the curved raceway.']]
  }
];
const library={index:0,selected:0,spread:1,turns:0,axis:0,cache:new Map()};
const section={active:false,axis:2,offset:0,flip:false,planes:[new T.Plane()]};
function componentSpread(){
  return section.active?0:library.spread;
}
function updateSectionPlane(){
  const {axis,offset,flip,planes}=section;
  const plane=planes[0];
  const side=axis===0&&componentLessons[library.index].build===buildStrainWave?-1:1;
  const sign=flip?side:-side;
  plane.normal.set(0,0,0).setComponent(axis,sign);
  // Use the assembly envelope, independent of turn angle and camera zoom.
  const extent=benchState.solo?partBounds.get(library.model.parts[library.selected]).size.getComponent(axis)/2:
    library.model.extent.getComponent(axis);
  plane.constant=-sign*extent*offset/100;
}
function bindSection(){
  const toggle=$('#section-toggle'),axis=$('#section-axis'),offset=$('#section-offset'),flip=$('#section-flip');
  function sync(){
    setAction(toggle,'cut',section.active?tr('退出剖切','Exit cut'):tr('动态剖切','Section'));
    toggle.setAttribute('aria-pressed',String(section.active));
    $('#spread-row').hidden=section.active;
    $('#section-row').hidden=!section.active;

    offset.value=section.offset;
    $('#section-value').textContent=section.offset+'%';
    flip.setAttribute('aria-pressed',String(section.flip));
    benchState.dirty=true;
  }
  toggle.onclick=()=>{
    section.active=!section.active;
    sync();
    resetBench(false);
  };
  axis.onchange=e=>{
    Object.assign(section,{axis:+e.target.value,offset:0,flip:false});
    sync();
  };
  offset.oninput=()=>{section.offset=+offset.value;sync();};
  flip.onclick=()=>{section.flip=!section.flip;sync();};
  sync();
}
function mountComponent(active){
  Object.assign(section,{active:false,axis:2,offset:0,flip:false});
  const c=library;
  if(c.model)c.model.root.visible=false;
  if(c.rim)c.rim.visible=active;
  if(!active)return;
  if(!c.rim){
    c.rim=new T.DirectionalLight(0xdceaff,.45);
    c.rim.position.set(-3,4,-2);
    lessonScene.add(c.rim);
  }
  const lesson=componentLessons[c.index];
  if(!c.cache.has(lesson)){
    const kit=createComponentKit();
    const model={...kit,...lesson.build(kit)};
    kit.prepareSection();
    model.update(0,0,0);
    model.extent=new T.Vector3();
    for(const part of kit.parts){
      focusRadius(part);
      const {offset,size}=partBounds.get(part);
      const half=size.clone().multiplyScalar(.5);
      half.x+=Math.abs(part.position.x+offset);
      model.extent.max(half);
    }
    c.cache.set(lesson,model);
    lessonScene.add(kit.root);
  }
  c.model=c.cache.get(lesson);
  c.model.root.visible=true;
}
function componentView(){
  return componentLessons[library.index].build===buildStrainWave?[-12,4,16]:[10,4,18];
}
function componentFraming(ratio){
  const c=library;
  if(benchState.solo)return focusRadius(c.model.parts[c.selected])*Math.max(1,1/ratio);
  const screw=componentLessons[c.index].build===buildRollerScrew;
  const spread=componentSpread();
  return Math.max(2.3+.6*spread,(screw?3.4+2.5*spread:2.2+3*spread)/ratio);
}
function pickComponent(picker){
  const {root,parts}=library.model;
  const hits=picker.intersectObjects(parts.filter(p=>p.visible),true);
  let obj=hits.find(hit=>!section.active||section.planes[0].distanceToPoint(hit.point)>=0)?.object;
  if(!obj)return;
  while(obj.parent!==root)obj=obj.parent;
  selectPiece(obj.userData.index);
}
function selectPiece(index){
  library.selected=index;
  const [cn,en,zh,text]=componentLessons[library.index].pieces[index];
  $('#piece-info').innerHTML='<b>'+tr(cn,en)+'</b> '+tr(zh,text);
  for(const b of bench.querySelectorAll('[data-piece]'))b.setAttribute('aria-pressed',String(+b.dataset.piece===index));
  if(benchState.solo)resetBench(false);
  benchState.dirty=true;
}
function benchChoices(id,title,options,current){
  return `<div id="${id}" class="bench-choices" role="radiogroup" aria-label="${title}">
    ${options.map(({value,label,short,art})=>`<label title="${label}">
      <input type="radio" name="${id}" value="${value}" aria-label="${label}" ${value===current?'checked':''}>
      ${art?`<canvas aria-hidden="true" data-thumb="${art}" width="160" height="120"></canvas>`:''}
      <span>${short||label}</span>
    </label>`).join('')}</div>`;
}
function renderComponent(){
  const c=library,lesson=componentLessons[c.index],force=lesson.build===buildForceSensor;
  const names=lesson.pieces.map(([cn,en])=>tr(cn,en));
  $('#bench-card').innerHTML=`
    <div class="component-heading"><h2>${tr(...lesson.name)}</h2><small>0${c.index+1} / 0${componentLessons.length}</small></div>
    ${benchChoices('component-model',tr('选择部件','Select component'),componentLessons.map((l,value)=>({
      value,label:tr(...l.name),short:tr(...l.short),art:supplyModels[value]
    })),c.index)}
    <output id="component-result"></output>
    ${force?'<div class="load-axes">'+['Fx','Fy','Fz','Mx','My','Mz'].map((a,i)=>`<button class="btn" data-axis="${i}" aria-pressed="${i===c.axis}">${a}</button>`).join('')+'</div>':''}
    <p>${tr(...lesson.principle)}</p>
    <div class="bench-grid">${names.map((name,i)=>`<button class="btn" data-piece="${i}">${i+1}　${name}</button>`).join('')}</div>
    <div id="piece-info" class="lesson-text"></div>
    <div class="lesson-note">${tr('通用原理示意，尺寸与参数为教学示例，不能据此判定 G1 的装机配置。','Generic teaching example. Dimensions and values do not establish G1 hardware specifications.')}<br>
    <a target="_blank" rel="noopener noreferrer" href="${lesson.source[1]}">${tr('原理参考','Reference')} · ${lesson.source[0]} ↗</a></div>`;
  for(const thumb of bench.querySelectorAll('[data-thumb]')){
    const ctx=thumb.getContext('2d');
    ctx.scale(.5,.5);
    drawSupplyArt(ctx,thumb.dataset.thumb);
  }
  $('#component-model').onchange=e=>{
    Object.assign(c,{index:+e.target.value,selected:0,spread:1,turns:0,axis:0});
    showBench('library');
    $('#component-model input:checked').focus({preventScroll:true});
  };
  $('#bench-art').innerHTML='<svg width="100%" height="100%">'+partLeaders(names)+'</svg>'+
    names.map((name,i)=>`<button class="part-tag" data-piece="${i}" aria-label="${name}">${i+1}<span>　${name}</span></button>`).join('');
  for(const b of bench.querySelectorAll('[data-piece]'))b.onclick=()=>selectPiece(+b.dataset.piece);
  for(const b of bench.querySelectorAll('[data-axis]'))b.onclick=()=>{
    c.axis=+b.dataset.axis;
    if(!benchState.playing&&c.turns%0.5===0)c.turns=.25;
    for(const other of bench.querySelectorAll('[data-axis]'))other.setAttribute('aria-pressed',String(other===b));
    benchState.dirty=true;
  };
  $('#bench-controls').innerHTML=`
    <div id="section-row" hidden>
      ${benchChoices('section-axis',tr('剖切方向','Section plane'),[
        {value:2,label:tr('纵剖','Longitudinal'),short:tr('纵剖','Axial')},
        {value:1,label:tr('水平剖','Horizontal'),short:tr('水平','Horiz')},
        {value:0,label:tr('横截面','Cross section'),short:tr('横剖','Cross')}
      ],section.axis)}
      <input type="range" id="section-offset" min="-90" max="90" aria-label="${tr('剖面偏移','Plane offset')}">
      <output id="section-value"></output>
      <button class="btn" id="section-flip">${lineIcon('flip')}${tr('反向','Flip')}</button>
    </div>
    <div id="spread-row"><button class="btn" id="component-assemble"></button>
    <label>${tr('拆解','Explode')} <input type="range" id="component-spread" value="${c.spread*100}"></label><output id="component-percent"></output></div>
    <div><button class="btn primary" id="component-play"></button>
    <label>${force?tr('加载周期','Cycle'):tr('输入','Input')} <input type="range" id="component-angle" max="720"></label><output id="component-position"></output></div>`;
  bindSection();
  $('#solo-part').hidden=false;
  $('#solo-part').onclick=()=>{
    benchState.solo=!benchState.solo;
    resetBench(false);
  };
  function separate(value){
    c.spread=value;
    $('#component-spread').value=value*100;
    benchState.solo=false;
    resetBench(false);
  }
  $('#component-assemble').onclick=()=>separate(c.spread?0:1);
  $('#component-spread').oninput=e=>separate(+e.target.value/100);
  $('#component-angle').oninput=e=>{
    benchState.playing=false;
    c.turns=+e.target.value/360;
    benchState.dirty=true;
  };
  $('#component-play').onclick=()=>{
    if(c.turns>=2)c.turns=0;
    benchState.playing=!benchState.playing;
    benchState.last=performance.now();
    benchState.dirty=true;
  };
  selectPiece(c.selected);
}
function stepComponent(now){
  const c=library,s=benchState;
  if(s.playing){
    c.turns=Math.min(2,c.turns+Math.max(0,now-s.last)/5000);
    s.last=now;
    if(c.turns>=2)s.playing=false;
    s.dirty=true;
  }
  if(!s.dirty)return;
  const {parts,root,update,readout}=c.model;
  update(c.turns,componentSpread(),c.axis);
  if(section.active)updateSectionPlane();
  parts.forEach((part,i)=>part.visible=!s.solo||i===c.selected);
  const part=parts[c.selected];
  root.position.x=s.solo?-(part.position.x+partBounds.get(part).offset):0;
  setAction($('#solo-part'),s.solo?'home':'isolate',s.solo?tr('返回装配','Assembly'):tr('单件查看','Isolate'));
  $('#solo-part').setAttribute('aria-pressed',String(s.solo));
  setPlayback($('#component-play'),s.playing);
  setAction($('#component-assemble'),c.spread?'assemble':'explode',c.spread?tr('合拢','Assemble'):tr('拆开','Explode'));
  $('#component-percent').textContent=Math.round(c.spread*100)+'%';
  $('#component-angle').value=Math.round(c.turns*360);
  $('#component-position').textContent=componentLessons[c.index].build===buildForceSensor?c.turns.toFixed(2)+' ×':Math.round(c.turns*360)+'°';
  $('#component-result').textContent=readout(c.turns,c.axis);
}
function projectComponent(){
  projectParts(library.model.parts,library.selected,componentSpread(),benchState.solo);
}
