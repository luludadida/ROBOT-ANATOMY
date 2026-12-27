/* [INPUT]: locale.js 的 tr、宇树 G1 规格与厂商工艺资料
[OUTPUT]: motorSupply 返回电机、编码器和轴承的双语研究条目
[POS]: 执行器产业链的动力、位置反馈与机械支承分支
[PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md */
function motorSupply(){
  const unitree={title:tr('宇树 · G1 关节规格','Unitree · G1 joint specifications'),url:'https://www.unitree.com/g1/'};
  return [
    {
      id:'motor',
      name:tr('无框力矩电机','Frameless torque motor'),
      role:tr('定子绕组通电后产生磁场，驱动永磁转子输出转矩。','Energized stator windings create a magnetic field that drives the permanent magnet rotor.'),
      risk:tr('只检查绕组对地绝缘，可能漏掉相邻线匝之间的绝缘缺陷。','A ground insulation test alone can miss weak insulation between adjacent turns.'),
      ask:tr('能否按绕线批次提供匝间冲击测试波形、判退标准和不良复检记录？','Can the supplier provide surge traces, rejection criteria and retest records by winding lot?'),
      stages:[
        {name:tr('铜线与稀土磁体','Copper and magnets'),detail:tr('以稀土永磁方案为例，定子采用铜绕组，转子轮毂上安装磁体。','In this design the stator carries copper windings and the rotor hub holds rare-earth magnets.'),ref:0},
        {name:tr('针式绕线机','Needle winder'),detail:tr('针式直绕方案用导线针把线直接绕到定子铁芯上。','In direct needle winding, the needle guides wire onto the stator core.'),ref:1},
        {name:tr('环氧结构胶','Structural epoxy'),detail:tr('若用胶粘固定定子，按胶材要求控制胶层厚度和固化条件。','For bonded stators, control bond thickness and curing conditions per the adhesive specification.'),ref:2},
        {name:tr('匝间冲击测试','Surge test'),detail:tr('向绕组施加快速上升的脉冲，筛查匝间绝缘薄弱点。','Fast-rising pulses across the winding reveal weak turn insulation.'),ref:3}
      ],
      refs:[
        {title:tr('Kollmorgen · 无框电机结构','Kollmorgen · Frameless construction'),url:'https://www.kollmorgen.com/en-us/products/motors/technologies-explained/what-is-a-frameless-motor'},
        {title:tr('小田原工程 · 针式绕线','Odawara · Needle winding'),url:'https://odawara-eng.co.jp/en/products/536/'},
        {title:tr('Kollmorgen · 定子粘接','Kollmorgen · Stator bonding'),url:'https://www.kollmorgen.com/sites/default/files/Kollmorgen_Frameless_Motor_Selection_Guide_UK.pdf#page=90'},
        {title:tr('Megger · 绕组静态检测','Megger · Static winding tests'),url:'https://www.megger.com/en/how_can_static_testing_diagnose_electrical_issues'}
      ]
    },
    {
      id:'encoder',
      name:tr('编码器','Encoder'),
      role:tr('G1 采用双编码器。常见方案分别测电机和输出端转角，可比较传动前后的位置。','G1 uses dual encoders. A common layout measures the motor and output angles separately to compare position across the drive.'),
      risk:tr('换向时，齿隙和弹性变形会让输出角偏离电机角折算值。码盘线数也不能单独代表装机精度。','On reversal, backlash and compliance can shift the output from the angle predicted by the gear ratio. Disc line count alone cannot establish installed accuracy.'),
      ask:tr('能否标明两个测点、减速比与零位，提供带载换向时两路同步角度曲线？','Can you identify both sensing points, gear ratio and zero references and share synchronized angle traces during loaded reversals?'),
      stages:[
        {name:tr('不锈钢薄片','Stainless steel sheet'),detail:tr('光电码盘可用不锈钢薄片蚀刻透光槽。G1 的码盘材料与测量原理待核。','Optical example using photoetched stainless steel slots. The G1 sensing principle and disc material are unconfirmed.'),ref:0},
        {name:tr('紫外曝光设备','UV exposure unit'),detail:tr('紫外光透过掩膜，把码道图案转移到金属表面的光刻胶上。','UV light passes through a mask to transfer the track pattern to the resist on the sheet.'),ref:1},
        {name:tr('三氯化铁蚀刻液','Ferric chloride'),detail:tr('显影后喷淋蚀刻液，溶解除去未受光刻胶保护的金属。','After development, sprayed etchant dissolves metal left exposed by the resist pattern.'),ref:1},
        {name:tr('影像测量','Vision measurement'),detail:tr('用影像测量仪检查轴孔尺寸及码道相对轴孔的同心度。','Measure the bore and check how closely the track and bore centers coincide.'),ref:2}
      ],
      refs:[
        {title:tr('Vaga · 金属码盘','Vaga · Metal encoder discs'),url:'https://www.vaga.com/photo-etching/components/encoder-discs/'},
        {title:tr('Precision Micro · 光化学加工','Precision Micro · Photochemical machining'),url:'https://www.precisionmicro.com/a-guide-to-photochemical-machining/'},
        {title:tr('ENC7 · 码盘检验','ENC7 · Code disc inspection'),url:'https://enc7.com/products/code-disc/'},
        unitree,
        {title:tr('maxon · 电机侧与负载侧反馈','maxon · Motor and load feedback'),url:'https://support.maxongroup.com/hc/en-us/articles/360012314820-EPOS4-Dual-loop-control'}
      ]
    },
    {
      id:'bearing',
      name:tr('精密轴承','Precision bearing'),
      role:tr('G1 关节输出端采用交叉滚子轴承，可承受径向力、轴向力和倾覆力矩。深沟球轴承常用于电机轴支承。','G1 uses crossed roller bearings at the joint output to handle radial, axial and moment loads. Deep groove ball bearings often support motor shafts.'),
      risk:tr('负载离轴越远，同样的横向力产生的倾覆力矩越大。只比较额定径向载荷会漏掉关节偏载。','The same transverse force produces a larger tilting moment at a longer offset. A radial load rating alone misses this effect.'),
      ask:tr('在实际座孔和预紧条件下，能否提供倾覆力矩与倾角曲线、启动扭矩及温升记录？','With the intended housing and preload, can you share tilt versus moment, starting torque and temperature rise?'),
      stages:[
        {name:tr('高碳铬轴承钢','Bearing steel'),detail:tr('以下以深沟球轴承为工艺示例。套圈和钢球可选用高碳铬轴承钢，如 SUJ2。','This process follows a deep groove ball bearing. Rings and balls can use high-carbon chromium steel such as SUJ2.'),ref:0},
        {name:tr('套圈磨床','Ring grinder'),detail:tr('套圈经车削和热处理后进入磨削工序，再与滚动体等零件装配。','After turning and heat treatment, rings are ground before assembly with rolling elements.'),ref:1},
        {name:tr('内圆磨砂轮','Bore grinding wheel'),detail:tr('磨削内圈轴孔时，砂轮伸入孔内加工，常用陶瓷结合剂砂轮。','A wheel works inside the inner ring bore. Vitrified bonds are common for this operation.'),ref:2},
        {name:tr('装机试运转','Mounted trial run'),detail:tr('试运转时检查噪声和振动，跟踪温度能否趋于稳定。','Check noise and vibration during the trial run and track whether temperature stabilizes.'),ref:3}
      ],
      refs:[
        {title:tr('NTN · 轴承材料','NTN · Bearing materials'),url:'https://www.ntn.co.jp/english/products/catalog/pdf/9012E.pdf#page=67'},
        {title:tr('NTN · 深沟球轴承制造','NTN · Deep groove ball bearing production'),url:'https://www.ntn.co.jp/english/products/catalog/pdf/9012E.pdf#page=9'},
        {title:tr('Norton · 轴承内孔磨削','Norton · Bore grinding'),url:'https://www.nortonabrasives.com/sites/mac3-acs-norton/files/2024-02/Technical-Solutions-for-Grinding-in-the-Bearing-Market-2585931_0.pdf#page=46'},
        {title:tr('SKF · 试运转','SKF · Test running'),url:'https://www.skf.com/in/products/rolling-bearings/principles-of-rolling-bearing-selection/bearing-selection-process/sealing-mounting-and-dismounting/mounting-and-dismounting/test-running'},
        unitree,
        {title:tr('THK · 交叉滚子结构','THK · Crossed roller layout'),url:'https://www.thk.com/us/en/products/cross_roller_ring/cross_roller_ring/'}
      ]
    }
  ];
}
