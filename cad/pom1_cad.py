"""POM-1 printable enclosure, parametric CadQuery model.

Units: mm. CAD frame: Z up, -Y = front. Three.js site frame: (x, y_up, z_front) = (X, Z, -Y).
All positions match the site model (base y 0-4, chamber floor y 15, deck y 39-40.6, lid underside y 58).
"""
import math
import cadquery as cq

P = dict(
    W=120.0, R_OUT=3.5,                 # footprint, outer corner radius
    BASE_T=4.0, WALL=2.5, H_HOUSING=54.0, LID_T=3.2,
    CH_OUT=(104.0, 68.0), CH_WALL=2.0, CH_FLOOR=1.6, CH_Y0=15.0, CH_Y1=37.0,
    POST_XY=(47.0, 29.0), POST_D=8.0, INSERT_D=4.1, INSERT_DEPTH=6.5, M3_CLEAR=3.4,
    FAN_X=36.0, FAN=30.4, INLET_D=26.0,
    HOOK=dict(l=14.0, t=1.4, b=8.0, undercut=0.9, clear=0.15, lead_deg=30.0, ret_deg=45.0),
    WIN=(32.0, 18.0), POCKET=(40.0, 26.0, 2.0), WIN_Z3=27.5,
    USB=dict(z3=6.2, y=52.3, w=13.6, h=7.4, r=2.0),
)
H = P["HOOK"]
TOP_Y = P["BASE_T"] + P["H_HOUSING"]          # 58: housing rim = lid underside


def box3(wx, hy, dz, cx, cy, cz):
    """Box from site coords (x, y_up, z_front) -> CAD."""
    return cq.Workplane("XY").box(wx, dz, hy).translate((cx, -cz, cy))


def cyl3(r, y0, h, cx, cz):
    return cq.Workplane("XY").circle(r).extrude(h).translate((cx, -cz, y0))


def rrect(w, d, r, y0, h):
    return cq.Workplane("XY").rect(w, d).extrude(h).edges("|Z").fillet(r).translate((0, 0, y0))


# ---------------------------------------------------------------- base
def make_base():
    W, T = P["W"], P["BASE_T"]
    b = rrect(W, W, P["R_OUT"], 0, T)
    # hex intake grille under the fan, inside a 26 mm circle
    pitch, hd = 4.4, 3.4
    pts = []
    for j in range(-6, 7):
        for i in range(-6, 7):
            x = i * pitch + (pitch / 2 if j % 2 else 0)
            z = j * pitch * math.sqrt(3) / 2
            if math.hypot(x, z) + hd / 2 <= 15.0:
                pts.append((P["FAN_X"] + x, -z))
    b = b.cut(cq.Workplane("XY").pushPoints(pts).circle(hd / 2).extrude(T))
    # M3 through holes for the housing screws (button heads sit between the feet)
    b = b.cut(cq.Workplane("XY").pushPoints([(sx * 54, sy * 54) for sx in (-1, 1) for sy in (-1, 1)]).circle(P["M3_CLEAR"] / 2).extrude(T))
    # fan locating corners (fan 30 x 30 x 10, 0.2 mm clearance each side)
    f, c, L = P["FAN"] / 2, 1.6, 6.0
    for sx in (-1, 1):
        for sz in (-1, 1):
            cx, cz = P["FAN_X"] + sx * (f + c / 2), sz * (f + c / 2)
            b = b.union(box3(c, 5, L, cx, T + 2.5, sz * (f - L / 2 + c)))
            b = b.union(box3(L, 5, c, P["FAN_X"] + sx * (f - L / 2 + c), T + 2.5, cz))
    # chamber posts with heat-set inserts (chamber + carrier are clamped by M3 x 30 screws)
    ph = P["CH_Y0"] - T
    for sx in (-1, 1):
        for sz in (-1, 1):
            px, pz = sx * P["POST_XY"][0], sz * P["POST_XY"][1]
            b = b.union(cyl3(P["POST_D"] / 2, T, ph, px, pz))
            b = b.cut(cyl3(P["INSERT_D"] / 2, P["CH_Y0"] - P["INSERT_DEPTH"], P["INSERT_DEPTH"], px, pz))
    return b


# ---------------------------------------------------------------- sensor chamber
def make_chamber():
    (ow, od), wt, ft = P["CH_OUT"], P["CH_WALL"], P["CH_FLOOR"]
    y0, y1 = P["CH_Y0"], P["CH_Y1"]
    c = rrect(ow, od, 2.0, y0, y1 - y0)
    c = c.cut(rrect(ow - 2 * wt, od - 2 * wt, 0.6, y0 + ft, y1 - y0))
    # corner sleeves: M3 x 30 passes through deck + gasket + chamber into the base insert
    for sx in (-1, 1):
        for sz in (-1, 1):
            px, pz = sx * P["POST_XY"][0], sz * P["POST_XY"][1]
            c = c.union(cyl3(P["POST_D"] / 2, y0, y1 - y0, px, pz))
            c = c.cut(cyl3(P["M3_CLEAR"] / 2, y0, y1 - y0, px, pz))
    # inlet over the fan
    c = c.cut(cyl3(P["INLET_D"] / 2, y0, ft, P["FAN_X"], 0))
    # bosses for the two MQ modules and the BME688 breakout (2 mm high, M2.5 self-tapping pilot 2.2)
    bosses = [(mx + a, b) for mx in (-24, 24) for a in (-8.3, 8.3) for b in (-17.8, 17.8)] + [(-6.4, -10.5), (-6.4, 10.5)]
    for bx, bz in bosses:
        c = c.union(cyl3(3.0, y0 + ft, 2.0, bx, bz))
        c = c.cut(cyl3(1.1, y0 + ft - 0.6, 2.6, bx, bz))
    # outlet slots on the left wall, across the chamber from the inlet (7 mm wide: top edge bridges 7 mm)
    for z in (-21, -7, 7, 21):
        c = c.cut(box3(wt * 3, 14, 7, -ow / 2, 26.6, z))
    return c


