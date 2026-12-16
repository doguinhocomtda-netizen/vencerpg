"""Gera variantes recoloridas das camadas do herói (assets/px/hero) para a loja v2.4.
Uso: python tools/recolor_items.py [--preview pasta]   (idempotente; só escreve camadas novas)
Modos: shift (gira o matiz, opcionalmente só numa faixa) e tint (pinta mantendo a luminância)."""
import os, sys
import numpy as np
from PIL import Image
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
H = os.path.join(ROOT, "assets", "px", "hero")

def rgb2hsv(a):
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    mx, mn = a.max(-1), a.min(-1); d = mx - mn
    h = np.zeros_like(mx); nz = d > 1e-6
    rc = nz & (mx == r); gc = nz & (mx == g) & ~rc; bc = nz & ~rc & ~gc
    h[rc] = ((g - b)[rc] / d[rc]) % 6; h[gc] = (b - r)[gc] / d[gc] + 2; h[bc] = (r - g)[bc] / d[bc] + 4
    s = np.where(mx > 1e-6, d / np.maximum(mx, 1e-6), 0)
    return h * 60.0, s, mx

def hsv2rgb(h, s, v):
    h = (h % 360) / 60.0; c = v * s; x = c * (1 - np.abs(h % 2 - 1)); m = v - c
    z = np.zeros_like(h); i = h.astype(int) % 6
    R = np.choose(i, [c, x, z, z, x, c]); G = np.choose(i, [x, c, c, x, z, z]); B = np.choose(i, [z, z, x, c, c, x])
    return np.stack([R + m, G + m, B + m], -1)

def circ(a, b): d = np.abs(a - b) % 360; return np.minimum(d, 360 - d)
def smooth(x, a, b): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)

def recolor(im, p):
    a = np.asarray(im.convert("RGBA"), dtype=np.float64) / 255.0
    h, s, v = rgb2hsv(a[..., :3]); nh, ns, nv = h.copy(), s.copy(), v.copy()
    w = np.ones_like(v)
    if p["mode"] == "shift":
        nh = h + p["dh"]; ns = np.clip(s * p.get("smul", 1) + p.get("sadd", 0) * (s > 0.12), 0, 1); nv = np.clip(v * p.get("vmul", 1), 0, 1)
        if "hc" in p: w = smooth(-circ(h, p["hc"][0]), -p["hc"][1] - 12, -p["hc"][1]) * (s > 0.18)
    else:  # tint
        nh = np.full_like(h, p["h"])
        ns = np.clip(p["s"] * (1.0 - p.get("shine", 0.3) * v), 0, 1)
        nv = np.clip((v ** p.get("gamma", 1.0)) * p.get("vmul", 1) + p.get("vadd", 0), 0, 1)
        if "smax" in p: w = 1 - smooth(s, p["smax"], p["smax"] + 0.12)
        if "hi" in p: w = w * (1 - smooth(v, p["hi"], p["hi"] + 0.2))
    out = hsv2rgb(nh, ns, nv)
    rgb = a[..., :3] * (1 - w[..., None]) + out * w[..., None]
    res = np.concatenate([rgb, a[..., 3:]], -1)
    return Image.fromarray((np.clip(res, 0, 1) * 255 + 0.5).astype(np.uint8), "RGBA")

