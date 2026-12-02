---
title: Athom Smart Plug US V5 (PG03V5-US16A)
date-published: 2026-12-02 00:00:00 +0800
type: plug
standard: us
board: esp32
project-url: https://www.athom.tech/blank-1/esp32-c5-dual-band-wi-fi-us-plug-made-for-esphome
difficulty: 1
made-for-esphome: true
---

![Front and rear views of the Athom Smart Plug US V5](athom-smart-plug-us-v5.jpg "Athom Smart Plug US V5")

The Athom Smart Plug US V5 is a 16 A US plug marked IoTorero PG03V5. It comes with ESPHome preinstalled for
local control in Home Assistant. Its ESP32-C5 supports 2.4 GHz and 5 GHz Wi-Fi 6, and the Bluetooth proxy is
enabled by default. The BL0942 metering chip measures voltage, current, power, frequency, and energy consumption.

[Athom product page](https://www.athom.tech/blank-1/esp32-c5-dual-band-wi-fi-us-plug-made-for-esphome)

## GPIO Pinout

| Pin    | Function             |
| ------ | -------------------- |
| GPIO6  | Status LED           |
| GPIO10 | Power button         |
| GPIO11 | UART TX to BL0942    |
| GPIO12 | UART RX from BL0942  |
| GPIO23 | Relay                |

## Configuration

The configuration below requires ESPHome 2026.10.0 or newer and supports ESPHome OTA updates. Set the
`power_plug_type` substitution to `power-socket-us` to display the US socket icon.

```yaml url=https://github.com/athom-tech/esp32-configs/blob/main/athom-smart-plug-v5.yaml
```
