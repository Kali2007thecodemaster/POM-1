# POM-1 enclosure: printable CAD and checks

These are four PETG parts, printed with no supports on any bed of 220 × 220 mm or larger. The model is parametric: change a number in `pom1_cad.py`, run it again, and every file and check below is regenerated.

| File | What it is |
|---|---|
| `pom1_cad.py` | CadQuery model. All dimensions are in the `P` dictionary at the top |
| `analyze.py` | Exports the STL files and runs every check below, writing `out/report.json` |
| `export_site.py` | Writes the meshes the website's 3D model now uses (`out/cad_mesh.js`) |
| `template.py` | Writes the 1:1 drilling template for the carrier board |
| `out/stl/pom1_*.stl` | Print-ready parts, already in print orientation |
| `out/pom1_enclosure.step` | Assembly in its assembled positions, for any CAD tool |
| `out/carrier_drill_template.svg` | Print at 100 %, tape it to the perfboard and drill |

Run: `pip install cadquery trimesh rtree shapely scipy`, then `python3 analyze.py && python3 export_site.py && python3 template.py`.

![print plates](out/render_print_plates.png)

## Parts and print settings

PETG, 0.4 mm nozzle, 0.2 mm layers, 3 walls, 5 top and 5 bottom layers, 15 % gyroid infill, 240 °C nozzle, 80 °C bed. No supports. The masses below come from slicing the solid into 0.25 mm layers, keeping a 1.2 mm solid shell and counting the inside at 15 %.

| Part | Print orientation | Size (mm) | Mass | Filament | Longest bridge | Overhangs past 45° |
|---|---|---|---|---|---|---|
| Base | bottom face down | 120 × 120 × 15 | 31 g | 10.3 m | none | 0 mm² |
| Sensor chamber | floor down | 104 × 68 × 22 | 29 g | 9.4 m | 2.0 mm | 0 mm² |
| Housing | open bottom edge down | 120 × 120 × 54 | 73 g | 24.0 m | 4.1 mm (insert-hole roofs) | 6.9 mm² (top arc of the USB-C cut-out) |
| Snap lid | top face down, hooks up | 120 × 120 × 20 | 26 g | 8.5 m | none | 0 mm² |
| **Total** | | | **160 g** | **52 m** | | |

The thinnest wall anywhere, found by casting rays inward from 4,000 surface points, is 0.99 mm: the ribs between the intake holes and the floor under the pilot holes. That is above the 0.8 mm (2 × nozzle) minimum.

## Hardware to buy

| Qty | Item | Where |
|---|---|---|
| 8 | M3 brass heat-set inserts, Ø 4.6 × 5.7 mm (holes are Ø 4.1 × 6.5) | 4 in the base posts, 4 in the housing corners |
| 4 | M3 × 30 socket screws | through the carrier and chamber into the base, clamping the gasket |
| 4 | M3 × 8 button-head screws | from below, base into housing |
| 4 | M3 × 8 self-tapping screws (or M2.5 × 6) | MQ boards and BME688 onto the chamber bosses (Ø 2.2 pilot holes) |
| 4 | silicone bumpers, Ø 12.7 × 5.1 mm | under the base at (±46, ±46) |
| 1 | closed-cell foam strip, 3 × 3 mm | on the chamber rim, under the carrier |
| 1 | foam ring, Ø 30 / Ø 26, 1.5 mm | between the fan and the chamber floor, so no air bypasses the chamber |
| 1 | acrylic, 40 × 26 × 2 mm | lid window, glued into the pocket from inside |

The carrier perfboard grows to **104 × 88 mm**, so the OLED's front standoffs land on the board. In the earlier model they hung past its edge.

## Assembly order

1. Press the inserts in with a soldering iron at about 230 °C: four into the tops of the base posts, four into the housing corners from below.
2. Fan into its four corner locators on the base, label up. Lay the foam ring on the fan.
3. Screw the MQ-3, MQ-135 and BME688 boards onto the chamber bosses. Feed their leads up through the carrier holes.
4. Put the chamber on the base posts, the gasket on its rim and the carrier on top, then fit the four M3 × 30 screws. They clamp all three layers in one go.
5. Route the fan leads up the 5.5 mm channel between the chamber and the back wall, over to J4.
6. Lower the housing over everything and screw it from below with the four M3 × 8 button heads. The heads sit between the 5.1 mm feet.
7. Press the lid down until all four hooks click. To open it, push each barb in through its window with a fingernail.

## Checks

All the numbers are in `out/report.json`. Each item below states what was computed and what was assumed.

### Collisions
Every printed part was intersected with the others and with envelope boxes for the fan, MQ boards and caps, BME688, carrier, headers, ESP32, ADS1115, OLED, screws and a USB-C plug overmold (12.35 × 6.5 mm). **Nothing intersects.** The tightest clearances:

| Gap | mm |
|---|---|
| OLED glass to lid underside | 1.17 |
| MQ-135 cap to carrier underside | 1.8 |
| fan top to chamber floor (filled by the foam ring) | 1.0 |
| USB-C plug to cut-out, each side | 0.62 |
| carrier front edge to the front hook, hook fully deflected | 2.2 |

### Snap hooks (bending)
These are rectangular cantilevers, so the standard snap-fit equations apply. Length $l = 14$, thickness $t = 1.4$, width $b = 8$ (all mm). Each hook bends $y = 0.75$ mm as it passes the wall (0.9 mm barb minus 0.15 mm clearance).

