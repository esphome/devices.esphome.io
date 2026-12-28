---
title: 4 SPST Relays + 4 Latching DPDT Relays - IoTextra Relay
date-published: 2026-12-27
type: relay
standard: global
board: esp32, rp2040
difficulty: 2
project-url: https://makethingshappy.io/products/iotextra-relay
---

![IoTextra Relay with IoTsmart ESP32-S3](iotextra-relay-iotsmart-esp32-s3.webp "IoTextra Relay with IoTsmart ESP32-S3")

## General Notes

IoTextra Relay is an 8-channel relay module: four ordinary SPST relays and four latching (bistable) relays. An ordinary
relay drops out when power fails. A latching relay switches with a short pulse and holds its position without coil
power, so a power failure by itself does not move the contacts. At boot the configuration restores the saved state; the
notes below list the cases when the contacts can move. Use the latching channels for loads that should keep their
position (valves, bypass, enable signals) and the SPST channels where the load must turn off.

- 4 SPST relays RS1-RS4, Panasonic APAN3105 or Hongfa HF49FD, 5 A at 250 VAC / 30 VDC, over GPIO (AP0-AP3 on the HOST
  connector)
- 4 latching DPDT relays RL1-RL4 (KEMET EC2-5SNU), max 250 VAC / 220 VDC, max 2 A, max 60 W / 125 VA, over I2C (TCA9534
  or TCA9534A and four DRV8837C drivers); one contact group goes to the terminals, the other drives the status LED
- Status LEDs for all 8 channels; 5 VDC supply, 47 x 56 mm
- HOST and Qwiic connectors
- Works with Raspberry Pi, Raspberry Pi Pico / Pico 2 (RP2040 / RP2350) and ESP32; part of the IoTextra series,
  compatible with IoTsmart and IoTbase
- Open source hardware

