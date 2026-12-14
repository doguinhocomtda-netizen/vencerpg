"""Spec das camadas do herói (Dojo v10): corpo masculino e feminino, mais opções de aparência.
Uso: python make_spec.py  → spec.json (lido por lpc_build.py)
Nomes: masculino sem prefixo (compatível com v7–v9); feminino com prefixo "f_" (corpo, cabeça, rosto, roupas).
Cabelos, barbas, armas, escudos, capas e chapéus usam o mesmo sprite nos dois corpos.
"""
import json
SKINS = ["light", "amber", "olive", "bronze", "brown", "black", "taupe", "lavender", "blue", "green"]
HAIRC = ["black", "dark_brown", "chestnut", "ginger", "blonde", "white", "red", "blue",
         "platinum", "gray", "pink", "purple", "green", "light_brown"]
BODYC = ["blue", "teal", "orange", "purple", "red", "slate", "green", "white"]
EYEC = ["brown", "blue", "green", "gray", "orange"]  # índice 0 = nomes antigos (sem sufixo)
HAIRS = {"curto": "short/hair_plain", "topete": "short/hair_swoop", "raspado": "bald/hair_buzzcut", "cacheado": "curly/hair_curly_short",
         "moicano": "bald/hair_shorthawk", "longo": "long/hair_long", "coque": "braids/hair_bangs_bun",
         # v10
         "rabo": "braids/hair_ponytail", "afro": "afro/hair_afro", "trancas": "braids/hair_braid", "chanel": "bob/hair_bob",
         "chiquinhas": "pigtails/hair_pigtails", "dread": "afro/hair_dreadlocks_long", "espetado": "spiky/hair_spiked",
         "ondulado": "long/hair_wavy", "pixie": "short/hair_pixie", "princesa": "xlong/hair_princess", "franja": "short/hair_bangs",
         "cachos": "curly/hair_curly_long", "coque_alto": "braids/hair_topknot_short", "twist": "afro/hair_twists_straight"}
FACES = {"normal": "face_neutral", "determinado": "face_angry", "feliz": "face_happy", "sereno": "face_closed",
         "surpreso": "face_shock", "corado": "face_blush"}
BEARDS = {"cavanhaque": "beards/beards_trimmed", "bigode": "mustaches/beards_mustache", "cheia": "beards/beards_beard"}
S = []


def add(id_, parts, maps=None, bt="male"):
    S.append({"id": id_, "parts": parts, **({"maps": maps} if maps else {}), **({"bt": bt} if bt != "male" else {})})


P = lambda p, maps=None, variant=None: {"p": p, **({"maps": maps} if maps else {}), **({"variant": variant} if variant else {})}
cl = lambda c: [["cloth", c]]
for bt, pre, head in (("male", "", "heads_human_male"), ("female", "f_", "heads_human_female")):
    for i, sk in enumerate(SKINS):
        add(f"{pre}body_{i}", ["body/body.json"], [["body", sk]], bt)
        add(f"{pre}head_{i}", [f"head/heads/human/{head}.json"], [["body", sk], ["eye", "brown"]], bt)
        for k, f in FACES.items():
            for e, ec in enumerate(EYEC):
                add(f"{pre}face_{k}_{i}" + (f"_e{e}" if e else ""), [f"head/faces/{f}.json"], [["body", sk], ["eye", ec]], bt)
    # roupas iniciais coloridas
    for i, c in enumerate(BODYC):
        add(f"{pre}o_camisa_{i}", [P("torso/shirts/shortsleeve/torso_clothes_tshirt.json", cl(c)), P("legs/pants/legs_pants.json", cl("navy")), P("feet/shoes/feet_shoes_basic.json", cl("brown"))], bt=bt)
        add(f"{pre}o_moletom_{i}", [P("torso/shirts/longsleeve/torso_clothes_longsleeve2.json", cl(c)), P("legs/pants/legs_pants2.json", cl("charcoal")), P("feet/shoes/feet_shoes_revised.json", cl("white"))], bt=bt)
        add(f"{pre}o_regata_{i}", [P("torso/shirts/sleeveless/torso_clothes_sleeveless2.json", cl(c)), P("legs/pants/legs_cuffed.json", cl("navy")), P("feet/shoes/feet_shoes_basic.json", cl("black"))], bt=bt)
    # acessórios de rosto (aparência, de graça)
    add(f"{pre}a_oculos", [P("headwear/accessories/glasses/facial_glasses.json", None, "black")], bt=bt)
    add(f"{pre}a_redondo", [P("headwear/accessories/glasses/facial_glasses_round.json", None, "gold")], bt=bt)
    add(f"{pre}a_sol", [P("headwear/accessories/glasses/facial_glasses_sunglasses.json", None, "sunglasses")], bt=bt)
    add(f"{pre}a_brincos", [P("headwear/accessories/earrings/facial_earrings_stud.json", None, "gold")], bt=bt)
    add(f"{pre}a_tapa_olho", [P("headwear/accessories/eyepatch/facial_eyepatch_left.json", None, "black")], bt=bt)
    add(f"{pre}a_monoculo", [P("headwear/accessories/monocle/facial_monocle_right.json", None, "gold")], bt=bt)

