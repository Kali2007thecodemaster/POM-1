"""Export the test-rig parts and check them the same way as the enclosure."""
import json, math
import numpy as np, trimesh
from shapely.geometry import MultiPoint
import pom1_test_rig as R
import pom1_cad as C

RHO = 1.27
out = {}
for name, wp in R.build().items():
    v, f = wp.val().tessellate(0.05, 0.2)
    m = trimesh.Trimesh(np.array([(p.x, p.y, p.z) for p in v]), np.array(f), process=True)
    p = m.copy()
    if name == "stand":                      # plate on the bed, walls up
        p.apply_transform(trimesh.transformations.rotation_matrix(math.pi, (1, 0, 0)))
    p.apply_translation([-p.bounds[0][0] - p.extents[0] / 2, -p.bounds[0][1] - p.extents[1] / 2, -p.bounds[0][2]])
    p.export(f"out/stl/pom1_rig_{name}.stl")
    n, a, c = p.face_normals, p.area_faces, p.triangles_center
    off = c[:, 2] > 0.05
    flat = (n[:, 2] < -0.995) & off
    steep = (n[:, 2] < -math.cos(math.radians(45)) - 1e-3) & off & ~flat
    spans = []
    idx = np.where(flat)[0]
    if len(idx):
        adj = p.face_adjacency; keep = np.isin(adj, idx).all(axis=1)
        for comp in trimesh.graph.connected_components(adj[keep], nodes=idx, min_len=1):
            pts = p.vertices[p.faces[comp]].reshape(-1, 3)
            rect = MultiPoint([tuple(q[:2]) for q in pts]).minimum_rotated_rectangle
            xs, ys = rect.exterior.coords.xy
            spans.append(round(min(math.hypot(xs[i + 1] - xs[i], ys[i + 1] - ys[i]) for i in range(2)), 1))
    out[name] = {"size_mm": [round(float(x), 1) for x in p.extents], "overhang_mm2_past_45": round(float(a[steep].sum()), 1),
                 "longest_bridge_mm": max(spans) if spans else 0, "volume_cm3": round(m.volume / 1000, 1),
                 "mass_g_100pct": round(m.volume / 1000 * RHO, 0)}
# fit and flow
head = 250 - 30                                    # mL headspace with ~30 mL of sample, assumed
A = R.RIG["vents"] * math.pi * (R.RIG["vent_d"] / 2) ** 2
Q = lambda dp: 0.6 * A * 1e-6 * math.sqrt(2 * dp / 1.2) * 1000   # L/s through the make-up vents
V_ch = 131 / 1000
out["fit"] = {
    "collar_inner_vs_grille_field_mm": [R.RIG["collar_id"], 30.0],
    "vents_inside_band_opening": R.RIG["vent_r"] + R.RIG["vent_d"] / 2 < R.JAR["band_open_d"] / 2,
    "collar_to_slot_clearance_mm": (R.RIG["slot_d"] - R.RIG["collar_od"]) / 2,
    "band_to_plate_clearance_mm": R.RIG["clear_over_band"],
    "foam_compression_mm": R.RIG["foam_comp"],
    "device_base_height_mm": round(R.Y_DEVICE, 1),
}
pulse_V = 3 * V_ch                                 # pull three chamber volumes
frac = (head / 1000 / pulse_V) * (1 - math.exp(-pulse_V / (head / 1000)))
out["pulse"] = {
    "make_up_vent_area_mm2": round(A, 0),
    "flow_L_s_if_fan_holds_10_30_Pa": [round(Q(10), 2), round(Q(30), 2)],
    "pulse_volume_L": round(pulse_V, 2),
    "pulse_seconds": [round(pulse_V / Q(30), 1), round(pulse_V / Q(10), 1)],
    "headspace_mL_assumed": head,
    "chamber_concentration_vs_headspace": round(frac, 2),
}
json.dump(out, open("out/rig_report.json", "w"), indent=1)
print(json.dumps(out, indent=1))
