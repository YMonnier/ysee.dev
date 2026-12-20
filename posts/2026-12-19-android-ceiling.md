---
title: android-ceiling
prompt: Pourquoi as-tu créé android-ceiling ?
summary: Une base ouverte des appareils Android avec leur version maximale, pour savoir qui reste bloqué quand on monte le minSdk.
date: 2026-12-19
tags: [android, open source]
---

Parce qu'avant de monter le `minSdk` d'une app, la question n'est pas seulement « combien d'utilisateurs sont sur Android 11 ? ». C'est surtout : **combien peuvent mettre à jour**, et combien sont bloqués parce que le fabricant a arrêté de suivre leur téléphone.

Les outils d'analytics donnent le modèle (`Build.MODEL`, par exemple `SM-G991B`) et la version d'Android. Il manque le lien entre les deux : la dernière version majeure que l'appareil recevra. C'est ce que j'appelle son **plafond** (*ceiling*).

## Comment c'est organisé

Un fichier YAML par appareil, dans `data/devices/<fabricant>/<slug>.yaml` :

```yaml
manufacturer: Samsung
name: Galaxy S21
model_codes: [SM-G991B]   # valeurs de Build.MODEL
release_date: 2021-01
launch_os: 11             # version au lancement
max_os: 15                # dernière version majeure
max_os_status: final      # final | promised | unknown
sources:
  - url: https://en.wikipedia.org/wiki/Samsung_Galaxy_S21
    fields: [launch_os, max_os]
    checked: 2026-12-19
```

La règle principale : **chaque valeur a une source**. Si on ne sait pas, on laisse vide, on ne devine jamais.

Le champ `max_os_status` dit à quel point on peut se fier à `max_os` :

| Statut | Signification |
| --- | --- |
| `final` | Les mises à jour sont terminées. |
| `promised` | Le fabricant s'y est engagé, mais ne l'a pas encore livrée. |
| `unknown` | C'est la dernière version connue : l'appareil aura **au moins** celle-ci. |

## Le rapport d'impact

On exporte ses utilisateurs par modèle et version (Firebase, Play Console, Mixpanel…) en CSV, puis :

```sh
npm run report -- export.csv --drop 11
```

```
Dropping Android <= 11

Total users                           547  100.00%
Affected (Android <= 11)              127   23.22%
  🟢 can update                       120   21.94%
  🔴 stuck (device ceiling)             0    0.00%
  ⚪ unknown device                      7    1.28%
```

Tout tourne en local : les données ne quittent pas la machine. Un appareil en `unknown` n'est jamais compté comme « bloqué », seulement comme « inconnu ».

## Où le trouver

- Le dépôt : [github.com/YMonnier/android-ceiling](https://github.com/YMonnier/android-ceiling). Les contributions sont bienvenues, une PR par appareil suffit.
- Le site, avec recherche d'appareil et rapport dans le navigateur : [ymonnier.github.io/android-ceiling](https://ymonnier.github.io/android-ceiling/).
- Les données brutes : `devices.json` et `models.json`, publiés à chaque push sur `main`.
