---
title: Smartstuff Ethernet P1 Dongle Pro+ (P1EP)
date-published: 2026-12-04
type: sensor
standard: eu
board: esp32
made-for-esphome: true
project-url: https://smart-stuff.nl/products/p1ep/
---

![Smartstuff Ethernet P1 Dongle Pro+](p1ep.webp "Smartstuff Ethernet P1 Dongle Pro+ (P1EP)")

The Smartstuff Ethernet P1 Dongle Pro+ (product code P1EP) reads a smart meter's P1 port and makes the
measurements available over wired Ethernet. It uses an ESP32-C3 with a W5500 Ethernet controller.
The P1 output includes a DTR/data-request connection and allows a second P1 device to be connected.
USB-C provides an external power option and a
connection for flashing firmware.

The product is available with ESPHome or DSMR-API firmware. This page describes the ESPHome configuration
for the Pro+ model shipped with ESPHome preinstalled.
Do not assume that earlier Ethernet dongle revisions use the same GPIO mapping.

## Hardware connections

The following connections are confirmed by the manufacturer and match the current ESPHome configuration.
These are functional connections, not a list of free expansion GPIOs. Unlisted GPIOs and the USB signal
routing have not been verified.

| GPIO | Connection | Notes |
| ---- | ---------- | ----- |
| 0 | P1 input, UART RX | Inverted, 115200 baud by default |
| 1 | W5500 chip select | SPI CS |
| 4 | W5500 SPI MISO | Ethernet controller to ESP32-C3 |
| 5 | W5500 SPI MOSI | ESP32-C3 to Ethernet controller |
| 6 | W5500 interrupt | Interrupt input |
| 7 | P1 output, UART TX | 115200 baud; forwarded telegrams |
| 8 | Status LED | Active-low; strapping pin |
| 9 | BOOT push button | Active-low, internal pull-up; boot strapping pin |
| 10 | W5500 SPI clock | SPI CLK |

The P1 output's DTR (data-request) signal is connected to an ESP32 GPIO. The current ESPHome configuration
does not configure or read that signal. Its GPIO number is not specified here; no DTR GPIO assignment or
firmware-controlled DTR behaviour is implied by this configuration.

## Configuration

The manufacturer's configuration includes Ethernet, DSMR measurements, Home Assistant API access, ESPHome OTA,
P1 telegram forwarding and status indication. It uses `esp32-c3-devkitm-1` as the build target with the ESP-IDF
framework; this target name does not mean the product is a development board.

The configuration below is loaded directly from the manufacturer's repository.

```yaml url=https://github.com/mhendriks/esphome-p1/blob/main/p1ep.yaml
```

The default P1 input is configured for 115200 baud. Older DSMR meters may require different UART settings;
check the meter specification before changing the configuration. The manufacturer's configuration contains
commented settings for older meters. Forwarding to the P1 output is handled in software; preserve the telegram
forwarding automation when customising the firmware.

## Firmware updates

The ESPHome edition checks for P1EP firmware updates every six hours over Ethernet. You choose when to
install an update. Installing the manufacturer's firmware replaces any custom build. If you have adopted
and customised the device, build and install your own configuration from ESPHome Device Builder instead.

## Installation and power

Connect the P1 input to the meter and connect the Ethernet port to the local network.
Use external USB-C power when the meter cannot supply enough power, and check the manufacturer's power
requirements when using the P1 output. Ethernet networking in the supplied firmware does not require Wi-Fi setup.
An external PoE splitter is an accessory; this page does not claim that the dongle has onboard PoE.

For serial flashing, use a USB data cable and the manufacturer's installer. Check the hardware documentation
for the boot procedure. Replacing DSMR-API with ESPHome changes the available software features.

## Links

- [Product page](https://smart-stuff.nl/products/p1ep/)
- [Hardware documentation](https://docs.smart-stuff.nl/ethernet-p1-dongle-pro+)
- [ESPHome documentation](https://docs.smart-stuff.nl/esphome-p1-dongle-pro)
- [Firmware configuration](https://github.com/mhendriks/esphome-p1/blob/main/p1ep.yaml)
- [Web installer](https://install.smart-stuff.nl/p1ep/)
