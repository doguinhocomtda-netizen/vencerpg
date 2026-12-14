"""Monta tiras de sprite LPC (camadas recoloridas) para o Dojo v7.
Uso: python lpc_build.py <lpc_repo> <out_dir>
Cada item vira <id>.webp (camadas na frente do corpo) e, se houver, <id>_b.webp (atrás do corpo).
Tira: células de 128px; linhas = walk-down(9), walk-right(9), slash-right(6), hurt(6), spellcast-down(7).
"""
import json, os, sys, glob
from PIL import Image

REPO, OUT = sys.argv[1], sys.argv[2]
SS = os.path.join(REPO, "spritesheets")
PAL = os.path.join(REPO, "palette_definitions")
CELL = 128
ROWS = [("walk", 2, 9), ("walk", 3, 9), ("slash", 3, 6), ("hurt", 0, 6), ("spellcast", 2, 7)]
BASES = {"body": "light", "hair": "orange", "cloth": "white", "metal": "steel", "eye": "blue", "wood": None}
_pal = {}


def palette(mat):
    if mat not in _pal:
        f = os.path.join(PAL, mat, mat + "_ulpc.json")
        _pal[mat] = json.load(open(f)) if os.path.exists(f) else {}
        meta = os.path.join(PAL, mat, "meta_" + mat + ".json")
        if os.path.exists(meta):
            BASES[mat] = json.load(open(meta)).get("base", BASES.get(mat))
    return _pal[mat]


def hex2rgb(h):
    h = h.lstrip("#"); return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


def recolor(img, maps):
    if not maps: return img
    table = {}
    for mat, target in maps:
        p = palette(mat); base = BASES.get(mat)
        if not target or base not in p or target not in p or target == base: continue
        for a, b in zip(p[base], p[target]): table[hex2rgb(a)] = hex2rgb(b)
    if not table: return img
    px = img.load(); w, h = img.size
    keys = list(table.items())
    cache = {}
    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            if not a: continue
            k = (r, g, b)
            if k in cache: v = cache[k]
            else:
                v = None
                for (cr, cg, cb), tgt in keys:
                    if abs(cr - r) <= 1 and abs(cg - g) <= 1 and abs(cb - b) <= 1: v = tgt; break
                cache[k] = v
            if v: px[x, y] = (*v, a)
    return img


def pick_png(d, variant):
    if variant and os.path.exists(os.path.join(d, variant + ".png")): return os.path.join(d, variant + ".png")
    pngs = sorted(glob.glob(os.path.join(d, "*.png")))
    return pngs[0] if len(pngs) == 1 else None


def resolve(base, anim, variant, custom):
    b = os.path.join(SS, base)
    if custom:
        if not custom.startswith(anim): return None
        return pick_png(b, variant) if os.path.isdir(b) else None
    f = os.path.join(b, anim + ".png")
    if os.path.exists(f) and not variant: return f
    d = os.path.join(b, anim)
    if os.path.isdir(d):
        p = pick_png(d, variant)
        if p: return p
    if os.path.exists(f): return f
    return None


def strip_for(layers, maps, variant, subst):
    """layers: lista de (zPos, base, custom). Retorna (front, back) imagens."""
    W = max(n for _, _, n in ROWS) * CELL
    front = Image.new("RGBA", (W, CELL * len(ROWS))); back = front.copy(); got = [False, False]
    for z, base, custom in sorted(layers, key=lambda l: l[0]):
        for k, v in subst.items(): base = base.replace("${" + k + "}", v)
        target = back if z < 10 else front
        for ri, (anim, drow, n) in enumerate(ROWS):
            f = resolve(base, anim, variant, custom)
            if not f: continue
            img = recolor(Image.open(f).convert("RGBA"), maps)
            rows = 1 if anim == "hurt" and img.height < 128 else 4
            fs = img.height // rows
            r = 0 if rows == 1 else drow
            for i in range(n):
                if (i + 1) * fs > img.width: break
                fr = img.crop((i * fs, r * fs, (i + 1) * fs, (r + 1) * fs))
                off = (CELL - fs) // 2
                if fs > CELL: fr = fr.crop((-off, -off, -off + CELL, -off + CELL)); off = 0
                target.alpha_composite(fr, (i * CELL + off, ri * CELL + off))
                got[target is back] = True
    return (front if got[0] else None), (back if got[1] else None)


def layers_of(defp, bt="male"):
    d = json.load(open(os.path.join(REPO, "sheet_definitions", defp), encoding="utf-8"))
    out = []
    for k, l in d.items():
        if not k.startswith("layer_"): continue
        base = l.get(bt) or l.get("adult") or l.get("male")
        if not base: continue
        out.append((l.get("zPos", 50), base, l.get("custom_animation")))
    return out, d.get("credits", [])


CREDITS = {}


def build(id_, parts, maps=(), variant=None, bt="male"):
    """parts: lista de caminhos de definição (todas as camadas mescladas no mesmo item)."""
    layers = []
    for p in parts:
        pm = list(maps)
        if isinstance(p, dict): var = p.get("variant", variant); pm = [tuple(m) for m in p.get("maps", maps)]; p = p["p"]
        elif isinstance(p, tuple): p, var = p
        else: var = variant
        ls, cr = layers_of(p, bt)
        layers += [(z, b, c, var, pm) for z, b, c in ls]
        for c in cr: CREDITS[c.get("file", p)] = c
    W = max(n for _, _, n in ROWS) * CELL
    front = Image.new("RGBA", (W, CELL * len(ROWS))); back = front.copy(); fz = 0
    for z, b, c, var, pm in sorted(layers, key=lambda l: l[0]):
        f, bk = strip_for([(z, b, c)], pm, var, {"head": "female" if bt == "female" else "male"})
        if f: front.alpha_composite(f); fz = max(fz, z)
        if bk: back.alpha_composite(bk)
    res = {}
    for img, suf in ((front, ""), (back, "_b")):
        if img.getbbox():
            img.save(os.path.join(OUT, id_ + suf + ".webp"), "WEBP", lossless=True, quality=100, method=6)
            res[suf or "f"] = True
    return {"z": fz, **res}


if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    spec = json.load(open(sys.argv[3]))
    manifest = {}
    for it in spec:
        r = build(it["id"], [tuple(p) if isinstance(p, list) else p for p in it["parts"]], [tuple(m) for m in it.get("maps", [])], it.get("variant"), it.get("bt", "male"))
        r["z"] = it.get("z", r["z"])
        manifest[it["id"]] = r
        print(it["id"], r, flush=True)
    json.dump(manifest, open(os.path.join(OUT, "_manifest.json"), "w"), indent=0)
    json.dump(CREDITS, open(os.path.join(OUT, "_credits.json"), "w"), indent=1, ensure_ascii=False)
