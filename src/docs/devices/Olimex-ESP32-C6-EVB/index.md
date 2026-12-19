---
title: Olimex ESP32-C6-EVB
date-published: 2026-12-19
type: relay
standard: global
board: esp32
difficulty: 2
project-url: https://www.olimex.com/Products/IoT/ESP32-C6/ESP32-C6-EVB/open-source-hardware
---

![Olimex ESP32-C6-EVB](olimex-esp32-c6-evb.jpg "Olimex ESP32-C6-EVB")

## Description

The Olimex ESP32-C6-EVB is an open source hardware evaluation board built around the ESP32-C6 (Wi-Fi 6, Bluetooth LE
and 802.15.4 for Thread / Zigbee). It has four 10A/240VAC relays, four opto-isolated inputs for DC voltages up to
30VDC, a user button, a user LED and two UEXT connectors for expansion modules.

The board is powered and flashed over USB-C, or powered from an 8-50VDC supply on the power jack. Schematics, the
user manual and example code are in the [Olimex GitHub repository](https://github.com/OLIMEX/ESP32-C6-EVB).

Each opto input has a `+` and `-` terminal and a status LED. A powered input pulls its GPIO LOW, so the
configuration below uses `inverted: true`. A 5VDC input was confirmed to trigger the optocoupler.

## GPIO Pinout

| Pin    | Function                            |
| ------ | ----------------------------------- |
| GPIO1  | Opto input IN1 (active LOW)         |
| GPIO2  | Opto input IN2 (active LOW)         |
| GPIO3  | Opto input IN3 (active LOW)         |
| GPIO15 | Opto input IN4 (active LOW)         |
| GPIO10 | Relay 1                             |
| GPIO11 | Relay 2                             |
| GPIO22 | Relay 3                             |
| GPIO23 | Relay 4                             |
| GPIO8  | User LED (green, active LOW)        |
| GPIO9  | User button BUT1 (active LOW)       |
| GPIO6  | UEXT I2C SDA                        |
| GPIO7  | UEXT I2C SCL                        |
| GPIO5  | UEXT UART TX                        |
| GPIO4  | UEXT UART RX                        |
| GPIO20 | UEXT SPI MISO                       |
| GPIO18 | UEXT SPI MOSI                       |
| GPIO19 | UEXT SPI CLK                        |
| GPIO21 | UEXT SPI CS                         |
| GPIO0  | EXT1 pin 5                          |
| GPIO16 | UART0 TX (EXT1 pin 8, ESP-PROG)     |
| GPIO17 | UART0 RX (EXT1 pin 9, ESP-PROG)     |

GPIO8, GPIO9 and GPIO15 are strapping pins. Avoid driving IN4 while the board resets.

## Basic Configuration

```yaml file=config.yaml
```
