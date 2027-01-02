project: ROBOT ANATOMY - 双语离线机器人研究工作台
stack: Three.js r147 + JavaScript ES modules + Python 3
directory:
  .github/: GitHub Actions 双语截图发布
  src/: 全幅三维工作区、整机与传动拆解演示、零件特写、目录、模型、教学实验、制造、产业链追溯、负载谱、性能选型、整机预算与帕累托分析、替代风险与项目版本
  vendor/: Three.js 和配套渲染库
  docs/: 离线页面和项目预览图
config:
  README.md: 英文项目首页与快速体验
  README.zh-CN.md: 简体中文项目首页与评审案例
  GUIDE.md: 双语操作手册、构建与测试
  model.json: G1 29 自由度模式 15 的网格和运动学数据
  build.py: 拼装内嵌资源并核对发布页
  check-supply.cjs: 产业链、预算和本地项目交互验收
  check-tour.cjs: 首页姿态切换、行走标注与关节追踪验收
  check.cjs: Playwright 取景框、拆解演示与离线交互验收
  readme-shots.cjs: 双语介绍页与拆解特写、图片引用与截图完整性校验
  PRODUCT.md: 用户假设、产品取舍和学习效果验证方案
  SOURCES.md: 原始资料与运动学假设
  THIRD_PARTY_NOTICES.md: 依赖和模型的授权信息
