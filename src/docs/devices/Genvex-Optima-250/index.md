---
title: Genvex Optima 250 ventilation (ES950 panel replacement)
date-published: 2026-12-02
type: misc
standard: eu
board: esp32
project-url: https://github.com/rp-/genvex-optima250-panel
difficulty: 4
---

Heat recovery ventilation units with the Genvex **Optima 250** control: main board **ES960** and wall panel
**ES950 "Optima Design"** (units from before 2018 without the Modbus module). The panel talks to the main
board over a proprietary 2-byte serial link (19200 8N1) on terminals 21–24, with the panel as the bus master.

An ESP32 replaces the panel completely: it sends exactly the frames of the panel's poll cycle and exposes the unit
to Home Assistant. No cloud gateway and no Modbus module are needed. The protocol documentation, the field map and
the `genvex_panel` external component are in the [project repository](https://github.com/rp-/genvex-optima250-panel).

Units with the newer Optima 260 board (ES 960C) and Modbus are covered by
[Genvex ECO 375, Nibe ERS 10-500, Alpha-Innotec LG 300 ECO B(E) ventilation](/devices/genvex-nibe-alphainnotec-heat-recovery-ventilation/).

## Features

- Fan: off, step 1–3 and boost (the panel's step 4) as a Home Assistant fan entity
- Temperature setpoint, preheater on/off, fan speed per step (service 10–15)
- Supply, outdoor, exhaust and extract air temperatures, actual fan speeds
- Binary sensors for unit running, bypass open, preheater heating and the link to the main board
- Room temperature (the board's T2) from an SHT41 on the ESP32, replacing the panel's built-in sensor
- Settings are kept in flash; the main board keeps running with the last values if the ESP32 stops

## Hardware

The link needs a small interface circuit, so soldering is required:

| Terminal | Main board side | Interface |
| -------- | --------------- | --------- |
| 21 | board RX, sinks ~23 mA when pulled low | NPN transistor (BC547) driven by the ESP32 TX pin through 1 kΩ, 10 kΩ base pull-down; `tx_pin` inverted |
| 22 | board TX, open collector | 4.7 kΩ pull-up to 3.3 V, 1 kΩ in series to the ESP32 RX pin |
| 23 | +9.7 V | buck converter (MP1584EN) set to 5.0 V for the ESP32 |
| 24 | 0 V | common ground |

The reference build uses a Seeed XIAO ESP32C6 on perfboard; any ESP32 with a free UART works (do not use the
UART0 TX pin, the boot ROM prints its log there). Schematic, notes and a perfboard layout are in
[docs/hardware.md](https://github.com/rp-/genvex-optima250-panel/blob/main/docs/hardware.md) and
[perfboard/](https://github.com/rp-/genvex-optima250-panel/tree/main/perfboard).

![Perfboard layout of the interface circuit, component side](./perfboard-top.png "Perfboard layout")

Disconnect the unit from mains before opening it, and work on the low-voltage terminals 21–24 only. Never
connect USB to the ESP32 while it is powered from terminal 23.

## Configuration

Before flashing, copy the fan speeds (service 10–15) and the service values (16, 20, 21, 24, 26, 29) from **your**
unit's panel into `fan_speeds` and `service:`. The ESP32 writes them to the main board like the panel does. Add
your own Wi-Fi, `api:` and `ota:` settings. All options are described in the
[component README](https://github.com/rp-/genvex-optima250-panel/blob/main/esphome/README.md).

```yaml file=config.yaml
```

## Notes

- The outdoor air sensor T3 sits behind the preheater: while the preheater heats, the outdoor temperature reads the
  preheated air. With the fans off it reads the air inside the unit.
- In frost protection (service 24) the main board lowers only the supply fan; the supply fan sensor shows the
  lowered value.
- Tested on one Optima 250 (ES960 main board, panel removed), running since October 2026.
