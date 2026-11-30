"""POM-1 jar test rig: a coupler that replaces the flat lid of a regular-mouth jar, and a stand that holds POM-1 over it.

Site frame for the rig (mm): table at y = 0, z toward the viewer. CAD frame: Z up, -Y = front (same mapping as pom1_cad.py).
Measure your jar and change JAR before printing: these defaults are a typical 250 mL (8 oz) regular-mouth jar.
"""
import math
import cadquery as cq
import pom1_cad as C

JAR = dict(h=98.0, body_d=72.0, lid_d=69.5, band_top=1.0, band_open_d=58.0)  # rim height, body, flat-lid disc, band lip above disc, band opening
RIG = dict(disc_t=2.0, gasket=0.8, collar_od=37.0, collar_id=31.0, foam=3.0, foam_comp=1.5,
           vents=4, vent_d=6.0, vent_r=22.0, plate_t=4.0, clear_over_band=3.0, wall=2.4, slot_d=42.0)
FEET = 5.1
GX = C.P["FAN_X"]                     # jar and collar sit under the intake grille

Y_DISC0 = JAR["h"] + RIG["gasket"]                         # disc underside (on the jar's sealing gasket)
Y_DISC1 = Y_DISC0 + RIG["disc_t"]
Y_PLATE0 = Y_DISC1 + JAR["band_top"] + RIG["clear_over_band"]
Y_PLATE1 = Y_PLATE0 + RIG["plate_t"]
Y_DEVICE = Y_PLATE1 + FEET                                 # POM-1 base underside, on its feet
Y_COLLAR1 = Y_DEVICE - (RIG["foam"] - RIG["foam_comp"])    # collar top; compressed foam fills the rest


def cyl(r, y0, h, x, z):
    return cq.Workplane("XY").circle(r).extrude(h).translate((x, -z, y0))


def make_coupler():
    d = cyl(JAR["lid_d"] / 2, Y_DISC0, RIG["disc_t"], GX, 0)
    d = d.union(cyl(RIG["collar_od"] / 2, Y_DISC0, Y_COLLAR1 - Y_DISC0, GX, 0))
    d = d.cut(cyl(RIG["collar_id"] / 2, Y_DISC0, Y_COLLAR1 - Y_DISC0, GX, 0))
    for k in range(RIG["vents"]):          # make-up air enters here while the fan pulls the headspace
        a = math.pi / 4 + k * 2 * math.pi / RIG["vents"]
        d = d.cut(cyl(RIG["vent_d"] / 2, Y_DISC0, RIG["disc_t"], GX + RIG["vent_r"] * math.cos(a), RIG["vent_r"] * math.sin(a)))
    return d


def make_stand():
    W, wt = C.P["W"], RIG["wall"]
    s = cq.Workplane("XY").rect(W, W).extrude(RIG["plate_t"]).edges("|Z").fillet(C.P["R_OUT"]).translate((0, 0, Y_PLATE0))
    # slot: the collar passes through, open to the +x side so the jar slides in
    slot = cq.Workplane("XY").circle(RIG["slot_d"] / 2).extrude(RIG["plate_t"]).translate((GX, 0, Y_PLATE0))
    slot = slot.union(cq.Workplane("XY").rect(W, RIG["slot_d"]).extrude(RIG["plate_t"]).translate((GX + W / 2, 0, Y_PLATE0)))
    s = s.cut(slot)
    # three legs-walls (back, front, left); right side open
    h = Y_PLATE0
    walls = [cq.Workplane("XY").rect(W, wt).extrude(h).translate((0, sy * (W / 2 - wt / 2), 0)) for sy in (-1, 1)]
    walls.append(cq.Workplane("XY").rect(wt, W).extrude(h).translate((-W / 2 + wt / 2, 0, 0)))
    for w in walls:
        s = s.union(w)
    # diamond windows: 45 degree sides print without supports in either orientation
    def diamond(cx, cz_h, size, axis):
        pts = [(0, -size), (size, 0), (0, size), (-size, 0)]
        wp = cq.Workplane("XZ" if axis == "y" else "YZ").polyline(pts).close().extrude(wt * 2, both=True)
        return wp.translate((cx, 0, cz_h) if axis == "y" else (0, cx, cz_h))
    for sy in (-1, 1):
        for cx in (-34, 0, 34):
            s = s.cut(diamond(cx, h / 2, 20, "y").translate((0, sy * (W / 2 - wt / 2), 0)))
    for cy in (-34, 0, 34):
        s = s.cut(diamond(cy, h / 2, 20, "x").translate((-W / 2 + wt / 2, 0, 0)))
    return s


def build():
    return dict(coupler=make_coupler(), stand=make_stand())


if __name__ == "__main__":
    for k, v in build().items():
        b = v.val().BoundingBox()
        print(k, v.val().isValid(), round(v.val().Volume() / 1000, 1), "cm3", [round(x, 1) for x in (b.xmin, b.xmax, b.ymin, b.ymax, b.zmin, b.zmax)])
    print("disc", Y_DISC0, "plate", Y_PLATE0, Y_PLATE1, "device", Y_DEVICE, "collar top", Y_COLLAR1)
