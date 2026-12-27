/* [INPUT]: locale.js 的 tr 与厂商型号页、选型手册
[OUTPUT]: motorMarket 返回无框电机、编码器与精密轴承的双语候选记录
[POS]: 执行器企业图谱的动力、反馈与支承分支
[PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md */
function motorMarket(){
  return [
    {
      part:'motor',cn:true,company:tr('南昌酷德 CubeMars','CubeMars'),model:'RO80 KV105',
      spec:tr('标准版带霍尔，48 V。额定 1.3 N·m，额定转速 3600 rpm，峰值 4 N·m。','Standard with Hall sensors, 48 V. Rated 1.3 N·m at 3600 rpm, peak 4 N·m.'),
      limit:tr('按标准版产品页取值。锁定图纸版本，索取峰值持续时间及实际壳体下的温升曲线。','Values follow the Standard product page. Confirm the drawing revision, peak duration and temperature rise in the intended housing.'),
      url:'https://www.cubemars.com/cn/product/ro80-kv105-standard-with-hall-frameless-torque-motor.html'
    },
    {
      part:'motor',cn:false,company:tr('科尔摩根','Kollmorgen'),model:'TBM2G-09413',
      spec:tr('持续堵转扭矩 2.05 N·m，额定转速 5800 rpm，额定功率 0.87 kW。','Continuous stall torque 2.05 N·m, rated speed 5800 rpm, rated power 0.87 kW.'),
      limit:tr('堵转与额定转速是两个工况。按所选绕组、母线电压和散热条件核对目标转速下的连续扭矩。','Stall and rated speed are separate conditions. Verify continuous torque at the target speed for the selected winding, bus voltage and cooling.'),
      url:'https://www.kollmorgen.com/en-us/products/brochures/tbm2g-frameless-motor-brochure/#page=4'
    },
    {
      part:'encoder',cn:true,company:tr('无锡埃斯特磁','Wuxi ESST'),model:'EAS-010B',
      spec:tr('一体式单圈绝对磁编码器，SSI 接口。分辨率 24 位，重复精度 0.0017°。','Integrated single-turn absolute magnetic encoder with SSI. 24-bit resolution and 0.0017° repeatability.'),
      limit:tr('重复精度只描述多次定位的一致性。请索取装机后整圈绝对角度误差曲线。','Repeatability describes consistency over repeated moves. Request the full-turn absolute error trace after installation.'),
      url:'https://www.esstmags.com/products/angle-encoder/integrated/single-turn-abs/265.html'
    },
    {
      part:'encoder',cn:false,company:tr('RLS 磁编码器','RLS'),model:'AksIM-2',
      spec:tr('分体式绝对磁编码器，最高 20 位。自校准后系统精度范围为 ±0.004° 至 ±0.020°。','Off-axis absolute magnetic encoder, up to 20 bits. System accuracy after self-calibration ranges from ±0.004° to ±0.020°.'),
      limit:tr('按读头与磁环组合确认精度。要求供应商提供相同安装偏心量下校准前后的误差记录。','Check the readhead and ring pairing. Request error traces before and after calibration at the same mounting eccentricity.'),
      url:'https://www.rls.si/eng/aksim-2-off-axis-rotary-absolute-encoder'
    },
    {
      part:'bearing',cn:true,company:tr('洛阳盟拓','Luoyang Monton'),model:'RB4010',
      spec:tr('交叉滚子轴承，内径 × 外径 × 宽度为 40 × 65 × 10 mm。动载荷 C 8.33 kN，静载荷 C₀ 10.6 kN。','Crossed roller bearing, bore × OD × width 40 × 65 × 10 mm. Dynamic rating C 8.33 kN, static rating C₀ 10.6 kN.'),
      limit:tr('外圈分体。按实际座孔与压紧条件复测预紧、启动扭矩和倾覆刚度。','Split outer ring. Recheck preload, starting torque and tilting stiffness in the intended housing and clamp setup.'),
      url:'https://www.montonbearing.com/jcgzzc/rbjc.html'
    },
    {
      part:'bearing',cn:false,company:tr('THK 蒂业技凯','THK'),model:'RBU 4010',
      spec:tr('交叉滚子轴承，内径 × 外径 × 宽度为 40 × 65 × 10 mm。径向动载荷 C 8.33 kN，静载荷 C₀ 10.6 kN。','Crossed roller bearing, bore × OD × width 40 × 65 × 10 mm. Radial ratings C 8.33 kN dynamic and C₀ 10.6 kN static.'),
      limit:tr('内外圈各为一体式。即使外形与额定载荷相同，也需按关节的轴向、径向及倾覆力矩组合核算寿命。','Both rings are unsplit. Even for matching dimensions and ratings, recalculate life under combined axial, radial and moment loads.'),
      url:'https://www.thk.com/sites/default/files/EMO2023%20Mobile%20Guidebook.pdf#page=89'
    }
  ];
}
