---
title: "Shelly Plus Plug UK"
date-published: 2026-12-01
type: plug
standard: uk
board: esp32
---

![Shelly Plus Plug UK](shelly-plus-plug-uk.webp)

## GPIO Pinout

| Pin    | Function                    |
| ------ | --------------------------- |
| GPIO4  | Button                      |
| GPIO32 | Relay                       |
| GPIO34 | Internal Temperature NTC10k |
| GPIO27 | HLW8012 SEL                 |
| GPIO33 | " CF                        |
| GPIO25 | " CF1 Pin                   |
| GPIO12 | Red LED                     |
| GPIO26 | Green LED                   |
| GPIO14 | Blue LED                    |

When integration with home assistant exists, it will appear as a switch, 3 sensors (power, total energy, temperature)
and one RGB light.
When the `max_power` is exceeded, the relay will be switched off and a persistent notification will be created in
home-assistant.
When the `max_temp` is exceeded, the relay will be switched off and a persistent notification will be created in
home-assistant.
Thanks to all contributors in [this](https://community.home-assistant.io/t/shelly-plus-plug-s-esphome/544316) topic and [bobkersten](https://github.com/bobkersten) whose Shelly Plus Plug S config this is adapted from.

Thanks to user pdw for their teardown and pinout in [this](https://community.home-assistant.io/t/shelly-plus-plug-uk-teardown-and-pin-outs/648541) topic.

Config tested by [emilcarr](https://github.com/emilcarr)

## Installation

- Install Tasmota first: <https://github.com/tasmota/mgos32-to-tasmota32>. Use Shelly Plus Plug S config for Tasmota.
- Follow steps to migrate from tasmota: <https://esphome.io/guides/migrate_sonoff_tasmota/>. Don't forget to perform partition table migration.

## Basic Configuration

```yaml file=config.yaml
```
