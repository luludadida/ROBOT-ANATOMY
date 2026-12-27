/* [INPUT]: locale.js 的 tr 与各节点引用的厂商工艺资料
[OUTPUT]: motorSupply 返回电机、编码器和轴承的双语研究条目
[POS]: 执行器产业链的动力、位置反馈与机械支承分支
[PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md */
function motorSupply(){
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
      role:tr('向控制器反馈转角。这里追踪光电编码器的金属码盘。','Reports shaft angle to the controller. This example follows the metal disc in an optical encoder.'),
      risk:tr('码道与轴孔不同心会引入角度误差。两批码盘即使线数相同，精度也可能不同。','An off-center pattern introduces angle error. Two lots with the same line count can differ in accuracy.'),
      ask:tr('能否把每批码盘的同心度分布与装轴后的整圈角度误差曲线对应起来？','Can each lot’s concentricity data be matched to full-turn angle errors after mounting?'),
      stages:[
        {name:tr('不锈钢薄片','Stainless steel sheet'),detail:tr('光化学蚀刻可用不锈钢薄片制作带透光槽的金属码盘。','Thin stainless steel can be photoetched into a slotted encoder disc.'),ref:0},
        {name:tr('紫外曝光设备','UV exposure unit'),detail:tr('紫外光透过掩膜，把码道图案转移到金属表面的光刻胶上。','UV light passes through a mask to transfer the track pattern to the resist on the sheet.'),ref:1},
        {name:tr('三氯化铁蚀刻液','Ferric chloride'),detail:tr('显影后喷淋蚀刻液，溶解除去未受光刻胶保护的金属。','After development, sprayed etchant dissolves metal left exposed by the resist pattern.'),ref:1},
        {name:tr('影像测量','Vision measurement'),detail:tr('用影像测量仪检查轴孔尺寸及码道相对轴孔的同心度。','Measure the bore and check how closely the track and bore centers coincide.'),ref:2}
      ],
      refs:[
        {title:tr('Vaga · 金属码盘','Vaga · Metal encoder discs'),url:'https://www.vaga.com/photo-etching/components/encoder-discs/'},
        {title:tr('Precision Micro · 光化学加工','Precision Micro · Photochemical machining'),url:'https://www.precisionmicro.com/a-guide-to-photochemical-machining/'},
        {title:tr('ENC7 · 码盘检验','ENC7 · Code disc inspection'),url:'https://enc7.com/products/code-disc/'}
      ]
    },
    {
      id:'bearing',
      name:tr('精密轴承','Precision bearing'),
      role:tr('支承旋转轴并传递载荷。这里以深沟球轴承的套圈为例。','Supports the shaft and transmits loads. This example follows the rings of a deep groove ball bearing.'),
      risk:tr('装配后若温升异常或振动加剧，单靠套圈尺寸合格记录难以判断原因。','Ring dimensions alone cannot explain abnormal heating or vibration after assembly.'),
      ask:tr('同一转速、载荷和润滑条件下，各批次装机后的振动和温升曲线有何差异？','At the same speed, load and lubrication, how do vibration and temperature rise vary by lot after mounting?'),
      stages:[
        {name:tr('高碳铬轴承钢','Bearing steel'),detail:tr('套圈和钢球可选用高碳铬轴承钢，常见牌号为 SUJ2。','Rings and balls can use high-carbon chromium bearing steel such as SUJ2.'),ref:0},
        {name:tr('套圈磨床','Ring grinder'),detail:tr('套圈经车削和热处理后进入磨削工序，再与滚动体等零件装配。','After turning and heat treatment, rings are ground before assembly with rolling elements.'),ref:1},
        {name:tr('内圆磨砂轮','Bore grinding wheel'),detail:tr('磨削内圈轴孔时，砂轮伸入孔内加工，常用陶瓷结合剂砂轮。','A wheel works inside the inner ring bore. Vitrified bonds are common for this operation.'),ref:2},
        {name:tr('装机试运转','Mounted trial run'),detail:tr('试运转时检查噪声和振动，跟踪温度能否趋于稳定。','Check noise and vibration during the trial run and track whether temperature stabilizes.'),ref:3}
      ],
      refs:[
        {title:tr('NTN · 轴承材料','NTN · Bearing materials'),url:'https://www.ntn.co.jp/english/products/catalog/pdf/9012E.pdf#page=67'},
        {title:tr('NTN · 深沟球轴承制造','NTN · Deep groove ball bearing production'),url:'https://www.ntn.co.jp/english/products/catalog/pdf/9012E.pdf#page=9'},
        {title:tr('Norton · 轴承内孔磨削','Norton · Bore grinding'),url:'https://www.nortonabrasives.com/sites/mac3-acs-norton/files/2024-02/Technical-Solutions-for-Grinding-in-the-Bearing-Market-2585931_0.pdf#page=46'},
        {title:tr('SKF · 试运转','SKF · Test running'),url:'https://www.skf.com/in/products/rolling-bearings/principles-of-rolling-bearing-selection/bearing-selection-process/sealing-mounting-and-dismounting/mounting-and-dismounting/test-running'}
      ]
    }
  ];
}
