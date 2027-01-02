---
title: Petkit Fresh Element Solo Pet Feeder
date-published: 2024-08-04
type: misc
standard: global
board: esp32
difficulty: 4
project-url: https://github.com/Triskae/esphome-petkit-element-solo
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

### Back up the stock firmware

Before flashing, read the whole flash so you can go back to the stock firmware. Some boards have 4 MB of flash, others 8
MB; `ALL` reads the whole chip either way:

```bash
esptool --baud 115200 --before no-reset read-flash 0 ALL petkit-stock-backup.bin
```

### Flashing notes

- With only RX, TX, GND and 3V3 connected, the adapter cannot reset the ESP32. Use `--before no-reset`, and enter boot
  mode again before each `esptool` command.
- The 3.3 V output of an FT232RL adapter was enough to power the board while flashing. Keep the feeder's own power
  supply disconnected while the 3V3 wire is connected.
- The `flash_size: 4MB` setting below also works on boards with 8 MB.
- Boards marked `D4-2_1_MAIN_PCBA_V1.0` (Revision B) and `D4-2_MAIN__V1.3_PCBA` have been flashed.

A step-by-step guide with photos of a Revision B board is available in the
[esphome-petkit-solo](https://github.com/Oinq/esphome-petkit-solo/blob/main/docs/flashing-guide.md) repository.

### Internal pinout

These roles were confirmed against the stock firmware.

| Pin    | Function                                                                    |
| ------ | --------------------------------------------------------------------------- |
| GPIO19 | Motor driver awake (low = driver asleep)                                    |
| GPIO17 | Motor H-bridge input A                                                      |
| GPIO18 | Motor H-bridge input B                                                      |
| GPIO32 | Motor current shunt (ADC1 channel 4, 0 dB)                                  |
| GPIO27 | Grate switch: low when the grate closes the outlet, once per turn           |
| GPIO14 | Outlet IR: high when the beam is covered (falling food, full bowl)          |
| GPIO2  | Hopper IR emitter, not used on the tested boards                            |
| GPIO13 | Hopper IR receiver, not driven on the tested boards                         |
| GPIO33 | Power for the IR sensors and the grate switch                               |
| GPIO16 | Buzzer (the stock firmware uses 2 kHz)                                      |
| GPIO5  | Status LED                                                                  |
| GPIO34 | Feed button (FUNC)                                                          |
| GPIO0  | Wi-Fi / SET button (also the boot-mode button)                              |
| GPIO12 | Power source select: low = adapter, high = batteries. Must be low at boot   |
| GPIO21 | High when running on batteries, or when GPIO12 is high                      |
| GPIO39 | DC input voltage (147/47 divider)                                           |
| GPIO36 | Battery voltage (147/47 divider)                                            |
| GPIO15 | I2C SDA (PCF8563 RTC at 0x51)                                               |
| GPIO4  | I2C SCL                                                                     |
| GPIO23 | Motor driver fault line, not used by the stock firmware                     |

GPIO12 is also the flash voltage strapping pin: if it is high at reset, the ESP32 does not boot. The config below leaves
it alone, so it stays low. In that state, unplugging the adapter restarts the feeder once (measured on a V1.3 board),
then it runs on the batteries.

Motor H-bridge states (GPIO19 / GPIO17 / GPIO18):

| Command       | GPIO19 | GPIO17 | GPIO18 |
| ------------- | ------ | ------ | ------ |
| Forward       | 1      | 0      | 1      |
| Reverse       | 1      | 1      | 0      |
| Brake         | 1      | 1      | 1      |
| Driver asleep | 0      | x      | x      |

### Hourly restarts

The stock firmware uses the countdown timer of the RTC as a 60-minute watchdog: when it runs out, the board loses power
(confirmed on V1.3 and Revision B boards). The RTC is backed by a battery, so the timer can stay armed after flashing
and restart the feeder every hour. `config.yaml` turns it off at boot. Option 2 below does not use `config.yaml`: it
restarts the countdown every minute, or stops it.

### Restarts when a feed starts

If the feeder restarts now and then when a feed starts, try another 5V power adapter first. On one unit the board lost
power at motor start while the supply voltage looked normal, and another adapter fixed it.

## Choosing a firmware

Both options use the same hardware and wiring. Install one of them, not both:

- **[Option 1](#option-1-stock-like-behaviour)** follows the stock firmware closely, with a schedule of 24 hourly slots.
  It is made of `config.yaml` and `feeder.yaml`.
- **[Option 2](#option-2-scheduled-meals)** has eight meals at any time of day, and can save power on batteries. It is
  complete on its own and does not use `config.yaml`.

Both send the events `esphome.feeder_food_dispensed`, `esphome.feeder_food_low` and `esphome.feeder_fault`, so Home
Assistant automations can be shared. One difference: when option 2 gives up on a meal because the outlet stayed covered,
it does not send `esphome.feeder_fault`. To be warned about missed meals, use its own event `esphome.petkit_solo_feed`,
which is sent after every feed and every meal that was not served, with the outcome in `result` (here `outlet_blocked`).

## Hardware configuration

For option 1 only. The hardware: pins, motor outputs, sensors, ADCs and the RTC. Add your own `wifi:`, `api:` and
`ota:`.

```yaml file=config.yaml
```

## Option 1: stock-like behaviour

`feeder.yaml` goes on top of `config.yaml` and makes the feeder behave like the stock firmware. It works offline: the
schedule runs from the RTC, which is set from Home Assistant or SNTP. The motor controller is pulled as an external
component from the [project repository](https://github.com/Triskae/esphome-petkit-element-solo), which also documents
how each behaviour was matched to the stock firmware.

- **Schedule:** 24 hourly slots (`00:00 cups` … `23:00 cups`), stored on the device. Set the `timezone`
  substitution to your own time zone (the default is UTC). Scheduled feeds wait for a first time sync from Home
  Assistant or SNTP, because the RTC may still hold the stock firmware's local time.
- **Manual feeding:** `Dispense food` uses the `Manual dispense scoops` amount; `Cancel feed` stops a feed.
- **Counting:** one portion per grate turn, counted once per closure, plus one extra turn when the outlet is open at
  start.
- **Jam handling:** each run has a timeout of (turns + 1) × 10 s + 5 s. The motor current detects stalls. On a stall,
  the motor reverses 1 or 2 turns, up to 5 times, then finishes the missing portions.
  - A timeout is reported as `GRAT_ERR` (the motor turned but nothing was counted) or `BLOCK_FOOD` (food jammed).
  - A covered outlet (full bowl) is reported as `BLOCK_DOOR` (`Outlet blocked`).
- **Food level:** `Food low` comes from the feed results, as stock. It turns on when a feed sees no food at the outlet,
  or fewer scoops than requested, and turns off at the next feed that sees enough food. Refilling alone does not clear
  it. While it is on, there are 5 beeps every 30 s, within the `Food alarm from hour` / `to hour` window. `Food low
  alarm` turns this off.
- **Buttons, as stock:**
  - FUNC: a click cancels a feed; hold it for about 1.5 s to feed while held. `Child lock` disables holding.
  - SET: only beeps.
- **Power:** `On battery`, `DC input voltage`, `Battery voltage`. Feeding is refused on `Power fault` (DC outside
  4.5–7.0 V) or `Low battery` (batteries at 5.5 V or less).
- **Diagnostics:** `Motor fault`, `Last feed max motor current`, `Last feed un-jam attempts`, `Dispensed food scoops`
  (portions where food was actually seen at the outlet; when the outlet is blocked, every turn counts, as on stock,
  so the number is not confirmed and no "dispensed" event is sent).

Home Assistant events, for automations and notifications:

- `esphome.feeder_food_dispensed`, with `message`;
- `esphome.feeder_food_low`, with `message`;
- `esphome.feeder_fault`, with `fault` (`GRAT_ERR`, `BLOCK_FOOD` or `BLOCK_DOOR`) and `message`.

```yaml file=feeder.yaml
```

A ready-to-use config that pulls both files and only needs your secrets is in the [project
repository](https://github.com/Triskae/esphome-petkit-element-solo#quick-start).

## Option 2: scheduled meals

[esphome-petkit-solo](https://github.com/Oinq/esphome-petkit-solo) by [Oinq](https://github.com/Oinq) stores eight meals
on the feeder, each with its own time, portions and on/off switch. They keep running when Home Assistant or the network
is down. The repository also has a factory image, an optional web page for use without Home Assistant, an optional
Bluetooth proxy, tests for the motor, schedule and power saving logic, and Home Assistant alert examples.

Add it to your own configuration as a package, next to your `wifi:`, `api:` and `ota:`. The `battery` line is optional:

```yaml inline
packages:
  petkit_solo: github://Oinq/esphome-petkit-solo/petkit-solo.yaml@v0.6.3
  battery: github://Oinq/esphome-petkit-solo/packages/battery.yaml@v0.6.3
```

Meals are off on a new device: set the times and portions in Home Assistant, then switch them on. The time zone comes
from Home Assistant and is saved on the feeder. Set the `timezone` substitution if you do not use Home Assistant.

- **Meals:** `Skip next meal` skips one meal, `Pause meals` stops them all until it is switched off. If the outlet is
  covered at meal time, the meal waits up to an hour.
- **Daylight saving:** a meal at a time that is skipped that night (2:30) is served an hour later on the clock (3:30). A
  time that comes twice is served once.
- **Manual feeding:** `Feed now`, `Cancel feed`, and the Home Assistant action `esphome.<name>_feed` with `portions` (at
  most 6 per request). A short press of the feed button feeds, or cancels a running feed. Holding it feeds while held.
- **Motor protection:** the motor stops on the rotation sensor, after 10 seconds without a pulse, or after 90 seconds in
  total.
- **Jam handling:** if the motor current stays too high, the motor stops, turns back once and tries again: twice by
  default, up to five times. Repeated turns do not count as portions. Every jam sends the event `esphome.feeder_jam`,
  also when it cleared by itself: check the amount in the bowl.
- **Results:** `Last feed result` and `Last fault` report every feed. `Food possibly empty` turns on when a portion
  showed no food at the outlet.
- **Food totals:** portions today, and food per day and month in grams, estimated from `Grams per portion`.
- **Reminders** to replace the desiccant and to clean the feeder.
- **Restart if the firmware hangs:** the clock chip restarts the feeder after 10 minutes without a sign of life.
- **Battery saving** (the `battery` package): after a minute without mains power the feeder sleeps between meals. It
  wakes a minute before each one, and connects to Home Assistant once an hour and at every meal.
- **Off by default:** feeding beep, button beep, food low alarm, child lock, and blocking feeds on a power fault.

Tested on two Revision B units: single and scheduled feeds with food, skipping, pausing, cancelling, a restart during a
feed and a covered outlet. Battery saving was tested on one unit with a simulated power cut: it slept, woke and served a
meal on time.

**Not tested yet:** real batteries and how long they last, a real jam and a real clock change (simulated only), a real
firmware hang, a meal waiting for the outlet, the button gestures, the clock chip without network and the beeps.

The main package, version 0.6.3:

```yaml url=https://github.com/Oinq/esphome-petkit-solo/blob/v0.6.3/petkit-solo.yaml
```

## Disclaimer

This is an independent community project, not affiliated with or endorsed by PETKIT. PETKIT and Fresh Element are
trademarks of their respective owners, used here only to identify the hardware. Flashing a custom firmware may void your
warranty. Keep a backup of the stock firmware, and always check that your pet is fed.
