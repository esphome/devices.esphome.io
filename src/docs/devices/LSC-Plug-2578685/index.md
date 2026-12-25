---
title: LSC smart plug 2578685
date-published: 2023-04-17
type: plug
standard: eu
board: bk72xx
---

For the esp8266 version, see [LSC Smart Connect Switch](https://devices.esphome.io/devices/lsc-smart-connect-switch/)

## Notice

- This smart plug is flashable using the latest tuya-cloudcutter with a compiled ESPHome binary. I recommend following
  this [Youtube Video](https://youtu.be/sSj8f-HCHQ0).
- There is a version with BK7231N and a version with BK7231T. Both should work but you need to make sure to use the
  right version. I recommend to use the the configuration gererated by ltchiptool and esphome-kickstart as shown in the
  video instead of this configuration, because it might change.
- The second configuration is the version that worked for me (Version 1.1.8 in the App and with BK7231N)
- Replacement of the chip board with an ESP based chip is possible

## Product Images

![plug with box](lsc-plug-2578685.jpg)
![plug](lsc-plug-no-box2578685.jpg)

## GPIO Pinout

Pinout for Version with BK7231T

| Pin | Function      |
| --- | ------------- |
| P7  | Switch button |
| P26 | Blue LED      |
| P6  | Red LED       |
| P8  | Relay         |

Pinout for Version with BK7231N (Relay and LED Swapped)

| Pin | Function      |
| --- | ------------- |
| P7  | Switch button |
| P26 | Blue LED      |
| P8  | Red LED       |
| P6  | Relay         |

## Basic configuration

Version for BK7231T:

```yml file=config.yaml
```

Version for BK7231N:

```yml file=BK7231N.yaml
```

## Additional references

[OpenBK7231T/OpenBeken](https://github.com/openshwprojects/OpenBK7231T_App)

[https://templates.blakadder.com/lsc_smart_connect_2578685.html](https://templates.blakadder.com/lsc_smart_connect_2578685.html)

[Tutorial: How to flash LSC power plug with ESPhome](https://keetsupport.nl/2024/03/20/how-to-flash-lsc-power-plug-with-esphome/)
BK7231N

[LSC Smart Connect / Battletron / Eurodomest: ready-made firmware](https://github.com/seb5594/Action_Battleton_Eurodomest_LSC-Smart-Custom-Firmware-Collection)
