/* [INPUT]: 持续时间、带符号的关节扭矩与角速度，工作台项目和双语标签
[OUTPUT]: newLoads、validLoads、loadStats、loadLabel、renderLoads 和 loadReport
[POS]: 任务时间序列导入、波形和时间加权统计，供工程与整机模型复用
[PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md */
function newLoads(){return {mode:'point',csv:'',source:''};}
const loadHeader='duration_s,torque_Nm,speed_rad_s';
function taskWaves(){
  return {
    walk:[tr('行走','Walk'),[[.10,26,1.3],[.12,34,-1.2],[.12,16,-.6],[.16,10,1.4],[.1,-8,-3],[.15,-13,-3.6],[.14,10,2.8],[.11,-9,2]]],
    squat:[tr('深蹲','Squat'),[[.4,10,-.4],[.55,30,-1],[.4,48,-.8],[.4,55,0],[.5,54,1.2],[.5,35,1.1],[.45,12,.3],[.8,0,0]]],
    carry:[tr('负重搬运','Carry'),[[.25,18,.6],[.5,40,1.5],[.75,38,0],[.3,44,-.6],[.3,35,1.1],[.5,36,0],[.4,28,-1.2],[.5,0,0]]],
    stairs:[tr('爬楼梯','Stairs'),[[.2,10,-1.6],[.2,25,-1.3],[.15,56,1],[.23,58,2],[.18,36,1.7],[.15,14,.6],[.12,-9,-2.2],[.17,4,-1]]]
  };
}
function readLoadCSV(text){
  const lines=text.trim().split(/\r?\n/);
  if(lines.shift()?.trim()!==loadHeader||lines.length<2||lines.length>5000||text.length>300000)throw Error(tr('请使用模板列名并提供 2–5000 行。','Use the template header and 2–5000 rows.'));
  return lines.map((line,i)=>{
    const cells=line.split(',').map(v=>v.trim());
    const [dt,t,w]=cells.map(Number);
    if(cells.length!==3||cells.some(v=>!/^[-+]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(v))||
      !(dt>=1e-7&&dt<=86400&&Math.abs(t)<=1e6&&Math.abs(w)<=1e5))
      throw Error(tr('检查 CSV 第 ','Check CSV line ')+(i+2)+tr(' 行的数值与时长。',' for valid values and positive duration.'));
    return [dt,t,w];
  });
}
function validLoads(profile){
  if(!['point','csv',...Object.keys(taskWaves())].includes(profile.mode)||profile.source.length>160)return false;
  if(!profile.csv)return profile.mode!=='csv';
  try{readLoadCSV(profile.csv);return true;}catch{return false;}
}
function loadLabel(s){
  const p=s.loads;
  if(!p||p.mode==='point')return tr('单点工况','Single point');
  return p.mode==='csv'?tr('导入 · ','Imported · ')+p.source:tr('教学 · ','Practice · ')+taskWaves()[p.mode][0];
}
function loadRows(p){
  if(p.mode==='csv')return readLoadCSV(p.csv);
  return taskWaves()[p.mode][1];
}
function summarizeLoad(rows){
  let seconds=0,torque=0,speed=0,positive=0,negative=0,posPeak=0,negPeak=0,posSq=0,negSq=0,posTorque=0,negTorque=0;
  for(const [dt,t,w] of rows){
    const power=t*w;
    seconds+=dt;
    torque=Math.max(torque,Math.abs(t));
    speed=Math.max(speed,Math.abs(w));
    if(power<0){
      negative-=power*dt;negPeak=Math.max(negPeak,-power);
      negTorque=Math.max(negTorque,Math.abs(t));negSq+=t*t*dt;
    }else{
      positive+=power*dt;posPeak=Math.max(posPeak,power);
      posTorque=Math.max(posTorque,Math.abs(t));posSq+=t*t*dt;
    }
  }
  return {seconds,torque,speed,positive:positive/seconds,negative:negative/seconds,posPeak,negPeak,posTorque,negTorque,
    posSq:posSq/seconds,negSq:negSq/seconds,rms:Math.sqrt((posSq+negSq)/seconds)};
}
let cachedLoad;
function loadStats(s){
  const p=s.loads;
  if(!p||p.mode==='point')return null;
  if(cachedLoad?.mode!==p.mode||cachedLoad.csv!==p.csv)cachedLoad={mode:p.mode,csv:p.csv,stats:summarizeLoad(loadRows(p))};
  return cachedLoad.stats;
}
function loadScope(){
  return tr('按每段时长加权，逐段计算扭矩与角速度的乘积。负功按制动处理，假设正反向传动效率相同、能量不回收。静止保持仍计入 RMS。','Time-weighted synchronous samples. Negative work is braking with equal forward and reverse efficiency and no recovery. Holding torque contributes to RMS.');
}
function loadReport(s){
  const a=loadStats(s);
  return ['## '+tr('任务负载谱','Task profile'),'','    '+loadLabel(s),'',...(a?[loadScope(),
    tr('片段时长','Duration')+' '+engineeringNumber(a.seconds)+' s · RMS '+engineeringNumber(a.rms)+' N·m',
    tr('平均正功率 / 平均吸收功率','Mean positive / absorbed power')+' · '+engineeringNumber(a.positive)+' / '+engineeringNumber(a.negative)+' W',
    tr('同一片段重复用于所有目标关节。导入数据的来源和标定由使用者核验。','The same segment repeats on all modeled joints. Confirm provenance and calibration of imported data.')]:[])];
}
function waveChart(rows){
  const a=summarizeLoad(rows);
  const paths=[[tr('扭矩','Torque'),'N·m',a.torque],[tr('角速度','Speed'),'rad/s',a.speed],[tr('机械功率','Power'),'W',Math.max(a.posPeak,a.negPeak)]];
  return `<svg class="wave-chart" viewBox="0 0 940 313" role="img" aria-label="${tr('同步负载曲线','Synchronized task traces')}">
    ${paths.map(([label,unit,max],i)=>{
      const y=48+98*i;
      let time=0;
      const points=rows.map(([dt,t,w])=>{
        const yv=y-38*[t,w,t*w][i]/(max||1);
        const x=108+810*time/a.seconds;
        time+=dt;
        return `${x.toFixed(2)},${yv.toFixed(2)} ${(108+810*time/a.seconds).toFixed(2)},${yv.toFixed(2)}`;
      }).join(' ');
      return `<text x="0" y="${y-5}">${label}</text><text x="0" y="${y+15}">±${engineeringNumber(max)} ${unit}</text>
      <path d="M108 ${y}h810" stroke="var(--line)"/><polyline points="${points}" fill="none" stroke="${['var(--accent)','var(--bp)','var(--y)'][i]}" stroke-width="2"/>`;
    }).join('')}
    ${Array.from({length:6},(_,i)=>`<text x="${108+i*162}" y="308" text-anchor="middle">${engineeringNumber(i*a.seconds/5)} s</text>`).join('')}</svg>`;
}
function renderLoads(root){
  const panel=studyFrame(root,'loads'),s=assembly[assembly.mode],p=s.loads;
  const waves=taskWaves(),a=loadStats(s);
  const choices=[['point',tr('单点','Point')],...Object.keys(waves).map(k=>[k,waves[k][0]]),...(p.csv?[['csv',tr('导入记录','Imported')]]:[])];
  const rows=a?loadRows(p):waves.walk[1];
  panel.innerHTML=`<div class="profile-picker">${choices.map(([key,label])=>`<button class="btn" data-wave="${key}" aria-pressed="${key===p.mode}">${label}</button>`).join('')}
    <button class="btn" id="wave-import">${tr('导入 CSV','Import CSV')}</button><input id="wave-file" type="file" accept=".csv,text/csv" hidden>
    <button class="btn" id="wave-download">${a?tr('导出片段','Export segment'):tr('下载 CSV 模板','CSV template')}</button></div>
    <p role="alert" id="wave-error"></p>
    <div class="eng-answer">${esc(loadLabel(s))}<small>${tr('四种内置波形均为虚构教学数据。实测请导入同步关节日志。','All four presets are illustrative. Import a synchronized joint log for measured data.')}</small></div>
    ${a?`<div class="wave-metrics">${[[tr('片段时长','Duration'),a.seconds,'s'],[tr('峰值扭矩','Peak torque'),a.torque,'N·m'],['RMS',a.rms,'N·m'],[tr('正功率均值','Mean positive'),a.positive,'W'],[tr('吸收功率均值','Mean absorbed'),a.negative,'W']].map(([label,v,unit])=>`<span>${label}<b>${engineeringNumber(v)} ${unit}</b></span>`).join('')}</div>
    <div class="wave-scroll">${waveChart(rows)}</div>`:`<p>${tr('当前沿用性能选型的单点与占空比。选择一条曲线或导入数据即切换计算依据。','Sizing uses a single operating point and duty. Select a trace or import a file to switch the calculation.')}</p>`}
    <p>${loadScope()}</p>
    <p><code>${loadHeader}</code> · ${tr('每行是一个持续区间，单位为秒、N·m、rad/s。保留正负号，扭矩和速度用同一轴向。2–5000 行。文件名作为来源标识，原始数据随项目备份。','Each row spans one interval in seconds, N·m, rad/s. Use the same signed axis. 2–5000 rows. Filename and samples are kept in project backups.')}</p>
    <div class="eng-actions"><button class="btn primary" data-load-next="performance">${tr('复核性能','Check limits')} →</button><button class="btn" data-load-next="budget">${tr('查看整机预算','View budget')} →</button></div>`;
  for(const b of panel.querySelectorAll('[data-wave]'))b.onclick=()=>{p.mode=b.dataset.wave;saveResearch();renderLoads(root);};
  for(const b of panel.querySelectorAll('[data-load-next]'))b.onclick=()=>visitMarket(supply.id,b.dataset.loadNext);
  $('#wave-download').onclick=()=>downloadReview([loadHeader,...rows.map(r=>r.join(','))],'joint-load.csv','text/csv');
  $('#wave-import').onclick=()=>$('#wave-file').click();
  $('#wave-file').onchange=async event=>{
    const file=event.target.files[0];
    if(!file)return;
    try{
      if(file.size>300000)throw Error(tr('CSV 超过 300 KB','CSV exceeds 300 KB'));
      const csv=await file.text();
      readLoadCSV(csv);
      if(!panel.isConnected||s!==assembly[assembly.mode])return;
      if(p.csv&&p.csv!==csv)addVersion(tr('替换负载谱前','Before replacing profile'));
      Object.assign(p,{mode:'csv',source:file.name.slice(0,160),csv});
      saveResearch();renderLoads(root);
    }catch(error){event.target.value='';panel.querySelector('#wave-error').textContent=error.message;}
  };
}
