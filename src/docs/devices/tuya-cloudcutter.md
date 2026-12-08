---
title: Tuya CloudCutter and ESPHome
description: Learn which Tuya devices CloudCutter supports and how to set up ESPHome on compatible hardware.
---

## Introduction

Tuya CloudCutter is an open-source tool that can detach some Tuya devices from the Tuya cloud or replace their factory
firmware over Wi-Fi. Detaching keeps the factory firmware for local control. Installing ESPHome replaces the factory
firmware and lets you manage the device through ESPHome. Once detached or running ESPHome, the device loses access to
the Tuya and Smart Life apps. [Tuya CloudCutter project](https://github.com/tuya-cloudcutter/tuya-cloudcutter)

## Compatibility

CloudCutter relies on a vulnerability in certain factory firmware for Beken BK7231 and Realtek RTL87xx devices.
Patched firmware blocks this method. Hardware and firmware can vary between revisions sold under the same model
name. Check the catalog entry for your exact model and hardware revision to find its ESPHome configuration and
installation options. [BK72xx devices](/board/bk72xx) · [RTL87xx devices](/board/rtl87xx)

## Installing ESPHome over serial

If the Wi-Fi module runs patched firmware and has accessible serial pins, you can install ESPHome over UART on
supported hardware. Disconnect mains power before opening the device or connecting a serial adapter.

1. Use the ESPHome example for your device as a starting point. Check that the board and GPIO assignments match your
   hardware, then add your Wi-Fi and ESPHome OTA settings in Device Builder.
2. Build the firmware in Device Builder. For manual serial flashing with `ltchiptool`, download the UF2 firmware
   file for your board. [Getting started with ESPHome](https://esphome.io/install/getting-started/)
3. Use the serial pinout and flashing procedure for your module. Where supported, save a backup of the factory
   firmware before writing ESPHome. [LibreTiny flashing guides](https://docs.libretiny.eu/docs/platform/SUMMARY/) ·
   [ltchiptool manual](https://docs.libretiny.eu/docs/flashing/tools/ltchiptool/)

## After installing ESPHome

Once the device joins your Wi-Fi network, use Device Builder to check its logs and test its controls. With ESPHome OTA
configured, you can install future ESPHome updates over the network.
[ESPHome OTA updates](https://esphome.io/components/ota/esphome/)
