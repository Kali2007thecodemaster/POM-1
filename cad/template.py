"""1:1 drilling template for the 104 x 88 mm perfboard carrier (view from the top, front edge at the bottom)."""
M = 12
W, D, Z0 = 104, 88, -35          # board spans z -35 (back) .. 53 (front)
X = lambda x: x + W / 2 + M
Y = lambda z: z - Z0 + M
holes = [  # x, z, diameter, label
    *[(sx * 47, sz * 29, 3.4, "M3") for sx in (-1, 1) for sz in (-1, 1)],
    *[(sx * 15.6, z, 2.7, "M2.5") for sx in (-1, 1) for z in (15.2, 44.8)],
    (-42, 30, 6.0, "STEMMA QT"), (-28.5, -6, 6.0, "STEMMA QT"), (-33, -27, 4.0, "MQ-3 wires"), (33, -27, 4.0, "MQ-135 wires"),
]
refs = [  # dashed outlines for orientation: x, z, w, d, label
    (24, 0, 62.74, 25.4, "ESP32-S3-DevKitC-1 (female headers)"), (-42, 10, 17.8, 25.4, "ADS1115"),
    (0, 30, 35.4, 33.5, "OLED on 13.6 mm standoffs"), (0, 0, 100, 64, "chamber inside (gasket on the rim)"),
    (-24, -25, 9.9, 5.75, "J2"), (24, -25, 9.9, 5.75, "J3"), (44, -25, 7.4, 5.75, "J4"),
]
s = [f'<svg xmlns="http://www.w3.org/2000/svg" width="{W + 2 * M}mm" height="{D + 2 * M + 14}mm" viewBox="0 0 {W + 2 * M} {D + 2 * M + 14}" font-family="Helvetica, Arial, sans-serif">',
     f'<rect x="{M}" y="{M}" width="{W}" height="{D}" rx="1" fill="none" stroke="#000" stroke-width="0.3"/>',
     f'<text x="{M}" y="{M - 4}" font-size="3.2">POM-1 carrier drill template · 104 × 88 mm · print at 100 % · view from top, front edge down</text>']
for x, z, w, d, lab in refs:
    s.append(f'<rect x="{X(x - w / 2):.2f}" y="{Y(z - d / 2):.2f}" width="{w}" height="{d}" fill="none" stroke="#888" stroke-width="0.2" stroke-dasharray="1 0.8"/>')
    s.append(f'<text x="{X(x - w / 2) + 0.8:.2f}" y="{Y(z - d / 2) + 2.6:.2f}" font-size="1.9" fill="#777">{lab}</text>')
for x, z, dia, lab in holes:
    cx, cy = X(x), Y(z)
    s.append(f'<circle cx="{cx:.2f}" cy="{cy:.2f}" r="{dia / 2}" fill="none" stroke="#000" stroke-width="0.25"/>')
    s.append(f'<path d="M{cx - dia / 2 - 1.2:.2f} {cy:.2f}H{cx + dia / 2 + 1.2:.2f}M{cx:.2f} {cy - dia / 2 - 1.2:.2f}V{cy + dia / 2 + 1.2:.2f}" stroke="#000" stroke-width="0.15"/>')
    s.append(f'<text x="{cx + dia / 2 + 1.4:.2f}" y="{cy - 1:.2f}" font-size="1.9">Ø{dia} {lab}</text>')
yb = D + 2 * M + 4
s.append(f'<path d="M{M} {yb}h10" stroke="#000" stroke-width="0.4"/><path d="M{M} {yb - 1}v2M{M + 10} {yb - 1}v2" stroke="#000" stroke-width="0.3"/>')
s.append(f'<text x="{M + 12}" y="{yb + 1}" font-size="2.4">10 mm: check this with a ruler before drilling</text></svg>')
open("out/carrier_drill_template.svg", "w").write("\n".join(s))
print("ok")
