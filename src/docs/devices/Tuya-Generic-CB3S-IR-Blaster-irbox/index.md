---
title: Tuya Generic CB3S IR Blaster (irbox, IR send P7, receive P8)
date-published: 2026-12-12
type: misc
standard: global
board: bk72xx
difficulty: 2
---

## General Notes

A round, black, USB-powered Tuya Wi-Fi IR blaster, sold as "AI Universal remote" or "Smart IR", with a CB3S module
(BK7231N). Two units were flashed and tested. It looks like the [Tuya Generic WiFi IR Remote
Control](/devices/Tuya-Generic-WiFi-IR-Remote-Control), and its pins are those of the [Tuya Generic IRC03 IR
Blaster](/devices/Tuya-Generic-IRC03-IR-Blaster): the IR LEDs on **P7**, active high, the IR receiver on **P8**, active
low, and the blue LED on **P24**. Its factory configuration says otherwise, `infre=26` (IR send) and `infrr=24` (IR
receive): P26 gives no infrared at all on either unit, and P24 is the LED. If yours does not send on P7, check the other
pages' pins.

## GPIO Pinout

| Pin | Function                                                |
| --- | ------------------------------------------------------- |
| P7  | IR Transmitter (tested)                                 |
| P8  | IR Receiver (tested on one unit)                        |
| P24 | Blue LED, active high (tested on one unit)              |

## Flashing

Factory firmware 2.0.0 can be flashed over Wi-Fi with [tuya-cloudcutter](https://github.com/tuya-cloudcutter/tuya-cloudcutter)
and the ESPHome Kickstart image for the BK7231N: choose *By firmware version and name*, then *2.0.0 - BK7231N* and the
profile `oem_bk7231n_irbox_mol_ty`. Put the blaster in pairing mode by holding its small recessed reset button until the
LED blinks fast. Writing the image can sit at a low percentage for many minutes; let it finish. Kickstart then opens the
access point `kickstart-bk7231n-tuya` for setting up Wi-Fi, and the device can be adopted in the ESPHome Device Builder.

A step-by-step guide with the problems met on the two units is in
[A Tuya IR blaster as emitter](https://github.com/mortenmathiasen/irlingo/blob/master/doc/tuya-ir-blaster.md).

## Configuration

The transmitter and receiver, as infrared emitter and receiver entities, so Home Assistant's infrared integrations can
send and receive through it:

```yaml file=config.yaml
```

## Remotes on the blaster

With the [irlingo](https://github.com/mortenmathiasen/irlingo) external component, the blaster sends any of irlingo's
3000+ remotes itself, e.g. a TV key as a button and an air conditioner as a climate entity:

```yaml file=irlingo.yaml
```
