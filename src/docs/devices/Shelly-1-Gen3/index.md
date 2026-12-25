---
title: Shelly 1 Gen3
date-published: 2026-12-01
type: relay
standard: global
board: esp32
---

![Shelly 1 Gen3](shelly-1-gen3.png "Shelly 1 Gen3")

The **Shelly 1 Gen3** is a smart relay equipped with **Dry Contacts** (potential-free).

⚠️ **Important Note:** This is the standard Shelly 1 Gen3 model. It **DOES NOT** feature Power
Metering (PM). Because it uses dry contacts, the relay is galvanically isolated from the power
supply, making it ideal for automating garage doors, gates, boilers, or switching different
voltages (AC or DC).

[Link on Shelly Website](https://www.shelly.com/fr/products/shelly-1-gen3-list)

### Pinout

| PIN    | Usage              |
|--------|--------------------|
| GPIO5  | Relay              |
| GPIO10 | Switch             |
| GPIO4  | Onboard Button     |
| GPIO19 | Onboard Status Led |

## ESPHome Configuration

Below is a complete ESPHome configuration for the Shelly 1 Gen3. It sets up the relay,
the external switch input, the internal device button, the status LED, and the internal
temperature sensor.

```yaml file=config.yaml
```
