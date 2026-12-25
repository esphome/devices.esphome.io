---
title: Seeed SenseCAP MeshTracker X1
date-published: 2026-12-11
type: misc
standard: global
project-url: https://www.seeedstudio.com/sensecap-meshtracker-x1-meshtastic-gps-tracker-p-6935.html
difficulty: 2
---

Manufacturer: [Seeed Studio](https://www.seeedstudio.com/sensecap-meshtracker-x1-meshtastic-gps-tracker-p-6935.html)

## Product description

The SenseCAP MeshTracker X1 is a small, IP66 rated tracker sold for Meshtastic. It has:

- Nordic nRF52840 (Bluetooth LE, USB-C)
- Semtech LR2021 transceiver (sub-GHz LoRa, FSK and other modulations)
- Dual band (L1 + L5) GNSS, NMEA at 115200 baud
- SPA06 barometer and temperature sensor
- DRV2605L haptic driver with an LRA motor
- Passive buzzer, RGB LED and one button
- 1100 mAh battery with a charger

See the [Seeed wiki](https://wiki.seeedstudio.com/meshtracker_x1_intro/) for details.

## Flashing

The X1 ships with the Adafruit nRF52 UF2 bootloader and SoftDevice S140 v7, so the application starts at 0x27000.
It has no reset button. A 1200 baud touch on its USB serial port (ESPHome `dfu`) restarts it into the bootloader,
which shows a USB drive named `X1`. Copy the `zephyr.uf2` file from the build folder to that drive.

## Required ESPHome version

The LR2021 and DRV2605 components are still in pull requests
([esphome#24062](https://github.com/esphome/esphome/pull/24062) and
[esphome#24078](https://github.com/esphome/esphome/pull/24078)), so `config.yaml` loads them with
`external_components`. Those components and the buzzer support in `zephyr_pwm` need ESPHome 2027.1 or the dev
version.

## GPIO pinout

| Pin   | Function                                                   |
| ----- | ---------------------------------------------------------- |
| P0.02 | Battery voltage (ADC, divided by 2)                        |
| P0.03 | RGB LED red                                                |
| P0.05 | External power present                                     |
| P0.06 | Button (active high)                                       |
| P0.07 | LR2021 BUSY                                                |
| P0.08 | GNSS reset (active high)                                   |
| P0.11 | SPI CLK                                                    |
| P0.12 | LR2021 CS                                                  |
| P0.13 | GNSS UART TX                                               |
| P0.14 | GNSS UART RX                                               |
| P0.15 | Flash chip power                                           |
| P0.19 | Flash SPI CLK                                              |
| P0.20 | Flash CS                                                   |
| P0.21 | Flash SPI MOSI (IO0)                                       |
| P0.22 | Flash SPI MISO (IO1)                                       |
| P0.23 | Flash WP (IO2)                                             |
| P0.24 | RGB LED green                                              |
| P0.25 | Buzzer (passive, PWM)                                      |
| P0.28 | RGB LED blue                                               |
| P0.30 | GNSS awake (high)                                          |
| P1.00 | Flash HOLD (IO3)                                           |
| P1.01 | LR2021 IRQ (DIO8)                                          |
| P1.03 | Charging (active low)                                      |
| P1.04 | Charged (active low)                                       |
| P1.05 | DRV2605 enable                                             |
| P1.06 | Battery ADC enable                                         |
| P1.07 | Power for the sensors, the buzzer and the I2C pull-ups     |
| P1.08 | SPI MISO                                                   |
| P1.09 | SPI MOSI                                                   |
| P1.10 | LR2021 reset                                               |
| P1.11 | GNSS power                                                 |
| P1.13 | GNSS RTC backup power                                      |
| P1.14 | I2C SCL (DRV2605 at 0x5A, SPA06 at 0x77)                   |
| P1.15 | I2C SDA                                                    |

## Basic configuration

The LR2021 settings are an example: set the frequency and modulation for your region and use.

```yaml file=config.yaml
```

## Power button

A click plays a haptic effect. Holding the button for 6 seconds powers the X1 off once the button is released, and
a press wakes it again.

```yaml file=power-button.yaml
```

## Battery level

The battery level is estimated from the battery voltage by a `calibrate_linear` filter.

```yaml file=battery-level.yaml
```

## GNSS over BLE

The GNSS NMEA sentences are streamed over BLE (Nordic UART Service), so a phone app can read them away from USB.
The fix, pressure and battery voltage are logged every 5 seconds. The LED flashes every 3 seconds: once with a fix
and twice without, green with a good battery and red with a low one, then blue while BLE is connected.

```yaml file=gnss-ble.yaml
```

## Log file in the flash chip

The X1 has an 8 MB GigaDevice flash chip on its own SPI bus, powered from P0.15. This example writes the log to
`/x1.log` in a LittleFS filesystem on the chip. When the file reaches 256 KB, it is renamed to `/x1.log.1` and a new
file is started. The chip is formatted at the first boot. Each line starts with the GNSS time once there is a fix,
and with the seconds since boot before that.

The second SPI bus, the flash chip driver and LittleFS on nRF52 are still in pull requests, which the example loads
with `external_components`.

```yaml file=flash-log.yaml
```
