---
title: Wyze Switch (WLPS1, RTL8720CM)
date-published: 2026-11-29
type: switch
standard: us
board: rtl87xx
difficulty: 4
---

## General Notes

This is the single-pole [Wyze Switch][3] in-wall switch, model **WLPS1** ([support page][4]). The logic board inside is an OEM board
marked **D-SWC-A28-03B-A** (the stock firmware identifies itself as Leedarson model `LD_SS1`, module
`M-LDK72B600A`). It carries a small module marked **V2.0** with a **Realtek RTL8720CM** and a
**GigaDevice GD25Q32** (4 MB) flash chip, so it runs ESPHome through [LibreTiny][1], not as an ESP device.

![Wyze Switch WLPS1 logic board](./board.jpg "Wyze Switch WLPS1 logic board (D-SWC-A28-03B-A)")

Other hardware revisions of this switch may use a different chip. Check that your board matches the
markings above before following this page.

The relay coil is on the separate mains/power board and is driven through the 8-pin connector (CON1).
The logic board takes 5 V from the power board and makes its own 3.3 V with an AMS1117.

## Flashing Instructions

Flashing is done over serial with [ltchiptool][2] (not esptool). The logic board has labelled test pads,
and everything needed is on them:

| Board pad | Chip pin | Use |
|---|---|---|
| TX0 | PA16 (TX2) | Chip's log/download UART TX → adapter RX |
| RX0 | PA15 (RX2) | Chip's log/download UART RX ← adapter TX |
| VCC | 3.3 V | Power from the adapter (or feed 5 V on the **+5V** pad and let the board regulate) |
| GND | GND | Ground |
| GPIO2 | PA00 | Boot strap: **tie to 3.3 V** for download mode |
| GPIO1 | PA13 | Boot strap: **pull to 3.3 V through ~4.7 kΩ** for download mode |

The board must be disconnected from mains. Separate the logic board from the power board, and power it
from the adapter or the +5V pad.

To enter download mode, power the board up with **both** straps in place: GPIO2 wired to 3.3 V, and
GPIO1 pulled to 3.3 V through a resistor. At 115200 baud the log port then prints
`Download Image over UART2[tx=16,rx=15] baud=115200`.

- With only GPIO2 (PA00) high, the ROM prints `Test Mode: boot_cfg1=0x0` and then boots the stock
  firmware anyway. On this board GPIO1/PA13 has to be pulled high as well.
- The resistor on GPIO1 is a precaution. The stock firmware drives this pin once it is running.

Back up the stock firmware first. The whole 4 MB took about 30 minutes at 115200:

```bash
ltchiptool flash read -d /dev/ttyUSB0 ambz2 wyze-switch-stock.bin
```

Then write the ESPHome `.uf2`:

```bash
ltchiptool flash write -d /dev/ttyUSB0 firmware.uf2
```

Remove both straps and power-cycle. After the first serial flash, later updates can be done over the air.

The download mode is in the chip's ROM, so the chip cannot be bricked over UART. The stock image can be
written back the same way.

## GPIO Pinout

The stock firmware keeps its hardware configuration as plain JSON in flash, and these pins come from it:
`"relay1":[1,2,18]`, `"btn1":[0,2,23]`, `"led1":[1,2,1,...]`. The first number of each entry is the
active level and the last is the pin.

| Pin  | Function |
|------|----------|
| PA18 | Relay (active high; drives the relay on the power board through CON1) |
| PA23 | Button (active low) |
| PA01 | Status LED (active high) |

All three pins were verified on the bench. The button and LED were checked directly. The relay pin was
checked by measuring 3.3 V on the board's **RELAY** test pad when the relay is switched on.

## Notes

- **Button debounce is required.** Without a short debounce, switching the relay pin puts a glitch on the
  button input. The firmware reads it as a press, so a remote OFF command bounces straight back ON within
  a few milliseconds. A 30 ms `delayed_on`/`delayed_off` filter fixes it, and real presses are unaffected.
- OTA updates work normally on this chip once ESPHome is running.

## Basic Configuration

```yaml file=config.yaml
```

[1]: https://docs.libretiny.eu/boards/generic-rtl8720cm-4mb-1712k/
[2]: https://docs.libretiny.eu/docs/flashing/tools/ltchiptool/
[3]: https://wyze.com/wyze-light-switch.html
[4]: https://support.wyze.com/hc/en-us/articles/4406250927515-About-Wyze-Switch
