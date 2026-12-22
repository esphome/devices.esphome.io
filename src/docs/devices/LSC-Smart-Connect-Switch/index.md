---
title: LSC Smart Connect Switch
date-published: 2021-07-14
type: plug
standard: eu
board: esp8266
---

## Warning

The latest LSC Smart Connect Switch devices use the Tuya WB2S module, see [[LSC smart plug 2578685]](https://devices.esphome.io/devices/lsc-plug-2578685/)

## Notice

- This plug is flashable using the latest tuya-convert with a compiled ESPHome binary
- The TYWE2S Tuya board can be flashed through UART.
    - Disassembly and UART wiring can be found on [https://www.studiopieters.nl/esp8285-power-plug/](https://www.studiopieters.nl/esp8285-power-plug/)
    - IO0 should be connected to ground, during flashing [ref.](https://github.com/AchimPieters/ESP8285-Power-Plug/blob/master/images/FTDI.png)

## Product Images

![plug with box](https://www.action.com/globalassets/cmsarticleimages/79/77/2578677_8712879142799-111.png?preset=mediaSliderImageLargeHD)
![plug](https://www.action.com/globalassets/cmsarticleimages/79/78/2578677_8712879142799-110_02.png?preset=mediaSliderImageLargeHD)

### 970762

![Art. No on box](box.jpg)
![Art. No on plug](970762.jpg)

## GPIO Pinout

| Pin    | Function                            |
| ------ | ----------------------------------- |
| GPIO4  | LED (on: 0 /off: 1)                 |
| GPIO12 | Relay (on: 1 /off: 0)               |
| GPIO13 | Switch/button (pressed: 0 / off: 1) |

## Basic configuration

```yml file=config.yml
```

[Flashing ESPHome to LSC Smart Connect (Action) switches / power plugs](https://thibmaek.com/posts/flashing-esphome-to-lsc-smart-connect-action-switches-power-plugs)
