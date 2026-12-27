/* [INPUT]: locale.js 的 tr、驱动器、制动器与传感器厂商规格页
[OUTPUT]: controlMarket 返回八条候选记录，controlSourcingNotes 返回工况与复核项
[POS]: 执行器产业链的驱动、制动与力觉供方数据
[PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md */
function controlMarket(){
  return [
    {
      part:'driver',cn:true,company:tr('南昌酷德 CubeMars','CubeMars'),model:'AK-DRV-V2.1',
      spec:tr('小板版额定 48 V，允许 18–52 V。手册列出额定工作电流 20 A、最大电流 60 A。','Small board rated at 48 V, operating range 18–52 V. The manual lists 20 A rated working current and 60 A maximum.'),
      limit:tr('手册第 8 页未说明相电流口径及最大电流持续时间。索取同一散热条件下的电流曲线。','Page 8 leaves the phase current basis and maximum duration open. Request a current profile under matched cooling.'),
      url:'https://www.cubemars.com/data/cms/202602/ak-series-driver-manual-v1-0-18-for-ak-2-0-robotic-actuator.pdf#page=8'
    },
    {
      part:'driver',cn:false,company:'Novanta',model:'CAP-XCR-C',
      spec:tr('CANopen 版建议供电 12–48 V。最大连续相电流 10 A，峰值相电流 20 A 可维持 1 秒。','The CANopen version recommends 12–48 V. Maximum continuous phase current is 10 A, with 20 A peak for 1 s.'),
      limit:tr('48 V、50 kHz 下连续 10 A 的典型条件为壳温低于 85 °C。峰值 20 A 需低于 60 °C。','At 48 V and 50 kHz, 10 A continuous typically requires a case below 85 °C. A 20 A peak requires a case below 60 °C.'),
      url:'https://drives.novantamotion.com/cap-xcr/product-description'
    },
    {
      part:'torque',cn:false,company:'AIDIN ROBOTICS',model:'ATSB200-D100',
      spec:tr('额定力矩 200 N·m，分辨率 0.025 N·m。直径 100 mm，厚 18 mm，CAN 接口。','Rated for 200 N·m with 0.025 N·m resolution. Diameter 100 mm, height 18 mm, CAN interface.'),
      limit:tr('手册另列无噪声分辨率 0.1 N·m。按实际采样频率和滤波设置复测小力矩。','The manual also lists 0.1 N·m noise-free resolution. Retest small torques at the intended sample rate and filter settings.'),
      url:'https://support.aidinrobotics.co.kr/en/manual/atsb'
    },
    {
      part:'torque',cn:false,company:'SensorsX',model:'SX-FTLRD (200 N·m)',
      spec:tr('200 N·m 版本测量轴向力矩 Mz，分辨率 0.01 N·m。直径 83 mm，厚 10 mm，RS485 接口。','The 200 N·m variant measures Mz with 0.01 N·m resolution. Diameter 83 mm, height 10 mm, RS485 interface.'),
      limit:tr('按礼帽型谐波传动的安装图核对连接面。索取相同带宽下的零点噪声和温漂曲线。','Check mounting interfaces against the top-hat strain wave drawing. Request zero noise and thermal drift traces at matched bandwidth.'),
      url:'https://sensorsx.com/products/sx-ftlrd-series'
    },
    {
      part:'force',cn:true,company:tr('鑫精诚','XJCSENSOR'),model:'X-6A-D62-H27-C',
      spec:tr('取 500 N 档。三个力轴各 500 N，三个力矩轴各 10 N·m。解耦后长期串扰误差 ≤3% 满量程。','For the 500 N option, each force axis is rated at 500 N and each moment axis at 10 N·m. Long-term crosstalk after decoupling is ≤3% of full scale.'),
      limit:tr('该型号有多档量程。按订购档位索取六轴标定矩阵和组合载荷误差。','Several ranges share this model code. Request the six-axis calibration matrix and combined-load errors for the ordered range.'),
      url:'https://www.xjcsensor.com/6-axis-force-sensor/6-axis-force-sensor-x-6a-d62-h27-c'
    },
    {
      part:'force',cn:false,company:'ATI',model:'Mini45 SI-290-10',
      spec:tr('SI-290-10 标定下，Fx、Fy 各 290 N，Fz 为 580 N，三个力矩轴各 10 N·m。','With SI-290-10 calibration, Fx and Fy are each rated at 290 N, Fz at 580 N and each moment axis at 10 N·m.'),
      limit:tr('按传感器坐标系分解工具载荷，计入工具偏心产生的力矩，再核对组合载荷边界。','Resolve tool loads in the sensor frame, include the moment from the tool offset and check the combined-load envelope.'),
      url:'https://ati-ia.com/products/ft/ft_models.aspx?id=Mini45'
    },
    {
      part:'brake',cn:false,company:'mayr',model:'ROBA servostop Cobot 80',
      spec:tr('规格 80，标称制动力矩 4 N·m。过励磁 24 V DC，维持释放 8 V DC，最高转速 5500 rpm。','Size 80. Rated braking torque 4 N·m. Overexcitation 24 V DC, holding voltage 8 V DC, maximum speed 5500 rpm.'),
      limit:tr('核对过励磁时序与热态保持力矩，按配置图确认安装空间。','Check the release pulse, hot holding torque and installation drawing for the selected variant.'),
      url:'https://www.mayr.com/en/service/product-configurator/safety-brakes/roba-servostop-cobot~40645'
    },
    {
      part:'brake',cn:false,company:'Kendrion',model:'KS 10006A00-0001',
      spec:tr('静态力矩 M4 为 3.3 N·m，额定电压 24 V。最高转速 8000 rpm，受急停制动功限制。','Static torque M4 is 3.3 N·m at a nominal voltage of 24 V. Maximum speed 8000 rpm, subject to emergency stopping work limits.'),
      limit:tr('核对实际惯量下的制动功、气隙公差和寿命末期力矩。','Verify braking work at actual inertia, air gap tolerance and end-of-life torque.'),
      url:'https://www.kendrion.com/en/productfinder/group/product/brakes/ks-10006a00-0001'
    }
  ];
}
function controlSourcingNotes(){
  return {
    brake:[
      tr('失电保持与急停边界','Power-off holding and stopping limits'),
      tr('在同一安装轴、温度和磨损状态下比较最小保持力矩。','Compare minimum holding torque at the same shaft, temperature and wear state.'),
      tr('分别索取接合与释放时间、单次制动功和允许次数。','Request engagement and release times, work per stop and permitted stop count.')],
    driver:[
      tr('功率级散热与电流采样','Power stage cooling and current sensing'),
      tr('统一母线电压、相电流定义、持续时间和散热条件。','Match bus voltage, phase current definition, duration and cooling.'),
      tr('用目标电机复测温升和降额，核对编码器协议与故障反馈。','Retest temperature rise and derating with the intended motor. Check encoder protocol and fault reporting.')],
    torque:[
      tr('弹性体标定与装配预紧','Flexure calibration and mounting preload'),
      tr('对齐额定力矩和带宽，分列分辨率、重复性与零点漂移。','Match rated torque and bandwidth. Separate resolution, repeatability and zero drift.'),
      tr('按实际装配预紧力复标零点，双向加载测迟滞，再复测温漂。','Rezero under the intended preload. Measure hysteresis in both directions and repeat across temperatures.')],
    force:[
      tr('六轴标定与串扰','Six-axis calibration and crosstalk'),
      tr('按同一工具坐标和力臂核算六轴载荷，逐轴确认量程。','Calculate all six loads in the same tool frame with the same lever arm. Check each range.'),
      tr('索取组合载荷边界和标定矩阵，在实际夹具上复测串扰与零点漂移。','Request the combined-load envelope and calibration matrix. Retest crosstalk and zero drift on the intended fixture.')]
  };
}
