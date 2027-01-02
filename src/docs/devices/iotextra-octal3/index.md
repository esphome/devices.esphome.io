---
title: 4 Digital Inputs + 4 Latching DPDT Relays - IoTextra Octal3
date-published: 2026-12-27
type: misc
standard: global
board: esp32, rp2040
difficulty: 2
project-url: https://makethingshappy.io/products/iotextra-octal3
---

![IoTextra Octal3 with IoTsmart ESP32-S3](iotextra-octal3-iotsmart-esp32-s3.webp "IoTextra Octal3 with IoTsmart ESP32-S3")

## General Notes

IoTextra Octal3 is an 8-channel module with four isolated digital inputs and four latching (bistable) relays. A latching
relay switches with a short pulse and holds its position without coil power, so a power failure by itself does not move
the contacts. At boot the configuration restores the saved state; the notes below list the cases when the contacts can
move. Typical loads: valves, bypass and enable signals.

- 4 digital inputs, up to 36 VDC, 3750 Vrms isolation
- 4 latching DPDT relays (KEMET EC2-5SNU or compatible); one contact group goes to the terminals, the other drives the
  relay status LED
- Relay contacts: max 250 VAC / 220 VDC, max 2 A, max 60 W / 125 VA
- Inputs over GPIO (AP0-AP3 on the HOST connector); relays over I2C (TCA9534 or TCA9534A and four DRV8837C drivers)
- HOST-P12 and Qwiic connectors; 5 VDC supply
- Works with Raspberry Pi, Raspberry Pi Pico / Pico 2 (RP2040 / RP2350) and ESP32; part of the IoTextra series,
  compatible with IoTsmart and IoTbase
- Open source hardware

