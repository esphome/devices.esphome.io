---
title: EKF Connect PRO Wi-Fi (RCE-2-WF) Smart Extension Plug
date-published: 2026-12-25
type: plug
standard: eu
board: bk72xx
made-for-esphome: false
difficulty: 4
---

## Notes

[EKF RCE-2-WF product page](https://ekf.market/catalog/products/rce-2-wf/)

![EKF Connect PRO Wi-Fi (RCE-2-WF)](0.jpg "EKF Connect PRO Wi-Fi (RCE-2-WF) Smart Extension Plug")

Equipped with [cbu](https://developer.tuya.com/en/docs/iot/cbu-module-datasheet?id=Ka07pykl5dk4u)
Tuya module which is well known and is actually based on Beken BK7231N.

The power monitoring chip is
[BL0942](https://developer.tuya.com/en/docs/iot-device-dev/Electricity-statistics?id=Kaunfo4am6icc)
which is known from other Tuya designs and does not require further introduction.

## Product internals

![RCE-2-WF smart plug internals 1: Communication module](1.jpg "RCE-2-WF smart plug internals 1: Communication module")
![RCE-2-WF smart plug internals 2: Power meter IC](2.jpg "RCE-2-WF smart plug internals 2: Power meter IC")

## GPIO Pinout

| Pin | Function          |
| --- | ----------------- |
| P11 | BL0942 tx         |
| P10 | BL0942 rx         |
| P07 | Relay 1 (Power)   |
| P22 | Relay 2 (Power)   |
| P20 | Relay 3 (Power)   |
| P08 | Relay 4 (Power)   |
| P26 | Relay 5 (USB)     |
| P24 | Button (Inverted) |
| P06 | LED (Inverted)    |

## Basic ESPHome config

Note this is only the device-specific part shown here - make sure to extend with your ESPHome-specific settings (such as
wifi, passwords, OTA, etc...)

```yaml file=config.yaml
```

To enable relay toggle with single/double/triple/4x/5x click, see `full.yaml`:

```yaml file=full.yaml
```
