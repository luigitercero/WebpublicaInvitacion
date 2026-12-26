"""Aplica la textura de rosas en relieve (assets-fuente/textura-sobre-rosas.webp) a los sobres azules.

Para cada sobre usado en el diseño se recorta la parte visible del sprite de Canva y se le suma el
relieve de la textura (detalle de alta frecuencia) solo en el papel azul: se conservan la forma,
pliegues y sombras originales, y no se tocan el forro estampado, las rosas rojas ni el sello.
Genera sitio/assets/img/sobre-*.webp y _extract/envelope-overrides.json (lo usa build.mjs).
"""
import json, os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TEX = os.path.join(ROOT, 'assets-fuente', 'textura-sobre-rosas.webp')
ORIG = os.path.join(ROOT, '_extract', 'originals')
OUT = os.path.join(ROOT, 'sitio', 'assets', 'img')
SPRITES = ('d350850e', 'fa507e31', '3ccc0735', '541e6842')

GAIN = 0.75     # intensidad del relieve (suave, para no competir con las rosas rojas)
TINT = 0.22     # cuánto se acerca el color al de la textura
DENS = 2.0      # resolución de salida respecto al tamaño mostrado (retina)

tex_full = Image.open(TEX).convert('RGB')
# quitar el marco gris de la foto
tex_full = tex_full.crop((60, 95, 708, 1262))
# la foto de la textura es un sobre real: sus propios cortes y pliegues no deben pasar a nuestros sobres
FOLDS = [((8, 8), (312, 506)), ((312, 506), (322, 545)), ((322, 610), (38, 1098)),
         ((646, 4), (334, 522)), ((334, 522), (330, 545)), ((342, 642), (562, 1166))]
fold_mask = Image.new('L', tex_full.size, 0)
_d = ImageDraw.Draw(fold_mask)
for a, b in FOLDS:
    _d.line([a, b], fill=255, width=14)
_d.ellipse((295, 540, 350, 615), fill=255)   # muesca dorada del centro


def cover(img, w, h):
    s = max(w / img.width, h / img.height)
    r = img.resize((max(w, round(img.width * s)), max(h, round(img.height * s))), Image.LANCZOS)
    x, y = (r.width - w) // 2, (r.height - h) // 2
    return r.crop((x, y, x + w, y + h))


def texturize(region, key):
    w, h = region.size
    tex = tex_full if h >= w else tex_full.rotate(90, expand=True)
    tex = cover(tex, w, h)
    t = np.asarray(tex, float)
    tg = t.mean(2)
    blur = np.asarray(Image.fromarray(tg.astype('uint8')).filter(ImageFilter.GaussianBlur(max(3, w / 90))), float)
    detail = tg - blur                      # relieve de las rosas
    fm = fold_mask if h >= w else fold_mask.rotate(90, expand=True)
    fm = cover(fm, w, h).filter(ImageFilter.GaussianBlur(max(3, w / 90) * 1.5))
    detail *= 1 - np.clip(np.asarray(fm, float) / 255 * 3, 0, 1)
    tcol = np.asarray(tex.filter(ImageFilter.GaussianBlur(max(6, w / 25))), float)  # color suave

    o = np.asarray(region.convert('RGBA'), float)
    rgb, a = o[..., :3], o[..., 3]
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    lum = rgb.mean(2)
    # papel azul: opaco, oscuro y con predominio de azul (excluye forro, rosas, sello)
    navy = (a > 200) & (b > r + 12) & (lum < 110)
    mask = np.asarray(Image.fromarray((navy * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(1.2)), float) / 255

    # quitar las marcas de los cortes: líneas finas más claras que el papel a su alrededor
    soft = np.asarray(region.convert('RGB').filter(ImageFilter.MedianFilter(9)), float)
    excess = np.clip(lum - soft.mean(2) - 4, 0, None)
    pull = np.clip(excess / 14, 0, 1)[..., None] * mask[..., None]
    rgb = rgb * (1 - pull) + soft * pull

    tinted = rgb * (1 - TINT) + tcol * TINT
    out = tinted + detail[..., None] * GAIN * np.array([0.85, 0.95, 1.15])
    res = rgb * (1 - mask[..., None]) + out * mask[..., None]
    res = np.clip(res, 0, 255)
    return Image.fromarray(np.dstack([res, a]).astype('uint8'))


model = json.load(open(os.path.join(ROOT, '_extract', 'model.json')))
overrides = {}
n = 0
for pk, page in model['pages'].items():
    for sec in page['sections']:
        for it in sec['items']:
            if it['type'] != 'img' or it.get('clipDef') or not it.get('inner'):
                continue
            base = os.path.basename(it['src'])
            if not base.startswith(SPRITES):
                continue
            sprite = Image.open(os.path.join(ORIG, base)).convert('RGBA')
            inn = it['inner']
            f = sprite.width / inn['w']                     # px del sprite por px del diseño
            x0, y0 = -inn['x'] * f, -inn['y'] * f
            x1, y1 = x0 + it['w'] * f, y0 + it['h'] * f
            region = Image.new('RGBA', (round(x1 - x0), round(y1 - y0)), (0, 0, 0, 0))
            region.paste(sprite.crop((round(x0), round(y0), round(x1), round(y1))), (0, 0))
            # tamaño final según cómo se muestra
            tw, th = round(it['w'] * DENS), round(it['h'] * DENS)
            if region.width > tw:
                region = region.resize((tw, th), Image.LANCZOS)
            outimg = texturize(region, base)
            n += 1
            name = f'sobre-{pk}-{sec["id"][-4:]}-{it["z"]}.webp'
            outimg.save(os.path.join(OUT, name), 'WEBP', quality=86, method=6)
            overrides[f'{sec["id"]}|{it["z"]}'] = name
            print(name, outimg.size)

json.dump(overrides, open(os.path.join(ROOT, '_extract', 'envelope-overrides.json'), 'w'), indent=1)
print(n, 'sobres con textura')
