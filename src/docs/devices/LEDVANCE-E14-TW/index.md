---
title: LEDVANCE E14 TW Light 470lm
date-published: 2026-12-16
type: light
standard: eu
board: bk72xx
---

LEDVANCE SMART+ WiFi Candle Tunable White (E14, 4.9 W, 470 lm, 2700-6500 K).
Tuya-based bulb with a Beken BK7231T, board `generic-bk7231t-qfn32-tuya`.

- Product page: [SMART WIFI B40 4,9W 230V TW FR E14](https://www.ledvance.com/en/gtin/4058075778573)
- GTIN/EAN: 4058075778573

tuya-cloudcutter lists the device file `ledvance-smartplus-e14-ct-bulb-v1.0.8`
with the profile `oem-bk7231s-ty-ffc-db-ldv-1.0.8-sdk-2.0.0-30.06`.

## Flashing

The bulb can be flashed with the ESPHome Kickstart firmware via
[tuya-cloudcutter](https://github.com/tuya-cloudcutter/tuya-cloudcutter) using
the device file and profile above; see the
[tuya-cloudcutter wiki](https://github.com/tuya-cloudcutter/tuya-cloudcutter/wiki)
for the flashing instructions. The final ESPHome firmware built from this
configuration (LibreTiny, `generic-bk7231t-qfn32-tuya`) is then uploaded over
the ESPHome OTA connection (port 8892).

The example configuration below is hardware-only, as the catalog requires.
Add your own `wifi:` credentials, an `api:` section and an `ota:` block
(`platform: esphome`) before building; flashed unchanged, the bulb only boots
into the empty fallback access point and cannot join the network or receive
OTA updates.

## Product Images

![LEDVANCE E14 TW](ledvance-e14-tw.webp "LEDVANCE E14 TW")

## GPIO Pinout

| Function            | GPIO-Pin |
| ------------------- | -------- |
| PWM cold white      | P24      |
| PWM warm white      | P26      |

The stock Tuya firmware configuration of this model uses the same pins
(`c_pin` 24, `w_pin` 26). Both outputs run at 1 kHz.

## Basic Configuration

```yaml file=config.yaml
```
