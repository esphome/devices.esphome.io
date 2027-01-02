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

[Documentation .zip](https://pan.jczn1688.com/directlink/1/ESP32%20module/4.0inch_ESP32-4848S040.zip)
(schematics in `5-IO pin distribution`)

For a more detailed guide, including the board pinout,
ESPHome configuration and hardware notes, see the
[Embedded Nerd Guition ESP32-S3-4848S040 guide](https://embeddednerd.com/guition-esp32-s3-4848s040-pinout-esphome/).

The device can also be powered with 5 V through the black 8-pin connector (H1) on the back. This connector does not have
reverse-polarity protection. **Check the polarity carefully before connecting power:** reversing 5 V and GND can
permanently damage the device.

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

## Speaker

The board has an NS4168 I2S class-D amplifier and a speaker connector (P7), but the amplifier is not connected to the
ESP32-S3 by default. To connect it, disconnect the device from power and move three 0-ohm resistors:

| Pin    | Move from | Move to | Amplifier signal |
| ------ | --------- | ------- | ---------------- |
| GPIO40 | R25       | R21     | Data (DIN)       |
| GPIO2  | R26       | R22     | LRCLK            |
| GPIO1  | R27       | R23     | BCLK             |

This disconnects the pins from the relay module, so the relays can no longer be used.

See the [hardware description and photos](https://michiel.vanderwulp.be/domotica/Modules/SmartDisplay-ESP32-S3-4.0inch/)
for details. Component positions may vary between board revisions, so check the markings on your board before soldering.

After the modification, add this to the basic config instead of the relay config:

```yaml file=speaker.yaml
```
