---
title: Guition ESP32-S3-4848S040 480*480 Smart Screen
date-published: 2024-06-04
type: misc
standard: global
board: esp32
difficulty: 2
---

![Product image](./guition-esp32-s3-4848s040.jpg "Product image")

## Product specs

| Feature      | Spec                    |
| ------------ | ----------------------- |
| Screen       | st7701s driver 480\*480 |
| Touch screen | gt911                   |
| CPU          | ESP32-S3                |
| Flash        | 16MB                    |
| PSRAM        | 8MB                     |

## Product description

Available on [AliExpress](https://www.aliexpress.com/item/1005008214679682.html) at various vendors. Can be purchased
with or without the relay module, which does not fit into a standard EU round 60mm box.
Wall mounting plates for the relayless version to be used easily in EU are available for 3D printing:
[example1](https://www.printables.com/model/1440541-guition-esp32-s3-4848s040-eu-wall-mount)
[example2](https://www.printables.com/model/1388933-guition-esp32s3-4-display-eu-wall-mount)
[example3](https://www.printables.com/model/1257111-guition-4-esp32-s3-lvgl).

[Documentation .zip](https://pan.jczn1688.com/directlink/1/ESP32%20module/4.0inch_ESP32-4848S040.zip)
(schematics in `5-IO pin distribution`)

![Connector pinout](./guition-esp32-s3-4848s040-connector.jpg "Connector pinout")

## Basic Config

```yaml file=config.yaml
```

The USB-C socket is connected to UART0 through a CH340C USB to serial converter, so the logger uses `UART0`.

## Relay Module

The relay module connects to these pins. They are shared with the I2S audio amplifier, so the relays and the amplifier
cannot be used at the same time.

| Relay   | Pin    |
| ------- | ------ |
| Relay 1 | GPIO40 |
| Relay 2 | GPIO2  |
| Relay 3 | GPIO1  |

Add this to the basic config if the relay module is fitted:

```yaml file=relays.yaml
```
