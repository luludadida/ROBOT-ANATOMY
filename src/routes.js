/* [INPUT]: G1 网格、关节树、板卡与落地后的足底参考点
[OUTPUT]: 五条双语路径、站姿副本、livePoint 和 soleClearance
[POS]: 同一站点连接系统视图的站姿快照与动作实验的世界坐标
[PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md */
function captureRoutes(){
  const body=new T.Group();
  const shell=new T.MeshStandardMaterial({color:lin(0x536579),metalness:.68,roughness:.52,envMapIntensity:.48});
  const limb=new T.MeshStandardMaterial({color:lin(0x899db1),metalness:.68,roughness:.52,envMapIntensity:.55});
  for(const source of allMeshes){
    const mesh=new T.Mesh(source.geometry,source.userData.mat==='dark'?MAT.real.dark:source.userData.id.startsWith('left_')?limb:shell);
    mesh.matrixAutoUpdate=false;
    mesh.matrix.copy(source.matrixWorld);
    body.add(mesh);
  }
  body.position.y=-.66;
  // ground() updates the world matrices before motion overlays are projected.
  const anchors=new Map();
  function livePoint(point,out){
    const {node,local}=anchors.get(point);
    return out.copy(local).applyMatrix4(node.matrixWorld);
  }
  function at(node,local=new T.Vector3()){
    const point=new T.Vector3();
    anchors.set(point,{node,local});
    return livePoint(point,point).add(body.position);
  }
  const board=id=>at(O.boards.find(g=>g.userData.id===id));
  const joint=id=>at(jointByName['left_'+id+'_joint'].frame);
  const soleId='left_ankle_roll_link';
  const pads=solePts.filter(([id])=>id===soleId).map(([,point])=>point);
  const sole=linkObj[soleId];
  const center=pads.reduce((sum,p)=>sum.add(p),new T.Vector3()).divideScalar(pads.length);
  const foot=at(sole,center);
  const corner=new T.Vector3();
  function soleClearance(){
    let lowest=Infinity;
    for(let i=0;i<pads.length;i++){
      lowest=Math.min(lowest,corner.copy(pads[i]).applyMatrix4(sole.matrixWorld).y);
    }
    return Math.max(0,lowest);
  }
  const knee=joint('knee'),hip=joint('hip_pitch'),ankle=joint('ankle_pitch');
  const pc=board('loco'),pelvis=at(linkObj.pelvis);
  const routes=[
    {
      title:['能量流','Power'],color:'#ffb25e',
      note:['以左膝用电为例。电源为驱动器供电，转子产生机械运动。','For the left knee, electrical power reaches the drive and the motor produces motion.'],
      stops:[
        [board('battery'),'电池组','Battery','储存电能。电池管理系统监测电压、电流和温度。','Cells store energy. The BMS monitors voltage, current and temperature.','直流电压 U','DC voltage U'],
        [board('power'),'配电板','Distribution','把电能分配到各支路。这里仅跟随左腿支路。','The board distributes power across branches. Follow the left leg branch.','支路电流 I','Branch current I'],
        [hip,'左腿支路','Leg supply','线束从躯干经髋部进入腿部。该标记表示经过位置。','The harness enters the leg through the hip. This marker denotes a waypoint.','输入功率 P','Input power P'],
        [knee,'膝关节驱动器','Knee drive','功率开关调节绕组电流。电机产生转矩，带动减速器。','Power switches regulate winding current. Motor torque drives the reduction stage.','电机转矩 τ','Motor torque τ']
      ]
    },{
      title:['信息流','Feedback'],color:'#6cd7ff',
      note:['跟随膝关节角度反馈，观察信息如何从关节回到控制器。','Follow measured joint position back to the controller.'],
      stops:[
        [knee,'膝部编码器','Encoder','编码器测量转角，驱动板读取并整理反馈。','An encoder senses rotation. The driver board reads and packages feedback.','测得转角 θ','Measured angle θ'],
        [hip,'电机总线','Motor bus','状态数据通过通信链路回传。髋部是路径示意点。','The bus carries state data upstream. The hip marks a waypoint.','角度反馈 θ','Angle feedback θ'],
        [pc,'运动控制器','Controller','控制器结合关节状态与惯性数据估计身体姿态。','The controller combines joint state and inertial readings to estimate posture.','姿态估计','Pose estimate']
      ]
    },{
      title:['控制流','Commands'],color:'#c7a2ff',
      note:['以屈膝时的目标转矩为例。控制目标和状态反馈可以共用通信链路。','Follow a torque command for knee flexion. Feedback can share the same bus.'],
      stops:[
        [pc,'运动控制器','Controller','控制器依据动作目标与当前姿态生成关节指令。','The controller computes joint commands from a movement goal and current posture.','目标转矩 τ*','Torque target τ*'],
        [hip,'电机总线','Motor bus','通信链路传递指令。这里没有把髋关节当作计算节点。','The bus carries commands. The hip is a waypoint, not a required computation stage.','转矩指令 τ*','Torque command τ*'],
        [knee,'膝部驱动板','Knee driver','驱动板结合反馈调节相电流，让电机输出转矩。','Local feedback helps the driver regulate phase currents and produce torque.','相电流 i','Phase current i']
      ]
    },{
      groundedOnly:true,title:['力传递','Load path'],color:'#68ebce',
      note:['站立时，地面支撑力经左脚传入身体。另一条腿也参与承重。','During stance, support from the ground reaches the trunk via both legs. Trace the left side.'],
      stops:[
        [foot,'足底接触','Sole contact','地面向脚施加接触力。标记仅表示足底区域。','The ground applies contact forces to the foot. This point only locates the sole.','地面反力 F','Ground reaction F'],
        [ankle,'踝关节','Ankle','踝部传递载荷，关节力矩参与调节脚掌姿态。','The ankle carries loads and applies moments to orient the foot.','踝关节力矩','Ankle moment'],
        [knee,'膝关节','Knee','小腿将载荷传向膝部，轴承支撑转动。','The shank transfers loads to the knee, where bearings support rotation.','膝关节载荷','Knee load'],
        [hip,'髋关节','Hip','大腿与髋部把载荷传给骨盆。','The thigh and hip carry loads into the pelvis.','髋关节载荷','Hip load'],
        [pelvis,'骨盆','Pelvis','骨盆连接下肢与躯干。此处没有计算各关节的实际受力。','The pelvis connects legs to trunk. Actual joint forces are not computed.','骨盆载荷','Pelvic load']
      ]
    },{
      example:'knee-error',title:['闭环控制','Closed loop'],color:'#6096ff',
      note:['左膝屈曲时，每次测得的新角度都会用于下一轮调节。这里用转矩指令演示闭环原理。','Each new knee angle informs the next correction. This example uses a torque command to illustrate feedback control.'],
      stops:[
        [knee,'膝部编码器','Knee encoder','读取当前膝角 θ，送回控制器。','Read the current knee angle θ and send it to the controller.','当前膝角 θ','Knee angle θ'],
        [pc,'运动控制器','Controller','用目标角度 θ* 减去当前角度 θ。控制器结合角度误差和关节速度，计算目标转矩。','Subtract θ from the target angle θ*. The controller uses this error and joint speed to calculate a torque target.','目标转矩 τ*','Torque target τ*'],
        [knee,'膝部驱动器','Knee drive','驱动器按指令调节绕组电流。电机通过减速器带动小腿，实际运动还受外部载荷影响。','The drive regulates winding current. The motor acts through the reducer to move the shank. External loads affect the motion.','电机转矩 τ','Motor torque τ'],
        [knee,'编码器复测','Encoder update','编码器再次读取膝角。即使负载改变，控制器也能用这次读数重新计算误差。','The encoder samples the knee angle again. The controller uses the new reading to recalculate the error as loads change.','更新膝角 θ','Updated angle θ']
      ]
    }
  ];
  return {body,routes,livePoint,soleClearance};
}
