---
title: SDC2 Smart Weather Clock (ESP8684 / ESP32-C2)
date-published: 2026-12-06
type: misc
standard: global
board: esp32
difficulty: 4
project-url: https://community.home-assistant.io/t/installing-esphome-on-new-smart-weather-clock-wifi-weather-station-display/1006172
---

![Board top side: ESP8684 chip, 26 MHz crystal and the 10-pin screen connector](board-top.jpg "Board top side")

A cheap SmallTV-style desk clock with a 1.54" 240x240 screen, sold as a "smart weather clock" or "mini TV". This page
covers the board revision built around an **ESP8684 (ESP32-C2)** running the **SDC2** stock firmware. Its screen pins
differ from the ones published for earlier ESP8684 versions of this clock, and it can only be flashed over wires.

Two units were flashed and confirmed working with ESPHome 2026.11.2.

## How to recognise this board

- Stock firmware identifies itself as **SDC2 V1.2.0**; its web page asks for update files starting with `SDC2`.
- Chip marked **ESP8684H4X** (ESP32-C2, revision v2.0, 4 MB embedded flash) with a **26 MHz** crystal.
- Board silkscreen **V1.2, 2026/10/29**.
- 10-pin screen ribbon marked **WA54BC049I-10Z** / **FP-A54BC049A**.
- USB-C is power only: there is no USB-serial chip on the board.

![ESP8684H4X chip and 26 MHz crystal](chip-closeup.jpg "ESP8684H4X and 26 MHz crystal")

## Why the stock web updater can't be used

The stock "Firmware update (OTA)" page rejects ESPHome even when the file is renamed to start with `SDC2`:

- It only accepts file names starting with `SDC2`.
- It checks a chip ID in the uploaded image (`[OTA] Rejected: cannot verify chip id`).
- Each app slot in the stock partition table is 768 KB (`0xC0000`). An ESPHome build with a display is about 870 KB.

A failed upload leaves the clock on its original firmware, so trying does no harm, but a wired flash is the only route
that works.

## GPIO pinout

The pins were read from the stock firmware and confirmed on two working units. The pinout published for the earlier
ESP8684 board (clock 4, data 6, DC 5, reset 1, backlight 18) leaves this revision's screen blank.

| Function        | GPIO   | Notes                                         |
| --------------- | ------ | --------------------------------------------- |
| SPI clock       | GPIO1  | SPI mode 3, 40 MHz                            |
| SPI data (MOSI) | GPIO2  | No MISO                                       |
| Display DC      | GPIO0  |                                               |
| Display reset   | GPIO3  |                                               |
| Display CS      | none   | Wired permanently on                          |
| Backlight       | GPIO5  | Active low: lit when the pin is low           |
| Button          | GPIO18 | "O" pad of the G V O pads; input with pull-up |
| Unknown         | GPIO7  | Stock firmware drives it low                  |

The screen is an ST7789-type panel; ESPHome's `ST7789V` model with inverted colours and BGR order displays it correctly.

## Opening the case

Undo the two small screws on the underside and slide off the outer cover. The screen comes loose with it, so take care
not to strain its ribbon cable. Then remove the third screw on top of the circuit board. The board is a tight fit in the
housing and may need a little force to slide out.

## Serial wiring

The back of the board has a labelled row of six flat pads along one edge: **G, 9, E, 3V3, TX, TX**. Both of the last two
are printed "TX", but one of them is really RX. Tin each pad and tack a short wire on.

![Back of the board: labelled serial header G 9 E 3V3 TX TX along the edge](board-back-pads.jpg "Serial header on the back")

| Board pad       | USB-serial adapter (3.3 V) | Notes                                               |
| --------------- | -------------------------- | --------------------------------------------------- |
| G               | GND                        |                                                     |
| TX (corner pad) | RXD                        | If esptool can't connect, swap these two wires      |
| TX (second pad) | TXD                        | One of the TX pads is really RX                     |
| 9               | not connected              | Touch to G while powering up to enter flashing mode |
| 3V3             | not connected              | Power the clock from its own USB-C instead          |
| E               | not connected              | Reset; not needed                                   |

