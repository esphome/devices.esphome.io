---
title: SZaoju WHD01 Mini Smart Switch
date-published: 2026-12-30
type: switch
standard: global
board: bk72xx
pcb: T1-CHL
difficulty: 4
---

## Product Images

![Product front](./Tuya-WHD01-front-cover.jpg "Product front")
![Product back label](./Tuya-WHD01-label.jpg "Product back label")
![PCB front](./Tuya-WHD01-pcb-front.jpg "PCB front")
![PCB back](./Tuya-WHD01-pcb-back.jpg "PCB back")

## Annotated Reference Images

![PCB front annotated](./Tuya-WHD01-pcb-front-annotated.jpg "PCB front annotated")
![PCB back annotated](./Tuya-WHD01-pcb-back-annotated.jpg "PCB back annotated")
![T1-CHL pinout](./Tuya-WHD01-chip-pinout.jpg "T1-CHL pinout")

Extra reference photos: [chip close-up](./Tuya-WHD01-chip-closeup.jpg),
[front detail](./Tuya-WHD01-pcb-detail-front.jpg),
[back detail](./Tuya-WHD01-pcb-detail-back.jpg),
[relay side](./Tuya-WHD01-relay-side.jpg).

## General Notes

Tuya-based 16 A single-channel Wi-Fi smart switch module (SZaoju WHD01, AC 100–240 V,
terminals L-out/L-in/N-in/N-out/S1/S2, relay Z3FF-1A-5L). It uses a Tuya **T1-CHL**
chip (Beken **BK7238**), not ESP8266/ESP32, so it must be built with ESPHome's
LibreTiny `bk72xx` platform and flashed over UART first. Afterwards updates work over OTA.

The five-pad UART header on the board is unlabelled. On the reviewed board the pads
are, from the **back** left to right: **3.3 V, GND, TX1, RX1, CEN**. On the **front**
the order is mirrored: **CEN, RX1, TX1, GND, 3.3 V**. A full 2 MB flash backup is
recommended before flashing — the RF calibration data lives at `0x1E3000`.

**Warning:** the board is mains-powered and not isolated when connected to AC. Never
connect the USB-UART adapter while the board is on mains; flash it from a 3.3 V supply only.

## GPIO Pinout

| Pin | Function |
| --- | --- |
| P9  | Physical button (active low, `INPUT_PULLUP`) |
| P14 | S1/S2 external switch input (active low, `INPUT_PULLUP`) |
| P8  | Status LED (active low) |
| P24 | Relay |

## Basic Configuration

```yaml file=config.yaml
```