# só no corpo feminino: vestido e blusa com saia
BLOUSE = ["blue", "teal", "orange", "purple", "red", "gray", "green", "white"]
for i, c in enumerate(BODYC):
    add(f"f_o_vestido_{i}", [P("torso/dresses/dress_sash.json", None, c), P("feet/shoes/feet_shoes_basic.json", cl("black"))], bt="female")
    add(f"f_o_saia_{i}", [P("torso/shirts/torso_clothes_blouse.json", None, BLOUSE[i]), P("legs/skirts/legs_skirts_plain.json", cl("navy")), P("feet/shoes/feet_shoes_basic.json", cl("brown"))], bt="female")

for k, f in HAIRS.items():
    for i, c in enumerate(HAIRC):
        add(f"hair_{k}_{i}", [f"hair/{f}.json"], [["hair", c]])
for k, f in BEARDS.items():
    for i, c in enumerate(HAIRC):
        add(f"beard_{k}_{i}", [f"hair/{f}.json"], [["hair", c]])

# roupas da loja (masculino / feminino)
OUT = {
    "kimono": ([P("torso/shirts/longsleeve/torso_clothes_longsleeve2_vneck.json", cl("white")), P("legs/pants/legs_pants2.json", cl("white")), P("feet/feet_sandals.json", cl("brown"))], None),
    "terno": ([P("torso/shirts/longsleeve/torso_clothes_longsleeve2_buttoned.json", cl("white")), P("torso/jacket/torso_jacket_collared.json", None, "black"), P("legs/pants/legs_formal.json", cl("black")), P("feet/shoes/feet_shoes_revised.json", cl("black"))],
              [P("torso/shirts/longsleeve/torso_clothes_longsleeve2_cardigan.json", cl("black")), P("legs/pants/legs_formal.json", cl("black")), P("feet/shoes/feet_shoes_revised.json", cl("black"))]),
    "ninja": ([P("torso/shirts/longsleeve/torso_clothes_longsleeve2.json", cl("charcoal")), P("legs/pants/legs_pants2.json", cl("charcoal")), P("feet/boots/feet_boots_basic.json", cl("black"))], None),
    "manto_mago": ([P("torso/shirts/longsleeve/torso_clothes_longsleeve2.json", cl("purple")), P("torso/jacket/torso_jacket_collared.json", None, "purple"), P("legs/pants/legs_pants2.json", cl("navy")), P("feet/boots/feet_boots_basic.json", cl("brown"))],
                   [P("torso/shirts/torso_clothes_robe.json", None, "purple"), P("feet/boots/feet_boots_basic.json", cl("brown"))]),
    "armadura": ([P("torso/armour/torso_armour_plate.json"), P("arms/arms_armour.json"), P("legs/legs_armour.json"), P("feet/feet_armour.json")], None),
    "farda": ([P("torso/shirts/longsleeve/torso_clothes_longsleeve2_buttoned.json", cl("bluegray")), P("arms/shoulders/shoulders_epaulets.json", cl("yellow")), P("legs/pants/legs_formal.json", cl("navy")), P("feet/boots/feet_boots_basic.json", cl("black"))], None),
    "bombeiro": ([P("torso/jacket/torso_jacket_collared.json", None, "red"), P("legs/pants/legs_pants2.json", cl("tan")), P("feet/boots/feet_boots_basic.json", cl("black"))],
                 [P("torso/shirts/longsleeve/torso_clothes_longsleeve2_buttoned.json", cl("red")), P("legs/pants/legs_pants2.json", cl("tan")), P("feet/boots/feet_boots_basic.json", cl("black"))]),
    "toga": ([P("torso/shirts/longsleeve/torso_clothes_longsleeve2_buttoned.json", cl("white")), P("torso/jacket/torso_jacket_iverness.json", None, "black"), P("legs/pants/legs_formal.json", cl("black")), P("feet/shoes/feet_shoes_revised.json", cl("black"))],
             [P("torso/shirts/torso_clothes_robe.json", None, "black"), P("feet/shoes/feet_shoes_revised.json", cl("black"))]),
}
for k, (m, f) in OUT.items():
    add("o_" + k, m)
    add("f_o_" + k, f or m, bt="female")
