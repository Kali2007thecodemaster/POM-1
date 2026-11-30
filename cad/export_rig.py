import base64, json
import numpy as np
import pom1_cad as C, pom1_test_rig as R
S = 250.0
out = {}
parts = dict(C.build()); parts.update(R.build())
for name, wp in parts.items():
    v, f = wp.val().tessellate(0.12, 0.35)
    a = np.array([(p.x, p.z, -p.y) for p in v])
    if name in ("base", "chamber", "housing", "lid"):
        pass
    else:
        a[:, 1] -= R.Y_DISC0 if name == "coupler" else 0   # coupler: local y from its disc underside; stand: from the table
    q = np.round(a * S).astype(np.int16) if np.abs(a).max() * S < 32767 else None
    assert q is not None, name
    idx = np.array(f, dtype=np.uint16 if len(a) < 65536 else np.uint32).ravel()
    out[name] = {"p": base64.b64encode(q.tobytes()).decode(), "i": base64.b64encode(idx.tobytes()).decode(), "w": 16 if idx.dtype == np.uint16 else 32}
meta = {"Y_DISC0": R.Y_DISC0, "Y_PLATE1": R.Y_PLATE1, "Y_DEVICE": R.Y_DEVICE, "GX": R.GX, "JAR": R.JAR}
js = "const MS = %g;\nconst MESH = %s;\nconst RIG = %s;\n" % (S, json.dumps(out, separators=(",", ":")), json.dumps(meta))
open("out/rig_mesh.js", "w").write(js); print(round(len(js) / 1024), "KB")
