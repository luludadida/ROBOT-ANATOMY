/* [INPUT]: sourcing.js 的 marketRows 型号与顺序、四组 market 资料、locale.js 的 tr
[OUTPUT]: supplierFacts 按部件返回三项比较维度、候选值与可比性判断
[POS]: 产业链供方对照摘要。型号键关联原始规格和适用边界
[PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md */
function supplierFacts(id){
  const pending=tr('待核','Verify');
  const dynamic=tr('额定动载','Dynamic rating');
  const staticLoad=tr('额定静载','Static rating');
  const facts={
    planetary:{
      axes:[tr('输出扭矩','Output torque'),tr('短时工况','Short duty'),tr('复核条件','Check')],
      values:{
        '60ZDWF':[tr('额定 16 N·m','Rated 16 N·m'),tr('瞬停为额定的 2 倍','Instant stop 2× rated'),tr('反转占空比与温升','Reversal duty and heating')],
        'PLE060':[tr('连续 24 N·m','Continuous 24 N·m'),tr('循环 40 N·m','Cyclic 40 N·m'),tr('加减速与停歇时间','Ramps and rest time')],
        'AB060':[tr('额定 60 N·m','Nominal 60 N·m'),pending,tr('轴端与质量预算','Shaft and mass budget')]
      },
      takeaway:tr('同为单级 5∶1，先核对连续工作条件，再比较输出扭矩。','All three are single-stage 5:1 drives. Match continuous duty before comparing output torque.')
    },
    harmonic:{
      axes:[tr('额定扭矩','Rated torque'),tr('峰值及工况','Peak and duty'),tr('平均负载上限','Mean load limit')],
      values:{
        'LCS-20':['38 N·m',tr('启停 78 N·m','Start/stop 78 N·m'),'47 N·m'],
        'FSG-20':['52 N·m',tr('启停 107 N·m','Start/stop 107 N·m'),'64 N·m'],
        'CSG-20':['52 N·m',tr('重复 107 N·m','Repeated 107 N·m'),pending]
      },
      takeaway:tr('速比 100∶1、输入 2,000 rpm 时可比较额定扭矩。峰值还需区分启停和重复工况。','Compare rated torque at 100:1 and 2,000 rpm input. Distinguish start/stop peaks from repeated peaks.')
    },
    motor:{
      axes:[tr('扭矩及工况','Torque and duty'),tr('额定转速','Rated speed'),tr('峰值扭矩','Peak torque')],
      values:{
        'RO80 KV105':[tr('额定 1.3 N·m','Rated 1.3 N·m'),'3,600 rpm','4 N·m'],
        'TBM2G-09413':[tr('持续堵转 2.05 N·m','Continuous stall 2.05 N·m'),'5,800 rpm',pending]
      },
      takeaway:tr('堵转时转速为零。请在相同转速和散热条件下比较连续扭矩。','Stall occurs at zero speed. Compare continuous torque at matching speed and cooling.')
    },
    brake:{
      axes:[tr('力矩口径','Torque basis'),tr('线圈电压','Coil voltage'),tr('最高转速','Max speed')],
      values:{
        'ROBA servostop Cobot 80':[tr('标称 4 N·m','Rated 4 N·m'),tr('过励磁 24 V · 保持释放 8 V','24 V boost · 8 V hold'),'5500 rpm'],
        'KS 10006A00-0001':[tr('静态 3.3 N·m','Static 3.3 N·m'),tr('额定 24 V','Nominal 24 V'),'8000 rpm']
      },
      takeaway:tr('先核对力矩定义与线圈供电方式。最高转速不能用来判断急停能力。','Match torque definitions and coil supply conditions. Maximum speed does not establish stopping capacity.')
    },
    driver:{
      axes:[tr('供电电压','Supply'),tr('电流口径','Current basis'),tr('短时能力','Short duty')],
      values:{
        'AK-DRV-V2.1':[tr('额定 48 V','Rated 48 V'),tr('额定工作 20 A','Rated working 20 A'),tr('最大 60 A，时长待核','Max 60 A, verify duration')],
        'CAP-XCR-C':[tr('建议 12–48 V','Suggested 12–48 V'),tr('连续相电流 10 A','Continuous phase 10 A'),tr('峰值 20 A · 1 秒','Peak 20 A · 1 s')]
      },
      takeaway:tr('先问清电流测在哪里、能持续多久。两款驱动板的电流口径不同。','Check where current is measured and for how long. These drives report current on different bases.')
    },
    torque:{
      axes:[tr('额定力矩','Rated torque'),tr('分辨率','Resolution'),tr('通信接口','Interface')],
      values:{
        'ATSB200-D100':['200 N·m','0.025 N·m','CAN'],
        'SX-FTLRD (200 N·m)':['200 N·m','0.01 N·m','RS485']
      },
      takeaway:tr('同为 200 N·m，能否看清微小力矩变化，还要比较相同带宽下的噪声。','Both are rated at 200 N·m. Compare noise at equal bandwidth to judge which small changes are detectable.')
    },
    force:{
      axes:[tr('横向力 Fx、Fy','Lateral Fx, Fy'),tr('轴向力 Fz','Axial Fz'),tr('力矩 Mx、My、Mz','Moments Mx, My, Mz')],
      values:{
        'X-6A-D62-H27-C':[tr('各 500 N','500 N each'),'500 N',tr('各 10 N·m','10 N·m each')],
        'Mini45 SI-290-10':[tr('各 290 N','290 N each'),'580 N',tr('各 10 N·m','10 N·m each')]
      },
      takeaway:tr('两款的力矩量程相同，横向和轴向承载范围不同。多轴同时受力时需另查组合载荷边界。','Moment ranges match, but lateral and axial ranges differ. Check the combined-load envelope when multiple axes are loaded.')
    },
    encoder:{
      axes:[tr('安装形式','Assembly'),tr('分辨率','Resolution'),tr('角度指标','Angle metric')],
      values:{
        'EAS-010B':[tr('一体式','Integrated'),tr('24 位','24 bits'),tr('重复精度 0.0017°','Repeatability 0.0017°')],
        'AksIM-2':[tr('分体式','Separate ring and head'),tr('最高 20 位','Up to 20 bits'),tr('校准后系统精度 ±0.004° 至 ±0.020°','Calibrated accuracy ±0.004° to ±0.020°')]
      },
      takeaway:tr('分辨率高不代表测角更准。请索取同等安装条件下的整圈绝对误差曲线。','More bits do not guarantee accuracy. Request full-turn absolute error curves under matching installation conditions.')
    },
    bearing:{
      axes:[tr('套圈结构','Ring design'),dynamic,staticLoad],
      values:{
        'RB4010':[tr('外圈分体','Split outer ring'),'8.33 kN','10.6 kN'],
        'RBU 4010':[tr('内外圈均为一体式','Both rings unsplit'),'8.33 kN','10.6 kN']
      },
      takeaway:tr('两款尺寸同为 40 × 65 × 10 mm。套圈结构不同，替换前需复核预紧与倾覆刚度。','Both measure 40 × 65 × 10 mm. Ring designs differ, so verify preload and tilting stiffness before substitution.')
    },
    roller:{
      axes:[tr('螺母形式','Nut type'),dynamic,staticLoad],
      values:{
        'Φ8–24 mm':[tr('系列，具体配置待核','Series only · verify variant'),pending,pending],
        'RV 8 × 2':[tr('单螺母','Single nut'),'10.0 kN','20.3 kN'],
        'NRS S NW 8x2':[tr('分体圆柱螺母','Split cylindrical nut'),'4.19 kN','8.90 kN']
      },
      takeaway:tr('选 8 × 2 mm 规格时，先确认图号与螺母形式。单螺母和分体螺母的载荷不可直接比较。','For 8 × 2 mm, confirm the drawing and nut type. Single and split nut ratings are not directly comparable.')
    },
    ball:{
      axes:[tr('导程','Lead'),dynamic,staticLoad],
      values:{
        'JF0802-4':['2 mm','2.9 kN','3.7 kN'],
        'BS 0802 B (2)':['2 mm',tr('间隙 2.40 kN / 预压 1.55 kN','Clearance 2.40 kN / preloaded 1.55 kN'),pending],
        'BNK 0802-3RRG0+125LC5Y':['2 mm',pending,pending]
      },
      takeaway:tr('导程均为 2 mm。比较动载前先锁定预压状态与完整订货号。','All have a 2 mm lead. Confirm preload and the full order code before comparing dynamic ratings.')
    }
  };
  const {axes,values,takeaway}=facts[id];
  return {axes,rows:marketRows(id).map(({model})=>values[model]),takeaway};
}
