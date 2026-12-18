---
title: Nous A6T
date-published: 2026-12-08 17:00:00 +0100
type: plug
standard: eu
board: esp32
difficulty: 2
---

Outdoor smart plug (EU, Schuko) with power monitoring. It ships with Tasmota 14 preinstalled and can be
migrated to ESPHome **completely over the air**. No need to open the housing or flash it over serial.

## Hardware

- ESP32-U4WDH-D, chip revision v3.1, **dual core** (the Tasmota image is `tasmota32`, not `solo1`)
- 4 MB flash (DIO)
- BL0937 power monitoring chip

## GPIO Pinout

| Pin    | Function                  |
| ------ | ------------------------- |
| GPIO2  | Status LED (inverted)     |
| GPIO4  | Button (inverted, pullup) |
| GPIO13 | Relay                     |
| GPIO14 | BL0937 SEL (inverted)     |
| GPIO26 | BL0937 CF1                |
| GPIO27 | BL0937 CF                 |

Tasmota template for reference:
`{"NAME":"Nous A6T","GPIO":[1,1,320,1,32,1,1,1,1,224,2624,1,1,1,1,1,0,1,1,1,0,1,2656,2720,0,0,0,0,1,1,1,1,1,0,0,1],"FLAG":0,"BASE":1}`

## Migrating from Tasmota (OTA, including the partition table)

Tasmota 12 and later uses a safeboot partition layout. ESPHome can rewrite the partition table over the air
(see [Migrating from Tasmota](https://esphome.io/guides/migrate_sonoff_tasmota/)). This procedure was tested
on two devices with ESPHome 2026.11.2:

1. Build a **minimal** firmware (`esphome`, `esp32`, `logger`, `wifi`, `api`, `ota`). The `ota` block **must**
   allow partition access on this first firmware, or the device ends up soft-bricked:

   ```yaml inline
   ota:
     - platform: esphome
       allow_partition_access: true
   ```

   Keep the app small. The "Used size" must be 851968 bytes or less for the direct method. The minimal
   build was about 740 KB.
2. In the Tasmota web UI open *Firmware Upgrade → Upgrade by file upload* and upload `firmware.ota.bin`
   (not the factory image). Tasmota first reboots into **safeboot**. Upload the same file **a second time**
   from the safeboot UI. Do not reload the result page, or the browser re-posts the upload and Tasmota
   reports "Upload aborted".
3. Check the logs (`esphome logs`). You should see "Partition access allowed" and the "Used size".
4. Rewrite the partition table from the **command line**. The dashboard's Install button cannot do this:

   ```bash
   esphome upload --partition-table --file partitions_esphome.bin <config>.yaml --device <ip>
   ```

   Download `partitions_esphome.bin` from `https://esphome.io/files/ota/partitions_esphome.bin`. Keep the
   plug powered until it has rebooted (about 7 seconds). Do **not** use `--bootloader`.
5. The logs should now show `app0` at `0x10000` and `app1` at `0x1D0000` (each `0x1C0000`), plus `nvs` at
   `0x390000`. Regular OTA updates work from here on. Install the full configuration below without
   `allow_partition_access`.

The original Tasmota bootloader remains on the device. ESPHome logs "Bootloader too old for OTA rollback",
which is harmless.

## Calibration

The factory calibration in Tasmota was far off on both test units (282 V and 293 V displayed), so each plug
needs its own calibration. Measure the mains voltage with a multimeter. Use a resistive load such as a kettle
for power, with P = U² / R and the cold element resistance R. Then adjust:

- `voltage_divider_new = voltage_divider_old × U_reference / U_esphome`
- `current_resistor_new = current_resistor_old × P_esphome / P_reference`

The values below are starting points only.

## Basic Configuration

```yaml file=config.yaml

```

## Optional: standalone timer

Adds adjustable on/off times that run on the plug itself, even without Home Assistant. Turn "Schedule enabled"
off to control the plug from Home Assistant automations instead.

```yaml file=timer.yaml

```
