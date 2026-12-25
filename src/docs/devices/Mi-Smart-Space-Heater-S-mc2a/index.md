---
title: Mi Smart Space Heater S (zhimi.heater.mc2a)
date-published: 2026-12-23
type: misc
standard: global
board: esp32
project-url: https://github.com/taqee/esphome-mi-heater-mc2a
difficulty: 4
---

![Control panel](panel.jpg "Control panel with the four touch keys and their lights")

A 2200 W electric space heater, model `zhimi.heater.mc2a`. An ESP32-WROOM-32U on the control board runs everything,
with no second microcontroller: two relays, a temperature sensor, four touch keys, the panel lights and a buzzer.

The older `zhimi.heater.mc2` is a different model and has not been tested. Check the model in the Xiaomi Home app before
opening the heater.

## Safety

This heater switches 2200 W of mains power.

- Flash and test the control board with the heater **unplugged from mains**, powered from an isolated 12 V supply.
  Never connect a USB-UART adapter while mains is connected.
- Do not remove or bypass the thermal cut-outs. Software does not replace them.
- Close the heater before plugging it in, and never leave it heating unattended.

## GPIO Pinout

| Pin             | Function                                                    |
| --------------- | ----------------------------------------------------------- |
| GPIO2           | Relay, 900 W                                                |
| GPIO4           | Relay, 1300 W (both relays on: 2200 W)                      |
| GPIO5           | Buzzer, 3100 Hz                                             |
| GPIO13          | Touch controller interrupt (unused by this config)          |
| GPIO14          | Touch controller data                                       |
| GPIO12 + GPIO26 | Touch controller clock (the stock firmware drives both)     |
| GPIO15          | Feedback signal from the power board, 50 Hz on 50 Hz mains  |
| GPIO18          | Panel lights (TM1650) data                                  |
| GPIO19          | Panel lights (TM1650) clock                                 |
| GPIO22          | EEPROM SDA (unused by this config)                          |
| GPIO23          | EEPROM SCL (unused by this config)                          |
| GPIO27          | Touch controller reset                                      |
| GPIO36          | NTC, 5 kΩ at 25 °C, with 5.1 kΩ to 3.3 V                    |

The pins were read from the stock firmware and all the ones in use work on a real heater. Which relay output carries
900 W and which 1300 W has not been measured.

## Flashing

The control board has labelled UART pads. Power it with 12 V on the `12V` and `GND` pins of the power board connector.

![UART pads](uart-pads.jpg "UART, BOOT and RST pads on the control board")

![Power board connector](power-connector.jpg "Power board connector on the control board: 1, 2, T, GND, 12V")

1. Connect `GND`, `RXD` and `TXD` to a 3.3 V USB-UART adapter, with RX and TX crossed over.
2. Connect `BOOT` to `GND`, then power the board.
3. Back up the whole flash. This is the only way back to the stock firmware. The file contains the device token and
   keys, so do not share it:

   ```bash
   esptool --chip esp32 read_flash 0 0x400000 backup.bin
   ```

4. Power the board again with `BOOT` connected to `GND`, then write the factory image built by ESPHome:

   ```bash
   esptool --chip esp32 write_flash 0x0 firmware.factory.bin
   ```

5. Disconnect `BOOT` from `GND` and restart the board. Later updates work over Wi-Fi once `ota:` is in your config.

The module holds a single-core ESP32. On the tested heater its factory MAC address also fails the CRC check. The
configuration below sets the build options for both; without them the board does not boot, or restarts when Wi-Fi
starts.

## Configuration

The touch controller and the heating protection need an external component. It comes from
[taqee/esphome-mi-heater-mc2a](https://github.com/taqee/esphome-mi-heater-mc2a), together with the pin definitions.

```yaml file=config.yaml
```

This creates a thermostat with 900, 1300 and 2200 W stages, an off timer, child lock, and switches for the panel lights
and buzzer. The heater always starts switched off. Heating stops when:

- the temperature sensor fails
- the room reaches 40 °C
- no valid 50/60 Hz signal is detected at GPIO15 for 30 seconds while the heater is on; mains-frequency noise can mask a
  lost power-board signal
- an update over Wi-Fi starts

On a 12 V bench supply the feedback signal is missing, so the relay outputs stay off and a fault about 30 seconds after
switching on is normal.

## Test status

Tested on one heater, on 220 V 50 Hz: all three power stages, stopping and restarting at the target temperature, and a
one-hour run. Losing the feedback signal while heating has only been tested on a 12 V supply.

The heater warms its own temperature sensor. Compared with a separate room sensor, the reading rose by about 1 to 3 °C
more while heating than when cold.
