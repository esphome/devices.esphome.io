---
title: TNCE Smart Plug BR (WL2S / LN882H, BL0937)
date-published: 2026-12-12
type: plug
standard: br
board: ln882x
---

![TNCE Smart Plug BR](product.jpg "TNCE Smart Plug BR")

TNCE Tuya Wi-Fi smart plug with power metering for Brazilian (NBR 14136) sockets, bought from
[this AliExpress listing](https://www.aliexpress.com/item/1005007198244255.html). The listing also offers a Zigbee
version; this page covers the **Wi-Fi** version. Inside is a **WL2S module (Lightning Semiconductor LN882HKI)** and
a BL0937 metering chip. The stock firmware is TuyaOS 3.5.4 (firmware key
`k43w32veclxmc9lb`).

## GPIO Pinout

| Pin  | Function                         |
| ---- | -------------------------------- |
| PA03 | Button (active low)              |
| PA11 | Relay + Red LED (active high)    |
| PA10 | Blue status LED (active low)     |
| PA12 | BL0937 CF                        |
| PA07 | BL0937 CF1                       |
| PB03 | BL0937 SEL (high = voltage mode) |

## Flashing

Flashed over UART0 of the WL2S module:

- **Keep the plug unplugged from mains the whole time it is open.** Power the module from a separate regulated
  3.3 V supply (for example the 3.3 V pin of the USB-UART adapter or a Raspberry Pi), never from the plug's own
  supply.
- TX0 = PA02, RX0 = PA03 on the module header, plus 3V3 and GND.
- Boot mode: pull the **A9 test pad** (PA09) to GND while powering up.
- Patch the ltchiptool transfer baud rate to 114500 and flash with `ltchiptool flash write -B 114500 ...`
  (details in [ltchiptool#102](https://github.com/libretiny-eu/ltchiptool/issues/102)).

![Board](board.jpg "Board")

![WL2S module with test pads](module.jpg "WL2S module with test pads")

![LN882HKI on the WL2S module](chip.jpg "LN882HKI on the WL2S module")

## Basic Configuration

The voltage is calibrated to 230 V mains. Current and power have not been checked against a known resistive load
yet, so `current_resistor` may need adjusting.

```yaml file=config.yaml
```
