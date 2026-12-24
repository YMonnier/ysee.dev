---
title: AperoTech, introduction to augmented reality
prompt: What was your AperoTech talk about?
summary: A talk for beginners about augmented reality on iOS, given at AperoTech in November 2018.
topic: Talks
date: 2018-11-07
tags: [talk, augmented reality, iOS]
---

In November 2018, I gave a talk at **AperoTech** about augmented reality. I explained what it is, and how a phone can place a virtual object in a real room.

The main idea is called **VIO** (*visual inertial odometry*). The phone uses two sources of information:

- the **camera**, which follows special points of the image from one frame to the next
- the **motion sensors** (accelerometer, gyroscope), which measure movement very fast but become less precise over time

With both of them, the phone can always estimate where it is in space. This is what ARKit uses on iOS.

You can find the slides [here](http://slides.com/ymonnier/introducing-augmented-reality).
