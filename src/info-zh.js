/* [INPUT]: info.js 中的电机规格、资料索引、色值与许可
   [OUTPUT]: window.G1_INFO_ZH 提供简体中文部件说明
   [POS]: 检视器、姿态面板与资料页的中文数据源
   [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md */
window.G1_INFO_ZH = (() => {
  const base = window.G1_INFO;
  const motor = (id, size, joints) => ({ ...base.motorFamilies[id], size, joints });
  const board = (id, content) => ({ ...base.boards[id], ...content });
  const wire = (id, title, does, note) => ({
    ...base.wireTypes[id], title, does, ...(note ? { note } : {})
  });
  const ankleNote = '踝部采用并联连杆机构。URDF 省略了连杆和电机的实际安装位置。骨架视图中的小腿电机和连杆仅作示意。';
  const imuNote = '位置取自官方 URDF 坐标系，可信度高。URDF 未提供电路板几何数据，板形仅作示意。';

  const motorFamilies = {
    '7519-22.5': motor('7519-22.5', '大型', '髋俯仰、髋横滚、膝关节'),
    '7519-14.3': motor('7519-14.3', '大型', '髋偏航、腰偏航'),
    '6010-32': motor('6010-32', '中型', '肩俯仰、腰横滚、腰俯仰'),
    '5019-16': motor('5019-16', '紧凑型', '肩横滚与偏航、肘关节、腕横滚、踝关节'),
    '5010-16': motor('5010-16', '小型', '腕俯仰、腕偏航')
  };

  const joints = {
    hip_pitch: {
      title: '髋俯仰',
      does: '带动整条腿前后摆动，例如迈步。它是腿部运动链的第一个关节，承载下方所有关节。',
      build: '高转矩旋转执行器安装在骨盆和大腿上端的连接处。'
    },
    hip_roll: {
      title: '髋横滚',
      does: '让腿向外侧抬起或向内收回。机器人利用这个动作在双脚之间转移重心，保持平衡。',
      build: '髋部的第二个大型执行器。URDF 中的关节坐标系倾斜约 10°（0.1749 rad），因此转轴略微偏离水平方向。'
    },
    hip_yaw: {
      title: '髋偏航',
      does: '让大腿绕自身长轴旋转，带动脚尖内转或外转，帮助机器人改变行走方向。',
      build: '大型执行器安装在大腿上端，位置略偏向髋部前方。'
    },
    knee: {
      title: '膝关节',
      does: '控制腿部屈伸。下蹲、起身和缓冲落脚冲击时，膝关节都要承受较大负荷。',
      build: '膝部安装大型执行器。公开拆解显示，内部有两级行星减速器、双编码器和铜制导热件。'
    },
    ankle_pitch: {
      title: '踝俯仰',
      does: '控制脚尖上抬或下压。',
      build: '两台电机装在小腿较高处，通过推拉连杆共同驱动踝部俯仰和横滚。URDF 用两个串联关节表示这两种运动。',
      note: ankleNote
    },
    ankle_roll: {
      title: '踝横滚',
      does: '让脚掌向左右倾斜，帮助脚底贴合不平的地面。',
      build: '与踝俯仰共用两台小腿电机。两根连杆同向运动时，脚掌做俯仰运动。反向运动时，脚掌做横滚运动。',
      note: ankleNote
    },
    waist_yaw: {
      title: '腰偏航',
      does: '带动整个上半身相对骨盆向左或向右转。',
      build: '大型执行器直接安装在骨盆上方，转轴竖直。'
    },
    waist_roll: {
      title: '腰横滚',
      does: '让上半身向身体两侧弯曲。',
      build: '中型执行器位于躯干下部。URDF 中，腰横滚和腰俯仰共用一个运动学原点。这一简化不代表实机中的两台电机占据同一空间。'
    },
    waist_pitch: {
      title: '腰俯仰',
      does: '让上半身前倾或后仰。',
      build: '中型执行器位于躯干下部，在模型中与腰横滚共用运动学原点。'
    },
    shoulder_pitch: {
      title: '肩俯仰',
      does: '带动手臂前后摆动，例如走路时摆臂。',
      build: '中型执行器位于躯干上部。URDF 中的关节坐标系横滚约 16°（0.2793 rad），因此转轴有所倾斜。'
    },
    shoulder_roll: {
      title: '肩横滚',
      does: '让手臂从身体侧面抬起或放下。',
      build: '紧凑型执行器安装在肩俯仰关节外侧。'
    },
    shoulder_yaw: {
      title: '肩偏航',
      does: '让上臂绕自身长轴旋转，带动前臂向内或向外转。',
      build: '紧凑型执行器位于肩部下方的上臂内。'
    },
    elbow: {
      title: '肘关节',
      does: '控制手臂屈伸。在 URDF 的零位姿态下，前臂水平向前，肘部已弯曲约 90°。',
      build: '紧凑型执行器安装在上臂末端。'
    },
    wrist_roll: {
      title: '腕横滚',
      does: '让前臂和手绕前臂长轴旋转，例如转动门把手。',
      build: '紧凑型执行器位于前臂内。'
    },
    wrist_pitch: {
      title: '腕俯仰',
      does: '控制手部向上或向下翻转。',
      build: '腕部远端安装 5010 系列小型执行器。Mode 15 采用这一腕部配置。'
    },
    wrist_yaw: {
      title: '腕偏航',
      does: '让手部左右摆动。',
      build: '采用 5010 系列小型执行器。这是连接手部之前的最后一个关节。'
    }
  };

  const links = {
    pelvis: { title: '骨盆', group: '骨盆', does: '骨盆是整机运动链的根节点，模型以骨盆原点为坐标基准。它承载左右髋俯仰执行器、腰偏航执行器和骨盆 IMU。' },
    hip_pitch_link: { title: '髋俯仰壳体', group: '腿部', does: '连接髋俯仰与髋横滚关节。腿部前后摆动时，运动从这段结构开始。' },
    hip_roll_link: { title: '髋横滚壳体', group: '腿部', does: '连接髋横滚与髋偏航关节，确定腿部相对骨盆的横向间距。' },
    hip_yaw_link: { title: '大腿', group: '腿部', does: '从髋偏航关节延伸至膝关节执行器的承力结构。' },
    knee_link: { title: '小腿', group: '腿部', does: '连接膝关节和踝关节，内部容纳两台踝部驱动电机及其连杆。' },
    ankle_pitch_link: { title: '踝部十字轴', group: '腿部', does: '踝部万向节中心的小型连接件，模型质量仅 74 g。' },
    ankle_roll_link: { title: '足部', group: '腿部', does: '包括刚性脚部和鞋底。踝部转轴高于足底接触面约 35 mm。' },
    waist_yaw_link: { title: '腰偏航转台', group: '腰部', does: '位于骨盆上方，带动上半身左右转动。' },
    waist_roll_link: { title: '腰横滚连接件', group: '腰部', does: '连接腰横滚与腰俯仰关节的小型结构件。' },
    torso_link: { title: '躯干', group: '躯干', does: '整机主要承力结构。内部容纳背部电池、运动控制计算机、EDU 版可选的开发计算机、配电和散热组件，以及躯干 IMU。' },
    head_link: { title: '头部', group: '头部', does: '头部固定在躯干上，标准 G1 没有颈部电机。头部装有深度相机、三维激光雷达、麦克风阵列和扬声器。' },
    logo_link: { title: '胸前标志牌', group: '躯干', does: '躯干正面的装饰件。' },
    shoulder_pitch_link: { title: '肩部壳体', group: '手臂', does: '连接肩俯仰和肩横滚关节。' },
    shoulder_roll_link: { title: '肩部上段', group: '手臂', does: '连接肩横滚和肩偏航关节。' },
    shoulder_yaw_link: { title: '上臂', group: '手臂', does: '从肩偏航关节延伸至肘关节的结构。' },
    elbow_link: { title: '肘部壳体', group: '手臂', does: '连接肘关节与前臂。' },
    wrist_roll_link: { title: '前臂', group: '手臂', does: '承载腕部执行器的前臂结构。' },
    wrist_pitch_link: { title: '腕部壳体', group: '手臂', does: '连接腕俯仰与腕偏航关节。' },
    wrist_yaw_link: { title: '手部安装座', group: '手臂', does: '安装手部的法兰。' },
    rubber_hand: { title: '橡胶手', group: '手臂', does: '当前配置采用无主动驱动的橡胶手。可另选带独立电机的灵巧手。例如，宇树 Dex3-1 有 7 个主动自由度，其中拇指 3 个、食指和中指各 2 个。工作电压为 12–58 V，带 9 组触觉传感器阵列。' }
  };

  const sensors = {
    d435_link: {
      title: '深度相机（Intel RealSense D435i）',
      does: '头部双目深度相机采集彩色图像和距离信息，帮助定位前方物体与障碍物。早期批次通过 USB 接入 PC1，较新的 EDU 批次接入开发计算机 PC2。',
      note: 'URDF 中的相机坐标系向下俯约 48°，视线朝向前方地面。'
    },
    mid360_link: {
      title: '三维激光雷达（Livox MID-360）',
      does: '用激光扫描周围环境，生成 360° 点云，供建图和导航使用。内网地址为 192.168.123.20。水平视场角为 360°，垂直视场角最大 59°。',
      note: 'URDF 中的雷达倒装在头顶，横滚角为 180°。'
    },
    imu_in_torso: {
      title: '躯干惯性测量单元（IMU）',
      note: imuNote,
      does: '加速度计和陀螺仪测量加速度和角速度，帮助控制器估计上半身的倾斜与转动，维持平衡。'
    },
    imu_in_pelvis: {
      title: '骨盆惯性测量单元（IMU）',
      note: imuNote,
      does: '第二套 IMU 位于骨盆，直接测量下半身的运动。'
    }
  };
  const boards = {
    battery: board('battery', {
      title: '电池组',
      does: '可拆卸锂离子电池组从躯干背面取出，为整机供电。G1 Basic 拆解报告记录了 13 串（13S）配置，标称电压 46.8 V、容量 9 Ah、储能约 0.42 kWh。图中每个圆柱代表一组串联单元。',
      note: '数据来自 Basic 版拆解，EDU 版电池可能不同。电芯排布和电池组尺寸仅作示意。'
    }),
    bms: board('bms', {
      title: '电池管理板（BMS）',
      does: '监测各电芯的电压与温度，均衡电量，控制电池组通断。',
      note: '锂电池组需要保护与管理电路。G1 未公开这块板的位置，图中将它放在电池组旁。'
    }),
    power: board('power', {
      title: '配电板',
      does: '将电池输出分配至四肢的电机直流母线，并为计算机与传感器供电。',
      note: '拆解照片可见配电线束，板形仅作示意。内部各路供电电压尚未公开，不能从 I/O 面板的外接端口额定值推断。'
    }),
    loco: board('loco', {
      title: '运动控制计算机（RK3588S，PC1）',
      conf: '拆解照片确认了型号。外形尺寸根据资料重建。',
      does: '宇树称其为运动控制计算单元，专供原厂控制程序使用，未向开发者开放。该板位于躯干后部，搭载瑞芯微 RK3588S。它运行行走与平衡控制器，读取两套 IMU 和各关节编码器，并通过底层电机总线发送指令。内网地址为 192.168.123.161。风扇和鳍片式散热器负责散热。',
      note: '型号依据中邮证券拆解报告第 26–28 页的照片确认。尺寸和布局为重建结果。'
    }),
    dev: board('dev', {
      title: '开发计算机（Jetson Orin NX，PC2）',
      does: '仅 EDU 版配备。宇树称其为开发计算单元，向开发者开放。定制载板上的 NVIDIA Jetson Orin NX 16 GB 运行业务程序，包括视觉、人工智能和规划。内网地址为 192.168.123.164。铜块表示导热组件。',
      rows: [
        ['计算模块', 'NVIDIA Jetson Orin NX 16 GB'],
        ['CPU', '8 核 Arm Cortex-A78AE，最高 2 GHz'],
        ['GPU', '1024 核 NVIDIA Ampere，32 个 Tensor Core，最高 918 MHz'],
        ['AI 算力', '100 TOPS'],
        ['内存', '16 GB'],
        ['登录信息', '用户名 unitree，地址 192.168.123.164']
      ],
      note: '仅 EDU 版配备。安装位置为估计值。'
    }),
    switch: board('switch', {
      title: '内部以太网交换机',
      conf: '逻辑拓扑有文档依据。实物位置未知。',
      does: '二层交换机连接 PC1（192.168.123.161）、PC2（192.168.123.164）、MID-360 激光雷达（192.168.123.20）及颈部外接 RJ45 端口。电机总线独立运行，以太网不直连关节。',
      note: '文档给出了逻辑连接，实物位置尚未公开。两台计算机在背部各有独立的以太网调试口。'
    }),
    io: board('io', {
      title: 'I/O 面板与外接端口',
      rows: [
        ['1 · XT30UPB-F', 'VBAT，58 V / 5 A，直连电池'],
        ['2 · XT30UPB-F', '24 V / 5 A 输出'],
        ['3 · XT30UPB-F', '12 V / 5 A 输出'],
        ['4、5 · RJ45', '千兆以太网（1000BASE-T）'],
        ['6、7、8 · USB-C', 'USB 3.0 主机，5 V / 1.5 A'],
        ['9 · USB-C 备用模式', 'USB 3.2 主机与 DisplayPort 1.4'],
        ['10 · I/O OUT', '12 V / 3 A，另有 6 路 Jetson 引脚，含 UART1 TX/RX（203/205）、I2C2 SCL/SDA（232/234）、GPIO（128/130）']
      ],
      does: '维护面板位于颈后上部。笔记本电脑可通过 RJ45 端口接入内网，其他接口给配件供电或传输数据。下表来自宇树开发指南。',
      conf: '接口来自宇树 G1-D 开发指南，G1 使用同组接口，QRE 的 G1 文档也有记录。板形仅作示意。',
      note: '这些数值适用于外接配件端口。58 V 并非电池标称电压，端口参数也无法代表内部 DC/DC 供电电压。编号依据公开引脚表，面板位置和板形仅作示意。'
    }),
    caps: board('caps', {
      title: '肢体末端缓冲电容组',
      conf: '可信度中等。Basic 版拆解中可见，29 自由度 EDU 版各肢体的数量和位置仍待确认。',
      does: '电容组靠近长线束末端，为电机提供短时大电流，减轻线束末端的电压跌落。',
      note: '拆解报告第 37–38 页在部分远端关节供电处记录了缓冲电容。29 自由度 EDU 版的数量和位置尚未核实。图中每条肢体各画一组作为示例。'
    }),
    headmcu: board('headmcu', {
      title: '头部控制板',
      does: '头部的小型电路板连接音频组件与传感器，负责信号通信。',
      note: '中邮证券拆解报告提到头部 MCU 与通信线束。电路板、芯片型号和引脚定义尚未独立核实。'
    }),
    mic: board('mic', {
      title: '麦克风阵列',
      does: '多个麦克风安装在同一块板上，用于接收语音和估计声源方向。',
      note: '资料确认阵列位于头部，板形与具体位置仅作示意。'
    }),
    speaker: board('speaker', {
      title: '扬声器',
      does: '播放声音和语音。',
      note: '资料确认扬声器位于头部，具体位置仅作示意。'
    })
  };

  const module = {
    official: '据宇树介绍，自研关节电机的转矩最高可达 120 N·m。中空轴有助于减重和缩小体积，双编码器提供精确的位置与速度反馈。',
    intro: 'G1 将电机、减速器、位置传感器和驱动板装进同一壳体，组成关节执行器。线缆穿过中空轴，有助于减少关节转动时的线缆扭转。',
    parts: [
      ['housing', '壳体与输出法兰', '铝制壳体保护内部组件。输出面上的环形螺栓孔用于固定下一段肢体。'],
      ['copper', '定子绕组', '驱动板调节各相铜线圈中的电流，产生旋转磁场。'],
      ['rotor', '永磁转子', '转子上的永磁体跟随旋转磁场运动。这类电机称为永磁同步电机（PMSM）。'],
      ['gear', '行星减速器', '太阳轮和三颗行星轮配合，降低转速、提高转矩。膝关节拆解显示内部有两级行星传动。'],
      ['pcb', '电机驱动板（FOC）', '关节内的圆形电路板上，微控制器运行磁场定向控制（FOC）。MOSFET 构成三相逆变器，为绕组供电，膝关节拆解中可见 6 颗。分流电阻测量电机电流，陶瓷电容稳定直流母线电压。拆解照片未能辨认微控制器型号，各系列电机的驱动板也可能不同。'],
      ['xt30', '两个 XT30 2+2 连接器', '每个连接器都有一对电源线和一对数据线。一个接入线束，另一个接至下一块驱动板，形成沿肢体延伸的串接线路。'],
      ['encoder', '编码器', '测量轴的旋转角度。拆解资料显示，电机端和输出端各有一个编码器。'],
      ['shaft', '中空轴', '轴心留有通道，供更远端关节的电源线与数据线通过。']
    ],
    ankle: '这是小腿内两台踝部电机中的一台。它们通过推杆共同驱动足部，完成踝俯仰与踝横滚。'
  };

  const wireTypes = {
    power: wire('power', '电源线', '电池输出的大电流直流电经配电板送至各电机驱动板和计算机。'),
    bus: wire('bus', '底层电机总线',
      '一对差分信号线与电机直流供电线一同穿过关节中空轴。总线将运动控制计算机的指令送往各驱动板，并传回关节角度、电流和温度。膝部驱动板有两个 XT30 2+2 连接器，可沿肢体串接多块驱动板。',
      '2026 年 3 月的拆解报告记录了 CAN-H/CAN-L 标记，指向 CAN 总线。2026 年 9 月的膝关节拆解可见 A/B 与 SIG 标记，无法据此确认该版本的协议。不同版本可能存在差异，实际走线尚未确认。'),
    eth: wire('eth', '以太网', '内部二层网络连接 PC1（192.168.123.161）、PC2（192.168.123.164）、MID-360（192.168.123.20）和外接 RJ45 端口，独立于底层电机总线。'),
    data: wire('data', '传感器数据', '将相机、IMU 和音频数据送至相应的计算机。')
  };

  const wiring = {
    title: '线束（示意）',
    does: '电源线和通信线从躯干出发，穿过关节中空轴，连接各电机驱动板。拆解显示驱动板两侧都有连接器，同一肢体的电机可依次串接。',
    note: '实际布线路径、线径和总线连接方式尚未公开。CAN 或 RS-485 等协议需按版本核实。虚线仅表示连接关系。'
  };

  const actuatorStack = [
    '壳体与安装法兰', '圆形电机驱动板（FOC 控制）', '定子绕组与转子（永磁同步电机）',
    '行星减速器', '输出轴承与法兰', '双位置编码器', '中空走线通道'
  ];

  const refs = {
    urdf: ['宇树 URDF · g1_29dof_mode_15', base.refs.urdf[1]],
    weston: ['Weston Robot G1 开发指南', base.refs.weston[1]],
    qre: ['QRE G1 概览与 I/O', base.refs.qre[1]],
    cps: ['中邮证券 G1 拆解报告（2026-03-30）', base.refs.cps[1]],
    g1d: ['宇树 G1-D SDK 开发指南', base.refs.g1d[1]],
    amass: ['AMASS 膝关节执行器拆解（2026-09-05）', base.refs.amass[1]]
  };
  const sources = [
    '宇树官方 URDF 与三维网格 · unitree_ros（BSD-3-Clause）',
    '电机系列对照表 · motor_info.md',
    'Weston Robot G1 开发指南',
    '宇树 G1-D SDK 开发指南（与 G1 共用的关节顺序、接口和 PC2）',
    'QRE G1 概览与 I/O 引脚定义',
    '中邮证券 G1 拆解报告，2026-03-30（PDF）',
    '膝关节执行器拆解（china-amass）',
    'Munro Live 执行器拆解摘要'
  ].map((title, i) => [title, base.sources[i][1]]);

  return {
    motorFamilies, motorOf: base.motorOf, joints, links, sensors, boards, module,
    wireTypes, wiring, actuatorStack, refs, sources, license: base.license
  };
})();
