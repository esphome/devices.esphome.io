---
title: Neuhaus Lamp Remote (DIY)
date-published: 2026-12-28
type: light
standard: global
board: esp32
project-url: https://github.com/mudz/esphome-neuhaus-remote
difficulty: 4
---

![Finished transmitter in its 3D-printed case](transmitter.jpg "Finished transmitter in its 3D-printed case")

A self-built transmitter for Paul Neuhaus lamps that only have a 2.4 GHz remote. An ESP32-C6 with a CC2500 radio board
learns the keys of your original remote and then sends them itself. The lamp becomes a normal light with brightness and
color temperature. You do not have to open the lamp.

The original remote keeps working, and the light in Home Assistant follows it. The lamp itself reports nothing back, so
brightness and color are counted from the key presses.

This is an unofficial project and not connected to Paul Neuhaus.

## Tested lamps

| Lamp                         | Article number | Steps |
| ---------------------------- | -------------- | ----- |
| Neuhaus PURE Clipse, pendant | 100.587.xx     | 14    |
| Neuhaus PURE Popup, pendant  | 100.588.xx     | 11    |

Other models may use a different radio. Learn mode only receives, so it is a safe way to find out.

## Hardware

- ESP32-C6-DevKitC-1 (N8)
- CC2500 radio board S075 with amplifier and SMA socket. If it comes without pins, they have to be soldered on
- 2.4 GHz antenna with SMA plug
- 8 jumper wires
- Optional: 3D-printed case, see the project page

## GPIO pinout

| ESP32-C6 | S075 | Function                |
| -------- | ---- | ----------------------- |
| 3V3      | VCC  | Supply, **never 5 V**   |
| GND      | GND  | Ground                  |
| GPIO20   | SCLK | SPI clock               |
| GPIO21   | SI   | SPI data to the radio   |
| GPIO22   | SO   | SPI data from the radio |
| GPIO23   | CSN  | SPI chip select         |
| GPIO18   | PAEN | Transmit amplifier on   |
| GPIO19   | LNEN | Receive amplifier on    |

GDO0 and GDO2 stay free. Screw the antenna on before you power the board.

## Basic configuration

The radio needs an [external component](https://github.com/mudz/esphome-neuhaus-remote). Add your own Wi-Fi, `api:` and
`ota:` to this configuration.

```yaml file=config.yaml
```

## Step 1: Learn your remote

Add these buttons and install the configuration over the USB-C port labeled **USB**. Learn mode starts by itself. Hold
each key of the original remote for 2 seconds, 1 to 2 m from the antenna. Release it and wait until the log shows
`KEY_n learned` before you press the next key, and write down the order. If it was not received
clearly, the log says so: hold the same key again.

After the last key is learned, press **Learn finish**. The log shows the address and the key codes of your remote. Copy
them, they are lost when the ESP32 restarts.

```yaml file=learn.yaml
```

Keep these codes private: the lamps have no protection, and anyone in radio range who has the codes can switch them.

## Step 2: Add the lamp

Add `remotes:` to the existing `neuhaus_remote:` block and the light below it. Replace the made-up codes with yours,
give the keys their names and set `steps` for your lamp.

```yaml file=lamp.yaml
```

After installing, set the light once to 100 % brightness and once to the warmest color. The lamp and Home Assistant then
agree, because the ends of the range are the only positions the transmitter can be sure of.

The [project page](https://github.com/mudz/esphome-neuhaus-remote) has detailed instructions, more options such as color
keys and night light, the files for the case and a description of the radio protocol.
