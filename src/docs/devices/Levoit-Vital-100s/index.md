---
title: "Levoit Vital 100S"
date-published: 2026-09-11
type: misc
standard: eu, us, uk
board: esp32
difficulty: 3
project-url: https://github.com/tuct/levoit/tree/main/devices/levoit-vital100s
---

## Description

A smart air purifier with four fan speeds, a PM1003 particulate sensor and a Pet
preset, rated at 221 m³/h. The Wi-Fi module and the purifier's own control MCU are
separate chips joined by a 115200 8N1 UART link, so flashing ESPHome onto the stock
Wi-Fi ESP32 keeps every hardware function working — the
[`levoit`](https://github.com/tuct/levoit/tree/main/components/levoit) external
component speaks the MCU's binary protocol.

Tested against MCU firmware 1.0.5. The stock module is an ESP32-C3-SOLO-1.

Manufacturer: [Levoit](https://www.levoit.com)

## Features

* Fan with 4 speeds and Manual / Auto / Sleep / Pet presets
* Auto Mode select — Default / Quiet / Room Size
* Auto Mode Room Size number, 9–52 m² — the value the MCU reports
* Auto Mode Room Size Preset number, 9–52 m² — the remembered target actually sent when
  Room Size is selected, since the reported value reads 0 under Default/Quiet
* Efficiency counter sensor and a remaining high-fan-time text sensor for Room Size mode
* Display, Child Lock and Light Detect switches — the last auto-dims the display in the dark
* PM2.5 and AQI sensors
* Current CADR sensor in m³/h, updated every 5 s
* Filter life remaining sensor and a Filter Low binary sensor that trips under 5 %
* Configurable filter lifetime in months, with a counter reset button
* Run timer in minutes
* MCU firmware version and error-status text sensors

## Flashing

The top cover pries off to expose the PCB — no screws to start with. The device
[guide](https://github.com/tuct/levoit/tree/main/devices/levoit-vital100s) walks through opening
the case without breaking the hooks, the UART pad locations, and the alternative of
wiring in a replacement ESP32 rather than reflashing the original.

### GPIO Pinout

The stock module is an ESP32-C3-SOLO-1.

| Pin | Function |
|-----|----------|
| `GPIO18` | UART RX — MCU TX to ESP RX, module pin 27 (test pad TP64, TP54 on some boards) |
| `GPIO19` | UART TX — ESP TX to MCU RX, module pin 28 (test pad TP57) |
| `TXD0` / `RXD0` | Flashing UART, on the debug header |
| `IO0` | Debug header pin 6; hold to GND while powering on to enter the bootloader |

The MCU link is 115200 8N1. GPIO18 / GPIO19 are the C3's USB pins, so ESPHome warns
that USB-Serial-JTAG uses them; that is expected here.

Take a backup of the stock firmware before writing anything over it.

## Basic Configuration

> The configuration below is hardware-only, which is what this site's pages carry.
> It has no `wifi:` credentials and no `api:` or `ota:` blocks, so add your own before
> flashing — without them the device will not reach Home Assistant or accept OTA
> updates.

```yaml file=config.yaml
```

## Details and instructions

Full teardown, PCB photos, wiring and the complete entity list:
[tuct/levoit — Levoit Vital 100S](https://github.com/tuct/levoit/tree/main/devices/levoit-vital100s).
