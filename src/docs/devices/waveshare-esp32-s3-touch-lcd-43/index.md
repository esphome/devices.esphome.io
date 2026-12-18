---
title: "Waveshare ESP32-S3-Touch-LCD-4.3"
date-published: 2026-12-18
type: misc
standard: global
board: esp32
difficulty: 2
project-url: https://www.waveshare.com/esp32-s3-touch-lcd-4.3.htm
---

The Waveshare ESP32-S3-Touch-LCD-4.3 is a development board with a 4.3 inch 800×480 IPS panel driven over a
16-bit RGB interface by an ST7262 controller, and a GT911 capacitive touchscreen. It is built around an
ESP32-S3-WROOM-1-N16R8 module (16 MB flash, 8 MB octal PSRAM). A CH422G I/O expander drives the LCD reset, the
touch reset, the backlight enable, the SD card chip select and the USB/CAN switch. The board also has an RS485
port, a CAN port, a microSD slot and a lithium battery charger.

This page covers the base 4.3 model. The 4.3B and 4.3C variants use different I/O expanders and pin
assignments, so this configuration does not apply to them.

See the [Waveshare documentation](https://docs.waveshare.com/ESP32-S3-Touch-LCD-4.3) and the
[Waveshare wiki](https://www.waveshare.com/wiki/ESP32-S3-Touch-LCD-4.3) for the schematic and demo code.

## Flashing

Connect the USB-C port labelled **USB TO UART**, which goes to the on-board CH343 USB-serial chip. If the board
does not enter download mode by itself, hold **BOOT**, press **RESET**, then release **BOOT**. After flashing,
press **RESET** if the board stays in download mode.

The example sets `logger: hardware_uart: UART0` so logs appear on the **USB TO UART** port; by default ESPHome
logs to the ESP32-S3 native USB port instead.

## ESPHome Support

This configuration requires ESPHome 2026.12.0 or newer.

| Feature | Status |
| ------- | ------ |
| Display | Supported (`mipi_rgb` model `ESP32-S3-TOUCH-LCD-4.3`), tested |
| Touchscreen | Supported (`gt911`), tested |
| Backlight | On/off only, through CH422G pin 2; no PWM dimming; tested |
| CAN | Configured (`esp32_can`), untested; disconnects the native USB port |
| RS485 | Configured (`uart`), untested |
| microSD card | Not supported by ESPHome core (the card is wired for SPI with chip select on the expander) |
| RTC | Not present on this board |

## Pin Mapping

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

The CH422G and the GT911 share the I²C bus. The pin assignments come from Waveshare's demo code (the
`ESP32_Display_Panel` board definition and the RS485, TWAI and SD examples). Some Waveshare pages swap the RS485
TX and RX labels; the values above match the demo code.

## Configuration

The hardware configuration sets up PSRAM, the I²C bus, the CH422G expander, the display and the touchscreen.
Add network settings and application logic in your own configuration.

```yaml file=config.yaml
```

The `ESP32-S3-TOUCH-LCD-4.3` display model sets the RGB pins and timings, drives the LCD reset from CH422G pin 3,
and turns the backlight on through CH422G pin 2. With a single CH422G configured, the model selects it
automatically.

### CAN

CAN uses GPIO19 and GPIO20, the same pins as the native USB port. The switch below sets CH422G pin 5 high to
connect them to the TJA1051 transceiver. Flashing and logs over the **USB TO UART** port are not affected.

```yaml file=can.yaml
```

### RS485

The SP3485 transceiver switches direction on its own, so the UART needs no flow control pin. The 120 Ω
termination resistor is enabled by a jumper on the board.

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
