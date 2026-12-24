---
title: Espressif ESP32-S31-Function-CoreBoard-1
date-published: 2026-12-19
type: misc
standard: global
board: esp32
difficulty: 2
---

![Espressif ESP32-S31-Function-CoreBoard-1](esp32-s31-function-coreboard-1-isometric.webp)

## Product Description

The ESP32-S31-Function-CoreBoard-1 is a development board for connected AIoT prototyping based on the ESP32-S31-WROOM-3 module.

Espressif provides a
[user guide](https://docs.espressif.com/projects/esp-dev-kits/en/latest/esp32s31/esp32-s31-function-coreboard-1/user_guide.html)
and
[schematics](https://dl.espressif.com/schematics/esp32-s31-function-coreboard-1-schematics.pdf)
for this board.

Some example use cases for this board include
[Voice Assistant](https://esphome.io/components/voice_assistant/),
[Bluetooth Proxy](https://esphome.io/components/bluetooth_proxy/),
[OpenThread Border Router](https://esphome.io/components/openthread/#openthread-border-router).
You can connect a screen using e.g.
[MIPI SPI](https://esphome.io/components/display/mipi_spi/),
[MIPI RGB](https://esphome.io/components/display/mipi_rgb/),
or [ePaper SPI](https://esphome.io/components/display/epaper_spi/)
to build HMI devices.

### Key Features

- 320MHz RISC-V dual-core HP processor
- 40MHz RISC-V LP processor
- 16MB 250MT/s DDR Octal SPI PSRAM
- 16MB 80MHz Quad SPI Flash
- WiFi 6 (2.4GHz)
- Bluetooth 5.4 LE and Classic
- IEEE 802.15.4 (Zigbee/Thread)
- 1Gbps Ethernet
- Onboard microphone, connector for external speaker
- USB 2.0 Type-A (host) port
- RGB LED
- 29 GPIOs exposed via pin header

## GPIO Pinout

### 40-pin GPIO Header (J2)

This header exposes 29 GPIO pins, provides 3.3V and 5V power, and is compatible with the
[LCD subboards for the ESP32-S3-LCD-EV-Board](https://docs.espressif.com/projects/esp-dev-kits/en/latest/esp32s3/esp32-s3-lcd-ev-board/user_guide.html#lcd-subboards).

:::caution
**Do not plug a Raspberry Pi HAT into this header.**
The location of power/ground pins is different, and you will likely damage this board or the HAT.
:::

Pin 1 is the pin nearest to the speaker connector (SPK).

| Function              | GPIO   | Pin | Pin | GPIO   | Function              |
| --------------------: | -----: | --: | :-- | :----- | :-------------------- |
| Ground                |        | 1   | 2   |        | Ground                |
| UART0 TX              | GPIO58 | 3   | 4   | GPIO59 | UART0 RX              |
| BOOT                  | GPIO61 | 5   | 6   | GPIO60 | RGB LED               |
|                       | GPIO2  | 7   | 8   |        | Ground                |
| 32.768kHz crystal[^1] | GPIO0  | 9   | 10  | GPIO3  |                       |
|                       | GPIO49 | 11  | 12  | GPIO1  | 32.768kHz crystal[^1] |
|                       | GPIO47 | 13  | 14  | GPIO48 |                       |
|                       | GPIO45 | 15  | 16  | GPIO46 |                       |
|                       | GPIO43 | 17  | 18  | GPIO44 |                       |
|                       | GPIO40 | 19  | 20  | GPIO42 |                       |
|                       | GPIO39 | 21  | 22  | GPIO38 |                       |
|                       | GPIO37 | 23  | 24  | GPIO36 |                       |
|                       | GPIO35 | 25  | 26  | GPIO20 | SDIO DATA0            |
| SDIO DATA1            | GPIO21 | 27  | 28  | GPIO22 | SDIO DATA2            |
| SDIO DATA3            | GPIO23 | 29  | 30  | GPIO24 | SDIO CLK              |
| SDIO CMD              | GPIO25 | 31  | 32  | GPIO4  |                       |
| Ground                |        | 33  | 34  |        | Ground                |
| 3.3V                  |        | 35  | 36  |        | 3.3V                  |
| Ground                |        | 37  | 38  |        | Ground                |
| 5V                    |        | 39  | 40  |        | 5V                    |

[^1]: The 32.768kHz crystal (Y1) and supporting components (R5, C4, C5) are not populated on the board from the factory,
so these GPIOs are free to use.
See the [schematics](https://dl.espressif.com/schematics/esp32-s31-function-coreboard-1-schematics.pdf)
for details if you would like to install the crystal yourself.

### Audio Codec GPIOs

The I²C bus on GPIO50 &amp; GPIO51 is dedicated for the audio codec.
It is not exposed on the GPIO header.

| Pin    | Function             |
| ------ | -------------------- |
| GPIO50 | ES8311 I²C SCL       |
| GPIO51 | ES8311 I²C SDA       |
| GPIO52 | I²S MCLK             |
| GPIO53 | I²S BCLK             |
| GPIO54 | I²S DIN (Microphone) |
| GPIO55 | I²S LRCLK            |
| GPIO56 | I²S DOUT (Speaker)   |
| GPIO57 | PA CTRL              |

### Ethernet GPIOs

| Pin          | Function         |
| ------------ | ---------------- |
| GPIO4        | RGMII PHY INT\_N |
| GPIO5        | RGMII PHY MDC    |
| GPIO6        | RGMII PHY MDIO   |
| GPIO7        | RGMII PHY Reset  |
| GPIO8-GPIO19 | Ethernet MAC     |

## Configuration Examples

### Basic Configuration

A configuration which sets up the Flash and PSRAM, and includes the simple onboard peripherals.

```yaml file=config.yaml
```

### Audio Configuration

Set up the ES8311 codec with speaker and microphone.

```yaml file=audio.yaml
```

### Ethernet Configuration

```yaml file=ethernet.yaml
```
