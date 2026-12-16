/* ==========================================================================
   VENCERPG 2.4 — Classes, poderes do herói e poderes dos aliados
   Cada classe tem 1 passivo e 2 poderes ativos (o 2º libera no nível 3).
   Cargas por dia: 1 por poder (+1 por nível da Mochila do Arsenal).
   Aliados (amigos da Guilda e as suas versões no Átrio) ajudam no mapa 1×/dia.
   Nada aqui dá XP: poder é atalho no mapa, não substitui ação real.
   ========================================================================== */
(function (VR) {
  "use strict";
  const U = VR.U, esc = U.esc, W = VR.World;
  const st = () => { const S = VR.S; S.powers = S.powers || {}; const P = S.powers; if (!P.used || P.used.dk !== U.dk()) P.used = { dk: U.dk() }; if (!P.allies || P.allies.dk !== U.dk()) P.allies = { dk: U.dk() }; return P; };
  const lvl = () => (VR.S && VR.S.hero.lvl) || 1;
  const UNLOCK2 = 3;

  /* ---------------- utilidades de mapa ---------------- */
  const dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
  const hero = () => ({ x: W.hx, y: W.hy });
  const seen = i => VR.bit.get(W.st._seen, i);
  const walk = i => VR.walkable(W.m.t[i]);
  function nearestEnt(pred) {
    let best = null, bd = 1e9; const h = hero();
    W.ents.forEach(e => { if (pred(e)) { const d = dist(e, h); if (d < bd) { bd = d; best = e; } } });
    return best;
  }
  /* caminho por BFS ignorando a névoa; revela o caminho (não acende: acender é mérito da recordação) */
  function guide(tx, ty, go = true) {
    const m = W.m, Wd = m.W, N = Wd * m.H, start = W.hy * Wd + W.hx, goal = ty * Wd + tx;
    const prev = new Int32Array(N).fill(-1); prev[start] = start; const q = [start]; let qi = 0, ok = false;
    while (qi < q.length) {
      const c = q[qi++]; if (c === goal) { ok = true; break; }
      const x = c % Wd, y = (c / Wd) | 0;
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dx, dy]) => { const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= Wd || ny >= m.H) return; const n = ny * Wd + nx; if (prev[n] >= 0 || !walk(n)) return; prev[n] = c; q.push(n); });
    }
    if (!ok) return 0;
    const path = []; let c = goal; while (c !== start) { path.push(c); c = prev[c]; }
    path.forEach((i, k) => { [0, 1, -1, Wd, -Wd].forEach(o => { const j = i + o; if (j >= 0 && j < N) VR.bit.set(W.st._seen, j); }); if (k % 3 === 0) setTimeout(() => W.burst(i % Wd, (i / Wd) | 0, "c", 2), Math.min(1600, (path.length - k) * 18)); });
    VR.save();
    if (go) W.goTo(tx, ty);
    return path.length;
  }
  function revealAround(x, y, r = 1) { const m = W.m; for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { const xx = x + dx, yy = y + dy; if (xx >= 0 && yy >= 0 && xx < m.W && yy < m.H) VR.bit.set(W.st._seen, yy * m.W + xx); } }
  const chestsLeft = () => [...W.ents.values()].filter(e => e.t === "chest" && !W.st.chests[e.id]);
  const villainsHere = () => VR.Villains.onMap(W.idx);
  function hurtVillain(v, frac) {
    const a = Math.max(1, Math.round(v.maxHp * frac)); v.hp = Math.max(1, v.hp - a);
    W.float(v.x, v.y, "-" + a, "#E97878"); W.burst(v.x, v.y, "r", 14);
    return a;
  }

  /* ---------------- tarô do dia (Cigano) ---------------- */
  const TAROT = {
    sol: { name: "O Sol", fx: "Lanterna mais forte o dia todo (+1 de luz).", omen: "O dia favorece quem começa cedo. A primeira tarefa abre todas as outras." },
    forca: { name: "A Força", fx: "+20% de dano nas batalhas.", omen: "O assunto que você mais evita está mais fraco do que parece." },
    roda: { name: "A Roda da Fortuna", fx: "+50% de ouro nos baús.", omen: "Um baú esquecido muda o seu dia. Olhe os cantos do mapa." },
    eremita: { name: "O Eremita", fx: "A lanterna não gasta óleo hoje.", omen: "Hoje rende mais estudar sozinho e em silêncio." },
    carro: { name: "O Carro", fx: "Você anda 20% mais rápido.", omen: "Movimento vence a dúvida. Comece antes de se sentir pronto." },
    temperanca: { name: "A Temperança", fx: "Vida regenera em dobro.", omen: "Pausas curtas vão segurar o seu foco. Respire entre os blocos." },
    mago: { name: "O Mago", fx: "+1 carga em cada poder hoje.", omen: "Você já tem as ferramentas. Falta só usar uma delas." },
    estrela: { name: "A Estrela", fx: "Vida e lanterna cheias agora.", omen: "Uma revisão de hoje vai voltar na prova. Faça-a com calma." },
    lua: { name: "A Lua", fx: "Os vilões deste reino aparecem na névoa.", omen: "O que assusta de longe é menor de perto. Encare um vilão." },
    mundo: { name: "O Mundo", fx: "Os aliados podem ajudar 2× hoje.", omen: "Você não precisa vencer sozinho hoje. Chame alguém." }
  };
  const tarotToday = () => { const P = st(); return P.tarot && P.tarot.dk === U.dk() ? P.tarot.card : null; };
  const tarotOn = k => { const c = cls(); return !!c && c.id === "cigano" && tarotToday() === k; };
  function drawTarot() {
    const P = st(); if (P.tarot && P.tarot.dk === U.dk()) return P.tarot.card;
    const keys = Object.keys(TAROT), k = keys[Math.floor(Math.random() * keys.length)];
    P.tarot = { dk: U.dk(), card: k, flipped: false };
    if (k === "estrela") { VR.S.hero.hp = VR.maxHp(); VR.S.hero.oil = 100; }
    if (k === "lua" && W.m) villainsHere().forEach(v => revealAround(v.x, v.y, 1));
    VR.save(); return k;
  }
  function tarotSheet() {
    const k = drawTarot(), c = TAROT[k], P = st();
    VR.sheet({ title: "Tarô do dia", eyebrow: "Visão do Cigano", cls: "small vr-tarot-sh", body: `<div class="vr-tarot ${P.tarot.flipped ? "flip" : ""}" data-card><div class="vr-tarot-in"><div class="vr-tarot-back"><i></i><span>toque para virar</span></div><div class="vr-tarot-front"><small>Arcano do dia</small><b>${esc(c.name)}</b><img src="${U.url("assets/px/icons/crystal.webp")}" alt=""><p>${esc(c.fx)}</p></div></div></div><p class="vr-p vr-tarot-omen" ${P.tarot.flipped ? "" : "hidden"}><b>Presságio:</b> ${esc(c.omen)}</p>`,
      render: sh => { const el = sh.body.querySelector("[data-card]"); el.onclick = () => { if (el.classList.contains("flip")) return; el.classList.add("flip"); P.tarot.flipped = true; VR.save(); VR.sfx("brilho"); VR.buzz(20); sh.body.querySelector(".vr-tarot-omen").hidden = false; VR.emit("hud"); }; } });
  }

  /* ---------------- previsões (Bola de Cristal e Ler a Mão) ---------------- */
  /* chance de lembrar agora: curva exponencial com estabilidade pelo estágio da revisão espaçada */
  function recallChance(c, now = Date.now()) {
    const STG = Array.isArray(VR.SRS) ? VR.SRS : [0, 1, 3, 7, 16, 30, 60];
    const stab = Math.max(0.4, (STG[c.stage || 0] || 0.4) * (1 + Math.min(4, c.hits || 0) * 0.15) - (c.miss || 0) * 0.1);
    const days = c.last ? (now - c.last) / VR.DAY : 1;
    return U.clamp(Math.pow(0.9, days / stab), 0.05, 0.99);
  }
  const short = (s, n) => { s = String(s || ""); return s.length > n ? s.slice(0, n - 1) + "…" : s; };
  function prophecy() {
    const now = Date.now(), act = VR.S.villains.filter(v => v.status !== "derrotado" && v.end > now && v.start <= now);
    const flee = act.sort((a, b) => a.end - b.end)[0];
    const endTom = new Date(); endTom.setHours(23, 59, 59, 999); const tom = endTom.getTime() + VR.DAY;
    const dueNow = VR.Cards.due(now).length, dueTom = VR.S.cards.filter(c => c.due <= tom).length - dueNow;
    const weak = VR.S.cards.filter(c => !c.virtual && c.last).sort((a, b) => recallChance(a) - recallChance(b))[0];
    const P = VR.S.profile, chrono = P && P.d ? { manha: "pela manhã", tarde: "à tarde", noite: "à noite" }[P.d.chrono] : "";
    const out = [];
    if (flee) out.push(`<b>${esc(flee.name)}</b> foge em <b>${U.fmtDur(flee.end - now)}</b>${flee.map !== W.idx ? " (está em outro reino)" : ""}. Se não for enfrentado, volta mais forte.`);
    else out.push("Nenhum vilão de prazo está para fugir. O caminho está limpo.");
    out.push(`Amanhã chegam <b>${Math.max(0, dueTom)}</b> carta(s) para revisão${dueNow ? `, além das <b>${dueNow}</b> que já esperam hoje` : ""}.`);
    if (weak) out.push(`A carta mais perto de ser esquecida: <i>${esc(short(weak.q, 70))}</i> (${Math.round(recallChance(weak) * 100)}% de chance de lembrar).`);
    if (chrono) out.push(`Seu foco tende a render mais ${chrono}. Guarde a tarefa difícil para essa hora.`);
    return out;
  }
  function crystalBall() {
    let n = 0;
    W.ents.forEach(e => { if (e.t === "villain" || (e.t === "chest" && !W.st.chests[e.id]) || (e.t === "rune" && !(W.st.runes[e.id] || {}).ok)) { revealAround(e.x, e.y, 1); n++; } });
    VR.save();
    VR.sheet({ title: "Bola de Cristal", eyebrow: "O futuro próximo", cls: "small", body: `<div class="vr-crystal" aria-hidden="true"><i></i></div><p class="vr-hint">${n} segredo(s) deste reino agora aparecem na névoa.</p><ul class="vr-proph">${prophecy().map(l => `<li>${l}</li>`).join("")}</ul><div class="vr-row end"><button class="vr-btn" data-close>Fechar</button></div>` });
    return true;
  }
  function palmRead() {
    const cards = VR.S.cards.filter(c => !c.virtual).map(c => ({ c, p: recallChance(c) })).sort((a, b) => a.p - b.p).slice(0, 6);
    if (!cards.length) { VR.toast("Sem cartas ainda. Crie cartas ou importe do Anki, e a mão terá o que mostrar."); return false; }
    VR.sheet({ title: "Ler a Mão", eyebrow: "Linhas da memória", cls: "small", body: `<p class="vr-hint">As linhas mostram o que está por apagar. Reforce a mais fraca agora e mude esse futuro.</p><div class="vr-palm">${cards.map(({ c, p }) => `<div class="vr-palm-r"><span>${esc(short(c.q, 64))}</span><div class="vr-bar thin ${p < 0.5 ? "foe" : "me"}"><i style="width:${Math.round(p * 100)}%"></i></div><b>${Math.round(p * 100)}%</b></div>`).join("")}</div><div class="vr-palm-q"></div><div class="vr-row end"><button class="vr-btn ghost" data-close>Fechar</button><button class="vr-btn" data-go>Reforçar a mais fraca</button></div>`,
      render: sh => { sh.body.querySelector("[data-go]").onclick = e => { e.target.closest(".vr-row").remove(); const c = cards[0].c; VR.recall(sh.body.querySelector(".vr-palm-q"), c).then(r => { VR.Cards.grade(c, r.easy ? 3 : r.g); if (r.g >= 1) { VR.S.stats.ok++; VR.today().ok++; } VR.save(); sh.close(true); VR.toast(r.g >= 2 ? "Linha reforçada. Esse futuro mudou." : "Agora ela volta logo para revisão."); }); }; } });
    return true;
  }

  /* ---------------- mira (poderes que escolhem um ponto) ---------------- */
  let aim = null;
  function startAim(pw, range, onPick) {
    aim = { pw: pw.id, range, onPick }; renderHud();
    VR.toast(`${esc(pw.name)}: toque num ponto já visto do mapa${range ? ` (até ${range} passos)` : ""}. Toque no botão de novo para cancelar.`);
  }
  VR.tapHook = function (tx, ty) {
    if (!aim) return false;
    const m = W.m, i = ty * m.W + tx;
    if (tx < 0 || ty < 0 || tx >= m.W || ty >= m.H || !seen(i) || !walk(i)) { VR.toast("Esse ponto ainda está na névoa ou é parede."); return true; }
    if (aim.range && dist({ x: tx, y: ty }, hero()) > aim.range) { VR.toast(`Longe demais: até ${aim.range} passos.`); return true; }
    const a = aim; aim = null; a.onPick(tx, ty); renderHud(); return true;
  };
  VR.HERO_FX.push({ under(ctx, cx, dy, T) {
    if (!aim || !aim.range) return;
    ctx.save(); ctx.strokeStyle = "rgba(88,220,203,.6)"; ctx.setLineDash([6, 6]); ctx.lineWidth = 2;
    const r = aim.range * T, cy = dy + T / 2;
    ctx.beginPath(); ctx.moveTo(cx, cy - r); ctx.lineTo(cx + r, cy); ctx.lineTo(cx, cy + r); ctx.lineTo(cx - r, cy); ctx.closePath(); ctx.stroke(); ctx.restore();
  } });

  /* ---------------- classes ---------------- */
  const CLASSES = {
    guerreiro: { name: "Guerreiro", tag: "Disciplina e força", icon: "sword", passive: "Golpes causam +15% de dano.",
      powers: [
        { id: "investida", name: "Investida", icon: "bolt", desc: "A próxima batalha começa com fúria: +50% de dano até ela acabar.", run: () => { st().investida = true; VR.toast("Investida pronta: <b>+50% de dano</b> na próxima batalha."); return true; } },
        { id: "grito", name: "Grito de Guerra", icon: "fire", desc: "Todos os vilões deste reino perdem 15% da vida.", run: () => { const vs = villainsHere(); if (!vs.length) { VR.toast("Nenhum vilão ativo neste reino para ouvir o grito."); return false; } vs.forEach(v => hurtVillain(v, 0.15)); VR.buzz([40, 30, 60]); VR.toast(`O grito ecoou: ${vs.length} vilão(ões) feridos.`); VR.save(); return true; } }
      ] },
    mago: { name: "Mago", tag: "Conhecimento e mistério", icon: "staff", passive: "Lanterna mais forte (+1 de luz).",
      powers: [
        { id: "clarao", name: "Clarão Arcano", icon: "holy", desc: "Revela o mapa inteiro deste reino.", run: () => { W.revealAll(); W.burst(W.hx, W.hy, "c", 40); VR.toast("O clarão revelou o reino. Acender as runas continua sendo com você."); return true; } },
        { id: "portal", name: "Portal Arcano", icon: "map", desc: "Teleporte para qualquer ponto já visto do reino.", run: pw => { startAim(pw, 0, (x, y) => { spend(pw); W.teleport(x, y); }); return null; } }
      ] },
    ladino: { name: "Ladino", tag: "Atalhos e surpresa", icon: "key", passive: "+25% de ouro nos baús.",
      powers: [
        { id: "passo", name: "Passo Sombrio", icon: "feather", desc: "Salta pela sombra até 8 passos, até por cima de paredes.", run: pw => { startAim(pw, 8, (x, y) => { spend(pw); W.teleport(x, y); }); return null; } },
        { id: "maos", name: "Mãos Leves", icon: "coin", desc: "Abre de longe os baús comuns num raio de 10 passos.", run: () => { const cs = chestsLeft().filter(e => (e.tier || 0) < 2 && dist(e, hero()) <= 10); if (!cs.length) { VR.toast("Nenhum baú comum por perto."); return false; } cs.forEach((e, k) => setTimeout(() => VR.openChest(e), k * 700)); return true; } }
      ] },
    curandeiro: { name: "Curandeiro", tag: "Cuidado e apoio", icon: "holy", passive: "A vida se regenera em dobro.",
      powers: [
        { id: "prece", name: "Prece", icon: "pocao", desc: "Vida e lanterna cheias.", run: () => { VR.S.hero.hp = VR.maxHp(); VR.S.hero.oil = 100; VR.sfx("cura"); W.burst(W.hx, W.hy, "c", 24); VR.toast("Prece atendida: vida e lanterna cheias."); return true; } },
        { id: "escudo", name: "Escudo de Luz", icon: "escudo", desc: "Absorve o próximo golpe que você levar hoje.", run: () => { VR.S.buffs = VR.S.buffs || {}; VR.S.buffs.escudo = U.dk(); VR.toast("Escudo de luz ativo até o próximo golpe."); return true; } }
      ] },
    bardo: { name: "Bardo", tag: "Gente e ritmo", icon: "feather", passive: "Aliados podem ajudar 2× por dia.",
      powers: [
        { id: "cancao", name: "Canção de Coragem", icon: "medal", desc: "+25% de dano na próxima batalha.", run: () => { VR.S.buffs = VR.S.buffs || {}; VR.S.buffs.dano = U.dk(); VR.toast("Canção de coragem: <b>+25% de dano</b> na próxima batalha."); return true; } },
        { id: "balada", name: "Balada do Eco", icon: "boost", desc: "Todos os aliados podem ajudar de novo hoje.", run: () => { const P = st(); P.allies = { dk: U.dk() }; VR.S.friends.forEach(f => f.usedDay = ""); VR.toast("A balada ecoou: seus aliados estão prontos de novo."); return true; } }
      ] },
    patrulheiro: { name: "Patrulheiro", tag: "Rotina e caminho", icon: "telescope", passive: "Anda 10% mais rápido.",
      powers: [
        { id: "faro", name: "Faro", icon: "eye", desc: "Mostra e percorre o caminho até a runa, baú ou vilão mais próximo.", run: () => { const e = nearestEnt(e => (e.t === "rune" && !(W.st.runes[e.id] || {}).ok) || (e.t === "chest" && !W.st.chests[e.id]) || e.t === "villain"); if (!e) { VR.toast("O faro não achou nada novo neste reino."); return false; } const n = guide(e.x, e.y); if (!n) { VR.toast("Não há caminho até lá."); return false; } W.want = e.y * W.m.W + e.x; VR.toast(`Rastro encontrado: ${n} passos.`); return true; } },
        { id: "armadilha", name: "Armadilha", icon: "bomba", desc: "Prende o vilão mais próximo: ele leva 1 dia a mais para fugir.", run: () => { const v = villainsHere().sort((a, b) => dist(a, hero()) - dist(b, hero()))[0]; if (!v) { VR.toast("Nenhum vilão ativo neste reino."); return false; } v.end += VR.DAY; W.burst(v.x, v.y, "g", 16); VR.toast(`${esc(v.name)} caiu na armadilha: +1 dia antes de fugir.`); VR.save(); return true; } }
      ] },
    cigano: { name: "Cigano", tag: "Vidente: prevê o futuro", icon: "crystal", passive: "Tira uma carta do tarô por dia, com um efeito para o dia.",
      powers: [
        { id: "bola", name: "Bola de Cristal", icon: "crystal", desc: "Revela os segredos do reino e prevê o que vem: o vilão que vai fugir, as cartas de amanhã, a carta por esquecer.", run: crystalBall },
        { id: "mao", name: "Ler a Mão", icon: "scroll", desc: "Mostra as cartas com menor chance de lembrar agora e deixa reforçar a mais fraca.", run: palmRead }
      ] }
  };
  Object.keys(CLASSES).forEach(k => CLASSES[k].id = k);
  function cls() { const P = VR.S && VR.S.powers; return P && P.cls ? CLASSES[P.cls] || null : null; }

  /* cargas */
  const maxCharges = () => 1 + (VR.upg ? VR.upg("mochila") : 0) + (tarotOn("mago") ? 1 : 0);
  const left = pw => Math.max(0, maxCharges() - (st().used[pw.id] || 0));
  const unlocked = k => k === 0 || lvl() >= UNLOCK2;
  function spend(pw) { const P = st(); P.used[pw.id] = (P.used[pw.id] || 0) + 1; VR.save(); VR.sfx("brilho"); VR.buzz(18); VR.emit("hud"); VR.emit("power", pw.id); }
  function usePower(k) {
    const c = cls(); if (!c) { classPanel(); return; }
    const pw = c.powers[k]; if (!pw) return;
    if (aim && aim.pw === pw.id) { aim = null; VR.toast("Mira cancelada."); renderHud(); return; }
    if (!unlocked(k)) { VR.toast(`${esc(pw.name)} libera no nível ${UNLOCK2}.`); return; }
    if (!left(pw)) { VR.toast(`${esc(pw.name)} já foi usado hoje. Volta amanhã${VR.upg && !VR.upg("mochila") ? " (a Mochila do Arsenal dá cargas extras)" : ""}.`); return; }
    if (VR.sheets()) return;
    const r = pw.run(pw);
    if (r === true) spend(pw);
  }

  /* ---------------- aliados ---------------- */
  const ALLY = {
    batedor: { name: "Batedor", icon: "map", desc: "Abre a trilha até o portal do reino.", run: () => { const p = nearestEnt(e => e.t === "portal"); if (!p) { VR.toast("Este reino não tem portal."); return false; } const n = guide(p.x, p.y); if (!n) { VR.toast("Não há caminho até o portal."); return false; } VR.toast(`Trilha aberta até o portal: ${n} passos.`); return true; } },
    guardiao: { name: "Guardião", icon: "escudo", desc: "Escudo que absorve o próximo golpe.", run: () => { VR.S.buffs = VR.S.buffs || {}; VR.S.buffs.escudo = U.dk(); VR.toast("Escudo ativo até o próximo golpe."); return true; } },
    ferreiro: { name: "Ferreiro", icon: "key", desc: "Arromba o baú mais próximo, até o selado.", run: () => { const e = nearestEnt(e => e.t === "chest" && !W.st.chests[e.id]); if (!e) { VR.toast("Nenhum baú fechado neste reino."); return false; } revealAround(e.x, e.y, 1); VR.openChest(Object.assign({}, e, { force: true })); return true; } },
    guerreiro: { name: "Guerreiro", icon: "sword", desc: "Fere o vilão mais próximo em 25% da vida.", run: () => { const v = villainsHere().sort((a, b) => dist(a, hero()) - dist(b, hero()))[0]; if (!v) { VR.toast("Nenhum vilão ativo neste reino."); return false; } revealAround(v.x, v.y, 1); const a = hurtVillain(v, 0.25); VR.toast(`Golpe aliado: ${esc(v.name)} perdeu ${a} de vida.`); VR.save(); VR.emit("villains"); return true; } },
    lanterneiro: { name: "Lanterneiro", icon: "torch", desc: "Lanterna cheia e luz extra hoje.", run: () => { VR.S.hero.oil = 100; VR.S.buffs = VR.S.buffs || {}; VR.S.buffs.luz = U.dk(); VR.toast("Luz extra e lanterna cheia."); return true; } },
    curandeiro: { name: "Curandeiro", icon: "pocao", desc: "Cura 40 de vida.", run: () => { VR.heal(40); VR.sfx("cura"); W.burst(W.hx, W.hy, "c", 16); VR.toast("+40 de vida."); return true; } },
    mensageiro: { name: "Mensageiro", icon: "feather", desc: "Leva você até a fonte descoberta mais próxima (ou à entrada).", run: () => { const fo = W.st.fount || {}; const f = nearestEnt(e => e.t === "fountain" && fo[e.id]); const p = f ? [f.x, f.y] : W.m.entry; const q = W.nearFree(p, 1) || p; W.teleport(q[0], q[1]); VR.toast(f ? "O mensageiro te levou até a fonte." : "O mensageiro te levou até a entrada do reino."); return true; } }
  };
  const ALLY_K = Object.keys(ALLY);
  const hash = s => { let h = 0; for (const ch of String(s)) h = (h * 31 + ch.charCodeAt(0)) | 0; return Math.abs(h); };
  function allies() {
    const out = [], N = VR.NPCS || {};
    [["constante", "lanterneiro", 1], ["executor", "guerreiro", 3], ["estrategista", "batedor", 5]].forEach(([id, pw, lv]) => { if (N[id]) out.push({ id: "npc:" + id, name: N[id].name, look: N[id].look || id, power: pw, lv, npc: true }); });
    (VR.S.friends || []).forEach(f => out.push({ id: "f:" + f.id, name: f.name, look: "constante", power: f.power && ALLY[f.power] ? f.power : ALLY_K[hash(f.name) % ALLY_K.length], lv: 1, f }));
    return out;
  }
  const allyUses = () => { const c = cls(); return (c && c.id === "bardo" ? 2 : 1) * (tarotOn("mundo") ? 2 : 1); };
  const allyLeft = a => Math.max(0, allyUses() - (st().allies[a.id] || 0));
  let summon = null;
  VR.HERO_FX.push({ over(ctx, cx, dy, T, t) {
    if (!summon) return; const age = (performance.now() - summon.t0) / 1000;
    if (age > 6) { summon = null; return; }
    const a = age < 0.4 ? age / 0.4 : age > 5.2 ? Math.max(0, (6 - age) / 0.8) : 1;
    VR.drawLPC(ctx, summon.look, 0, 0, cx + T * 1.05, dy + T * 0.95 + Math.sin(t * 3) * T * 0.04, T, a * 0.9);
  } });
  function callAlly(a) {
    if (lvl() < a.lv) { VR.toast(`${esc(a.name)} chega no nível ${a.lv}.`); return false; }
    if (!allyLeft(a)) { VR.toast(`${esc(a.name)} já ajudou hoje.`); return false; }
    const pw = ALLY[a.power]; if (!pw.run()) return false;
    const P = st(); P.allies[a.id] = (P.allies[a.id] || 0) + 1;
    if (a.f) a.f.usedDay = U.dk();
    summon = { look: a.look, t0: performance.now() };
    VR.sfx("ok"); VR.buzz(20); VR.save(); VR.emit("hud"); VR.emit("ally", a.power);
    return true;
  }
  function allySheet() {
    const list = allies();
    VR.sheet({ title: "Chamar aliado", eyebrow: "Ajuda no caminho", cls: "small", body: `<p class="vr-hint">Cada aliado ajuda ${allyUses()}× por dia. Convide amigos pela Guilda para ter mais aliados.</p><div class="vr-ally-l">${list.map((a, k) => { const pw = ALLY[a.power], lock = lvl() < a.lv, n = allyLeft(a); return `<button class="vr-ally ${lock || !n ? "off" : ""}" data-k="${k}"><img src="${U.url("assets/px/icons/" + pw.icon + ".webp")}" alt=""><span><b>${esc(a.name)}</b><small>${esc(pw.name)}: ${esc(pw.desc)}</small></span><em>${lock ? "nível " + a.lv : n ? "chamar" : "amanhã"}</em></button>`; }).join("")}</div><div class="vr-row end"><button class="vr-btn ghost" data-guild>Guilda</button><button class="vr-btn ghost" data-close>Fechar</button></div>`,
      render: sh => {
        sh.body.querySelectorAll("[data-k]").forEach(b => b.onclick = () => { const a = list[+b.dataset.k]; if (lvl() < a.lv || !allyLeft(a)) { callAlly(a); return; } sh.close(true); setTimeout(() => callAlly(a), 120); });
        sh.body.querySelector("[data-guild]").onclick = () => { sh.close(true); VR.openPanel("guilda"); };
      } });
  }

  /* ---------------- passivos (ganchos de batalha, baú, regeneração, lanterna, velocidade) ---------------- */
  VR.dmgMul = () => { let m = 1; const c = cls(); if (!c) return m; if (c.id === "guerreiro") m *= 1.15; if (st().investida) m *= 1.5; if (tarotOn("forca")) m *= 1.2; return m; };
  VR.goldMul = () => { let m = 1; const c = cls(); if (c && c.id === "ladino") m *= 1.25; if (tarotOn("roda")) m *= 1.5; return m; };
  VR.regenMul = () => { const c = cls(); return (c && c.id === "curandeiro" ? 2 : 1) * (tarotOn("temperanca") ? 2 : 1); };
  VR.oilFree = () => tarotOn("eremita");
  VR.on("battleEnd", () => { const P = VR.S && VR.S.powers; if (P && P.investida) { P.investida = false; VR.save(); } });
  function wrapLate() {
    if (typeof VR.lightBase === "function" && !VR.lightBase.__powers) { const b = VR.lightBase; VR.lightBase = function () { let v = b.apply(this, arguments); try { const c = cls(); if (c && c.id === "mago") v += 1; if (tarotOn("sol")) v += 1; } catch (e) {} return v; }; VR.lightBase.__powers = true; }
    if (!(VR.speedMul && VR.speedMul.__powers)) { const sb = typeof VR.speedMul === "function" ? VR.speedMul : () => 1; VR.speedMul = function () { let v = sb.apply(this, arguments); try { const c = cls(); if (c && c.id === "patrulheiro") v *= 1.1; if (tarotOn("carro")) v *= 1.2; } catch (e) {} return v; }; VR.speedMul.__powers = true; }
  }
  wrapLate();

  /* ---------------- escolha de classe ---------------- */
  function choose(k, free) {
    const P = st(); if (!CLASSES[k]) return false;
    if (P.cls === k) return true;
    if (P.cls && !free && P.chosenAt && Date.now() - P.chosenAt < 7 * VR.DAY) { VR.toast(`Você pode trocar de classe em ${U.fmtDur(P.chosenAt + 7 * VR.DAY - Date.now())}.`); return false; }
    P.cls = k; P.chosenAt = Date.now(); aim = null;
    VR.save(); VR.emit("hud"); VR.emit("class", k);
    return true;
  }
  function classPanel() {
    const P = st(), cur = cls(), rec = (VR.S.profile && VR.S.profile.d && VR.S.profile.d.classes) || [];
    const card = k => { const c = CLASSES[k]; return `<div class="vr-cls ${cur && cur.id === k ? "on" : ""} ${rec.includes(k) ? "rec" : ""}">
      <div class="vr-cls-h"><img src="${U.url("assets/px/icons/" + c.icon + ".webp")}" alt=""><span><b>${esc(c.name)}</b><small>${esc(c.tag)}</small></span>${cur && cur.id === k ? `<em>sua classe</em>` : rec[0] === k ? `<em class="r">recomendada</em>` : rec.includes(k) ? `<em class="r">combina</em>` : ""}</div>
      <p><b>Passivo:</b> ${esc(c.passive)}</p>
      ${c.powers.map((p, i) => `<p class="vr-cls-p"><img src="${U.url("assets/px/icons/" + p.icon + ".webp")}" alt=""><span><b>${esc(p.name)}</b>${i ? ` <small>(nível ${UNLOCK2})</small>` : ""}<br>${esc(p.desc)}</span></p>`).join("")}
      ${cur && cur.id === k ? "" : `<button class="vr-btn ${cur ? "ghost" : ""} wide" data-pick="${k}">${cur ? "Trocar para " : "Escolher "}${esc(c.name)}</button>`}</div>`; };
    const order = Object.keys(CLASSES).sort((a, b) => ((cur && cur.id === b) - (cur && cur.id === a)) || (rec.includes(b) - rec.includes(a)));
    VR.sheet({ title: "Classe e poderes", eyebrow: cur ? "Nível " + lvl() + " · " + cur.name : "Escolha o seu caminho", body: `<p class="vr-hint">Os poderes recarregam todo dia e ficam nos botões redondos à direita do mapa. O 2º poder libera no nível ${UNLOCK2}.${P.cls ? " Trocar de classe: 1 vez a cada 7 dias." : ""}</p>
      ${cur && cur.id === "cigano" ? `<button class="vr-btn wide" data-tarot>${tarotToday() && P.tarot.flipped ? "Ver o tarô de hoje: " + esc(TAROT[tarotToday()].name) : "Tirar a carta do dia"}</button>` : ""}
      <div class="vr-cls-l">${order.map(card).join("")}</div>
      ${!VR.S.profile ? `<p class="vr-hint">Não sabe qual escolher? <button class="vr-btn ghost sm" data-quiz>Responder o Oráculo</button></p>` : ""}`,
      render: sh => {
        sh.body.querySelectorAll("[data-pick]").forEach(b => b.onclick = () => { const k = b.dataset.pick; const go = () => { if (choose(k)) { sh.close(true); VR.toast(`Agora você é <b>${esc(CLASSES[k].name)}</b>. Os poderes ficam nos botões redondos à direita.`); if (k === "cigano") setTimeout(tarotSheet, 400); } }; if (cur) VR.confirm(`Trocar para ${CLASSES[k].name}? Depois só daqui a 7 dias.`).then(ok => ok && go()); else go(); });
        const t = sh.body.querySelector("[data-tarot]"); if (t) t.onclick = () => { sh.close(true); tarotSheet(); };
        const q = sh.body.querySelector("[data-quiz]"); if (q) q.onclick = () => { sh.close(true); if (VR.Quiz) VR.Quiz.open(); };
      } });
  }
  VR.registerPanel("classe", { title: "Classe e poderes", desc: "Sua classe, poderes e aliados", icon: "staff", group: "cidade", open: classPanel });

  /* ---------------- HUD: botões de poder ---------------- */
  function renderHud() {
    const box = document.getElementById("hPowers"); if (!box || !VR.S) return;
    const c = cls();
    const btn = k => { const p = c.powers[k], lock = !unlocked(k), n = lock ? 0 : left(p); return `<button class="hud-pw ${lock || !n ? "empty" : ""} ${aim && aim.pw === p.id ? "armed" : ""}" data-pw="${k}" aria-label="${esc(p.name)}" title="${esc(p.name)}"><img src="${U.url("assets/px/icons/" + p.icon + ".webp")}" alt="">${lock ? `<b>nv${UNLOCK2}</b>` : n > 1 ? `<b>${n}</b>` : ""}</button>`; };
    const al = allies().filter(a => lvl() >= a.lv), ready = al.filter(a => allyLeft(a)).length;
    box.innerHTML = (c ? btn(0) + btn(1) : `<button class="hud-pw empty" data-cls aria-label="Escolher classe" title="Escolher classe"><img src="${U.url("assets/px/icons/staff.webp")}" alt=""><b>!</b></button>`)
      + (al.length ? `<button class="hud-pw ally ${ready ? "" : "empty"}" data-ally aria-label="Chamar aliado" title="Aliados"><img src="${U.url("assets/px/icons/helm.webp")}" alt="">${ready ? `<b>${ready}</b>` : ""}</button>` : "");
    box.querySelectorAll("[data-pw]").forEach(b => b.onclick = e => { e.stopPropagation(); usePower(+b.dataset.pw); });
    const cb = box.querySelector("[data-cls]"); if (cb) cb.onclick = e => { e.stopPropagation(); classPanel(); };
    const ab = box.querySelector("[data-ally]"); if (ab) ab.onclick = e => { e.stopPropagation(); allySheet(); };
  }
  VR.on("hud", renderHud);
  VR.on("enter", () => { aim = null; renderHud(); });
  VR.on("boot", () => {
    wrapLate(); renderHud();
    if (cls() && cls().id === "cigano" && !tarotToday()) setTimeout(() => { if (!VR.sheets() && !document.querySelector(".vr-intro")) tarotSheet(); }, 1800);
  });

  VR.Powers = { CLASSES, ALLY, TAROT, cls, choose, use: usePower, allies, callAlly, recallChance, prophecy, tarotSheet, drawTarot, open: classPanel, render: renderHud, guide };
})(window.VR);
