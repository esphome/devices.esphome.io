---
title: Vaillant 7-8-9 Room Controller (DIY)
date-published: 2026-12-16
type: misc
standard: eu
board: esp32
project-url: https://github.com/The-BlackJack/vaillant-789-thermostat
made-for-esphome: false
difficulty: 4
---

![Controller on the wall](wall.jpg "Replaces the calorMATIC 332 on the wall")

## Description

DIY wall controller for older Vaillant gas boilers that have no eBUS but the
analog **7-8-9 interface** for modulating room controllers (e.g. atmoTEC /
turboTEC with calorMATIC 330/332). It replaces the old controller on the wall,
is powered from terminal 8 (~24 V) and sets the flow temperature continuously by
pulling terminal 7 down (PWM → optocoupler → RC filter → op-amp).

- ESP32-C3 SuperMini, Waveshare 2.9" e-paper, SHT31-D, EC11 rotary encoder with push button
- Hardware fail-safe: if the ESP has no power or is not running (reset, boot, not yet flashed),
  the optocoupler is off, terminal 7 is released and the boiler follows its own knob.
  A firmware hang with the PWM still running is not covered by this circuit.
- Modes: room control (PID climate entity), radiator demand (Home Assistant blueprint),
  manual flow temperature, calibration; away/eco, boost, summer mode with frost protection
- Room page: shows up to 4 radiator thermostats, knob changes their setpoints, long press switches them on/off
- Watchdog: without data from Home Assistant for 15 min it regulates by its own sensor
- THT PCB (Gerbers), SMD variant, perfboard layout and 3D-printed enclosure in the repo

Firmware, blueprint, browser flasher and docs (German):
<https://github.com/The-BlackJack/vaillant-789-thermostat>

⚠️ There is 230 V next to the 7-8-9 terminals inside the boiler. Only work on it with the breaker off.

## GPIO Pinout

| Pin    | Function                                   |
| ------ | ------------------------------------------ |
| GPIO3  | PWM to optocoupler (terminal 7 control)    |
| GPIO8  | I2C SDA (SHT31-D)                          |
| GPIO9  | I2C SCL (SHT31-D)                          |
| GPIO4  | E-paper CLK                                |
| GPIO6  | E-paper DIN                                |
| GPIO7  | E-paper CS                                 |
| GPIO5  | E-paper DC                                 |
| GPIO10 | E-paper RST                                |
| GPIO1  | E-paper BUSY                               |
| GPIO21 | Encoder A                                  |
| GPIO20 | Encoder B                                  |
| GPIO0  | Encoder push button                        |

## Installation

Flash from the browser (ESP Web Tools, Wi-Fi via Improv or fallback hotspot):
<https://the-blackjack.github.io/vaillant-789-thermostat/>
The device is then discovered by Home Assistant and can be adopted in the ESPHome
Device Builder; updates come via the `http_request` update entity.

## Configuration

Hardware configuration (pins, display, sensor, encoder, PWM output):

```yaml file=config.yaml
```

The complete firmware (all modes, Home Assistant entities, boiler control,
display pages) is a package with substitutions for board and pins:

```yaml url=https://github.com/The-BlackJack/vaillant-789-thermostat/blob/main/vaillant-regler-factory.yaml
```

## Images

![Side view](side.jpg "2.9 inch e-paper and push knob")
![PCB](pcb.png "THT board")
![Display states](display-states.png "Display states (simulated)")
![Enclosure](enclosure.png "3D-printed enclosure")
