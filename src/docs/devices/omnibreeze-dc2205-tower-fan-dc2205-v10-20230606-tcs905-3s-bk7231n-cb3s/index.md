---
title: OmniBreeze DC2205 Tower Fan
date-published: 2026-12-29
type: misc
standard: us
board: bk72xx
difficulty: 4
---

## Overview

The **OmniBreeze DC2205** (`DC2205-WIFI`) is a 4-speed oscillating tower fan using a **TuyaMCU** architecture.
This revision ships with a pluggable Wi-Fi daughterboard labeled **`DC2205 V1.0 2023.06.06`** carrying a
**`TCS905-3S`** module (standard 16-pin **BK7231N / CB3S** footprint).

- **Stock firmware observed:** `TuyaOS 2.3.3` (`key83r5jq9qqeaxt`, v`2.1.15`, `kv_protected`) — patched against
  `tuya-cloudcutter`, so **UART flashing is required**.
- **TuyaMCU product string:** `{"p":"c85duuajuaqjvjaj","v":"1.0.0","m":2,"n":1}`
- **UART bus:** `UART1` (`TX1` = `P11`, `RX1` = `P10`) @ **`9600` baud**

> **Note on hardware revisions:** Other OmniBreeze batches (e.g., `DC2205-WiFi V1.3`) use a different
> non-Tuya module (`UAM086` / `BK7238`). Verify your daughterboard is marked `TCS905-3S` before flashing.

## Flashing (UART)

![OmniBreeze DC2205 V1.0 TCS905-3S PCB](pcb.jpg)

Because the `TCS905-3S` lives on its own **unpluggable 4-pin JST daughterboard (`CN1`)**, disconnect it from
the fan's mainboard before flashing — you will **not** need to fight the fan MCU on `TX1`/`RX1`.

With the module facing you and the **PCB antenna on the right** (voltage regulator `AMS1117 3.3` on the left):

| Module Pad | CB3S Pin | Signal | USB-TTL Adapter |
| :--- | :---: | :--- | :--- |
| Top-left *(near `C3`/`C4`)* | **8** | `VCC` (3.3V) | `3V3` *(never 5V)* |
| Bottom-left *(near `C1`/`C2`)* | **9** | `GND` | `GND` |
| Bottom-right | **16** | `TXD1` (`P11`) | `RX` |
| Bottom row, 2nd from right | **15** | `RXD1` (`P10`) | `TX` |
| Top row, 3rd from right | **3** | `CEN` (Reset) | Momentary tap to `GND` |

1. Back up the stock 2 MiB flash first:

   ```sh
   ltchiptool flash read bk7231n omnibreeze_tcs905_3s_backup.bin
   ```

2. Add the hardware-only `config.yaml` below to an ESPHome Device Builder configuration (which supplies `wifi:`,
   `api:`, and `ota:`), compile for `cb3s` (`bk72xx`), and flash the generated `.uf2` (app-only, leaves the
   bootloader untouched):
   
   ```sh
   ltchiptool flash write firmware.uf2
   ```

4. Power-cycle to verify Wi-Fi/API connectivity, disconnect the UART wires, and reconnect `CN1` to the fan.

## Datapoint (DP) Mapping

| DP | Type | Description | Values |
| :---: | :--- | :--- | :--- |
| `1` | Boolean | Power | `ON` / `OFF` |
| `2` | Enum | Fan Mode | `0`: Normal, `1`: Natural, `2`: Sleep, `3`: Auto |
| `3` | Integer | Fan Speed | `1`–`4` |
| `5` | Boolean | Horizontal Oscillation | `ON` / `OFF` |
| `13` | Boolean | Fan Beep | `ON` / `OFF` |
| `15` | Boolean | Display LED | `ON` / `OFF` |
| `21` | Integer | Temperature | °F (integer) |
| `22` | Enum | Sleep Timer | `0`: Cancel, `1`–`12`: `1–12 Hours` |
| `24` | Bitmask | Fault/Status *(unused)* | `0` |

## Hardware Quirks

- **Silent power-on display reset:** The fan's MCU turns the physical display back on every time the fan powers
  on **without** reporting `DP 15 = ON` over UART. The config below tracks `display_wanted` and calls
  `force_set_boolean_datapoint_value(15, false)` `400ms` after `DP 1` turns on, bypassing deduplication so the
  display stays dark even when controlled via the physical button or remote.
- **Power-on beep:** The piezo buzzer is driven directly by the fan's MCU. If `DP 13 = OFF` does not silence
  the power-on beep on your unit, the Wi-Fi firmware cannot override it.

## References

- [ESPHome Tuya MCU component](https://esphome.io/components/tuya/)
- [LibreTiny CB3S (BK7231N) board docs](https://docs.libretiny.eu/boards/cb3s/)
- [ltchiptool UART flashing tool](https://github.com/libretiny-eu/ltchiptool)
- [Tuya CB3S module datasheet](https://developer.tuya.com/en/docs/iot/cb3s?id=Kai94mec0s076)
- Retail source: Sold at Costco as the **OmniBreeze 38" Tower Fan** (`DC2205` / `DC2205-WIFI`)

## Basic Config

```yaml file=config.yaml
```
