---
title: Sonoff RF Bridge Legacy
date-published: 2019-10-11
type: misc
standard: global
board: esp8266
difficulty: 3
---

## GPIO Pinout

| Pin    | Function                        |
| ------ | ------------------------------- |
| GPIO13 | Blue LED (HIGH = off, LOW = on) |
| GPIO0  | Button 1                        |
| 4      | Remote Receiver                 |
| 5      | Remote Transmitter              |

## Basic Configuration

```yaml file=config.yaml
```

## Dual State Sensor Example

The following example extends the basic configuration
with a dual-state binary sensor, using separate RF codes
for the open and closed states.

```yaml file=example.yaml
```
