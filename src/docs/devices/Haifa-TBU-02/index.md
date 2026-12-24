---
title: Haifa TBU-02 Double Socket with USB
date-published: 2026-12-24
type: plug
standard: uk
board: esp8266
project-url: https://github.com/taqee/esphome-haifa-tbu-02
---

A UK double wall socket with two USB ports and two buttons, sold under the haifa brand. Both outlets and the USB
ports can be switched separately.

This page covers the Wi-Fi version with an ESP8266. Zigbee sockets that look the same are a different device.

## Safety

The socket carries mains voltage. Turn the power off at the breaker before removing it from the wall, and never connect
a USB-UART adapter while it is connected to mains.

## GPIO Pinout

| Pin    | Function                  |
| ------ | ------------------------- |
| GPIO4  | Status light (active low) |
| GPIO5  | Right button (active low) |
| GPIO12 | Right outlet relay        |
| GPIO13 | Left outlet relay         |
| GPIO14 | USB power                 |
| GPIO16 | Left button (active low)  |

## Configuration

```yaml file=config.yaml
```

A ready-made package is in [taqee/esphome-haifa-tbu-02](https://github.com/taqee/esphome-haifa-tbu-02).
