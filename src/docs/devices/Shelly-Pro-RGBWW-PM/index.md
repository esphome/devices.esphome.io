---
title: Shelly Pro RGBWW PM
date-published: 2024-09-18
type: light
standard: uk, us, eu
board: esp32
---

![Product Image](Shelly-Pro-RGBWW-PM.png "Shelly Pro RGBWW PM")

## Internal Images

![Internal Front](Shelly-Pro-Internal-Front.jpg "Shelly Pro Internal Front")

![Internal Back](Shelly-Pro-Internal-Back.jpg "Shelly Pro Internal Back")

## GPIO Pinout

| Pin    | Function                         |
|--------|----------------------------------|
| GPIO0  | Mux Select S0                    |
| GPIO2  | Mux Select S1                    |
| GPIO4  | LED shift register latch         |
| GPIO5  | Ethernet PHY reset               |
| GPIO12 | PWM2                             |
| GPIO13 | PWM1                             |
| GPIO14 | PWM3                             |
| GPIO15 | PWM5                             |
| GPIO16 | PWM4                             |
| GPIO17 | Ethernet clock output            |
| GPIO18 | Ethernet MDIO                    |
| GPIO23 | Ethernet MDC                     |
| GPIO32 | LED shift register clock         |
| GPIO33 | LED shift register data          |
| GPIO35 | Reset Button                     |
| GPIO36 | Multiplexed input (see below)    |
| GPIO37 | Multiplexed input (see below)    |
| GPIO38 | Multiplexed input (see below)    |
| GPIO39 | Multiplexed input (see below)    |

### Multiplexed inputs

The SW inputs, the current sensors, the NTC temperature sensors and the supply voltage monitor share GPIO36 to GPIO39
through two AiP4052 multiplexers (compatible with other 4052 chips). The multiplexer select lines S0 and S1 are connected
to GPIO0 and GPIO2 respectively.

| Pin    | S0=0, S1=0        | S0=0, S1=1 | S0=1, S1=0 | S0=1, S1=1        |
|--------|-------------------|------------|------------|-------------------|
| GPIO36 | Channel 3 current | SW1        | SW4        | Channel 4 current |
| GPIO37 | Channel 2 current | SW2        | unknown    | NTC temperature 1 |
| GPIO38 | Channel 1 current | SW3        | unknown    | NTC temperature 2 |
| GPIO39 | Channel 5 current | SW5        | reads 0    | Supply voltage    |

Raw ADC values at 12 dB attenuation, measured on one unit:

- Supply voltage: 1209 = 12 V, 1447 = 14 V, 1922 = 18 V, 2619 = 24 V.
- Current: about 510 counts per ampere. The zero offset differs per channel (322 on channel 4, 271 on channel 5).
- Temperature: a 10k NTC (B 3435) with a 10k divider gives plausible values, but this is an assumption.

### Front panel LEDs

The LEDs are driven by a 74HC595 shift register (data GPIO33, clock GPIO32, latch GPIO4). Bit 0 is the Out LED
(active high). Bits 2, 3 and 4 are the blue, green and red Wi-Fi LEDs (active low).

## Pro addon interface

Use it for flashing. Connect GPIO0 to GND during reset. Do not connect +12V pin (neither +12V power to other connectors).

![Addon interface pinout](Pro-addon-interface.png "Shelly Pro RGBWW PM addon interface")

The Shelly Pro Modbus Add-on works as a UART0 to RS485 converter (TX GPIO1, RX GPIO3), so the logger must not use
UART0 (`baud_rate: 0`). The add-on transmits while GPIO0 is low: use GPIO0 as an inverted `flow_control_pin` of the
`uart` component. GPIO0 is also S0, so only the S0=1 columns of the multiplexed inputs can be read while the bus is
idle. The configuration below drives GPIO0 as `mux_a` and toggles it to read the SW inputs, so remove that output
and the SW input scan when using the add-on.

## Ethernet Interface

The Shelly Pro RGBWW PM has an 8720 ethernet module (LAN8720, PHY address 0): MDC on GPIO23, MDIO on GPIO18, clock
output on GPIO17 and PHY reset on GPIO5.

## Configuration monochromatic channel

`partitions_8mb_ota.csv`:

```csv
# Name,   Type, SubType, Offset,  Size, Flags
nvs,      data, nvs,     0x9000,  0x5000,
otadata,  data, ota,     0xe000,  0x2000,
app0,     app,  ota_0,   0x10000, 0x330000,
app1,     app,  ota_1,   0x340000,0x330000,
spiffs,   data, spiffs,  0x670000,0x190000,
```

The PWM outputs run at 16 kHz: at the default 1 kHz the device is audibly noisy.

```yaml file=config.yaml
```

The SW inputs are read through the multiplexer and published as template binary sensors:

```yaml file=switch-inputs.yaml
```
