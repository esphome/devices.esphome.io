---
title: Rotenso Windmi Heat Pump (Modbus)
date-published: 2026-12-03
type: misc
standard: eu
board: esp32
difficulty: 3
project-url: https://github.com/tvofi/esphome-heating-monitor
---

## Overview

The Rotenso Windmi is an air-to-water monoblock heat pump built on a GCHV / Giwee controller. It has an RS485
Modbus RTU port on terminals **A**, **B** and **E** of the unit (9600 baud, 8N1, slave address 11 by default).

This page describes an ESP32 DevKitC with a TTL to RS485 adapter that reads the heat pump over Modbus and can
change its mode, setpoints and heating curve. The same ESP32 also reads three local sensors that are optional:

- a YF-B10 turbine flow sensor on the heating circuit
- a type K thermocouple in a flue through a MAX6675 amplifier
- two DS18B20 probes (buffer tank and floor heating return)

The register map comes from the Modbus table in the Rotenso Windmi installation manual. The full build guide,
with parts list, installation, commissioning, DIP switch notes and troubleshooting, is in the
[project repository](https://github.com/tvofi/esphome-heating-monitor).

The configuration is experimental and was written with AI assistance. Writing heat pump registers changes how
the unit runs and may affect its warranty: keep to the ranges in the manufacturer's manual.

### Tested on hardware

Tested on one installation, an ESP32 DevKit (`esp32dev`) with the hardware listed below. Rows marked "No"
follow the Modbus table in the manufacturer's manual and have not been written on a unit.

| Part | File | Tested on hardware |
|---|---|---|
| Read-only registers (temperatures, pressures, compressor, status) | config.yaml | Yes |
| DS18B20 local sensors and calibration | config.yaml | Yes |
| Thermal power and status decoding | derived-sensors.yaml | Yes |
| Power on/off and operating mode | controls.yaml | Yes |
| Water setpoint | controls.yaml | Yes |
| Hot water setpoint | controls.yaml | Yes |
| Modes 3-5 (own-brand units only) | controls.yaml | No, from the manual |
| Other selects (occupancy, control source, regulation, backup heat sources, curves, discrete inputs/outputs) | controls.yaml | No, from the manual |
| Occupied/unoccupied/eco water setpoints and offsets, delta-T | controls.yaml | No, from the manual |
| Day schedules | controls.yaml | No, from the manual |
| Room air side | controls.yaml | No, from the manual |
| Custom curves | controls.yaml | No, from the manual |
| Hot water eco and anti-legionella setpoints and times | controls.yaml | No, from the manual |
| Night mode times, backup heat, limits | controls.yaml | No, from the manual |
| Hot water priority and forced discrete outputs | controls.yaml | No, from the manual |

## Hardware

| Part                           | Purpose                                         |
| ------------------------------ | ----------------------------------------------- |
| ESP32 DevKitC (38 pins)        | Controller, on a screw-terminal carrier board   |
| TTL to RS485 module, 3.3 V     | Modbus link with automatic direction control    |
| MAX6675 module + type K probe  | Flue gas temperature (optional)                 |
| 2 x DS18B20 waterproof probe   | Tank and return temperatures (optional)         |
| YF-B10 flow sensor             | Heating circuit flow (optional)                 |
| 4.7 kΩ, 10 kΩ and 20 kΩ        | 1-Wire pull-up and 5 V to 3.3 V pulse divider   |

The carrier board breaks every pin out to a screw terminal, so no soldering is needed.

## GPIO pinout

| Pin    | Function                                                        |
| ------ | --------------------------------------------------------------- |
| GPIO17 | UART TX to RS485 module TXD (swap with RX if there is no reply) |
| GPIO16 | UART RX from RS485 module RXD                                   |
| GPIO18 | SPI clock to MAX6675 SCK                                        |
| GPIO19 | SPI MISO from MAX6675 SO                                        |
| GPIO5  | MAX6675 chip select                                             |
| GPIO4  | 1-Wire data for both DS18B20 (4.7 kΩ pull-up to 3V3)            |
| GPIO27 | Flow sensor pulse (10 kΩ series, 20 kΩ to GND)                  |

The RS485 module's A and B go to the heat pump's A and B terminals over a twisted pair. The flow sensor is
powered from 5 V (VIN); everything else runs on 3.3 V.

![Wiring of the four devices to the ESP32 carrier terminals](wiring.png "Wiring")

## Configuration

`config.yaml` holds the hardware and the read-only heat pump registers. After the first boot, read the two
DS18B20 addresses from the log (the `one_wire` component lists every device it finds under `Found devices:`
in the boot-time configuration dump, kept by the `DEBUG` log level) and put them in the `tank_addr` and
`return_addr` substitutions.

`config.yaml` carries only the hardware. Add your own Wi-Fi credentials, `api:` and `ota:` in a separate file,
and give the fallback access point a password there (with `captive_portal:` if you want its setup page).

```yaml file=config.yaml
```

### Calculated sensors

Thermal output (flow × temperature difference) and readable text for the running mode, hot water mode, inverter
protection reason and Modbus parity.

```yaml file=derived-sensors.yaml
```

### Writable settings

Mode, setpoints, heating and cooling curves, hot water schedule, backup heat and discrete input and output
functions. Leave this file out if the ESP32 should only read.

```yaml file=controls.yaml
```

## Calibration

The flow conversion uses the YF-B10 nominal curve, f [Hz] = 6 × Q [L/min] − 8, set by the `flow_k` and
`flow_offset` substitutions. Compare against a known volume and adjust if needed.
