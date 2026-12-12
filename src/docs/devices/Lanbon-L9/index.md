---
title: Lanbon L9 Smart Light Switch
date-published: 2025-06-23
type: switch
standard: us
board: esp32
made-for-esphome: false
difficulty: 2
---

![Lanbon L9 US](lanbon-l9.jpeg "Lanbon L9 US")

The Lanbon L9 (US) is a wall light switch with a 170×320 capacitive touchscreen, relays, power monitoring, and an
on-board mmWave presence sensor. At least two hardware revisions exist with completely different MCU modules, display
interfaces, and pinouts:

- **ESP32-S3 Revision:** Uses an `ESP32-S3-WROOM-1U` module with an 8-bit `i80` (octal) display, a MoreSense
  `MS10-3007D26M4` presence sensor, and a single load relay.
- **V3.5 Revision (`L9-HS_CB_V3.5`, 2-load):** Uses an `ESP32-WROVER-IE` (`ESP32-D0WD-V3`) module with a single-SPI
  display, a Phosense `XBR818` I²C proximity radar, dual relays, and an `HLW8012` power meter.

Check the PCB silkscreen inside your switch before selecting a configuration.

---

## ESP32-S3 Revision

### Drivers

- Processor: ESP32-S3-WROOM-1U
- Touchscreen: FT6336U
- Display: ST7789V2
- mmWave Presence: MoreSense 10G Hand Sweeping Series MS10-3007D26M4
- Power Sensor: HLW8012 (CF pin only)

### GPIO Pinout

#### i80 Display

| Pin    | Function  |
| ------ | --------- |
| GPIO17 | DC Pin    |
| GPIO21 | CS Pin    |
| GPIO13 | WR Pin    |
| GPIO18 | RD Pin    |
| GPIO6  | Data D0   |
| GPIO7  | Data D1   |
| GPIO15 | Data D2   |
| GPIO16 | Data D3   |
| GPIO10 | Data D4   |
| GPIO9  | Data D5   |
| GPIO46 | Data D6   |
| GPIO3  | Data D7   |
| GPIO4  | Reset Pin |

#### I²C (used for touchscreen)

| Pin    | Function |
| ------ | -------- |
| GPIO0  | i2c SCL  |
| GPIO35 | i2c SDA  |

#### General Purpose IO

| Pin    | Function                                       |
| ------ | ---------------------------------------------- |
| GPIO32 | LCD Backlight (output, ledc)                   |
| GPIO36 | Load Relay (output, switch)                    |
| GPIO5  | HLW8012 CF Pin (input, pulse_meter)            |
| GPIO11 | mmWave Proximity Sensor (input, binary_sensor) |
| GPIO2  | mmWave Proximity Sensor (output, unknown)      |
| GPIO1  | mmWave Proximity Sensor (output, unknown)      |

Note: programming the proximity sensor for different sensitivity is not yet possible on this revision.

### How to Flash

1. Open the switch by removing the 4 small screws in the corners, or by prying the back cover (newer model).
2. The front part of the switch should "pop off" with a small amount of pressure.
3. Connect a USB level shifter to the pin header on the front panel using the pinout below. Note that you must provide
   5 V power, while the TX/RX pins use a 3.3 V level.
4. Connect the `GPIO0` pin to ground to put the ESP32 into flash boot mode.
5. Once flashed, the screen should power up and display ESPHome while powered via the 5 V supply.

![Lanbon L9 US Header](lanbon-l9-header.png "Lanbon L9 US 12-pin header pinout")

### Example Configuration

Below is a hardware-only configuration that enables the display with the ESPHome test card, along with the power meter,
relay, and proximity sensor. Add your own `wifi:` credentials, `api:`, and `ota:` sections before flashing.

```yaml file=config.yaml
```

### Detailed Configuration with LVGL

![Lanbon L9 with ESPHome](lanbon-l9-esphome.png "Lanbon L9 running ESPHome LVGL")

The following configuration implements these features and examples from the LVGL component:

- Button with status update based on load relay GPIO
- Screen time-out (backlight) and activation via touch or proximity
- Load power measurement via HLW8012
- Anti-burn
- Header icon showing API status
- Header label showing current time via SNTP
- Footer for page navigation

Add your own `wifi:` credentials and `ota:` section before flashing.

```yaml file=lvgl.yaml
```

---

## V3.5 Revision (`L9-HS_CB_V3.5`)

![Lanbon L9 V3.5 logic board PCB](lanbon-l9-v3.5-pcb.jpg "Lanbon L9 V3.5 logic board PCB and 12-pin header pinout")

![Lanbon L9 V3.5 power board](lanbon-l9-v3.5-power-board.jpg "Lanbon L9 V3.5 power board L9-HS_MB_V3.3")

Newer 2-load US units carry logic board silkscreen `L9-HS_CB_V3.5 (20260326)` paired with power board `L9-HS_MB_V3.3`.
Instead of an ESP32-S3 and 8-bit `i80` display, this revision uses a standard dual-core `ESP32-WROVER-IE` module, a
single-SPI `ST7789V` display, and an I²C-configured `XBR818` radar ASIC.

### V3.5 Drivers

- Processor: `ESP32-WROVER-IE` (`ESP32-D0WD-V3` rev `3.1`, 16 MB flash, 8 MB Quad PSRAM @ 80 MHz, external u.FL
  antenna)
