/* [INPUT]: locale.js 的 tr、关节驱动参考设计与传感器厂商资料
[OUTPUT]: controlSupply 返回驱动器、力觉传感器与失电制动器的双语条目
[POS]: 执行器产业链的电流控制、力觉反馈与失电保持分支
[PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md */
function controlSupply(){
  const bonding={title:tr('Micro-Measurements · 应变片粘接与固化','Micro-Measurements · Gauge bonding and curing'),url:'https://docs.micro-measurements.com/?id=16721#page=3'};
  return [
    {
      id:'driver',
      name:tr('电机驱动器','Motor drive'),
      role:tr('驱动器按转矩指令调节电机相电流。功率器件和散热条件会限制持续电流。','The drive regulates motor phase current to deliver commanded torque. Power devices and cooling limit continuous current.'),
      risk:tr('样机在开放台架上通过峰值测试，装进关节后仍可能因温升而限流。','A unit that passes a short peak test on an open bench may limit current as heat builds up inside the joint.'),
      ask:tr('在相同母线电压、负载和散热条件下，能否提供相电流、板温和限流时刻的同步记录？','At the same bus voltage, load and cooling, can you align phase current, board temperature and the onset of current limiting on one timeline?'),
      stages:[
        {name:tr('功率器件与分流电阻','Power switches and shunts'),detail:tr('以 TI 关节驱动板为例，控制器调节逆变器开关，通过分流电阻采集相电流。','In TI’s joint drive, the controller switches the inverter and senses phase current through shunt resistors.'),ref:0},
        {name:tr('锡膏印刷机','Solder paste printer'),detail:tr('贴装元件前，印刷机将锡膏印到电路板的焊盘上。检查印刷位置能否稳定对准。','A printer deposits paste on PCB pads before component placement. Check alignment across repeated prints.'),ref:1},
        {name:tr('焊接锡膏','Solder paste'),detail:tr('锡膏通过钢网开口转移到焊盘。换批时核对印刷效果和回流焊后的空洞情况。','Paste transfers through stencil apertures. Compare print quality and voiding after reflow across paste lots.'),ref:2},
        {name:tr('带载温升测试','Thermal load test'),detail:tr('记录环境温度、冷却方式与电流口径。对照稳态温升和短时峰值，确认关节内可持续的输出。','Record ambient temperature, cooling and how current is specified. Assess sustained output in the housing separately from short peaks.'),ref:3}
      ],
      refs:[
        {title:tr('TI · 关节驱动参考设计','TI · Joint drive reference design'),url:'https://www.ti.com/tool/TIDA-010979'},
        {title:tr('Panasonic · 锡膏印刷机','Panasonic · Paste printer'),url:'https://ap.connect.panasonic.com/vn/vi/spv-dc'},
        {title:tr('Indium · 锡膏印刷与空洞','Indium · Printing and voiding'),url:'https://www.indium.com/press-releases/indium-corporation-launches-new-water-soluble-halogen-free-solder-paste/'},
        {title:tr('TI · 关节驱动板热测试','TI · Drive thermal tests'),url:'https://www.ti.com/lit/ug/tiduff7a/tiduff7a.pdf#page=24'}
      ]
    },
    {
      id:'torque',
      name:tr('关节力矩传感器','Joint torque sensor'),
      role:tr('电流可用于估算电机转矩，传动摩擦会影响推算结果。输出端的应变式传感器通过弹性体扭转测量关节力矩。','Current helps estimate motor torque. Transmission friction affects the estimate at the joint. An output sensor measures torque from elastic twist.'),
      risk:tr('应变片粘接不一致会影响变形传递。只测一个方向，可能漏掉换向后的偏差。','Inconsistent gauge bonding changes strain transfer. A one-way test can miss errors after reversal.'),
      ask:tr('能否提供正反向分级加载、卸载和回零曲线，并标注温度及安装预紧条件？','Can you provide bidirectional loading, unloading and zero-return curves with temperature and mounting preload recorded?'),
      stages:[
        {name:tr('弹性体与应变片','Elastic element and gauges'),detail:tr('力矩使弹性体产生微小扭转，应变片将表面变形转换为电阻变化。','Torque twists the elastic element slightly. Bonded gauges convert surface strain into a change in resistance.'),ref:0},
        {name:tr('加压固化夹具','Curing fixture'),detail:tr('采用热固化贴片工艺时，夹具在粘接区施加均匀压力，按胶材工艺升温。','For heat-cured gauges, a fixture applies even pressure to the bond while temperature follows the adhesive cure schedule.'),ref:1},
        {name:tr('应变片粘接剂','Gauge adhesive'),detail:tr('胶层负责把弹性体变形传给应变片。核对表面清洁、胶层和固化记录。','The bond transfers strain to the gauge. Check surface preparation, bond quality and cure records.'),ref:1},
        {name:tr('双向力矩标定','Bidirectional calibration'),detail:tr('在标定台上施加已知力矩，按方向比较同一载荷点的读数，再检查卸载后的零点。','Apply known torques on a calibration rig. Compare readings at matched magnitudes in both directions and check zero after unloading.'),ref:2}
      ],
      refs:[
        {title:tr('Sensitivus · 应变式测扭','Sensitivus · Strain-based torque sensing'),url:'https://sensitivus.com/faq/how-torque-sensors-work/'},
        bonding,
        {title:tr('Interface · 力矩传感器标定','Interface · Torque calibration'),url:'https://www.interfaceforce.com/wp-content/uploads/T8-Torque-Sensor-Operation-Manual-Rev-A.pdf#page=9'},
        {title:tr('TI · 关节电流检测','TI · Joint current sensing'),url:'https://www.ti.com/lit/ab/sboa627/sboa627.pdf'}
      ]
    },
    {
      id:'force',
      name:tr('六维力传感器','Six-axis force/torque sensor'),
      role:tr('同时测量三向力和绕三轴的力矩。以腕部为例，相同的推力作用在更长的垂直力臂上，力矩就更大。','The sensor measures three forces and three moments. At the wrist, the same push produces a larger moment with a longer perpendicular lever arm.'),
      risk:tr('工具原点设置错误会改变力矩换算。若标定矩阵与传感器序列号不匹配，还可能出现轴间串扰。','An incorrect tool origin changes the reported moments. A mismatched calibration matrix can also introduce cross-axis errors.'),
      ask:tr('能否注明坐标原点和加载点，提供与序列号对应的标定矩阵及单轴加载时六路读数？','Can you identify the origin and load point and supply the serial-specific calibration matrix plus all six readings for each single-axis test?'),
      stages:[
        {name:tr('铝合金弹性体','Aluminum flexure'),detail:tr('以 JR3 的一体式铝合金方案为例，多个承载部位贴有箔式应变片，共同感知载荷。','In one JR3 design, foil gauges bonded to several load-bearing elements sense loads on a single aluminum body.'),ref:0},
        {name:tr('控温固化炉','Curing oven'),detail:tr('热固化粘接示例中，烘箱按指定温度和时间固化胶层。不同胶材的固化曲线需分别确认。','In a heat-cured bonding process, an oven controls time and temperature. Verify the cure schedule for the selected adhesive.'),ref:1},
        {name:tr('贴片定位胶带','Gauge alignment tape'),detail:tr('安装箔式应变片时，用定位胶带保持应变片相对基准线的位置，再按工艺粘接。','During foil gauge installation, hold the gauge against its alignment marks with tape before bonding.'),ref:1},
        {name:tr('六轴解耦标定','Six-axis calibration'),detail:tr('标定矩阵把各路电信号换算为力和力矩。对准参考原点逐轴加载，检查非目标轴的残余读数。','The matrix converts channel signals into forces and moments. Apply one load axis at a time at the reference origin and inspect the other channels.'),ref:2}
      ],
      refs:[
        {title:tr('JR3 · 箔式六维力传感器','JR3 · Foil-gauge force/torque sensors'),url:'https://jr3.com/products/force-torque-sensors'},
        bonding,
        {title:tr('ATI · 标定矩阵','ATI · Calibration matrix'),url:'https://www.ati-ia.com/app_content/documents/9610-05-1017%20DAQ.pdf#page=25'},
        {title:tr('ATI · 六轴测量与坐标变换','ATI · Six-axis sensing and tool transforms'),url:'https://www.ati-ia.com/products/ft/ft_productDesc.aspx'}
      ]
    },
    {
      id:'brake',
      name:tr('电磁制动器','Electromagnetic brake'),
      role:tr('以弹簧加压型为例。断电时，弹簧推动衔铁夹紧摩擦盘。通电后，电磁铁吸回衔铁，轴可转动。G1 是否装配未核实。','In a spring-applied brake, springs clamp the friction disc when power is off. Energizing the coil retracts the armature and frees the shaft. G1 installation is unverified.'),
      risk:tr('静态保持力矩合格，仍需单独验证运动中制动的能量和温升。气隙偏差还会影响释放可靠性。','Static torque alone does not establish stopping energy or thermal limits. Air gap variation can also affect release.'),
      ask:tr('能否提供热态最小保持力矩、断电到抱紧的时间，以及允许的单次制动功和累计制动功？','Can you document minimum hot holding torque, engagement time after power loss and allowable work per stop and over the service life?'),
      stages:[
        {name:tr('摩擦材料与对偶钢片','Friction lining and steel plate'),detail:tr('摩擦材料与对偶面配套选型。核对干式工况下的材料组合、磨损与污染敏感性。','Match the lining to the counterface. Check wear and contamination sensitivity under dry conditions.'),ref:0},
        {name:tr('端面磨床','Face grinder'),detail:tr('圆盘端面磨削示例。核对磨后平面度与平行度，设备案例来自车辆压盘加工。','Check flatness and parallelism after face grinding. The equipment example covers vehicle pressure plates.'),ref:1},
        {name:tr('磨削砂轮','Grinding wheel'),detail:tr('砂轮加工金属对偶面。按材料复核砂轮规格、表面粗糙度和热损伤。','For the metal counterface, verify wheel specification, surface roughness and thermal damage.'),ref:1},
        {name:tr('静态保持与动态制动','Holding and stopping tests'),detail:tr('分别索取静态防滑移试验和指定转速、惯量下的制动记录。最高转速不等于允许急停转速。','Request a static slip test and stopping records for the specified speed and inertia. Maximum running speed is not an emergency-stop rating.'),ref:2}
      ],
      refs:[
        {title:tr('Ortlinghaus · 摩擦副','Ortlinghaus · Friction pairs'),url:'https://www.ortlinghaus.com/english/products/plates/plates.html'},
        {title:tr('COMEC · 压盘磨削','COMEC · Plate grinding'),url:'https://www.comecpn.com/en/brakeclutch-line/rtv612-flywheel-and-clutch-pressure-plate-grinder'},
        {title:tr('mayr · 保持与动态制动','mayr · Holding and dynamic braking'),url:'https://www.mayr.com/en/products/more-products/product-glossary/brakes/brake-systems'},
        {title:tr('Kendrion · 弹簧制动原理','Kendrion · Spring-applied brakes'),url:'https://www.kendrion.com/en/products-services/industrial-brakes/spring-applied-brakes/servo-line'}
      ]
    }
  ];
}
