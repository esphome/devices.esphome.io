---
title: LEDVANCE E27 DIM Light A100 1521lm
date-published: 2026-12-16
type: light
standard: eu
board: bk72xx
---

LEDVANCE SMART+ WiFi Classic Dimmable A100 (E27, 14 W, 1521 lm, fixed
2700 K warm white). Tuya-based bulb with a Beken BK7231T, board
`generic-bk7231t-qfn32-tuya`.

- Product page: [SMART WIFI A100 14W 230V DIM FR E27](https://www.ledvance.com/en/gtin/4058075778672)
- GTIN/EAN: 4058075778672

This is the 1521 lm A100 variant. The 806 lm DIM bulb (AC33908) has its own
page and uses P9, so do not reuse its pinout here.

## Flashing

The bulb was flashed with [tuya-cloudcutter](https://github.com/tuya-cloudcutter/tuya-cloudcutter)
which replaces the stock Tuya firmware with [OpenBeken](https://github.com/openshwprojects/OpenBK7231T_App).
The final ESPHome firmware, built from this configuration with LibreTiny for
`generic-bk7231t-qfn32-tuya`, was then uploaded over OpenBeken's OTA endpoint:

```bash
curl -sS -X POST --data-binary @firmware.ota.rbl \
  -H 'Content-Type: application/octet-stream' \
  http://<device-ip>/api/ota
curl -sS "http://<device-ip>/index?restart=1"
```

The device reboots into ESPHome after the restart request. See the
[tuya-cloudcutter wiki](https://github.com/tuya-cloudcutter/tuya-cloudcutter/wiki)
for the cloudcutter procedure.

The example configuration below is hardware-only, as the catalog requires.
Add your own `wifi:` credentials, an `api:` section and an `ota:` block
(`platform: esphome`) before building; flashed unchanged, the bulb only boots
into the empty fallback access point and cannot join the network or receive
OTA updates.

## Product Images

![LEDVANCE E27 DIM A100](ledvance-e27-dim-a100.webp "LEDVANCE E27 DIM A100")

## GPIO Pinout

| Function       | GPIO-Pin |
| -------------- | -------- |
| PWM brightness | P7       |

Single PWM channel, fixed 2700 K; the other GPIOs are unused. P7 was confirmed
as the brightness channel on two units, including the previous OpenBeken
installation (`PWM;1`).

## Basic Configuration

```yaml file=config.yaml
```
