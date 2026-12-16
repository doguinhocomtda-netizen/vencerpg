/* ==========================================================================
   Dojo da Memória v7 — arte em PIXEL ART
   Herói: camadas do Universal LPC Spritesheet Generator (CC-BY-SA 3.0 / GPL 3.0,
          créditos em CREDITOS.md), recoloridas e recortadas em tiras pelo
          tools/lpc_build.py → assets/px/hero/*.webp (células de 128px, 9×5):
          linha 0 andar (frente) · 1 andar (lado) · 2 golpe (lado) · 3 dano/queda · 4 magia.
   Chefes, companheiros e cenários: Dungeon Crawl Stone Soup tiles (CC0).
   Ícones de itens: 7Soul "496 pixel art icons" (CC0).
   API compatível com a v6 (window.Art / window.Avatar).
   ========================================================================== */
window.Art = window.Avatar = (() => {
  const P = "assets/px/";
  const url = p => (window.GAME_ASSETS && window.GAME_ASSETS[p]) || p;
  const L = n => url(P + "hero/" + n + ".webp");

  // Valores guardados no save (v5/v6) — mantidos para compatibilidade; o índice escolhe a camada pixel.
  // v10: +4 tons de pele (2 naturais e 2 fantasia), +6 cores de cabelo, cor dos olhos, acessórios e corpo feminino
  const SKINS = ["#FBE0CC", "#F3C49B", "#DDA06F", "#B8723F", "#8E5232", "#62391F", "#C9A086", "#C8B6E2", "#7FA7D9", "#8FBF7F"];
  const HAIRC = ["#2A1E1B", "#5A3420", "#8A5530", "#C77A3A", "#E8C26A", "#EDEBE6", "#E5484D", "#3B82F6", "#F4ECD2", "#9CA3AF", "#F472B6", "#9333EA", "#22C55E", "#A0703F"];
  const BODYC = ["#3B82F6", "#14B8A6", "#F59E0B", "#8B5CF6", "#EF4462", "#475569", "#22C55E", "#F8FAFC"];
  const SKIN_SW = ["#F9D5BA", "#E0A97C", "#C58E5E", "#A86B3C", "#7A4A2A", "#4A2E1D", "#B98B72", "#BFA8E0", "#7DA2D6", "#86B776"];
  const EYEC = ["#6B4226", "#3B82F6", "#16A34A", "#94A3B8", "#D97706"];
  const EYEC_N = ["Castanhos", "Azuis", "Verdes", "Cinza", "Âmbar"];
  const GENDERS = [["m", "Masculino"], ["f", "Feminino"]];
  const ACCS = [["nenhum", "Nenhum"], ["oculos", "Óculos"], ["redondo", "Óculos redondos"], ["sol", "Óculos escuros"], ["brincos", "Brincos"], ["tapa_olho", "Tapa-olho"], ["monoculo", "Monóculo"]];
  const HAIRS = [["curto", "Curto"], ["topete", "Topete"], ["raspado", "Raspado"], ["cacheado", "Cacheado"], ["moicano", "Moicano"], ["longo", "Longo"], ["coque", "Coque"], ["careca", "Careca"],
    ["rabo", "Rabo de cavalo"], ["afro", "Black power"], ["trancas", "Trança"], ["chanel", "Chanel"], ["chiquinhas", "Maria-chiquinha"], ["dread", "Dreads"], ["espetado", "Espetado"],
    ["ondulado", "Ondulado"], ["pixie", "Pixie"], ["princesa", "Bem longo"], ["franja", "Franja"], ["cachos", "Cachos longos"], ["coque_alto", "Coque alto"], ["twist", "Twists"]];
  const EYES = [["normal", "Normal"], ["determinado", "Determinado"], ["feliz", "Feliz"], ["sereno", "Sereno"], ["surpreso", "Surpreso"], ["corado", "Corado"]];
  const BEARDS = [["nenhuma", "Sem barba"], ["cavanhaque", "Cavanhaque"], ["bigode", "Bigode"], ["cheia", "Barba cheia"]];

  const R = { comum: "Comum", raro: "Raro", epico: "Épico", lendario: "Lendário" };
  const SLOTS = { body: "Roupa", head: "Cabeça", hand: "Arma", offhand: "Escudo", cape: "Capa", pet: "Companheiro", bg: "Cenário", aura: "Aura" };
  const ITEMS = [
    ["camisa", "body", "Camiseta e calça", "comum", 0], ["moletom", "body", "Moletom de estudo", "comum", 60],
    ["regata", "body", "Regata e calça", "comum", 0], ["vestido", "body", "Vestido", "comum", 0, { fem: 1 }], ["saia", "body", "Blusa e saia", "comum", 0, { fem: 1 }],
    ["kimono", "body", "Kimono do Dojo", "raro", 120], ["terno", "body", "Terno de advogado", "raro", 180],
    ["ninja", "body", "Traje ninja", "raro", 250], ["manto_mago", "body", "Manto do mnemonista", "epico", 350],
    ["armadura", "body", "Armadura de placas", "epico", 400],
    ["farda", "body", "Farda de Oficial (CFO)", "lendario", 0, { boss: "pmal" }],
    ["bombeiro", "body", "Farda de Bombeiro", "lendario", 0, { boss: "cbmal" }],
    ["toga", "body", "Beca de formatura", "lendario", 0, { boss: "tcc" }],

    ["bone", "head", "Boné de couro", "comum", 40], ["fones", "head", "Bandana de foco", "comum", 70],
    ["faixa_ninja", "head", "Faixa ninja", "comum", 60], ["chapeu_mago", "head", "Chapéu de mago", "epico", 220],
    ["elmo", "head", "Elmo de cavaleiro", "epico", 300], ["coroa", "head", "Coroa Ômega", "lendario", 800, { level: 20 }],
    ["quepe_pm", "head", "Chapéu de Oficial", "lendario", 0, { boss: "pmal" }],
    ["capacete_bombeiro", "head", "Capacete de Bombeiro", "lendario", 0, { boss: "cbmal" }],
    ["capelo", "head", "Cartola de formando", "lendario", 0, { boss: "tcc" }],
    ["louros", "head", "Diadema do atleta", "lendario", 0, { boss: "taf" }],

    ["livro", "hand", "Adaga do estudante", "comum", 30], ["caneta", "hand", "Lança-caneta", "raro", 90],
    ["malhete", "hand", "Maça do juiz", "raro", 150], ["espada", "hand", "Espada da disciplina", "raro", 200],
    ["cajado", "hand", "Cajado da memória", "epico", 260],

    ["halteres", "offhand", "Escudo de ferro", "comum", 60], ["vade_mecum", "offhand", "Escudo Vade Mecum", "comum", 80],
    ["lanterna", "offhand", "Escudo solar", "comum", 50], ["escudo", "offhand", "Escudo do foco", "raro", 150],

    ["capa_vermelha", "cape", "Capa vermelha", "raro", 120], ["capa_azul", "cape", "Capa azul", "raro", 120],
    ["capa_estrelas", "cape", "Capa real", "epico", 300],
    ["capa_ouro", "cape", "Capa dourada do atleta", "lendario", 0, { boss: "taf" }],

    ["gato", "pet", "Gato companheiro", "raro", 150], ["raposa", "pet", "Chacal astuto", "raro", 200],
    ["dragao", "pet", "Dragão da floresta", "epico", 600, { level: 10 }],
    ["coruja", "pet", "Corvo da memória", "lendario", 0, { boss: "memoria" }],
    ["cachorro", "pet", "Cão de guerra", "comum", 90], ["pintinho", "pet", "Vaga-lume", "comum", 70],
    ["pinguim", "pet", "Urso polar", "raro", 140], ["sapo", "pet", "Sapo zen", "comum", 80],
    ["coelho", "pet", "Quokka", "raro", 130], ["papagaio", "pet", "Borboleta", "raro", 160],
    ["panda", "pet", "Urso negro", "epico", 320], ["preguica", "pet", "Tartaruga (devagar e sempre)", "epico", 280],
    ["elefante", "pet", "Elefante (nunca esquece)", "epico", 380], ["narval", "pet", "Fênix lendária", "lendario", 0, { level: 25 }],

    ["dojo", "bg", "Dojo", "comum", 0], ["biblioteca", "bg", "Biblioteca", "comum", 80],
    ["floresta", "bg", "Floresta", "comum", 100], ["praia", "bg", "Praia", "raro", 120],
    ["quartel", "bg", "Quartel", "raro", 150], ["castelo", "bg", "Castelo", "raro", 200],
    ["cosmos", "bg", "Cristais", "epico", 400],

    /* v2.4: variantes recoloridas (tools/recolor_items.py); gold = peça épica vendida por ouro no Mercador */
    ["kimono_negro", "body", "Kimono da Sombra", "raro", 160], ["kimono_vermelho", "body", "Kimono Rubro", "raro", 160], ["kimono_dourado", "body", "Kimono do Mestre", "raro", 190],
    ["terno_marinho", "body", "Terno marinho", "raro", 190], ["terno_vinho", "body", "Terno vinho", "raro", 190],
    ["ninja_vermelho", "body", "Ninja carmesim", "raro", 260], ["ninja_branco", "body", "Ninja da neve", "raro", 260],
    ["manto_verde", "body", "Manto da floresta", "epico", 340, { gold: 1 }], ["manto_carmesim", "body", "Manto carmesim", "epico", 340, { gold: 1 }],
    ["armadura_dourada", "body", "Armadura solar", "epico", 450, { gold: 1 }], ["armadura_negra", "body", "Armadura da meia-noite", "epico", 450, { gold: 1 }],
    ["chapeu_mago_rubi", "head", "Chapéu de mago rubi", "raro", 200], ["chapeu_mago_verde", "head", "Chapéu do herbalista", "raro", 200],
    ["bone_vermelho", "head", "Boné de feltro rubi", "comum", 70], ["bone_verde", "head", "Boné de feltro esmeralda", "comum", 70],
    ["faixa_azul", "head", "Faixa ninja azul", "comum", 60], ["faixa_negra", "head", "Faixa da noite", "comum", 60],
    ["elmo_dourado", "head", "Elmo dourado", "epico", 380, { gold: 1 }],
    ["espada_rubi", "hand", "Espada de rubi", "epico", 300, { gold: 1 }], ["cajado_gelo", "hand", "Cajado de gelo", "epico", 320, { gold: 1 }],
    ["escudo_dourado", "offhand", "Escudo dourado", "epico", 280, { gold: 1 }],
    ["capa_verde", "cape", "Capa da floresta", "raro", 130], ["capa_roxa", "cape", "Capa violeta", "raro", 130], ["capa_preta", "cape", "Capa da noite", "raro", 140],
    ["capa_branca", "cape", "Capa de inverno", "raro", 140], ["capa_laranja", "cape", "Capa do pôr do sol", "raro", 130],
    /* v2.5: mais roupas no Guarda-roupa */
    ["kimono_azul", "body", "Kimono do Mar", "comum", 110], ["kimono_verde", "body", "Kimono do Bambu", "comum", 110], ["kimono_rosa", "body", "Kimono da Cerejeira", "raro", 150],
    ["terno_cinza", "body", "Terno grafite", "comum", 140], ["terno_branco", "body", "Terno branco de gala", "raro", 220], ["terno_verde", "body", "Terno esmeralda", "raro", 190],
    ["ninja_azul", "body", "Ninja da maré", "raro", 240], ["ninja_roxo", "body", "Ninja do crepúsculo", "raro", 240],
    ["manto_azul", "body", "Manto do oceano", "epico", 330, { gold: 1 }], ["manto_negro", "body", "Manto do necromante", "epico", 360, { gold: 1 }], ["manto_dourado", "body", "Manto de âmbar", "epico", 340, { gold: 1 }],
    ["armadura_rubi", "body", "Armadura rubra", "epico", 440, { gold: 1 }], ["armadura_esmeralda", "body", "Armadura de jade", "epico", 440, { gold: 1 }], ["armadura_gelo", "body", "Armadura de gelo", "lendario", 620, { gold: 1 }],
    ["elmo_negro", "head", "Elmo da meia-noite", "epico", 360, { gold: 1 }], ["elmo_rubi", "head", "Elmo rubro", "epico", 360, { gold: 1 }],
    ["chapeu_mago_azul", "head", "Chapéu do oceano", "raro", 190], ["chapeu_mago_negro", "head", "Chapéu do necromante", "raro", 210],
    ["bone_preto", "head", "Boné preto", "comum", 60], ["faixa_vermelha", "head", "Faixa rubra", "comum", 60], ["faixa_dourada", "head", "Faixa dourada", "raro", 110],
    ["capa_rosa", "cape", "Capa da aurora", "raro", 130], ["capa_ciano", "cape", "Capa da maré", "raro", 130], ["capa_marinho", "cape", "Capa marinha", "raro", 130],
    ["espada_negra", "hand", "Espada sombria", "epico", 310, { gold: 1 }], ["espada_esmeralda", "hand", "Espada de jade", "epico", 300, { gold: 1 }],
    ["cajado_fogo", "hand", "Cajado de fogo", "epico", 320, { gold: 1 }], ["cajado_sombra", "hand", "Cajado da sombra", "epico", 320, { gold: 1 }],
    ["escudo_rubi", "offhand", "Escudo rubro", "raro", 200], ["escudo_negro", "offhand", "Escudo da noite", "raro", 200],

    ["aura_azul", "aura", "Aura azul", "raro", 0, { level: 5 }], ["aura_roxa", "aura", "Aura roxa", "epico", 300, { level: 10 }],
    ["aura_dourada", "aura", "Aura dourada", "lendario", 0, { level: 15 }]
  ].map(([id, slot, name, rarity, price, req]) => ({ id, slot, name, rarity, price, req: req || {} }));
  const byId = Object.fromEntries(ITEMS.map(i => [i.id, i]));

  const STAGES = [
    { lvl: 1, name: "Aprendiz", c: "" }, { lvl: 5, name: "Cadete", c: "#D98E4A" }, { lvl: 10, name: "Oficial", c: "#B9C3D0" },
    { lvl: 15, name: "Mestre", c: "#F5C33B" }, { lvl: 20, name: "Lenda", c: "#38BDF8" }, { lvl: 30, name: "Ômega", c: "#C084FC" }
  ];
  const stageOf = lvl => { let i = 0; STAGES.forEach((s, k) => { if (lvl >= s.lvl) i = k; }); return i; };
  const AURA = { aura_azul: "#38BDF8", aura_roxa: "#C084FC", aura_dourada: "#FACC15" };

  const idx = (list, v, d = 0) => { const i = list.indexOf(v); return i < 0 ? d : i; };
  const OUTFIT_COLORED = { camisa: 1, moletom: 1, regata: 1, vestido: 1, saia: 1 };
  const isFem = h => h && h.gender === "f";

  /* Ordem das camadas (de trás para frente) */
  function layers(h = {}) {
    const eq = h.eq || {}, sk = Math.min(SKINS.length - 1, Math.max(0, h.skin ?? 1)), hc = idx(HAIRC, h.hairColor), bc = idx(BODYC, (h.colors || {}).body);
    const fem = isFem(h), g = fem ? "f_" : "", ey = Math.min(EYEC.length - 1, Math.max(0, +h.eye || 0));
    let body = eq.body && byId[eq.body] ? eq.body : "camisa";
    if (!fem && byId[body].req.fem) body = "camisa";
    const out = [];
    if (eq.cape && byId[eq.cape]) out.push("c_" + eq.cape + "_b");
    if (eq.offhand && byId[eq.offhand]) out.push("s_" + eq.offhand + "_b");
    if (eq.hand && byId[eq.hand]) out.push("w_" + eq.hand + "_b");
    out.push(g + "body_" + sk, OUTFIT_COLORED[body] ? `${g}o_${body}_${bc}` : g + "o_" + body);
    if (eq.cape && byId[eq.cape]) out.push("c_" + eq.cape);
    out.push(g + "head_" + sk, `${g}face_${h.eyes && EYES.some(e => e[0] === h.eyes) ? h.eyes : "normal"}_${sk}${ey ? "_e" + ey : ""}`);
    if (!fem && h.beard && h.beard !== "nenhuma" && body !== "ninja") out.push(`beard_${h.beard}_${hc}`);
    if (h.acc && h.acc !== "nenhum" && ACCS.some(a => a[0] === h.acc)) out.push(g + "a_" + h.acc);
    if (h.hair !== "careca" && !["elmo", "capacete_bombeiro"].includes(eq.head)) out.push(`hair_${HAIRS.some(x => x[0] === h.hair) ? h.hair : "curto"}_${hc}`);
    if (eq.head && byId[eq.head]) out.push("h_" + eq.head);
    if (eq.offhand && byId[eq.offhand]) out.push("s_" + eq.offhand);
    if (eq.hand && byId[eq.hand]) out.push("w_" + eq.hand);
    return out;
  }

  const sceneUrl = id => url(P + "scenes/" + (byId[id] && byId[id].slot === "bg" ? id : "dojo") + ".webp");
  const petUrl = id => url(P + "pets/" + id + ".webp");

  /* hero(h, o): o.pose idle|walk|attack|hurt|win|ko|sad · o.face front|side · o.noBg · o.mirror · o.ghost · o.stage · o.cls · o.portrait */
  function hero(h = {}, o = {}) {
    const eq = h.eq || {};
    const pose = o.pose || (o.mood === "vitoria" ? "win" : "idle");
    const side = o.face === "side" || pose === "attack";
    const st = o.stage || 0;
    const aura = o.mirror ? "#8B5CF6" : AURA[eq.aura] || (st >= 3 ? STAGES[st].c : "");
    const ls = layers(h).map(n => `<i style="background-image:url('${L(n)}')"></i>`).join("");
    const pet = !o.mirror && !o.portrait && eq.pet && byId[eq.pet] ? `<img class="px-pet" src="${petUrl(eq.pet)}" alt="" draggable="false">` : "";
    const cls = ["px-hero", "pose-" + pose, side ? "face-side" : "", o.mirror ? "is-mirror" : "", o.ghost ? "is-ghost" : "", o.portrait ? "is-portrait" : "", aura ? "has-aura" : "", o.cls || ""].join(" ").replace(/\s+/g, " ").trim();
    const fig = `<div class="${cls}"${aura ? ` style="--aura:${aura}"` : ""} role="img" aria-label="${o.mirror ? "Reflexo" : "Herói"}"><div class="px-fig">${ls}</div>${pet}${st > 0 && !o.portrait && !o.mirror ? `<b class="px-rank" style="--sc:${STAGES[st].c}" title="${STAGES[st].name}">${"★".repeat(Math.min(5, st))}</b>` : ""}</div>`;
    if (o.noBg || o.portrait) return fig;
    return `<div class="px-scene${o.cls ? " " + o.cls + "-wrap" : ""}" style="background-image:url('${sceneUrl(eq.bg || "dojo")}')">${fig}</div>`;
  }
  const face = (h, cls = "") => hero(h, { portrait: true, cls });

  /* ---------- Chefes (Dungeon Crawl, CC0) ---------- */
  const MONSTERS = [
    ["hydra", "Hidra"], ["golem", "Golem de ferro"], ["naga", "Naga ancestral"], ["titan", "Titã"], ["spectre", "Espectro silencioso"],
    ["lich", "Lich ancião"], ["golden_dragon", "Dragão dourado"], ["ice_dragon", "Dragão de gelo"], ["shadow_dragon", "Dragão das sombras"],
    ["eastern_dragon", "Dragão oriental"], ["wyvern", "Serpe"], ["juggernaut", "Colosso"], ["sphinx", "Esfinge"], ["ogre", "Ogro de duas cabeças"],
    ["troll", "Troll de ferro"], ["fire_giant", "Gigante de fogo"], ["reaper", "Ceifador"], ["orb_eyes", "Orbe dos olhos"],
    ["fire_elemental", "Elemental de fogo"], ["earth_elemental", "Elemental de terra"], ["death_knight", "Cavaleiro da morte"]
  ];
  const KIND = {
    hidra: "hydra", golem: "golem", serpente: "naga", tita: "titan", espectro: "spectre",
    king_gobi: "hydra", weight: "juggernaut", pharoah: "sphinx", puffer: "orb_eyes", vortex: "spectre", kettle: "fire_giant", gobi: "lich",
    popper: "fire_elemental", eggy: "earth_elemental", bolt: "troll", screw: "ogre", spinner: "wyvern", plug: "death_knight", clob: "naga",
    king_clob: "golden_dragon", mummy: "reaper", flag_mummy: "ice_dragon", cannon: "shadow_dragon", robo: "eastern_dragon"
  };
  const monKey = b => { const k = KIND[b.kind] || b.kind; return MONSTERS.some(m => m[0] === k) ? k : "golem"; };
  const monUrl = b => url(P + "bosses/" + monKey(b) + ".webp");
  function boss(b = {}, o = {}) {
    const st = o.state || (b.defeated ? "dead" : (b.rage || 0) >= 3 ? "rage" : "idle");
    return `<div class="g-mon g-mon-${st}${o.cls ? " " + o.cls : ""}" style="--bc:${b.color || "#7C3AED"}"><img class="px" src="${monUrl(b)}" alt="" draggable="false">${st === "rage" ? `<i class="g-rage-fx"></i>` : ""}${st === "dead" ? `<b class="g-ko">K.O.</b>` : ""}</div>`;
  }

  /* ---------- Rivais: heróis LPC com identidade própria ---------- */
  const RIVALS = {
    constante: { skin: 3, hair: "raspado", hairColor: HAIRC[0], eyes: "sereno", beard: "nenhuma", eq: { body: "kimono", hand: "cajado" } },
    executor: { skin: 2, hair: "curto", hairColor: HAIRC[2], eyes: "determinado", beard: "cheia", eq: { body: "armadura", hand: "espada", offhand: "escudo", cape: "capa_vermelha" } },
    estrategista: { skin: 0, hair: "longo", hairColor: HAIRC[5], eyes: "normal", beard: "cheia", eq: { body: "manto_mago", head: "chapeu_mago", hand: "cajado" } },
    mentor: { skin: 4, hair: "coque", hairColor: HAIRC[0], eyes: "feliz", beard: "nenhuma", eq: { body: "toga", hand: "malhete" } },
    cronista: { skin: 1, hair: "topete", hairColor: HAIRC[3], eyes: "normal", beard: "bigode", eq: { body: "terno", hand: "livro" } }
  };
  const rival = (id, cls = "") => hero(RIVALS[id] || RIVALS.cronista, { noBg: true, cls: "g-rival " + cls });
  const emblemImg = () => icon("medal");

  /* Rosto pixel determinístico para os adversários da Liga */
  const hashN = s => { let x = 7; for (const c of String(s)) x = (x * 31 + c.charCodeAt(0)) >>> 0; return x; };
  function avatarFace(seed) {
    const n = hashN(seed), pick = (a, k) => a[(n >>> k) % a.length];
    const bodies = ["camisa", "moletom", "kimono", "terno", "ninja", "armadura", "farda"];
    const h = { gender: (n >>> 25) % 2 ? "f" : "m", skin: n % 6, hair: pick(HAIRS, 3)[0], hairColor: pick(HAIRC.slice(0, 10), 6), eyes: pick(EYES, 9)[0], eye: (n >>> 27) % 5, beard: pick(BEARDS, 12)[0], colors: { body: pick(BODYC, 15) }, eq: { body: pick(bodies, 18), head: (n >>> 21) % 4 === 0 ? pick(["bone", "faixa_ninja", "chapeu_mago", "coroa"], 23) : undefined } };
    return face(h);
  }

  /* ---------- Ícones de itens (7Soul, CC0) ---------- */
  const PROP = { coin: "coin", box_wood_1: "chest_madeira", box_metal_1: "chest_prata", box: "chest_ouro", box_ice_1: "escudo", pot2: "pocao", balloon: "boost", bomb: "bomba", flag: "map", button: "escudo" };
  const iconUrl = name => url(P + "icons/" + (PROP[name] || name) + ".webp");
  const icon = (name, cls = "") => `<img class="px-icon ${cls}" src="${iconUrl(name)}" alt="" draggable="false">`;
  const prop = name => icon(name, "g-prop");

  return {
    svg: hero, hero, face, boss, rival, emblemImg, avatarFace, prop, propUrl: iconUrl, icon, iconUrl, url, sceneUrl, petUrl, monUrl, layers,
    ITEMS, byId, SLOTS, R, SKINS, SKIN_SW, HAIRC, BODYC, HAIRS, EYES, BEARDS, EYEC, EYEC_N, GENDERS, ACCS, isFem, STAGES, stageOf, MONSTERS, monKey, RIVALS
  };
})();
