---
title: "LaskaKit ESP32-C6-DEVKit"
date-published: 2026-12-19
type: misc
standard: global
board: esp32
---

Development board with ESP32-C6-WROOM-1 module, intended for low-power battery-powered devices.

![Board front](LaskaKit.ESP32-C6-DEVKit.front.JPG "LaskaKit ESP32-C6-DEVKit front")
![Board back](LaskaKit.ESP32-C6-DEVKit.back.JPG "LaskaKit ESP32-C6-DEVKit back")

USB direct connection to the C6

USB serial adapter connected to the C6 serial (additional USB port)

Battery power and charging circuit, JST connector for battery

## GPIO Pinout

| Pin    | Function   |
| ------ | ---------- |
| GPIO3 | Battery voltage sensing (ADC) |
| GPIO23 | User button (active low) |
| GPIO11 | Turning on/off peripheral power (regulator EN) |
| GPIO9 | SK6812 RGB LED (powered from peripheral power - GPIO11) |
| GPIO4, GPIO5 | SDA, SCL - I2C JST connector compatible with STEMMA QT, qwiic, μŠup, .. (powered from peripheral power - GPIO11) |
| GPIO2, GPIO6, GPIO7, GPIO18 | MISO, CLK, MOSI, CS - Similar connector for SPI (powered from peripheral power - GPIO11) |

[Manufacturer GitHub resources](https://github.com/LaskaKit/ESP32-C6-DEVKit)

## Basic Configuration

``` yaml file=config.yaml
```

Example of connecting a sensor to the qwiic connector:

```yaml file=scd41.yaml
```

Because there is only one i2c bus defined it is automatically selected.
