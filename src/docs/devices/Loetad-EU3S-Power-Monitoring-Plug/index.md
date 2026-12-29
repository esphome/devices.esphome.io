---
title: Loetad EU3S Power Monitoring Plug
date-published: 2020-08-03
type: plug
standard: eu
board: esp8266
---
  ![alt text](./Loetad-EU3S-Power-Monitoring-Plug.jpg "Product Image")
  ![alt text](./Loetad-EU3S-Power-Monitoring-Plug-Reference.jpg "Product Reference Image")

Model reference: EU3S

- [AWOW EU3S 16A Power Monitoring Plug](https://devices.esphome.io/devices/awow-eu3s-power-monitoring-plug/)
- [CloudFree EU Plug (P1EU)](https://devices.esphome.io/devices/cloudfree-eu-plug-p1eu/)
- Maxus Brio Head 16A Power Monitoring Plug (BRIO-W-HEAD16)
- iQtech SmartLife Power Monitoring Plug (WS020)

Manufacturer: Loetad

## GPIO Pinout

| Pin    | Function                   |
|--------|----------------------------|
| GPIO02 | Blue LED (Inverted: true)  |
| GPIO05 | HLW8012 CF Pin             |
| GPIO12 | HLWBL SELi Pin             |
| GPIO13 | Push Button                |
| GPIO14 | HLWBL CF1 Pin              |
| GPIO15 | Relay                      |

## Basic Config

```yaml file=config.yaml
```

## Network and Remote Access

The basic configuration only defines the hardware. Before flashing, add the following sections to it and enter your
own Wi-Fi network name and password. The device uses DHCP to get an IP address. If Wi-Fi is not configured or the
connection fails, connect to the fallback hotspot and use the captive portal to set up Wi-Fi.
Home Assistant connects through the [native API](https://esphome.io/components/api/), which is required for the
Home Assistant time component in the advanced configuration. The
[OTA component](https://esphome.io/components/ota/) enables wireless updates.

For additional security, configure [API encryption](https://esphome.io/components/api/) and
an [OTA password](https://esphome.io/components/ota/esphome/), and protect the
[fallback hotspot](https://esphome.io/components/wifi/) with a password.

```yaml file=network.yaml
```

## Advanced Configuration

Add the following sections to the basic configuration to include diagnostic sensors, daily energy monitoring,
and a Wi-Fi disconnection indicator. Merge the `sensor:` entries with the existing ones.

```yaml file=advanced.yaml
```
