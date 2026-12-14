"""Monta o atlas de tiles do Vencerpg a partir do Dungeon Crawl Stone Soup (CC0, crawl/tiles).
Uso: python vr_tiles.py <tree.json> <cache_dir> <out_dir>
Saída: <out>/tiles.webp (32 px por célula, 16 colunas) + <out>/tiles.json {nome: índice}.
"""
import json, os, re, sys, urllib.request
from PIL import Image

TREE, CACHE, OUT = sys.argv[1], sys.argv[2], sys.argv[3]
os.makedirs(CACHE, exist_ok=True); os.makedirs(OUT, exist_ok=True)
ALL = [x["path"] for x in json.load(open(TREE, encoding="utf-8"))["tree"] if x["path"].endswith(".png") and "/Nov-2015/" in x["path"]]
RAW = "https://raw.githubusercontent.com/crawl/tiles/master/"


def fetch(full):
    rel = full.split("Nov-2015/")[1]
    dst = os.path.join(CACHE, rel.replace("/", "__"))
    if not os.path.exists(dst):
        urllib.request.urlretrieve(RAW + urllib.request.quote(full), dst)
    return Image.open(dst).convert("RGBA")


def family(prefix, n=4):
    rx = re.compile(re.escape("Nov-2015/" + prefix) + r"[_-]?\d*\.png$")
    got = sorted(p for p in ALL if rx.search(p))
    if not got:
        raise SystemExit("família não encontrada: " + prefix)
    return got[:n]


def one(rel):
    full = next((p for p in ALL if p.endswith("Nov-2015/" + rel)), None)
    if not full:
        raise SystemExit("tile não encontrado: " + rel)
    return full


# tema: (parede, piso, decoração de piso)
THEMES = {
    "atrio": ("dngn/wall/sandstone_wall", "dngn/floor/sandstone_floor"),
    "labirinto": ("dngn/wall/stone_gray", "dngn/floor/grey_dirt"),
    "cidadela": ("dngn/wall/marble_wall", "dngn/floor/white_marble"),
    "catacumbas": ("dngn/wall/catacombs", "dngn/floor/crypt"),
    "biblioteca": ("dngn/wall/brick_brown", "dngn/floor/marble_floor"),
    "fortaleza": ("dngn/wall/stone_black_marked", "dngn/floor/black_cobalt"),
    "jardins": ("dngn/wall/wall_vines", "dngn/floor/grass/grass"),
    "forja": ("dngn/wall/volcanic_wall", "dngn/floor/volcanic_floor"),
    "cristal": ("dngn/wall/crystal_wall", "dngn/floor/crystal_floor"),
    "gelo": ("dngn/wall/zot_blue", "dngn/floor/frozen"),
    "espelho": ("dngn/wall/stone2_gray", "dngn/floor/etched"),
    "torre": ("dngn/wall/vault", "dngn/floor/tomb"),
}
SINGLES = {
    "door_closed": "dngn/doors/closed_door.png", "door_open": "dngn/doors/open_door.png",
    "portal": "dngn/gateways/starry_portal.png", "portal_locked": "dngn/gateways/enter_zot_closed.png",
    "portal_open": "dngn/gateways/enter_zot_open.png", "arch": "dngn/gateways/stone_arch.png",
    "altar": "dngn/altars/shining_one.png", "altar_srs": "dngn/altars/sif_muna.png", "altar_dark": "dngn/altars/dithmenos.png",
    "fountain": "dngn/blue_fountain.png", "fountain_spark": "dngn/sparkling_fountain.png", "fountain_dry": "dngn/dry_fountain.png",
    "statue_hero": "dngn/statues/statue_ancient_hero.png", "statue_angel": "dngn/statues/statue_angel.png",
    "statue_sword": "dngn/statues/statue_sword.png", "statue_orb": "dngn/statues/statue_orb.png",
    "statue_wraith": "dngn/statues/statue_wraith.png", "statue_twins": "dngn/statues/statue_twins.png",
    "teleporter": "dngn/teleporter.png", "plate": "dngn/traps/pressure_plate.png",
    "sarcophagus": "dngn/vaults/sarcophagus_sealed.png", "golden_statue": "dngn/vaults/golden_statue_1.png",
    "book_cyan": "item/book/cyan.png", "book_brown": "item/book/dark_brown.png", "book_blue": "item/book/dark_blue.png",
    "deep_water": "dngn/water/deep_water.png", "shallow_water": "dngn/water/shallow_water.png",
}
DECOR = {"bones": ("dngn/floor/green_bones", 3), "column": ("dngn/statues/crumbled_column", 3),
         "tree": ("dngn/trees/tree1_yellow", 1), "tree_red": ("dngn/trees/tree2_red", 1)}

cells, names = [], {}


def add(name, img):
    if img.size != (32, 32):
        img = img.resize((32, 32), Image.NEAREST)
    names[name] = len(cells); cells.append(img)


for th, (wall, floor) in THEMES.items():
    for i, p in enumerate(family(wall, 4)):
        add(f"{th}_wall{i}", fetch(p))
    for i, p in enumerate(family(floor, 4)):
        add(f"{th}_floor{i}", fetch(p))
for k, rel in SINGLES.items():
    add(k, fetch(one(rel)))
for k, (pre, n) in DECOR.items():
    for i, p in enumerate(family(pre, n)):
        add(f"{k}{i}", fetch(p))

COLS = 16
rows = (len(cells) + COLS - 1) // COLS
atlas = Image.new("RGBA", (COLS * 32, rows * 32))
for i, im in enumerate(cells):
    atlas.paste(im, ((i % COLS) * 32, (i // COLS) * 32))
atlas.save(os.path.join(OUT, "tiles.webp"), lossless=True)
json.dump({"cols": COLS, "size": 32, "tiles": names}, open(os.path.join(OUT, "tiles.json"), "w", encoding="utf-8"), ensure_ascii=False)
print(len(cells), "tiles ->", OUT)
