---
title: "Levoit OasisMist 450S"
date-published: 2026-12-12
type: misc
standard: eu
board: esp32
difficulty: 4
project-url: https://github.com/tuct/levoit/tree/main/devices/levoit-oasismist-450s
---

## Description

A warm- and cool-mist ultrasonic humidifier with nine mist levels, three warm mist
levels, an RGB night light and a humidity and temperature sensor. The Wi-Fi module and
the humidifier's own control MCU are separate chips joined by a 9600 8N1 UART link.
This page adds an ESP32-C3 of your own on that link and holds the original module in
reset, so nothing is removed and the change is reversible. The
[`levoit`](https://github.com/tuct/levoit/tree/main/components/levoit) external
component speaks the MCU's binary protocol.

Tested on an EU unit (`LUH-O451S-WEU`, board `CB-LV450S V1.5`, MCU firmware 1.0.21)
with a Seeed XIAO ESP32-C3. Reflashing the stock ESP32-SOLO-1C is untested.

Manufacturer: [Levoit](https://www.levoit.com)

## Features

* Humidifier as a fan entity: power, mist level 1–9 and Manual / Auto presets
* Warm mist level, 0–3
* Target humidity, 40–80 %
* Auto Off switch — in Auto, stops misting once the target is reached
* RGB night light
* Display switch
* Humidity, temperature and running mist level sensors
* Water Tank Empty, Tank Removed, Humidifying and Target Reached binary sensors
* Run timer in minutes, kept on the ESP as the stock firmware does
* MCU and ESP firmware version and model text sensors

## Wiring

> **Unplug the unit before opening it.** The board carries mains power.

Five connections on the control board: 3.3 V, GND, the two MCU UART lines (taps of
the original module's GPIO16 and GPIO17), and the original module's `EN` to GND to
park it. The device
[guide](https://github.com/tuct/levoit/tree/main/devices/levoit-oasismist-450s) has
photos of the measured points and of a XIAO fitted in the base.

![Wiring for a Seeed XIAO ESP32-C3](./wiring-xiao-c3.jpg "Wiring for a Seeed XIAO ESP32-C3")

### GPIO Pinout

| Board point | Seeed XIAO ESP32-C3 | Function |
|-------------|---------------------|----------|
| The original's GPIO16 tap | `D3` (`GPIO5`) | UART RX — MCU TX to ESP RX |
| The original's GPIO17 tap | `D4` (`GPIO6`) | UART TX — ESP TX to MCU RX |
| `JR6` | `3V3` | 3.3 V |
| `JR3` | `GND` | Ground |
| `EN` pad, the round test pad below `JR3` | — | Tie to GND to park the original module |

The MCU link is 9600 8N1. Do not plug the XIAO's USB in while it is fed from `JR6`.

## Basic Configuration

> The configuration below is hardware-only, which is what this site's pages carry.
> It has no `wifi:` credentials and no `api:` or `ota:` blocks, so add your own before
> flashing — without them the device will not reach Home Assistant or accept OTA
> updates.

```yaml file=config.yaml
```

## Details and instructions

Full teardown, board photos, the measured points and the complete entity list:
[tuct/levoit — Levoit OasisMist 450S](https://github.com/tuct/levoit/tree/main/devices/levoit-oasismist-450s).
