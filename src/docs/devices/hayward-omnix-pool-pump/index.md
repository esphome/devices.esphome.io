---
title: Hayward OmniX Pool Pump
date-published: 2026-11-29
type: misc
standard: global
board: esp32
project-url: https://github.com/edymax/hayward-omnix-esphome
difficulty: 2
alias:
  - title: Hayward TriStar VS 815
    slug: hayward-tristar-vs-815
---

## Description

This page is for an ESP32 that talks to a Hayward OmniX variable speed pool pump
over Bluetooth. You flash ESPHome to the ESP32. You do not change the pump
firmware. The ESP32 sits on your LAN, opens a short Bluetooth session for each
poll or command, and exposes speed plus telemetry as ordinary Home Assistant
entities. Runtime traffic never goes through the Hayward cloud.

The work was proven on a Hayward TriStar VS 815 (1.85 HP, also labeled 1.85HP
TriStar SQ in the OmniX app) running firmware R1.0.1, using an Olimex
ESP32-POE-ISO with wired Ethernet and PoE. Other models or firmware versions may
differ. Any ESP32 with Bluetooth Low Energy should be able to run the same code
if you adjust the board and network sections.

This is interoperability research done on a personally owned pump. It is not
affiliated with Hayward. Use it at your own risk.

## What it does

The proxy follows the same pattern as the OmniX phone app. After a challenge
handshake it sends encrypted commands and reads encrypted telemetry, then
disconnects. You can set filter speed from Home Assistant and watch water
temperature, filter speed, running state, drive measurements, and link health.
The full example in the repo also adds Low, Medium, and High preset buttons at
40, 55, and 75 percent.

## What you need

You need a compatible Hayward OmniX pump, an ESP32 with Bluetooth Low Energy
placed within Bluetooth range of the pump, and a Home Assistant install that can
compile ESPHome 2026.10 or newer. You also need the site security key for your
own OmniX site and the Bluetooth address of the pump. The OmniX app and many
phone Bluetooth scanners will show that address.

Hayward issues a per site UUID called `securityKey` when the pump is claimed.
That value is the 16 byte AES key used for the Bluetooth login and for every
later command. Treat it like a password. Put it in your own `secrets.yaml` as
`pump_aes_key`. The [project README](https://github.com/edymax/hayward-omnix-esphome)
explains how to copy it from your own site object, and the repo includes
`tools/fetch_security_key.py` if you want to read it that way. The published
`config.yaml` below uses a zero placeholder for that key so the page can pass
devices.esphome.io validation. Replace the placeholder in your own config.
Never commit `secrets.yaml`.

## Honest caveats

Telemetry has been solid in live use. Speed writes are implemented and were live
tested lightly, with one supervised session that moved the pump from 55 percent
to 75 percent and back. Both commands were accepted with a normal ACK and the
next telemetry poll showed the new speed.

A speed change made this way puts the pump in manual mode until its next
scheduled change. That is the same behavior as the OmniX app. The proxy never
sends a stop or a 0 percent command, never writes schedules or freeze protect
settings, and never touches pump firmware. A failed speed command is not retried
automatically. Nothing is sent at boot except a read only telemetry poll.

If the OmniX app is connected at the same time, a poll may fail. That is
expected because the pump appears to allow one Bluetooth central at a time.

A first live speed change should be done with someone standing at the pump. Wait
for one good telemetry read so the reported speed and water temperature match
the pump display. Then make one reversible change, confirm the pump ramps and
the next poll shows the new filter speed, and set it back.

One Bluetooth detail matters a lot. The pump needs an ATT MTU of 251. The
firmware requests 517 and waits for the MTU negotiation to finish before it
starts the login. If that wait is skipped, the pump answers reads with ATT error
0x0D and login fails.

On a non ISO Olimex ESP32-POE, do not leave USB and PoE connected at the same
time. If you use a board without Ethernet, replace the `ethernet` block with a
`wifi` block in your own config, and either change the `ethernet_info` text
sensor to `wifi_info` or remove it.

## Configuration

The component is pulled with ESPHome's `external_components` feature and pinned
to `v1.0.0`. The board section and Ethernet block match the Olimex ESP32-POE-ISO
used for the original work.

```yaml file=config.yaml

```

## Protocol

The BLE scheme is documented in
[PROTOCOL.md](https://github.com/edymax/hayward-omnix-esphome/blob/main/PROTOCOL.md).
There is one Hayward service (`0xFCA5`) and one characteristic
(`66460130-8759-9bf8-b4db-7b04b9b026f1`). Login is AES-128-ECB of a 16 byte
challenge under the site key. Commands use AES-128-GCM with a 12 byte IV built
from a frame counter and the session id.

## Links

The project lives at
[edymax/hayward-omnix-esphome](https://github.com/edymax/hayward-omnix-esphome).
The full example config, including preset buttons and `secrets.yaml` usage, is
[pool-pump-ble.example.yaml](https://github.com/edymax/hayward-omnix-esphome/blob/main/pool-pump-ble.example.yaml).
See also
[DISCLAIMER.md](https://github.com/edymax/hayward-omnix-esphome/blob/main/DISCLAIMER.md).
