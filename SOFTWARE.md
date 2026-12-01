# POM-1 software

POM-1 has no screen. It is a USB sensor: the ESP32-S3 reads the sensors and streams raw numbers, and the **browser app** on your computer does everything else: the baseline, the fingerprint, recognition, "not sure", teaching and accuracy testing. Retraining never needs a reflash.

```
 sensors ──I²C──► ESP32-S3 firmware ──USB-C serial, 115200 baud──► browser app (Web Serial)
                  reads, times the fan,          raw lines               baseline, features, model,
                  streams raw readings      ◄── commands B / N / F / X   teach, test, export
                                                                              │
                         Colab (once): OpenPOM ── smell words ───────────────►┘
                         Python (optional): deeper analysis of the exported CSV
```

| Part | Where | Job |
|---|---|---|
| Firmware | `firmware/` (to write) · Arduino-ESP32 | heater profile, fan timing, raw stream |
| App | [`app/index.html`](app/index.html) · one HTML file | everything a user sees |
| OpenPOM | Colab, once | descriptor words per taught scent |
| Analysis | Python, optional | shrinkage LDA, permutation tests, plots |

The app runs in Chrome or Edge on a computer (Web Serial is not in Firefox or Safari). It has a **demo mode** with simulated data, so you can try the whole flow before the hardware exists.

---

## 1. Serial protocol

One ASCII line per message, `\n`-terminated, 115200 baud.

**Device → app**

| Line | Meaning |
|---|---|
| `#POM1,<version>` | hello, sent at boot |
| `S,<STATE>,<ms_left>` | state change: `IDLE`, `BASELINE`, `PULSE`, `HOLD`, `FLUSH` |
| `R,<ms>,<g1>…<g10>,<rs3>,<rs135>,<T>,<RH>` | one raw reading per BME688 heater cycle: 10 gas resistances (Ω), MQ-3 and MQ-135 resistances (Ω), temperature (°C), humidity (%RH) |

**App → device**

| Command | Action |
|---|---|
| `B<ms>` | baseline: fan on for `<ms>`, keep streaming |
| `N<pulse_ms>,<hold_ms>` | sniff: fan on for the pulse, then off for the hold |
| `F<ms>` | flush: fan on for `<ms>` |
| `X` | stop: fan off, back to `IDLE` |

The device sends raw resistances, not features. All the maths lives in the app, where it can change without touching the firmware.

## 2. Firmware (ESP32-S3)

**Libraries:** Arduino-ESP32 core, Bosch *BME68x Sensor library*, `Adafruit_ADS1X15`.
**Bus:** I²C on SDA = GPIO8, SCL = GPIO9 (BME688 `0x77`, ADS1115 `0x48`).
**Fan:** GPIO4 through the AO3400 MOSFET.

A non-blocking state machine driven by `millis()`, never `delay()`:

```
IDLE ──B──► BASELINE (fan on, ms) ──► IDLE
IDLE ──N──► PULSE (fan on, pulse_ms) ──► HOLD (fan off, hold_ms) ──► IDLE
IDLE ──F──► FLUSH (fan on, ms) ──► IDLE          any state ──X──► IDLE
```

Each loop iteration does three things:
1. Read a serial command, if there is one.
2. When the BME688 finishes a heater cycle (parallel mode, 10 temperature steps), read the ADS1115 and print one `R,…` line.
3. On a state change, switch the fan and print an `S,…` line.

**MQ resistance from the ADS1115 voltage.** $R_L$ is the module's load resistor and $V_c = 5$ V. MQ-135's output goes through the 10 kΩ / 20 kΩ divider, so multiply its ADC voltage by $1.5$ first.

$$R_s = R_L\,\frac{V_c - V_\text{out}}{V_\text{out}}$$

## 3. The app's pipeline

**Baseline.** During `BASELINE`, take the per-channel median of the raw readings, $R_{0,i}$ for $i = 1, \dots, 12$. The median ignores the odd spike.

**Fingerprint of one sniff.** Average the last 3 readings of the `HOLD`, once the signal has levelled off, and take the log ratio to the baseline:

$$x_i = \ln\frac{\bar R_i}{R_{0,i}},\quad i = 1,\dots,12, \qquad \mathbf x = (x_1,\dots,x_{12},\ T,\ RH) \in \mathbb R^{14}$$

Gas sensors respond roughly as $R \propto C^{-\beta}$, so $\ln R$ is roughly linear in $\ln C$. Dividing by the baseline cancels multiplicative drift between sessions.

