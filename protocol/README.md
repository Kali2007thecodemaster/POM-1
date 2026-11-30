# POM-1 jar test protocol (separate page)

`index.html` is self-contained: open it in a browser. It shows the test bench in 3D and walks through the protocol step by step, with the full written protocol and a CSV log template below.

To rebuild it, generate `rig_mesh.js` with `cad/export_rig.py`, then replace `/*MESH*/` in `app.js` with that file's contents and `/*APP*/` in `shell.html` with the result.

When the repo is published with GitHub Pages, the page is at `/POM-1/protocol/`. It is not linked from the main site.
