/* [INPUT]: 站立姿态下的 G1 网格、关节树、板卡与足底参考点
[OUTPUT]: 四条教学路径及其三维位置
[POS]: 从主场景提取静态副本，供系统视图独立旋转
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
  const at=obj=>obj.getWorldPosition(new T.Vector3());
  const board=id=>at(O.boards.find(g=>g.userData.id===id));
  const joint=id=>at(jointByName['left_'+id+'_joint'].frame);
  const foot=new T.Vector3();
  const pads=solePts.filter(([id])=>id.startsWith('left_'));
  for(const [id,point] of pads)foot.add(point.clone().applyMatrix4(linkObj[id].matrixWorld));
  foot.divideScalar(pads.length);
  const knee=joint('knee'),hip=joint('hip_pitch'),ankle=joint('ankle_pitch');
  const pc=board('loco'),pelvis=at(linkObj.pelvis);
  const routes=[
    {
      title:['能量流','Power'],color:'#ffb25e',
      note:['以左膝用电为例。电源为驱动器供电，转子产生机械运动。','For the left knee, electrical power reaches the drive and the motor produces motion.'],
      stops:[
        [board('battery'),'电池组','Battery','储存电能。电池管理系统监测电压、电流和温度。','Cells store energy. The BMS monitors voltage, current and temperature.'],
        [board('power'),'配电板','Distribution','把电能分配到各支路。这里仅跟随左腿支路。','The board distributes power across branches. Follow the left leg branch.'],
        [hip,'左腿支路','Leg supply','线束从躯干经髋部进入腿部。该标记表示经过位置。','The harness enters the leg through the hip. This marker denotes a waypoint.'],
        [knee,'膝关节驱动器','Knee drive','功率开关调节绕组电流。电机产生转矩，带动减速器。','Power switches regulate winding current. Motor torque drives the reduction stage.']
      ]
    },{
      title:['信息流','Feedback'],color:'#6cd7ff',
      note:['跟随膝关节角度反馈，观察信息如何从关节回到控制器。','Follow measured joint position back to the controller.'],
      stops:[
        [knee,'膝部编码器','Encoder','编码器测量转角，驱动板读取并整理反馈。','An encoder senses rotation. The driver board reads and packages feedback.'],
        [hip,'电机总线','Motor bus','状态数据通过通信链路回传。髋部是路径示意点。','The bus carries state data upstream. The hip marks a waypoint.'],
        [pc,'运动控制器','Controller','控制器结合关节状态与惯性数据估计身体姿态。','The controller combines joint state and inertial readings to estimate posture.']
      ]
    },{
      title:['控制流','Commands'],color:'#c7a2ff',
      note:['以一次屈膝指令为例。控制目标和状态反馈可以共用通信链路。','A knee command travels toward the leg. Feedback can share the same bus.'],
      stops:[
        [pc,'运动控制器','Controller','控制器依据动作目标与当前姿态生成关节指令。','The controller computes joint commands from a movement goal and current posture.'],
        [hip,'电机总线','Motor bus','通信链路传递指令。这里没有把髋关节当作计算节点。','The bus carries commands. The hip is a waypoint, not a required computation stage.'],
        [knee,'膝部驱动板','Knee driver','驱动板结合反馈调节相电流，让电机输出转矩。','Local feedback helps the driver regulate phase currents and produce torque.']
      ]
    },{
      title:['力传递','Load path'],color:'#68ebce',
      note:['站立时，地面支撑力经左脚传入身体。另一条腿也参与承重。','During stance, support from the ground reaches the trunk via both legs. Trace the left side.'],
      stops:[
        [foot,'足底接触','Sole contact','地面向脚施加接触力。标记仅表示足底区域。','The ground applies contact forces to the foot. This point only locates the sole.'],
        [ankle,'踝关节','Ankle','踝部传递载荷，关节力矩参与调节脚掌姿态。','The ankle carries loads and applies moments to orient the foot.'],
        [knee,'膝关节','Knee','小腿将载荷传向膝部，轴承支撑转动。','The shank transfers loads to the knee, where bearings support rotation.'],
        [hip,'髋关节','Hip','大腿与髋部把载荷传给骨盆。','The thigh and hip carry loads into the pelvis.'],
        [pelvis,'骨盆','Pelvis','骨盆连接下肢与躯干。此处没有计算各关节的实际受力。','The pelvis connects legs to trunk. Actual joint forces are not computed.']
      ]
    }
  ];
  body.position.y=-.66;
  for(const route of routes)for(const stop of route.stops)stop[0]=stop[0].clone().add(body.position);
  return {body,routes};
}
