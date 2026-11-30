# pom-1.

A DIY electronic nose that recognises scents and describes them in the words people use, built on [OpenPOM](https://github.com/BioMachineLearning/openpom).

This repo holds the project's one-page site: an interactive Three.js model of the device (explode/assemble, airflow, wiring, part details) that moves with the page as you scroll, plus hand-drawn sketches of how one sniff works.

**Status:** concept and build plan. The device has not been built or tested yet. Readouts on the site are made-up examples.

## Hardware (about $70.51 in bought parts)
ESP32-S3-DevKitC-1 · Bosch BME688 · MQ-3 · MQ-135 · ADS1115 · SH1106 1.3″ OLED · 3010 blower fan, in a 3D-printed PETG case with an acrylic lid.

## How it works
1. **Sniff** – the fan pulls air from a sample jar over the sensors.
2. **Read** – the readings become a 14-number fingerprint.
3. **Recognise** – the chip finds the closest learned fingerprint.
4. **Show** – the screen shows the scent and its OpenPOM smell words.

Training happens once on a laptop (scikit-learn + OpenPOM in Google Colab), then a small model file is copied onto the device.

## The site
- `index.html` – the built, self-contained page (open it directly or via GitHub Pages).
- `src/` – sources: `shell.html` (markup + CSS), `page.js` (content, scroll choreography, sketches), `build3d.js` (Three.js model), `parts.js` / `cables.js` (part and wiring data).
- `python3 build.py` – rebuilds `index.html` from `src/`.

Libraries load from jsDelivr: Three.js r147, Lenis, Rough.js, Rough Notation.

By [Juan Minkoa](https://juanminkoa.xyz), UofR Robotics Club.
