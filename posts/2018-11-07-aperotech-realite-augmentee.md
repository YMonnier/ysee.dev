---
title: AperoTech, introduction à la réalité augmentée
prompt: De quoi parlait ton talk à AperoTech ?
summary: Un talk d'introduction à la réalité augmentée sur iOS, donné à AperoTech en novembre 2018.
date: 2018-11-07
tags: [talk, réalité augmentée, iOS]
---

En novembre 2018, j'ai donné un talk à **AperoTech** pour présenter la réalité augmentée : ce que c'est, et comment un téléphone arrive à poser un objet virtuel dans une pièce réelle.

L'idée centrale tient en une notion : la **VIO** (*visual-inertial odometry*). Le téléphone combine deux sources :

- la **caméra**, qui suit des points remarquables de l'image d'une frame à l'autre ;
- les **capteurs inertiels** (accéléromètre, gyroscope), qui mesurent les mouvements très vite mais dérivent avec le temps.

Ensemble, elles permettent d'estimer en continu la position du téléphone dans l'espace. C'est ce qu'utilise ARKit sur iOS.

Les slides sont [ici](http://slides.com/ymonnier/introducing-augmented-reality).
