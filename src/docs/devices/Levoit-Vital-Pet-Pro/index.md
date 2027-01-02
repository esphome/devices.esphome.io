---
title: "Levoit Vital Pet Pro"
date-published: 2026-12-12
type: misc
standard: eu
board: esp32
difficulty: 3
project-url: https://github.com/tuct/levoit/tree/main/devices/levoit-vital-pet-pro
---

## Description

An air purifier for homes with pets: three fan speeds, an Auto mode in three
strengths, PM2.5 and TVOC sensors, and a pre-filter it cleans itself. The Wi-Fi
module and the purifier's own control MCU are separate chips joined by a 115200 8N1
UART link, so flashing ESPHome onto the stock module keeps every hardware function
working. The [`levoit`](https://github.com/tuct/levoit/tree/main/components/levoit)
external component speaks the MCU's binary protocol, decoded from UART captures of
the stock firmware.

Tested on an EU unit (`LAP-P501S-WEU`, MCU firmware 1.0.01), both on its stock
ESP32-C3-SOLO-1 module and with a replacement ESP32 on the MCU link.

Manufacturer: [Levoit](https://www.levoit.com)

## Features

* Fan with 3 speeds and Manual / Sleep / Auto presets
* Auto Mode select — Quiet / Balanced / Performance
* PM2.5, AQI, TVOC and TVOC level sensors
* Self Clean switch for the pre-filter, with the time remaining and a Paused binary sensor
* Display, Child Lock and Mute switches
* Current CADR sensor
* Filter life remaining sensor and a Filter Low binary sensor
* Configurable filter lifetime in months, with a counter reset button
* Run timer in minutes, with the set and remaining time as text sensors
* MCU and ESP firmware version and model text sensors

## Flashing

The control board sits behind the back shell. The device
[guide](https://github.com/tuct/levoit/tree/main/devices/levoit-vital-pet-pro) has
photos of every step of the teardown, the `J10` header, and the alternative of wiring
in a replacement ESP32 rather than reflashing the original.

![Wiring for backing up or flashing the stock module over J10](./wiring-flash.jpg "Flashing over J10")

### GPIO Pinout

| Pin | Function |
|-----|----------|
| `GPIO18` | UART RX — MCU TX to ESP RX, module pin 27 |
| `GPIO19` | UART TX — ESP TX to MCU RX, module pin 28 |
| `TXD` / `RXD` | Flashing UART, on the `J10` header |
| `IO0` | `J10`; hold to GND while powering on to enter the bootloader |
| `EN` | `J10`; tap to GND to reset |

The MCU link is 115200 8N1. GPIO18 / GPIO19 are the C3's USB pins, so ESPHome warns
that USB-Serial-JTAG uses them; that is expected here, and the logger has no serial
output.

Take a backup of the stock firmware before writing anything over it.

## Basic Configuration

> The configuration below is hardware-only, which is what this site's pages carry.
> It has no `wifi:` credentials and no `api:` or `ota:` blocks, so add your own before
> flashing — without them the device will not reach Home Assistant or accept OTA
> updates.

```yaml file=config.yaml
```

## Details and instructions

Full teardown, board photos, the UART captures and the complete entity list:
[tuct/levoit — Levoit Vital Pet Pro](https://github.com/tuct/levoit/tree/main/devices/levoit-vital-pet-pro).
