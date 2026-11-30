"""Export print files and run printability + physics checks for the POM-1 enclosure."""
import json, math, os
import numpy as np
import trimesh
import cadquery as cq
from scipy import ndimage
from shapely.geometry import MultiPoint
import pom1_cad as C

OUT = "out"
os.makedirs(OUT + "/stl", exist_ok=True)
RHO_PETG = 1.27          # g/cm3, typical PETG datasheet value
E_PETG = 2000.0          # MPa, typical PETG tensile modulus (datasheets 1.9-2.1 GPa)
NU = 0.38
MU = 0.4                 # PETG on PETG friction, assumed
G = 9.81
SHELL = 1.2              # mm: 3 perimeters x 0.4 / 5-6 layers x 0.2
INFILL = 0.15
FOOT_H = 5.1             # silicone bumper height, typical 12.7 x 5.1 mm
FEET = 46.0              # feet at (+-46, +-46)

parts = C.build()


def to_mesh(wp, tol=0.05, ang=0.2):
    v, f = wp.val().tessellate(tol, ang)
    return trimesh.Trimesh(np.array([(p.x, p.y, p.z) for p in v]), np.array(f), process=True)


# ---------- print orientation: rotation applied in CAD frame, then dropped to z = 0
ORIENT = {
    "base":    ("as modelled, bottom face on the bed", None),
    "chamber": ("floor on the bed", None),
    "housing": ("open bottom edge on the bed", None),
    "lid":     ("top face down on the bed, snap hooks pointing up", ((1, 0, 0), 180)),
}

meshes, printed = {}, {}
for name, wp in parts.items():
    m = to_mesh(wp)
    meshes[name] = m.copy()
    p = m.copy()
    rot = ORIENT[name][1]
    if rot:
        p.apply_transform(trimesh.transformations.rotation_matrix(math.radians(rot[1]), rot[0]))
    p.apply_translation([-p.bounds[0][0] - (p.extents[0] / 2), -p.bounds[0][1] - (p.extents[1] / 2), -p.bounds[0][2]])
    printed[name] = p
    p.export(f"{OUT}/stl/pom1_{name}.stl")

report = {}

# ---------- 1. printability: bed fit, overhangs, bridges, wall thickness
for name, p in printed.items():
    r = {"orientation": ORIENT[name][0], "size_mm": [round(x, 1) for x in p.extents], "fits_220_bed": bool(max(p.extents[:2]) <= 220 and p.extents[2] <= 250)}
    n, a, c = p.face_normals, p.area_faces, p.triangles_center
    off_bed = c[:, 2] > 0.05
    down = (n[:, 2] < -math.cos(math.radians(45))) & off_bed
    flat = (n[:, 2] < -0.995) & off_bed
    steep = down & ~flat
    r["overhang_area_mm2_beyond_45deg"] = round(float(a[steep].sum()), 1)
    # bridges: connected flat down-facing regions; span = shorter side of the minimum rotated rectangle
    spans = []
    idx = np.where(flat)[0]
    if len(idx):
        adj = p.face_adjacency
        keep = np.isin(adj, idx).all(axis=1)
        comps = trimesh.graph.connected_components(adj[keep], nodes=idx, min_len=1)
        for comp in comps:
            pts = p.vertices[p.faces[comp]].reshape(-1, 3)
            rect = MultiPoint([tuple(q[:2]) for q in pts]).minimum_rotated_rectangle
            xs, ys = rect.exterior.coords.xy
            e = [math.hypot(xs[i + 1] - xs[i], ys[i + 1] - ys[i]) for i in range(2)]
            spans.append((round(min(e), 1), round(max(e), 1), round(float(pts[:, 2].mean()), 1)))
    spans.sort(reverse=True)
    r["bridges"] = len(spans)
    r["longest_bridge_span_mm"] = spans[0][0] if spans else 0.0
    r["bridge_list_span_len_z"] = spans[:8]
    # wall thickness by inward ray casting
    pts, fi = trimesh.sample.sample_surface_even(p, 4000, seed=1)
    nrm = p.face_normals[fi]
    origins = pts - nrm * 0.01
    loc, ray_i, _ = p.ray.intersects_location(origins, -nrm, multiple_hits=False)
    d = np.linalg.norm(loc - origins[ray_i], axis=1)
    d = d[d > 0.05]
    r["wall_min_mm"] = round(float(d.min()), 2)
    r["wall_p1_mm"] = round(float(np.percentile(d, 1)), 2)
    dd = np.linalg.norm(loc - origins[ray_i], axis=1); ok = dd > 0.05
    thin = origins[ray_i][ok][dd[ok] < 1.0]
    r["thin_spots_under_1mm"] = [[round(float(x), 1) for x in q] for q in thin[:6]]
    report[name] = r
    print("printability", name, r, flush=True)

