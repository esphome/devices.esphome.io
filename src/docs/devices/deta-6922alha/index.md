---
title: DETA 6922ALHA
date-published: 2026-12-16
type: plug
standard: au
board: esp8266
difficulty: 5
project-url: https://detaelectrical.com.au/products/deta-grid-smart-double-powerpoint-large-format
---

## Overview

![DETA Grid Connect Smart Double Power Point Large Format 6922ALHA](deta-6922alha.jpg "DETA 6922ALHA")

The DETA 6922ALHA (Grid Connect Smart Double Power Point, Large Format) is an AU/NZ double power point with a
button for each socket and energy monitoring.
See the [DETA product page](https://detaelectrical.com.au/products/deta-grid-smart-double-powerpoint-large-format).
It ships with a Tuya CB2S module (BK7231N), which is replaced here with an ESP-02S (ESP8285) module that fits
the same footprint. The energy meter is an HLW8032, read over UART with the `cse7766` component.

## GPIO Pinout

| CB2S pin  | ESP-02S GPIO | Function                                      |
| --------- | ------------ | --------------------------------------------- |
| P6        | GPIO13       | Relay 1 (left socket)                         |
| P26       | GPIO14       | Relay 2 (right socket)                        |
| P7        | GPIO4        | Button 1 (left)                               |
| P24       | GPIO12       | Button 2 (right)                              |
| P8        | GPIO5        | Wi-Fi LED (active low)                        |
| P10 (RX1) | GPIO3 (RX)   | HLW8032 energy meter (4800 baud, even parity) |

## Module Swap

The power point must be disconnected from mains before it is opened.

1. Flash the ESP-02S with ESPHome using a USB-serial adapter before soldering it in: 3.3 V supply and logic, with
   GPIO0 held low at power-up to enter flashing mode. Once fitted, the module's RX pin (GPIO3) is connected to the
   HLW8032 energy meter, which can interfere with serial flashing. Later updates can be done over the air.
2. Remove the two screws holding on the blue PCB cover.
3. Desolder the CB2S module and replace it with the ESP-02S, soldering it to the same pads.

![ESP-02S module fitted in place of the CB2S](deta-6922alha-module-installed.jpg "ESP-02S module fitted")

![Solder pads for the Wi-Fi module](deta-6922alha-module-pads.jpg "Module solder pads")

## Notes

- The serial logger is disabled (`baud_rate: 0`) because the UART RX pin is used by the energy meter.
- `early_pin_init: false` stops the relays flicking during reboots and OTA updates.
- The `multiply: 1.88` filters are the HLW8032 voltage divider factor. Calibrate them against a known meter.
- Buttons: pressing a button while its socket is off turns it on. Turning a socket off needs the button held for 2
  seconds, and a 2-second hold always leaves the socket off; a short tap while the socket is on does nothing. This is
  deliberate: the buttons are easy to knock, for example when the power point is mounted under a desk, and a stray tap
  should not cut power to whatever is plugged in. To make a tap toggle the socket instead, replace the `on_press`
  automation with `switch.toggle`.

## Basic Configuration

```yaml file=config.yaml
```
