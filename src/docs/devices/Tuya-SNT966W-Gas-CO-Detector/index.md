---
title: Tuya SNT966W Gas and Carbon Monoxide Detector
date-published: 2026-12-25
type: sensor
standard: eu
board: bk72xx
difficulty: 3
made-for-esphome: false
alias:
  - title: BoundlessBrothers SNT966W Gas and Carbon Monoxide Detector
    slug: BoundlessBrothers-SNT966W-Gas-CO-Detector
---

![Assembled detector, photo montage with a redrawn screen](assembled.jpg "Assembled detector (photo montage)")

The picture is a montage: the case is a photo, the front cover and the original screen are redrawn.

The SNT966W is a 2-in-1 detector for combustible gas (natural gas, methane, LPG) and carbon monoxide. It plugs directly
into a wall socket and works with the Tuya Smart and Smart Life apps. It has two sensors, a siren, a button and a color
display.

## Disclaimer

> ⚠️ **Warning:** With ESPHome this is a do-it-yourself device and no longer a certified gas or carbon monoxide alarm.
> Do not rely on it as your only protection. You build and use it at your own risk.

- **Mains voltage:** the power supply inside is connected directly to the mains. Never plug the detector in while it is
  open or while a serial adapter is connected. Its large capacitors can stay charged after unplugging. Before
  you handle or solder the board, check with a meter rated for mains voltage that no dangerous voltage is left. If there
  is, do not touch the board and have a qualified person discharge it.
- **Tested:** the gas alarm was triggered with lighter gas, using a larger configuration and an earlier version of the
  alarm code. The files on this page are a reduced version. They compile, but were not run on the device in this form.
- **Only simulated:** the current alarm code, including the CO alarm, a restart during a leak and a sensor failure.
- **Not tested:** the accuracy of the ppm values against a reference instrument, and restoring the original firmware.
- **Independent work:** this page is not connected to the manufacturer or the sellers. The alarm limits and the
  calibration data come from the original firmware of one device.

## How to recognize it

This detector is sold under many different brand and product names. The device on this page was sold as
BoundlessBrothers SNT966W, the manufacturer is SOAN Electronic Technology. Detectors from the same manufacturer that
look the same are also available as tulilut, SINOTÉCA and CommerceXone, and there are probably more.

The model number may be missing on the case, so go by the appearance rather than the name:

- White, upright case with round ends, ventilation slots on the sides and a plug on the back
- Transparent ring around the front cover
- Upright color display that shows the date, `CO` and `GAS` in ppm with the original firmware
- One button at the bottom