# ---------- 2. mass with shells + 15 % infill, from voxels (also gives the true centre of mass)
mass_parts = {}


def slice_polys(m, z):
    sec = m.section(plane_origin=[0, 0, z], plane_normal=[0, 0, 1])
    if sec is None:
        return None
    pl, T = sec.to_2D()
    polys = pl.polygons_full
    if not polys:
        return None
    from shapely.ops import unary_union
    u = unary_union(polys)
    # to_2D re-centres; shift back to world XY so slices line up
    from shapely import affinity
    return affinity.affine_transform(u, [T[0, 0], T[0, 1], T[1, 0], T[1, 1], T[0, 3], T[1, 3]])


for name, m in meshes.items():
    dz = 0.25
    zs = np.arange(m.bounds[0][2] + dz / 2, m.bounds[1][2], dz)
    sl = [slice_polys(m, z) for z in zs]
    k = int(round(1.0 / dz))                       # top/bottom skins ~ 1 mm
    shell_v = core_v = 0.0
    mom_s = np.zeros(3); mom_c = np.zeros(3)
    for i, (z, P_) in enumerate(zip(zs, sl)):
        if P_ is None or P_.is_empty:
            continue
        core = P_.buffer(-SHELL)
        for j in range(max(0, i - k), min(len(sl), i + k + 1)):
            if sl[j] is None:
                core = core.intersection(P_.buffer(0)).difference(P_); break
            core = core.intersection(sl[j].buffer(-SHELL))
        ca = core.area if not core.is_empty else 0.0
        sa = P_.area - ca
        shell_v += sa * dz; core_v += ca * dz
        cs = P_.centroid
        mom_s += np.array([cs.x, cs.y, z]) * P_.area * dz
        if ca:
            cc = core.centroid; mom_c += np.array([cc.x, cc.y, z]) * ca * dz
    eff = shell_v + INFILL * core_v
    grams = eff / 1000 * RHO_PETG
    # centre of mass: shell centroid approximated by full-slice centroid minus core share
    cg = (mom_s - (1 - INFILL) * mom_c) / eff if eff else m.center_mass
    mass_parts[name] = dict(g=grams, cg=np.array(cg))
    report[name]["volume_cm3_solid"] = round(float(m.volume / 1000), 1)
    report[name]["mass_g_printed"] = round(float(grams), 1)
    report[name]["mass_g_if_100pct"] = round(float(m.volume / 1000 * RHO_PETG), 1)
    report[name]["filament_m"] = round(float(grams / RHO_PETG * 1000 / (math.pi * 0.875 ** 2) / 1000), 2)
    print("mass", name, round(grams, 1), flush=True)


def s3(x, y, z):  # site -> CAD
    return np.array([x, -z, y])


# electronics: (name, grams [estimate], centre in site coords)
ELEC = [
    ("ESP32-S3-DevKitC-1", 10, s3(24, 51, 0)), ("3010 fan", 6, s3(36, 9, 0)),
    ("MQ-3 module", 8, s3(-24, 22, 3)), ("MQ-135 module", 9, s3(24, 24, 3)),
    ("BME688 breakout", 1.5, s3(0, 19.4, 0)), ("ADS1115 breakout", 2, s3(-42, 50, 10)),
    ("SH1106 OLED + standoffs", 8, s3(0, 52, 30)), ("Carrier board 104x88 + headers + parts", 32, s3(0, 42, 4)),
    ("Screws + heat-set inserts", 14, s3(0, 25, 0)), ("Acrylic window 40x26x2", 2.5, s3(0, 59, 27.5)),
    ("4 silicone feet", 4, s3(0, -2.5, 0)),
]
tot_m = sum(v["g"] for v in mass_parts.values()) + sum(e[1] for e in ELEC)
cg = (sum(v["g"] * v["cg"] for v in mass_parts.values()) + sum(e[1] * e[2] for e in ELEC)) / tot_m
h_cg = cg[2] + FOOT_H                     # height above the table
tip_angle = math.degrees(math.atan(FEET / h_cg))
usb_h = C.P["USB"]["y"] + FOOT_H
F_tip_usb = tot_m / 1000 * G * (FEET - cg[0]) / usb_h      # sideways pull at the USB port, pivot on the far feet... near feet
F_slide = 0.6 * tot_m / 1000 * G                            # silicone on wood/laminate, mu ~ 0.6 assumed
report["assembly"] = {
    "total_mass_g": round(tot_m, 0),
    "printed_mass_g": round(sum(v["g"] for v in mass_parts.values()), 0),
    "electronics_mass_g_estimate": round(sum(e[1] for e in ELEC), 0),
    "cg_site_xyz_mm": [round(cg[0], 1), round(cg[2], 1), round(-cg[1], 1)],
    "cg_height_above_table_mm": round(h_cg, 1),
    "tip_over_tilt_deg": round(tip_angle, 1),
    "usb_side_pull_to_tip_N": round(F_tip_usb, 2),
    "usb_side_pull_to_slide_N": round(F_slide, 2),
}

