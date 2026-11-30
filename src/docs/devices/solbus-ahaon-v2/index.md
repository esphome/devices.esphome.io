---
title: SolBus Ahaon V2 (Resol VBus)
date-published: 2026-11-30
type: sensor
standard: global
board: esp32
project-url: https://github.com/solbusie/resol-vbus-esphome
difficulty: 2
---

## Overview

The SolBus Ahaon is a small board with an ESP32-C3 and a Resol VBus receiver on the same PCB.
It reads Resol / DeltaSol solar and heating controllers (and rebadges such as Viessmann Vitosolic,
Sonnenkraft and Oventrop "S-Bus") using ESPHome's [VBus component](https://esphome.io/components/vbus/).

It is receive-only: it listens to the bus and never writes to the controller.

- ESP32-C3-MINI-1, native USB-C for power and flashing
- 2-pin screw terminal for the VBus wires (polarity doesn't matter)
- VBus RX on GPIO3. On V2 the signal is already inverted in hardware,
  so no `inverted: true` is needed (V1 boards need it).
- Status LED on GPIO10
- 50 × 35 mm, 2 mounting holes

The board ships without firmware. Flash ESPHome over USB-C.

## Wiring

![SolBus Ahaon V2 wiring](wiring.png "Controller VBus terminals to the screw terminal")

Connect only the two VBus wires to the controller's VBus terminals.
Switch the controller off before opening its terminal cover.

## GPIO Pinout

| Pin    | Function          |
| ------ | ----------------- |
| GPIO3  | VBus RX (UART)    |
| GPIO10 | Status LED        |

## Configuration

This example decodes a Resol DeltaSol BS/2 HE with a custom config. For controllers ESPHome supports
natively (BS Plus, BS 2009, BS/2, C, CS2, CS4, CS Plus), replace the `sensor:` block with the matching
`model:` and the sensors you want. More confirmed configs (including the DeltaSol SLL, BS/4 V2 and
DeltaTherm HC mini) are in the [project repository](https://github.com/solbusie/resol-vbus-esphome).

```yaml file=config.yaml
```
