---
title: "Princess Glass Panel Heater 01.341501.02.001"
date-published: 2026-12-09
type: misc
standard: uk
board: esp32
---

![Princess Glass Panel Heater](princess_panel_heater.jpg "Princess Glass Panel Heater")

## Description

This heater ships with an ESP32-based Wi-Fi module and a TuyaMCU-compatible controller.

The original firmware communicates with the heater controller over UART on GPIO16 and GPIO17.
Replacing the factory firmware with ESPHome restores local control without relying on the original cloud service.

All front-panel controls and display functions remain operational after flashing ESPHome.

## Notes

The heater's Wi-Fi indicator can be controlled through Tuya network-status messages:

Status 0 = flashing Wi-Fi icon
Status 2 = Wi-Fi icon off
Status 3 = Wi-Fi icon on

wifi_with_status_light_example.yaml demonstrates how this can be used.

## UART Connection

| Signal | ESP32 Pin |
|----------|----------|
| RX | GPIO16 |
| TX | GPIO17 |
|Baud rate | 9600 |

## Basic Configuration

```yaml file=config.yaml
```

```yaml file=wifi_with_status_light_example.yaml
```
