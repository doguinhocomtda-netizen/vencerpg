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

  VR.Anki = { loadLibs, importFile, importBytes, renderDecks, pickApkg, decks: () => st().decks, st };
})(window.VR);
