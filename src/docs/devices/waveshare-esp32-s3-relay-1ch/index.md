---
title: Waveshare ESP32-S3-Relay-1CH
date-published: 2026-12-29
type: relay
standard: global
board: esp32
project-url: https://www.waveshare.com/esp32-s3-relay-1ch.htm
---

![Waveshare ESP32-S3-Relay-1CH](product.jpg "Waveshare ESP32-S3-Relay-1CH")

## Product description

The Waveshare ESP32-S3-Relay-1CH is an industrial single-channel Wi-Fi relay
module built on an ESP32-S3 (ESP32-S3R8, 16 MB flash and 8 MB octal PSRAM).
It combines one 10 A relay, an isolated RS485 interface, an on-board RTC and a
5 V USB-C or screw-terminal power input in a rail-mounted enclosure.

- **Microcontroller**: ESP32-S3-WROOM-1U (ESP32-S3R8), 16 MB QIO flash, 8 MB octal PSRAM
- **Wireless**: 2.4 GHz Wi-Fi (802.11 b/g/n) and Bluetooth 5 (LE), u.FL antenna connector
- **Relay**: 1 channel, 1NO contact, ≤10 A 250 V AC or ≤10 A 30 V DC, optocoupler isolation
- **RS485**: isolated SP3485 transceiver on a screw terminal, TVS/surge protection, 120 Ω jumper
- **Power**: 5 V DC via USB Type-C (power, USB communication, firmware download) or screw terminal
- **Other**: PCF85063 RTC on I²C, PWR / Relay / RS485 LEDs, rail-mounted case (91.6 × 23.3 × 58.7 mm)

More information:

- [Waveshare product page](https://www.waveshare.com/esp32-s3-relay-1ch.htm)
- [Waveshare wiki](https://www.waveshare.com/wiki/ESP32-S3-Relay-1CH)
- [Schematic (PDF)](https://files.waveshare.com/wiki/ESP32-S3-Relay-1CH/ESP32-S3-Relay-1CH-schematic.pdf)

## GPIO Pinout

| Function | GPIO | Notes |
|----------|------|-------|
| Relay CH1 | GPIO47 | 1NO contact, ≤10 A 250 V AC / ≤10 A 30 V DC |
| RS485 TX | GPIO17 | SP3485 DI |
| RS485 RX | GPIO18 | SP3485 RO |
| RS485 DE/RE | GPIO21 | Direction control (high = transmit); must be driven by the UART |
| RTC SCL | GPIO38 | PCF85063 on-board RTC (0x51) |
| RTC SDA | GPIO39 | PCF85063 on-board RTC (0x51) |
| USB D- / D+ | GPIO19 / GPIO20 | Native USB on the Type-C port |
| BOOT | GPIO0 | BOOT button |
| SH1.0 connector | GPIO1 / GPIO2 | External expansion header (GND, 3V3, GPIO2, GPIO1) |

The RS485 transceiver does not tie its DE/RE pin high, so the UART has to
drive GPIO21 (in ESPHome: `flow_control_pin: GPIO21`). The 120 Ω termination
resistor is off by default and enabled with its jumper when the board is at
the end of the bus.

![Waveshare ESP32-S3-Relay-1CH pinout](pinout.webp "ESP32-S3-Relay-1CH pinout diagram")

## Interfaces

| Connector / Indicator | Pins | Description |
|-----------------------|------|-------------|
| Power terminal | VCC, GND | 5 V DC input (5 V only) |
| USB Type-C | — | 5 V power, native USB and firmware download |
| SH1.0 connector | GND, 3V3, GPIO2, GPIO1 | 3.3 V output and two ESP32-S3 GPIOs |
| RS485 terminal | A+, B- | Isolated RS485 bus, 120 Ω termination jumper |
| Relay terminal | COM, NO | 1NO volt-free contact, ≤10 A 250 V AC / 30 V DC |
| LEDs | — | PWR (red); Relay (on when NO closed); RS485 (green TX, blue RX) |

![Waveshare ESP32-S3-Relay-1CH interfaces](interfaces.webp "ESP32-S3-Relay-1CH terminals and indicators")

## Basic Config

The configuration below covers the board hardware: flash and PSRAM settings,
the I²C RTC, the relay and the isolated RS485 port set up as a Modbus RTU bus
at 38400 8N1. Add your own Wi-Fi credentials, `api:` and `ota:` before
flashing.

```yaml file=config.yaml
```

## Example: Swegon CASA R5H over RS485

The RS485 port can drive any Modbus RTU device. As a real-world example, the
Swegon CASA-series ventilation units use their own Smart Modbus register map
at 38400 8N1 with unit address `0x10`. The file below adds a Modbus controller
and three sensors on top of the base configuration:

```yaml file=swegon-r5h.yaml
```

References:

- [Swegon CASA ventilation unit with ESPHome](https://community.home-assistant.io/t/swegon-casa-ventilation-unit-with-esphome/446445)
- [Swegon Smart Modbus register list (PDF)](https://www.swegon.com/siteassets/_product-documents/home-ventilation/control-equipment/_fi/smartmodbusregisterfull.pdf)
