---
title: Shelly Plug PM Gen3
date-published: 2026-12-27
type: plug
standard: eu
board: esp32
difficulty: 2
---

A metering-only plug (model S3PL-30116EU) with an ESP32-C3, 8 MB of flash and a BL0942 power meter. It has no relay, so
it cannot switch the load. Don't confuse it with the Plug M Gen3 or the [Plug S Gen3](/devices/shelly-plug-s-gen3/),
which do.

![Shelly Plug PM Gen3, front](front.jpg "Shelly Plug PM Gen3, front")

![Shelly Plug PM Gen3, side with button](side.jpg "Shelly Plug PM Gen3, side with button")

## GPIO Pinout

| Pin    | Function                               |
| ------ | -------------------------------------- |
| GPIO5  | LED, 4 WS2812 pixels (GRB)             |
| GPIO6  | BL0942 TX (ESP RX)                     |
| GPIO7  | BL0942 RX (ESP TX)                     |
| GPIO18 | Button, inverted                       |

Seen from the front, the LED pixels run clockwise, starting at the bottom right.

![LED pixel order](led-pixel-order.png "LED pixel order")

## Flashing

The case is glued, but plugs that shipped with Shelly firmware 1.x can be converted over Wi-Fi with
[free-shelly-ota](https://github.com/oxynatOr/free-shelly-ota/blob/main/docs/devices/PlugPMG3.md). This was
[done on a plug that shipped with 1.7.99](https://github.com/oxynatOr/free-shelly-ota/issues/234):

1. Update to Shelly 2.2.x first, in the plug's web interface. The partition table below belongs to that version.
2. Build a package from your ESPHome configuration and send it with the tool. Your configuration needs
   `factory-calibration.yaml` from this page, plus `allow_partition_access: true` under `ota:`.

Plugs that shipped with firmware 2.0.0 or later redirect HTTP to HTTPS by default, which the tool does not support.
Check `enhanced_security` in `http://<device IP>/rpc/Sys.GetConfig`: if it is `true`, this method won't work.

Once ESPHome runs, the only dependable way back to Shelly's firmware is a serial adapter inside the case. Never connect
one while the plug is on mains.

## Basic Configuration

```yaml file=config.yaml
```

This uses ESPHome's default references, so expect the readings to be off. On the similar Plug S Gen3 they are about 11%
low.

It also uses ESPHome's default partition table, whose `nvs` partition overlaps the area where Shelly keeps the factory
calibration. Use the configuration below from the first flash if you want to keep it.

## Factory calibration

Shelly stores each plug's calibration as JSON in the `shelly` partition. This configuration keeps Shelly's partition
table and reads the calibration at every boot, so the same YAML works for every plug. Add it to the basic configuration,
and save
[Shelly's partition table](https://github.com/oxynatOr/free-shelly-ota/blob/main/partitions/PlugPMG3-stock-2.2.0.csv)
as `partitions.csv` next to it.

```yaml file=factory-calibration.yaml
```

Compared with Shelly's firmware on the same plug and heater, current and power were within 0.3% at 610, 900 and 1480 W.
Loads below 600 W were not compared.

The conversion from Shelly's scales to ESPHome's references was found by
[pdvalck](https://github.com/oxynatOr/free-shelly-ota/issues/197).
