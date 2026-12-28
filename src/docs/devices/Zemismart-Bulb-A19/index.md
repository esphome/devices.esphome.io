---
title: Zemismart 6W A19 Bulb
date-published: 2019-11-26
type: light
standard: eu
board: esp8266
---

RGBW smart light bulb, A19 shape, E27 base, RGB colors + cold white, 100-240V AC 50/60Hz, natively Tuya/Smart Life,
works with Tuya-convert to flash to ESPHome.

## GPIO Pinout

| Pin    | Function         |
| ------ | ---------------- |
| GPIO13 | my9231 data pin  |
| GPIO15 | my9231 clock pin |

## Basic Configuration

```yaml file=config.yaml
```

## Complete Configuration

A complete configuration with Home Assistant API, OTA updates and diagnostic entities:

```yaml file=advanced.yaml
```
