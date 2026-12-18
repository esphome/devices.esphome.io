---
title: M5Stack Basic
date-published: 2026-12-06
type: misc
standard: global
board: esp32
project-url: https://docs.m5stack.com/en/core/basic_v2.7
difficulty: 2
---

## Description

The M5Stack Basic Core (v2.6 / v2.7) is an ESP32 (16 MB flash, no PSRAM) in a 54 x 54 mm case with a 2 inch
320 x 240 IPS screen (ILI9342C), three front buttons, a speaker, a USB-C port, an IP5306 battery charger, Grove A
and the M-Bus expansion connector. It flashes over USB-C without opening the case.

## GPIO Pinout

| Pin    | Function                    |
| ------ | --------------------------- |
| GPIO39 | Button A (active low)       |
| GPIO38 | Button B (active low)       |
| GPIO37 | Button C (active low)       |
| GPIO18 | SPI CLK (LCD, microSD)      |
| GPIO23 | SPI MOSI                    |
| GPIO19 | SPI MISO                    |
| GPIO14 | LCD CS                      |
| GPIO27 | LCD DC                      |
| GPIO33 | LCD reset                   |
| GPIO32 | LCD backlight (PWM)         |
| GPIO4  | microSD CS                  |
| GPIO25 | Speaker (DAC)               |
| GPIO21 | I2C SDA (internal, Grove A) |
| GPIO22 | I2C SCL (internal, Grove A) |

The IP5306 power chip sits on the internal I2C bus at 0x75.

## Basic Configuration

The screen uses the `mipi_spi` display with the `M5CORE` model. Drop `show_test_card` and add a `lambda` or `pages`
to draw your own content.

```yaml file=config.yaml
```

## ESP Panel

[ESP Panel](https://github.com/ryanneufeld/esp-panel) turns the Basic into a Home Assistant tile menu: A and C move
between tiles, B toggles, runs or opens them, and the menus come from a Home Assistant dashboard or the
integration's editor. It ships as an ESPHome package plus a HACS integration, and has a
[browser installer](https://ryanneufeld.github.io/esp-panel/).

![ESP Panel on the M5Stack Basic](esp-panel-menu.png "ESP Panel on the M5Stack Basic")

```yaml url=https://github.com/ryanneufeld/esp-panel/blob/v2.1.0/esphome/example-device.yaml
```
