<div align="center">

# ROBOT-ANATOMY（机器人解剖图鉴）

A 3D workbench for robotics product managers. Follow a knee bend on the Unitree G1 to explore joint anatomy, transmission design and actuator selection.

[**Live demo ↗**](https://luludadida.github.io/ROBOT-ANATOMY/) · [Download ZIP ↓](https://github.com/luludadida/ROBOT-ANATOMY/archive/refs/heads/main.zip) · [**简体中文**](README.zh-CN.md) · [Field guide](GUIDE.md#english) · [Sources](SOURCES.md)

</div>

![Unitree G1 with the parts catalog, camera and joint labels, and a breakdown of degrees of freedom](docs/home-en.png)

[![Five systems, 29 degrees of freedom, six component models, 11 actuator component categories and 26 product records](docs/coverage-en.svg)](docs/coverage-en.svg)

## 01　The five systems of a humanoid robot

In **Anatomy**, choose **Disassembly** from the full robot’s exterior view. The camera moves from the head and waist to the shoulders and hips, elbows and knees, then wrists and ankles. Scrub the timeline or rotate the model to pause. Use the inward arrows to reassemble it, or press Esc to restore the previous view.

![The whole-body tour pauses at the elbows and knees, showing where the thigh and lower leg connect](docs/robot-film-en.png)

A knee bend takes more than the actuator connecting the thigh and lower leg. The battery supplies power, the computer issues commands and the sensors track motion. The parts catalog groups these components by system.

| System | Representative components | Role |
| --- | --- | --- |
| Perception | Depth camera, 3D lidar, inertial measurement units (IMUs) | Measure distances and body motion. |
| Actuation | Shoulder, elbow, wrist, waist, hip, knee and ankle actuators | Apply torque to move the torso and limbs. |
| Compute & I/O | Motion computer, Ethernet switch, I/O ports | Process sensor data and issue commands. |
| Power | Battery pack, battery management system, distribution board | Store and distribute energy and monitor the battery. |
| Structure | Torso, pelvis, thighs, lower legs and feet | Connect joints and carry loads. |

**One joint region can have several degrees of freedom.** Each knee in this model bends about one axis, while each hip rotates about three. Of the G1 model’s 29 degrees of freedom, 14 are in the arms, 12 in the legs and three in the waist.

## 02　Power and control during knee flexion

Open **Systems → System paths** and follow the left leg. Trace power to the drive board, then follow the command and feedback paths to see how the controller adjusts knee motion.

[![Power distribution, sensor data, commands, joint feedback and body motion](docs/systems-en.svg)](docs/systems-en.svg)

In the control exercise, the target knee angle is 40°. An encoder reading of 35° gives a 5° error. Switch to the load path to trace the mechanical connection from the sole through the ankle, knee and hip to the pelvis.

The arrows show functional relationships. Actual wiring, communication latency and contact forces require separate verification.

## 03　Inside a rotary joint actuator

Choose **Systems → Knee drive → Disassembly**. Seven groups separate along the drive axis, starting at the output carrier and ending at the drive board. Pause at the sun gear to see how it sits between the motor shaft and the three planet gears.

![The sun gear lifted out of the teaching assembly between the motor and the planet gears](docs/drive-film-en.png)

Use the inward arrows to reassemble the drive, then choose **Gears only**. Set the input to 360° and watch the carrier turn 90°. The **4:1** ratio is an example. The tour illustrates how parts fit together. Consult the hardware manual for service instructions.

[![Illustrative rotary joint actuator with motor, reduction stage, output support and encoder feedback](docs/actuator-en.svg)](docs/actuator-en.svg)

**The drive board regulates motor current. The motor produces torque, and the gearbox changes output speed and torque.** In this design, a bearing supports the output and an encoder reports rotor position to the controller. This teaching model illustrates a common design. The G1’s internal configuration may differ.

<details>
<summary><strong>Component examples · Frameless torque motor and strain wave reducer</strong></summary>

| Frameless torque motor | Strain wave reducer |
| --- | --- |
| [![Longitudinal section of a frameless torque motor](docs/cut-en.png)](docs/cut-en.png) | [![Exploded strain wave reducer](docs/reducer-en.png)](docs/reducer-en.png) |
| The windings stay fixed while the magnets rotate with the rotor. | With the circular spline fixed, the flexspline turns more slowly in the opposite direction to the wave generator. |

**Systems → Parts** also covers a planetary roller screw, a quadrature encoder, a six-axis force/torque sensor and a deep groove ball bearing. All six models support rotation, exploded views, part isolation and cross sections.

</details>

## 04　What squat depth tells us about knee travel

In **Motion**, select the squat and pause at two seconds. Switch between 50% and 100% depth, or open **Can the knee handle a low rise?** from the overview to compare both postures. At this point, the left knee flexes 65.9° in the half squat and 114.6° in the full squat. The **48.7°** difference exceeds the changes at the left hip and ankle in these preset motions.

![Unitree G1 in a full squat with a comparison of left hip, knee and ankle angles](docs/rise-en.png)

For a robot lifting a box repeatedly, the angle comparison helps assess joint travel. To evaluate rise time and endurance, specify the box weight and position, then measure joint torque, speed and temperature over repeated lifts.

<details>
<summary><strong>Engineering review example · Rising with a payload</strong></summary>

| Review item | What the model shows | What to measure on the target hardware |
| --- | --- | --- |
| Starting posture | The 114.6° knee angle falls within the Mode 15 model’s −5° to 165° range. | Available joint travel under the specified load |
| Rise time | The preset trajectory gives joint angles over time. | Synchronized angle, speed and torque traces at the specified box weight and position |
| Repeated lifts | A single cycle cannot establish thermal performance. | Temperature rise, derating and time per lift at the target duty cycle |

Use **Review** to record the payload, rise time and acceptance criteria, then export the brief as Markdown. These inputs document requirements and leave the preset motion unchanged. The viewer approximates foot placement. It does not solve contact forces or verify balance or payload capacity.

</details>

## 05　Manufacturing and supplier selection

In **Processes**, turn the input shaft once and compare the outputs of planetary, strain wave, cycloidal and ball screw mechanisms. Select a part to see how it is machined and inspected. **Supply chain** covers 11 actuator component categories and 44 upstream inputs across materials, equipment, tooling and inspection.

Individual planet gears can pass inspection yet share the load unevenly after assembly. Compare tooth thickness, runout and pin-hole positions with load-sharing tests for the same assembly.

| Manufacturing and assembly risk | Supplier specifications and operating conditions |
| --- | --- |
| [![Planetary stage and load-sharing risks](docs/chain-en.png)](docs/chain-en.png) | [![Torque ratings and operating conditions for three gearboxes](docs/suppliers-en.png)](docs/suppliers-en.png) |

All three gearboxes have a 5:1 ratio, but suppliers quote nominal or continuous torque. Match output speed, reversal frequency, rest intervals and cooling conditions before comparing ratings. In **Review**, assign owners and deadlines to open questions.

## Sources and limitations

- **Robot anatomy.** Geometry, joint relationships and limits follow Unitree’s public G1 Mode 15 model. Some electronics details come from third-party teardowns and upstream notes, remain unverified and may vary by production batch.
- **Teaching models.** Cutaways and ratios illustrate mechanisms. Preset trajectories show posture changes and cannot establish balance or payload capacity.
- **Supplier data.** The 26 public product records support initial screening. They do not establish supply relationships with Unitree.

[Model revision, assumptions and sources](SOURCES.md) · [Field guide](GUIDE.md#english)

<details>
<summary><strong>Advanced tools and sample projects</strong></summary>

Import the files under **Supply chain → Tools → Projects**. Prices and operating conditions are illustrative.

- [Actuator selection](docs/selection-example.json) — Screen transmissions against the duty cycle and estimate robot procurement cost.
- [Sourcing and substitution](docs/actuator-example.json) — Assess the effects of order size, delivery times and supplier qualification.
- [Robot budgets](docs/tradeoff-example.json) — Check five constraints, inspect reasons for exclusion and compare feasible designs on the [Pareto frontier](docs/frontier.png).

</details>

## Offline use and development

[Download the ZIP](https://github.com/luludadida/ROBOT-ANATOMY/archive/refs/heads/main.zip), extract it and open `docs/index.html` in a browser with WebGL and DecompressionStream. Select **EN** in the top bar. The file contains the viewer, models and lessons. No installation or server is required. Drafts stay in the current browser when local storage is available. External references require an internet connection.

To modify the workbench, edit `src/` and rebuild with Python 3.9+.

```sh
git clone https://github.com/luludadida/ROBOT-ANATOMY.git
cd ROBOT-ANATOMY
python3 build.py
python3 build.py --check
```

Contributions can include hardware measurements, corrections and design review cases. Please include the hardware revision, test conditions and a verifiable source with measurements.

[Browser tests](GUIDE.md#build-and-test) · [Product research plan](PRODUCT.md) · [Open an issue](https://github.com/luludadida/ROBOT-ANATOMY/issues/new)

## Contributors

- [luludadida](https://github.com/luludadida) founded and maintains the project, sets product direction and reviews content and interaction design.
- [Codex](https://github.com/codex), OpenAI’s coding agent, assisted with the interactive 3D lessons, interface design and functional testing.

## Credits and licenses

Adapted from [Muhammad Haseeb’s Unitree G1 Anatomy Explorer](https://github.com/haseeb-engr/unitree-g1-anatomy-explorer/tree/ef18623c5552c47144b60e39b91b958a7421b390). This project is independently maintained and has no official affiliation with Unitree Robotics or the upstream authors.

Application code [MIT](LICENSE) · G1 meshes and URDF © Unitree Robotics, BSD-3-Clause · Three.js r147, MIT. See [third-party notices](THIRD_PARTY_NOTICES.md).
