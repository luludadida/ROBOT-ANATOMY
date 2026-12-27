/* [INPUT]: locale.js 的 tr 与 manufacturing.js 的传动资料
[OUTPUT]: gearSupply 返回行星、谐波减速器的双语研究记录
[POS]: 执行器产业链的齿轮传动分支。各节点按记录内索引关联来源。
[PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md */
function gearSupply(){
  const [planetary,harmonic]=manufacturingData();
  const [planetMachining,loadSharing]=planetary.sources;
  const [,flexMachining]=harmonic.sources;
  return [
    {
      id:'planetary',
      name:planetary.name,
      role:tr('多个行星轮分担载荷，通过行星架输出较低转速和较大扭矩。','Several planets share the load. The carrier delivers lower speed and higher torque.'),
      risk:tr('齿厚差、齿圈跳动和行星架销孔位置误差叠加，个别行星轮可能过载。','Tooth thickness variation, runout and carrier pin position errors can concentrate load on one planet.'),
      ask:tr('能否按装配编号提供各轮齿厚、跳动、销孔位置记录及同组均载试验结果？','Can you match each assembly to its tooth thickness, runout and pin position records and a load-sharing test on that set?'),
      stages:[
        {
          name:tr('渗碳钢','Case-hardening steel'),
          detail:tr('Ovako 记录了赛车行星轮采用 18CrNiMo7-6 的案例。机器人选材需另核材料证明。','Ovako documents 18CrNiMo7-6 in racing planet gears. Check the material certificate for the robot application.'),
          ref:0
        },
        {
          name:tr('滚齿机与磨齿机','Hobber and grinder'),
          detail:tr('EMAG 的 K 160 可用于滚齿，G 375 H 可磨削硬化后的齿面。','EMAG offers the K 160 for hobbing and the G 375 H for grinding hardened tooth flanks.'),
          ref:1
        },
        {
          name:tr('滚刀与重磨','Hob resharpening'),
          detail:tr('Gleason 可重磨高速钢和硬质合金滚刀。评审时核对每次重磨后的首件报告。','Gleason resharpens high-speed steel and carbide hobs. Request the first-part report after each regrind.'),
          ref:2
        },
        {
          name:tr('双面啮合检测','Double-flank rolling'),
          detail:tr('Gleason 用双面啮合检测跳动和平均齿厚。按装配组比较各轮读数，再验证均载。','Gleason uses double-flank rolling to measure runout and mean tooth thickness. Compare planets within each set, then test load sharing.'),
          ref:3
        }
      ],
      refs:[
        {title:tr('Ovako · 赛车齿轮钢案例','Ovako · Racing gear steels'),url:'https://www.ovako.com/en/newsevents/stories/brs-student-racing-team-gears-up-for-success-with-iq-steel/'},
        planetMachining,
        {title:tr('Gleason · 滚刀重磨','Gleason · Hob resharpening'),url:'https://www.gleason.com/en/products/tools/cylindrical/cylindrical-tool-services/cylindrical-tool-services'},
        {title:tr('Gleason · 在线齿轮检测','Gleason · In-process inspection'),url:'https://www.gleason.com/en/products/in-process-gear-inspection-products/in-process-gear-inspection/in-process-gear-inspection/in-process-gear-inspection'},
        loadSharing,
        {title:tr('开源对照 · RO80 两级行星物料清单','Open example · RO80 two-stage BOM'),url:'https://github.com/Yihang-Lv/RO80-IDSPG-16#readme'}
      ]
    },
    {
      id:'harmonic',
      name:harmonic.name,
      role:tr('波发生器使柔轮周期变形，柔轮与刚轮的齿数差让单级传动实现大幅减速。','The wave generator flexes the cup repeatedly. The tooth count difference between the two splines gives a large reduction in one stage.'),
      risk:tr('薄壁柔轮在装夹时容易变形。壁厚不均会使各处胀量不同，影响齿面啮合。','A thin cup can distort under clamping. Uneven walls expand by different amounts and can disrupt tooth contact.'),
      ask:tr('同批柔轮能否提供壁厚分布、装夹压力和松夹后跳动数据，并关联整机传动误差曲线？','Can you link wall thickness maps, clamping pressure and runout after release to transmission error plots for reducers from the same lot?'),
      stages:[
        {
          name:tr('高强度合金钢','High-strength steel'),
          detail:tr('EMAG 以 SNCM 439 钢制造薄壁柔轮为例。核对热处理批号与硬度报告。','EMAG cites SNCM 439 for thin flexsplines. Match the heat treatment lot to the hardness report.'),
          ref:0
        },
        {
          name:tr('精密滚齿机','Precision hobber'),
          detail:tr('EMAG K 160 用液压胀紧芯轴均匀支撑柔轮内壁，降低局部夹紧力造成的变形。','The EMAG K 160 uses a hydraulic expanding mandrel to support the bore evenly and limit local distortion.'),
          ref:0
        },
        {
          name:tr('修形滚刀','Profile-modified hob'),
          detail:tr('滚刀齿形决定柔轮齿廓修形。换刀时核对刀具版本与目标齿廓。','The hob profile shapes the tooth profile correction. Check the tool revision against the target profile at each change.'),
          ref:0
        },
        {
          name:tr('齿距与跳动','Pitch and runout'),
          detail:tr('EMAG 将齿距误差与柔轮跳动列为精度指标。比较不同批次前，先统一装夹状态和测量基准。','EMAG identifies pitch error and runout as accuracy measures. Use the same clamping conditions and datum when comparing lots.'),
          ref:0
        }
      ],
      refs:[
        flexMachining,
        {title:tr('开源对照 · HD20 测试记录（3D 打印）','Open test · HD20 (3D printed)'),url:'https://github.com/robrotics/hd20#readme'}
      ]
    }
  ];
}
