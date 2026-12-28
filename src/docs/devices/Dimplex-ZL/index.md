---
title: Dimplex ZL Central Ventilation Unit
date-published: 2026-12-28
type: misc
standard: eu
board: esp8266
difficulty: 3
project-url: https://github.com/Crazyphil/dimplex-ventilation-modbus
alias:
  - title: Livento AEROline ALD
    slug: Livento-AEROline-ALD
---

ESPHome configuration for the [Dimplex ZL](https://web.archive.org/web/20190701030514/http://www.dimplex.de/lueftung/zentrale-wohnungslueftung/zl-155-hf.html)
family of central ventilation units. Tested with a ZL 155 HF; the models ZL 105 HA, ZL 275 HF, ZL 300 VF and
ZL 400 VF share the same controller (in Austria the units are sold as Livento AEROline ALD).

The unit speaks Modbus RTU on an internal UART header once the interface is enabled in its service menu, so no
RS-485 transceiver and no optional Dimplex interface PCB (375880 AZL MB) are needed: an ESP8266
connects to the pins directly. The integration is read-mostly; the operating-mode select is the only writable
entity, everything else is exposed as sensors and status diagnostics.

![Mainboard and header pinout](mainboard-pinout.svg "Dimplex ZL mainboard with labeled UART headers")

> **Warning:** This is a reverse-engineered, unofficial integration. The direct UART wiring is not the
> manufacturer's supported interface. Only work on the unit with mains power disconnected, verify the pinout
> on your own unit before connecting anything, and do not write registers or coils that are not documented in
> the manufacturer's Modbus manual.

## Prerequisites

- Unit software version **SV 4.20 or higher** (shown in service menu 60/61, printed on the power-supply label).
- Modbus interface **enabled in service menu 80**. The factory defaults - 9600 baud, slave address 100 - work
  unchanged with this configuration.
- A **power reset** of the unit after enabling the interface (it only takes effect after a restart).

## Wiring

The Modbus signals sit on a 3-pin header on the mainboard, next to a 4-pin header that carries the debug
interface and the unit's 5 V supply:

| Unit header pin | MCU signal | ESP8266 |
| --- | --- | --- |
| 5 V (`VDD` on the 4-pin header) | `VDD` | `VDD` / `5V` / `VIN` (a 5 V input of the board) |
| GND (3-pin header) | `VSSIO_1` | `GND` |
| TX | `PA5 / UART1_TX` | `RX` (`GPIO3`) |
| RX | `PA4 / UART1_RX` | `TX` (`GPIO1`) |

The 4-pin header is not needed for Modbus itself; its `VDD` pin is the convenient 5 V tap for powering the
ESP8266. The status LED in the configuration below is the red LED of a Witty Cloud module (`D8` on a D1 Mini);
delete the `status_led:` block on other boards.

![Direct UART wiring](uart-wiring.svg "Wiring the ESP8266 to the Dimplex ZL UART header")

The unit's STM8S208 microcontroller runs at 5 V logic levels, the ESP8266 at 3.3 V. This wiring connects them
directly: community measurements show ESP8266 inputs read 5 V signals fine
([Hackaday curve tracer](https://hackaday.com/2022/05/12/is-esp8266-5-v-tolerant-this-curve-tracer-says-yes/)),
and this build has been running reliably for a long time, but the direct connection is outside both
datasheets. A level converter (e.g. the [Adafruit BSS138 breakout](https://www.adafruit.com/product/757)) is the
formally clean option. The 5 V tolerance applies to *signal inputs only*: power the ESP8266 through a board
with a 5 V input and onboard regulator (Witty Cloud, D1 Mini, NodeMCU), or through a separate regulator -
never feed 5 V into a 3.3 V supply pin.

## Configuration

Wi-Fi credentials, the Home Assistant API and OTA updates are intentionally left out - add them in your own
config. Logging on the serial port is disabled (`baud_rate: 0`): the ESP8266 has a single hardware UART and it
is shared with the Modbus wires, so log output would disturb the bus. Log output goes over the network
instead.

```yaml file=config.yaml
```

The configuration exposes the operating-mode select, the four temperatures, both fan speeds and the status
coils documented in the Dimplex Modbus manual. Depending on the unit's configuration, the "Off" and "Auto"
options of the operating-mode select may not be selectable from ESPHome.

### Bypass status (optional add-on)

Holding register 10 reports the bypass damper position. This add-on turns it into a readable state:

```yaml file=bypass-status.yaml
```

### Undocumented registers (optional add-on)

A read-only set of values observed in telemetry but not documented in the manual. Entities whose names are not
"Unknown ..." were inferred from watching their values over time. All of them ship disabled by default -
enable the ones you want:

```yaml file=undocumented-registers.yaml
```

To include an add-on file in your own config, use packages:

```yaml inline
packages:
  bypass-status: !include bypass-status.yaml
```

## Adapting the configuration

- Baud rate and slave address must always match the unit's service menu settings (factory: 9600, 100).
- `update_interval` is 10 s by default; the unit has been tested down to 3 s without issues. Shorter intervals
  mean faster state updates but noisier history graphs.
- The board profile is `d1_mini` as the closest match for the Witty Cloud module (ESP-12F); use the matching
  profile for your board and check its pin labels before wiring.
- German and English entity labels, a register and coil reference, the hardware guide and the discovery story
  live in the [project repository](https://github.com/Crazyphil/dimplex-ventilation-modbus).
