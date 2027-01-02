---
title: Waveshare ESP32-P4-Nano
date-published: 2025-11-17
type: misc
standard: Global
board: esp32
---

![Waveshare ESP32-P4-Nano](waveshare-esp32-p4-nano.webp "Waveshare ESP32-P4-Nano")

Model reference: ESP32-P4-Nano

Manufacturer: [Waveshare](https://www.waveshare.com/)

## Product Description

The Waveshare ESP32-P4-Nano is a development board based on the ESP32-P4 chip featuring dual-core RISC-V
processors with advanced image and video processing capabilities. The board includes an onboard ESP32-C6-MINI
module for Wi-Fi 6 and Bluetooth 5/BLE connectivity, making it ideal for IoT applications requiring wireless
communication alongside high-performance computing.

### Key Features

- ESP32-P4 dual-core RISC-V processors
- 32MB PSRAM (in chip package)
- 16MB NOR Flash
- ESP32-C6-MINI coprocessor for Wi-Fi 6 and Bluetooth 5/BLE
- MIPI 2-lane DSI display interface
- MIPI 2-lane CSI camera interface with ISP
- 100M Ethernet (IP101 PHY)
- USB 2.0 OTG High-Speed on a USB Type-A port
- SDIO 3.0 TF card slot
- 28 programmable GPIOs
- Onboard microphone
- Speaker header (8Ω 2W)
- RTC battery support
- USB Type-C connector for power, flashing and logs (CH343 USB to UART)

## GPIO Pinout

### ESP32 Hosted (ESP32-C6 Coprocessor)

The board uses the ESP32-C6-MINI module as a coprocessor for Wi-Fi and Bluetooth connectivity via SDIO:

| Function | GPIO   |
|----------|--------|
| Reset    | GPIO54 |
| CMD      | GPIO19 |
| CLK      | GPIO18 |
| D0       | GPIO14 |
| D1       | GPIO15 |
| D2       | GPIO16 |
| D3       | GPIO17 |

### Ethernet (IP101 PHY)

| Function | GPIO   |
|----------|--------|
| MDC      | GPIO31 |
| MDIO     | GPIO52 |
| Power    | GPIO51 |
| CLK      | GPIO50 |

### Audio (ES8311 Codec)

These pins come from the schematic.

| Function           | GPIO   |
|--------------------|--------|
| I2C SDA            | GPIO7  |
| I2C SCL            | GPIO8  |
| I2S MCLK           | GPIO13 |
| I2S BCLK           | GPIO12 |
| I2S LRCLK          | GPIO10 |
| I2S DOUT (to DAC)  | GPIO9  |
| I2S DIN (from ADC) | GPIO11 |
| Amplifier enable   | GPIO53 |

The I2C bus is also connected to the display and camera connectors.

### microSD Card

These pins come from the schematic.

| Function | GPIO                           |
|----------|--------------------------------|
| CLK      | GPIO43                         |
| CMD      | GPIO44                         |
| D0       | GPIO39                         |
| D1       | GPIO40                         |
| D2       | GPIO41                         |
| D3       | GPIO42                         |
| Power    | GPIO45 (low turns the card on) |

The card is powered by the ESP32-P4's internal LDO channel 4.

### Other

| Function    | GPIO                           |
|-------------|--------------------------------|
| BOOT button | GPIO35 (also used by Ethernet) |
| UART0 TX    | GPIO37                         |
| UART0 RX    | GPIO38                         |

## Basic Configuration

This configuration uses the ESP32-C6 coprocessor for Wi-Fi:

```yaml file=config.yaml
```

The boot log shows the chip revision. Boards with a chip before revision 3, such as v1.3, need
`board: esp32-p4-evboard`. For revision 3 and later, use `board: esp32-p4_r3-evboard`.

## Bluetooth Proxy Configuration

The ESP32-C6 coprocessor also provides Bluetooth. If Bluetooth does not start, first
[update the coprocessor firmware](#coprocessor-firmware-update). Add this to the basic configuration:

```yaml file=bluetooth-proxy.yaml
```

## Ethernet Configuration

This configuration uses the onboard 100M Ethernet with the IP101 PHY instead of Wi-Fi:

```yaml file=ethernet.yaml
```

## USB Host Configuration

The USB Type-A port is connected directly to the high-speed USB controller of the ESP32-P4 and supplies 5 V to the
device that is plugged in. There is no jumper to set. Add this to the basic configuration, together with a component
that uses the device, such as [USB UART](https://esphome.io/components/usb_uart/):

```yaml file=usb-host.yaml
```

Use a USB cable with data lines. With a charge-only cable the device gets power but is not detected.

## Coprocessor Firmware Update

The board can come with old firmware on the ESP32-C6. Bluetooth then does not start, and the log shows
`major version mismatch` and `Co-processor not responding; BLE disabled`.

To update the ESP32-C6 without a network connection, add this to the basic configuration and flash the board over
USB. The update starts 5 seconds after boot, takes about 10 seconds, and then the board restarts:

```yaml file=coprocessor-update-offline.yaml
```

This example installs version 3.1.0, which matches ESPHome 2026.12. When the log shows `Coprocessor Version: 3.1.0`,
remove these lines from your configuration.

For later updates, add this to the basic configuration. It needs a network connection, and an update appears in Home
Assistant when a newer compatible firmware is available:

```yaml file=coprocessor-update.yaml
```

## Links

- [Product Page](https://www.waveshare.com/esp32-p4-nano.htm)
- [Wiki Documentation](https://www.waveshare.com/wiki/ESP32-P4-NANO)
- [Schematic](https://files.waveshare.com/wiki/ESP32-P4-NANO/ESP32-P4-NANO-schematic.pdf)
