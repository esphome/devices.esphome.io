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

This device is powered by a [TYWE1S](https://developer.tuya.com/docs/iot/wifie1smodule?id=K9605thnvg3e7) board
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
  (`0x08`). So ESPHome logs `Initialization failed. Current init_state: 4`, and after boot the contact is unknown
  until the gate next moves. The original Tuya firmware asks the same way and gets no answer either. See
  [esphome/issues#6503](https://github.com/esphome/issues/issues/6503).
- A `tuya` switch on datapoint 1 doesn't fit. Until its initialization finishes, which on this MCU takes the first
  contact report, the `tuya` component retries a write the MCU doesn't answer up to 5 times, and every retry is
  another press. The configuration below sends the press once with a
  [UART button](https://esphome.io/components/button/uart/).

## Basic Configuration

```yaml file=config.yaml
```

## Garage door cover

The cover presses only when the contact doesn't already show the gate where it was asked to go. It knows open and
closed, not the position in between, so to stop a moving gate, use the Press button.

```yaml file=garage-door.yaml
```

## Keeping the contact across a reboot

After an update or a restart of the ESP, the MCU still has the gate's state but won't report it until the gate
moves. This keeps the last report in RTC memory, which survives a reboot but not a power cut, and drops it if the ESP
was off for more than 2 minutes.

```yaml file=remember-contact.yaml
```
