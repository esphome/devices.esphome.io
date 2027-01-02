---
title: SmartHomeShopIO WaterFlowKit
date-published: 2026-04-16
type: sensor
standard: global
board: esp32
project-url: https://github.com/smarthomeshop/waterflowkit
made-for-esphome: true
difficulty: 1
---

![WaterFlowKit](waterflowkit-product-shop.png "WaterFlowKit")

WaterFlowKit measures the flow rate and total volume on each water line. Each input also has a temperature channel
for a compatible thermistor. An HDC1080 measures temperature and humidity near the board.

V1 uses an ESP32 with two flow inputs and Wi-Fi. V2 uses an ESP32-C6 with four inputs and a choice of Wi-Fi or
W5500 Ethernet firmware. Check the revision printed on your board before selecting a configuration.

## GPIO pinout

| Signal | V1 | V2 |
| --- | --- | --- |
| Flow pulses, inputs 1 and 2 | GPIO26, GPIO14 | GPIO7, GPIO1 |
| Flow pulses, inputs 3 and 4 | — | GPIO10, GPIO11 |
| Temperature ADC, inputs 1 and 2 | GPIO36, GPIO39 | GPIO5, GPIO4 |
| Temperature ADC, inputs 3 and 4 | — | GPIO6, GPIO0 |
| HDC1080 SDA, SCL | GPIO21, GPIO22 | GPIO3, GPIO2 |
| Green and blue LEDs | GPIO16, GPIO4 | GPIO23, GPIO15 |
| Red LED | GPIO17 | — |
| Status LED | — | GPIO22 |
| W5500 clock, MOSI, MISO, CS | — | GPIO20, GPIO18, GPIO19, GPIO21 |
| W5500 interrupt, reset, active-low power enable | — | GPIO12, GPIO13, GPIO8 |

## Setup

Connect the flow sensors to the numbered inputs before applying power. In Home Assistant, choose the sensor model
for each input. Check the reported volume against a known volume of water before adjusting the calibration.

The Wi-Fi instructions below apply from V1 (1.15), V2 (2.15.1).

1. For a new or factory-reset device, set up Wi-Fi with Improv over Bluetooth or USB. You can also use the open
   `waterflowkit` setup network in a trusted location. The portal closes after five minutes or when Wi-Fi connects.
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

```yaml url=https://github.com/smarthomeshop/waterflowkit/blob/main/waterflowkit-v1/waterflowkit-wifi.yaml
```

### V2 Wi-Fi

```yaml url=https://github.com/smarthomeshop/waterflowkit/blob/main/waterflowkit-v2/waterflowkit-wifi.yaml
```

### V2 Ethernet

```yaml url=https://github.com/smarthomeshop/waterflowkit/blob/main/waterflowkit-v2/waterflowkit-ethernet.yaml
```

## Resources

- [Installation guide](https://smarthomeshop.io/quick-start-waterflowkit)
- [Product information](https://smarthomeshop.io/waterflowkit)
- [Firmware source](https://github.com/smarthomeshop/waterflowkit)
- [Web installer](https://smarthomeshop.io/en/firmware)

![WaterFlowKit contents](waterflowkit-whatsinthebox-shop.png "WaterFlowKit contents")
