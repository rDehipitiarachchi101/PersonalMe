---
title: Wireless Lean Sensor
date: 2026-11-04
summary: >-
  Firmware that turns a matchbox-sized M5Stack Capsule into a wireless tilt sensor.
  It fuses gyroscope and accelerometer data into a steady orientation estimate 100
  times a second and streams roll, pitch and yaw over its own Wi-Fi network to a
  live plot.
context: Part of BEATS, GT Animal Lab
role: Developer # TODO(Rison): your actual title on the BEATS team
team: BEATS research team, GT Animal Lab
when: Fall 2026
tools:
  - C++
  - Arduino
  - PlatformIO
  - ESP32-S3 (M5Stack Capsule)
  - Madgwick sensor fusion
  - Wi-Fi / UDP
  - Teleplot
stats:
  - value: 100 Hz
    label: sensor fusion rate
  - value: 50 Hz
    label: wireless stream to the plot
  - value: ~2 s
    label: gyro calibration at power-on
# video: /videos/capsule-lean-sensor.mp4
---

## The problem

The camera-based [Lean Tracker](/projects/lean-tracker/) needs a clear view of the
rider. A small sensor worn on the body measures lean directly, whatever the camera
angle or lighting. It has to be wireless, because a rider on a moving horse can't be
plugged into a laptop.

## How it works

- **Sensor fusion.** A gyroscope is smooth but drifts over time. An accelerometer
  doesn't drift but is noisy and gets thrown off by the horse's movement. A Madgwick
  filter combines the two at 100 Hz into one steady orientation.
- **Ignoring bumps.** When the measured acceleration is far from 1 g (more than
  0.15 g off), the board is being jolted. The filter then ignores the accelerometer
  and trusts the gyroscope until things settle.
- **Calibration.** At power-on, with the Capsule lying still, it measures the
  gyroscope's bias for about two seconds and subtracts it from every reading after.
- **Its own network.** The Capsule creates its own Wi-Fi access point and broadcasts
  roll, pitch and yaw over UDP to Teleplot at 50 Hz, so any laptop that joins sees
  a live graph. No router is needed at the barn.

## What I built

- The firmware: IMU reads over I2C, gyro calibration, the Madgwick filter, accelerometer
  gating, and the Wi-Fi access point plus UDP streaming.
- A PlatformIO setup for building and uploading from VS Code, with a serial plotter
  for wired debugging.

## What I learned

<p class="todo">TODO(Rison): write this in your own words. For example, how you tuned the filter gain, or what drift looked like before calibration.</p>
