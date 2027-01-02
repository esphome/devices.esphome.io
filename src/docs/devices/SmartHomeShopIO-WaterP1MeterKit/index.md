---
title: SmartHomeShopIO WaterP1MeterKit
date-published: 2026-04-16
type: sensor
standard: eu
board: esp32
project-url: https://github.com/smarthomeshop/waterp1meterkit
made-for-esphome: true
difficulty: 1
---

![WaterP1MeterKit V3](waterp1meterkit-v3-product-shop.png "WaterP1MeterKit V3")

WaterP1MeterKit reads DSMR telegrams from a smart electricity meter and counts pulses from a separate water
sensor. The same ESPHome device reports electricity, water and, when available in the telegrams, gas consumption.
An HDC1080 measures the local temperature and humidity.

This page covers ESP32 revisions V1, V2 and V3. All three have separate Wi-Fi and Ethernet builds. V3 adds a
detachable water sensor and a digital input for a leak or door sensor.

## GPIO pinout

| Signal | V1 | V2 | V3 |
| --- | --- | --- | --- |
| P1 receive | GPIO33 | GPIO16 | GPIO16 |
| P1 data request | GPIO12 | GPIO12 | GPIO12 |
| Water pulse input | GPIO32 | GPIO32 | GPIO32 |
| Expansion input | — | — | GPIO2 |
| HDC1080 SDA, SCL | GPIO15, GPIO4 | GPIO15, GPIO4 | GPIO15, GPIO4 |
| Green, red and blue LEDs | GPIO13, GPIO5, GPIO14 | GPIO13, GPIO5, GPIO14 | GPIO13, GPIO5, GPIO14 |
| Ethernet MDC, MDIO | GPIO23, GPIO18 | GPIO23, GPIO18 | GPIO23, GPIO18 |
| Ethernet clock | GPIO17 | GPIO17 | GPIO17 |
| Ethernet power | GPIO16 | GPIO33 | GPIO33 |

## Setup

Connect the RJ12 cable to the smart meter's P1 port. Align the water sensor with the rotating indicator on the
water meter. Use the [meter compatibility guide](https://waterp1meterkit.nl/en) to check placement for your model.
After setup, open a tap and verify that the reported water volume increases.

The Wi-Fi instructions below apply from V1 (1.21), V2 (1.22), V3 (1.21).

1. For a new or factory-reset device, set up Wi-Fi with Improv over Bluetooth or USB. You can also use the open
   `waterp1meterkit` setup network in a trusted location. The portal closes after five minutes or when Wi-Fi connects.
2. If the window closes before you save a network, power-cycle the unit to retry. Once configured, it will not open
   a hotspot during a router outage. Use Improv Serial over USB to change saved Wi-Fi settings.
3. For first-time pairing over Wi-Fi, add the device to Home Assistant within five minutes of power-on. If Wi-Fi
   is saved but the pairing window has closed, power-cycle the unit and pair again. This keeps the saved network.
   The local configuration works without a cloud account.
4. To customize the firmware, choose **Take Control** in ESPHome Device Builder. Keep your own credentials in the
   adopted configuration. Use a trusted network during setup and for firmware updates. The factory configuration
   does not require encrypted uploads. Enable OTA encryption for your own builds.

## Configurations

The links below point to the local firmware. Use the file for the hardware revision printed on the device.

### V1 Wi-Fi

```yaml url=https://github.com/smarthomeshop/waterp1meterkit/blob/main/waterp1meterkit-v1/waterp1meterkit-wifi.yaml
```

### V1 Ethernet

```yaml url=https://github.com/smarthomeshop/waterp1meterkit/blob/main/waterp1meterkit-v1/waterp1meterkit-ethernet.yaml
```

### V2 Wi-Fi

```yaml url=https://github.com/smarthomeshop/waterp1meterkit/blob/main/waterp1meterkit-v2/waterp1meterkit-wifi.yaml
```

### V2 Ethernet

```yaml url=https://github.com/smarthomeshop/waterp1meterkit/blob/main/waterp1meterkit-v2/waterp1meterkit-ethernet.yaml
```

### V3 Wi-Fi

```yaml url=https://github.com/smarthomeshop/waterp1meterkit/blob/main/waterp1meterkit-v3/waterp1meterkit-wifi.yaml
```

### V3 Ethernet

```yaml url=https://github.com/smarthomeshop/waterp1meterkit/blob/main/waterp1meterkit-v3/waterp1meterkit-ethernet.yaml
```

## Resources

- [Installation guide](https://smarthomeshop.io/quick-start-waterp1meterkit)
- [Product information](https://waterp1meterkit.nl/en)
- [Firmware source](https://github.com/smarthomeshop/waterp1meterkit)
- [Web installer](https://smarthomeshop.io/en/firmware)

![WaterP1MeterKit V3 contents](waterp1meterkit-v3-inthebox-shop.png "WaterP1MeterKit V3 contents")