Datasheet, schematic and 3D model: [IoTextra-Digital
repository](https://github.com/makethingshappy/IoTextra-Digital/tree/main/Relay). ESPHome configurations for other
carriers: [MTH-for-ESPHome](https://github.com/makethingshappy/MTH-for-ESPHome). Tasmota templates:
[IoThome](https://github.com/makethingshappy/IoThome).

![IoTextra Relay, top view](iotextra-relay-top.webp "IoTextra Relay, top view")

## Supported carriers

| Relay version | Carrier | ESPHome configuration |
| --- | --- | --- |
| 3.02 | IoTsmart ESP32-S3 1.02 | [iotextra-relay-v3-02-iotsmart-esp32s3-v1-02-gpio.yaml](https://github.com/makethingshappy/MTH-for-ESPHome/blob/b943cf962b56dd7b46c657a5cb91dd9a1f3671f2/Configs/IoTsmart_ESP32-S3/iotextra-relay-v3-02-iotsmart-esp32s3-v1-02-gpio.yaml) |
| 3.02 | IoTsmart ESP32-S3 2.01 | [iotextra-relay-v3-02-iotsmart-esp32s3-v2-01-gpio.yaml](https://github.com/makethingshappy/MTH-for-ESPHome/blob/b943cf962b56dd7b46c657a5cb91dd9a1f3671f2/Configs/IoTsmart_ESP32-S3/iotextra-relay-v3-02-iotsmart-esp32s3-v2-01-gpio.yaml) |
| 3.02 | IoTsmart XIAO 1.02 + XIAO ESP32-S3 | [iotextra-relay-v3-02-iotsmart-xiao-v1-02-xiao-esp32s3-gpio.yaml](https://github.com/makethingshappy/MTH-for-ESPHome/blob/b943cf962b56dd7b46c657a5cb91dd9a1f3671f2/Configs/IoTsmart_XIAO_XIAO-ESP32-S3/iotextra-relay-v3-02-iotsmart-xiao-v1-02-xiao-esp32s3-gpio.yaml) |
| 3.02 | IoTsmart XIAO 2.01 + XIAO ESP32-S3 | [iotextra-relay-v3-02-iotsmart-xiao-v2-01-xiao-esp32s3-gpio.yaml](https://github.com/makethingshappy/MTH-for-ESPHome/blob/b943cf962b56dd7b46c657a5cb91dd9a1f3671f2/Configs/IoTsmart_XIAO_XIAO-ESP32-S3/iotextra-relay-v3-02-iotsmart-xiao-v2-01-xiao-esp32s3-gpio.yaml) |
| 3.02 | IoTbase NANO 3.06 + Waveshare ESP32-S3-Nano | [iotextra-relay-v3-02-iotbase-nano-v3-06-ws-esp32s3-nano-gpio.yaml](https://github.com/makethingshappy/MTH-for-ESPHome/blob/b943cf962b56dd7b46c657a5cb91dd9a1f3671f2/Configs/IoTbase_NANO_Waveshare-ESP32-S3-NANO/iotextra-relay-v3-02-iotbase-nano-v3-06-ws-esp32s3-nano-gpio.yaml) |
| 3.02 | IoTbase PICO 3.05 + Raspberry Pi Pico W | [iotextra-relay-v3-02-iotbase-pico-v3-05-pico-w-gpio.yaml](https://github.com/makethingshappy/MTH-for-ESPHome/blob/b943cf962b56dd7b46c657a5cb91dd9a1f3671f2/Configs/IoTbase_PICO_Raspberry-Pi-Pico-W/iotextra-relay-v3-02-iotbase-pico-v3-05-pico-w-gpio.yaml) |
| 3.02 | IoTbase PICO 3.06 + Raspberry Pi Pico W | [iotextra-relay-v3-02-iotbase-pico-v3-06-pico-w-gpio.yaml](https://github.com/makethingshappy/MTH-for-ESPHome/blob/b943cf962b56dd7b46c657a5cb91dd9a1f3671f2/Configs/IoTbase_PICO_Raspberry-Pi-Pico-W/iotextra-relay-v3-02-iotbase-pico-v3-06-pico-w-gpio.yaml) |
| 3.02 | IoTbase PICO 3.05 + Raspberry Pi Pico 2 W | [iotextra-relay-v3-02-iotbase-pico-v3-05-pico2-w-gpio.yaml](https://github.com/makethingshappy/MTH-for-ESPHome/blob/b943cf962b56dd7b46c657a5cb91dd9a1f3671f2/Configs/IoTbase_PICO_Raspberry-Pi-Pico-2-W/iotextra-relay-v3-02-iotbase-pico-v3-05-pico2-w-gpio.yaml) |
| 3.02 | IoTbase PICO 3.06 + Raspberry Pi Pico 2 W | [iotextra-relay-v3-02-iotbase-pico-v3-06-pico2-w-gpio.yaml](https://github.com/makethingshappy/MTH-for-ESPHome/blob/b943cf962b56dd7b46c657a5cb91dd9a1f3671f2/Configs/IoTbase_PICO_Raspberry-Pi-Pico-2-W/iotextra-relay-v3-02-iotbase-pico-v3-06-pico2-w-gpio.yaml) |

## GPIO and I2C

HOST connector lines AP0..AP3 drive the SPST relays RS1..RS4. AP5 is the common nSLEEP of the latching relay drivers.
GPIO numbers by carrier:

| Signal | HOST line | IoTsmart ESP32-S3 (1.02 and 2.01) | IoTsmart XIAO (1.02 and 2.01) + XIAO ESP32-S3 | IoTbase NANO + Waveshare ESP32-S3-Nano | IoTbase PICO + Raspberry Pi Pico W / Pico 2 W |
| --- | --- | --- | --- | --- | --- |
| RS1 | AP0 | GPIO8 | GPIO8 | GPIO9 | GPIO10 |
| RS2 | AP1 | GPIO9 | GPIO9 | GPIO10 | GPIO11 |
| RS3 | AP2 | GPIO10 | GPIO7 | GPIO17 | GPIO12 |
| RS4 | AP3 | GPIO11 | GPIO44 | GPIO18 | GPIO13 |
| nSLEEP | AP5 | GPIO5 | GPIO2 | GPIO3 | GPIO15 |
| I2C SDA / SCL | HOST-P12 pins 11 / 12 | GPIO16 / GPIO15 | GPIO5 / GPIO6 | GPIO11 / GPIO12 | GPIO20 / GPIO21 |

SPST relays are active-low on the HOST line (logical 0 switches a relay on), so they are declared with
`inverted: true`.

The latching relays are connected to the I2C expander, two expander pins per relay:

| Relay | Set (on) | Reset (off) |
| --- | --- | --- |
| RL1 | P1 | P0 |
| RL2 | P3 | P2 |
| RL3 | P5 | P4 |
| RL4 | P7 | P6 |

The expander address is 0x20-0x27 (TCA9534) or 0x38-0x3F (TCA9534A), set by solder jumpers SB1-SB3. Take the address
from the I2C scan in the ESPHome log and set it in `tca_address`.

## Configuration

Hardware part of the ESPHome configuration for IoTsmart ESP32-S3 1.02, maintained by Make Things Happy: board, I2C, the
relay expander and the relays. Add your own `wifi`, `api` and `ota` settings.

```yaml file=config.yaml
```

The full configuration (Wi-Fi, API, OTA, web server) is [on
GitHub](https://github.com/makethingshappy/MTH-for-ESPHome/blob/b943cf962b56dd7b46c657a5cb91dd9a1f3671f2/Configs/IoTsmart_ESP32-S3/iotextra-relay-v3-02-iotsmart-esp32s3-v1-02-gpio.yaml);
it reads the Wi-Fi credentials from your `secrets.yaml`.
The other carriers have their own files, linked in the table above.

![IoTextra Relay, bottom view](iotextra-relay-bottom.webp "IoTextra Relay, bottom view")

## Notes

- Latching relays: the module has no readback of the contacts. ESPHome saves the state to flash within 1 s after a
  change (`flash_write_interval: 1s`) and at boot sends a pulse in the saved direction. If the saved state matches the
  relay, the contacts do not move. They can move at boot in two cases: power failed before the last change was saved
  (the relay returns to the previous saved position), or there is no saved state, for example at the first start or
  after the flash was erased (the relay switches off).
- The SPST relays start in the off state (`restore_mode: ALWAYS_OFF`).
- Keep the nSLEEP switch before the latching relays in the configuration: the drivers must be enabled before the first
  pulse.
- Mounting: on IoTsmart 2.xx (V-HOST connector) and on IoTbase carriers, Relay 3.02 (all SKUs) can be installed only
  with a spacer (Height Extender) or via a cable connection.
- Do not use `board: esp32-s3-devkitc-1` for IoTsmart ESP32-S3. Use `variant: esp32s3`, `flash_size: 4MB` and `psram:
  mode: quad`, as in the configuration above.
- IoTsmart ESP32-S3 has a native USB port (no UART bridge): flash the first firmware over USB, later updates over the
  air.
- IoTsmart XIAO uses the Seeed XIAO ESP32-S3, which has no on-board antenna: fit an external 2.4 GHz antenna with a U.FL
  plug before the first start.
- On IoTsmart XIAO, RS4 uses GPIO44 (UART0 RX). On IoTbase NANO, nSLEEP uses GPIO3 (a strapping pin).
- IoTbase PICO with Raspberry Pi Pico W or Pico 2 W uses the RP2 platform (`rp2:`, `board: rpipicow` for the Pico W,
  `board: rpipico2w` for the Pico 2 W). First flash: hold BOOTSEL while plugging in USB and copy the `firmware.uf2`
  file to the RPI-RP2 (Pico W) or RP2350 (Pico 2 W) drive; later updates over the air.
- Windows: if your user name contains a space, ESP-IDF builds can fail. Set `ESPHOME_ESP_IDF_PREFIX` and
  `ESPHOME_DATA_DIR` to a path without spaces.
