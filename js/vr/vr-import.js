/* ==========================================================================
   VENCERPG v2.1 — Importar por partes
   · fontes: backup .json do Dojo (qualquer versão), backup do Vencerpg,
     Dojo neste aparelho, lista PAO colada (ou .txt/.csv), palácios colados
   · tudo é SOMADO ao que já existe; repetidos (mesmo nome) são ignorados
   API: VR.Import.{open, parsePao, parsePalaces, apply}
   ========================================================================== */
(function (VR) {
  "use strict";
  const U = VR.U, esc = U.esc;
  const norm = s => U.norm(s);
  const KEY2 = k => String(k == null ? "" : k).replace(/\D/g, "").padStart(2, "0").slice(-2);
  const cut = s => String(s || "").trim().slice(0, 60);
  const mind = () => VR.ns("mind", { pao: {} });
  const palList = () => (VR.S.palace && VR.S.palace.list) || (VR.Palace.list(), VR.S.palace.list);

  /* ---------------- leitura da fonte ---------------- */
  /* devolve { kind, label, dojo, pao:{00:{p,a,o}}, palaces:[{name, loci:[{name,room,item}]}] } */
  function fromJSON(o, label) {
    if (!o || typeof o !== "object") return null;
    if (o.app === "vencerpg" && o.vencerpg) {
      const v = o.vencerpg, src = fromDojo(o.dojo) || { pao: {}, palaces: [], library: [], errors: [] };
      const vp = (v.mind && v.mind.pao) || {};
      Object.keys(vp).forEach(k => { const e = vp[k]; if (e && (e.p || e.a || e.o)) src.pao[KEY2(k)] = { p: e.p || "", a: e.a || "", o: e.o || "" }; });
      ((v.palace && v.palace.list) || []).forEach(p => { if (p && Array.isArray(p.loci) && p.loci.length && !src.palaces.some(x => norm(x.name) === norm(p.name))) src.palaces.push({ name: p.name, loci: p.loci, full: p }); });
      return Object.assign(src, { kind: "vencerpg", label });
    }
    if (o.hero && o.tasks && !o.palaces) return null;                     // só a Jornada: não tem PAO/palácios
    const d = fromDojo(o); if (!d) return null;
    return Object.assign(d, { kind: "dojo", label, raw: o });
  }
  function fromDojo(o) {
    if (!o || typeof o !== "object" || !(o.palaces || o.pao || o.library || o.quest || o.codeStats || o.locStats)) return null;
    const pao = {};
    Object.keys(o.pao || {}).forEach(k => { const e = o.pao[k], kk = String(k).replace(/\D/g, ""); if (e && kk && kk.length <= 2 && (e.p || e.a || e.o)) pao[KEY2(kk)] = { p: e.p || "", a: e.a || "", o: e.o || "" }; });
    const palaces = (o.palaces || []).filter(p => p && Array.isArray(p.loci) && p.loci.length)
      .map(p => ({ name: p.name || "Palácio do Dojo", dojoId: p.id || "", loci: p.loci.map(l => ({ name: (l && (l.name || l.n)) || "Lócus", room: (l && l.room) || "" })) }));
    const library = (o.library || []).filter(t => t && typeof t.rawText === "string" && t.rawText.trim().length > 10);
    const errors = ((o.quest && o.quest.errors) || []).filter(e => e && !e.absorbed && e.q);
    return { pao, palaces, library, errors, treinos: treinosOf(o), raw: o };
  }
  /* tempos dos números (codeStats/flags) e força dos lóci (locStats) do Dojo, já higienizados */
  function treinosOf(o) {
    const num = (v, a, b) => { v = Number(v); return Number.isFinite(v) ? Math.max(a, Math.min(b, v)) : a; };
    const codeStats = {}, flags = {}, locStats = {};
    Object.keys(o.codeStats || {}).forEach(k => {
      const c = o.codeStats[k]; if (!/^\d\d$/.test(k) || !c || typeof c !== "object") return;
      const sl = (Array.isArray(c.s) ? c.s : []).map(Number).filter(x => Number.isFinite(x) && x > 0 && x <= 60000).map(Math.round).slice(-40);
      codeStats[k] = { hit: Math.round(num(c.hit, 0, 1e6)), err: Math.round(num(c.err, 0, 1e6)), last: num(c.last, 0, 9e15), s: sl };
    });
    Object.keys(o.flags || {}).forEach(k => { if (/^\d\d$/.test(k) && o.flags[k]) flags[k] = true; });
    Object.keys(o.locStats || {}).forEach(k => {
      const x = o.locStats[k], parts = String(k).split("|"); if (parts.length !== 3 || !x || typeof x !== "object") return;
      const n = Math.round(num(x.n, 0, 1e6)); if (!n) return;
      locStats[k] = { n, ok: Math.min(n, Math.round(num(x.ok, 0, 1e6))), mid: Math.min(n, Math.round(num(x.mid, 0, 1e6))), last: num(x.last, 0, 9e15) };
    });
    const st = o.settings || {};
    const targetMs = Number(st.targetMs) >= 500 && Number(st.targetMs) <= 10000 ? Math.round(st.targetMs) : null;
    const restHours = Number(st.restHours) >= 12 && Number(st.restHours) <= 240 ? Math.round(st.restHours) : null;
    return { codeStats, flags, locStats, targetMs, restHours };
  }
  function summary(src) {
    const t = src.treinos || {};
    return { pao: Object.keys(src.pao || {}).length, palaces: (src.palaces || []).length, library: (src.library || []).length, errors: (src.errors || []).length,
      treinos: Object.keys(t.codeStats || {}).length + Object.keys(t.locStats || {}).length };
  }
  const PARTS = [
    ["pao", "Lista PAO", "bolt", n => `${n} número(s) preenchido(s) · vão para a Forja dos Números`],
    ["palaces", "Palácios da memória", "map", n => `${n} palácio(s) · vão para o Santuário dos Palácios`],
    ["library", "Textos e poemas", "book", n => `${n} texto(s) · viram Pergaminhos ou textos para Decorar`],
    ["errors", "Diário de erros", "mirror", n => `${n} erro(s) · viram cartas do Reflexo`],
    ["treinos", "Tempos dos números e força dos lóci", "bolt", n => `${n} registro(s) · vão para o Mapa de calor e os Treinos dos Palácios`]
  ];
  /* soma sem apagar: listas de tempo juntas (corte em 40), acertos/erros somados, último treino = o mais recente;
     força dos lóci só para palácios do Vencerpg com o mesmo nome (e lócus com o mesmo nome) */
  function applyTreinos(t) {
    if (!t) return 0;
    let n = 0;
    if (VR.Nums) {
      const N = VR.Nums.st();
      Object.keys(t.codeStats).forEach(k => {
        const x = t.codeStats[k], cur = N.codeStats[k];
        if (!cur) N.codeStats[k] = { hit: x.hit, err: x.err, last: x.last, s: x.s.slice(-40) };
        else { cur.hit = (cur.hit || 0) + x.hit; cur.err = (cur.err || 0) + x.err; cur.last = Math.max(cur.last || 0, x.last); cur.s = x.s.concat(cur.s || []).slice(-40); }
        n++;
      });
      Object.keys(t.flags).forEach(k => { N.flags[k] = true; });
      if (t.targetMs && N.settings.targetMs === 1500) N.settings.targetMs = t.targetMs;
      if (t.restHours && N.settings.restHours === 72) N.settings.restHours = t.restHours;
    }
    if (VR.Palace && VR.PalaceCore) {
      const P = VR.ns("palace", {}); if (!P.locStats) P.locStats = {};
      if (t.restHours && (!P.restHours || P.restHours === 72)) P.restHours = t.restHours;
      const list = VR.Palace.list();
      Object.keys(t.locStats).forEach(k => {
        const [pn, room, ln] = k.split("|"), p = list.find(x => norm(x.name) === norm(pn)); if (!p) return;
        const cands = p.loci.filter(l => norm(l.name) === norm(ln)), l = cands.find(c => norm(c.room || "Geral") === norm(room || "Geral")) || cands[0];
        if (!l) return;
        const key = VR.PalaceCore.lkey(p, l), x = t.locStats[k], cur = P.locStats[key];
        if (!cur) P.locStats[key] = Object.assign({}, x);
        else { cur.n += x.n; cur.ok += x.ok; cur.mid += x.mid; cur.last = Math.max(cur.last || 0, x.last); }
        n++;
      });
    }
    return n;
  }

  /* ---------------- aplicação (soma, sem apagar) ---------------- */
  function applyPao(pao, mode) {
    const M = mind(); if (!M.pao) M.pao = {};
    let n = 0;
    Object.keys(pao || {}).forEach(k => {
      const x = pao[k], kk = KEY2(k); if (!x) return;
      const cur = Object.assign({ p: "", a: "", o: "" }, M.pao[kk] || {}); let ch = false;
      ["p", "a", "o"].forEach(f => {
        const v = cut(x[f]); if (!v) return;
        if (mode === "all" ? cur[f] !== v : !cur[f]) { cur[f] = v; ch = true; }
      });
      if (ch) { M.pao[kk] = cur; n++; }
    });
    return n;
  }
  function applyPalaces(list) {
    let n = 0;
    (list || []).forEach(p => {
      if (!p || !Array.isArray(p.loci) || !p.loci.length) return;
      const L = palList();
      if (L.some(x => norm(x.name) === norm(p.name) || (p.dojoId && x.dojoId === p.dojoId))) return;
      if (p.full) { const c = JSON.parse(JSON.stringify(p.full)); c.id = "pal-" + U.uid(); c.map = null; L.push(c); n++; return; }
      const np = VR.Palace.add({ name: p.name, src: p.dojoId ? "dojo" : "lista", dojoId: p.dojoId || "", loci: p.loci });
      if (np.loci.some(l => l.item) && !np.srs.due) np.srs.due = Date.now();
      n++;
    });
    return n;
  }
  function withRaw(raw, fn) {
    const old = VR.Dojo.raw; VR.Dojo.raw = () => raw;
    try { return fn(); } finally { VR.Dojo.raw = old; }
  }
  function apply(src, pick, paoMode) {
    const out = [];
    if (pick.pao) out.push(`${applyPao(src.pao, paoMode)} número(s) PAO`);
    if (pick.palaces) out.push(`${applyPalaces(src.palaces)} palácio(s)`);
    if (pick.library && src.raw && VR.Library) { withRaw(src.raw, () => VR.Library.importDojo()); out.push("textos (chegam em instantes)"); }
    if (pick.errors && src.raw) out.push(`${withRaw(src.raw, () => VR.Cards.syncDojo())} carta(s) de erro`);
    if (pick.treinos) out.push(`${applyTreinos(src.treinos)} registro(s) de treino`);
    VR.save(); VR.emit("hud"); VR.emit("import", { pick });
    return out;
  }

  /* ---------------- texto colado ---------------- */
  /* PAO: "07 Pessoa | Ação | Objeto" (aceita | ; tab, " - " ou vírgulas) */
  function parsePao(txt) {
    const rows = [];
    String(txt || "").split(/\r?\n/).forEach(line => {
      const m = /^\s*(\d{1,2})(?!\d)\s*[-.:)\]=|;,\t–—]?\s*(.+?)\s*$/.exec(line);
      if (!m) return;
      let parts = m[2].split(/\s*[|;\t]\s*/);
      if (parts.length < 2) parts = m[2].split(/\s+[-–—/]\s+/);
      if (parts.length < 2 && (m[2].match(/,/g) || []).length >= 1) parts = m[2].split(/\s*,\s*/);
      parts = parts.map(s => s.trim());
      if (!parts.some(Boolean)) return;
      rows.push({ k: KEY2(m[1]), p: parts[0] || "", a: parts[1] || "", o: parts.slice(2).join(" ").trim() });
    });
    return rows;
  }
  /* palácios: blocos separados por "---"; 1ª linha = nome; "# Cômodo" ou "Cômodo:" abre cômodo;
     "Lócus | item" (ou = / →) já guarda o item no lócus */
  function parsePalaces(txt) {
    const blocks = String(txt || "").split(/^\s*(?:-{3,}|={3,})\s*$/m).map(b => b.trim()).filter(Boolean);
    return blocks.map(b => {
      const lines = b.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
      const name = (lines.shift() || "").replace(/^#+\s*/, "").replace(/:$/, "").trim() || "Palácio";
      const items = [];
      const clean = lines.map(l => {
        const m = /^(.+?)\s*(?:\||=|→|->)\s*(.+)$/.exec(l);
        if (m && !/^#/.test(l)) { items.push(m[2].trim()); return m[1]; }
        if (!/^#/.test(l) && !/:$/.test(l)) items.push("");
        return l;
      });
      const loci = VR.Palace.parse(clean.join("\n"));
      loci.forEach((l, i) => { l.item = items[i] || ""; });
      return { name, loci };
    }).filter(p => p.loci.length);
  }

  /* ---------------- interface ---------------- */
  const pills = (name, opts, cur) => `<div class="vr-tabs">${opts.map(([k, n]) => `<button class="vr-tab ${cur === k ? "on" : ""}" data-${name}="${k}">${n}</button>`).join("")}</div>`;
  function bindPills(sh, name, set) {
    sh.body.querySelectorAll(`[data-${name}]`).forEach(b => b.onclick = () => {
      sh.body.querySelectorAll(`[data-${name}]`).forEach(x => x.classList.toggle("on", x === b)); set(b.dataset[name]);
    });
  }
  /* fecha tudo e reabre o painel do que foi importado (a tela atualiza) */
  function done(sh, out, pick) {
    sh.close(true);
    const go = pick && (pick.pao && !pick.palaces ? "forja" : pick.palaces && !pick.pao ? "palacios" : "");
    if (go) VR.openPanel(go); else VR.closeAll();
    VR.toast("Importado: " + out.join(", ") + ".", "ok");
  }

  function picker(src, pre) {
    const sm = summary(src), avail = PARTS.filter(([k]) => sm[k] > 0 && (k === "pao" || k === "palaces" || k === "treinos" || src.raw));
    if (!avail.length) return VR.toast("Não achei PAO, palácios nem textos nessa fonte.", "warn");
    const sh = VR.sheet({ title: "Importar por partes", eyebrow: src.label, cls: "vr-imp" });
    let mode = "empty";
    sh.set(`<p class="vr-p">Marque o que quer trazer. Tudo é somado ao que você já tem; nada é apagado e palácios com o mesmo nome são ignorados. PAO: <b>Só vazios</b> mantém o que você já forjou; <b>Substituir</b> troca pelos do arquivo.</p>
      <div class="vr-imp-list">${avail.map(([k, n, ic, d]) => `<label class="vr-check vr-imp-row"><input type="checkbox" data-part="${k}" ${!pre || pre.includes(k) ? "checked" : ""}><img src="${U.url("assets/px/icons/" + ic + ".webp")}" alt=""><span><b>${n}</b><small>${d(sm[k])}</small></span></label>`).join("")}</div>
      ${sm.pao ? `<h3 class="vr-h3">Lista PAO</h3>${pills("pm", [["empty", "Só vazios"], ["all", "Substituir"]], mode)}` : ""}
      <div class="vr-row end"><button class="vr-btn ghost" data-close>Cancelar</button><button class="vr-btn" data-ok>Importar</button></div>`);
    bindPills(sh, "pm", v => mode = v);
    sh.body.querySelector("[data-ok]").onclick = () => {
      const pick = {}; sh.body.querySelectorAll("[data-part]").forEach(c => pick[c.dataset.part] = c.checked);
      if (!Object.values(pick).some(Boolean)) return VR.toast("Marque pelo menos uma parte.", "warn");
      done(sh, apply(src, pick, mode), pick);
    };
  }
  /* seletor de arquivo preso à página (no WebView um input solto pode perder o onchange).
     Lê os bytes e decide a codificação (UTF-8, UTF-16, gzip) em vez de confiar no tipo do arquivo. */
  function pickFile(accept, cb) {
    const inp = document.createElement("input");
    inp.type = "file"; inp.accept = accept; inp.style.display = "none";
    document.body.appendChild(inp);
    inp.onchange = () => {
      const f = inp.files && inp.files[0]; inp.remove(); if (!f) return;
      const fr = new FileReader();
      fr.onload = async () => {
        let bytes = new Uint8Array(fr.result || new ArrayBuffer(0));
        try {
          if (bytes[0] === 0x1f && bytes[1] === 0x8b && window.DecompressionStream) {
            bytes = new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer());
          }
        } catch (e) {}
        cb(decodeBytes(bytes), f, bytes);
      };
      fr.onerror = () => showFail(f, null, "O Android não deixou ler o arquivo. Salve o backup em Downloads (no aparelho) e escolha de lá.");
      fr.readAsArrayBuffer(f);
    };
    inp.click();
  }
  function decodeBytes(b) {
    let enc = "utf-8";
    if (b[0] === 0xff && b[1] === 0xfe) enc = "utf-16le";
    else if (b[0] === 0xfe && b[1] === 0xff) enc = "utf-16be";
    else if (b.length > 3 && b[1] === 0 && b[3] === 0) enc = "utf-16le";
    else if (b.length > 3 && b[0] === 0 && b[2] === 0) enc = "utf-16be";
    return new TextDecoder(enc).decode(b).replace(/^﻿/, "").replace(/\u0000/g, "");
  }
  /* JSON tolerante: corta lixo antes do 1º "{" e depois do último "}" que fecha um JSON válido */
  function parseLoose(txt) {
    const t = String(txt || "").trim();
    try { return JSON.parse(t); } catch (e) {}
    const a = t.indexOf("{"); if (a < 0) return null;
    let b = t.lastIndexOf("}"), tries = 0;
    while (b > a && tries++ < 200) {
      try { return JSON.parse(t.slice(a, b + 1)); } catch (e) {}
      b = t.lastIndexOf("}", b - 1);
    }
    return null;
  }
  function showFail(f, bytes, why) {
    const head = bytes ? Array.from(bytes.slice(0, 12)).map(x => x.toString(16).padStart(2, "0")).join(" ") : "";
    const txt = bytes ? decodeBytes(bytes.slice(0, 160)).replace(/\s+/g, " ") : "";
    const sh = VR.sheet({ title: "Não consegui ler o backup", eyebrow: "Importar", cls: "vr-imp small" });
    sh.set(`<p class="vr-p">${why}</p>
      <p class="vr-hint">Arquivo: <b>${esc(f.name || "?")}</b> · ${f.size != null ? (f.size / 1024).toFixed(1) + " KB" : "?"} · tipo ${esc(f.type || "desconhecido")}</p>
      ${bytes ? `<p class="vr-hint">Começo: <span class="vr-mono">${esc(txt.slice(0, 120)) || "(vazio)"}</span></p><p class="vr-hint vr-mono">${head}</p>` : ""}
      <p class="vr-hint">Tire um print desta tela e mande para o Claude.</p>
      <div class="vr-row end"><button class="vr-btn" data-close>Fechar</button></div>`);
  }
  function fromFile(pre) {
    pickFile(".json,application/json,text/plain,*/*", (txt, f, bytes) => {
      if (!bytes.length) return showFail(f, bytes, "O arquivo chegou vazio. Isso acontece quando ele está só na nuvem (Drive). Salve o backup em <b>Downloads</b>, no aparelho, e escolha por lá.");
      if (bytes[0] === 0x50 && bytes[1] === 0x4b) { if (/\.apkg$/i.test(f.name || "") && VR.Anki) return VR.Anki.importBytes(bytes, f.name); return showFail(f, bytes, "Esse arquivo é um .zip. Extraia o .json de dentro dele e importe o .json. Se for baralho do Anki, use a opção <b>Baralho do Anki (.apkg)</b>."); }
      const o = parseLoose(txt);
      if (!o) return showFail(f, bytes, "O conteúdo não é um JSON. Confira se escolheu o arquivo <b>dojo-memoria-backup-….json</b> exportado pelo Dojo.");
      const src = fromJSON(o, f.name);
      if (!src) return showFail(f, bytes, "É um JSON, mas não parece um backup do Dojo nem do Vencerpg.");
      picker(src, pre);
    });
  }
  function fromDevice(pre) {
    const src = fromDojo(VR.Dojo.raw());
    if (!src) return VR.toast("Não há dados do Dojo neste aparelho. Use um arquivo de backup.", "warn");
    picker(Object.assign(src, { label: "Dojo neste aparelho" }), pre);
  }
  function loadText(ta) {
    pickFile(".txt,.csv,.tsv,.md,text/*", txt => { ta.value = txt; ta.dispatchEvent(new Event("input")); });
  }
  function pastePao() {
    const sh = VR.sheet({ title: "Colar lista PAO", eyebrow: "Forja dos Números", cls: "vr-imp" });
    let mode = "empty";
    sh.set(`<p class="vr-hint">Uma linha por número: número, pessoa, ação e objeto. Separe com <b>|</b>, <b>;</b>, vírgula, " - " ou cole direto do Excel/Google Sheets (colunas).</p>
      <label class="vr-f"><span>Lista</span><textarea data-t rows="10" placeholder="00 | Pessoa | Ação | Objeto&#10;01 | Pessoa | Ação | Objeto&#10;07 Pessoa - Ação - Objeto"></textarea></label>
      <div class="vr-row between wrap"><p class="vr-mono" data-c>0 linhas reconhecidas</p><button class="vr-btn sm ghost" data-file>Abrir .txt ou .csv</button></div>
      ${pills("pm", [["empty", "Só vazios"], ["all", "Substituir"]], mode)}
      <div class="vr-row end"><button class="vr-btn ghost" data-close>Cancelar</button><button class="vr-btn" data-ok>Importar</button></div>`);
    const ta = sh.body.querySelector("[data-t]"), c = sh.body.querySelector("[data-c]");
    ta.oninput = () => { const r = parsePao(ta.value); c.textContent = `${r.length} linha(s) reconhecida(s)` + (r.length ? ` · ${r[0].k}: ${r[0].p || "?"} / ${r[0].a || "?"} / ${r[0].o || "?"}` : ""); };
    sh.body.querySelector("[data-file]").onclick = () => loadText(ta);
    bindPills(sh, "pm", v => mode = v);
    sh.body.querySelector("[data-ok]").onclick = () => {
      const rows = parsePao(ta.value); if (!rows.length) return VR.toast("Nenhuma linha no formato \"00 | Pessoa | Ação | Objeto\".", "warn");
      const pao = {}; rows.forEach(r => pao[r.k] = r);
      done(sh, apply({ pao }, { pao: true }, mode), { pao: true });
    };
  }
  function pastePalaces() {
    const sh = VR.sheet({ title: "Colar palácios", eyebrow: "Santuário dos Palácios", cls: "vr-imp" });
    sh.set(`<p class="vr-hint">Primeira linha: nome do palácio. Cômodos começam com <b>#</b> ou terminam com <b>:</b>. As outras linhas são os lóci, na ordem do caminho. Para já guardar algo no lócus: <b>Sofá | inciso I</b>. Vários palácios de uma vez: separe com uma linha <b>---</b>.</p>
      <label class="vr-f"><span>Palácios</span><textarea data-t rows="12" placeholder="Casa da vó&#10;# Entrada&#10;Portão&#10;Capacho&#10;# Sala&#10;Sofá | soberania&#10;Televisão | cidadania&#10;---&#10;Faculdade&#10;Portaria&#10;Catraca"></textarea></label>
      <div class="vr-row between wrap"><p class="vr-mono" data-c></p><button class="vr-btn sm ghost" data-file>Abrir .txt</button></div>
      <div class="vr-row end"><button class="vr-btn ghost" data-close>Cancelar</button><button class="vr-btn" data-ok>Criar palácios</button></div>`);
    const ta = sh.body.querySelector("[data-t]"), c = sh.body.querySelector("[data-c]");
    ta.oninput = () => { const P = parsePalaces(ta.value); c.textContent = P.map(p => `"${p.name}": ${p.loci.length} lóci`).join(" · "); };
    sh.body.querySelector("[data-file]").onclick = () => loadText(ta);
    sh.body.querySelector("[data-ok]").onclick = () => {
      const P = parsePalaces(ta.value); if (!P.length) return VR.toast("Escreva o nome e pelo menos um lócus.", "warn");
      const n = applyPalaces(P); VR.save();
      if (!n) return VR.toast("Já existe palácio com esse nome.", "warn");
      sh.close(true); VR.toast(`${n} palácio(s) criado(s).`, "ok"); VR.openPanel("palacios");
    };
  }

  function open(arg) {
    const pre = arg && arg.pre;
    const hasDev = !!fromDojo(VR.Dojo.raw());
    const sh = VR.sheet({ title: "Importar", eyebrow: "PAO, palácios, textos", cls: "vr-imp" });
    const row = (k, ic, t, d) => `<button class="vr-imp-src" data-src="${k}"><img src="${U.url("assets/px/icons/" + ic + ".webp")}" alt=""><span><b>${t}</b><small>${d}</small></span><em>›</em></button>`;
    sh.set(`<p class="vr-p">Traga sua lista PAO, seus palácios e seus textos. Soma ao que já existe, sem apagar nada.</p>
      <div class="vr-imp-srcs">
        ${row("file", "chest_madeira", "Arquivo de backup (.json)", "Do Dojo da Memória (qualquer versão) ou de outro Vencerpg")}
        ${row("anki", "book", "Baralho do Anki (.apkg)", "Vira personagens no caminho e um chefe · com imagens")}
        ${hasDev ? row("dev", "key", "Dojo neste aparelho", "Escolha PAO, palácios, textos, erros") : ""}
        ${row("pao", "bolt", "Colar lista PAO", "Texto, Excel ou Google Sheets · 00 a 99")}
        ${row("pal", "map", "Colar palácios", "Nome, cômodos e lóci em texto · vários de uma vez")}
      </div>`);
    sh.body.querySelectorAll("[data-src]").forEach(b => b.onclick = () => {
      sh.close(true);
      ({ file: () => fromFile(pre), dev: () => fromDevice(pre), pao: pastePao, pal: pastePalaces, anki: () => VR.Anki && VR.Anki.pickApkg() })[b.dataset.src]();
    });
    return sh;
  }

  VR.Import = { open, picker, parseLoose, parsePao, parsePalaces, apply, fromJSON, pastePao, pastePalaces };
  VR.registerPanel("importar", { title: "Importar", desc: "Lista PAO, palácios, textos e baralhos do Anki", icon: "chest_madeira", group: "cidade", open: a => open(a) });
})(window.VR);
