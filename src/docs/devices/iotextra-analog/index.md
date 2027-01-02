---
title: 4 Analog Inputs (ADS1115) - IoTextra Analog
date-published: 2026-12-19
type: sensor
standard: global
board: esp32, rp2040
difficulty: 2
project-url: https://makethingshappy.io/products/iotextra-analog
---

![IoTextra Analog with IoTsmart ESP32-S3](iotextra-analog-iotsmart-esp32-s3.webp "IoTextra Analog with IoTsmart ESP32-S3")

## General Notes

IoTextra Analog is a 4-channel differential analog input module with two 16-bit ADS1115 converters and a low-noise
analog front end. It measures industrial voltage and current signals from sensors and transmitters (pressure, level,
temperature, flow) for process monitoring, building automation, energy metering and smart farming.

- Voltage ranges 0-0.5 V, 0-5 V, 0-10 V, ±0.5 V, ±5 V, ±10 V; current ranges 0-20 mA, 4-20 mA, ±20 mA, 0-40 mA
- 4 differential channels, 16-bit resolution, up to 860 samples per second
- I2C only (2x ADS1115), HOST and Qwiic connectors; 5 VDC supply, 47 x 56 mm
- Works with Raspberry Pi, Raspberry Pi Pico / Pico 2 (RP2040 / RP2350) and ESP32; part of the IoTextra series,
  compatible with IoTsmart and IoTbase
- Open source hardware

