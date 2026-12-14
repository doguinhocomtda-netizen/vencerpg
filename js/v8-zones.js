/* Dojo da Memória v8 — o app inteiro no clima da Jornada
   · cada aba de treino vira uma "zona" com banner em pixel art (cenário, herói andando, monstro, nível e XP)
   · Início: stories → herói → números → treino do dia → grade 3×3 de zonas (como o explorar do Instagram)
   · topo estilo Instagram: logo à esquerda, moedas e ofensiva à direita (o download foi para Ajustes)
   lucide-names: settings chevron-right */
(() => {
  const ZONES = {
    concurso: { n: "Concurso",  scene: "quartel",    ic: "helm",      tag: "Quartel do Concurso", mon: "golem" },
    academy:  { n: "Academia",  scene: "biblioteca", ic: "staff",     tag: "Academia dos Mestres", mon: "lich" },
    quest:    { n: "Jornada",   scene: "dojo",       ic: "sword",     tag: "Arena da Jornada",    mon: "hydra" },
    numbers:  { n: "Números",   scene: "quartel",    ic: "bolt",      tag: "Arena da Velocidade", mon: "orb_eyes" },
    reading:  { n: "Leitura",   scene: "biblioteca", ic: "book",      tag: "Biblioteca Antiga",   mon: "lich" },
    palaces:  { n: "Palácios",  scene: "castelo",    ic: "map",       tag: "Reino dos Palácios",  mon: "sphinx" },
    director: { n: "Diretor",   scene: "cosmos",     ic: "telescope", tag: "Teatro das Cenas",    mon: "eastern_dragon" },
    pao:      { n: "PAO",       scene: "dojo",       ic: "crystal",   tag: "Forja do PAO",        mon: "golem" },
    words:    { n: "Palavras",  scene: "floresta",   ic: "feather",   tag: "Bosque das Palavras", mon: "wyvern" },
    progress: { n: "Progresso", scene: "praia",      ic: "medal",     tag: "Salão dos Recordes",  mon: "" },
    install:  { n: "Ajustes",   scene: "dojo",       ic: "key",       tag: "Base do Herói",       mon: "" }
  };
  const GRID = ["academy", "quest", "numbers", "reading", "palaces", "director", "pao", "words", "progress"];
  const sceneUrl = id => Art.url("assets/px/scenes/" + id + ".webp");
  const monUrl = k => Art.monUrl({ kind: k });
  const Q = () => { try { return Quest.Q(); } catch (e) { return null; } };
  const lvl = () => { try { return Quest.levelInfo(); } catch (e) { return { lvl: 1, pct: 0, into: 0, need: 1 }; } };
  const zoneName = () => { const a = document.querySelector(".nav-item.active[data-v]"); return a ? a.dataset.v : "home"; };

  /* ---------- banner de zona (substitui o .page-head) ---------- */
  const IMPORT_PRE = { palaces: ["palaces"], pao: ["pao"], reading: ["library"] };
  function banner(head, z, name) {
    const q = Q(), L = lvl();
    const sec = document.createElement("section");
    sec.className = "z-banner";
    const hero = q ? Art.hero(q.hero, { noBg: true, pose: "walk", face: "side" }) : "";
    sec.innerHTML = `
      <div class="z-stage" style="background-image:url('${sceneUrl(z.scene)}')">
        <div class="z-hero">${hero}</div>
        ${z.mon ? `<div class="z-mon"><img class="px" src="${monUrl(z.mon)}" alt="" draggable="false"></div>` : ""}
        <span class="z-tag">${Art.icon(z.ic)}${z.tag}</span>
        <span class="z-lvl">Nv ${L.lvl}</span>
      </div>
      <div class="z-info">
        <div class="z-title"></div>
        <div class="z-xp" title="Experiência do herói — cada sessão de treino rende XP na Jornada"><i style="width:${(L.pct || 0).toFixed(1)}%"></i><span>${L.into}/${L.need} XP · treinar aqui rende XP</span></div>
        <div class="z-actions"></div>
      </div>`;
    const title = sec.querySelector(".z-title"), acts = sec.querySelector(".z-actions");
    const h1 = head.querySelector("h1"), p = head.querySelector("p");
    if (h1) title.appendChild(h1);
    if (p) title.appendChild(p);
    [...head.children].forEach(c => { if (c.querySelector("h1") || !c.textContent.trim() && !c.matches("button,a")) return; acts.appendChild(c); });
    if (IMPORT_PRE[name] && window.Importer && !document.querySelector(".z-imp-btn")) {
      const ib = document.createElement("button"); ib.type = "button"; ib.className = "btn z-imp-btn"; ib.innerHTML = `${Art.icon("chest_madeira")} Importar`;
      ib.onclick = () => Importer.menu(IMPORT_PRE[name]); acts.appendChild(ib);
    }
    if (!acts.children.length) acts.remove();
    if (["numbers", "reading", "palaces", "director", "pao", "words"].includes(name) && window.Feed && !document.querySelector(".z-banner [data-dojo-target]")) {
      const tg = Feed.targetHtml();
      if (tg) { sec.querySelector(".z-xp").insertAdjacentHTML("afterend", tg); Feed.bindTarget(sec); }
    }
    head.replaceWith(sec);
  }

  function zonify(vp) {
    const name = zoneName(), z = ZONES[name];
    vp.dataset.zone = name;
    if (z) vp.style.setProperty("--z-ic", `url('${new URL(Art.iconUrl(z.ic), location.href).href}')`);
    if (!z || name === "quest") return;
    vp.querySelectorAll(".page-head").forEach(h => banner(h, z, name));
  }

  /* ---------- Início ---------- */
  function homeLayout(el) {
    const head = el.querySelector(".page-head");
    if (head) head.remove();
    const label = el.querySelector(".v4-section-label");
    if (label) label.innerHTML = `${Art.icon("map")} Explorar zonas`;
    const grid = el.querySelector(".v4-actions, .grid.grid-2");
    if (grid) {
      const tiles = document.createElement("div");
      tiles.className = "z-grid";
      tiles.innerHTML = GRID.map(k => {
        const z = ZONES[k];
        return `<button class="z-tile" data-zone="${k}" style="background-image:url('${sceneUrl(z.scene)}')">
          ${z.mon ? `<img class="z-tile-mon px" src="${monUrl(z.mon)}" alt="" draggable="false">` : `<img class="z-tile-mon px is-item" src="${Art.iconUrl(z.ic)}" alt="" draggable="false">`}
          <span class="z-tile-cap">${Art.icon(z.ic)}<b>${z.n}</b></span>
        </button>`;
      }).join("");
      tiles.querySelectorAll("[data-zone]").forEach(b => b.onclick = () => App.go(b.dataset.zone));
      grid.replaceWith(tiles);
    }
    // "Treino do dia" vira quadro de missões
    const today = el.querySelector(".v4-today");
    if (today) {
      today.classList.add("z-board");
      const t = today.querySelector(".card-title");
      if (t) t.innerHTML = `${Art.icon("scroll")}Missões de treino de hoje`;
      const ics = { numbers: "bolt", palaces: "map", reading: "book", words: "feather" };
      today.querySelectorAll(".v4-plan-item").forEach(b => {
        const n = b.querySelector(".v4-plan-n");
        const zone = Object.keys(ics).find(k => (b.getAttribute("style") || "").includes(k === "numbers" ? "--c-num" : k === "palaces" ? "--c-pal" : k === "reading" ? "--c-read" : "--c-words"));
        if (n) n.innerHTML = Art.icon(ics[zone] || "scroll");
        const arrow = b.querySelector("svg, i[data-lucide]");
        if (arrow) arrow.insertAdjacentHTML("beforebegin", `<em class="z-reward">${Art.icon("coin")}+XP</em>`);
      });
    }
    const strip = el.querySelector(".summary-strip");
    const hero = el.querySelector(".g-home");
    if (strip && hero) hero.after(strip);
  }

  /* ---------- Primeiros passos (o app começa do zero) ---------- */
  const openQuest = (tab, fn) => { App.go("quest", { tab }); if (fn) setTimeout(fn, 80); };
  function steps() {
    const q = Q() || { hero: {}, tasks: [], bosses: [] }, s = Store.s;
    const paoN = Object.values(s.pao || {}).filter(x => x && x.p).length;
    return [
      { ok: !!q.hero.name, ic: "helm", t: "Criar seu herói", d: "Nome, classe e aparência", go: () => Quest.createHero(() => App.go("home")) },
      { ok: q.bosses.some(b => b.taskId), ic: "sword", t: "Criar a primeira missão-vilão", d: "Etapas viram golpes; concluir é o fatality", go: () => openQuest("missoes", () => Quest.newMission()) },
      { ok: !!(s.academy && Object.keys(s.academy.read || {}).length), ic: "book", t: "Ler uma lição da Academia", d: "Técnicas dos livros clássicos", go: () => App.go("academy") },
      { ok: (s.palaces || []).length > 0, ic: "map", t: "Montar um palácio da memória", d: "Cômodos e lóci", go: () => { App.go("palaces"); setTimeout(() => { const b = document.getElementById("btnNewPalace"); if (b) b.click(); }, 80); } },
      { ok: paoN >= 10, ic: "crystal", t: "Preencher a tabela PAO", d: `${paoN}/100 códigos com pessoa`, go: () => App.go("pao", { tab: "table" }) },
      { ok: (s.library || []).length > 0, ic: "book", t: "Adicionar um texto ou livro", d: "PDF, internet ou colar", go: () => App.go("reading") }
    ];
  }
  function firstSteps(el) {
    const st = steps(), done = st.filter(x => x.ok).length;
    if (done === st.length || Store.s.settings.hideSteps) return;
    const box = document.createElement("section");
    box.className = "card z-steps";
    box.innerHTML = `<div class="z-steps-h"><b>${Art.icon("key")}Primeiros passos</b><span>${done}/${st.length}</span></div>
      <div class="z-xp"><i style="width:${done / st.length * 100}%"></i><span>Monte o seu Dojo do zero</span></div>
      <div class="z-steps-list">${st.map((x, i) => `<button class="z-step${x.ok ? " ok" : ""}" data-step="${i}"><span class="z-step-ic">${Art.icon(x.ic)}</span><span class="z-step-t"><b>${x.t}</b><small>${x.d}</small></span><em>${x.ok ? "✓" : "›"}</em></button>`).join("")}</div>
      <div class="z-steps-foot"><button class="btn btn-sm" data-imp>${Art.icon("chest_madeira")} Já tem dados? Importar</button><button class="z-steps-hide" data-hide>Esconder</button></div>`;
    box.querySelectorAll("[data-step]").forEach(b => b.onclick = () => st[+b.dataset.step].go());
    box.querySelector("[data-imp]").onclick = () => window.Importer && Importer.menu();
    box.querySelector("[data-hide]").onclick = () => { Store.s.settings.hideSteps = true; Store.save(); box.remove(); };
    const stories = el.querySelector(".ig-stories");
    (stories || el.firstChild) ? (stories ? stories.after(box) : el.prepend(box)) : el.appendChild(box);
  }

  const prevHome = Views.home.render;
  Views.home.render = function (el) {
    const r = prevHome.apply(this, arguments);
    try { homeLayout(el); firstSteps(el); } catch (e) { console.warn("zonas/início:", e); }
    return r;
  };

  /* ---------- Ajustes › Backup: recuperar os dados da versão anterior ---------- */
  const prevDraw = Views.install.draw;
  Views.install.draw = function () {
    const r = prevDraw.apply(this, arguments);
    try {
      if (this.tab === "backup" && Store.hasPrevious()) {
        const body = this.el.querySelector("#instBody");
        const c = document.createElement("div");
        c.className = "card"; c.style.marginTop = "12px";
        c.innerHTML = `<div class="card-title">Dados da versão anterior (v7)</div><p class="muted" style="margin:0 0 12px;font-size:14px">A v8 começou do zero, mas os dados antigos continuam guardados neste aparelho. Recuperar substitui tudo o que você criou na v8 pelos dados da v7.</p><button class="btn" id="zPrev">Recuperar dados da v7</button>`;
        body.appendChild(c);
        c.querySelector("#zPrev").onclick = e => {
          const b = e.currentTarget;
          if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = "Toque de novo para substituir os dados da v8"; return; }
          Store.restorePrevious(); Quest.Q(); U.toast("Dados da v7 recuperados."); App.go("home");
        };
      }
    } catch (e) { console.warn("zonas/ajustes:", e); }
    return r;
  };

  /* ---------- topo: moedas e ofensiva ---------- */
  function paintTop() {
    const q = Q(); if (!q) return;
    let s = 0; try { s = Quest.streak(); } catch (e) {}
    const c = document.getElementById("zTopCoins"), f = document.getElementById("zTopFire");
    if (c) c.innerHTML = `${Art.icon("coin")}<b>${q.coins}</b>`;
    if (f) f.innerHTML = `${Art.icon("fire")}<b>${s}</b>`;
    if (f) f.classList.toggle("is-off", !s);
  }

  /* observa o viewport: toda tela nova (inclusive sub-telas) ganha o banner da zona */
  let busy = false;
  function sweep() {
    const vp = document.getElementById("viewport");
    if (!vp || busy) return;
    busy = true;
    try { zonify(vp); paintTop(); } catch (e) { console.warn("zonas:", e); }
    busy = false;
  }

  document.addEventListener("DOMContentLoaded", () => {
    const vp = document.getElementById("viewport");
    let raf = 0;
    if (vp) new MutationObserver(() => {
      if (vp.querySelector(".page-head") || vp.dataset.zone !== zoneName()) sweep();
      if (!raf) raf = requestAnimationFrame(() => { raf = 0; try { paintTop(); } catch (e) {} });
    }).observe(vp, { childList: true, subtree: true });
    const c = document.getElementById("zTopCoins"), f = document.getElementById("zTopFire");
    if (c) c.onclick = () => App.go("quest", { tab: "loja" });
    if (f) f.onclick = () => App.go("progress");
    sweep();
    try { if (window.Onboard) Onboard.boot(); else if (!Quest.Q().hero.name) Quest.createHero(() => App.go("home")); } catch (e) { console.warn(e); }
  });
  window.Zones = { ZONES, sweep, paintTop };
})();
