/* [INPUT]: 四组 market 数据、supplyMap 的部件标识和 locale.js 的 tr
[OUTPUT]: sourcingStudy、marketRows、lotCost、candidateResult、sourcingPlan 与 sourcingNotes
[POS]: 执行器采购情景与评审计算。按部件隔离工况，按产品隔离报价
[PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md */
const sourcingStudy=new Map();
function marketRows(id){
  return [...gearMarket(),...linearMarket(),...motorMarket(),...controlMarket()].filter(row=>row.part===id);
}
function sourcingPlan(id){
  if(!sourcingStudy.has(id))sourcingStudy.set(id,{
    volume:'',deadline:'',task:'',weights:['35','25','20','20'],
    entries:marketRows(id).map(()=>({price:'',freight:'',moq:'',yield:'',setup:'',days:'',gate:'',notes:'',scores:['','','','']}))
  });
  return sourcingStudy.get(id);
}
function sourcingNotes(id){
  return {
    ...controlSourcingNotes(),
    planetary:[
      tr('齿轮配组与行星架孔位','Gear matching and carrier bores'),
      tr('比较同速比、同支承方式的连续输出扭矩与回差。','Match ratio and support arrangement before comparing continuous output torque and backlash.'),
      tr('核对法兰、输入轴与轴向长度。用相同负载谱复测温升、均载与磨损，确认配组淘汰率。','Check flange, input shaft and axial length. Repeat thermal, load sharing and wear tests on the same duty cycle. Request matched-set rejects.')],
    harmonic:[
      tr('柔轮装夹、齿形与寿命','Cup clamping, tooth form and life'),
      tr('分清组件与带轴承总成，统一输入转速、速比、额定寿命及刚度区间。','Separate component sets from supported units. Align input speed, ratio, rated life and stiffness range.'),
      tr('核对波发生器接口与润滑要求，按同一反转次数复测传动误差和柔轮裂纹。','Check wave generator interfaces and lubrication. Retest transmission error and cup cracking after equal reversals.')],
    motor:[
      tr('绕组良率与磁材来源','Winding yield and magnet supply'),
      tr('先统一母线电压、绕组版本、冷却方式和温升限值，再比较持续扭矩。','Match bus voltage, winding, cooling and temperature limits before comparing continuous torque.'),
      tr('核对磁钢来源和替代料认证周期。更换定转子后复标电流环，复测退磁裕量和温升。','Check magnet provenance and alternate qualification time. Retune the current loop and retest demagnetization margin and temperature.')],
    encoder:[
      tr('码盘同心度与标定节拍','Concentricity and calibration time'),
      tr('分辨率与整机测角精度分列，统一码制、通信协议、采样延迟和温区。','Separate resolution from installed accuracy. Match coding, protocol, sampling latency and temperature range.'),
      tr('验证安装偏心、供电与读头间隙，再测整圈角误差、断电恢复和通信异常。','Verify eccentricity, power and readhead gap. Test full-turn error, power recovery and communication faults.')],
    bearing:[
      tr('套圈磨削与装配预紧','Race grinding and preload'),
      tr('统一轴承结构、载荷方向、寿命定义与预紧条件，静载荷与动载荷分列。','Match bearing geometry, load direction, life definition and preload. Separate static and dynamic ratings.'),
      tr('对照配合公差和润滑条件，在同一壳体内复测启动力矩、温升、刚度与跳动。','Match fit and lubrication. Test starting torque, temperature, stiffness and runout in the same housing.')],
    roller:[
      tr('螺纹一致性与支撑刚度','Thread matching and support stiffness'),
      tr('区分标准式与反向式，按同导程、有效行程和载荷谱比较寿命。','Separate standard and inverted designs. Compare life at equal lead, travel and duty cycle.'),
      tr('核对端部接口、预紧和润滑，在目标峰值推力下测温升、反向间隙及耐久性。','Check shaft ends, preload and lubrication. Retest heat, reversal clearance and endurance under the target thrust cycle.')],
    ball:[
      tr('滚道精加工与行程误差','Race finishing and travel error'),
      tr('统一公称直径、导程、精度等级与回流形式。额定动载荷不能直接当作推力目标。','Match diameter, lead, accuracy class and recirculation. Dynamic rating alone does not define target thrust.'),
      tr('复核螺母安装和支承，按目标转速及行程测反向间隙、噪声与全程误差。','Check nut mounting and end supports. Measure backlash, noise and travel error at target speed and stroke.')]
  }[id];
}
function validAmount(value,min=0,max=1e9,integer=false){
  const n=Number(value);
  return value!==''&&Number.isFinite(n)&&n>=min&&n<=max&&(!integer||Number.isInteger(n));
}
function lotCost(plan,e,volume=plan.volume){
  if(!validAmount(volume,1,1e7,true)||!validAmount(e.moq,1,1e7,true)||
     !validAmount(e.price,0.01)||!validAmount(e.freight)||!validAmount(e.setup)||!validAmount(e.yield,0.01,100))return null;
  const qty=Math.max(+e.moq,Math.ceil(volume*100/e.yield));
  const values=[+e.price,(qty-volume)*e.price/volume,e.freight/volume,e.setup/volume];
  return {qty,values,unit:values.reduce((a,b)=>a+b,0),total:qty*e.price+Number(e.freight)+Number(e.setup)};
}
function candidateResult(plan,e){
  const cost=lotCost(plan,e);
  const delivery=validAmount(plan.deadline,1,3650,true)&&validAmount(e.days,1,3650,true)?plan.deadline-e.days:null;
  const sum=plan.weights.reduce((a,b)=>a+Number(b),0);
  let status=tr('可评审','Ready for review');
  if(e.gate==='fail')status=tr('技术不符','Technical fail');
  else if(delivery!==null&&delivery<0)status=tr('超出交期','Late');
  else if(!plan.task.trim()||e.gate!=='pass')status=tr('待确认工况与准入','Confirm scope and fit');
  else if(!cost||delivery===null)status=tr('待补成本或交期','Missing cost or dates');
  else if(!e.notes.trim())status=tr('待补评审依据','Evidence needed');
  else if(!sum||!plan.weights.every(w=>validAmount(w,0,100,true)))status=tr('检查权重','Check weights');
  else if(!e.scores.every(v=>validAmount(v,1,5,true)))status=tr('待评分','Rate all criteria');
  else return {cost,delivery,status,score:e.scores.reduce((a,b,i)=>a+b*plan.weights[i],0)*20/sum};
  return {cost,delivery,status,score:null};
}
