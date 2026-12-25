---
title: H2 Battery Room Gas Sensor
date-published: 2026-12-13
type: sensor
standard: global
board: esp32
difficulty: 4
project-url: https://github.com/nliaudat/h2_gas_sensor
---

A do-it-yourself hydrogen monitor for battery rooms, built for nickel-iron (Edison) batteries, which release
hydrogen near the end of each charge. An ESP32 devkit on an open carrier board reads an MQ-8 gas sensor and,
optionally, a MiCS-5524 trace sensor and a DHT22. A piezo buzzer and two SK6812 LEDs give a local pre-alarm.

> **This is not a certified gas detector.** Metal-oxide sensors react to other reducing gases, vary about ±30 %
> between units and only estimate ppm values. The board has no Ex/ATEX rating. Keep a certified detector for
> anything safety-relevant.

![H2 sensor carrier board layout](board.png "H2 sensor carrier board, 84.1 x 59.3 mm")

## Hardware

| Part | Notes |
| --- | --- |
| Carrier board | 84.1 x 59.3 mm, 2 layers, Gerber files in the project repository |
| ESP32 devkit | 38-pin, plugged into two 20-pin sockets |
| MQ-8 module | Main sensor, 5 V heater, about 150 mA |
| MiCS-5524 module | Optional, 100 to 1000 ppm trace range |
| DHT22 | Optional, temperature and humidity compensation of the MQ-8 |
| Passive piezo | 4 kHz, driven by an SS8050 transistor |
| SK6812 LEDs | Two, chained, soldered on the board |
| Power | 5 to 18 V DC through an XL1509 step-down module |

The board has no reverse-polarity protection, fuse or TVS diode, so feed it from a fused supply.

## GPIO Pinout

| Pin | Function |
| --- | --- |
| GPIO36 | MiCS-5524 analog output, through a 10k/20k divider |
| GPIO39 | MQ-8 analog output, through a 10k/20k divider |
| GPIO34 | Spare analog input |
| GPIO35 | Spare analog input |
| GPIO32 | DHT22 data |
| GPIO33 | Passive piezo buzzer (transistor driver) |
| GPIO19 | SK6812 LED data |
| GPIO21 | Spare I2C SDA |
| GPIO22 | Spare I2C SCL |

The MiCS-5524 `EN` pin is broken out on its header but not connected to the ESP32.

## Before you rely on the readings

- **ADC range.** The 10k/20k divider maps 5 V to 3.33 V, above what the ESP32 ADC can measure. The top of the MQ-8
  range is compressed and may never reach the alarm threshold. Check this on your own board. A 10k/10k divider
  (set `r2: 10.0` and `adc_input_max: 2.5` on the MQ-8, and `alarm_saturation_v: "2.25"` in the pre-alarm file) or
  an external ADS1115 avoids it, see the
  [MQ-8 guide](https://github.com/nliaudat/h2_gas_sensor/blob/main/docs/mq8_sensor_guide.md).
- **LED level.** The SK6812 data line is driven at 3.3 V without a level shifter.
- **Burn-in and calibration.** Run new sensors for 24 to 48 hours, then calibrate in clean air.

## Basic Configuration

Requires ESPHome 2026.12.0 or newer. The `mq_gas_sensors` component is not yet part of ESPHome and is loaded from
[its pull request](https://github.com/esphome/esphome/pull/20896).

```yaml file=config.yaml
```

## Local Pre-alarm

The pre-alarm works without Wi-Fi or Home Assistant. Add this file as a package on top of the basic configuration.

| MQ-8 reading | LEDs | Buzzer |
| --- | --- | --- |
| No valid value | Blue, steady | Silent |
| Below 4000 ppm | Green, heartbeat | Silent |
| 4000 to 9999 ppm, or MQ-8 pin at 3.0 V or more | Amber, slow | One beep every 5 seconds |
| 10000 ppm and above | Red, fast | Silent |

The voltage condition is a backstop for the ADC range limit described above. Depending on the sensor it can fire far
below 4000 ppm, down to a few hundred ppm.

At 10000 ppm the sensor is at its ceiling and the real concentration is unknown. The buzzer stops by design and the
red LEDs stay on.

```yaml file=local-alarm.yaml
```

## Links

- [Project repository](https://github.com/nliaudat/h2_gas_sensor)
- [Hardware and pin mapping](https://github.com/nliaudat/h2_gas_sensor/blob/main/docs/hardware.md)
- [Hydrogen thresholds](https://github.com/nliaudat/h2_gas_sensor/blob/main/docs/h2_thresholds.md)
