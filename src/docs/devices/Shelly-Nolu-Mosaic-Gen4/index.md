---
title: Shelly Nolu Mosaic Gen4
date-published: 2026-12-31
type: light
standard: global
board: esp32
difficulty: 3
---

The Shelly Nolu Mosaic (`S4NL-0A11EUM`) is a modular wall light with an ESP32-C6 and 8 MB of flash. The set has 10
hexagonal modules with one addressable RGB LED each, a controller with a button, an infrared receiver and a microphone,
and an infrared remote. It is powered over a USB cable.

![Shelly Nolu Mosaic Gen4, contents of the box](shelly-nolu-mosaic-gen4.webp "Shelly Nolu Mosaic Gen4")

> **Note:** The light, the button, the infrared receiver and the microphone signal were tested on a real Mosaic with
> ESPHome 2026.12.3, see [GPIO Pinout](#gpio-pinout).

## GPIO Pinout

| Pin    | Function                                             | Status                      |
| ------ | ---------------------------------------------------- | --------------------------- |
| GPIO2  | LED supply (high = on)                               | Tested                      |
| GPIO4  | Microphone (analog)                                  | Tested with an `adc` sensor |
| GPIO12 | Infrared receiver (inverted)                         | Tested                      |
| GPIO16 | UART TX (console, 115200 baud)                       | From boot log               |
| GPIO17 | UART RX                                              | From boot log               |
| GPIO21 | Button (low = pressed)                               | Tested                      |
| GPIO23 | LED data (10 LEDs, WS2812B timing, 24 bit, no white) | Tested, colour order RGB    |

GPIO12 is also the USB D- pin of the ESP32-C6. ESPHome warns about it, so keep the logger on `UART0`.

## Flashing

Take a full backup of the flash over UART first. It holds the keys of your device, so keep it private. It is also the
only way to get the Zigbee firmware back: from the factory it sits in the second app slot, and an update overwrites it.

### Option 1: OTA from the stock firmware (Free-Shelly-OTA)

Build the ESPHome firmware with the [configuration](#configuration) plus the
[OTA stock layout settings](#optional-ota-from-the-stock-firmware) and upload it using
[**Free-Shelly-OTA**](https://github.com/oxynatOr/free-shelly-ota) with the profile `NoluMosaic`.

This route was tested on a real Mosaic. Have a UART adapter at hand as the way back.

If the LEDs stay dark after the update although ESPHome is online, disconnect the light from power for at least 30
seconds. On the tested unit they worked after that.

### Option 2: UART

Unplug the USB power cable and open the controller. The ESP32-C6 module has six round pads. With the row of pads below
the chip, as in the photo, they are from left to right:

| Pad | Function | Adapter    |
| --- | -------- | ---------- |
| 1   | GND      | GND        |
| 2   | GPIO9    | Boot (IO0) |
| 3   | EN       | Reset (EN) |
| 4   | 3V3      | 3.3 V      |
| 5   | RXD      | TX         |
| 6   | TXD      | RX         |

![UART pads on the ESP32-C6 module](uart-pads-module.jpg "UART pads on the ESP32-C6 module")

The back of the board has labelled pads for TX, RX, 3V3, EN and GND. GPIO9 is not among them, so use pad 2 of
the module for it.

![Labelled pads on the back of the board](uart-pads-back.jpg "Labelled pads on the back of the board")

Use a 3.3 V USB-to-serial adapter, never 5 V, and power the board only from the adapter while flashing. To enter
download mode, hold GPIO9 low while the ESP32-C6 starts or while you pulse EN low.

Back up the original firmware:

```bash
esptool --chip esp32c6 --port COM4 --baud 921600 read-flash 0x0 0x800000 shelly-nolu-mosaic-backup.bin
```

Then write the factory image that ESPHome built:

```bash
esptool --chip esp32c6 --port COM4 write-flash 0x0 firmware.factory.bin
```

## Configuration

The configuration has the light, the button and the infrared receiver. The button toggles the light.

```yaml file=config.yaml
```

- **Brightness:** `color_correct` limits the LEDs to 50 % as a careful start. The stock web interface goes up to 100 %,
  but more than 50 % was not tested with ESPHome. The configuration has no overtemperature protection.
- **Number of modules:** the modules are a chain. With more or fewer than 10 modules, change `num_leds`.
- **Remote:** the configuration only writes the received codes to the log, see [Infrared remote](#infrared-remote).
- **Not included:** the microphone and the stock effects, including those that follow the sound.

## Infrared remote

The remote sends NEC codes with the address `0x7F80`. Use the commands with the `nec` type of the
[Remote Receiver](https://esphome.io/components/remote_receiver/) binary sensors:

| Key             | Command  |
| --------------- | -------- |
| On              | `0xED12` |
| Off             | `0xE11E` |
| Brighter        | `0xF50A` |
| Darker          | `0xF30C` |
| Next effect     | `0xFD02` |
| Previous effect | `0xF708` |
| Faster          | `0xF906` |
| Slower          | `0xFB04` |
| Next color      | `0xE01F` |
| Previous color  | `0xF10E` |
| Red             | `0xFF00` |
| Green           | `0xF00F` |
| Blue            | `0xE619` |
| White           | `0xF20D` |
| Effect 1        | `0xFE01` |
| Effect 2        | `0xFC03` |
| Effect 3        | `0xF807` |
| Effect 4        | `0xF609` |
| Auto            | `0xFA05` |

## Optional: OTA from the stock firmware

A firmware that is flashed over the air from the stock Shelly firmware has to follow the stock flash layout. Otherwise
the image installs, but the device does not boot afterwards. This file adds the settings. It is not needed for a UART
flash.

```yaml file=ota-stock-layout.yaml
```

Save Shelly's own partition layout as `NoluMosaic-stock.csv` next to your YAML file:

```csv
# Name,    Type, SubType, Offset,   Size,     Flags
otadata, data, ota, 0x11000, 0x2000,
nvs, data, nvs, 0x14000, 0xc000,
app_0, app, ota_0, 0x20000, 0x300000,
fs_0, data, spiffs, 0x320000, 0xe0000,
app_1, app, ota_1, 0x400000, 0x300000,
fs_1, data, spiffs, 0x700000, 0xe0000,
scratch, data, 0x80, 0x7e0000, 0x8000,
zb_storage, data, 0x81, 0x7e8000, 0x8000,
shelly, data, 0x88, 0x7f0000, 0x10000,
```

Then add the settings with [packages](https://esphome.io/components/packages/):

```yaml inline
packages:
  ota_stock: !include ota-stock-layout.yaml
```

Set `allow_partition_access` in your own `ota:` entry, not in a package. It lets the OTA component write to the
partitions of the stock layout:

```yaml inline
ota:
  - platform: esphome
    allow_partition_access: true
```

Once ESPHome is running, further updates work as usual via ESPHome OTA. Keep these settings in every later build,
otherwise the next OTA update can leave the device unbootable (then UART is the only way back).
