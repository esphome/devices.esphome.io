---
title: Athom Dual Smart Plug EU V3 (PG01DualV3)
date-published: 2026-12-02 00:00:00 +0800
type: plug
standard: eu
board: esp32
project-url: https://www.athom.tech/blank-1/esphome-eu-dual-smart-plug-made-for-esphome
difficulty: 1
made-for-esphome: true
---

![Athom Dual Smart Plug EU V3 showing both outlets](athom-dual-smart-plug-eu-v3.jpg "Athom Dual Smart Plug EU V3")

The Athom Dual Smart Plug EU V3 has two independently controlled and metered EU outlets. Each has its own
physical button and relay. In Home Assistant, the outlets appear as separate switches named `Power1` and `Power2`.
The maximum combined current is 16 A.

The plug ships with ESPHome on an ESP32-C3 with 4 MB of flash and supports 2.4 GHz Wi-Fi. The Bluetooth proxy
is enabled by default. The BL0939 reports a shared supply voltage and measures current, active power, and
accumulated energy for each outlet.

[Athom product page](https://www.athom.tech/blank-1/esphome-eu-dual-smart-plug-made-for-esphome)

## GPIO Pinout

| Pin    | Function            |
| ------ | ------------------- |
| GPIO3  | Outlet 2 button     |
| GPIO4  | Outlet 1 relay      |
| GPIO5  | Outlet 2 relay      |
| GPIO6  | Status LED          |
| GPIO7  | Outlet 1 button     |
| GPIO20 | UART RX from BL0939 |
| GPIO21 | UART TX to BL0939   |

## Configuration

The configuration below requires ESPHome 2026.11.0 or newer. It supports ESPHome OTA and exposes Athom's
managed firmware updates in Home Assistant.

```yaml url=https://github.com/athom-tech/esp32-configs/blob/main/athom-dual-smart-plug-v3.yaml
```
