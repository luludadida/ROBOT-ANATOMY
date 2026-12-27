/* [INPUT]: locale.js 的 tr 与厂商公布的速比、扭矩及适用工况
[OUTPUT]: gearMarket 返回行星与谐波减速器的双语候选记录
[POS]: 执行器企业图谱的旋转传动分支，按同一速比列出各厂商的扭矩口径
[PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md */
function gearMarket(){
  return [
    {
      part:'planetary',cn:true,company:tr('中大力德','Zhongda Leader'),model:'60ZDWF',
      spec:tr('单级 5∶1，额定输出扭矩 16 N·m。','Single stage, 5:1. Rated output torque 16 N·m.'),
      limit:tr('瞬停扭矩为额定值的两倍。连续反转需另核占空比与温升。','Instant stop torque is twice the rating. Verify duty cycle and temperature rise under repeated reversals.'),
      url:'https://en.zd-motor.com/products_detail/421.html'
    },
    {
      part:'planetary',cn:false,company:tr('纽卡特','Neugart'),model:'PLE060',
      spec:tr('单级 5∶1，连续扭矩 24 N·m，循环扭矩 40 N·m。','Single stage, 5:1. Continuous torque 24 N·m, cyclic torque 40 N·m.'),
      limit:tr('持续负载按连续扭矩核算。对照循环扭矩前先匹配加减速及停歇时间。','Use continuous torque for sustained loads. Match acceleration, braking and rest intervals before applying the cyclic rating.'),
      url:'https://www.neugart.com/fileadmin/user_upload/Downloads/Catalog_Chapters/05_2026/PLE/PLE_2026_05_EN.pdf#page=4'
    },
    {
      part:'planetary',cn:false,company:tr('台湾精锐科技','APEX Dynamics'),model:'AB060',
      spec:tr('单级 5∶1，额定输出扭矩 60 N·m，单级机重 1.3 kg。','Single stage, 5:1. Nominal output torque 60 N·m, single-stage weight 1.3 kg.'),
      limit:tr('按 AB060 标准型核对轴端和质量预算。手册轴向载荷对应输出轴中心、100 rpm。','Check the standard AB060 shaft and mass budget. The axial load rating applies at the output shaft center at 100 rpm.'),
      url:'https://www.apexdyna.com/uploadimages/catalog/16/Gearbox-AB-ABR-Series-tw-20260729-TV1.pdf#page=4'
    },
    {
      part:'harmonic',cn:true,company:tr('绿的谐波','Leaderdrive'),model:'LCS-20',
      spec:tr('100∶1，输入 2,000 rpm 时额定 38 N·m，启停允许峰值 78 N·m。','100:1. Rated 38 N·m at 2,000 rpm input. Start/stop peak limit 78 N·m.'),
      limit:tr('取标准杯型 LCS 参数。平均负载扭矩上限 47 N·m，按任务负载谱复核。','Standard LCS cup type. Check the duty profile against the 47 N·m average load torque limit.'),
      url:'https://www.leaderdrive.com/images/PDF/Strain%20Wave%20Gears/LCS%20Product%20Introduction%20Manual.pdf'
    },
    {
      part:'harmonic',cn:true,company:tr('来福谐波','Laifual'),model:'FSG-20',
      spec:tr('100∶1，输入 2,000 rpm 时额定 52 N·m，启停允许峰值 107 N·m。','100:1. Rated 52 N·m at 2,000 rpm input. Start/stop peak limit 107 N·m.'),
      limit:tr('平均负载扭矩上限 64 N·m。替换前核对具体安装型式、输出支承与刚度曲线。','Average load torque limit 64 N·m. Verify mounting variant, output support and stiffness curves before substitution.'),
      url:'https://www.laifual.com/fsg/'
    },
    {
      part:'harmonic',cn:false,company:tr('哈默纳科','Harmonic Drive'),model:'CSG-20',
      spec:tr('100∶1，输入 2,000 rpm 时额定 52 N·m，重复峰值上限 107 N·m。','100:1. Rated 52 N·m at 2,000 rpm input. Repeated peak torque limit 107 N·m.'),
      limit:tr('此处为组件型参数，见表 038-1。核对配套壳体与轴承后再比较整机重量。','Component set ratings, table 038-1. Include the housing and bearings when comparing assembled mass.'),
      url:'https://www.harmonicdrive.net/_hd/content/documents/CSG-CSF_Component.pdf#page=9'
    }
  ];
}
