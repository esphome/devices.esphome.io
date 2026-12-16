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
