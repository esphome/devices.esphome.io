---
title: Underfloor Heating Controller
date-published: 2026-12-13
type: misc
standard: global
board: esp32
difficulty: 2
project-url: https://github.com/nliaudat/esp32_8ch_motor_shield
---

![3D render of the v61 board](board-v61.jpg "Underfloor Heating Controller v61")

## Description

Open hardware shield that drives eight DC motors, or four stepper motors, from an ESP32. It was designed as a floor
heating controller for proportional valve actuators such as the Homematic IP HmIP-VDMOT, and can replace a
Homematic IP floor heating actuator.

- Takes either an ESP32-WROOM-32D development board (38 pins) or an ESP32-C3 SuperMini
- Eight H-bridge channels (L9110S) controlled through two 74HC595 shift registers
- Back-EMF sensing to detect when a motor reaches its end stop
- Two 1-Wire connectors, for example for DS18B20 supply and return temperatures
- Powered over USB-C, or from 5-12 V through a screw terminal

This page describes board revision v61. No soldering is needed: order the PCB with its components assembled from
the published Gerber, BOM and placement files (for example at JLCPCB), plug in the ESP32 or ESP32-C3 board and print
the enclosure.

## Links

- [Hardware repository](https://github.com/nliaudat/esp32_8ch_motor_shield)
- [Production files](https://github.com/nliaudat/esp32_8ch_motor_shield/releases)
- [Build guide](https://github.com/nliaudat/esp32_8ch_motor_shield/blob/main/HOWTO_get_going_as_floor_heating_controller.md)
- [Floor heating firmware](https://github.com/nliaudat/floor-heating-controller)
- [Generic motor controller firmware](https://github.com/nliaudat/esphome-8-ch-motor-controller)

## GPIO Pinout

| Function                      | ESP32  | ESP32-C3 SuperMini |
| ----------------------------- | ------ | ------------------ |
| Shift register data (SER)     | GPIO16 | GPIO21             |
| Shift register clock (SRCLK)  | GPIO5  | GPIO10             |
| Shift register latch (RCLK)   | GPIO17 | GPIO20             |
| Back-EMF, channels 1 and 2    | GPIO36 | GPIO0              |
| Back-EMF, channels 3 and 4    | GPIO39 | GPIO1              |
| Back-EMF, channels 5 and 6    | GPIO34 | GPIO3              |
| Back-EMF, channels 7 and 8    | GPIO35 | GPIO4              |
| 1-Wire bus                    | GPIO23 | GPIO6              |
| Status LED                    | GPIO2  | GPIO8 (inverted)   |

## Shift Register Outputs

| Channel | 1    | 2    | 3    | 4    | 5    | 6      | 7      | 8      |
| ------- | ---- | ---- | ---- | ---- | ---- | ------ | ------ | ------ |
| IA      | 0    | 2    | 4    | 6    | 8    | 10     | 12     | 14     |
| IB      | 1    | 3    | 5    | 7    | 9    | 11     | 13     | 15     |

On boards v61 and newer, IA opens the valve. IA and IB are swapped compared with earlier revisions.

## Flashing

Flash the ESP32 or ESP32-C3 board over USB before plugging it into the shield, holding the boot button while the serial
connection starts. Later updates can be done over the air.

## ESP32 Configuration

The configuration below exposes the hardware of revision v61 with an ESP32 board. Its motor switches have no automatic
stop: turn a switch off once the motor has finished, or add the cover configuration below.

```yaml file=config.yaml
```

## ESP32-C3 SuperMini Configuration

Use this instead when the shield carries an ESP32-C3 SuperMini.

```yaml file=config-esp32-c3.yaml
```

## Valve Covers

This adds one cover per channel on either board, which stops when the back-EMF voltage shows that the motor has
stalled, or after 65 seconds. The stall voltage is ignored for the first second after a motor starts. The raw motor
switches are hidden, so that motors are only driven through the covers. Check the stall voltage with your actuators
before leaving them unattended.

Load it as a package together with the configuration for your board, for example:

```yaml inline
packages:
  board: !include config.yaml
  covers: !include covers.yaml
```

```yaml file=covers.yaml
```

For temperature control, calibration and valve maintenance, use the
[floor heating firmware](https://github.com/nliaudat/floor-heating-controller).
