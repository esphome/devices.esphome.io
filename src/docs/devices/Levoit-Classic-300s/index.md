---
title: "Levoit Classic 300S"
date-published: 2026-12-12
type: misc
standard: eu
board: esp32
difficulty: 4
project-url: https://github.com/tuct/levoit/tree/main/devices/levoit-classic-300s
---

## Description

A 6 L ultrasonic humidifier with a humidity and temperature sensor, nine mist levels
and a night light. The Wi-Fi module and the humidifier's own control MCU are separate
chips joined by a 9600 8N1 UART link. This page adds an ESP32-C3 of your own on that
link and holds the original module in reset, so nothing is removed and the change is
reversible. The [`levoit`](https://github.com/tuct/levoit/tree/main/components/levoit)
external component speaks the MCU's binary protocol.

Tested on an EU unit (board `NYD 300-3(EUOH32)-UV`, MCU firmware 1.0.25) with a Seeed
XIAO ESP32-C3. Reflashing the stock module (an ESP32-C3-SOLO-1 on this unit, an
ESP32-SOLO-1C on older ones) is untested.

Manufacturer: [Levoit](https://www.levoit.com)

## Features

* Humidifier as a fan entity: power, mist level 1–9 and Manual / Sleep / Auto presets
* Target humidity, 30–80 %, in Auto and Sleep
* Auto Off switch — stops misting once the target is reached
* Night Light select — off / 50 % / 100 %
* Display switch
* Humidity, temperature and running mist level sensors
* Water Tank Empty, Tank Removed, Humidifying, Target Reached and Fault binary sensors
* Run timer in minutes, kept on the ESP as the stock firmware does
* MCU and ESP firmware version, model and error text sensors

## Wiring

> **Unplug the unit before opening it.** The base holds the mains power board.

Five connections on the module carrier: 3.3 V, GND, the two MCU UART lines, and the
original module's `EN` to GND to park it. The device
[guide](https://github.com/tuct/levoit/tree/main/devices/levoit-classic-300s) has
photos of the carrier pads and the wired unit.

![Wiring for a Seeed XIAO ESP32-C3](./wiring-xiao-c3.jpg "Wiring for a Seeed XIAO ESP32-C3")

### GPIO Pinout

| Board point | Seeed XIAO ESP32-C3 | Function |
|-------------|---------------------|----------|
| Q2's single pin (module pin 27) | `D3` (`GPIO5`) | UART RX — MCU TX to ESP RX, **through a divider** |
| The via left of Q1 (module pin 28) | `D2` (`GPIO4`) | UART TX — ESP TX to MCU RX |
| Pad 1 | `3V3` | 3.3 V |
| Pad 2 | `GND` | Ground |
| Pad 3 (`EN`) | — | Tie to pad 2 to park the original module |

Pads are numbered 1–6 from the left with the antenna up. The MCU link is 9600 8N1.

**The MCU's TX line is above the ESP32's 3.6 V limit** (about 4 V idle, 4.35 V high).
Put 10 kΩ in the wire to the XIAO's RX and 27 kΩ from RX to GND; the TX line needs no
divider. Aim for 2.6 to 3.4 V at RX at idle.

## Basic Configuration

> The configuration below is hardware-only, which is what this site's pages carry.
> It has no `wifi:` credentials and no `api:` or `ota:` blocks, so add your own before
> flashing — without them the device will not reach Home Assistant or accept OTA
> updates.

```yaml file=config.yaml
```

## Details and instructions

Full teardown, board photos, UART level measurements and the complete entity list:
[tuct/levoit — Levoit Classic 300S](https://github.com/tuct/levoit/tree/main/devices/levoit-classic-300s).