# (id, slot, origem, parâmetros)
R = [
  ("kimono_negro", "body", "kimono", dict(mode="tint", h=235, s=0.12, vmul=0.30, vadd=0.04)),
  ("kimono_vermelho", "body", "kimono", dict(mode="tint", h=356, s=0.92, vmul=0.9, shine=0.12)),
  ("kimono_dourado", "body", "kimono", dict(mode="tint", h=43, s=0.78, vmul=0.98, shine=0.3)),
  ("terno_marinho", "body", "terno", dict(mode="tint", h=222, s=0.72, vmul=1.9, hi=0.55, shine=0.1)),
  ("terno_vinho", "body", "terno", dict(mode="tint", h=348, s=0.75, vmul=1.9, hi=0.55, shine=0.1)),
  ("ninja_vermelho", "body", "ninja", dict(mode="tint", h=355, s=0.8, vmul=2.1, shine=0.1)),
  ("ninja_branco", "body", "ninja", dict(mode="tint", h=210, s=0.07, vmul=2.6, vadd=0.1, shine=0)),
  ("manto_verde", "body", "manto_mago", dict(mode="shift", dh=-150, hc=(280, 70), smul=1.05)),
  ("manto_carmesim", "body", "manto_mago", dict(mode="shift", dh=80, hc=(280, 70), smul=1.1)),
  ("armadura_dourada", "body", "armadura", dict(mode="tint", h=45, s=0.9, gamma=0.7, vmul=1.15, shine=0.5)),
  ("armadura_negra", "body", "armadura", dict(mode="tint", h=265, s=0.28, vmul=0.36, shine=0.2)),
  ("chapeu_mago_rubi", "head", "chapeu_mago", dict(mode="shift", dh=85, hc=(280, 70), smul=1.1)),
  ("chapeu_mago_verde", "head", "chapeu_mago", dict(mode="shift", dh=-150, hc=(280, 70))),
  ("bone_vermelho", "head", "bone", dict(mode="shift", dh=140, hc=(220, 45))),
  ("bone_verde", "head", "bone", dict(mode="shift", dh=-100, hc=(220, 45))),
  ("faixa_azul", "head", "faixa_ninja", dict(mode="shift", dh=220, hc=(0, 40))),
  ("faixa_negra", "head", "faixa_ninja", dict(mode="tint", h=250, s=0.1, vmul=0.4, smax=2)),
  ("elmo_dourado", "head", "elmo", dict(mode="tint", h=45, s=0.9, gamma=0.7, vmul=1.15, shine=0.5)),
  ("capa_verde", "cape", "capa_vermelha", dict(mode="shift", dh=125, smul=0.9, vmul=0.95)),
  ("capa_roxa", "cape", "capa_vermelha", dict(mode="shift", dh=285, smul=0.95, vmul=1.1)),
  ("capa_preta", "cape", "capa_vermelha", dict(mode="tint", h=250, s=0.12, vmul=0.55)),
  ("capa_branca", "cape", "capa_vermelha", dict(mode="tint", h=40, s=0.07, vmul=2.0, vadd=0.1, shine=0)),
  ("capa_laranja", "cape", "capa_vermelha", dict(mode="shift", dh=28, smul=1.0, vmul=1.25)),
  ("espada_rubi", "hand", "espada", dict(mode="tint", h=352, s=0.85, vmul=1.0, smax=0.22, shine=0.3)),
  ("cajado_gelo", "hand", "cajado", dict(mode="shift", dh=165, smul=1.0, vmul=1.15)),
  ("escudo_dourado", "offhand", "escudo", dict(mode="shift", dh=-168, smul=1.1, sadd=0.1, vmul=1.1)),
  # v2.5: mais roupas
  ("kimono_azul", "body", "kimono", dict(mode="tint", h=215, s=0.75, vmul=0.95, shine=0.15)),
  ("kimono_verde", "body", "kimono", dict(mode="tint", h=140, s=0.6, vmul=0.9, shine=0.15)),
  ("kimono_rosa", "body", "kimono", dict(mode="tint", h=330, s=0.55, vmul=1.05, shine=0.15)),
  ("terno_cinza", "body", "terno", dict(mode="tint", h=215, s=0.08, vmul=2.2, hi=0.55, shine=0)),
  ("terno_branco", "body", "terno", dict(mode="tint", h=45, s=0.06, vmul=3.4, vadd=0.12, hi=0.7, shine=0)),
  ("terno_verde", "body", "terno", dict(mode="tint", h=150, s=0.6, vmul=1.9, hi=0.55, shine=0.1)),
  ("ninja_azul", "body", "ninja", dict(mode="tint", h=220, s=0.75, vmul=2.1, shine=0.1)),
  ("ninja_roxo", "body", "ninja", dict(mode="tint", h=275, s=0.6, vmul=2.1, shine=0.1)),
  ("manto_azul", "body", "manto_mago", dict(mode="shift", dh=-55, hc=(280, 70), smul=1.05)),
  ("manto_negro", "body", "manto_mago", dict(mode="tint", h=260, s=0.2, vmul=0.55, smax=2)),
  ("manto_dourado", "body", "manto_mago", dict(mode="shift", dh=125, hc=(280, 70), smul=1.1, vmul=1.25)),
  ("armadura_rubi", "body", "armadura", dict(mode="tint", h=355, s=0.75, gamma=0.8, vmul=1.05, shine=0.45)),
  ("armadura_esmeralda", "body", "armadura", dict(mode="tint", h=150, s=0.7, gamma=0.8, vmul=1.05, shine=0.45)),
  ("armadura_gelo", "body", "armadura", dict(mode="tint", h=195, s=0.45, gamma=0.75, vmul=1.2, shine=0.5)),
  ("elmo_negro", "head", "elmo", dict(mode="tint", h=260, s=0.25, vmul=0.4, shine=0.2)),
  ("elmo_rubi", "head", "elmo", dict(mode="tint", h=355, s=0.75, gamma=0.8, vmul=1.05, shine=0.45)),
  ("chapeu_mago_azul", "head", "chapeu_mago", dict(mode="shift", dh=-55, hc=(280, 70))),
  ("chapeu_mago_negro", "head", "chapeu_mago", dict(mode="tint", h=260, s=0.2, vmul=0.55, smax=2)),
  ("bone_preto", "head", "bone", dict(mode="tint", h=230, s=0.12, vmul=0.45, smax=2)),
  ("faixa_vermelha", "head", "faixa_ninja", dict(mode="shift", dh=0, hc=(0, 40), smul=1.2)),
  ("faixa_dourada", "head", "faixa_ninja", dict(mode="shift", dh=45, hc=(0, 40), smul=1.1, vmul=1.3)),
  ("capa_rosa", "cape", "capa_vermelha", dict(mode="shift", dh=320, smul=0.7, vmul=1.3)),
  ("capa_ciano", "cape", "capa_vermelha", dict(mode="shift", dh=180, smul=0.9, vmul=1.2)),
  ("capa_marinho", "cape", "capa_vermelha", dict(mode="shift", dh=225, smul=0.9, vmul=0.8)),
  ("espada_negra", "hand", "espada", dict(mode="tint", h=265, s=0.35, vmul=0.55, smax=0.22, shine=0.2)),
  ("espada_esmeralda", "hand", "espada", dict(mode="tint", h=145, s=0.8, vmul=1.0, smax=0.22, shine=0.3)),
  ("cajado_fogo", "hand", "cajado", dict(mode="shift", dh=-160, smul=1.1, vmul=1.15)),
  ("cajado_sombra", "hand", "cajado", dict(mode="tint", h=270, s=0.45, vmul=0.7, shine=0.2)),
  ("escudo_rubi", "offhand", "escudo", dict(mode="shift", dh=150, smul=1.1, vmul=1.0)),
  ("escudo_negro", "offhand", "escudo", dict(mode="tint", h=255, s=0.2, vmul=0.5, shine=0.2)),
]
PFX = {"body": ["o_", "f_o_"], "head": ["h_"], "cape": ["c_", "c_%s_b"], "hand": ["w_", "w_%s_b"], "offhand": ["s_", "s_%s_b"]}

