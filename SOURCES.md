# Sources

## Robot geometry and kinematics
- Repository: https://github.com/unitreerobotics/unitree_ros
- Pinned commit: `deeb607f3a8945a394f53068c28b3a88dde7ff06`
- Files: `robots/g1_description/g1_29dof_mode_15.urdf`, plus the 34 STL meshes it references, and `motor_info.md`.
- Licence: BSD 3-Clause, Copyright (c) 2016-2022 HangZhou YuShu TECHNOLOGY CO.,LTD. ("Unitree Robotics"). The full licence text is shown in the viewer's About panel, as the licence requires for redistribution in binary form.
- Packed geometry in `model.json` extracted from the upstream [offline viewer](https://github.com/haseeb-engr/unitree-g1-anatomy-explorer/blob/ef18623c5552c47144b60e39b91b958a7421b390/docs/index.html).

## Internal electronics
The upstream project cites the following configuration details. These have not been independently checked against the PDFs and may vary by batch.
- RK3588S control board (PC1, 192.168.123.161)
- Jetson Orin NX (PC2, 192.168.123.164)
- MID-360 (192.168.123.20)
- L2 switch with 2× external RJ45
- Battery: 13S, 46.8 V nominal, 9 Ah (Basic teardown)
- I/O outputs: VBAT 58 V/5 A, 24 V/5 A, 12 V/5 A, 12 V/3 A
- XT30 2+2 connectors and 6 MOSFETs on the knee board
- CAN indicated for the motor bus but revision-specific
- Batch-dependent camera host
- Distal capacitor buffers

Their sources:
- China Post Securities teardown (2026-03-30): https://pdf.dfcfw.com/pdf/H3_AP202603311820899944_1.pdf
- QRE G1 overview and I/O: https://docs.quadruped.de/projects/g1/html/g1_overview.html

## Supporting references (descriptions only, no images embedded)
- Weston Robot G1 developer guide: https://docs.westonrobot.com/tutorial/unitree/g1_dev_guide/
- Knee actuator teardown: https://www.china-amass.net/news/deep-dismantling-of-unitree-g1-knee-joint-actuator-full-analysis-of-120-n%C2%B7m-torque-twostage-planetary-reduction-and-dual-encoders/
- Munro Live teardown summary: https://mechafeed.com/blog/unitree-g1-actuator-teardown/

## Motion Lab
The squat interpolates between two upstream poses with a cosine envelope over four seconds. Walking uses the upstream sinusoidal cycle at 0.85 Hz. Joint limits are applied before plotting. Center of mass is the mass-weighted mean of the URDF link centers in world coordinates. Floor height is approximated using the lower corners of the foot mesh bounds. No contact, balance, or torque solver is involved.

## Systems
The drive geometry is original teaching geometry. Gear tooth flanks are sampled involutes with simplified roots. The single fixed-ring stage has a 12-tooth sun, three 12-tooth planets and a 36-tooth internal gear. The kinematic constraint is (sun speed − carrier speed) × 12 + (ring speed − carrier speed) × 36 = 0. With the ring fixed the carrier rotates at one quarter of sun speed. A planet spins at minus half the sun speed in the fixed frame. The exploded state retains this angular relationship even when components are separate. No mesh contact, friction, load capacity, or exact G1 dimensions are inferred.

The five routes use a standing snapshot in Systems and the corresponding live object transforms in Motion. Board locations are illustrative. Intermediate markers represent functional waypoints. The sole marker averages the four reference corners of the left foot mesh bounds. It is not a center-of-pressure estimate.

Motion overlays map one cycle to equal teaching intervals, one per station. The phase determines the projected marker and chapter, independently of playback speed. Clearance is the lowest world-space height of four left sole bounding-box corners after grounding both feet. Above a numerical tolerance of one micrometre, the load path is hidden. A ground-level corner alone does not establish contact force.

The closed-loop illustration uses one physical knee anchor for three stages. Offset paths separate messages for readability. The sampling order and torque-command example are conceptual. The tour clock has no relation to actuator latency. The exercise computes signed angle error as target minus sample. Its fixed 40° target and 0–80° slider are teaching choices, independent of G1 measurements, controller settings and joint limits.

## Visual interpretation
Surface finishes, studio lighting, winding layout, PCB details and fasteners illustrate functional groups. The studio floor markings are decorative. Planet spin is measured relative to the housing from the initial pose, excluding the tooth alignment offset.

## Synchronized transmission examples

The viewer uses four independent, ideal input–output laws. Input θ is measured in degrees. All examples use chosen parameters for visibility. The tooth outlines, rolling elements and return paths are illustrative. The diagrams do not model stress, clearance, losses, fatigue or manufacturing tolerances.

- [Planetary gear train](https://www.tec-science.com/mechanical-power-transmission/planetary-gear/epicyclic-planetary-gear/). With the ring fixed, the carrier angle is θ × 12 / (12 + 36).
- [Harmonic Drive operating principle](https://www.harmonicdrive.net/_hd/content/documents/FB_Component.pdf#page=3). With the circular spline fixed, the flexspline angle is −θ × (42 − 40) / 40.
- [Cycloidal reduction and output pins](https://www.tec-science.com/mechanical-power-transmission/planetary-gear/how-does-a-cycloidal-gear-drive-work/). One disc with ten lobes inside eleven fixed pins gives −θ / 10 at the output.
- [THK ball screw lead and accuracy](https://tech.thk.com/en/products/pdf/en_b15_069.pdf#page=2). With the nut restrained against rotation, the example gives 5 mm × θ / 360° of travel. Positive travel points right.

The bilingual component records in [manufacturing.js](src/manufacturing.js) link to the manufacturer material and engineering papers for each family. Inspection examples illustrate how to investigate the stated risk. They are not factory acceptance plans or evidence of a particular supplier, yield, cost or machining route on the G1.

## Component lab · 通用部件原理

- [Kollmorgen · Frameless motors](https://www.kollmorgen.com/en-us/products/motors/technologies-explained/what-is-a-frameless-motor) — stator and rotor integration. The shaft illustrates integration.
- [Harmonic Drive · FB component set](https://www.harmonicdrive.net/_hd/content/documents/FB_Component.pdf#page=3) — wave generator, flexspline and circular spline. The example uses 40 and 42 teeth, giving (40 − 42) / 40 = −1/20.
- [Ewellix · Roller screws](https://medialibrary.ewellix.com/asset/16174#page=86) — roller screw architecture. The cutaway, 5 mm lead and roller motion are illustrative.
- [Dynapar · Quadrature encoders](https://www.dynapar.com/knowledge/encoder-basics/encoder-output/quadrature-encoders/) — A/B phase and direction. The example counts four edges per cycle across 24 slots.
- [ATI · Force and torque sensing](https://www.ati-ia.com/products/ft/ft_productDesc.aspx) — six load components. The illustrated deformation uses normalized sinusoidal inputs with no calibrated stiffness.

All five geometries are procedural teaching examples. These references explain mechanisms and do not identify G1 suppliers or installed parts.

## Visualization references

- [McKinsey’s year in charts](https://www.mckinsey.com/featured-insights/year-in-review/year-in-charts) informed the use of finding-led chart headings and direct comparisons.
- [Getting visual performance management right](https://www.mckinsey.com/capabilities/operations/our-insights/operations-blog/getting-visual-performance-management-right-measure-twice-cut-once) informed the progression from an overview to part-level measurements and sources.

Both references concern presentation only. The joint counts come from the model above. Motion ranges use 101 samples including both endpoints of one preset cycle.

## Actuator supply research

- [Humanoid Supply Atlas](https://github.com/hansstam86/humanoid-supply-atlas) informed subsystem navigation. [Humanoid robot supply chain](https://github.com/Shnywang/humanoid-robot-supply-chain) informed the separation of process links and verification questions. No supplier tables, rankings or source code were imported.
- [RO80-IDSPG-16](https://github.com/Yihang-Lv/RO80-IDSPG-16) offers an independent two-stage planetary BOM. [HD20](https://github.com/robrotics/hd20) documents a printed harmonic actuator and distinguishes tested revisions. These are external comparison projects.
- Each stage in src/supply-gear.js, src/supply-motor.js, src/supply-linear.js and src/supply-control.js points to a source in its own record. A manufacturer example covers a specific operation or capability. The eleven routes combine examples from different contexts. Risks and questions guide further verification. The records establish no G1 procurement relationship.

The [G1 specifications](https://www.unitree.com/g1/) list dual encoders and crossed roller output bearings. The encoder locations and process diagrams illustrate general principles.

## Supplier screening

The 26 product records link to manufacturer pages and catalogs in [market-gear.js](src/market-gear.js), [market-motor.js](src/market-motor.js), [market-linear.js](src/market-linear.js) and [market-control.js](src/market-control.js). Each entry pairs a published specification with a comparison limit. THK appears in two categories. Company location describes the candidate and does not certify origin, local content, availability or supply to Unitree.

- [EMAG flexspline machining](https://www.emag.com/industries-solutions/workpieces/robotics/flexspline/) illustrates workholding sensitivity. [Renishaw on rotary accuracy](https://www.renishaw.com/resourcecentre/download/white-paper-the-accuracy-of-angle-encoders--113122?userLanguage=en) explains installation error. [IEA on rare earth elements](https://www.iea.org/reports/rare-earth-elements/executive-summary) provides context for magnet sourcing questions.
- Substitution checks, default weights and cost assumptions are project review aids. Price, usable yield, qualification, lead time and ratings come from reviewer inputs. No production approval is implied.

## Actuator screening model

- [Oriental Motor on RMS torque](https://blog.orientalmotor.com/motor-sizing-basics-part-3-acceleration-torque-and-rms-torque) describes a time-weighted cycle. The example simplifies that cycle to one positive loaded point and zero torque otherwise, giving motor RMS torque equal to loaded motor torque times the square root of duty.
- [THK on ball screw drive torque](https://www.thk.com/eu/en/products/ball_screw/selection/0013/) informs the direct screw conversion. The model uses thrust T/r, travel speed ωr and equivalent reduction 2πr/lead. A fixed effective moment arm is a local approximation. Both screw examples use an entered efficiency. Preload, friction variation, buckling and critical speed require separate checks.
- [maxon on drive efficiency](https://www.maxongroup.com/en-au/knowledge-and-support/blog/on-the-efficiency-of-drive-components-26298) provides context for mechanical losses. For positive power transfer with constant efficiency η and ratio i, shaft torque is T/(iη), shaft speed is ωi and shaft power is Tω/η. Average transmission loss excludes motor and electronics.
- The app checks independent limits. A simultaneous torque-speed operating point, cooling, dynamic loads and peak time still require manufacturer curves and validation. The 16-joint practice mix, per-robot costs and motor limits are fictional. They are independent of the illustrated G1 and of listed vendors.

## Actuator duty and multi-objective study

The four task traces, battery, base loads, masses, losses and prices in the practice project are synthetic. User logs remain local and travel in project backups. No robot telemetry is distributed in the application.

- [maxon motor constants](https://support.maxongroup.com/hc/en-us/articles/360005873794-Motor-constants) informs the torque/current convention. Copper loss uses an editable factor times squared RMS motor torque. The factor and drive efficiencies are scenario assumptions.
- The model integrates positive and negative joint work separately by interval duration. Equal forward and reverse efficiency, dissipative braking, a fixed lever arm and all-heat auxiliary loads are explicit simplifications.
- Each family uses one drive type. Fixed joint count and usable energy define the comparison set. Among feasible configurations, componentwise minimization covers cost, mass, average input power, heat and maximum performance-limit utilization. Runtime is a constraint and an inverse transformation of average power. The scatter plot projects this finite set.
