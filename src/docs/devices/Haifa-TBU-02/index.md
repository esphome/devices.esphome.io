---
title: Haifa TBU-02 Double Socket with USB
date-published: 2026-12-24
type: plug
standard: uk
board: esp8266
project-url: https://github.com/taqee/esphome-haifa-tbu-02
alias:
  - title: Milfra TBU02
    slug: Milfra-TBU02
---

A UK double wall socket with two USB ports and two buttons, sold under the haifa brand. Both outlets and the USB
ports can be switched separately.

This page covers the Wi-Fi version with an ESP8266. Zigbee sockets that look the same are a different device.

The [Milfra TBU02](https://templates.blakadder.com/milfra_TBU02.html) looks the same and uses the same pins. That page
warns that newer units have a different Wi-Fi module, so check for an ESP8266EX on the board before flashing.

![Front layout](front.png "Drawing of the front, not a photo")

## Safety

The socket carries mains voltage. Turn the power off at the breaker before removing it from the wall, and never connect
a USB-UART adapter while it is connected to mains.

## GPIO Pinout

| Pin    | Function                  |
| ------ | ------------------------- |
| GPIO4  | Status light (active low) |
| GPIO5  | Right button (active low) |
| GPIO12 | Right outlet relay        |
| GPIO13 | Left outlet relay         |
| GPIO14 | USB power                 |
| GPIO16 | Left button (active low)  |

## Flashing

The board has an ESP8266EX with 1 MB of flash and an unpopulated 6-hole header, `J3`.

![Board](board.jpg "ESP8266EX, flash chip and the J3 programming header")

With the board turned as in the photo, the holes are:

| Left | Middle | Right |
| ---- | ------ | ----- |
| RST  | GPIO0  | 3.3V  |
| TX   | RX     | GND   |

1. Take the board out of the socket and connect `3.3V`, `GND`, `TX` and `RX` to a 3.3 V USB-UART adapter, with TX and RX
   crossed over.
2. Connect `GPIO0` to `GND`, then power the board.
3. Write the firmware built by ESPHome:

   ```bash
   esptool --chip esp8266 write_flash 0x0 firmware.bin
   ```

4. Disconnect `GPIO0` from `GND` and restart the board. Later updates work over Wi-Fi once `ota:` is in your config.

There is also an earlier
[Reddit thread about flashing this socket](https://www.reddit.com/r/homeassistant/comments/vqh5qf/flashing_esp_chip_without_pins/).

## Configuration

```yaml file=config.yaml
```

A ready-made package is in [taqee/esphome-haifa-tbu-02](https://github.com/taqee/esphome-haifa-tbu-02).