# ---------------------------------------------------------------- housing
HOOKS = [  # (outward normal in site x/z, position along the wall in site coords)
    ((0, 1), (0, 0)),      # front, centred
    ((0, -1), (0, 0)),     # back, centred
    ((-1, 0), (0, -36)),   # left, clear of the exhaust slots
    ((1, 0), (0, -30)),    # right, clear of the USB-C cut-out
]
WIN_Y = (TOP_Y - H["l"] - 3.2, TOP_Y - H["l"] + 0.2)   # window band that the barb clicks into


def make_housing():
    W, wt, y0, h = P["W"], P["WALL"], P["BASE_T"], P["H_HOUSING"]
    hs = rrect(W, W, P["R_OUT"], y0, h).cut(rrect(W - 2 * wt, W - 2 * wt, 1.0, y0, h))
    # corner pillars (14 mm) with heat-set inserts from below
    for sx in (-1, 1):
        for sz in (-1, 1):
            hs = hs.union(box3(8, 14, 8, sx * 54, y0 + 7, sz * 54))
            hs = hs.cut(cyl3(P["INSERT_D"] / 2, y0, P["INSERT_DEPTH"], sx * 54, sz * 54))
    # exhaust: 5 vertical slots on the left wall, 16 on the front (kept 2.8 mm below the snap window)
    for k in range(5):
        hs = hs.cut(box3(wt * 3, 26, 5, -W / 2, 30, -24 + k * 12))
    for k in range(16):
        hs = hs.cut(box3(2.5, 22, wt * 3, -40 + k * 80 / 15, 27, W / 2))
    # USB-C cut-out for the DevKitC port (right wall)
    u = P["USB"]
    cut = (cq.Workplane("YZ").rect(u["w"], u["h"]).extrude(wt * 3).edges("|X").fillet(u["r"])
           .translate((W / 2 - wt * 1.5, -u["z3"], u["y"])))
    hs = hs.cut(cut)
    # snap windows
    wy0, wy1 = WIN_Y
    for (nx, nz), (tx, tz) in HOOKS:
        cx, cz = nx * (W / 2 - wt / 2) + tx, nz * (W / 2 - wt / 2) + tz
        wx, wz = (wt * 3, H["b"] + 2.4) if nx else (H["b"] + 2.4, wt * 3)
        hs = hs.cut(box3(wx, wy1 - wy0, wz, cx, (wy0 + wy1) / 2, cz))
    return hs


# ---------------------------------------------------------------- lid
def hook_solid(normal, tpos):
    """Cantilever snap hook hanging from the lid underside. Profile in (n outward, y up)."""
    n0 = P["W"] / 2 - P["WALL"] - H["clear"]          # beam outer face
    t, u = H["t"], H["undercut"]
    yr = TOP_Y - H["l"]                                # retention edge
    tip = yr - u / math.tan(math.radians(H["ret_deg"])) - 0.5 - u / math.tan(math.radians(H["lead_deg"]))
    prof = [(n0 - t, TOP_Y + 0.4), (n0, TOP_Y + 0.4), (n0, yr),
            (n0 + u, yr - u / math.tan(math.radians(H["ret_deg"]))),
            (n0 + u, yr - u / math.tan(math.radians(H["ret_deg"])) - 0.5),
            (n0, tip), (n0 - t, tip)]
    s = cq.Workplane("XY").polyline(prof).close().extrude(H["b"] / 2, both=True)
    s = s.rotate((0, 0, 0), (1, 0, 0), 90)              # profile y -> CAD Z
    nx, nz = normal
    ang = math.degrees(math.atan2(-nz, nx))            # CAD normal = (nx, -nz)
    s = s.rotate((0, 0, 0), (0, 0, 1), ang)
    return s.translate((tpos[0], -tpos[1], 0))


def make_lid():
    W, T = P["W"], P["LID_T"]
    lid = rrect(W, W, P["R_OUT"], TOP_Y, T)
    ww, wd = P["WIN"]
    lid = lid.cut(box3(ww, T, wd, 0, TOP_Y + T / 2, P["WIN_Z3"]).edges("|Z").fillet(1.5))
    pw, pd, ph = P["POCKET"]
    lid = lid.cut(box3(pw, ph, pd, 0, TOP_Y + ph / 2, P["WIN_Z3"]))
    for nrm, tpos in HOOKS:
        lid = lid.union(hook_solid(nrm, tpos))
    return lid


def build():
    return dict(base=make_base(), chamber=make_chamber(), housing=make_housing(), lid=make_lid())


if __name__ == "__main__":
    import time
    t = time.time()
    parts = build()
    for k, v in parts.items():
        s = v.val()
        print(k, "valid", s.isValid(), "vol %.1f cm3" % (s.Volume() / 1000), "bbox", [round(x, 2) for x in (s.BoundingBox().xmin, s.BoundingBox().xmax, s.BoundingBox().ymin, s.BoundingBox().ymax, s.BoundingBox().zmin, s.BoundingBox().zmax)])
    print("built in %.1fs" % (time.time() - t))
