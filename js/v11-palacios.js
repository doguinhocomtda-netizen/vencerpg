/* ==========================================================================
   Dojo da Memória v11 — Flash de lóci + força de cada lócus
   Revisa os lóci um por um (número → lócus, lócus → número, próximo lócus,
   cômodo), com autoavaliação, modo automático e foco nos fracos.
   lucide-names: zap, eye, check, x, minus, play, pause, rotate-ccw, shuffle, footprints, flame, list-ordered, arrow-left, map-pin
   ========================================================================== */
const PalFlash = (() => {
  const S = () => { const s = Store.s; s.locStats = s.locStats || {}; return s.locStats; };
  const lkey = (p, loc) => `${p.id}|${loc.room || "Geral"}|${loc.name}`;
  const statOf = (p, loc) => S()[lkey(p, loc)] || null;
  // força 0..1: acertos recentes valem mais; sem treino = null
  function forca(st) {
    if (!st || !st.n) return null;
    const base = (st.ok + st.mid * 0.5) / st.n;
    const dias = (Date.now() - (st.last || 0)) / 864e5;
    return Math.max(0, Math.min(1, base * Math.pow(0.97, Math.max(0, dias - 3))));
  }
  const cor = f => f == null ? "none" : f >= 0.8 ? "good" : f >= 0.5 ? "mid" : "bad";

  const MODOS = {
    num: { n: "Número → lócus", d: "Vê #12, lembra o lócus." },
    loc: { n: "Lócus → número", d: "Vê o lócus, lembra a posição." },
    prox: { n: "Lócus → próximo", d: "Vê um lócus, lembra o seguinte (caminhada)." },
    room: { n: "Lócus → cômodo", d: "Vê o lócus, lembra em que cômodo fica." }
  };
  const ORDENS = { seq: "Na ordem", rnd: "Aleatório", rev: "De trás pra frente", fracos: "Só os fracos primeiro" };
  const cfg = { pal: "", room: "", modo: "num", ordem: "rnd", n: 20, auto: 0 };
  let run = null, host = null, view = null;

  const pals = () => Store.s.palaces.filter(p => p.loci.length);

  function setup(body, v) {
    host = body; view = v;
    const ps = pals();
    if (!ps.length) { body.innerHTML = `<div class="card pf-empty"><h3>Nenhum lócus para revisar</h3><p class="muted">Cadastre lóci em "Gerenciar Palácios" e volte aqui.</p></div>`; return; }
    if (!ps.some(p => p.id === cfg.pal) && cfg.pal !== "*") cfg.pal = ps[0].id;
    const sel = cfg.pal === "*" ? ps : ps.filter(p => p.id === cfg.pal);
    const rooms = [...new Set(sel.flatMap(p => p.loci.map(l => l.room || "Geral")))];
    if (cfg.room && !rooms.includes(cfg.room)) cfg.room = "";
    const all = sel.flatMap(p => p.loci.map((l, i) => ({ p, l, i })));
    const fr = all.map(x => forca(statOf(x.p, x.l)));
    const nunca = fr.filter(f => f == null).length, fracos = fr.filter(f => f != null && f < 0.5).length;
    const fortes = fr.filter(f => f != null && f >= 0.8).length;
    body.innerHTML = `
      <div class="card pf-setup">
        <div class="pf-head"><div><h3>⚡ Flash de lóci</h3><p class="muted">Revise cada lócus num cartão rápido. Toque para revelar e diga se sabia. Os fracos voltam mais vezes.</p></div></div>
        <div class="pf-stats"><span class="pf-st good"><b>${fortes}</b> firmes</span><span class="pf-st bad"><b>${fracos}</b> fracos</span><span class="pf-st none"><b>${nunca}</b> nunca revisados</span><span class="pf-st"><b>${all.length}</b> lóci</span></div>
        <label class="pf-lbl">Palácio</label>
        <div class="pf-chips" data-g="pal">${ps.length > 1 ? `<button data-v="*" class="${cfg.pal === "*" ? "on" : ""}">Todos</button>` : ""}${ps.map(p => `<button data-v="${U.esc(p.id)}" class="${cfg.pal === p.id ? "on" : ""}">${U.esc(p.name)} <small>${p.loci.length}</small></button>`).join("")}</div>
        ${rooms.length > 1 ? `<label class="pf-lbl">Cômodo</label><div class="pf-chips" data-g="room"><button data-v="" class="${!cfg.room ? "on" : ""}">Todos</button>${rooms.map(r => `<button data-v="${U.esc(r)}" class="${cfg.room === r ? "on" : ""}">${U.esc(r)}</button>`).join("")}</div>` : ""}
        <label class="pf-lbl">O que aparece no cartão</label>
        <div class="pf-chips" data-g="modo">${Object.entries(MODOS).map(([k, m]) => `<button data-v="${k}" class="${cfg.modo === k ? "on" : ""}" title="${U.esc(m.d)}">${m.n}</button>`).join("")}</div>
        <label class="pf-lbl">Ordem</label>
        <div class="pf-chips" data-g="ordem">${Object.entries(ORDENS).map(([k, n]) => `<button data-v="${k}" class="${cfg.ordem === k ? "on" : ""}">${n}</button>`).join("")}</div>
        <label class="pf-lbl">Quantos cartões</label>
        <div class="pf-chips" data-g="n">${[10, 20, 40, 0].map(n => `<button data-v="${n}" class="${cfg.n === n ? "on" : ""}">${n || "Todos"}</button>`).join("")}</div>
        <label class="pf-lbl">Revelar sozinho (passeio)</label>
        <div class="pf-chips" data-g="auto">${[0, 2, 3, 5].map(n => `<button data-v="${n}" class="${cfg.auto === n ? "on" : ""}">${n ? n + " s" : "Não, eu toco"}</button>`).join("")}</div>
        <button type="button" class="btn btn-primary btn-lg pf-go" data-go><i data-lucide="zap"></i> Começar flash</button>
      </div>
      ${heat(sel)}`;
    body.querySelectorAll("[data-g] button").forEach(b => b.onclick = () => {
      const g = b.parentNode.dataset.g, v = b.dataset.v;
      cfg[g] = ["n", "auto"].includes(g) ? +v : v; setup(body, view);
      U.icons(body);
    });
    body.querySelector("[data-go]").onclick = () => start();
    body.querySelectorAll("[data-heat]").forEach(b => b.onclick = () => { const [pid, i] = b.dataset.heat.split("|"); const p = Store.s.palaces.find(x => x.id === pid); if (p) start([{ p, l: p.loci[+i], i: +i }]); });
    U.icons(body);
  }

  function heat(sel) {
    return `<div class="card pf-heat"><h3>Mapa de força</h3><p class="muted">Cada quadrado é um lócus, na ordem do trajeto. Toque num para revisá-lo.</p>
      ${sel.map(p => `<div class="pf-heat-p"><b>${U.esc(p.name)}</b><div class="pf-grid">${p.loci.map((l, i) => { const f = forca(statOf(p, l)); return `<button class="pf-cell ${cor(f)}" data-heat="${U.esc(p.id)}|${i}" title="#${i + 1} ${U.esc(l.name)} · ${U.esc(l.room || "")}${f == null ? " · nunca revisado" : ` · ${Math.round(f * 100)}%`}">${i + 1}</button>`; }).join("")}</div></div>`).join("")}
      <div class="pf-leg"><span class="pf-cell good"></span> firme <span class="pf-cell mid"></span> médio <span class="pf-cell bad"></span> fraco <span class="pf-cell none"></span> nunca</div></div>`;
  }

  function baralho() {
    const ps = cfg.pal === "*" ? pals() : pals().filter(p => p.id === cfg.pal);
    let it = ps.flatMap(p => p.loci.map((l, i) => ({ p, l, i }))).filter(x => !cfg.room || (x.l.room || "Geral") === cfg.room);
    if (cfg.modo === "prox") it = it.filter(x => x.i < x.p.loci.length - 1);
    const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    if (cfg.ordem === "rnd") shuffle(it);
    else if (cfg.ordem === "rev") it.reverse();
    else if (cfg.ordem === "fracos") it = shuffle(it).sort((a, b) => (forca(statOf(a.p, a.l)) ?? -1) - (forca(statOf(b.p, b.l)) ?? -1));
    return cfg.n ? it.slice(0, cfg.n) : it;
  }

  function start(lista) {
    const deck = lista || baralho();
    if (!deck.length) return U.toast("Nenhum lócus com esse filtro.");
    run = { deck, i: 0, res: [], t0: Date.now(), shown: 0, paused: false };
    card();
  }

  function faces(x) {
    const nm = U.esc(x.l.name), rm = U.esc(x.l.room || "Geral"), num = `#${x.i + 1}`;
    if (cfg.modo === "loc") return [`<div class="pf-big">${nm}</div><div class="pf-sub">${rm} · ${U.esc(x.p.name)}</div>`, `<div class="pf-big num">${num}</div>`];
    if (cfg.modo === "prox") { const n = x.p.loci[x.i + 1]; return [`<div class="pf-sub">${num} · ${rm}</div><div class="pf-big">${nm}</div><div class="pf-q">E o próximo?</div>`, `<div class="pf-big">${U.esc(n.name)}</div><div class="pf-sub">#${x.i + 2} · ${U.esc(n.room || "Geral")}</div>`]; }
    if (cfg.modo === "room") return [`<div class="pf-big">${nm}</div><div class="pf-q">Em que cômodo?</div>`, `<div class="pf-big">${rm}</div><div class="pf-sub">${num}</div>`];
    return [`<div class="pf-big num">${num}</div><div class="pf-sub">${U.esc(x.p.name)}</div>`, `<div class="pf-big">${nm}</div><div class="pf-sub">${rm}</div>`];
  }

  function card() {
    clearTimeout(run && run.tm);
    if (!host || !host.isConnected) return;
    if (run.i >= run.deck.length) return fim();
    const x = run.deck[run.i], [fr, bk] = faces(x), st = statOf(x.p, x.l), f = forca(st);
    run.shown = Date.now(); run.rev = false;
    host.innerHTML = `<div class="pf-run">
      <div class="pf-top"><button class="btn btn-sm" data-sair><i data-lucide="arrow-left"></i> Sair</button><span class="pf-count">${run.i + 1}/${run.deck.length}</span>${cfg.auto ? `<button class="btn btn-sm" data-pause><i data-lucide="${run.paused ? "play" : "pause"}"></i></button>` : "<span></span>"}</div>
      <div class="pf-bar"><i style="width:${run.i / run.deck.length * 100}%"></i></div>
      <button class="pf-card" data-flip><span class="pf-dot ${cor(f)}" title="força"></span><div class="pf-front">${fr}</div><div class="pf-back" hidden>${bk}</div><div class="pf-hint">Toque para revelar · espaço</div></button>
      <div class="pf-grade" hidden><button class="pf-g bad" data-g="0"><i data-lucide="x"></i>Errei<small>1</small></button><button class="pf-g mid" data-g="1"><i data-lucide="minus"></i>Hesitei<small>2</small></button><button class="pf-g good" data-g="2"><i data-lucide="check"></i>Sabia<small>3</small></button></div>
    </div>`;
    U.icons(host);
    if (run.i === 0 || !run.seen) { run.seen = 1; host.scrollIntoView({ block: "start", behavior: "smooth" }); }
    host.querySelector("[data-flip]").onclick = reveal;
    host.querySelector("[data-sair]").onclick = () => { run.i = run.deck.length; run.res.length ? fim() : setup(host, view); };
    const pz = host.querySelector("[data-pause]"); if (pz) pz.onclick = () => { run.paused = !run.paused; card(); };
    host.querySelectorAll("[data-g]").forEach(b => b.onclick = () => grade(+b.dataset.g));
    if (cfg.auto && !run.paused) run.tm = setTimeout(() => { reveal(); run.tm = setTimeout(() => run.rev && grade(2, true), Math.max(1500, cfg.auto * 700)); }, cfg.auto * 1000);
  }
  function reveal() {
    if (!run || run.rev) return;
    run.rev = true; run.ms = Date.now() - run.shown;
    host.querySelector(".pf-back").hidden = false; host.querySelector(".pf-hint").hidden = true;
    host.querySelector(".pf-card").classList.add("rev"); host.querySelector(".pf-grade").hidden = false;
  }
  function grade(g, auto) {
    if (!run || !run.rev) return;
    clearTimeout(run.tm);
    const x = run.deck[run.i], k = lkey(x.p, x.l), st = S()[k] || (S()[k] = { n: 0, ok: 0, mid: 0, bad: 0, last: 0, ms: 0 });
    if (!auto) { st.n++; st[["bad", "mid", "ok"][g]]++; st.last = Date.now(); st.ms = Math.round((st.ms || run.ms) * 0.6 + run.ms * 0.4); }
    run.res.push({ x, g, ms: run.ms, auto });
    // errou: o cartão volta 3 posições depois (uma vez)
    if (g === 0 && !x.again) run.deck.splice(Math.min(run.deck.length, run.i + 4), 0, { ...x, again: true });
    run.i++; Store.save(); card();
  }
  function fim() {
    clearTimeout(run.tm);
    const r = run.res.filter(z => !z.auto && !z.x.again), aval = r.length;
    const ok = r.filter(z => z.g === 2).length, mid = r.filter(z => z.g === 1).length;
    const acc = aval ? (ok + mid * 0.5) / aval : null;
    const tempo = Math.round((Date.now() - run.t0) / 1000);
    const errados = [...new Map(run.res.filter(z => z.g === 0).map(z => [lkey(z.x.p, z.x.l), z.x])).values()];
    if (aval >= 5) {
      Store.logSession("palace", { summary: `Flash de lóci · ${aval} cartões · ${Math.round(acc * 100)}%`, acc });
    }
    host.innerHTML = `<div class="card pf-end"><h3>${acc == null ? "Passeio concluído" : acc >= 0.85 ? "🔥 Palácio firme!" : acc >= 0.6 ? "Bom treino" : "Esses lóci precisam de reforço"}</h3>
      <div class="pf-stats"><span class="pf-st good"><b>${ok}</b> sabia</span><span class="pf-st mid"><b>${mid}</b> hesitei</span><span class="pf-st bad"><b>${aval - ok - mid}</b> errei</span><span class="pf-st"><b>${tempo}s</b> tempo</span></div>
      ${errados.length ? `<p class="muted">Para fixar: reveja o trajeto até eles e exagere a imagem de cada um (tamanho, cor, som).</p><ul class="pf-err">${errados.map(x => `<li><b>#${x.i + 1}</b> ${U.esc(x.l.name)} <small>${U.esc(x.l.room || "")} · ${U.esc(x.p.name)}</small></li>`).join("")}</ul>` : ""}
      ${aval && aval < 5 ? `<p class="muted">A partir de 5 cartões avaliados o treino vale XP na Jornada.</p>` : ""}
      <div class="row pf-end-btns">${errados.length ? `<button class="btn btn-primary" data-err><i data-lucide="rotate-ccw"></i> Refazer os errados</button>` : ""}<button class="btn" data-de><i data-lucide="shuffle"></i> Novo flash</button></div></div>`;
    U.icons(host);
    const e = host.querySelector("[data-err]"); if (e) e.onclick = () => start(errados.map(x => ({ p: x.p, l: x.l, i: x.i })));
    host.querySelector("[data-de]").onclick = () => setup(host, view);
    run = null;
  }

  document.addEventListener("keydown", ev => {
    if (!run || !host || !host.isConnected || /INPUT|TEXTAREA|SELECT/.test(ev.target.tagName)) return;
    if (ev.key === " " || ev.key === "Enter") { ev.preventDefault(); run.rev ? grade(2) : reveal(); }
    else if (run.rev && ["1", "2", "3"].includes(ev.key)) grade(+ev.key - 1);
  });

  /* ---------- integração com a tela "Meus Palácios" ---------- */
  const V = Views.palaces;
  const prevDraw = V.draw;
  V.draw = function () {
    prevDraw.apply(this, arguments);
    const tabs = this.el.querySelector(".tabs");
    if (tabs && !tabs.querySelector('[data-tab="flash"]')) {
      const b = document.createElement("button"); b.type = "button"; b.className = "tab-btn" + (this.tab === "flash" ? " active" : ""); b.dataset.tab = "flash";
      b.innerHTML = `<i data-lucide="eye"></i> Flash de lóci`;
      tabs.insertBefore(b, tabs.children[1] || null);
      b.onclick = () => { this.tab = "flash"; this.draw(); };
      if (this.tab === "flash") tabs.querySelectorAll(".tab-btn").forEach(x => x.classList.toggle("active", x === b));
    }
    if (this.tab === "flash") setup(this.el.querySelector("#palTabBody"), this);
    const ac = tabs && tabs.querySelector(".active"); if (ac && tabs.scrollWidth > tabs.clientWidth) tabs.scrollLeft = ac.offsetLeft - 16;
    U.icons(this.el);
  };
  // "else renderRotation" do draw original não deve rodar para a aba flash
  const prevRot = V.renderRotation;
  V.renderRotation = function (body) { if (this.tab === "flash") return; return prevRot.apply(this, arguments); };

  // força em cada linha de lócus + atalho de flash no palácio aberto
  const prevDet = V.renderPalaceDetail;
  V.renderPalaceDetail = function (body) {
    const r = prevDet.apply(this, arguments);
    const p = Store.s.palaces.find(x => x.id === this.selectedId);
    if (p && p.loci.length) {
      body.querySelectorAll(".locus-row").forEach(row => {
        const n = parseInt((row.querySelector(".locus-num") || {}).textContent?.replace("#", "") || "0", 10) - 1;
        const loc = p.loci[n]; if (!loc) return;
        const f = forca(statOf(p, loc)), d = document.createElement("span");
        d.className = "pf-dot " + cor(f); d.title = f == null ? "Nunca revisado no flash" : `Força ${Math.round(f * 100)}%`;
        row.querySelector(".locus-num").after(d);
      });
      const back = body.querySelector("#btnBackPalaces");
      if (back) { const b = document.createElement("button"); b.type = "button"; b.className = "btn btn-primary btn-sm"; b.innerHTML = `<i data-lucide="eye"></i> Flash deste palácio`; b.onclick = () => { cfg.pal = p.id; cfg.room = ""; this.tab = "flash"; this.selectedId = null; this.draw(); }; back.parentNode.querySelector(".row")?.prepend(b); }
      U.icons(body);
    }
    return r;
  };
  const prevGrid = V.renderPalaceGrid;
  V.renderPalaceGrid = function (body) {
    const r = prevGrid.apply(this, arguments);
    body.querySelectorAll("[data-open]").forEach(btn => {
      const p = Store.s.palaces.find(x => x.id === btn.dataset.open); if (!p || !p.loci.length) return;
      const fr = p.loci.map(l => forca(statOf(p, l))), rev = fr.filter(f => f != null);
      const med = rev.length ? rev.reduce((a, b) => a + b, 0) / rev.length : null;
      const b = document.createElement("button"); b.type = "button"; b.className = "btn btn-sm pf-mini";
      b.innerHTML = `<i data-lucide="eye"></i> Flash${med != null ? ` · ${Math.round(med * 100)}%` : ""}`;
      b.onclick = () => { cfg.pal = p.id; cfg.room = ""; this.tab = "flash"; this.draw(); };
      btn.after(b);
    });
    U.icons(body);
    return r;
  };
  return { forca, statOf, start, cfg };
})();
