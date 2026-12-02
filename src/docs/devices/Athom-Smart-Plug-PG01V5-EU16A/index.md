---
title: Athom Smart Plug EU V5 (PG01V5-EU16A)
date-published: 2026-12-02 00:00:00 +0800
type: plug
standard: eu
board: esp32
project-url: https://github.com/athom-tech/esp32-configs/blob/main/athom-smart-plug-v5.yaml
difficulty: 1
---

![Front and rear views of the Athom Smart Plug EU V5](athom-smart-plug-eu-v5.jpg "Athom Smart Plug EU V5")

The Athom Smart Plug EU V5 is a 16 A EU plug that comes with ESPHome preinstalled for local control in Home
Assistant. Its ESP32-C5 supports 2.4 GHz and 5 GHz Wi-Fi 6, and the Bluetooth proxy is enabled by default. The
BL0942 metering chip measures voltage, current, power, frequency, and energy consumption.

[Athom product page](https://www.athom.tech/blank-1/esp32-c5-dual-band-wi-fi-eu-plug-made-for-esphome)

## GPIO Pinout

| Pin    | Function             |
| ------ | -------------------- |
| GPIO6  | Status LED           |
| GPIO10 | Power button         |
| GPIO11 | UART TX to BL0942    |
| GPIO12 | UART RX from BL0942  |
| GPIO23 | Relay                |

## Configuration

The configuration below requires ESPHome 2026.10.0 or newer and supports ESPHome OTA updates.

```yaml url=https://raw.githubusercontent.com/athom-tech/esp32-configs/1fec1012634ab1630312c3aa3e7cd174c54fcd2c/athom-smart-plug-v5.yaml
```
