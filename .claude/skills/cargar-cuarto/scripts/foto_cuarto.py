#!/usr/bin/env python3
"""Foto de cuarto para la web de Falco.
Uso: python3 falco_producto.py entrada salida.webp [--sin-tono] [--caja=x0,y0,x1,y1] [--ancho=898]
"""
import sys
from math import erf, sqrt
import numpy as np
from PIL import Image
from scipy import ndimage

W, H = 1200, 1000
CX, CY, R = 600, 420, 500
STOPS = [(0.0, (244, 239, 226)), (0.7, (235, 228, 209)), (1.0, (221, 212, 189))]
BAG_W, BAG_CX, BAG_BOTTOM = 898, 597, 843
SH_PEAK, SH_S0, SH_SIG = 0.22, 30.0, 40.0
SH_XL, SH_XR, SH_SIGX = 280, 920, 70.0
TONO_K = 0.13


def fondo():
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    t = np.clip(np.hypot(xx - CX, yy - CY) / R, 0, 1)
    out = np.zeros((H, W, 3), np.float32)
    for (t0, c0), (t1, c1) in zip(STOPS, STOPS[1:]):
        m = (t >= t0) & (t <= t1)
        k = ((t - t0) / (t1 - t0))[m][:, None]
        out[m] = np.array(c0) + (np.array(c1) - np.array(c0)) * k
    return out


def cargar(path):
    im = Image.open(path)
    has_alpha = im.mode in ("RGBA", "LA") or "transparency" in im.info
    rgba = np.asarray(im.convert("RGBA")).astype(np.float32)
    a = rgba[..., 3] / 255.0
    rgb = rgba[..., :3]
    if has_alpha and a.min() < 0.5:
        on_white = rgb * a[..., None] + 255 * (1 - a[..., None])
        sil = ndimage.binary_fill_holes(a > 0.8)
    else:
        on_white = rgb
        a = np.ones_like(a)
        sil = rgb.min(-1) < 240
        sil = ndimage.binary_closing(sil, iterations=3)
        sil = ndimage.binary_fill_holes(sil)
    lab, n = ndimage.label(sil)
    if n > 1:
        sizes = ndimage.sum(sil, lab, range(1, n + 1))
        sil = lab == (1 + int(np.argmax(sizes)))
    return rgb, a, on_white, sil


def tono(rgb):
    lum = (0.2126 * rgb[..., 0] + 0.7152 * rgb[..., 1] + 0.0722 * rgb[..., 2]) / 255
    return rgb * (1 - TONO_K * lum ** 2)[..., None]


def armar(src, dst, aplicar_tono=True, caja=None, ancho=BAG_W):
    rgb, a, on_white, sil = cargar(src)
    if caja:
        cx0, cy0, cx1, cy1 = caja
        m = np.zeros_like(sil)
        m[cy0:cy1 + 1, cx0:cx1 + 1] = True
        sil = sil & m
    ys, xs = np.where(sil)
    x0, x1, y0, y1 = xs.min(), xs.max(), ys.min(), ys.max()
    print(f"bolsa detectada: x {x0}-{x1}, y {y0}-{y1} (entrada {rgb.shape[1]}x{rgb.shape[0]})")
    pad = 60
    box = (max(0, x0 - pad), max(0, y0 - pad), min(rgb.shape[1], x1 + pad + 1), min(rgb.shape[0], y1 + pad + 1))
    s = ancho / (x1 - x0 + 1)
    if (y1 - y0 + 1) * s > BAG_BOTTOM - 40:
        sys.exit("la bolsa no entra de alto: es vertical, probá con --ancho=650")
    ox = BAG_CX - ((x0 + x1) / 2 - box[0]) * s
    oy = BAG_BOTTOM - (y1 + 1 - box[1]) * s
    nw, nh = round((box[2] - box[0]) * s), round((box[3] - box[1]) * s)

    def rs(arr, mode):
        img = Image.fromarray(arr[box[1]:box[3], box[0]:box[2]])
        return np.asarray(img.resize((nw, nh), mode)).astype(np.float32)

    rgb_s = rs(np.clip(rgb, 0, 255).astype(np.uint8), Image.LANCZOS)
    a_s = rs((a * 255).astype(np.uint8), Image.LANCZOS) / 255
    ow_s = rs(np.clip(on_white, 0, 255).astype(np.uint8), Image.LANCZOS)
    sil_s = rs((sil * 255).astype(np.uint8), Image.BILINEAR) / 255

    def place(arr, fill):
        canvas = np.full((H, W) + arr.shape[2:], fill, np.float32)
        px, py = int(round(ox)), int(round(oy))
        sx0, sy0 = max(0, -px), max(0, -py)
        dx0, dy0 = max(0, px), max(0, py)
        w_ = min(arr.shape[1] - sx0, W - dx0)
        h_ = min(arr.shape[0] - sy0, H - dy0)
        canvas[dy0:dy0 + h_, dx0:dx0 + w_] = arr[sy0:sy0 + h_, sx0:sx0 + w_]
        return canvas

    rgb_c = place(rgb_s, 255.0)
    a_c = np.clip(place(a_s, 0.0), 0, 1)
    ow_c = place(ow_s, 255.0)
    sil_c = place(sil_s, 0.0)
    if aplicar_tono:
        rgb_c = tono(rgb_c)

    bg = fondo()
    silb = sil_c > 0.5
    rows = np.arange(H)[:, None]
    bottom = np.where(silb.any(0), H - 1 - np.argmax(silb[::-1], 0), BAG_BOTTOM - 1)  # sin bolsa: la línea de base
    sdist = rows - bottom[None, :]
    v = np.exp(-0.5 * ((sdist - SH_S0) / SH_SIG) ** 2) * (sdist >= 0)
    phi = np.vectorize(lambda z: 0.5 * (1 + erf(z / sqrt(2))))
    xx = np.arange(W)
    k = ancho / BAG_W  # la sombra acompaña el ancho de la bolsa
    xl, xr, sx = BAG_CX - (BAG_CX - SH_XL) * k, BAG_CX + (SH_XR - BAG_CX) * k, SH_SIGX * k
    hx = phi((xx - xl) / sx) * phi((xr - xx) / sx)
    d_synth = ndimage.gaussian_filter(SH_PEAK * v * hx[None, :], 3)
    d_src = np.clip(1 - ow_c.mean(-1) / 255, 0, 1)   # sombra propia de la foto, sin halo blanco
    shadowed = bg * (1 - np.maximum(d_synth, d_src)[..., None])
    inside = ndimage.binary_dilation(silb, iterations=2)
    w_in = ndimage.gaussian_filter(inside.astype(np.float32), 0.8)
    bag_over = rgb_c * a_c[..., None] + shadowed * (1 - a_c[..., None])
    out = bag_over * w_in[..., None] + shadowed * (1 - w_in[..., None])
    Image.fromarray(np.clip(out + 0.5, 0, 255).astype(np.uint8)).save(dst, quality=90, method=6)


if __name__ == "__main__":
    args = [x for x in sys.argv[1:] if not x.startswith("--")]
    caja = next((tuple(int(v) for v in x.split("=", 1)[1].split(","))
                 for x in sys.argv[1:] if x.startswith("--caja=")), None)
    ancho = next((int(x.split("=", 1)[1]) for x in sys.argv[1:] if x.startswith("--ancho=")), BAG_W)
    armar(args[0], args[1], aplicar_tono="--sin-tono" not in sys.argv, caja=caja, ancho=ancho)
    print("ok", args[1])
