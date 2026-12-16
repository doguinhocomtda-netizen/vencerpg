/* ==========================================================================
   VENCERPG — recordação e batalhas.
   Regra de ouro: só tentar lembrar causa dano. Errar marca um ponto de
   retorno (vai para a revisão espaçada), nunca uma bronca.
   ========================================================================== */
(function (VR) {
  "use strict";
  const U = VR.U;

  /* ---------------- cartão de recordação ---------------- */
  /* resolve {g: 0|1|2, easy, typed, sim, ms} — Fácil = g 2 + easy (gravar com VR.Cards.grade(c, r.easy ? 3 : r.g)) */
  /* cartas do Anki: HTML já sanitizado (vr-anki-core) + imagens do IndexedDB */
  let blobUrls = [];
  const plain = h => String(h || "").replace(/<br>/g, " ").replace(/<[^>]+>/g, "").replace(/&nbsp;/g, " ").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
  /* sanitiza também na hora de mostrar: cartas podem vir de backup editado à mão */
  const show = (card, k) => card.html && VR.AnkiCore ? VR.AnkiCore.sanitize(String(card[k] || "")) : U.esc(card[k]);
  function fillImgs(el) {
    if (!VR.AnkiStore) return;
    el.querySelectorAll("img[src]").forEach(im => {
      const name = im.getAttribute("src"); if (/^(blob|data|https?):/.test(name)) return;
      im.removeAttribute("src"); im.classList.add("vr-card-img");
      VR.AnkiStore.media(name).then(b => { if (!b) return im.remove(); const u = URL.createObjectURL(b); blobUrls.push(u); im.src = u; }).catch(() => im.remove());
    });
  }
  VR.recall = function (box, card, opt = {}) {
    blobUrls.forEach(u => URL.revokeObjectURL(u)); blobUrls = [];
    return new Promise(res => {
      const t0 = Date.now();
      const typed = VR.S.settings.typed !== false;
      box.innerHTML = `
        <div class="vr-card ${card.explain ? "explain" : ""}">
          <div class="vr-card-tag"><span>${U.esc(card.tag || "Geral")}</span>${card.src === "dojo" ? "<span>do Dojo</span>" : card.src === "edital" ? "<span>edital</span>" : card.src === "pao" ? "<span>PAO</span>" : card.src === "anki" ? "<span>Anki</span>" : ""}${card.stage ? `<span>nível ${card.stage}</span>` : ""}</div>
          <div class="vr-q">${show(card, "q")}</div>
          ${typed ? `<textarea class="vr-in" rows="${card.explain ? 4 : 2}" placeholder="${card.explain ? "Explique com suas palavras (ou fale em voz alta e só toque em Revelar)" : "Digite o que lembrar, sem consultar"}"></textarea>` : ""}
          <div class="vr-row"><button class="vr-btn wide" data-rev>Revelar resposta</button></div>
          <div class="vr-ans" hidden></div>
        </div>`;
      const ta = box.querySelector(".vr-in"), ans = box.querySelector(".vr-ans");
      if (card.html) fillImgs(box.querySelector(".vr-q"));
      if (ta && !opt.noFocus) setTimeout(() => { try { ta.focus({ preventScroll: true }); } catch (e) {} }, 120);
      if (ta) ta.addEventListener("keydown", e => { if (e.key === "Enter" && (e.ctrlKey || !card.explain) && !e.shiftKey) { e.preventDefault(); reveal(); } });
      const reveal = () => {
        if (!ans.hidden) return;
        const ms = Date.now() - t0, txt = ta ? ta.value.trim() : "";
        const sim = txt && card.a ? U.similar(txt, card.html ? plain(card.a) : card.a) : null;
        box.querySelector("[data-rev]").parentElement.remove();
        if (ta) ta.readOnly = true;
        const hint = sim == null ? "" : sim >= 0.75 ? `<p class="vr-hint ok">Parece certo (${Math.round(sim * 100)}% das palavras-chave).</p>` : sim >= 0.4 ? `<p class="vr-hint mid">Em parte (${Math.round(sim * 100)}% das palavras-chave).</p>` : `<p class="vr-hint bad">Pouco em comum com a resposta. Confira com calma.</p>`;
        ans.hidden = false;
        ans.innerHTML = `<div class="vr-a-lbl">Resposta</div><div class="vr-a">${card.a ? show(card, "a") : "(sem resposta cadastrada: avalie você mesmo)"}</div>${hint}
          <div class="vr-grade">
            <button class="vr-g bad" data-g="0"><b>De novo</b><small>volta em minutos</small></button>
            <button class="vr-g mid" data-g="1"><b>Difícil</b><small>meio golpe</small></button>
            <button class="vr-g ok" data-g="2"><b>Bom</b><small>golpe cheio</small></button>
            <button class="vr-g easy" data-g="3"><b>Fácil</b><small>golpe cheio, volta bem depois</small></button>
          </div>`;
        if (card.html) fillImgs(ans.querySelector(".vr-a"));
        const sug = sim == null ? null : sim >= 0.75 ? 2 : sim >= 0.4 ? 1 : 0;
        if (sug != null) ans.querySelector(`[data-g="${sug}"]`).classList.add("sug");
        ans.querySelectorAll("[data-g]").forEach(b => b.onclick = () => res({ g: Math.min(2, +b.dataset.g), easy: b.dataset.g === "3", typed: txt, sim, ms }));
        if (opt.onReveal) opt.onReveal();
      };
      box.querySelector("[data-rev]").onclick = reveal;
    });
  };

  /* ---------------- escolhe uma carta para uma runa ---------------- */
  function paoCard() {
    const P = ((VR.Mind && VR.Mind.paoList && VR.Mind.paoList().length) ? VR.Mind.paoList() : VR.Dojo.pao()).filter(p => p.p); if (!P.length) return null;
    const p = U.pick(P);
    const kind = U.pick(["p", "a", "o"].filter(k => p[k]));
    const lbl = { p: "a PESSOA", a: "a AÇÃO", o: "o OBJETO" }[kind];
    return { id: "pao:" + p.k + kind, virtual: true, src: "pao", tag: "PAO", q: `Par ${p.k}: qual é ${lbl}?`, a: p[kind] };
  }
  VR.pickCard = function (pref) {
    if (pref) { const c = VR.S.cards.find(x => x.id === pref); if (c) return c; }
    const due = VR.Cards.due();
    if (due.length) return U.pick(due.slice(0, 6));
    const r = Math.random();
    if (VR.S.cards.length && r < 0.55) return VR.Cards.deck(null, 4)[Math.floor(Math.random() * Math.min(4, VR.S.cards.length))];
    if (r < 0.75) { const p = paoCard(); if (p) return p; }
    const disc = U.pick(VR.disciplinas()); return VR.editalCards(disc, 1)[0] || { id: "x", virtual: true, q: "Diga em voz alta 3 coisas que você estudou ontem.", a: "", tag: "Geral" };
  };
  function persistVirtual(card) { // carta do edital/PAO que você errou vira carta sua (revisão espaçada)
    if (!card.virtual) return card;
    const ex = VR.S.cards.find(c => c.ref === card.id); if (ex) return ex;
    const c = VR.Cards.add({ q: card.q, a: card.a, tag: card.tag, src: card.src, ref: card.id }); return c;
  }

  /* ---------------- runa ---------------- */
  VR.runeInteract = function (e) {
    const W = VR.World, st = W.st, rs = st.runes[e.id];
    const revisit = rs && rs.due <= Date.now();
    if (rs && rs.ok && !revisit) {
      VR.toast(`Runa acesa. Volta a pedir revisão em ${U.fmtDur(rs.due - Date.now())}.`);
      return;
    }
    const card = VR.pickCard(rs && rs.card);
    const sh = VR.sheet({ title: revisit ? "Volte depois. Teste novamente." : "Não basta visualizar. Tente lembrar.", eyebrow: (revisit ? "Revisão · " : "Runa · ") + W.m.reino.name, cls: "rune" });
    let retried = false;
    const ask = () => VR.recall(sh.body, card).then(r => {
      if (r.g <= 0 && !retried && VR.hasPerk && VR.hasPerk("ligacao")) {
        retried = true;
        sh.set(`<div class="vr-result"><div class="vr-res-ic">↺</div><h3>Ligação: mais uma tentativa.</h3><p>Monte uma imagem ligando a pergunta à resposta e tente de novo.</p><button class="vr-btn wide" data-retry>Tentar de novo</button></div>`);
        return new Promise(res => { sh.body.querySelector("[data-retry]").onclick = () => res(ask()); });
      }
      return r;
    });
    ask().then(r => {
      if (!r) return;
      const S = VR.S; S.stats.recalls++;
      let real = card;
      if (r.g > 0) {
        if (!card.virtual) VR.Cards.grade(card, r.easy ? 3 : r.g);
        S.stats.ok++; VR.today().ok++;
        const n = W.lightTrail(e.x, e.y);
        const xp = VR.reward({ area: "estudo", kind: "runa", txt: "Runa acesa em " + W.m.reino.name, xp: (r.g === 2 ? 12 : 7) + (r.sim >= 0.75 ? 4 : 0) + Math.min(10, Math.floor(n / 6)), units: { questions: 1, correct: 1 }, silent: true }).xp;
        S.hero.oil = Math.min(100, S.hero.oil + (r.g === 2 ? 30 : 18));
        st.runes[e.id] = { ok: 1, card: card.virtual ? "" : card.id, due: card.virtual ? Date.now() + 3 * VR.DAY : card.due, at: Date.now(), n: (rs ? rs.n : 0) + 1 };
        // resolve o ponto de retorno ligado a essa runa
        S.marks.filter(k => k.rune === e.id && k.map === W.idx && !k.done).forEach(k => { k.done = Date.now(); });
        W.float(e.x, e.y, "+" + xp + " XP", "#F3C969"); VR.sfx("brilho"); VR.buzz(20);
        sh.set(`<div class="vr-result ok"><div class="vr-res-ic">✦</div><h3>${revisit ? "O caminho continua aceso." : "Cada tentativa abre um caminho."}</h3><p>${n} passos do caminho acenderam. +${xp} XP · lanterna recarregada.</p>
          ${VR.portalHave(W.idx) === VR.portalNeed(W.idx) && VR.S.unlocked <= W.idx + 1 ? `<p class="vr-gold">O portal deste reino se abriu!</p>` : ""}
          <button class="vr-btn wide" data-close>Seguir explorando</button></div>`);
        if (VR.portalHave(W.idx) === VR.portalNeed(W.idx)) VR.emit("portal", W.idx);
      } else {
        real = persistVirtual(card); if (real && !real.virtual) VR.Cards.grade(real, 0);
        S.stats.miss++; VR.today().miss++;
        VR.reward({ area: "estudo", kind: "runa", txt: "Tentativa numa runa (errar também treina)", xp: 3, units: { questions: 1 }, silent: true });
        st.runes[e.id] = { ok: 0, card: real ? real.id : "", due: Date.now() + VR.DAY - VR.HOUR, at: Date.now(), n: (rs ? rs.n : 0) + 1 };
        if (!S.marks.some(k => k.rune === e.id && k.map === W.idx && !k.done)) S.marks.push({ id: U.uid(), map: W.idx, x: e.x, y: e.y, rune: e.id, card: real ? real.id : "", q: card.q, tag: card.tag, ts: Date.now(), due: Date.now() + VR.DAY - VR.HOUR });
        VR.sfx("erro");
        sh.set(`<div class="vr-result miss"><div class="vr-res-ic">!</div><h3>Você não perdeu o caminho.</h3><p>Encontrou o próximo ponto de treino. Esta runa fica marcada em coral e pede revisão amanhã. O Reflexo também vai cobrar essa carta.</p>
          <button class="vr-btn wide" data-close>Entendi</button></div>`);
      }
      VR.save(); VR.emit("hud");
    });
  };

  /* ================= BATALHA ================= */
  function arenaHtml(v, opt) {
    const isRef = opt && opt.reflexo;
    return `<div class="vr-bt">
      <div class="vr-bt-top">
        <div class="vr-bt-foe ${VR.Villains.phase(v) === "furia" ? "fury" : ""}">
          <div class="vr-bt-sprite">${isRef ? "" : `<img src="${U.url("assets/px/bosses/" + v.sprite + ".webp")}" alt="">`}</div>
          <div class="vr-bt-info"><b>${U.esc(v.name)}</b><small>${U.esc((VR.KINDS[v.kind] || {}).name || "")}${VR.Villains.phase(v) === "furia" ? " · em fúria" : ""}</small>
            <div class="vr-bar foe"><i data-foehp></i><span data-foetxt></span></div></div>
        </div>
        <div class="vr-bt-me"><span>Você</span><div class="vr-bar me"><i data-mehp></i><span data-metxt></span></div><span class="vr-combo" data-combo></span></div>
      </div>
      <div class="vr-bt-stage" data-stage></div>
      <div class="vr-bt-foot"><button class="vr-btn ghost sm" data-flee>Recuar (o dano fica)</button><span class="vr-mono" data-count></span></div>
    </div>`;
  }

  VR.battle = function (v, opt = {}) {
    if (VR.S.hero.hp <= 0) { VR.toast("Sem vida para lutar. Descanse numa fonte ou espere a vida voltar (1 a cada 6 min).", "warn"); return; }
    const S = VR.S;
    v.met = v.met || Date.now();
    const B = { v, dmg: 0, hits: 0, miss: 0, combo: 0, comboMax: 0, t0: Date.now(), missed: [], xp: 0, rounds: 0, done: false };
    const sh = VR.sheet({ title: "", cls: "battle full", sticky: true, noClose: true });
    sh.set(arenaHtml(v, opt));
    const $ = s => sh.body.querySelector(s), stage = $("[data-stage]");
    const fury = () => VR.Villains.phase(v) === "furia";
    const paint = () => {
      $("[data-foehp]").style.width = (100 * v.hp / v.maxHp) + "%"; $("[data-foetxt]").textContent = `${Math.ceil(v.hp)}/${v.maxHp}`;
      $("[data-mehp]").style.width = (100 * S.hero.hp / VR.maxHp()) + "%"; $("[data-metxt]").textContent = `${S.hero.hp}/${VR.maxHp()}`;
      $("[data-combo]").textContent = B.combo >= 2 ? `COMBO ×${B.combo}` : "";
    };
    paint();
    const hitFoe = (amt) => {
      let a = amt * (1 + Math.min(0.5, B.combo * 0.1));
      if (VR.buffOn("dano")) a *= 1.25;
      try { if (VR.dmgMul) a *= VR.dmgMul(); } catch (e) {}
      if (S.hero.pet === "dragao") a *= 1.1;
      a = Math.round(a);
      v.hp = Math.max(0, v.hp - a); B.dmg += a;
      const sp = $(".vr-bt-sprite"); if (sp) { sp.classList.remove("hit"); void sp.offsetWidth; sp.classList.add("hit"); }
      VR.sfx("golpe"); VR.buzz(15); paint(); VR.save();
      return a;
    };
    const hitMe = (amt) => {
      if (VR.buffOn("escudo")) { VR.useBuff("escudo"); VR.toast("O escudo do seu amigo absorveu o golpe."); return 0; }
      const a = Math.round(amt * (fury() ? 1.5 : 1));
      VR.hurt(a); VR.sfx("dano"); VR.buzz([30, 40, 30]);
      sh.el.classList.remove("shake"); void sh.el.offsetWidth; sh.el.classList.add("shake");
      paint(); return a;
    };
    B.hitFoe = hitFoe; B.hitMe = hitMe; B.paint = paint;
    const finish = (why) => {
      if (B.done) return; B.done = true;
      if (VR.buffOn("dano")) VR.useBuff("dano");
      try { VR.emit("battleEnd", { v, won: v.hp <= 0, reflexo: !!opt.reflexo }); } catch (e) {}
      const won = v.hp <= 0;
      if (won && !opt.reflexo) { v.acc = B.hits / Math.max(1, B.hits + B.miss); VR.Villains.defeat(v); }
      const units = { questions: B.hits + B.miss, correct: B.hits, minutes: Math.round((Date.now() - B.t0) / 60000) };
      if (won && opt.reflexo) { S.stats.reflexo++; VR.reward({ area: "estudo", kind: "reflexo", txt: "Duelo vencido contra o Reflexo", xp: 30 + B.hits * 4, units, silent: true }); }
      else if (!won && (B.hits || B.miss)) VR.reward({ area: "estudo", kind: "golpe", txt: "Golpes em " + v.name, xp: B.hits * 5, units, silent: true });
      else if (won) { const m = VR.metric(); ["questions", "correct", "minutes"].forEach(f => { m[f] += units[f] || 0; }); }
      v.log && v.log.unshift({ ts: Date.now(), txt: `${won ? "Derrotado" : "Batalha"}: ${B.hits} acertos, ${B.miss} erros, ${B.dmg} de dano.` });
      VR.save(); VR.emit("villains"); VR.emit("hud");
      const secs = Math.round((Date.now() - B.t0) / 1000), acc = Math.round(100 * B.hits / Math.max(1, B.hits + B.miss));
      const title = won ? (acc >= 90 ? "Incrível demais!" : acc >= 70 ? "Muito bem!" : "Vitória suada!") : why === "ko" ? "Você recuou para se recuperar." : why === "flee" ? "Recuo estratégico." : "O vilão resistiu.";
      stage.innerHTML = `<div class="vr-done ${won ? "won" : ""}">
        <h3>${title}</h3>
        <p>${won ? `${U.esc(v.name)} foi derrotado.` : `O dano que você causou fica: ${U.esc(v.name)} está com ${Math.ceil(v.hp)} de ${v.maxHp} de vida.`}</p>
        <div class="vr-stats">
          <div><b data-cnt="${B.hits}">0</b><small>acertos</small></div>
          <div><b data-cnt="${acc}">0</b><small>% precisão</small></div>
          <div><b data-cnt="${B.dmg}">0</b><small>dano</small></div>
          <div><b data-cnt="${B.comboMax}">0</b><small>combo máx.</small></div>
          <div><b>${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, "0")}</b><small>tempo</small></div>
        </div>
        ${v.replyCode ? `<div class="vr-note">Este vilão veio de um amigo. Mande o pergaminho de resposta:<textarea class="vr-code" readonly>${v.replyCode}</textarea><button class="vr-btn sm" data-copy>Copiar</button></div>` : ""}
        <div class="vr-row end">
          ${B.missed.length ? `<button class="vr-btn ghost" data-redo>Rodada de erros (${B.missed.length})</button>` : ""}
          <button class="vr-btn" data-out>Voltar ao calabouço</button>
        </div></div>`;
      $("[data-flee]").style.visibility = "hidden";
      sh.body.querySelectorAll("[data-cnt]").forEach(el => { const n = +el.dataset.cnt; let k = 0; const st = setInterval(() => { k++; el.textContent = Math.round(n * Math.min(1, k / 20)); if (k >= 20) clearInterval(st); }, 30); });
      if (won) { VR.sfx("nivel"); try { if (window.confetti && !S.settings.reduce) confetti({ particleCount: 90, spread: 80, origin: { y: 0.35 }, colors: ["#58DCCB", "#F3C969", "#E97878"] }); } catch (e) {} if (!opt.reflexo) VR.World.burst(v.x, v.y, "g", 40); }
      const cp = $("[data-copy]"); if (cp) cp.onclick = () => { const ta = $(".vr-code"); ta.select(); try { navigator.clipboard.writeText(ta.value); } catch (e) { document.execCommand("copy"); } VR.toast("Copiado."); };
      $("[data-out]").onclick = () => sh.close();
      const rd = $("[data-redo]"); if (rd) rd.onclick = () => errorRound(B.missed);
    };
    B.finish = finish;
    $("[data-flee]").onclick = () => { B.fleeing = true; finish("flee"); };

    const errorRound = list => { // revisão imediata do que errou (sem dano, só fixação)
      let k = 0;
      const next = () => {
        if (k >= list.length) { stage.innerHTML = `<div class="vr-done"><h3>Rodada de erros concluída.</h3><p>Essas cartas voltam amanhã na revisão.</p><div class="vr-row end"><button class="vr-btn" data-out2>Voltar ao calabouço</button></div></div>`; $("[data-out2]").onclick = () => sh.close(); return; }
        VR.recall(stage, list[k++]).then(r => { if (!list[k - 1].virtual && r.g === 2) VR.Cards.grade(list[k - 1], 1); next(); });
      };
      next();
    };

    const K = opt.reflexo ? "cartas" : v.kind;
    if (K === "numeros") numbersBattle(B, stage, $);
    else if (K === "loci") lociBattle(B, stage, $);
    else if (K === "missao") missionBattle(B, stage, $);
    else cardBattle(B, stage, $, opt);
    return B;
  };

  /* ---------- duelo de recordação ---------- */
  function cardBattle(B, stage, $, opt) {
    const v = B.v, S = VR.S;
    const matchTag = c => U.norm(c.tag) === U.norm(v.tag) || c.vid === v.id;
    let deck = opt.deck || VR.Cards.deck(matchTag, 14);
    if (!opt.deck && deck.length < 6) {
      const disc = VR.disciplinas().find(d => U.norm(d) === U.norm(v.tag));
      if (disc) deck = deck.concat(VR.editalCards(disc, 8 - deck.length));
    }
    if (!deck.length) {
      stage.innerHTML = `<div class="vr-done"><h3>Este vilão ainda não tem cartas.</h3><p>Criar perguntas também é treino (efeito de geração). Escreva 3 perguntas sobre <b>${U.esc(v.tag)}</b> com as respostas.</p>
        <div class="vr-mk">${[1, 2, 3].map(i => `<input class="vr-in" data-q="${i}" placeholder="Pergunta ${i}"><input class="vr-in" data-a="${i}" placeholder="Resposta ${i}">`).join("")}</div>
        <div class="vr-row end"><button class="vr-btn" data-mk>Criar e lutar</button></div></div>`;
      $("[data-mk]").onclick = () => {
        let n = 0; [1, 2, 3].forEach(i => { const q = $(`[data-q="${i}"]`).value, a = $(`[data-a="${i}"]`).value; if (q.trim()) { VR.Cards.add({ q, a, tag: v.tag, vid: v.id }); n++; } });
        if (!n) { VR.toast("Escreva pelo menos uma pergunta."); return; }
        cardBattle(B, stage, $, opt);
      };
      return;
    }
    const per = v.maxHp / Math.max(6, Math.min(10, deck.length)) * 1.05;
    let k = 0;
    const next = () => {
      if (B.done) return;
      if (v.hp <= 0) return B.finish("win");
      if (S.hero.hp <= 0) return B.finish("ko");
      if (k >= deck.length) return B.finish("deck");
      $("[data-count]").textContent = `carta ${k + 1}/${deck.length}`;
      const card = deck[k++];
      VR.recall(stage, card).then(r => {
        if (B.done) return;
        B.rounds++;
        if (r.g > 0) {
          if (!card.virtual) VR.Cards.grade(card, r.easy ? 3 : r.g);
          B.hits++; B.combo++; B.comboMax = Math.max(B.comboMax, B.combo);
          S.stats.ok++; VR.today().ok++;
          const fast = r.ms < 12000 && r.typed ? 1.15 : 1;
          const a = B.hitFoe(per * (r.g === 2 ? 1 : 0.5) * fast);
          flash(stage, `-${a}`, "ok");
        } else {
          const real = persistVirtual(card); if (real) VR.Cards.grade(real, 0);
          B.miss++; B.combo = 0; S.stats.miss++; VR.today().miss++;
          B.missed.push(real || card);
          const a = B.hitMe(5 + v.power * 3);
          flash(stage, a ? `-${a} vida` : "bloqueado", "bad");
        }
        S.stats.recalls++; VR.save(); B.paint();
        setTimeout(next, 420);
      });
    };
    next();
  }
  function flash(stage, txt, kind) {
    const f = document.createElement("div"); f.className = "vr-flash " + kind; f.textContent = txt; stage.appendChild(f); setTimeout(() => f.remove(), 900);
  }

  /* ---------- muralha de números (PAO) ---------- */
  function numbersBattle(B, stage, $) {
    const v = B.v, S = VR.S, n = U.clamp(+(v.cfg.digits || 30), 10, 400), secs = U.clamp(+(v.cfg.secs || n * 3), 20, 3600);
    const pao = Object.fromEntries(((VR.Mind && VR.Mind.paoList && VR.Mind.paoList().length) ? VR.Mind.paoList() : VR.Dojo.pao()).map(p => [p.k, p]));
    const start = () => {
      const digits = Array.from({ length: n }, () => Math.floor(Math.random() * 10)).join("");
      const rows = digits.match(/.{1,10}/g);
      let left = secs, showP = false;
      const paint = () => {
        stage.innerHTML = `<div class="vr-num">
          <div class="vr-row between"><span class="vr-mono">Memorize ${n} dígitos</span><span class="vr-timer" data-t>${left}s</span></div>
          <div class="vr-digits">${rows.map((r, i) => `<div class="vr-drow"><small>${i + 1}</small>${r.match(/.{1,2}/g).map(p => `<span title="${pao[p] ? U.esc([pao[p].p, pao[p].a, pao[p].o].filter(Boolean).join(" · ")) : ""}">${p}${showP && pao[p] && pao[p].p ? `<em>${U.esc(pao[p].p)}</em>` : ""}</span>`).join("")}</div>`).join("")}</div>
          <div class="vr-row between">${Object.keys(pao).length ? `<button class="vr-btn ghost sm" data-pao>${showP ? "Esconder PAO" : "Mostrar PAO"}</button>` : "<span></span>"}<button class="vr-btn" data-ready>Pronto, recitar</button></div></div>`;
        $("[data-ready]").onclick = () => { clearInterval(tm); recall(digits, rows); };
        const pb = $("[data-pao]"); if (pb) pb.onclick = () => { showP = !showP; paint(); };
      };
      paint();
      const tm = setInterval(() => { if (B.done) return clearInterval(tm); left--; const el = $("[data-t]"); if (el) el.textContent = left + "s"; if (left <= 0) { clearInterval(tm); recall(digits, rows); } }, 1000);
    };
    const recall = (digits, rows) => {
      stage.innerHTML = `<div class="vr-num"><p class="vr-mono">Recite na ordem. Linhas de 10 dígitos.</p>
        <textarea class="vr-in mono" rows="5" inputmode="numeric" placeholder="Digite os dígitos (espaços e quebras são ignorados)"></textarea>
        <div class="vr-row end"><button class="vr-btn" data-chk>Conferir</button></div></div>`;
      const ta = stage.querySelector("textarea"); setTimeout(() => ta.focus(), 80);
      $("[data-chk]").onclick = () => {
        const got = ta.value.replace(/\D/g, "");
        let correct = 0, official = 0;
        const rep = rows.map((r, i) => {
          const g = got.slice(i * 10, i * 10 + r.length); let errs = 0;
          const cells = r.split("").map((d, j) => { const ok = g[j] === d; if (ok) correct++; else errs++; return `<span class="${ok ? "ok" : g[j] == null ? "miss" : "bad"}">${d}</span>`; }).join("");
          const pts = errs === 0 ? r.length : errs === 1 ? r.length / 2 : 0; official += pts;
          return `<div class="vr-drow res"><small>${i + 1}</small>${cells}<em>${pts}</em></div>`;
        }).join("");
        const acc = correct / n, offAcc = official / n;
        const dmg = B.hitFoe(v.maxHp * (0.55 * offAcc + 0.2 * acc) / (1 + Math.min(0.5, B.combo * 0.1)));
        const badRows = rows.filter((r, i) => got.slice(i * 10, i * 10 + r.length) !== r).length;
        if (acc >= 0.5) { B.hits++; B.combo++; B.comboMax = Math.max(B.comboMax, B.combo); S.stats.ok++; VR.today().ok++; } else { B.miss++; B.combo = 0; }
        let hurt = 0; if (badRows) hurt = B.hitMe(badRows * (2 + v.power));
        VR.save();
        stage.innerHTML = `<div class="vr-num"><div class="vr-row between"><b>${correct}/${n} dígitos · nota oficial ${official}</b><span class="vr-mono">-${dmg} no vilão${hurt ? ` · -${hurt} vida` : ""}</span></div>
          <div class="vr-digits">${rep}</div>
          <p class="vr-hint">Nota oficial: linha perfeita vale a linha inteira; com 1 erro vale metade; com mais erros vale zero. Isso pune o chute.</p>
          <div class="vr-row end">${v.hp > 0 && S.hero.hp > 0 ? `<button class="vr-btn ghost" data-end>Encerrar</button><button class="vr-btn" data-again>Nova muralha</button>` : `<button class="vr-btn" data-end>Ver resultado</button>`}</div></div>`;
        $("[data-end]").onclick = () => B.finish(v.hp <= 0 ? "win" : S.hero.hp <= 0 ? "ko" : "deck");
        const ag = $("[data-again]"); if (ag) ag.onclick = start;
      };
    };
    stage.innerHTML = `<div class="vr-done"><h3>${U.esc(v.name)} ergue uma muralha de ${n} dígitos.</h3><p>Você terá ${secs}s para memorizar. Use seu PAO: pessoa, ação, objeto. ${Object.keys(pao).length ? "Seu PAO do Dojo está carregado." : "Cadastre o PAO na Forja dos Números para ver as dicas."}</p><div class="vr-row end"><button class="vr-btn" data-go>Começar</button></div></div>`;
    $("[data-go]").onclick = start;
  }

  /* ---------- rota dos lóci ---------- */
  function lociBattle(B, stage, $) {
    const v = B.v, S = VR.S, P = (VR.Palace && VR.Palace.list ? VR.Palace.list() : VR.Dojo.palaces()).filter(p => p && Array.isArray(p.loci) && p.loci.length);
    if (!P.length) {
      stage.innerHTML = `<div class="vr-done"><h3>Você ainda não tem palácios.</h3><p>Crie um no Santuário dos Palácios (no Átrio ou em Mente) e volte para percorrer a rota.</p><div class="vr-row end"><button class="vr-btn ghost" data-x>Recuar</button><button class="vr-btn" data-dojo>Abrir Palácios</button></div></div>`;
      $("[data-x]").onclick = () => B.finish("flee"); $("[data-dojo]").onclick = () => { B.finish("flee"); VR.openPanel("palacios"); };
      return;
    }
    stage.innerHTML = `<div class="vr-done"><h3>Escolha o palácio da rota</h3><div class="vr-list">${P.map((p, i) => `<button class="vr-li" data-p="${i}"><b>${U.esc(p.name || "Palácio " + (i + 1))}</b><small>${p.loci.length} lóci</small></button>`).join("")}</div></div>`;
    stage.querySelectorAll("[data-p]").forEach(b => b.onclick = () => run(P[+b.dataset.p]));
    const run = pal => {
      const L = pal.loci.slice(0, 40); let i = 1;
      const per = v.maxHp / Math.min(L.length - 1, 12) * 1.05;
      const ask = () => {
        if (B.done) return;
        if (v.hp <= 0) return B.finish("win");
        if (S.hero.hp <= 0) return B.finish("ko");
        if (i >= L.length) return B.finish("deck");
        $("[data-count]").textContent = `lócus ${i + 1}/${L.length}`;
        const prev = L[i - 1], cur = L[i];
        const card = { q: `Você está em “${prev.name}”${prev.room ? ` (${prev.room})` : ""}. Qual é o próximo lócus da rota?`, a: cur.name + (cur.room ? ` (${cur.room})` : ""), tag: pal.name || "Palácio", virtual: true };
        VR.recall(stage, card).then(r => {
          if (r.g > 0) { B.hits++; B.combo++; B.comboMax = Math.max(B.comboMax, B.combo); S.stats.ok++; VR.today().ok++; flash(stage, "-" + B.hitFoe(per * (r.g === 2 ? 1 : 0.5)), "ok"); }
          else { B.miss++; B.combo = 0; B.missed.push(card); flash(stage, "-" + B.hitMe(4 + v.power * 2) + " vida", "bad"); }
          i++; VR.save(); setTimeout(ask, 400);
        });
      };
      ask();
    };
  }

  /* ---------- cerco de foco (estudo, TAF, TCC) ---------- */
  function missionBattle(B, stage, $) {
    const v = B.v, S = VR.S, mins = U.clamp(+(v.cfg.minutes || 25), 1, 180), task = v.cfg.task || `Estudo: ${v.tag}`;
    const run = S.mission && S.mission.vid === v.id ? S.mission : (S.mission = { vid: v.id, start: 0, paused: 0, pausedAt: 0, applied: 0 });
    const total = mins * 60000, focusShare = v.cfg.recall === false ? 0.7 : 0.7;
    let tm = 0;
    const elapsed = () => run.start ? Math.min(total, (run.pausedAt || Date.now()) - run.start - run.paused) : 0;
    const paint = () => {
      const e = elapsed(), left = Math.max(0, total - e), p = e / total;
      stage.innerHTML = `<div class="vr-siege">
        <p class="vr-mono">${U.esc(task)}</p>
        <div class="vr-ring" style="--p:${(p * 100).toFixed(1)}"><b>${String(Math.floor(left / 60000)).padStart(2, "0")}:${String(Math.floor(left / 1000) % 60).padStart(2, "0")}</b><small>${run.start ? (run.pausedAt ? "pausado" : "foco") : "pronto"}</small></div>
        <p class="vr-hint">Cada minuto de foco é um golpe. Celular de lado; se a cabeça fugir, volte para a tarefa.</p>
        <div class="vr-row center">${!run.start ? `<button class="vr-btn" data-go>Começar ${mins} min</button>` : run.pausedAt ? `<button class="vr-btn" data-res>Continuar</button>` : `<button class="vr-btn ghost" data-pause>Pausar</button>`}
        ${run.start ? `<button class="vr-btn ghost hold" data-stop><span>Segure para encerrar</span><i></i></button>` : ""}</div></div>`;
      const g = $("[data-go]"); if (g) g.onclick = () => { run.start = Date.now(); VR.save(); paint(); };
      const pz = $("[data-pause]"); if (pz) pz.onclick = () => { run.pausedAt = Date.now(); VR.save(); paint(); };
      const rs = $("[data-res]"); if (rs) rs.onclick = () => { run.paused += Date.now() - run.pausedAt; run.pausedAt = 0; VR.save(); paint(); };
      const st = $("[data-stop]"); if (st) { let ht = 0; const down = () => { st.classList.add("holding"); ht = setTimeout(() => end(), 1500); }; const up = () => { st.classList.remove("holding"); clearTimeout(ht); }; st.addEventListener("pointerdown", down); st.addEventListener("pointerup", up); st.addEventListener("pointerleave", up); }
    };
    const apply = () => { // dano proporcional ao foco acumulado
      const want = Math.floor(elapsed() / 60000) * (v.maxHp * focusShare / mins);
      if (want > run.applied + 0.5) { B.hitFoe((want - run.applied) / (1 + Math.min(0.5, B.combo * 0.1))); run.applied = want; B.hits = Math.floor(elapsed() / 60000); VR.save(); }
    };
    const end = () => {
      clearInterval(tm); apply();
      const done = elapsed() >= total - 1000;
      S.mission = null; VR.save();
      if (v.cfg.recall === false) {
        stage.innerHTML = `<div class="vr-done"><h3>${done ? "Tempo cumprido." : "Encerrado antes do fim."}</h3><p>Você concluiu: <b>${U.esc(task)}</b>?</p><div class="vr-row end"><button class="vr-btn ghost" data-no>Ainda não</button><button class="vr-btn" data-yes>Concluí</button></div></div>`;
        $("[data-yes]").onclick = () => { B.hitFoe(v.maxHp * 0.35); S.stats.ok++; VR.today().ok++; VR.save(); B.finish(v.hp <= 0 ? "win" : "deck"); };
        $("[data-no]").onclick = () => B.finish("deck");
        return;
      }
      stage.innerHTML = `<div class="vr-done"><h3>Golpe final: recordação livre</h3><p>Sem olhar o material, escreva 3 coisas que você lembra do que acabou de estudar. Depois confira no material e marque quantas estavam certas.</p>
        <div class="vr-mk">${[1, 2, 3].map(i => `<textarea class="vr-in" rows="2" data-r="${i}" placeholder="Lembrança ${i}"></textarea>`).join("")}</div>
        <label class="vr-check"><input type="checkbox" data-save checked> Guardar como cartas para revisão</label>
        <div class="vr-row end"><span class="vr-mono">Conferi e acertei:</span>${[0, 1, 2, 3].map(n => `<button class="vr-btn ${n === 3 ? "" : "ghost"} sm" data-k="${n}">${n}</button>`).join("")}</div></div>`;
      stage.querySelectorAll("[data-k]").forEach(b => b.onclick = () => {
        const k = +b.dataset.k;
        const items = [1, 2, 3].map(i => $(`[data-r="${i}"]`).value.trim()).filter(Boolean);
        if ($("[data-save]").checked) items.forEach(t => VR.Cards.add({ q: `Sobre ${v.tag}: o que você lembra sobre “${t.slice(0, 60)}${t.length > 60 ? "…" : ""}”?`, a: t, tag: v.tag, vid: v.id }));
        B.hits += k; B.miss += Math.max(0, items.length - k);
        if (k) { S.stats.ok += k; VR.today().ok += k; }
        B.hitFoe(v.maxHp * 0.12 * k);
        VR.save(); B.finish(v.hp <= 0 ? "win" : "deck");
      });
    };
    paint();
    tm = setInterval(() => { if (B.done) return clearInterval(tm); if (run.start && !run.pausedAt) { apply(); if (elapsed() >= total) { VR.sfx("nivel"); end(); return; } const b = stage.querySelector(".vr-ring b"); if (b) { const left = total - elapsed(); b.textContent = `${String(Math.floor(left / 60000)).padStart(2, "0")}:${String(Math.floor(left / 1000) % 60).padStart(2, "0")}`; stage.querySelector(".vr-ring").style.setProperty("--p", (elapsed() / total * 100).toFixed(1)); } } }, 1000);
    const origFlee = $("[data-flee]").onclick;
    $("[data-flee]").onclick = () => { clearInterval(tm); if (run.start) { apply(); } S.mission = run.start ? run : null; VR.save(); origFlee(); };
  }

  /* ---------- duelo com o Reflexo ---------- */
  VR.reflexoDuel = function () {
    VR.Cards.syncDojo();
    const due = VR.S.cards.filter(c => c.miss > 0 && c.due <= Date.now());
    const pool = due.length ? due : VR.S.cards.filter(c => c.miss > 0).sort((a, b) => a.due - b.due).slice(0, 8);
    if (!pool.length) { VR.toast("O Reflexo não tem nada contra você agora: nenhum erro registrado."); return; }
    const deck = U.shuffle(pool).slice(0, 10);
    const ref = { id: "reflexo", name: "O Reflexo", sprite: "", kind: "cartas", tag: "erros", power: 3, maxHp: 25 * deck.length, hp: 25 * deck.length, cfg: {}, start: Date.now(), end: Date.now() + 7 * VR.DAY, status: "ativo", log: [] };
    const B = VR.battle(ref, { reflexo: true, deck });
    if (B) setTimeout(() => {
      const sp = document.querySelector(".battle .vr-bt-sprite"); if (sp) sp.appendChild(VR.portrait("mirror", 88));
    }, 30);
  };
})(window.VR);
