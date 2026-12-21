---
title: Eval Noir
date: 2026-12-05
summary: >-
  An interactive 3D noir city that teaches engineers how to test AI agents. Each
  district covers one part of the job, from writing pass/fail checks to
  calibrating a judge, and it all runs in the browser on simulated agent runs.
status: in-progress
role: Solo developer
team: Solo
when: Dec 2026 – present
tools:
  - React
  - TypeScript
  - Three.js
  - GLSL shaders
  - Web Workers
  - Vite
codeUrl: https://github.com/rDehipitiarachchi101/eval-noir
stats:
  - value: '5'
    label: districts, in learning order
  - value: '3'
    label: simulated agent workflows
  - value: '5'
    label: failures to inject and catch
  - value: '13'
    label: decision cards
panelColor: '#4a2320'
screenshots:
  - src: /screenshots/eval-noir/overview-dec-5.webp
    width: 1500
    height: 1000
    alt: The first version of Eval Noir, a dark Art Deco city under a red sky, with labels on four landmark towers and a blimp shining a searchlight
    caption: 'Dec 5, 2026: the first version, with four districts.'
  - src: /screenshots/eval-noir/overview-dec-10.webp
    width: 1500
    height: 1000
    alt: The same view of the city five days later, now in the rain, with street lamps glowing between the towers and five labeled landmarks
    caption: 'Dec 10, 2026: a fifth district, plus traffic, street lamps, neon signs and rain.'
  - src: /screenshots/eval-noir/overview.webp
    width: 1500
    height: 1000
    alt: The same view of the current city, with rain, mist between the towers, marked roads, a neon hotel sign and five labeled landmarks
    caption: 'Dec 11, 2026: the current city, with marked roads, ground mist and street detail. The pedestrians are too small to see from up here.'
  - src: /screenshots/eval-noir/eval-lab.webp
    card: true
    width: 1500
    height: 1000
    alt: The Eval Lab results panel beside the 3D city, with four closed checks and two open checks marked pass and the grounding check marked caught
    caption: 'The Eval Lab after injecting a made-up command flag into a simulated agent run. All four closed checks pass, and only the simulated grounding judge catches it.'
  - src: /screenshots/eval-noir/workshop.webp
    width: 1500
    height: 1000
    alt: The Workshop panel beside the 3D city, with a JavaScript grader in a code editor above its results, 7 of 7 caught with no false alarms
    caption: "Workshop step 3: a grader's code and its results on 12 labeled traces. This is the app's built-in reference solution."
  - src: /screenshots/eval-noir/foundry.webp
    width: 1500
    height: 1000
    alt: The Ratchet Foundry panel beside the 3D city, with a bar chart of escaped incidents that peaks at 27 in week 2 and stays between 6 and 9 from week 3 on
    caption: 'The Ratchet Foundry after nine simulated weeks, with each failure guarded against as it was found.'
story:
  - title: A city that teaches testing
    text: >-
      An AI agent can sound right and still be wrong, so teams test agents with evals. Each
      landmark in this rainy Art Deco city holds a lesson. Click one, and the camera flies
      to it.
    points:
      - title: Closed evals
        text: Checks written in code. The same input always gets the same verdict, so they can run on every commit.
      - title: Open evals
        text: A judge, often another AI model, scores work that has no single right answer.
    shots: [/screenshots/eval-noir/overview.webp]
  - title: 'The Workshop: build a full set of evals'
    text: >-
      The most hands-on district. Shown here is the app's built-in reference solution for
      step 3, a grader tested on 12 labeled runs.
    points:
      - title: What you do
        text: Choose success criteria, pick test cases, write two graders in JavaScript, label 12 answers and tune a judge until it agrees with you.
      - title: What you get
        text: Results on 40 simulated agent runs, and the files you would commit, including a GitHub Actions workflow.
    shots: [/screenshots/eval-noir/workshop.webp]
  - title: 'The Eval Lab: break an agent on purpose'
    text: >-
      Pick one of three agents, break it in one of five ways, and see which checks notice.
      Here the agent made up a command flag. All four closed checks pass, and only the
      simulated grounding judge catches it.
    shots: [/screenshots/eval-noir/eval-lab.webp]
  - title: 'The Ratchet Foundry: keep what you learn'
    text: >-
      A 12-week simulation that turns newly found failures into cheap, lasting checks.
      This is week nine, with each failure guarded against as it was found.
    shots: [/screenshots/eval-noir/foundry.webp]
  - title: Five days apart
    text: >-
      The first version, on December 5, had four districts. By December 10 it had a fifth,
      plus roads, traffic, street lamps, neon signs and rain.
    shots: [/screenshots/eval-noir/overview-dec-5.webp, /screenshots/eval-noir/overview-dec-10.webp]
