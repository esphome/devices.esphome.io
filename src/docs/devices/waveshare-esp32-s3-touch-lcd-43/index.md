---
title: "Waveshare ESP32-S3-Touch-LCD-4.3"
date-published: 2026-12-18
type: misc
standard: global
board: esp32
difficulty: 2
project-url: https://www.waveshare.com/esp32-s3-touch-lcd-4.3.htm
---

![Waveshare ESP32-S3-Touch-LCD-4.3B running the ESPHome LVGL example](waveshare-esp32-s3-touch-lcd-4.3b.jpg "Waveshare ESP32-S3-Touch-LCD-4.3B running the LVGL example from this page")

The Waveshare ESP32-S3-Touch-LCD-4.3 is a development board with a 4.3 inch 800×480 IPS panel driven over a
16-bit RGB interface by an ST7262 controller, and a GT911 capacitive touchscreen. It is built around an
ESP32-S3-WROOM-1-N16R8 module (16 MB flash, 8 MB octal PSRAM). A CH422G I/O expander drives the LCD reset, the
touch reset, the backlight enable, the SD card chip select and the USB/CAN switch. The board also has an RS485
port, a CAN port, a microSD slot and a lithium battery charger.

This page targets the original 4.3 model. The 4.3B and 4.3C variants share the same panel, touchscreen and
I²C bus but move or replace other peripherals; see [Variants](#variants) for what to change.

See the [Waveshare documentation](https://docs.waveshare.com/ESP32-S3-Touch-LCD-4.3) and the
[Waveshare wiki](https://www.waveshare.com/wiki/ESP32-S3-Touch-LCD-4.3) for the schematic and demo code.

## Variants

Waveshare sells three boards under this name. The configuration on this page is written for the original
**4.3**. Its display, touchscreen and backlight were tested on a **4.3B**, which uses the same panel, GT911,
CH422G and pin wiring for those parts (Waveshare's `ESP32_Display_Panel` library defines the two boards
identically).

| Feature | [4.3](https://docs.waveshare.com/ESP32-S3-Touch-LCD-4.3) (this page) | [4.3B](https://docs.waveshare.com/ESP32-S3-Touch-LCD-4.3B) | [4.3C](https://docs.waveshare.com/ESP32-S3-Touch-LCD-4.3C) |
| ------- | --- | --- | --- |
| Display, touch, I²C | 800×480 RGB, GT911, GPIO8/GPIO9 | Same | Same |
| I/O expander | CH422G | CH422G | Different expander (CH32V003-based per PR #1633) |
| Backlight | On/off, CH422G pin 2 | On/off, CH422G pin 2 | PWM through the expander |
| CAN | GPIO20 TX, GPIO19 RX, shared with USB | GPIO15 TX, GPIO16 RX, dedicated | None |
| RS485 | GPIO16 TX, GPIO15 RX | GPIO44 TX, GPIO43 RX | None |
| Expander pin 5 | USB/CAN select | Digital input DI1 | Digital input DI1 |
| Isolated I/O | None | DI0/DI1 on pins 0 and 5, DO0/DO1 on pins 8 and 9 | DI0/DI1 on pins 0 and 5, DO0/DO1 on pins 6 and 7 |
| RTC | None | PCF85063 on the I²C bus | PCF85063 on the I²C bus |
| Audio | None | None | ES8311 codec, ES7210 microphone ADC |
| USB-C for flashing and logs | CH343 USB-serial on UART0 | ESP32-S3 native USB (GPIO19/GPIO20) | Not checked |
| Power | USB-C 5 V | USB-C 5 V or 7–36 V terminal | USB-C |

**4.3B:** start from `config.yaml` and change the following:

- **Logger:** the USB-C port is the ESP32-S3 native USB, not a USB-serial chip, so set
  `hardware_uart: USB_SERIAL_JTAG` (the ESPHome default). With `UART0` the logs go to the RS485 port. Each
  reset of the chip re-enumerates the USB port on the host.
- **CAN:** remove the `usb_can_select` switch from `can.yaml` (pin 5 is a digital input on this board) and set
  `tx_pin: GPIO15` and `rx_pin: GPIO16`.
- **RS485:** Waveshare lists GPIO44 as TXD and GPIO43 as RXD; set these in `rs485.yaml`, and swap them if no
  data arrives (Waveshare's TX/RX labels are not consistent).
- **RTC:** add the [`pcf85063`](https://esphome.io/components/time/pcf85063/) time platform. Tested: written,
  read back and kept across a reset. Time was lost on power removal; backup from the CR927 cell holder was not
  tested.
- **Isolated I/O:** the digital outputs are CH422G pins 8 and 9 (`mode: OUTPUT_OPEN_DRAIN`) and the digital
  inputs are pins 0 and 5 (`mode: INPUT`). The CH422G switches pins 0–7 between input and output together, so
  reading an input briefly releases the touch reset, backlight and LCD reset lines. Polling both inputs had no
  visible effect on the display or touchscreen in testing. The inputs read 1 with nothing connected; switching
  them and the outputs has not been tested.

**4.3C:** this configuration does not apply directly. The board uses a different I/O expander that needs an
external component, so the display model's CH422G reset and enable pins cannot be used: configure `mipi_rgb`
with the `RPI` model and the explicit pins and timings, and drive the touch reset and backlight through the
new expander. See [pull request #1633](https://github.com/esphome/devices.esphome.io/pull/1633) for a 4.3C
configuration.

## Flashing

Connect the USB-C port labelled **USB TO UART**, which goes to the on-board CH343 USB-serial chip. If the board
does not enter download mode by itself, hold **BOOT**, press **RESET**, then release **BOOT**. After flashing,
press **RESET** if the board stays in download mode.

The example sets `logger: hardware_uart: UART0` so logs appear on the **USB TO UART** port; by default ESPHome
logs to the ESP32-S3 native USB port instead.

## ESPHome Support

This configuration requires ESPHome 2025.9.2 or newer. The `ESP32-S3-TOUCH-LCD-4.3` display model was added in
2025.9.0, and 2025.9.2 corrected its colour order.

| Feature | Status |
| ------- | ------ |
| Display | Supported (`mipi_rgb` model `ESP32-S3-TOUCH-LCD-4.3`), tested on a 4.3B |
| Touchscreen | Supported (`gt911`), tested on a 4.3B |
| Backlight | On/off only, through CH422G pin 2; no PWM dimming; tested on a 4.3B |
| CAN | Configured (`esp32_can`), untested; disconnects the native USB port |
| RS485 | Configured (`uart`), untested |
| microSD card | Not supported by ESPHome core (the card is wired for SPI with chip select on the expander) |
| RTC | Not present on the 4.3 (the 4.3B and 4.3C have a PCF85063) |

## Pin Mapping

These are the pins of the original 4.3. For the 4.3B and 4.3C, see [Variants](#variants).

| Function | Pin |
| -------- | --- |
| I²C SDA (touch, expander) | GPIO8 |
| I²C SCL (touch, expander) | GPIO9 |
| Touch interrupt | GPIO4 |
| Touch reset | CH422G pin 1 |
| Backlight enable | CH422G pin 2 |
| LCD reset | CH422G pin 3 |
| SD card chip select | CH422G pin 4 |
| USB/CAN select (low USB, high CAN) | CH422G pin 5 |
| LCD DE | GPIO5 |
| LCD HSYNC | GPIO46 |
| LCD VSYNC | GPIO3 |
| LCD PCLK | GPIO7 |
| LCD red (R3–R7) | GPIO1, GPIO2, GPIO42, GPIO41, GPIO40 |
| LCD green (G2–G7) | GPIO39, GPIO0, GPIO45, GPIO48, GPIO47, GPIO21 |
| LCD blue (B3–B7) | GPIO14, GPIO38, GPIO18, GPIO17, GPIO10 |
| SD card MOSI | GPIO11 |
| SD card SCK | GPIO12 |
| SD card MISO | GPIO13 |
| RS485 TX | GPIO16 |
| RS485 RX | GPIO15 |
| CAN TX | GPIO20 |
| CAN RX | GPIO19 |

The CH422G and the GT911 share the I²C bus. An I²C scan on a 4.3B finds the CH422G on `0x20`–`0x27` and
`0x30`–`0x3F` (it answers on a range of addresses), the PCF85063 RTC on `0x51` and the GT911 on `0x5D`.

The pin assignments come from Waveshare's demo code (the `ESP32_Display_Panel` board definition and the RS485,
TWAI and SD examples). Some Waveshare pages swap the RS485 TX and RX labels; the values above match the demo
code.

## Configuration

The hardware configuration sets up PSRAM, the I²C bus, the CH422G expander, the display and the touchscreen.
Add network settings and application logic in your own configuration.

```yaml file=config.yaml
```

The `ESP32-S3-TOUCH-LCD-4.3` display model sets the RGB pins and timings, drives the LCD reset from CH422G pin 3,
and turns the backlight on through CH422G pin 2. With a single CH422G configured, the model selects it
automatically.

### CAN

On the original 4.3, CAN uses GPIO19 and GPIO20, the same pins as the native USB port. The switch below
sets CH422G pin 5 high to connect them to the TJA1051 transceiver. Flashing and logs over the **USB TO UART**
port are not affected.

```yaml file=can.yaml
```

### RS485

These are the original 4.3 pins. The SP3485 transceiver switches direction on its own, so the UART needs no
flow control pin. The 120 Ω termination resistor is enabled by a jumper on the board.

```yaml file=rs485.yaml
```

### LVGL Example

A minimal [LVGL](https://esphome.io/components/lvgl/) screen with a label and a button, to check the display
and touchscreen.

```yaml file=lvgl-example.yaml
```

## See Also

- [MIPI RGB Display](https://esphome.io/components/display/mipi_rgb/)
- [GT911 Touchscreen](https://esphome.io/components/touchscreen/gt911/)
- [CH422G I/O Expander](https://esphome.io/components/ch422g/)
- [ESP32 CAN Bus](https://esphome.io/components/canbus/esp32_can/)
- [UART Bus](https://esphome.io/components/uart/)
