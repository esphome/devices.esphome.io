---
title: Petkit Fresh Element Solo Pet Feeder
date-published: 2024-08-04
type: misc
standard: global
board: esp32
difficulty: 4
project-url: https://github.com/n6ham/esphome-configs/blob/master/petkit-fresh-element-solo.yaml
---

![Product Image](./Petkit-Fresh-Element-Solo-Pet-Feeder-Product.jpg)

## Product description

This is an automatic pet feeder for cat/dog sized pets with a proprietary cloud based app. The mainboard has an
ESP32-WROOM-32D chip on it and thus can be flashed with an ESPHome firmware to be controlled locally.

The feeder comes with a US power adapter and a barrel connector if ordered from
[Amazon US](https://www.amazon.com/dp/B0CFV4B369), but can be powered by any 5V power adapter with a barrel connector.

Official product [page](https://petkit.com/products/fresh-element-solo).

## Dissasembly

The feeder base has to be taken apart to access the mainboard. This requires removal of four screws at the bottom side,
hidden under the rubber feet. The rubber feet have to be partially peeled off to access the screws. Once the screws are
removed, gently remove the base. Quite a lot of force may be required, as the red glue (pictured in the section below)
used to secure the connectors in place may be adhered to the base. A heat gun on low or a hair dryer might help to
loosen up the adhesive.

## Flashing

There are two (known) revisions of the mainboard:

### Revision A

See the the wiring diagram for flashing below (borrowed from the Reddit
[comment](https://www.reddit.com/r/Esphome/comments/v19c7p/comment/jvl91mi/)). Press and hold the right button (the wifi
button) while plugging the adapter in, and release after a second or two to enter boot mode.

![Revision A Wiring Diagram](./Petkit-Fresh-Element-Solo-Pet-Feeder-Flashing-A.png)

### Revision B

This board revision is covered in silicone on the front, but there are testing pads on the bottom that can be soldered
to for flashing.

![Revision B Wiring Diagram](./Petkit-Fresh-Element-Solo-Pet-Feeder-Flashing-B.png)

As with Revision A, hold the wifi button while plugging in the serial adapter and release after a couple seconds to
enter boot mode.

Revision B appears to otherwise have the same pinout as Revision A.

### Notes from flashing two Revision B units

- Units with **4 MB and 8 MB** flash exist. Check with `esptool flash-id` and back up the **whole** flash
  (`read-flash 0x0 0x800000 backup.bin` for 8 MB) before writing anything.
- With only RX, TX, GND and 3V3 connected, the adapter cannot reset the ESP32, and the chip may leave the bootloader
  between two esptool commands. Use `--before no-reset` and enter boot mode again (hold the wifi button while
  powering up) before each command.
- The 3.3 V output of an FT232RL adapter was enough to power the board for flashing, with the feeder's own power
  supply disconnected.

A step-by-step guide with photos of this revision is available in the
[esphome-petkit-solo](https://github.com/Oinq/esphome-petkit-solo/blob/main/docs/flashing-guide.md) repository.

### Internal pinout

| Pin           | Function                                                       |
| ------------- | -------------------------------------------------------------- |
| GPIO0         | Wi-Fi button (held at power-up: bootloader)                    |
| GPIO2 / 13    | Hopper IR emitter / receiver, no signal on tested boards       |
| GPIO4 / 15    | I2C clock / data for the PCF8563 clock chip (0x51)             |
| GPIO5         | Status LED                                                     |
| GPIO12        | Power source, high = batteries; high at reset: no boot         |
| GPIO14        | Outlet optical sensor, high when something covers the outlet   |
| GPIO16        | RTTTL Buzzer                                                   |
| GPIO17        | Motor driver input, reverse                                    |
| GPIO18        | Motor driver input, forward                                    |
| GPIO19        | Motor driver enable (nSleep)                                   |
| GPIO21        | High when running on batteries                                 |
| GPIO23        | Motor driver fault line, not used                              |
| GPIO27        | Rotation sensor, low when the outlet is closed (once per turn) |
| GPIO32        | Motor current shunt                                            |
| GPIO33        | Power for the sensors                                          |
| GPIO34        | Feed button                                                    |
| GPIO36        | Battery voltage, 147/47 divider                                |
| GPIO39        | Supply voltage, 147/47 divider                                 |

With both motor driver inputs high, the motor brakes. The clock, battery, voltage and current pins, GPIO2, GPIO12,
GPIO13 and GPIO23 were documented by [Triskae](https://github.com/Triskae/esphome-petkit-element-solo) and lanrat. The
supply voltage, motor current and "on battery" readings were checked on two Revision B units.

### The clock chip is also a hardware watchdog

The stock firmware arms a 60-minute countdown in the PCF8563 and starts it again every minute. When it ends, the board
loses power and restarts (found by lanrat, on a board marked `D4-2_MAIN__V1.3_PCBA` that restarted every hour under
ESPHome). This was confirmed on a Revision B board: armed for 3 minutes, the feeder restarted when the countdown ended.
`config.yaml` switches it off at start; the scheduled meals configuration below uses it to restart the feeder if the
firmware hangs.

### Restarts when the motor starts

If the feeder restarts now and then when a feed starts, try another 5V power adapter first. On one unit the board lost
power at motor start while the supply voltage looked normal. The fault stayed with the adapter when two feeders were
swapped, and stopped with another adapter.

## Config

### Basic hardware config

A minimal configuration with the board's hardware: status LED, buzzer, feed button, sensors and the motor. The feed
button and the `Feed one portion` switch dispense one portion; the motor stops on the rotation sensor, or after 10
seconds if no pulse arrives.

```yaml file=config.yaml
```

### Offline scheduling config

The config below is intended to make the feeder tolerant to the Home Assistant failures, by supporting HA-offline
schduling capabaility (but it still requires WiFi and Internet connection to synchronize time with SNTP servers, or the
schdule won't work).

It exposes multiple entites that can be used to configure the feeding schedule for every hour of the day.\
User can set a number of scoops to be dispensed at particular hour of a day (if set to 0 - no food will be dispensed).

Food can be also dispensed manually either via hardware button on the right side of the feeder, or via the switch
entity.\
The portion size of the manual dispense is configured separately using a slider.

Low food level threshold value allows the feeder to dispatch an `esphome.feeder_food_low` event with the message
containing the firendly feeder name (handy if multiple feeders are in use), when a food sensor counts per scoop gets
below the threshold.\
Feeder will also play a siren sound hourly between 7am and 10pm (7 and 22) inclusively, unless sounds are muted via
dedicated switch.\
An automation can be configured to listen to the event and notify users about low food level (example is at the end).

```yaml file=scheduled-feeding.yaml
```

### Scheduled meals with motor protection

This configuration stores eight meals on the feeder, each with its own time, portions and on/off switch. They keep
running when Home Assistant or the network is down. It is version 0.6.3 of
[esphome-petkit-solo](https://github.com/Oinq/esphome-petkit-solo), which also has a factory image, a web page for use
without Home Assistant, a Bluetooth proxy package, tests for the motor, schedule and power saving logic, and Home
Assistant alert examples.

- The motor stops on the rotation sensor, after 10 seconds without a pulse, or after 90 seconds in total.
- If the motor current stays too high, the motor stops, turns back once and tries again: twice by default, up to five
  times. Turns repeated because of a jam do not count as portions. With automatic un-jam switched off, the feed ends
  at once.
- Every jam sends the event `esphome.feeder_jam`, also when it cleared by itself: check the amount in the bowl.
- Daylight saving: a meal at a time that is skipped that night (2:30) is served an hour later on the clock (3:30). A time
  that comes twice is served once.
- `Last feed result` is `ok`, `no_food_detected`, `outlet_blocked`, `motor_timeout`, `cancelled`, `interrupted` (the
  feeder restarted during the feed), `refused_power`, `skipped` or `paused`. `Last fault` gives the cause.
- `Food possibly empty` turns on when a portion showed no food, also when the others did.
- `Skip next meal` skips one meal; `Pause meals` stops them all until it is switched off.
- If the outlet is covered at meal time, the meal waits up to an hour (`waiting_outlet`). `Bowl not emptied` turns on
  after an hour.
- `Last feed time`, `Next meal`, portions today, and food per day and month in grams, estimated from `Grams per portion`.
- Reminders to replace the desiccant and to clean the feeder.
- Warnings when something covers the outlet, on low battery and on a power fault (supply out of range).
- Supply and battery voltage, peak motor current, lowest supply voltage of the last feed and last restart reason.
- Home Assistant events `esphome.feeder_food_dispensed`, `esphome.feeder_food_low`, `esphome.feeder_fault` and
  `esphome.feeder_jam`, each with a ready-made message.
- `Restart if the firmware hangs`: the clock chip restarts the feeder after 10 minutes without a sign of life.
- `Battery saving`: after a minute without mains power the feeder sleeps between meals, wakes a minute before each one
  and connects to Home Assistant once an hour and at every meal. Everything comes back when the power returns.
  `Power mode` and `Next wake` show what it is doing.
- `Feed now`, `Cancel feed`, and the Home Assistant action `esphome.<name>_feed` with `portions` (at most 6 per request).
- A short press of the button feeds the manual portions, or cancels a running feed. Holding it feeds while it is held.
- Optional and off by default: feeding beep, button beep, muting all sounds, food low alarm, an LED that also shows the
  Home Assistant connection, child lock, and blocking feeds on a power fault.

Tested on two Revision B units: single and scheduled feeds with food, skipping, pausing, cancelling, a restart during a
feed and a covered outlet. Normal peak motor current was 109 to 223 mV; the jam threshold is 799 mV. Battery saving was
tested on one unit with a simulated power cut: it slept, woke and served a meal on time. **Not tested yet:** real
batteries and how long they last, a real jam and a real clock change (simulated only), a real firmware hang, a meal
waiting for the outlet, the button gestures, the clock chip without network and the beeps.

Meals are off on a new device: set the times and portions in Home Assistant, then switch them on. The time zone comes
from Home Assistant and is saved on the feeder. Set `timezone` if you do not use Home Assistant.

```yaml file=scheduled-meals.yaml
```

## Automation example

The offline scheduling example fires Home Assistant events (`esphome.feeder_food_low` and
`esphome.feeder_food_dispensed`, see [scheduled-feeding.yaml](scheduled-feeding.yaml)). This excerpt of a Home
Assistant automation turns the low-food event into a notification; build the rest of the automation to suit your setup.

```yaml inline
trigger:
  - platform: event
    event_type: esphome.feeder_food_low
action:
  - service: notify.notify
    data:
      message: "{{ trigger.event.data.message }}"
```

_Note: currently, `esphome.feeder_food_dispensed event` is ignored to not spam the users with multiple notifications
about food being dispensed multiple times a day. Only `esphome.feeder_food_low` is meant to result in a notification
in Home Assistant and on the mobile app._
