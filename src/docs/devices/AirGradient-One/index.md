---
title: AirGradient-One
date-published: 2023-12-25
type: sensor
standard: us
board: esp32
---

The [AirGradient ONE](https://www.airgradient.com/open-airgradient/instructions/one-v9/)
monitor measures PM, CO2, TVOC, NOx, temperature and relative humidity.

If you have multiple of these devices, you will likely need to make each sensor name
unique across the boards (e.g. "AirGradient Temperature 1"), so there aren't naming
conflicts.

## Firmware

**[luukvisser/airgradient_esphome](https://github.com/luukvisser/airgradient_esphome)**
is an actively maintained ESPHome firmware for the ONE (and the Open Air, in the same
repository): install from the browser over USB with the
[installer](https://luukvisser.github.io/airgradient_esphome/), change settings live in
Home Assistant or on the monitor's web page (no rebuild), 10 display pages and 11 LED
modes, and OTA updates you choose when to install. See the
[README](https://github.com/luukvisser/airgradient_esphome#readme) and the
[comparison with the other firmwares](https://github.com/luukvisser/airgradient_esphome/blob/main/docs/comparison.md).

Configuration, pinned to commit `5677c61` (re-pin per release):

```yaml url=https://github.com/luukvisser/airgradient_esphome/blob/5677c611b39ceb7235efc0f27405590617a68b94/airgradient-one.yaml
```

![AirGradient ONE display page, AirGradient Default (Clock)](display-default-clock.png "AirGradient ONE display page")

![CO2 Bar LED mode](led-co2-bar.png "CO2 Bar LED mode")

Another ESPHome firmware for this device is
[MallocArray/airgradient_esphome](https://github.com/MallocArray/airgradient_esphome).
