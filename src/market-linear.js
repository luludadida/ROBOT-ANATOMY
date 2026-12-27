/* [INPUT]: locale.js 的 tr 与厂商公开型号表
[OUTPUT]: linearMarket 返回滚柱与滚珠丝杠的双语候选记录
[POS]: 执行器企业图谱的直线传动分支，区分系列与螺母配置
[PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md */
function linearMarket(){
  return [
    {
      part:'roller',cn:true,company:tr('苏州奎源精密','Suzhou Kuiyuan Precision'),model:'Φ8–24 mm',
      spec:tr('研磨系列，直径 8–24 mm，导程 2–8 mm。厂商称轴向间隙可达 5 μm。','Ground series, 8–24 mm diameter and 2–8 mm lead. The maker reports axial clearance as low as 5 μm.'),
      limit:tr('系列范围未列出全部组合。索取 8 × 2 mm 的具体图号、额定载荷及间隙测试条件。','The range does not confirm every combination. Request the 8 × 2 mm drawing, load ratings and clearance test conditions.'),
      url:'https://www.kuiyuanjm.cn/product.html?id=3'
    },
    {
      part:'roller',cn:false,company:tr('Rollvis','Rollvis'),model:'RV 8 × 2',
      spec:tr('公称直径 8 mm，导程 2 mm。单螺母额定动载 10.0 kN，静载 20.3 kN。','8 mm nominal diameter, 2 mm lead. Single nut rated at 10.0 kN dynamic and 20.3 kN static.'),
      limit:tr('同规格分体螺母额定动载为 5.5 kN。先锁定螺母形式再比较载荷。','The split nut has a 5.5 kN dynamic rating at the same size. Match nut type before comparing ratings.'),
      url:'https://rollvis.com/wp-content/uploads/2024/03/Product-Tables-RV-Planetary-Roller-Screw-EN.pdf#page=1'
    },
    {
      part:'roller',cn:false,company:tr('Nook Industries','Nook Industries'),model:'NRS S NW 8x2',
      spec:tr('直径 8 mm，导程 2 mm。分体圆柱螺母额定动载 4.19 kN，静载 8.90 kN。','8 mm diameter, 2 mm lead. Split cylindrical nut rated at 4.19 kN dynamic and 8.90 kN static.'),
      limit:tr('该型号无刮刷器。评审时核对防尘方案及预压后的有效承载长度。','This variant has no wipers. Check contamination protection and effective thread engagement under preload.'),
      url:'https://www.nookindustries.com/ProductDetail/ProductConfig/?id=104928'
    },
    {
      part:'ball',cn:true,company:tr('上海 KGG','Shanghai KGG'),model:'JF0802-4',
      spec:tr('公称直径 8 mm，导程 2 mm。额定动载 2.9 kN，静载 3.7 kN。','8 mm nominal diameter, 2 mm lead. Rated at 2.9 kN dynamic and 3.7 kN static.'),
      limit:tr('同表 JF0802.5-4 的额定载荷相同，导程不同。替换前复核每转行程与螺母长度。','JF0802.5-4 shares these ratings but has a different lead. Check travel per turn and nut length before substitution.'),
      url:'https://www.kggfa.com/cmfzd/'
    },
    {
      part:'ball',cn:false,company:tr('日本 KSS','KSS Japan'),model:'BS 0802 B (2)',
      spec:tr('直径 8 mm，导程 2 mm。间隙型额定动载 2.40 kN，预压型 1.55 kN。','8 mm diameter, 2 mm lead. Dynamic ratings are 2.40 kN with clearance and 1.55 kN with preload.'),
      limit:tr('型号尾注 (2) 对应 1.5875 mm 钢球。尾注 (1) 的球径及载荷不同，询价需写全。','Variant (2) uses 1.5875 mm balls. Variant (1) differs in ball size and ratings. Quote the full suffix.'),
      url:'https://www.kssballscrew.com/cn/pdf/catalog/PBS_Sleeve_type_Single_Nut.pdf#page=2'
    },
    {
      part:'ball',cn:false,company:tr('日本 THK','THK Japan'),model:'BNK 0802-3RRG0+125LC5Y',
      spec:tr('轴端完成品，导程 2 mm，BNK 0802 规格页列出 DN 值 70,000。','Finished shaft ends and 2 mm lead. The BNK 0802 page lists a DN value of 70,000.'),
      limit:tr('DN 值不能直接当作转速。核对支承跨距、临界转速和该订货号的额定载荷。','DN is not an rpm rating. Confirm support span, critical speed and load ratings for this order code.'),
      url:'https://www.thk.com/us/en/products/ball_screw/finished_shaft_end/bnk08/0802/'
    }
  ];
}