# ---------- 3. snap hooks (rectangular cantilever, Bayer/BASF snap-fit design formulas)
Hk = C.P["HOOK"]
y = Hk["undercut"] - Hk["clear"]                     # deflection needed to pass the wall
eps = 1.5 * y * Hk["t"] / Hk["l"] ** 2
P_def = Hk["b"] * Hk["t"] ** 2 * E_PETG * eps / (6 * Hk["l"])
mate = lambda a: P_def * (MU + math.tan(math.radians(a))) / (1 - MU * math.tan(math.radians(a)))
report["snap_hooks"] = {
    "count": 4, "length_mm": Hk["l"], "thickness_mm": Hk["t"], "width_mm": Hk["b"],
    "deflection_mm": round(y, 2), "peak_strain_pct": round(eps * 100, 2),
    "strain_limit_pct_assumed": 1.2,
    "deflection_force_N_each": round(P_def, 2),
    "insert_force_N_total": round(4 * mate(Hk["lead_deg"]), 1),
    "pull_off_force_N_total": round(4 * mate(Hk["ret_deg"]), 1),
    "note": "hooks are printed vertically, so bending loads the layer bond; strain kept under the assumed 1.2 % interlayer limit",
}

# ---------- 4. lid stiffness: central press on a simply supported square plate
a, t = C.P["W"] - 2 * C.P["WALL"], C.P["LID_T"]
D = E_PETG * t ** 3 / (12 * (1 - NU ** 2))
press = 20.0
w20 = 0.0116 * press * a ** 2 / D
oled_gap = C.TOP_Y - 56.83
report["lid_press"] = {"press_N": press, "centre_deflection_mm": round(w20, 2), "gap_to_oled_glass_mm": round(oled_gap, 2),
                       "press_to_touch_oled_N": round(oled_gap / w20 * press, 0),
                       "note": "window and pocket sit 27.5 mm off-centre; plate-with-hole stiffness loss ignored"}

# ---------- 5. air path and heat
grille = len([1 for _ in range(1)])
hex_holes = 0
pitch = 5.0
pitch = 4.4
for j in range(-6, 7):
    for i in range(-6, 7):
        x = i * pitch + (pitch / 2 if j % 2 else 0); z = j * pitch * math.sqrt(3) / 2
        if math.hypot(x, z) + 3.4 / 2 <= 15.0: hex_holes += 1
areas = {"base_intake_grille": hex_holes * math.pi * 1.7 ** 2, "chamber_inlet": math.pi * 13 ** 2,
         "chamber_outlets": 4 * 7 * 14, "housing_exhaust": 5 * 5 * 26 + 16 * 2.5 * 22}
V_ch = 100 * 64 * (C.P["CH_Y1"] - C.P["CH_Y0"] - C.P["CH_FLOOR"]) / 1000      # cm3
Q_free = 3.2 * 0.4719                                    # 3.2 CFM -> L/s
Q_eff = (0.3 * Q_free, 0.6 * Q_free)                     # assumed: grilles + chamber cost 40-70 % of free-air flow
P_heat_sniff = 0.75 + 0.95 + 0.4                         # MQ-3 + MQ-135 heaters (max) + ESP32 average, W
area_ext = (120 * 120 + 4 * 120 * 54) / 1e6              # m2 of housing skin
report["air_and_heat"] = {
    "areas_mm2": {k: round(v, 0) for k, v in areas.items()},
    "chamber_volume_cm3": round(V_ch, 0),
    "fan_free_air_L_s": round(Q_free, 2), "effective_flow_L_s_assumed": [round(q, 2) for q in Q_eff],
    "chamber_flush_time_99pct_s": [round(4.6 * V_ch / 1000 / q, 1) for q in Q_eff[::-1]],
    "air_temp_rise_fan_on_K": [round(P_heat_sniff / (q / 1000 * 1.2 * 1005), 1) for q in Q_eff[::-1]],
    "inside_rise_fan_off_K": round(P_heat_sniff / (6.0 * area_ext), 0),
    "note": "fan off, heat leaves by natural convection (h ~ 6 W/m2K assumed). PETG softens near 70-80 C, so this is far from a limit, but the BME688 temperature/humidity will read high.",
}