$$\varepsilon = \frac{3}{2}\frac{y\,t}{l^2} = 0.80\,\%, \qquad P = \frac{b\,t^2 E\,\varepsilon}{6\,l} = 3.0\ \text{N per hook}\quad(E_\text{PETG}\approx 2.0\ \text{GPa})$$

The hooks are printed standing up, so bending pulls on the layer bonds. The strain is kept under an assumed 1.2 % limit for those bonds, which is well below PETG's yield strain of about 4 %. Mating force is $W = P\,\frac{\mu + \tan\alpha}{1-\mu\tan\alpha}$ with an assumed $\mu = 0.4$. The 30° lead-in gives **about 15 N to close** (all four hooks). The 45° retention face gives **about 28 N to pull off**: about 11 times the device's weight (about 2.5 N), so you can lift it by the lid and still open it by hand.

### Lid stiffness
For a central press on a simply supported square plate, $w = 0.0116\,\frac{P a^2}{D}$ with $D = \frac{E t^3}{12(1-\nu^2)}$ ($a = 115$, $t = 3.2$, $\nu = 0.38$). A 20 N press bends the lid 0.48 mm. It only reaches the OLED glass at about 49 N (about a 5 kg hand press). This ignores the window cut-out, so the real lid is a little softer.

### Weight, centre of gravity, tipping
Printed parts are 160 g, with the centre of mass taken from the layer slices. The electronics are about 97 g, an **estimate** from typical module weights. Total: **about 257 g**, with the centre of gravity 35.8 mm above the table and close to the centre.

$$\theta_\text{tip} = \arctan\frac{46}{35.8} = 52^\circ$$

So it won't fall over on any realistic slope. The weak case is a **sideways tug on the USB-C cable**: $F = \frac{m g\,(46 - x_{cg})}{h_\text{port}} \approx 1.9$ N tips it, and about 1.5 N slides it (silicone feet, $\mu \approx 0.6$ assumed). Plugging a USB-C cable in usually takes more force than that, so **hold the case when you plug in**, or use a right-angle cable.

### Air path
Air comes in under the base through 37 holes (336 mm²), the fan pushes it up through the Ø 26 mm inlet (531 mm²), across MQ-135 → BME688 → MQ-3, out four slots opposite the inlet (392 mm²) and through the housing vents (1,530 mm²). The base grille is the narrowest point.

- The 3010 fan moves 1.51 L/s in free air. Through these grilles, the effective flow is **assumed** to be 30–60 % of that: 0.45–0.91 L/s.
- The chamber holds 131 cm³, so 99 % of its air is replaced in $4.6\,V/Q$ = **0.7–1.3 s**. A clean-air flush of a few seconds is enough.

### Heat
The heaters draw at most 0.75 W (MQ-3) and 0.95 W (MQ-135), plus about 0.4 W for the ESP32.

- With the fan on, the air warms $\Delta T = \frac{P}{\dot m c_p} \approx$ 2–4 K.
- With the fan off, the case warms about 9 K, from natural convection with an assumed $h \approx 6$ W/m²K.

PETG softens around 70–80 °C, so the plastic is nowhere near its limit. The real effect is on the readings: **the BME688's temperature and humidity will read high**. Calibrate against an outside reference, or use only its gas channel.

### Cables
- The MQ leads rise 10 mm through holes 8 mm to the side. The bend radius is $\frac{d^2+h^2}{4d} = 5.1$ mm, above the roughly 3.9 mm minimum for 26 AWG hook-up wire (about 3 × the outside diameter).
- The OLED stays on the carrier, so **opening the lid moves no cable**.

### Not modelled
The following are rules of thumb, not simulations:
- warping of the 120 mm plates (use a brim if the corners lift);
- creep of the snap hooks if the lid stays closed for months;
- the fan's real pressure curve.

## Jar test rig

These two extra parts let POM-1 sniff a sealed jar. The step-by-step protocol, with a 3D walkthrough, is in [`protocol/`](../protocol/): a separate page, not linked from the website.

| Part | Print | Size | Mass (solid) | Notes |
|---|---|---|---|---|
| `pom1_rig_stand.stl` | plate down, no supports | 120 × 120 × 108.8 mm | ≤ 156 g | 3 walls with 45° diamond windows; the +x side is open so the jar slides in |
| `pom1_rig_coupler.stl` | disc down | Ø 69.5 × 13.6 mm | 12 g | replaces the jar's flat lid under the screw band; collar (Ø 37/31) lines up with the intake |

The rig dimensions assume a **250 mL regular-mouth jar, 98 mm from the table to the rim**. Measure your jar and edit `JAR` in `pom1_test_rig.py` before printing.

How the parts fit:
- The collar's bore (Ø 31) is wider than the intake grille field (Ø 30).
- The collar has 2.5 mm of clearance in the stand's slot.
- The band clears the stand plate by 3 mm.
- A 3 mm foam ring on the collar compresses 1.5 mm against the base.

How one sniff works:
- The fan pulls the jar's headspace out through the collar. Room air replaces it through four Ø 6 mm vents (113 mm²).
- Through those vents, the flow is about 0.28–0.48 L/s, *if* the fan can hold 10–30 Pa. The fan's real pressure curve is unknown, so measure it in the pilot run.
- Pulling three chamber volumes (0.39 L) then takes **0.8–1.4 s**.
- With about 220 mL of headspace, the chamber ends up at roughly **47 %** of the jar's concentration: $\frac{V_h}{V_p}\left(1-e^{-V_p/V_h}\right)$, assuming the jar air mixes evenly as it is drawn out.
- What matters is that every pulse is identical, not that the chamber reaches 100 %.

Numbers: `out/rig_report.json`. Rebuild the protocol page's meshes with `python3 export_rig.py`.
