/* Dojo da Memória v8.1 — importar por partes
   · fontes: dados da v7 neste aparelho, arquivo de backup (.json) do Dojo ou da Jornada
   · você escolhe o que trazer; tudo é SOMADO ao que já existe (repetidos são ignorados)
   · também aceita lista PAO e palácios colados em texto
   lucide-names: folder-open check */
(() => {
  const clone = o => JSON.parse(JSON.stringify(o));
  const here = () => { const a = document.querySelector(".nav-item.active[data-v]"); return a ? a.dataset.v : "home"; };
  const norm = s => String(s || "").trim().toLowerCase();
  const nid = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

  /* ---------- leitura da fonte ---------- */
  function fromRaw(o) {
    if (!o || typeof o !== "object") return null;
    if (o.hero && o.tasks && !o.palaces) return { quest: o };          // export só da Jornada
    if (o.palaces || o.pao || o.library || o.quest) return o;           // backup completo
    return null;
  }
  function summary(src) {
    const q = src.quest || {}, pao = src.pao || {};
    return {
      palaces: (src.palaces || []).length,
      pao: Object.values(pao).filter(x => x && (x.p || x.a || x.o)).length,
      library: (src.library || []).length,
      tasks: (q.tasks || []).filter(t => !t.archived).length,
      bosses: (q.bosses || []).filter(b => !b.defeated).length,
      shop: (q.shop || []).length,
      hero: q.hero && q.hero.name ? 1 : 0,
      stats: Object.keys(src.codeStats || {}).length + (src.sessions || []).length
    };
  }
  const PARTS = [
    ["palaces", "Palácios e lóci", "map", n => `${n} palácio${n === 1 ? "" : "s"}`],
    ["pao", "Tabela PAO", "crystal", n => `${n} códigos preenchidos`],
    ["library", "Livros, PDFs e poemas", "book", n => `${n} texto${n === 1 ? "" : "s"}`],
    ["tasks", "Missões ativas", "scroll", n => `${n} missão${n === 1 ? "" : "ões"} · voltam como novas, sem atraso`],
    ["bosses", "Vilões vivos", "sword", n => `${n} vilão${n === 1 ? "" : "ões"} · começam sem evolução acumulada`],
    ["shop", "Recompensas da loja", "coin", n => `${n} recompensa${n === 1 ? "" : "s"}`],
    ["hero", "Aparência do herói", "helm", () => "nome, visual e itens equipados"],
    ["stats", "Histórico de treino", "medal", n => `${n} registros (latências, sessões, recordes)`]
  ];

  /* ---------- aplicação (soma, sem apagar) ---------- */
  function apply(src, pick, paoMode) {
    const s = Store.s, out = [];
    if (pick.palaces) {
      const have = new Set(s.palaces.map(p => norm(p.name))); let n = 0;
      (src.palaces || []).forEach(p => { if (have.has(norm(p.name))) return; const c = clone(p); c.id = nid("pal"); c.lastUsed = null; s.palaces.push(c); have.add(norm(p.name)); n++; });
      out.push(`${n} palácio(s)`);
    }
    if (pick.pao) {
      let n = 0;
      Object.entries(src.pao || {}).forEach(([c, x]) => {
        if (!x || !(x.p || x.a || x.o)) return;
        const cur = s.pao[c] || (s.pao[c] = { p: "", a: "", o: "" });
        if (paoMode === "empty" && (cur.p || cur.a || cur.o)) return;
        s.pao[c] = { ...cur, p: x.p || "", a: x.a || "", o: x.o || "" }; n++;
      });
      if (src.paoHistory && !s.paoHistory.length) s.paoHistory = clone(src.paoHistory);
      out.push(`${n} código(s) PAO`);
    }
    if (pick.library) {
      const have = new Set(s.library.map(t => norm(t.title))); let n = 0;
      (src.library || []).forEach(t => { if (have.has(norm(t.title))) return; const c = clone(t); c.id = nid("txt"); s.library.push(c); have.add(norm(t.title)); n++; });
      out.push(`${n} texto(s)`);
    }
    if (pick.stats) {
      Object.entries(src.codeStats || {}).forEach(([c, v]) => { if (!s.codeStats[c] || !s.codeStats[c].s || !s.codeStats[c].s.length) s.codeStats[c] = clone(v); });
      const seen = new Set(s.sessions.map(x => x.ts));
      (src.sessions || []).forEach(x => { if (!seen.has(x.ts)) s.sessions.push(clone(x)); });
      s.sessions.sort((a, b) => a.ts - b.ts);
      Object.entries(src.records || {}).forEach(([k, v]) => { if (typeof v === "number" && v > (s.records[k] || 0)) s.records[k] = v; });
      (src.scenes || []).forEach(x => s.scenes.push(clone(x)));
      out.push("histórico de treino");
    }
    const sq = src.quest;
    if (sq && (pick.tasks || pick.bosses || pick.shop || pick.hero)) {
      const q = Quest.Q();
      const srcAreas = Array.isArray(sq.areas) && sq.areas.length ? sq.areas : Quest.LEGACY_AREAS;
      const ensureArea = id => {
        if (q.areas.some(a => a.id === id)) return id;
        const a = srcAreas.find(x => x.id === id);
        if (!a) return q.areas[q.areas.length - 1].id;
        q.areas.push(clone(a)); return id;
      };
      const bossMap = {};
      if (pick.bosses) {
        const have = new Set(q.bosses.map(b => norm(b.name))); let n = 0;
        (sq.bosses || []).filter(b => !b.defeated).forEach(b => {
          if (have.has(norm(b.name))) { bossMap[b.id] = q.bosses.find(x => norm(x.name) === norm(b.name)).id; return; }
          const c = clone(b); c.id = nid("vil"); c.area = ensureArea(c.area); c.evo = 0; c.log = []; c.rage = 0;
          bossMap[b.id] = c.id; q.bosses.push(c); have.add(norm(b.name)); n++;
        });
        out.push(`${n} vilão(ões)`);
      }
      if (pick.tasks) {
        const have = new Set(q.tasks.filter(t => !t.archived).map(t => norm(t.title))); let n = 0;
        (sq.tasks || []).filter(t => !t.archived).forEach(t => {
          if (have.has(norm(t.title))) return;
          const c = clone(t); c.id = nid("tsk"); c.area = ensureArea(c.area); c.created = Date.now(); c.done = false;
          c.bossId = bossMap[t.bossId] || (q.bosses.some(b => b.id === t.bossId) ? t.bossId : "");
          (c.steps || []).forEach(st => st.done = false);
          q.tasks.push(c); have.add(norm(t.title)); n++;
        });
        out.push(`${n} missão(ões)`);
      }
      if (pick.shop) {
        const have = new Set(q.shop.map(x => norm(x.title))); let n = 0;
        (sq.shop || []).forEach(x => { if (have.has(norm(x.title))) return; const c = clone(x); c.id = nid("rw"); q.shop.push(c); n++; });
        out.push(`${n} recompensa(s)`);
      }
      if (pick.hero && sq.hero) {
        const keep = q.hero.name;
        Object.assign(q.hero, clone(sq.hero));
        if (!q.hero.name) q.hero.name = keep;
        (sq.owned || []).forEach(i => { if (!q.owned.includes(i)) q.owned.push(i); });
        out.push("aparência do herói");
      }
      Quest.Q();
    }
    Store.save();
    return out;
  }

  /* ---------- interface ---------- */
  function openPicker(src, label, pre) {
    const sm = summary(src);
    const avail = PARTS.filter(([k]) => sm[k] > 0);
    if (!avail.length) return U.toast("Não achei nada para importar nessa fonte.");
    App.modal(`<div class="v-sheet z-imp"><h3>Importar por partes</h3>
      <p class="muted z-imp-src">Fonte: <b>${U.esc(label)}</b>. O que você marcar é somado ao que já existe; nada é apagado e itens repetidos são ignorados.</p>
      <div class="z-imp-list">${avail.map(([k, n, ic, d]) => `<label class="z-imp-row"><input type="checkbox" data-part="${k}" ${!pre || pre.includes(k) ? "checked" : ""}><span class="z-step-ic">${Art.icon(ic)}</span><span class="z-step-t"><b>${n}</b><small>${d(sm[k])}</small></span></label>`).join("")}</div>
      ${sm.pao ? `<div class="field" style="margin-top:10px"><label>Tabela PAO</label>${App.pills("paoMode", [["empty", "Só preencher códigos vazios"], ["all", "Substituir os códigos que vierem"]], "empty")}</div>` : ""}
      <div class="v-foot"><button class="btn" data-x>Cancelar</button><button class="g-btn g-btn-go" data-ok><i data-lucide="check"></i> Importar</button></div></div>`, (m, close) => {
      m.classList.add("is-sheet", "is-full");
      let paoMode = "empty";
      App.bindPills(m, (k, v) => { if (k === "paoMode") paoMode = v; });
      m.querySelector("[data-x]").onclick = close;
      m.querySelector("[data-ok]").onclick = () => {
        const pick = {}; U.$$("[data-part]", m).forEach(c => pick[c.dataset.part] = c.checked);
        if (!Object.values(pick).some(Boolean)) return U.toast("Marque pelo menos uma parte.");
        const r = apply(src, pick, paoMode);
        close(); U.toast("Importado: " + r.join(", ") + "."); App.go(here());
        try { App.refreshBadges(); } catch (e) {}
      };
    });
  }
  function fromPrevious(pre) {
    const o = fromRaw(Store.previousData());
    if (!o) return U.toast("Não há dados da v7 neste aparelho.");
    openPicker(o, "dados da v7 neste aparelho", pre);
  }
  function fromFile(pre) {
    const inp = document.createElement("input");
    inp.type = "file"; inp.accept = ".json,application/json";
    inp.onchange = () => {
      const f = inp.files[0]; if (!f) return;
      f.text().then(txt => {
        let o = null; try { o = fromRaw(JSON.parse(txt)); } catch (e) {}
        if (!o) return U.toast("Esse arquivo não parece um backup do Dojo.");
        openPicker(o, f.name, pre);
      });
    };
    inp.click();
  }

  /* lista PAO colada: "07 Pessoa | Ação | Objeto" (aceita | ; tab ou " - ") */
  function parsePao(txt) {
    const rows = [];
    String(txt).split(/\r?\n/).forEach(line => {
      const m = /^\s*(\d{1,2})\s*[-.:)\]]?\s+(.+?)\s*$/.exec(line);
      if (!m) return;
      const code = m[1].padStart(2, "0");
      let parts = m[2].split(/\s*[|;\t]\s*/);
      if (parts.length < 2) parts = m[2].split(/\s+[-–—]\s+/);
      rows.push({ code, p: (parts[0] || "").trim(), a: (parts[1] || "").trim(), o: (parts[2] || "").trim() });
    });
    return rows;
  }
  function pastePao() {
    App.modal(`<div class="v-sheet"><h3>Colar lista PAO</h3>
      <p class="muted">Uma linha por código: número, pessoa, ação e objeto, separados por <b>|</b>, <b>;</b>, tabulação (copiado do Excel/Sheets) ou " - ".</p>
      <textarea id="zPao" rows="10" placeholder="00 | Pessoa | Ação | Objeto&#10;01 | Pessoa | Ação | Objeto&#10;07 Pessoa - Ação - Objeto"></textarea>
      <p class="muted" id="zPaoN" style="margin:6px 0 0">0 linhas reconhecidas</p>
      <div class="field" style="margin-top:8px">${App.pills("mode", [["empty", "Só códigos vazios"], ["all", "Substituir os que vierem"]], "empty")}</div>
      <div class="v-foot"><button class="btn" data-x>Cancelar</button><button class="g-btn g-btn-go" data-ok>Importar</button></div></div>`, (m, close) => {
      m.classList.add("is-sheet", "is-full");
      let mode = "empty";
      App.bindPills(m, (k, v) => mode = v);
      const ta = U.$("#zPao", m);
      ta.oninput = () => { U.$("#zPaoN", m).textContent = `${parsePao(ta.value).length} linhas reconhecidas`; };
      m.querySelector("[data-x]").onclick = close;
      m.querySelector("[data-ok]").onclick = () => {
        const rows = parsePao(ta.value); if (!rows.length) return U.toast("Nenhuma linha no formato \"00 | Pessoa | Ação | Objeto\".");
        const pao = {}; rows.forEach(r => pao[r.code] = { p: r.p, a: r.a, o: r.o });
        const r = apply({ pao }, { pao: true }, mode);
        close(); U.toast("Importado: " + r.join(", ") + "."); App.go(here());
      };
    });
  }

  /* palácio colado: 1ª linha = nome; "# Cômodo" ou "Cômodo:" abre cômodo; demais linhas = lóci */
  function parsePalace(txt) {
    const lines = String(txt).split(/\r?\n/).map(l => l.trim()).filter(Boolean);
    if (!lines.length) return null;
    const name = lines.shift().replace(/^#+\s*/, "");
    let room = "Entrada"; const loci = [];
    lines.forEach(l => {
      if (/^#/.test(l) || /:$/.test(l)) { room = l.replace(/^#+\s*/, "").replace(/:$/, "").trim() || room; return; }
      loci.push({ name: l.replace(/^[-*•\d.)\s]+/, "").trim() || l, room });
    });
    return { id: nid("pal"), name, active: true, lastUsed: null, lastPayload: "", loci };
  }
  function pastePalace() {
    App.modal(`<div class="v-sheet"><h3>Colar palácio</h3>
      <p class="muted">Primeira linha: nome do palácio. Cômodos começam com <b>#</b> ou terminam com <b>:</b>. As outras linhas são os lóci, na ordem do caminho.</p>
      <textarea id="zPal" rows="12" placeholder="Casa da vó&#10;# Entrada&#10;Portão&#10;Capacho&#10;# Sala&#10;Sofá&#10;Televisão"></textarea>
      <p class="muted" id="zPalN" style="margin:6px 0 0"></p>
      <div class="v-foot"><button class="btn" data-x>Cancelar</button><button class="g-btn g-btn-go" data-ok>Criar palácio</button></div></div>`, (m, close) => {
      m.classList.add("is-sheet", "is-full");
      const ta = U.$("#zPal", m);
      ta.oninput = () => { const p = parsePalace(ta.value); U.$("#zPalN", m).textContent = p ? `"${p.name}": ${new Set(p.loci.map(l => l.room)).size} cômodo(s), ${p.loci.length} lóci` : ""; };
      m.querySelector("[data-x]").onclick = close;
      m.querySelector("[data-ok]").onclick = () => {
        const p = parsePalace(ta.value); if (!p || !p.loci.length) return U.toast("Escreva o nome e pelo menos um lócus.");
        if (Store.s.palaces.some(x => norm(x.name) === norm(p.name))) return U.toast("Já existe um palácio com esse nome.");
        Store.s.palaces.push(p); Store.save(); close(); U.toast(`Palácio "${p.name}" criado com ${p.loci.length} lóci.`); App.go("palaces");
      };
    });
  }

  /* menu de importação (usado em Ajustes e nos atalhos das zonas) */
  function menu(pre) {
    const prev = Store.hasPrevious();
    App.modal(`<div class="v-sheet"><h3>Importar</h3>
      <div class="z-steps-list">
        ${prev ? `<button class="z-step" data-src="prev"><span class="z-step-ic">${Art.icon("key")}</span><span class="z-step-t"><b>Da v7 neste aparelho</b><small>Escolha palácios, PAO, textos, missões, vilões…</small></span><em>›</em></button>` : ""}
        <button class="z-step" data-src="file"><span class="z-step-ic">${Art.icon("chest_madeira")}</span><span class="z-step-t"><b>De um arquivo de backup (.json)</b><small>Do Dojo (qualquer versão) ou só da Jornada</small></span><em>›</em></button>
        <button class="z-step" data-src="pao"><span class="z-step-ic">${Art.icon("crystal")}</span><span class="z-step-t"><b>Colar lista PAO</b><small>Texto, planilha do Excel ou Google Sheets</small></span><em>›</em></button>
        <button class="z-step" data-src="pal"><span class="z-step-ic">${Art.icon("map")}</span><span class="z-step-t"><b>Colar palácio</b><small>Nome, cômodos e lóci em texto</small></span><em>›</em></button>
      </div><div class="v-foot"><span></span><button class="btn" data-x>Fechar</button></div></div>`, (m, close) => {
      m.classList.add("is-sheet");
      m.querySelector("[data-x]").onclick = close;
      U.$$("[data-src]", m).forEach(b => b.onclick = () => { close(); ({ prev: () => fromPrevious(pre), file: () => fromFile(pre), pao: pastePao, pal: pastePalace })[b.dataset.src](); });
    });
  }

  // Ajustes › Backup: cartão "Importar por partes"
  const prevDraw = Views.install.draw;
  Views.install.draw = function () {
    const r = prevDraw.apply(this, arguments);
    try {
      if (this.tab === "backup") {
        const body = this.el.querySelector("#instBody");
        const c = document.createElement("div");
        c.className = "card"; c.style.marginTop = "12px";
        c.innerHTML = `<div class="card-title">Importar por partes</div><p class="muted" style="margin:0 0 12px;font-size:14px">Traga só o que quiser (palácios, tabela PAO, textos, missões, vilões, loja, herói, histórico) da v7 ou de um backup, ou cole uma lista PAO ou um palácio em texto. Soma ao que já existe, sem apagar nada.</p><button class="btn btn-primary" id="zImp"><i data-lucide="folder-open"></i> Importar por partes</button>`;
        body.prepend(c);
        c.querySelector("#zImp").onclick = () => menu();
        U.icons(c);
      }
    } catch (e) { console.warn("importar:", e); }
    return r;
  };

  window.Importer = { menu, apply, parsePao, parsePalace, openPicker, fromRaw, summary };
})();
