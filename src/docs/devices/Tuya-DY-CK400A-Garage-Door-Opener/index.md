---
title: Tuya DY-CK400A Garage Door Opener
date-published: 2024-12-01
type: misc
standard: global
board: esp8266
difficulty: 3
---

## Product Images

![device](./device.jpg "Device")

![board](./board.jpg "Board")

## Programming

Tuya Convert was not able to work for this device (with firmware v3.1.4). If your device has an older firmware, it may
be worth a try.

This device is powered by a [TYWE1S](https://developer.tuya.com/en/docs/iot/wifie1smodule?id=K9605thnvg3e7) board
(ESP8266EX with 2MB flash), you can boot it in flash mode by grounding IO0. Then you can use U0TX and U0RX. You can
either power the device using the built-in USB, or power it through the 3.3V pin.

![/programming-pins.png](./programming-pins.png "Programming pins")

## GPIO Pinout

| Pin    | Function    |
|--------|-------------|
| GPIO13 | Tuya MCU RX |
| GPIO15 | Tuya MCU TX |

## Tuya MCU

The relay and the contact belong to a [Tuya MCU](https://esphome.io/components/tuya/) (product `qig0zontbimfi8pn`,
version 1.0.0), which has three datapoints:

| Datapoint | Type | Function                                                         |
|-----------|------|------------------------------------------------------------------|
| 1         | bool | The gate's button: every write is one press, whatever the value |
| 7         | int  | A countdown that presses the button when it runs out             |
| 101       | bool | The contact, on while the gate is open                           |

- The MCU reports datapoints 1 and 101 only when the contact changes, and never answers the datapoint query
  (`0x08`), so after boot the contact is unknown until the gate next moves. The original Tuya firmware asks the
  same way and gets no answer either. See [esphome/issues#6503](https://github.com/esphome/issues/issues/6503).
  `datapoint_query: false` skips the query, so the initialization finishes without it.
- A `tuya` switch on datapoint 1 doesn't fit: the `tuya` component skips a write equal to the MCU's last report,
  which here changes only with the contact. The Press button forces one write.
- In ESPHome 2026.11 the `tuya` component has no `datapoint_query`, and until the MCU's first report after boot it
  sends a write up to 5 times, each one another press. So the configuration takes `tuya` from
  [esphome/esphome#23704](https://github.com/esphome/esphome/pull/23704), which sends a write once, until it ships.

## Basic Configuration

```yaml file=config.yaml
```

## Garage door cover

The cover presses only when the contact shows the gate on the other side. It knows open and closed, not the position
in between, so to stop a moving gate, use the Press button. The contact shows open until the gate is shut, so a
second Close while it closes presses again and stops it. Until the first contact report after boot, the cover shows
open and Open and Close do nothing: use Press.

```yaml file=garage-door.yaml
```

## Keeping the contact across a reboot

After an update or a restart of the ESP, the MCU still has the gate's state but won't report it until the gate
moves. This keeps the last report in RTC memory, which survives a reboot but not a power cut, and drops it if the ESP
was off for more than 2 minutes. If the gate moves while the ESP is restarting, the MCU's report is lost and the
contact shows the old state until the gate moves again. The check needs the time, from SNTP or Home Assistant.

```yaml file=remember-contact.yaml
```
