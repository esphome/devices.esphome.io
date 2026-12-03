---
title: Athom RF433 IR Remote Controller Pro
date-published: 2026-12-02
type: misc
standard: global
board: esp32
project-url: https://github.com/athom-tech/esp32-configs/blob/main/athom-rf-ir-remote-pro.yaml
difficulty: 1
made-for-esphome: true
---

The Athom RF433 IR Remote Controller Pro is an ESP32-based bridge that ships with ESPHome. It sends and receives
433 MHz RF and 38 kHz infrared signals and connects to Home Assistant locally over 2.4 GHz Wi-Fi. It also acts as a
Bluetooth proxy for nearby BLE devices.

![Top and USB-C side views of the controller](athom-rf433-ir-remote-controller.jpg "Athom RF433 IR Remote Controller")

The controller is powered by 5 V over USB-C and can be flashed through the same port with the
[Athom firmware installer](https://athom-tech.github.io/esp32-configs/). RF compatibility depends on the target device's
protocol. Rolling-code or encrypted remotes may be unsupported. See the
[Athom product page](https://www.athom.tech/blank-1/esphome-rf433-ir-remote-controller) and the
[ESPHome IR/RF Proxy documentation](https://esphome.io/components/ir_rf_proxy/).

## GPIO pinout

| Pin    | Function                    |
| ------ | --------------------------- |
| GPIO19 | 433 MHz RF receiver         |
| GPIO18 | 433 MHz RF transmitter      |
| GPIO33 | Infrared receiver           |
| GPIO25 | Infrared transmitter        |
| GPIO0  | Button                      |
| GPIO27 | Status LED                  |
| GPIO5  | External sensor I²C SDA     |
| GPIO4  | External sensor I²C SCL     |

## Configuration

Building the Pro configuration requires ESPHome 2026.11.0 or later.

```yaml url=https://github.com/athom-tech/esp32-configs/blob/main/athom-rf-ir-remote-pro.yaml
```

## Optional external sensors

The Pro supports two optional external I²C sensor modules, expected in early 2027. Placing the sensor away from the
controller enclosure helps reduce the effect of the controller's self-heating on ambient temperature and relative
humidity readings.

| Sensor | Measurements                            | Firmware configuration |
| ------ | --------------------------------------- | ---------------------- |
| SHT40  | Temperature and relative humidity       | [SHT40 YAML][sht40]    |
| SCD40  | CO₂, temperature, and relative humidity | [SCD40 YAML][scd40]    |

After connecting the sensor, set **Firmware Variant** in Home Assistant to **With sht40 sensor** or
**With scd40 sensor**, then press **Install Selected Firmware**. The controller installs the matching firmware over
the air and reboots. See the [Athom firmware switching guide][firmware-switching] for details.

[firmware-switching]: https://github.com/athom-tech/esp32-configs#rf433-ir-remote-pro-sensor-firmware-variants
[sht40]: https://github.com/athom-tech/esp32-configs/blob/main/athom-rf-ir-remote-pro-sht40.yaml
[scd40]: https://github.com/athom-tech/esp32-configs/blob/main/athom-rf-ir-remote-pro-scd40.yaml
