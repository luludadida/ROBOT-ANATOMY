/* [INPUT]: scene.js 的关节限位、mission.js 的深蹲对照、mechanisms.js 的齿数与 INFO 的来源
[OUTPUT]: kneeEvidence、evidenceBadge 和 evidencePanel
[POS]: 左膝评审共用的双语数据、证据类型与核验依据
[PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md */
const evidenceTypes={
  A:['官方文件','Official document'],
  B:['可复核的实测或拆解','Documented measurement or teardown'],
  C:['模型计算','Model calculation'],
  D:['教学假设','Teaching assumption'],
  '?':['待核验','Unverified']
};
function evidenceBadge(grade){
  const title=tr(...evidenceTypes[grade]);
  return `<span class="ev-grade" data-grade="${grade}" title="${title}" aria-label="${grade} · ${title}">${grade}</span>`;
}
function kneeEvidence(){
  const knee=jointByName.left_knee_joint;
  const [lower,upper]=[knee.lower,knee.upper].map(q=>(q*DEG).toFixed(1)+'°');
  const {low,high,delta}=squatComparison()[1];
  const {sun,ring}=mechanismSpecs[0];
  const revision='deeb607f3a8945a394f53068c28b3a88dde7ff06';
  const unknown=tr('未知','Unknown');
  return [
    {
      id:'range',grade:'A',label:tr('左膝模型限位','Left knee model limits'),
      value:`${lower} – ${upper}`,
      basis:tr('G1 29 自由度模式 15 的 left_knee_joint。将 URDF 上下限从弧度换算为角度。实机带载行程需另测。',
        'G1 29 DOF mode 15, left_knee_joint. URDF limits converted from radians to degrees. Loaded travel needs hardware testing.'),
      url:INFO.refs.urdf[1].replace('/blob/master/',`/blob/${revision}/`)
    },
    {
      id:'delta',grade:'C',label:tr('左膝俯仰角差','Knee pitch difference'),
      value:delta.toFixed(1)+'°',
      basis:tr(`预设动作第 2 秒，半蹲为 ${low.toFixed(1)}°，深蹲为 ${high.toFixed(1)}°。角度差无法说明起身需要多大扭矩。`,
        `At 2 s, the half and full squat presets give ${low.toFixed(1)}° and ${high.toFixed(1)}°. The difference cannot establish the torque needed to stand.`),
      url:''
    },
    {
      id:'ratio',grade:'D',label:tr('教学减速比','Example reduction'),
      value:`${1+ring/sun}:1`,
      basis:tr(`固定内齿圈，太阳轮输入，行星架输出。示例齿数给出 1 + ${ring} / ${sun}。仅用于解释传动原理。`,
        `Fixed ring, sun input, carrier output. Illustrative tooth counts give 1 + ${ring} / ${sun}. This describes the teaching model only.`),
      url:''
    },
    {
      id:'actualRatio',grade:'?',label:tr('实机减速比','Hardware reduction'),
      value:unknown,
      basis:tr('索取对应批次的传动规格书，或同步记录电机轴与输出轴的转角，核对转角比。',
        'Request the drive specification for this batch or compare synchronized motor and output shaft angles.'),
      url:''
    },
    {
      id:'torque',grade:'?',label:tr('持续输出扭矩','Continuous torque'),
      value:unknown,
      basis:tr('URDF 的 effort 限值无法证明持续输出。需核对转速、环境温度和散热条件下的热稳态测试。',
        'The URDF effort limit does not establish continuous torque. Request thermal steady-state tests with speed, ambient temperature and cooling conditions.'),
      url:''
    }
  ];
}
function evidencePanel(){
  const items=kneeEvidence().map(({id,grade,label,value,basis,url})=>
    `<article data-evidence="${id}">
      <header>${evidenceBadge(grade)}<span>${esc(label)}</span><strong>${esc(value)}</strong></header>
      <p>${esc(basis)}</p>
      ${url?`<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${tr('宇树 URDF 原文','Unitree URDF')} ↗</a>`:''}
    </article>`).join('');
  const legend=Object.entries(evidenceTypes).map(([grade,names])=>
    `<div>${evidenceBadge(grade)}<span>${tr(...names)}</span></div>`).join('');
  return `<div class="ev-list">${items}</div>
    <details class="ev-legend"><summary>${tr('证据类型说明','Evidence key')}</summary>${legend}
    <p>${tr('字母标记来源类型。判断是否适用，还需核对版本和工况。','Letters identify source types. Check the hardware version and operating conditions before applying a claim.')}</p></details>`;
}
