"""Convierte las imágenes del sitio a WebP con un tamaño acorde a cómo se muestran."""
import json, os, shutil
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, '_extract', 'originals')
DST = os.path.join(ROOT, 'sitio', 'assets', 'img')
os.makedirs(SRC, exist_ok=True)

# mover originales fuera del sitio (una sola vez)
for f in os.listdir(DST):
    if f.lower().endswith(('.png', '.jpg', '.jpeg')):
        shutil.move(os.path.join(DST, f), os.path.join(SRC, f))

m = json.load(open(os.path.join(ROOT, '_extract', 'model.json')))
need = {}
for p in m['pages'].values():
    for s in p['sections']:
        for it in s['items']:
            if it['type'] != 'img':
                continue
            f = os.path.basename(it.get('local') or it['src'])
            w = (it.get('inner') or it)['w']; h = (it.get('inner') or it)['h']
            pw, ph = need.get(f, (0, 0))
            need[f] = (max(pw, w), max(ph, h))

before = after = 0
for f in os.listdir(SRC):
    src = os.path.join(SRC, f)
    out = os.path.join(DST, os.path.splitext(f)[0] + '.webp')
    im = Image.open(src)
    im.load()
    dw, dh = need.get(f, im.size)
    scale = min(1.0, 2.0 * max(dw / im.width, dh / im.height))  # 2x para pantallas retina
    if scale < 1:
        im = im.resize((max(1, round(im.width * scale)), max(1, round(im.height * scale))), Image.LANCZOS)
    if im.mode not in ('RGB', 'RGBA'):
        im = im.convert('RGBA')
    im.save(out, 'WEBP', quality=82, method=6)
    before += os.path.getsize(src); after += os.path.getsize(out)
print(f'{before/1e6:.1f} MB -> {after/1e6:.1f} MB')