---

## What's real and what's simulated

**The agents and AI judges are simulated.** The app never calls a real model. Agent runs
are written into the code, and judge scores come from a formula with some noise added.

## What you can do in each district

| District               | What you do there                                                                    |
| ---------------------- | ------------------------------------------------------------------------------------ |
| I. The Observatory     | Compare closed and open evals, and explore nine kinds of grader.                     |
| II. The Workshop       | Build one full set of evals for an agent that writes SQL, in six steps.              |
| III. The Eval Lab      | Break one of three agents in one of five ways, and see which checks notice.          |
| IV. The Tribunal       | Judge 13 cases: closed eval, open eval, or both?                                     |
| V. The Ratchet Foundry | Run a 12-week simulation that turns newly found failures into cheap, lasting checks. |

## How it works

- **The city is generated in code.** Towers are stacks of boxes that narrow as they
  rise, with window, road and paving textures drawn on a canvas. Fixed random
  seeds make the city look the same on every load.
- **Custom shaders set the mood.** They draw the sky, the rain, the
  searchlight beams, the manhole steam and the film grain.
- **Closed checks really run.** Each simulated agent run is a list of steps and tool
  calls. Closed checks such as schema validation, forbidden commands and budget limits
  are ordinary functions that run on that data.
- **Lessons work without the 3D city.** If the browser can't use WebGL2, the app says so
  and the lessons still work.

## Progress log

Newest first.

### Dec 11, 2026: Reflections and glare switches

Two new display switches turn off the wet-street reflections and the glow around lights.
The app remembers both between visits.

### Dec 11, 2026: Pedestrians and street detail

People in coats and fedoras now walk the sidewalks, and their umbrellas close when the
rain is turned off. Also added ground mist, fire escapes, water towers, shop awnings and
steaming manholes.

### Dec 10, 2026: Streets, traffic and rain

The city gained roads with lane markings and crossings, sidewalks, and a plaza around
each landmark. Cars, police cruisers, street lamps, neon signs and rain fill the streets.

### Dec 5, 2026: The Workshop

Added a district where you build a full set of evals from start to finish, and put all
five districts in learning order.

### Dec 5, 2026: First version

The 3D city with four districts: the Observatory, the Eval Lab, the Tribunal and the
Ratchet Foundry.

## Design decisions

### Simulate the AI judge

- **Decision:** judge scores come from a formula with repeatable noise, not a model.
- **Why:** the app works offline and needs no API keys.
- **Trade-off:** the scores show how judges tend to behave. They don't measure a real
  model.

### Run visitors' code in a Web Worker

- **Decision:** graders written in the Workshop run in a temporary background worker that
  is stopped after 1.5 seconds.
- **Why:** an infinite loop can't freeze the page, and the app avoids `eval()`, which
  site security rules often block.
- **Trade-off:** some embedded viewers block workers too. There, the app shows an error
  instead of a result.

### Keep the 3D scene separate from React

- **Decision:** one class owns everything in the 3D scene, and React controls it through
  a short list of methods.
- **Why:** the scene can be shut down in one step, so it doesn't leave graphics memory
  behind when it reloads.
- **Trade-off:** React has to pass every display setting to the scene again each time the
  scene restarts.

### Draw repeated objects in batches

- **Decision:** buildings are merged into a few large meshes, and repeated things like
  cars, lamps and pedestrians are drawn as instances of one shape.
- **Why:** a busy city needs far fewer separate draw calls.
- **Trade-off:** the app has to recalculate every pedestrian's position on each frame.