Datasheet, schematic and 3D model: [IoTextra-Digital
repository](https://github.com/makethingshappy/IoTextra-Digital/tree/main/Octal3). ESPHome configurations for other
carriers: [MTH-for-ESPHome](https://github.com/makethingshappy/MTH-for-ESPHome). Tasmota templates:
[IoThome](https://github.com/makethingshappy/IoThome).

![IoTextra Octal3, top view](iotextra-octal3-top.webp "IoTextra Octal3, top view")

## Supported carriers

| Octal3 version | Carrier | ESPHome configuration |
| --- | --- | --- |
| 3.02 | IoTsmart ESP32-S3 1.02 | [iotextra-octal3-v3-02-iotsmart-esp32s3-v1-02-gpio.yaml](https://github.com/makethingshappy/MTH-for-ESPHome/blob/b943cf962b56dd7b46c657a5cb91dd9a1f3671f2/Configs/IoTsmart_ESP32-S3/iotextra-octal3-v3-02-iotsmart-esp32s3-v1-02-gpio.yaml) |
| 3.02 | IoTsmart ESP32-S3 2.01 | [iotextra-octal3-v3-02-iotsmart-esp32s3-v2-01-gpio.yaml](https://github.com/makethingshappy/MTH-for-ESPHome/blob/b943cf962b56dd7b46c657a5cb91dd9a1f3671f2/Configs/IoTsmart_ESP32-S3/iotextra-octal3-v3-02-iotsmart-esp32s3-v2-01-gpio.yaml) |
| 3.02 | IoTsmart XIAO 1.02 + XIAO ESP32-S3 | [iotextra-octal3-v3-02-iotsmart-xiao-v1-02-xiao-esp32s3-gpio.yaml](https://github.com/makethingshappy/MTH-for-ESPHome/blob/b943cf962b56dd7b46c657a5cb91dd9a1f3671f2/Configs/IoTsmart_XIAO_XIAO-ESP32-S3/iotextra-octal3-v3-02-iotsmart-xiao-v1-02-xiao-esp32s3-gpio.yaml) |
| 3.02 | IoTsmart XIAO 2.01 + XIAO ESP32-S3 | [iotextra-octal3-v3-02-iotsmart-xiao-v2-01-xiao-esp32s3-gpio.yaml](https://github.com/makethingshappy/MTH-for-ESPHome/blob/b943cf962b56dd7b46c657a5cb91dd9a1f3671f2/Configs/IoTsmart_XIAO_XIAO-ESP32-S3/iotextra-octal3-v3-02-iotsmart-xiao-v2-01-xiao-esp32s3-gpio.yaml) |
| 3.02 | IoTbase NANO 3.06 + Waveshare ESP32-S3-Nano | [iotextra-octal3-v3-02-iotbase-nano-v3-06-ws-esp32s3-nano-gpio.yaml](https://github.com/makethingshappy/MTH-for-ESPHome/blob/b943cf962b56dd7b46c657a5cb91dd9a1f3671f2/Configs/IoTbase_NANO_Waveshare-ESP32-S3-NANO/iotextra-octal3-v3-02-iotbase-nano-v3-06-ws-esp32s3-nano-gpio.yaml) |
| 3.02 | IoTbase PICO 3.05 + Raspberry Pi Pico W | [iotextra-octal3-v3-02-iotbase-pico-v3-05-pico-w-gpio.yaml](https://github.com/makethingshappy/MTH-for-ESPHome/blob/b943cf962b56dd7b46c657a5cb91dd9a1f3671f2/Configs/IoTbase_PICO_Raspberry-Pi-Pico-W/iotextra-octal3-v3-02-iotbase-pico-v3-05-pico-w-gpio.yaml) |
| 3.02 | IoTbase PICO 3.06 + Raspberry Pi Pico W | [iotextra-octal3-v3-02-iotbase-pico-v3-06-pico-w-gpio.yaml](https://github.com/makethingshappy/MTH-for-ESPHome/blob/b943cf962b56dd7b46c657a5cb91dd9a1f3671f2/Configs/IoTbase_PICO_Raspberry-Pi-Pico-W/iotextra-octal3-v3-02-iotbase-pico-v3-06-pico-w-gpio.yaml) |
| 3.02 | IoTbase PICO 3.05 + Raspberry Pi Pico 2 W | [iotextra-octal3-v3-02-iotbase-pico-v3-05-pico2-w-gpio.yaml](https://github.com/makethingshappy/MTH-for-ESPHome/blob/b943cf962b56dd7b46c657a5cb91dd9a1f3671f2/Configs/IoTbase_PICO_Raspberry-Pi-Pico-2-W/iotextra-octal3-v3-02-iotbase-pico-v3-05-pico2-w-gpio.yaml) |
| 3.02 | IoTbase PICO 3.06 + Raspberry Pi Pico 2 W | [iotextra-octal3-v3-02-iotbase-pico-v3-06-pico2-w-gpio.yaml](https://github.com/makethingshappy/MTH-for-ESPHome/blob/b943cf962b56dd7b46c657a5cb91dd9a1f3671f2/Configs/IoTbase_PICO_Raspberry-Pi-Pico-2-W/iotextra-octal3-v3-02-iotbase-pico-v3-06-pico2-w-gpio.yaml) |

## GPIO and I2C

HOST connector lines AP0..AP3 carry inputs IN1..IN4. AP5 is the common nSLEEP of the relay drivers. GPIO numbers by
carrier:

| Signal | HOST line | IoTsmart ESP32-S3 (1.02 and 2.01) | IoTsmart XIAO (1.02 and 2.01) + XIAO ESP32-S3 | IoTbase NANO + Waveshare ESP32-S3-Nano | IoTbase PICO + Raspberry Pi Pico W / Pico 2 W |
| --- | --- | --- | --- | --- | --- |
| IN1 | AP0 | GPIO8 | GPIO8 | GPIO9 | GPIO10 |
| IN2 | AP1 | GPIO9 | GPIO9 | GPIO10 | GPIO11 |
| IN3 | AP2 | GPIO10 | GPIO7 | GPIO17 | GPIO12 |
| IN4 | AP3 | GPIO11 | GPIO44 | GPIO18 | GPIO13 |
| nSLEEP | AP5 | GPIO5 | GPIO2 | GPIO3 | GPIO15 |
| I2C SDA / SCL | HOST-P12 pins 11 / 12 | GPIO16 / GPIO15 | GPIO5 / GPIO6 | GPIO11 / GPIO12 | GPIO20 / GPIO21 |

Inputs are active-low on the HOST line (an applied input reads as logical 0), so they are declared with
`inverted: true`.

The relays are connected to the I2C expander, two expander pins per relay:

| Relay | Set (on) | Reset (off) |
| --- | --- | --- |
| K1 | P1 | P0 |
| K2 | P3 | P2 |
| K3 | P5 | P4 |
| K4 | P7 | P6 |

The expander address is 0x20-0x27 (TCA9534) or 0x38-0x3F (TCA9534A), set by switch SW1. Take the address from the I2C
scan in the ESPHome log and set it in `tca_address`.

## Configuration

Hardware part of the ESPHome configuration for IoTsmart ESP32-S3 1.02, maintained by Make Things Happy: board, I2C, the
relay expander, the inputs and the relays. Add your own `wifi`, `api` and `ota` settings.

```yaml file=config.yaml
```

The full configuration (Wi-Fi, API, OTA, web server) is [on
GitHub](https://github.com/makethingshappy/MTH-for-ESPHome/blob/b943cf962b56dd7b46c657a5cb91dd9a1f3671f2/Configs/IoTsmart_ESP32-S3/iotextra-octal3-v3-02-iotsmart-esp32s3-v1-02-gpio.yaml);
it reads the Wi-Fi credentials from your `secrets.yaml`.
The other carriers have their own files, linked in the table above.

![IoTextra Octal3, bottom view](iotextra-octal3-bottom.webp "IoTextra Octal3, bottom view")

## Notes

- Relay state: the module has no readback of the contacts. ESPHome saves the state to flash within 1 s after a
  change (`flash_write_interval: 1s`) and at boot sends a pulse in the saved direction. If the saved state matches the
  relay, the contacts do not move. They can move at boot in two cases: power failed before the last change was saved
  (the relay returns to the previous saved position), or there is no saved state, for example at the first start or
  after the flash was erased (the relay switches off).
- Keep the nSLEEP switch before the relays in the configuration: the drivers must be enabled before the first pulse.
- Mounting: on IoTsmart 2.xx (V-HOST connector) and on IoTbase carriers, Octal3 3.02 (all SKUs) can be installed only
  with a spacer (Height Extender) or via a cable connection.
- Do not use `board: esp32-s3-devkitc-1` for IoTsmart ESP32-S3. Use `variant: esp32s3`, `flash_size: 4MB` and `psram:
  mode: quad`, as in the configuration above.
- IoTsmart ESP32-S3 has a native USB port (no UART bridge): flash the first firmware over USB, later updates over the
  air.
- IoTsmart XIAO uses the Seeed XIAO ESP32-S3, which has no on-board antenna: fit an external 2.4 GHz antenna with a U.FL
  plug before the first start.
- On IoTsmart XIAO, IN4 uses GPIO44 (UART0 RX). On IoTbase NANO, nSLEEP uses GPIO3 (a strapping pin).
- IoTbase PICO with Raspberry Pi Pico W or Pico 2 W uses the RP2 platform (`rp2:`, `board: rpipicow` for the Pico W,
  `board: rpipico2w` for the Pico 2 W). First flash: hold BOOTSEL while plugging in USB and copy the `firmware.uf2`
  file to the RPI-RP2 (Pico W) or RP2350 (Pico 2 W) drive; later updates over the air.
- Windows: if your user name contains a space, ESP-IDF builds can fail. Set `ESPHOME_ESP_IDF_PREFIX` and
  `ESPHOME_DATA_DIR` to a path without spaces.
