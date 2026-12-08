---
title: Gosund SP211 BK72xx
date-published: 2024-09-28
type: plug
standard: eu
board: bk72xx
---

## General Notes

The Gosund SP211 is a dual-outlet EU plug with two physical buttons and a shared power meter.
This configuration is for the `Z0-N-V1.2` module with a BK7231N microcontroller and original Tuya firmware `1.0.5`.
The pin assignments match the stock firmware's hardware tables read from six plugs.
For photos and background, see the [BK7231N teardown](https://www.elektroda.com/rtvforum/topic4056754.html).
For the ESP8266 version, see the [Gosund SP211 ESP documentation](../Gosund-SP211/).

The earlier BK72xx example listed `P10` as the status LED and `P11` as meter SEL.
Use the assignments below for `Z0-N-V1.2` and verify the pinout if you have a different revision.

## Pinout

![Z0-N-V1.2 GPIO pinout](z0-n-v1.2-pinout.png "Gosund SP211 Z0-N-V1.2 GPIO pinout")

| GPIO  | Function                        |
| ----- | ------------------------------- |
| `P14` | Outlet 1 relay                  |
| `P26` | Outlet 1 button, active low     |
| `P6`  | Outlet 1 LED, active low        |
| `P22` | Outlet 2 relay                  |
| `P7`  | Outlet 2 button, active low     |
| `P24` | Outlet 2 LED, active low        |
| `P11` | Status LED, active low          |
| `P8`  | BL0937 CF, power and energy     |
| `P9`  | BL0937 CF1, voltage or current  |
| `P10` | BL0937 SEL, low selects current |

## Configuration

One BL0937 measures power, voltage, current, and energy for both outlets together.
The energy counter resets when the ESPHome device reboots.
The four `tuya_k*` substitutions are example factory coefficients from one plug.
If you have the `coe_save_key` record from your plug, enter its `Kp`, `Kv`, `Ki`, and `Ke` values under `substitutions`.
Check the readings against a reference meter.
See the [HLW8012 documentation](https://esphome.io/components/sensor/hlw8012/) for calibration.

This configuration requires ESPHome 2026.11.0 or later.
See the [2026.11 release notes](https://esphome.io/blog/2026/11/18/esphome-2026-11/) for the BK72xx pulse-counting fix.

```yaml file=config.yaml
```
