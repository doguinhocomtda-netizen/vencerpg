/* VENCERPG — Coliseu: Treino com tempo (Arena v12 do Dojo dentro do jogo)
   Números, Nomes, Rostos e Textos · modos Teste livre, Por tempo e Personalizado ·
   tempo medido por item · retenção em 1 e 7 dias · sessão longa salva a cada 10 s e retomável.
   Estado: VR.ns("arena2", {prefs, hist, run}) · Regras: VR.ArenaCore
   API: VR.Arena2.{open, due, resume} */
(function (VR) {
  "use strict";
  const U = VR.U, esc = U.esc, AC = VR.ArenaCore, DAY = 86400000;
  function st() {
    const s = VR.ns("arena2", { prefs: {}, hist: [], run: null });
    if (!s.prefs) s.prefs = {};
    if (!Array.isArray(s.hist)) s.hist = [];
    return s;
  }
  const cfgOf = d => { const p = st().prefs; p[d] = Object.assign({}, AC.DEF[d], p[d] || {}); return p[d]; };
  const due = () => AC.retentionDue(st().hist, Date.now());
  const sec = ms => (ms / 1000).toFixed(1).replace(".", ",") + " s";
  const clock = ms => { const t = Math.max(0, Math.round(ms / 1000)); return Math.floor(t / 60) + ":" + String(t % 60).padStart(2, "0"); };
  const chips = (g, list, cur) => `<div class="vr-tabs wrap" data-g="${g}">${list.map(([v, n]) => `<button class="vr-tab ${String(cur) === String(v) ? "on" : ""}" data-v="${esc(v)}">${esc(n)}</button>`).join("")}</div>`;

  function randomLook(rng) {
    const Ar = window.Art, pk = a => a[Math.floor(rng() * a.length)];
    if (!Ar || !Ar.HAIRS) return { gender: rng() < 0.5 ? "f" : "m" };
    const gender = rng() < 0.5 ? "f" : "m";
    return { gender, skin: Math.floor(rng() * 6), hair: pk(Ar.HAIRS)[0], hairColor: pk(Ar.HAIRC.slice(0, 10)), eyes: pk(Ar.EYES)[0], eye: Math.floor(rng() * 5), beard: gender === "f" ? "nenhuma" : pk(Ar.BEARDS)[0], colors: { body: pk(Ar.BODYC) }, eq: { body: pk(["camisa", "moletom", "kimono", "terno", "farda"]) } };
  }
  function texts() {
    const lib = (VR.ns("library", {}).poems || []).filter(p => p && p.text).map(p => ({ id: "l:" + p.id, t: p.title, x: p.text }));
    return AC.textSources(lib);
  }
  const textOf = id => { const all = texts(); return all.find(x => x.id === id) || all[0]; };
  const showItem = (disc, it) => disc === "numeros" ? `<div class="vr-a-num">${esc(it)}</div>`
    : disc === "textos" ? `<div class="vr-a-txt">${esc(it)}</div>`
    : `${disc === "rostos" ? `<img class="vr-a-face big" data-a-face alt="">` : ""}<div class="vr-a-name"><b>${esc(it.first)}</b> ${esc(it.last)}</div>`;
  function faces(root, items) {
    if (!VR.lookThumb) return;
    root.querySelectorAll("img[data-a-face]").forEach(img => {
      const it = items[+img.dataset.i || 0]; if (!it || !it.look) return;
      VR.lookThumb(it.look, "head").then(src => { if (src) img.src = src; });
    });
  }
  const TIPS = {
    numeros: ["Use o PAO de 6 dígitos: uma cena por lócus.", "Na revisão, passe rápido pelos grupos firmes e pare só nos que vacilaram."],
    nomes: ["Transforme o sobrenome em imagem (Ferreira → ferreiro) e prenda no primeiro nome.", "Repita o nome em voz baixa ao memorizar: som ajuda."],
    rostos: ["Escolha um traço marcante do rosto e ancore a imagem do nome ali.", "Na prova os rostos vêm embaralhados: o vínculo tem de estar no rosto, não na ordem."],
    textos: ["Uma imagem por verso, encadeadas pela palavra-chave.", "Releia a primeira palavra de cada trecho: ela puxa o resto."]
  };

  let live = null;
  function open(arg) {
    if (live) live.close(true);
    let disc = AC.DISC[arg] ? arg : (st().prefs.last && AC.DISC[st().prefs.last] ? st().prefs.last : "numeros");
    let ticker = 0, mark = 0;
    /* fora da tela não conta como memorização: ao esconder fecha a conta; ao voltar recomeça do zero */
    const onVis = () => { if (document.hidden) { snap(); mark = 0; } else if (R() && R().phase === "mem") mark = Date.now(); };
    const stop = () => { clearInterval(ticker); ticker = 0; document.removeEventListener("visibilitychange", onVis); };
    const sh = VR.sheet({ title: "Treino com tempo", eyebrow: "Coliseu · Arena", full: true, cls: "vr-arena2" });
    const close0 = sh.close;
    sh.close = silent => { snap(); stop(); if (live === sh) live = null; return close0.call(sh, silent); }; // vale também para VR.closeAll (fecha em silêncio)
    live = sh;
    const on = (sel, fn) => { const el = sh.body.querySelector(sel); if (el) el.onclick = fn; };
    const R = () => st().run;

    /* tempo do item corrente e do relógio */
    function tick() { const r = R(); if (!r || r.phase !== "mem" || !mark) return; const n = Date.now(), d = n - mark; mark = n; r.times[r.pos] = (r.times[r.pos] || 0) + d; r.elapsed += d; }
    function snap() { tick(); if (R()) VR.save(); }

    function home() {
      stop(); mark = 0;
      const r = R(), s = st();
      if (r && !r.retOf) {
        sh.set(`<div class="vr-a-resume"><h3 class="vr-h3">Sessão em andamento</h3>
          <p>${esc(AC.DISC[r.disc].n)} · ${esc(AC.MODES[r.mode].n)} · ${r.phase === "mem" ? `memorizando, item ${r.pos + 1} de ${r.items.length}` : "na recordação"} · ${clock(r.elapsed)} usados</p>
          <button class="vr-btn wide" data-a-resume>Continuar de onde parou</button><button class="vr-btn ghost wide" data-a-discard>Descartar</button></div>`);
        on("[data-a-resume]", () => resumeRun());
        on("[data-a-discard]", () => { st().run = null; VR.save(); home(); });
        return;
      }
      if (r && r.retOf) { st().run = null; }
      const c = cfgOf(disc), lim = AC.limitOf(c), dueL = due(), pal = (disc === "numeros" || disc === "nomes") && VR.PalaceTrain ? VR.PalaceTrain.suggest() : null;
      const palOpts = !pal ? [] : [[pal.id, "Usar " + pal.name + (VR.PalaceTrain.restLeft(pal) > 0 ? " (descansando)" : " (sugerido)")]].concat((VR.Palace ? VR.Palace.list() : []).filter(p => p.loci.length && p.id !== pal.id).map(p => [p.id, p.name + (VR.PalaceTrain.restLeft(p) > 0 ? " (descansando)" : "")]));
      const nOpts = { numeros: [[20, "20"], [40, "40"], [80, "80"], [200, "200"], [500, "500"]], nomes: [[5, "5"], [10, "10"], [15, "15"], [20, "20"], [30, "30"]], rostos: [[5, "5"], [8, "8"], [15, "15"], [30, "30"]], textos: [[0, "Inteiro"], [30, "30 palavras"], [60, "60"], [120, "120"]] }[disc];
      const recent = s.hist.filter(h => h.disc === disc).slice(-5).reverse();
      sh.set(`${dueL.length ? `<div class="vr-a-due"><h3 class="vr-h3">Provas de retenção <span class="vr-pill gold">${dueL.length}</span></h3><p class="vr-hint">Sem rever: só recordar o que você memorizou ${dueL.length === 1 ? "naquela prova" : "naquelas provas"}.</p>
          ${dueL.map(d => { const h = s.hist.find(x => x.id === d.id); return `<button class="vr-li vr-a-retb" data-a-ret="${esc(d.id)}:${d.day}"><b>${esc(AC.DISC[h.disc].n)} · dia ${d.day}</b><small>prova de ${U.fmtDate ? U.fmtDate(h.at) : new Date(h.at).toLocaleDateString("pt-BR")} · na hora: ${Math.round(h.acc * 100)}%</small></button>`; }).join("")}</div>` : ""}
        <div class="vr-tabs wrap">${Object.entries(AC.DISC).map(([k, v]) => `<button class="vr-tab ${k === disc ? "on" : ""}" data-a-disc="${k}">${v.n}</button>`).join("")}</div>
        <p class="vr-hint">${esc(AC.DISC[disc].desc)}</p>
        <h4 class="vr-n-l">Predefinições</h4><div class="vr-tabs wrap">${AC.PRESETS[disc].map((p, i) => `<button class="vr-tab" data-a-preset="${i}">${esc(p.l)}</button>`).join("")}</div>
        <h4 class="vr-n-l">Modo</h4>${chips("mode", Object.entries(AC.MODES).map(([k, v]) => [k, v.n]), c.mode)}
        <p class="vr-hint">${esc(AC.MODES[c.mode].d)}</p>
        ${c.mode !== "tempo" ? `<h4 class="vr-n-l">${disc === "textos" ? "Tamanho" : "Quantidade"} ${disc === "numeros" ? "(dígitos)" : ""}</h4>${chips("n", nOpts, c.n)}` : ""}
        ${c.mode !== "livre" ? `<h4 class="vr-n-l">Tempo de memorização</h4>${chips("t", [[1, "1 min"], [2, "2 min"], [5, "5 min"], [10, "10 min"], [15, "15 min"], [30, "30 min"], [60, "60 min"]], c.t)}` : ""}
        ${disc === "numeros" ? `<h4 class="vr-n-l">Dígitos por item</h4>${chips("g", [[2, "2"], [3, "3"], [4, "4"], [6, "6 · PAO"]], c.g)}` : ""}
        ${disc === "textos" ? `<h4 class="vr-n-l">Texto</h4>${chips("src", texts().map(x => [x.id, x.t]), c.src)}<h4 class="vr-n-l">Trechos</h4>${chips("chunk", [["linha", "Por linha"], [5, "5 palavras"], [10, "10 palavras"]], c.chunk)}` : ""}
        ${palOpts.length ? `<h4 class="vr-n-l">Palácio</h4>${chips("pal", palOpts.concat([["", "Sem palácio"]]), palOpts.some(o => o[0] === c.pal) ? c.pal : "")}` : ""}
        <p class="vr-hint ok">${c.mode === "livre" ? "Sem limite: o jogo mede quanto tempo você passa em cada item." : c.mode === "tempo" ? `${c.t} min para memorizar o máximo que conseguir.` : `${disc === "textos" && !+c.n ? "Texto inteiro" : c.n + " " + AC.DISC[disc].unit} em ${c.t} min.`}${lim.ms && lim.ms >= 15 * 60000 ? " Sessão longa: se o app fechar, ela continua de onde parou." : ""}</p>
        <button class="vr-btn big wide" data-a-start>Começar</button>
        ${recent.length ? `<h3 class="vr-h3">Últimas</h3><div class="vr-list">${recent.map(h => `<div class="vr-li"><span>${new Date(h.at).toLocaleDateString("pt-BR")} · ${esc(AC.MODES[h.mode].n)}</span><span class="vr-mono">${h.ok}/${h.total} · ${Math.round(h.acc * 100)}%${h.ret && h.ret[1] ? ` · d1 ${Math.round(h.ret[1].acc * 100)}%` : ""}${h.ret && h.ret[7] ? ` · d7 ${Math.round(h.ret[7].acc * 100)}%` : ""}</span></div>`).join("")}</div>` : ""}`);
      sh.body.querySelectorAll("[data-a-disc]").forEach(b => b.onclick = () => { disc = b.dataset.aDisc; st().prefs.last = disc; VR.save(); home(); });
      sh.body.querySelectorAll("[data-a-preset]").forEach(b => b.onclick = () => { const p = AC.PRESETS[disc][+b.dataset.aPreset]; Object.assign(cfgOf(disc), { mode: p.mode, t: p.t }, p.n != null ? { n: p.n } : {}); VR.save(); home(); });
      sh.body.querySelectorAll("[data-g]").forEach(g => g.querySelectorAll("[data-v]").forEach(b => b.onclick = () => { const k = g.dataset.g, v = b.dataset.v; cfgOf(disc)[k] = k !== "pal" && k !== "src" && /^\d+$/.test(v) ? +v : v; VR.save(); home(); }));
      sh.body.querySelectorAll("[data-a-ret]").forEach(b => b.onclick = () => { const [id, day] = b.dataset.aRet.split(":"); startRet(id, +day); });
      on("[data-a-start]", start);
    }

    function start() {
      const c = Object.assign({}, cfgOf(disc)), lim = AC.limitOf(c), rng = Math.random;
      const ctx = { randomLook };
      if (disc === "textos") { const t = textOf(c.src); ctx.text = t.x; c.srcTitle = t.t; }
      if (disc === "numeros" && c.mode !== "tempo") ctx.count = Math.max(1, Math.ceil((+c.n || 40) / (+c.g || 2)));
      const items = AC.gen(disc, c, rng, ctx);
      if (!items.length) { VR.toast("Esse texto está vazio.", "warn"); return; }
      let pal = null;
      if ((disc === "numeros" || disc === "nomes") && c.pal && VR.Palace) { const p = VR.Palace.get(c.pal); if (p && p.loci.length) pal = { id: p.id, name: p.name, loci: p.loci.map(l => l.name + (l.room ? " (" + l.room + ")" : "")) }; }
      st().prefs.last = disc;
      st().run = { id: "ar" + Date.now().toString(36), at: Date.now(), disc, mode: c.mode, cfg: c, limitMs: lim.ms, items, times: items.map(() => 0), pos: 0, maxSeen: 0, elapsed: 0, phase: "mem", answers: [], recMs: 0, pal };
      VR.save(); memorize();
    }
    function startRet(id, day) {
      const h = st().hist.find(x => x.id === id); if (!h) return home();
      st().run = { id: "rt" + Date.now().toString(36), at: Date.now(), disc: h.disc, mode: h.mode, cfg: h.cfg || {}, items: h.items, times: h.times || [], pos: 0, maxSeen: h.items.length - 1, elapsed: 0, phase: "rec", answers: [], retOf: id, retDay: day };
      VR.save(); recall();
    }

    /* ---------- memorizar ---------- */
    function memorize() {
      const r = R(); if (!r) return home();
      stop(); mark = Date.now();
      document.addEventListener("visibilitychange", onVis);
      let n10 = 0;
      ticker = setInterval(() => {
        tick(); const c = sh.body.querySelector("[data-a-clock]");
        if (c) c.textContent = r.limitMs ? clock(r.limitMs - r.elapsed) : clock(r.elapsed);
        if (++n10 >= 10) { n10 = 0; VR.save(); }
        if (r.limitMs && r.elapsed >= r.limitMs) { VR.toast("Tempo! Agora recorde.", "warn"); toRecall(); }
      }, 1000);
      draw();
    }
    function draw() {
      const r = R(), it = r.items[r.pos], open_ = r.mode === "tempo" && r.disc !== "textos";
      const total = open_ ? "∞" : r.items.length;
      sh.set(`<div class="vr-a-run">
        <div class="vr-row between"><span class="vr-mono" data-a-pos>${r.pos + 1}/${total}</span><span class="vr-a-clock" data-a-clock>${r.limitMs ? clock(r.limitMs - r.elapsed) : clock(r.elapsed)}</span></div>
        ${r.pal && r.pal.loci[r.pos] ? `<p class="vr-n-loc">${esc(r.pal.loci[r.pos])}</p>` : ""}
        <div class="vr-a-item">${showItem(r.disc, it).replace("data-a-face", `data-a-face data-i="${r.pos}"`)}</div>
        <p class="vr-hint vr-a-dw">${r.times[r.pos] ? "Já passou " + sec(r.times[r.pos]) + " aqui" : "&nbsp;"}</p>
        <div class="vr-a-nav"><button class="vr-btn ghost" data-a-prev ${r.pos === 0 ? "disabled" : ""}>◀</button><button class="vr-btn" data-a-next ${!open_ && r.pos >= r.items.length - 1 ? "disabled" : ""}>▶</button></div>
        <button class="vr-btn wide" data-a-done>Pronto, recordar</button></div>`);
      faces(sh.body, r.items);
      on("[data-a-prev]", () => go(-1)); on("[data-a-next]", () => go(1)); on("[data-a-done]", toRecall);
    }
    function go(d) {
      const r = R(); tick();
      const np = r.pos + d;
      if (np < 0) return;
      if (np >= r.items.length) {
        if (!(r.mode === "tempo" && r.disc !== "textos")) return;
        const more = AC.gen(r.disc, Object.assign({}, r.cfg, { mode: "tempo" }), Math.random, { randomLook, used: r.items });
        r.items.push(...more); r.times.push(...more.map(() => 0));
      }
      r.pos = np; r.maxSeen = Math.max(r.maxSeen, np); VR.save(); draw();
    }
    sh.el.addEventListener("keydown", e => {
      const r = R(); if (!r || r.phase !== "mem" || e.target.tagName === "INPUT") return;
      if (e.key === "ArrowRight") { e.preventDefault(); go(1); } else if (e.key === "ArrowLeft") { e.preventDefault(); go(-1); }
    });
    function toRecall() {
      const r = R(); tick(); stop(); mark = 0;
      if (r.mode === "tempo" && r.disc !== "textos") { r.items = r.items.slice(0, r.maxSeen + 1); r.times = r.times.slice(0, r.maxSeen + 1); }
      r.phase = "rec"; r.recAt = Date.now(); VR.save(); recall();
    }

    /* ---------- recordar ---------- */
    function recall() {
      const r = R(); stop(); if (!r.recAt) r.recAt = Date.now();
      const idx = r.items.map((_, i) => i);
      if (r.disc === "rostos") for (let i = idx.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [idx[i], idx[j]] = [idx[j], idx[i]]; }
      const field = i => r.disc === "textos" ? `<textarea class="vr-in" rows="2" data-a-ans="${i}">${esc(r.answers[i] || "")}</textarea>`
        : `<input class="vr-in ${r.disc === "numeros" ? "mono" : ""}" data-a-ans="${i}" value="${esc(r.answers[i] || "")}" ${r.disc === "numeros" ? `inputmode="numeric" maxlength="${r.items[i].length}"` : ""} autocomplete="off">`;
      sh.set(`<div class="vr-a-run"><h3 class="vr-h3">${r.retOf ? `Retenção · dia ${r.retDay}` : "Recordar"}</h3>
        <p class="vr-hint">${r.disc === "rostos" ? "Os rostos vêm embaralhados: escreva nome e sobrenome de cada um." : r.disc === "textos" ? "Escreva cada trecho, na ordem." : "Na ordem. Deixe em branco o que não lembrar."}</p>
        <div class="vr-a-rec ${r.disc}">${idx.map(i => `<label class="vr-a-ri"><span class="n">${r.disc === "rostos" ? `<img class="vr-a-face" data-a-face data-i="${i}" alt="">` : i + 1}${r.pal && r.pal.loci[i] ? `<small>${esc(r.pal.loci[i])}</small>` : ""}</span>${field(i)}</label>`).join("")}</div>
        <button class="vr-btn wide" data-a-check>Conferir</button></div>`);
      faces(sh.body, r.items);
      sh.body.querySelectorAll("[data-a-ans]").forEach(i => i.oninput = () => { r.answers[+i.dataset.aAns] = i.value; });
      on("[data-a-check]", finish);
    }

    /* ---------- resultado ---------- */
    function finish() {
      const r = R();
      sh.body.querySelectorAll("[data-a-ans]").forEach(i => { r.answers[+i.dataset.aAns] = i.value; });
      const sc = AC.score(r.disc, r.items, r.answers), recMs = Date.now() - (r.recAt || Date.now());
      const s = st(); st().run = null;
      if (r.retOf) {
        const h = s.hist.find(x => x.id === r.retOf);
        if (h) { h.ret = h.ret || {}; h.ret[r.retDay] = { at: Date.now(), ok: sc.ok, total: sc.total, acc: sc.acc }; }
        const xp = U.clamp(8 + Math.round(sc.acc * 20), 5, 40);
        VR.reward({ area: "mente", kind: "arena-retencao", txt: `Retenção dia ${r.retDay}: ${Math.round(sc.acc * 100)}%`, xp, units: { questions: sc.total, correct: sc.ok } });
        VR.save();
        sh.set(`<div class="vr-a-run"><h3 class="vr-h3">Retenção · dia ${r.retDay}</h3>
          <p class="vr-big"><b>${Math.round(sc.acc * 100)}%</b> agora · ${h ? Math.round(h.acc * 100) : 0}% na hora</p>
          <p class="vr-hint">+${xp} XP. ${h && sc.acc >= h.acc * 0.8 ? "Ficou: as imagens seguraram." : "Caiu bastante: reforce as cenas e revise no dia seguinte à prova."}</p>
          ${resList(r, sc)}<button class="vr-btn ghost wide" data-a-back>Voltar</button></div>`);
        on("[data-a-back]", home); return;
      }
      const n = r.items.length, memT = r.times.reduce((a, b) => a + b, 0), avg = n ? memT / n : 0;
      const h = { id: r.id, at: r.at, disc: r.disc, mode: r.mode, cfg: r.cfg, items: r.items, times: r.times, ok: sc.ok, total: sc.total, acc: sc.acc, memMs: r.elapsed, recMs, avgMs: Math.round(avg), ret: {} };
      s.hist.push(h); if (s.hist.length > 30) s.hist.splice(0, s.hist.length - 30);
      if (r.pal && r.disc === "numeros" && VR.PalaceTrain) {
        r.items.forEach((g, i) => { if (r.pal.loci[i]) VR.PalaceTrain.scene(r.pal.id, r.pal.loci[i].replace(/ \(.*\)$/, ""), g, sc.res[i] ? Math.round(sc.res[i].c * g.length) : 0); });
        VR.PalaceTrain.use(r.pal.id);
      } else if (r.pal && VR.PalaceTrain) VR.PalaceTrain.use(r.pal.id);
      const xp = U.clamp(5 + Math.round(sc.ok / (r.disc === "numeros" ? 4 : r.disc === "textos" ? 3 : 1)), 5, 60);
      VR.reward({ area: "mente", kind: "arena-" + r.disc, txt: `${AC.DISC[r.disc].n}: ${sc.ok}/${sc.total}`, xp, units: { questions: sc.total, correct: sc.ok } });
      VR.save();
      const slow = AC.slowest(r.times, r.items, 5), lbl = it => r.disc === "numeros" || r.disc === "textos" ? String(it).slice(0, 40) : it.first + " " + it.last;
      const tip = TIPS[r.disc][sc.acc >= 0.9 ? 1 : 0];
      sh.set(`<div class="vr-a-run"><h3 class="vr-h3">${esc(AC.DISC[r.disc].n)} · ${esc(AC.MODES[r.mode].n)}</h3>
        <div class="vr-stats sm"><div><b>${Math.round(sc.acc * 100)}%</b><small>acerto (${sc.ok}/${sc.total})</small></div><div><b>${sec(avg)}</b><small>por item</small></div><div><b>${clock(r.elapsed)}</b><small>memorizando</small></div><div><b>${clock(recMs)}</b><small>recordando</small></div></div>
        ${slow.length ? `<h4 class="vr-n-l">Itens em que você mais demorou</h4><div class="vr-list">${slow.map(x => `<div class="vr-li"><span>${x.i + 1}. ${esc(lbl(x.item))}</span><small class="vr-mono">${sec(x.ms)}</small></div>`).join("")}</div>` : ""}
        <p class="vr-hint">Dica: ${esc(tip)}</p>
        <h4 class="vr-n-l">Como foi?</h4>${chips("self", [["fracas", "Imagens fracas"], ["ordem", "Me perdi na ordem"], ["pressa", "Fui rápido demais"], ["ok", "Foi bem"]], "")}
        <p class="vr-hint ok">+${xp} XP. Retenção: amanhã e daqui a 7 dias esta prova volta, sem rever.</p>
        ${resList(r, sc)}
        <button class="vr-btn wide" data-a-again>De novo</button><button class="vr-btn ghost wide" data-a-back>Voltar</button></div>`);
      sh.body.querySelectorAll('[data-g="self"] [data-v]').forEach(b => b.onclick = () => { h.self = b.dataset.v; VR.save(); sh.body.querySelectorAll('[data-g="self"] [data-v]').forEach(x => x.classList.toggle("on", x === b)); });
      on("[data-a-again]", () => { disc = r.disc; start(); });
      on("[data-a-back]", home);
    }
    function resList(r, sc) {
      return `<details class="vr-a-det"><summary>Ver item por item</summary><div class="vr-list">${sc.res.map((x, i) => `<div class="vr-li ${x.c >= 1 ? "" : "bad"}"><span>${i + 1}. ${esc(x.exp)}</span><small>${esc(x.got || "—")}</small></div>`).join("")}</div></details>`;
    }

    function resumeRun() {
      const r = R(); if (!r) return home();
      disc = r.disc;
      if (r.phase === "mem") memorize(); else recall();
    }
    sh._resume = resumeRun;
    home();
    return sh;
  }
  function resume() {
    const r = st().run; if (!r) return open();
    const sh = live || open(r.disc);
    sh._resume();
    return sh;
  }

  VR.registerPanel("arena2", { title: "Treino com tempo", desc: "Números, nomes, rostos e textos com tempo por item e retenção", icon: "crystal", group: "mente", open: a => open(a) });
  VR.Arena2 = { open, due, resume };
})(window.VR);
