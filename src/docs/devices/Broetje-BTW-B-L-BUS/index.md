---
title: Brötje BTW B Heat Pump Water Heater (L-BUS reader)
date-published: 2026-12-29
type: sensor
standard: eu
board: esp32
project-url: https://github.com/BOFH90/esphome-broetje-btw
difficulty: 4
---

A read-only reader for the internal L-BUS (CANopen, 1000 kbit/s) of Brötje BTW B heat pump water heaters
(BTW 200 B / BTW 250 B, control board CU-HW-01, BDR Thermea). An ESP32 with an SN65HVD230 transceiver is
connected to the free L-BUS socket X7 and decodes what the control panel polls from the board: tank
temperature, fill level, available showers, DHW setpoint, appliance status and whether the PV input is active.

The transceiver's TX input is tied to 3V3 and the CAN controller runs in `LISTENONLY` mode, so the ESP32 never
transmits. Hardware details, the decoded object dictionary and bus captures are in the
[project repository](https://github.com/BOFH90/esphome-broetje-btw).

Work on the board only with the appliance disconnected from mains. The refrigerant is R290 (propane).
X7 is on the low-voltage side of the board (230 V section separated by transformer and optocouplers). The
SN65HVD230 module is not isolated, so the ESP32 shares GND with the board: power it from its own USB supply
without protective earth and do not connect it to an earthed PC while it is wired to the bus (flash it first, then
use OTA). For a permanent installation an isolated transceiver (e.g. ISO1050 or ADM3053) is the safer choice.

## Wiring

![Location and pinout of X7 on the CU-HW-01 board](x7-location.webp "X7 on the CU-HW-01 board")

![Wiring of ESP32, SN65HVD230 and X7](wiring.webp "Wiring")

Remove the 120 Ω termination resistor on the SN65HVD230 module; the bus is already terminated.

| X7 pin (left to right) | Signal | Connect to |
| ---------------------- | ------ | ------------------------- |
| 1 | CAN-H | module CANH |
| 2 | CAN-L | module CANL |
| 3 | 5 V | do not connect |
| 4 | GND | module GND and ESP32 GND |
| 5 | 24 V | do not connect |

| SN65HVD230 module | ESP32 |
| ----------------- | ------------------------------------ |
| 3V3 | 3V3 |
| GND | GND |
| CRX | GPIO21 |
| CTX | 3V3 (makes transmitting impossible) |

## GPIO Pinout

| Pin | Function |
| ------ | -------------------------------------- |
| GPIO21 | CAN RX (from SN65HVD230 CRX) |
| GPIO22 | CAN TX (not connected) |
| GPIO2 | on-board LED, blinks on bus problems |

## Configuration

Tank temperature top, ambient air and evaporation temperature are only on the bus while the corresponding menu
is open on the control panel; they are available as optional sensors of the component.

```yaml file=config.yaml
```