- Touchscreen: `FT6336U` (I²C address `0x38`)
- Display: `ST7789V` (170×320, single SPI @ 40 MHz)
- mmWave Presence: Phosense `XBR818` (`XBR818LP6`, 10.525 GHz, I²C address `0x71`, detection output on `GPIO15`)
- Relays: Dual 5 V relays (`GPIO32`, `GPIO33`)
- Power Sensor: `HLW8012` (CF pulse pin on `GPIO35`, uncalibrated/optional)

### V3.5 GPIO Pinout

#### SPI Display

| Pin    | Function | Notes                                           |
| ------ | -------- | ----------------------------------------------- |
| GPIO26 | SPI CLK  |                                                 |
| GPIO14 | SPI MOSI |                                                 |
| GPIO27 | DC Pin   |                                                 |
| GPIO25 | CS Pin   |                                                 |
| —      | Reset    | Do not assign `GPIO4`; it is shared as I²C SDA. |

#### I²C (shared by touchscreen and XBR818 radar, 50 kHz)

| Pin   | Function | Notes                                        |
| ----- | -------- | -------------------------------------------- |
| GPIO4 | I²C SDA  | Shared between `FT6336U` (`0x38`) & `XBR818` |
| GPIO0 | I²C SCL  | Boot strapping pin (`ignore_strapping_warning`) |

#### V3.5 General Purpose IO

| Pin    | Function                             | Notes                                    |
| ------ | ------------------------------------ | ---------------------------------------- |
| GPIO21 | LCD Backlight (output, ledc)         | Active-high PWM                          |
| GPIO15 | XBR818 Radar Output (input)          | Active-high; configure internal pulldown |
| GPIO32 | Relay 1 (output, switch)             |                                          |
| GPIO33 | Relay 2 (output, switch)             |                                          |
| GPIO35 | HLW8012 CF Pin (input, pulse_meter)  | Uncalibrated / omitted in base examples  |

### XBR818 Proximity Radar (`0x71`)

Unlike the older revision's UART/GPIO radar, the `U3` (`XBR818LP6`) chip on V3.5 must be initialized over I²C at `0x71`
after boot before `GPIO15` will report motion:

- **Register `0x23` must be `0xC0`:** Bits `[0:3]` configure `IO_VAL` and bits `[4:7]` configure `INT_IRQ`. Most public
  XBR818 drivers (including Zephyr) write `0x0C` (`io_value_out` on `IO_VAL`), which drives the unused pin on this PCB.
  Writing `0xC0` routes `io_value_out` to `INT_IRQ`, which is wired to `GPIO15`.
- **Single boot initialization:** The stock firmware runs the initialization sequence once (~8 s after boot) and reads
  motion strictly from `GPIO15` afterwards without I²C polling.
- **Sensitivity presets:** Adjusting sensitivity updates the 16-bit little-endian threshold in `0x18`/`0x19` and the
  ambient-light gate in `0x0E` (lower threshold = higher sensitivity):
  - **Low:** threshold `0x0600` (1536), light `50`
  - **Medium:** threshold `0x0300` (768), light `70` (stock default)
  - **High:** threshold `0x0080` (128), light `50`

### How to Flash (V3.5)

1. Separate the front display housing from the rear power module.
2. On `L9-HS_CB_V3.5` (oriented upright with the `UP` arrow at the top), the 12-pin (2×6) female header sits in the
   bottom-right corner of the PCB rather than next to the ESP32 shield, with the pinout annotated in the logic board
   photo above (`GND`, `5V`, `3.3V`, `TX`, `RX`, and `GPIO0` on pin 12). Four labeled serial pads (`GND`, `RX`, `TX`,
   `3.3V`) are also exposed in the top-left corner.
3. Connect your USB-to-UART adapter (`3.3 V` logic levels; cross `TX`/`RX` on pins 9/11, connect `GND` on pin 1 and
   `5 V` on pin 7) and pull `GPIO0` (pin 12 on the 12-pin female header) to `GND` at power-up to enter flash mode. The
   board generates its own `3.3 V` rail on pin 8 when powered from `5 V`, so do not connect external `3.3 V` at the same
   time.
4. Always back up the stock 16 MB flash before writing custom firmware.
5. Flash ESPHome and remove the `GPIO0` jumper after flashing (`GPIO0` is also I²C SCL, so the touchscreen and radar
   will not respond while `GPIO0` is grounded).

### V3.5 Base Configuration

This hardware-only configuration sets up the `ESP32-WROVER-IE`, single-SPI display (with test card), `FT6336U` touch,
dual relays, `GPIO15` proximity input, and the stock-equivalent `XBR818` boot initialization. Add your own `wifi:`
credentials, `api:`, and `ota:` sections before flashing.

```yaml file=v3.5-config.yaml
```

### V3.5 Detailed Configuration with LVGL

The full configuration below adds an LVGL 170×320 interface with relay controls, an example Home Assistant action
button, backlight brightness slider, wake-on-approach, and a **Proximity Sensitivity** selector (`Low` / `Medium` /
`High`). Add your own `wifi:` credentials, `api:`, and `ota:` sections before flashing, and enable **"Allow the device
to perform Home Assistant actions"** in Home Assistant's ESPHome integration options if using `homeassistant.action`.

```yaml file=v3.5-lvgl.yaml
```