The same case can contain different electronics. The device on this page has the Tuya product key `piuvzdlag3zsiqjk`
(listed as "Haozee" in the [Tuya Local](https://github.com/make-all/tuya-local) integration).

Inside is a [CBU](https://docs.libretiny.eu/boards/cbu/) module (BK7231N) and no second microcontroller: the module
reads the sensors and drives the siren itself, so ESPHome has to do the measuring and the alarm as well.

## Opening the case

1. Unplug the detector.
2. Carefully pry off the front cover. It is held by one clip at the top and two at the bottom.
3. Remove the four screws around the display, marked in the second picture, and lift out the board. Two pairs of
   wires connect it to the back of the case.

![Inside of the front cover with its three clips marked](front-cover-clips.jpg "The three clips of the front cover")

![Detector without its front cover, the four screws are marked](front-screws.jpg "The four screws around the display")

![Component side of the board and the back of the case](inside-overview.jpg "Component side of the board")

## GPIO pinout

| Pin | Function                                                          |
| --- | ----------------------------------------------------------------- |
| P23 | Analog input for both sensors, one at a time                      |
| P14 | Sensor select: high = gas, low = CO                               |
| P8  | Siren, PWM with 2 kHz and 50 % duty cycle                         |
| P9  | Button, active low, needs the internal pull-up                    |
| P7  | Display clock (ST7735, 128x160)                                   |
| P15 | Display data                                                      |
| P6  | Display D/C                                                       |
| P24 | Display CS                                                        |
| P26 | Display reset                                                     |
| P16 | Input for the factory calibration (from the firmware, not tested) |
| P20 | Input for the factory calibration (from the firmware, not tested) |
| P17 | Output, purpose unknown                                           |

## Wiring for the first flash

**Component side:** hold the board so that the antenna of the CBU module points up. The header with four holes is then
to the right of the module, and hole 1 is at the top.

![Position of the programming header on the component side](pin-locations.jpg "Programming header and pin 14")

**Display side:** the easiest place for 3.3 V is the right leg of the voltage regulator U1, above the display. Use only
this leg.

![Position of the voltage regulator U1 on the display side](pin-3v3.jpg "3.3 V at the right leg of U1")

Alternatively, 3.3 V is available on pin 14 of the CBU module, the rightmost pin at its bottom edge. It is hidden behind
the black capacitor and harder to reach.

| Serial adapter (3.3 V) | Detector                                             |
| ---------------------- | ---------------------------------------------------- |
| GND                    | Hole 2, a capacitor leg is already soldered in there |
| TXD                    | Hole 3 (RX1)                                         |
| RXD                    | Hole 4 (TX1)                                         |
| 3.3 V                  | Right leg of U1, or module pin 14                    |

![Wiring between the serial adapter and the detector](wiring.jpg "Wiring for flashing")

Solder the wires or use clips or test probes that hold on their own, so that the connection does not break while reading
or writing. The 3.3 V output of an FTDI adapter was enough to power the board.

## Back up the original firmware

Do this first. The backup contains the factory calibration of your unit, and without it the ppm values are wrong.

Install [ltchiptool](https://docs.libretiny.eu/docs/flashing/tools/ltchiptool/), start the command and connect the
3.3 V wire last. The chip only accepts the connection right after power-up.

```bash
ltchiptool flash read bk7231n backup.bin
```

The `ltchiptool` commands on this page follow its documentation. This device was read and flashed with a custom script
based on ltchiptool.

Keep the file private. It contains your Wi-Fi password in plain text and the Tuya keys of the device.

## Calibration

The original firmware stores the calibration as 11 bytes in a file named `relay_stat_key`. Each value takes two bytes
and is calculated as `first byte * 100 + second byte`:

| Bytes (from 0) | Meaning                      | Example        |
| -------------- | ---------------------------- | -------------- |
| 1 and 2        | Gas, rise in mV              | `01 3c` = 160  |
| 3 and 4        | Gas factor, ppm per mV x 100 | `0c 32` = 1250 |
| 5 and 6        | CO, rise in mV               | `04 1c` = 428  |
| 7 and 8        | CO factor, ppm per mV x 1000 | `04 43` = 467  |

Factor and rise belong together: the factor is 200000 divided by the rise. This script uses that to find the bytes in
the backup. It was tested with the backup of one device, where they were at `0x1D9000`.

```python
data = open("backup.bin", "rb").read()
for pos in range(0, len(data) - 10, 0x1000):
    b = data[pos : pos + 11]
    gas_rise, gas, co_rise, co = (b[i] * 100 + b[i + 1] for i in (1, 3, 5, 7))
    if max(b[1:9]) > 99 or not gas_rise or not co_rise:
        continue
    if abs(200000 // gas_rise - gas) <= 1 and abs(200000 // co_rise - co) <= 1:
        print(f"{pos:#x}: gas_ppm_per_mv {gas / 100}, co_ppm_per_mv {co / 1000}")
```

Do not flash until `backup.bin` is exactly 2 MiB (2,097,152 bytes) and the script prints exactly one line.

The firmware then calculates `ppm = (voltage - zero point) * factor`. The zero point is the sensor voltage in clean air,
in this device about 440 to 480 mV for gas and 650 mV for CO.

## Basic configuration

This file only describes the hardware. **It does not raise an alarm on its own.** The display stays dark, see
[Display](#display).

```yaml file=config.yaml
```

The older BDK version is set on purpose. Users report
[Wi-Fi problems with version 3.0.78](https://github.com/esphome/esphome/issues/22977), for example on WPA2/WPA3 mixed
networks. Version 3.0.33 works on this device, but it has WPA3 turned off: the detector cannot join a WPA3-only network.
For such a network, remove the `platformio_options` block to build with the default BDK, which supports WPA3. This was
not tested on this device.

## Measurement and alarm

This file adds the ppm values, the alarm and the siren. Sample averaging and alarm limits follow the original firmware.
Replace `gas_ppm_per_mv` and `co_ppm_per_mv` with the values of your own unit.

```yaml file=gas-co-alarm.yaml
```

- **Every start** means three minutes of warm-up without any alarm, also after a power cut or an update.
- **Start the detector for the first time only in clean air.** After the first warm-up it takes the current voltages as
  zero points and saves them. After a restart it uses the saved values, so gas that is already present is detected.
- If there is no saved zero point and a voltage is above the valid range, the alarm goes off as well. It then **stays on
  until you press `Reset Zero Points`** in clean air, even if the voltage drops or the detector restarts. This
  button is only available in Home Assistant, the button on the device just mutes the siren.
- The zero points only follow downwards. If a value stays clearly above 0 in clean air, press `Reset Zero Points`. Never
  press it while gas may be present: it takes the current values as zero.
- `Fault` turns on when a sensor voltage is too low. **It does not sound the siren**, so set up a notification for it in
  Home Assistant. An alarm that is already active stays on until valid readings show that the
  gas is gone.
- Pressing the button during an alarm mutes the siren until the next alarm.
- Without Wi-Fi or Home Assistant the detector keeps measuring and does not reboot.

## Flashing

Save both files next to your own configuration and load them as packages. Your own file adds the Wi-Fi credentials,
`ota` and, if you like, an `api` encryption key.

```yaml inline
packages:
  hardware: !include config.yaml
  alarm: !include gas-co-alarm.yaml
```

Compile the firmware, download the UF2 file and write it with the same wiring. Connect the 3.3 V wire last again.

```bash
ltchiptool flash write firmware.uf2
```

Disconnect the serial adapter and close the case before you plug the detector in. Later updates work over Wi-Fi.

## Display

The display is an ST7735 with 128x160 pixels. ESPHome blocks the `spi` component on BK72xx chips, so it stays dark with
the configuration on this page. The hardware itself works with ESPHome: with a locally modified `spi` component, the
display of this device shows a layout like the one below. The modified component is not part of this page.

![Simulated screens of a custom ESPHome layout](display-esphome.jpg "Custom ESPHome layout (simulation)")