# ---------- 6. interference: printed parts against each other and against electronics envelopes
def ebox(wx, y0, y1, dz, cx, cz):
    return C.box3(wx, y1 - y0, dz, cx, (y0 + y1) / 2, cz)

ENV = {
    "fan": ebox(30, 4, 14, 30, C.P["FAN_X"], 0),
    "MQ-3 board": ebox(21, 18.6, 20.2, 40, -24, 0), "MQ-3 cap": C.cyl3(8.4, 20.2, 9.3, -24, 6),
    "MQ-135 board": ebox(21, 18.6, 20.2, 40, 24, 0), "MQ-135 cap": C.cyl3(9.0, 20.2, 17.0, 24, 6),
    "BME688": ebox(17.8, 18.6, 21.6, 25.4, 0, 0),
    "carrier board": ebox(104, 39.0, 40.6, 88, 0, 9),
    "female headers": ebox(56, 40.6, 49.1, 25.4, 24, 0),
    "ESP32 board": ebox(62.74, 49.1, 54.0, 25.4, 24, 0),
    "USB-C plug (12.35 x 6.5)": ebox(20, 52.3 - 3.25, 52.3 + 3.25, 12.35, 55.4 + 10, 6.2).edges("|X").fillet(1.5),
    "ADS1115": ebox(17.8, 49.1, 54.0, 25.4, -42, 10),
    "OLED board + glass": ebox(35.4, 54.2, 56.83, 33.5, 0, 30),
    "OLED standoffs": ebox(35.2, 40.6, 54.2, 33.2, 0, 30),
    "M3 x 30 heads": ebox(102, 40.6, 43.6, 66, 0, 0).cut(ebox(90, 40.6, 43.6, 54, 0, 0)),
}
hits = []
names = list(parts)
for i, a_ in enumerate(names):
    for b_ in names[i + 1:]:
        v = parts[a_].intersect(parts[b_]).val().Volume() if parts[a_].intersect(parts[b_]).vals() else 0
        if v > 0.01: hits.append((a_, b_, round(v, 2)))
for pn, pw in parts.items():
    for en, ew in ENV.items():
        inter = pw.intersect(ew)
        v = inter.val().Volume() if inter.vals() else 0
        if v > 0.01: hits.append((pn, en, round(v, 2)))
report["interference"] = hits or "none"

# clearances that matter
report["clearances_mm"] = {
    "MQ-135 cap top to carrier underside": round(39.0 - 37.2, 1),
    "OLED glass to lid underside": round(oled_gap, 2),
    "fan top to chamber floor (foam ring)": round(C.P["CH_Y0"] - 14.0, 1),
    "hook outer face to wall": Hk["clear"],
    "USB-C plug to cut-out, each side": round((C.P["USB"]["w"] - 12.35) / 2, 2),
    "carrier front edge to front hook at full deflection": round(C.P["W"] / 2 - C.P["WALL"] - C.P["HOOK"]["clear"] - C.P["HOOK"]["t"] - (C.P["HOOK"]["undercut"] - C.P["HOOK"]["clear"]) - 53.0, 2),
    "fan cable channel, chamber to housing wall": round(C.P["W"] / 2 - C.P["WALL"] - C.P["CH_OUT"][0] / 2, 1),
}
# cable bends: S-bend radius for an offset d over a rise h is (d^2 + h^2) / (4 d)
sb = lambda d, h: (d * d + h * h) / (4 * d)
report["cable_bends"] = {
    "MQ pins -> carrier pass-through (8 mm offset, 10 mm rise), radius mm": round(sb(8, 10), 1),
    "fan lead over carrier edge, radius mm (3 mm fillet on the corner)": 3.0,
    "26 AWG hook-up wire, 1.3 mm OD: static minimum ~ 3 x OD": 3.9,
    "OLED and lid": "OLED stays on the carrier, so opening the lid moves no cable",
    "MQ harness pass-through": "holes at (+-33, -27), inside the chamber and clear of the J2/J3 plugs",
}
json.dump(report, open(f"{OUT}/report.json", "w"), indent=1, default=lambda o: o.tolist() if hasattr(o, "tolist") else str(o))
for k, v in report.items():
    print(k, json.dumps(v, default=str)[:900])

# ---------- STEP assembly in CAD frame
asm = cq.Assembly()
for k, v in parts.items():
    asm.add(v, name=k)
asm.save(f"{OUT}/pom1_enclosure.step")
for k, m in meshes.items():
    m.export(f"{OUT}/asm_{k}.stl")