# cabeça
add("h_bone", [P("headwear/hats/caps/hat_cap_leather.json", None, "blue")])
add("h_fones", [P("headwear/coverings/bandana/hat_bandana.json", cl("charcoal"))])
add("h_faixa_ninja", [P("headwear/coverings/bandana/hat_bandana.json", cl("red"))])
add("h_chapeu_mago", [P("headwear/hats/magic/hat_magic_wizard.json", None, "purple")])
add("h_elmo", [P("headwear/helmets/helmets/hat_helmet_armet.json")])
add("h_coroa", [P("headwear/hats/formal/hat_formal_crown.json", None, "crown_gold")])
add("h_quepe_pm", [P("headwear/hats/formal/hat_formal_bowler.json", None, "navy")])
add("h_capacete_bombeiro", [P("headwear/helmets/helmets/hat_helmet_morion.json", [["metal", "brass"]])])
add("h_capelo", [P("headwear/hats/formal/hat_formal_tophat.json", None, "black")])
add("h_louros", [P("headwear/hats/formal/hat_formal_tiara.json", None, "tiara_gold")])
# mão
add("w_livro", [P("weapons/sword/weapon_sword_dagger.json", None, "dagger")])
add("w_caneta", [P("weapons/polearm/weapon_polearm_spear.json", None, "steel")])
add("w_malhete", [P("weapons/blunt/weapon_blunt_mace.json", None, "mace")])
add("w_espada", [P("weapons/sword/weapon_sword_longsword.json")])
add("w_cajado", [P("weapons/magic/weapon_magic_gnarled.json")])
sh = lambda paint, trim: [P("weapons/shields/heater/shield_heater_revised_wood.json"), P("weapons/shields/heater/shield_heater_revised_paint.json", cl(paint)), P("weapons/shields/heater/shield_heater_revised_trim.json", [["metal", trim]])]
add("s_halteres", sh("charcoal", "iron"))
add("s_vade_mecum", sh("maroon", "gold"))
add("s_lanterna", sh("yellow", "brass"))
add("s_escudo", sh("blue", "steel"))
add("c_capa_vermelha", [P("torso/cape/cape_solid.json", cl("red"))])
add("c_capa_azul", [P("torso/cape/cape_solid.json", cl("navy"))])
add("c_capa_estrelas", [P("torso/cape/cape_solid.json", cl("purple")), P("torso/cape/cape_trim.json", cl("yellow"))])
add("c_capa_ouro", [P("torso/cape/cape_solid.json", cl("yellow")), P("torso/cape/cape_trim.json", cl("white"))])
json.dump(S, open("spec.json", "w"), indent=0)
print(len(S), "itens")
