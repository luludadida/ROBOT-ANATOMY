<div align="center">

# ROBOT-ANATOMY（机器人解剖图鉴）

A 3D workbench for robotics product managers to explore how the Unitree G1 is built, analyze joint motion and evaluate actuator options.

[**Live demo ↗**](https://luludadida.github.io/ROBOT-ANATOMY/) · [Download ZIP ↓](https://github.com/luludadida/ROBOT-ANATOMY/archive/refs/heads/main.zip) · [**简体中文**](README.zh-CN.md) · [Field guide](GUIDE.md#english) · [Sources](SOURCES.md)

</div>

## Five systems make up the humanoid body

In **Anatomy**, select a part on the 3D model or find it in the catalog to see where it sits, what it does and how it connects to neighboring parts. The catalog groups the Unitree G1’s components into five systems.

![Unitree G1 with the parts catalog, camera and joint labels, and a breakdown of degrees of freedom](docs/home-en.png)

| System | Representative components | Role in the robot |
| --- | --- | --- |
| Perception | Depth camera, 3D lidar, torso and pelvis inertial measurement units (IMUs) | Measure distances to surrounding objects and sense body acceleration and angular velocity. |
| Actuation | Shoulder, elbow, wrist, waist, hip, knee and ankle actuators | Move the limbs and torso to raise an arm, turn or bend a knee. |
| Compute & I/O | Motion control computer, internal Ethernet switch and I/O ports | Process sensor readings, compute joint commands and transmit them to the drives. |
| Power | Battery pack, battery management system (BMS) and power distribution board | Store and distribute energy and monitor battery condition. |
| Structure | Torso, pelvis, thighs, lower legs and feet | Connect the joints, support the body and transfer loads. |

**Follow the left leg.** Select **Left Thigh**, **Left Knee** and **Left Calf** in the catalog to see how the knee actuator connects the two load-bearing segments. In **Systems → System paths**, trace power and commands to the knee and see how joint feedback returns to the controller.

The G1 model has **29 degrees of freedom** across the arms (14), legs (12) and waist (3). These count independent axes of motion. A single joint region can have several axes, as each hip does with its three axes of rotation.

## Inside the joint actuator

The exploded knee model shows the drive board, stator windings, permanent magnet rotor and planetary gears. In this example, the motor turns the sun gear four times for every turn of the carrier. Assessing continuous joint torque also requires the motor’s sustained output at the corresponding speed, transmission efficiency and cooling conditions.

| Frameless torque motor | Strain wave reducer |
| :--- | :--- |
| [![Longitudinal section of a frameless torque motor](docs/cut-en.png)](docs/cut-en.png) | [![Exploded strain wave reducer](docs/reducer-en.png)](docs/reducer-en.png) |
| Moving the section plane reveals the stationary copper windings and the magnets that rotate with the rotor. | With the 42-tooth circular spline fixed, one revolution of the wave generator turns the 40-tooth flexspline back two tooth pitches. |

The **Component lab** also includes a planetary roller screw, a quadrature encoder and a six-axis force/torque sensor. All five models support rotation, exploded views, part isolation and cross sections. These examples illustrate general principles. The G1’s installed components and gear ratios cannot be inferred from them.

## Product review example — rising with a payload

![Unitree G1 in a full squat with a comparison of left hip, knee and ankle angles](docs/rise-en.png)

Consider a warehouse robot that must stand up holding a box and repeat the lift throughout a shift. An unloaded squat shows the starting posture. To assess the task, the product team also needs to specify the weight and position of the box, the time allowed for each lift and the work cycle.

In the overview, select **Can the knee handle a low rise?** and pause at two seconds. On a phone, open **Guide** first.

In the preset motion, the left knee flexes 65.9° in a half squat and 114.6° in a full squat. **The 48.7° difference is the largest of the three left-leg joints shown.** That makes knee travel a useful first check. Whether the actuator can complete the lift on time under load remains an open question.

| Review item | What the model shows | What to measure on the target hardware |
| --- | --- | --- |
| Starting posture | The 114.6° knee angle falls within the Mode 15 model’s −5° to 165° range. | Available joint travel under the specified load |
| Rise time | The preset trajectory gives joint angles over time. | Synchronized angle, speed and torque traces at the specified box weight and position |
| Repeated lifts | A single cycle cannot establish thermal performance. | Temperature rise, derating and time per lift at the target duty cycle |

Use **Review** to record the payload, rise time and acceptance criteria, then export the brief as Markdown. These inputs document requirements and leave the preset motion unchanged. The viewer approximates foot placement. It does not solve contact forces or verify balance or payload capacity.

## Three planetary gearboxes share a 5:1 ratio but use different torque ratings

Open **Supply chain → Suppliers → Transmission → Planetary**. The 60ZDWF lists 16 N·m rated torque, the PLE060 lists 24 N·m continuous torque and the AB060 lists 60 N·m nominal torque. **Ranking those figures alone cannot establish which gearbox is best suited to repeated lifts.**

Ask each supplier for sustained output at the same speed, reversal frequency, rest intervals and cooling conditions. During sample testing, check whether assembly tolerances cause one planet gear to carry a disproportionate share of the load.

| Assembly quality | Supplier specifications |
| --- | --- |
| [![Planetary stage and load-sharing risks](docs/chain-en.png)](docs/chain-en.png) | [![Torque ratings and operating conditions for three gearboxes](docs/suppliers-en.png)](docs/suppliers-en.png) |
| Compare tooth thickness, runout and pin-hole positions with load-sharing test results for the same assembly. | Follow each model’s source link to check the conditions behind rated, continuous and short-duty figures. |

The supply chain section covers **11 actuator component categories, 44 upstream inputs and 26 public product records**. The listings do not establish a supply relationship with Unitree. Use **Review** to assign owners and deadlines to open questions, then export the meeting notes as Markdown.

## Workbench overview

| Module | Scope |
| --- | --- |
| Anatomy | Locate joints, sensors and structural parts on the 29-DOF G1 model. |
| Systems | Trace power, commands, feedback and loads through the left leg and inspect the knee control loop. |
| Motion | Compare joint angles and the modeled center of mass during squats and walking. |
| Processes | Compare the output, manufacturing steps and inspection methods for planetary, strain wave, cycloidal and ball screw mechanisms. |
| Supply chain | Trace production steps, compare candidate models and document supplier reviews. |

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
