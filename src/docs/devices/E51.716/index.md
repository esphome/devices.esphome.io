---
title: Generic E51.716 WiFi Electrical Heating Thermostat (Tuya MCU)
date-published: 2026-12-08
type: misc
standard: eu
board: bk72xx
difficulty: 3
---
Widely available from [AliExpress](https://aliexpress.com/wholesale?SearchText=e51.716+wifi)
![E51.716 Thermostat Image 0](E51.716.0.png "E51.716 Thermostat Image 0")
![E51.716 Thermostat Image 3](E51.716.3.jpg "E51.716 Thermostat Image 3")
![E51.716 Thermostat Image 4](E51.716.4.jpg "E51.716 Thermostat Image 4")

## Internals

Screw terminals and markings:
![E51.716 Thermostat Image 1](E51.716.1.jpg "E51.716 Thermostat Image 1")

Power supply and power relay:
![E51.716 Thermostat Image 2](E51.716.2.jpg "E51.716 Thermostat Image 2")

Communication module is [Tuya CB3S](https://developer.tuya.com/en/docs/iot/cb3s?id=Kai94mec0s076) (BK7231N)
![E51.716 Thermostat Image 5](E51.716.5.jpg "E51.716 Thermostat Image 5")

Thermostat and display controlling MCU and RTC
![E51.716 Thermostat Image 6](E51.716.6.jpg "E51.716 Thermostat Image 6")

SmartLife app shows Core 2.1.17, MCU 1.0.0 (no cloudcutter exploitable),
ESPHome tuya component shows `Product: '{"p":"oehtjtne0bfdfw2v","v":"1.0.0","m":0}`

## Installation

Soldering or probe pins are needed for flashing.

![Inside view](mounted-cb3s.png "Open unit with mounted cb3s")

GND, RX, TX, 3V3 are standard for Tuya CB3S

![CB3S Pinout from
https://images.tuyacn.com/goat/20210416/d633deee15274515a38a8fe7974409b8.jpg](d633deee15274515a38a8fe7974409b8.jpg "CB3S Pinout")

Do not attempt to flash the device while it is connected to mains power! Power it from USB-UART
adapter or external DC source with USB-UART GND and board GND both connected to the power source GND.

When it says `Getting bus... (now, please do reboot by CEN or by power off/on)` disconnect and reconnect
the GND line, and it should proceed.

## Tuya Datapoints

```console
[19:17:52.090][C][tuya:062]: Tuya:
[19:17:52.095][C][tuya:079]:   Datapoint 1: switch (value: ON)
[19:17:52.095][C][tuya:085]:   Datapoint 2: enum (value: 0)
[19:17:52.095][C][tuya:085]:   Datapoint 3: enum (value: 1)
[19:17:52.095][C][tuya:079]:   Datapoint 10: switch (value: OFF)
[19:17:52.095][C][tuya:081]:   Datapoint 16: int value (value: 150)
[19:17:52.095][C][tuya:081]:   Datapoint 19: int value (value: 500)
[19:17:52.095][C][tuya:081]:   Datapoint 24: int value (value: 235)
[19:17:52.095][C][tuya:081]:   Datapoint 27: int value (value: 0)
[19:17:52.095][C][tuya:085]:   Datapoint 31: enum (value: 0)
[19:17:52.095][C][tuya:079]:   Datapoint 39: switch (value: OFF)
[19:17:52.095][C][tuya:079]:   Datapoint 40: switch (value: OFF)
[19:17:52.095][C][tuya:087]:   Datapoint 45: bitmask (value: 0)
[19:17:52.095][C][tuya:076]:   Datapoint 70: raw (value: 06:00:00:C8:08:00:00:96:0B:1E:00:96:0C:1E:00:96)
[19:17:52.095][C][tuya:081]:   Datapoint 75: int value (value: 10)
[19:17:52.095][C][tuya:085]:   Datapoint 101: enum (value: 0)
[19:17:52.095][C][tuya:081]:   Datapoint 103: int value (value: 350)
[19:17:52.107][C][tuya:097]:   Product: '{"p":"oehtjtne0bfdfw2v","v":"1.0.0","m":0}
```

| Datapoints | Function                                  |
| ---------- | ----------------------------------------- |
| 1          | Turns on or off Thermostat (switch)       |
| 2          | Schedule/Manual Mode (enum)               |
| 3          | Heater Status (enum)                      |
| 10         | Antifreeze Mode (switch)                  |
| 16         | Target Temperature (number)               |
| 24         | Current Temperature (number)              |
| 31         | Weekdays Type Selection (enum)            |
| 39         | Restore Default settings (switch)         |
| 40         | Child Lock (switch)                       |
| 45         | Temp. Sensor Fault Detector (bitmap)      |
| 70         | Weekly Program (raw)                      |
| 101        | External/Internal Sensor Selection (enum) |
| 19         | Max Temperature setting (number)          |
| 27         | Temperature Calibration setting (number)  |
| 75         | Temperature Hysteresis setting (number)   |
| 103        | Min Temperature setting (number)          |

## Configuration

- Per-device configuration:

Hardware config:

```yaml file=config.yaml
```

For full (incl. schedule) control, see [e51-716.yaml](e51-716.yaml) config which uses
[tuya-thermostat-schedule.yaml](tuya-thermostat-schedule.yaml) package which in turn repeatedly includes
[tuya-thermostat-schedule-slot.yaml](tuya-thermostat-schedule-slot.yaml) package for each schedule slot
in order to reuse code.

You can import this as a package to your config, for example:

```yaml file=full.yaml
```
