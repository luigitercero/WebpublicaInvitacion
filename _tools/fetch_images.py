"""Descarga las imágenes del sitio de Canva (y copia las extraídas) a _extract/originals."""
import json, os, shutil, subprocess
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, '_extract', 'originals'); os.makedirs(OUT, exist_ok=True)
m = json.load(open(os.path.join(ROOT, '_extract', 'model.json')))
for p in m['pages'].values():
    for s in p['sections']:
        for it in s['items']:
            if it['type'] != 'img': continue
            if it.get('local'):
                src = os.path.join(ROOT, '_extract', it['local'])
                if it['local'].endswith(('.png', '.jpg', '.jpeg')): shutil.copy(src, OUT)
                else: shutil.copy(src, os.path.join(ROOT, 'sitio', 'assets', 'img'))
            elif it['src'].startswith('http'):
                fn = os.path.join(OUT, it['src'].split('/')[-1])
                if not os.path.exists(fn):
                    subprocess.run(['curl', '-sfL', '-A', 'Mozilla/5.0', '-e', 'https://gazelle-hlgd3t.my.canva.site/', '-o', fn, it['src']])
