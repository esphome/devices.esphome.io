---
title: SP-ESP32-S3-1.28-BOX Smart Display
date-published: 2026-12-22
type: misc
standard: global
board: esp32
project-url: https://github.com/pasmimmo/esphome-devices/tree/main/devices/smart-display
made-for-esphome: false
difficulty: 2
---

## Product Description

The **SP-ESP32-S3-1.28-BOX** (commonly sold on AliExpress as the "Xiaozhi AI Desktop Companion") is an all-in-one
circular smart display in a spherical desktop enclosure.

It features an ESP32-S3 SoC with 16MB Flash and 8MB Octal PSRAM, a 1.28" circular IPS LCD (GC9A01A over 80MHz SPI),
CST816D capacitive touch screen, Everest ES8311 full-duplex I2S audio codec with an onboard analog microphone and
Class-D speaker amplifier (NS4168), a rechargeable 1S LiPo battery with ADC monitoring, and USB-C connectivity.

## Product Images

![Smart Display Standby Clock](smart-display-standby-clock.jpg "SP-ESP32-S3-1.28-BOX Running Smart Display")

## GPIO Pinout

| GPIO | Function | Details |
| :--- | :--- | :--- |
| GPIO0 | BOOT Button | Active LOW |
| GPIO1 | Battery ADC | 2:1 voltage divider for 1S LiPo monitoring (3.3V-4.2V) |
| GPIO2 | SPI MOSI | GC9A01A Display SPI Data |
| GPIO4 | SPI CLK | GC9A01A Display SPI Clock (80MHz) |
| GPIO5 | SPI CS | GC9A01A Display Chip Select |
| GPIO6 | Touch RESET | CST816D Capacitive Touch Reset |
| GPIO7 | Touch I2C SCL | CST816D Dedicated I2C Clock (400kHz) |
| GPIO8 | I2S DOUT | Digital Audio Data from ESP32 to ES8311 Speaker |
| GPIO9 | I2S BCLK | ES8311 Bit Clock |
| GPIO10 | I2S DIN | Digital Audio Data from ES8311 Microphone to ESP32 |
| GPIO11 | Touch I2C SDA | CST816D Dedicated I2C Data |
| GPIO12 | Touch INT | CST816D Capacitive Touch Interrupt |
| GPIO14 | Audio I2C SCL | ES8311 Codec Control I2C Clock (400kHz) |
| GPIO15 | Audio I2C SDA | ES8311 Codec Control I2C Data (Address `0x18`) |
| GPIO16 | I2S MCLK | ES8311 Master Clock |
| GPIO38 | Display RESET | GC9A01A Hardware Reset |
| GPIO41 | Charge Detect | USB-C VBUS charging state (Active HIGH) |
| GPIO42 | Backlight PWM | LEDC 1kHz PWM dimming (Active LOW / `inverted: true`) |
| GPIO45 | I2S LRCLK | ES8311 Word Select / Left-Right Clock |
| GPIO46 | Speaker Enable | NS4168 Class-D amplifier power gating (Active HIGH) |
| GPIO47 | Display DC | GC9A01A Data / Command Control |

## Basic Configuration

```yaml file=config.yaml
```

## Notes

- **Full Firmware & UI**: Complete modular and standalone ESPHome firmware featuring an LVGL 9 circular UI,
  LIFO 10-notification carousel, 8-slot dynamic widget carousel, local `micro_wake_word` (`okay_nabu`) and Home
  Assistant `voice_assistant` pipeline, live weather, TTS announcements, and passive Bluetooth proxy is available
  in [pasmimmo/esphome-devices](https://github.com/pasmimmo/esphome-devices/tree/main/devices/smart-display).
- **PSRAM**: Requires 8MB Octal PSRAM configuration for LVGL display rendering and I2S audio pipelines.
- **Full-Duplex Analog Microphone**: Capturing the onboard microphone over `GPIO10` (`i2s_din_pin`) uses the
  `es8311` component with `use_microphone: false` to select the analog PGA input path wired on this PCB (setting
  `true` selects a PDM DMIC path and results in silence).
- **Audio Power Gating**: `GPIO46` is pulled HIGH during audio playback to enable the NS4168 speaker amplifier;
  pulling it LOW during standby saves ~20mA and eliminates speaker hiss.
