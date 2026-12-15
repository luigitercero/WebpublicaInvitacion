"""Ajusta las imágenes decorativas a la paleta elegante (azul marino, corinto, dorado).

- Rosas: el rojo brillante pasa a corinto (menos saturado y más profundo).
- Hojas: el verde pasa a un oliva apagado.
Trabaja sobre sitio/assets/img/*.webp generados por optimize.py (ejecutar después de él).
"""
import os
import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
IMG = os.path.join(ROOT, 'sitio', 'assets', 'img')
ROSAS = ('3baeb30f', '80183c70', '9b516896', 'a9d8b02b', 'ac98fda9', 'c2564ed8')


def rgb_to_hsv(rgb):
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    mx, mn = rgb.max(-1), rgb.min(-1)
    d = mx - mn
    h = np.zeros_like(mx)
    m = d > 1e-6
    rr = m & (mx == r); gg = m & (mx == g) & ~rr; bb = m & ~rr & ~gg
    h[rr] = ((g - b)[rr] / d[rr]) % 6
    h[gg] = (b - r)[gg] / d[gg] + 2
    h[bb] = (r - g)[bb] / d[bb] + 4
    h *= 60
    s = np.where(mx > 0, d / np.maximum(mx, 1e-6), 0)
    return h, s, mx


def hsv_to_rgb(h, s, v):
    c = v * s
    x = c * (1 - np.abs((h / 60) % 2 - 1))
    m = v - c
    z = np.zeros_like(h)
    k = (h // 60).astype(int) % 6
    r = np.choose(k, [c, x, z, z, x, c]); g = np.choose(k, [x, c, c, x, z, z]); b = np.choose(k, [z, z, x, c, c, x])
    return np.stack([r + m, g + m, b + m], -1)


def smooth(edge0, edge1, x):
    t = np.clip((x - edge0) / (edge1 - edge0), 0, 1)
    return t * t * (3 - 2 * t)


for f in sorted(os.listdir(IMG)):
    if not (f.startswith(ROSAS) and f.endswith('.webp')):
        continue
    p = os.path.join(IMG, f)
    im = Image.open(p).convert('RGBA')
    a = np.asarray(im, float) / 255
    rgb, alpha = a[..., :3], a[..., 3]
    h, s, v = rgb_to_hsv(rgb)

    # peso suave para no crear bordes duros
    red_dist = np.minimum(np.abs(h - 0), np.abs(h - 360))
    w_red = (1 - smooth(18, 32, red_dist)) * smooth(0.2, 0.4, s)
    w_green = (1 - smooth(55, 75, np.abs(h - 115))) * smooth(0.12, 0.3, s)

    # rojo -> corinto (#6E1A2B aprox: h 347, s .76, v .43)
    h_r = np.full_like(h, 348.0)
    s_r = np.clip(s * 0.8, 0, 0.82)
    v_r = v * 0.7
    # verde -> oliva apagado
    h_g = np.full_like(h, 78.0)
    s_g = s * 0.5
    v_g = v * 0.82

    out_red = hsv_to_rgb(h_r, s_r, v_r)
    out_green = hsv_to_rgb(h_g, s_g, v_g)
    res = rgb * (1 - w_red - w_green)[..., None] + out_red * w_red[..., None] + out_green * w_green[..., None]
    res = np.clip(res, 0, 1)
    Image.fromarray((np.dstack([res, alpha]) * 255).astype('uint8')).save(p, 'WEBP', quality=86, method=6)
    print('paleta:', f)
