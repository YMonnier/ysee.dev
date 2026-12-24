---
title: "Securing your mobile app: lessons from pentests"
prompt: What was your talk at Mobile Romandie Beer about?
summary: My talk at Mobile Romandie Beer in March 2025, about how we made the Yuh app more secure after security audits.
topic: Talks
date: 2025-03-26
tags: [talk, security, android, Mobile Romandie Beer]
---

On **26 March 2025**, I gave a talk at [Mobile Romandie Beer #63](https://www.meetup.com/fr-fr/mobile-romandie-beer/events/306134795/), at the QoQa office in Bussigny. The title was **"Securing your mobile application: Lessons from Pentests"**.

## The story

I work as an Android engineer on **Yuh**, a Swiss banking app made by Swissquote. A banking app is a good target for attackers, so it goes through security audits and **penetration tests** (pentests). In a pentest, security experts try to attack the app, and then they tell you what they found.

In the talk, I explained what these tests showed us, and what we changed in the app to fix the problems.

## The topics

- **SSL pinning**: the app only trusts the server certificates it expects, so nobody can read the traffic with a fake certificate.
- **RASP** (runtime application self protection): the app checks its own environment while it runs, for example if the phone is rooted or if a debugger is attached.
- **App integrity checks**: the app makes sure that nobody changed its code and published a modified copy.
- **Biometrics**: how attackers can try to skip the fingerprint or face check, and how to make it stronger.

## Who was it for?

The talk was for anyone interested in Android security and in real ways to protect an app against attacks. The slides were in English, and I gave the talk in French or English, depending on the people in the room.

Mobile Romandie Beer is also the meetup that I now help to organize. You can read more about it [here](/posts/mobile-romandie-beer/).
