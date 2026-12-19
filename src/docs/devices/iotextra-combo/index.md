---
title: 2 Analog Inputs (ADS1115) + 2 SPDT Relays - IoTextra Combo
date-published: 2026-12-19
type: misc
standard: global
board: esp32, rp2040
difficulty: 2
project-url: https://makethingshappy.io/products/iotextra-combo
---

![IoTextra Combo with IoTsmart ESP32-S3](iotextra-combo-iotsmart-esp32-s3.webp "IoTextra Combo with IoTsmart ESP32-S3")

## General Notes

IoTextra Combo combines two differential analog inputs (16-bit ADS1115) and two SPDT relays on one module. It reads a
sensor or transmitter and switches a load from the same board: pumps, valves, heaters and fans controlled by pressure,
level or temperature, in process control, building automation and smart farming.

- Analog inputs: voltage 0-0.5 V, 0-5 V, 0-10 V, ±0.5 V, ±5 V, ±10 V; current 0-20 mA, 4-20 mA, ±20 mA, 0-40 mA
- 2 SPDT relays, 10 A, 250 VAC / 30 VDC
- Relays over GPIO (AP0, AP1 on the HOST connector) and/or I2C (TCA9534); analog inputs over I2C (ADS1115)
- HOST and Qwiic connectors; 5 VDC supply, 47 x 56 mm
- Works with Raspberry Pi, Raspberry Pi Pico / Pico 2 (RP2040 / RP2350) and ESP32; part of the IoTextra series,
  compatible with IoTsmart and IoTbase
- Open source hardware

