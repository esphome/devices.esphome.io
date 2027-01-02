---
title: SmartHomeShopIO P1MeterKit V2
date-published: 2026-04-16
type: sensor
standard: eu
board: esp32
project-url: https://github.com/smarthomeshop/p1meterkit
made-for-esphome: true
difficulty: 1
---

![P1MeterKit V2](p1meterkit-opt.png "P1MeterKit V2")

P1MeterKit V2 is an ESP32-C3 reader for the P1 port of a DSMR smart meter. It reports energy imported and
exported, current power, and the per-phase measurements available in the telegram. It also reports gas consumption
if the meter provides it. An onboard HDC1080 measures temperature and humidity.

## GPIO pinout

| Signal | ESP32-C3 pin |
| --- | --- |
| P1 receive | GPIO3 |
| P1 data request | GPIO0 |
| HDC1080 SDA | GPIO5 |
| HDC1080 SCL | GPIO4 |
| Status LED | GPIO10 |
| Green LED | GPIO1 |

## Setup

Connect the supplied RJ12 cable to the meter's P1 port. Use USB-C power if the meter cannot power the reader
reliably. After setup, compare the electricity reading in Home Assistant with the meter display.

The Wi-Fi instructions below apply from V2 (2.14).

1. For a new or factory-reset device, set up Wi-Fi with Improv over Bluetooth or USB. You can also use the open
   `p1meterkit` setup network in a trusted location. The portal closes after five minutes or when Wi-Fi connects.
2. If the window closes before you save a network, power-cycle the unit to retry. Once configured, it will not open
   a hotspot during a router outage. Use Improv Serial over USB to change saved Wi-Fi settings.
3. For first-time pairing over Wi-Fi, add the device to Home Assistant within five minutes of power-on. If Wi-Fi
   is saved but the pairing window has closed, power-cycle the unit and pair again. This keeps the saved network.
   The local configuration works without a cloud account.
4. To customize the firmware, choose **Take Control** in ESPHome Device Builder. Keep your own credentials in the
   adopted configuration. Use a trusted network during setup and for firmware updates. The factory configuration
   does not require encrypted uploads. Enable OTA encryption for your own builds.

## Configuration

The links below point to the local firmware. Use the file for the hardware revision printed on the device.

```yaml url=https://github.com/smarthomeshop/p1meterkit/blob/main/p1meterkit-v2/p1meterkit.yaml
```

## Resources

- [Installation guide](https://smarthomeshop.io/quick-start-p1meterkit)
- [Product information](https://p1meterkit.nl/en)
- [Firmware source](https://github.com/smarthomeshop/p1meterkit)
- [Web installer](https://smarthomeshop.io/en/firmware)

![P1MeterKit V2 and cable](p1meterkit-shop.png "P1MeterKit V2 and cable")