![Wires tacked onto the G and TX pads](serial-wiring.jpg "Serial wires soldered on")

Power the clock from its own USB-C cable and share only ground with the adapter. A CP2102 module works well.

## Flashing

Use `esptool` v5 or newer (`pip install -U esptool`); older versions do not recognise revision v2.0 chips properly.
Replace `COM9` with your adapter's port.

1. Build your config in ESPHome and download the **Factory format** image.
2. Enter flashing mode: hold pad 9 on G, plug in the clock's USB-C, then let go.
3. Back up the original firmware (the full 4 MB):

   ```bash
   python -m esptool --chip esp32c2 --port COM9 -b 460800 read-flash 0x0 0x400000 stock-backup.bin
   ```

4. Enter flashing mode again, then write the ESPHome image:

   ```bash
   python -m esptool --chip esp32c2 --port COM9 -b 460800 write-flash 0x0 firmware.factory.bin
   ```

5. Unplug and replug the USB-C without touching pad 9. esptool's "Hard resetting via RTS pin" does nothing here because
   RTS isn't wired.

After this, updates go over Wi-Fi. To restore the original firmware, write `stock-backup.bin` at `0x0` the same way.

![Clock with the backlight on after flashing](backlight-on.jpg "Backlight on")

## Button on GPIO18

GPIO18 comes out on the three pads marked **G V O**, beside a round pad and some empty chip footprints. **O** is GPIO18,
**G** is ground and **V** is 3.3 V (measured 3.33 V). With nothing connected, O sits at about 3.25 V from the internal
pull-up.

![G V O pads and round pad on the back of the board](button-pads-and-ribbon.jpg "G V O button pads")

| Add-on              | Wiring                       | ESPHome pin setting                         |
| ------------------- | ---------------------------- | ------------------------------------------- |
| Push button         | One leg to O, the other to G | `pullup: true`, `inverted: true` (as below) |
| TTP223 touch module | GND to G, VCC to V, I/O to O | `inverted: false`                           |

The round pad looks like an electrode for a touch sensor chip that isn't fitted, and the ESP32-C2 has no touch hardware
of its own, so the pad does nothing by itself.

## Basic configuration

Add your own `wifi` credentials, `api` and `ota` before flashing.

```yaml file=config.yaml

```

## Analogue clock example

A clock face with hour, minute and second hands, an icon in the middle and the device's IP address. Time comes from
SNTP; change the timezone to yours.

```yaml file=clock.yaml

```

## Troubleshooting

| Symptom                                  | Likely cause                                 | Fix                                                  |
| ---------------------------------------- | -------------------------------------------- | ---------------------------------------------------- |
| esptool: "No serial data received"       | TX/RX swapped, or not in flashing mode       | Swap the two TX wires; hold 9 to G while plugging in |
| esptool: "Write timeout"                 | Wrong COM port                               | Check the port of your USB-serial adapter            |
| esptool warns the chip isn't an ESP32-C2 | esptool older than v5                        | `pip install -U esptool`                             |
| Screen dark after flashing               | Backlight inverted or on the wrong pin       | GPIO5 with `inverted: true`                          |
| Backlight on but screen blank            | Display pins from another board revision     | Clock 1, data 2, DC 0, reset 3                       |
| Clock doesn't start after flashing       | Still in flashing mode                       | Replug USB-C without touching pad 9                  |
| No Wi-Fi                                 | Missing `CONFIG_XTAL_FREQ_26` or credentials | Keep the 26 MHz option; add your Wi-Fi details       |

## Links

- [Home Assistant community thread](https://community.home-assistant.io/t/installing-esphome-on-new-smart-weather-clock-wifi-weather-station-display/1006172)
- [Espressif ESP8684 datasheet](https://documentation.espressif.com/esp8684_datasheet_en.pdf)
