/* ==========================================================================
   VENCERPG v2 — palace: Palácios da memória (lóci no mapa, revisão em lista
   e andando na névoa), Teatro do Diretor (cenas absurdas desenhadas com os
   tiles do jogo) e Academia dos Mestres (lições curtas que liberam vantagens).
   Pesquisa: lóci g≈0,65 sobretudo para LISTAS; 5 lóci por cômodo; 1 item por
   lócus; testar > reler; espaçar 1·3·7·14 dias.
   ========================================================================== */
(function (VR) {
  "use strict";
  const U = VR.U, esc = U.esc, DAY = VR.DAY || 86400000, HOUR = VR.HOUR || 3600000;
  const INT = [1, 3, 7, 14, 30];                       // dias entre revisões
  const st = () => VR.ns("palace", { v: 1, imported: false, importedN: 0, list: [], scenes: [], walk: null });
  const PK = () => VR.ns("perks", {});
  const AC = () => VR.ns("academia", { done: {} });
  const icon = k => U.url("assets/px/icons/" + k + ".webp");
  const now = () => Date.now();
  const trunc = (s, n) => { s = String(s || ""); return s.length > n ? s.slice(0, n - 1) + "…" : s; };
  const words = s => String(s || "").trim().split(/\s+/).filter(Boolean).length;
  const ratioPct = (a, b) => b ? Math.round(a / b * 100) : 0;

  /* ======================================================================
     PERKS (Academia) — expostos para os outros módulos
     ====================================================================== */
  VR.PERKS = [
    { id: "lanterna", name: "Lanterna dos Lóci", icon: "torch", lesson: "loci", desc: "Quem conhece o caminho enxerga mais longe.", effect: "+0,5 de alcance da lanterna" },
    { id: "ligacao", name: "Ligação", icon: "bolt", lesson: "ligacao", desc: "Um elo puxa o outro.", effect: "+1 tentativa nas runas" },
    { id: "olho", name: "Olho do Diretor", icon: "eye", lesson: "imagens", desc: "Você vê a cena antes de ela acontecer.", effect: "+10% de XP em cenas do Teatro" },
    { id: "sono", name: "Escudo do Sono", icon: "escudo", lesson: "sono", desc: "Dormir no horário também é treino.", effect: "+1 escudo de sequência ao concluir" },
    { id: "folego", name: "Fôlego", icon: "pocao", lesson: "treino", desc: "Corpo treinado, cabeça descansada.", effect: "+10 de vida máxima" }
  ];
  VR.hasPerk = id => !!(VR.S && VR.S.perks && VR.S.perks[id]);
  function grantPerk(id) {
    const P = VR.PERKS.find(x => x.id === id); if (!P || VR.hasPerk(id)) return null;
    PK()[id] = now();
    if (id === "sono") { const s = VR.S.streak; s.freezes = Math.min(5, (s.freezes || 0) + 1); }
    if (id === "folego") { try { VR.heal(10); } catch (e) {} }
    VR.save(); VR.emit("hud"); VR.emit("perk", { id, perk: P });
    return P;
  }
  /* efeitos aplicáveis daqui (envolvimento defensivo, idempotente) */
  (function wrapEffects() {
    const lb = VR.lightBase;
    if (typeof lb === "function" && !lb.__palace) { const f = function () { return lb.apply(this, arguments) + (VR.hasPerk("lanterna") ? 0.5 : 0); }; f.__palace = true; VR.lightBase = f; }
    const mh = VR.maxHp;
    if (typeof mh === "function" && !mh.__palace) { const f = function () { return mh.apply(this, arguments) + (VR.hasPerk("folego") ? 10 : 0); }; f.__palace = true; VR.maxHp = f; }
  })();

  /* ======================================================================
     PALÁCIOS — dados
     palácio: { id, name, src: dojo|lista|modelo|mapa, created, loci:[{name, room, item, scene, x, y}],
                map: {idx, room, at}|null, srs: {step, due, last}, reviews, best, paid, dojoId }
     ====================================================================== */
  function mkPalace(o) {
    return {
      id: "pal-" + U.uid(), name: String(o.name || "Novo palácio").trim() || "Novo palácio", src: o.src || "lista", created: now(),
      loci: (o.loci || []).map(l => ({ name: String(l.name || "").trim() || "Lócus", room: String(l.room || "").trim(), item: String(l.item || "").trim(), scene: l.scene || "", x: l.x, y: l.y })),
      map: o.map || null, srs: { step: 0, due: 0, last: 0 }, reviews: 0, best: 0, paid: "", dojoId: o.dojoId || ""
    };
  }
  const pals = () => st().list;
  const byId = id => pals().find(p => p.id === id);
  const filled = p => p.loci.filter(l => l.item).length;
  const isDue = p => filled(p) > 0 && p.srs.due && p.srs.due <= now();
  function touchItems(p) { if (filled(p) && !p.srs.due) p.srs.due = now(); } // guardou → 1º teste já
  function uniqueName(n) { let name = n, k = 2; while (pals().some(p => U.norm(p.name) === U.norm(name))) name = n + " " + k++; return name; }

  /* importação única dos palácios do Dojo ({id, name, active, loci:[{name, room}]}) */
  function importDojo() {
    const S = st(); if (S.imported) return 0;
    let n = 0;
    try {
      (VR.Dojo.palaces() || []).forEach(d => {
        if (!d || !Array.isArray(d.loci) || !d.loci.length) return;
        if (pals().some(p => (d.id && p.dojoId === d.id) || U.norm(p.name) === U.norm(d.name))) return;
        pals().push(mkPalace({ name: d.name || "Palácio do Dojo", src: "dojo", dojoId: d.id || "", loci: d.loci.map(l => ({ name: (l && (l.name || l.n)) || "Lócus", room: (l && l.room) || "" })) }));
        n++;
      });
    } catch (e) { console.warn("palace import", e); }
    S.imported = true; S.importedN = n; VR.save();
    if (n) setTimeout(() => VR.toast(`<b>${n}</b> palácio(s) do Dojo vieram para o Santuário.`, "ok"), 300);
    return n;
  }

  function parseLoci(txt) {
    let room = ""; const out = [];
    String(txt || "").split(/\r?\n/).map(l => l.trim()).filter(Boolean).forEach(l => {
      if (/^#/.test(l) || /:$/.test(l)) { room = l.replace(/^#+\s*/, "").replace(/:$/, "").trim(); return; }
      const name = l.replace(/^[-*•\d.)\s]+/, "").trim() || l;
      out.push({ name, room });
    });
    if (out.length && !out.some(l => l.room)) out.forEach((l, i) => { l.room = "Cômodo " + (Math.floor(i / 5) + 1); }); // 5 lóci por cômodo
    return out;
  }
  const TPL = {
    casa: { name: "Minha casa", rooms: [["Entrada", "Portão", "Campainha", "Porta da frente", "Tapete", "Cabideiro"], ["Sala", "Sofá", "Televisão", "Estante", "Janela da sala", "Mesa de centro"], ["Cozinha", "Geladeira", "Fogão", "Pia", "Micro-ondas", "Mesa"], ["Quarto", "Porta do quarto", "Cama", "Guarda-roupa", "Escrivaninha", "Espelho"]] },
    facul: { name: "Faculdade", rooms: [["Chegada", "Portaria", "Catraca", "Escadaria", "Mural de avisos", "Bebedouro"], ["Sala de aula", "Porta da sala", "Quadro", "Mesa do professor", "Minha carteira", "Janela"], ["Biblioteca", "Balcão", "Estante de Direito", "Mesa de estudo", "Computadores", "Saída"], ["Pátio", "Cantina", "Banco", "Árvore", "Estacionamento", "Ponto de ônibus"]] }
  };
  function addPalace(o) {
    const p = mkPalace(Object.assign({}, o, { name: uniqueName(String(o.name || "Novo palácio").trim() || "Novo palácio") }));
    pals().push(p);
    if (Array.isArray(o.items)) storeItems(p, o.items, true);
    VR.save(); return p;
  }
  /* guarda uma lista nos lóci (1 item por lócus); devolve quantos não couberam */
  function storeItems(p, items, replace) {
    const list = items.map(s => String(s || "").trim()).filter(Boolean);
    if (replace) p.loci.forEach(l => { l.item = ""; });
    let i = replace ? 0 : p.loci.findIndex(l => !l.item); if (i < 0) i = p.loci.length;
    let extra = 0;
    list.forEach(it => {
      if (i >= p.loci.length) { if (p.map) { extra++; return; } p.loci.push({ name: "Lócus " + (p.loci.length + 1), room: "Cômodo " + (Math.floor(p.loci.length / 5) + 1), item: "", scene: "" }); }
      p.loci[i++].item = it;
    });
    touchItems(p); VR.save();
    return extra;
  }
  function schedule(o, ratio) {
    const t = now();
    if (ratio >= 0.8) o.step = Math.min((o.step || 0) + 1, INT.length);
    else if (ratio < 0.5) o.step = 0;
    const d = INT[Math.max(0, Math.min(INT.length - 1, (o.step || 1) - 1))];
    o.due = t + d * DAY - 2 * HOUR; o.last = t;
  }
  function dueLabel(o) {
    if (!o.due) return ["novo", "mid"];
    const d = o.due - now();
    if (d <= 0) return ["revisar hoje", "gold"];
    if (d < DAY) return ["amanhã", "mid"];
    return ["em " + Math.ceil(d / DAY) + " dias", "ok"];
  }
  const dots = o => `<span class="vr-pal-dots" title="Intervalos: 1 · 3 · 7 · 14 dias">${INT.slice(0, 4).map((d, i) => `<i class="${(o.step || 0) > i ? "on" : ""}">${d}d</i>`).join("")}</span>`;

  /* ======================================================================
     CONSTRUIR NESTE SALÃO (lóci viram entidades do mapa)
     ====================================================================== */
  const THEME_OBJ = {
    atrio: ["Pilar", "Tocha", "Estandarte", "Banco de pedra", "Vitral", "Ânfora", "Braseiro", "Escudo na parede", "Lareira", "Tapeçaria"],
    labirinto: ["Placa torta", "Seta riscada", "Musgo", "Rachadura", "Pedra solta", "Tocha apagada", "Corrente", "Grade", "Poça", "Marca de giz"],
    cidadela: ["Coluna de mármore", "Busto", "Púlpito", "Lei gravada", "Balança", "Bandeira", "Fonte seca", "Arco", "Estátua", "Trono"],
    catacumbas: ["Caveira", "Vela", "Nicho", "Urna", "Teia", "Lápide", "Ossada", "Corrente", "Cripta", "Sino"],
    biblioteca: ["Estante alta", "Escada", "Globo", "Mesa de leitura", "Lustre", "Pergaminho", "Atlas", "Tinteiro", "Relógio", "Lupa"],
    fortaleza: ["Ameia", "Canhão", "Lança", "Barril", "Portão de ferro", "Escudo", "Mapa de guerra", "Tambor", "Elmo", "Armadura"],
    jardins: ["Canteiro", "Roseira", "Banco", "Fonte", "Pé de manga", "Estátua", "Regador", "Gangorra", "Ponte", "Lago"],
    forja: ["Bigorna", "Fornalha", "Martelo", "Fole", "Tenaz", "Balde", "Carvão", "Molde", "Lingote", "Chaminé"],
    cristal: ["Cristal azul", "Prisma", "Espelho", "Tubo de ensaio", "Balão", "Lente", "Cúpula", "Geodo", "Raio de luz", "Bússola"],
    gelo: ["Estalactite", "Iglu", "Trenó", "Bloco de gelo", "Pinguim de pedra", "Lago congelado", "Boneco de neve", "Floco", "Pegada", "Picareta"],
    espelho: ["Moldura", "Reflexo", "Vela dupla", "Máscara", "Porta falsa", "Relógio invertido", "Cortina", "Sombra", "Rachadura", "Lustre"],
    torre: ["Janela alta", "Escada em caracol", "Sino", "Telescópio", "Bandeira", "Mesa do oficial", "Farda", "Medalha", "Mapa", "Trombeta"]
  };
  function side(x, y, cx, cy, R) {
    const dx = x - cx, dy = y - cy;
    if (R) { const L = x - R.x < 1, Rr = R.x + R.w - 1 - x < 1, T = y - R.y < 1, B = R.y + R.h - 1 - y < 1; if ((L || Rr) && (T || B)) return "canto " + (T ? "norte" : "sul") + (L ? "-oeste" : "-leste"); }
    return Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "leste" : "oeste") : (dy > 0 ? "sul" : "norte");
  }
  function buildHere(name) {
    const W = VR.World, m = W && W.m; if (!m) return null;
    const hx = W.hx, hy = W.hy, Wd = m.W, at = (x, y) => (x < 0 || y < 0 || x >= Wd || y >= m.H) ? 0 : m.t[y * Wd + x];
    const room = (m.rooms || []).find(R => hx >= R.x && hx < R.x + R.w && hy >= R.y && hy < R.y + R.h && R.w >= 4 && R.h >= 4);
    // região: o salão (retângulo) ou até 7 passos do herói
    const region = [];
    if (room) { for (let y = room.y; y < room.y + room.h; y++) for (let x = room.x; x < room.x + room.w; x++) region.push([x, y]); }
    else {
      const seen = new Map([[hy * Wd + hx, 0]]), q = [[hx, hy]];
      while (q.length) { const [x, y] = q.shift(), d = seen.get(y * Wd + x); region.push([x, y]); if (d >= 7) continue; [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([a, b]) => { const nx = x + a, ny = y + b, k = ny * Wd + nx; if (!seen.has(k) && VR.walkable(at(nx, ny))) { seen.set(k, d + 1); q.push([nx, ny]); } }); }
    }
    const used = new Set(); pals().forEach(p => { if (p.map && p.map.idx === W.idx) p.loci.forEach(l => used.add(l.y * Wd + l.x)); });
    const cand = region.filter(([x, y]) => {
      if (x <= 0 || y <= 0 || x >= Wd - 1 || y >= m.H - 1 || at(x, y) !== 1) return false;
      if (Math.abs(x - hx) + Math.abs(y - hy) < 2) return false;
      const k = y * Wd + x; if (W.ents.has(k) || used.has(k)) return false;
      const n4 = [at(x + 1, y), at(x - 1, y), at(x, y + 1), at(x, y - 1)];
      if (!n4.some(v => v === 0)) return false;                                                                    // encostado na parede
      if ((at(x + 1, y) === 0 && at(x - 1, y) === 0) || (at(x, y + 1) === 0 && at(x, y - 1) === 0)) return false; // não bloqueia corredor
      for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) if (at(x + a, y + b) === 2) return false;       // longe de porta
      return n4.filter(v => VR.walkable(v)).length >= 2;
    });
    if (cand.length < 3) return null;
    const cx = room ? room.x + room.w / 2 - 0.5 : hx, cy = room ? room.y + room.h / 2 - 0.5 : hy;
    const ang = ([x, y]) => (Math.atan2(y - cy, x - cx) + Math.PI * 2 + Math.PI * 0.75) % (Math.PI * 2); // começa no canto noroeste, sentido horário
    cand.sort((a, b) => ang(a) - ang(b));
    const N = U.clamp(Math.round(cand.length / 3), 5, 10), pick = [];
    const far = c => !pick.some(p => Math.abs(p[0] - c[0]) + Math.abs(p[1] - c[1]) < 2);
    const step = cand.length / Math.min(N, cand.length);
    for (let k = 0; k < N; k++) { const c = cand[Math.floor(k * step)]; if (c && far(c)) pick.push(c); }
    for (let k = 0; pick.length < Math.min(5, cand.length) && k < cand.length; k++) { const c = cand[k]; if (!pick.includes(c) && far(c)) pick.push(c); }
    if (pick.length < 3) return null;
    pick.sort((a, b) => ang(a) - ang(b));
    const R = VR.REINOS[W.idx] || {}, objs = THEME_OBJ[R.theme] || THEME_OBJ.atrio;
    const names = U.shuffle(objs, U.rng(U.hash(W.idx + ":" + pick[0].join(","))));
    const n = pals().filter(p => p.map && p.map.idx === W.idx).length + 1;
    const p = addPalace({
      name: name || `${R.name || "Reino"} · salão ${n}`, src: "mapa",
      map: { idx: W.idx, room: room ? { x: room.x, y: room.y, w: room.w, h: room.h } : null, at: [hx, hy] },
      loci: pick.map(([x, y], i) => ({ name: `${names[i % names.length]} (${side(x, y, cx, cy, room)})`, room: R.name || "", x, y }))
    });
    try { W.rebuild(); p.loci.forEach((l, i) => setTimeout(() => W.burst(l.x, l.y, "c", 10), i * 90)); VR.sfx("brilho"); } catch (e) {}
    VR.emit("palace:new", { p });
    return p;
  }

  /* entidades "locus" no reino atual */
  VR.addEnts(idx => {
    const out = [];
    if (!VR.S || !VR.S.palace) return out;
    pals().forEach(p => { if (p.map && p.map.idx === idx) p.loci.forEach((l, i) => { if (l.x != null) out.push({ t: "locus", id: "loc-" + p.id + "-" + i, x: l.x, y: l.y, pid: p.id, li: i }); }); });
    return out;
  });
  VR.onDraw("locus", (ctx, e, dx, dy, T, t, W) => {
    const p = byId(e.pid), L = p && p.loci[e.li]; if (!L) return;
    const w = st().walk && st().walk.pid === p.id ? st().walk : null;
    const target = w && w.i === e.li, done = w && w.res[e.li] != null, fifth = (e.li + 1) % 5 === 0;
    const G = W.GLOW(), cx = dx + T / 2, cy = dy + T / 2;
    const col = target ? "#F3C969" : done ? (w.res[e.li] ? "#58DCCB" : "#E97878") : w ? "#5d6a85" : L.item ? "#58DCCB" : "#b39a5c";
    ctx.globalCompositeOperation = "lighter";
    ctx.globalAlpha = target ? 0.6 + Math.sin(t * 5) * 0.3 : w ? 0.18 : L.item ? 0.32 + Math.sin(t * 2 + e.li) * 0.1 : 0.16;
    ctx.drawImage(target ? G.G : done && !w.res[e.li] ? G.R : G.C, dx - T * 0.5, dy - T * 0.5, T * 2, T * 2);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = "source-over";
    const r = T * (target ? 0.32 + Math.sin(t * 5) * 0.03 : 0.28), bob = VR.S.settings.reduce ? 0 : Math.sin(t * 2.2 + e.li) * T * 0.03;
    ctx.save(); ctx.translate(cx, cy + bob); ctx.rotate(Math.PI / 4);
    ctx.fillStyle = "rgba(10,16,28,.92)"; ctx.fillRect(-r, -r, r * 2, r * 2);
    ctx.strokeStyle = fifth ? "#F3C969" : col; ctx.lineWidth = Math.max(2, T * (fifth ? 0.08 : 0.06)); ctx.strokeRect(-r, -r, r * 2, r * 2);
    ctx.restore();
    ctx.fillStyle = col; ctx.font = `700 ${Math.round(T * 0.34)}px "Pixelify Sans", monospace`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(String(e.li + 1), cx, cy + bob + 1);
    const near = Math.abs(e.x - W.hx) + Math.abs(e.y - W.hy) <= 2;
    if (w) { if (target) W.label(ctx, `lócus ${e.li + 1} · ?`, cx, dy - 2, "#F3C969", T); }
    else if (near) W.label(ctx, L.item ? trunc(L.item, 24) : "vazio · guardar", cx, dy - 2, L.item ? "#58DCCB" : "#F3C969", T);
  });
  VR.onInteract("locus", e => {
    const p = byId(e.pid); if (!p || !p.loci[e.li]) return;
    const w = st().walk;
    if (w && w.pid === p.id) return walkAsk(p, e.li, e);
    locusSheet(p, e.li);
  });

  function locusSheet(p, li) {
    const L = p.loci[li];
    return VR.sheet({ title: `Lócus ${li + 1}`, eyebrow: p.name, cls: "small vr-pal", render: sh => {
      const sc = L.scene && st().scenes.find(s => s.id === L.scene);
      sh.set(`<p class="vr-mono">${esc(L.name)}${L.room ? " · " + esc(L.room) : ""}</p>
        <label class="vr-f"><span>O que está guardado aqui</span><input data-item value="${esc(L.item)}" placeholder="Ex.: inciso III — dignidade da pessoa humana"></label>
        ${sc ? `<div class="vr-pal-stage"><canvas width="640" height="400" data-cv></canvas></div>` : ""}
        <p class="vr-hint">Imagine o item <b>agindo</b> neste lugar: movimento, som, exagero. Um item por lócus.</p>
        <div class="vr-row wrap end">
          <button class="vr-btn ghost sm" data-scene>${sc ? "Nova cena" : "Criar cena"}</button>
          <button class="vr-btn ghost sm" data-open>Abrir palácio</button>
          ${filled(p) ? `<button class="vr-btn sm" data-walk>Revisar andando</button>` : ""}
        </div>`);
      const cv = sh.body.querySelector("[data-cv]"); if (cv) animateScene(cv, sc, {});
      const inp = sh.body.querySelector("[data-item]");
      inp.onchange = () => { L.item = inp.value.trim(); touchItems(p); VR.save(); VR.toast("Guardado no lócus " + (li + 1) + ".", "ok"); };
      sh.body.querySelector("[data-scene]").onclick = () => { L.item = inp.value.trim(); touchItems(p); VR.save(); VR.openPanel("teatro", { pid: p.id, li, what: L.item }); };
      sh.body.querySelector("[data-open]").onclick = () => VR.openPanel("palacios", { id: p.id });
      const wk = sh.body.querySelector("[data-walk]"); if (wk) wk.onclick = () => startWalk(p.id);
    } });
  }

  /* ---------- revisão andando ("névoa") ---------- */
  function nextIdx(p, from) { for (let i = from; i < p.loci.length; i++) if (p.loci[i].item) return i; return -1; }
  function startWalk(id) {
    const p = byId(id), W = VR.World; if (!p || !p.map) return false;
    if (!filled(p)) { VR.toast("Guarde pelo menos um item antes de revisar.", "warn"); return false; }
    if (W.idx !== p.map.idx) {
      if (p.map.idx >= (VR.S.unlocked || 1)) { VR.toast("Esse reino ainda está selado.", "warn"); return false; }
      W.enter(p.map.idx);
    }
    const S = st();
    S.walk = { pid: p.id, i: nextIdx(p, 0), res: {}, ok: 0, total: filled(p), t0: now() };
    VR.save(); VR.closeAll();
    const L = p.loci[S.walk.i];
    if (Math.abs(W.hx - L.x) + Math.abs(W.hy - L.y) > 14) { const f = W.nearFree([L.x, L.y], 2); if (f) W.teleport(f[0], f[1]); }
    walkBanner();
    VR.toast("Névoa sobre o palácio. Vá até cada lócus, em ordem, e diga o que estava lá.");
    return true;
  }
  function walkAsk(p, li, e) {
    const w = st().walk;
    if (li !== w.i) { VR.toast(w.res[li] != null ? `Lócus ${li + 1} já foi. Siga para o ${w.i + 1}.` : `Esse é o lócus ${li + 1}. Procure o ${w.i + 1} (brilho dourado).`); return; }
    const L = p.loci[li];
    VR.sheet({ title: `Lócus ${li + 1} na névoa`, eyebrow: p.name, cls: "small vr-pal", render: sh => {
      const box = document.createElement("div"); sh.body.appendChild(box);
      VR.recall(box, { q: `Você está em “${L.name}”. O que estava guardado aqui?`, a: L.item, tag: p.name, virtual: true }).then(r => {
        const ok = r.g > 0; w.res[li] = ok ? 1 : 0; if (ok) w.ok++;
        VR.S.stats.recalls++; if (ok) { VR.S.stats.ok++; VR.today().ok++; } else { VR.S.stats.miss++; VR.today().miss++; }
        try { VR.World.burst(e.x, e.y, ok ? "c" : "r", ok ? 16 : 8); VR.World.float(e.x, e.y, ok ? "✓" : "✗", ok ? "#58DCCB" : "#E97878"); } catch (er) {}
        VR.sfx(ok ? "ok" : "erro");
        w.i = nextIdx(p, li + 1); VR.save(); sh.close(true);
        if (w.i < 0) finishWalk(); else walkBanner();
      });
    } });
  }
  function finishWalk(quit) {
    const S = st(), w = S.walk; if (!w) return null;
    const p = byId(w.pid); S.walk = null; VR.save(); walkBanner();
    if (!p) return null;
    const answered = Object.keys(w.res).length;
    if (quit && !answered) { VR.toast("Revisão andando encerrada."); return null; }
    return finishReview(p, w.ok, quit ? answered : w.total, "andando", null);
  }
  function walkBanner() {
    let el = document.getElementById("vrPalWalk");
    const w = VR.S && st().walk;
    if (!w) { if (el) el.remove(); clearInterval(walkBanner.t); walkBanner.t = 0; return; }
    const p = byId(w.pid); if (!p) { st().walk = null; return walkBanner(); }
    if (!el) {
      el = document.createElement("div"); el.id = "vrPalWalk"; el.className = "vr-pal-walk";
      document.body.appendChild(el);
      el.addEventListener("click", ev => { if (ev.target.closest("[data-quit]")) finishWalk(true); });
    }
    const W = VR.World, L = p.loci[w.i], inMap = W.idx === p.map.idx;
    let dir = "";
    if (L && inMap) { const a = Math.atan2(L.y - W.hy, L.x - W.hx), d = Math.abs(L.x - W.hx) + Math.abs(L.y - W.hy); dir = `<span class="vr-pal-arrow" style="--a:${a.toFixed(2)}rad"><span>➤</span><small>${d} passos</small></span>`; }
    const done = Object.keys(w.res).length;
    el.innerHTML = `<div class="vr-pal-walk-t"><span class="vr-eyebrow"><i></i>Névoa · ${esc(trunc(p.name, 26))}</span><b>${inMap ? `Vá ao lócus ${w.i + 1}` : "Volte ao reino do palácio"}</b><div class="vr-bar thin me"><i style="width:${ratioPct(done, w.total)}%"></i></div></div>${dir}<button class="vr-btn ghost sm" data-quit>Encerrar</button>`;
    if (!walkBanner.t) walkBanner.t = setInterval(walkBanner, 700);
  }

  /* ---------- fim de revisão: agenda, XP fixo (1x/dia por palácio), evento ---------- */
  function finishReview(p, ok, total, mode, box) {
    const ratio = total ? ok / total : 0, wasDue = isDue(p) || !p.srs.last;
    schedule(p.srs, ratio); p.reviews = (p.reviews || 0) + 1; p.best = Math.max(p.best || 0, ok);
    let res = null; const k = U.dk(), paidBefore = p.paid === k;
    if (ok > 0 && !paidBefore) {
      p.paid = k;
      const xp = mode === "andando" ? U.clamp(10 + ok * 4, 0, 55) : U.clamp(6 + ok * 3, 0, 40);
      res = VR.reward({ area: "mente", kind: "palacio", txt: `Palácio “${p.name}” ${mode}: ${ok}/${total}`, xp, gold: Math.round(xp / 4), units: { words: ok } });
    }
    VR.save();
    VR.emit("palace:review", { p, ok, total, mode, due: wasDue });
    const [lbl] = dueLabel(p.srs), good = ratio >= 0.8;
    const html = `<div class="vr-result ${good ? "ok" : "miss"}"><div class="vr-res-ic">${good ? "✦" : "!"}</div>
      <h3>${ok}/${total} lembrados</h3>
      <p>${res && res.xp ? `+${res.xp} XP. ` : paidBefore && ok ? "O XP deste palácio já foi pago hoje: isso foi treino extra. " : ""}Próxima revisão: <b>${esc(lbl)}</b>.</p>
      <p>${good ? "O caminho está firme. O intervalo cresce." : ratio >= 0.5 ? "Quase. Reforce as imagens que falharam: mais ação, mais exagero." : "Volta amanhã, sem drama. Refaça as cenas dos lóci que sumiram."}</p>
      <div class="vr-row center wrap"><button class="vr-btn ghost" data-pal-open="${esc(p.id)}">Ver palácio</button><button class="vr-btn" data-close>Fechar</button></div></div>`;
    if (box) { box.innerHTML = html; bindResult(box); }
    else VR.sheet({ title: "Palácio revisado", eyebrow: p.name, cls: "small vr-pal", body: html, render: sh => bindResult(sh.body) });
    return res || { xp: 0 };
  }
  function bindResult(b) { const o = b.querySelector("[data-pal-open]"); if (o) o.onclick = () => VR.openPanel("palacios", { id: o.dataset.palOpen }); }

  /* ======================================================================
     PAINEL: PALÁCIOS
     ====================================================================== */
  function panelPalacios(arg) {
    importDojo();
    const sh = VR.sheet({ title: "Santuário dos Palácios", eyebrow: "Mente · lóci", full: true, cls: "vr-pal" });
    const nav = {
      home: () => home(sh, nav), pal: id => viewPal(sh, nav, id), store: id => viewStore(sh, nav, id),
      encode: id => viewEncode(sh, nav, id), review: (id, mode) => viewReview(sh, nav, id, mode), paste: () => viewPaste(sh, nav)
    };
    sh.nav = nav;
    if (arg && arg.id && byId(arg.id)) { if (arg.review) nav.review(arg.id, arg.mode); else nav.pal(arg.id); }
    else nav.home();
    return sh;
  }
  function home(sh, nav) {
    const L = pals(), due = L.filter(isDue), W = VR.World, R = W && W.m ? VR.REINOS[W.idx] : null;
    sh.set(`<div class="vr-pal-guide"><img src="${icon("map")}" alt=""><p><b>Palácio é para listas.</b> Incisos, penas, prazos, números de artigos, enumerações. Construa em 2 minutos, guarde hoje, revise amanhã. Para entender a regra, use Feynman e questões.</p></div>
      ${due.length ? `<h3 class="vr-h3">Revisar hoje <span class="vr-pill gold">${due.length}</span></h3><div class="vr-pal-list">${due.map(p => palCard(p, true)).join("")}</div>`
        : L.some(filled) ? `<p class="vr-hint ok">Nenhum palácio vencido. Quer guardar uma lista nova?</p>` : ""}
      <h3 class="vr-h3">Novo palácio</h3>
      <div class="vr-pal-new">
        <button data-build><img src="${icon("torch")}" alt=""><b>Construir neste salão</b><small>${R ? esc(R.name) : "reino atual"} · 5 a 10 lóci no mapa</small></button>
        <button data-paste><img src="${icon("scroll")}" alt=""><b>Colar lista de lóci</b><small>um por linha · # para cômodo</small></button>
        <button data-tpl="casa"><img src="${icon("key")}" alt=""><b>Modelo: Minha casa</b><small>20 lóci · 4 cômodos</small></button>
        <button data-import><img src="${icon("chest_madeira")}" alt=""><b>Importar palácios</b><small>do Dojo (backup) ou colados · vários de uma vez</small></button>
        <button data-tpl="facul"><img src="${icon("book")}" alt=""><b>Modelo: Faculdade</b><small>20 lóci · 4 lugares</small></button>
      </div>
      ${VR.PalaceTrain && L.some(p => p.loci.length) ? `<button class="vr-btn block" data-train>Treinos: Flash de lóci, Saltos RAM, Rodízio e Prova Real</button>` : ""}
      <h3 class="vr-h3">Meus palácios <small class="vr-mono">${L.length}</small></h3>
      ${L.length ? `<div class="vr-pal-list">${L.slice().sort((a, b) => (isDue(b) - isDue(a)) || (b.created - a.created)).map(p => palCard(p)).join("")}</div>` : `<p class="vr-empty">Nenhum palácio ainda. Comece pelo salão onde você está.</p>`}`);
    const b = sh.body;
    const tr = b.querySelector("[data-train]"); if (tr) tr.onclick = () => VR.openPanel("treino-palacios");
    b.querySelector("[data-build]").onclick = () => {
      const p = buildHere();
      if (!p) { VR.toast("Aqui não cabe um palácio. Vá para um salão mais aberto e tente de novo.", "warn"); return; }
      VR.toast(`Palácio com <b>${p.loci.length}</b> lóci aceso neste salão.`, "ok");
      nav.store(p.id);
    };
    b.querySelector("[data-paste]").onclick = () => nav.paste();
    b.querySelector("[data-import]").onclick = () => { if (VR.Import) VR.Import.open({ pre: ["palaces"] }); };
    b.querySelectorAll("[data-tpl]").forEach(x => x.onclick = () => {
      const T = TPL[x.dataset.tpl], loci = [];
      T.rooms.forEach(r => r.slice(1).forEach(n => loci.push({ name: n, room: r[0] })));
      const p = addPalace({ name: T.name, src: "modelo", loci });
      VR.toast("Pronto. Troque os lóci pelos da sua realidade quando quiser; já dá para usar.");
      nav.store(p.id);
    });
    b.querySelectorAll("[data-rev]").forEach(x => x.onclick = ev => { ev.stopPropagation(); const p = byId(x.dataset.rev); if (p && p.map) startWalk(p.id); else nav.review(x.dataset.rev); });
    b.querySelectorAll("[data-open]").forEach(x => { x.onclick = () => nav.pal(x.dataset.open); x.onkeydown = e => { if (e.key === "Enter") nav.pal(x.dataset.open); }; });
  }
  function palCard(p, dueRow) {
    const [lbl, cls] = filled(p) ? dueLabel(p.srs) : ["vazio", "mid"];
    const ic = { dojo: "crystal", mapa: "torch", modelo: "key", lista: "scroll" }[p.src] || "map";
    return `<div class="vr-pal-card ${isDue(p) ? "due" : ""}" data-open="${esc(p.id)}" role="button" tabindex="0">
      <img src="${icon(ic)}" alt="">
      <span class="t"><b>${esc(p.name)}</b><small>${p.loci.length} lóci · ${filled(p)} guardados${p.src === "mapa" ? " · no mapa" : p.src === "dojo" ? " · do Dojo" : ""}</small>${filled(p) ? dots(p.srs) : ""}</span>
      <span class="a"><span class="vr-pill ${cls}">${esc(lbl)}</span>${dueRow ? `<button class="vr-btn sm" data-rev="${esc(p.id)}">${p.map ? "Andar" : "Revisar"}</button>` : ""}</span></div>`;
  }
  function viewPaste(sh, nav) {
    sh.set(`<div class="vr-row"><button class="vr-btn ghost sm" data-back>‹ Palácios</button></div>
      <p class="vr-hint">Um lócus por linha, na ordem do caminho. Linha com <b>#</b> no começo (ou terminando em <b>:</b>) vira cômodo. Sem cômodos, o jogo agrupa de 5 em 5.</p>
      <label class="vr-f"><span>Nome do palácio</span><input data-n placeholder="Casa da vó"></label>
      <label class="vr-f"><span>Lóci</span><textarea data-l rows="9" placeholder="# Entrada&#10;Portão&#10;Capacho&#10;# Sala&#10;Sofá&#10;Televisão"></textarea></label>
      <p class="vr-mono" data-c></p>
      <div class="vr-row end"><button class="vr-btn" data-ok>Criar palácio</button></div>`);
    const b = sh.body, ta = b.querySelector("[data-l]"), cnt = b.querySelector("[data-c]");
    ta.oninput = () => { const L = parseLoci(ta.value); cnt.textContent = L.length ? `${L.length} lóci · ${new Set(L.map(l => l.room)).size} cômodo(s)` : ""; };
    b.querySelector("[data-back]").onclick = () => nav.home();
    b.querySelector("[data-ok]").onclick = () => {
      const L = parseLoci(ta.value); if (L.length < 3) return VR.toast("Escreva pelo menos 3 lóci.", "warn");
      const p = addPalace({ name: b.querySelector("[data-n]").value || "Palácio " + (pals().length + 1), src: "lista", loci: L });
      nav.store(p.id);
    };
  }
  function viewPal(sh, nav, id) {
    const p = byId(id); if (!p) return nav.home();
    const [lbl, cls] = filled(p) ? dueLabel(p.srs) : ["vazio", "mid"];
    let room = null;
    sh.set(`<div class="vr-row between"><button class="vr-btn ghost sm" data-back>‹ Palácios</button><span class="vr-pill ${cls}">${esc(lbl)}</span></div>
      <label class="vr-f"><span>Nome</span><input data-name value="${esc(p.name)}"></label>
      <div class="vr-stats sm" style="margin-top:10px"><div><b>${p.loci.length}</b><small>lóci</small></div><div><b>${filled(p)}</b><small>guardados</small></div><div><b>${p.reviews || 0}</b><small>revisões</small></div><div><b>${p.best || 0}</b><small>recorde</small></div></div>
      ${filled(p) ? dots(p.srs) : ""}
      <div class="vr-pal-acts">
        <button class="vr-btn" data-store>Guardar uma lista</button>
        ${filled(p) ? `<button class="vr-btn ${p.map ? "ghost" : ""}" data-review>Revisar em lista</button>` : ""}
        ${p.map && filled(p) ? `<button class="vr-btn" data-walk>Revisar andando</button>` : ""}
        ${p.map ? `<button class="vr-btn ghost" data-go>Ir até o palácio</button>` : ""}
        ${filled(p) ? `<button class="vr-btn ghost" data-enc>Codificar de novo</button>` : ""}
        ${VR.PalaceTrain && p.loci.length ? `<button class="vr-btn ghost" data-train>Treinar lóci</button>` : ""}
      </div>
      <h3 class="vr-h3">Caminho</h3>
      <div class="vr-pal-loci">${p.loci.map((l, i) => {
        const head = l.room && l.room !== room ? `<div class="vr-pal-room">${esc(l.room)}</div>` : ""; room = l.room;
        return `${head}<div class="vr-pal-lo ${(i + 1) % 5 === 0 ? "fifth" : ""}"><span class="n">${i + 1}</span>${VR.PalaceTrain ? VR.PalaceTrain.dot(VR.PalaceTrain.force(p, l)) : ""}<input class="vr-in" data-ln="${i}" value="${esc(l.name)}" aria-label="Lócus ${i + 1}"><input class="vr-in it" data-li="${i}" value="${esc(l.item)}" placeholder="item…" aria-label="Item do lócus ${i + 1}"><button class="vr-pal-sc ${l.scene ? "on" : ""}" data-sc="${i}" title="${l.scene ? "Ver cena" : "Criar cena no Teatro"}"><img src="${icon("eye")}" alt=""></button></div>`;
      }).join("")}</div>
      ${p.map ? "" : `<div class="vr-row"><button class="vr-btn ghost sm" data-add>+ lócus</button></div>`}
      <div class="vr-row between" style="margin-top:22px"><button class="vr-btn ghost sm danger-t" data-del>Apagar palácio</button><span class="vr-mono">${p.src === "dojo" ? "veio do Dojo" : p.src === "mapa" ? esc((VR.REINOS[p.map.idx] || {}).name || "") : ""}</span></div>`);
    const b = sh.body;
    b.querySelector("[data-back]").onclick = () => nav.home();
    b.querySelector("[data-name]").onchange = e => { p.name = e.target.value.trim() || p.name; VR.save(); };
    b.querySelector("[data-store]").onclick = () => nav.store(p.id);
    const rv = b.querySelector("[data-review]"); if (rv) rv.onclick = () => nav.review(p.id);
    const wk = b.querySelector("[data-walk]"); if (wk) wk.onclick = () => startWalk(p.id);
    const trn = b.querySelector("[data-train]"); if (trn) trn.onclick = () => VR.openPanel("treino-palacios", "flash");
    const en = b.querySelector("[data-enc]"); if (en) en.onclick = () => nav.encode(p.id);
    const go = b.querySelector("[data-go]"); if (go) go.onclick = () => goTo(p);
    const ad = b.querySelector("[data-add]"); if (ad) ad.onclick = () => { p.loci.push({ name: "Lócus " + (p.loci.length + 1), room: p.loci.length ? p.loci[p.loci.length - 1].room : "", item: "", scene: "" }); VR.save(); nav.pal(p.id); };
    b.querySelectorAll("[data-ln]").forEach(x => x.onchange = () => { p.loci[+x.dataset.ln].name = x.value.trim() || p.loci[+x.dataset.ln].name; VR.save(); });
    b.querySelectorAll("[data-li]").forEach(x => x.onchange = () => { p.loci[+x.dataset.li].item = x.value.trim(); touchItems(p); VR.save(); });
    b.querySelectorAll("[data-sc]").forEach(x => x.onclick = () => {
      const i = +x.dataset.sc, l = p.loci[i], sc = l.scene && st().scenes.find(s => s.id === l.scene);
      if (sc) VR.openPanel("teatro", { view: sc.id }); else VR.openPanel("teatro", { pid: p.id, li: i, what: l.item });
    });
    b.querySelector("[data-del]").onclick = async () => {
      if (!(await VR.confirm("Apagar palácio?", `“${esc(p.name)}” e os itens guardados nele somem. As cenas do Teatro ficam.`, "Apagar"))) return;
      const i = pals().indexOf(p); if (i >= 0) pals().splice(i, 1);
      if (st().walk && st().walk.pid === p.id) { st().walk = null; walkBanner(); }
      VR.save(); try { VR.World.rebuild(); } catch (e) {}
      VR.openPanel("palacios");
    };
  }
  function goTo(p) {
    const W = VR.World; if (!p.map) return;
    if (p.map.idx >= (VR.S.unlocked || 1)) return VR.toast("Esse reino ainda está selado.", "warn");
    VR.closeAll();
    if (W.idx !== p.map.idx) W.enter(p.map.idx);
    const L = p.loci[0], f = W.nearFree([L.x, L.y], 1); if (f) W.teleport(f[0], f[1]);
  }
  function viewStore(sh, nav, id) {
    const p = byId(id); if (!p) return nav.home();
    const empty = p.loci.filter(l => !l.item).length;
    sh.set(`<div class="vr-row between"><button class="vr-btn ghost sm" data-back>‹ ${esc(trunc(p.name, 28))}</button><span class="vr-mono">${p.loci.length} lóci · ${empty} livres</span></div>
      <h3 class="vr-h3">Guardar uma lista</h3>
      <p class="vr-hint">Cole a enumeração, um item por linha (incisos, elementos, penas, prazos). Cada linha vai para um lócus, na ordem do caminho. Um item por lócus.</p>
      <textarea class="vr-in" data-l rows="8" placeholder="I - a soberania&#10;II - a cidadania&#10;III - a dignidade da pessoa humana&#10;IV - os valores sociais do trabalho e da livre iniciativa&#10;V - o pluralismo político"></textarea>
      <label class="vr-check"><input type="checkbox" data-rep ${filled(p) ? "" : "checked"}> Substituir o que já estava guardado</label>
      <p class="vr-mono" data-c></p>
      <div class="vr-row end"><button class="vr-btn" data-ok>Guardar e codificar</button></div>
      <p class="vr-hint">Não tem lista agora? Volte quando tiver: o palácio fica esperando.</p>`);
    const b = sh.body, ta = b.querySelector("[data-l]"), c = b.querySelector("[data-c]");
    ta.oninput = () => { const n = ta.value.split(/\r?\n/).filter(s => s.trim()).length; c.textContent = n ? `${n} itens${p.map && n > p.loci.length ? ` · só cabem ${p.loci.length} neste salão` : ""}` : ""; };
    b.querySelector("[data-back]").onclick = () => nav.pal(p.id);
    b.querySelector("[data-ok]").onclick = () => {
      const items = ta.value.split(/\r?\n/); if (!items.some(s => s.trim())) return VR.toast("Cole pelo menos um item.", "warn");
      const extra = storeItems(p, items, b.querySelector("[data-rep]").checked);
      if (extra) VR.toast(`${extra} item(ns) não couberam. Construa outro salão para eles.`, "warn");
      nav.encode(p.id);
    };
  }
  const PROMPTS = ["Ponha o item em AÇÃO neste lugar.", "Exagere: gigante, mil cópias, pegando fogo.", "Que SOM isso faz aqui?", "Cheiro? Temperatura? Textura?", "Você está na cena. O que sente?", "Uma cor berrante, uma coisa nojenta ou engraçada."];
  function viewEncode(sh, nav, id) {
    const p = byId(id); if (!p) return nav.home();
    const idx = p.loci.map((l, i) => i).filter(i => p.loci[i].item); let k = 0;
    const paint = () => {
      if (k >= idx.length) {
        sh.set(`<div class="vr-result ok"><div class="vr-res-ic">✦</div><h3>${idx.length} imagens no lugar</h3><p>Agora o teste. Testar logo depois de guardar fixa mais do que olhar de novo.</p>
          <div class="vr-row center wrap"><button class="vr-btn ghost" data-back>Depois</button><button class="vr-btn" data-test>Testar agora</button>${p.map ? `<button class="vr-btn" data-walk>Testar andando</button>` : ""}</div></div>`);
        sh.body.querySelector("[data-back]").onclick = () => nav.pal(p.id);
        sh.body.querySelector("[data-test]").onclick = () => nav.review(p.id);
        const w = sh.body.querySelector("[data-walk]"); if (w) w.onclick = () => startWalk(p.id);
        return;
      }
      const i = idx[k], l = p.loci[i];
      sh.set(`<div class="vr-row between"><button class="vr-btn ghost sm" data-back>‹ Sair</button><span class="vr-mono">${k + 1}/${idx.length}</span></div>
        <div class="vr-bar thin me" style="margin-top:8px"><i style="width:${ratioPct(k, idx.length)}%"></i></div>
        <div class="vr-pal-enc ${(i + 1) % 5 === 0 ? "fifth" : ""}"><span class="vr-pal-enc-n">${i + 1}</span><small>${esc(l.room || p.name)}</small><b>${esc(l.name)}</b><div class="vr-pal-enc-it">${esc(l.item)}</div><p>${esc(PROMPTS[(i + k) % PROMPTS.length])}</p></div>
        <div class="vr-row between"><button class="vr-btn ghost" data-scene>Montar cena</button><button class="vr-btn" data-next>${k + 1 < idx.length ? "Próximo lócus" : "Terminar"}</button></div>`);
      sh.body.querySelector("[data-back]").onclick = () => nav.pal(p.id);
      sh.body.querySelector("[data-next]").onclick = () => { k++; paint(); };
      sh.body.querySelector("[data-scene]").onclick = () => VR.openPanel("teatro", { pid: p.id, li: i, what: l.item });
    };
    paint();
  }
  function viewReview(sh, nav, id, mode) {
    const p = byId(id); if (!p) return nav.home();
    const idx = p.loci.map((l, i) => i).filter(i => p.loci[i].item);
    if (!idx.length) return nav.store(p.id);
    if (!mode) {
      sh.set(`<div class="vr-row between"><button class="vr-btn ghost sm" data-back>‹ ${esc(trunc(p.name, 28))}</button><span class="vr-mono">${idx.length} itens</span></div>
        <h3 class="vr-h3">Como revisar?</h3>
        <div class="vr-pal-new">
          <button data-m="um"><img src="${icon("eye")}" alt=""><b>Um por um</b><small>o lócus aparece, você digita o item</small></button>
          <button data-m="lista"><img src="${icon("scroll")}" alt=""><b>Lista inteira</b><small>todos os lóci de uma vez, rápido</small></button>
          ${p.map ? `<button data-m="walk"><img src="${icon("torch")}" alt=""><b>Andando na névoa</b><small>no mapa, lócus por lócus</small></button>` : ""}
        </div><p class="vr-hint">Sem consultar. Errar é informação: o lócus que falhar pede uma imagem mais forte.</p>`);
      sh.body.querySelector("[data-back]").onclick = () => nav.pal(p.id);
      sh.body.querySelectorAll("[data-m]").forEach(x => x.onclick = () => x.dataset.m === "walk" ? startWalk(p.id) : nav.review(p.id, x.dataset.m));
      return;
    }
    if (mode === "lista") {
      sh.set(`<div class="vr-row between"><button class="vr-btn ghost sm" data-back>‹ Sair</button><span class="vr-mono">percorra o caminho</span></div>
        <div class="vr-pal-quiz">${idx.map(i => `<label class="vr-pal-q ${(i + 1) % 5 === 0 ? "fifth" : ""}"><span class="n">${i + 1}</span><span class="l">${esc(p.loci[i].name)}</span><input class="vr-in" data-q="${i}" autocomplete="off" placeholder="o que estava aqui?"></label>`).join("")}</div>
        <div class="vr-row sticky end"><button class="vr-btn" data-grade>Corrigir</button></div>`);
      const b = sh.body;
      b.querySelector("[data-back]").onclick = () => nav.pal(p.id);
      b.querySelectorAll("[data-q]").forEach((x, j, all) => x.addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); if (all[j + 1]) all[j + 1].focus(); else b.querySelector("[data-grade]").click(); } }));
      b.querySelector("[data-grade]").onclick = () => {
        let ok = 0; const rows = idx.map(i => { const typed = b.querySelector(`[data-q="${i}"]`).value.trim(), sim = typed ? U.similar(typed, p.loci[i].item) : 0, hit = sim >= 0.6; if (hit) ok++; return { i, typed, hit }; });
        VR.S.stats.recalls += idx.length; VR.S.stats.ok += ok; VR.S.stats.miss += idx.length - ok; VR.today().ok += ok; VR.today().miss += idx.length - ok;
        sh.set(`<div data-res></div><div class="vr-pal-diff">${rows.map(r => `<div class="${r.hit ? "ok" : "bad"}"><span class="n">${r.i + 1}</span><span><b>${esc(p.loci[r.i].item)}</b>${r.hit ? "" : `<small>${r.typed ? "você: " + esc(r.typed) : "em branco"}</small>`}</span><i>${r.hit ? "✓" : "✗"}</i></div>`).join("")}</div>`);
        finishReview(p, ok, idx.length, "lista", sh.body.querySelector("[data-res]"));
      };
      return;
    }
    // um por um
    let k = 0, ok = 0;
    sh.set(`<div class="vr-row between"><button class="vr-btn ghost sm" data-back>‹ Sair</button><span class="vr-mono" data-cnt></span></div><div class="vr-bar thin me" style="margin:8px 0"><i data-bar></i></div><div data-stage></div>`);
    sh.body.querySelector("[data-back]").onclick = () => nav.pal(p.id);
    const stage = sh.body.querySelector("[data-stage]");
    const ask = () => {
      if (k >= idx.length) { const c = sh.body.querySelector("[data-cnt]"); if (c) c.textContent = "fim"; finishReview(p, ok, idx.length, "um por um", stage); return; }
      const i = idx[k], l = p.loci[i];
      sh.body.querySelector("[data-cnt]").textContent = `${k + 1}/${idx.length}`; sh.body.querySelector("[data-bar]").style.width = ratioPct(k, idx.length) + "%";
      VR.recall(stage, { q: `Lócus ${i + 1} · ${l.name}${l.room ? ` (${l.room})` : ""}: o que você guardou aqui?`, a: l.item, tag: p.name, virtual: true }).then(r => {
        VR.S.stats.recalls++; if (r.g > 0) { ok++; VR.S.stats.ok++; VR.today().ok++; } else { VR.S.stats.miss++; VR.today().miss++; }
        k++; ask();
      });
    };
    ask();
  }

  /* ======================================================================
     TEATRO DO DIRETOR — cenas absurdas desenhadas
     ====================================================================== */
  const LOOKS = [["hero", "Você"], ["mirror", "Reflexo"], ["constante", "Constante"], ["executor", "Executor"], ["estrategista", "Estrategista"], ["oficial", "Oficial"], ["mentor", "Mestre"], ["ghost", "Fantasma"]];
  const PROPS = ["bomba", "sword", "book", "fire", "key", "crystal", "coin", "pocao", "scroll", "torch", "helm", "escudo", "gem", "bolt", "feather", "mirror", "telescope", "chest_ouro", "clover", "medal"];
  const MONS = ["", "golem", "hydra", "lich", "naga", "ogre", "reaper", "sphinx", "spectre", "troll", "wyvern", "golden_dragon", "fire_elemental", "orb_eyes", "titan"];
  const MON_N = { golem: "Golem", hydra: "Hidra", lich: "Lich", naga: "Naga", ogre: "Ogro", reaper: "Ceifador", sphinx: "Esfinge", spectre: "Espectro", troll: "Troll", wyvern: "Serpe", golden_dragon: "Dragão dourado", fire_elemental: "Elemental de fogo", orb_eyes: "Orbe de olhos", titan: "Titã" };
  const SENSES = [
    ["mov", "Movimento", "O que se mexe? Gira, explode, corre, derrete?"],
    ["som", "Som", "Que barulho faz? BUM, sirene, grito, estalo?"],
    ["cheiro", "Cheiro", "Cheira a quê? Queimado, perfume, café, esgoto?"],
    ["exagero", "Exagero", "Tamanho absurdo? Mil cópias? Gigante?"],
    ["emocao", "Emoção", "O que você sente? Nojo, riso, medo, vergonha?"],
    ["cor", "Cor", "Uma cor berrante: vermelho-sangue, roxo, dourado?"]
  ];
  const COLORS = { vermelho: "#ff4040", sangue: "#d01c1c", azul: "#4a8bff", verde: "#5be35b", amarelo: "#ffe14a", roxo: "#b45cff", rosa: "#ff7ad0", laranja: "#ff9a2e", dourado: "#F3C969", ouro: "#F3C969", branco: "#ffffff", preto: "#555", ciano: "#58DCCB", prata: "#d0d6e0", marrom: "#a0673a" };
  const colorOf = s => { const n = U.norm(s); for (const k in COLORS) if (n.includes(k)) return COLORS[k]; return "#ff4fd8"; };
  const keyOf = s => U.norm(s).split(" ").filter(w => w.length > 3).slice(0, 3).join(" ").toUpperCase() || String(s || "").toUpperCase().slice(0, 20);
  const lookName = k => (LOOKS.find(l => l[0] === k) || [0, "Você"])[1];
  function sceneCaption(sc) { return [sc.char || lookName(sc.look), sc.act, sc.obj].filter(Boolean).join(" · ") + (sc.mon ? " · com " + (MON_N[sc.mon] || sc.mon) : ""); }
  const hasS = (sc, k) => !!(sc.senses && sc.senses[k] != null && sc.senses[k] !== false);
  const sensesOn = sc => SENSES.filter(([k]) => hasS(sc, k));

  function paoOf(k) {
    k = String(k).replace(/\D/g, "").padStart(2, "0").slice(-2);
    try { if (VR.Mind && typeof VR.Mind.pao === "function") { const r = VR.Mind.pao(k); if (r && (r.p || r.person || r.a)) return { k, p: r.p || r.person || "", a: r.a || r.action || "", o: r.o || r.object || "" }; } } catch (e) {}
    try { const d = VR.Dojo.pao().find(x => x.k === k); if (d) return d; } catch (e) {}
    return null;
  }

  const GCACHE = {};
  function cglow(color) {
    if (GCACHE[color]) return GCACHE[color];
    const c = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext("2d");
    const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, color); gr.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    return (GCACHE[color] = c);
  }
  function wrapText(g, txt, maxW) { const ws = String(txt).split(/\s+/), out = []; let line = ""; ws.forEach(w => { const t = line ? line + " " + w : w; if (g.measureText(t).width > maxW && line) { out.push(line); line = w; } else line = t; }); if (line) out.push(line); return out.slice(0, 3); }
  function tag(g, text, cx, y, color) {
    g.font = '600 9px "Red Hat Mono", monospace'; g.textAlign = "center"; g.textBaseline = "middle";
    const s = trunc(text, 26), w = g.measureText(s).width + 8; g.fillStyle = "rgba(16,23,37,.88)"; g.fillRect(cx - w / 2, y - 7, w, 14);
    g.fillStyle = color; g.fillText(s, cx, y + 0.5);
  }
  /* quadro lógico 320×200 (o canvas pode ter qualquer largura nessa proporção) */
  function drawScene(cv, sc, o = {}) {
    const g = cv.getContext("2d"), WD = 320, HD = 200, k = cv.width / WD, t = o.t || 0;
    g.setTransform(k, 0, 0, k, 0, 0); g.imageSmoothingEnabled = false;
    const th = sc.theme || "atrio", T = 32, S = sc.senses || {}, has = x => hasS(sc, x);
    g.fillStyle = "#05080f"; g.fillRect(0, 0, WD, HD);
    for (let y = 0; y < 7; y++) for (let x = 0; x < 10; x++) VR.drawTile(g, y < 2 ? th + "_wall" + ((x * 3 + y) % 4) : th + "_floor" + (((x * 7 + y * 5) % 9) < 6 ? 0 : (x + y) % 4), x * T, y * T, T);
    g.fillStyle = "rgba(0,0,0,.4)"; g.fillRect(0, 2 * T - 5, WD, 5);
    VR.drawTile(g, "column0", 0, T, T); VR.drawTile(g, "column1", WD - T, T, T);
    const col = has("cor") ? colorOf(S.cor) : "#F3C969";
    // luz de palco
    const GL = VR.World && VR.World.GLOW ? VR.World.GLOW() : null;
    g.globalCompositeOperation = "lighter";
    if (GL) { g.globalAlpha = 0.25; g.drawImage(GL.G, 40, 40, 240, 180); }
    g.globalAlpha = 0.55 + (has("mov") ? Math.sin(t * 6) * 0.15 : 0); g.drawImage(cglow(col), 114, 66, 92, 92);
    g.globalAlpha = 1; g.globalCompositeOperation = "source-over";
    // objeto
    const big = has("exagero"), ps = big ? 62 : 34, rot = has("mov") ? Math.sin(t * 5) * 0.5 : 0, pb = has("mov") ? Math.sin(t * 8) * 3 : 0;
    const ic = VR.iconImg(sc.icon || "crystal");
    if (has("mov")) { g.strokeStyle = "rgba(243,239,223,.55)"; g.lineWidth = 2; for (let i = 0; i < 3; i++) { const yy = 104 + i * 9 + pb, off = (t * 40) % 10; g.beginPath(); g.moveTo(112 - i * 6 - off, yy); g.lineTo(130 - i * 4 - off, yy); g.stroke(); } }
    if (ic.complete && ic.naturalWidth) {
      g.save(); g.translate(160, 112 + pb); g.rotate(rot);
      if (has("cor")) { g.fillStyle = col; g.globalAlpha = 0.35; g.fillRect(-ps / 2 - 3, -ps / 2 - 3, ps + 6, ps + 6); g.globalAlpha = 1; }
      g.drawImage(ic, -ps / 2, -ps / 2, ps, ps); g.restore();
    }
    if (big) { g.font = '700 11px "Pixelify Sans", monospace'; g.textAlign = "center"; g.textBaseline = "alphabetic"; g.fillStyle = "#05080f"; g.fillText("x1000", 186, 87); g.fillStyle = "#F3C969"; g.fillText("x1000", 185, 86); }
    // cheiro: ondas subindo
    if (has("cheiro")) { g.strokeStyle = "rgba(159,210,124,.85)"; g.lineWidth = 2; for (let i = -1; i <= 1; i++) { g.beginPath(); for (let s = 0; s <= 24; s++) { const yy = 92 - s * 1.6 - (t * 12 % 8) - (big ? 14 : 0), xx = 160 + i * 12 + Math.sin(s / 3 + t * 4 + i) * 3; if (s) g.lineTo(xx, yy); else g.moveTo(xx, yy); } g.stroke(); } }
    // personagem
    const fr = has("mov") ? 1 + Math.floor(t * 9) % 8 : 0;
    g.fillStyle = "rgba(0,0,0,.35)"; g.beginPath(); g.ellipse(88, 176, 16, 5, 0, 0, 6.283); g.fill();
    VR.drawLPC(g, sc.look || "hero", 2, fr, 88, 178, 40, sc.look === "ghost" ? 0.6 : 1);
    tag(g, sc.char || lookName(sc.look), 88, 190, "#F3EFDF");
    // monstro
    if (sc.mon) {
      const mi = VR.monImg(sc.mon), mb = has("mov") ? Math.sin(t * 4) * 2 : 0;
      g.fillStyle = "rgba(0,0,0,.35)"; g.beginPath(); g.ellipse(250, 176, 26, 6, 0, 0, 6.283); g.fill();
      if (mi.complete && mi.naturalWidth) { g.save(); g.translate(250, 0); g.scale(-1, 1); g.drawImage(mi, -42, 92 + mb, 84, 84); g.restore(); }
      tag(g, MON_N[sc.mon] || sc.mon, 250, 190, "#E97878");
    }
    tag(g, sc.obj || "objeto", 160, 158 + (big ? 8 : 0), col);
    // emoção
    if (has("emocao")) { g.font = '700 18px "Pixelify Sans", monospace'; g.textAlign = "center"; g.textBaseline = "alphabetic"; const j = Math.sin(t * 10) * 1.5; g.fillStyle = "#05080f"; g.fillText("!!", 113 + j, 140); g.fillStyle = "#E97878"; g.fillText("!!", 112 + j, 139); }
    // som
    if (has("som")) {
      const word = (String(S.som || "").trim().split(/[\s,]+/)[0] || "BUM!").toUpperCase().slice(0, 10), sz = 15 + (has("mov") ? Math.sin(t * 8) * 1.5 : 0);
      g.save(); g.translate(256, 44); g.rotate(-0.12); g.font = `700 ${sz.toFixed(1)}px "Pixelify Sans", monospace`; g.textAlign = "center"; g.textBaseline = "middle";
      g.lineWidth = 4; g.strokeStyle = "#05080f"; g.strokeText(word, 0, 0); g.fillStyle = "#F3C969"; g.fillText(word, 0, 0); g.restore();
      g.fillStyle = "#58DCCB"; g.font = '700 13px serif'; g.textBaseline = "alphabetic"; g.fillText("♪", 214 + Math.sin(t * 3) * 3, 72); g.fillText("♫", 296, 70 + Math.sin(t * 3) * 3);
    }
    // balão de fala com as palavras-chave
    const key = o.hide ? "? ? ?" : (sc.keys || keyOf(sc.what) || "...");
    g.font = '700 11px "Pixelify Sans", monospace'; const lines = wrapText(g, key, 150);
    const bw = Math.min(172, Math.max.apply(null, lines.map(l => g.measureText(l).width)) + 18), bh = lines.length * 13 + 12, bx = 14, by = 10;
    g.fillStyle = "#101725"; g.fillRect(bx - 2, by - 2, bw + 4, bh + 4);
    g.fillStyle = "#F3EFDF"; g.fillRect(bx, by, bw, bh);
    g.beginPath(); g.moveTo(bx + 36, by + bh); g.lineTo(bx + 56, by + bh); g.lineTo(84, 128); g.closePath(); g.fill();
    g.fillStyle = o.hide ? "#5d6a85" : "#101725"; g.textAlign = "left"; g.textBaseline = "top";
    lines.forEach((l, i) => g.fillText(l, bx + 9, by + 7 + i * 13));
    // vinheta
    const vg = g.createRadialGradient(160, 110, 80, 160, 110, 210); vg.addColorStop(0, "rgba(5,8,15,0)"); vg.addColorStop(1, "rgba(5,8,15,.65)"); g.fillStyle = vg; g.fillRect(0, 0, WD, HD);
  }
  function animateScene(cv, sc, o = {}) {
    const reduce = VR.S && VR.S.settings && VR.S.settings.reduce, t0 = performance.now(); let last = -1e9;
    const get = () => (typeof sc === "function" ? sc() : sc);
    const step = ts => {
      if (!cv.isConnected && ts - t0 > 500) return;
      if (ts - last > (reduce ? 400 : 85)) { last = ts; try { drawScene(cv, get(), Object.assign({}, o, { t: reduce ? 0 : (ts - t0) / 1000 })); } catch (e) { console.error(e); return; } }
      if (!reduce || ts - t0 < 4000) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  /* dados das cenas (sem blobs) */
  function mkScene(o) {
    const senses = {}; SENSES.forEach(([k]) => { const v = o.senses && o.senses[k]; if (v != null && v !== false) senses[k] = v === true ? "" : String(v).trim(); });
    return {
      id: "sc-" + U.uid(), created: now(), what: String(o.what || "").trim(), keys: String(o.keys || "").trim() || keyOf(o.what),
      look: LOOKS.some(l => l[0] === o.look) ? o.look : "hero", char: String(o.char || "").trim(), pao: o.pao || "", act: String(o.act || "").trim(), obj: String(o.obj || "").trim(),
      icon: PROPS.includes(o.icon) ? o.icon : "crystal", mon: MONS.includes(o.mon) ? o.mon : "", theme: VR.REINOS.some(r => r.theme === o.theme) ? o.theme : "atrio",
      senses, locus: null, card: "", srs: { step: 0, due: now() + DAY - 2 * HOUR, last: 0 }, reviews: 0, paid: ""
    };
  }
  function createScene(o) {
    if (!o || !String(o.what || "").trim()) return null;
    const sc = mkScene(o); st().scenes.unshift(sc);
    if (st().scenes.length > 300) st().scenes.length = 300;
    if (o.pid && o.li != null) { const p = byId(o.pid); if (p && p.loci[o.li]) { p.loci[o.li].scene = sc.id; if (!p.loci[o.li].item) { p.loci[o.li].item = sc.what; touchItems(p); } sc.locus = { pid: p.id, li: +o.li }; } }
    if (o.card && VR.Cards && VR.Cards.add) {
      const sens = sensesOn(sc).map(([k, n]) => n + (sc.senses[k] ? ": " + sc.senses[k] : "")).join(", ");
      const c = VR.Cards.add({ q: `Qual a cena de “${trunc(sc.what, 80)}”?`, a: sceneCaption(sc) + (sens ? " — " + sens : ""), tag: "Teatro", src: "teatro" }); if (c) sc.card = c.id;
    }
    const vivid = Object.keys(sc.senses).length;
    let res = null;
    if ((sc.act || sc.obj) && vivid >= 2) { // prova: cena composta com ação/objeto e ≥2 sentidos
      const xp = Math.round((12 + Math.min(4, vivid - 2)) * (VR.hasPerk("olho") ? 1.1 : 1));
      res = VR.reward({ area: "mente", kind: "cena", txt: `Cena: ${trunc(sc.what, 40)}`, xp, gold: 3, units: { words: words([sc.what, sc.char, sc.act, sc.obj].join(" ")) } });
    }
    VR.save(); VR.emit("scene:new", { sc, res });
    return sc;
  }
  const sceneDue = () => st().scenes.filter(s => s.srs && s.srs.due <= now());

  /* ======================================================================
     PAINEL: TEATRO
     ====================================================================== */
  function panelTeatro(arg) {
    arg = arg || {};
    const sh = VR.sheet({ title: "Teatro do Diretor", eyebrow: "Mente · imagens absurdas", full: true, cls: "vr-pal vr-pal-th" });
    const nav = { tabs: (tab, a) => tabs(sh, nav, tab, a || {}), view: id => viewScene(sh, nav, id), test: ids => testScenes(sh, nav, ids) };
    sh.nav = nav;
    if (arg.test) nav.test(arg.test);
    else if (arg.view) nav.view(arg.view);
    else nav.tabs(arg.tab || (arg.what != null || arg.pid ? "nova" : sceneDue().length ? "cenas" : "nova"), arg);
    return sh;
  }
  function tabs(sh, nav, tab, arg) {
    const due = sceneDue().length;
    sh.set(`<div class="vr-tabs"><button class="vr-tab ${tab === "nova" ? "on" : ""}" data-t="nova">Nova cena</button><button class="vr-tab ${tab === "cenas" ? "on" : ""}" data-t="cenas">Memórias vivas${due ? `<small>${due}</small>` : ""}</button></div><div data-v></div>`);
    sh.body.querySelectorAll("[data-t]").forEach(b => b.onclick = () => tabs(sh, nav, b.dataset.t, {}));
    const v = sh.body.querySelector("[data-v]");
    if (tab === "cenas") sceneList(v, nav); else sceneForm(v, nav, arg);
  }
  function sceneForm(v, nav, arg) {
    const R = VR.World && VR.World.m ? VR.REINOS[VR.World.idx] : VR.REINOS[0];
    const f = { what: arg.what || "", keys: "", look: "hero", char: "", pao: "", act: "", obj: "", icon: "bomba", mon: "", theme: (R && R.theme) || "atrio", senses: {} };
    const locOpts = pals().filter(p => p.loci.length).map(p => `<optgroup label="${esc(p.name)}">${p.loci.map((l, i) => `<option value="${esc(p.id)}|${i}" ${arg.pid === p.id && +arg.li === i ? "selected" : ""}>${i + 1}. ${esc(trunc(l.name, 26))}${l.item ? " · " + esc(trunc(l.item, 20)) : ""}</option>`).join("")}</optgroup>`).join("");
    v.innerHTML = `<div class="vr-pal-th-grid">
      <div class="vr-pal-stagecol"><div class="vr-pal-stage"><canvas width="640" height="400" data-cv></canvas><div class="vr-pal-cap" data-cap></div></div>
        <div class="vr-pal-vivid"><span class="vr-mono">Vivacidade</span><div class="vr-bar thin mid"><i data-viv></i></div><b data-vivn>0/6</b></div>
        <p class="vr-hint" data-tip>Marque 2 sentidos ou mais: a cena gruda e vale XP.</p></div>
      <div class="vr-pal-form">
        <label class="vr-f"><span>1 · O que lembrar</span><textarea data-k="what" rows="2" placeholder="Art. 5º, XI: a casa é asilo inviolável">${esc(f.what)}</textarea></label>
        <label class="vr-f"><span>Palavras do balão</span><input data-k="keys" placeholder="CASA ASILO (vazio = automático)"></label>
        <span class="vr-pal-lbl">2 · Personagem</span>
        <div class="vr-pal-looks">${LOOKS.map(([k, n]) => `<button data-look="${k}" class="${k === f.look ? "on" : ""}" title="${n}"><span data-pt="${k}"></span><small>${n}</small></button>`).join("")}</div>
        <div class="vr-2"><label class="vr-f"><span>Quem é (livre)</span><input data-k="char" placeholder="Meu professor de Penal"></label>
        <label class="vr-f"><span>ou número PAO</span><input data-pao inputmode="numeric" maxlength="2" placeholder="00–99"></label></div>
        <p class="vr-hint" data-paoh hidden></p>
        <div class="vr-2"><label class="vr-f"><span>3 · Ação</span><input data-k="act" placeholder="arromba aos gritos"></label>
        <label class="vr-f"><span>4 · Objeto</span><input data-k="obj" placeholder="uma porta de chocolate"></label></div>
        <span class="vr-pal-lbl">Ícone do objeto</span>
        <div class="vr-pal-props">${PROPS.map(k => `<button data-ic="${k}" class="${k === f.icon ? "on" : ""}"><img src="${icon(k)}" alt="${k}"></button>`).join("")}</div>
        <div class="vr-2"><label class="vr-f"><span>5 · Cenário</span><select data-k="theme">${VR.REINOS.map(r => `<option value="${r.theme}" ${r.theme === f.theme ? "selected" : ""}>${esc(r.name)}</option>`).join("")}</select></label>
        <label class="vr-f"><span>Monstro (opcional)</span><select data-k="mon">${MONS.map(m => `<option value="${m}">${m ? esc(MON_N[m]) : "nenhum"}</option>`).join("")}</select></label></div>
        <span class="vr-pal-lbl">6 · Sentidos (marque e detalhe)</span>
        <div class="vr-pal-senses">${SENSES.map(([k, n, q]) => `<div class="vr-pal-sense" data-s="${k}"><label class="vr-check"><input type="checkbox" data-sc="${k}"> <b>${n}</b></label><input class="vr-in" data-sd="${k}" placeholder="${esc(q)}"></div>`).join("")}</div>
        <div class="vr-2"><label class="vr-f"><span>Guardar num lócus</span><select data-loc><option value="">não anexar</option>${locOpts}</select></label>
        <label class="vr-check vr-pal-cardck"><input type="checkbox" data-card checked> Criar carta no Grimório</label></div>
        <div class="vr-row end sticky"><button class="vr-btn" data-save>Gravar memória viva</button></div>
      </div></div>`;
    const cv = v.querySelector("[data-cv]"), cap = v.querySelector("[data-cap]");
    const TIPS = { mov: "Agora ela se mexe.", som: "Dá para ouvir.", cheiro: "Tem cheiro.", exagero: "Gigante. Bom.", emocao: "Você sente algo: isso fixa.", cor: "A cor salta." };
    const upd = last => {
      cap.textContent = sceneCaption(f) || "…";
      const n = Math.min(6, Object.keys(f.senses).length);
      v.querySelector("[data-viv]").style.width = (n / 6 * 100) + "%"; v.querySelector("[data-vivn]").textContent = n + "/6";
      const miss = SENSES.find(([k]) => !hasS(f, k));
      v.querySelector("[data-tip]").textContent = last && TIPS[last] && hasS(f, last) ? TIPS[last] + (miss ? " E " + miss[1].toLowerCase() + "? " + miss[2] : "") : n >= 2 ? (miss ? "Mais um: " + miss[2] : "Cena completa.") : "Marque 2 sentidos ou mais: a cena gruda e vale XP.";
    };
    animateScene(cv, () => f, {});
    v.querySelectorAll("[data-pt]").forEach(s => s.appendChild(VR.portrait(s.dataset.pt, 44)));
    v.querySelectorAll("[data-k]").forEach(x => x.addEventListener("input", () => { f[x.dataset.k] = x.value; upd(); }));
    v.querySelectorAll("[data-k]").forEach(x => x.addEventListener("change", () => { f[x.dataset.k] = x.value; upd(); }));
    v.querySelectorAll("[data-look]").forEach(b => b.onclick = () => { f.look = b.dataset.look; v.querySelectorAll("[data-look]").forEach(x => x.classList.toggle("on", x === b)); upd(); });
    v.querySelectorAll("[data-ic]").forEach(b => b.onclick = () => { f.icon = b.dataset.ic; v.querySelectorAll("[data-ic]").forEach(x => x.classList.toggle("on", x === b)); });
    v.querySelectorAll("[data-sc]").forEach(c => c.onchange = () => { const k = c.dataset.sc; if (c.checked) f.senses[k] = v.querySelector(`[data-sd="${k}"]`).value; else delete f.senses[k]; c.closest(".vr-pal-sense").classList.toggle("on", c.checked); upd(k); });
    v.querySelectorAll("[data-sd]").forEach(x => x.addEventListener("input", () => { const k = x.dataset.sd, c = v.querySelector(`[data-sc="${k}"]`); if (x.value.trim() && !c.checked) { c.checked = true; c.closest(".vr-pal-sense").classList.add("on"); } if (c.checked) f.senses[k] = x.value; upd(k); }));
    const pi = v.querySelector("[data-pao]"), ph = v.querySelector("[data-paoh]");
    pi.addEventListener("input", () => {
      const d = pi.value.replace(/\D/g, ""); if (d.length < 2) { ph.hidden = true; return; }
      const P = paoOf(d); ph.hidden = false;
      if (!P) { ph.textContent = `O par ${d} ainda não está no seu PAO. Escreva a pessoa em “Quem é”.`; return; }
      f.pao = d; f.char = P.p || f.char; v.querySelector('[data-k="char"]').value = f.char;
      if (!f.act && P.a) { f.act = P.a; v.querySelector('[data-k="act"]').value = P.a; }
      if (!f.obj && P.o) { f.obj = P.o; v.querySelector('[data-k="obj"]').value = P.o; }
      ph.textContent = `Do seu PAO ${d}: ${[P.p, P.a, P.o].filter(Boolean).join(" · ")}`; upd();
    });
    v.querySelector("[data-save]").onclick = () => {
      if (!f.what.trim()) return VR.toast("Escreva o que a cena guarda.", "warn");
      if (!f.act.trim() && !f.obj.trim()) return VR.toast("Falta ação ou objeto. Cena parada não gruda.", "warn");
      if (Object.keys(f.senses).length < 2) VR.toast("Gravada. Com 2 sentidos ou mais ela gruda melhor (e vale XP).");
      const loc = v.querySelector("[data-loc]").value.split("|");
      const sc = createScene(Object.assign({}, f, { card: v.querySelector("[data-card]").checked, pid: loc[0] || null, li: loc[0] ? +loc[1] : null }));
      if (sc) { VR.sfx("brilho"); nav.view(sc.id); }
    };
    upd();
  }
  function sceneList(v, nav) {
    const L = st().scenes, due = sceneDue();
    if (!L.length) { v.innerHTML = `<p class="vr-empty">Nenhuma cena gravada. Comece com algo que a prova cobra literal: um prazo, uma pena, um número de artigo.</p>`; return; }
    v.innerHTML = `${due.length ? `<div class="vr-row between"><p class="vr-hint" style="margin:0"><b class="vr-gold">${due.length}</b> cena(s) pedem teste hoje.</p><button class="vr-btn sm" data-all>Testar ${due.length}</button></div>` : `<p class="vr-hint ok">Nenhuma cena vencida. Testar fora do prazo é treino livre (sem XP).</p>`}
      <div class="vr-pal-scenes">${L.slice(0, 40).map(s => { const [lbl, cls] = dueLabel(s.srs); return `<button class="vr-pal-scn" data-v="${esc(s.id)}"><canvas width="320" height="200" data-th="${esc(s.id)}"></canvas><span><b>${esc(trunc(s.what, 48))}</b><small>${esc(trunc(sceneCaption(s), 52))}</small><span class="vr-pill ${cls}">${esc(lbl)}</span></span></button>`; }).join("")}</div>`;
    const a = v.querySelector("[data-all]"); if (a) a.onclick = () => nav.test(due.map(s => s.id));
    v.querySelectorAll("[data-v]").forEach(b => b.onclick = () => nav.view(b.dataset.v));
    v.querySelectorAll("[data-th]").forEach(c => { const s = L.find(x => x.id === c.dataset.th); const d = () => { if (c.isConnected) drawScene(c, s, { hide: true }); }; d(); setTimeout(d, 400); setTimeout(d, 1500); });
  }
  function viewScene(sh, nav, id) {
    const s = st().scenes.find(x => x.id === id); if (!s) return nav.tabs("cenas");
    const p = s.locus && byId(s.locus.pid), [lbl, cls] = dueLabel(s.srs);
    sh.set(`<div class="vr-row between"><button class="vr-btn ghost sm" data-back>‹ Cenas</button><span class="vr-pill ${cls}">${esc(lbl)}</span></div>
      <div class="vr-pal-stage big"><canvas width="640" height="400" data-cv></canvas><div class="vr-pal-cap">${esc(sceneCaption(s))}</div></div>
      <p class="vr-say">${esc(s.what)}</p>
      ${sensesOn(s).length ? `<div class="vr-row wrap">${sensesOn(s).map(([k, n]) => `<span class="vr-chip">${n}${s.senses[k] ? ": " + esc(trunc(s.senses[k], 24)) : ""}</span>`).join("")}</div>` : ""}
      ${p ? `<p class="vr-hint">Guardada no lócus ${s.locus.li + 1} de <b>${esc(p.name)}</b>.</p>` : ""}
      ${s.card ? `<p class="vr-hint">Tem carta no Grimório.</p>` : ""}
      <div class="vr-row between" style="margin-top:16px"><button class="vr-btn ghost sm danger-t" data-del>Apagar</button><button class="vr-btn" data-test>Testar lembrança</button></div>`);
    animateScene(sh.body.querySelector("[data-cv]"), s, {});
    sh.body.querySelector("[data-back]").onclick = () => nav.tabs("cenas");
    sh.body.querySelector("[data-test]").onclick = () => nav.test([s.id]);
    sh.body.querySelector("[data-del]").onclick = async () => {
      if (!(await VR.confirm("Apagar cena?", "A cena some do Teatro. O lócus e a carta continuam.", "Apagar"))) return;
      const i = st().scenes.indexOf(s); if (i >= 0) st().scenes.splice(i, 1);
      pals().forEach(pp => pp.loci.forEach(l => { if (l.scene === s.id) l.scene = ""; }));
      VR.save(); VR.openPanel("teatro", { tab: "cenas" });
    };
  }
  function testScenes(sh, nav, ids) {
    let ok = 0, xp = 0, k = 0;
    const run = () => {
      while (k < ids.length && !st().scenes.find(x => x.id === ids[k])) k++;
      if (k >= ids.length) {
        sh.set(`<div class="vr-result ${ok === ids.length ? "ok" : "miss"}"><div class="vr-res-ic">${ok === ids.length ? "✦" : "!"}</div><h3>${ok}/${ids.length} cenas lembradas</h3><p>${xp ? `+${xp} XP. ` : ""}${ok === ids.length ? "As imagens seguraram." : "As que falharam voltam amanhã. Deixe a imagem mais estranha."}</p><div class="vr-row center"><button class="vr-btn ghost" data-l>Cenas</button><button class="vr-btn" data-close>Fechar</button></div></div>`);
        sh.body.querySelector("[data-l]").onclick = () => nav.tabs("cenas");
        return;
      }
      const s = st().scenes.find(x => x.id === ids[k]);
      sh.set(`<div class="vr-row between"><button class="vr-btn ghost sm" data-back>‹ Sair</button><span class="vr-mono">${k + 1}/${ids.length}</span></div>
        <div class="vr-pal-stage"><canvas width="640" height="400" data-cv></canvas><div class="vr-pal-cap">${esc(sceneCaption(s))}</div></div><div data-box></div>`);
      sh.body.querySelector("[data-back]").onclick = () => nav.tabs("cenas");
      animateScene(sh.body.querySelector("[data-cv]"), s, { hide: true });
      VR.recall(sh.body.querySelector("[data-box]"), { q: "O que esta cena guarda?", a: s.what, tag: "Teatro", virtual: true }, { noFocus: true }).then(r => {
        const due = s.srs.due <= now(), good = r.g > 0, dk = U.dk();
        VR.S.stats.recalls++; if (good) { ok++; VR.S.stats.ok++; VR.today().ok++; } else { VR.S.stats.miss++; VR.today().miss++; }
        if (due) { schedule(s.srs, good ? (r.g === 2 ? 1 : 0.6) : 0); s.reviews = (s.reviews || 0) + 1; }
        if (good && due && s.paid !== dk) {
          s.paid = dk;
          const res = VR.reward({ area: "mente", kind: "cena", txt: `Cena lembrada: ${trunc(s.what, 40)}`, xp: Math.round(8 * (VR.hasPerk("olho") ? 1.1 : 1)), gold: 2, units: { words: 1 }, silent: ids.length > 1 });
          xp += res.xp || 0;
        }
        VR.emit("scene:review", { sc: s, ok: good, due });
        VR.save(); k++; run();
      });
    };
    run();
  }

  /* ======================================================================
     ACADEMIA DOS MESTRES
     ====================================================================== */
  const LESSONS = [
    { id: "loci", name: "Método dos lóci", ic: "map", perk: "lanterna", go: "palacios",
      txt: ["Você anda pela sua casa de olhos fechados. O método dos lóci usa isso: cada item de uma lista vira uma imagem e fica num lugar (lócus) de um caminho. Para lembrar, você só anda de novo.", "Regras: lugares bem diferentes entre si; sempre o mesmo sentido; 5 lóci por cômodo, com o 5º e o 10º marcados para achar o número; 1 item por lócus.", "A pesquisa é boa (efeito g≈0,65), mas quase toda com LISTAS. Use para incisos, elementos do crime, penas, prazos, números de artigos. Para entender a regra, palácio não basta: teste o sentido também.", "Palácio construído e não usado não vale nada. Construa em 2 minutos, guarde hoje, revise amanhã."],
      ex: { type: "pairs", intro: "Guarde os 5 fundamentos da República (art. 1º da CF) nestes 5 lóci. Imagine cada um agindo no lugar.", loci: ["Portão", "Porta", "Sofá", "Geladeira", "Cama"], items: ["Soberania", "Cidadania", "Dignidade da pessoa humana", "Valores sociais do trabalho e da livre iniciativa", "Pluralismo político"], need: 4 },
      check: { q: "Para que tipo de conteúdo o palácio funciona melhor, e o que mais você precisa fazer além de guardar?", a: "Para listas e enumerações: incisos, penas, prazos, números de artigos. Além de guardar, preciso testar a lembrança, revisar em dias espaçados e conferir o sentido da regra." } },
    { id: "ligacao", name: "Ligação e história", ic: "bolt", perk: "ligacao", go: "bosque",
      txt: ["Sem palácio à mão? Ligue cada item ao seguinte com uma cena absurda, como elos de corrente: o 1º faz algo com o 2º, o 2º com o 3º… Puxe o primeiro elo e a corrente vem.", "A ligação precisa ser ridícula e ter AÇÃO. “A bota ao lado do martelo” some; “a bota gigante chuta o martelo, que voa e racha a lua” fica.", "Ponto fraco: se um elo cai, o resto cai junto. Por isso a ligação serve para listas curtas (até uns 10 itens) e para emendar itens dentro de um mesmo lócus. Lista longa vai para o palácio."],
      ex: { type: "chain", words: ["Bota", "Martelo", "Lua", "Pão", "Chave", "Sino"], need: 5 },
      check: { q: "Qual o ponto fraco da ligação, e quando ela é melhor que o palácio?", a: "Se um elo cai, os seguintes caem junto. Serve para listas curtas ou para juntar itens dentro de um mesmo lócus; listas longas vão para o palácio." } },
    { id: "pao", name: "PAO: Pessoa, Ação, Objeto", ic: "sapphire", go: "forja",
      txt: ["Cada número de 00 a 99 vira uma Pessoa fazendo uma Ação com um Objeto. 07 pode ser um agente secreto atirando com uma pistola; 23, um jogador enterrando uma bola.", "O truque: 6 dígitos viram UMA cena. Pessoa do 1º par + Ação do 2º + Objeto do 3º. Uma imagem por lócus guarda 6 dígitos.", "Monte a lista aos poucos (10 por dia), com pessoas que você conhece ou admira. Depois treine velocidade: quanto mais rápido a imagem aparece, mais forte o sistema. Seu recorde de 120 números mostra que você já sabe fazer isso."],
      ex: { type: "pao", pairs: ["07", "23", "14"], demo: { "07": ["Agente secreto", "atira", "pistola"], "23": ["Jogador de basquete", "enterra", "bola"], "14": ["Bombeiro", "apaga", "mangueira"] } },
      check: { q: "Como o PAO guarda 6 dígitos numa imagem só?", a: "Divido em três pares: pego a Pessoa do primeiro, a Ação do segundo e o Objeto do terceiro e junto tudo numa cena só, num lócus." } },
    { id: "major", name: "Sistema Major", ic: "key", go: "forja",
      txt: ["Número é abstrato; palavra vira imagem. O Sistema Major troca cada dígito por um som de consoante. Vogais são livres:", "0 = s, z · 1 = t, d · 2 = n · 3 = m · 4 = r · 5 = l · 6 = j, ch, x · 7 = c, k, g, q · 8 = f, v · 9 = p, b", "41 = r + t = RATO. 93 = p + m = PUMA. 121 = d + n + t = DENTE (homicídio: um dente ensanguentado). Conta o SOM, não a letra: “cebola” começa com som de s (0).", "Use para números de artigos e prazos. Escolha uma palavra fixa por número e reaproveite sempre."],
      ex: { type: "major", nums: ["41", "93", "12"] },
      check: { q: "Por que o Major ajuda a lembrar números de artigos?", a: "Porque transforma dígitos em sons de consoante e daí em palavras concretas, que viram imagens; imagem concreta gruda mais que número abstrato." } },
    { id: "letra", name: "Primeira letra (textos e leis)", ic: "scroll", go: "palacios",
      txt: ["Para texto literal (caput de artigo, juramento, conceito), escreva só a primeira letra de cada palavra e treine pelas iniciais: “T s i p a l, s d d q n”.", "As iniciais são uma pista parcial: obrigam você a recuperar cada palavra (isso fortalece), sem travar. Vá tirando as pistas até falar o texto sozinho.", "Artigo longo: 1 frase ou inciso por lócus, 5 lóci por cômodo, e o número do artigo marcado com a imagem do Major no começo. Use só no que a prova cobra literal; o resto, entenda."],
      ex: { type: "initials", text: "Todos são iguais perante a lei, sem distinção de qualquer natureza" },
      check: { q: "Por que treinar pelas iniciais funciona melhor do que reler o texto?", a: "Porque obriga a recuperar cada palavra com só uma pista; esse esforço de lembrar fortalece a memória, enquanto reler só dá sensação de familiaridade." } },
    { id: "imagens", name: "Imagens absurdas (Diretor)", ic: "eye", perk: "olho", go: "teatro",
      txt: ["Ninguém se espanta com o pôr do sol, mas todo mundo lembra de um eclipse (Ad Herennium). A memória guarda o estranho, o exagerado, o engraçado, o nojento.", "Receita do Diretor: troque a ideia por algo concreto; ponha em AÇÃO; exagere tamanho ou quantidade; use os sentidos (som, cheiro, temperatura); ponha emoção e uma cor berrante; e entre na cena.", "Não gaste 5 minutos numa imagem perfeita: a primeira ideia forte basta. Poucas imagens nítidas valem mais que muitas vagas. Depois, teste se ela volta sozinha."],
      ex: { type: "absurd", base: "um livro em cima da mesa (= Código Penal)" },
      check: { q: "Cite 3 coisas que deixam uma imagem memorável e diga por que a primeira ideia basta.", a: "Ação, exagero, sentidos como som e cheiro, emoção e cor. A primeira ideia forte basta porque o que fixa é testar depois, não polir a imagem." } },
    { id: "recuperacao", name: "Prática de recuperação", ic: "fire", go: "arena",
      txt: ["Reler dá sensação de saber. Testar mostra se você sabe e ainda fortalece. É a técnica mais forte da pesquisa: testar vence reler (g≈0,5 a 0,6; Adesope 2017, Dunlosky 2013).", "Como usar: feche o material e tente lembrar: escrever, falar, responder questão. Errar faz parte; errar e ver a resposta logo depois ensina mais que acertar o fácil.", "No jogo, runa, carta, questão e palácio revisado são recuperação. Abrir o PDF de novo não é."],
      ex: { type: "brain3" },
      check: { q: "Por que testar ajuda mais do que reler?", a: "Porque o esforço de buscar a resposta fortalece a memória e mostra o que eu ainda não sei; reler só dá familiaridade." } },
    { id: "espacada", name: "Repetição espaçada", ic: "telescope", go: "grimorio",
      txt: ["Revisar tudo no mesmo dia rende pouco. Espaçar rende muito mais. Regra prática: revisar perto de esquecer.", "Intervalos que o jogo usa nos palácios e cenas: 1 dia, 3, 7, 14. Errou? Volta para 1 dia, sem drama. Para a prova de janeiro, cada assunto deve voltar 3 ou 4 vezes até lá.", "Espaçar só funciona se a revisão for um TESTE, não uma releitura. Os selos “revisar hoje” existem para isso: são poucos minutos."],
      ex: { type: "choice", q: "Qual sequência de revisão é espaçada?", opts: ["Hoje, hoje, hoje, hoje", "1 dia, 3 dias, 7 dias, 14 dias", "14 dias, 7, 3, 1"], a: 1, why: "Os intervalos crescem conforme a memória firma." },
      check: { q: "O que acontece com o intervalo quando você erra uma revisão, e por quê?", a: "Volta para o começo, 1 dia, porque a memória ainda não está firme; acertando, o intervalo aumenta." } },
    { id: "intercalacao", name: "Intercalação", ic: "gem", go: "arena",
      txt: ["Intercalar é misturar tipos de problema na mesma sessão em vez de blocos (AAA BBB CCC). Ajuda quando os conteúdos se CONFUNDEM: você aprende a diferenciar um do outro.", "Exemplos: peculato x concussão x corrupção passiva; crime militar próprio x impróprio; crase obrigatória x proibida.", "Não é para tudo: misturar assuntos sem relação (Português com Física) não dá o mesmo ganho, e matéria totalmente nova começa em bloco. Na prática: viu dois assuntos parecidos, faça questões embaralhadas dos dois."],
      ex: { type: "choice", q: "Onde a intercalação mais ajuda?", opts: ["Peculato x concussão x corrupção passiva", "Português depois Física", "Ler o mesmo capítulo 3 vezes"], a: 0, why: "São parecidos e confundíveis: misturar ensina a diferenciar." },
      check: { q: "Quando intercalar ajuda e quando não vale a pena?", a: "Ajuda com conteúdos parecidos que se confundem, para aprender a diferenciar. Não vale para assuntos sem relação nem no primeiro contato com matéria nova." } },
    { id: "feynman", name: "Técnica Feynman", ic: "feather",
      txt: ["Se não consegue explicar simples, ainda não entendeu. Feynman: 1) escolha um conceito; 2) explique por escrito para alguém de 12 anos, sem jargão; 3) onde travar ou precisar de palavra difícil, volte ao material; 4) simplifique de novo, com um exemplo seu.", "Funciona porque explicar é gerar a resposta (recuperação + elaboração) e os buracos ficam à vista. É o que o palácio não resolve: o porquê das regras, teoria do crime, diferenças entre institutos."],
      ex: { type: "feynman", q: "Explique para um sobrinho de 12 anos: o que é legítima defesa?" },
      check: { q: "Qual sinal mostra, na técnica Feynman, que você ainda não entendeu?", a: "Quando travo ou preciso de jargão e palavra difícil para explicar; aí volto ao material e simplifico com um exemplo." } },
    { id: "sono", name: "Sono e memória", ic: "escudo", perk: "sono",
      txt: ["O sono é onde a memória do dia se fixa. Uma noite sem dormir antes de estudar prejudica a formação de memória quase tanto quanto testar ajuda (Newbury 2021); dormir só 3 a 6 horas também atrapalha.", "Para você é dobrado: sono regular é tratamento. Virar a noite não é heroísmo: é perder o estudo e arriscar a saúde.", "Por isso o jogo trava o XP depois do horário de sono. Estude cedo, revise curto à noite (5 minutos de palácio) e durma no horário. Acordou tarde? Dia curto: 3 golpes e está salvo."],
      ex: { type: "sleep" },
      check: { q: "Por que estudar de madrugada sai caro, para a memória e para você?", a: "Porque sem sono a memória do dia não se fixa e o aprendizado novo fica pior; e sono irregular faz mal à minha saúde. Dormir no horário é parte do estudo." } },
    { id: "treino", name: "Treino físico e memória", ic: "sword", perk: "folego",
      txt: ["Exercício aeróbico moderado ANTES de estudar ajuda a guardar o que vem depois (efeito médio; Roig 2013). Intensidade baixa ou moderada funcionou melhor; treino exaustivo pode atrapalhar.", "Na prática: 15 a 20 minutos de corrida leve, bicicleta ou natação, e depois o bloco de estudo. Conta duas vezes: TAF e memória.", "Treinar por meses não mostrou o mesmo efeito direto: o ganho é da sessão. O segredo é o encaixe: mexer o corpo, depois estudar."],
      ex: { type: "choice", q: "Qual o melhor encaixe?", opts: ["Treino exaustivo e depois estudar", "20 min de corrida leve e depois o bloco de estudo", "Nunca treinar no mesmo dia em que estuda"], a: 1, why: "Moderado e logo antes: o corpo prepara a memória para o que vem." },
      check: { q: "Quando e com que intensidade o exercício mais ajuda a memória?", a: "Logo antes de estudar, com intensidade leve a moderada, porque ajuda a fixar o que vem depois; treino exaustivo não ajuda." } },
    { id: "pequeno", name: "Começar pequeno (2 minutos)", ic: "torch",
      txt: ["Com TDAH, o difícil é começar. Então diminua a entrada até ficar ridícula: “só abrir o caderno”, “só 1 questão”, “só calçar o tênis”. Se a primeira ação leva menos de 2 minutos, faça agora.", "Escreva sempre verbo + objeto: “resolver 1 questão de crase”, não “estudar Português”. Tarefa vaga fica aberta por meses; tarefa concreta você cumpre.", "Começou? Continue se quiser. Parou em 2 minutos? Ainda conta: dia mínimo vence dia perdido, e estudar hoje aumenta muito a chance de estudar amanhã."],
      ex: { type: "tiny" },
      check: { q: "Por que reduzir a primeira ação funciona para você?", a: "Porque a trava é começar; uma ação pequena e concreta, verbo mais objeto, tira a fricção, e depois de começar fica fácil continuar." } }
  ];
  VR.LESSONS = LESSONS;

  /* decodificador do Sistema Major (PT-BR, aproximado: conta sons de consoante) */
  function majorDigits(word) {
    const w = String(word || "").toLowerCase().replace(/ç/g, "s").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z]/g, "");
    let out = "";
    for (let i = 0; i < w.length; i++) {
      const c = w[i], n = w[i + 1] || "", n2 = w[i + 2] || "";
      if (i > 0 && c === w[i - 1] && "rsltdnmpbfvcgz".includes(c)) continue;
      if (c === "c" && n === "h") { out += "6"; i++; continue; }
      if (c === "l" && n === "h") { out += "5"; i++; continue; }
      if (c === "n" && n === "h") { out += "2"; i++; continue; }
      if (c === "q" && n === "u") { out += "7"; i++; continue; }
      if (c === "g" && n === "u" && "ei".includes(n2)) { out += "7"; i++; continue; }
      if (c === "s" && n === "c" && "ei".includes(n2)) continue;
      switch (c) {
        case "s": case "z": out += "0"; break;
        case "c": out += "ei".includes(n) ? "0" : "7"; break;
        case "t": case "d": out += "1"; break;
        case "n": out += "2"; break;
        case "m": out += "3"; break;
        case "r": out += "4"; break;
        case "l": out += "5"; break;
        case "j": case "x": out += "6"; break;
        case "g": out += "ei".includes(n) ? "6" : "7"; break;
        case "k": case "q": out += "7"; break;
        case "f": case "v": out += "8"; break;
        case "p": case "b": out += "9"; break;
      }
    }
    return out;
  }
  VR.majorDigits = majorDigits;

  function panelAcademia(arg) {
    const sh = VR.sheet({ title: "Academia dos Mestres", eyebrow: "Mente · lições curtas", full: true, cls: "vr-pal vr-pal-ac" });
    const nav = { list: () => acList(sh, nav), lesson: id => acLesson(sh, nav, id) };
    sh.nav = nav;
    if (arg && arg.id && LESSONS.some(l => l.id === arg.id)) nav.lesson(arg.id); else nav.list();
    return sh;
  }
  function acList(sh, nav) {
    const D = AC().done, n = LESSONS.filter(l => D[l.id]).length, next = LESSONS.find(l => !D[l.id]);
    sh.set(`<div class="vr-npc vr-pal-mestre"><div class="vr-npc-p" data-p></div><div class="vr-npc-t"><p class="vr-say">${next ? `Uma lição por vez. Ler, fazer, explicar. Hoje: <b>${esc(next.name)}</b>.` : "Você passou por todas. Agora é usar: palácio hoje, revisão amanhã."}</p>
      <div class="vr-bar thin xp"><i style="width:${ratioPct(n, LESSONS.length)}%"></i></div><p class="vr-mono" style="margin-top:6px">${n}/${LESSONS.length} lições · ${VR.PERKS.filter(p => VR.hasPerk(p.id)).length}/${VR.PERKS.length} vantagens</p>
      ${next ? `<button class="vr-btn sm" data-next style="margin-top:8px">Começar: ${esc(trunc(next.name, 22))}</button>` : ""}</div></div>
      <div class="vr-pal-lessons">${LESSONS.map((l, i) => { const P = l.perk && VR.PERKS.find(p => p.id === l.perk); return `<button class="vr-pal-les ${D[l.id] ? "done" : ""} ${next === l ? "next" : ""}" data-l="${l.id}"><span class="n">${String(i + 1).padStart(2, "0")}</span><img src="${icon(l.ic)}" alt=""><span class="t"><b>${esc(l.name)}</b><small>${P ? "vantagem: " + esc(P.name) : "+25 XP"}</small></span><span class="vr-pill ${D[l.id] ? "ok" : next === l ? "gold" : "mid"}">${D[l.id] ? "feita" : next === l ? "próxima" : "nova"}</span></button>`; }).join("")}</div>
      <h3 class="vr-h3">Vantagens</h3>
      <div class="vr-pal-perks">${VR.PERKS.map(p => `<div class="vr-pal-perk ${VR.hasPerk(p.id) ? "on" : ""}"><img src="${icon(p.icon)}" alt=""><span><b>${esc(p.name)}</b><small>${esc(p.effect)}</small></span></div>`).join("")}</div>`);
    sh.body.querySelector("[data-p]").appendChild(VR.portrait("mentor", 112));
    sh.body.querySelectorAll("[data-l]").forEach(b => b.onclick = () => nav.lesson(b.dataset.l));
    const nx = sh.body.querySelector("[data-next]"); if (nx) nx.onclick = () => nav.lesson(next.id);
  }
  function acLesson(sh, nav, id) {
    const L = LESSONS.find(l => l.id === id), D = AC().done, P = L.perk && VR.PERKS.find(p => p.id === L.perk);
    let stepN = 0;
    const head = () => `<div class="vr-row between"><button class="vr-btn ghost sm" data-back>‹ Lições</button><span class="vr-pal-steps">${["Ler", "Fazer", "Explicar"].map((s, i) => `<i class="${i < stepN ? "ok" : i === stepN ? "on" : ""}">${s}</i>`).join("")}</span></div><h3 class="vr-h3 vr-pal-lt"><img src="${icon(L.ic)}" alt="">${esc(L.name)}</h3>`;
    const bindBack = () => { sh.body.querySelector("[data-back]").onclick = () => nav.list(); };
    const goBtn = () => L.go && VR.PANELS[L.go] ? VR.PANELS[L.go] : null;
    const read = () => {
      stepN = 0;
      sh.set(`${head()}<div class="vr-pal-text">${L.txt.map(t => `<p class="vr-p">${esc(t)}</p>`).join("")}</div>
        ${P ? `<div class="vr-pal-perk ${VR.hasPerk(P.id) ? "on" : ""}"><img src="${icon(P.icon)}" alt=""><span><b>${esc(P.name)}</b><small>${esc(P.effect)}</small></span></div>` : ""}
        ${D[L.id] ? `<p class="vr-hint ok">Lição feita. Refazer é treino (sem XP).</p>` : ""}
        <div class="vr-row end"><button class="vr-btn" data-go>Fazer o exercício</button></div>`);
      bindBack(); sh.body.querySelector("[data-go]").onclick = exercise;
    };
    const exercise = () => {
      stepN = 1; const G = goBtn();
      sh.set(`${head()}<div data-ex></div>${G ? `<p class="vr-hint vr-pal-also">Treino de verdade depois: <button class="vr-btn ghost sm" data-panel>${esc(G.title || L.go)}</button></p>` : ""}`);
      bindBack();
      const pb = sh.body.querySelector("[data-panel]"); if (pb) pb.onclick = () => VR.openPanel(L.go);
      runExercise(sh.body.querySelector("[data-ex]"), L.ex, check);
    };
    const check = () => {
      stepN = 2;
      sh.set(`${head()}<p class="vr-q">${esc(L.check.q)}</p><textarea class="vr-in" data-a rows="4" placeholder="Com suas palavras, sem copiar o texto"></textarea><p class="vr-mono" data-n>0 caracteres (mínimo 25)</p>
        <div class="vr-row end"><button class="vr-btn" data-ok disabled>Conferir</button></div><div data-r></div>`);
      bindBack();
      const ta = sh.body.querySelector("[data-a]"), ok = sh.body.querySelector("[data-ok]");
      ta.oninput = () => { const n = ta.value.trim().length; sh.body.querySelector("[data-n]").textContent = n + " caracteres" + (n < 25 ? " (mínimo 25)" : ""); ok.disabled = n < 25; };
      ok.onclick = () => {
        const sim = U.similar(ta.value, L.check.a); ta.readOnly = true; ok.parentElement.remove();
        sh.body.querySelector("[data-r]").innerHTML = `<div class="vr-a-lbl" style="margin-top:12px">Resposta do Mestre</div><div class="vr-a">${esc(L.check.a)}</div>
          <p class="vr-hint ${sim >= 0.35 ? "ok" : sim >= 0.15 ? "mid" : "bad"}">${sim >= 0.35 ? "Você pegou o essencial." : sim >= 0.15 ? "Pegou parte. Confira o que faltou." : "Bem diferente da resposta. Releia com calma."}</p>
          <div class="vr-row between"><button class="vr-btn ghost" data-re>Reler a lição</button><button class="vr-btn" data-fin>Cobri o essencial</button></div>`;
        sh.body.querySelector("[data-re]").onclick = read;
        sh.body.querySelector("[data-fin]").onclick = () => finish(ta.value);
      };
    };
    const finish = txt => {
      const first = !D[L.id]; let res = null, perk = null;
      if (first) {
        D[L.id] = now(); VR.save();
        res = VR.reward({ area: "mente", kind: "academia", txt: `Lição: ${L.name}`, xp: 25, gold: 6, units: { words: words(txt) } });
        if (L.perk) perk = grantPerk(L.perk);
        VR.emit("academy:lesson", { id: L.id, perk: perk && perk.id });
      }
      stepN = 3; const G = goBtn();
      sh.set(`${head()}<div class="vr-result ok"><div class="vr-res-ic">✦</div><h3>${first ? "Lição concluída" : "Treino feito"}</h3>
        <p>${res && res.xp ? `+${res.xp} XP. ` : ""}${perk ? `Vantagem liberada: <b>${esc(perk.name)}</b> (${esc(perk.effect)}).` : first ? "" : "Sem XP: a lição já tinha sido feita."}</p>
        ${G ? `<p>Agora use de verdade, 5 minutos.</p>` : ""}
        <div class="vr-row center wrap"><button class="vr-btn ghost" data-list>Lições</button>${G ? `<button class="vr-btn" data-use>Abrir ${esc(G.title || L.go)}</button>` : `<button class="vr-btn" data-close>Fechar</button>`}</div></div>`);
      bindBack();
      sh.body.querySelector("[data-list]").onclick = () => nav.list();
      const u = sh.body.querySelector("[data-use]"); if (u) u.onclick = () => VR.openPanel(L.go);
      if (perk) { VR.sfx("nivel"); try { if (window.confetti && !VR.S.settings.reduce) confetti({ particleCount: 50, spread: 60, origin: { y: 0.4 }, colors: ["#58DCCB", "#F3C969"] }); } catch (e) {} }
    };
    read();
  }

  /* mini-exercícios (cada um exige prova: texto digitado ou acertos) */
  function runExercise(box, ex, done) {
    const pass = msg => { box.insertAdjacentHTML("beforeend", `<p class="vr-hint ok">${esc(msg || "Feito.")}</p><div class="vr-row end"><button class="vr-btn" data-next>Explicar com suas palavras</button></div>`); box.querySelector("[data-next]").onclick = done; VR.sfx("ok"); };
    const retry = (msg, again) => { box.insertAdjacentHTML("beforeend", `<p class="vr-hint bad">${esc(msg)}</p><div class="vr-row end"><button class="vr-btn ghost" data-again>Tentar de novo</button></div>`); box.querySelector("[data-again]").onclick = again; };
    const T = ex.type;
    if (T === "pairs") {
      const enc = () => {
        box.innerHTML = `<p class="vr-p">${esc(ex.intro)}</p><div class="vr-pal-pairs">${ex.loci.map((l, i) => `<div><span class="n">${i + 1}</span><b>${esc(l)}</b><span>${esc(ex.items[i])}</span></div>`).join("")}</div><div class="vr-row end"><button class="vr-btn" data-t>Esconder e testar</button></div>`;
        box.querySelector("[data-t]").onclick = test;
      };
      const test = () => {
        box.innerHTML = `<p class="vr-p">Ande pelo caminho e diga o que está em cada lugar.</p><div class="vr-pal-quiz">${ex.loci.map((l, i) => `<label class="vr-pal-q"><span class="n">${i + 1}</span><span class="l">${esc(l)}</span><input class="vr-in" data-q="${i}" autocomplete="off"></label>`).join("")}</div><div class="vr-row end"><button class="vr-btn" data-c>Corrigir</button></div>`;
        box.querySelector("[data-c]").onclick = () => {
          let ok = 0; ex.items.forEach((it, i) => { const inp = box.querySelector(`[data-q="${i}"]`), h = U.similar(inp.value, it) >= 0.5; if (h) ok++; inp.classList.add(h ? "ok" : "bad"); inp.readOnly = true; });
          box.querySelector("[data-c]").parentElement.remove();
          if (ok >= ex.need) pass(`${ok}/${ex.items.length}. O caminho segurou a lista.`); else retry(`${ok}/${ex.items.length}. Faça cada imagem agir no lugar e tente de novo.`, enc);
        };
      };
      enc();
    } else if (T === "chain") {
      const s1 = () => {
        box.innerHTML = `<p class="vr-p">Ligue as palavras numa história absurda, uma puxando a outra:</p><div class="vr-row wrap">${ex.words.map((w, i) => `<span class="vr-chip">${i + 1}. ${esc(w)}</span>`).join("")}</div><label class="vr-f"><span>Sua história</span><textarea data-s rows="3" placeholder="A bota gigante chuta o martelo, que voa até a lua…"></textarea></label><div class="vr-row end"><button class="vr-btn" data-t>Esconder e testar</button></div>`;
        box.querySelector("[data-t]").onclick = () => { if (box.querySelector("[data-s]").value.trim().length < 30) return VR.toast("Escreva a história (pelo menos uma frase).", "warn"); s2(); };
      };
      const s2 = () => {
        box.innerHTML = `<p class="vr-p">Puxe a corrente: as ${ex.words.length} palavras em ordem, uma por linha.</p><textarea class="vr-in" data-w rows="${ex.words.length}"></textarea><div class="vr-row end"><button class="vr-btn" data-c>Corrigir</button></div>`;
        box.querySelector("[data-c]").onclick = () => {
          const L = box.querySelector("[data-w]").value.split(/\r?\n|,/).map(s => U.norm(s)).filter(Boolean);
          let ok = 0; ex.words.forEach((w, i) => { if (L[i] === U.norm(w)) ok++; });
          box.querySelector("[data-c]").parentElement.remove();
          if (ok >= ex.need) pass(`${ok}/${ex.words.length} na ordem.`); else retry(`${ok}/${ex.words.length} na ordem. Deixe cada elo mais absurdo.`, s1);
        };
      };
      s1();
    } else if (T === "pao") {
      const rows = ex.pairs.map(k => { const P = paoOf(k), d = ex.demo[k]; return { k, p: (P && P.p) || d[0], a: (P && P.a) || d[1], o: (P && P.o) || d[2], mine: !!P }; });
      box.innerHTML = `<p class="vr-p">Número: <b class="vr-gold vr-pal-num">${ex.pairs.join("")}</b>. ${rows.some(r => r.mine) ? "Usando o seu PAO." : "Exemplo de PAO (monte o seu na Forja):"}</p>
        <div class="vr-pal-pairs">${rows.map(r => `<div><span class="n">${r.k}</span><b>${esc(r.p)}</b><span>${esc(r.a)} · ${esc(r.o)}</span></div>`).join("")}</div>
        <label class="vr-f"><span>Uma cena: Pessoa do ${rows[0].k} + Ação do ${rows[1].k} + Objeto do ${rows[2].k}</span><textarea data-s rows="3" placeholder="${esc(rows[0].p)} ${esc(rows[1].a)} ${esc(rows[2].o)}…"></textarea></label>
        <div class="vr-row end"><button class="vr-btn" data-c>Pronto</button></div>`;
      box.querySelector("[data-c]").onclick = () => { const v = box.querySelector("[data-s]").value.trim(); if (v.length < 20) return VR.toast("Descreva a cena numa frase.", "warn"); box.querySelector("[data-c]").parentElement.remove(); pass("6 dígitos numa imagem só."); };
    } else if (T === "major") {
      box.innerHTML = `<p class="vr-p">Crie uma palavra para cada número (só as consoantes contam):</p><p class="vr-mono">0 s,z · 1 t,d · 2 n · 3 m · 4 r · 5 l · 6 j,ch,x · 7 c,k,g,q · 8 f,v · 9 p,b</p>
        <div class="vr-pal-quiz">${ex.nums.map((n, i) => `<label class="vr-pal-q"><span class="n vr-pal-num">${n}</span><input class="vr-in" data-q="${i}" autocomplete="off" placeholder="palavra"><small data-h="${i}"></small></label>`).join("")}</div><div class="vr-row end"><button class="vr-btn" data-c>Conferir</button></div>`;
      box.querySelectorAll("[data-q]").forEach(x => x.oninput = () => { const d = majorDigits(x.value); box.querySelector(`[data-h="${x.dataset.q}"]`).textContent = x.value.trim() ? "= " + (d || "—") : ""; });
      box.querySelector("[data-c]").onclick = () => {
        let ok = 0; ex.nums.forEach((n, i) => { const x = box.querySelector(`[data-q="${i}"]`), h = majorDigits(x.value) === n; if (h) ok++; x.classList.toggle("ok", h); x.classList.toggle("bad", !h); });
        if (ok === ex.nums.length) { box.querySelector("[data-c]").parentElement.remove(); pass("Os três números viraram imagens."); }
        else VR.toast(`${ok}/${ex.nums.length}. Ex.: 41 RATO, 93 PUMA, 12 TINA.`, "warn");
      };
    } else if (T === "initials") {
      const ini = ex.text.split(/\s+/).map(w => { const m = /^([A-Za-zÀ-ÿ])/.exec(w); return (m ? m[1] : "") + (/[,.;:]$/.test(w) ? w.slice(-1) : ""); }).join(" ");
      const s1 = () => {
        box.innerHTML = `<p class="vr-p">Leia em voz alta 2 vezes:</p><p class="vr-say">${esc(ex.text)}</p><div class="vr-row end"><button class="vr-btn" data-t>Esconder</button></div>`;
        box.querySelector("[data-t]").onclick = s2;
      };
      const s2 = () => {
        box.innerHTML = `<p class="vr-p">Só as iniciais. Escreva o texto inteiro:</p><p class="vr-pal-ini">${esc(ini)}</p><textarea class="vr-in" data-w rows="3"></textarea><div class="vr-row end"><button class="vr-btn" data-c>Conferir</button></div>`;
        box.querySelector("[data-c]").onclick = () => {
          const sim = U.similar(box.querySelector("[data-w]").value, ex.text); box.querySelector("[data-c]").parentElement.remove();
          if (sim >= 0.75) pass(`${Math.round(sim * 100)}% das palavras. As iniciais puxaram o resto.`); else retry(`${Math.round(sim * 100)}% das palavras. Leia de novo e tente.`, s1);
        };
      };
      s1();
    } else if (T === "absurd") {
      box.innerHTML = `<p class="vr-p">Transforme <b>${esc(ex.base)}</b> numa cena que gruda.</p>
        <div class="vr-pal-senses sm">${SENSES.map(([k, n]) => `<label class="vr-check"><input type="checkbox" data-c="${k}"> ${n}</label>`).join("")}</div>
        <label class="vr-f"><span>Sua cena</span><textarea data-s rows="3" placeholder="O Código Penal gigante cai da mesa com um estrondo, sangrando tinta vermelha…"></textarea></label>
        <div class="vr-row between">${VR.PANELS.teatro ? `<button class="vr-btn ghost" data-th>Montar no Teatro</button>` : "<span></span>"}<button class="vr-btn" data-ok>Pronto</button></div>`;
      const th = box.querySelector("[data-th]"); if (th) th.onclick = () => VR.openPanel("teatro", { what: ex.base });
      box.querySelector("[data-ok]").onclick = () => {
        const n = box.querySelectorAll("[data-c]:checked").length, v = box.querySelector("[data-s]").value.trim();
        if (n < 3 || v.length < 30) return VR.toast("Use pelo menos 3 sentidos e descreva a cena numa frase.", "warn");
        box.querySelector("[data-ok]").parentElement.remove(); pass(`${n} sentidos. Agora ela tem chance de voltar sozinha.`);
      };
    } else if (T === "brain3") {
      box.innerHTML = `<p class="vr-p">Sem olhar nada: escreva 3 coisas que você estudou, leu ou aprendeu ontem. Uma por linha.</p><textarea class="vr-in" data-s rows="3"></textarea><div class="vr-row end"><button class="vr-btn" data-ok>Pronto</button></div>`;
      box.querySelector("[data-ok]").onclick = () => {
        const L = box.querySelector("[data-s]").value.split(/\r?\n/).filter(s => s.trim().length >= 3);
        if (L.length < 3) return VR.toast("Três linhas. Vale até “não lembro direito, mas era sobre…”.", "warn");
        box.querySelector("[data-ok]").parentElement.remove(); pass("Isso foi recuperação. O que faltou é o que revisar hoje.");
      };
    } else if (T === "choice") {
      box.innerHTML = `<p class="vr-q">${esc(ex.q)}</p><div class="vr-list" style="margin-top:10px">${ex.opts.map((o, i) => `<button class="vr-li" data-o="${i}">${esc(o)}</button>`).join("")}</div>`;
      box.querySelectorAll("[data-o]").forEach(b => b.onclick = () => {
        if (+b.dataset.o === ex.a) { b.classList.add("vr-pal-right"); box.querySelectorAll("[data-o]").forEach(x => x.disabled = true); pass(ex.why); }
        else { b.classList.add("vr-pal-wrong"); b.disabled = true; VR.sfx("erro"); }
      });
    } else if (T === "feynman") {
      box.innerHTML = `<p class="vr-q">${esc(ex.q)}</p><textarea class="vr-in" data-s rows="5" placeholder="Sem jargão. Com um exemplo." style="margin-top:10px"></textarea><p class="vr-mono" data-n></p><div class="vr-row end"><button class="vr-btn" data-ok>Pronto</button></div>`;
      const ta = box.querySelector("[data-s]"); ta.oninput = () => { box.querySelector("[data-n]").textContent = ta.value.trim().length + " caracteres"; };
      box.querySelector("[data-ok]").onclick = () => { if (ta.value.trim().length < 60) return VR.toast("Mais um pouco: pelo menos 60 caracteres, com um exemplo.", "warn"); box.querySelector("[data-ok]").parentElement.remove(); pass("Onde travou é o que estudar."); };
    } else if (T === "sleep") {
      const h = VR.S.settings.sleepHour || 23;
      box.innerHTML = `<p class="vr-p">O jogo para de dar XP às <b>${h}:30</b>. Combine com você mesmo:</p>
        <label class="vr-f"><span>Hoje eu deito às</span><select data-h>${[21, 21.5, 22, 22.5, 23, 23.5].map(x => `<option value="${x}" ${x === h - 0.5 ? "selected" : ""}>${Math.floor(x)}:${x % 1 ? "30" : "00"}</option>`).join("")}</select></label>
        <label class="vr-check"><input type="checkbox" data-c1> Celular longe da cama</label><label class="vr-check"><input type="checkbox" data-c2> À noite só revisão curta (5 min), nada novo</label>
        <div class="vr-row end"><button class="vr-btn" data-ok>Combinado</button></div>`;
      box.querySelector("[data-ok]").onclick = () => {
        if (!box.querySelector("[data-c1]").checked || !box.querySelector("[data-c2]").checked) return VR.toast("Marque os dois combinados.", "warn");
        box.querySelector("[data-ok]").parentElement.remove(); pass("Sono no horário também é golpe.");
      };
    } else if (T === "tiny") {
      box.innerHTML = `<p class="vr-p">Qual é a sua ação de 2 minutos para AGORA? Verbo + objeto.</p><input class="vr-in" data-s placeholder="abrir o caderno de Penal Militar"><div class="vr-row between"><span class="vr-mono" data-tm></span><span class="vr-row" style="margin:0"><button class="vr-btn ghost" data-go>2 min</button><button class="vr-btn" data-ok>Pronto</button></span></div>`;
      let tm = 0;
      box.querySelector("[data-go]").onclick = () => { if (tm) return; let s = 120; const el = box.querySelector("[data-tm]"); tm = setInterval(() => { if (!el.isConnected) return clearInterval(tm); s--; el.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; if (s <= 0) { clearInterval(tm); el.textContent = "2 minutos! Continua?"; VR.sfx("ok"); } }, 1000); };
      box.querySelector("[data-ok]").onclick = () => { const v = box.querySelector("[data-s]").value.trim(); if (words(v) < 2) return VR.toast("Verbo + objeto: duas palavras ou mais.", "warn"); box.querySelector("[data-ok]").closest(".vr-row.between").remove(); pass(`“${v}”. É só isso. O resto vem depois.`); };
    }
  }

  /* ======================================================================
     REGISTROS (topo: antes do boot)
     ====================================================================== */
  VR.registerPanel("palacios", { title: "Palácios", desc: "Lóci no mapa, listas e revisão na névoa", icon: "map", group: "mente", open: a => panelPalacios(a) });
  VR.registerPanel("teatro", { title: "Teatro do Diretor", desc: "Cenas absurdas para lembrar", icon: "eye", group: "mente", open: a => panelTeatro(a) });
  VR.registerPanel("academia", { title: "Academia", desc: "Lições curtas que liberam vantagens", icon: "staff", group: "mente", open: a => panelAcademia(a) });
  VR.registerStation({ id: "palacios", name: "Santuário dos Palácios", tile: "statue_angel", desc: "Seus palácios e lóci.", panel: "palacios", atrio: true, kingdoms: [6] });
  VR.registerStation({ id: "teatro", name: "Teatro do Diretor", tile: "statue_twins", desc: "Monte cenas absurdas.", panel: "teatro", atrio: true, roam: true });
  VR.registerStation({ id: "academia", name: "Academia dos Mestres", tile: "statue_hero", desc: "Lições curtas de memória.", panel: "academia", atrio: true, roam: true });

  /* retoma a faixa da revisão andando depois de recarregar */
  VR.on("boot", () => { try { if (VR.S.palace && VR.S.palace.walk) walkBanner(); } catch (e) {} });

  /* ======================================================================
     API pública
     ====================================================================== */
  VR.Palace = {
    list: () => { if (!VR.S) return []; importDojo(); return pals(); },
    get: id => VR.S ? byId(id) : null,
    due: () => VR.S ? pals().filter(isDue) : [],
    add: o => addPalace(o || {}),
    store: (id, items, replace) => { const p = byId(id); return p ? storeItems(p, items || [], !!replace) : null; },
    buildHere: name => buildHere(name),
    /* review(id) abre a revisão no painel; review(id, "walk") começa a revisão andando no mapa */
    review: (id, mode) => { const p = byId(id); if (!p) return null; if (mode === "walk") return startWalk(id); return VR.openPanel("palacios", { id, review: true, mode: mode || "" }); },
    walk: id => startWalk(id),
    walking: () => (VR.S && st().walk) || null,
    stopWalk: () => finishWalk(true),
    importDojo: () => importDojo(),
    parse: parseLoci
  };
  VR.Theater = {
    create: o => createScene(o || {}),
    due: () => VR.S ? sceneDue() : [],
    list: () => VR.S ? st().scenes : [],
    draw: (cv, sc, o) => drawScene(cv, sc, o || {}),
    test: ids => VR.openPanel("teatro", { test: ids && ids.length ? ids : sceneDue().map(s => s.id) })
  };
})(window.VR);
