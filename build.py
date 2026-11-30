"""Assemble index.html from src/. Run: python3 build.py"""
from pathlib import Path
s = Path('src')
page = (s / 'page.js').read_text().replace('/*DATA*/', (s / 'parts.js').read_text() + '\n' + (s / 'cables.js').read_text() + '\n' + (s / 'cad_mesh.js').read_text())
app = page + '\n' + (s / 'build3d.js').read_text()
Path('index.html').write_text((s / 'shell.html').read_text().replace('/*APP*/', app))
print('index.html written')
