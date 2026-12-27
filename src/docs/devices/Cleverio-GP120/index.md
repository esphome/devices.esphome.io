---
title: Cleverio GP120 Outdoor Smart Plug
date-published: 2026-12-27
type: plug
standard: eu
board: bk72xx
difficulty: 2
project-url: https://github.com/cohm/cleverio-gp120-esphome
---

## Overview

The Cleverio GP120 is an IP44 outdoor smart plug sold by [Kjell & Company](https://www.kjell.com/52191) (item 52191).
It is a Tuya device based on the BK7231N chip, with one relay, a button and a status LED. The Tuya configuration
stored on the tested unit lists no power metering.

![Cleverio GP120](cleverio-gp120-1.jpg "Cleverio GP120")

![Label with item number 52191](cleverio-gp120-2.jpg "Label with item number 52191")

## GPIO Pinout

| Pin | Function              |
| --- | --------------------- |
| P6  | Button (inverted)     |
| P24 | Relay                 |
| P26 | Status LED (inverted) |

The pins were read from the Tuya configuration on the plug and confirmed on one unit. Other batches may use a
different chip or pinout.

## Flashing

The tested unit was flashed over Wi-Fi in 2023, without opening it:

1. Replace the Tuya firmware using [tuya-cloudcutter](https://github.com/tuya-cloudcutter/tuya-cloudcutter). Units with
   newer Tuya firmware may be patched against this.
2. Install [ESPHome-Kickstart](https://github.com/libretiny-eu/esphome-kickstart). To check the pinout of your own unit,
   read it with [upk2esphome](https://github.com/libretiny-eu/upk2esphome) before installing anything else.
3. Add your own `wifi:`, `api:` and `ota:` settings to the configuration below, compile it, and upload the `.uf2` file
   from the Kickstart web page.

Later updates can be installed over the air. Always keep `wifi:` and `ota:` in the configuration, or the plug can only
be updated by opening it.

Never open the plug or connect anything to its circuit board while it is plugged into mains power.

## Basic Configuration

```yaml file=config.yaml

```
