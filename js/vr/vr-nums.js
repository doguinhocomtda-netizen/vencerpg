/* VENCERPG — treinos de números (Dojo v3 dentro do jogo)
   Reflexo 00–99 (latência por código) · Mapa de calor · Flash · 80 dígitos em 60 s · Tabela PAO · Cirurgia PAO.
   Estado: VR.ns("nums") · PAO: VR.ns("mind").pao · Regras: VR.NumsCore
   API: VR.Nums.{open, st} */
(function (VR) {
  "use strict";
  const U = VR.U, esc = U.esc, NC = VR.NumsCore;
  const DEF = { targetMs: 1500, restHours: 72, latN: 20, latMode: "peso", latDec: "all", flashMs: 1200, flashG: 2, flashN: 10, flashAdaptive: true, flashPalId: "auto" };
  function st() {
    const s = VR.ns("nums", { codeStats: {}, flags: {}, settings: {}, hist: [], best80: null });
    if (!s.codeStats) s.codeStats = {};
    if (!s.flags) s.flags = {};
    s.settings = Object.assign({}, DEF, s.settings || {});
    if (!Array.isArray(s.hist)) s.hist = [];
    return s;
  }
  const pao = k => (VR.Mind ? VR.Mind.pao(k) : { p: "", a: "", o: "" });
  function setPao(k, f, v) {
    const M = VR.ns("mind", {}); if (!M.pao) M.pao = {};
    M.pao[k] = Object.assign({}, M.pao[k] || {}, { [f]: String(v || "").trim().slice(0, 60) });
    VR.save();
  }
  const sec = ms => (ms / 1000).toFixed(1).replace(".", ",") + " s";
  const med = a => { if (!a.length) return 0; const s = [...a].sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
  const heatBg = lv => (lv == null ? "" : `style="background:hsl(${Math.round(120 * (1 - lv))} 55% ${30 + Math.round(8 * (1 - lv))}%)"`);
  const chips = (g, list, cur) => `<div class="vr-tabs wrap" data-g="${g}">${list.map(([v, n]) => `<button class="vr-tab ${String(cur) === String(v) ? "on" : ""}" data-v="${esc(v)}">${esc(n)}</button>`).join("")}</div>`;
  const paoLine = k => { const e = pao(k); return e.p || e.a || e.o ? `<b>${esc(e.p || "?")}</b> · ${esc(e.a || "?")} · ${esc(e.o || "?")}` : `<i>sem imagem ainda — crie na Tabela ou na Cirurgia</i>`; };
  function hist(kind, o) { const s = st(); s.hist.push(Object.assign({ at: Date.now(), kind }, o)); if (s.hist.length > 60) s.hist.splice(0, s.hist.length - 60); }

  const TABS = [["reflexo", "Reflexo"], ["calor", "Mapa de calor"], ["flash", "Flash"], ["80d", "80 dígitos"], ["tabela", "Tabela"], ["cirurgia", "Cirurgia"]];
  let lastFlash = [];

  function open(tab) {
    tab = TABS.some(t => t[0] === tab) ? tab : "reflexo";
    let timer = 0, keyFn = null, metric = "tempo";
    const clean = () => { clearTimeout(timer); clearInterval(timer); if (keyFn) document.removeEventListener("keydown", keyFn); keyFn = null; };
    const sh = VR.sheet({ title: "Treinos de Números", eyebrow: "Forja · 00 a 99", full: true, cls: "vr-nums", onClose: clean });
    const onKey = fn => { if (keyFn) document.removeEventListener("keydown", keyFn); keyFn = e => { if (!sh.el.isConnected) return clean(); if (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA") return; fn(e); }; document.addEventListener("keydown", keyFn); };
    const head = () => `<div class="vr-tabs wrap">${TABS.map(([k, n]) => `<button class="vr-tab ${tab === k ? "on" : ""}" data-n-tab="${k}">${n}</button>`).join("")}</div>`;
    const bind = () => {
      sh.body.querySelectorAll("[data-n-tab]").forEach(b => b.onclick = () => { tab = b.dataset.nTab; home(); });
      sh.body.querySelectorAll("[data-g]").forEach(g => g.querySelectorAll("[data-v]").forEach(b => b.onclick = () => {
        const k = g.dataset.g, v = b.dataset.v;
        if (k === "metric") metric = v; else { st().settings[k] = k !== "flashPalId" && /^\d+$/.test(v) ? +v : v === "true" ? true : v === "false" ? false : v; VR.save(); }
        home();
      }));
    };
    const on = (sel, fn) => { const el = sh.body.querySelector(sel); if (el) el.onclick = fn; };

    function home() {
      clean();
      const s = st(), S = s.settings;
      if (tab === "reflexo") {
        const done = NC.CODES.filter(c => NC.median(s, c) != null), meds = done.map(c => NC.median(s, c));
        sh.set(`${head()}
          <p class="vr-hint">O número aparece. Assim que a imagem vier na cabeça, toque (ou Enter). Depois confira a imagem e diga se acertou. Cada código guarda seu tempo.</p>
          <div class="vr-stats sm"><div><b>${done.length}</b><small>de 100 treinados</small></div><div><b>${meds.length ? sec(med(meds)) : "—"}</b><small>mediana geral</small></div><div><b>${NC.CODES.filter(c => (NC.median(s, c) || 0) >= S.targetMs * 1.5).length}</b><small>lentos</small></div></div>
          <h4 class="vr-n-l">Modo</h4>${chips("latMode", [["peso", "Por peso (lentos e errados voltam mais)"], ["lentos", "Só os lentos"], ["varredura", "Varredura (todos)"]], S.latMode)}
          <h4 class="vr-n-l">Quantos</h4>${chips("latN", [[10, "10"], [20, "20"], [50, "50"], [100, "100"]], S.latN)}
          <h4 class="vr-n-l">Dezena</h4>${chips("latDec", [["all", "Todas"]].concat([..."0123456789"].map(d => [d, d + "x"])), S.latDec)}
          <h4 class="vr-n-l">Meta por código</h4>${chips("targetMs", [[1000, "1 s"], [1500, "1,5 s"], [2000, "2 s"], [3000, "3 s"]], S.targetMs)}
          <button class="vr-btn wide" data-n-start>Começar</button>`);
        bind(); on("[data-n-start]", () => runReflex(NC.queue(s, { mode: S.latMode, n: S.latN, decade: S.latDec }, Math.random, Date.now())));
      } else if (tab === "calor") {
        const now = Date.now();
        sh.set(`${head()}
          <p class="vr-hint">Verde é rápido e firme, vermelho é lento ou esquecido, cinza nunca foi treinado. Toque num número para ver detalhes.</p>
          ${chips("metric", [["tempo", "Tempo"], ["erro", "Erros"], ["idade", "Tempo sem treinar"]], metric)}
          <div class="vr-n-heat">${NC.CODES.map(c => { const h = NC.heat(s, c, metric, now); return `<button class="vr-n-cell ${h.level == null ? "none" : ""} ${s.flags[c] ? "flag" : ""}" data-n-code="${c}" ${heatBg(h.level)}><b>${c}</b><small>${esc(h.sub)}</small></button>`; }).join("")}</div>
          <div class="vr-n-legend"><span style="background:hsl(120 55% 38%)"></span>firme<span style="background:hsl(60 55% 34%)"></span>médio<span style="background:hsl(0 55% 30%)"></span>fraco<span class="none"></span>sem dados</div>`);
        bind(); sh.body.querySelectorAll("[data-n-code]").forEach(b => b.onclick = () => codeSheet(b.dataset.nCode));
      } else if (tab === "flash") {
        const pal = VR.PalaceTrain && VR.PalaceTrain.suggest();
        sh.set(`${head()}
          <p class="vr-hint">Grupos de dígitos piscam um por vez. Monte a cena de cada grupo; no fim, digite tudo. ${S.flashAdaptive ? "O tempo se ajusta: acima de 90% fica mais rápido, abaixo de 70% mais lento." : ""}</p>
          <div class="vr-stats sm"><div><b>${sec(S.flashMs)}</b><small>por grupo</small></div><div><b>${S.flashG * 2 * S.flashN}</b><small>dígitos</small></div></div>
          <h4 class="vr-n-l">Dígitos por grupo</h4>${chips("flashG", [[1, "2"], [2, "4"], [3, "6 (PAO)"]], S.flashG)}
          <h4 class="vr-n-l">Grupos</h4>${chips("flashN", [[5, "5"], [10, "10"], [20, "20"]], S.flashN)}
          <h4 class="vr-n-l">Tempo por grupo</h4>${chips("flashMs", [[600, "0,6 s"], [900, "0,9 s"], [1200, "1,2 s"], [2000, "2 s"], [3000, "3 s"]], S.flashMs)}
          ${chips("flashAdaptive", [[true, "Adaptativo"], [false, "Fixo"]], S.flashAdaptive)}
          ${pal ? `<h4 class="vr-n-l">Palácio</h4>${chips("flashPalId", [["auto", "Sugerido: " + pal.name]].concat(VR.Palace.list().filter(p => p.loci.length).map(p => [p.id, p.name + (VR.PalaceTrain.restLeft(p) > 0 ? " (descansando)" : "")])).concat([["", "Sem palácio"]]), S.flashPalId)}<p class="vr-hint">Cada grupo vai para um lócus. As cenas voltam na Prova Real depois de 1 hora.</p>` : ""}
          <button class="vr-btn wide" data-n-start>Começar</button>`);
        const chosen = !pal || !S.flashPalId ? null : S.flashPalId === "auto" ? pal : (VR.Palace.get(S.flashPalId) || pal);
        bind(); on("[data-n-start]", () => runFlash(chosen && chosen.loci.length ? chosen : null));
      } else if (tab === "80d") {
        const b = s.best80;
        sh.set(`${head()}
          <p class="vr-hint">80 dígitos em 4 linhas de 20. Você tem 60 segundos para memorizar (ou toque em Pronto antes). Depois digite tudo, na ordem.</p>
          <div class="vr-stats sm"><div><b>${b ? b.score + "/80" : "—"}</b><small>recorde</small></div><div><b>${b ? b.sec + " s" : "—"}</b><small>tempo do recorde</small></div></div>
          <button class="vr-btn wide" data-n-start>Começar</button>`);
        bind(); on("[data-n-start]", run80);
      } else if (tab === "tabela") {
        sh.set(`${head()}
          <p class="vr-hint">As 100 imagens do seu sistema PAO. Edite direto na linha; o tempo mediano aparece colorido.</p>
          <div class="vr-n-table">${NC.CODES.map(c => { const e = pao(c), m = NC.median(s, c), h = NC.heat(s, c, "tempo", Date.now()); return `<div class="vr-n-row" data-n-row="${c}"><b class="c">${c}</b>${["p", "a", "o"].map(f => `<input class="vr-in" data-f="${f}" value="${esc(e[f])}" placeholder="${{ p: "Pessoa", a: "Ação", o: "Objeto" }[f]}" aria-label="${c} ${f}">`).join("")}<span class="m ${m == null ? "none" : ""}" ${heatBg(h.level)}>${m == null ? "—" : sec(m)}</span></div>`; }).join("")}</div>`);
        bind();
        sh.body.querySelectorAll("[data-n-row] input").forEach(i => i.onchange = () => setPao(i.closest("[data-n-row]").dataset.nRow, i.dataset.f, i.value));
      } else {
        const t = S.targetMs, sc = c => (NC.median(s, c) || 0) / t + NC.errRate(s, c) * 2 + (s.flags[c] ? 1 : 0);
        const worst = NC.CODES.filter(c => NC.median(s, c) != null || s.flags[c]).sort((a, b) => sc(b) - sc(a)).slice(0, 10);
        sh.set(`${head()}
          <p class="vr-hint">Os 10 códigos que mais travam (tempo, erros e marcados). Troque a imagem por uma mais forte e teste em combos de 6 dígitos.</p>
          ${worst.length ? `<div class="vr-list">${worst.map(c => `<button class="vr-li vr-n-surg" data-n-surg="${c}"><b class="vr-mono">${c}</b><span>${paoLine(c)}</span><small>${NC.median(s, c) != null ? sec(NC.median(s, c)) : "—"} · ${Math.round(NC.errRate(s, c) * 100)}% erro${s.flags[c] ? " · marcado" : ""}</small></button>`).join("")}</div>`
            : `<p class="vr-empty">Ainda sem dados. Faça uma rodada de Reflexo primeiro.</p>`}
          <button class="vr-btn ghost wide" data-n-stress>Estresse 6 dígitos (10 combos)</button>`);
        bind();
        sh.body.querySelectorAll("[data-n-surg]").forEach(b => b.onclick = () => surgery(b.dataset.nSurg));
        on("[data-n-stress]", runStress);
      }
    }

    /* ---------- Reflexo ---------- */
    function runReflex(q, back) {
      if (!q.length) return home();
      let k = 0, t0 = 0, ms = 0, ok = 0; const times = [];
      const show = rev => {
        const c = q[k];
        sh.set(`<div class="vr-n-run"><p class="vr-mono">${k + 1}/${q.length}</p>
          <div class="vr-n-big">${c}</div>
          ${rev ? `<p class="vr-n-ms">${sec(ms)}</p><div class="vr-n-pao">${paoLine(c)}</div>
            <div class="vr-n-grade"><button class="vr-btn danger" data-n-g="0">Errei</button><button class="vr-btn" data-n-g="1">Acertei</button></div>`
            : `<button class="vr-btn wide big" data-n-tap>Veio a imagem</button>`}
          <button class="vr-btn ghost sm" data-n-stop>Parar</button></div>`);
        if (!rev) t0 = performance.now();
        on("[data-n-tap]", tap);
        sh.body.querySelectorAll("[data-n-g]").forEach(b => b.onclick = () => grade(+b.dataset.nG));
        on("[data-n-stop]", end);
      };
      const tap = () => { ms = Math.round(performance.now() - t0); show(true); };
      const grade = g => {
        NC.record(st(), q[k], ms, !!g, Date.now()); times.push(ms); if (g) ok++;
        VR.sfx(g ? "ok" : "erro"); k++; VR.save();
        if (k >= q.length) end(); else show(false);
      };
      onKey(e => {
        const rev = !!sh.body.querySelector("[data-n-g]");
        if (!rev && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); if (sh.body.querySelector("[data-n-tap]")) tap(); }
        else if (rev && (e.key === "Enter" || e.key === "1")) { e.preventDefault(); grade(1); }
        else if (rev && (e.key === "0" || e.key === "x" || e.key === "Backspace")) { e.preventDefault(); grade(0); }
      });
      const end = () => {
        clean();
        const n = times.length; if (!n) return back ? back() : home();
        const m = med(times), avg = times.reduce((a, b) => a + b, 0) / n, xp = U.clamp(5 + ok, 5, 40);
        hist("reflexo", { n, ok, med: Math.round(m) });
        VR.reward({ area: "mente", kind: "reflexo", txt: `Reflexo: ${ok}/${n} · ${sec(m)}`, xp, units: { questions: n, correct: ok } });
        const slow = [...new Set(q.slice(0, n))].map(c => [c, NC.median(st(), c) || 0]).sort((a, b) => b[1] - a[1]).slice(0, 5);
        VR.save();
        sh.set(`<div class="vr-n-run"><h3 class="vr-h3">Reflexo</h3>
          <div class="vr-stats sm"><div><b>${sec(m)}</b><small>Mediana</small></div><div><b>${sec(avg)}</b><small>Média</small></div><div><b>${Math.round(ok / n * 100)}%</b><small>Acerto</small></div></div>
          <h4 class="vr-n-l">Mais lentos desta rodada</h4><div class="vr-list">${slow.map(([c, v]) => `<div class="vr-li"><b class="vr-mono">${c}</b><span>${paoLine(c)}</span><small>${sec(v)}</small></div>`).join("")}</div>
          <p class="vr-hint">+${xp} XP.</p>
          <button class="vr-btn wide" data-n-again>Outra rodada</button><button class="vr-btn ghost wide" data-n-back>Voltar</button></div>`);
        on("[data-n-again]", () => { const S = st().settings; runReflex(NC.queue(st(), { mode: S.latMode, n: S.latN, decade: S.latDec }, Math.random, Date.now())); });
        on("[data-n-back]", () => back ? back() : home());
      };
      show(false);
    }

    /* ---------- folha de um código ---------- */
    function codeSheet(c) {
      const s = st(), m = NC.median(s, c), cs = s.codeStats[c];
      const sub = VR.sheet({ title: "Número " + c, eyebrow: "Mapa de calor", cls: "vr-nums", render: x => {
        x.set(`<div class="vr-n-pao">${paoLine(c)}</div>
          <div class="vr-stats sm"><div><b>${m == null ? "—" : sec(m)}</b><small>mediana (últimos 8)</small></div><div><b>${cs ? cs.hit : 0}/${cs ? cs.hit + cs.err : 0}</b><small>acertos</small></div><div><b>${cs && cs.last ? NC.fmtH((Date.now() - cs.last) / 3600000) : "—"}</b><small>desde o último</small></div></div>
          <button class="vr-btn wide" data-n-train>Treinar 5×</button>
          <button class="vr-btn ghost wide" data-n-flag>${s.flags[c] ? "Desmarcar" : "Marcar como problema"}</button>
          <button class="vr-btn ghost wide" data-n-cir>Cirurgia da imagem</button>`);
        x.body.querySelector("[data-n-train]").onclick = () => { x.close(); runReflex([c, c, c, c, c]); };
        x.body.querySelector("[data-n-flag]").onclick = () => { if (s.flags[c]) delete s.flags[c]; else s.flags[c] = true; VR.save(); x.close(); home(); };
        x.body.querySelector("[data-n-cir]").onclick = () => { x.close(); tab = "cirurgia"; surgery(c); };
      } });
      return sub;
    }

    /* ---------- Cirurgia ---------- */
    function surgery(c) {
      clean();
      const e = pao(c), others = NC.CODES.filter(x => x !== c && (pao(x).p || pao(x).a || pao(x).o));
      const pick = () => others.length ? others[Math.floor(Math.random() * others.length)] : c;
      const [x, y] = [pick(), pick()];
      const prev = () => { const v = f => sh.body.querySelector(`[data-f="${f}"]`).value || "?"; const P = k => pao(k);
        return [`<b>${c}</b>${x}${y}: ${esc(v("p"))} + ${esc(P(x).a || "?")} + ${esc(P(y).o || "?")}`, `${x}<b>${c}</b>${y}: ${esc(P(x).p || "?")} + ${esc(v("a"))} + ${esc(P(y).o || "?")}`, `${x}${y}<b>${c}</b>: ${esc(P(x).p || "?")} + ${esc(P(y).a || "?")} + ${esc(v("o"))}`].map(t => `<li>${t}</li>`).join(""); };
      sh.set(`<div class="vr-n-run"><h3 class="vr-h3">Cirurgia do ${c}</h3>
        <p class="vr-hint">Imagem forte: concreta, exagerada, com movimento. A prévia mostra o ${c} em cada posição de um combo de 6 dígitos.</p>
        ${["p", "a", "o"].map(f => `<label class="vr-f"><span>${{ p: "Pessoa", a: "Ação", o: "Objeto" }[f]}</span><input class="vr-in" data-f="${f}" value="${esc(e[f])}"></label>`).join("")}
        <ul class="vr-n-prev" data-n-prev>${""}</ul>
        <button class="vr-btn wide" data-n-save>Salvar</button><button class="vr-btn ghost wide" data-n-back>Voltar</button></div>`);
      const pv = sh.body.querySelector("[data-n-prev]"); pv.innerHTML = prev();
      sh.body.querySelectorAll("[data-f]").forEach(i => i.oninput = () => { pv.innerHTML = prev(); });
      on("[data-n-save]", () => { sh.body.querySelectorAll("[data-f]").forEach(i => setPao(c, i.dataset.f, i.value)); delete st().flags[c]; VR.save(); VR.toast("Imagem do " + c + " atualizada.", "ok"); tab = "cirurgia"; home(); });
      on("[data-n-back]", () => home());
    }
    function runStress() {
      const S = st().settings, combos = NC.stressCombos(10, Math.random), meta = S.targetMs * 1.5, res = [];
      let k = 0, t0 = 0;
      const show = () => {
        const cb = combos[k];
        sh.set(`<div class="vr-n-run"><p class="vr-mono">Combo ${k + 1}/10</p><div class="vr-n-big six">${cb.slice(0, 2)} ${cb.slice(2, 4)} ${cb.slice(4)}</div>
          <p class="vr-hint">Pessoa do 1º par, ação do 2º, objeto do 3º. Toque quando a cena estiver pronta.</p>
          <button class="vr-btn wide big" data-n-tap>Cena pronta</button><button class="vr-btn ghost sm" data-n-stop>Parar</button></div>`);
        t0 = performance.now();
        on("[data-n-tap]", next); on("[data-n-stop]", end);
      };
      const next = () => { res.push({ cb: combos[k], ms: Math.round(performance.now() - t0) }); k++; if (k >= combos.length) end(); else show(); };
      onKey(e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); if (sh.body.querySelector("[data-n-tap]")) next(); } });
      const end = () => {
        clean(); if (!res.length) return home();
        const slow = res.filter(r => r.ms > meta * 2), xp = U.clamp(5 + res.length - slow.length, 5, 20);
        VR.reward({ area: "mente", kind: "estresse-pao", txt: `Estresse PAO: ${res.length - slow.length}/${res.length} no tempo`, xp, units: { questions: res.length, correct: res.length - slow.length } });
        hist("estresse", { n: res.length, ok: res.length - slow.length });
        VR.save();
        sh.set(`<div class="vr-n-run"><h3 class="vr-h3">Estresse 6 dígitos</h3><p class="vr-hint">Meta do combo: ${sec(meta)}. Combos acima de ${sec(meta * 2)} indicam uma imagem fraca.</p>
          <div class="vr-list">${res.map(r => { const ps = [r.cb.slice(0, 2), r.cb.slice(2, 4), r.cb.slice(4)], bad = r.ms > meta * 2;
            return `<div class="vr-li ${bad ? "bad" : ""}"><b class="vr-mono">${ps.join(" ")}</b><small>${sec(r.ms)}</small>${bad ? ps.map(p => `<button class="vr-btn sm ghost" data-n-surg="${p}">Cirurgia ${p}</button>`).join("") : ""}</div>`; }).join("")}</div>
          <p class="vr-hint">+${xp} XP.</p><button class="vr-btn ghost wide" data-n-back>Voltar</button></div>`);
        sh.body.querySelectorAll("[data-n-surg]").forEach(b => b.onclick = () => surgery(b.dataset.nSurg));
        on("[data-n-back]", () => home());
      };
      show();
    }

    /* ---------- Flash ---------- */
    function runFlash(pal) {
      const S = st().settings, ms = S.flashMs, groups = Array.from({ length: S.flashN }, () => NC.randomDigits(S.flashG * 2, Math.random));
      lastFlash = groups;
      let k = 0;
      const show = () => {
        const l = pal && pal.loci[k];
        sh.set(`<div class="vr-n-run"><p class="vr-mono">Grupo ${k + 1}/${groups.length} · ${sec(ms)}</p>
          ${l ? `<p class="vr-n-loc">${esc(l.name)}</p>` : ""}
          <div class="vr-n-big ${groups[k].length > 4 ? "six" : ""}">${groups[k].replace(/(\d\d)(?=\d)/g, "$1 ")}</div></div>`);
        timer = setTimeout(() => { k++; if (k < groups.length) show(); else ask(); }, ms);
      };
      const ask = () => {
        sh.set(`<div class="vr-n-run"><h3 class="vr-h3">Digite tudo, na ordem</h3><p class="vr-hint">${groups.length} grupos · ${groups.join("").length} dígitos. Espaços não contam.</p>
          <textarea class="vr-in mono vr-n-in" data-n-in rows="3" inputmode="numeric" autocomplete="off"></textarea>
          <button class="vr-btn wide" data-n-ok>Conferir</button></div>`);
        const inp = sh.body.querySelector("[data-n-in]"); setTimeout(() => inp.focus(), 50);
        on("[data-n-ok]", () => result(inp.value));
      };
      const result = typed => {
        const all = groups.join(""), r = NC.digitsScore(all, typed), acc = Math.round(r.ok / r.total * 100);
        const clean2 = String(typed || "").replace(/\D/g, "");
        const S2 = st().settings, before = S2.flashMs;
        if (S2.flashAdaptive) S2.flashMs = NC.flashAdapt(before, acc);
        if (pal && VR.PalaceTrain) {
          let off = 0;
          groups.forEach((g, i) => { const l = pal.loci[i]; if (l) VR.PalaceTrain.scene(pal.id, l.name, g, NC.digitsScore(g, clean2.slice(off, off + g.length)).ok); off += g.length; });
          VR.PalaceTrain.use(pal.id);
        }
        const xp = U.clamp(5 + Math.round(r.ok / 4), 5, 40);
        hist("flash", { n: r.total, ok: r.ok, ms: before });
        VR.reward({ area: "mente", kind: "flash-numeros", txt: `Flash: ${r.ok}/${r.total} dígitos`, xp, units: { questions: r.total, correct: r.ok } });
        VR.save();
        let off = 0;
        sh.set(`<div class="vr-n-run"><h3 class="vr-h3">Flash</h3><p class="vr-big"><b>${acc}%</b> · ${r.ok}/${r.total} dígitos</p>
          <div class="vr-n-check">${groups.map(g => { const t = clean2.slice(off, off + g.length); off += g.length; return `<span class="${t === g ? "ok" : "bad"}">${g}${t === g ? "" : `<small>${esc(t || "—")}</small>`}</span>`; }).join("")}</div>
          <p class="vr-hint">+${xp} XP. ${S2.flashAdaptive && S2.flashMs !== before ? `Próxima rodada: ${sec(S2.flashMs)} por grupo.` : ""}${pal ? ` Cenas guardadas em ${esc(pal.name)}: volte daqui a 1 hora para a Prova Real.` : ""}</p>
          <button class="vr-btn wide" data-n-again>De novo</button><button class="vr-btn ghost wide" data-n-back>Voltar</button></div>`);
        on("[data-n-again]", () => runFlash(pal ? (VR.PalaceTrain.suggest() || null) : null));
        on("[data-n-back]", () => home());
      };
      show();
    }

    /* ---------- 80 dígitos ---------- */
    function run80() {
      const digits = NC.randomDigits(80, Math.random), t0 = Date.now();
      let left = 60;
      sh.set(`<div class="vr-n-run"><p class="vr-n-timer" data-n-t>60 s</p>
        <div class="vr-n-80">${[0, 1, 2, 3].map(r => `<div>${digits.slice(r * 20, r * 20 + 20).replace(/(\d\d)(?=\d)/g, "$1 ")}</div>`).join("")}</div>
        <button class="vr-btn wide" data-n-done>Pronto</button></div>`);
      const tEl = sh.body.querySelector("[data-n-t]");
      timer = setInterval(() => { left--; tEl.textContent = left + " s"; if (left <= 0) ask(); }, 1000);
      on("[data-n-done]", () => ask());
      function ask() {
        clean();
        const used = Math.min(60, Math.round((Date.now() - t0) / 1000));
        sh.set(`<div class="vr-n-run"><h3 class="vr-h3">Digite os 80 dígitos</h3><p class="vr-hint">Memorizou em ${used} s. Espaços e quebras não contam.</p>
          <textarea class="vr-in mono vr-n-in" data-n-in rows="4" inputmode="numeric" autocomplete="off"></textarea>
          <button class="vr-btn wide" data-n-ok>Conferir</button></div>`);
        const inp = sh.body.querySelector("[data-n-in]"); setTimeout(() => inp.focus(), 50);
        on("[data-n-ok]", () => {
          const r = NC.digitsScore(digits, inp.value), s = st(), b = s.best80;
          const rec = !b || r.ok > b.score || (r.ok === b.score && used < b.sec);
          if (rec) s.best80 = { score: r.ok, sec: used, at: Date.now() };
          const xp = U.clamp(5 + Math.round(r.ok / 3), 5, 40);
          hist("80d", { n: 80, ok: r.ok, sec: used });
          VR.reward({ area: "mente", kind: "80-digitos", txt: `80 dígitos: ${r.ok}/80`, xp, units: { questions: 80, correct: r.ok } });
          VR.save();
          const typed = String(inp.value).replace(/\D/g, "");
          sh.set(`<div class="vr-n-run"><h3 class="vr-h3">80 dígitos</h3><p class="vr-big"><b>${r.ok}</b>/80 em ${used} s${rec ? ` <span class="vr-pill gold">recorde</span>` : ""}</p>
            <div class="vr-n-80 check">${[0, 1, 2, 3].map(row => `<div>${[...digits.slice(row * 20, row * 20 + 20)].map((d, i) => `<span class="${typed[row * 20 + i] === d ? "ok" : "bad"}">${d}</span>`).join("")}</div>`).join("")}</div>
            <p class="vr-hint">+${xp} XP.</p><button class="vr-btn wide" data-n-again>De novo</button><button class="vr-btn ghost wide" data-n-back>Voltar</button></div>`);
          on("[data-n-again]", run80); on("[data-n-back]", () => home());
        });
      }
    }

    home();
    return sh;
  }

  VR.registerPanel("numeros", { title: "Treinos de Números", desc: "Reflexo 00–99, mapa de calor, flash, 80 dígitos, tabela e cirurgia PAO", icon: "crystal", group: "mente", open: a => open(a) });
  VR.Nums = { open, st, get _last() { return lastFlash; } };
})(window.VR);
