---
title: Gosund SP211 BK72xx
date-published: 2024-09-28
type: plug
standard: eu
board: bk72xx
---

## General Notes

The Gosund SP211 is a dual-outlet EU plug with two physical buttons and a shared power meter.
At least three hardware variants are documented.

- **Espressif ESP8266 family.** See the [original Gosund SP211 ESPHome configuration](../Gosund-SP211/).
- **Realtek RTL8720CF.** Reported on the `CUCO Z0 R V1.2` module.
  See the [RTL8720CF teardown](https://www.elektroda.com/rtvforum/topic4056754.html#21484297).
- **Beken BK7231N.** This page covers the `Z0-N-V1.2` module with original Tuya firmware `1.0.5`.

![Gosund SP211 PCB with the Z0-N-V1.2 marking visible](z0-n-v1.2-module.jpg "Gosund SP211 BK7231N module")

The pin assignments match the stock firmware's hardware tables read from six plugs.

The earlier BK72xx example listed `P10` as the status LED and `P11` as meter SEL.
Use the assignments below for `Z0-N-V1.2` and verify the pinout if you have a different revision.

## Disassembly and flashing

Disconnect the plug from mains before opening it or connecting serial equipment.
The original ESP-version photos show how to open the housing.
See the [Blakadder SP211 teardown](https://templates.blakadder.com/gosund_SP211.html).

On the `Z0-N-V1.2` revision, the `RX`, `TX`, `VCC`, and `GND` markings still identify the serial flashing pads.
This revision uses a BK7231N module. Use a 3.3 V serial interface and the
[LibreTiny BK72xx serial flashing guide](https://docs.libretiny.eu/docs/platform/beken-72xx/#wiring).

For units still on stock firmware, you may want to check out the [Cloudcutter Guide](https://devices.esphome.io/devices/tuya-cloudcutter/).

For units already running ESPHome Kickstart with web OTA enabled, see the
[ESPHome web OTA guide](https://esphome.io/components/ota/web_server/).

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
Read your plug's saved coefficients using the steps below.
Check the readings against a reference meter.
See the [HLW8012 documentation](https://esphome.io/components/sensor/hlw8012/) for calibration.

This configuration requires ESPHome 2026.11.0 or later.
See the [2026.11 release notes](https://esphome.io/blog/2026/11/18/esphome-2026-11/) for the BK72xx pulse-counting fix.

```yaml file=config.yaml
```

## Reading factory calibration

Read the saved coefficients while the plug is still running ESPHome Kickstart.
On a computer that can reach the plug, create a virtual environment using Python 3.10 or later.
Install `ltchiptool` and the [UPK2ESPHome plugin](https://pypi.org/project/upk2esphome/).

```bash
python3 -m venv .venv
source .venv/bin/activate
python -m pip install ltchiptool upk2esphome
```

With `jq` installed, replace `192.0.2.10` with the Kickstart IP address and run the read-only extraction.
The snippet prints the calibration fields and removes the temporary Tuya storage file.

```bash
(
  kickstart_ip=192.0.2.10
  umask 077
  storage=$(mktemp) || exit 1
  trap 'rm -f -- "$storage"' EXIT
  ltchiptool plugin upk2esphome kickstart --storage-only --output "$storage" "$kickstart_ip" &&
    jq -e '
      if .prod_rslt_key.prod_rslt != 1 then error("Factory calibration not confirmed")
      else
        (.coe_save_key // error("No saved calibration coefficients")) | {Kp, Kv, Ki, Ke}
        | if all(.[]; type == "number" and . > 0) then . else error("Incomplete calibration") end
      end
    ' "$storage"
)
```

Copy `Kp` to `tuya_kp`, `Kv` to `tuya_kv`, `Ki` to `tuya_ki`, and `Ke` to `tuya_ke` under `substitutions`.
If the plug has no usable factory coefficients, calibrate against a reference meter using the guide above.
