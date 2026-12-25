---
title: AirGradient-One
date-published: 2023-12-25
type: sensor
standard: us
board: esp32
---

The [AirGradient ONE](https://www.airgradient.com/open-airgradient/instructions/one-v9/)
monitor measures PM, CO2, TVOC, NOx, temperature and relative humidity. Entity names
include the device's MAC suffix, so several monitors do not collide in Home Assistant.

## GPIO pinout

| Function | Pins |
| --- | --- |
| SenseAir S8 CO2 (UART0) | GPIO0 RX / GPIO1 TX |
| PMS5003 (UART1) | GPIO20 RX / GPIO21 TX |
| I2C (SHT40, SGP41, SH1106 display) | GPIO7 SDA / GPIO6 SCL |
| LED strip | GPIO10, 11x WS2812 |
| External watchdog output | GPIO2 |

## Firmware

[luukvisser/airgradient_esphome](https://github.com/luukvisser/airgradient_esphome)
is a fork of [MallocArray/airgradient_esphome](https://github.com/MallocArray/airgradient_esphome)
for the ONE (and the Open Air, in the same repository). It adds:

- Install from the browser over USB with the [installer](https://luukvisser.github.io/airgradient_esphome/)
- Settings changed live in Home Assistant or on the monitor's web page (no rebuild)
- 10 display pages and 11 LED modes
- OTA updates you choose when to install

See the [README](https://github.com/luukvisser/airgradient_esphome#readme) and the
[comparison with the other firmwares](https://github.com/luukvisser/airgradient_esphome/blob/main/docs/comparison.md).
MallocArray's firmware remains an alternative, and the one that supports the DIY and Pro
boards. This fork's configuration for the dual-PM Open Air (O-1PPT) is new and has not run
on a real monitor yet.

## Configuration

```yaml url=https://github.com/luukvisser/airgradient_esphome/blob/main/airgradient-one.yaml
```

This configuration cannot be copied into a new ESPHome project on its own: it
pulls in two dozen files from the repository. To use it, either install with the
[installer](https://luukvisser.github.io/airgradient_esphome/) (no YAML needed),
or clone [the repository](https://github.com/luukvisser/airgradient_esphome) and
run `esphome compile airgradient-one.yaml` from its root.

Pictures rendered by the firmware's own drawing code, not photos:

![Display page AirGradient Default (Clock), rendered by the firmware](display-default-clock.png "Display page AirGradient Default (Clock), rendered by the firmware")

![LED bar in CO2 Bar mode, rendered by the firmware](led-co2-bar.png "LED bar in CO2 Bar mode, rendered by the firmware")
