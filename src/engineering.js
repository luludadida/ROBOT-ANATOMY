/* [INPUT]: loadStats 任务负载、bomRoutes 传动分类、validAmount 数值边界与双语单位
[OUTPUT]: newEngineering、validEngineering、driveDemand、engineeringVerdict 和 engineeringFields
[POS]: 单点与时序负载的驱动和制动初筛，供选型、物料和整机预算共用
[PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md */
function engineeringFields(){
  return {
    torque:[tr('输出扭矩','Output torque'),'N·m',60],
    speed:[tr('关节角速度','Joint speed'),'rad/s',3],
    duty:[tr('负载占空比','Loaded duty'),'%',25],
    arm:[tr('有效力臂','Moment arm'),'mm',40],
    peak:[tr('允许峰值扭矩','Peak torque limit'),'N·m',4],
    continuous:[tr('允许持续扭矩','Continuous limit'),'N·m',2],
    rpm:[tr('转速上限','Speed limit'),'rpm',2500],
    power:[tr('峰值轴功率上限','Peak shaft limit'),'W',300],
    ratio:[tr('减速比','Reduction'),'×'],
    lead:[tr('丝杠导程','Screw lead'),'mm/rev'],
    efficiency:[tr('传动效率','Drive efficiency'),'%'],
    capacity:[tr('允许输出扭矩','Torque limit'),'N·m'],
    thrust:[tr('允许轴向力','Thrust limit'),'N']
  };
}
function newEngineering(demo){
  const init=value=>demo?String(value):'';
  const group=keys=>Object.fromEntries(keys.map(k=>[k,init(engineeringFields()[k][2])]));
  const motor=()=>group(['peak','continuous','rpm','power']);
  const rotary=(ratio,eff,limit)=>({ratio:init(ratio),efficiency:init(eff),capacity:init(limit)});
  const linear=(lead,eff,limit)=>({lead:init(lead),efficiency:init(eff),thrust:init(limit)});
  return {
    duty:group(['torque','speed','duty','arm']),rotary:motor(),linear:motor(),
    planetary:rotary(20,90,80),harmonic:rotary(100,75,80),
    roller:linear(5,85,2000),ball:linear(8,90,1200)
  };
}
function engineeringMax(key){
  return ['duty','efficiency'].includes(key)?100:1e7;
}
function validEngineering(data){
  return Object.values(data).every(group=>Object.entries(group).every(([k,v])=>v===''||
    (/^[0-9.eE+-]+$/.test(v)&&validAmount(v,.0001,engineeringMax(k)))));
}
function driveDemand(scenario,side,id=scenario[side].drive){
  const e=scenario.engineering,d=e.duty,drive=e[id],motor=e[side],linear=side==='linear';
  const eta=drive.efficiency/100,r=d.arm/1000;
  // rad at the motor per rad at the joint. Direct screw coupling, constant moment arm.
  const ratio=linear?(r&&drive.lead?2*Math.PI*r*1000/drive.lead:null):+drive.ratio||null;
  const trace=scenario.loads?loadStats(scenario):null;
  const t=trace?.torque??(+d.torque||null),w=trace?.speed??(+d.speed||null);
  const load=t!==null&&(!linear||r)?t/(linear?r:1):null;
  const rpm=ratio&&w!==null?w*ratio*30/Math.PI:null;
  const output=trace?Math.max(trace.posPeak,trace.negPeak):t!==null&&w!==null?t*w:null;
  const averageOutput=trace?.positive??(output!==null&&d.duty?output*d.duty/100:null);
  const braking=trace?eta?trace.negative*eta:null:0;
  const loss=averageOutput!==null&&eta?averageOutput*(1/eta-1)+(trace?.negative||0)*(1-eta):null;
  const power=output!==null&&eta?(trace?Math.max(trace.posPeak/eta,trace.negPeak*eta):output/eta):null;
  const torque=ratio&&eta&&t!==null?(trace?Math.max(trace.posTorque/eta,trace.negTorque*eta):t/eta)/ratio:null;
  const rms=torque===null?null:trace?Math.sqrt(trace.posSq/eta**2+trace.negSq*eta**2)/ratio:
    d.duty?torque*Math.sqrt(d.duty/100):null;
  const checks=[
    [linear?tr('轴向力','Axial force'):tr('关节扭矩','Joint torque'),load,linear?drive.thrust:drive.capacity,linear?'N':'N·m'],
    [tr('峰值扭矩','Peak torque'),torque,motor.peak,'N·m'],
    [tr('转速','Speed'),rpm,motor.rpm,'rpm'],
    [tr('轴功率','Shaft power'),power,motor.power,'W'],
    [tr('热负荷 · RMS','Thermal · RMS'),rms,motor.continuous,'N·m']
  ].map(([name,value,limit,unit])=>({name,value,limit,unit,use:value!=null&&limit?value/limit:null}));
  const failed=checks.filter(c=>c.use!=null&&c.use>1+1e-10);
  const missing=checks.filter(c=>c.use==null);
  const level=failed.length?'fail':missing.length?'unknown':'pass';
  const label={fail:tr('超限','Over limit'),unknown:tr('待补参数','Incomplete'),pass:tr('初筛通过','Within limits')}[level];
  const reason=[failed.length?tr('超限项 · ','Over · ')+failed.map(c=>c.name).join(' / '):'',
    missing.length?tr('待核项 · ','Missing · ')+missing.map(c=>c.name).join(' / '):''].filter(Boolean).join(' · ');
  return {checks,level,label,reason,ratio,output,power,rms,rpm,torque,load,loss,averageOutput,braking};
}
function engineeringVerdict(scenario,side){
  return driveDemand(scenario,side);
}
function engineeringNumber(n){
  if(n==null)return '—';
  if(n!==0&&Math.abs(n)<.01)return n.toExponential(2);
  return Number(n.toFixed(2)).toLocaleString('en-US',{maximumFractionDigits:2});
}
function engineeringScope(s){
  if(s&&loadStats(s))return tr('逐段正向驱动或反向制动。峰值取绝对值，RMS 按时长加权。另核热容量、速度曲线与实际力臂。','Signed work per interval, absolute peaks and time-weighted RMS. Check thermal capacity, speed curves and actual moment arm.');
  return tr('按恒定扭矩与速度同时出现、其余时间卸载估算。RMS 仅筛查热负荷，不预测温升。另核电机扭矩转速曲线、峰值时长、加速惯量、行程、散热与寿命。','Constant simultaneous torque and speed, unloaded otherwise. RMS screens thermal load only. Check torque–speed curves, peak duration, inertia, stroke, cooling and life.');
}
function engineeringSources(){
  return [
    ['Oriental Motor · RMS','https://blog.orientalmotor.com/motor-sizing-basics-part-3-acceleration-torque-and-rms-torque'],
    ['THK · '+tr('丝杠驱动扭矩','Screw torque'),'https://www.thk.com/eu/en/products/ball_screw/selection/0013/'],
    ['maxon · '+tr('传动效率','Drive efficiency'),'https://www.maxongroup.com/en-au/knowledge-and-support/blog/on-the-efficiency-of-drive-components-26298']
  ];
}
