---
title: android-ceiling
prompt: Why did you build android-ceiling?
summary: An open database of Android devices and their latest supported version, to know who gets stuck when you raise minSdk.
topic: android-ceiling
date: 2026-12-19
tags: [android, open source]
---

Because before raising an app's `minSdk`, the question isn't just "how many users are on Android 11?". It's mostly: **how many of them can update**, and how many are stuck because the manufacturer stopped supporting their phone.

Analytics tools give you the model (`Build.MODEL`, for example `SM-G991B`) and the Android version. What's missing is the link between the two: the last major version the device will ever get. That's what I call its **ceiling**.

## How it's organized

One YAML file per device, in `data/devices/<manufacturer>/<slug>.yaml`:

```yaml
manufacturer: Samsung
name: Galaxy S21
model_codes: [SM-G991B]   # Build.MODEL values
release_date: 2021-01
launch_os: 11             # version at launch
max_os: 15                # last major version
max_os_status: final      # final | promised | unknown
sources:
  - url: https://en.wikipedia.org/wiki/Samsung_Galaxy_S21
    fields: [launch_os, max_os]
    checked: 2026-12-19
```

The main rule: **every value has a source**. If we don't know, we leave it empty. We never guess.

The `max_os_status` field says how much you can trust `max_os`:

| Status | Meaning |
| --- | --- |
| `final` | Updates are over. |
| `promised` | The manufacturer committed to it but hasn't shipped it yet. |
| `unknown` | It's the latest version known so far: the device gets **at least** this one. |

## The impact report

Export your users per model and version (Firebase, Play Console, Mixpanel…) as CSV, then:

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

Everything runs locally: your data never leaves your machine. A device marked `unknown` is never counted as "stuck", only as "unknown".

## Where to find it

- The repository: [github.com/YMonnier/android-ceiling](https://github.com/YMonnier/android-ceiling). Contributions are welcome, one PR per device is enough.
- The website, with device search and an in-browser report: [ymonnier.github.io/android-ceiling](https://ymonnier.github.io/android-ceiling/).
- The raw data: `devices.json` and `models.json`, published on every push to `main`.
