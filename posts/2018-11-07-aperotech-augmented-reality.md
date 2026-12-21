---
title: AperoTech, introduction to augmented reality
prompt: What was your AperoTech talk about?
summary: An introductory talk on augmented reality on iOS, given at AperoTech in November 2018.
topic: Talks
date: 2018-11-07
tags: [talk, augmented reality, iOS]
---

In November 2018, I gave a talk at **AperoTech** introducing augmented reality: what it is, and how a phone manages to place a virtual object in a real room.

The core idea fits in one concept: **VIO** (*visual-inertial odometry*). The phone combines two sources:

- the **camera**, which tracks distinctive points of the image from one frame to the next;
- the **inertial sensors** (accelerometer, gyroscope), which measure motion very quickly but drift over time.

Together, they let the phone continuously estimate its position in space. That's what ARKit uses on iOS.

The slides are [here](http://slides.com/ymonnier/introducing-augmented-reality).
