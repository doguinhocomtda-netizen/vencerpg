"""Baixa tiles CC0 do Dungeon Crawl (crawl/tiles) e monta monstros, pets e cenários do Dojo v7.
Uso: python dcss_fetch.py <crawl.json> <cache_dir> <out_dir>"""
import json, os, sys, re, urllib.request
from PIL import Image

tree, CACHE, OUT = sys.argv[1], sys.argv[2], sys.argv[3]
ALL = [x["path"] for x in json.load(open(tree))["tree"] if x["path"].endswith(".png") and "/Nov-2015/" in x["path"]]
RAW = "https://raw.githubusercontent.com/crawl/tiles/master/"


def get(rel):
    full = next(p for p in ALL if p.endswith("Nov-2015/" + rel))
    dst = os.path.join(CACHE, rel.replace("/", "__"))
    if not os.path.exists(dst):
        urllib.request.urlretrieve(RAW + urllib.request.quote(full), dst)
    return Image.open(dst).convert("RGBA")


def fam(prefix):
    """primeiros tiles de uma família (ex.: dngn/floor/grass/grass)"""
    rx = re.compile(re.escape("Nov-2015/" + prefix) + r"[_-]?\d*\.png$")
    return sorted([p.split("Nov-2015/")[1] for p in ALL if rx.search(p)])


MON = {"hydra": "mon/dragons/hydra5.png", "golem": "mon/nonliving/iron_golem.png", "naga": "mon/greater_naga.png", "titan": "mon/titan.png",
       "lich": "mon/undead/ancient_lich.png", "spectre": "mon/undead/silent_spectre.png", "golden_dragon": "mon/dragons/golden_dragon.png",
       "ice_dragon": "mon/dragons/ice_dragon.png", "shadow_dragon": "mon/dragons/shadow_dragon.png", "juggernaut": "mon/juggernaut.png",
       "sphinx": "mon/sphinx.png", "ogre": "mon/two_headed_ogre.png", "troll": "mon/iron_troll.png", "fire_giant": "mon/fire_giant.png",
       "reaper": "mon/demons/reaper.png", "orb_eyes": "mon/eyes/great_orb_of_eyes.png", "fire_elemental": "mon/nonliving/fire_elemental.png",
       "earth_elemental": "mon/nonliving/earth_elemental.png", "death_knight": "mon/death_knight.png", "wyvern": "mon/dragons/wyvern.png",
       "eastern_dragon": "UNUSED/monsters/eastern_dragon.png"}
PETS = {"gato": "player/felids/cat6.png", "raposa": "mon/animals/jackal.png", "dragao": "UNUSED/monsters/forest_drake.png",
        "coruja": "UNUSED/monsters/raven.png", "cachorro": "UNUSED/monsters/war_dog.png", "pintinho": "UNUSED/monsters/giant_firefly.png",
        "pinguim": "mon/animals/polar_bear.png", "sapo": "mon/animals/giant_frog.png", "coelho": "mon/animals/quokka.png",
        "papagaio": "mon/animals/butterfly.png", "panda": "mon/animals/black_bear.png", "preguica": "mon/animals/snapping_turtle.png",
        "elefante": "mon/animals/elephant.png", "narval": "UNUSED/monsters/phoenix.png"}
SCENES = {"dojo": ("dngn/wall/relief_brown", "dngn/floor/sandstone_floor", None),
          "biblioteca": ("dngn/wall/brick_brown", "dngn/floor/marble_floor", None),
          "floresta": ("dngn/floor/grass/grass_flowers_yellow", "dngn/floor/grass/grass", "dngn/trees/tree1_yellow"),
          "praia": ("dngn/water/deep_water", "dngn/floor/sand", None),
          "quartel": ("dngn/wall/stone_gray", "dngn/floor/rect_gray", None),
          "castelo": ("dngn/wall/marble_wall", "dngn/floor/white_marble", None),
          "cosmos": ("dngn/wall/zot_blue", "dngn/floor/crystal_floor", None)}

if __name__ == "__main__":
    os.makedirs(CACHE, exist_ok=True)
    for sub in ("bosses", "pets", "scenes"): os.makedirs(os.path.join(OUT, sub), exist_ok=True)
    for k, rel in MON.items(): get(rel).save(os.path.join(OUT, "bosses", k + ".png")); print("mon", k)
    for k, rel in PETS.items(): get(rel).save(os.path.join(OUT, "pets", k + ".png")); print("pet", k)
    for k, (wall, floor, deco) in SCENES.items():
        W, H, wallRows = 12, 7, 4
        img = Image.new("RGBA", (W * 32, H * 32))
        wt = [get(f) for f in fam(wall)[:6]] or [get(wall + ".png")]
        ft = [get(f) for f in fam(floor)[:6]] or [get(floor + ".png")]
        for y in range(H):
            for x in range(W):
                src = wt if y < wallRows else ft
                img.alpha_composite(src[(x * 7 + y * 3) % len(src)], (x * 32, y * 32))
        if deco:
            dt = [get(f) for f in fam(deco)[:3]] or [get(deco + ".png")]
            for x in range(0, W, 2):
                img.alpha_composite(dt[x % len(dt)], (x * 32 + (16 if x % 4 else 0), (1 if x % 4 else 2) * 32))
        img.save(os.path.join(OUT, "scenes", k + ".png")); print("scene", k, len(wt), len(ft))
