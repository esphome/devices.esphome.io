---
title: Qiachip Wi-Fi + RF Ceiling Fan and Light Module
date-published: 2026-12-28
type: misc
standard: global
board: bk72xx
difficulty: 2
project-url: https://github.com/binyae/qiachip-ceiling-fan-esphome
---

The Qiachip
["Ceiling Fan Remote Control Kit (Wifi Version)"](https://qiachip.com/products/qiachip-universal-ceiling-fan-and-lights-wireless-remote-control-kit-with-wifi)
controls a ceiling fan with three speeds and a light (on and off, no dimming). The RF remote keeps working with
ESPHome.

This page is for the Wi-Fi + RF version (FLCW-110V / FLCW-220V). The RF-only kits, such as the
FLC-110V / FLC-220V, have no Wi-Fi, so ESPHome cannot run on them.

![The kit: box, remote, wall holder and module](qiachip-ceiling-fan-kit.jpg "Qiachip ceiling fan kit, Wifi Version")

![The module next to its remote](qiachip-ceiling-fan-module-and-remote.jpg "The module and its remote")

## Flashing

The module has a CB2S (BK7231N) and can be flashed over Wi-Fi with
[tuya-cloudcutter](https://github.com/tuya-cloudcutter/tuya-cloudcutter), without opening it. Use the
profile `qiachip-flc-220vflc-110v-light-and-fan-controller`. It says FLC, but it is the right one.
This worked on four modules with Tuya firmware 2.0.2. The full steps are on the project page linked
above.

This module is wired to mains voltage. Turn off the breaker before you touch any wire.

## Data points

| Number | Values          | Function                                |
| ------ | --------------- | --------------------------------------- |
| 1      | on / off        | Fan on and off                          |
| 3      | 3 steps         | Fan speed                               |
| 6      | 0 to 16         | Not tested, probably the timer in hours |
| 7      | 0 to 960 (read) | Not tested, probably the minutes left   |
| 9      | on / off        | Light on and off                        |
| 17     | on / off        | Unknown                                 |

## Configuration

```yaml file=config.yaml
```
