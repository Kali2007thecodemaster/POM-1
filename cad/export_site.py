"""Write the CAD meshes as compact base64 for the website (site frame: x, y up, z front)."""
import base64, json
import numpy as np
import pom1_cad as C

S = 400.0  # quantisation: 1 unit = 1/400 mm
out = {}
for name, wp in C.build().items():
    v, f = wp.val().tessellate(0.1, 0.35)     # per-face vertices kept, so edges stay sharp after computeVertexNormals
    a = np.array([(p.x, p.z, -p.y) for p in v], dtype=np.float64)
    q = np.round(a * S).astype(np.int16)
    idx = np.array(f, dtype=np.uint32 if len(a) > 65535 else np.uint16).ravel()
    out[name] = {"p": base64.b64encode(q.tobytes()).decode(), "i": base64.b64encode(idx.tobytes()).decode(), "w": 32 if idx.dtype == np.uint32 else 16}
    print(name, len(a), "verts", len(f), "tris")
js = "const CAD_S = %g;\nconst CAD = %s;\n" % (S, json.dumps(out, separators=(",", ":")))
open("out/cad_mesh.js", "w").write(js)
print(round(len(js) / 1024), "KB")
