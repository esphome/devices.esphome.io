---
title: Sprig Labs Canopy Environmental Module (with Sprig-C3)
date-published: 2026-12-07
type: sensor
standard: global
board: esp32
difficulty: 1
made-for-esphome: true
project-url: https://github.com/Frapais/Canopy-Environmental-and-Presence-module
---

![Canopy with the Sprig-C3, battery and 3D-printed enclosure](canopy-kit.jpg "Canopy kit")

Canopy is an open-source environmental sensor from Sprig Labs' SprigStack range, sold as a kit with the Sprig-C3.
The Canopy expansion board stacks onto the [Sprig-C3](https://github.com/Frapais/Sprig-C3), an OSHWA-certified
ESP32-C3 board with USB-C, a LiPo charger and a MAX17048 battery gauge. The kit ships with ESPHome installed on the
Sprig-C3.

| Canopy top | Canopy bottom |
| --- | --- |
| ![Canopy top side](canopy-top.png "Canopy top") | ![Canopy bottom side](canopy-bottom.png "Canopy bottom") |

## Features

- Temperature and relative humidity (TI HDC1080)
- Air quality index, eCO₂ and TVOC (ScioSense ENS160, compensated with the HDC1080 readings)
- Ambient light in lux (Vishay VEML6030)
- Battery voltage and charge level (MAX17048 on the Sprig-C3)
- Each sensor on its own GPIO-switched supply rail, for low-power builds
- USB-C power, or a single-cell LiPo battery
- 3D-printable enclosure and ball-joint mount, published in the project repository

## Getting started

1. Power the Canopy over USB-C or from its battery.
2. Give it your Wi-Fi credentials, using any of:
   - **Bluetooth:** the Home Assistant companion app finds the Canopy nearby and asks for them (Improv over BLE).
   - **USB:** connect it to a computer and open [web.esphome.io](https://web.esphome.io) in Chrome or Edge (Improv
     over serial).
   - **Access point:** join the `Canopy Setup` Wi-Fi network it creates and fill in the page that opens.
3. Home Assistant discovers the Canopy. Add it, and every sensor appears.

Firmware updates from Sprig Labs show up as a **Firmware** update entity in Home Assistant.

## Taking control

The Canopy appears in the ESPHome Device Builder as discovered. **Take control** imports `canopy.yaml` from the project
repository, and every component in it has an `id`, so you can change or remove any part of it with `!extend` and
`!remove`. The Sprig-C3 can always be re-flashed over USB-C by holding **BOOT** while plugging it in.

## GPIO pinout

| Pin | Function |
| --- | --- |
| GPIO2 | I²C SDA (HDC1080 `0x40`, ENS160 `0x53`, VEML6030 `0x48`, MAX17048 `0x36`) |
| GPIO3 | I²C SCL |
| GPIO8 | HDC1080 power enable |
| GPIO0 | ENS160 power enable |
| GPIO7 | VEML6030 power enable |
| GPIO9 | BOOT button |

## Notes

The ENS160 reports "warm-up" for about three minutes after power-on and needs about 24 hours of operation when new
before its readings settle.

## Configuration

This is the firmware that ships on every Canopy, loaded live from the project repository:

```yaml url=https://github.com/Frapais/Canopy-Environmental-and-Presence-module/blob/main/Firmware/ESPHome/canopy.factory.yaml
```
