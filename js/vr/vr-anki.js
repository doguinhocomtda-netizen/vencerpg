/* VENCERPG — baralhos do Anki no jogo
   · importar .apkg (libs carregadas só aqui: fflate, fzstd, sql.js)
   · aba "Baralhos" na Biblioteca (reino, apagar, chefe)
   · personagens-carta no caminho e Chefe do baralho
   API: VR.Anki.{loadLibs, importFile, importBytes, renderDecks, npcCards, answerNpc, bossFight, decks} */
(function (VR) {
  const U = VR.U, esc = U.esc, Store = VR.AnkiStore, Core = VR.AnkiCore;
  const st = () => VR.ns("anki", () => ({ decks: [], fight: null }));
  const deckOf = name => st().decks.find(d => d.name === name);
  const reinoName = i => i < 0 ? "Todos os reinos" : (VR.REINOS[i] ? VR.REINOS[i].name : "Reino " + (i + 1));

  /* ---------- libs sob demanda ---------- */
  let libs = null;
  function script(src) {
    return new Promise((res, rej) => { const s = document.createElement("script"); s.src = U.url(src); s.onload = res; s.onerror = () => rej(new Error("lib " + src)); document.head.appendChild(s); });
  }
  function loadLibs() {
    if (libs) return libs;
    libs = (async () => {
      if (!window.fflate) await script("vendor/fflate.min.js");
      if (!window.fzstd) await script("vendor/fzstd.min.js");
      if (!window.initSqlJs) await script("vendor/sql-wasm.js");
      const wasm = await fetch(U.url("vendor/sql-wasm.wasm")).then(r => { if (!r.ok) throw new Error("wasm " + r.status); return r.arrayBuffer(); });
      const SQL = await window.initSqlJs({ wasmBinary: wasm });
      return { unzipSync: window.fflate.unzipSync, zstd: window.fzstd.decompress, SQL };
    })();
    libs.catch(() => { libs = null; });
    return libs;
  }

  /* ---------- importar ---------- */
  function fail(name, why) {
    const sh = VR.sheet({ title: "Não consegui ler o baralho", eyebrow: "Anki", cls: "vr-imp small" });
    sh.set(`<p class="vr-p">${why}</p><p class="vr-hint">Arquivo: <b>${esc(name || "?")}</b></p>
      <p class="vr-hint">Se continuar, tire um print desta tela e mande para o Claude.</p>
      <div class="vr-row end"><button class="vr-btn" data-close>Fechar</button></div>`);
  }
  function importFile(file) {
    return new Promise(res => {
      const fr = new FileReader();
      fr.onload = () => res(importBytes(new Uint8Array(fr.result || new ArrayBuffer(0)), file.name));
      fr.onerror = () => { fail(file.name, "O Android não deixou ler o arquivo. Salve o .apkg em Downloads (no aparelho) e escolha de lá."); res(null); };
      fr.readAsArrayBuffer(file);
    });
  }
  async function importBytes(bytes, name) {
    if (!bytes.length) { fail(name, "O arquivo chegou vazio. Isso acontece quando ele está só na nuvem. Salve o .apkg em <b>Downloads</b>, no aparelho."); return null; }
    const sh = VR.sheet({ title: "Importar baralho do Anki", eyebrow: name || "Anki", cls: "vr-imp vr-anki-imp", sticky: true });
    const step = (txt, pct) => sh.set(`<p class="vr-p">${txt}</p><div class="vr-bar mid"><i style="width:${pct}%"></i><span>${pct}%</span></div>`);
    let parsed;
    try {
      step("Preparando o leitor de baralhos…", 5);
      const deps = await loadLibs();
      step("Abrindo o baralho…", 20);
      await new Promise(r => setTimeout(r, 30));
      parsed = Core.parseApkg(bytes, deps);
    } catch (e) {
      sh.close(true);
      fail(name, e.message === "apkg-sem-colecao" ? "Esse arquivo não tem baralho que o jogo consiga ler. No Anki, exporte de novo como <b>Pacote de baralho (.apkg)</b>." : "Erro ao abrir: " + esc(e.message || String(e)));
      return null;
    }
    if (!parsed.cards.length) { sh.close(true); fail(name, "O baralho não tem cartas."); return null; }
    return new Promise(resolve => {
      const imgs = parsed.media.size;
      const opts = VR.REINOS.map((r, i) => `<option value="${i}">${esc(r.name)}</option>`).join("");
      sh.set(`<p class="vr-p">${parsed.cards.length} cartas em ${parsed.decks.length} baralho(s)${imgs ? ` · ${imgs} imagem(ns)` : ""}. Escolha o que trazer e onde os personagens aparecem.</p>
        <div class="vr-anki-pick">${parsed.decks.map((d, i) => `<div class="vr-anki-prow"><label class="vr-check"><input type="checkbox" data-d="${i}" checked> <b>${esc(d.name)}</b> <small>${d.count} cartas</small></label>
          <select data-r="${i}"><option value="-1">Todos os reinos</option>${opts}</select></div>`).join("")}</div>
        <p class="vr-hint">A revisão começa do zero aqui no jogo. Nada volta para o Anki.</p>
        <div class="vr-row end"><button class="vr-btn ghost" data-cancel>Cancelar</button><button class="vr-btn" data-ok>Importar</button></div>`);
      parsed.decks.forEach((d, i) => { const old = deckOf(d.name); if (old) sh.body.querySelector(`[data-r="${i}"]`).value = String(old.map); });
      sh.body.querySelector("[data-cancel]").onclick = () => { sh.close(true); resolve(null); };
      sh.body.querySelector("[data-ok]").onclick = async () => {
        const chosen = parsed.decks.map((d, i) => ({ d, i })).filter(x => sh.body.querySelector(`[data-d="${x.i}"]`).checked);
        if (!chosen.length) return VR.toast("Marque pelo menos um baralho.", "warn");
        const maps = {}; chosen.forEach(x => { maps[x.d.name] = +sh.body.querySelector(`[data-r="${x.i}"]`).value; });
        step("Guardando as cartas…", 30);
        try {
          const out = await Store.upsertDeck(parsed, { only: chosen.map(x => x.d.name), onProgress: (n, t) => step(`Guardando as cartas… ${n}/${t}`, 30 + Math.round(65 * n / t)) });
          const S = st(), now = Date.now();
          chosen.forEach(({ d }) => {
            const old = deckOf(d.name);
            if (old) Object.assign(old, { count: d.count, map: maps[d.name], at: now });
            else S.decks.push({ name: d.name, count: d.count, map: maps[d.name], at: now });
          });
          VR.save(); VR.emit("anki:changed");
          sh.set(`<div class="vr-result ok"><div class="vr-res-ic">✦</div><h3>Baralho pronto</h3>
            <p>${out.added} cartas novas · ${out.updated} atualizadas (agenda mantida).</p>
            <p class="vr-hint">Os personagens-carta aparecem no caminho. O chefe fica na Biblioteca → Baralhos.</p>
            <div class="vr-row end"><button class="vr-btn ghost" data-close>Fechar</button><button class="vr-btn" data-go>Ver baralhos</button></div></div>`);
          sh.body.querySelector("[data-go]").onclick = () => { sh.close(true); VR.openPanel("biblioteca", "baralhos"); };
          resolve(out);
        } catch (e) {
          sh.close(true); fail(name, "Erro ao guardar: " + esc(e.message || String(e)) + ". O aparelho pode estar sem espaço.");
          resolve(null);
        }
      };
    });
  }

  /* ---------- aba Baralhos (Biblioteca) ---------- */
  async function renderDecks(pane, refresh) {
    const S = st();
    pane.innerHTML = `<p class="vr-hint">Baralhos do Anki (.apkg). Importe pela Cidade → Importar. Cada baralho vira personagens no caminho e um chefe.</p><div data-list><p class="vr-empty">Carregando…</p></div>
      <div class="vr-row"><button class="vr-btn sm" data-imp>Importar baralho (.apkg)</button></div>`;
    pane.querySelector("[data-imp]").onclick = () => pickApkg();
    let sum = [];
    try { sum = await Store.decksSummary(Date.now()); } catch (e) {}
    const list = pane.querySelector("[data-list]"); if (!list) return;
    if (!S.decks.length) { list.innerHTML = `<p class="vr-empty">Nenhum baralho ainda.</p>`; return; }
    const info = Object.fromEntries(sum.map(d => [d.name, d]));
    const fight = S.fight;
    list.innerHTML = S.decks.map((d, i) => {
      const s = info[d.name] || { count: 0, due: 0 };
      const paused = fight && fight.deck === d.name;
      return `<div class="vr-lib-item vr-anki-deck"><div><b>${esc(d.name)}</b><small>${s.count} cartas · <span class="${s.due ? "vr-gold" : ""}">${s.due} para hoje</span> · ${esc(reinoName(d.map))}</small></div>
        <div class="vr-row wrap"><button class="vr-btn sm" data-boss="${i}">${paused ? "Continuar o chefe" : "Enfrentar o chefe"}</button>
        <button class="vr-btn sm ghost" data-map="${i}">Trocar reino</button><button class="vr-btn sm ghost" data-del="${i}">Apagar</button></div></div>`;
    }).join("");
    list.querySelectorAll("[data-boss]").forEach(b => b.onclick = () => bossFight(S.decks[+b.dataset.boss].name, { resume: true }));
    list.querySelectorAll("[data-map]").forEach(b => b.onclick = () => {
      const d = S.decks[+b.dataset.map];
      const sh = VR.sheet({ title: "Onde aparece", eyebrow: d.name, cls: "small" });
      sh.set(`<label class="vr-f"><span>Reino</span><select data-r><option value="-1">Todos os reinos</option>${VR.REINOS.map((r, i) => `<option value="${i}" ${d.map === i ? "selected" : ""}>${esc(r.name)}</option>`).join("")}</select></label>
        <div class="vr-row end"><button class="vr-btn" data-ok>Salvar</button></div>`);
      sh.body.querySelector("[data-ok]").onclick = () => { d.map = +sh.body.querySelector("[data-r]").value; VR.save(); VR.emit("anki:changed"); sh.close(true); refresh && refresh(); };
    });
    list.querySelectorAll("[data-del]").forEach(b => b.onclick = async () => {
      const d = S.decks[+b.dataset.del];
      if (!(await VR.confirm("Apagar baralho?", `“${esc(d.name)}” sai do jogo com o progresso dele. O Anki não muda.`, "Apagar"))) return;
      await Store.deleteDeck(d.name);
      S.decks = S.decks.filter(x => x !== d); if (S.fight && S.fight.deck === d.name) S.fight = null;
      VR.save(); VR.emit("anki:changed"); VR.toast("Baralho apagado.", "ok"); refresh && refresh();
    });
  }
  function pickApkg() {
    const inp = document.createElement("input");
    inp.type = "file"; inp.accept = ".apkg,application/octet-stream,application/zip,*/*"; inp.style.display = "none";
    document.body.appendChild(inp);
    inp.onchange = () => { const f = inp.files && inp.files[0]; inp.remove(); if (f) importFile(f); };
    inp.click();
  }

  /* ---------- personagens-carta no caminho ---------- */
  const LOOKS = ["constante", "executor", "estrategista", "mentor", "cronista"];
  const LINES = ["Ei, viajante. Lembra desta?", "Antes de passar, me responde uma.", "Eu guardo uma carta sua. Tenta.", "Sem olhar, hein.", "Essa caiu na prova de alguém.", "Uma rápida e eu saio do caminho."];
  const npcCache = {}; // idx -> [{ id, card, x, y, look }]
  async function npcCards(idx, n = 3) {
    const decks = st().decks.filter(d => d.map === idx || d.map === -1).map(d => d.name);
    if (!decks.length) return [];
    const now = Date.now(), pool = [];
    for (const d of decks) pool.push(...await Store.due(d, now, n));
    pool.sort((a, b) => a.due - b.due);
    if (pool.length < n) for (const d of decks) { if (pool.length >= n) break; pool.push(...(await Store.fresh(d, n)).filter(c => !pool.some(p => p.ankiId === c.ankiId))); }
    return pool.slice(0, n);
  }
  async function loadNpcs(idx) {
    if (idx == null || idx < 0) return;
    let cards = [];
    try { cards = await npcCards(idx, 3); } catch (e) { cards = []; }
    const cur = VR.S.cur || {};
    npcCache[idx] = cards.map(card => {
      const p = VR.randomFloor(idx, cur.map === idx ? [cur.x, cur.y] : null, 8);
      return { id: "anki-" + card.ankiId, card, x: p[0], y: p[1], look: LOOKS[U.hash(card.deck) % LOOKS.length] };
    });
    if (VR.World && VR.World.idx === idx && VR.World.rebuild) VR.World.rebuild();
  }
  VR.addEnts(idx => (npcCache[idx] || []).map(n => ({ t: "ankinpc", id: n.id, x: n.x, y: n.y, n })));
  VR.onDraw("ankinpc", (ctx, e, dx, dy, T, t, W) => {
    const cx = dx + T / 2;
    ctx.fillStyle = "rgba(0,0,0,.35)"; ctx.beginPath(); ctx.ellipse(cx, dy + T * 0.9, T * 0.3, T * 0.1, 0, 0, 6.283); ctx.fill();
    VR.drawLPC(ctx, e.n.look, 0, 0, cx, dy + T * 0.95, T);
    // marca de carta acima da cabeça
    ctx.fillStyle = "#F3C969"; ctx.fillRect(cx - T * 0.12, dy - T * 0.42, T * 0.24, T * 0.3);
    ctx.fillStyle = "#101725"; ctx.fillRect(cx - T * 0.07, dy - T * 0.36, T * 0.14, T * 0.04); ctx.fillRect(cx - T * 0.07, dy - T * 0.28, T * 0.1, T * 0.04);
    if (Math.abs(e.x - W.hx) + Math.abs(e.y - W.hy) < 6) {
      const txt = e.n.card.deck.split("::").pop().slice(0, 22);
      ctx.font = `600 ${Math.max(10, Math.round(T * 0.3))}px "Red Hat Mono", monospace`; ctx.textAlign = "center"; ctx.textBaseline = "bottom";
      const w = ctx.measureText(txt).width + 8;
      ctx.fillStyle = "rgba(16,23,37,.85)"; ctx.fillRect(cx - w / 2, dy - T * 0.48 - T * 0.36, w, T * 0.36);
      ctx.fillStyle = "#F3C969"; ctx.fillText(txt, cx, dy - T * 0.48 - 2);
    }
  });
  const XP = { 3: 12, 2: 12, 1: 7, 0: 3 };
  function answerNpc(e) {
    const n = e.n, card = n.card;
    const sh = VR.sheet({ title: esc(card.deck.split("::").pop()), eyebrow: "Carta do Anki · " + esc(card.deck), cls: "npc vr-anki-npc" });
    sh.set(`<p class="vr-say">“${esc(LINES[U.hash(card.ankiId) % LINES.length])}”</p><div data-stage></div>`);
    VR.recall(sh.body.querySelector("[data-stage]"), card).then(async r => {
      const g = r.easy ? 3 : r.g;
      VR.gradeCard(card, g, Date.now());
      try { await Store.put(card); } catch (err) { console.error(err); }
      const list = npcCache[VR.World.idx] || [];
      npcCache[VR.World.idx] = list.filter(x => x !== n);
      VR.World.rebuild();
      const res = VR.reward({ area: "estudo", kind: "runa", txt: "Carta do Anki: " + card.deck, xp: XP[g], units: { questions: 1, correct: g >= 2 ? 1 : 0 }, silent: true });
      VR.sfx(g >= 2 ? "brilho" : "click");
      sh.set(`<div class="vr-result ${g >= 2 ? "ok" : "miss"}"><div class="vr-res-ic">${g >= 2 ? "✦" : "!"}</div><h3>${g >= 2 ? "Lembrou." : g === 1 ? "Quase." : "Volta em minutos."}</h3><p>${res && res.xp ? "+" + res.xp + " XP" : "Sem XP desta vez."}</p><button class="vr-btn wide" data-close>Seguir</button></div>`);
      VR.save();
    });
  }
  VR.onInteract("ankinpc", answerNpc);
  VR.on("enter", idx => loadNpcs(idx));
  VR.on("anki:changed", () => { if (VR.World && VR.World.idx != null) loadNpcs(VR.World.idx); });

  /* ---------- Chefe do baralho ---------- */
  async function bossFight(deck, opt = {}) {
    const S = st();
    const cards = await Store.all(deck);
    if (!cards.length) return VR.toast("Esse baralho está vazio.", "warn");
    const byId = new Map(cards.map(c => [c.ankiId, c]));
    if (opt.resume && S.fight && S.fight.deck === deck && S.fight.ids.some(id => byId.has(id))) return runFight(S.fight, byId);
    const now = Date.now();
    const due = cards.filter(c => c.due <= now).sort((a, b) => a.due - b.due);
    const fresh = cards.filter(c => !c.hits && !c.miss);
    const today = due.length ? due : fresh.slice(0, 20);
    const sh = VR.sheet({ title: "Chefe do baralho", eyebrow: esc(deck), cls: "small vr-anki-boss" });
    sh.set(`<p class="vr-p">${due.length} para hoje · ${fresh.length} novas · ${cards.length} no total.</p>
      <p class="vr-hint">Cada carta lembrada tira vida do chefe. “De novo” manda a carta para o fim da fila, como no Anki. Pode pausar e continuar depois.</p>
      <div class="vr-row end wrap"><button class="vr-btn ghost" data-all>O baralho inteiro (${cards.length})</button>${today.length ? `<button class="vr-btn" data-go>Enfrentar (${today.length})</button>` : ""}</div>`);
    const start = list => { sh.close(true); const f = S.fight = { deck, ids: list.map(c => c.ankiId), pos: 0, max: list.length, hits: 0, seen: 0, started: Date.now() }; VR.save(); runFight(f, byId); };
    const go = sh.body.querySelector("[data-go]"); if (go) go.onclick = () => start(today);
    sh.body.querySelector("[data-all]").onclick = () => start(due.concat(cards.filter(c => c.due > now).sort((a, b) => a.due - b.due)));
  }
  function runFight(f, byId) {
    const S = st();
    const sh = VR.sheet({ title: "Chefe do baralho", eyebrow: esc(f.deck), cls: "full vr-anki-boss", sticky: true });
    const left = () => f.ids.length - f.pos;
    const next = () => {
      f.ids = f.ids.filter(id => byId.has(id)); if (f.pos > f.ids.length) f.pos = f.ids.length;
      if (left() <= 0) return win();
      const card = byId.get(f.ids[f.pos]);
      const hp = Math.max(0, Math.round(100 * left() / Math.max(1, f.max, f.ids.length)));
      sh.set(`<div class="vr-anki-bossh"><b>${esc(f.deck.split("::").pop())}</b><div class="vr-bar foe"><i style="width:${hp}%"></i><span>${left()} cartas</span></div></div>
        <div data-stage></div><div class="vr-row end"><button class="vr-btn sm ghost" data-pause>Pausar</button></div>`);
      sh.body.querySelector("[data-pause]").onclick = () => { VR.save(); sh.close(true); VR.toast("Chefe pausado. Continue pela Biblioteca → Baralhos.", "ok"); };
      VR.recall(sh.body.querySelector("[data-stage]"), card).then(async r => {
        const g = r.easy ? 3 : r.g;
        VR.gradeCard(card, g, Date.now());
        try { await Store.put(card); } catch (e) { console.error(e); }
        f.seen++;
        if (g === 0) f.ids.push(card.ankiId); else f.hits += g >= 2 ? 1 : 0.5;
        f.pos++; VR.sfx(g >= 2 ? "golpe" : g === 1 ? "click" : "erro"); VR.save();
        next();
      });
    };
    const win = () => {
      const n = new Set(f.ids).size;
      S.fight = null;
      const res = VR.reward({ area: "estudo", kind: "chefe-baralho", txt: "Chefe do baralho: " + f.deck, xp: 20 + 3 * n, units: { questions: f.seen, correct: Math.round(f.hits) }, silent: true });
      VR.save(); VR.emit("anki:changed");
      sh.set(`<div class="vr-result ok"><div class="vr-res-ic">✦</div><h3>Chefe derrotado</h3><p>${n} cartas · ${f.seen} respostas${res && res.xp ? ` · +${res.xp} XP` : ""}</p><button class="vr-btn wide" data-close>Voltar</button></div>`);
      try { if (window.confetti && !VR.S.settings.reduce) confetti({ particleCount: 60, spread: 70, origin: { y: 0.4 } }); } catch (e) {}
    };
    next();
  }

  VR.Anki = { loadLibs, importFile, importBytes, renderDecks, pickApkg, npcCards, loadNpcs, answerNpc, bossFight, decks: () => st().decks, st, _npcs: npcCache };
})(window.VR);
