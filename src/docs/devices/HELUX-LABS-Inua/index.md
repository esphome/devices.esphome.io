---
title: HELUX LABS Inua Gesture Cube
date-published: 2026-12-30
type: misc
standard: global
board: esp32
project-url: https://github.com/HeluxLab/inua
made-for-esphome: true
difficulty: 1
---

![Inua on its charging dock](inua-on-dock.webp "Inua on its charging dock")

## Overview

Inua is a battery-powered gesture cube for Home Assistant. The face that is up selects what it
controls. Turning the cube on the table works as a knob, and short pushes, taps and shakes are
gestures too. A haptic reactor clicks for every step. A microphone and a speaker make it a voice
assistant.

It ships with ESPHome. Wi-Fi is set up over Bluetooth with Improv, or through the access point the
cube opens when it has no network. Firmware updates are published by HELUX LABS and installed from
Home Assistant.

![The aluminium cube off the dock](inua-cube.webp "The aluminium cube off the dock")

![Inua in hand](inua-in-hand.webp "Inua in hand")

- Manufacturer: [HELUX LABS](https://heluxlabs.ar)
- Firmware and documentation: [github.com/HeluxLab/inua](https://github.com/HeluxLab/inua)

## Hardware

| Part | Chip |
| --- | --- |
| Microcontroller | ESP32-S3-MINI-1U-N4R2 (4 MB flash, 2 MB PSRAM) |
| Motion | ST LSM6DSV16X |
| Haptics | TI DRV2605L with an Alps Alpine AFT14A903A haptic reactor |
| Charger | TI BQ25896 |
| Fuel gauge | Analog Devices MAX17048 |
| Amplifier | Analog Devices MAX98357A |
| Microphone | Infineon IM66D120A (PDM) |

## GPIO Pinout

| Pin | Function |
| --- | --- |
| GPIO4 | DRV2605L IN/TRIG (unused, held low in sleep) |
| GPIO5 | LSM6DSV16X INT1 (unused) |
| GPIO6 | BQ25896 INT, wake-up when docked |
| GPIO7 | BQ25896 CE |
| GPIO8 | I2C SDA, read by the ULP coprocessor during sleep |
| GPIO9 | I2C SCL, read by the ULP coprocessor during sleep |
| GPIO10 | I2S BCLK (amplifier) |
| GPIO11 | I2S LRCLK (amplifier) |
| GPIO12 | I2S DIN (amplifier) |
| GPIO13 | MAX98357A SD_MODE |
| GPIO14 | PDM CLK (microphone) |
| GPIO15 | PDM DATA (microphone) |
| GPIO17 | MAX17048 ALRT, wake-up on low battery |

I2C addresses: MAX17048 0x36, DRV2605L 0x5A, LSM6DSV16X 0x6A, BQ25896 0x6B.

## Basic Configuration

The hardware, without the Home Assistant connection and the product logic:

```yaml file=config.yaml
```

## Configuration as shipped

The firmware the cube ships with. It adds Wi-Fi setup over Bluetooth and firmware updates to
[inua.yaml](https://github.com/HeluxLab/inua/blob/main/inua.yaml), which holds the gestures, haptics, audio and power
management and is the configuration you get when you take control of the device:

```yaml url=https://github.com/HeluxLab/inua/blob/main/inua.factory.yaml
```
