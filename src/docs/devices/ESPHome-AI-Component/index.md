---
title: ESPHome AI Component (TensorFlow Lite Micro for ESP32)
date-published: 2026-12-13
type: misc
standard: global
board: esp32
project-url: https://github.com/nliaudat/esphome_ai_component
---

## What It Is

**This is not a device.** It is a set of ESPHome components that runs AI models on your own ESP32 board.

It is a new implementation of TensorFlow Lite Micro in ESPHome. Until now, ESPHome used TensorFlow Lite Micro for
wake words only, in `micro_wake_word`. With this component, you can also run models on images, audio, text and sensor
readings, and use the results in your automations. Everything runs on the board.

## Which Boards

It is made for ESP32 boards in general, with or without a camera. The limit is memory: a model must fit in the board's
flash and RAM. Small sensor models need little. Camera and audio models are best on a board with PSRAM, such as an
ESP32-S3.

## What You Can Run

| Input       | What the model does           | Component             |
| ----------- | ----------------------------- | --------------------- |
| Camera      | Classify a frame              | `tflite_camera`       |
| Camera      | Read a water or energy meter  | `meter_reader_tflite` |
| Image       | Classify an image             | `tflite_image`        |
| Image       | Detect objects                | `tflite_detection`    |
| Image       | Segment pixels                | `tflite_segmentation` |
| Image       | Estimate a pose               | `tflite_pose`         |
| Image       | Read a line of text           | `tflite_ctc`          |
| Audio       | Run an audio model            | `tflite_audio`        |
| Audio       | Detect a wake word            | `tflite_wake_word`    |
| Signal      | Process a waveform            | `tflite_waveform`     |
| Text        | Classify a command            | `tflite_text`         |
| Sensor data | Classify or estimate a value  | `tflite_tabular`      |
| Sensor data | Forecast a room's temperature | `tflite_forecast`     |

Some components are still waiting to be merged into ESPHome, and not all have been run on a device. The
[project page](https://github.com/nliaudat/esphome_ai_component) gives the state of each one.

## How to Use It

It needs ESPHome 2026.12.0 or newer. Add the repository to your configuration:

```yaml inline
external_components:
  - source: github://nliaudat/esphome_ai_component
```

Then declare the component for your task and give it a model: a local file, a `github://` path or a web address.

## Basic Configuration

This is a plain ESP32 board. Set `variant` to match yours.

```yaml file=config.yaml
```

## Example: Meter Reader

[`meter_reader_tflite`](https://github.com/nliaudat/esphome_ai_component/tree/main/components/meter_reader_tflite)
reads the digits of a water, gas or electricity meter with a camera. Add this to the basic configuration. The camera
pins are those of the AI-Thinker ESP32-CAM, so change them for another board.

```yaml file=meter-reader.yaml
```

Then point the camera at the meter and run the `set_crop_zones` action with one box per digit, as
`[[x1,y1,x2,y2],...]` in pixels of the 640x480 image. The boxes are not kept after a reboot, so put yours in
`initial_value` once they are right.
