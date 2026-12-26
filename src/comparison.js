/* [INPUT]: icons.js 的线性图标、mechanisms.js 的几何参数和绘图，manufacturing.js 的双语工艺资料
[OUTPUT]: openComparison 与逐帧调用的 paintComparison
[POS]: 同步四种传动输入、输出读数与制造详情
[PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md */
const comparison=$('#comparison');
const comparisonState={selected:0,part:0,turns:1,playing:false,last:0};
function transmissionExamples(){
  const data=manufacturingData();
  const [p,h,c,b]=mechanismSpecs;
  return [
    {rate:p.sun/(p.sun+p.ring),formula:`θ × ${p.sun} / (${p.sun} + ${p.ring})`,
      input:tr('太阳轮','Sun'),output:tr('行星架','Carrier'),fixed:tr('内齿圈','Ring')},
    {rate:-(h.rigid-h.flex)/h.flex,formula:`−θ × (${h.rigid} − ${h.flex}) / ${h.flex}`,
      input:tr('波发生器','Wave generator'),output:tr('柔轮','Flexspline'),fixed:tr('刚轮','Circular spline')},
    {rate:-(c.pins-c.lobes)/c.lobes,formula:`−θ × (${c.pins} − ${c.lobes}) / ${c.lobes}`,
      input:tr('偏心轴','Eccentric'),output:tr('输出销盘','Output flange'),fixed:tr('针齿圈','Pin ring')},
    {linear:true,rate:b.lead,formula:tr(`圈数 × ${b.lead} mm/转`,`turns × ${b.lead} mm/rev`),
      input:tr('丝杠轴','Screw'),output:tr('螺母','Nut'),fixed:tr('防转导轨','Guide')}
  ].map((model,i)=>({...model,...data[i]}));
}
let examples;
function openComparison(){
  pauseLab();
  if(bench.open){
    benchState.playing=false;
    updateDriveReadout();
  }
  comparison.showModal();
  renderComparisonPage();
  comparison.scrollTop=0;
}
comparison.onclose=()=>{comparisonState.playing=false;needsFrame=true;};
function renderComparisonPage(){
  examples=transmissionExamples();
  comparison.innerHTML=`
    <div class="compare-head">
      <div><div class="eyebrow">ROBOT ANATOMY　 /　 TRANSMISSION</div>
      <h2 id="compare-title">${tr('三种机构减速旋转，丝杠将旋转转为直线运动','Three drives reduce speed. The screw converts rotation to linear travel.')}</h2></div>
      <button class="btn" id="cmp-language">${lineIcon('language')}${tr('EN','简中')}</button>
      <button class="btn" id="cmp-exit">${lineIcon('back')}${tr('返回','Back')}</button>
    </div>
    <div class="compare-body">
      <section class="compare-stage">
        <div class="compare-key"><span>${tr('输入','Input')}</span><span>${tr('输出','Output')}</span><span>${tr('固定','Fixed')}</span>
        <small>${tr('通用教学示意 · 非 G1 实机配置','Illustrative examples · Not G1 specifications')}</small></div>
        <div class="compare-grid">${examples.map((m,i)=>`
          <button data-mechanism="${i}">
            <span class="mechanism-title"><b>${m.name}</b><span>${m.linear?m.rate+' mm/rev':Math.round(Math.abs(1/m.rate))+':1'}</span></span>
            <canvas width="640" height="480" aria-hidden="true"></canvas>
            <span class="mechanism-result"><span>${m.output} · ${m.linear?tr('直线','Linear'):m.rate<0?tr('反向','Reverse'):tr('同向','Forward')}</span><output></output></span>
          </button>`).join('')}</div>
        <div class="compare-controls panel">
          <button class="btn primary" id="cmp-play"></button>
          <input id="cmp-input" aria-label="${tr('输入轴圈数','Input turns')}" type="range" min="0" max="4" step=".005">
          <output id="cmp-value"></output>
          <button class="btn" id="cmp-once">${lineIcon('t-spin')}${tr('转一圈','One turn')}</button>
          <button class="btn" id="cmp-zero">${lineIcon('reset-view')}${tr('归零','Zero')}</button>
        </div>
      </section>
      <aside class="panel" id="factory"></aside>
    </div>`;
  $('#cmp-language').onclick=()=>{
    switchLanguage();
    if(bench.open)populateBench();
    renderComparisonPage();
  };
  $('#cmp-exit').onclick=()=>comparison.close();
  for(const button of comparison.querySelectorAll('[data-mechanism]'))button.onclick=()=>{
    comparisonState.selected=Number(button.dataset.mechanism);
    comparisonState.part=0;
    renderFactory();
  };
  $('#cmp-play').onclick=()=>{
    const s=comparisonState;
    startInput(s.turns===4?0:s.turns,!s.playing,4);
  };
  $('#cmp-zero').onclick=()=>startInput(0,false);
  $('#cmp-once').onclick=()=>startInput(0,true,1);
  $('#cmp-input').oninput=e=>startInput(Number(e.target.value),false);
  renderFactory();
  drawOutputs();
}
function startInput(turns,playing,limit=4){
  Object.assign(comparisonState,{turns,playing,limit,last:performance.now()});
  drawOutputs();
}
function paintComparison(now){
  const s=comparisonState;
  if(!s.playing)return;
  s.turns=Math.min(s.limit,s.turns+Math.max(0,now-s.last)/3000);
  s.last=now;
  if(s.turns>=s.limit)s.playing=false;
  drawOutputs();
}
function drawOutputs(){
  const {turns,playing}=comparisonState;
  $('#cmp-input').value=turns;
  setPlayback($('#cmp-play'),playing);
  $('#cmp-value').value=turns.toFixed(2)+tr(' 圈',' rev');
  comparison.querySelectorAll('[data-mechanism]').forEach((button,i)=>{
    const ctx=button.querySelector('canvas').getContext('2d');
    ctx.save();
    ctx.setTransform(2,0,0,2,0,0);
    ctx.clearRect(0,0,320,240);
    drawMechanism(ctx,i,turns);
    ctx.restore();
    const {rate,linear}=examples[i];
    const result=rate*turns*(linear?1:360);
    button.querySelector('output').value=(result>0?'+':'')+result.toFixed(linear?2:1)+(linear?' mm':'°');
  });
}
function renderFactory(){
  const {selected,part}=comparisonState;
  const model=examples[selected],component=model.parts[part];
  const panel=$('#factory');
  comparison.querySelectorAll('[data-mechanism]').forEach((el,i)=>el.setAttribute('aria-pressed',String(i===selected)));
  const attributes=[
    [tr('加工路线','Process'),'process'],[tr('关键精度','Precision'),'precision'],
    [tr('量产难点','Scale-up risk'),'risk'],[tr('检验方法','Inspection'),'check']
  ];
  panel.innerHTML=`<div class="eyebrow">0${selected+1}　/　04　 ·　 ${tr('原理与制造','DESIGN & PRODUCTION')}</div>
    <h2>${model.name}</h2>
    <div class="compare-key"><span>${model.input}</span><span>${model.output}</span><span>${model.fixed}</span></div>
    <p>${model.principle}</p>
    <div class="equation">${model.linear?tr('位移','Travel'):tr('输出角','Output')} = ${model.formula}</div>
    <small>${model.linear?tr('示例取向右为正，螺母受导轨约束。','Rightward travel is positive. The guide prevents nut rotation.'):tr('θ 为输入角。正值同向，负值反向。','θ is input angle. A minus sign means reverse rotation.')}</small>
    <p><b>${tr('选型取舍','Trade-off')}</b>　${model.tradeoff}</p>
    <h3>${tr('关键零件如何制造？','How are the parts made?')}</h3>
    <div class="factory-parts">${model.parts.map((item,i)=>`<button class="btn" data-component="${i}" aria-pressed="${i===part}">${item.name}</button>`).join('')}</div>
    <dl>${attributes.map(([label,key])=>`<div><dt>${label}</dt><dd>${component[key]}</dd></div>`).join('')}</dl>
    <small>${tr('典型工艺示例，具体公差和验收条件以设计图纸为准。','Process examples. Tolerances and acceptance criteria depend on the drawing.')}</small>
    <details><summary>${tr('参考资料 · 联网查看','References · Online')}</summary>
    ${model.sources.map(source=>`<a target="_blank" rel="noopener noreferrer" href="${esc(source.url)}">${esc(source.title)} ↗</a>`).join('')}</details>`;
  for(const button of panel.querySelectorAll('[data-component]'))button.onclick=()=>{
    comparisonState.part=Number(button.dataset.component);
    renderFactory();
    panel.querySelector('[aria-pressed=true]').focus({preventScroll:true});
  };
  if(panel.dataset.selected!==String(selected))panel.scrollTop=0;
  panel.dataset.selected=selected;
}
