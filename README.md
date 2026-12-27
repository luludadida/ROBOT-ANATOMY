<div align="center">

# ROBOT-ANATOMY（机器人解剖图鉴）

**Open a robot. Follow a movement. Ask a better engineering question.**

A bilingual 3D workbench for robotics product managers, engineers and students.

[**Live demo ↗**](https://luludadida.github.io/ROBOT-ANATOMY/) · [**Download the workbench ↓**](https://github.com/luludadida/ROBOT-ANATOMY/archive/refs/heads/main.zip) · [**简体中文**](README.zh-CN.md) · [Field guide](GUIDE.md#english) · [Sources](SOURCES.md)

</div>

![Unitree G1 in a deep squat, with the left knee selected and three joint angles compared](docs/rise-en.png)

## The robot can squat. Can it stand back up with a payload?

A 3D model can show you how far the knee bends. A product review needs to go further. How fast must the robot rise? Where is the load? What happens on the tenth repetition?

**ROBOT ANATOMY** puts the model, the measurements you still need and the review notes in one place. Explore the **29-DOF Unitree G1**, inspect working cutaways and export a Markdown checklist for the next conversation with your hardware and controls teams.

> **Run it offline** — [Download the ZIP](https://github.com/luludadida/ROBOT-ANATOMY/archive/refs/heads/main.zip), extract it and open **`docs/index.html`** in a modern browser with WebGL and DecompressionStream. Choose **EN** in the top bar. The viewer, models and lessons live in that single HTML file. No server, account or installation required.

## Your first investigation

Choose **Can the knee handle a low rise?** in the overview. On a phone, tap **Guide** first.

1. **Compare two starting poses.** At the two-second mark, the left knee bends 65.9° in the half squat and 114.6° in the full squat. Select the hip, knee or ankle to locate it on the model.
2. **Follow the load.** Trace the illustrated path from the sole to the pelvis. Open the knee drive and turn the input shaft. Watch what moves and what stays fixed.
3. **Challenge the conclusion.** The **48.7°** gap is a result of the preset motion. The **4:1** reduction is a teaching example. Neither tells you how much continuous torque a physical G1 can deliver.
4. **Leave with a review brief.** Set a target payload, rise time and success criteria. Record the missing evidence, assign follow-ups in your notes and export the brief as Markdown.

<details>
<summary><strong>What would you take into the engineering review?</strong></summary>

| Question | Evidence in the lab | What to request next |
| --- | --- | --- |
| Can the model reach the starting pose? | Left knee limits of −5° to 165° in the Mode 15 URDF | Loaded travel on the target hardware revision |
| Can it meet the rise time? | A preset kinematic trajectory | Synchronized angle, speed and torque traces under the intended load |
| Can it repeat the task? | Continuous torque remains unknown | Temperature and derating data over repeated cycles |

Your targets document requirements. They do not change the simulation. Drafts stay in the current browser when local storage is available.

</details>

## Look inside while it moves

| **Where does torque come from?** | **Why does the output turn backwards?** |
| :--- | :--- |
| [![Longitudinal section through the teaching motor](docs/cut-en.png)](docs/cut-en.png) | [![Exploded strain wave reducer showing the generator, flexspline and circular spline](docs/reducer-en.png)](docs/reducer-en.png) |
| Slide a section plane through a **frameless motor**. Follow the magnets as the copper windings stay still. | Turn the wave generator once. The **40-tooth flexspline** moves back two teeth against the fixed 42-tooth spline. |

The **Component lab** also includes a planetary roller screw, a quadrature encoder and a six-axis force/torque sensor. Rotate, isolate, explode or section each assembly. All five are illustrative mechanisms. Their dimensions, ratios and internal layouts do not establish the G1’s installed hardware.

## Three 5:1 gearboxes. Which torque figures can you compare?

Open **Supply chain → Parts → Planetary**. Start with an assembly question. If every gear passes inspection, will the planets share the load evenly?

| Parts | Suppliers |
| --- | --- |
| [![Planetary stage and load sharing](docs/chain-en.png)](docs/chain-en.png) | [![Three gearboxes with different torque ratings](docs/suppliers-en.png)](docs/suppliers-en.png) |
| Trace a load-sharing concern to the measurements you need from the supplier. | Distinguish continuous and short-duty ratings. Check reversal frequency, cooling and mounting conditions. |

Use **Review** to record evidence, assign an owner and a due date, then export the meeting notes as Markdown. Public product records do not establish a supply relationship with Unitree.

## Explore by question

| I want to understand… | Open |
| --- | --- |
| Which joints move together during walking | **Motion** · scrub the cycle, compare pitch traces and follow the modeled center of mass |
| How power, feedback and commands reach the knee | **Systems → System paths** · follow five routes across 19 stops |
| What one input revolution produces | **Processes** · compare planetary, strain wave, cycloidal and ball screw examples side by side |
| How a part is made and inspected | **Supply chain → Parts → Review** · Explore eleven actuator parts, trace 44 inputs to sources, and export supplier questions as Markdown |
| Which candidates pass the sourcing review? | **Suppliers → Tools → Cost & risk → Scorecard** · Compare 26 product records, lot costs, delivery and qualification evidence |
| What changes when production volume doubles? | **Tools → Assembly → Risk map → Projects** · Compare bills of materials, trace qualification gaps and save local versions. Import the [fictional example](docs/actuator-example.json) in Projects. |
| Which designs survive a hard budget? | **Tools → Load profile → Budgets → Pareto** · Import signed joint logs, check five limits and compare feasible builds. [Practice project](docs/tradeoff-example.json) · [Plot](docs/frontier.png) |
| Which drive fits the duty and budget? | **Tools → Sizing → Routes → Robot cost** · Compare four drives, inspect failed limits, and recalculate the robot budget. [Practice project](docs/selection-example.json) |

The viewer uses prescribed motion and approximate foot grounding. It does not solve contact forces, validate balance or certify payload capacity. [See the model revision, evidence and assumptions.](SOURCES.md)

## Build and contribute

The checked-in viewer runs as downloaded. To change it, edit `src/` and rebuild with Python 3.9+.

```sh
git clone https://github.com/luludadida/ROBOT-ANATOMY.git
cd ROBOT-ANATOMY
python3 build.py
python3 build.py --check
```

[Browser tests](GUIDE.md#build-and-test) · [Product research plan](PRODUCT.md) · [Open an issue](https://github.com/luludadida/ROBOT-ANATOMY/issues/new)

Especially welcome are reproducible hardware measurements, bilingual corrections and new questions from real design reviews. For a hardware claim, include the robot revision, test conditions and a source others can inspect.

## Contributors

- [luludadida](https://github.com/luludadida) founded and maintains ROBOT ANATOMY, sets the product direction and reviews the learning experience.
- [Codex](https://github.com/codex), OpenAI’s AI coding agent, helped implement the interactive 3D lessons, refine the interface and test both language versions.

## Credits and licenses

Adapted from [Muhammad Haseeb’s Unitree G1 Anatomy Explorer](https://github.com/haseeb-engr/unitree-g1-anatomy-explorer/tree/ef18623c5552c47144b60e39b91b958a7421b390). This independent edition adds bilingual lessons, motion studies, procedural mechanisms and a product review workflow.

Application code [MIT](LICENSE) · G1 meshes and URDF © Unitree Robotics, BSD-3-Clause · Three.js r147, MIT. [Third-party notices](THIRD_PARTY_NOTICES.md). No affiliation with or endorsement by Unitree Robotics or the upstream authors is implied.
