---
title: Tuya S08Pro IR Remote with Temperature and Humidity
date-published: 2026-11-30
type: misc
standard: global
board: bk72xx
difficulty: 4
project-url: https://www.aliexpress.com/item/1005011626256764.html
---

![Tuya S08Pro IR Remote](s08pro.jpg "Tuya S08Pro IR Remote")

## General Notes

Tuya Wi-Fi IR blaster sold as "S08Pro" (PCB marking `S06Pro-A-WB3S 2023-07-15`), with an AHT20 temperature and
humidity sensor. The Wi-Fi module is a Tuya WB3S (Beken BK7231T, 2 MB flash). Tested with stock Tuya firmware
SDK 1.0.6, app 1.1.80, product key `whs3cty93fzrqkpt`. Bought from
[this AliExpress listing](https://www.aliexpress.com/item/1005011626256764.html).

The pins differ from the S08 and from the S06Pro, so configs for those models do not work on this board.

A second chip, U3, sits next to the WB3S and talks to it over UART1 with the Tuya serial protocol (9600 baud). U3
reads the AHT20 and reports it as Tuya datapoints, so ESPHome needs the `tuya` component for temperature and
humidity. The IR LED and IR receiver are wired to the WB3S itself.

## GPIO Pinout

The IR pins and the LED/button mode come from U3's own product info, captured on UART1:
`{"p":"whs3cty93fzrqkpt","v":"1.0.0","m":0,"ir":"26.8"}` (IR TX P26, IR RX P8) and working mode `09 06`
(status LED P9, button P6).

| Pin      | Function                                  |
| -------- | ----------------------------------------- |
| P26      | IR transmitter                            |
| P8       | IR receiver (inverted, pull-up)           |
| P9       | Wi-Fi status LED                          |
| P6       | Button (inverted, pull-up)                |
| P10/P11  | UART1 RX/TX to U3 (Tuya MCU, 9600 baud)   |
| P0/P1    | UART2, free for ESPHome logs              |

| Tuya datapoint | Value                      |
| -------------- | -------------------------- |
| 101            | Temperature, °C × 10       |
| 102            | Humidity, %                |

## Flashing

Flashing needs soldering. Open the case and solder three wires to the WB3S module: TX1, RX1 and GND.
Any 3.3 V USB-UART adapter works. Tested with an RP2040 (Raspberry Pi Pico) running the official
[debugprobe](https://github.com/raspberrypi/debugprobe) firmware, which exposes a USB serial port on GP4 (TX) and
GP5 (RX):

| RP2040 pin | WB3S pin |
| ---------- | -------- |
| GP4 (TX)   | RX1      |
| GP5 (RX)   | TX1      |
| GND        | GND      |

Flash with [ltchiptool](https://docs.libretiny.eu/docs/flashing/tools/ltchiptool/), backing up the stock firmware
first. When ltchiptool shows "Connecting…", unplug and replug the blaster's micro-USB to reset the module into its
bootloader.

```bash
ltchiptool flash read -d /dev/ttyACM0 bk7231t s08pro-backup.bin
ltchiptool flash write -d /dev/ttyACM0 firmware.uf2
```

Power the board from its micro-USB port while flashing, not from the adapter: a USB-UART 3.3 V pin cannot supply
the Wi-Fi current peaks. Only GND is shared between the adapter and the board.

## Configuration

Hardware config. `dump: all` prints the codes of any remote you point at it to the ESPHome log.

```yaml file=config.yaml
```

Optional Home Assistant action to send NEC codes learned from the log:

```yaml file=send-nec-action.yaml
```