**Model** (fitted in the browser when you press *Train*):

$$\mu_j = \tfrac1N\sum_n x_{nj},\quad \sigma_j = \text{sd}(x_{\cdot j}),\quad z_j = \frac{x_j-\mu_j}{\sigma_j},\quad \mathbf c_k = \text{mean}\{\mathbf z_n : y_n = k\}$$

**Recognition and "not sure":**

$$d_k = \lVert \mathbf z - \mathbf c_k \rVert_2,\qquad \hat k = \arg\min_k d_k,\qquad \text{answer} = \begin{cases}\hat k & d_{\hat k} \le \tau\\ \text{not sure} & d_{\hat k} > \tau\end{cases}$$

- **The threshold $\tau$** is the 95th percentile of *leave-one-out* distances: each saved sniff against its own scent's centroid computed without that sniff. A sniff never counts as close to itself, so $\tau$ isn't too tight. Until every scent has at least 2 sniffs, there is no threshold.
- **The score shown** is a softmax over distances, $p_k \propto e^{-d_k^2/2}$. Treat it as a score, not a calibrated probability, until you've checked calibration on real data.

**Accuracy you can trust.** *Train* also runs leave-one-session-out: train on every other session, test on the held-out one, then rotate. It reports accuracy with a Wilson 95 % interval:

$$\frac{\hat p + \frac{z^2}{2n} \pm z\sqrt{\frac{\hat p(1-\hat p)}{n} + \frac{z^2}{4n^2}}}{1 + \frac{z^2}{n}},\quad z = 1.96$$

It also shows a confusion matrix, including the "not sure" column, next to chance ($1/K$). Splitting by session matters: sniffs from the same day share drift and sample batch, so a random split overstates accuracy.

**Storage.** Sniffs and the model stay in the browser on that computer (`localStorage`). **Export sniffs (.csv)** and **Export model (.json)** move them elsewhere; **Import model** loads one back.

## 4. Smell words (OpenPOM, once in Colab)

OpenPOM's `MPNNPOMModel` is a message-passing graph neural network trained on about 5,000 molecules. It maps a molecule's structure (a SMILES string) to scores for 138 odour descriptors, as independent sigmoid outputs. It needs a CUDA build of DGL, hence Colab.

1. Pick one signature molecule per taught scent: limonene for orange, 2-furfurylthiol for coffee, vanillin, menthol.
2. Run them through OpenPOM and keep the top 3 descriptors of each.
3. Paste them into the app's **Smell words** box, one line per scent, e.g. `coffee: roasted, nutty, bitter`.

Until then, the app shows placeholder words and marks them *(example words)*. The words describe the signature molecule, not the whole mixture the sensors measured. They are a label added after recognition.

## 5. Optional: deeper analysis in Python

Load the exported CSV with `pandas` and compare models inside a session-grouped cross-validation. The fifth model, shrinkage LDA, is the one to try first.
1. nearest centroid;
2. k-NN;
3. logistic regression;
4. RBF SVM;
5. **shrinkage LDA**: it accounts for the 10 strongly correlated BME heater steps, which Euclidean distance over-weights.

```python
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.discriminant_analysis import LinearDiscriminantAnalysis as LDA
from sklearn.model_selection import LeaveOneGroupOut, cross_val_score, permutation_test_score
clf = make_pipeline(StandardScaler(), LDA(solver="lsqr", shrinkage="auto"))
acc = cross_val_score(clf, X, y, groups=session, cv=LeaveOneGroupOut())
score, perm, p = permutation_test_score(clf, X, y, groups=session, cv=LeaveOneGroupOut(), n_permutations=1000)
```

If LDA wins clearly, the app's distance can switch to Mahalanobis with the shrunk covariance: one 14 × 14 matrix in the model JSON.

## 6. Build order

Each step is testable before the next:

1. **App in demo mode:** learn the flow with simulated data.
2. **I²C scan:** both sensors answer at `0x77` and `0x48`.
3. **Raw stream:** `R,…` lines at one per heater cycle; values stable in clean air.
4. **Commands:** `B`, `N`, `F`, `X` switch the fan and the states; the app's timer and progress bar follow.
5. **Baseline + sniff in the app:** the traces stay near 0 in clean air and drop when a coffee jar goes under the intake.
6. **Collect data** with the jar protocol ([`protocol/`](protocol/)): 30 sniffs per scent, at least 3 sessions.
7. **Train, read the held-out-session accuracy,** export the CSV and model.
8. **Colab:** add the OpenPOM words.
