# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Static HTML/CSS/JS in one file, Three.js r147 (UMD from jsdelivr) and KaTeX (MathML output) from CDN. Published as a claude.ai artifact; no build step.

## Users

Two audiences, weighted equally:
- Graduate-admissions readers and recruiters (ML / quant), who want the research question, the method and the builder's role.
- Robotics-club members and makers, who want to know how it is built: parts, wiring, cost, firmware.

The site is read self-paced (desktop or phone) and also presented live (projected, stepped like slides with keys or a clicker).

## Product Purpose

POM-1 is a DIY electronic nose by Juan Minkoa (UofR Robotics Club). It turns a sniff into OpenPOM odor descriptors: a temperature-modulated BME688 plus MQ-3 and MQ-135 sensors, an ESP32-S3 that classifies on-device, and an offline notebook that maps each class's key molecules through OpenPOM (a replication of Lee et al., Science 2023). Success: a visitor understands what it does, how it is built, and how the pipeline works, in one page or one talk.

## Positioning

A cheap metal-oxide sensor array bridged to a published human odor-perception model (the Principal Odor Map), not a gas-alarm or a black-box vendor classifier.

## Operating Context

Built on a perfboard carrier inside a printed PETG housing; samples sniffed from a jar under the base intake; data collected over USB serial; training and OpenPOM run once in Colab; model exported as model.h and flashed.

## Capabilities and Constraints

- Hardware (11 parts, 4 cables): ESP32-S3-DevKitC-1, BME688 (Adafruit #5046), MQ-3 and MQ-135 (Waveshare), ADS1115, NMB 3010 fan, perfboard carrier with dividers and AO3400 fan switch, printed base/chamber/housing/snap lid. No screen: USB-C to a computer. Bought parts total $60.52 USD (single-unit listings, Nov 2026).
- Software: firmware streams raw readings over USB serial; a browser app (Web Serial) computes the 14-feature fingerprint, recognises with nearest centroid + a not-sure threshold, teaches and tests (leave-one-session-out); OpenPOM words from one Colab run.
- The project is a concept/build plan: there are no measured accuracy results yet. Readouts and confidences shown are sample data.

## Brand Commitments

Name: POM-1. Builder: Juan Minkoa. Visual reference volunteered by the user and binding (Nov 2026, replaces the earlier black line-art posters): a Monad-style light site: warm paper ground, soft serif headings, small monospaced body, black pill buttons, thin rounded hairline frames, soft pastel colour glows behind line drawings with coloured dots. Explicit asks: hyper-realistic model and animations, smooth scrolling, modern frame without glass, softer font and borders, Awwwards-level polish, a simple presentation, a pipeline a beginner understands, no formulas shown.

## Evidence on Hand

Sourced part listings and prices; Espressif J1/J3 pin tables; the Three.js model and wiring from the earlier POM-1 artifact. No results, benchmarks, testimonials or press: do not fabricate any.

## Product Principles

1. Show the mechanism, not adjectives: every claim is a part, a pin, a formula or a price with a source.
2. One build, two readings: the same page serves a self-paced reader and a live talk.
3. Honest status: concept and plan, not a finished product with results.
