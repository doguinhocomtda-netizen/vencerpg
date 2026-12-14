/* VENCERPG — treinos dos palácios (Dojo v11 + v3 dentro do jogo)
   Flash de lóci (4 modos, 4 ordens, força de cada lócus) · Saltos RAM (5 tipos) ·
   Rodízio (descanso de 24–96 h por palácio) · Prova Real (recordar cenas gravadas há ≥ 1 h).
   Estado: VR.ns("palace").{locStats, rest, restHours, scenes2}
   API: VR.PalaceTrain.{open, scene, use, suggest, restLeft, force, stats} */
(function (VR) {
  "use strict";
  const U = VR.U, esc = U.esc, PC = VR.PalaceCore, H = 3600000;
  const icon = k => U.url("assets/px/icons/" + k + ".webp");
  function st() {
    const s = VR.ns("palace", {});
    if (!s.locStats) s.locStats = {};
    if (!s.rest) s.rest = {};
    if (!s.restHours) s.restHours = 72;
    if (!Array.isArray(s.scenes2)) s.scenes2 = [];
    return s;
  }
  const pals = () => (VR.Palace ? VR.Palace.list() : []).filter(p => p.loci && p.loci.length);
  const force = (p, l) => PC.forca(st().locStats[PC.lkey(p, l)], Date.now());
  const restLeft = p => PC.restLeft(p, st().rest, st().restHours, Date.now());
  const use = id => { if (id) { PC.markUsed(st().rest, id, Date.now()); VR.save(); } };
  const suggest = () => PC.nextFree(pals(), st().rest, st().restHours, Date.now());
  function scene(palId, locus, digits, first) {
    const s = st(), p = pals().find(x => x.id === palId);
    s.scenes2.push({ at: Date.now(), pal: palId, palName: p ? p.name : "", locus: String(locus || ""), digits: String(digits || ""), first: +first || 0 });
    if (s.scenes2.length > 30) s.scenes2.splice(0, s.scenes2.length - 30);
    VR.save();
  }
  function stats(list) {
    let good = 0, bad = 0, never = 0;
    list.forEach(p => p.loci.forEach(l => { const f = force(p, l); if (f == null) never++; else if (f >= 0.8) good++; else if (f < 0.5) bad++; }));
    return { good, bad, never };
  }
  const dot = f => `<i class="vr-pt-dot ${PC.cor(f)}" title="${f == null ? "nunca revisado" : "força " + Math.round(f * 100) + "%"}"></i>`;
  const chips = (g, list, cur) => `<div class="vr-tabs wrap" data-g="${g}">${list.map(([v, n]) => `<button class="vr-tab ${String(cur) === String(v) ? "on" : ""}" data-v="${esc(v)}">${esc(n)}</button>`).join("")}</div>`;
  const fmtH = h => (h < 1 ? "menos de 1 h" : h < 48 ? Math.ceil(h) + " h" : Math.ceil(h / 24) + " dias");
  const med = a => { if (!a.length) return 0; const s = [...a].sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };

  const cfg = { pal: "*", room: "", modo: "num", ordem: "rnd", n: 20, auto: 0 };
  const ram = { types: { nb: true, room: true, num: true, jump: true, idx: true }, n: 15, pal: "*" };
  const TABS = [["flash", "Flash de lóci"], ["ram", "Saltos RAM"], ["rodizio", "Rodízio"], ["prova", "Prova Real"]];

  function open(tab) {
    tab = TABS.some(t => t[0] === tab) ? tab : "flash";
    let timer = 0;
    const sh = VR.sheet({ title: "Treinos dos Palácios", eyebrow: "Santuário · lóci", full: true, cls: "vr-pal vr-pt", onClose: () => clearTimeout(timer) });
    const head = () => `<div class="vr-tabs">${TABS.map(([k, n]) => `<button class="vr-tab ${tab === k ? "on" : ""}" data-pt-tab="${k}">${n}</button>`).join("")}</div>`;
    const bindTabs = () => sh.body.querySelectorAll("[data-pt-tab]").forEach(b => b.onclick = () => { clearTimeout(timer); tab = b.dataset.ptTab; home(); });
    const bindChips = (obj, after) => sh.body.querySelectorAll("[data-g]").forEach(g => g.querySelectorAll("[data-v]").forEach(b => b.onclick = () => {
      const k = g.dataset.g, v = b.dataset.v; obj[k] = /^\d+$/.test(v) ? +v : v; if (after) after(k); home();
    }));
    const empty = () => `${head()}<p class="vr-empty">Nenhum palácio com lóci ainda. Crie um no Santuário dos Palácios e volte aqui.</p>`;
    const selPals = id => id === "*" ? pals() : pals().filter(p => p.id === id);
    const palChips = cur => { const ps = pals(); return chips("pal", (ps.length > 1 ? [["*", "Todos"]] : []).concat(ps.map(p => [p.id, p.name + (restLeft(p) > 0 ? " · descanso" : "")])), cur); };

    function home() {
      clearTimeout(timer);
      const ps = pals();
      if (!ps.length && tab !== "prova") { sh.set(empty()); bindTabs(); return; }
      if (tab === "flash") {
        if (cfg.pal !== "*" && !ps.some(p => p.id === cfg.pal)) cfg.pal = ps.length > 1 ? "*" : ps[0].id;
        if (cfg.pal === "*" && ps.length === 1) cfg.pal = ps[0].id;
        const sel = selPals(cfg.pal), rooms = [...new Set(sel.flatMap(p => p.loci.map(l => l.room || "Geral")))], s = stats(sel);
        if (cfg.room && !rooms.includes(cfg.room)) cfg.room = "";
        sh.set(`${head()}
          <p class="vr-hint">Um cartão por lócus. Toque para revelar e diga se sabia. Os fracos voltam mais vezes.</p>
          <div class="vr-pt-stats"><span class="good"><b>${s.good}</b> firmes</span><span class="bad"><b>${s.bad}</b> fracos</span><span class="none"><b>${s.never}</b> nunca revisados</span></div>
          <h4 class="vr-pt-l">Palácio</h4>${palChips(cfg.pal)}
          ${rooms.length > 1 ? `<h4 class="vr-pt-l">Cômodo</h4>${chips("room", [["", "Todos"]].concat(rooms.map(r => [r, r])), cfg.room)}` : ""}
          <h4 class="vr-pt-l">O que aparece no cartão</h4>${chips("modo", Object.entries(PC.MODOS), cfg.modo)}
          <h4 class="vr-pt-l">Ordem</h4>${chips("ordem", [["seq", "Na ordem"], ["rnd", "Aleatório"], ["rev", "De trás pra frente"], ["fracos", "Fracos primeiro"]], cfg.ordem)}
          <h4 class="vr-pt-l">Quantos</h4>${chips("n", [[10, "10"], [20, "20"], [50, "50"], [0, "Todos"]], cfg.n)}
          <h4 class="vr-pt-l">Avanço automático</h4>${chips("auto", [[0, "Desligado"], [3, "3 s"], [5, "5 s"], [8, "8 s"]], cfg.auto)}
          <button class="vr-btn block" data-pt-start>Começar</button>`);
        bindTabs(); bindChips(cfg);
        sh.body.querySelector("[data-pt-start]").onclick = () => runFlash(sel);
      } else if (tab === "ram") {
        if (ram.pal !== "*" && !ps.some(p => p.id === ram.pal)) ram.pal = "*";
        sh.set(`${head()}
          <p class="vr-hint">Acesso aleatório: pule para qualquer ponto do palácio sem percorrer do começo. Cada pergunta é cronometrada.</p>
          <h4 class="vr-pt-l">Palácio</h4>${palChips(ram.pal)}
          <h4 class="vr-pt-l">Tipos de pergunta</h4>
          <div class="vr-tabs wrap">${Object.entries(PC.RAM_T).map(([k, n]) => `<button class="vr-tab ${ram.types[k] ? "on" : ""}" data-pt-type="${k}">${n}</button>`).join("")}</div>
          <h4 class="vr-pt-l">Quantas</h4>${chips("n", [[10, "10"], [15, "15"], [30, "30"]], ram.n)}
          <button class="vr-btn block" data-pt-start>Começar</button>`);
        bindTabs(); bindChips(ram);
        sh.body.querySelectorAll("[data-pt-type]").forEach(b => b.onclick = () => { const k = b.dataset.ptType; ram.types[k] = !ram.types[k]; home(); });
        sh.body.querySelector("[data-pt-start]").onclick = () => runRam(selPals(ram.pal));
      } else if (tab === "rodizio") {
        const s = st(), all = VR.Palace ? VR.Palace.list() : [], sug = suggest();
        sh.set(`${head()}
          <p class="vr-hint">Palácio usado num treino descansa antes de receber coisa nova, para as imagens antigas não se misturarem com as novas. Os treinos sugerem sempre o próximo livre.</p>
          <h4 class="vr-pt-l">Descanso</h4>${chips("restHours", [[24, "24 h"], [48, "48 h"], [72, "72 h"], [96, "96 h"]], s.restHours)}
          ${sug ? `<p class="vr-hint ok">Próximo sugerido: <b>${esc(sug.name)}</b>${restLeft(sug) > 0 ? ` (libera em ${fmtH(restLeft(sug))})` : ""}</p>` : ""}
          <div class="vr-list">${all.map(p => {
            const r = s.rest[p.id] || {}, left = restLeft(p), f = stats([p]);
            const state = !p.loci.length ? "vazio" : r.off ? "fora do rodízio" : left > 0 ? `em descanso · faltam ${fmtH(left)}` : "livre";
            return `<div class="vr-li vr-pt-row"><div><b>${esc(p.name)}</b><small>${p.loci.length} lóci · ${f.good} firmes · ${f.bad} fracos · ${f.never} nunca</small><small class="${left > 0 && !r.off ? "warn" : "ok"}">${state}</small></div>
              <button class="vr-btn sm ghost" data-pt-off="${esc(p.id)}">${r.off ? "Voltar ao rodízio" : "Tirar do rodízio"}</button></div>`;
          }).join("") || `<p class="vr-empty">Nenhum palácio.</p>`}</div>`);
        bindTabs(); bindChips(s, () => VR.save());
        sh.body.querySelectorAll("[data-pt-off]").forEach(b => b.onclick = () => { const r = s.rest[b.dataset.ptOff] || (s.rest[b.dataset.ptOff] = { last: 0, off: false }); r.off = !r.off; VR.save(); home(); });
      } else {
        const ready = st().scenes2.filter(x => Date.now() - x.at >= H).slice(-8);
        const wait = st().scenes2.length - ready.length;
        sh.set(`${head()}
          <p class="vr-hint">Recordação tardia: as cenas que você gravou nos lóci (Flash de números ou Arena com palácio) voltam depois de pelo menos 1 hora. Compare com a primeira nota.</p>
          ${ready.length ? `<div class="vr-list">${ready.map(x => `<div class="vr-li" data-pt-scene><span>${esc(x.locus)} <small>· ${esc(x.palName)} · ${x.digits.length} dígitos</small></span><small>${fmtH((Date.now() - x.at) / H)} atrás</small></div>`).join("")}</div>
            <button class="vr-btn block" data-pt-start>Fazer a Prova Real (${ready.length})</button>`
            : `<p class="vr-empty">Nenhuma cena pronta. ${wait ? `${wait} cena(s) ainda esperando completar 1 hora.` : "Faça um Flash de números com palácio na Forja e volte daqui a 1 hora."}</p>`}`);
        bindTabs();
        const b = sh.body.querySelector("[data-pt-start]"); if (b) b.onclick = () => runProva(ready);
      }
    }

    /* ---------- Flash de lóci ---------- */
    function runFlash(sel) {
      const items = sel.flatMap(p => p.loci.map((l, i) => ({ p, l, i }))).filter(x => !cfg.room || (x.l.room || "Geral") === cfg.room);
      const q = PC.flashQueue(items, cfg, st().locStats, Math.random, Date.now());
      if (!q.length) { VR.toast("Nenhum lócus nesse filtro.", "warn"); return; }
      let k = 0, ok = 0, mid = 0;
      const show = rev => {
        clearTimeout(timer);
        const x = q[k], c = PC.card(x.p, x.i, cfg.modo);
        sh.set(`<div class="vr-pt-run"><p class="vr-mono">${k + 1}/${q.length} · ${esc(x.p.name)} ${dot(force(x.p, x.l))}</p>
          <div class="vr-pt-card"><small>${esc(PC.MODOS[cfg.modo])}</small><b>${esc(c.front)}</b>${rev ? `<div class="vr-pt-back">${esc(c.back)}</div>` : ""}</div>
          ${rev ? `<div class="vr-pt-grade"><button class="vr-btn danger" data-pt-g="0">Não sabia</button><button class="vr-btn ghost" data-pt-g="1">Mais ou menos</button><button class="vr-btn" data-pt-g="2">Sabia</button></div>`
            : `<button class="vr-btn block" data-pt-rev>Revelar</button>`}
          <button class="vr-btn ghost sm" data-pt-stop>Parar</button></div>`);
        const r = sh.body.querySelector("[data-pt-rev]"); if (r) r.onclick = () => show(true);
        if (!rev && cfg.auto) timer = setTimeout(() => show(true), cfg.auto * 1000);
        sh.body.querySelectorAll("[data-pt-g]").forEach(b => b.onclick = () => {
          const g = +b.dataset.ptG; PC.gradeLocus(st().locStats, PC.lkey(x.p, x.l), g, Date.now());
          if (g === 2) ok++; else if (g === 1) mid++;
          VR.sfx(g === 2 ? "ok" : g === 1 ? "tick" : "erro"); k++;
          if (k >= q.length) end(); else show(false);
        });
        sh.body.querySelector("[data-pt-stop]").onclick = () => end();
      };
      const end = () => {
        clearTimeout(timer);
        const n = k; if (!n) { home(); return; }
        [...new Set(q.slice(0, n).map(x => x.p.id))].forEach(use);
        const xp = U.clamp(5 + ok * 2 + mid, 5, 50);
        VR.reward({ area: "mente", kind: "flash-loci", txt: `Flash de lóci: ${ok}/${n}`, xp, units: { questions: n, correct: ok } });
        VR.save();
        sh.set(`<div class="vr-pt-run"><h3 class="vr-h3">Flash de lóci</h3><p class="vr-big"><b>${ok}</b>/${n} sabia · ${mid} mais ou menos</p><p class="vr-hint">+${xp} XP. Os que você errou ficam marcados como fracos e voltam primeiro em "Fracos primeiro".</p>
          <button class="vr-btn block" data-pt-again>De novo</button><button class="vr-btn ghost block" data-pt-back>Voltar</button></div>`);
        sh.body.querySelector("[data-pt-again]").onclick = () => runFlash(sel);
        sh.body.querySelector("[data-pt-back]").onclick = () => home();
      };
      show(false);
    }

    /* ---------- Saltos RAM ---------- */
    function runRam(sel) {
      const qs = [];
      for (let i = 0; i < ram.n; i++) { const q = PC.ramQuestion(sel, ram.types, Math.random); if (q) qs.push(q); }
      if (!qs.length) { VR.toast("Não dá para montar perguntas com esses tipos. Ligue outro tipo ou use um palácio maior.", "warn"); return; }
      let k = 0, ok = 0, t0 = 0; const times = [];
      const show = rev => {
        const q = qs[k];
        sh.set(`<div class="vr-pt-run"><p class="vr-mono">Salto ${k + 1}/${qs.length} · ${esc(PC.RAM_T[q.type])} · ${esc(q.p.name)}</p>
          <div class="vr-pt-card"><b data-pt-q>${esc(q.prompt)}</b>${rev ? `<div class="vr-pt-back" data-pt-a>${esc(q.answer)}</div><small class="vr-mono">${(times[k] / 1000).toFixed(1).replace(".", ",")} s</small>` : ""}</div>
          ${rev ? `<div class="vr-pt-grade"><button class="vr-btn danger" data-pt-g="0">Errei</button><button class="vr-btn" data-pt-g="2">Acertei</button></div>` : `<button class="vr-btn block" data-pt-rev>Revelar</button>`}
          <button class="vr-btn ghost sm" data-pt-stop>Parar</button></div>`);
        if (!rev) t0 = performance.now();
        const r = sh.body.querySelector("[data-pt-rev]"); if (r) r.onclick = () => { times[k] = Math.round(performance.now() - t0); show(true); };
        sh.body.querySelectorAll("[data-pt-g]").forEach(b => b.onclick = () => {
          const g = +b.dataset.ptG; if (g) ok++;
          PC.gradeLocus(st().locStats, PC.lkey(q.p, q.p.loci[q.i]), g, Date.now());
          VR.sfx(g ? "ok" : "erro"); k++; if (k >= qs.length) end(); else show(false);
        });
        sh.body.querySelector("[data-pt-stop]").onclick = () => end();
      };
      const end = () => {
        const n = k; if (!n) { home(); return; }
        const m = med(times.slice(0, n)), xp = U.clamp(5 + ok * 2, 5, 45);
        [...new Set(qs.slice(0, n).map(q => q.p.id))].forEach(use);
        VR.reward({ area: "mente", kind: "saltos-ram", txt: `Saltos RAM: ${ok}/${n}`, xp, units: { questions: n, correct: ok } });
        VR.save();
        sh.set(`<div class="vr-pt-run"><h3 class="vr-h3">Saltos RAM</h3><p class="vr-big"><b>${ok}</b>/${n} · mediana ${(m / 1000).toFixed(1).replace(".", ",")} s</p><p class="vr-hint">+${xp} XP. Abaixo de 3 s por salto, o palácio está pronto para listas de prova.</p>
          <button class="vr-btn block" data-pt-again>De novo</button><button class="vr-btn ghost block" data-pt-back>Voltar</button></div>`);
        sh.body.querySelector("[data-pt-again]").onclick = () => runRam(sel);
        sh.body.querySelector("[data-pt-back]").onclick = () => home();
      };
      show(false);
    }

    /* ---------- Prova Real ---------- */
    function runProva(list) {
      let k = 0; const res = [];
      const show = () => {
        const x = list[k];
        sh.set(`<div class="vr-pt-run"><p class="vr-mono">Cena ${k + 1}/${list.length} · ${esc(x.palName)}</p>
          <div class="vr-pt-card"><small>Que dígitos estavam em</small><b>${esc(x.locus)}</b></div>
          <input class="vr-in mono vr-pt-in" data-pt-in inputmode="numeric" autocomplete="off" placeholder="${x.digits.length} dígitos">
          <button class="vr-btn block" data-pt-ok>Conferir</button></div>`);
        const inp = sh.body.querySelector("[data-pt-in]");
        const go = () => { const s = VR.NumsCore ? VR.NumsCore.digitsScore(x.digits, inp.value) : { ok: +(inp.value === x.digits), total: 1 }; res.push(s); k++; if (k >= list.length) end(); else show(); };
        sh.body.querySelector("[data-pt-ok]").onclick = go;
        inp.onkeydown = e => { if (e.key === "Enter") go(); };
        setTimeout(() => inp.focus(), 50);
      };
      const end = () => {
        const ok = res.reduce((a, r) => a + r.ok, 0), tot = res.reduce((a, r) => a + r.total, 0), first = list.reduce((a, x) => a + (x.first || 0), 0);
        const pct = tot ? Math.round(ok / tot * 100) : 0, fp = tot ? Math.round(first / tot * 100) : 0;
        const xp = U.clamp(8 + Math.round(ok / 2), 5, 50);
        VR.reward({ area: "mente", kind: "prova-real", txt: `Prova Real: ${ok}/${tot} dígitos`, xp, units: { questions: tot, correct: ok } });
        const s = st(); list.forEach(x => { const i = s.scenes2.indexOf(x); if (i >= 0) s.scenes2.splice(i, 1); }); VR.save();
        sh.set(`<div class="vr-pt-run"><h3 class="vr-h3">Prova Real</h3><p class="vr-big"><b>${pct}%</b> agora · ${fp}% na primeira vez</p>
          <div class="vr-list">${list.map((x, i) => `<div class="vr-li"><span>${esc(x.locus)}</span><b class="vr-mono">${res[i].ok}/${res[i].total}</b></div>`).join("")}</div>
          <p class="vr-hint">+${xp} XP. ${pct >= fp ? "A cena aguentou o tempo: imagem boa." : "Caiu desde a primeira vez: refaça a cena desses lóci com mais exagero."}</p>
          <button class="vr-btn ghost block" data-pt-back>Voltar</button></div>`);
        sh.body.querySelector("[data-pt-back]").onclick = () => home();
      };
      show();
    }
    home();
    return sh;
  }

  VR.registerPanel("treino-palacios", { title: "Treinos dos Palácios", desc: "Flash de lóci, Saltos RAM, rodízio e Prova Real", icon: "map", group: "mente", open: a => open(a) });
  VR.PalaceTrain = { open, scene, use, suggest, restLeft, force, stats, dot };
})(window.VR);
