---
title: Lean Tracker
date: 2026-11-20
summary: >-
  A browser app that uses on-device pose estimation to measure a rider's trunk
  lean in real time for a physical-therapy study. Each recording saves the raw
  body landmarks as a CSV, along with a video with the skeleton drawn in, and it
  works fully offline on an Android phone.
context: Part of BEATS, GT Animal Lab
role: Developer # TODO(Rison): your actual title on the BEATS team
team: BEATS research team, GT Animal Lab
when: Fall 2026
tools:
  - JavaScript
  - HTML Canvas
  - MediaPipe Pose
  - MediaRecorder API
  - Android / adb
featured: true
stats:
  - value: '33'
    label: body landmarks tracked per frame
  - value: '3'
    label: lean readings, live
  - value: '0'
    label: internet needed to run
# video: /videos/lean-tracker.mp4   (add once the lab OKs a recording)
# demoUrl: add once the demo is hosted
# codeUrl: add if the lab agrees to share the repo
---

## The problem

BEATS is a GT Animal Lab project that supports equine-assisted physical therapy. The
goal is to detect a rider's subtle leans in real time and to follow each client's
progress over many sessions. A therapist walking beside a horse can't measure a lean
of a few degrees by eye, so the team needs a way to collect lean data.

## How it works

- **Pose estimation in the browser.** MediaPipe Pose Landmarker runs on the device
  and finds the rider's shoulders and hips in every camera frame.
- **Three readings.** Lateral lean is the angle of the hip-to-shoulder line against
  vertical. Shoulder tilt is the angle of the line between the shoulders. A rough
  forward/back estimate comes from MediaPipe's 3D landmarks.
- **Zero to the rider.** One tap sets the rider's current posture as 0°, so
  readings are relative to how that person normally sits.
- **Recordings for analysis.** Each session saves a CSV of every landmark value for
  every frame, plus a video with the skeleton drawn in. The CSV's timestamps match
  the playback position in the video.

## What I built

- The whole app, as a single web page, from pose detection to the lean math to the
  recording and export.
- Offline support: the MediaPipe library, its WASM engine and the pose model are
  served locally, so the app runs on an Android phone with no internet.
- A one-command demo script that checks the phone over `adb`, starts the server,
  forwards the port and opens the app in Chrome on the phone.

## What I learned

<p class="todo">TODO(Rison): write this in your own words. What surprised you, what was hard, what you'd do differently.</p>
