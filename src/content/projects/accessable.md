---
title: AccessAble
date: 2026-11-28
summary: >-
  An iOS app that helps blind and low-vision people walk safely. It uses the camera
  and depth sensors to spot obstacles, steps and approaching people, and announces
  them by voice and haptics. I built its computer vision features.
context: GT iOS Club, Fall 2026
status: in-progress
role: Computer vision developer
team: GT iOS Club, 24 contributors
when: Fall 2026
tools:
  - Swift
  - SwiftUI
  - ARKit
  - Vision
  - Core NFC
  - Swift Testing
  - Claude Code
stats:
  - value: '6'
    label: vision features I built
  - value: '12'
    label: test files in my features
  - value: '24'
    label: contributors on the team
# video: /videos/accessable.mp4   (team demo, later this week)
---

## The problem

A cane finds what's on the ground right in front of you, but it can't warn you about
a step down a few metres ahead, a crowd forming at a corner, or a bike coming toward
you. AccessAble uses the iPhone's camera and depth sensors to notice these early and
say them out loud.

## What I built

I built these features in the app's computer vision module:

- **Floor, obstacle, elevation and people detection.** The base layer: it finds the
  walkable floor and flags obstacles, steps up and down, drop-offs and people.
- **Distance on iPhones without LiDAR.** Estimates how far away things are from where
  they touch the ground and their typical sizes, and cross-checks the two, so the
  app works on phones without a depth sensor.
- **Warnings about things approaching.** Tracks people and vehicles over time and
  warns when one is moving toward the user's path.
- **Crowds, not lists.** Groups nearby people into "a crowd ahead" instead of
  announcing each person one by one.
- **Guidance during navigation.** Keeps camera warnings available and audible while
  turn-by-turn directions are running.
- **NFC tags.** Reads NFC stickers on doors, elevators and signs, and speaks what
  they say.

## How I worked

The app is built by a team of over 20 people, split into subteams that share common
data types. I used Claude Code throughout my work: to debug, to automate merges, and
to check my changes against the task requirements before submitting them.

<p class="todo">TODO(Rison): add one or two sentences on how you set this up (for example, hooks, CI steps or custom commands). Interviewers will ask.</p>

## Where it stands

The vision features above are in the app. The team demo is later this week, and a
recording will go here.

## What I learned

<p class="todo">TODO(Rison): write this in your own words.</p>
