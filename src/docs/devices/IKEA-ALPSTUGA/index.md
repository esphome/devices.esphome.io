---
title: IKEA ALPSTUGA
date-published: 2026-12-12
type: sensor
standard: global
board: esp32
project-url: https://github.com/tuct/alpstuga-esphome
made-for-esphome: False
difficulty: 4
---

![The ALPSTUGA opened, with a XIAO ESP32-C3 wired to the main board](./alpstuga-xiao.jpg "ALPSTUGA with a XIAO")

## Features

- Temperature offset, set from Home Assistant. The sensor applies it itself, so the corrected temperature also shows
  on the ALPSTUGA's display and in its Matter over Thread values.
- All measured values over Wi-Fi: PM1.0, PM2.5, PM4.0, PM10, humidity, temperature and CO₂.
- IKEA's firmware, the display, the buttons and Matter over Thread keep working as before.

## General Notes

The IKEA ALPSTUGA air quality sensor reads about 1.7 °C too high, and the device has no setting to correct it. Inside,
an EFR32MG24 MCU (Matter over Thread) polls a Sensirion SEN63C sensor over I²C at address `0x6B`. The SEN6x sensors
take temperature offsets in five slots (command `0x60B2`), and the slots add up. IKEA's firmware uses slots 0 and 1.

This page does not replace IKEA's firmware. A Seeed XIAO ESP32-C3 sits on the same I²C bus:

- It decodes the MCU's own measured-value reads (`0x0471`) and publishes them, without extra bus traffic.
- It writes slot 2 with your offset as a second I²C controller, after a poll, when the bus is quiet.
- The sensor forgets its offsets on reset or power loss. The XIAO writes slot 2 again after every sensor reset it sees,
  30 s after boot and every 60 min.

The XIAO adds heat inside the case too. With the XIAO installed and the case closed, the right offset was −5 °C on
the unit tested: about 3.3 °C from the XIAO on top of IKEA's 1.7 °C. Check it against a reference thermometer.

The offset can only be set from Home Assistant, not on the device. The display cannot be switched on or off from
ESPHome: it belongs to IKEA's MCU.

The component, a bus capture decoder and more photos are in the
[project repo](https://github.com/tuct/alpstuga-esphome).

## Parts

- [Seeed XIAO ESP32-C3](https://www.seeedstudio.com/Seeed-XIAO-ESP32C3-p-5431.html?sensecap_affiliate=3gGMlPv&referring_service=link)
- 4 thin wires
- 4 plastic opening picks (iFixit Opening Picks or similar)

## Opening the case

The cover is held by clips only. Start with a pick at the bottom edge, then insert 3 more picks along both sides,
4 in total. Insert each one at a clip, with quite some force but gently; don't slide one pick around the seam.

![Where the 4 opening picks go](./opening.jpg "Opening the case")

![The clip positions on the housing and the cover](./clips.jpg "Clip positions")

## Wiring

| XIAO pin    | Connects to                                                         |
| ----------- | ------------------------------------------------------------------- |
| D5 (GPIO7)  | SDA: wire 3 of the sensor cable, counted from the red wire          |
| D4 (GPIO6)  | SCL: wire 4 of the sensor cable                                     |
| GND         | GND: wire 2 of the sensor cable                                     |
| 5V          | 5 V at the solder point of the USB-C input board                    |

Plug the sensor cable into the sensor with the red wire on the left. It also fits the other way round: the sensor
still works, but then the wires to tap are swapped.

![Sensor cable: wires 2, 3 and 4 are tapped](./sensor-cable.jpg "Sensor cable")

![Wiring: SDA, SCL and GND at the sensor cable, 5 V at the USB-C board](./wiring.jpg "Wiring")

- GND is required. Without it, both bus lines swing at mains frequency on the XIAO's side and nothing works.
- Do not add pull-up resistors: the ALPSTUGA has them. The bus runs at 3.3 V and about 78 kHz.
- If "Bus transactions seen" rises by about 40 per 10 s instead of 2, SDA and SCL are swapped: swap `sda_pin` and
  `scl_pin`.
- Do not power the XIAO from USB and its 5V pin at the same time. Flash it before it goes in, then update over the
  air.

## Fitting the XIAO inside

Put the XIAO into the gap between the sensor module and the housing wall, USB-C port towards the top of the
ALPSTUGA. Keep the wires short, don't pinch them when closing, and keep them off the 5 buttons.

![Where the XIAO goes, and the buttons to keep clear](./placement.jpg "Fitting the XIAO")

## Configuration

The hardware: the bus, the offset and the sensors.

```yaml file=config.yaml
```

The offset and its time constant as Home Assistant controls, saved on the XIAO:

```yaml file=offset-controls.yaml
```

## Tuning the offset

The sensor applies a new offset gradually: with the default time constant of 1500 s, about 63 % after 25 min. To try
an offset quickly, set **Offset time constant** to 0, change **Temperature offset**, and watch **Offset in sensor**
and the temperature change within about 10 s. Then set the time constant back to about 1500 s.
