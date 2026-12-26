/* [INPUT]: locale.js 的 tr 与各机构所列技术资料
[OUTPUT]: manufacturingData 按行星、谐波、摆线、滚珠丝杠返回双语资料
[POS]: 传动对比的部件工艺、关键精度、量产风险与检验示例
[PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md */
function manufacturingData(){
  return [
    {
      name:tr('行星减速器','Planetary'),
      principle:tr('固定内齿圈，太阳轮带动行星轮公转，行星架同向减速输出。','With the ring fixed, the sun drives the planets around it. The carrier turns more slowly in the same direction.'),
      tradeoff:tr('多个行星轮能分担载荷，分得是否均匀取决于齿轮和销孔精度。','Several planets share the load. Gear and pin bore errors can shift more load onto one planet.'),
      parts:[
        {
          name:tr('行星轮','Planet gear'),
          process:tr('滚齿切出齿形，表面硬化后磨齿精修。','Hob the teeth, case harden the gear and finish grind the flanks.'),
          precision:tr('比较同组齿轮的齿厚，检查齿圈相对内孔的径向跳动。','Compare tooth thickness across the set and check radial runout relative to the bore.'),
          risk:tr('热处理变形若未修正，部分齿面会提前接触并承担更多载荷。','Residual distortion after heat treatment can make some teeth engage early and carry more load.'),
          check:tr('以内孔定位，逐齿测量跳动，再比较各轮的跨齿公法线长度。','Locate on the bore, measure runout around the gear and compare span measurements across planets.')
        },
        {
          name:tr('行星架','Planet carrier'),
          process:tr('以中心孔和端面定位，在同一装夹下精镗各行星销孔。','Locate on the central bore and face. Finish bore the planet pin holes in one setup.'),
          precision:tr('核对各孔中心到主轴的距离及沿圆周的分度角。','Check each bore’s radius from the main axis and its angular spacing.'),
          risk:tr('销孔沿圆周偏位会改变各轮接触时机，破坏均载。','A tangential bore offset alters engagement timing and disrupts load sharing.'),
          check:tr('用三坐标测量机拟合各孔轴线，按主轴基准计算位置偏差。','Fit bore axes with a coordinate measuring machine and compare locations to the carrier datum.')
        }
      ],
      sources:[
        {title:tr('EMAG · 行星齿轮加工','EMAG · Planet gear machining'),url:'https://www.emag.com/industries-solutions/workpieces/robotics/planetary-gearbox/'},
        {title:tr('JSME · 制造误差与均载','JSME · Manufacturing errors and load sharing'),url:'https://www.jstage.jst.go.jp/article/jsmec/47/3/47_3_908/_article/-char/en'}
      ]
    },
    {
      name:tr('谐波减速器','Strain wave'),
      principle:tr('波发生器撑开柔轮，啮合区沿固定刚轮移动。柔轮齿数较少，反向慢转。','The wave generator flexes the toothed cup against the fixed circular spline. Fewer teeth make the cup turn slowly in reverse.'),
      tradeoff:tr('单级可实现较大减速比，柔轮反复弯曲，选型时还要核对疲劳寿命。','A single stage can give a large reduction. Repeated flexing makes fatigue life a design consideration.'),
      parts:[
        {
          name:tr('柔轮','Flexspline'),
          process:tr('车削薄壁杯体，用胀套从内部均匀支撑，再滚切杯口外齿。','Turn the thin cup, support it evenly on an expanding mandrel and hob the outer teeth at the rim.'),
          precision:tr('控制杯壁周向厚度差、杯口圆度和相邻齿距偏差。','Control wall thickness variation, rim roundness and tooth spacing.'),
          risk:tr('夹紧力不均会压歪薄壁，松夹回弹后，齿形位置随之改变。','Uneven clamping distorts the thin cup. Springback shifts the teeth after release.'),
          check:tr('松夹后沿圆周多点测壁厚，复测杯口圆度与齿距。','Release the fixture, sample wall thickness around the cup and recheck rim roundness and pitch.')
        },
        {
          name:tr('波发生器凸轮','Wave generator cam'),
          process:tr('预铣椭圆外形，再精磨基准孔和凸轮外轮廓。','Premill the ellipse, then finish grind the reference bore and outer cam profile.'),
          precision:tr('核对椭圆轮廓误差及其中心相对安装孔的偏移。','Check the ellipse profile and its center offset relative to the mounting bore.'),
          risk:tr('磨削进给过大会引起局部磨削烧伤，并留下残余应力。','Excessive grinding infeed can cause local grinding burn and residual stress.'),
          check:tr('以安装孔为基准扫描完整轮廓，并对磨削面抽检烧伤。','Scan the full contour against the bore datum and sample ground surfaces for grinding burn.')
        }
      ],
      sources:[
        {title:tr('Harmonic Drive · 工作原理','Harmonic Drive · Operating principle'),url:'https://legacy.harmonicdrive.net/reference/operatingprinciples/'},
        {title:tr('EMAG · 柔轮滚齿','EMAG · Flexspline hobbing'),url:'https://www.emag.com/industries-solutions/workpieces/robotics/flexspline/'},
        {title:tr('EMAG · 凸轮磨削','EMAG · Cam grinding'),url:'https://www.emag.com/industries-solutions/workpieces/robotics/wave-generator/'}
      ]
    },
    {
      name:tr('单盘摆线针轮减速器','Single-disc cycloidal'),
      principle:tr('偏心轴带动摆线盘绕行。固定针齿迫使盘反向慢转，输出销传出自转。','The eccentric drives the disc in an orbit. Fixed ring pins force a slow reverse spin, which the output pins transmit.'),
      tradeoff:tr('多个针齿可同时承载，齿廓偏差和针齿位置误差会改变接触分布。','Several pins can carry load together. Disc profile and pin position errors alter the contact pattern.'),
      parts:[
        {
          name:tr('摆线盘','Cycloidal disc'),
          process:tr('按设计修形曲线成形磨削外齿，定期修整砂轮。','Form grind the lobes to the modified design profile and dress the wheel periodically.'),
          precision:tr('以轴承孔定位，控制实际齿廓相对设计曲线的法向偏差。','Reference the bearing bore and control normal deviations from the design profile.'),
          risk:tr('砂轮磨损让齿廓逐渐偏离目标，局部接触压力随之变化。','Grinding wheel wear can shift the profile over a batch and alter local contact pressure.'),
          check:tr('扫描各齿廓，与修形后的设计曲线逐点比较。','Scan the lobes and compare each point with the modified design curve.')
        },
        {
          name:tr('针齿壳','Ring pin housing'),
          process:tr('以壳体中心定位，绕轴分度加工针齿槽，装入配套针齿。','Index the pin seats about the housing axis, machine the seats and fit matching pins.'),
          precision:tr('核对针齿中心的分布圆半径和相邻针齿的角间距。','Check the pin circle radius and angular spacing between neighboring pins.'),
          risk:tr('针齿位置偏差会改变参与承载的针齿数量，增大传动误差。','Pin offsets can change how many pins carry load and increase transmission error.'),
          check:tr('拟合各针齿中心，带载比较输入角与输出角的对应关系。','Fit the pin centers and compare measured output angles with ideal values under load.')
        }
      ],
      sources:[
        {title:tr('Applied Sciences · 摆线齿廓修形','Applied Sciences · Profile correction'),url:'https://www.mdpi.com/2076-3417/13/4/2581'},
        {title:tr('Machines · 针齿偏差与载荷分布','Machines · Pin deviations and load distribution'),url:'https://www.mdpi.com/2075-1702/10/8/672'}
      ]
    },
    {
      name:tr('滚珠丝杠','Ball screw'),
      principle:tr('丝杠旋转，滚珠沿螺旋滚道循环。限制螺母转动后，螺母沿轴向移动。','Balls recirculate along helical raceways. With the nut restrained from turning, screw rotation drives axial travel.'),
      tradeoff:tr('相同转速下，导程越大，直线速度越高。同扭矩、同效率下，推力越小。','A larger lead increases travel speed at equal rpm and reduces thrust at equal torque and efficiency.'),
      parts:[
        {
          name:tr('丝杠轴','Screw shaft'),
          process:tr('以磨制丝杠为例，热处理后精磨螺旋滚道和支承轴颈。','For a ground screw, finish grind the helical raceways and support journals after heat treatment.'),
          precision:tr('分别考察全行程的累积偏差和单圈内的行程波动。','Check cumulative travel deviation and variation within each revolution.'),
          risk:tr('磨削与检测时温度不同，轴的热伸长会影响行程判定。','Temperature differences between grinding and inspection change shaft length and bias travel readings.'),
          check:tr('恒温后同步测量转角与轴向位移，绘制全行程误差曲线。','After thermal stabilization, record angle and displacement together to map travel error.')
        },
        {
          name:tr('滚珠螺母','Ball nut'),
          process:tr('精加工内滚道。采用加大滚珠预紧时，按滚道尺寸选配滚珠。','Finish the internal raceways. For oversized-ball preload, match ball size to the measured raceways.'),
          precision:tr('关注换向时的轴向间隙及全行程内的预紧转矩波动。','Check axial play at reversal and preload torque variation along the stroke.'),
          risk:tr('预紧不足会留下间隙，预紧过大则增加摩擦发热。','Too little preload can leave play. Too much increases frictional heating.'),
          check:tr('正反向匀速测空载转矩，再换向施加轴向力测位移。','Measure no-load torque in both directions at steady speed, then reverse the axial load and measure displacement.')
        }
      ],
      sources:[
        {title:tr('THK · 行程精度与预紧','THK · Lead accuracy and preload'),url:'https://www.thk.com/us/en/products/ball_screw/selection/0002/'},
        {title:tr('THK · 预紧方式示例','THK · Preload options'),url:'https://www.thk.com/us/en/products/ball_screw/iso_3408_compliant/ebb-v/40-63/'},
        {title:tr('THK · 定位精度与温升','THK · Positioning and heat'),url:'https://www.thk.com/eu/en/products/ball_screw/selection/0012/'}
      ]
    }
  ];
}
