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
[original documentation](/devices/sonoff-rf-bridge/original/).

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

Disconnect all power sources. The direct modification requires cutting PCB traces and soldering to
small components. The RF LED modification is optional.

### Required Materials

- Fine-tip soldering iron, solder and flux
- Fine insulated wire
- 2 or 3 330 Ω resistors
- Multimeter and precision knife
- Magnification (recommended)

### USB Data Lines

Isolate GPIO4 and GPIO5 from the USB data lines by cutting the two corresponding traces on the
back of the PCB. USB power remains available. Verify isolation with a multimeter.

### RF Receiver

Cut the receiver signal trace to the original RF microcontroller on the front of the PCB.
Connect GPIO4 (USBRXD) to pin 5 of U4 through a 330 Ω resistor.

### RF Transmitter

Cut the transmitter signal trace to the original RF microcontroller on the back of the PCB.
Connect GPIO5 (USBTXD) to pin 4 of U5 through a 330 Ω resistor.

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

Before applying power, check the USB data trace isolation, RF microcontroller isolation, resistor
connections and absence of unintended shorts. Check the optional LED connection if fitted.

## Basic Configuration

The following configuration defines the device hardware. Add your preferred network, logging,
API or MQTT, and OTA settings separately.

```yaml file=config.yaml
```

### Optional RF LED

For the optional LED modification, merge the following configuration into the base configuration.
The LED illuminates during individual transmissions.

```yaml file=rf-led.yaml
```

## Configuration Examples

### RF Reception

Use the following example to inspect RC Switch signals and expose a matching received code as a binary sensor.
Replace the illustrative code and protocol with values captured from your own device.

```yaml file=example-rf-reception.yaml
```

To investigate unknown protocols, use `dump: all` or `dump: raw` under the existing `remote_receiver` configuration.
Remove unnecessary decoders and logging after identification.

### RF Transmission

This example adds a button that transmits an illustrative RC Switch code. Replace the code, protocol and repetition
settings with those required by your device.

```yaml file=example-rc-switch.yaml
```

For longer repeated transmissions, individual transmission actions separated by automation delays can reduce
continuous blocking.
Preserve the target protocol's required timing and verify reliable operation.

## Integrating RF Devices

The basic configuration provides the functionality required
to receive and transmit RF signals. It does not provide
out-of-the-box support for individual RF devices.

Users are responsible for identifying the RF protocol,
capturing the correct remote control codes and implementing
the ESPHome configuration and automations required for their
devices.

When integrating a new RF device:

1. Enable RF reception logging using the `dump` option.
2. Capture the signals transmitted by the original remote.
3. Identify the protocol, device address, channel and commands.
4. Determine the number of repeated frames and the timing
   between them.
5. Reproduce the original transmission using the appropriate
   ESPHome transmitter action.
6. Verify that the target device responds reliably.
7. Implement the required ESPHome entities and automations.

Some devices transmit multiple frames with different payloads
during a single button press. Capturing only the first decoded
frame may therefore not be sufficient.

If the protocol is not natively supported by ESPHome, raw
signal reception and transmission may be used.

## RF Communication Best Practices

The following recommendations are based on practical
experience integrating RF devices using the modified
Sonoff RF Bridge R2 V2.2.

### Receiver Buffer Size

The ESP8285 uses software-based RF transmission, which blocks
execution while generating the signal.

During transmission, the onboard RF receiver may continue
receiving signals, resulting in receiver buffer overflows.

Increasing the receiver buffer size to 4 KB and splitting
repeated transmissions into individual transmission actions
resolved the buffer overflows observed during testing.

The appropriate buffer size depends on the RF protocol,
signal length and available memory.

### Repeated Transmissions

Many RF devices require commands to be transmitted multiple
times.

Using the native transmitter repeat option may result in
relatively long blocking operations on the ESP8285.

An alternative is to use an ESPHome script with individual
transmission actions separated by delays.

This allows ESPHome to process other tasks between individual
RF frames.

The number of repetitions and inter-frame delay must match
the requirements of the target RF device.

### TX Echo Suppression

The onboard RF receiver may detect signals transmitted by
the onboard RF transmitter.

When received RF signals are used to trigger automations,
these echoes may cause unintended actions or feedback loops.

A transmission state flag can be used to distinguish
incoming RF signals from locally generated transmissions.

It may also be necessary to ignore received signals for
a short period after transmission has completed.

### Duplicate Frame Filtering

RF remotes commonly transmit multiple frames for a single
button press.

Without duplicate filtering, a single button press may
trigger the same automation multiple times.

Duplicate filtering can be implemented by tracking the
last accepted command and its reception timestamp.

The filtering should take the device address, channel and
command into account, where applicable.

