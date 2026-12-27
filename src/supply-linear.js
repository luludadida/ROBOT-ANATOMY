/* [INPUT]: locale.js 的 tr 与各节点所引厂商资料
[OUTPUT]: linearSupply 返回行星滚柱丝杠和滚珠丝杠的双语研究记录
[POS]: 直线执行器产业链资料。各工序通过 ref 指向本记录的来源
[PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md */
function linearSupply(){
  return [
    {
      id:'roller',
      name:tr('行星滚柱丝杠','Planetary roller screw'),
      role:tr('多根带螺纹的滚柱在丝杠轴与螺母之间传力，把旋转转为直线运动。','Threaded rollers transfer load between the shaft and nut, converting rotation into linear travel.'),
      risk:tr('磨削空心轴薄壁端时，支撑不足会引起振动，使外径和表面粗糙度波动。','Insufficient support during grinding can make the thin end of a hollow shaft vibrate, affecting diameter and finish.'),
      ask:tr('能否提供同批薄壁端的外径在线记录与离线复测结果，并标明支撑方式？','Can you pair in-process diameter logs with independent measurements at the thin end for one lot and document the support setup?'),
      stages:[
        {name:tr('淬硬钢轴坯','Hardened steel blank'),detail:tr('EMAG 案例的钢坯经热处理达到 60 HRC，再磨削外径。该硬度仅适用于此例。','EMAG grinds the outside diameter after heat treatment. The blank in this example reaches 60 HRC.'),ref:0},
        {name:tr('外圆磨床','Cylindrical grinder'),detail:tr('两台 WPG 7 分两道工序磨外圆，先磨薄壁端。螺纹磨削另列为后续工序。','Two WPG 7 machines grind the shaft in stages, starting at the thin end. Thread grinding follows separately.'),ref:0},
        {name:tr('刚玉砂轮','Corundum wheel'),detail:tr('斜置砂轮可同时磨外圆和轴肩。该设备也可选用立方氮化硼砂轮。','An angled wheel grinds the diameter and shoulder together. Cubic boron nitride wheels are an option.'),ref:0},
        {name:tr('磨削在线测量','In-process gauging'),detail:tr('案例在外圆磨削时在线测量尺寸。整副丝杠的行程精度还需单独核验。','EMAG gauges dimensions during cylindrical grinding. Request separate travel accuracy data for the assembled screw.'),ref:0}
      ],
      refs:[
        {title:tr('EMAG · 空心丝杠轴磨削','EMAG · Hollow shaft grinding'),url:'https://www.emag.com/industries-solutions/workpieces/robotics/planetary-roller-screws/'},
        {title:tr('Rollvis · 滚柱传动原理','Rollvis · Roller screw principles'),url:'https://rollvis.com/wp-content/uploads/2024/05/Catalog-EN-Rollvis-Planetary-Roller-Screw.pdf#page=4'}
      ]
    },
    {
      id:'ball',
      name:tr('滚珠丝杠','Ball screw'),
      role:tr('滚珠沿丝杠轴与螺母之间的螺旋滚道循环，在两者之间传递轴向载荷。','Balls recirculate through helical raceways between shaft and nut, carrying axial loads.'),
      risk:tr('只抽检滚道粗糙度会漏掉行程误差。即使表面光滑，螺母也可能偏离目标位置。','Checking surface finish alone can miss travel errors. Even a smooth raceway can leave the nut off target.'),
      ask:tr('能否按序列号提供同一件的滚道粗糙度和全行程误差曲线，并注明有效行程和精度等级？','Can you link raceway roughness and a full travel error plot by serial number, with usable stroke and accuracy grade?'),
      stages:[
        {name:tr('淬硬钢滚道','Hardened steel races'),detail:tr('Thomson 的丝杠轴和螺母各有螺旋沟槽，组成滚珠循环承载的硬化钢滚道。','In the Thomson design, grooves in the shaft and nut form hardened steel raceways for the circulating balls.'),ref:0},
        {name:tr('外螺纹磨床','Thread grinder'),detail:tr('研磨型丝杠可用 Drake GS:TE 系列磨削轴上的外螺纹。','Drake lists ball screws among the applications for its GS:TE external thread grinders.'),ref:1},
        {name:tr('树脂结合剂砂轮','Resin-bond wheel'),detail:tr('Drake 用热固性树脂结合剂砂轮做超精加工。试验仅含九件，需另核量产寿命。','Drake used a thermosetting resin-bond wheel for superfinishing. Its nine-part trial leaves production wheel life to verify.'),ref:2},
        {name:tr('行程误差测量','Travel error check'),detail:tr('按 THK 的精度定义，比较实际行程与基准行程，记录有效行程内的误差变化。','Following THK’s accuracy definitions, compare actual and reference travel and record deviations over the useful stroke.'),ref:3}
      ],
      refs:[
        {title:tr('Thomson · 滚道与循环','Thomson · Ball recirculation'),url:'https://www.thomsonlinear.com/downloads/screws/Ball_Screws_Splines_cten.pdf#page=172'},
        {title:tr('Drake · 外螺纹磨床','Drake · External thread grinders'),url:'https://drakemfg.com/machines/external-thread-grinders/'},
        {title:tr('Drake · 超精加工试验','Drake · Superfinishing trial'),url:'https://drakemfg.com/wp-content/uploads/2018/11/Finish-Report-Ball-Screw.pdf'},
        {title:tr('THK · 行程精度','THK · Lead accuracy'),url:'https://www.thk.com/us/en/products/ball_screw/selection/0002/'}
      ]
    }
  ]
}