Datasheet, schematic and 3D model: [IoTextra-Analog
repository](https://github.com/makethingshappy/IoTextra-Analog/tree/main/Analog). ESPHome configurations for other
carriers: [MTH-for-ESPHome](https://github.com/makethingshappy/MTH-for-ESPHome).

![IoTextra Analog, top view](iotextra-analog-top.webp "IoTextra Analog, top view")

## Supported carriers

| Analog version | Carrier | ESPHome configuration |
| --- | --- | --- |
| 3.12 | IoTsmart ESP32-S3 1.02 | [iotextra-analog-v3-12-iotsmart-esp32s3-v1-02-i2c.yaml](https://github.com/makethingshappy/MTH-for-ESPHome/blob/2e9c034142fcaab2c74beffe69f5801d073e85ad/Configs/IoTsmart_ESP32-S3/iotextra-analog-v3-12-iotsmart-esp32s3-v1-02-i2c.yaml) |
| 3.12 | IoTsmart ESP32-S3 2.01 | [iotextra-analog-v3-12-iotsmart-esp32s3-v2-01-i2c.yaml](https://github.com/makethingshappy/MTH-for-ESPHome/blob/2e9c034142fcaab2c74beffe69f5801d073e85ad/Configs/IoTsmart_ESP32-S3/iotextra-analog-v3-12-iotsmart-esp32s3-v2-01-i2c.yaml) |
| 3.12 | IoTsmart XIAO 1.02 + XIAO ESP32-S3 | [iotextra-analog-v3-12-iotsmart-xiao-v1-02-xiao-esp32s3-i2c.yaml](https://github.com/makethingshappy/MTH-for-ESPHome/blob/2e9c034142fcaab2c74beffe69f5801d073e85ad/Configs/IoTsmart_XIAO_XIAO-ESP32-S3/iotextra-analog-v3-12-iotsmart-xiao-v1-02-xiao-esp32s3-i2c.yaml) |
| 3.12 | IoTsmart XIAO 2.01 + XIAO ESP32-S3 | [iotextra-analog-v3-12-iotsmart-xiao-v2-01-xiao-esp32s3-i2c.yaml](https://github.com/makethingshappy/MTH-for-ESPHome/blob/2e9c034142fcaab2c74beffe69f5801d073e85ad/Configs/IoTsmart_XIAO_XIAO-ESP32-S3/iotextra-analog-v3-12-iotsmart-xiao-v2-01-xiao-esp32s3-i2c.yaml) |
| 3.12 | IoTbase NANO 3.06 + Waveshare ESP32-S3-Nano | [iotextra-analog-v3-12-iotbase-nano-v3-06-ws-esp32s3-nano-i2c.yaml](https://github.com/makethingshappy/MTH-for-ESPHome/blob/2e9c034142fcaab2c74beffe69f5801d073e85ad/Configs/IoTbase_NANO_Waveshare-ESP32-S3-NANO/iotextra-analog-v3-12-iotbase-nano-v3-06-ws-esp32s3-nano-i2c.yaml) |
| 3.12 | IoTbase PICO 3.05 + Raspberry Pi Pico W | [iotextra-analog-v3-12-iotbase-pico-v3-05-pico-w-i2c.yaml](https://github.com/makethingshappy/MTH-for-ESPHome/blob/2e9c034142fcaab2c74beffe69f5801d073e85ad/Configs/IoTbase_PICO_Raspberry-Pi-Pico-W/iotextra-analog-v3-12-iotbase-pico-v3-05-pico-w-i2c.yaml) |
| 3.12 | IoTbase PICO 3.05 + Raspberry Pi Pico 2 W | [iotextra-analog-v3-12-iotbase-pico-v3-05-pico2-w-i2c.yaml](https://github.com/makethingshappy/MTH-for-ESPHome/blob/2e9c034142fcaab2c74beffe69f5801d073e85ad/Configs/IoTbase_PICO_Raspberry-Pi-Pico-2-W/iotextra-analog-v3-12-iotbase-pico-v3-05-pico2-w-i2c.yaml) |
| 3.12 | IoTbase PICO 3.06 + Raspberry Pi Pico 2 W | [iotextra-analog-v3-12-iotbase-pico-v3-06-pico2-w-i2c.yaml](https://github.com/makethingshappy/MTH-for-ESPHome/blob/2e9c034142fcaab2c74beffe69f5801d073e85ad/Configs/IoTbase_PICO_Raspberry-Pi-Pico-2-W/iotextra-analog-v3-12-iotbase-pico-v3-06-pico2-w-i2c.yaml) |

## I2C

The module is read over I2C only. Both converters sit on the HOST I2C bus:

| ADC | Channels | Default address | Alternative address |
| --- | --- | --- | --- |
| U2 (ADS1115) | AI1, AI2 | 0x49 (SB2 open) | 0x48 (SB2 closed) |
| U4 (ADS1115) | AI3, AI4 | 0x4B (SB3 closed, SB4 open) | 0x4A (SB3 open, SB4 closed) |

HOST I2C pins by carrier:

| Carrier | SDA | SCL |
| --- | --- | --- |
| IoTsmart ESP32-S3 (1.02 and 2.01) | GPIO16 | GPIO15 |
| IoTsmart XIAO (1.02 and 2.01) + XIAO ESP32-S3 | GPIO5 | GPIO6 |
| IoTbase NANO + Waveshare ESP32-S3-Nano | GPIO11 | GPIO12 |
| IoTbase PICO + Raspberry Pi Pico W / Pico 2 W | GPIO20 | GPIO21 |

Each channel is differential: the ADS1115 measures the op-amp output against a 2.5 V reference. The input value is
the ADC reading multiplied by a fixed factor: 4.2084 for voltage (V), 16.922 for current (mA), with the default
24.95 kOhm range resistors.

## Configuration

Hardware part of the ESPHome configuration for IoTsmart ESP32-S3 2.01, maintained by Make Things Happy: board, I2C,
the two ADS1115 converters and the four channels. Add your own `wifi`, `api` and `ota` settings.

```yaml file=config.yaml
```

The full configuration (Wi-Fi, API, OTA, web server) is [on
GitHub](https://github.com/makethingshappy/MTH-for-ESPHome/blob/2e9c034142fcaab2c74beffe69f5801d073e85ad/Configs/IoTsmart_ESP32-S3/iotextra-analog-v3-12-iotsmart-esp32s3-v2-01-i2c.yaml);
it reads the Wi-Fi credentials from your `secrets.yaml`.
The other carriers have their own files, linked in the table above.

![IoTextra Analog, 3D view](iotextra-analog-3d.webp "IoTextra Analog, 3D view")

## Notes

- Each channel has its range in the `substitutions` block at the top of the configuration: ADC gain, scale factor and
  unit and device class (`voltage` or `current`). The comment above the block lists the values for every range. Set
  them to match the jumpers of the module.
- Current input: connect the CS terminal of the channel to IN+ with a wire jumper; this switches in the 248.7 Ohm
  shunt.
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
