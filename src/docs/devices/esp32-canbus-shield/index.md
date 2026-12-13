---
title: ESP32 CAN Bus Shield (Hoval TopTronic)
date-published: 2026-12-13
type: misc
standard: global
board: esp32
difficulty: 4
project-url: https://github.com/nliaudat/esp_canbus
---

A DIY carrier board that turns an ESP32 DevKit into a CAN bus node. It was
made for Hoval HomeVent ventilation units and other Hoval TopTronic devices, and works
on other CAN buses too.

![Rendering of the CAN bus shield](board.png "CAN bus shield")

## Features

- Socket headers for 900 mil or 1000 mil wide ESP32 DevKits (ESP32-WROOM-32D, or 32U for
  an external antenna)
- SN65HVD230 3.3 V CAN transceiver
- Two RJ45 connectors (in and out) to daisy-chain the bus
- Powered from the 12 V bus line through an AMS1117-3.3 regulator
- Jumper for the 120 Ω termination resistor
- Full pin headers for extensions and debugging
- [3D printed enclosure](https://github.com/nliaudat/esp_canbus/tree/main/3d_printed_enclosure);
  the board also fits in an 86 x 86 mm electrical box

The [schematic](https://github.com/nliaudat/esp_canbus/blob/main/pcb/Schematic.pdf) is
in the project repository.

## Pinout

### CAN transceiver

| ESP32 pin | Function                  |
| --------- | ------------------------- |
| GPIO22    | CAN TX (transceiver `D`)  |
| GPIO21    | CAN RX (transceiver `R`)  |

### RJ45 connectors

| RJ45 pin | Function                |
| -------- | ----------------------- |
| 1        | CAN H                   |
| 2        | CAN L                   |
| 3, 7     | GND                     |
| 4, 5, 6  | Passed from in to out   |
| 8        | 12 V                    |

## Installation

![Board connected behind a Hoval room control unit](wiring.jpg "Wiring behind the room control unit")

1. Plug the ESP32 DevKit into the headers, following the `antenna` marking on the board.
2. Add [`wifi:`](https://esphome.io/components/wifi/) and
   [`ota:`](https://esphome.io/components/ota/) to the configuration below, plus
   [`api:`](https://esphome.io/components/api/) for Home Assistant. Then flash the DevKit
   over USB. Later updates can be done over Wi-Fi.
3. Connect the bus cable to the RJ45 input and, if the bus continues, the next device to
   the output.
4. Fit the termination jumper only if the board is at one end of the bus.

The board takes its power from the bus. To use an external 3.3 V supply instead, cut the
`3v3 cutout` bridge first.

Check the pinout against your own installation before plugging the board in. It puts the
bus 12 V line on the regulator.

## Hoval TopTronic

The configuration below uses the `toptronic` component proposed in
[ESPHome pull request #20900](https://github.com/esphome/esphome/pull/20900). The pull
request is not merged yet, so the component is loaded with `external_components` and may
still change.

The Hoval bus runs at 50 kbit/s. Set one `toptronic` entry per device on the bus, with
its type and address. The addresses are shown in the maintenance menu of the room
control unit. The component creates the entities from presets in English, German,
French or Italian.

Some of these entities change settings of your heating or ventilation system. Check a
value in Home Assistant against the room control unit before writing to it.

## Basic Configuration

```yaml file=config.yaml
```

The [project repository](https://github.com/nliaudat/esp_canbus/tree/next/esphome) has a
fuller configuration with more device types, debug switches and diagnostics.

## Other CAN buses

Remove the `external_components` and `toptronic` sections, then set `bit_rate` to the
speed of your bus. See the [CAN bus component](https://esphome.io/components/canbus/).
