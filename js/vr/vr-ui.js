/* ==========================================================================
   VENCERPG — interface: HUD, minimapa, bússola, diálogos de encontro,
   painéis (Mapa, Vilões, Grimório, Guilda, Herói, Dojo) e abertura.
   ========================================================================== */
(function (VR) {
  "use strict";
  const U = VR.U, W = VR.World;
  const esc = U.esc;

  /* ================= HUD ================= */
  function hud() {
    const S = VR.S, h = S.hero, el = U.$("#hud"); if (!el || !W.m) return;
    const max = VR.maxHp();
    U.$("#hName").textContent = h.name || "Herói";
    const cls = VR.Powers && VR.Powers.cls ? VR.Powers.cls() : null;
    U.$("#hLvl").textContent = "Nv " + h.lvl + " · " + (cls ? cls.name : h.title);
    const av = U.$("#hAv"); if (av && (!av.firstChild || av._v !== VR._lookV)) { av._v = VR._lookV; av.innerHTML = ""; av.appendChild(VR.portrait("hero", 52)); }
    U.$("#hHp").style.width = (100 * h.hp / max) + "%"; U.$("#hHpT").textContent = h.hp + "/" + max;
    U.$("#hOil").style.width = h.oil + "%";
    U.$("#hXp").style.width = (100 * h.xp / VR.xpNeed(h.lvl)) + "%";
    U.$("#hStreak").textContent = VR.streak();
    U.$("#hGold").textContent = h.gold;
    const c = VR.countdown(); U.$("#hCount").textContent = c.list.length && S.settings.countdown !== false ? `${c.list[0].name.slice(0, 10)} ${c.list[0].days}d` : ""; U.$("#hCount").hidden = !U.$("#hCount").textContent;
    U.$("#hReino").textContent = W.m.reino.name;
    // dica do momento
    const due = VR.Cards.due().length, marks = S.marks.filter(k => !k.done && k.map === W.idx).length;
    const vill = VR.Villains.onMap(W.idx).filter(v => !v.met).length;
    let tip;
    const md = VR.metric ? VR.metric() : null;
    const dl = VR.Duties && VR.Duties.today ? VR.Duties.today().filter(d => d.status !== "feito").length : 0;
    if (h.hp <= 0) tip = "Sem vida. Procure uma fonte (azul) para se curar.";
    else if (VR.sleepLocked && VR.sleepLocked()) tip = "Passou do horário de sono. Nada dá XP agora: descansar também é treino.";
    else if (md && !md.won && (dl || md.acts)) tip = `Dia: ${md.acts}/3 golpes${dl ? ` · ${dl} inimigo(s) de hoje` : ""}${md.short ? " · Dia Curto" : ""}`;
    else if (VR.portalHave(W.idx) < VR.portalNeed(W.idx)) tip = `Portal: ${VR.portalHave(W.idx)}/${VR.portalNeed(W.idx)} runas acesas${vill ? ` · ${vill} vilão(ões) escondido(s) aqui` : ""}`;
    else if (vill) tip = `${vill} vilão(ões) escondido(s) neste reino. Explore com a lanterna.`;
    else if (due) tip = `${due} carta(s) pedem revisão. O Reflexo está esperando.`;
    else if (marks) tip = `${marks} ponto(s) de retorno neste reino.`;
    else tip = "O portal está aberto. Siga para o próximo reino quando quiser.";
    questSet(tip);
    const pd = U.$("#hDue"); pd.textContent = due; pd.hidden = !due;
  }
  /* objetivo do momento: pílula de 1 linha; recolhe sozinha depois de 7 s; toque abre/fecha */
  let qT = 0, qLast = "";
  function questSet(tip) {
    const q = U.$("#hQuest"); if (!q) return;
    U.$("#hTip").textContent = tip;
    if (tip !== qLast) { qLast = tip; q.classList.remove("mini"); q.classList.add("pulse"); clearTimeout(qT); qT = setTimeout(() => { if (!q.classList.contains("open")) q.classList.add("mini"); q.classList.remove("pulse"); }, 7000); }
  }
  VR.questSet = questSet;
  VR.on("hud", hud); VR.on("action", () => setTimeout(hud, 50));

  /* minimapa (área ao redor) */
  function mini() {
    const cv = U.$("#mini"); if (!cv || !W.m) return;
    const g = cv.getContext("2d"), m = W.m, st = W.st, R = 34, s = cv.width / (R * 2);
    g.fillStyle = "#070b14"; g.fillRect(0, 0, cv.width, cv.height);
    for (let y = -R; y < R; y++) for (let x = -R; x < R; x++) {
      const tx = W.hx + x, ty = W.hy + y; if (tx < 0 || ty < 0 || tx >= m.W || ty >= m.H) continue;
      const i = ty * m.W + tx; if (!VR.bit.get(st._seen, i)) continue;
      const v = m.t[i];
      g.fillStyle = VR.bit.get(st._lit, i) ? "#58DCCB" : v === 0 ? "#2a3350" : v === 3 ? "#1d3b5c" : "#4a5578";
      g.fillRect((x + R) * s, (y + R) * s, Math.ceil(s), Math.ceil(s));
    }
    W.ents.forEach(e => {
      const x = e.x - W.hx + R, y = e.y - W.hy + R; if (x < 0 || y < 0 || x >= R * 2 || y >= R * 2) return;
      if (!VR.bit.get(st._seen, e.y * m.W + e.x)) return;
      g.fillStyle = e.t === "villain" ? "#E97878" : e.t === "portal" ? "#b48cff" : e.t === "rune" ? ((st.runes[e.id] || {}).ok ? "#F3C969" : "#9ff5ea") : e.t === "npc" || e.t === "friend" ? "#F3EFDF" : null;
      if (g.fillStyle && e.t !== "chest" && e.t !== "fountain" && e.t !== "shrine") g.fillRect(x * s - 1, y * s - 1, s + 2, s + 2);
    });
    g.fillStyle = "#F3C969"; g.fillRect(R * s - 2, R * s - 2, 5, 5);
    // bússola: alvo rastreado
    const tg = VR.S.track && VR.Villains.get(VR.S.track);
    const arrow = U.$("#hArrow");
    if (tg && tg.map === W.idx && tg.status !== "derrotado" && tg.x >= 0) {
      const ang = Math.atan2(tg.y - W.hy, tg.x - W.hx), d = Math.abs(tg.x - W.hx) + Math.abs(tg.y - W.hy);
      arrow.hidden = false; arrow.style.setProperty("--a", ang + "rad"); arrow.querySelector("b").textContent = d + " passos"; arrow.querySelector("small").textContent = tg.name;
    } else if (tg && tg.status !== "derrotado") { arrow.hidden = false; arrow.style.setProperty("--a", "0rad"); arrow.querySelector("b").textContent = "outro reino"; arrow.querySelector("small").textContent = tg.name + " · " + VR.REINOS[tg.map].name; }
    else arrow.hidden = true;
  }
  setInterval(mini, 250);

  /* banner ao entrar num reino */
  VR.on("enter", idx => {
    const R = VR.REINOS[idx], b = U.$("#banner");
    b.innerHTML = `<span class="vr-eyebrow"><i></i>Reino ${idx + 1} de ${VR.REINOS.length}</span><h2>${esc(R.name)}</h2><p>${esc(R.mood)}</p>`;
    b.classList.remove("show"); void b.offsetWidth; b.classList.add("show");
    hud();
  });
  /* botão de ação contextual: aparece só com algo ao alcance */
  const ACT_N = { rune: ["Runa", "Lembrar", "crystal"], chest: ["Baú", "Abrir", "chest_madeira"], fountain: ["Fonte", "Beber", "pocao"], shrine: ["Santuário", "Entrar", "holy"], portal: ["Portal", "Atravessar", "map"], station: ["Lugar", "Entrar", "holy"], npc: ["Personagem", "Falar", "mirror"], friend: ["Amigo", "Falar", "holy"], villain: ["Vilão", "Enfrentar", "bomba"], duty: ["Dever", "Atacar", "sword"], locus: ["Lócus", "Visitar", "key"], ankinpc: ["Carta", "Responder", "book"], "reflexo-echo": ["Eco do Reflexo", "Tocar", "mirror"] };
  function actName(e) {
    try {
      if (e.t === "villain") return e.v.name;
      if (e.t === "duty") return (e.d && e.d.title) || "Dever";
      if (e.t === "npc") return (VR.NPCS[e.npc] || {}).name || "";
      if (e.t === "friend") return e.f.name;
      if (e.t === "shrine") return ((VR.SHRINES || []).find(x => x.id === e.shrine) || {}).name || "";
      if (e.t === "station") return ((VR.STATIONS || []).find(x => x.id === e.station) || {}).name || "";
      if (e.t === "chest") return W.st.chests[e.id] ? "Baú vazio" : ["Baú de madeira", "Baú de prata", "Baú selado"][e.tier || 0];
      if (e.t === "portal") return VR.portalOpen(W.idx) ? "Portal aberto" : "Portal selado";
      if (e.t === "ankinpc") return (e.n && e.n.name) || "Carta do baralho";
    } catch (err) {}
    return "";
  }
  function actBtn(e) {
    const b = U.$("#hAct"); if (!b) return;
    if (!e || VR.sheets()) { b.hidden = true; return; }
    const n = ACT_N[e.t] || ["", "Interagir", "scroll"];
    b.hidden = false; b.className = "hud-act" + (e.t === "villain" || e.t === "duty" ? " foe" : "");
    const im = b.querySelector("img"), src = e.t === "villain" ? U.url("assets/px/bosses/" + e.v.sprite + ".webp") : U.url("assets/px/icons/" + n[2] + ".webp");
    if (im.getAttribute("src") !== src) im.src = src;
    b.querySelector("small").textContent = n[1] + (n[0] ? " · " + n[0] : "");
    b.querySelector("b").textContent = actName(e) || n[0];
  }
  VR.on("near", actBtn); VR.on("sheets", () => actBtn(W.near));
  VR.on("hurt", () => { const f = U.$("#hurtFx"); f.classList.remove("on"); void f.offsetWidth; f.classList.add("on"); });

  /* ================= INTERAÇÕES ================= */
  VR.on("interact", e => {
    switch (e.t) {
      case "rune": return VR.runeInteract(e);
      case "chest": return openChest(e);
      case "fountain": return fountain(e);
      case "shrine": return shrine(e);
      case "portal": return portal(e);
      case "back": return back();
      case "npc": return npc(e.npc);
      case "friend": return friend(e.f);
      case "villain": return encounter(e.v);
      case "station": return station(e);
      default: if (VR.INTERACT[e.t]) return VR.INTERACT[e.t](e);
    }
  });

  VR.openChest = e => openChest(e);
  function openChest(e) {
    const st = W.st; if (st.chests[e.id]) { VR.toast("Baú vazio."); return; }
    const give = () => {
      st.chests[e.id] = Date.now(); VR.S.stats.chests++;
      const gold = Math.round(([12, 28, 70][e.tier || 0] + Math.floor(Math.random() * 10)) * (VR.S.hero.pet === "raposa" ? 1.2 : 1) * (VR.goldMul ? VR.goldMul() : 1));
      VR.coins(gold, "Baú");
      let extra = "";
      const r = Math.random();
      if (e.tier === 2 && VR.S.streak.freezes < 3) { VR.S.streak.freezes++; extra = "um congelamento de sequência"; }
      else if (r < 0.35) { VR.S.hero.oil = 100; extra = "óleo de lanterna (luz cheia)"; }
      else if (r < 0.6) { VR.heal(30); extra = "uma poção (+30 de vida)"; }
      VR.sfx("bau"); W.burst(e.x, e.y, "g", 20); W.float(e.x, e.y, "+" + gold + " ouro", "#F3C969");
      VR.toast(`Baú aberto: <b>${gold} de ouro</b>${extra ? " e " + extra : ""}.`);
      VR.save(); hud();
    };
    if (e.tier === 2 && VR.hasMasterKey && VR.hasMasterKey()) { VR.useMasterKey(); VR.toast("A chave-mestra abriu o selo."); give(); return; }
    if (e.tier === 2 && !e.force) {
      const sh = VR.sheet({ title: "Baú selado", eyebrow: "Responda para abrir", cls: "rune" });
      VR.recall(sh.body, VR.pickCard()).then(r => { sh.close(true); if (r.g > 0) { VR.S.stats.ok++; VR.today().ok++; give(); } else VR.toast("O selo resistiu. Tente outra hora."); });
    } else give();
  }

  function fountain(e) {
    const st = W.st; st.fount = st.fount || {};
    const first = !st.fount[e.id]; st.fount[e.id] = Date.now();
    VR.S.hero.hp = VR.maxHp(); VR.S.hero.oil = 100; VR.save(); hud();
    VR.sfx("cura"); W.burst(e.x, e.y, "c", 16);
    VR.toast(first ? "Fonte da lembrança: vida e lanterna cheias. Agora ela é um ponto de viagem no mapa." : "Vida e lanterna cheias.");
  }

  function shrine(e) {
    const s = VR.SHRINES.find(x => x.id === e.shrine); if (!s) return;
    VR.sheet({ title: esc(s.name), eyebrow: "Santuário do Dojo", cls: "small", body: `<p class="vr-p">${esc(s.desc)}</p><p class="vr-hint">As ferramentas completas do Dojo da Memória ficam nos santuários. O que você fizer lá continua salvo no Dojo.</p><div class="vr-row end"><button class="vr-btn ghost" data-close>Agora não</button><button class="vr-btn" data-go>Entrar</button></div>`,
      render: sh => sh.body.querySelector("[data-go]").onclick = () => {
        sh.close(true);
        const k = "shrine:" + s.id + ":" + U.dk(); VR.S.weekly[k] = VR.S.weekly[k] || 0;
        if (!VR.S.weekly[k]) { VR.S.weekly[k] = 1; VR.gain(5, "Visita ao santuário: " + s.name, "santuario"); }
        VR.Dojo.open(s.view);
      } });
  }

  function station(e) {
    const s = (VR.STATIONS || []).find(x => x.id === e.station); if (!s) return;
    const k = "station:" + s.id + ":" + U.dk();
    if (!VR.S.weekly[k]) { VR.S.weekly[k] = 1; VR.save(); }
    openPanel(s.panel, s.arg);
  }

  function portal() {
    const idx = W.idx, open = VR.portalOpen(idx), last = idx >= VR.REINOS.length - 1;
    if (!open) {
      VR.sheet({ title: "Portal selado", eyebrow: VR.REINOS[idx].name, cls: "small", body: `<p class="vr-p">O portal abre quando <b>${VR.portalNeed(idx)}</b> runas deste reino estiverem acesas. Você tem <b>${VR.portalHave(idx)}</b>.</p><p class="vr-hint">Runas acendem quando você lembra a resposta sem olhar. Errar não fecha nada: só marca um ponto de retorno.</p><button class="vr-btn wide" data-close>Voltar a explorar</button>` });
      return;
    }
    if (last) { VR.celebrate("Topo da Torre", "Você atravessou os 12 reinos. O Oficial te espera no último salão. Os reinos continuam abertos para revisão."); return; }
    const nx = VR.REINOS[idx + 1];
    VR.sheet({ title: "Atravessar o portal?", eyebrow: "Próximo reino", cls: "small", body: `<h3 class="vr-h3">${esc(nx.name)}</h3><p class="vr-p">${esc(nx.mood)}</p><p class="vr-hint">${nx.size}×${nx.size} passos. Você pode voltar pelo arco de entrada ou viajar pelo mapa.</p><div class="vr-row end"><button class="vr-btn ghost" data-close>Ficar</button><button class="vr-btn" data-go>Atravessar</button></div>`,
      render: sh => sh.body.querySelector("[data-go]").onclick = () => {
        sh.close(true);
        if (VR.S.unlocked < idx + 2) { VR.S.unlocked = idx + 2; VR.gain(50 + idx * 10, "Novo reino: " + nx.name, "reino"); VR.Villains.all().forEach(v => { if (v.status !== "derrotado" && v.prefMap == null && Math.random() < 0.3) { v.map = -1; VR.Villains.place(v); } }); }
        VR.sfx("brilho");
        const go = () => W.enter(idx + 1, null);
        if (VR.Library && VR.Library.playScene) VR.Library.playScene(idx + 1).then(go, go); else go();
      } });
  }
  function back() {
    if (W.idx === 0) return;
    const prev = VR.map(W.idx - 1), p = prev.portal;
    const nb = [[0, 1], [1, 0], [0, -1], [-1, 0]].map(([dx, dy]) => [p[0] + dx, p[1] + dy]).find(([x, y]) => VR.walkable(prev.t[y * prev.W + x]));
    W.enter(W.idx - 1, nb || prev.entry);
  }

  /* ---------- NPCs: suas versões ---------- */
  function npcSheet(id, bodyHtml, actions) {
    const n = VR.NPCS[id];
    const sh = VR.sheet({ title: esc(n.name), eyebrow: n.role, cls: "npc", body: `<div class="vr-npc"><div class="vr-npc-p"></div><div class="vr-npc-t"><p class="vr-say">“${esc(VR.npcLine(id))}”</p>${bodyHtml || ""}</div></div><div class="vr-row end">${actions || `<button class="vr-btn" data-close>Até mais</button>`}</div>` });
    sh.body.querySelector(".vr-npc-p").appendChild(VR.portrait(n.look, 112));
    return sh;
  }
  function race(id) {
    const g = VR.NPCS[id].goal(), w = VR.week(), pace = Math.round(g.goal * w.frac * 10) / 10;
    const pct = v => Math.min(100, 100 * v / g.goal);
    return `<div class="vr-race"><p class="vr-mono">${esc(g.what)}</p>
      <div class="vr-race-row"><span>Você</span><div class="vr-bar me"><i style="width:${pct(g.me)}%"></i></div><b>${g.me}</b></div>
      <div class="vr-race-row"><span>${esc(VR.NPCS[id].name)}</span><div class="vr-bar rival"><i style="width:${pct(pace)}%"></i></div><b>${pace}</b></div>
      <p class="vr-hint">Meta da semana: ${g.goal}. ${g.me >= g.goal ? "Você já venceu esta versão sua nesta semana." : g.me >= pace ? "Você está à frente do ritmo dele." : "Ele está à frente. Um passo pequeno hoje já empata."}</p></div>`;
  }
  function npc(id) {
    if (id === "reflexo" && VR.PANELS.reflexo) return openPanel("reflexo");
    if (id === "reflexo") {
      VR.Cards.syncDojo();
      const due = VR.S.cards.filter(c => c.miss > 0 && c.due <= Date.now()).length, all = VR.S.cards.filter(c => c.miss > 0).length;
      const sh = npcSheet("reflexo", `<p class="vr-p">${esc(VR.NPCS.reflexo.intro)}</p><p class="vr-mono">${due} erro(s) vencido(s) · ${all} no total · ${VR.S.stats.reflexo} duelo(s) vencido(s)</p>`,
        `<button class="vr-btn ghost" data-close>Agora não</button><button class="vr-btn" data-duel ${all ? "" : "disabled"}>Duelar</button>`);
      const b = sh.body.querySelector("[data-duel]"); if (b) b.onclick = () => { sh.close(true); VR.reflexoDuel(); };
      return;
    }
    if (["constante", "executor", "estrategista"].includes(id)) { npcSheet(id, race(id)); return; }
    if (id === "oficial") {
      const best = VR.Villains.all().filter(v => ["ativo", "furia"].includes(VR.Villains.phase(v))).sort((a, b) => a.end - b.end)[0];
      const c = VR.countdown();
      const sh = npcSheet("oficial", `${c.list.length ? `<div class="vr-count">${c.list.slice(0, 2).map(g => `<div><b>${g.days}</b><small>dias · ${esc(g.name)}</small></div>`).join("")}</div>` : `<p class="vr-hint">Cadastre sua prova ou meta com data nos Ajustes (Menu › Torre do Guardião) e eu conto os dias com você.</p>`}
        ${best ? `<p class="vr-p"><b>Ordem do dia:</b> vença <b>${esc(best.name)}</b> (${esc(best.tag)}). A janela dele fecha em ${U.fmtDur(best.end - Date.now())}.</p>` : `<p class="vr-p">Nenhum vilão ativo. Crie um no Bestiário: escolha o assunto que você mais evita.</p>`}`,
        `<button class="vr-btn ghost" data-close>Até mais</button>${best ? `<button class="vr-btn" data-track>Rastrear</button>` : `<button class="vr-btn" data-new>Abrir Bestiário</button>`}`);
      const t = sh.body.querySelector("[data-track]"); if (t) t.onclick = () => { VR.S.track = best.id; VR.save(); sh.close(true); VR.toast("A bússola aponta para " + esc(best.name) + "."); };
      const nn = sh.body.querySelector("[data-new]"); if (nn) nn.onclick = () => { sh.close(true); openPanel("viloes"); };
      return;
    }
    if (id === "guardiao") {
      const h = new Date().getHours(), late = h >= VR.S.settings.sleepHour || h < 5;
      const td = VR.today();
      const sh = npcSheet("guardiao", `<p class="vr-p">Hoje: <b>${td.ok}</b> recordações certas, <b>${td.villains}</b> vilão(ões) vencido(s), ${td.steps} passos.</p>
        <p class="vr-hint">Aviso de sono às <b>${VR.S.settings.sleepHour}h</b>. Rotina de sono regular protege a memória e a saúde.</p>`,
        `<button class="vr-btn ghost" data-close>Continuar</button><button class="vr-btn" data-end>${late ? "Encerrar o dia" : "Fazer uma pausa"}</button>`);
      sh.body.querySelector("[data-end]").onclick = () => { VR.save(true); sh.set(`<div class="vr-result ok"><div class="vr-res-ic">☾</div><h3>Progresso salvo.</h3><p>${late ? "Boa noite. A sequência de hoje está garantida se você lembrou pelo menos uma resposta." : "Pausa registrada. Água, alongamento, e volte quando quiser."}</p><button class="vr-btn wide" data-close>Fechar</button></div>`); };
      return;
    }
  }
  VR.npc = npc;
  function friend(f) {
    const b = VR.Guild.BUFFS[f.buff] || VR.Guild.BUFFS.vida, used = f.usedDay === U.dk();
    const sh = VR.sheet({ title: esc(f.name), eyebrow: "Amigo da guilda", cls: "small", body: `<p class="vr-say">“${esc(f.msg || "Tamo junto. Vai!")}”</p><p class="vr-p">Ajuda do dia: <b>${esc(b.name)}</b>: ${esc(b.desc)}.</p><div class="vr-row end"><button class="vr-btn ghost" data-close>Valeu</button><button class="vr-btn" data-buff ${used ? "disabled" : ""}>${used ? "Já usada hoje" : "Receber ajuda"}</button></div>` });
    const bt = sh.body.querySelector("[data-buff]"); if (bt) bt.onclick = () => { if (VR.Guild.useBuff(f)) { VR.toast("Ajuda recebida: " + esc(b.name)); sh.close(); hud(); } };
  }

  /* ---------- encontro com vilão ---------- */
  function encounter(v) {
    const ph = VR.Villains.phase(v), K = VR.KINDS[v.kind] || {};
    const first = !v.met;
    v.met = v.met || Date.now(); VR.save();
    const sh = VR.sheet({ title: esc(v.name), eyebrow: ph === "furia" ? "Em fúria" : first ? "Um vilão surgiu" : "Vilão", cls: "encounter", body: `
      <div class="vr-enc ${ph === "furia" ? "fury" : ""}">
        <div class="vr-enc-img"><img src="${U.url("assets/px/bosses/" + v.sprite + ".webp")}" alt=""></div>
        <div class="vr-enc-t">
          <p class="vr-say">“${esc(v.line || "Você não vai passar.")}”</p>
          <div class="vr-bar foe"><i style="width:${100 * v.hp / v.maxHp}%"></i><span>${Math.ceil(v.hp)}/${v.maxHp}</span></div>
          <p class="vr-mono">${esc(v.tag)} · ${esc(K.name || "")} · força ${"★".repeat(v.power)}${v.rage ? ` · voltou ${v.fled}×` : ""}</p>
          <p class="vr-p">${esc(v.desc || K.desc || "")}</p>
          <p class="vr-hint">${ph === "furia" ? "Em fúria: os golpes dele doem 50% mais, e a janela dele fecha em " : "A janela dele fecha em "}<b>${U.fmtDur(v.end - Date.now())}</b>. Se fechar sem vitória, ele recua e volta mais forte em outro canto.</p>
        </div></div>
      <div class="vr-row end"><button class="vr-btn ghost" data-skip>Seguir em frente</button><button class="vr-btn danger" data-fight>Enfrentar</button></div>` });
    if (first) VR.sfx("perda");
    sh.body.querySelector("[data-fight]").onclick = () => { sh.close(true); VR.battle(v); };
    sh.body.querySelector("[data-skip]").onclick = () => { sh.close(true); VR.toast(`${esc(v.name)} vai te esperar aqui até ${U.fmtDate(v.end)}. Ele fica no Bestiário para você retomar.`); };
  }
  VR.encounter = encounter;

  /* ponto de retorno pisado */
  VR.on("mark", mk => {
    if (mk.due > Date.now()) { VR.toast(`Ponto de retorno: “${esc(mk.q.slice(0, 60))}”. Revisão em ${U.fmtDur(mk.due - Date.now())}.`); return; }
    const card = VR.S.cards.find(c => c.id === mk.card) || { q: mk.q, a: "", tag: mk.tag, virtual: true };
    const sh = VR.sheet({ title: "Volte a esse lugar.", eyebrow: "Ponto de retorno", cls: "rune" });
    VR.recall(sh.body, card).then(r => {
      if (!card.virtual) VR.Cards.grade(card, r.easy ? 3 : r.g);
      if (r.g > 0) { mk.done = Date.now(); VR.S.stats.ok++; VR.today().ok++; W.lightTrail(mk.x, mk.y); VR.gain(10, "Ponto de retorno superado", "retorno"); sh.set(`<div class="vr-result ok"><div class="vr-res-ic">✦</div><h3>Esse ponto virou caminho.</h3><button class="vr-btn wide" data-close>Seguir</button></div>`); }
      else { mk.due = Date.now() + VR.DAY - VR.HOUR; sh.set(`<div class="vr-result miss"><div class="vr-res-ic">!</div><h3>Ainda não. Amanhã de novo.</h3><p>Dica: crie uma imagem absurda para essa resposta e guarde num lócus.</p><button class="vr-btn wide" data-close>Ok</button></div>`); }
      VR.save(); hud();
    });
  });

  /* ================= PAINÉIS ================= */
  function openPanel(id, arg) {
    if (VR.sheets()) VR.closeAll();
    const P = VR.PANELS && VR.PANELS[id];
    if (P && P.open) return P.open(arg);
    const B = { mapa: panelMap, viloes: panelVillains, grimorio: panelCards, guilda: panelGuild, heroi: panelHero, heroiBase: panelHero };
    if (B[id]) return B[id](arg);
    console.warn("painel desconhecido", id);
  }
  VR.openPanel = openPanel;
  VR.on("open", openPanel);

  /* ---------- Mapa ---------- */
  function panelMap() {
    let sel = W.idx;
    VR.sheet({ title: "Mapa da Lembrança", eyebrow: "Caminho aceso = viagem rápida", cls: "map full", render: sh => {
      const draw = () => {
        const m = VR.map(sel), st = VR.mapState(sel);
        const runes = m.ents.filter(e => e.t === "rune"), ok = runes.filter(e => (st.runes[e.id] || {}).ok).length;
        let seenN = 0, fl = 0; for (let i = 0; i < m.W * m.H; i++) if (VR.walkable(m.t[i])) { fl++; if (VR.bit.get(st._seen, i)) seenN++; }
        sh.set(`<div class="vr-tabs">${VR.REINOS.map((R, i) => `<button class="vr-tab ${i === sel ? "on" : ""}" data-r="${i}" ${i < VR.S.unlocked ? "" : "disabled"}>${i < VR.S.unlocked ? i + 1 : "🔒"}</button>`).join("")}</div>
          <div class="vr-row between"><h3 class="vr-h3">${esc(m.reino.name)}</h3><span class="vr-mono">${Math.round(100 * seenN / fl)}% explorado · ${ok}/${runes.length} runas · portal ${VR.portalOpen(sel) ? "aberto" : VR.portalHave(sel) + "/" + VR.portalNeed(sel)}</span></div>
          <div class="vr-mapwrap"><canvas class="vr-bigmap"></canvas></div>
          <p class="vr-hint">Toque num trecho <b style="color:#58DCCB">aceso</b> ou numa <b style="color:#7cc6ff">fonte</b> visitada para viajar até lá. Coral = ponto de retorno. Vermelho = vilão encontrado.</p>`);
        sh.body.querySelectorAll("[data-r]").forEach(b => b.onclick = () => { sel = +b.dataset.r; draw(); });
        const cv = sh.body.querySelector("canvas"), wrap = sh.body.querySelector(".vr-mapwrap");
        const size = Math.min(wrap.clientWidth || 340, 720), s = size / m.W;
        cv.width = cv.height = size; const g = cv.getContext("2d");
        g.fillStyle = "#070b14"; g.fillRect(0, 0, size, size);
        for (let i = 0; i < m.W * m.H; i++) {
          if (!VR.bit.get(st._seen, i)) continue;
          const x = i % m.W, y = (i / m.W) | 0, v = m.t[i];
          g.fillStyle = VR.bit.get(st._lit, i) ? "#58DCCB" : v === 0 ? "#26304a" : "#46507a";
          g.fillRect(x * s, y * s, Math.ceil(s), Math.ceil(s));
        }
        const dot = (x, y, c, r = 2.5) => { g.fillStyle = c; g.fillRect(x * s - r + s / 2, y * s - r + s / 2, r * 2, r * 2); };
        m.ents.forEach(e => { if (!VR.bit.get(st._seen, e.y * m.W + e.x)) return; if (e.t === "fountain" && (st.fount || {})[e.id]) dot(e.x, e.y, "#7cc6ff", 3); if (e.t === "portal") dot(e.x, e.y, "#b48cff", 3.5); if (e.t === "rune") dot(e.x, e.y, (st.runes[e.id] || {}).ok ? "#F3C969" : "#9ff5ea", 1.6); });
        VR.S.marks.filter(k => k.map === sel && !k.done).forEach(k => dot(k.x, k.y, "#E97878", 2.5));
        VR.Villains.all().filter(v => v.map === sel && v.met && v.status !== "derrotado").forEach(v => dot(v.x, v.y, "#ff4d4d", 3.5));
        if (sel === W.idx) dot(W.hx, W.hy, "#F3C969", 4);
        cv.onclick = ev => {
          const r = cv.getBoundingClientRect(), tx = Math.floor((ev.clientX - r.left) / r.width * m.W), ty = Math.floor((ev.clientY - r.top) / r.height * m.H);
          let best = null, bd = 9;
          for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) {
            const x = tx + dx, y = ty + dy; if (x < 0 || y < 0 || x >= m.W || y >= m.H) continue;
            const i = y * m.W + x, d = Math.abs(dx) + Math.abs(dy);
            const fountain = m.ents.find(e => e.t === "fountain" && e.x === x && e.y === y && (st.fount || {})[e.id]);
            if ((VR.bit.get(st._lit, i) && VR.walkable(m.t[i]) && !m.ents.some(e => e.x === x && e.y === y)) && d < bd) { bd = d; best = [x, y]; }
            if (fountain && d < bd + 1) { const nb = [[0, 1], [1, 0], [0, -1], [-1, 0]].map(([a, b]) => [x + a, y + b]).find(([a, b]) => m.t[b * m.W + a] === 1); if (nb) { bd = d; best = nb; } }
          }
          if (!best) { VR.toast("Só dá para viajar para o caminho aceso ou para fontes visitadas."); return; }
          sh.close(true); W.teleport(best[0], best[1], sel);
        };
      };
      draw();
    } });
  }

  /* ---------- Vilões (Bestiário) ---------- */
  const PH = { ativo: ["Ativo", "ok"], furia: ["Em fúria", "bad"], dormindo: ["Dormindo", "mid"], fora: ["Fora do horário", "mid"], derrotado: ["Derrotado", "gold"], fugiu: ["Recuando", "bad"] };
  function vCard(v) {
    const ph = VR.Villains.phase(v), [pl, pc] = PH[ph] || ["", ""];
    const when = ph === "dormindo" ? `chega em ${U.fmtDur(v.start - Date.now())}` : ph === "derrotado" ? `vencido em ${U.fmtDate(v.defeatedAt)}` : `janela fecha em ${U.fmtDur(v.end - Date.now())}`;
    return `<div class="vr-vc ${ph}" data-v="${v.id}">
      <img src="${U.url("assets/px/bosses/" + v.sprite + ".webp")}" alt="">
      <div class="vr-vc-t"><b>${esc(v.name)}</b><small>${esc(v.tag)} · ${esc((VR.KINDS[v.kind] || {}).name || "")} · ${"★".repeat(v.power)}</small>
        <div class="vr-bar foe thin"><i style="width:${100 * v.hp / v.maxHp}%"></i></div>
        <small><span class="vr-pill ${pc}">${pl}</span> ${when}${v.met ? " · encontrado" : ""} · ${v.map >= 0 ? esc(VR.REINOS[v.map].name) : "—"}</small></div>
      <div class="vr-vc-a">
        ${ph !== "derrotado" && v.met && ["ativo", "furia"].includes(ph) ? `<button class="vr-btn sm danger" data-fight>Enfrentar</button>` : ""}
        ${ph !== "derrotado" && !v.met && ["ativo", "furia"].includes(ph) ? `<button class="vr-btn sm" data-track>${VR.S.track === v.id ? "Rastreando" : "Rastrear"}</button>` : ""}
        <button class="vr-btn sm ghost" data-edit>Editar</button></div></div>`;
  }
  function panelVillains(tab) {
    tab = tab || "ativos";
    VR.sheet({ title: "Bestiário", eyebrow: "Vilões que você define", cls: "full", render: sh => {
      const draw = () => {
        const A = VR.Villains.all();
        const groups = {
          ativos: A.filter(v => ["ativo", "furia", "fora"].includes(VR.Villains.phase(v))),
          dormindo: A.filter(v => VR.Villains.phase(v) === "dormindo"),
          vencidos: A.filter(v => v.status === "derrotado").sort((a, b) => b.defeatedAt - a.defeatedAt)
        };
        const sug = VR.suggestions();
        sh.set(`<div class="vr-tabs wide">${[["ativos", "Ativos"], ["dormindo", "Dormindo"], ["vencidos", "Vencidos"], ["sugestoes", "Sugestões"]].map(([k, n]) => `<button class="vr-tab ${tab === k ? "on" : ""}" data-t="${k}">${n}${groups[k] ? ` <small>${groups[k].length}</small>` : ` <small>${sug.length}</small>`}</button>`).join("")}</div>
          ${tab === "sugestoes" ? `<p class="vr-hint">${VR.S.settings.pack === "pmal" ? "Pensadas a partir do edital PMAL/CBMAL, dos pontos fracos (Português, Penal Militar, teoria do crime, Física e Química), do TAF, do TCC e do treino de memória." : "Inimigos comuns de quem estuda: assuntos difíceis, redação, corpo parado, projeto parado e memória."}${VR.S.profile ? " As do seu perfil vêm primeiro." : ""} Toque para adicionar e depois ajuste como quiser.</p>
            <div class="vr-sug">${sug.map((s, i) => `<button class="vr-sg" data-s="${i}"><img src="${U.url("assets/px/bosses/" + s.sprite + ".webp")}" alt=""><span><b>${esc(s.name)}</b><small>${esc(s.tag)} · ${esc(VR.KINDS[s.kind].name)} · ${s.days} dias${s.hours ? ` · ${s.hours[0]}h–${s.hours[1]}h` : ""}</small><small>${esc(s.desc)}</small></span><i>＋</i></button>`).join("") || "<p class='vr-p'>Você já adicionou todas.</p>"}</div>`
            : `<div class="vr-vlist">${(groups[tab] || []).map(vCard).join("") || `<p class="vr-empty">${tab === "ativos" ? "Nenhum vilão ativo. Crie um ou pegue uma sugestão." : "Nada aqui."}</p>`}</div>`}
          <div class="vr-row end sticky"><button class="vr-btn" data-new>＋ Novo vilão</button></div>`);
        sh.body.querySelectorAll("[data-t]").forEach(b => b.onclick = () => { tab = b.dataset.t; draw(); });
        sh.body.querySelector("[data-new]").onclick = () => villainForm(null, draw);
        sh.body.querySelectorAll("[data-s]").forEach(b => b.onclick = () => { const s = sug[+b.dataset.s]; villainForm(s, draw, true); });
        sh.body.querySelectorAll(".vr-vc").forEach(el => {
          const v = VR.Villains.get(el.dataset.v);
          const f = el.querySelector("[data-fight]"); if (f) f.onclick = () => { sh.close(true); VR.battle(v); };
          const t = el.querySelector("[data-track]"); if (t) t.onclick = () => { VR.S.track = VR.S.track === v.id ? null : v.id; VR.save(); draw(); VR.toast(VR.S.track ? "Bússola apontando para " + esc(v.name) + "." : "Bússola desligada."); };
          el.querySelector("[data-edit]").onclick = () => villainForm(v, draw);
        });
      };
      draw();
    } });
  }
  const dtLocal = t => { const d = new Date(t - new Date(t).getTimezoneOffset() * 60000); return d.toISOString().slice(0, 16); };
  function villainForm(v, after, fromSug) {
    const isNew = !v || fromSug, o = v || {};
    const now = Date.now();
    const start = isNew ? now : o.start, end = isNew ? now + (o.days || 3) * VR.DAY : o.end;
    const tags = VR.Cards.tags();
    const sh = VR.sheet({ title: isNew ? "Novo vilão" : "Editar vilão", eyebrow: "Bestiário", cls: "form", body: `
      <label class="vr-f"><span>Nome</span><input data-k="name" value="${esc(o.name || "")}" placeholder="Ex.: Sentinela da Crase"></label>
      <div class="vr-f"><span>Aparência</span><div class="vr-spr">${VR.SPRITES.map(([k, n]) => `<button type="button" class="${(o.sprite || "golem") === k ? "on" : ""}" data-spr="${k}" title="${esc(n)}"><img src="${U.url("assets/px/bosses/" + k + ".webp")}" alt="${esc(n)}"></button>`).join("")}</div></div>
      <div class="vr-2"><label class="vr-f"><span>Assunto / disciplina</span><input data-k="tag" list="vrTags" value="${esc(o.tag || "")}" placeholder="Ex.: Português"><datalist id="vrTags">${tags.map(t => `<option value="${esc(t)}">`).join("")}</datalist></label>
      <label class="vr-f"><span>Tipo de batalha</span><select data-k="kind">${Object.entries(VR.KINDS).map(([k, x]) => `<option value="${k}" ${o.kind === k ? "selected" : ""}>${esc(x.name)}</option>`).join("")}</select></label></div>
      <p class="vr-hint" data-kdesc></p>
      <div class="vr-cfg"></div>
      <div class="vr-2"><label class="vr-f"><span>Força (1–5)</span><input type="range" min="1" max="5" data-k="power" value="${o.power || 3}"></label>
      <label class="vr-f"><span>Reino</span><select data-k="map"><option value="-1">Aleatório</option>${VR.REINOS.slice(0, VR.S.unlocked).map((R, i) => `<option value="${i}" ${!isNew && o.prefMap === i ? "selected" : ""}>${esc(R.name)}</option>`).join("")}</select></label></div>
      <div class="vr-2"><label class="vr-f"><span>Aparece a partir de</span><input type="datetime-local" data-k="start" value="${dtLocal(start)}"></label>
      <label class="vr-f"><span>Janela fecha em</span><input type="datetime-local" data-k="end" value="${dtLocal(end)}"></label></div>
      <div class="vr-2"><label class="vr-f"><span>Só neste horário (opcional)</span><span class="vr-row"><input type="number" min="0" max="23" data-k="h1" value="${o.hours ? o.hours[0] : ""}" placeholder="de">h <input type="number" min="0" max="24" data-k="h2" value="${o.hours ? o.hours[1] : ""}" placeholder="até">h</span></label>
      <label class="vr-f"><span>Fala dele</span><input data-k="line" value="${esc(o.line || "")}" placeholder="O que ele diz ao te ver"></label></div>
      <label class="vr-f"><span>Descrição / ponto fraco</span><textarea data-k="desc" rows="2">${esc(o.desc || "")}</textarea></label>
      <div class="vr-row between">${!isNew ? `<button class="vr-btn ghost danger-t" data-del>Apagar</button>` : "<span></span>"}<span class="vr-row"><button class="vr-btn ghost" data-close>Cancelar</button><button class="vr-btn" data-save>${isNew ? "Soltar no calabouço" : "Salvar"}</button></span></div>` });
    const $ = s => sh.body.querySelector(s);
    let sprite = o.sprite || "golem";
    sh.body.querySelectorAll("[data-spr]").forEach(b => b.onclick = () => { sprite = b.dataset.spr; sh.body.querySelectorAll("[data-spr]").forEach(x => x.classList.toggle("on", x === b)); });
    const cfg = o.cfg || {};
    const cfgUI = () => {
      const k = $('[data-k="kind"]').value; $("[data-kdesc]").textContent = VR.KINDS[k].desc;
      $(".vr-cfg").innerHTML = k === "numeros" ? `<div class="vr-2"><label class="vr-f"><span>Dígitos</span><input type="number" data-c="digits" min="10" max="400" value="${cfg.digits || 30}"></label><label class="vr-f"><span>Segundos para memorizar</span><input type="number" data-c="secs" min="20" max="3600" value="${cfg.secs || 90}"></label></div>`
        : k === "missao" ? `<label class="vr-f"><span>Tarefa</span><input data-c="task" value="${esc(cfg.task || "")}" placeholder="Ex.: Bloco de estudo: Penal Militar"></label><div class="vr-2"><label class="vr-f"><span>Minutos de foco</span><input type="number" data-c="minutes" min="1" max="180" value="${cfg.minutes || 25}"></label><label class="vr-check"><input type="checkbox" data-c="recall" ${cfg.recall === false ? "" : "checked"}> Terminar com recordação livre</label></div>` : "";
    };
    $('[data-k="kind"]').onchange = cfgUI; cfgUI();
    const del = $("[data-del]"); if (del) del.onclick = async () => { if (await VR.confirm("Apagar vilão?", `${esc(o.name)} some do calabouço.`, "Apagar")) { VR.S.villains = VR.S.villains.filter(x => x !== v); VR.save(); VR.emit("villains"); sh.close(true); after && after(); } };
    $("[data-save]").onclick = () => {
      const g = k => $(`[data-k="${k}"]`).value;
      const st = new Date(g("start")).getTime() || now, en = new Date(g("end")).getTime() || now + 3 * VR.DAY;
      if (en <= st) { VR.toast("A janela precisa fechar depois de começar."); return; }
      const h1 = g("h1"), h2 = g("h2");
      const c = {}; sh.body.querySelectorAll("[data-c]").forEach(i => c[i.dataset.c] = i.type === "checkbox" ? i.checked : i.type === "number" ? +i.value : i.value);
      const data = { name: g("name").trim() || "Vilão sem nome", sprite, tag: g("tag").trim() || "Geral", kind: g("kind"), power: +g("power"), start: st, end: en, hours: h1 !== "" && h2 !== "" ? [+h1, +h2] : null, line: g("line"), desc: g("desc"), cfg: c };
      const mp = +g("map");
      if (isNew) { const nv = VR.Villains.create({ ...data, map: mp, ref: o.ref }); if (mp >= 0) nv.prefMap = mp; VR.toast(`<b>${esc(nv.name)}</b> foi solto em ${esc(VR.REINOS[nv.map].name)}. Ele está escondido em algum lugar.`); }
      else {
        const oldMax = v.maxHp; Object.assign(v, data);
        v.maxHp = 60 + v.power * 40 + Math.round((oldMax - (60 + (o.power || 3) * 40)) || 0); v.hp = Math.min(v.hp, v.maxHp);
        if (mp >= 0 && mp !== v.map) { v.prefMap = mp; v.map = mp; VR.Villains.place(v); } else if (mp < 0) v.prefMap = null;
        if (v.status === "derrotado" && en > Date.now()) { /* continua derrotado */ }
      }
      VR.save(); VR.emit("villains"); sh.close(true); after && after(); hud();
    };
  }
  VR.villainForm = villainForm;

  /* ---------- Grimório (cartas + pontos de retorno) ---------- */
  function panelCards(tab) {
    tab = tab || "cartas"; let q = "", tagF = "";
    VR.sheet({ title: "Grimório", eyebrow: "Suas cartas de recordação", cls: "full", render: sh => {
      const draw = () => {
        const C = VR.S.cards, due = VR.Cards.due();
        const marks = VR.S.marks.filter(k => !k.done).sort((a, b) => a.due - b.due);
        const tags = [...new Set(C.map(c => c.tag))].sort();
        const list = C.filter(c => (!tagF || c.tag === tagF) && (!q || U.norm(c.q + " " + c.a).includes(U.norm(q)))).sort((a, b) => a.due - b.due).slice(0, 200);
        sh.set(`<div class="vr-tabs wide">${[["cartas", "Cartas", C.length], ["retorno", "Pontos de retorno", marks.length], ["nova", "Nova carta", ""]].map(([k, n, c]) => `<button class="vr-tab ${tab === k ? "on" : ""}" data-t="${k}">${n} <small>${c}</small></button>`).join("")}</div>
          ${tab === "cartas" ? `<div class="vr-row between"><span class="vr-mono">${due.length} para revisar agora · ${C.filter(c => c.stage >= 3).length} firmes</span><span class="vr-row"><button class="vr-btn sm ghost" data-sync>Trazer erros do Dojo</button><button class="vr-btn sm" data-rev ${due.length ? "" : "disabled"}>Revisar (${due.length})</button></span></div>
            <div class="vr-row"><input class="vr-in" data-q placeholder="Buscar" value="${esc(q)}"><select class="vr-in" data-tag><option value="">Todas</option>${tags.map(t => `<option ${t === tagF ? "selected" : ""}>${esc(t)}</option>`).join("")}</select></div>
            <div class="vr-clist">${list.map(c => `<div class="vr-cc" data-c="${c.id}"><div><b>${esc(c.q)}</b><small>${esc(c.a)}</small></div><span class="vr-mono">${esc(c.tag)} · nv ${c.stage} · ${c.due <= Date.now() ? "agora" : U.fmtDur(c.due - Date.now())}</span><button class="vr-x sm" data-del title="Apagar">✕</button></div>`).join("") || `<p class="vr-empty">Sem cartas ainda. Crie as suas, traga os erros do Dojo ou erre runas no calabouço (os erros viram cartas).</p>`}</div>`
          : tab === "retorno" ? `<p class="vr-hint">Cada erro vira um ponto coral no mapa, no lugar onde aconteceu. Volte lá quando vencer a revisão.</p>
            <div class="vr-clist">${marks.map(k => `<div class="vr-cc"><div><b>${esc(k.q)}</b><small>${esc(k.tag || "")} · ${esc(VR.REINOS[k.map].name)}</small></div><span class="vr-mono">${k.due <= Date.now() ? "revisar agora" : "em " + U.fmtDur(k.due - Date.now())}</span><button class="vr-btn sm" data-go="${k.id}">Ir até</button></div>`).join("") || `<p class="vr-empty">Nenhum ponto de retorno aberto.</p>`}</div>`
          : `<label class="vr-f"><span>Pergunta (o que você quer conseguir lembrar)</span><textarea data-nq rows="2" placeholder="Ex.: Quais são os elementos do fato típico?"></textarea></label>
            <label class="vr-f"><span>Resposta</span><textarea data-na rows="3" placeholder="Ex.: Conduta, resultado, nexo causal e tipicidade."></textarea></label>
            <label class="vr-f"><span>Assunto</span><input data-nt list="vrTags2" value="${esc(tagF || "")}"><datalist id="vrTags2">${VR.Cards.tags().map(t => `<option value="${esc(t)}">`).join("")}</datalist></label>
            <p class="vr-hint">Dica (Knowunity/ciência da recordação): perguntas curtas, uma ideia por carta. Cartas com o mesmo assunto de um vilão viram munição contra ele.</p>
            <div class="vr-row end"><button class="vr-btn" data-add>Guardar carta</button></div>`}`);
        sh.body.querySelectorAll("[data-t]").forEach(b => b.onclick = () => { tab = b.dataset.t; draw(); });
        const sy = sh.body.querySelector("[data-sync]"); if (sy) sy.onclick = () => { const n = VR.Cards.syncDojo(); VR.toast(n ? n + " erro(s) do Dojo viraram cartas." : "Nenhum erro novo no Dojo."); draw(); };
        const rv = sh.body.querySelector("[data-rev]"); if (rv) rv.onclick = () => { sh.close(true); quickReview(); };
        const qi = sh.body.querySelector("[data-q]"); if (qi) qi.oninput = () => { q = qi.value; clearTimeout(qi._t); qi._t = setTimeout(() => { draw(); const n = sh.body.querySelector("[data-q]"); n.focus(); n.setSelectionRange(n.value.length, n.value.length); }, 300); };
        const tg = sh.body.querySelector("[data-tag]"); if (tg) tg.onchange = () => { tagF = tg.value; draw(); };
        sh.body.querySelectorAll("[data-del]").forEach(b => b.onclick = async () => { const id = b.closest("[data-c]").dataset.c; if (await VR.confirm("Apagar carta?", "Ela sai da revisão.", "Apagar")) { VR.S.cards = VR.S.cards.filter(c => c.id !== id); VR.save(); draw(); } });
        sh.body.querySelectorAll("[data-go]").forEach(b => b.onclick = () => { const k = VR.S.marks.find(x => x.id === b.dataset.go); if (!k) return; const m = VR.map(k.map); const nb = [[0, 1], [1, 0], [0, -1], [-1, 0]].map(([a, c]) => [k.x + a, k.y + c]).find(([x, y]) => m.t[y * m.W + x] === 1) || [k.x, k.y]; sh.close(true); W.teleport(nb[0], nb[1], k.map); });
        const ad = sh.body.querySelector("[data-add]"); if (ad) ad.onclick = () => {
          const c = VR.Cards.add({ q: sh.body.querySelector("[data-nq]").value, a: sh.body.querySelector("[data-na]").value, tag: sh.body.querySelector("[data-nt]").value.trim() || "Geral" });
          if (!c) { VR.toast("Escreva a pergunta."); return; }
          tagF = c.tag; VR.toast("Carta guardada."); VR.sfx("ok"); tab = "nova"; draw();
        };
      };
      draw();
    } });
  }
  function quickReview() {
    const list = VR.Cards.due().slice(0, 20); let k = 0, ok = 0;
    const sh = VR.sheet({ title: "Revisão", eyebrow: "Volte depois. Teste novamente.", cls: "rune" });
    const next = () => {
      if (k >= list.length) { const xp = ok ? VR.gain(ok * 4, "Revisão do grimório", "revisao") : 0; sh.set(`<div class="vr-result ok"><div class="vr-res-ic">✦</div><h3>${ok}/${list.length} lembradas.</h3><p>${xp ? "+" + xp + " XP. " : ""}As erradas voltam em 20 minutos e amanhã.</p><button class="vr-btn wide" data-close>Fechar</button></div>`); hud(); return; }
      const c = list[k++];
      VR.recall(sh.body, c).then(r => { VR.Cards.grade(c, r.easy ? 3 : r.g); VR.S.stats.recalls++; if (r.g > 0) { ok++; VR.S.stats.ok++; VR.today().ok++; } else { VR.S.stats.miss++; VR.today().miss++; } VR.save(); next(); });
    };
    next();
  }

  /* ---------- Guilda ---------- */
  function panelGuild(tab) {
    tab = tab || "versoes";
    VR.sheet({ title: "Guilda", eyebrow: "Suas versões e seus amigos", cls: "full", render: sh => {
      const draw = () => {
        const S = VR.S;
        sh.set(`<div class="vr-tabs wide">${[["versoes", "Suas versões"], ["amigos", "Amigos"], ["pergaminhos", "Pergaminhos"]].map(([k, n]) => `<button class="vr-tab ${tab === k ? "on" : ""}" data-t="${k}">${n}</button>`).join("")}</div>
          ${tab === "versoes" ? `<div class="vr-vers">${["reflexo", "constante", "executor", "estrategista", "fantasma", "oficial"].map(id => { const n = VR.NPCS[id]; return `<button class="vr-ver" data-n="${id}"><span class="vr-ver-p" data-look="${n.look}"></span><b>${esc(n.name)}</b><small>${esc(n.role)}</small></button>`; }).join("")}</div>
              <p class="vr-hint">O Reflexo cobra seus erros. O Constante, o Executor e o Estrategista correm contra você na semana. O Fantasma refaz o seu caminho de sete dias atrás pelo calabouço. O Oficial é quem você vai ser.</p>`
          : tab === "amigos" ? `<div class="vr-clist">${S.friends.map(f => `<div class="vr-cc"><div><b>${esc(f.name)}</b><small>“${esc(f.msg)}” · ${esc((VR.Guild.BUFFS[f.buff] || {}).name || "")}</small></div><button class="vr-btn sm" data-buff="${f.id}" ${f.usedDay === U.dk() ? "disabled" : ""}>${f.usedDay === U.dk() ? "Usada hoje" : "Ajuda do dia"}</button></div>`).join("") || `<p class="vr-empty">Nenhum amigo ainda. Peça para alguém que também joga o Vencerpg te mandar um pergaminho de apoio, ou mande um desafio.</p>`}</div>
              <h3 class="vr-h3">Mural da guilda</h3><div class="vr-clist">${S.wall.map(w => `<div class="vr-cc"><div><b>${esc(w.from)}</b><small>${esc(w.txt)}${w.secs ? ` em ${Math.round(w.secs / 60)} min` : ""}</small></div><span class="vr-mono">${U.fmtDate(w.ts)}</span></div>`).join("") || `<p class="vr-empty">Quando um amigo vencer um desafio seu, a resposta aparece aqui.</p>`}</div>`
          : `<p class="vr-hint">O Vencerpg funciona sem internet e sem conta. A comunidade anda por <b>pergaminhos</b>: um código de texto que você manda pelo WhatsApp e o amigo cola no jogo dele.</p>
              <h3 class="vr-h3">Enviar desafio</h3><p class="vr-p">Um vilão seu (com as cartas do mesmo assunto) aparece no calabouço do amigo. Quando ele vencer, te manda a resposta.</p>
              <div class="vr-row"><select class="vr-in" data-cv>${VR.Villains.all().map(v => `<option value="${v.id}">${esc(v.name)} (${esc(v.tag)})</option>`).join("")}</select><button class="vr-btn sm" data-mkc ${VR.Villains.all().length ? "" : "disabled"}>Gerar</button></div>
              <h3 class="vr-h3">Enviar apoio</h3><div class="vr-2"><input class="vr-in" data-sn placeholder="Seu nome" value="${esc(S.hero.name)}"><select class="vr-in" data-sb>${Object.entries(VR.Guild.BUFFS).map(([k, b]) => `<option value="${k}">${esc(b.name)}</option>`).join("")}</select></div>
              <div class="vr-row"><input class="vr-in" data-sm placeholder="Mensagem curta (ex.: bora, falta pouco!)"><button class="vr-btn sm" data-mks>Gerar</button></div>
              <textarea class="vr-code" data-out readonly placeholder="O código aparece aqui"></textarea><div class="vr-row end"><button class="vr-btn sm ghost" data-copy>Copiar</button><button class="vr-btn sm ghost" data-share>Compartilhar</button></div>
              <h3 class="vr-h3">Receber pergaminho</h3><textarea class="vr-code" data-in placeholder="Cole aqui o código VRPG1:…"></textarea><div class="vr-row end"><button class="vr-btn" data-rec>Abrir pergaminho</button></div>`}`);
        sh.body.querySelectorAll("[data-t]").forEach(b => b.onclick = () => { tab = b.dataset.t; draw(); });
        sh.body.querySelectorAll(".vr-ver-p").forEach(el => { const look = el.dataset.look; el.appendChild(VR.portrait(look, 72)); });
        sh.body.querySelectorAll("[data-n]").forEach(b => b.onclick = () => {
          const id = b.dataset.n;
          if (id === "fantasma") { ghostSheet(); return; }
          sh.close(true); npc(id);
        });
        sh.body.querySelectorAll("[data-buff]").forEach(b => b.onclick = () => { const f = S.friends.find(x => x.id === b.dataset.buff); if (f && VR.Guild.useBuff(f)) { VR.toast("Ajuda recebida."); draw(); hud(); } });
        const out = sh.body.querySelector("[data-out]");
        const mkc = sh.body.querySelector("[data-mkc]"); if (mkc) mkc.onclick = () => { const v = VR.Villains.get(sh.body.querySelector("[data-cv]").value); if (v) { out.value = VR.Guild.challengeCode(v); S.sentCodes.push({ ts: Date.now(), v: v.name }); VR.save(); } };
        const mks = sh.body.querySelector("[data-mks]"); if (mks) mks.onclick = () => { out.value = VR.Guild.supportCode(sh.body.querySelector("[data-sn]").value, sh.body.querySelector("[data-sm]").value, sh.body.querySelector("[data-sb]").value); };
        const cp = sh.body.querySelector("[data-copy]"); if (cp) cp.onclick = () => { if (!out.value) return; out.select(); try { navigator.clipboard.writeText(out.value); } catch (e) { document.execCommand("copy"); } VR.toast("Copiado. Mande para o seu amigo."); };
        const shr = sh.body.querySelector("[data-share]"); if (shr) shr.onclick = () => { if (!out.value) return; if (navigator.share) navigator.share({ text: "Pergaminho do Vencerpg: abra no jogo (Guilda › Pergaminhos)\n" + out.value }).catch(() => {}); else { out.select(); document.execCommand("copy"); VR.toast("Copiado."); } };
        const rc = sh.body.querySelector("[data-rec]"); if (rc) rc.onclick = () => { const r = VR.Guild.receive(sh.body.querySelector("[data-in]").value); VR.toast(r.msg, r.ok ? "" : "warn"); if (r.ok) { VR.emit("villains"); W.rebuild(); draw(); } };
      };
      draw();
    } });
  }
  function ghostSheet() {
    const g = VR.S.ghost.prev, has = g && g.path && g.path.length;
    const w = VR.week(), lastWs = w.ws - 7 * VR.DAY, lim = lastWs + (Date.now() - w.ws);
    const lastOk = Object.entries(VR.S.days).filter(([k]) => { const t = new Date(k + "T12:00").getTime(); return t >= lastWs && t <= lim; }).reduce((a, [, d]) => a + d.ok, 0);
    const sh = VR.sheet({ title: "Fantasma da semana passada", eyebrow: "você, sete dias atrás", cls: "npc", body: `<div class="vr-npc"><div class="vr-npc-p"></div><div class="vr-npc-t"><p class="vr-say">“${esc(VR.NPCS.fantasma.line)}”</p>
      <div class="vr-race"><p class="vr-mono">recordações certas até este momento da semana</p>
      <div class="vr-race-row"><span>Você</span><div class="vr-bar me"><i style="width:${Math.min(100, 100 * w.ok / Math.max(1, lastOk, w.ok))}%"></i></div><b>${w.ok}</b></div>
      <div class="vr-race-row"><span>Fantasma</span><div class="vr-bar rival"><i style="width:${Math.min(100, 100 * lastOk / Math.max(1, lastOk, w.ok))}%"></i></div><b>${lastOk}</b></div></div>
      <p class="vr-hint">${has ? "Ele anda pelo calabouço refazendo os seus passos da semana passada, na mesma hora. Procure a silhueta ciano." : "Na semana que vem ele aparece refazendo os passos que você der agora."}</p></div></div><div class="vr-row end"><button class="vr-btn" data-close>Ok</button></div>` });
    sh.body.querySelector(".vr-npc-p").appendChild(VR.portrait("ghost", 112));
  }

  /* ---------- Herói ---------- */
  const PETS = [["coruja", "Coruja", 1, "enxerga mais longe (+luz)"], ["cachorro", "Cachorro", 3, "fareja o vilão mais próximo (bússola automática)"], ["gato", "Gato", 5, "acha baús: mostra o mais próximo"], ["dragao", "Dragão", 8, "+10% de dano nas batalhas"], ["raposa", "Raposa", 12, "+20% de ouro nos baús"]];
  function readiness() {
    const by = {};
    VR.S.cards.forEach(c => { const b = by[c.tag] = by[c.tag] || { n: 0, firm: 0 }; b.n++; if (c.stage >= 2) b.firm++; });
    VR.Villains.all().filter(v => v.status === "derrotado").forEach(v => { const b = by[v.tag] = by[v.tag] || { n: 0, firm: 0 }; b.n += 3; b.firm += 3; });
    return Object.entries(by).map(([t, b]) => [t, Math.round(100 * b.firm / Math.max(1, b.n)), b.n]).sort((a, b) => a[1] - b[1]);
  }
  function panelHero() {
    VR.sheet({ title: "Herói", eyebrow: "Status, sequência e ajustes", cls: "full", render: sh => {
      const draw = () => {
        const S = VR.S, h = S.hero, st = S.stats;
        const cal = []; for (let i = 34; i >= 0; i--) { const t = Date.now() - i * VR.DAY, k = U.dk(t), d = S.days[k]; cal.push(`<i class="${d && d.ok ? (d.ok >= 20 ? "l3" : d.ok >= 8 ? "l2" : "l1") : S.streak.used[k] ? "fz" : ""}" title="${k}: ${d ? d.ok : 0}"></i>`); }
        const rd = readiness();
        sh.set(`<div class="vr-hero"><div class="vr-hero-p"></div><div><h3 class="vr-h3">${esc(h.name || "Herói")}</h3><p class="vr-mono">Nível ${h.lvl} · ${esc(h.title)} · ${h.xp}/${VR.xpNeed(h.lvl)} XP · ${h.gold} ouro</p>
          <div class="vr-stats sm"><div><b>${st.ok}</b><small>lembradas</small></div><div><b>${Math.round(100 * st.ok / Math.max(1, st.ok + st.miss))}%</b><small>precisão</small></div><div><b>${st.villains}</b><small>vilões</small></div><div><b>${st.reflexo}</b><small>duelos do Reflexo</small></div><div><b>${st.steps}</b><small>passos</small></div></div></div></div>
          <h3 class="vr-h3">Sequência: ${VR.streak()} dia(s) · ${S.streak.freezes} congelamento(s)</h3><div class="vr-cal">${cal.join("")}</div>
          <label class="vr-check"><input type="checkbox" data-wf ${S.streak.weekendsFree ? "checked" : ""}> Fins de semana são livres (não quebram a sequência)</label>
          <h3 class="vr-h3">Prontidão por assunto</h3>
          ${rd.length ? `<div class="vr-ready">${rd.map(([t, p, n]) => `<div><span>${esc(t)}</span><div class="vr-bar ${p >= 70 ? "me" : p >= 40 ? "mid" : "foe"} thin"><i style="width:${p}%"></i></div><b>${p}%</b></div>`).join("")}</div><p class="vr-hint">Prontidão = cartas que você já lembrou em revisões espaçadas (nível 2+) e vilões vencidos do assunto.</p>` : `<p class="vr-empty">Aparece quando você tiver cartas e vilões.</p>`}
          <h3 class="vr-h3">Companheiro</h3><div class="vr-pets">${PETS.map(([k, n, l, d]) => `<button class="vr-pet ${h.pet === k ? "on" : ""}" data-pet="${k}" ${h.lvl >= l ? "" : "disabled"}><img src="${U.url("assets/px/pets/" + k + ".webp")}" alt=""><b>${n}</b><small>${h.lvl >= l ? esc(d) : "nível " + l}</small></button>`).join("")}</div>
          <h3 class="vr-h3">Ajustes</h3>
          <label class="vr-check"><input type="checkbox" data-set="sound" ${S.settings.sound ? "checked" : ""}> Sons</label>
          <label class="vr-check"><input type="checkbox" data-set="typed" ${S.settings.typed !== false ? "checked" : ""}> Campo para digitar a resposta</label>
          <label class="vr-check"><input type="checkbox" data-set="reduce" ${S.settings.reduce ? "checked" : ""}> Menos animações</label>
          <div class="vr-2"><label class="vr-f"><span>Tom do Reflexo</span><select data-tone>${[["acolhedor", "Acolhedor"], ["provocador", "Provocador"], ["tatico", "Tático"]].map(([k, n]) => `<option value="${k}" ${S.settings.tone === k ? "selected" : ""}>${n}</option>`).join("")}</select></label>
          <label class="vr-f"><span>Aviso de sono (hora)</span><input type="number" min="20" max="23" data-sleep value="${S.settings.sleepHour}"></label></div>
          <label class="vr-f"><span>Nome do herói</span><input data-name value="${esc(h.name)}"></label>
          <h3 class="vr-h3">Provas e metas com data</h3><p class="vr-hint">Aparecem na contagem do topo e na fala do Oficial. Deixe em branco para não usar.</p>
          ${[0, 1].map(i => { const g = (VR.goals(), S.settings.goals[i]) || {}; return `<div class="vr-2"><label class="vr-f"><span>Prova ou meta ${i + 1}</span><input data-gn="${i}" maxlength="24" placeholder="${i ? "Outra prova" : "Ex.: ENEM, OAB, concurso"}" value="${esc(g.name || "")}"></label><label class="vr-f"><span>Data</span><input type="date" data-gd="${i}" value="${esc(g.date || "")}"></label></div>`; }).join("")}
          <label class="vr-check"><input type="checkbox" data-pack ${S.settings.pack === "pmal" ? "checked" : ""}> Sugestões de vilões do edital PMAL/CBMAL</label>
          <div class="vr-row wrap"><button class="vr-btn sm ghost" data-look>Mudar aparência (no Dojo)</button><button class="vr-btn sm ghost" data-exp>Exportar progresso</button><label class="vr-btn sm ghost">Importar<input type="file" accept=".json" data-imp hidden></label><button class="vr-btn sm ghost" data-intro>Ver abertura</button><button class="vr-btn sm ghost danger-t" data-reset>Recomeçar</button></div>
          <p class="vr-hint">Arte: Dungeon Crawl Stone Soup (CC0), LPC (CC-BY-SA 3.0/GPL 3.0), 7Soul (CC0), sons Kenney (CC0). Fontes: Pixelify Sans, Instrument Sans e Red Hat Mono (OFL). Detalhes em CREDITOS.md.</p>`);
        sh.body.querySelector(".vr-hero-p").appendChild(VR.portrait("hero", 112));
        const $ = s => sh.body.querySelector(s);
        $("[data-wf]").onchange = e => { S.streak.weekendsFree = e.target.checked; VR.save(); hud(); };
        sh.body.querySelectorAll("[data-pet]").forEach(b => b.onclick = () => { h.pet = b.dataset.pet; VR.save(); draw(); });
        sh.body.querySelectorAll("[data-set]").forEach(i => i.onchange = () => { S.settings[i.dataset.set] = i.checked; VR.save(); });
        $("[data-tone]").onchange = e => { S.settings.tone = e.target.value; VR.save(); };
        $("[data-sleep]").onchange = e => { S.settings.sleepHour = U.clamp(+e.target.value || 23, 20, 23); VR.save(); };
        $("[data-name]").onchange = e => { h.name = e.target.value.trim(); VR.save(); hud(); };
        const saveGoals = () => { S.settings.goals = [0, 1].map(i => ({ name: $(`[data-gn="${i}"]`).value.trim(), date: $(`[data-gd="${i}"]`).value })).filter(g => g.name && g.date); VR.save(); hud(); };
        sh.body.querySelectorAll("[data-gn],[data-gd]").forEach(i => i.onchange = saveGoals);
        $("[data-pack]").onchange = e => { S.settings.pack = e.target.checked ? "pmal" : ""; VR.save(); };
        $("[data-look]").onclick = () => { sh.close(true); VR.openPanel("heroi"); };
        $("[data-intro]").onclick = () => { sh.close(true); VR.intro(true); };
        $("[data-exp]").onclick = () => {
          VR.save(true);
          const data = { app: "vencerpg", ts: Date.now(), vencerpg: JSON.parse(localStorage.getItem(VR.KEY)), dojo: VR.Dojo.raw() };
          const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([JSON.stringify(data)], { type: "application/json" })); a.download = `vencerpg-backup-${U.dk()}.json`; document.body.appendChild(a); a.click(); a.remove();
          if (window.DojoNative && DojoNative.saveFile) try { DojoNative.saveFile(a.download, JSON.stringify(data)); } catch (e) {}
        };
        $("[data-imp]").onchange = e => {
          const f = e.target.files[0]; if (!f) return;
          f.text().then(async t => {
            let d; try { d = JSON.parse(t); } catch (er) { VR.toast("Arquivo inválido.", "warn"); return; }
            if (!d || d.app !== "vencerpg" || !d.vencerpg) { VR.toast("Esse arquivo não é um backup do Vencerpg.", "warn"); return; }
            if (!(await VR.confirm("Importar backup?", "O progresso atual do Vencerpg será substituído pelo do arquivo" + (d.dojo ? " (o do Dojo também)" : "") + ".", "Importar"))) return;
            localStorage.setItem(VR.KEY, JSON.stringify(d.vencerpg)); if (d.dojo) localStorage.setItem("dojo-memoria-v8", JSON.stringify(d.dojo));
            location.reload();
          });
        };
        $("[data-reset]").onclick = async () => {
          if (!(await VR.confirm("Recomeçar do zero?", "Os mapas são gerados de novo e o progresso do Vencerpg (vilões, cartas, reinos) é apagado. O Dojo não é tocado. Uma cópia fica guardada em “vencerpg-v1-antigo”.", "Recomeçar"))) return;
          localStorage.setItem(VR.KEY + "-antigo", localStorage.getItem(VR.KEY) || ""); localStorage.removeItem(VR.KEY); location.reload();
        };
      };
      draw();
    } });
  }
  VR.panelHero = panelHero;

  /* ---------- o Dojo agora vive dentro do jogo como mecânicas próprias ---------- */
  const DOJO_MAP = { arena: "arena", palaces: "palacios", pao: "forja", reading: "biblioteca", academy: "academia", concurso: "grimorio", home: "mente" };
  VR.on("dojo", view => openPanel(DOJO_MAP[view] || "mente"));

  /* ---------- menus por grupo (Mente, Vida, Biblioteca, Cidade) ---------- */
  const GROUPS = { mente: ["Reino da Mente", "Treinos curtos que deixam a memória mais forte."], vida: ["Vida", "Seus deveres e quem te desafia."], biblioteca: ["Biblioteca", "Livros, pergaminhos e visões."], cidade: ["Cidade", "Tudo o que existe no jogo."] };
  function hub(group) {
    const items = Object.values(VR.PANELS).filter(p => p.group === group && !p.hidden);
    const [title, sub] = GROUPS[group] || [group, ""];
    VR.sheet({ title: esc(title), eyebrow: sub, cls: "hub", body: items.length ? `<div class="vr-hub">${items.map(p => `<button class="vr-hub-b" data-p="${esc(p.id)}"><img src="${U.url("assets/px/icons/" + (p.icon || "scroll") + ".webp")}" alt=""><b>${esc(p.title || p.id)}</b><small>${esc(p.desc || "")}</small></button>`).join("")}</div>` : `<p class="vr-empty">Nada aqui ainda.</p>`,
      render: sh => sh.body.querySelectorAll("[data-p]").forEach(b => b.onclick = () => openPanel(b.dataset.p)) });
  }
  VR.hub = hub;
  VR.registerPanel("mente", { title: "Mente", group: "_hub", hidden: true, open: () => hub("mente") });
  if (!VR.PANELS.cidade) VR.registerPanel("cidade", { title: "Menu", group: "_hub", hidden: true, open: () => hub("cidade") });
  VR.registerPanel("mapa", { title: "Mapa da Lembrança", desc: "Reinos e viagem rápida", icon: "map", group: "cidade", open: () => panelMap() });
  VR.registerPanel("viloes", { title: "Bestiário", desc: "Vilões com prazo e janela de tempo", icon: "bomba", group: "vida", open: a => panelVillains(a) });
  VR.registerPanel("grimorio", { title: "Grimório", desc: "Suas cartas e pontos de retorno", icon: "book", group: "mente", open: a => panelCards(a) });
  VR.registerPanel("guilda", { title: "Guilda", desc: "Amigos, desafios e suas versões", icon: "holy", group: "cidade", open: a => panelGuild(a) });

  /* ================= ABERTURA (os 4 stories do Caminho da Lembrança) ================= */
  /* cenas desenhadas com os próprios tiles do jogo: # parede . chão c caminho aceso r runa R erro A altar H herói */
  const SCENES = [
    { eyebrow: "01 / 04 · Reconhecimento", h: "Não basta visualizar.", a: "Tente lembrar.", acc: "cyan", chip: "Arena", theme: "catacumbas", dark: true,
      map: ["###########", "#.........#", "#.........#", "#....r....#", "#.........#", "#.........#", "#.........#", "#....H....#", "#.........#", "####...####"] },
    { eyebrow: "02 / 04 · Ponto de retorno", h: "Descubra onde sua memória", a: "precisa de treino.", acc: "coral", chip: "Pontos de retorno", theme: "fortaleza", note: "Você não perdeu o caminho. Encontrou o próximo ponto de treino.",
      map: ["cccc.#######", "...c.#..cc.#", "#..c...cc..#", "#..ccccRHcc#", "#..c....c..#", "#..c....cc.#", "####c###.c.#", "####cccc.cc#", "###########"] },
    { eyebrow: "03 / 04 · Revisão espaçada", h: "Volte depois.", a: "Teste novamente.", acc: "gold", chip: "24 h → 7 d → 30 d", theme: "cidadela",
      map: ["###########", "#.........#", "#........A#", "#.ccccccc.#", "#.c.......#", "#.c..H....#", "#.c.......#", "#.ccc.....#", "###########"] },
    { eyebrow: "04 / 04 · Caminho da lembrança", h: "Cada tentativa", a: "abre um caminho.", acc: "cyan", chip: "Entrar no calabouço", theme: "atrio", sub: "Treine o caminho da lembrança.",
      map: ["############", "#ccccc..ccc#", "#c###c##c#c#", "#c#.Hccccc.#", "#c#.#c##.#c#", "#ccccc..ccc#", "#.#.#c##c#.#", "#...cccccc.#", "############"] }
  ];
  function sceneCanvas(sc, w, h) {
    const c = document.createElement("canvas"), cols = sc.map[0].length, rows = sc.map.length;
    const T = Math.max(24, Math.floor(Math.min(w / cols, h / rows))); c.width = cols * T; c.height = rows * T;
    const g = c.getContext("2d"); g.imageSmoothingEnabled = false;
    const paint = () => {
      g.clearRect(0, 0, c.width, c.height);
      sc.map.forEach((row, y) => row.split("").forEach((ch, x) => {
        const wall = ch === "#"; VR.drawTile(g, sc.theme + (wall ? "_wall" : "_floor") + ((x * 7 + y * 3) % 4), x * T, y * T, T);
        if (ch === "c" || ch === "R" || (ch === "H" && (sc === SCENES[1] || sc === SCENES[3]))) { const p = T * 0.1; g.fillStyle = ch === "R" ? "rgba(233,120,120,.55)" : "rgba(88,220,203,.38)"; g.fillRect(x * T + p, y * T + p, T - 2 * p, T - 2 * p); g.strokeStyle = ch === "R" ? "#E97878" : "#58DCCB"; g.lineWidth = Math.max(1, T / 16); g.strokeRect(x * T + p, y * T + p, T - 2 * p, T - 2 * p); }
        if (ch === "r") { g.fillStyle = "#0f2f33"; g.fillRect(x * T + T * .15, y * T + T * .15, T * .7, T * .7); g.strokeStyle = "#58DCCB"; g.lineWidth = 3; g.strokeRect(x * T + T * .15, y * T + T * .15, T * .7, T * .7); g.fillStyle = "#58DCCB"; g.font = `700 ${T * .45}px serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("ᚱ", x * T + T / 2, y * T + T / 2); }
        if (ch === "A") VR.drawTile(g, "golden_statue", x * T, y * T, T);
      }));
      // escuridão: mais forte longe do herói
      let hx = 0, hy = 0; sc.map.forEach((row, y) => { const i = row.indexOf("H"); if (i >= 0) { hx = i; hy = y; } });
      const gr = g.createRadialGradient((hx + .5) * T, (hy + .5) * T, T * (sc.dark ? 1.2 : 2.5), (hx + .5) * T, (hy + .5) * T, T * (sc.dark ? 5 : 9));
      gr.addColorStop(0, "rgba(5,8,15,0)"); gr.addColorStop(1, "rgba(5,8,15,.9)"); g.fillStyle = gr; g.fillRect(0, 0, c.width, c.height);
      if (sc.dark) { const r2 = g.createRadialGradient(4.5 * T + T / 2, 3.5 * T, 0, 5 * T, 3.5 * T, T * 1.6); r2.addColorStop(0, "rgba(88,220,203,.5)"); r2.addColorStop(1, "rgba(88,220,203,0)"); g.globalCompositeOperation = "lighter"; g.fillStyle = r2; g.fillRect(0, 0, c.width, c.height); g.globalCompositeOperation = "source-over"; }
      VR.drawLPC(g, "hero", sc === SCENES[2] ? 2 : 3, 0, (hx + .5) * T, (hy + .95) * T, T);
    };
    const tryPaint = (n = 0) => { paint(); if ((!VR.sprite("hero").ready || !document.querySelector) && n < 30) setTimeout(() => tryPaint(n + 1), 120); };
    tryPaint();
    return c;
  }
  VR.intro = function (replay) {
    return new Promise(done => {
      const el = document.createElement("div"); el.className = "vr-intro"; document.body.appendChild(el);
      W.paused = true;
      let i = -1;
      const title = () => {
        el.innerHTML = `<div class="vr-title"><div class="vr-title-art"></div><div class="vr-title-t"><span class="vr-eyebrow"><i></i>Caminho da Lembrança</span><h1>VENCERPG</h1><p>Seus deveres viraram monstros. Cada golpe é uma ação real, e o calabouço só se ilumina quando você age e lembra.</p><button class="vr-btn big" data-go>${replay ? "Ver abertura" : "Iniciar"} →</button></div></div>`;
        el.querySelector(".vr-title-art").appendChild(sceneCanvas(SCENES[3].map ? SCENES[3] : SCENES[0], 420, 420));
        el.querySelector("[data-go]").onclick = () => replay ? story(0) : (VR.Quiz && !VR.S.profile ? VR.Quiz.run(el).then(() => create()) : create());
      };
      /* criação do herói: aparência + nome (antes da história, para ela já mostrar você) */
      const create = () => {
        const dh = VR.Dojo.hero();
        el.innerHTML = `<div class="vr-setup vr-create"><span class="vr-eyebrow"><i></i>Passo 2 de 4 · Seu herói</span><h2>Quem entra no calabouço?</h2>
          <label class="vr-f"><span>Nome do herói</span><input data-name maxlength="28" value="${esc((dh && dh.name) || (VR.S.hero.name !== "Herói" ? VR.S.hero.name : "") || "")}" placeholder="Seu nome de herói"></label>
          <div data-cc></div>
          <div class="vr-row end vr-create-f"><button class="vr-btn big" data-ok>Começar a história →</button></div></div>`;
        if (VR.Town && VR.Town.creator) VR.Town.creator(el.querySelector("[data-cc]"));
        el.querySelector("[data-ok]").onclick = () => { VR.S.hero.name = el.querySelector("[data-name]").value.trim() || "Herói"; VR.save(); if (VR.resetSprites) try { VR.resetSprites(); } catch (e) {} story(0); };
      };
      const story = k => {
        i = k; const sc = SCENES[k];
        el.innerHTML = `<div class="vr-story acc-${sc.acc}" data-tap>
          <div class="vr-story-bars">${SCENES.map((_, j) => `<i class="${j < k ? "done" : j === k ? "on" : ""}"></i>`).join("")}</div>
          <div class="vr-story-art"></div><div class="vr-story-scrim"></div>
          <div class="vr-story-t"><span class="vr-eyebrow"><i></i>${esc(sc.eyebrow)}</span><h2>${esc(sc.h)}<em>${esc(sc.a)}</em></h2>${sc.sub ? `<p>${esc(sc.sub)}</p>` : ""}</div>
          ${sc.note ? `<div class="vr-story-note">${esc(sc.note)}</div>` : ""}
          <div class="vr-story-f"><div><b>VENCERPG</b><small>CAMINHO DA LEMBRANÇA</small></div>${k === 3 ? `<button class="vr-btn" data-next>${replay ? "Voltar ao jogo" : "Entrar no calabouço"} →</button>` : `<span class="vr-chip">${esc(sc.chip)}</span>`}</div></div>`;
        const art = el.querySelector(".vr-story-art"); art.appendChild(sceneCanvas(sc, Math.min(window.innerWidth, 480), Math.min(window.innerHeight, 860)));
        el.querySelector("[data-tap]").onclick = e => { if (e.target.closest("[data-next]")) return; if (k < 3) story(k + 1); };
        const nx = el.querySelector("[data-next]"); if (nx) nx.onclick = () => replay ? finish() : (VR.Guide ? VR.Guide.tour(el).then(() => setup()) : setup());
      };
      const setup = () => {
        const dh = VR.Dojo.hero();
        const sug = VR.suggestions().filter(s => !s.ref);
        const pre = new Set(VR.S.settings.pack === "pmal" ? ["Sentinela da Crase", "Hidra da Teoria do Crime"] : ["Titã do Conteúdo Atrasado"]); sug.forEach((s, k) => { if (s.fromProfile && k < 2) pre.add(s.name); });
        el.innerHTML = `<div class="vr-setup"><span class="vr-eyebrow"><i></i>Passo 4 de 4 · Antes de entrar</span><h2>${esc(VR.S.hero.name || "Herói")}, escolha seus primeiros desafios</h2>
          <label class="vr-f"><span>Como o Reflexo (sua face oculta) fala com você?</span><select data-tone><option value="acolhedor">Acolhedor: mostra o que falta, sem bronca</option><option value="provocador">Provocador: te cutuca</option><option value="tatico">Tático: direto ao ponto</option><option value="silencio">Silêncio: só fala quando você chama</option></select></label>
          <div class="vr-2"><label class="vr-f"><span>Sua prova ou meta (opcional)</span><input data-gname maxlength="24" placeholder="Ex.: ENEM, OAB, concurso"></label><label class="vr-f"><span>Data</span><input type="date" data-gdate></label></div>
          <h3 class="vr-h3">Vilões de prazo (opcional)</h3><p class="vr-hint">Assuntos grandes com data. Eles se escondem no mapa e têm janela de tempo. Os deveres do dia a dia você cria logo depois, no Quadro de Deveres.</p>
          <div class="vr-pick">${sug.map((s, k) => `<label class="vr-pk"><input type="checkbox" data-s="${k}" ${pre.has(s.name) ? "checked" : ""}><img src="${U.url("assets/px/bosses/" + s.sprite + ".webp")}" alt=""><span><b>${esc(s.name)}</b><small>${esc(s.tag)} · ${esc(VR.KINDS[s.kind].name)} · ${s.days} dias</small></span></label>`).join("")}</div>
          <div class="vr-row end"><button class="vr-btn big" data-enter>Entrar no Átrio →</button></div></div>`;
        el.querySelector("[data-tone]").value = VR.S.settings.tone;
        el.querySelector("[data-enter]").onclick = () => {
          VR.S.settings.tone = el.querySelector("[data-tone]").value;
          const gn = el.querySelector("[data-gname]").value.trim(), gd = el.querySelector("[data-gdate]").value;
          VR.goals(); if (gn && gd) VR.S.settings.goals = [{ name: gn, date: gd }];
          el.querySelectorAll("[data-s]:checked").forEach(c => { const s = sug[+c.dataset.s]; const v = VR.Villains.create({ ...s, map: 0 }); v.map = 0; VR.Villains.place(v, VR.map(0).entry); });
          VR.Cards.syncDojo();
          VR.S.onboarded = true; VR.save(true); finish();
        };
      };
      const finish = () => { el.classList.add("out"); setTimeout(() => el.remove(), 300); W.paused = false; VR.emit("villains"); W.rebuild(); hud(); done(); };
      title();
    });
  };

  /* ================= montagem ================= */
  VR.bindHud = function () {
    U.$$("[data-panel]").forEach(b => b.onclick = () => openPanel(b.dataset.panel));
    U.$("#mini").onclick = () => openPanel("mapa");
    const mt = U.$("#hMiniT"), miniOff = () => !!(VR.S.ui && VR.S.ui.miniOff);
    const applyMini = () => { document.body.classList.toggle("mini-off", miniOff()); mt.classList.toggle("on", !miniOff()); };
    mt.onclick = () => { VR.S.ui = VR.S.ui || {}; VR.S.ui.miniOff = !miniOff(); VR.save(); applyMini(); }; applyMini();
    const q = U.$("#hQuest"); q.onclick = () => { if (q.classList.contains("mini")) { q.classList.remove("mini"); q.classList.add("open"); } else q.classList.toggle("open"); clearTimeout(q._t); q._t = setTimeout(() => { q.classList.remove("open"); q.classList.add("mini"); }, 9000); };
    U.$("#hAct").onclick = () => { if (!W.actNear()) U.$("#hAct").hidden = true; };
    U.$("#hArrow").onclick = () => openPanel("viloes");
    U.$("#hDue").onclick = () => openPanel("grimorio");
    // D-pad
    U.$$("[data-d]").forEach(b => {
      const d = +b.dataset.d;
      const down = e => { e.preventDefault(); W.press(d); b.classList.add("on"); };
      const up = () => { W.release(d); b.classList.remove("on"); };
      b.addEventListener("pointerdown", down); b.addEventListener("pointerup", up); b.addEventListener("pointerleave", up); b.addEventListener("pointercancel", up);
    });
    U.$("[data-act]").onclick = () => { if (!W.actNear()) VR.toast("Nada ao alcance. Pare em cima ou ao lado de uma runa, baú, vilão ou personagem."); };
    const dp = VR.S.settings.dpad, touch = dp === "sempre" ? true : dp === "nunca" ? false : matchMedia("(pointer: coarse)").matches;
    document.body.classList.toggle("touch", touch);
    document.body.classList.toggle("reduce", !!VR.S.settings.reduce);
    VR.on("sheets", n => document.body.classList.toggle("has-sheet", n > 0));
    setInterval(hud, 30000);
  };

  /* cão: bússola automática para o vilão mais próximo · gato: baú mais próximo (toast ao entrar) */
  VR.on("enter", () => {
    const pet = VR.S.hero.pet;
    if (pet === "cachorro") {
      const vs = VR.Villains.onMap(W.idx).filter(v => v.status !== "derrotado");
      if (vs.length) { const v = vs.sort((a, b) => (Math.abs(a.x - W.hx) + Math.abs(a.y - W.hy)) - (Math.abs(b.x - W.hx) + Math.abs(b.y - W.hy)))[0]; VR.S.track = v.id; VR.save(); setTimeout(() => VR.toast("O cachorro farejou " + esc(v.name) + ". Siga a bússola."), 1800); }
    }
    if (pet === "gato") {
      const cs = W.m.ents.filter(e => e.t === "chest" && !W.st.chests[e.id]);
      if (cs.length) { const c = cs.sort((a, b) => (Math.abs(a.x - W.hx) + Math.abs(a.y - W.hy)) - (Math.abs(b.x - W.hx) + Math.abs(b.y - W.hy)))[0]; const d = Math.abs(c.x - W.hx) + Math.abs(c.y - W.hy); const dir = (Math.abs(c.x - W.hx) > Math.abs(c.y - W.hy) ? (c.x > W.hx ? "leste" : "oeste") : (c.y > W.hy ? "sul" : "norte")); setTimeout(() => VR.toast(`O gato sentiu um baú a ${d} passos, para o ${dir}.`), 1800); }
    }
  });
})(window.VR);
