/* ==========================================================================
   VENCERPG v2 — economia comum e registros (carregar logo após vr-content.js)
   Princípios (pesquisa "Design viciante aplicado a hábitos"):
   · XP fixo e imediato por ação real; sorteio só no CONTEÚDO de um baú-surpresa
   · primeiro golpe do dia vale mais (a trava é começar)
   · teto diário de XP (o jogo não rouba o tempo da tarefa)
   · depois do horário de sono nada dá XP (sono é tratamento)
   · dia "vencido" = 3 golpes; placar semanal 5/7; sequência com escudos e reparo
   · estrutura (hábitos, chefes, áreas) só se mexe no Acampamento de domingo
   ========================================================================== */
(function (VR) {
  "use strict";
  const U = VR.U, DAY = VR.DAY;

  /* ---------- namespaces no estado salvo ---------- */
  VR.ns = function (key, def) {
    const S = VR.S, d = typeof def === "function" ? def() : def;
    if (S[key] === undefined || S[key] === null) S[key] = d;
    else if (d && typeof d === "object" && !Array.isArray(d)) for (const k in d) if (S[key][k] === undefined) S[key][k] = d[k];
    return S[key];
  };

  /* ---------- áreas da vida ---------- */
  VR.AREAS = {
    estudo:   { name: "Estudos",       icon: "book",      color: "#58DCCB", desc: "Concursos, faculdade, qualquer matéria" },
    mente:    { name: "Mente",         icon: "crystal",   color: "#b48cff", desc: "Memorização, palácios, PAO, arena" },
    livros:   { name: "Livros",        icon: "scroll",    color: "#F3C969", desc: "Leitura de livros e textos" },
    corpo:    { name: "Corpo",         icon: "sword",     color: "#ff9f5a", desc: "Treino, TAF, corrida, barra, natação" },
    saude:    { name: "Saúde",         icon: "pocao",     color: "#7cc6ff", desc: "Cuidar de si: consultas, remédios, sono" },
    familia:  { name: "Família",       icon: "holy",      color: "#f7a8c8", desc: "Avós, família, pessoas" },
    casa:     { name: "Casa e rotina", icon: "key",       color: "#9fd27c", desc: "Afazeres, compras, organização real" },
    projetos: { name: "Projetos",      icon: "staff",     color: "#E97878", desc: "TCC, trabalho, criações" }
  };
  VR.areaOf = k => VR.AREAS[k] || VR.AREAS.casa;

  /* ---------- configurações novas ---------- */
  const EC = () => VR.ns("econ", { capXp: 600, sleepMin: 30, wakeLate: 11, campOverride: "", chestRate: 0.12, firstBonus: 0.5, lastOpen: "" });
  const MET = () => VR.ns("metrics", {});

  /* ---------- sono ---------- */
  VR.sleepLocked = function (t = Date.now()) {
    const d = new Date(t), h = d.getHours() + d.getMinutes() / 60;
    const cut = (VR.S.settings.sleepHour || 23) + (EC().sleepMin || 0) / 60;
    return h >= cut || h < 5;
  };

  /* ---------- métricas reais por dia ---------- */
  const blankDay = () => ({ acts: 0, xp: 0, areas: {}, pages: 0, questions: 0, correct: 0, minutes: 0, words: 0, digits: 0, first: 0, last: 0, late: 0, appMs: 0, smalls: 0, won: false, short: false, kinds: {} });
  VR.metric = function (k = U.dk()) { const M = MET(); if (!M[k]) M[k] = blankDay(); else { const b = blankDay(); for (const x in b) if (M[k][x] === undefined) M[k][x] = b[x]; } return M[k]; };
  VR.dayWon = k => { const m = MET()[k]; return !!(m && m.acts >= 3) || !!(VR.S.streak.used && VR.S.streak.used[k]); };
  VR.dayActive = k => { const m = MET()[k], d = VR.S.days[k]; return !!(m && m.acts > 0) || !!(d && d.ok > 0) || !!(VR.S.streak.used && VR.S.streak.used[k]); };

  /* sequência: dia conta com ≥1 ação real (ou recordação certa, ou escudo) */
  VR.streak = function () {
    let n = 0, t = Date.now();
    if (!VR.dayActive(U.dk(t))) t -= DAY;
    for (let i = 0; i < 800; i++) {
      const k = U.dk(t), wd = new Date(t).getDay();
      if (VR.dayActive(k)) n++;
      else if (VR.S.streak.weekendsFree && (wd === 0 || wd === 6)) { /* pula */ }
      else break;
      t -= DAY;
    }
    return n;
  };
  /* escudo automático para ontem; sem escudo → missão de reparo hoje (6 golpes) */
  VR.checkFreeze = function () {
    const S = VR.S, y = U.dk(Date.now() - DAY), wd = new Date(Date.now() - DAY).getDay();
    const any = Object.keys(MET()).length || Object.keys(S.days).length;
    if (!any || VR.dayActive(y)) return;
    if (S.streak.weekendsFree && (wd === 0 || wd === 6)) return;
    if (!VR.dayActive(U.dk(Date.now() - 2 * DAY))) return; // já estava quebrada
    if (S.streak.freezes > 0) { S.streak.freezes--; S.streak.used[y] = 1; VR.save(); setTimeout(() => VR.toast("Um escudo protegeu a sequência de ontem."), 1200); return; }
    S.streak.repair = { day: U.dk(), target: y, need: 6 };
    VR.save();
    setTimeout(() => VR.toast("Ontem passou em branco. <b>Missão de reparo:</b> 6 golpes hoje e a sequência volta inteira."), 1500);
  };
  VR.repairState = () => { const r = VR.S.streak.repair; return r && r.day === U.dk() ? r : null; };

  /* semana (segunda a domingo) */
  VR.weekKeys = function (offset = 0) {
    const d = new Date(); d.setHours(12, 0, 0, 0);
    const wd = (d.getDay() + 6) % 7; d.setDate(d.getDate() - wd - offset * 7);
    return Array.from({ length: 7 }, (_, i) => U.dk(d.getTime() + i * DAY));
  };
  VR.weekScore = function (offset = 0) {
    const ks = VR.weekKeys(offset), M = MET();
    const won = ks.filter(k => VR.dayWon(k)).length;
    const acts = ks.reduce((a, k) => a + ((M[k] && M[k].acts) || 0), 0);
    const xp = ks.reduce((a, k) => a + ((M[k] && M[k].xp) || 0), 0);
    return { won, goal: 5, acts, xp, keys: ks };
  };

  /* ---------- recompensa: o único caminho para XP de ação real ----------
     o = { area, kind, txt, xp, gold, units: {pages, questions, correct, minutes, words, digits}, small, proof, silent }
     retorna { xp, gold, first, capped, locked, chest } */
  VR.reward = function (o) {
    const S = VR.S, ec = EC(), k = U.dk(), m = VR.metric(k), now = Date.now();
    const locked = VR.sleepLocked(now);
    const first = m.acts === 0;
    let xp = Math.max(0, Math.round(o.xp || 0)), gold = Math.max(0, Math.round(o.gold || 0));
    if (first && xp > 0) { xp = Math.round(xp * (1 + ec.firstBonus)); gold += 5; }
    let capped = false;
    if (m.xp + xp > ec.capXp) { capped = true; xp = Math.max(0, ec.capXp - m.xp); }
    if (locked) { xp = 0; gold = 0; m.late++; }
    // métricas
    m.acts++; m.last = now; if (!m.first) m.first = now;
    if (o.small) m.smalls++;
    const ar = o.area || "casa"; m.areas[ar] = (m.areas[ar] || 0) + 1;
    if (o.kind) m.kinds[o.kind] = (m.kinds[o.kind] || 0) + 1;
    const un = o.units || {}; ["pages", "questions", "correct", "minutes", "words", "digits"].forEach(f => { if (un[f]) m[f] += +un[f] || 0; });
    m.xp += xp;
    // XP / ouro (VR.gain já salva e atualiza o HUD)
    if (xp > 0) VR.gain(xp, o.txt || "Ação", o.kind || ar); else { S.log.unshift({ ts: now, kind: o.kind || ar, xp: 0, txt: (o.txt || "Ação") + (locked ? " (após o horário de sono)" : capped ? " (teto diário)" : "") }); }
    if (gold > 0) VR.coins(gold);
    // baú-surpresa: só o conteúdo é sorteado; nunca depois do horário de sono
    let chest = null;
    if (!locked && (o.xp || 0) >= 10 && Math.random() < ec.chestRate) chest = VR.surpriseChest(o.area);
    // dia vencido
    if (!m.won && m.acts >= 3) { m.won = true; VR.emit("daywon", k); if (!o.silent) setTimeout(() => VR.toast("✦ <b>Dia vencido.</b> 3 golpes. O resto de hoje é bônus.", "ok"), 700); }
    const rp = VR.repairState();
    if (rp && m.acts >= rp.need && !S.streak.used[rp.target]) { S.streak.used[rp.target] = 1; S.streak.repair = null; setTimeout(() => VR.toast("Sequência reparada. Ontem voltou a contar."), 900); }
    if (!o.silent) {
      if (locked) VR.toast("Registrado. Depois do horário de sono nada dá XP: amanhã vale de novo. Vá dormir.", "warn");
      else if (first && xp > 0) VR.toast(`<b>Primeiro golpe do dia</b> +${xp} XP. Começar é a parte difícil.`, "ok");
      else if (capped) VR.toast("Teto diário de XP alcançado. O jogo já te pagou hoje; o resto é por você.");
    }
    VR.save();
    const res = { xp, gold, first, capped, locked, chest };
    VR.emit("action", Object.assign({ ts: now }, o, { res }));
    return res;
  };

  /* conteúdo sorteado do baú-surpresa */
  VR.LOOT = [
    { w: 40, f: () => { const g = 10 + Math.floor(Math.random() * 30); VR.coins(g, "Baú-surpresa"); return `${g} de ouro`; } },
    { w: 18, f: () => { if (VR.S.streak.freezes >= 3) { VR.coins(25, "Baú-surpresa"); return "25 de ouro"; } VR.S.streak.freezes++; return "um escudo de sequência"; } },
    { w: 16, f: () => { VR.S.hero.oil = 100; VR.heal(30); return "óleo cheio e uma poção"; } },
    { w: 14, f: () => { const L = VR.ns("loot", { tokens: 0, lore: [] }); L.tokens++; return "um fragmento de traje (troque no Mercador)"; } },
    { w: 12, f: () => { const L = VR.ns("loot", { tokens: 0, lore: [] }); const pg = VR.LORE[L.lore.length % VR.LORE.length]; L.lore.push(Date.now()); return "uma página do diário do Oficial: “" + pg + "”"; } }
  ];
  VR.LORE = [
    "No primeiro dia eu só abri o livro. Contou.",
    "Eu não tinha vontade. Tinha horário.",
    "O dia que eu acordei tarde virou o dia mais curto que eu venci.",
    "Reorganizar não é estudar. Eu sei porque fiz muito.",
    "Errei a mesma questão três vezes. Na quarta, ela era minha.",
    "Cuidar de mim também era missão. Demorei para aceitar.",
    "Terminei um livro antes de começar outro. Pela primeira vez.",
    "Dormir cedo foi o treino mais difícil."
  ];
  VR.surpriseChest = function (area) {
    const tot = VR.LOOT.reduce((a, l) => a + l.w, 0); let r = Math.random() * tot;
    const it = VR.LOOT.find(l => (r -= l.w) < 0) || VR.LOOT[0];
    const what = it.f();
    VR.sfx("bau"); VR.save();
    setTimeout(() => VR.toast(`<img src="${U.url("assets/px/icons/chest_ouro.webp")}" style="width:22px;vertical-align:middle"> Baú-surpresa: <b>${U.esc(what)}</b>.`, "ok"), 1100);
    return what;
  };

  /* ---------- Dia Curto (acordou tarde → 3 golpes mínimos salvam o dia) ---------- */
  VR.dayOpen = function () {
    const ec = EC(), k = U.dk(); if (ec.lastOpen === k) return false;
    ec.lastOpen = k; const m = VR.metric(k);
    const h = new Date().getHours();
    if (h >= (ec.wakeLate || 11) && h < 20 && m.acts === 0) { m.short = true; VR.save(); VR.emit("shortday", k); return true; }
    VR.save(); return false;
  };

  /* ---------- Acampamento de domingo (estrutura) ---------- */
  VR.campOpen = () => new Date().getDay() === 0 || EC().campOverride === U.dk();
  VR.campGuard = function (what) {
    if (VR.campOpen()) return Promise.resolve(true);
    return new Promise(res => {
      const sh = VR.sheet({ title: "Isso é do acampamento", eyebrow: "Estrutura do jogo", cls: "small", body: `<p class="vr-p">Mexer em <b>${U.esc(what || "estrutura")}</b> fica para o <b>Acampamento de domingo</b>. Reorganizar o sistema é a armadilha preferida do Reflexo.</p><p class="vr-hint">Você pode abrir mesmo assim (vale só para hoje, e não dá XP).</p><div class="vr-row end"><button class="vr-btn ghost" data-n>Voltar a agir</button><button class="vr-btn" data-y>Abrir mesmo assim</button></div>`, onClose: () => res(false) });
      sh.body.querySelector("[data-n]").onclick = () => { sh.close(true); res(false); };
      sh.body.querySelector("[data-y]").onclick = () => { EC().campOverride = U.dk(); VR.save(); VR.emit("reorganize", what); sh.close(true); res(true); };
    });
  };

  /* ---------- tempo no app (meta: app ÷ tarefa < 0,1) ---------- */
  let lastTick = Date.now();
  setInterval(() => {
    const now = Date.now(), dt = now - lastTick; lastTick = now;
    if (!VR.S || document.hidden || dt > 60000) return;
    VR.metric().appMs += dt;
  }, 15000);

  /* ---------- registros: painéis, estações (prédios/santuários), entidades ---------- */
  VR.PANELS = VR.PANELS || {};
  /* VR.registerPanel("biblioteca", { title, icon, group: "cidade"|"mente"|"vida", open(arg) }) */
  VR.registerPanel = (id, def) => { VR.PANELS[id] = Object.assign({ id }, def); };

  VR.STATIONS = VR.STATIONS || [];
  /* estação = prédio/santuário no mapa que abre um painel.
     VR.registerStation({ id, name, tile, desc, panel, arg, atrio: true, kingdoms: [idx…] }) */
  VR.registerStation = def => { const i = VR.STATIONS.findIndex(s => s.id === def.id); if (i >= 0) VR.STATIONS[i] = def; else VR.STATIONS.push(def); };

  /* entidades extras no mapa: VR.addEnts(idx => [{ t:"duty", id, x, y, … }]) */
  VR.ENT_HOOKS = VR.ENT_HOOKS || [];
  VR.addEnts = fn => VR.ENT_HOOKS.push(fn);
  /* interação e desenho por tipo: VR.onInteract("duty", e => …) · VR.onDraw("duty", (ctx, e, dx, dy, T, t, W) => …) */
  VR.INTERACT = VR.INTERACT || {}; VR.DRAW = VR.DRAW || {};
  VR.onInteract = (t, fn) => { VR.INTERACT[t] = fn; };
  VR.onDraw = (t, fn) => { VR.DRAW[t] = fn; };
})(window.VR);
