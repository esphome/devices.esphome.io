---
title: Tuya Generic T1-3S WiFi IR Blaster
date-published: 2026-12-21
type: misc
standard: global
board: bk72xx
difficulty: 4
project-url: https://de.aliexpress.com/item/1005012627760181.html
---

![Tuya T1-3S IR blaster with the dome removed](tuya-t1-3s-ir-blaster-front.jpg "Tuya T1-3S IR blaster, PCB front side")

## General Notes

Round, dome-shaped Tuya Wi-Fi IR blaster with a USB-C connector, a ring of IR LEDs, an IR receiver and one push
button. The PCB is marked `FL-511-2 V1.2`; the case carries no model number and the same enclosure is sold under
many generic listings (example: [AliExpress](https://de.aliexpress.com/item/1005012627760181.html)).

Unlike most cheap Tuya IR blasters, this unit ships with a
[T1-3S](https://docs.libretiny.eu/boards/t1-3s/) module (Beken **BK7238**, 2 MiB flash) instead of a
CB3S/BK7231N. The stock firmware is **not encrypted**, so it can be dumped and replaced over UART with
[ltchiptool](https://docs.libretiny.eu/docs/flashing/tools/ltchiptool/). The flash layout matches the LibreTiny
`t1-3s` board (app at `0x011000`, calibration at `0x1E3000`, Tuya storage at `0x1F5000`).

The GPIO assignment below was recovered from the decrypted `user_param_key` in the Tuya storage partition at
`0x1F5000`; none of these pins are labelled on the PCB.

```text
{reset_pin:6,wfst_pin:26,owm:1,reset_lv:0,rsthold:3,wfst_lv:1,netyc:1,infrr:23,netnc:0,infre:24,crc:3,}
```

![PCB back side with the T1-3S module](tuya-t1-3s-ir-blaster-back.jpg "T1-3S module and the unconnected TX/RX pads")

## GPIO Pinout

| Pin | Function             | Notes                                                |
| --- | -------------------- | ---------------------------------------------------- |
| P24 | IR transmitter       | PWM4, driven with a 38 kHz carrier                   |
| P23 | IR receiver          | Demodulated output, active low                       |
| P26 | Status LED           | Active high                                          |
| P6  | Reset/pairing button | Active low, 3 s hold to reset                        |
| P9  | Unused               | PWM3, routed on the PCB but not used by the firmware |
| P10 | UART1 RX             | Flashing only, not labelled                          |
| P11 | UART1 TX             | Flashing only, not labelled                          |

## Disassembly

Remove the three small screws and lift the dome off the base. The round PCB is held only by the housing, no glue
is involved. The T1-3S module sits on the back of the board.

## Flashing

> **The pads labelled `TX` and `RX` on the PCB are not connected to the T1-3S.** They are leftovers from the
> ESP-01-style footprint of the board design, and the same is true for the `RST`, `IO0` and `IO2` pads. The UART is
> not routed anywhere, so you have to solder directly to the castellated pads of the T1-3S module.

| Adapter | T1-3S pad    | Note                                        |
| ------- | ------------ | ------------------------------------------- |
| TX      | P10 (pad 15) | UART1 RX (module side)                      |
| RX      | P11 (pad 16) | UART1 TX (module side)                      |
| GND     | GND (pad 9)  | Common ground, required                     |
| 3V3     | 3V3 (pad 8)  | Only if the device is not powered otherwise |
| CEN     | CEN (pad 1)  | Short to GND to enter download mode         |

A full flash dump works with only `RX`, `TX` and `GND`: the module is powered parasitically through the UART lines,
so no separate supply is needed for reading.

A write needs more current than the UART lines can deliver. Connect the device's USB-C port for flashing, and do
not connect the adapter's 3.3 V at the same time. Without USB-C power our first write attempt stopped at 86 % with
`No response received`.

If the write does not start, briefly connect `CEN` (pad 1) to `GND` and retry.

```bash
# full backup of the stock firmware
ltchiptool flash read -d /dev/ttyUSB0 bk7238 backup.bin

# flash the ESPHome UF2
ltchiptool flash write -d /dev/ttyUSB0 firmware.uf2

# restore the stock firmware; auto-detection only recognises full BK7238
# dumps with an encrypted app, so pass the family and offset explicitly
ltchiptool flash write -d /dev/ttyUSB0 -f bk7238 -s 0 backup.bin
```

Select the UF2 package when ESPHome asks for the download format. The write takes roughly 80 s at 115200 baud and
is verified by ltchiptool. Only the app, OTA and Tuya OTA-info partitions are written, so the bootloader stays
intact and `backup.bin` can be written back at any time.

## Configuration

`non_blocking` needs ESPHome 2026.9 or newer. The receiver must not use `sampling: timer` on the BK7238, because
that shares `BKTIMER1` with the transmitter.

```yaml file=config.yaml
```

## Home Assistant IR/RF proxy

ESPHome 2026.12 and newer can expose the transmitter and receiver as `infrared` entities in Home Assistant. The
`ir_rf_proxy` platform is still marked experimental, needs the native API (there is no MQTT support for these
entities yet) and a current Home Assistant version. `receiver_frequency` is metadata for the API client only; it
does not tune the hardware.

```yaml file=ir-rf-proxy.yaml
```
