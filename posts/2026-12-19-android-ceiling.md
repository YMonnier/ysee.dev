---
title: android-ceiling
prompt: Why did you build android-ceiling?
summary: An open database of Android devices and the last version they support, to know which users get stuck when you raise minSdk.
topic: android-ceiling
date: 2026-12-19
tags: [android, open source]
---

Before you raise the `minSdk` of an app, the question is not only "how many users are on Android 11?". The real question is: **how many of them can update**, and how many cannot, because the manufacturer stopped supporting their phone.

Analytics tools give you the model (`Build.MODEL`, for example `SM-G991B`) and the Android version. But they do not tell you the link between the two: the last major version the device will ever get. I call it the **ceiling** of the device.

## How the data is organized

There is one YAML file for each device, in `data/devices/<manufacturer>/<slug>.yaml`:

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

The most important rule: **every value has a source**. If we do not know a value, we leave it empty. We never guess.

The `max_os_status` field tells you how much you can trust `max_os`:

| Status | Meaning |
| --- | --- |
| `final` | There will be no more updates. |
| `promised` | The manufacturer promised this version, but it is not available yet. |
| `unknown` | This is the latest version we know about. The device gets **at least** this one. |

## The impact report

Export your users by model and version as a CSV file (from Firebase, Play Console, Mixpanel or another tool). Then run:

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

Everything runs on your computer, so your data never leaves it. A device marked `unknown` is never counted as "stuck". It is only counted as "unknown".

## Where to find it

- The code: [github.com/YMonnier/android-ceiling](https://github.com/YMonnier/android-ceiling). Contributions are welcome. One pull request for one device is enough.
- The website, where you can search for a device and create the report in your browser: [ymonnier.github.io/android-ceiling](https://ymonnier.github.io/android-ceiling/).
- The raw data: `devices.json` and `models.json`, published each time a change is pushed to `main`.
