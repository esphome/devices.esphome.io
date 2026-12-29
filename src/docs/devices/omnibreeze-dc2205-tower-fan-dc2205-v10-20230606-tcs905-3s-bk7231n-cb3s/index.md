---
title: OmniBreeze DC2205 Tower Fan
date-published: 2026-12-29
type: fan
standard: us
board: bk72xx
difficulty: 4
---

## Overview

The **OmniBreeze DC2205** (`DC2205-WIFI`) is a 4-speed oscillating tower fan using a **TuyaMCU** architecture.
This revision ships with a pluggable Wi-Fi daughterboard labeled **`DC2205 V1.0 2023.06.06`** carrying a **`TCS905-3S`** module (standard 16-pin **BK7231N / CB3S** footprint).

- **Stock firmware observed:** `TuyaOS 2.3.3` (`key83r5jq9qqeaxt`, v`2.1.15`, `kv_protected`) — patched against `tuya-cloudcutter`, so **UART flashing is required**.
- **TuyaMCU product string:** `{"p":"c85duuajuaqjvjaj","v":"1.0.0","m":2,"n":1}`
- **UART bus:** `UART1` (`TX1` = `P11`, `RX1` = `P10`) @ **`9600` baud**

> **Note on hardware revisions:** Other OmniBreeze batches (e.g., `DC2205-WiFi V1.3`) use a different non-Tuya module (`UAM086` / `BK7238`). Verify your daughterboard is marked `TCS905-3S` before flashing.

## Flashing (UART)

Because the `TCS905-3S` lives on its own **unpluggable 4-pin JST daughterboard (`CN1`)**, disconnect it from the fan's mainboard before flashing — you will **not** need to fight the fan MCU on `TX1`/`RX1`.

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
2. Compile the config below for `cb3s` (`bk72xx`) and flash the generated `.uf2` (app-only, leaves bootloader untouched):
   ```sh
   ltchiptool flash write firmware.uf2
   ```
3. Power-cycle to verify Wi-Fi/API connectivity, disconnect the UART wires, and reconnect `CN1` to the fan.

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

- **Silent power-on display reset:** The fan's MCU turns the physical display back on every time the fan powers on **without** reporting `DP 15 = ON` over UART. The config below tracks `display_wanted` and calls `force_set_boolean_datapoint_value(15, false)` `400ms` after `DP 1` turns on, bypassing deduplication so the display stays dark even when controlled via the physical button or remote.
- **Power-on beep:** The piezo buzzer is driven directly by the fan's MCU. If `DP 13 = OFF` does not silence the power-on beep on your unit, the Wi-Fi firmware cannot override it.

<!-- Describe the device here. See the front-matter table on the contributing page for valid options. -->

## Basic Configuration

substitutions:
  name: omnibreeze-dc2205-fan
  friendly_name: "OmniBreeze DC2205 Tower Fan"

esphome:
  name: ${name}
  friendly_name: ${friendly_name}

bk72xx:
  board: cb3s

logger:
  # Keep UART1 clean for TuyaMCU traffic; stream logs over Wi-Fi/API.
  baud_rate: 0
  level: INFO

api:
  reboot_timeout: 0s
  encryption:
    key: !secret api_encryption_key

ota:
  - platform: esphome

wifi:
  ssid: !secret wifi_ssid
  password: !secret wifi_password
  reboot_timeout: 0s
  ap:
    ssid: "${name} Fallback"
    password: !secret ap_password

captive_portal:

safe_mode:

uart:
  id: uart_tuya
  tx_pin: TX1
  rx_pin: RX1
  baud_rate: 9600

globals:
  - id: display_wanted
    type: bool
    restore_value: true
    initial_value: 'true'
  - id: last_power_on_ms
    type: uint32_t
    restore_value: false
    initial_value: '0'

script:
  - id: reassert_display_off
    mode: restart
    then:
      - delay: 400ms
      - lambda: |-
          if (!id(display_wanted)) {
            ESP_LOGD("fan_display", "Forcing DP 15 (display) OFF after power-on");
            id(tuya_hub).force_set_boolean_datapoint_value(15, false);
          }

tuya:
  id: tuya_hub
  uart_id: uart_tuya
  on_datapoint_update:
    - sensor_datapoint: 1
      datapoint_type: bool
      then:
        - lambda: |-
            if (x) {
              id(last_power_on_ms) = millis();
              if (!id(display_wanted)) {
                id(reassert_display_off).execute();
              }
            }

fan:
  - platform: tuya
    name: None
    icon: mdi:fan
    switch_datapoint: 1
    speed_datapoint: 3
    speed_count: 4
    oscillation_datapoint: 5

select:
  - platform: tuya
    name: "Fan Mode"
    icon: mdi:fan-auto
    enum_datapoint: 2
    options:
      0: "Normal"
      1: "Natural"
      2: "Sleep"
      3: "Auto"
  - platform: tuya
    name: "Fan Sleep Timer"
    icon: mdi:timer-outline
    entity_category: config
    enum_datapoint: 22
    options:
      0: "Cancel"
      1: "1 Hour"
      2: "2 Hours"
      3: "3 Hours"
      4: "4 Hours"
      5: "5 Hours"
      6: "6 Hours"
      7: "7 Hours"
      8: "8 Hours"
      9: "9 Hours"
      10: "10 Hours"
      11: "11 Hours"
      12: "12 Hours"

switch:
  - platform: tuya
    id: fan_display
    name: "Fan Display"
    icon: mdi:television-ambient-light
    switch_datapoint: 15
    on_turn_on:
      - lambda: |-
          if (millis() - id(last_power_on_ms) > 1500 && !id(display_wanted)) {
            id(display_wanted) = true;
          }
    on_turn_off:
      - lambda: |-
          if (id(display_wanted)) {
            id(display_wanted) = false;
          }
  - platform: tuya
    name: "Fan Beep"
    icon: mdi:volume-high
    entity_category: config
    switch_datapoint: 13

sensor:
  - platform: tuya
    name: "Temperature"
    sensor_datapoint: 21
    icon: mdi:thermometer
    device_class: temperature
    state_class: measurement
    unit_of_measurement: "°F"
    accuracy_decimals: 0