The filtering interval must be adapted to the protocol
and behaviour of the original remote.

### Passive State Synchronisation

When an RF device can be controlled by both ESPHome and
its original remote, ESPHome may not be aware of changes
made using the original remote.

Received RF commands can be used to update the state of
the corresponding ESPHome entity.

When updating an entity in response to a received command,
the associated transmission action must be suppressed to
prevent the command from being transmitted again.

For example, a time-based cover can use received open,
close and stop commands to synchronise its estimated
position and operation.

This does not provide actual position feedback from the
physical device.

### RF LED Activity

If the optional RF LED modification has been performed,
the LED can be used to indicate RF activity.

The following behaviour is recommended:

- Briefly illuminate the LED when a valid RF command
  has been received.
- Keep the LED illuminated for the entire duration of
  an RF transmission.
- Switch the LED off when transmission has completed.
- Do not trigger reception feedback for duplicate frames
  or locally transmitted signals.

Reception and transmission feedback should be coordinated
to prevent a reception automation from switching off the
LED while a transmission is in progress.

### Advanced Configuration Example

The following example demonstrates the techniques described
above using a Dooya-compatible RF remote and a time-based
cover.

It includes:

- Parameterised RF transmission scripts.
- Individual frame transmission with inter-frame delays.
- Multi-phase RF transmissions.
- TX echo suppression.
- Duplicate frame filtering.
- Passive cover state synchronisation.
- RF LED activity indication.
- Estimated cover position persistence.

```yaml file=example-dooya.yaml
```

This example is provided as a reference implementation.
The remote ID, channel, commands, transmission timing and
cover travel durations must be adapted to the target device.

The RF protocol and timing used in this example should not
be assumed to apply to other RF devices.

## Representing RF Devices in Home Assistant

A single Sonoff RF Bridge can communicate with multiple
independent RF devices.

Rather than grouping all RF-controlled entities under the
Sonoff RF Bridge itself, ESPHome sub-devices can be used to
represent individual physical RF devices.

The `via` device relation allows a physical RF device to
be represented as a separate device connected through the
Sonoff RF Bridge.

For example:

```yaml inline
esphome:
  devices:
    - id: rf_cover
      name: "RF Cover"
      relation: via
```

Entities belonging to the RF device can then be associated
with the sub-device using the `device_id` option.

```yaml inline
cover:
  - platform: time_based
    name: "Cover"
    device_id: rf_cover
```

Multiple entities, such as covers, sensors, switches and
buttons, can be associated with the same sub-device.

This allows Home Assistant to represent the RF Bridge as
a gateway rather than as the physical device being
controlled.

### Integration Support

Sub-device support depends on the integration used to
connect ESPHome to Home Assistant.

As of ESPHome 2026.11.1, the native API supports sub-devices
with the `via` relation.

MQTT discovery does not yet include the corresponding
sub-device information. When using MQTT, entities may
therefore still appear under the main ESPHome device.

Users requiring this functionality should check the
current ESPHome release for MQTT sub-device support.

#### MQTT Workaround

A temporary workaround, `mqtt_subdevices.py`, was developed
and successfully tested during the development of this
configuration.

The script patches the ESPHome MQTT discovery implementation
at compile time to provide separate device identifiers,
device names and the `via_device` property for sub-devices
configured with the `via` relation.

This allows Home Assistant to correctly represent individual
RF devices connected through the Sonoff RF Bridge when using
MQTT.

The workaround requires the PlatformIO toolchain, which is
deprecated for the ESP8266 platform and scheduled for removal
in ESPHome 2027.4.0.

This workaround is not part of the standard configuration
and should only be considered a temporary solution until
native MQTT sub-device support becomes available.

For further information, the workaround and the progress
of native MQTT sub-device support, refer to:

- [ESPHome discussion #3981](https://github.com/orgs/esphome/discussions/3981)
- [ESPHome bug report #23462](https://github.com/esphome/esphome/issues/23462)

Users requiring this functionality should check the current
ESPHome release for MQTT sub-device support before applying
the workaround.

## Known Limitations

- The hardware operates in the 433 MHz band; compatibility depends on modulation and protocol.
- Software RF transmission blocks the ESP8285 while generating a frame.
- The receiver can detect outgoing signals; applications may require echo suppression and duplicate filtering.
- Long blocking operations can overflow the receiver buffer. Buffer sizing and splitting repeated transmissions may help.
- The modification has been tested on R2 V2.2 only.
- USB data is disconnected by the modification; USB power remains available.

## References

- [RFLink32 for Sonoff RF Bridge](https://github.com/schmurtzm/RFLink32-For-Sonoff-RF-Bridge)
  (direct modification reference; credits mateine for R2 V2.2 solder points)
