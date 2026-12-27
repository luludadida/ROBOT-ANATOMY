/* [INPUT]: 四组执行器研究记录、locale.js 的 tr 与模型目录标识
[OUTPUT]: supplyMap 组织八个研究入口，supplyStages 定义四类依赖
[POS]: 产业全景、三维定位与清单共用的关系索引
[PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md */
function supplyStages(){
  return [tr('原材料','Materials'),tr('加工设备','Equipment'),tr('刀具与耗材','Tools & supplies'),tr('检测与标定','Inspection')];
}
function supplyMap(){
  const parts=[...gearSupply(),...motorSupply(),...linearSupply(),...controlSupply()];
  const modules=[
    {icon:'actuators',name:tr('执行器','Actuation')},
    {icon:'sensors',name:tr('感知','Perception'),target:'d435_link',related:'encoder',
      path:tr('光学组件 → 深度相机 → 环境测距','Optics → Depth camera → Ranging'),
      ask:tr('相机测距与关节角度能否用同一时钟回放？索取带时间戳的联调日志。','Can depth and joint angles be replayed on one clock? Request synchronized logs.')},
    {icon:'computing',name:tr('计算','Compute'),target:'loco',related:'motor',
      path:tr('处理器 → 运动控制计算机 → 动作指令','Processor → Motion computer → Commands'),
      ask:tr('满负载时，控制指令到电机响应的最坏延迟是多少？索取端到端时序。','What is the worst command-to-motor delay under full load? Request an end-to-end trace.')},
    {icon:'path',name:tr('控制与通信','Control & I/O'),target:'switch',related:'encoder',
      path:tr('收发器 → 通信链路 → 状态反馈','Transceiver → Data link → Feedback'),
      ask:tr('关节反馈经过哪些总线？索取拓扑图和丢帧记录，核对以太网与电机总线边界。','Which buses carry feedback? Request topology and packet loss logs to distinguish Ethernet from the motor bus.')},
    {icon:'energy',name:tr('能源','Power'),target:'battery',related:'motor',
      path:tr('电芯 → 电池包 → 驱动供电','Cells → Battery pack → Drive power'),
      ask:tr('多关节同时加速时母线电压下跌多少？索取电池温度、电压与电流的同步曲线。','How far does bus voltage sag during simultaneous acceleration? Request synchronized temperature, voltage and current traces.')},
    {icon:'home',name:tr('结构与材料','Structure'),target:'pelvis',related:'bearing',
      path:tr('结构材料 → 关节壳体 → 支承与传力','Stock → Joint housing → Load transfer'),
      ask:tr('壳体受载后轴承座变形多少？索取装配公差与受载变形对照。','How much does the bearing seat deform under load? Compare assembly tolerances against loaded deflection.')},
    {icon:'assemble',name:tr('灵巧手与末端','End effectors'),target:'left_wrist_yaw_link',related:'motor',
      path:tr('微型驱动 → 手指机构 → 抓取','Miniature drive → Finger linkage → Grasp'),
      ask:tr('连续抓取时指端力如何随温升变化？索取循环测试。本模型只定位腕部接口。','How does grip force change with temperature? Request cycle tests. This model locates only the wrist interface.')},
    {icon:'factory',name:tr('制造与检测','Production'),related:'planetary',
      path:tr('量具 → 零件记录 → 总成验证','Gauges → Part records → Assembly tests'),
      ask:tr('单件检验与总成测试能否按批次追溯？逐项核对下列检测方法。','Can part and assembly results be matched by batch? Inspect the methods below.')}
  ];
  return {parts,modules};
}
