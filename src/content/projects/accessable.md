---
title: AccessAble
date: 2026-12-01
summary: >-
  An iOS app that helps blind and low-vision people walk safely. It uses the camera
  and depth sensors to spot obstacles, curbs and approaching people, and announces
  them by voice and haptics. On the computer vision subteam, I built ten of its
  vision and guidance features.
context: GT iOS Club, Fall 2026
award: Won Overall Best App
role: Computer vision developer
team: GT iOS Club, 25–28 people (computer vision subteam of 7–9)
when: Aug – Dec 2026
codeUrl: https://github.com/gtiosclub/accessable
youtube:
  label: Demo Day video
  url: https://youtu.be/5fwbCT5WITk?t=1133
tools:
  - Swift
  - SwiftUI
  - ARKit
  - Vision
  - Core NFC
  - Swift Testing
  - Git / pull requests
  - Claude Code
stats:
  - value: '10'
    label: features I built
  - value: 7–9
    label: on the computer vision subteam
  - value: 1st
    label: Overall Best App, Fall 2026 Demo
panelColor: '#a9c9ca'
screenshots:
  - src: /screenshots/accessable/priorities.webp
    width: 600
    height: 1304
    alt: AccessAble settings listing what the app mentions first (hazards, navigation, people, signs, landmarks) and which announcements are spoken automatically
    caption: 'Announcement priorities (my feature): what the app says first, and what it says only when asked.'
  - src: /screenshots/accessable/nfc-tag.webp
    card: true
    width: 600
    height: 1304
    alt: AccessAble home screen after scanning an NFC tag, showing the tag label Elevator under the Scan Tag button
    caption: 'NFC tags (my feature): a scanned sticker on an elevator is read out loud.'
  - src: /screenshots/accessable/voice-commands.webp
    card: true
    width: 600
    height: 1304
    alt: AccessAble voice commands sheet with Repeat warning, Describe surroundings and Describe location
    caption: Voice commands, so the app works without looking at the screen.
  - src: /screenshots/accessable/search.webp
    width: 600
    height: 1304
    alt: AccessAble destination search with place categories and saved locations
    caption: Destination search, built by the wider team.
# video: /videos/accessable.mp4   (add the team demo recording)
---

## The problem

A cane finds what's on the ground right in front of you, but it can't warn you about
a curb a few metres ahead, a crowd forming at a corner, or a bike coming toward you.
AccessAble uses the iPhone's camera and depth sensors to notice these early and say
them out loud.

## What I built

Each feature started as a task with a written spec. I built it on its own branch
and opened a pull request into the computer vision branch for the subteam to review.

**Seeing the scene**

- **Floor detection:** finds the walking surface in a 3D point cloud by fitting a
  plane with RANSAC, so the floor can be found even with clutter in the frame.
- **Obstacles by shape, not by name:** flags anything that rises above the floor
  inside the user's walking path by clustering points, even objects the object
  detector can't recognize.
- **Curbs, steps and drop-offs:** reads the height of the ground ahead and
  classifies sudden changes as a step up, a step down or a drop-off.
- **People detection.**

**Making it work in the real world**

- **Distance without LiDAR:** many iPhones have no depth sensor. I estimate distance
  from objects' typical sizes and from where they touch the ground, cross-check the
  two, and report an uncertainty instead of turning the warnings off.
- **Approaching people and vehicles:** tracks people, bikes and vehicles across
  frames, estimates how fast each is closing in, and warns when one is heading into
  the user's path.
- **Guidance that keeps working:** keeps the screen awake during navigation,
  recovers the camera session after interruptions, and tells the user whenever
  camera guidance stops.

**Deciding what to say**

- **Crowds, not lists:** groups nearby people into one "crowd ahead" announcement
  with its direction and distance, instead of describing each person.
- **Announcement priorities:** connected the user's preferences to how obstacle
  warnings, navigation instructions and scene descriptions are prioritized, and
  whether each is spoken automatically or only on request.
- **NFC tags:** reads NFC stickers on doors, elevators and signs and speaks what
  they say.

## How I worked

The subteam agreed on shared data types first, such as a detection, a depth frame
and a floor plane. Each of us built against mocked versions of these types, so no
task had to wait for another. Pull requests were reviewed by the subteam before
merging.

I used Claude Code as part of my workflow. Before opening a pull request, I gave it
the task's requirements and had it check whether my changes met every one, and I
made sure the app still built and ran so my push wouldn't break anyone else's work.
I also used it for debugging.

## Where it stands

We finished AccessAble in December 2026, and it won **Overall Best App** at the
iOS Club's Fall 2026 Demo, voted on by former Apple engineers and club alumni.
We tested it by simulating the experience ourselves, not yet with blind or
low-vision users.

<figure>
  <img src="/screenshots/accessable/best-app.webp" width="1132" height="683" loading="lazy" decoding="async" alt="Thirteen members of the AccessAble team on stage, in front of a screen showing the words Best App and the AccessAble logo" />
  <figcaption>The team after winning Overall Best App at the Fall 2026 Demo. I'm on the far left. Photo: GT iOS Club.</figcaption>
</figure>

## What I learned

**In a large team, the interfaces matter as much as the code.** Because the
subteam agreed on shared data types up front and everyone mocked them, seven to
nine of us could build in parallel without blocking each other. Reviewing each
other's pull requests kept those agreements from drifting.

- **Say less, but say what matters.** A detector that announces every person it
  sees is technically correct and useless to someone walking down a busy street.
  Grouping people into crowds, prioritizing announcements, and warning only about
  things moving toward the user taught me that for accessibility, deciding what to
  leave out is part of the feature.
- **Design for the devices people actually have.** LiDAR makes distance easy, but
  many iPhones don't have it. A fallback with an honest uncertainty, rather than no
  warning at all, means the feature works on more phones.
- **Use AI tools with checks around them.** Claude Code sped up my work, but checking
  every change against the written requirements and confirming the app still ran
  before pushing kept that speed from turning into broken builds for my teammates.

## What I'd do differently

- **Measure accuracy with real data.** I tested my algorithms with synthetic inputs,
  such as mock point clouds and height profiles. Next, I'd record real walks with
  measured distances and report how accurate the distances and warnings are, not
  just that they work.
- **Test with blind and low-vision users early.** We tested by simulating the
  experience ourselves, which can't tell us whether a warning comes too late, is
  worded confusingly, or is just noise. I'd bring in blind and low-vision testers
  early in development, so they shape which features we build and how the app
  talks, not only check the result at the end.
