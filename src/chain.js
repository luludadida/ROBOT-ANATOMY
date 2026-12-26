/* [INPUT]: icons.js 的线性图标、manufacturingData 的双语零件资料、drawMechanism 的机构图与 locale.js 的语言选择
[OUTPUT]: openChain 打开产业链，按机构及零件切换工艺、检验和应用示例
[POS]: 工作台产业链导航的独立对话框
[PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md */
const chainState={family:0,part:0};

// The family and part order follows the mechanism drawings and manufacturingData.
function chainRoutes(){
  return [
    {
      takeaway:tr('齿轮和销孔的加工精度影响行星轮之间的载荷分配','Gear and pin bore accuracy affect how planets share the load'),
      equipment:[tr('滚齿机、磨齿机','Gear hobber and gear grinder'),tr('精镗加工中心','Precision boring center')],
      application:tr('旋转关节 · 多轮分担载荷','Rotary joint · Load sharing'),
      question:tr('装成一组后，各行星轮能否同时接触并分担载荷？','Once assembled, do all planets engage together and share the load?')
    },
    {
      takeaway:tr('验证柔轮疲劳寿命，需要模拟关节反复运动时的弯曲','Flexspline fatigue testing must account for repeated bending'),
      equipment:[tr('车床、胀套与滚齿机','Lathe, expanding mandrel and gear hobber'),tr('铣床、轮廓磨床','Mill and profile grinder')],
      application:tr('旋转关节 · 单级大减速比','Rotary joint · High single-stage reduction'),
      question:tr('在关节反复运动的工况下，如何验证柔轮的疲劳寿命？','How would you verify flexspline fatigue life over repeated joint cycles?')
    },
    {
      takeaway:tr('摆线盘轮廓与针齿位置共同影响接触分布','Disc profile and pin position shape the contact pattern'),
      equipment:[tr('成形磨床与砂轮修整器','Form grinder and wheel dresser'),tr('带分度装置的加工中心','Machining center with indexing fixture')],
      application:tr('旋转关节 · 多齿接触','Rotary joint · Multi-pin contact'),
      question:tr('在负载变化时，针齿与摆线盘的实际接触分布怎样变化？','How does load change the contact pattern between the pins and disc?')
    },
    {
      takeaway:tr('温升和换向间隙都会影响丝杠的定位精度','Thermal growth and reversal play affect screw positioning accuracy'),
      equipment:[tr('螺纹磨床、外圆磨床','Thread and cylindrical grinders'),tr('内滚道加工与滚珠分选设备','Raceway machining and ball sorting equipment')],
      application:tr('直线执行器 · 轴向定位','Linear actuator · Axial positioning'),
      question:tr('执行器连续往复后，温升和换向间隙会怎样影响定位？','How do thermal growth and reversal play affect positioning over repeated strokes?')
    }
  ];
}

function openChain(){
  pauseLab();
  const dialog=$('#chain');
  dialog.setAttribute('aria-labelledby','chain-heading');
  renderChain();
  dialog.showModal();
  dialog.scrollTop=0;
}
function renderChain(){
  const dialog=$('#chain');
  const {family,part}=chainState;
  const catalog=manufacturingData();
  const drive=catalog[family], item=drive.parts[part], route=chainRoutes()[family];
  const choice=(key,i,label,active)=>`<button class="btn" data-chain-${key}="${i}" aria-pressed="${i===active}">${label}</button>`;
  const field=(label,value)=>`<dt>${label}</dt><dd>${value}</dd>`;
  dialog.innerHTML=`
    <div class="chain-wrap">
      <div class="chain-head">
        <div><div class="eyebrow">${tr('传动产业链','TRANSMISSION SUPPLY CHAIN')}</div>
          <h2 id="chain-heading">${route.takeaway}</h2></div>
        <button class="btn" id="chain-language">${lineIcon('language')}${tr('EN','简中')}</button>
        <button class="btn" id="chain-exit" autofocus>${lineIcon('back')}${tr('返回','Back')}</button>
      </div>
      <p class="chain-note">${tr('选择一种传动和一个零件，追踪加工、检验与应用。以下为通用工艺示例，不能据此判断 G1 的实际供应商或配置。','Choose a drive and part to trace machining, inspection and application. These examples do not identify G1 suppliers or installed hardware.')}</p>
      <div class="chain-families">${catalog.map((model,i)=>choice('family',i,`<canvas width="320" height="240" aria-hidden="true"></canvas>${model.name}`,family)).join('')}</div>
      <div class="chain-parts"><span>${tr('关键零件','Part')}</span>${drive.parts.map((p,i)=>choice('part',i,p.name,part)).join('')}</div>
      <div class="chain-route" aria-live="polite">
        <section class="panel">
          <div class="eyebrow">01　${tr('上游 · 加工设备','UPSTREAM · MACHINING')}</div>
          <h3>${route.equipment[part]}</h3>
          <dl>${field(tr('加工路线','Process'),item.process)}${field(tr('量产难点','Production risk'),item.risk)}</dl>
        </section>
        <section class="panel">
          <div class="eyebrow">02　${tr('中游 · 零件检测','COMPONENT · INSPECTION')}</div>
          <h3>${item.name}</h3>
          <dl>${field(tr('关键精度','Precision'),item.precision)}${field(tr('检验方法','Inspection'),item.check)}</dl>
        </section>
        <section class="panel">
          <div class="eyebrow">03　${tr('下游 · 应用场景','DOWNSTREAM · APPLICATION')}</div>
          <h3>${route.application}</h3>
          <dl>${field(drive.name,drive.principle)}${field(tr('选型取舍','Trade-off'),drive.tradeoff)}</dl>
        </section>
      </div>
      <div class="chain-question"><b>${tr('验证问题','Validation question')}</b>${route.question}</div>
      <div class="chain-links"><span>${tr('参考资料 · 联网查看','References · Online')}</span>
        ${drive.sources.map(s=>`<a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${esc(s.title)} ↗</a>`).join('')}
      </div>
    </div>`;
  dialog.querySelectorAll('canvas').forEach((canvas,i)=>drawMechanism(canvas.getContext('2d'),i,.125));
  function redraw(selector){
    renderChain();
    dialog.querySelector(selector).focus({preventScroll:true});
  }
  dialog.querySelectorAll('[data-chain-family]').forEach((button,i)=>button.onclick=()=>{
    if(chainState.family===i)return;
    chainState.family=i;
    chainState.part=0;
    redraw('[data-chain-family][aria-pressed=true]');
  });
  dialog.querySelectorAll('[data-chain-part]').forEach((button,i)=>button.onclick=()=>{
    chainState.part=i;
    redraw('[data-chain-part][aria-pressed=true]');
  });
  $('#chain-language').onclick=()=>{switchLanguage();redraw('#chain-language');};
  $('#chain-exit').onclick=()=>dialog.close();
}
