---
title: Shelly Plug S Gen3
date-published: 2024-12-05
type: plug
standard: eu
board: esp32
difficulty: 2
---

A switching plug (model S3PL-00112EU) with an ESP32-C3, 8 MB of flash and a BL0942 power meter. The case is glued,
but the plug can be converted to ESPHome over Wi-Fi without opening it; see [Flashing](#flashing).

![Shelly Plug S Gen3 pinout](pinout_small.png "Shelly Plug S Gen3 pinout")

## GPIO Pinout

| Pin    | Function             |
| ------ | -------------------- |
| GPIO3  | Internal temperature |
| GPIO4  | Relay                |
| GPIO5  | LED, 4 WS2812 pixels |
| GPIO6  | BL0942 TX (ESP RX)   |
| GPIO7  | BL0942 RX (ESP TX)   |
| GPIO18 | Button, inverted     |

## Flashing

Plugs that shipped with Shelly firmware 1.x can be converted over Wi-Fi with
[free-shelly-ota](https://github.com/oxynatOr/free-shelly-ota/blob/main/docs/devices/PlugSG3.md) (profile `PlugSG3`).
This was done from Shelly 1.7.3 and, with the 2.2.0 flash layout, on two plugs updated to 2.2.0, which then took
several ordinary ESPHome OTA updates.

1. Check `enhanced_security` in `http://<device IP>/rpc/Sys.GetConfig`. Plugs that shipped with firmware 2.0.0 or
   later redirect HTTP to HTTPS by default, which the tool does not support; if it is `true`, this method won't work.
2. Update to Shelly 2.2.x first, in the plug's web interface. The partition table below belongs to that version;
   older firmware uses a different layout, so do not mix the two.
3. Build a package from your ESPHome configuration and send it with the tool. Your configuration needs
   `factory-calibration.yaml` from this page, plus `allow_partition_access: true` under `ota:`.

Use a current ESPHome to compile: older PlatformIO-based builds could produce a bootloader whose minimum chip
revision did not match Shelly's, and the tool then refuses the package.

The conversion wipes Shelly's settings, and there is no dependable way back to Shelly's firmware over Wi-Fi once
ESPHome's bootloader is on the plug: going back needs a serial adapter inside the case (see
[Opening the device](#opening-the-device)). You also cannot take a flash dump first without opening the plug. Never
connect a serial adapter while the plug is on mains. After the first flash the relay may only switch after a power
cycle.

## Basic Configuration

```yaml file=config.yaml
```

This uses ESPHome's default references, so expect the readings to be off: on this plug the voltage reads about 11%
low. It also uses ESPHome's default partition table, which does not keep Shelly's factory calibration. Use the
configuration below from the first flash if you want to keep it.

## Factory calibration

Shelly stores each plug's calibration as JSON in the `shelly` partition. This configuration keeps Shelly's partition
table and reads the calibration at every boot, so the same YAML works for every plug. Add it to the basic
configuration, and save
[Shelly's partition table](https://github.com/oxynatOr/free-shelly-ota/blob/main/partitions/PlugSG3-stock-2.2.0.csv)
as `partitions.csv` next to it.

```yaml file=factory-calibration.yaml
```

The conversion from Shelly's scales to ESPHome's references was found by
[pdvalck](https://github.com/oxynatOr/free-shelly-ota/issues/197).

## Advanced Configuration

A fuller configuration with the internal temperature sensor, LED ring colours for the relay state, a button lock,
and switch-off on overpower or overtemperature. It is a standalone alternative to the basic configuration; add
`factory-calibration.yaml` to it as well when flashing over the air.

```yaml file=advanced.yaml
```

## Opening the device

Opening is only needed for UART recovery. First take a flash dump over UART:
`esptool -b 115200 --port COM11 read_flash 0x00000 0x800000 shelly_plug_s_gen3.bin`

| Pin     | Colour |
| ------- | ------ |
| Reset   | Brown  |
| 3v3     | Red    |
| RX      | Blue   |
| TX      | Yellow |
| BootSEL | Purple |
| GND     | Black  |

![Seal](<seal(plombe).jpeg> "Seal")
This little seal needs to be drilled open; best use a prick punch with an M3.5-M4 drill.
![Drill](drill_1.png "Drill M3.5 or M4")

When the seal is cracked open, use an M2 drill and drill in the centre, just a little.
![Drill](drill_2.png "Drill M2")

Now take a tapered punch and press the seal out. The whole grounding receptacle will come out.

Use hot air (~300°C) and five iFixit triangle picks; there are three spots with glue. Heat them up and place the
plastic picks around the case.
![Open it up](open_1.png "Create a gap")

You will get a little gap; take another pick, get between the white and transparent plastic, and go around in a
circle.
![Open it up](open_2.png "Open it up")

After two rounds you can easily take it out.
