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
---

## Overview

An AI agent can sound right and still be wrong, so teams test agents with evals. Eval
Noir teaches the two main kinds and how to use them together:

- **Closed evals** are checks written in code. The same input always gets the same
  verdict, so they can run on every commit.
- **Open evals** use a judge, often another AI model, to score work that has no single
  right answer. They can find problems nobody wrote a check for.

The lessons are set in a rainy Art Deco city. Click a landmark and the camera flies to
it and opens that district's lesson.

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

The Workshop is the most hands-on part. You choose success criteria, pick test cases,
write two graders in JavaScript, label 12 answers and tune a judge until it agrees with
you. Then you run everything on 40 simulated agent runs and decide what to do about each
kind of failure. At the end, the app generates the files you would commit, including a
GitHub Actions workflow.

## How it works

- **The city is generated in code.** Towers are stacks of boxes that narrow as they
  rise, with window, road and paving textures drawn on a canvas. A fixed random seed
  makes the city look the same on every load.
- **Custom shaders set the mood.** They draw the sky, the searchlight
  beams, the manhole steam and the film grain.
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
