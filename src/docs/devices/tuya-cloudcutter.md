---
title: Prepare a device with tuya-cloudcutter
description: Install ESPHome Kickstart on a compatible Tuya device and load your own ESPHome configuration.
---

## ESPHome Kickstart

Tuya CloudCutter is an open-source project that can install firmware over Wi-Fi on compatible Tuya devices. It runs on
Linux with Docker or Podman and a dedicated Wi-Fi adapter that supports access point (AP) mode. Installing ESPHome
replaces the factory firmware and disconnects the device from Tuya's apps and cloud services. Compatibility depends on
the device's chip and factory firmware version.
[Tuya CloudCutter project](https://github.com/tuya-cloudcutter/tuya-cloudcutter)

This guide covers compatible BK7231T and BK7231N devices. CloudCutter can flash the bundled ESPHome Kickstart image
for the initial installation. Kickstart provides a web interface for connecting the device to Wi-Fi and uploading your
ESPHome firmware. [Bundled ESPHome Kickstart firmware][kickstart-firmware]

## Set up ESPHome

After the device boots into ESPHome Kickstart, load the configuration for your hardware.

1. Connect to the Wi-Fi network whose name starts with `kickstart-`. Open `http://192.168.4.1` and enter your Wi-Fi
   credentials so the device can join your network.
2. In ESPHome Device Builder, start with the catalog configuration for your exact device and hardware revision. Add
   your Wi-Fi and ESPHome OTA settings, then compile and download the `.uf2` firmware.
   [Getting started with ESPHome](https://esphome.io/install/getting-started/)
3. Open the device's new IP address in your browser and upload the `.uf2` file through Kickstart's web interface.
   Once the device reboots with your configuration, use Device Builder for future wireless updates.
   [ESPHome OTA updates](https://esphome.io/components/ota/esphome/)

[kickstart-firmware]:
 https://github.com/tuya-cloudcutter/tuya-cloudcutter/blob/main/custom-firmware/README.md#esphome-kickstart-by-libretiny