def files(slot, name):
    out = []
    for p in PFX[slot]: out.append(p % name if "%s" in p else p + name)
    if slot == "body": return [p + name for p in ("o_", "f_o_")]
    if slot == "head": return ["h_" + name]
    pre = {"cape": "c_", "hand": "w_", "offhand": "s_"}[slot]
    return [pre + name, pre + name + "_b"]

def main():
    prev = sys.argv[sys.argv.index("--preview") + 1] if "--preview" in sys.argv else None
    n = 0
    for nid, slot, src, p in R:
        for fs, fd in zip(files(slot, src), files(slot, nid)):
            sp = os.path.join(H, fs + ".webp")
            if not os.path.exists(sp): continue
            recolor(Image.open(sp), p).save(os.path.join(H, fd + ".webp"), "WEBP", lossless=True, quality=100, method=3); n += 1
    print("camadas geradas:", n, "em", len(R), "peças")
    if prev:
        os.makedirs(prev, exist_ok=True)
        pick = lambda fs: [f for f in fs if os.path.exists(os.path.join(H, f + ".webp"))]
        cols = []
        for nid, slot, src, p in (R[26:] if '--new' in sys.argv else R):
            fr = ["body_1", "head_1", "face_normal_1"]
            names = files(slot, nid)
            lay = ([names[1]] if slot in ("cape", "hand", "offhand") and len(names) > 1 else [])
            lay += fr + (["f_o_camisa_0"] if False else [])
            if slot != "body": lay.append("o_camisa_0")
            if slot == "head": lay.append("hair_curto_1")
            lay.append(names[0])
            cols.append(lay)
        W = 6; rows = (len(cols) + W - 1) // W
        sh = Image.new("RGBA", (W * 128, rows * 128), (40, 50, 70, 255))
        for i, lay in enumerate(cols):
            c = Image.new("RGBA", (128, 128))
            for l in lay:
                f = os.path.join(H, l + ".webp")
                if os.path.exists(f): c.alpha_composite(Image.open(f).crop((0, 0, 128, 128)))
            sh.alpha_composite(c, ((i % W) * 128, (i // W) * 128))
        sh.crop((0, 0, sh.width, sh.height)).save(os.path.join(prev, "recolor.png"))
main()
