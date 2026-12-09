---
title: "Princess Glass Panel Heater 01.341501.02.001"
date-published: 2026-12-09
type: Miscellaneous Devices
standard: uk
board: ESP32
---

## Description

This heater ships with an ESP32-based Wi-Fi module and a TuyaMCU-compatible controller.

The original firmware communicates with the heater controller over UART on GPIO16 and GPIO17. Replacing the factory firmware with ESPHome restores local control without relying on the original cloud service.

All front-panel controls and display functions remain operational after flashing ESPHome.

## Notes

The heater's Wi-Fi indicator can be controlled through Tuya network-status messages:

Status 0 = flashing Wi-Fi icon
Status 2 = Wi-Fi icon off
Status 3 = Wi-Fi icon on

This configuration updates the indicator automatically based on ESPHome Wi-Fi connectivity.

## UART Connection

| Signal | ESP32 Pin |
|----------|----------|
| RX | GPIO16 |
| TX | GPIO17 |
|Baud rate | 9600 |

## Basic Configuration

```yaml file=config.yaml
esphome:
  name: princess-heater
  area: Living Room
  friendly_name: Princess Heater

esp32:
  board: esp32dev

logger:
  baud_rate: 0

api:

ota:
  - platform: esphome
    allow_partition_access: true

wifi:
  ssid: !secret wifi_ssid
  password: !secret wifi_password

  ap:
    ssid: princess_heater_setup
    password: !secret fallback_ap_password

  on_connect:
    then:
      - script.execute: wifi_connected

  on_disconnect:
    then:
      - script.execute: wifi_disconnected

captive_portal:

uart:
  id: heater_uart
  rx_pin: GPIO16
  tx_pin: GPIO17
  baud_rate: 9600

web_server:
  version: 3

tuya:
  uart_id: heater_uart

climate:
  - platform: tuya
    name: Setting

    switch_datapoint: 1

    target_temperature_datapoint: 3
    current_temperature_datapoint: 4

    supports_heat: true

    visual:
      min_temperature: 15
      max_temperature: 31
      temperature_step: 1.0

select:
  - platform: tuya
    name: "Power Level"
    enum_datapoint: 7
    options:
      0: "High"
      1: "Low"

switch:
  - platform: tuya
    name: "Child Lock"
    switch_datapoint: 2

script:
  - id: wifi_connected
    then:
      - uart.write:
          data: [0x55,0xAA,0x00,0x03,0x00,0x01,0x03,0x06]

  - id: wifi_disconnected
    then:
      - uart.write:
          data: [0x55,0xAA,0x00,0x03,0x00,0x01,0x00,0x03]
```
