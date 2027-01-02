# ROBOT ANATOMY · 使用手册 / Field guide

[项目首页](README.zh-CN.md) · [Project home](README.md) · [English guide](#english)　|　29 自由度　|　单文件离线运行

观察宇树 G1 的机械结构、传感器和内部线路。暂停一次深蹲，拖动时间轴，看左髋、膝、踝如何协同运动。

本项目改编自 Muhammad Haseeb 的 [Unitree G1 Anatomy Explorer](https://github.com/haseeb-engr/unitree-g1-anatomy-explorer)。本项目提供问题导览、动作时间轴、质心标记、六个独立部件模型、膝关节传动实验和五条系统路径。项目独立维护，与宇树及上游作者无官方隶属关系。

![整机与部件导览 / G1 overview](docs/home.png)

## 产品研究 · 低位起身

从整机概览选择「低位起身，膝关节够用吗？」。也可以在左膝执行器概览进入选型页。研究对象为 G1 29 自由度 Mode 15 的左膝。

![起身动作与三关节对照 / Rise study](docs/knee-study.png)

1. **场景**　切换半蹲和深蹲，拖动第 2 至 4 秒的起身轨迹。点髋、膝、踝三行定位对应关节。表格固定比较第 2 秒的起始角度。承载路径使用站姿示意。
2. **选型**　查看行程、扭矩缺口和速比假设。打开膝部拆解和传动对照，退出弹窗后继续研究。
3. **证据**　A 表示官方文件，B 表示可复核的实测或拆解，C 表示模型计算，D 表示教学假设，? 表示待核验。此样板没有 B 类实测数据。左膝角差 48.7° 不能证明起身扭矩充足。
4. **评审**　填写目标负载、目标用时与验收条件，记录四组问题的讨论状态，导出 Markdown。输入只用于记录产品要求，不改变模型或推算实机能力。

![膝关节选型与证据 / Knee design review](docs/knee-profile.png)

草稿保存在当前浏览器。浏览器禁用存储时可在离开前导出。切换设备、文件路径或浏览器前也建议先导出。查看外部原文需要联网。

## 工作台布局

打开 `docs/index.html`。顶栏「专注」两侧的按钮分别控制目录和资料。选中左膝，点「收为摘要」，再收起目录。点击左侧任一系统图标可展开对应分组。

![目录图标与关节摘要](docs/brief.png)

双击画布或点击「专注」，保留选中的零件并扩展画布。按 Esc 或再次点击可还原。手机使用顶栏准星按钮。底部拆解滑轨支持方向键，每步 1%。

![专注模式](docs/focus.png)

## 拆解演示

在「结构解剖」的外观视图中，先返回整机概览，再点「拆解演示」。镜头依次展示头腰、肩髋、肘膝和腕踝。进入「系统原理 → 拆开膝关节」可逐件观察七组传动零件。轴向间距和悬停位置仅用于讲解，实际维修顺序和运动轨迹需另行核实。

拖动进度条或旋转模型会暂停播放。点右箭头逐步查看，点合拢图标立即装配，按 Esc 返回演示前的视图。开启系统减少动态效果后，演示从暂停状态开始。

## 从整机到膝部传动

选中左膝后，点击「近看部件」查看侧面，或点击「拆开膝关节」直接进入装配演示。七组零件沿轴向展开。拖动拆解滑轨可接管进度。「返回整机」回到膝部近景，再按 Esc 或点击「返回原视角」还原镜头。

![左膝近景 / Knee close-up](docs/closeup.png)

内部传动采用教学示意。足底阴影随模型姿态变化，仅用于提示地面距离。

## 研究工作台

工业白工作台把零件目录、三维模型与数据图放在同一屏。首页按模型转轴统计自由度，双臂 14 个、双腿 12 个、腰部 3 个。关节数量不代表动作幅度。

在性能实验中，曲线上的圆点显示当前角度。标题比较左髋、膝、踝在一个周期内的俯仰角变化范围。每条曲线取 101 个等间隔样本，用最大角度减去最小角度。结果来自预设动作，未经实机测量。

左侧目录列出感知、执行、计算与通信、能源和结构五类部件。手机点击左上角菜单展开目录。在外观视图选中左膝关节，模型标出关节位置。右侧可切换概览、结构、参数与来源。也可以直接点击模型，目录会展开到对应条目。

按 **⌘K / Ctrl+K**，输入「膝关节」、`knee` 或 `left_knee_joint`。用上下键选择，回车定位，Esc 关闭搜索。

| 入口 | 可以研究的问题 |
| --- | --- |
| 结构解剖 | 部件装在哪里？拆开后如何连接？ |
| 系统原理 | 电机如何带动小腿？能量、信号与支撑力如何传递？ |
| 性能实验 | 深蹲时髋、膝、踝怎样协同？曲线只反映预设运动学。 |
| 制造工艺 | 同样输入一圈，四种机构如何输出？关键精度怎样检验？ |
| 产业链 | 一种执行器方案依赖哪些材料、设备、耗材和检测？向供应商索取什么证据？ |

![执行器产业链 / Actuator supply chain](docs/chain.png)

从「产业链 → 看懂部件」按动力与控制、机械传动、感知反馈、支承与制动选择部件。选择「机械传动 → 行星减速器」。先回答单个齿轮合格能否保证整组均载，再读量产风险与供应商问题。展开「上游追溯与资料来源」，点击「加工设备」核对设备案例，切到「检测与标定」核对测量能力。四类输入并列展示，来自不同案例。其他七个模块提供研究提纲，制造与检测可反查十一种部件。

在「感知反馈」中比较关节力矩和六维力传感器，前者测关节轴的力矩，后者同时测三个方向的力和三个轴的力矩。展开编码器和精密轴承的「G1 规格」查看测角、承载原理和宇树资料。

「3D 拆解」对应行星、谐波、电机、编码器、滚柱丝杠、六维力传感器和深沟球轴承。滚珠丝杠可查看二维加工案例。「进阶工具 → 工艺案例」保留四类传动、八个零件的原有分析。展开「在 G1 上定位关节」，通过「左膝选型与证据」核对 G1 资料。G1 定位只提供空间参照。

十一幅图是识别结构的教学示意。切换电磁制动器的「失电抱紧」与「通电释放」，观察弹簧和衔铁如何改变摩擦片间隙。该示例不代表 G1 实装配置。精密轴承用深沟球轴承示范，编码器用光学码盘示范。对照页中的交叉滚子轴承和磁编码器采用不同结构。各工艺样本不构成同一条生产线。

### 在供应商会上记录问题

从「看懂部件」加入清单，或从「找供应商」点击「去评审清单」。每个项目按部件保留一条记录。填写供应商或型号、证据、下一步、负责人和截止日。将问题从「待讨论」改为「待补证」或「已核对」。「已核对」只记录会议进度，技术准入仍在进阶工具中独立评估。

![评审清单教学示例](docs/minutes.png)

「导出纪要」输出当前清单和来源。移出清单会保留笔记，再次加入即可恢复。项目 JSON 包含移出的记录。分享备份前请核对商业资料和人员信息。对比多家供方的独立笔记可使用「进阶工具 → 选型评分」。

### 从候选供应商到选型评审

在「找供应商」先读一句比较结论，再按三项指标核对候选型号。不同部件有不同指标。「待核」表示当前资料没有给出该口径。展开「核对原始规格与适用条件」查看条件与限制，点「厂商原文」联网复核。

![行星减速器候选型号对照](docs/suppliers.png)

展开「导出供应商评审」下载资料。进阶工具分为验证性能、核算整机、评估供方和整理研究四组。

![执行器企业关系 / Supplier relationships](docs/supplier-network.png)

1. 打开「找供应商」，展开关系图。点选型号，查看厂商规格和可比性限制。企业按产品分类，所在地不代表生产地。核对具体料号、图纸版本、接口、寿命和负载谱。
2. 转到「成本与风险」。在同一部件内填写合格需求量和最晚交期。各候选分别录入含税单价、起订量、买方承担损耗后的可用率、交期、整批物流和一次验证费。统一使用人民币与自然日。
3. 试算时可用一组虚拟输入。需求 100 件，最小起订量 120 件，可用率 90%，单价 100 元，整批物流 200 元，验证费 300 元。采购 120 件共花费 12,500 元，每件需求摊销 125 元。需求翻倍时需采购 223 件，每件摊销 114 元。模型不计算残值、返工、库存和阶梯价，也不含执行器其他部件。
4. 进入「选型评分」。写明目标工况和准入门槛，人工确认技术验证结果，在依据中记录完整型号、报价日期及测试记录。成本与交期完整、交期达标、技术验证通过且依据非空时，才计算四项评分。交期超过上限会直接退出排序。
5. 默认权重为性能余量 35、质量一致性 25、落地成本 20、供应保障 20，各项按 1 至 5 分人工评价。加权平均乘 20 为百分制结果。修改工况、报价或权重后须复核人工判断。企业身份和所在地不计分。供应风险按有工况、有依据、技术通过且交期达标的候选数量提示，仍需核查共同上游。
6. 「导出本部件评审」和「导出全部部件」保留输入与来源。采购评审与会议纪要分别导出。本机自动保存，输入不会上传。

### 总成模拟、替代风险与版本对照

#### 性能初筛与整机成本练习

从「产业链 → 进阶工具 → 性能选型 → 教学试算」开始。也可在「项目与版本」导入[性能选型项目](docs/selection-example.json)。其中 V1 为混合用量，当前草稿为全行星假设。正式数据与示例分开保存。旧版项目导入后保留原有报价和版本，正式场景的新性能参数为空。

![工作点与性能限值](docs/sizing.png)

1. 给同一关节设定输出扭矩、角速度、负载占空比和直线机构的有效力臂。教学预设仅替换这四个值。扭矩与速度同时达到输入值，周期余下时间假设卸载。丝杠直联，力臂恒定。
2. 逐项填写传动比或导程、正向效率、输出限值及电机轴限值。每种传动独立保存参数，同一类执行器共用电机限值。型号和价格来自物料表，性能参数由研究者核验输入。切换型号后重核工作点。
3. 在「路线决策」检查扭矩、轴向力、转速、功率与等效扭矩。超限或参数缺失的方案不参与排序。关联候选的技术失败或延期也会阻止采用。未完成报价的路线无法参加成本排名。初筛通过不代表供应商或整机验证完成。

![四条传动路线](docs/decision.png)

4. 选择整机成本、热负荷利用率或传动损耗作为优先目标。全量采用假设目标关节均可使用相同方案，先保存当前版本，再合并目标用量。实际关节工况不同时，在「整机成本」中保留混合用量。
5. 每台各类执行器的成本按整机批量乘每台用量重新核算。工装按对应路线的采购批量分摊。其他系统只计未包含在总成内的费用。缺少必要数据时，瀑布图只显示已知小计。降本敏感性按一次只降低一个类别的全部费用计算。

![整机成本与降本排序](docs/robot-cost.png)

练习使用虚构参数和价格。100 台、每台 12 套旋转与 4 套直线执行器的混合方案，单台成本 25,760 元。将 16 套全部改为行星方案，单台预算为 24,950 元。这个差额包含工装摊销变化，不能当作 G1 的实际降本空间。

#### 16 个执行器如何在预算内取舍

在「产业链 → 进阶工具 → 项目与版本」导入[多目标教学项目](docs/tradeoff-example.json)。恢复 V1 可重现下图。教学数据不代表 G1 装机、报价或续航。

1. **任务负载谱**。行走、深蹲、负重搬运和爬楼梯均为合成练习。导入自己的 CSV 时使用表头 `duration_s,torque_Nm,speed_rad_s`。每行给出持续秒数、同一轴向的带符号扭矩与角速度。支持 2–5000 行、最多 30 万字符。导出的项目 JSON 会保留原始日志，分享前请检查权限。
2. **整机预算**。本例用 660 Wh 可用电量和 90 W 基载。将滚柱丝杠总成固定损耗设为每套 3 W，成本上限设为 27,000 元，续航下限设为 1.32 小时。质量、功率和散热上限留空。用未舍入值筛选。
3. **帕累托前沿**。64 种配置中 27 种可行，17 种位于前沿。点击灰点查看支配它的方案。切换纵轴不会改变五个目标上的支配关系。导出 CSV 可核对全部配置。采用方案会先保存版本。
4. **项目与版本**。比较 V1 和草稿。12 套行星与 4 套滚柱丝杠改为 16 套行星，单机成本下降 810 元，质量下降 0.52 kg。需另核每个关节能否安装和完成相同行程。

![任务曲线](docs/load-profile.png)

![整机预算](docs/budget.png)

![前沿与被支配方案](docs/frontier.png)

同一片段重复施加到全部目标关节。负机械功按制动耗散，静止保持计入 RMS。模型估算周期平均功率和热量，未模拟各关节相位、峰值母线电流、局部温升和降额。短片段外推续航仅供比较。

#### 物料与项目操作


在「项目与版本」选择「导入为新项目」，加载 [教学项目](docs/actuator-example.json)。价格为虚构数据。项目含两个批量版本与更换传动后的草稿。切回正式预算可独立填写实际报价。

![旋转与直线总成教学试算](docs/assembly.png)

1. 在「总成模拟」填写共同任务和批量。旋转路线可选行星或谐波，直线路线可选滚柱或滚珠丝杠。总成预算不验证两路线的性能等效性。
2. 如实填写每套用量。已集成的配套件填 0，待核项留空。手填为含费单价。选择厂商型号后按批量乘用量重新计算起订、损耗、物流和验证费。报价状态沿用单件评审。批量变化后重新询价。
3. 工装费按整批摊销。教学示例中，整批工装费为 1,000 元。100 套扩至 200 套，每套工装费从 10 元降至 5 元。两个版本之间的成本差可独立核算。
4. 在「替代与风险」展开行，检查评审依据。首列反映中国大陆企业候选的核验进度。其他四列覆盖全部候选。灰色表示待核。交期余量取已通过技术验证的最优已知值。备选数量仍需结合共同上游判断。
5. 在「项目与版本」保存快照，选择任意两个草稿或版本对比。恢复前自动保存原草稿。对照按当前规则重新计算，只有工况、场景、批量一致且成本齐全时显示单价差。右上角可导出当前场景报告。

![供应瓶颈与核对依据](docs/supply-risk.png)

![版本对照](docs/project-versions.png)

项目以明文保存在当前浏览器本地。使用共享设备时留意报价与评审信息。更换设备、文件位置或浏览器前导出 JSON。备份包含该项目的全部版本及两种预算场景。导入会新增项目并核对格式和型号目录。多标签页发生冲突或存储不可用时，根据提示先导出备份。


## 第一次使用，建议从一次深蹲开始

在首页选择「跟着一次深蹲，拆懂膝关节」。手机先点「导览」。在第 2 秒切换 50% 和 100%，比较三个关节的角度。随后拆开膝关节，让输入轴转一圈，回答两道题。点「回到深蹲对照」可继续观察当前姿态。

![两次下蹲的关节角度对照 / Compare two squat depths](docs/compare.png)

[产品取舍与学习效果验证方案](PRODUCT.md)

## 拆开六个核心部件

从「系统原理 → 部件拆解」进入。点选缩略图切换部件，或按 Tab 聚焦后用方向键切换。拖动模型旋转，点编号查看零件，选「单件查看」观察细节。点「合拢」再播放，比较输入与输出。

![部件选择与电机拆解 / Component picker and exploded motor](docs/component-guide.png)

![谐波减速器拆解 / Strain wave reducer](docs/strain-wave.png)

| 模型 | 动手观察 |
| --- | --- |
| 无框力矩电机 | 找到静止的铜绕组与随轴旋转的永磁体。 |
| 谐波减速器 | 输入 360°，观察 40 齿柔轮相对 42 齿刚轮反转 18°。 |
| 行星滚柱丝杠 | 透过螺母剖面观察滚柱。输入一圈，螺母前进 5 mm。 |
| 增量式编码器 | 慢拖输入角，观察 A、B 交替切换。24 槽码盘每圈计数 96 次。 |
| 六维力传感器 | 拖到 0.25 周期，比较 Fx 和 Mx 的形变，再切换其他四个方向。 |
| 深沟球轴承 | 拆开内圈、保持架、钢球和外圈。合拢后固定外圈，内圈转 360°，保持架转 144°。 |

![行星滚柱丝杠 / Planetary roller screw](docs/roller-screw.png)

也可从「产业链 → 支承与制动 → 精密轴承 → 3D 拆解」进入。示例中外圈固定，接触角为零，钢球与滚道之间无滑动。保持架的转角取决于示例尺寸。G1 关节输出端使用的交叉滚子轴承结构不同。

以上为通用教学模型，参数和尺寸不代表 G1 实装配置。滚柱运动为近似示意，传感器形变已放大。二维对照实验中的滚珠丝杠采用滚珠，三维模型采用螺纹滚柱。

## 动态剖切，观察装配状态下的运动

在「核心部件拆解」选择无框力矩电机，点画布右上角的「动态剖切」。模型自动合拢。点「播放」，观察铜绕组保持静止，磁体随轮毂旋转。点剖面中央的轴，选「单件查看」，可以单独观察轮毂。

![电机纵剖 / Motor longitudinal section](docs/motor-section.png)

- 「纵剖」沿轴线打开前侧，「水平」从上方打开，「横剖」垂直于轴线。
- 拖动滑块移动剖面。0% 经过模型原点，偏移按该方向的参考半尺寸计算。点「反向」保留另一侧。
- 橙线标记表面切边，剖面不封口。偏移百分比不表示去除的体积或实际壁厚。
- 退出剖切可恢复先前的拆解距离。切换部件会重置剖切。

## 同样转一圈，为什么输出不同？

在整机导览中选「05 对比四种传动」，或从膝关节实验的零件说明下方进入。按「转一圈」从零同步播放。琥珀色标输入，薄荷绿标输出，灰色标固定件。拖动滑块可对照 0 至 4 圈内任意时刻。

![四种传动同步对照 / Synchronized drive comparison](docs/transmissions.png)

| 教学机构 | 输入和约束 | 输入一圈的输出 |
| --- | --- | --- |
| 行星减速器 | 太阳轮 12 齿，固定内齿圈 36 齿 | 行星架同向 90° |
| 谐波减速器 | 波发生器输入，柔轮 40 齿，固定刚轮 42 齿 | 柔轮反向 18° |
| 单盘摆线针轮减速器 | 偏心轴输入，10 瓣摆线盘，11 根固定针齿 | 输出销盘反向 36° |
| 滚珠丝杠 | 导程 5 mm，导轨限制螺母转动 | 螺母向右 5 mm |

点任一图，再切换两个部件，查看加工路线、关键精度、量产难点及检验示例。窄屏向下滚动查看详情。展开「参考资料」可联网查看原文。四图是通用二维原理示意，采用简化齿形与滚珠回流路径。丝杠示例为滚珠丝杠。以上参数不代表 G1 真机配置。

![零件制造与检验 / Manufacturing and inspection](docs/manufacturing.png)

## 打开图鉴

下载仓库并解压，用支持 WebGL 和 DecompressionStream 的现代浏览器直接打开 [docs/index.html](docs/index.html)。全部模型和脚本均在文件内。首次打开默认为简体中文，点击顶部 EN 切换英文。浏览器允许本地存储时会记住语言。

- **外观、分区、骨架、透视** 通过底部按钮或数字键 1–4 切换。底栏可调节拆解程度或单独隐藏图层。
- **学习导览** 桌面端点击左上角 ROBOT ANATOMY，手机端点击「导览」。宽屏外观视图可点选五个标注，依次找到深度相机、肩、肘、髋和膝。
- **姿态** 可独立调整 29 个电驱关节，尝试挥手、伸手、行走等预设。拖动旋转，滚轮或双指缩放。
- **性能实验** 在深蹲、步行间切换。拖动进度条或以 0.25×、0.5×、1× 播放。点击图中的 1、2、3 查看左髋、膝、踝。手机打开详情会退出实验并保留当前姿态。

![左膝执行器与传动路径 / Knee actuator](docs/anatomy.png)

![深蹲时的左腿角度曲线与整机质心 / Motion Lab](docs/motion.png)

## 拆开膝关节

打开「系统原理」或在膝关节详情中选择「拆开膝关节」。点击零件或编号，辨认驱动板、定子、转子、太阳轮、行星轮、内齿圈和输出行星架。拖动拆解滑块，观察转子如何嵌入定子。

![传动拆解 / Drive components](docs/drive.png)

选「定子与绕组」→「单件查看」，拖动输入轴，观察铜线圈是否转动。保持单件视图，切到「行星轮组」。输入 360° 时，行星轮绕中心公转 90°，相对固定壳体反向自转 180°。点击「返回装配」查看它们与内齿圈的位置关系。

![铜线绕组与定子 / Isolated stator](docs/stator.png)

点击「合拢看啮合」并播放。固定内齿圈，太阳轮输入，行星架输出。将输入角拖到 1440°，输出为 360°。点击「显示全部」，观察行星架怎样连接三颗行星轮。齿数、比例和单级结构仅用于讲解传动原理，不能据此推断 G1 的减速比或制造尺寸。

![齿轮啮合 / Planetary stage](docs/mesh.png)

## 追踪左腿的五条路径

从整机概览选择「追踪左腿路径」，也可打开「系统原理 → 系统路径」。点击模型标注或站点列表，查看这一站传递的物理量。播放时可以暂停、拖动进度或切换 0.5×、1×、2×。虚线显示路径，实线标出已走过的部分。播放时间只用于讲解顺序。

| 路径 | 观察重点 |
| --- | --- |
| 能量流 | 电池组供电，驱动器调节绕组电流，电机产生转矩。 |
| 信息流 | 膝部编码器将角度反馈给控制器。 |
| 控制流 | 控制器把目标转矩指令发往膝部驱动板。 |
| 力传递 | 站立时，从左脚接触区域追踪载荷到骨盆。 |
| 闭环控制 | 读角度、算误差、驱动电机、再读角度。 |

**试一试**　选择「闭环控制」，拖动模拟读数。目标为 40°，将读数从 30° 调到 40°、55°，误差依次为 +10°、0°、−15°。这是独立的教学算例，站姿保持不变。仅凭角度误差无法推断实际电流或关节力矩。

![膝角误差算例 / Knee feedback loop](docs/loop.png)

![承载路径 / Ground to pelvis](docs/paths.png)

## 把路径叠加到动作上

从「性能实验」打开「路径联动」，也可在「系统路径」选一条路径，再点「跟随动作观察」。深蹲和步行共用同一套播放、倍速和拖动控件。每次显示一条路径，切换路径保留动作进度。点击模型旁的站点可暂停并跳到对应讲解段。

**深蹲与闭环**　选「闭环控制」，把深蹲幅度设为 100%，拖到 2 秒。左膝模型角度约 114.6°。保持时间不变，切换到「信息流」和「控制流」，比较两组箭头的方向。

![动作联动与左膝闭环 / Knee feedback during a squat](docs/motion-loop.png)

**步行与支撑**　切换到「步行 → 力传递」。左足四个参考点全部离地时，支撑路径隐藏。拖到周期后半段，观察模型左脚回到地面，路径重新出现。高度是模型几何估算，接地不代表测得载荷。

![步态中的左腿支撑路径 / Left leg support during a walk](docs/motion-load.png)

讲解按站点数等分一个动作周期。各站依次高亮，便于追踪方向。实际控制和供电过程可同时发生。开启联动时模型保持装配状态，手机竖屏暂时收起底部视图工具。再次点「路径联动」恢复。

## 一个两分钟实验

打开「性能实验」，在深蹲时间轴的 2 秒处停下，将下蹲幅度从 100% 调到 50%。左膝应从约 114.6° 变为 65.9°。起始站姿膝角约 17.2°，幅度控制的是从站姿到下蹲姿态的变化量。观察橙色质心标记随之升高，再切到骨架模式看各转轴的位置。

**适用范围**　外形和运动学来自 G1 的 `g1_29dof_mode_15` 描述。拆机资料、推测接线和示意几何在界面中分别标注。动作由预设轨迹驱动，角度由模型计算，质心按连杆质量加权，地面高度由脚部包围盒近似。没有真实遥测、接触力求解或平衡验证。数值仅用于教学。详见 [资料与计算方法](SOURCES.md)。

## English

### Disassembly

Choose **Disassembly** from the real exterior overview or **Systems → Knee drive**. The first tour separates the body in four stages. The second lifts seven drive groups in sequence. Offsets illustrate relationships and do not specify a service procedure. Scrub or orbit to pause, step forward with the arrow, reassemble with the inward arrows, or press Escape to restore the previous view. Reduced motion starts paused.

Choose **Can the knee handle a low rise?** from the overview. Compare the three left pitch joints at 2 s, scrub the rising motion, then inspect the knee and compare transmissions. **Evidence** separates official model limits, calculated angles, illustrative assumptions and missing hardware data. In **Review**, define the payload, rise time and acceptance criteria. These targets document requirements only. Save the discussion as Markdown before changing devices or if local storage is unavailable.


Open **Systems → Parts**. Click a thumbnail or press Tab and use the arrow keys to switch models. Choose a frameless motor, strain wave reducer, planetary roller screw, incremental encoder, six-axis force/torque sensor or deep groove ball bearing. Rotate the model, select a numbered group, then **Isolate** or **Assemble**. Scrub one turn to see −18° at the flexspline, 5 mm of nut travel or 96 counts. Compare force and moment at a quarter cycle. These generic models use illustrative dimensions, approximate roller motion and exaggerated flexure. They do not establish the installed G1 hardware.


The bearing model also opens from **Supply chain → Parts → Support & brakes**. Separate the inner ring, cage, balls and outer ring. Assemble the model and turn the inner ring 360°. With the outer ring fixed, the cage turns 144° for this geometry, assuming zero contact angle and no slip. The G1 joint output uses a different design with crossed rollers.

The workspace uses the two buttons flanking **Focus** to fold the catalog and hide the inspector. Select the left knee and choose **Summary**. Double-click the canvas or press **Focus** for a wider view. Escape restores the layout. On mobile use the target icon. Arrow keys move the separation slider by 1% per step.

In **Component lab**, choose **Section** to assemble the model and expose its interior. Select **Axial**, **Horiz** or **Cross**, drag the offset slider, or **Flip** the retained side. The offset is relative to the reference half-size along the plane normal. Orange edges mark open cuts. Select exposed parts while playing or use **Isolate**. **Exit cut** restores the previous spacing.

Select the left knee, then choose **Zoom to part** or **Inside the knee**. Seven groups separate along the drive axis. **Back to G1** returns to the close-up. **Previous view** restores the camera. The drive is illustrative. Contact shading conveys proximity to the floor.

Explore the 29-DOF Unitree G1 in a self-contained 3D viewer. This independent adaptation of [Muhammad Haseeb’s Unitree G1 Anatomy Explorer](https://github.com/haseeb-engr/unitree-g1-anatomy-explorer) adds guided questions and a motion timeline with linked joint plots and a center-of-mass marker.

Download and extract the repository. Open **docs/index.html** in a modern browser with WebGL and DecompressionStream. Select **EN** in the top bar. No server or runtime download is required.

In **Motion → Paths**, choose a route and scrub the squat or walk. **Systems → System paths → View in motion** opens the selected route. Select a station to pause and seek. Route changes preserve the phase. During a walk the support path disappears when every left sole reference point is above ground. Station highlights divide each cycle into equal teaching intervals. The sequence does not measure signal latency, torque or contact force.

The industrial white workspace groups 29 modeled degrees of freedom by region, with 14 in the arms, 12 in the legs and 3 in the waist. Motion charts mark the current pitch of the left hip, knee and ankle. The headline compares peak-to-peak ranges across 101 evenly spaced samples of a preset cycle. These are model results, not hardware measurements.

Select a part in the catalog to locate it on the model and open its details. On phones, use the top-left menu. Press **⌘K / Ctrl+K** to search both languages or a URDF identifier. Use the arrow keys and Enter to select a result. **Supply chain** maps eleven actuator parts to materials, equipment, tooling and inspection. Select a node to check its source. Open a teaching model or locate the joint, then add parts to **Review** and export Markdown. **Processes** retains the eight original part examples. The other seven modules are research outlines. Links require a connection. These examples do not establish G1 supplier relationships.

### Supplier qualification

Start in **Supply chain → Parts**. Choose Power & control, Transmission, Feedback or Support & brakes. On the electromagnetic brake, switch between **Power off** and **Power on** to see how the friction gap changes. This spring-applied design is a teaching example. Its use on G1 is unconfirmed. Open the G1 specification diagrams for the encoder and bearing. Under Feedback, compare joint torque with six-axis measurements or open the force sensor in 3D. Read the production risk, open the upstream sources and add a question to **Review**. Use **Tools** for sizing, cost models, qualification and saved projects.

Each part has a teaching illustration. The bearing and encoder examples show a deep groove ball bearing and optical disc. Listed alternatives use crossed rollers and magnetic sensing. **Suppliers** compares three attributes for each part. Verify means the selected source does not establish that value under the stated conditions.

**Review this question** adds the part to your meeting. Each project stores one record per part, including supplier, evidence, next step, owner, date and status. Reviewed tracks discussion only. Technical approval is separate. Export active items as Markdown. Removing an item preserves its notes in local storage and in the project JSON. Check private notes before sharing backups.

Open **Suppliers** and expand the network to inspect 26 candidate records. Check the exact variant and duty cycle. **Cost & risk** divides the order value, lot freight and one-time qualification by required good units. Purchase quantity is the larger of MOQ and demand divided by usable yield rounded up. Double demand holds lot fees and price constant. All inputs use tax-inclusive CNY and calendar days.

**Scorecard** requires a task, technical approval, complete cost inputs, on-time delivery and a reviewer note. Rate performance, quality, cost and supply from 1 to 5. The weighted mean times 20 gives a score out of 100. Revisit ratings when assumptions change. The supply warning counts technically approved, documented, on-time options independently of price. Export one part or all parts. The process checklist is separate.

### Load profile, budgets and Pareto analysis

Import the [16-actuator exercise](docs/tradeoff-example.json) in **Supply chain → Tools → Projects** and restore V1. The four built-in waveforms are fictional. Import 2–5000 synchronized intervals with the header `duration_s,torque_Nm,speed_rad_s` (300,000 characters maximum). Use signed torque and speed on the same axis. Project backups include the raw log.

With a 3 W fixed loss per roller assembly, a CNY 27,000 cap and a 1.32 h runtime floor, 27 of 64 designs qualify and 17 are non-dominated. Select a grey point to inspect a better alternative. Changing the projection keeps all five objectives active. Applying a design snapshots the draft. Compare V1 with the all-planetary draft in **Projects**.

Each actuator repeats one trace. Braking dissipates energy and holds contribute to RMS. Check joint packaging, local temperatures and bus peaks separately. The exercise does not establish G1 hardware, pricing or endurance.

![Pareto projection](docs/frontier.png)

### Assembly and projects

Start in **Sizing → Try example** or import [the sizing exercise](docs/selection-example.json) from **Projects**. Version 1 is a mixed build and the draft uses planetary drives. Earlier files retain their quotes and snapshots. New engineering limits start blank in real projects.

![Four drive routes](docs/decision.png)

The practice presets change joint torque, angular speed, loaded duty and moment arm. Specify motor limits separately for rotary and linear assemblies. Each drive stores its own ratio or lead, efficiency and output limit. Verify the limits again after changing a motor model. The screening model assumes one constant loaded point, zero load otherwise and direct screw coupling with a constant arm. RMS torque alone cannot predict temperature.

**Routes** excludes missing limits, exceeded limits, linked technical failures and late candidates. Compare known results by cost, RMS utilization or transmission loss. Applying one drive to every modeled joint snapshots the prior mix. Use **Robot cost** for mixed quantities. It reorders each family at robot lot times quantity per robot. The waterfall shows only known costs until complete. Sensitivity applies the chosen cut to one category at a time. All practice values are fictional.


In **Projects**, import [the fictional example](docs/actuator-example.json) as a new project. Compare the 100-set and 200-set versions, then compare the 200-set version against the draft with different transmissions. **Assembly** separates practice and project inputs. Linked quotes use lot size times quantity, with MOQ, yield, freight and qualification. Integrated supporting parts can have zero quantity. Blank items remain unknown. A price difference does not prove functional equivalence.

**Risk map** tracks mainland candidate progress separately from all-region qualification, timing, costing and backup options. Expand rows for evidence. Missing evidence stays unknown. **Projects** saves drafts in unencrypted browser storage and snapshots before restoration. Comparisons use current rules. Export project JSON before moving files, changing browsers or resolving concurrent edits. Imports add a project and require a matching product catalog. Markdown reports describe the active scenario.


Start with **Guided tour · From squat to gears**. On mobile, open **Guide** first. Compare 50% and 100% squat depth at two seconds, inspect the drive, then decide which conclusions the model supports.

1. Select Real, 3D, Skeleton or Blueprint with keys 1–4. Use the bottom controls to separate links and toggle layers.
2. Click **ROBOT ANATOMY** on desktop or **Guide** on mobile for guided questions and experiments. Select a joint, board or wire to inspect it.
3. In **Motion**, scrub the squat to 2 seconds and reduce depth from 100% to 50%. The knee angle changes from about 114.6° to 65.9° because the starting pose already has 17.2° of flexion. Observe the orange center-of-mass marker. Select a numbered joint to inspect it.

4. Open **Systems → Knee drive**. Select **Stator → Isolate**. Drag the input to 360°. The coils stay fixed. Switch to **Planets** to see a 90° orbit and a −180° spin relative to the housing. Return to **Assembly**, use **Mesh gears** and scrub the input to 1440°. Select **Show all** to see the output carrier turn. The 12-tooth sun, three 12-tooth planets and fixed 36-tooth ring demonstrate a 4:1 ratio. These values and the single stage are teaching assumptions, not measured G1 internals.
5. Open **Systems → System paths**. Follow power, feedback, commands, load transfer or a closed control loop across 19 stops. Play, pause, scrub or select a station. The standing reference shows functional order only. In **Closed loop**, move the sample angle from 30° to 55° with a fixed 40° target. The signed error changes from +10° to −15°. This arithmetic example is independent of the standing pose. **Back to G1** returns to the main pose.

6. Select **Compare four drives → One turn**. A shared input turns the carrier +90°, flexspline −18° and cycloidal output flange −36°, while the guided ball nut travels +5 mm. Select a drawing and then a part to explore production methods, geometry, manufacturing risks and inspection. On mobile, scroll down for details. The 2D profiles and ball return are schematic. These examples do not identify the hardware installed on the G1.

The trajectories illustrate kinematics. The center of mass is computed from URDF link masses and local centers, with approximate foot grounding. The viewer does not simulate contact dynamics or verify balance. Internal layouts and cable routes are illustrative. See [sources and assumptions](SOURCES.md).

## Build and test

构建与验证

Python 3.9+ standard library. Run from the repository root. The generated page is tracked for GitHub Pages.

```sh
python3 build.py
python3 build.py --check
```

Optional browser regression tests require Node.js 22 and Playwright. Install the test dependencies once. The page runs with networking disabled during the tests.

```sh
npm install --no-save --package-lock=false playwright@1.62.1
npx playwright install chromium
node check.cjs
```

[Live demo · 在线体验](https://luludadida.github.io/ROBOT-ANATOMY/)

GitHub Pages serves the checked-in **/docs** directory on **main**. After editing source files, rebuild and commit `docs/index.html` with the changes. The same file works offline.

### README screenshots · 介绍页截图

Every push to `main` runs [README screenshots](https://github.com/luludadida/ROBOT-ANATOMY/actions/workflows/readme.yml). The workflow verifies the built page, captures both languages offline and commits changed images only. Run `node check.cjs --readme` locally to preview. After an automatic commit, run `git pull --ff-only` before editing again.

每次推送到 `main` 后，工作流先核对发布页与源码，再离线重拍中英文截图。全部通过后，仅提交有变化的图片。可在 Actions 中手动重跑。若校验失败，请查看失败步骤并修正源码、发布页或截图场景。

## 开源与署名 · Attribution

- Original viewer by Muhammad Haseeb, Fraunhofer IOSB-INA. [Pinned source](https://github.com/haseeb-engr/unitree-g1-anatomy-explorer/tree/ef18623c5552c47144b60e39b91b958a7421b390). Application code uses the [MIT License](LICENSE).
- G1 mesh and URDF data © Unitree Robotics, BSD-3-Clause. Three.js r147 and its controls use MIT. See [third-party notices](THIRD_PARTY_NOTICES.md).
- This project is independent and makes no claim of endorsement by Unitree Robotics or the original developers.
