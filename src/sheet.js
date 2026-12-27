/* [INPUT]: inspector.js 的执行器详情、已绑定的操作、双语教材、关节模型与产业链入口
[OUTPUT]: 执行器档案及与选型页共用的 angleBand 标尺
[POS]: 研究工作台右栏。沿用检视器的选择和动作入口
[PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md */
function transmissionStrip(){
  const labels=[tr('电机','Motor'),tr('减速器','Reducer'),tr('输出轴','Output shaft')];
  const fins=Array.from({length:10},(_,i)=>`<path transform="rotate(${36*i})" d="M0-9v-6"/>`).join('');
  const gears=[0,120,240].map(angle=>`<g transform="rotate(${angle})"><circle cy="-10" r="5"/><circle cy="-10" r="1"/></g>`).join('');
  return `<svg class="sheet-strip" viewBox="0 0 300 88" role="img" aria-label="${labels.join(' → ')}">
    <g fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="1.4">
      <g transform="translate(44,31)">
        <circle r="20"/><circle r="16"/><circle r="9"/><circle r="4"/>
        <g stroke="var(--accent)" stroke-width="3">${fins}</g>
      </g>
      <g transform="translate(150,31)">
        <circle r="20"/><circle r="17"/><circle r="5" fill="var(--accent)" stroke="var(--accent)"/>${gears}
      </g>
      <g transform="translate(256,31)">
        <ellipse cx="-11" rx="8" ry="19"/><ellipse cx="-11" rx="5" ry="13"/>
        <path d="M-11-19h6q7 0 8 12 M-11 19h6q7 0 8-12"/>
        <path d="M-10-7h25a4 7 0 0 1 0 14h-25a4 7 0 0 1 0-14Z" fill="var(--wash)"/>
        <ellipse cx="15" rx="4" ry="7" stroke="var(--accent)"/>
      </g>
      <path stroke="var(--accent)" d="M77 31h39m-5-4 5 4-5 4M183 31h39m-5-4 5 4-5 4"/>
    </g>
    ${labels.map((label,i)=>`<text x="${44+i*106}" y="75" text-anchor="middle" fill="currentColor">${label}</text>`).join('')}
  </svg>`;
}
function angleBand(joint){
  const degree=q=>(q*DEG).toFixed(1)+'°';
  return `<div class="angle-band">
      <div>${tr('当前模型角度','Current model angle')}<output id="angle-now"></output></div>
      <div class="travel"><i id="angle-pin"></i></div>
      <div><span>${degree(joint.lower)}</span><span>${degree(joint.upper)}</span></div>
    </div>`;
}
function enhanceSheet(sel){
  if(sel?.kind!=='module')return;
  const joint=jointByName[sel.id], key=joint.key;
  const family=INFO.motorOf[key], motor=INFO.motorFamilies[family];
  const cn=(joint.side==='Left'?'左':joint.side==='Right'?'右':'')+window.G1_INFO_ZH.joints[key].title+'执行器';
  const en=(joint.side?joint.side+' ':'')+window.G1_INFO.joints[key].title+' Actuator';
  const body=ins.querySelector('.ins-body');
  const find=selector=>body.querySelector(selector);
  const close=ins.querySelector('#ins-close');
  const sheet=document.createElement('div');
  sheet.className='actuator-sheet';
  const tabs=[
    ['overview',tr('概览','Overview')],['structure',tr('结构','Structure')],
    ['specs',tr('参数','Specs')],['sources',tr('来源','Sources')]
  ];
  sheet.innerHTML=`<div class="sheet-heading">
      <div class="sheet-code">${tr('执行系统','ACTUATION')}　/　${esc(family)}</div>
      <h2>${esc(tr(cn,en))}</h2><div class="sheet-alt" lang="${tr('en','zh-CN')}">${esc(tr(en,cn))}</div>
    </div>
    <div class="sheet-tabs" role="tablist" aria-label="${tr('执行器详情','Actuator details')}">
      ${tabs.map(([id,name])=>`<button id="sheet-tab-${id}" role="tab" data-sheet="${id}" aria-controls="sheet-${id}">${name}</button>`).join('')}
    </div>
    ${tabs.map(([id])=>`<section role="tabpanel" tabindex="0" id="sheet-${id}" aria-labelledby="sheet-tab-${id}"></section>`).join('')}`;
  const panel=id=>sheet.querySelector('#sheet-'+id);
  sheet.querySelector('.sheet-heading').prepend(close);
  const overview=panel('overview');
  overview.innerHTML=`<p>${esc(INFO.joints[key].does)}</p>
    <h3>${tr('关节参数','Joint limits')}<small>URDF</small></h3>
    ${angleBand(joint)}
    <dl class="sheet-values">
      <dt>${tr('力矩限值','Torque limit')}</dt><dd>${joint.effort} N·m</dd>
      <dt>${tr('速度限值','Speed limit')}</dt><dd>${joint.velocity} rad/s</dd>
    </dl>
    <h3>${tr('传动路径','Power path')}<small>${tr('原理示意','Schematic')}</small></h3>
    ${transmissionStrip()}
    <div class="sheet-action"></div>`;
  const actions=overview.querySelector('.sheet-action');
  const primary=find(':scope > button.primary')||find('[data-joint]');
  actions.append(primary,find('[data-route-drive]'),supplyButton());
  const structure=panel('structure');
  const [partsTitle,,boardTitle]=body.querySelectorAll('h3');
  structure.append(find('p'),partsTitle,find('.parts'),boardTitle,find('.foc'),find('.src'));
  const specs=panel('specs');
  specs.innerHTML=`<h3>${tr('关节标识','Joint ID')}</h3>
    <code>${esc(joint.name)}</code>
    <h3>${tr('同系列应用','Motor family applications')}</h3>
    <p>${esc(motor.joints)}</p>`;
  specs.append(find('.kv'),find('.note'));
  const jointButton=find('[data-joint]');
  if(jointButton)specs.append(jointButton);
  const sources=panel('sources');
  sources.innerHTML=`<h3>${tr('模型与拆解资料','Model and teardown references')}</h3>`;
  sources.append(find('p'));
  const motorSource=INFO.sources.find(([,url])=>url.includes('motor_info.md'));
  const links=[...body.querySelectorAll('.src a')];
  if(motorSource){
    const a=document.createElement('a');
    a.textContent=motorSource[0]; a.href=motorSource[1]; a.rel='noopener'; a.target='_blank';
    links.push(a);
  }
  sources.append(...links,find('[data-refs]'));
  ins.replaceChildren(sheet);
  syncAngleScale(joint);
  const controls=[...sheet.querySelectorAll('[data-sheet]')];
  function show(index){
    controls.forEach((button,i)=>{
      button.setAttribute('aria-selected',String(index===i));
      button.tabIndex=index===i?0:-1;
      panel(button.dataset.sheet).hidden=index!==i;
    });
  }
  controls.forEach((button,i)=>{
    button.onclick=()=>show(i);
    button.onkeydown=event=>{
      const n=controls.length;
      const next={ArrowLeft:(i+n-1)%n,ArrowRight:(i+1)%n,Home:0,End:n-1}[event.key];
      if(!Number.isInteger(next))return;
      event.preventDefault();
      show(next); controls[next].focus();
    };
  });
  show(0);
}

function syncAngleScale(joint){
  const marker=$('#angle-pin');
  if(!marker)return;
  const fraction=(joint.q-joint.lower)/(joint.upper-joint.lower);
  marker.style.left=(clamp(fraction,0,1)*100)+'%';
  $('#angle-now').value=(joint.q*DEG).toFixed(1)+'°';
}
