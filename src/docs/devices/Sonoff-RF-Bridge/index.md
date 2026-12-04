---
title: Sonoff RF Bridge
date-published: 2026-12-04
type: misc
standard: global
board: esp8266
difficulty: 4
---

## Overview

The Sonoff RF Bridge is a 433 MHz RF gateway that can be used to
receive and transmit RF signals using ESPHome.

This documentation focuses on the Sonoff RF Bridge R2 V2.2
hardware revision.

For earlier hardware revisions, refer to the
[original documentation](original.md).

## Acknowledgements

The direct RF hardware modification described in this
documentation is based on the original work by
[Schmurtz](https://github.com/schmurtzm) for the
[RFLink32 for Sonoff RF Bridge](https://github.com/schmurtzm/RFLink32-For-Sonoff-RF-Bridge)
project.

This documentation adapts his hardware modification for use
with ESPHome and extends it with an optional RF LED
modification and ESPHome configuration examples.

The original hardware modification photographs are credited
to Schmurtz.

## Hardware

### Hardware Identification

This documentation is based on the white Sonoff RF Bridge R2
with PCB revision V2.2.

The PCB can be identified by the following marking:

`433RFBRIDGE R2 V2.2 2021.01.19`

The device contains an ESP8285 microcontroller and a separate
RF microcontroller responsible for receiving and transmitting
433 MHz RF signals.

![PCB front](./pcb-front.jpg)

![PCB back](./pcb-back.jpg)

There are two approaches to using the RF hardware with ESPHome:

- **RF microcontroller:** Retain the original RF microcontroller
  and flash it with compatible firmware, allowing ESPHome to
  communicate with it over UART.
- **Direct RF communication:** Modify the PCB to allow ESPHome
  to communicate directly with the RF receiver and transmitter,
  bypassing the original RF microcontroller.

This documentation focuses on direct RF communication.
Flashing and using the original RF microcontroller is outside
the scope of this documentation.

### GPIO Pinout

| Pin    | Function                       | Optional |
| ------ | ------------------------------ | --------- |
| GPIO0  | Button                         |   |
| GPIO2  | Red RF LED (after modification) | X |
| GPIO4  | RF Receiver (after modification) |   |
| GPIO5  | RF Transmitter (after modification) |   |
| GPIO13 | Blue Wi-Fi LED                 |   |

## Installing ESPHome

The Sonoff RF Bridge R2 V2.2 can be flashed with ESPHome
using a 3.3 V USB-to-UART adapter. A Silicon Labs CP210x-based
adapter, such as the CP2102, is recommended.

### Serial Connection

Use the J2 programming header on the PCB to connect the
USB-to-UART adapter.

| USB-to-UART Adapter | J2 Header |
| ------------------- | --------- |
| 3.3V                | 3.3V      |
| GND                 | GND       |
| TX                  | RX        |
| RX                  | TX        |

Ensure that the USB-to-UART adapter uses 3.3 V logic levels.
Do not use 5 V power or logic levels.

Disconnect the device from its USB power supply before
connecting the USB-to-UART adapter.

### Entering Flash Mode

1. Disconnect power from the device.
2. Press and hold the onboard button (GPIO0).
3. Apply power while holding the button.
4. Release the button.

The ESP8285 should now be in serial bootloader mode.

### Flashing

Use [ESPHome Web](https://web.esphome.io/) or the ESPHome
Device Builder to install the firmware.

Once ESPHome has been installed and network connectivity
has been configured, subsequent firmware updates can be
performed over the air (OTA).

## Hardware Modification

Disconnect all power sources. The direct modification requires cutting PCB traces and soldering to small components. The RF LED modification is optional.

The [RFLink32 direct modification guide](https://github.com/schmurtzm/RFLink32-For-Sonoff-RF-Bridge#hardware-mod--direct-hack) provides photographs of the precise trace-cut locations for R2 V2.2. Consult these before cutting.

### Required Materials

- Fine-tip soldering iron, solder and flux
- Fine insulated wire
- Two 330 Ω resistors
- Multimeter and precision knife
- Magnification (recommended)

### USB Data Lines

Isolate GPIO4 and GPIO5 from the USB data lines by cutting the two corresponding traces on the back of the PCB. USB power remains available. Verify isolation with a multimeter.

### RF Receiver

Cut the receiver signal trace to the original RF microcontroller on the front of the PCB. Connect GPIO4 (USBRXD) to pin 5 of U4 through a 330 Ω resistor.

### RF Transmitter

Cut the transmitter signal trace to the original RF microcontroller on the back of the PCB. Connect GPIO5 (USBTXD) to pin 4 of U5 through a 330 Ω resistor.

### RF LED

This modification is optional and allows ESPHome to control
the original red RF activity LED (LED1).

1. Remove resistor R8 to isolate the LED from the original
   RF microcontroller.
2. Connect the LED-side solder pad of R8 to the LOG pin
   (GPIO2) on J2 through a 330 Ω resistor.
3. Use heat-shrink tubing to insulate the resistor and its
   exposed leads, preventing accidental short circuits.
4. Verify the connections using a multimeter.

![RF LED modification](rf-led-modification.jpg)

*Original photograph by Schmurtz, with additional annotations
for the RF LED modification.*

The RF LED is active-low and must be configured as an
inverted GPIO output in ESPHome.

### Verification

Before applying power, check the USB data trace isolation, RF microcontroller isolation, resistor connections and absence of unintended shorts. Check the optional LED connection if fitted.

## Basic Configuration

The following configuration defines the device hardware. Add your preferred network, logging, API or MQTT, and OTA settings separately.

```yaml file=config.yaml
```

### Optional RF LED

For the optional LED modification, merge the following configuration into the base configuration. The LED illuminates during individual transmissions.

```yaml file=rf-led.yaml
```

## Configuration Examples

### RF Reception

Use the following example to inspect RC Switch signals and expose a matching received code as a binary sensor. Replace the illustrative code and protocol with values captured from your own device.

```yaml file=example-rf-reception.yaml
```

To investigate unknown protocols, use `dump: all` or `dump: raw` under the existing `remote_receiver` configuration. Remove unnecessary decoders and logging after identification.

### RF Transmission

This example adds a button that transmits an illustrative RC Switch code. Replace the code, protocol and repetition settings with those required by your device.

```yaml file=example-rc-switch.yaml
```

For longer repeated transmissions, individual transmission actions separated by automation delays can reduce continuous blocking. Preserve the target protocol's required timing and verify reliable operation.

## Known Limitations

- The hardware operates in the 433 MHz band; compatibility depends on modulation and protocol.
- Software RF transmission blocks the ESP8285 while generating a frame.
- The receiver can detect outgoing signals; applications may require echo suppression and duplicate filtering.
- Long blocking operations can overflow the receiver buffer. Buffer sizing and splitting repeated transmissions may help.
- The modification has been tested on R2 V2.2 only.
- USB data is disconnected by the modification; USB power remains available.

## References

- [RFLink32 for Sonoff RF Bridge](https://github.com/schmurtzm/RFLink32-For-Sonoff-RF-Bridge) (direct modification reference; credits mateine for R2 V2.2 solder points)
- [ESPHome ESP8266 platform](https://esphome.io/components/esp8266/)
- [Remote Receiver](https://esphome.io/components/remote_receiver/)
- [Remote Transmitter](https://esphome.io/components/remote_transmitter/)
- [RF Bridge component](https://esphome.io/components/rf_bridge/)
- [Status LED](https://esphome.io/components/status_led/)