Datasheet, schematic and 3D model: [IoTextra-Combo
repository](https://github.com/makethingshappy/IoTextra-Combo/tree/main/Combo). ESPHome configurations for other
carriers: [MTH-for-ESPHome](https://github.com/makethingshappy/MTH-for-ESPHome).

![IoTextra Combo, top view](iotextra-combo-top.webp "IoTextra Combo, top view")

## Supported carriers

| Combo version | Carrier | ESPHome configuration |
| --- | --- | --- |
| 3.04 | IoTsmart ESP32-S3 1.02 | [iotextra-combo-v3-04-iotsmart-esp32s3-v1-02-gpio.yaml](https://github.com/makethingshappy/MTH-for-ESPHome/blob/2e9c034142fcaab2c74beffe69f5801d073e85ad/Configs/IoTsmart_ESP32-S3/iotextra-combo-v3-04-iotsmart-esp32s3-v1-02-gpio.yaml) |
| 3.04 | IoTsmart ESP32-S3 2.01 | [iotextra-combo-v3-04-iotsmart-esp32s3-v2-01-gpio.yaml](https://github.com/makethingshappy/MTH-for-ESPHome/blob/2e9c034142fcaab2c74beffe69f5801d073e85ad/Configs/IoTsmart_ESP32-S3/iotextra-combo-v3-04-iotsmart-esp32s3-v2-01-gpio.yaml) |
| 3.04 | IoTsmart XIAO 1.02 + XIAO ESP32-S3 | [iotextra-combo-v3-04-iotsmart-xiao-v1-02-xiao-esp32s3-gpio.yaml](https://github.com/makethingshappy/MTH-for-ESPHome/blob/2e9c034142fcaab2c74beffe69f5801d073e85ad/Configs/IoTsmart_XIAO_XIAO-ESP32-S3/iotextra-combo-v3-04-iotsmart-xiao-v1-02-xiao-esp32s3-gpio.yaml) |
| 3.04 | IoTsmart XIAO 2.01 + XIAO ESP32-S3 | [iotextra-combo-v3-04-iotsmart-xiao-v2-01-xiao-esp32s3-gpio.yaml](https://github.com/makethingshappy/MTH-for-ESPHome/blob/2e9c034142fcaab2c74beffe69f5801d073e85ad/Configs/IoTsmart_XIAO_XIAO-ESP32-S3/iotextra-combo-v3-04-iotsmart-xiao-v2-01-xiao-esp32s3-gpio.yaml) |
| 3.04 | IoTbase NANO 3.06 + Waveshare ESP32-S3-Nano | [iotextra-combo-v3-04-iotbase-nano-v3-06-ws-esp32s3-nano-gpio.yaml](https://github.com/makethingshappy/MTH-for-ESPHome/blob/2e9c034142fcaab2c74beffe69f5801d073e85ad/Configs/IoTbase_NANO_Waveshare-ESP32-S3-NANO/iotextra-combo-v3-04-iotbase-nano-v3-06-ws-esp32s3-nano-gpio.yaml) |
| 3.04 | IoTbase PICO 3.05 + Raspberry Pi Pico W | [iotextra-combo-v3-04-iotbase-pico-v3-05-pico-w-gpio.yaml](https://github.com/makethingshappy/MTH-for-ESPHome/blob/2e9c034142fcaab2c74beffe69f5801d073e85ad/Configs/IoTbase_PICO_Raspberry-Pi-Pico-W/iotextra-combo-v3-04-iotbase-pico-v3-05-pico-w-gpio.yaml) |
| 3.04 | IoTbase PICO 3.05 + Raspberry Pi Pico 2 W | [iotextra-combo-v3-04-iotbase-pico-v3-05-pico2-w-gpio.yaml](https://github.com/makethingshappy/MTH-for-ESPHome/blob/2e9c034142fcaab2c74beffe69f5801d073e85ad/Configs/IoTbase_PICO_Raspberry-Pi-Pico-2-W/iotextra-combo-v3-04-iotbase-pico-v3-05-pico2-w-gpio.yaml) |
| 3.04 | IoTbase PICO 3.06 + Raspberry Pi Pico 2 W | [iotextra-combo-v3-04-iotbase-pico-v3-06-pico2-w-gpio.yaml](https://github.com/makethingshappy/MTH-for-ESPHome/blob/2e9c034142fcaab2c74beffe69f5801d073e85ad/Configs/IoTbase_PICO_Raspberry-Pi-Pico-2-W/iotextra-combo-v3-04-iotbase-pico-v3-06-pico2-w-gpio.yaml) |

## GPIO and I2C

HOST connector lines AP0 and AP1 drive relays RL1 and RL2. The ADS1115 reads the analog inputs over the HOST I2C bus.

| Signal | HOST line | IoTsmart ESP32-S3 (1.02 and 2.01) | IoTsmart XIAO (1.02 and 2.01) + XIAO ESP32-S3 | IoTbase NANO + Waveshare ESP32-S3-Nano | IoTbase PICO + Raspberry Pi Pico W / Pico 2 W |
| --- | --- | --- | --- | --- | --- |
| RL1 | AP0 | GPIO8 | GPIO8 | GPIO9 | GPIO10 |
| RL2 | AP1 | GPIO9 | GPIO9 | GPIO10 | GPIO11 |
| I2C SDA / SCL | HOST-P12 pins 11 / 12 | GPIO16 / GPIO15 | GPIO5 / GPIO6 | GPIO11 / GPIO12 | GPIO20 / GPIO21 |

The relays are active-low on the HOST line (relay on = 0), so both pins are declared with `inverted: true`.

ADS1115 (U2) address: 0x49 with SB2 open (default), 0x48 with SB2 closed. AI1 is AIN0-AIN1, AI2 is AIN2-AIN3. Each
channel is differential: the ADS1115 measures the op-amp output against a 2.5 V reference. The input value is the ADC
reading multiplied by a fixed factor: 4.2084 for voltage (V), 16.922 for current (mA), with the default 24.95 kOhm
range resistors.

## Configuration

Hardware part of the ESPHome configuration for IoTsmart ESP32-S3 1.02, maintained by Make Things Happy: board, I2C,
the two relays, the ADS1115 and the two analog channels. Add your own `wifi`, `api` and `ota` settings.

```yaml file=config.yaml
```

The full configuration (Wi-Fi, API, OTA, web server) is [on
GitHub](https://github.com/makethingshappy/MTH-for-ESPHome/blob/2e9c034142fcaab2c74beffe69f5801d073e85ad/Configs/IoTsmart_ESP32-S3/iotextra-combo-v3-04-iotsmart-esp32s3-v1-02-gpio.yaml);
it reads the Wi-Fi credentials from your `secrets.yaml`.
The other carriers have their own files, linked in the table above.

![IoTextra Combo, bottom view](iotextra-combo-bottom.webp "IoTextra Combo, bottom view")

## Notes

- Mounting: on IoTsmart 2.xx (V-HOST connector) and on IoTbase carriers, Combo 3.04 (all SKUs) can be installed only
  with a spacer (Height Extender) or via a cable connection.
- Each analog channel has its range in the `substitutions` block at the top of the configuration: ADC gain, scale
  factor, unit and device class (`voltage` or `current`). The comment above the block lists the values for every
  range. Set them to match the jumpers of the module.
- Current input: connect the CS terminal of the channel to IN+ with a wire jumper; this switches in the 248.7 Ohm
  shunt.
- The relays start in the off state (`restore_mode: ALWAYS_OFF`).
- Do not use `board: esp32-s3-devkitc-1` for IoTsmart ESP32-S3. Use `variant: esp32s3`, `flash_size: 4MB` and `psram:
  mode: quad`, as in the configuration above.
- IoTsmart ESP32-S3 has a native USB port (no UART bridge): flash the first firmware over USB, later updates over the
  air.
- IoTsmart XIAO uses the Seeed XIAO ESP32-S3, which has no on-board antenna: fit an external 2.4 GHz antenna with a U.FL
  plug before the first start.
- IoTbase PICO with Raspberry Pi Pico W or Pico 2 W uses the RP2 platform (`rp2:`, `board: rpipicow` for the Pico W,
  `board: rpipico2w` for the Pico 2 W). First flash: hold BOOTSEL while plugging in USB and copy the `firmware.uf2`
  file to the RPI-RP2 (Pico W) or RP2350 (Pico 2 W) drive; later updates over the air.
- Windows: if your user name contains a space, ESP-IDF builds can fail. Set `ESPHOME_ESP_IDF_PREFIX` and
  `ESPHOME_DATA_DIR` to a path without spaces.
- I2C control of the relays (TCA9534) is not covered by these configurations yet.
