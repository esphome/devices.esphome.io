---
title: Tuya Generic CB3S IR Blaster (irbox, IR on P7)
date-published: 2026-12-12
type: misc
standard: global
board: bk72xx
difficulty: 2
---

## General Notes

A round, black, USB-powered Tuya Wi-Fi IR blaster, sold as "AI Universal remote" or "Smart IR", with a CB3S module
(BK7231N). Two units were flashed and tested. It looks like the
[Tuya Generic WiFi IR Remote Control](/devices/Tuya-Generic-WiFi-IR-Remote-Control) and the
[Tuya Generic IRC03 IR Blaster](/devices/Tuya-Generic-IRC03-IR-Blaster), but the pins differ: its factory configuration
says `infre=26` (IR send) and `infrr=24` (IR receive), yet P26 gives no infrared at all on either unit. The IR LEDs are on
**P7**, active high. If yours does not send on P7, check the other pages' pins.

## GPIO Pinout

| Pin | Function                                                |
| --- | ------------------------------------------------------- |
| P7  | IR Transmitter (tested)                                 |
| P24 | IR Receiver, according to the factory configuration (not tested) |

## Flashing

Factory firmware 2.0.0 can be flashed over Wi-Fi with [tuya-cloudcutter](https://github.com/tuya-cloudcutter/tuya-cloudcutter)
and the ESPHome Kickstart image for the BK7231N: choose *By firmware version and name*, then *2.0.0 - BK7231N* and the
profile `oem_bk7231n_irbox_mol_ty`. Put the blaster in pairing mode by holding its small recessed reset button until the
LED blinks fast. Writing the image can sit at a low percentage for many minutes; let it finish. Kickstart then opens the
access point `kickstart-bk7231n-tuya` for setting up Wi-Fi, and the device can be adopted in the ESPHome Device Builder.

A step-by-step guide with the problems met on the two units is in
[A Tuya IR blaster as emitter](https://github.com/mortenmathiasen/irlingo/blob/master/doc/tuya-ir-blaster.md).

## Configuration

The transmitter, and an infrared emitter entity, so Home Assistant's infrared integrations can send through it:

```yaml file=config.yaml
```

## Remotes on the blaster

With the [irlingo](https://github.com/mortenmathiasen/irlingo) external component, the blaster sends any of irlingo's
3000+ remotes itself, e.g. a TV key as a button and an air conditioner as a climate entity:

```yaml file=irlingo.yaml
```
