---
title: Shelly Plus 2PM Gen 4
date-published: 2025-09-21
type: relay
standard: uk, us, eu
board: esp32
---

## Shelly Plus 2PM Gen 4

## GPIO Pinout

| Pin    | Function       |
| ------ | -------------- |
| GPIO0  | LED (Inverted) |
| GPIO3  | Switch 2 input |
| GPIO4  | NTC            |
| GPIO5  | Switch 1 input |
| GPIO6  | SDA            |
| GPIO7  | SCL            |
| GPIO10 | Relay 2        |
| GPIO11 | Relay 1        |
| GPIO12 | Button         |
| GPIO33 | ade7953 IRQ    |

The Shelly Plus 2PM Gen 4 is based on the ESP32-C6 (Single core, 160MHz, 8MB embedded flash)

Please calibrate the NTC and the voltage / power measurements, the values below are just a rough estimate!

## basic config

```yaml file=config.yaml
```

## Configuration with protections

Configuration as relay with overpower and overtemperature protection

```yaml file=configuration-with-protections.yaml
```
