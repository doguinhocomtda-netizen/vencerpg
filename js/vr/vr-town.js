/* VENCERPG v2 — town: Cidade. Quarto do Herói (atributos reais, troféus, guarda-roupa,
   companheiro), Mercador (loja diária), Guardião do Sono (ajustes e backup),
   Mapa-Múndi (meu progresso: resultados reais, não pontos), Temporada semanal e o Menu (hub).
   Regras: só ouro do jogo; estoque muda amanhã, sem contagem regressiva; recompensas da
   temporada nunca expiram; progresso conquistado não se perde. */
(function (VR) {
  "use strict";
  const U = VR.U, esc = U.esc, DAY = VR.DAY;
  const icon = k => U.url("assets/px/icons/" + k + ".webp");
  const img = (k, cls = "") => `<img class="${cls}" src="${icon(k)}" alt="">`;
  const A = () => window.Art || null;

  /* ================= estado ================= */
  const DEF_LOOK = () => ({ gender: "m", skin: 1, hair: "curto", hairColor: (A() && A().HAIRC[0]) || "#2A1E1B", eyes: "determinado", eye: 0, beard: "nenhuma", acc: "nenhum", colors: { body: "#3B82F6" }, eq: { body: "camisa" } });
  const st = () => {
    const t = VR.ns("town", () => ({ v: 1, owned: {}, equip: { mol: "", titulo: "", aura: "", trilha: "", luz: "", nome: "", tema: "" }, upg: {}, bag: {}, outfits: [], key: false, look: null, torch: 0, stock: null, season: {}, checkins: [], baseline: null, books: 0, records: {}, duties: 0, bestStreak: 0, attrBest: {}, freshSeen: "", lastBackup: 0, imported: false }));
    if (!t.imported) importOnce(t);
    return t;
  };
  /* importa uma vez a aparência e os itens do Dojo (o Dojo não abre mais dentro do jogo) */
  function importOnce(t) {
    t.imported = true;
    let dh = null, owned = [];
    try { dh = VR.Dojo.hero(); const raw = VR.Dojo.raw(); owned = (raw && raw.quest && raw.quest.owned) || []; } catch (e) {}
    const L = DEF_LOOK();
    if (dh) ["gender", "skin", "hair", "hairColor", "eyes", "eye", "beard", "acc"].forEach(k => { if (dh[k] !== undefined) L[k] = dh[k]; });
    if (dh && dh.colors && dh.colors.body) L.colors.body = dh.colors.body;
    if (dh && dh.eq) ["body", "head", "hand", "offhand", "cape"].forEach(s => { if (dh.eq[s]) L.eq[s] = dh.eq[s]; });
    t.look = L;
    ["camisa", "regata", "vestido", "saia"].concat(owned).forEach(id => { t.owned["eq:" + id] = t.owned["eq:" + id] || 1; });
    Object.values(L.eq).forEach(id => { if (id) t.owned["eq:" + id] = 1; });
    if (L.acc && L.acc !== "nenhum") t.owned["acc:" + L.acc] = 1;
    const bc = A() ? A().BODYC.indexOf(L.colors.body) : -1;
    t.owned["cor:0"] = 1; if (bc >= 0) t.owned["cor:" + bc] = 1;
    VR.save();
  }

  /* a aparência do herói passa a ser do Vencerpg: o sprite lê VR.Dojo.hero() (vr-world.cfgFor),
     então sobrepomos a aparência salva aqui. Defensivo: se algo falhar, devolve o original. */
  if (VR.Dojo && typeof VR.Dojo.hero === "function" && !VR.Dojo.__town) {
    const orig = VR.Dojo.hero;
    VR.Dojo.hero = function () {
      const h = orig.apply(this, arguments);
      try {
        const t = VR.S && VR.S.town; if (!t || !t.look) return h;
        const L = JSON.parse(JSON.stringify(t.look));
        return Object.assign({}, h || {}, L, { name: (h && h.name) || (VR.S.hero && VR.S.hero.name) || "" });
      } catch (e) { return h; }
    };
    VR.Dojo.__town = true;
  }
  VR.heroLook = () => { const t = st(); return JSON.parse(JSON.stringify(t.look || DEF_LOOK())); };

  /* tocha melhor: +0,3 de luz por nível, permanente (máx. 3) */
  if (typeof VR.lightBase === "function" && !VR.lightBase.__town) {
    const base = VR.lightBase;
    VR.lightBase = function () { let v = base.apply(this, arguments); try { const t = VR.S && VR.S.town; if (t && t.torch) v += 0.3 * Math.min(3, t.torch); if (t && t.upg && t.upg.cristal) v += 0.5; } catch (e) {} return v; };
    VR.lightBase.__town = true;
  }

  /* ================= v2.4: melhorias permanentes e consumíveis (Arsenal) ================= */
  VR.upg = k => { try { return +((VR.S && VR.S.town && VR.S.town.upg) || {})[k] || 0; } catch (e) { return 0; } };
  VR.speedMul = () => 1 + 0.1 * VR.upg("botas");
  VR.hasMasterKey = () => { try { return !!(VR.S && VR.S.town && VR.S.town.key); } catch (e) { return false; } };
  VR.useMasterKey = () => { if (!VR.hasMasterKey()) return false; VR.S.town.key = false; VR.save(); return true; };

  /* ================= datas e métricas ================= */
  const M = () => (VR.S && VR.S.metrics) || {};
  const keyT = k => new Date(k + "T12:00:00").getTime();
  const monday = (t = Date.now()) => { const d = new Date(t); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return U.dk(d.getTime()); };
  const weekOf = mk => Array.from({ length: 7 }, (_, i) => U.dk(keyT(mk) + i * DAY));
  const WD = ["seg", "ter", "qua", "qui", "sex", "sáb", "dom"];
  const MONTHS = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
  const sumDays = keys => {
    const o = { acts: 0, xp: 0, pages: 0, questions: 0, correct: 0, minutes: 0, words: 0, digits: 0, appMs: 0, late: 0, won: 0, areas: {} }, MM = M();
    keys.forEach(k => {
      const m = MM[k]; if (VR.dayWon && VR.dayWon(k)) o.won++;
      if (!m) return;
      ["acts", "xp", "pages", "questions", "correct", "minutes", "words", "digits", "appMs", "late"].forEach(f => { o[f] += +m[f] || 0; });
      for (const a in (m.areas || {})) o.areas[a] = (o.areas[a] || 0) + m.areas[a];
    });
    return o;
  };
  const lastDays = n => Array.from({ length: n }, (_, i) => U.dk(Date.now() - i * DAY));
  /* segundas de todas as semanas com registro */
  const allWeeks = () => { const s = new Set(Object.keys(M()).map(k => monday(keyT(k)))); return [...s].sort(); };
  const cutoffH = () => (VR.S.settings.sleepHour || 23) + ((VR.S.econ && VR.S.econ.sleepMin) || 0) / 60;
  const fmtH = h => String(Math.floor(h) % 24).padStart(2, "0") + ":" + String(Math.round((h % 1) * 60)).padStart(2, "0");
  const hhmm = t => { const d = new Date(t); return String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0"); };
  const pct = (a, b) => b > 0 ? Math.round(100 * a / b) : 0;
  const fmtN = n => (Math.round(n * 10) / 10).toLocaleString("pt-BR");

  /* ================= catálogo de cosméticos ================= */
  const SLOT_N = { body: "Roupa", head: "Cabeça", hand: "Arma", offhand: "Escudo", cape: "Capa", acc: "Acessório", cor: "Cor da roupa", pet: "Companheiro", mol: "Moldura", titulo: "Título", aura: "Aura no mapa", trilha: "Trilha de passos", luz: "Cor da lanterna", tema: "Tema da interface", nome: "Cor do nome" };
  const SLOT_I = { body: "helm", head: "helm", hand: "sword", offhand: "escudo", cape: "feather", acc: "eye", cor: "ruby", pet: "clover", mol: "mirror", titulo: "medal", aura: "gem", trilha: "feather", luz: "torch", tema: "crystal", nome: "scroll" };
  /* categorias (chips) do Catálogo e do Guarda-roupa */
  const CATS = [["body", "Roupa"], ["head", "Cabeça"], ["hand", "Arma"], ["offhand", "Escudo"], ["cape", "Capa"], ["acc", "Acessório"], ["cor", "Tinta"], ["aura", "Aura"], ["trilha", "Trilha"], ["luz", "Lanterna"], ["tema", "Tema"], ["nome", "Nome"], ["mol", "Moldura"], ["titulo", "Título"], ["pet", "Companheiro"]];
  const DEAL = 0.8; // vitrine de hoje: 20% de desconto
  const COLN = ["azul", "verde-mar", "âmbar", "violeta", "rubi", "ardósia", "folha", "neve"];
  const FRAMES = [["bronze", "Moldura de bronze", "comum", 40, "#c98a4b"], ["prata", "Moldura de prata", "raro", 90, "#c9d3df"], ["ciano", "Moldura da lembrança", "raro", 120, "#58DCCB"], ["coral", "Moldura de brasa", "raro", 120, "#E97878"], ["ouro", "Moldura de ouro", "epico", 0, "#F3C969"], ["sombra", "Moldura do Reflexo", "epico", 0, "#b48cff"]];
  const TITLES = [["comeca", "Quem Começa", 30], ["leitor", "Leitor Até o Fim", 45], ["sono", "Sentinela do Sono", 45], ["casa", "Guardião da Casa", 40], ["palacio", "Arquiteto de Palácios", 50], ["questoes", "Caçador de Questões", 50], ["corpo", "Fôlego de Ferro", 45], ["constante", "O Constante", 60]];
  const PET_FUNC = ["coruja", "cachorro", "gato", "dragao", "raposa"];
  const PETS = [["coruja", "Coruja", 1, "enxerga mais longe (+luz)"], ["cachorro", "Cachorro", 3, "fareja o vilão mais próximo"], ["gato", "Gato", 5, "mostra o baú mais próximo"], ["dragao", "Dragão", 8, "+10% de dano nas batalhas"], ["raposa", "Raposa", 12, "+20% de ouro nos baús"]];
  const RARE = { epico: 3, lendario: 5 };
  let CAT = null, CATN = -1;
  function catalog() {
    const nx = (VR.COSM || []).length;
    if (CAT && CATN === nx) return CAT;
    CATN = nx;
    const out = [], Ar = A();
    if (Ar) {
      Ar.ITEMS.forEach(i => {
        if (!["body", "head", "hand", "offhand", "cape"].includes(i.slot) || i.req.boss) return;
        if (!i.price && i.rarity === "comum") return; // grátis (já vem com o herói)
        out.push({ id: "eq:" + i.id, kind: "eq", slot: i.slot, ref: i.id, name: i.name, rar: i.rarity, price: i.price, lvl: i.req.level || 0, fem: !!i.req.fem, gold: !!i.req.gold });
      });
      Ar.ACCS.slice(1).forEach(([k, n]) => out.push({ id: "acc:" + k, kind: "acc", slot: "acc", ref: k, name: n, rar: "comum", price: 45 }));
      Ar.BODYC.forEach((c, i) => out.push({ id: "cor:" + i, kind: "cor", slot: "cor", ref: c, name: "Tinta " + (COLN[i] || i), rar: "comum", price: 35, color: c }));
      Ar.ITEMS.filter(i => i.slot === "pet" && !PET_FUNC.includes(i.id) && !i.req.boss).forEach(i => out.push({ id: "pet:" + i.id, kind: "pet", slot: "pet", ref: i.id, name: i.name, rar: i.rarity, price: i.price || 400, lvl: i.req.level || 0 }));
    }
    (VR.COSM || []).forEach(d => out.push({ id: d.kind + ":" + d.ref, kind: d.kind, slot: d.kind, ref: d.ref, name: d.name, rar: d.rar, price: d.price, color: d.color, lvl: d.lvl || 0, gold: true }));
    FRAMES.forEach(([k, n, r, p, c]) => out.push({ id: "mol:" + k, kind: "mol", slot: "mol", ref: k, name: n, rar: r, price: p, color: c }));
    TITLES.forEach(([k, n, p]) => out.push({ id: "titulo:" + k, kind: "titulo", slot: "titulo", ref: k, name: n, rar: "comum", price: p }));
    out.forEach(c => { c.rare = !!RARE[c.rar] && !c.gold; c.frag = c.rare ? RARE[c.rar] : 0; });
    return (CAT = out);
  }
  const byId = id => catalog().find(c => c.id === id);
  const isDeal = c => { const t = st(); return !!(c && !c.rare && t.stock && t.stock.dk === U.dk() && t.stock.cos.includes(c.id)); };
  const priceOf = c => isDeal(c) ? Math.round(c.price * DEAL) : c.price;
  const isFem = () => (st().look || {}).gender === "f";
  const fits = c => !(c.fem && !isFem());
  const RAR_N = { comum: "Comum", raro: "Raro", epico: "Épico", lendario: "Lendário" };
  /* ---------- miniaturas: o herói vestindo a peça (camadas do sprite, quadro de frente) ---------- */
  const LT = new Map(), imgCache = new Map();
  const loadImg = src => { if (!imgCache.has(src)) imgCache.set(src, new Promise(r => { const im = new Image(); im.onload = () => r(im); im.onerror = () => r(null); im.src = src; })); return imgCache.get(src); };
  const HEAD_SLOTS = ["head", "acc", "hair", "eyes", "beard"];
  function lookThumb(look, slot) {
    const Ar = A(); if (!Ar || typeof document === "undefined") return Promise.resolve("");
    const names = Ar.layers(look || {}), head = HEAD_SLOTS.includes(slot), key = names.join("|") + (head ? "#h" : "");
    if (LT.has(key)) return LT.get(key);
    const p = Promise.all(names.map(n => loadImg(U.url("assets/px/hero/" + n + ".webp")))).then(ims => {
      const [sx, sy, sz] = head ? [44, 34, 40] : [33, 37, 62];
      const cv = document.createElement("canvas"); cv.width = cv.height = sz;
      const g = cv.getContext("2d"); g.imageSmoothingEnabled = false;
      ims.forEach(im => { if (im) g.drawImage(im, sx, sy, sz, sz, 0, 0, sz, sz); });
      return cv.toDataURL("image/png");
    }).catch(() => "");
    LT.set(key, p); return p;
  }
  VR.lookThumb = lookThumb;
  /* aparência atual com a peça aplicada (não salva nada) */
  function lookWith(c) {
    const L = JSON.parse(JSON.stringify(st().look || DEF_LOOK())); L.eq = L.eq || {}; L.colors = L.colors || {};
    if (c.kind === "eq") L.eq[c.slot] = c.ref;
    else if (c.kind === "acc") L.acc = c.ref;
    else if (c.kind === "cor") { L.colors.body = c.ref; if (!["camisa", "moletom", "regata", "vestido", "saia"].includes(L.eq.body || "camisa")) L.eq.body = "camisa"; }
    return L;
  }
  const dressable = c => c && ["eq", "acc", "cor"].includes(c.kind);
  function hydrate(root) {
    root.querySelectorAll(".vr-town-chip.on").forEach(c => { const p = c.parentNode; if (p) p.scrollLeft = Math.max(0, c.offsetLeft - 40); });
    root.querySelectorAll("img[data-lt]").forEach(im => {
      const c = byId(im.dataset.lt) || freeItem(im.dataset.lt); if (!dressable(c)) return;
      lookThumb(lookWith(c), c.slot).then(u => { if (u) { im.src = u; im.classList.add("hero"); } });
    });
    root.querySelectorAll("img[data-lk]").forEach(im => {
      const [k, v] = im.dataset.lk.split("|"), L = JSON.parse(JSON.stringify(st().look || DEF_LOOK()));
      L[k] = v; if (k === "beard" || k === "eyes") L.eq = Object.assign({}, L.eq, { head: "" });
      lookThumb(L, k).then(u => { if (u) im.src = u; });
    });
  }
  /* prévia: como fica no herói, antes de comprar ou vestir */
  function preview(c, after, opt = {}) {
    if (!dressable(c)) return;
    VR.sheet({ title: c.name, eyebrow: (SLOT_N[c.slot] || "") + " · " + (RAR_N[c.rar] || ""), render: sh => {
      const draw = () => {
        const t = st(), own = !!t.owned[c.id] || !byId(c.id), on = isOn(c), price = c.rare ? c.frag : priceOf(c);
        sh.set(`<div class="vr-town-prev">
            <figure><img data-pa alt="Agora"><figcaption>Agora</figcaption></figure>
            <figure class="new"><img data-pb alt="Com a peça"><figcaption>Com a peça</figcaption></figure></div>
          <div class="vr-row wrap">${own ? `<button class="vr-btn" data-pw ${on ? "disabled" : ""}>${on ? "Em uso" : "Vestir"}</button>` : opt.season ? `<span class="vr-pill mid">prêmio da Temporada</span>` : c.lvl && c.lvl > VR.S.hero.lvl ? `<span class="vr-pill mid">nível ${c.lvl}</span>` : `<button class="vr-btn" data-pbuy>${img(c.rare ? "gem" : "coin", "vr-town-ic")}Comprar · ${price}</button>`}
            <button class="vr-btn ghost" data-close>Fechar</button></div>
          <p class="vr-hint">A prévia não muda nada: seu herói só troca de roupa quando você vestir.</p>`);
        lookThumb(st().look || DEF_LOOK(), "body").then(u => { const i = sh.body.querySelector("[data-pa]"); if (i && u) i.src = u; });
        lookThumb(lookWith(c), "body").then(u => { const i = sh.body.querySelector("[data-pb]"); if (i && u) i.src = u; });
        const w = sh.body.querySelector("[data-pw]"); if (w) w.onclick = () => { if (!isOn(c)) { equip(c); VR.sfx("click"); VR.toast("Pronto, em uso."); } sh.close(); if (after) after(); };
        const b = sh.body.querySelector("[data-pbuy]"); if (b) b.onclick = () => { if (buy(c)) { draw(); if (after) after(); } };
      };
      draw();
    } });
  }
  function buy(c) {
    const t = st(); if (!c || t.owned[c.id]) return false;
    if (c.rare) { if (frags() < c.frag) { VR.toast(`Faltam ${c.frag - frags()} fragmento(s). Eles saem dos baús-surpresa.`, "warn"); VR.sfx("erro"); return false; } VR.S.loot.tokens -= c.frag; VR.sfx("brilho"); }
    else if (!pay(priceOf(c), c.name)) return false;
    grant(c.id); VR.save(); VR.emit("hud"); VR.emit("town:buy", { id: c.id, price: c.rare ? c.frag : priceOf(c), cur: c.rare ? "frag" : "ouro" });
    VR.toast(`<b>${esc(c.name)}</b> é seu. Vista aqui ou no Quarto do Herói.`, "ok"); return true;
  }
  function thumb(c) {
    if (dressable(c)) return `<img class="vr-town-thumb" data-lt="${esc(c.id)}" src="${icon(SLOT_I[c.slot] || "gem")}" alt="">`;
    if (c.kind === "pet") return `<img class="vr-town-thumb" src="${U.url("assets/px/pets/" + c.ref + ".webp")}" alt="">`;
    if (c.kind === "cor") return `<i class="vr-town-swatch" style="background:${c.color}"></i>`;
    if (c.kind === "mol") return `<i class="vr-town-swatch frame" style="border-color:${c.color}"></i>`;
    if (c.color) return `<i class="vr-town-swatch fx fx-${c.kind}" style="background:${c.color}">${c.kind === "nome" ? "Aa" : ""}</i>`;
    return `<img class="vr-town-thumb" src="${icon(SLOT_I[c.slot] || "gem")}" alt="">`;
  }
  const isOn = c => {
    const t = st(), L = t.look || {};
    if (c.kind === "eq") return (L.eq || {})[c.slot] === c.ref;
    if (c.kind === "acc") return L.acc === c.ref;
    if (c.kind === "cor") return (L.colors || {}).body === c.ref;
    if (c.kind === "pet") return VR.S.hero.pet === c.ref;
    return t.equip[c.kind] === c.ref;
  };
  function equip(c) {
    const t = st(), L = t.look || (t.look = DEF_LOOK());
    L.eq = L.eq || {}; L.colors = L.colors || {};
    const on = isOn(c);
    if (c.kind === "eq") L.eq[c.slot] = on ? (c.slot === "body" ? "camisa" : "") : c.ref;
    else if (c.kind === "acc") L.acc = on ? "nenhum" : c.ref;
    else if (c.kind === "cor") L.colors.body = c.ref;
    else if (c.kind === "pet") VR.S.hero.pet = on ? "coruja" : c.ref;
    else t.equip[c.kind] = on ? "" : c.ref;
    refreshLook();
    VR.emit("town:equip", { id: c.id, on: !on });
  }
  function refreshLook() { try { if (VR.resetSprites) VR.resetSprites(); } catch (e) {} VR.save(); VR.emit("hud"); }
  function grant(id) { const t = st(); if (t.owned[id]) return false; t.owned[id] = Date.now(); return true; }
  const freeItem = id => { const Ar = A(); const i = Ar && Ar.byId[String(id).replace("eq:", "")]; return i ? { id, kind: "eq", slot: i.slot, ref: i.id, name: i.name, rar: i.rarity } : null; };

  /* ================= economia da loja ================= */
  const gold = () => VR.S.hero.gold || 0;
  const frags = () => (VR.S.loot && VR.S.loot.tokens) || 0;
  const TORCH = [120, 240, 400];
  function pay(n, what) { if (gold() < n) { VR.toast("Ouro insuficiente. Ouro vem de ação real: um golpe pequeno já ajuda.", "warn"); VR.sfx("erro"); return false; } VR.coins(-n, "Mercador: " + what); VR.sfx("moedas"); return true; }
  function addShield(src) { if (VR.S.streak.freezes >= 3) { VR.coins(25, src); return "25 de ouro (escudos já no máximo)"; } VR.S.streak.freezes++; VR.save(); return "um escudo de sequência"; }
  function stock() {
    const t = st(), k = U.dk();
    if (t.stock && t.stock.dk === k) return t.stock;
    const r = U.rng(U.hash("mercador:" + k + ":" + (VR.S.seed || 0)));
    const lvl = VR.S.hero.lvl;
    const pool = catalog().filter(c => !c.rare && !t.owned[c.id] && fits(c) && (!c.lvl || c.lvl <= lvl + 3));
    const kinds = U.shuffle(["eq", "eq", "eq", "acc", "cor", "pet", "mol", "titulo", "aura", "trilha", "luz", "nome", "tema"], r);
    const cos = [];
    kinds.forEach(kd => { if (cos.length >= 3) return; const opts = pool.filter(c => c.kind === kd && !cos.includes(c.id)); if (opts.length) cos.push(U.pick(opts, r).id); });
    const rare = U.shuffle(catalog().filter(c => c.rare && !t.owned[c.id] && fits(c)), r).slice(0, 2).map(c => c.id);
    t.stock = { dk: k, cos, rare }; VR.save();
    return t.stock;
  }
  const LINES_M = ["Ouro de verdade só vem de ação de verdade. Aqui você só gasta.", "Amanhã chega mercadoria nova. Sem pressa: nada aqui some de você.", "Um escudo guarda a sequência num dia ruim. Três é o máximo que eu vendo.", "Fragmentos de traje saem dos baús-surpresa. Eu troco por peças raras.", "Comprou? Volte a agir. Comprar não dá XP."];

  /* ================= atributos (30 dias reais) ================= */
  const ATTRS = [
    { k: "memoria", n: "Memória", c: "#b48cff", i: "crystal", f: s => (s.areas.mente || 0) + (s.words + s.digits) / 20, d: "mente + palavras e dígitos" },
    { k: "saber", n: "Saber", c: "#58DCCB", i: "book", f: s => (s.areas.estudo || 0) + s.questions / 10, d: "estudos + questões" },
    { k: "leitura", n: "Leitura", c: "#F3C969", i: "scroll", f: s => (s.areas.livros || 0) + s.pages / 20, d: "livros + páginas" },
    { k: "vigor", n: "Vigor", c: "#ff9f5a", i: "sword", f: s => (s.areas.corpo || 0), d: "treinos do corpo" },
    { k: "cuidado", n: "Cuidado", c: "#f7a8c8", i: "holy", f: s => (s.areas.saude || 0) + (s.areas.familia || 0), d: "saúde própria + família" },
    { k: "ordem", n: "Ordem", c: "#9fd27c", i: "key", f: s => (s.areas.casa || 0) + (s.areas.projetos || 0), d: "casa + projetos" },
    { k: "disciplina", n: "Disciplina", c: "#E97878", i: "fire", f: s => s.won * 2, d: "dias vencidos" }
  ];
  const lvlOf = p => { const L = Math.floor(Math.sqrt(Math.max(0, p))); const lo = L * L, hi = (L + 1) * (L + 1); return { lvl: L + 1, frac: (p - lo) / (hi - lo) }; };
  function attrs() {
    const t = st(), s = sumDays(lastDays(30));
    return ATTRS.map(a => { const p = a.f(s), l = lvlOf(p); if (!t.attrBest[a.k] || l.lvl > t.attrBest[a.k]) t.attrBest[a.k] = l.lvl; return Object.assign({ p, best: t.attrBest[a.k] }, a, l); });
  }

  /* ================= troféus ================= */
  function booksDone() {
    const t = st(); let n = 0;
    try {
      const L = VR.S.library, arr = L && (Array.isArray(L) ? L : L.books || L.list || L.items);
      if (Array.isArray(arr)) n = arr.filter(b => b && (b.done || b.doneAt || b.finished || ["done", "terminado", "lido", "concluido"].includes(b.status))).length;
    } catch (e) {}
    return Math.max(n, t.books || 0);
  }
  function records() {
    const t = st(), out = Object.assign({}, t.records || {});
    try {
      const R = VR.S.mind && (VR.S.mind.records || VR.S.mind.best);
      if (R && typeof R === "object") for (const k in R) { const v = R[k] && typeof R[k] === "object" ? (R[k].score ?? R[k].best ?? R[k].n) : R[k]; if (+v > (out[k] || 0)) out[k] = +v; }
    } catch (e) {}
    return out;
  }
  function bestStreak() { const t = st(), s = VR.streak(); if (s > (t.bestStreak || 0)) { t.bestStreak = s; VR.save(); } return Math.max(t.bestStreak || 0, s); }
  const weeks57 = () => allWeeks().filter(mk => mk !== monday()).filter(mk => sumDays(weekOf(mk)).won >= 5).length + (VR.weekScore().won >= 5 ? 1 : 0);
  const daysWonTotal = () => Object.keys(M()).filter(k => VR.dayWon(k)).length;
  function trophies() {
    const bs = bestStreak(), w5 = weeks57(), bk = booksDone(), vil = (VR.S.stats && VR.S.stats.villains) || 0, dw = daysWonTotal(), recs = records(), nrec = Object.keys(recs).length;
    const T = [];
    [[3, "Faísca", "3 dias seguidos"], [7, "Semana inteira", "7 dias seguidos"], [14, "Quinzena", "14 dias seguidos"], [30, "Mês de pé", "30 dias seguidos"], [66, "Automático", "66 dias: em média, o tempo para um hábito ficar automático (Lally)"]].forEach(([n, name, d]) => T.push({ i: "fire", name, d, ok: bs >= n, prog: Math.min(bs, n) + "/" + n }));
    [[1, "Cinco de sete", "uma semana com 5/7 dias vencidos"], [4, "Mês constante", "4 semanas com 5/7"], [12, "Temporada de ferro", "12 semanas com 5/7"]].forEach(([n, name, d]) => T.push({ i: "medal", name, d, ok: w5 >= n, prog: Math.min(w5, n) + "/" + n }));
    [[10, "Dez dias vencidos", "no total, não precisa ser seguido"], [50, "Cinquenta dias", "dias vencidos no total"], [100, "Cem dias", "dias vencidos no total"]].forEach(([n, name, d]) => T.push({ i: "clover", name, d, ok: dw >= n, prog: Math.min(dw, n) + "/" + n }));
    [[1, "Primeiro fim", "1 livro terminado"], [5, "Estante viva", "5 livros terminados"], [10, "Biblioteca própria", "10 livros terminados"]].forEach(([n, name, d]) => T.push({ i: "scroll", name, d, ok: bk >= n, prog: Math.min(bk, n) + "/" + n }));
    [[1, "Primeira vitória", "1 vilão derrotado"], [10, "Caçador", "10 vilões derrotados"], [50, "Terror dos vilões", "50 vilões derrotados"]].forEach(([n, name, d]) => T.push({ i: "sword", name, d, ok: vil >= n, prog: Math.min(vil, n) + "/" + n }));
    T.push({ i: "crystal", name: "Recordista", d: "um recorde de memória registrado", ok: nrec > 0, prog: nrec ? nrec + " modo(s)" : "0/1" });
    return { T, recs, bs, w5, bk, vil, dw };
  }

  /* ================= temporada ================= */
  const TIERS = [
    { xp: 50, r: "ouro", n: 20 }, { xp: 120, r: "escudo" }, { xp: 220, r: "ouro", n: 35 }, { xp: 350, r: "cosm" },
    { xp: 500, r: "frag", n: 1 }, { xp: 700, r: "ouro", n: 60 }, { xp: 950, r: "escudo" }, { xp: 1250, r: "rare" }
  ];
  function seasonRec(mk) {
    const t = st(); let s = t.season[mk];
    if (!s) {
      const r = U.rng(U.hash("temporada:" + mk + ":" + (VR.S.seed || 0)));
      const pool = catalog().filter(c => !c.rare && !t.owned[c.id] && fits(c) && c.kind !== "pet"), rare = catalog().filter(c => c.rare && !t.owned[c.id] && fits(c));
      s = t.season[mk] = { claimed: [], cosm: pool.length ? U.pick(pool, r).id : "", rare: rare.length ? U.pick(rare, r).id : "" };
      VR.save();
    }
    return s;
  }
  const weekXp = mk => sumDays(weekOf(mk)).xp;
  function tierLabel(T, s) {
    if (T.r === "ouro") return T.n + " de ouro";
    if (T.r === "escudo") return "Escudo de sequência";
    if (T.r === "frag") return T.n + " fragmento de traje";
    const c = byId(T.r === "cosm" ? s.cosm : s.rare);
    return c ? c.name + (T.r === "rare" ? " (raro)" : "") : "40 de ouro";
  }
  const tierIcon = T => ({ ouro: "coin", escudo: "escudo", frag: "gem", cosm: "feather", rare: "chest_ouro" }[T.r]);
  function claimTier(mk, i) {
    const s = seasonRec(mk), T = TIERS[i];
    if (!T || s.claimed.includes(i) || weekXp(mk) < T.xp) return "";
    s.claimed.push(i);
    let what = tierLabel(T, s);
    if (T.r === "ouro") VR.coins(T.n, "Temporada: patamar " + (i + 1));
    else if (T.r === "escudo") what = addShield("Temporada");
    else if (T.r === "frag") { const L = VR.ns("loot", { tokens: 0, lore: [] }); L.tokens += T.n; }
    else { const id = T.r === "cosm" ? s.cosm : s.rare; if (!id || !grant(id)) { VR.coins(40, "Temporada"); what = "40 de ouro"; } }
    VR.save(); VR.emit("hud"); VR.emit("season:claim", { wk: mk, tier: i + 1, what });
    return what;
  }
  const pendingFor = mk => { const s = seasonRec(mk), xp = weekXp(mk); return TIERS.map((T, i) => i).filter(i => xp >= TIERS[i].xp && !s.claimed.includes(i)); };
  function pendingAll() { const out = []; allWeeks().concat([monday()]).filter((v, i, a) => a.indexOf(v) === i).forEach(mk => { if (weekXp(mk) >= TIERS[0].xp) pendingFor(mk).forEach(i => out.push([mk, i])); }); return out; }
  const chapter = () => Math.max(1, Math.round((keyT(monday()) - keyT(monday(VR.S.created || Date.now()))) / (7 * DAY)) + 1);
  function freshMsg() {
    const d = new Date(), mon = d.getDay() === 1, first = d.getDate() === 1;
    if (!mon && !first) return "";
    if (mon && first) return "Capítulo novo e mês novo. A semana passada e o mês passado ficaram para trás: hoje é página em branco.";
    if (first) return `Primeiro dia de ${MONTHS[d.getMonth()]}. Mês novo, contagem nova. O que ficou para trás não vem junto.`;
    return `Segunda-feira: o capítulo ${chapter()} começa zerado. Um golpe hoje já abre a temporada.`;
  }
  function freshToast() { const m = freshMsg(), t = st(); if (m && t.freshSeen !== U.dk()) { t.freshSeen = U.dk(); VR.save(); setTimeout(() => VR.toast("<b>Recomeço.</b> " + esc(m), "ok"), 400); } }

  /* ================= peças de interface ================= */
  const nav = items => `<nav class="vr-town-nav">${items.map(([p, n, ic]) => `<button data-go="${p}">${img(ic)}<span>${n}</span></button>`).join("")}</nav>`;
  const bindNav = sh => sh.body.querySelectorAll("[data-go]").forEach(b => b.onclick = () => VR.openPanel(b.dataset.go));
  const wallet = () => `<div class="vr-town-wallet"><span title="Ouro">${img("coin")}<b>${gold()}</b><small>ouro</small></span><span title="Fragmentos de traje">${img("gem")}<b>${frags()}</b><small>fragm.</small></span><span title="Escudos de sequência">${img("escudo")}<b>${VR.S.streak.freezes}/3</b><small>escudos</small></span></div>`;
  function tileArt(name, size) {
    const c = document.createElement("canvas"); c.width = c.height = size; c.className = "vr-town-tile";
    const g = c.getContext("2d"); g.imageSmoothingEnabled = false;
    let n = 0; const paint = () => { try { g.clearRect(0, 0, size, size); VR.drawTile(g, name, 0, 0, size); } catch (e) {} };
    paint(); const iv = setInterval(() => { paint(); if (++n > 6 || !c.isConnected && n > 2) clearInterval(iv); }, 250);
    return c;
  }
  const statBar = (frac, color) => `<div class="vr-town-sbar" style="--c:${color}"><i style="width:${Math.round(100 * U.clamp(frac, 0, 1))}%"></i></div>`;
  const tabs = (list, cur) => `<div class="vr-tabs">${list.map(([k, n]) => `<button class="vr-tab ${cur === k ? "on" : ""}" data-t="${k}">${n}</button>`).join("")}</div>`;

  /* ================= painel: Herói ================= */
  function panelHero(tab) {
    tab = tab || "ficha";
    freshToast();
    VR.sheet({ title: "Quarto do Herói", eyebrow: "Quem você está se tornando", cls: "full vr-town", render: sh => {
      const draw = () => {
        const S = VR.S, h = S.hero, t = st(), mol = t.equip.mol && byId("mol:" + t.equip.mol), ttl = t.equip.titulo && byId("titulo:" + t.equip.titulo);
        const need = VR.xpNeed(h.lvl);
        let body = "";
        if (tab === "ficha") {
          const at = attrs(), s30 = sumDays(lastDays(30));
          body = `<h3 class="vr-h3">Atributos <small class="vr-mono">30 dias de ação real</small></h3>
            <div class="vr-town-attrs">${at.map(a => `<div class="vr-town-attr">${img(a.i)}<div><div class="vr-town-attr-h"><b>${a.n}</b><span class="vr-mono">Nv <em>${a.lvl}</em>${a.best > a.lvl ? ` · recorde ${a.best}` : ""}</span></div>${statBar(a.frac, a.c)}<small>${esc(a.d)} · ${fmtN(a.p)} pts</small></div></div>`).join("")}</div>
            <p class="vr-hint">Atributos medem o que você fez nos últimos 30 dias. Se você parar, eles esperam; o recorde fica guardado. Em 30 dias: ${s30.acts} ações, ${s30.won} dias vencidos, ${s30.pages} páginas, ${s30.questions} questões.</p>
            <h3 class="vr-h3">Sequência</h3>
            <div class="vr-stats sm"><div><b>${VR.streak()}</b><small>dias seguidos</small></div><div><b>${bestStreak()}</b><small>melhor sequência</small></div><div><b>${daysWonTotal()}</b><small>dias vencidos no total</small></div><div><b>${S.streak.freezes}/3</b><small>escudos</small></div></div>
            <p class="vr-hint">Um dia sem nada não apaga quem você é: os dias vencidos no total ficam para sempre.</p>`;
        } else if (tab === "trofeus") {
          const tr = trophies(), recs = Object.entries(tr.recs), got = tr.T.filter(x => x.ok).length;
          body = `<p class="vr-mono">${got}/${tr.T.length} troféus</p><div class="vr-town-troph">${tr.T.map(x => `<div class="vr-town-tro ${x.ok ? "ok" : ""}" title="${esc(x.d)}">${img(x.i)}<b>${esc(x.name)}</b><small>${esc(x.d)}</small><span class="vr-mono">${x.ok ? "conquistado" : x.prog}</span></div>`).join("")}</div>
            <h3 class="vr-h3">Recordes de memória</h3>${recs.length ? `<div class="vr-list">${recs.map(([k, v]) => `<div class="vr-li"><span>${esc(k)}</span><b class="vr-gold">${esc(v)}</b></div>`).join("")}</div>` : `<p class="vr-empty">Seus recordes do Reino da Mente aparecem aqui.</p>`}`;
        } else if (tab === "roupa") {
          body = wardrobe(t) + lookEditor(t.look);
        } else {
          const cos = catalog().filter(c => c.kind === "pet" && t.owned[c.id]);
          body = `<p class="vr-hint">O companheiro anda com você no calabouço. Os cinco primeiros têm um poder; os do Mercador são só visuais.</p>
            <div class="vr-pets">${PETS.map(([k, n, l, d]) => `<button class="vr-pet ${h.pet === k ? "on" : ""}" data-pet="${k}" ${h.lvl >= l ? "" : "disabled"}><img src="${U.url("assets/px/pets/" + k + ".webp")}" alt=""><b>${n}</b><small>${h.lvl >= l ? esc(d) : "nível " + l}</small></button>`).join("")}
            ${cos.map(c => `<button class="vr-pet ${h.pet === c.ref ? "on" : ""}" data-pet="${esc(c.ref)}"><img src="${U.url("assets/px/pets/" + c.ref + ".webp")}" alt=""><b>${esc(c.name)}</b><small>só visual</small></button>`).join("")}</div>`;
        }
        sh.set(`<div class="vr-town-room">
            <div class="vr-town-pf ${mol ? "framed" : ""}" style="${mol ? "--fc:" + mol.color : ""}"></div>
            <div class="vr-town-id">
              <input class="vr-town-name" data-name value="${esc(h.name)}" placeholder="Nome do herói" maxlength="28" aria-label="Nome do herói">
              <p class="vr-mono">Nível ${h.lvl} · <span class="vr-gold">${esc(ttl ? ttl.name : h.title)}</span></p>
              <div class="vr-bar xp"><i style="width:${pct(h.xp, need)}%"></i><span>${h.xp}/${need} XP</span></div>
              ${wallet()}
            </div></div>
          ${nav([["loja", "Mercador", "coin"], ["temporada", "Temporada", "medal"], ["progresso", "Progresso", "telescope"], ["ajustes", "Ajustes", "torch"], ["guilda", "Guilda", "holy"], ["viloes", "Bestiário", "sword"], ["grimorio", "Grimório", "book"]])}
          ${tabs([["ficha", "Ficha"], ["trofeus", "Troféus"], ["roupa", "Guarda-roupa"], ["pet", "Companheiro"]], tab)}
          ${body}`);
        sh.body.querySelector(".vr-town-pf").appendChild(VR.portrait("hero", 112));
        hydrate(sh.body);
        bindNav(sh);
        sh.body.querySelectorAll("[data-t]").forEach(b => b.onclick = () => { tab = b.dataset.t; draw(); });
        sh.body.querySelector("[data-name]").onchange = e => { const v = e.target.value.trim(); if (!v) return; h.name = v.slice(0, 28); VR.save(); VR.emit("hud"); VR.toast("Nome salvo."); };
        sh.body.querySelectorAll("[data-pet]").forEach(b => b.onclick = () => { h.pet = b.dataset.pet; VR.save(); VR.emit("hud"); VR.sfx("click"); draw(); });
        sh.body.querySelectorAll("[data-wc]").forEach(b => b.onclick = () => { wcat = b.dataset.wc; draw(); });
        const rnd = sh.body.querySelector("[data-rand]"); if (rnd) rnd.onclick = () => { randomOutfit(t); VR.sfx("brilho"); VR.toast("Visual aleatório aplicado.", "ok"); draw(); };
        const sv = sh.body.querySelector("[data-osave]"); if (sv) sv.onclick = () => { if ((t.outfits || []).length >= 3) return; (t.outfits = t.outfits || []).push(snapOutfit(t)); VR.save(); VR.sfx("click"); VR.toast("Visual salvo.", "ok"); draw(); };
        sh.body.querySelectorAll("[data-oap]").forEach(b => b.onclick = () => { applyOutfit(t, t.outfits[+b.dataset.oap]); VR.sfx("click"); VR.toast("Visual aplicado.", "ok"); draw(); });
        sh.body.querySelectorAll("[data-odel]").forEach(b => b.onclick = () => { t.outfits.splice(+b.dataset.odel, 1); VR.save(); draw(); });
        sh.body.querySelectorAll("img[data-me]").forEach(im => lookThumb(t.look || DEF_LOOK(), "body").then(u => { if (u) im.src = u; }));
        sh.body.querySelectorAll("img[data-of]").forEach(im => { const o = t.outfits[+im.dataset.of]; if (o) lookThumb(outfitLook(t, o), "body").then(u => { if (u) im.src = u; }); });
        sh.body.querySelectorAll("[data-eq]").forEach(b => b.onclick = () => { const c = byId(b.dataset.eq) || freeItem(b.dataset.eq); if (c) { equip(c); VR.sfx("click"); draw(); } });
        sh.body.querySelectorAll("[data-try]").forEach(b => b.onclick = () => { const c = byId(b.dataset.try); if (!c) return; VR.confirm(c.name, `Custa ${c.price} de ouro no Mercador${c.lvl ? " (nível " + c.lvl + ")" : ""}. Você tem ${gold()}.`, "Abrir Mercador", "Depois").then(ok => { if (ok) { sh.close(true); VR.openPanel("loja", "catalogo"); } }); });
        sh.body.querySelectorAll("[data-look]").forEach(el => el.onclick = () => { const L = t.look || (t.look = DEF_LOOK()), k = el.dataset.look, v = el.dataset.v; L[k] = k === "skin" || k === "eye" ? +v : v; VR.sfx("click"); refreshLook(); draw(); const d = sh.body.querySelector(".vr-town-look"); if (d) d.open = true; });
      };
      draw();
    } });
  }
  /* ================= Guarda-roupa: categorias, visual aleatório e conjuntos salvos ================= */
  let wcat = "body";
  const FXK = ["aura", "trilha", "luz", "nome", "tema", "mol", "titulo"];
  function wearable(t) {
    const owned = catalog().filter(c => t.owned[c.id] && fits(c) && c.kind !== "pet");
    const free = A() ? A().ITEMS.filter(i => ["body", "head", "hand", "offhand", "cape"].includes(i.slot) && i.rarity === "comum" && (i.slot !== "body" || !i.price || i.price <= 140) && !i.req.boss && !i.req.level && (!i.req.fem || isFem())).map(i => freeItem("eq:" + i.id)) : [];
    return free.concat(owned.filter(c => !free.some(f => f.ref === c.ref && f.slot === c.slot)));
  }
  function snapOutfit(t) {
    const L = t.look || DEF_LOOK(), fx = {}; FXK.forEach(k => { fx[k] = t.equip[k] || ""; });
    return { name: "Visual " + ((t.outfits || []).length + 1), eq: Object.assign({}, L.eq), acc: L.acc || "nenhum", body: (L.colors || {}).body, fx };
  }
  function outfitLook(t, o) {
    const L = JSON.parse(JSON.stringify(t.look || DEF_LOOK())); L.eq = Object.assign({}, o.eq); L.acc = o.acc; L.colors = Object.assign({}, L.colors, { body: o.body || (L.colors || {}).body });
    const A_ = A(), bi = A_ && A_.byId[L.eq.body]; if (bi && bi.req.fem && !isFem()) L.eq.body = "camisa";
    return L;
  }
  function applyOutfit(t, o) {
    if (!o) return;
    t.look = outfitLook(t, o);
    FXK.forEach(k => { const v = o.fx && o.fx[k]; if (v === "" || (v && t.owned[k + ":" + v])) t.equip[k] = v; });
    refreshLook(); VR.emit("town:equip", { outfit: true });
  }
  function randomOutfit(t) {
    const L = t.look || (t.look = DEF_LOOK()), all = wearable(t), pick = a => a[Math.floor(Math.random() * a.length)];
    L.eq = L.eq || {}; L.colors = L.colors || {};
    ["body", "head", "hand", "offhand", "cape"].forEach(sl => { const o = all.filter(c => c.slot === sl); if (!o.length) return; L.eq[sl] = sl !== "body" && Math.random() < 0.25 ? "" : pick(o).ref; });
    const ac = all.filter(c => c.slot === "acc"); if (ac.length) L.acc = Math.random() < 0.3 ? "nenhum" : pick(ac).ref;
    const co = all.filter(c => c.slot === "cor"); if (co.length) L.colors.body = pick(co).ref;
    refreshLook(); VR.emit("town:equip", { random: true });
  }
  function wardrobe(t) {
    const all = wearable(t), cats = CATS.filter(([k]) => k !== "pet" && all.some(c => c.slot === k));
    if (!cats.some(([k]) => k === wcat)) wcat = (cats[0] || ["body"])[0];
    const its = all.filter(c => c.slot === wcat), outs = t.outfits || [];
    return `<div class="vr-town-fit"><img class="vr-town-me" data-me alt="Seu herói vestido"><div><b>Seu visual agora</b><div class="vr-row wrap"><button class="vr-btn sm" data-rand>Aleatório</button><button class="vr-btn sm ghost" data-osave ${outs.length >= 3 ? "disabled" : ""}>Salvar visual (${outs.length}/3)</button></div></div></div>
      ${outs.length ? `<div class="vr-town-outs">${outs.map((o, i) => `<div class="vr-town-out"><img data-of="${i}" alt=""><b>${esc(o.name)}</b><div class="vr-row"><button class="vr-btn sm" data-oap="${i}">Aplicar</button><button class="vr-btn sm ghost danger-t" data-odel="${i}" aria-label="Apagar ${esc(o.name)}">Apagar</button></div></div>`).join("")}</div>` : ""}
      ${chips(cats.map(([k, n]) => [k, n, all.filter(c => c.slot === k).length]), wcat, "data-wc")}
      <div class="vr-town-ward">${its.map(c => `<button class="vr-town-it ${isOn(c) ? "on" : ""}" data-eq="${esc(c.id)}">${thumb(c)}<b>${esc(c.name)}</b><small>${isOn(c) ? "em uso" : "vestir"}</small></button>`).join("")}</div>
      ${(() => { const lk = catalog().filter(c => c.slot === wcat && c.kind === "eq" && !t.owned[c.id] && fits(c) && !all.some(o => o.ref === c.ref)); return lk.length ? `<h4 class="vr-town-lk">Para conseguir (${lk.length})</h4><div class="vr-town-ward">${lk.map(c => `<button class="vr-town-it lock" data-try="${esc(c.id)}">${thumb(c)}<b>${esc(c.name)}</b><small>${c.price} ouro${c.lvl ? " · nv " + c.lvl : ""}</small></button>`).join("")}</div>` : ""; })()}
      <p class="vr-hint">Peças novas: no Mercador (Catálogo), na Temporada ou trocando fragmentos de traje. Toque na peça em uso para tirar.</p>`;
  }
  function lookEditor(L) {
    const Ar = A(); if (!Ar || !L) return "";
    const on = (k, v) => String(L[k]) === String(v) ? "on" : "";
    const pics = (k, label, list) => `<h4 class="vr-town-lk">${label}</h4><div class="vr-town-lgrid">${list.map(([v, n]) => `<button class="vr-town-lopt ${on(k, v)}" data-look="${k}" data-v="${esc(v)}" title="${esc(n)}" aria-label="${esc(n)}"><img data-lk="${k}|${esc(v)}" alt=""><small>${esc(n)}</small></button>`).join("")}</div>`;
    const sw = (k, label, list) => `<h4 class="vr-town-lk">${label}</h4><div class="vr-town-lsw">${list.map(([v, col, n]) => `<button class="vr-town-sw ${on(k, v)}" data-look="${k}" data-v="${esc(v)}" style="background:${col}" title="${esc(n)}" aria-label="${esc(n)}"></button>`).join("")}</div>`;
    const fem = L.gender === "f";
    return `<details class="vr-town-look"><summary>Corpo e cabelo</summary>
      <h4 class="vr-town-lk">Corpo</h4><div class="vr-row wrap">${Ar.GENDERS.map(([v, n]) => `<button class="vr-btn sm ${on("gender", v) ? "" : "ghost"}" data-look="gender" data-v="${v}">${esc(n)}</button>`).join("")}</div>
      ${sw("skin", "Tom de pele", Ar.SKINS.map((c, i) => [i, c, "Tom " + (i + 1)]))}
      ${pics("hair", "Cabelo", Ar.HAIRS)}
      ${sw("hairColor", "Cor do cabelo", Ar.HAIRC.map((c, i) => [c, c, "Cor " + (i + 1)]))}
      ${pics("eyes", "Expressão", Ar.EYES)}
      ${sw("eye", "Cor dos olhos", Ar.EYEC.map((c, i) => [i, c, Ar.EYEC_N[i]]))}
      ${fem ? "" : pics("beard", "Barba", Ar.BEARDS)}
      <p class="vr-hint">Grátis e sem XP. Mexer na aparência não é agir: escolha uma vez e volte ao calabouço.</p></details>`;
  }

  /* ================= Arsenal: melhorias permanentes e consumíveis ================= */
  const UPGS = [
    { k: "botas", n: "Botas de viagem", ic: "feather", max: 3, p: [100, 200, 350], d: "+10% de velocidade de andar por nível." },
    { k: "mochila", n: "Mochila do aventureiro", ic: "chest_madeira", max: 2, p: [150, 300], d: "+1 carga diária de poder de classe por nível." },
    { k: "bussola", n: "Bússola de runas", ic: "map", max: 1, p: [180], d: "Ao entrar num reino, avisa a direção da runa apagada mais próxima." },
    { k: "cristal", n: "Lanterna de cristal", ic: "crystal", max: 1, p: [300], d: "+0,5 de luz para sempre." }
  ];
  const BAGS = [
    { k: "mapa", n: "Mapa do reino", ic: "map", p: 70, d: "Revela o mapa do reino em que você está." },
    { k: "retorno", n: "Pergaminho de retorno", ic: "scroll", p: 40, d: "Leva você de volta à entrada do reino." },
    { k: "chave", n: "Chave mestra", ic: "key", p: 90, d: "Depois de preparada, o próximo baú selado abre sem pergunta." },
    { k: "elixir", n: "Elixir de foco", ic: "pocao", p: 55, d: "Vida e lanterna cheias de uma vez." }
  ];
  const bagN = k => (st().bag || {})[k] | 0;
  VR.useItem = function (k) {
    const t = st(), S = VR.S, W = VR.World; t.bag = t.bag || {};
    if (!BAGS.some(b => b.k === k) || !(t.bag[k] > 0)) return false;
    if (k === "mapa") { if (!W || !W.m) return false; W.revealAll(); W.reveal(); VR.toast("<b>Mapa do reino</b> aberto: o reino inteiro está desenhado.", "ok"); }
    else if (k === "retorno") { if (!W || !W.m || !W.m.entry) return false; W.teleport(W.m.entry[0], W.m.entry[1]); VR.toast("<b>Pergaminho de retorno</b>: de volta à entrada do reino.", "ok"); }
    else if (k === "chave") { if (t.key) { VR.toast("A chave mestra já está preparada.", "warn"); return false; } t.key = true; VR.toast("<b>Chave mestra</b> pronta: o próximo baú selado abre sem pergunta.", "ok"); }
    else if (k === "elixir") { if (S.hero.oil >= 100 && S.hero.hp >= VR.maxHp()) { VR.toast("Você já está com tudo cheio.", "warn"); return false; } S.hero.oil = 100; VR.heal(VR.maxHp()); VR.sfx("brilho"); VR.toast("<b>Elixir de foco</b>: vida e lanterna cheias.", "ok"); }
    t.bag[k]--; VR.save(); VR.emit("hud"); VR.emit("town:use", { k });
    return true;
  };
  /* Bússola de runas: ao entrar num reino, diz onde está a runa apagada mais próxima */
  const DIR8 = ["a leste", "a sudeste", "ao sul", "a sudoeste", "a oeste", "a noroeste", "ao norte", "a nordeste"];
  VR.on("enter", () => {
    if (!VR.upg("bussola")) return;
    setTimeout(() => {
      try {
        const W = VR.World; if (!W || !W.m || !W.st) return;
        const runes = W.m.ents.filter(e => e.t === "rune" && !(W.st.runes[e.id] && W.st.runes[e.id].ok));
        if (!runes.length) { VR.toast("<b>Bússola:</b> todas as runas deste reino já estão acesas.", "ok"); return; }
        let best = null, bd = 1e9;
        runes.forEach(e => { const d = Math.hypot(e.x - W.hx, e.y - W.hy); if (d < bd) { bd = d; best = e; } });
        const a = Math.atan2(best.y - W.hy, best.x - W.hx), k = ((Math.round(a / (Math.PI / 4)) % 8) + 8) % 8;
        VR.toast(`<b>Bússola:</b> a runa apagada mais próxima fica ${DIR8[k]}, a uns ${Math.max(1, Math.round(bd))} passos.`, "ok");
      } catch (e) {}
    }, 700);
  });

  /* ================= painel: Mercador (Balcão · Catálogo · Arsenal) ================= */
  let scat = "body";
  const chips = (list, cur, attr) => `<div class="vr-town-chips">${list.map(([k, n, c]) => `<button class="vr-town-chip ${cur === k ? "on" : ""}" ${attr}="${k}">${n}${c != null ? `<small>${c}</small>` : ""}</button>`).join("")}</div>`;
  function panelShop(tab) {
    tab = tab === "catalogo" || tab === "arsenal" ? tab : "balcao";
    VR.sheet({ title: "Mercador", eyebrow: "Balcão do dia · catálogo · arsenal", cls: "full vr-town", render: sh => {
      const draw = () => {
        const t = st(), sk = stock(), S = VR.S, lvl = S.hero.lvl, tl = t.torch || 0;
        t.upg = t.upg || {}; t.bag = t.bag || {};
        const line = LINES_M[U.hash(U.dk()) % LINES_M.length];
        const fullHp = S.hero.oil >= 100 && S.hero.hp >= VR.maxHp();
        const staples = [
          { k: "escudo", ic: "escudo", n: "Escudo de sequência", d: `Protege a sequência num dia sem ação. Você tem ${S.streak.freezes}/3.`, p: 60, off: S.streak.freezes >= 3 ? "Máximo de 3" : "" },
          { k: "pocao", ic: "pocao", n: "Óleo e poção", d: "Lanterna cheia e +30 de vida.", p: 25, off: fullHp ? "Já está cheio" : "" },
          { k: "tocha", ic: "torch", n: tl < 3 ? `Tocha melhor (nível ${tl + 1})` : "Tocha melhor", d: tl < 3 ? `+0,3 de luz para sempre. Você tem ${tl}/3.` : "Sua tocha já está no máximo (3/3).", p: TORCH[tl] || 0, off: tl >= 3 ? "Máximo" : "" }
        ];
        const card = c => {
          const own = !!t.owned[c.id], lock = c.lvl && c.lvl > lvl, deal = isDeal(c), price = c.rare ? c.frag : priceOf(c);
          return `<div class="vr-town-ware ${own ? "own" : ""}">${dressable(c) ? `<button class="vr-town-pv" data-prev="${esc(c.id)}" aria-label="Ver no herói">${thumb(c)}</button>` : thumb(c)}<div><b>${esc(c.name)}</b><small>${SLOT_N[c.slot]} · <span class="vr-town-rar ${c.rar}">${RAR_N[c.rar] || ""}</span>${deal && !own ? ` · <span class="vr-town-deal">-20% hoje</span>` : ""}${c.kind === "cor" ? " · tinge camiseta, moletom e regata" : ""}${c.kind === "pet" ? " · só visual" : ""}</small></div>
            ${own ? `<button class="vr-btn sm ghost" data-wear="${esc(c.id)}">${isOn(c) ? "Em uso" : "Vestir"}</button>` : lock ? `<span class="vr-pill mid">nível ${c.lvl}</span>` : `<button class="vr-btn sm" data-buy="${esc(c.id)}">${img(c.rare ? "gem" : "coin", "vr-town-ic")}${price}</button>`}</div>`;
        };
        let body = "";
        if (tab === "balcao") {
          body = `<h3 class="vr-h3">Sempre no balcão</h3>
          <div class="vr-town-wares">${staples.map(s => `<div class="vr-town-ware">${img(s.ic, "vr-town-thumb")}<div><b>${esc(s.n)}</b><small>${esc(s.d)}</small></div>${s.off ? `<span class="vr-pill mid">${esc(s.off)}</span>` : `<button class="vr-btn sm" data-staple="${s.k}">${img("coin", "vr-town-ic")}${s.p}</button>`}</div>`).join("")}</div>
          <h3 class="vr-h3">Vitrine de hoje <small class="vr-mono">20% de desconto · muda amanhã</small></h3>
          ${sk.cos.length ? `<div class="vr-town-wares">${sk.cos.map(id => byId(id)).filter(Boolean).map(card).join("")}</div>` : `<p class="vr-empty">Você já tem tudo o que eu vendo. Respeito.</p>`}
          <h3 class="vr-h3">Troca de fragmentos</h3>
          <p class="vr-hint">Fragmentos de traje saem dos baús-surpresa, depois de ações reais. Peças épicas e lendárias de traje só por aqui ou na Temporada.</p>
          ${sk.rare.length ? `<div class="vr-town-wares">${sk.rare.map(id => byId(id)).filter(Boolean).map(card).join("")}</div>` : `<p class="vr-empty">Nada raro hoje.</p>`}`;
        } else if (tab === "catalogo") {
          const all = catalog().filter(c => fits(c)), cnt = k => all.filter(c => c.slot === k).length;
          const list = all.filter(c => c.slot === scat).sort((a, b) => (a.rare - b.rare) || ((a.rare ? a.frag : a.price) - (b.rare ? b.frag : b.price)));
          const have = list.filter(c => t.owned[c.id]).length;
          body = `<p class="vr-hint">Tudo o que o Mercador vende, a qualquer hora e sem sorteio. Escolha uma categoria.</p>
          ${chips(CATS.filter(([k]) => cnt(k)).map(([k, n]) => [k, n, cnt(k)]), scat, "data-cat")}
          <p class="vr-mono">${esc(SLOT_N[scat])} · você tem ${have}/${list.length}</p>
          <div class="vr-town-wares">${list.map(card).join("")}</div>`;
        } else {
          body = `<p class="vr-hint">Melhorias que ficam e itens de uma vez para usar no mapa. Nada aqui dá XP: só facilita o caminho.</p>
          <h3 class="vr-h3">Melhorias permanentes</h3>
          <div class="vr-town-wares">${UPGS.map(u => {
            const n = VR.upg(u.k), max = n >= u.max;
            return `<div class="vr-town-ware">${img(u.ic, "vr-town-thumb")}<div><b>${esc(u.n)} <span class="vr-mono">${n}/${u.max}</span></b><small>${esc(u.d)}</small></div>${max ? `<span class="vr-pill ok">Máximo</span>` : `<button class="vr-btn sm" data-upg="${u.k}">${img("coin", "vr-town-ic")}${u.p[n]}</button>`}</div>`;
          }).join("")}</div>
          <h3 class="vr-h3">Para usar no mapa</h3>
          <div class="vr-town-wares">${BAGS.map(b => {
            const q = bagN(b.k), armed = b.k === "chave" && t.key;
            return `<div class="vr-town-ware">${img(b.ic, "vr-town-thumb")}<div><b>${esc(b.n)} <span class="vr-mono">x${q}</span></b><small>${esc(b.d)}${armed ? " Preparada agora." : ""}</small></div>
              <div class="vr-town-btns">${q > 0 ? `<button class="vr-btn sm ghost" data-use="${b.k}">Usar</button>` : ""}<button class="vr-btn sm" data-bag="${b.k}">${img("coin", "vr-town-ic")}${b.p}</button></div></div>`;
          }).join("")}</div>
          <p class="vr-hint">O escudo de sequência fica no Balcão.</p>`;
        }
        sh.set(`<div class="vr-town-npc"><div class="vr-town-npc-a"></div><div><p class="vr-say">“${esc(line)}”</p>${wallet()}</div></div>
          ${tabs([["balcao", "Balcão"], ["catalogo", "Catálogo"], ["arsenal", "Arsenal"]], tab)}
          ${body}
          <p class="vr-hint">Só ouro do jogo. Nada aqui custa dinheiro de verdade, e nada some: o que não comprar hoje pode voltar outro dia.</p>
          ${nav([["heroi", "Herói", "helm"], ["temporada", "Temporada", "medal"]])}`);
        sh.body.querySelector(".vr-town-npc-a").appendChild(tileArt("golden_statue", 72));
        hydrate(sh.body);
        sh.body.querySelectorAll("[data-t]").forEach(b => b.onclick = () => { tab = b.dataset.t; draw(); });
        sh.body.querySelectorAll("[data-cat]").forEach(b => b.onclick = () => { scat = b.dataset.cat; draw(); });
        sh.body.querySelectorAll("[data-prev]").forEach(b => b.onclick = () => preview(byId(b.dataset.prev), draw));
        bindNav(sh);
        sh.body.querySelectorAll("[data-staple]").forEach(b => b.onclick = () => {
          const k = b.dataset.staple, s = staples.find(x => x.k === k); if (!s || s.off || !pay(s.p, s.n)) return;
          if (k === "escudo") S.streak.freezes = Math.min(3, S.streak.freezes + 1);
          if (k === "pocao") { S.hero.oil = 100; VR.heal(30); }
          if (k === "tocha") t.torch = Math.min(3, (t.torch || 0) + 1);
          VR.save(); VR.emit("hud"); VR.emit("town:buy", { id: k, price: s.p, cur: "ouro" }); VR.toast("Comprado: <b>" + esc(s.n) + "</b>.", "ok"); draw();
        });
        sh.body.querySelectorAll("[data-buy]").forEach(b => b.onclick = () => { if (buy(byId(b.dataset.buy))) draw(); });
        sh.body.querySelectorAll("[data-wear]").forEach(b => b.onclick = () => { const c = byId(b.dataset.wear); if (c && !isOn(c)) { equip(c); VR.toast("Pronto, em uso."); draw(); } });
        sh.body.querySelectorAll("[data-upg]").forEach(b => b.onclick = () => {
          const u = UPGS.find(x => x.k === b.dataset.upg), n = VR.upg(u.k); if (!u || n >= u.max || !pay(u.p[n], u.n)) return;
          t.upg[u.k] = n + 1; VR.save(); VR.emit("hud"); VR.emit("town:buy", { id: "upg:" + u.k, price: u.p[n], cur: "ouro" });
          VR.toast(`<b>${esc(u.n)}</b> no nível ${n + 1}.`, "ok"); draw();
        });
        sh.body.querySelectorAll("[data-bag]").forEach(b => b.onclick = () => {
          const it = BAGS.find(x => x.k === b.dataset.bag); if (!it || !pay(it.p, it.n)) return;
          t.bag[it.k] = bagN(it.k) + 1; VR.save(); VR.emit("hud"); VR.emit("town:buy", { id: "bag:" + it.k, price: it.p, cur: "ouro" });
          VR.toast("Comprado: <b>" + esc(it.n) + "</b>.", "ok"); draw();
        });
        sh.body.querySelectorAll("[data-use]").forEach(b => b.onclick = () => {
          const k = b.dataset.use;
          if (VR.useItem(k)) { if (k === "mapa" || k === "retorno") VR.closeAll(); else draw(); }
        });
      };
      draw();
    } });
  }

  /* ================= painel: Guardião do Sono (ajustes) ================= */
  function applyDpad() {
    try { const v = VR.S && VR.S.settings.dpad; if (!v || v === "auto") document.body.classList.toggle("touch", matchMedia("(pointer: coarse)").matches); else document.body.classList.toggle("touch", v === "sempre"); } catch (e) {}
  }
  VR.on("enter", applyDpad);
  const TONES = [["acolhedor", "Acolhedor", "Mostra o que falta, sem bronca."], ["tatico", "Tático", "Direto ao ponto, só fatos."], ["provocador", "Provocador", "Cutuca o comportamento, nunca você."], ["silencio", "Silêncio", "O Reflexo não fala. Só os números."]];
  function panelSettings() {
    VR.sheet({ title: "Torre do Guardião", eyebrow: "Sono, ajustes e backup", cls: "full vr-town", render: sh => {
      const draw = () => {
        const S = VR.S, ec = VR.ns("econ", {}), cut = cutoffH(), hasDuties = !!(S.duties || VR.Duties), t = st();
        const opt = (list, v) => list.map(([k, n]) => `<option value="${k}" ${String(v) === String(k) ? "selected" : ""}>${n}</option>`).join("");
        sh.set(`<div class="vr-town-npc"><div class="vr-town-npc-a"></div><div><p class="vr-say">“Sono também é treino. Depois do corte, nada aqui dá XP: amanhã vale de novo.”</p>
            <p class="vr-mono">Corte: ${fmtH(cut)} · ${VR.sleepLocked() ? "agora é hora de dormir" : "ainda dá tempo de agir"}</p></div></div>
          <h3 class="vr-h3">Sono</h3>
          <div class="vr-2"><label class="vr-f"><span>Hora de dormir</span><div class="vr-row"><select class="vr-in" data-sh aria-label="Hora">${opt([20, 21, 22, 23].map(h => [h, h + "h"]), S.settings.sleepHour)}</select><select class="vr-in" data-sm aria-label="Minutos">${opt([0, 15, 30, 45].map(m => [m, String(m).padStart(2, "0") + " min"]), ec.sleepMin || 0)}</select></div></label>
          <label class="vr-f"><span>Acordei tarde a partir de</span><select data-wl>${opt([8, 9, 10, 11, 12, 13, 14].map(h => [h, h + "h"]), ec.wakeLate || 11)}</select></label></div>
          <p class="vr-hint">Sono regular protege a memória e a saúde, e é parte do treino. Depois do corte o jogo registra o que você fez, mas não paga XP nem ouro. Acordou tarde? O dia não acabou: vira Dia Curto, e 3 golpes salvam ele.</p>
          <h3 class="vr-h3">Tom do Reflexo</h3>
          <div class="vr-town-tones">${TONES.map(([k, n, d]) => `<label class="vr-town-tone ${S.settings.tone === k ? "on" : ""}"><input type="radio" name="vrtone" value="${k}" ${S.settings.tone === k ? "checked" : ""}><b>${n}</b><small>${d}</small></label>`).join("")}</div>
          <h3 class="vr-h3">Provas e metas com data</h3><p class="vr-hint">Aparecem na contagem do topo e na fala do Oficial. Deixe em branco para não usar.</p>
          ${[0, 1].map(i => { VR.goals(); const g = S.settings.goals[i] || {}; return `<div class="vr-2"><label class="vr-f"><span>Prova ou meta ${i + 1}</span><input data-gn="${i}" maxlength="24" placeholder="${i ? "Outra prova" : "Ex.: ENEM, OAB, concurso"}" value="${U.esc(g.name || "")}"></label><label class="vr-f"><span>Data</span><input type="date" data-gd="${i}" value="${U.esc(g.date || "")}"></label></div>`; }).join("")}
          <label class="vr-check"><input type="checkbox" data-pack ${S.settings.pack === "pmal" ? "checked" : ""}> Sugestões de vilões do edital PMAL/CBMAL</label>
          <h3 class="vr-h3">Ritmo do jogo</h3>
          <label class="vr-f"><span>Teto diário de XP: <b data-capv>${ec.capXp || 600}</b></span><input type="range" min="300" max="1000" step="50" value="${ec.capXp || 600}" data-cap></label>
          <p class="vr-hint">Ao bater o teto, o jogo para de pagar. Ele não deve roubar o tempo da tarefa.</p>
          ${hasDuties ? `<label class="vr-f"><span>Inimigos ativos por dia</span><select data-max>${opt([2, 3, 4, 5, 6].map(n => [n, n]), (S.duties && S.duties.maxToday) || 4)}</select></label><p class="vr-hint">De 3 a 5 é o recomendado: planejar demais também é um vilão.</p>` : ""}
          <label class="vr-check"><input type="checkbox" data-wf ${S.streak.weekendsFree ? "checked" : ""}> Fim de semana livre (sábado e domingo não quebram a sequência)</label>
          <h3 class="vr-h3">Tela e som</h3>
          <label class="vr-check"><input type="checkbox" data-set="sound" ${S.settings.sound ? "checked" : ""}> Sons</label>
          <label class="vr-check"><input type="checkbox" data-set="reduce" ${S.settings.reduce ? "checked" : ""}> Menos animação</label>
          <label class="vr-check"><input type="checkbox" data-set="typed" ${S.settings.typed !== false ? "checked" : ""}> Campo para digitar a resposta</label>
          <label class="vr-check"><input type="checkbox" data-gauto ${!S.guide || S.guide.auto !== false ? "checked" : ""}> Explicar cada parte do jogo na primeira vez que eu abrir</label>
          <div class="vr-row wrap"><button class="vr-btn sm ghost" data-guia>Abrir o manual (Como jogar)</button><button class="vr-btn sm ghost" data-greset>Mostrar as explicações de novo</button></div>
          <label class="vr-f"><span>Direcional na tela</span><select data-dpad>${opt([["auto", "Automático (só no toque)"], ["sempre", "Sempre mostrar"], ["nunca", "Nunca mostrar"]], S.settings.dpad || "auto")}</select></label>
          ${VR.Notify ? notifyHtml() : ""}
          <h3 class="vr-h3">Backup</h3>
          <p class="vr-p">Salve um arquivo com todo o seu progresso (e os dados do Dojo). Guarde no Drive ou mande para você mesmo.</p>
          <p class="vr-hint">Fotos, áudios e PDFs da biblioteca ficam no aparelho e não vão no arquivo.${t.lastBackup ? " Último backup: " + U.fmtDate(t.lastBackup) + "." : ""}</p>
          ${VR.S.anki && VR.S.anki.decks.length ? `<label class="vr-check"><input type="checkbox" data-expanki checked> Incluir baralhos do Anki (arquivo separado: vencerpg-anki-….json)</label>` : ""}
          <div class="vr-row wrap"><button class="vr-btn sm" data-exp>Exportar backup</button><label class="vr-btn sm ghost">Importar backup<input type="file" accept=".json,application/json" data-imp hidden></label><button class="vr-btn sm ghost" data-imparts>Importar PAO, palácios, textos</button></div>
          <h3 class="vr-h3">Outros</h3>
          <div class="vr-row wrap"><button class="vr-btn sm ghost" data-intro>Ver abertura</button><button class="vr-btn sm ghost" data-old>Ficha antiga</button><button class="vr-btn sm ghost danger-t" data-reset>Recomeçar do zero</button></div>
          <p class="vr-hint">Arte: Dungeon Crawl Stone Soup (CC0), LPC (CC-BY-SA 3.0/GPL 3.0), 7Soul (CC0), sons Kenney (CC0). Fontes: Pixelify Sans, Instrument Sans e Red Hat Mono (OFL). Detalhes em CREDITOS.md.</p>`);
        sh.body.querySelector(".vr-town-npc-a").appendChild(tileArt("column0", 72));
        const $ = s => sh.body.querySelector(s), saved = () => { VR.save(); VR.emit("hud"); };
        $("[data-sh]").onchange = e => { S.settings.sleepHour = U.clamp(+e.target.value || 23, 20, 23); saved(); draw(); };
        $("[data-sm]").onchange = e => { ec.sleepMin = U.clamp(+e.target.value || 0, 0, 59); saved(); draw(); };
        $("[data-wl]").onchange = e => { ec.wakeLate = U.clamp(+e.target.value || 11, 6, 16); saved(); };
        sh.body.querySelectorAll("input[name=vrtone]").forEach(r => r.onchange = () => { S.settings.tone = r.value; saved(); draw(); });
        const cap = $("[data-cap]"); cap.oninput = () => { $("[data-capv]").textContent = cap.value; }; cap.onchange = () => { ec.capXp = U.clamp(+cap.value, 300, 1000); saved(); };
        const mx = $("[data-max]"); if (mx) mx.onchange = () => { const D = VR.ns("duties", {}); D.maxToday = +mx.value; saved(); };
        $("[data-wf]").onchange = e => { S.streak.weekendsFree = e.target.checked; saved(); };
        const saveGoals = () => { S.settings.goals = [0, 1].map(i => ({ name: $(`[data-gn="${i}"]`).value.trim(), date: $(`[data-gd="${i}"]`).value })).filter(g => g.name && g.date); saved(); };
        sh.body.querySelectorAll("[data-gn],[data-gd]").forEach(i => i.onchange = saveGoals);
        $("[data-pack]").onchange = e => { S.settings.pack = e.target.checked ? "pmal" : ""; saved(); };
        sh.body.querySelectorAll("[data-set]").forEach(i => i.onchange = () => { S.settings[i.dataset.set] = i.checked; saved(); });
        $("[data-gauto]").onchange = e => { S.guide = S.guide || { seen: {} }; S.guide.auto = e.target.checked; saved(); };
        $("[data-guia]").onclick = () => VR.openPanel("guia");
        $("[data-greset]").onclick = () => { S.guide = { seen: {}, auto: true }; saved(); VR.toast("Pronto: cada parte se explica de novo na próxima vez.", "ok"); draw(); };
        $("[data-dpad]").onchange = e => { S.settings.dpad = e.target.value; saved(); applyDpad(); };
        if (VR.Notify) bindNotify(sh, draw);
        $("[data-exp]").onclick = async () => { const ea = $("[data-expanki]"); await exportBackup(!!(ea && ea.checked)); draw(); };
        $("[data-imp]").onchange = e => importBackup(e.target.files[0]);
        $("[data-imparts]").onclick = () => { if (VR.Import) VR.Import.open(); };
        $("[data-intro]").onclick = () => { sh.close(true); if (VR.intro) VR.intro(true); };
        $("[data-old]").onclick = () => VR.openPanel("heroiBase");
        $("[data-reset]").onclick = async () => {
          if (!(await VR.confirm("Recomeçar do zero?", "Todo o progresso do Vencerpg é apagado e os mapas são gerados de novo. O Dojo não é tocado. Uma cópia fica guardada no aparelho (“vencerpg-v1-antigo”). Exporte um backup antes, se quiser.", "Recomeçar"))) return;
          localStorage.setItem(VR.KEY + "-antigo", localStorage.getItem(VR.KEY) || ""); replaceState(VR.defaults()); location.reload();
        };
      };
      draw();
    } });
  }
  /* ---------- avisos (check-ins) ---------- */
  function notifyHtml() {
    const N = VR.Notify, P = N.prefs(), ok = N.permitted();
    const status = !P.on ? "Desligados." : !ok ? "Ligados, mas falta permitir as notificações no aparelho." : N.native() ? "Ligados: chegam mesmo com o app fechado." : "Ligados: no navegador só aparecem com o app aberto.";
    const row = (k, label, time) => `<div class="vr-notify-row"><label class="vr-check"><input type="checkbox" data-nk="${k}" ${P[k].on ? "checked" : ""} ${P.on ? "" : "disabled"}> ${label}</label>${time ? `<input type="time" data-nt="${k}" value="${esc(P[k].hm)}" ${P.on ? "" : "disabled"}>` : ""}</div>`;
    return `<h3 class="vr-h3">Avisos</h3>
      <label class="vr-check"><input type="checkbox" data-non ${P.on ? "checked" : ""}> Receber avisos no celular</label>
      <p class="vr-hint" data-nstatus>${status}</p>
      ${row("duties", "Deveres com horário (30 min antes)")}
      ${row("villains", "Vilões: quando aparecem e na véspera de fugir")}
      ${row("cards", "Cartas vencidas", true)}
      ${row("memo", "Treino de memória", true)}
      ${row("reflexo", "Check-in do Reflexo", true)}
      <p class="vr-hint">No máximo 6 por dia e nada depois do seu horário de dormir. Dever com horário = âncora com hora (ex.: 13:30). Se os avisos atrasarem, tire o Vencerpg da otimização de bateria do Android.</p>
      <div class="vr-row wrap"><button class="vr-btn sm ghost" data-ntest>Testar aviso</button></div>`;
  }
  function bindNotify(sh, draw) {
    const N = VR.Notify, P = N.prefs(), q = s => sh.body.querySelector(s);
    q("[data-non]").onchange = async e => { await N.enable(e.target.checked); draw(); };
    sh.body.querySelectorAll("[data-nk]").forEach(i => i.onchange = () => { P[i.dataset.nk].on = i.checked; VR.save(); N.reschedule(); });
    sh.body.querySelectorAll("[data-nt]").forEach(i => i.onchange = () => { if (/^\d{2}:\d{2}$/.test(i.value)) { P[i.dataset.nt].hm = i.value; VR.save(); N.reschedule(); } });
    q("[data-ntest]").onclick = async () => { if (!N.permitted()) await N.enable(true); N.test(); if (!N.permitted()) VR.toast("Permita as notificações no aparelho para receber os avisos.", "warn"); };
  }
  function backupData() {
    VR.save(true);
    let state = null; try { state = JSON.parse(localStorage.getItem(VR.KEY)); } catch (e) {}
    return { app: "vencerpg", v: 2, ts: Date.now(), note: "Mídia da biblioteca (IndexedDB) não incluída.", vencerpg: state || JSON.parse(JSON.stringify(VR.S)), dojo: VR.Dojo.raw() };
  }
  function saveText(name, txt) {
    if (window.DojoNative && DojoNative.saveFile) { try { DojoNative.saveFile(name, txt); } catch (e) {} }
    else {
      const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([txt], { type: "application/json" })); a.download = name; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    }
  }
  async function exportBackup(withAnki) {
    st().lastBackup = Date.now();
    const data = backupData(), txt = JSON.stringify(data), name = `vencerpg-backup-${U.dk()}.json`;
    saveText(name, txt);
    VR.toast("Backup exportado: <b>" + esc(name) + "</b>.", "ok");
    VR.emit("town:backup", { name, bytes: txt.length });
    if (withAnki && VR.AnkiStore) {
      try {
        const an = `vencerpg-anki-${U.dk()}.json`, dump = await VR.AnkiStore.exportAll();
        saveText(an, JSON.stringify(dump));
        VR.toast(`Baralhos do Anki: <b>${esc(an)}</b> (${dump.cards.length} cartas).`, "ok");
      } catch (e) { VR.toast("Não consegui exportar os baralhos do Anki.", "warn"); }
    }
  }
  async function importAnkiBackup(d) {
    const n = await VR.AnkiStore.importAll(d);
    const A = VR.ns("anki", () => ({ decks: [], fight: null }));
    (await VR.AnkiStore.decksSummary(Date.now())).forEach(x => {
      const old = A.decks.find(k => k.name === x.name);
      if (old) old.count = x.count; else A.decks.push({ name: x.name, count: x.count, map: -1, at: Date.now() });
    });
    VR.save(); VR.emit("anki:changed");
    VR.toast(`${n} cartas do Anki restauradas.`, "ok");
  }
  VR.Backup = { importAnki: d => importAnkiBackup(d) };
  function importBackup(f) {
    if (!f) return;
    f.text().then(async t => {
      let d = null; try { d = JSON.parse(t); } catch (er) { d = VR.Import && VR.Import.parseLoose ? VR.Import.parseLoose(t) : null; }
      if (!d) { VR.toast("Não consegui ler esse arquivo. Use Menu › Importar › Arquivo de backup para ver o motivo.", "warn"); return; }
      if (d.kind === "vencerpg-anki" && VR.AnkiStore) { try { await importAnkiBackup(d); } catch (e) { VR.toast("Backup do Anki inválido.", "warn"); } return; }
      if (d && d.app !== "vencerpg" && VR.Import && VR.Import.fromJSON) {
        const src = VR.Import.fromJSON(d, f.name);
        if (src) { VR.Import.picker(src); return; }
      }
      if (!d || d.app !== "vencerpg" || !d.vencerpg || d.vencerpg.v !== 1) { VR.toast("Esse arquivo não é um backup do Vencerpg nem do Dojo.", "warn"); return; }
      const when = d.ts ? new Date(d.ts).toLocaleDateString("pt-BR") : "?";
      if (!(await VR.confirm("Importar backup?", `Backup de ${when}. O progresso atual será substituído pelo do arquivo${d.dojo ? " (o do Dojo também)" : ""}. Uma cópia do atual fica guardada no aparelho.`, "Importar"))) return;
      localStorage.setItem(VR.KEY + "-antigo", localStorage.getItem(VR.KEY) || "");
      if (d.dojo) localStorage.setItem("dojo-memoria-v8", JSON.stringify(d.dojo));
      VR.emit("town:import", { ts: d.ts });
      replaceState(d.vencerpg);
      location.reload();
    });
  }
  /* o núcleo salva o objeto de estado no pagehide: trocamos o conteúdo no lugar,
     senão o save automático gravaria o estado antigo por cima do backup/recomeço */
  function replaceState(next) {
    const S = VR.S;
    Object.keys(S).forEach(k => delete S[k]);
    Object.assign(S, JSON.parse(JSON.stringify(next)));
    localStorage.setItem(VR.KEY, JSON.stringify(S));
  }
  /* ================= criação do personagem (abertura) ================= */
  function creator(root) {
    const t = st(); if (!t.look) t.look = DEF_LOOK();
    const draw = () => {
      const L = t.look, Ar = A(); if (!Ar) { root.innerHTML = ""; return; }
      L.colors = L.colors || {}; L.eq = L.eq || {};
      const outs = wearable(t).filter(c => c.slot === "body");
      root.innerHTML = `<div class="vr-hc"><div class="vr-hc-stage"><img class="vr-hc-me" data-me alt="Seu herói"><button class="vr-btn sm ghost" data-rand>Sortear visual</button></div>
        <div class="vr-hc-opts">${lookEditor(L).replace('<details class="vr-town-look">', '<details class="vr-town-look" open>').replace(/<p class="vr-hint">Grátis e sem XP[^<]*<\/p>/, "")}
        <h4 class="vr-town-lk">Roupa</h4><div class="vr-town-ward">${outs.map(c => `<button class="vr-town-it ${isOn(c) ? "on" : ""}" data-ceq="${esc(c.id)}">${thumb(c)}<b>${esc(c.name)}</b></button>`).join("")}</div>
        <h4 class="vr-town-lk">Cor da roupa</h4><div class="vr-town-lsw">${Ar.BODYC.map((c, i) => `<button class="vr-town-sw ${L.colors.body === c ? "on" : ""}" data-col="${esc(c)}" style="background:${esc(c)}" aria-label="Cor ${i + 1}"></button>`).join("")}</div></div></div>`;
      hydrate(root);
      root.querySelectorAll("img[data-me]").forEach(im => lookThumb(L, "body").then(u => { if (u) im.src = u; }));
      const keepScroll = fn => { const o = root.querySelector(".vr-hc-opts"), y = o ? o.scrollTop : 0; fn(); const n = root.querySelector(".vr-hc-opts"); if (n) n.scrollTop = y; };
      root.querySelectorAll("[data-look]").forEach(el => el.onclick = () => keepScroll(() => { const k = el.dataset.look, v = el.dataset.v; L[k] = k === "skin" || k === "eye" ? +v : v; if (k === "gender") { const bi = Ar.byId[L.eq.body]; if (bi && bi.req.fem && v !== "f") L.eq.body = "camisa"; } VR.sfx("click"); refreshLook(); draw(); }));
      root.querySelectorAll("[data-ceq]").forEach(el => el.onclick = () => keepScroll(() => { const c = freeItem(el.dataset.ceq) || byId(el.dataset.ceq); if (c) { L.eq.body = c.ref; VR.sfx("click"); refreshLook(); draw(); } }));
      root.querySelectorAll("[data-col]").forEach(el => el.onclick = () => keepScroll(() => { L.colors.body = el.dataset.col; if (!["camisa", "moletom", "regata", "vestido", "saia"].includes(L.eq.body || "camisa")) L.eq.body = "camisa"; VR.sfx("click"); refreshLook(); draw(); }));
      root.querySelector("[data-rand]").onclick = () => {
        const pick = a => a[Math.floor(Math.random() * a.length)];
        L.gender = pick(Ar.GENDERS)[0]; L.skin = Math.floor(Math.random() * Ar.SKINS.length); L.hair = pick(Ar.HAIRS)[0]; L.hairColor = pick(Ar.HAIRC);
        L.eyes = pick(Ar.EYES)[0]; L.eye = Math.floor(Math.random() * Ar.EYEC.length); L.beard = L.gender === "f" ? "nenhuma" : pick(Ar.BEARDS)[0];
        const o = wearable(t).filter(c => c.slot === "body"); if (o.length) L.eq.body = pick(o).ref; L.colors.body = pick(Ar.BODYC);
        VR.sfx("brilho"); refreshLook(); draw();
      };
    };
    draw();
  }
  VR.Town = { exportBackup, importBackup, backupData, creator };

  /* ================= painel: Mapa-Múndi (meu progresso) ================= */
  function ring(ws) {
    const R = 50, C = 2 * Math.PI * R, seg = C / 7, gap = 5, today = U.dk();
    const segs = ws.keys.map((k, i) => { const won = VR.dayWon(k), fut = k > today, cls = won ? "won" : fut ? "fut" : k === today ? "now" : "miss"; return `<circle class="${cls}" r="${R}" cx="60" cy="60" stroke-dasharray="${(seg - gap).toFixed(2)} ${(C - seg + gap).toFixed(2)}" stroke-dashoffset="${(-i * seg).toFixed(2)}"/>`; }).join("");
    return `<svg class="vr-town-ring" viewBox="0 0 120 120" role="img" aria-label="${ws.won} de 7 dias vencidos"><g transform="rotate(-90 60 60)">${segs}</g><text x="60" y="62" text-anchor="middle" class="big">${ws.won}/${ws.goal}</text><text x="60" y="80" text-anchor="middle" class="sm">DIAS</text></svg>`;
  }
  function openDuties() {
    try {
      const D = VR.Duties; let arr = null;
      if (D) for (const fn of ["open", "active", "list", "all"]) if (typeof D[fn] === "function") { const r = D[fn](); if (Array.isArray(r)) { arr = r; break; } }
      if (!arr && VR.S.duties) arr = [VR.S.duties.list, VR.S.duties.items, VR.S.duties.all, VR.S.duties.duties].find(Array.isArray) || null;
      if (!arr) return null;
      return arr.filter(d => d && !d.done && !d.doneAt && !["done", "feito", "derrotado", "concluido", "arquivado", "vencido"].includes(d.status));
    } catch (e) { return null; }
  }
  function panelProgress(tab) {
    tab = tab || "semana";
    VR.sheet({ title: "Mapa-Múndi", eyebrow: "Meu progresso de verdade", cls: "full vr-town", render: sh => {
      const draw = () => {
        const t = st(), ws = VR.weekScore(), wp = VR.weekScore(1), now = sumDays(ws.keys), prev = sumDays(wp.keys);
        const wdi = (new Date().getDay() + 6) % 7, prevSoFar = sumDays(wp.keys.slice(0, wdi + 1));
        let body = "";
        if (tab === "semana") {
          const maxA = Math.max(1, ...Object.keys(VR.AREAS).map(a => now.areas[a] || 0));
          const vs = (a, b) => `<span class="vr-town-vs ${a > b ? "up" : a < b ? "down" : ""}">${a > b ? "▲" : a < b ? "▼" : "="} ${fmtN(b)} antes</span>`;
          body = `<div class="vr-town-week">${ring(ws)}<div>
              <p class="vr-p"><b>Meta: 5 de 7.</b> ${ws.won >= 5 ? "Semana ganha. O resto é bônus." : `Faltam ${5 - ws.won} dia(s) vencido(s). Dia vencido = 3 ações reais.`}</p>
              <div class="vr-race"><p class="vr-mono">ações: você × você da semana passada (até ${WD[wdi]})</p>
              <div class="vr-race-row"><span>Agora</span><div class="vr-bar me"><i style="width:${pct(now.acts, Math.max(now.acts, prevSoFar.acts, 1))}%"></i></div><b>${now.acts}</b></div>
              <div class="vr-race-row"><span>Passada</span><div class="vr-bar rival"><i style="width:${pct(prevSoFar.acts, Math.max(now.acts, prevSoFar.acts, 1))}%"></i></div><b>${prevSoFar.acts}</b></div></div>
              <p class="vr-hint">Semana passada inteira: ${wp.won}/7 dias, ${prev.acts} ações.</p></div></div>
            <h3 class="vr-h3">Resultados reais desta semana</h3>
            <div class="vr-town-kpis">
              <div><b>${now.pages}</b><small>páginas lidas</small>${vs(now.pages, prevSoFar.pages)}</div>
              <div><b>${now.questions}</b><small>questões · ${pct(now.correct, now.questions)}% certas</small>${vs(now.questions, prevSoFar.questions)}</div>
              <div><b>${now.minutes}</b><small>min de foco</small>${vs(now.minutes, prevSoFar.minutes)}</div>
              <div><b>${now.words + now.digits}</b><small>palavras e dígitos memorizados</small>${vs(now.words + now.digits, prevSoFar.words + prevSoFar.digits)}</div>
            </div><p class="vr-hint">“antes” = semana passada até o mesmo dia da semana.</p>
            <h3 class="vr-h3">Ações por área</h3>
            <div class="vr-town-areas">${Object.entries(VR.AREAS).map(([k, a]) => `<div><span>${img(a.icon)}${esc(a.name)}</span><div class="vr-town-abar"><i style="width:${pct(now.areas[k] || 0, maxA)}%;background:${a.color}"></i></div><b>${now.areas[k] || 0}</b></div>`).join("")}</div>
            ${(now.areas.familia || 0) > 0 && !(now.areas.saude || 0) ? `<p class="vr-hint mid">Você cuidou dos outros esta semana. Falta uma ação de Saúde para você mesmo.</p>` : ""}`;
        } else if (tab === "saude") {
          const appMin = now.appMs / 60000, ratio = now.minutes > 0 ? appMin / now.minutes : null;
          const od = openDuties(), oldest = od && od.length ? od.map(d => ({ d, age: Date.now() - (d.created || d.ts || d.at || d.born || Date.now()) })).sort((a, b) => b.age - a.age)[0] : null;
          body = `<h3 class="vr-h3">O jogo te ajuda ou te prende?</h3>
            <div class="vr-town-kpis">
              <div class="${ratio == null ? "" : ratio < 0.1 ? "good" : ratio < 0.25 ? "mid" : "bad"}"><b>${ratio == null ? "—" : ratio.toFixed(2).replace(".", ",")}</b><small>tempo no app ÷ tempo de tarefa</small><span class="vr-mono">${Math.round(appMin)} min no app · ${now.minutes} min de tarefa</span></div>
              <div class="${now.late ? "bad" : "good"}"><b>${now.late}</b><small>ações depois do corte</small><span class="vr-mono">corte ${fmtH(cutoffH())}</span></div>
              ${od ? `<div class="${oldest && oldest.age > 7 * DAY ? "bad" : "good"}"><b>${oldest ? Math.floor(oldest.age / DAY) + "d" : "0"}</b><small>dever aberto mais antigo</small><span class="vr-mono">${oldest ? esc(String(oldest.d.txt || oldest.d.name || oldest.d.title || "").slice(0, 40)) + " · " : ""}${od.length} aberto(s)</span></div>` : ""}
              <div><b>${booksDone()}</b><small>livros terminados</small><span class="vr-mono">terminar vale mais que abrir</span></div>
            </div>
            <p class="vr-hint">Meta da razão: <b>menor que 0,1</b> (6 min de jogo por hora de tarefa). ${ratio == null ? "Ela aparece quando você cronometrar minutos de tarefa." : ratio < 0.1 ? "Está ótimo: o jogo só aponta, você faz." : "Está alta: o jogo pode estar virando a procrastinação. Feche e faça um golpe pequeno."}</p>
            <h3 class="vr-h3">Última ação de cada dia</h3>
            <div class="vr-town-sleep">${ws.keys.map((k, i) => { const m = M()[k], late = m && m.late, fut = k > U.dk(); return `<div class="${fut ? "fut" : late ? "bad" : m && m.last ? "ok" : ""}"><span>${WD[i]}</span><b>${m && m.last ? hhmm(m.last) : "—"}</b><small>${late ? late + " após o corte" : m && m.first ? "início " + hhmm(m.first) : ""}</small></div>`; }).join("")}</div>
            <p class="vr-hint">Sono regular é parte do treino. Ações depois do corte são registradas, mas não pagam nada.</p>
            <h3 class="vr-h3">Últimas 8 semanas</h3>${heatmap()}`;
        } else {
          const ym = U.dk().slice(0, 7), done = t.checkins.find(c => c.ym === ym), weeks = allWeeks(), base = weeks.length > 1 ? sumDays(weekOf(weeks[0])) : null;
          const nm = new Date(); nm.setDate(1); nm.setMonth(nm.getMonth() + 1);
          body = `<h3 class="vr-h3">Isso está me ajudando?</h3>
            ${done ? `<div class="vr-town-done"><b>${done.score}/5</b><p>Check-in de ${MONTHS[+ym.slice(5) - 1]} feito. O próximo abre em ${MONTHS[nm.getMonth()]}.</p></div>`
              : `<p class="vr-p">Uma vez por mês. De 1 (atrapalha) a 5 (ajuda muito): o jogo está te ajudando a fazer as coisas de verdade?</p>
                <div class="vr-town-scale">${[1, 2, 3, 4, 5].map(n => `<button data-sc="${n}">${n}</button>`).join("")}</div>
                <label class="vr-check"><input type="checkbox" data-anx> A sequência ou o jogo me deixaram ansioso ou culpado</label>
                <label class="vr-f"><span>Nota (opcional)</span><textarea class="vr-in" data-note rows="2" maxlength="400" placeholder="O que mudou? O que irrita?"></textarea></label>
                <button class="vr-btn wide" data-ci disabled>Registrar check-in</button>`}
            ${t.checkins.length ? `<h3 class="vr-h3">Histórico</h3><div class="vr-list">${t.checkins.slice().reverse().map(c => `<div class="vr-li"><span><b>${MONTHS[+c.ym.slice(5) - 1]} ${c.ym.slice(0, 4)}</b>${c.note ? `<br><small>${esc(c.note)}</small>` : ""}${c.anx ? `<br><small class="vr-town-warn">sentiu ansiedade ou culpa</small>` : ""}</span><b class="vr-gold">${c.score}/5</b></div>`).join("")}</div>` : ""}
            ${t.checkins.some(c => c.anx) ? `<p class="vr-hint mid">Se a sequência pesa, ligue o fim de semana livre nos Ajustes. O placar que importa é 5/7, não a corrente perfeita.</p>` : ""}
            <h3 class="vr-h3">Linha de base</h3>
            <p class="vr-hint">Como eram as coisas antes do jogo? Escreva uma vez; daqui a 8 a 10 semanas, compare.</p>
            <textarea class="vr-in" data-base rows="3" maxlength="800" placeholder="Ex.: lia 0 páginas por semana, estudava 2 dias, dormia 1h da manhã.">${esc((t.baseline && t.baseline.txt) || "")}</textarea>
            <div class="vr-row end"><span class="vr-mono">${t.baseline ? "salva em " + new Date(t.baseline.ts).toLocaleDateString("pt-BR") : ""}</span><button class="vr-btn sm ghost" data-sb>Salvar</button></div>
            ${base ? `<h3 class="vr-h3">Primeira semana registrada × esta</h3><div class="vr-town-cmp"><span></span><b>1ª semana</b><b>esta</b>
              ${[["dias vencidos", base.won, now.won], ["ações", base.acts, now.acts], ["páginas", base.pages, now.pages], ["questões", base.questions, now.questions], ["min de foco", base.minutes, now.minutes], ["após o corte", base.late, now.late]].map(([n, a, b]) => `<span>${n}</span><i>${a}</i><i>${b}</i>`).join("")}</div>` : ""}`;
        }
        sh.set(`${tabs([["semana", "Semana"], ["saude", "Saúde do hábito"], ["checkin", "Check-in"]], tab)}${body}
          ${nav([["temporada", "Temporada", "medal"], ["heroi", "Herói", "helm"]])}`);
        bindNav(sh);
        sh.body.querySelectorAll("[data-t]").forEach(b => b.onclick = () => { tab = b.dataset.t; draw(); });
        let score = 0;
        sh.body.querySelectorAll("[data-sc]").forEach(b => b.onclick = () => { score = +b.dataset.sc; sh.body.querySelectorAll("[data-sc]").forEach(x => x.classList.toggle("on", x === b)); sh.body.querySelector("[data-ci]").disabled = false; });
        const ci = sh.body.querySelector("[data-ci]"); if (ci) ci.onclick = () => {
          if (!score) return; const ym = U.dk().slice(0, 7); if (t.checkins.some(c => c.ym === ym)) return;
          const c = { ym, ts: Date.now(), score, note: sh.body.querySelector("[data-note]").value.trim().slice(0, 400), anx: sh.body.querySelector("[data-anx]").checked };
          t.checkins.push(c); VR.save(); VR.emit("town:checkin", c); VR.toast("Check-in registrado. Obrigado pela honestidade.", "ok"); draw();
        };
        const sb = sh.body.querySelector("[data-sb]"); if (sb) sb.onclick = () => { const v = sh.body.querySelector("[data-base]").value.trim(); t.baseline = v ? { ts: (t.baseline && t.baseline.ts) || Date.now(), txt: v.slice(0, 800) } : null; VR.save(); VR.toast("Linha de base salva."); draw(); };
      };
      draw();
    } });
  }
  function heatmap() {
    const mk = monday(), today = U.dk(), MM = M();
    let rows = "";
    for (let w = 7; w >= 0; w--) {
      const start = U.dk(keyT(mk) - w * 7 * DAY), ks = weekOf(start);
      rows += `<div class="vr-town-hrow"><span>${start.slice(8)}/${start.slice(5, 7)}</span>${ks.map(k => { const m = MM[k], a = (m && m.acts) || 0, fz = VR.S.streak.used && VR.S.streak.used[k]; const c = k > today ? "fut" : a >= 6 ? "l3" : a >= 3 ? "l2" : a > 0 ? "l1" : fz ? "fz" : ""; return `<i class="${c}${k === today ? " now" : ""}" title="${k}: ${a} ação(ões)"></i>`; }).join("")}<b>${sumDays(ks).won}/7</b></div>`;
    }
    return `<div class="vr-town-heat"><div class="vr-town-hrow head"><span></span>${WD.map(d => `<em>${d[0].toUpperCase()}</em>`).join("")}<b></b></div>${rows}</div>
      <div class="vr-town-legend"><span><i></i>nada</span><span><i class="l1"></i>1–2</span><span><i class="l2"></i>3–5 (vencido)</span><span><i class="l3"></i>6+</span><span><i class="fz"></i>escudo</span></div>`;
  }

  /* ================= painel: Temporada ================= */
  function panelSeason() {
    VR.sheet({ title: "Temporada", eyebrow: "Capítulo semanal · segunda a domingo", cls: "full vr-town", render: sh => {
      const draw = () => {
        const mk = monday(), s = seasonRec(mk), xp = VR.weekScore().xp, wdi = (new Date().getDay() + 6) % 7;
        const lp = VR.weekKeys(1), prevSoFar = sumDays(lp.slice(0, wdi + 1)).xp, prevAll = sumDays(lp).xp;
        const next = TIERS.find(T => xp < T.xp), fresh = freshMsg();
        const old = pendingAll().filter(([w]) => w !== mk);
        const ks = weekOf(mk);
        sh.set(`${fresh ? `<div class="vr-town-fresh">${img("clover")}<p>${esc(fresh)}</p></div>` : ""}
          <div class="vr-town-shead"><div><span class="vr-eyebrow"><i></i>Capítulo ${chapter()}</span><h3 class="vr-h3">${ks[0].slice(8)}/${ks[0].slice(5, 7)} a ${ks[6].slice(8)}/${ks[6].slice(5, 7)}</h3>
            <p class="vr-mono">${xp} XP nesta semana${next ? ` · faltam ${next.xp - xp} para o patamar ${TIERS.indexOf(next) + 1}` : " · passe completo"}</p></div>${wallet()}</div>
          <div class="vr-race"><p class="vr-mono">rival: você da semana passada (XP até ${WD[wdi]})</p>
            <div class="vr-race-row"><span>Você</span><div class="vr-bar me"><i style="width:${pct(xp, Math.max(xp, prevSoFar, 1))}%"></i></div><b>${xp}</b></div>
            <div class="vr-race-row"><span>Passada</span><div class="vr-bar rival"><i style="width:${pct(prevSoFar, Math.max(xp, prevSoFar, 1))}%"></i></div><b>${prevSoFar}</b></div>
            <p class="vr-hint">${xp > prevSoFar ? "Você está à frente de quem você era." : xp === prevSoFar ? "Empatados. Um golpe pequeno desempata." : `Ele está ${prevSoFar - xp} XP à frente. Um golpe pequeno hoje já encurta.`} Semana passada inteira: ${prevAll} XP.</p></div>
          <h3 class="vr-h3">Passe da temporada</h3>
          <div class="vr-town-pass">${TIERS.map((T, i) => { const got = s.claimed.includes(i), reach = xp >= T.xp; return `<div class="vr-town-tier ${got ? "got" : reach ? "ready" : ""}"><span class="vr-town-tn">${i + 1}</span>${(() => { const c = /cosm|rare/.test(T.r) && byId(T.r === "cosm" ? s.cosm : s.rare); return dressable(c) ? `<button class="vr-town-pv" data-sprev="${esc(c.id)}" aria-label="Ver no herói">${thumb(c)}</button>` : img(tierIcon(T), "vr-town-thumb"); })()}<div><b>${esc(tierLabel(T, s))}</b><small>${T.xp} XP</small><div class="vr-bar thin ${reach ? "me" : "mid"}"><i style="width:${pct(Math.min(xp, T.xp), T.xp)}%"></i></div></div>${got ? `<span class="vr-pill ok">pego</span>` : reach ? `<button class="vr-btn sm" data-claim="${mk}|${i}">Pegar</button>` : `<span class="vr-pill mid">−${T.xp - xp}</span>`}</div>`; }).join("")}</div>
          ${old.length ? `<h3 class="vr-h3">Guardado de semanas anteriores</h3><p class="vr-hint">Recompensas da temporada nunca expiram. O que você conquistou é seu.</p>
            <div class="vr-list">${old.map(([w, i]) => `<div class="vr-li vr-town-old"><span>${img(tierIcon(TIERS[i]), "vr-town-ic")} ${esc(tierLabel(TIERS[i], seasonRec(w)))} <small>· semana de ${w.slice(8)}/${w.slice(5, 7)}</small></span><button class="vr-btn sm" data-claim="${w}|${i}">Pegar</button></div>`).join("")}</div>
            <button class="vr-btn wide ghost" data-all>Pegar tudo (${old.length})</button>` : ""}
          <p class="vr-hint">XP só vem de ação real, com teto diário. Todo capítulo começa zerado na segunda; no dia 1º o mês também recomeça. Nada aqui tem contagem regressiva.</p>
          ${nav([["loja", "Mercador", "coin"], ["progresso", "Progresso", "telescope"], ["heroi", "Herói", "helm"]])}`);
        bindNav(sh);
        hydrate(sh.body);
        sh.body.querySelectorAll("[data-sprev]").forEach(b => b.onclick = () => preview(byId(b.dataset.sprev), null, { season: true }));
        sh.body.querySelectorAll("[data-claim]").forEach(b => b.onclick = () => { const [w, i] = b.dataset.claim.split("|"); const what = claimTier(w, +i); if (what) { VR.sfx("bau"); VR.toast("Temporada: <b>" + esc(what) + "</b>.", "ok"); } draw(); });
        const all = sh.body.querySelector("[data-all]"); if (all) all.onclick = () => { const got = old.map(([w, i]) => claimTier(w, i)).filter(Boolean); if (got.length) { VR.sfx("bau"); VR.toast(`Pegou ${got.length} recompensa(s) guardada(s).`, "ok"); } draw(); };
      };
      draw();
    } });
  }

  /* ================= hub: Menu da Cidade ================= */
  const GROUPS = [["vida", "Vida", "deveres e quem te desafia"], ["mente", "Mente", "memória e treinos curtos"], ["biblioteca", "Biblioteca", "livros e visões"], ["cidade", "Cidade", "herói, loja, progresso, ajustes"]];
  function panelHub() {
    freshToast();
    VR.sheet({ title: "Menu", eyebrow: "Tudo o que existe no jogo", cls: "hub full vr-town", render: sh => {
      const P = Object.values(VR.PANELS || {}).filter(p => p && !p.hidden && p.group !== "_hub" && p.id !== "cidade" && p.open);
      const known = GROUPS.map(g => g[0]), other = P.filter(p => !known.includes(p.group));
      const pend = pendingAll().length, ws = VR.weekScore();
      const sec = (title, sub, items) => items.length ? `<h3 class="vr-h3">${esc(title)} <small class="vr-mono">${esc(sub)}</small></h3><div class="vr-hub">${items.map(p => `<button class="vr-hub-b" data-p="${esc(p.id)}"><img src="${icon(p.icon || "scroll")}" alt=""><b>${esc(p.title || p.id)}${p.id === "temporada" && pend ? ` <span class="vr-pill gold">${pend}</span>` : ""}</b><small>${esc(p.desc || "")}</small></button>`).join("")}</div>` : "";
      sh.set(`<div class="vr-town-hubtop"><span>${img("medal")}<b>${ws.won}/5</b> dias na semana</span><span>${img("fire")}<b>${VR.streak()}</b> seguidos</span><span>${img("coin")}<b>${gold()}</b> ouro</span></div>
        ${GROUPS.map(([g, n, d]) => sec(n, d, P.filter(p => p.group === g))).join("")}${sec("Outros", "", other)}`);
      sh.body.querySelectorAll("[data-p]").forEach(b => b.onclick = () => VR.openPanel(b.dataset.p));
    } });
  }

  /* ================= eventos de outros módulos ================= */
  VR.on("book:done", () => { try { const t = st(); t.books = (t.books || 0) + 1; VR.save(); } catch (e) {} });
  VR.on("mind:record", d => { try { if (!d) return; const t = st(), k = d.mode || "memória"; if (+d.score > (t.records[k] || 0)) { t.records[k] = +d.score; VR.save(); } } catch (e) {} });
  VR.on("duty:done", () => { try { const t = st(); t.duties = (t.duties || 0) + 1; } catch (e) {} });
  VR.on("daywon", () => { try { bestStreak(); } catch (e) {} });

  /* ================= registros ================= */
  VR.registerPanel("heroi", { title: "Herói", desc: "Atributos, troféus, guarda-roupa e companheiro", icon: "helm", group: "cidade", open: a => panelHero(a) });
  VR.registerPanel("loja", { title: "Mercador", desc: "Balcão do dia, catálogo completo e arsenal", icon: "coin", group: "cidade", open: a => panelShop(a) });
  VR.registerPanel("temporada", { title: "Temporada", desc: "Capítulo da semana e passe sem prazo", icon: "medal", group: "cidade", open: () => panelSeason() });
  VR.registerPanel("progresso", { title: "Meu progresso", desc: "Resultados reais: 5/7, páginas, questões, sono", icon: "telescope", group: "cidade", open: a => panelProgress(a) });
  VR.registerPanel("ajustes", { title: "Guardião do Sono", desc: "Sono, tom do Reflexo, backup", icon: "torch", group: "cidade", open: () => panelSettings() });
  VR.registerPanel("cidade", { title: "Menu", group: "_hub", hidden: true, open: () => panelHub() });

  VR.registerStation({ id: "mercador", name: "Mercador", tile: "golden_statue", desc: "Escudos, tocha e cosméticos", panel: "loja", atrio: true });
  VR.registerStation({ id: "mapamundi", name: "Mapa-Múndi", tile: "altar_srs", desc: "Seu progresso de verdade", panel: "progresso", atrio: true });
  VR.registerStation({ id: "guardiao", name: "Torre do Guardião", tile: "column0", desc: "Sono, ajustes e backup", panel: "ajustes", atrio: true });
})(window.VR);
