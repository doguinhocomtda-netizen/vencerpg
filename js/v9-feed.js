/* Dojo da Memória v9 — feed infinito + revisão espaçada
   · SRS: códigos PAO e lóci dos palácios voltam em 1, 3, 7, 14, 30 e 60 dias (errou: volta em 10 min)
   · Feed (Início): primeiro o urgente (vilões, missões paradas, textos vencidos), depois as revisões do dia,
     com desafios relâmpago e posts de progresso no meio; quando acaba, "Você está em dia" e segue em treino extra
   · cada acerto rende XP e tira vida do vilão escolhido como alvo dos treinos
   lucide-names: eye check x swords zap chevron-right */
window.SRS = (() => {
  const DAY = 86400000, IV = [0, 1, 3, 7, 14, 30, 60];
  const S = () => Store.s.srs || (Store.s.srs = {});
  function items() {
    const out = [];
    Store.codes.forEach(c => { const x = Store.s.pao[c]; if (x && x.p) out.push("p:" + c); });
    (Store.s.palaces || []).forEach(p => { if (p.active === false) return; (p.loci || []).forEach((l, i) => { if (l && l.name) out.push("l:" + p.id + ":" + i); }); });
    return out;
  }
  function quota() { const d = Store.dayKey(Date.now()); const n = Store.s.srsNew || (Store.s.srsNew = { d, c: 0 }); if (n.d !== d) { n.d = d; n.c = 0; } return n; }
  const perDay = () => Store.s.settings.srsNew || 15;
  function split(at = Date.now()) {
    const s = S(), due = [], fresh = [];
    items().forEach(k => { const e = s[k]; if (e) { if (e.due <= at) due.push(k); } else fresh.push(k); });
    due.sort((a, b) => s[a].due - s[b].due);
    return { due, fresh };
  }
  function due(limit = 200) {
    const { due, fresh } = split();
    const room = Math.max(0, perDay() - quota().c);
    // mistura PAO e lóci novos para o feed não virar uma fila de um tipo só
    const fp = fresh.filter(k => k[0] === "p"), fl = fresh.filter(k => k[0] === "l"), mix = [];
    while ((fp.length || fl.length) && mix.length < room) { if (fp.length) mix.push(fp.shift()); if (fl.length && mix.length < room) mix.push(fl.shift()); }
    return due.concat(mix).slice(0, limit);
  }
  function dueCount(at = Date.now()) { const { due, fresh } = split(at); return due.length + Math.min(fresh.length, Math.max(0, perDay() - (at > Date.now() + DAY / 2 ? 0 : quota().c))); }
  function grade(k, ok) {
    const s = S(); let e = s[k];
    if (!e) { e = s[k] = { st: 0, due: 0, ok: 0, miss: 0 }; quota().c++; }
    if (ok) { e.st = Math.min(IV.length - 1, e.st + 1); e.ok++; e.due = Date.now() + IV[e.st] * DAY - 3600000; }
    else { e.st = 0; e.miss++; e.due = Date.now() + 10 * 60000; }
    e.last = Date.now(); Store.save(); return e;
  }
  const nextLabel = e => { const d = Math.round((e.due - Date.now()) / DAY); return d <= 0 ? "em 10 min" : d === 1 ? "amanhã" : "em " + d + " dias"; };
  // treinos de latência também contam como revisão quando o código está vencido
  const rc = Store.recordCode;
  Store.recordCode = function (code, ms, ok) {
    const r = rc.apply(this, arguments);
    try { const e = S()["p:" + code]; if (e && e.due <= Date.now()) grade("p:" + code, !!ok); } catch (er) {}
    return r;
  };
  return { items, due, dueCount, grade, nextLabel, IV, S };
})();

window.Feed = (() => {
  const esc = s => U.esc(String(s == null ? "" : s));
  const rnd = a => a[Math.floor(Math.random() * a.length)];
  let stream = [], pos = 0, list = null, io = null, cardIO = null, caughtUp = false, used = {}, reinserted = {};

  /* ---------- moldura de post ---------- */
  function shell(o) {
    return `<article class="f-post ${o.cls || ""}" ${o.attrs || ""}>
      <header class="f-h"><span class="f-av">${o.av}</span><div class="f-who"><b>${o.who}</b><small>${o.sub || ""}</small></div>${o.tag ? `<span class="f-tag">${o.tag}</span>` : ""}</header>
      <div class="f-body">${o.body}</div>${o.act ? `<footer class="f-act">${o.act}</footer>` : ""}</article>`;
  }
  const ic = n => Art.icon(n);
  const gradeBtns = `<button class="f-btn f-no" data-g="0"><i data-lucide="x"></i> Errei</button><button class="f-btn f-ok" data-g="1"><i data-lucide="check"></i> Acertei</button>`;
  function done(el, txt, good) {
    const f = el.querySelector(".f-act"); if (f) f.innerHTML = `<span class="f-res ${good ? "ok" : "no"}">${txt}</span>`;
    el.classList.add("f-answered");
  }
  function reward(el, ok, label) {
    const r = Quest.feedHit(ok, label);
    return ok ? `+${r.xp} XP${r.dmg && r.b ? ` · ${esc(r.b.name)} −${r.dmg}` : ""}` : "";
  }
  // errou: volta algumas posições abaixo (uma vez por sessão)
  function requeue(make, key) {
    if (reinserted[key]) return; reinserted[key] = 1;
    stream.splice(Math.min(stream.length, pos + 5), 0, make);
  }

  /* ---------- tipos de post ---------- */
  function paoPost(code, extra) {
    const x = Store.s.pao[code] || {}, k = "p:" + code, e = SRS.S()[k];
    return {
      html: shell({ cls: "f-card f-pao", av: ic("crystal"), who: extra ? "Treino extra · PAO" : e ? "Revisão · PAO" : "Novo · PAO", sub: e ? `acertos ${e.ok} · erros ${e.miss}` : "primeira revisão", tag: extra ? "extra" : "",
        body: `<div class="f-big">${code}</div><p class="f-q">Quem é, o que faz e com quê?</p><div class="f-ans" hidden><b>${esc(x.p)}</b><span>${esc(x.a) || "—"}</span><span>${esc(x.o) || "—"}</span></div>`,
        act: `<button class="f-btn f-show"><i data-lucide="eye"></i> Mostrar</button>` }),
      bind(el) {
        el.querySelector(".f-show").onclick = () => {
          el.querySelector(".f-ans").hidden = false;
          el.querySelector(".f-act").innerHTML = gradeBtns; U.icons(el);
          el.querySelectorAll("[data-g]").forEach(b => b.onclick = () => {
            const ok = b.dataset.g === "1";
            try { Store.touchCode(code, ok); } catch (er) {}
            const ent = extra && !e ? null : SRS.grade(k, ok);
            if (!ok) requeue(paoPost(code, true), k);
            done(el, ok ? `✓ ${reward(el, true, "Feed: PAO " + code)}${ent ? " · volta " + SRS.nextLabel(ent) : ""}` : "✗ Volta daqui a pouco", ok);
            if (!ok) Quest.feedHit(false);
          });
        };
      }
    };
  }
  function locusPost(key, extra) {
    const [, pid, si] = key.split(":"), p = (Store.s.palaces || []).find(x => x.id === pid), i = +si;
    if (!p || !p.loci[i]) return null;
    const l = p.loci[i], prev = p.loci[i - 1], e = SRS.S()[key];
    return {
      html: shell({ cls: "f-card f-loc", av: ic("map"), who: `${esc(p.name)}`, sub: `${esc(l.room || "")} · ${extra ? "treino extra" : e ? "revisão" : "novo lócus"}`, tag: extra ? "extra" : "",
        body: `<div class="f-big f-big-sm">${i + 1}º lócus</div><p class="f-q">${prev ? `Depois de <b>${esc(prev.name)}</b>, o que vem?` : "Qual é o primeiro lócus do caminho?"}</p><div class="f-ans" hidden><b>${esc(l.name)}</b><span>${esc(l.room || "")}</span></div>`,
        act: `<button class="f-btn f-show"><i data-lucide="eye"></i> Mostrar</button>` }),
      bind(el) {
        el.querySelector(".f-show").onclick = () => {
          el.querySelector(".f-ans").hidden = false;
          el.querySelector(".f-act").innerHTML = gradeBtns; U.icons(el);
          el.querySelectorAll("[data-g]").forEach(b => b.onclick = () => {
            const ok = b.dataset.g === "1";
            const ent = extra && !e ? null : SRS.grade(key, ok);
            if (!ok) requeue(locusPost(key, true), key);
            done(el, ok ? `✓ ${reward(el, true, "Feed: lócus")}${ent ? " · volta " + SRS.nextLabel(ent) : ""}` : "✗ Volta daqui a pouco", ok);
            if (!ok) Quest.feedHit(false);
          });
        };
      }
    };
  }
  function gapPost() {
    const lib = (Store.s.library || []).filter(t => (t.chunks || []).length);
    if (!lib.length) return null;
    const t = rnd(lib), ch = rnd(t.chunks), words = String(ch.text).split(/\s+/);
    const idx = words.map((w, i) => [w.replace(/[^\p{L}\p{N}-]/gu, ""), i]).filter(([w]) => w.length >= 4);
    if (!idx.length) return null;
    const [word, wi] = rnd(idx);
    const shown = words.map((w, i) => i === wi ? esc(w).replace(esc(word), "<span class=\"f-gap\">_____</span>") : esc(w)).join(" ");
    return {
      html: shell({ cls: "f-card f-text", av: ic("book"), who: esc(t.title), sub: "complete a lacuna",
        body: `<p class="f-verse">${shown}</p><div class="f-ans" hidden><b>${esc(word)}</b></div>`, act: `<button class="f-btn f-show"><i data-lucide="eye"></i> Mostrar</button>` }),
      bind(el) {
        el.querySelector(".f-show").onclick = () => {
          el.querySelector(".f-ans").hidden = false; el.querySelector(".f-gap").textContent = word; el.querySelector(".f-gap").classList.add("on");
          el.querySelector(".f-act").innerHTML = gradeBtns; U.icons(el);
          el.querySelectorAll("[data-g]").forEach(b => b.onclick = () => { const ok = b.dataset.g === "1"; done(el, ok ? "✓ " + reward(el, true, "Feed: texto") : "✗ Releia o trecho depois", ok); if (!ok) Quest.feedHit(false); });
        };
      }
    };
  }
  // desafio relâmpago: memoriza agora, responde alguns posts abaixo
  function flashPair() {
    const digits = Array.from({ length: 6 }, () => Math.floor(Math.random() * 10)).join("");
    const st = { ready: false };
    const a = {
      html: shell({ cls: "f-card f-flash", av: ic("bolt"), who: "Desafio relâmpago", sub: "memorize em 10 segundos",
        body: `<div class="f-big f-digits">${digits.replace(/(\d\d)/g, "$1 ").trim()}</div><div class="f-timer"><i></i></div><p class="f-q">A pergunta aparece mais abaixo no feed.</p>`, act: "" }),
      visible(el) {
        if (el.dataset.run) return; el.dataset.run = 1;
        el.querySelector(".f-timer i").style.animation = "f-timer 10s linear forwards";
        setTimeout(() => { el.querySelector(".f-digits").textContent = "• • • • • •"; el.querySelector(".f-q").textContent = "Guardado. Continue rolando…"; st.ready = true; }, 10000);
      }
    };
    const b = {
      html: shell({ cls: "f-card f-flash", av: ic("bolt"), who: "Desafio relâmpago", sub: "quais eram os 6 dígitos?",
        body: `<input class="f-in" inputmode="numeric" maxlength="8" placeholder="______" aria-label="Dígitos memorizados">`, act: `<button class="f-btn f-ok f-check"><i data-lucide="check"></i> Conferir</button>` }),
      bind(el) {
        el.querySelector(".f-check").onclick = () => {
          if (!st.ready) return U.toast("Primeiro veja os dígitos no desafio acima (10 s).");
          const v = el.querySelector(".f-in").value.replace(/\D/g, "");
          let hit = 0; for (let i = 0; i < 6; i++) if (v[i] === digits[i]) hit++;
          const ok = hit === 6;
          done(el, ok ? `✓ 6/6! ${reward(el, true, "Feed: relâmpago")}` : `${hit}/6 · eram ${digits}`, ok);
          if (ok) Quest.feedHit(true, "Feed: relâmpago (bônus)"); else Quest.feedHit(false);
        };
      }
    };
    return [a, b];
  }
  function villainPost(b) {
    const fc = Quest.vForecast(b), last = (b.log || [])[0];
    const recent = last && Date.now() - last.ts < 36 * 3600000;
    return {
      html: shell({ cls: "f-news f-villain", av: `<span class="f-mon">${(window.Avatar || Art).boss(b, { state: (b.rage || 0) >= 3 ? "rage" : "idle" })}</span>`, who: esc(b.name), sub: `Nv ${b.lvl || 1} · vida ${b.hp}/${b.maxHp}`, tag: "vilão",
        body: `<p>${recent ? esc(last.t) + ". " : ""}${fc ? `Se nada mudar, <b>evolui ${fc <= 1 ? "amanhã" : "em " + fc + " dias"}</b> (evolução ${b.evo}/${Quest.evoNeed(b)}).` : "Sem missões atrasadas: ele está parado."}</p>`,
        act: `<button class="f-btn f-ok" data-att><i data-lucide="swords"></i> Atacar agora</button><button class="f-btn" data-mis>Missões dele</button>` }),
      bind(el) {
        el.querySelector("[data-att]").onclick = () => { Quest.Q().target = b.id; Store.save(); App.go("quest", { tab: "arena" }); };
        el.querySelector("[data-mis]").onclick = () => App.go("quest", { tab: "mural" });
      }
    };
  }
  function taskPost(t) {
    const h = Quest.lateHours(t), d = Quest.lateOn(t, Store.dayKey(Date.now()));
    return {
      html: shell({ cls: "f-news f-task", av: ic("scroll"), who: "Missão parada", sub: h ? `atrasada há ${h}h` : d ? `atrasada há ${d} dia${d > 1 ? "s" : ""}` : "", tag: "missão",
        body: `<p class="f-title">${esc(t.title)}</p>`, act: `<button class="f-btn f-ok" data-c><i data-lucide="check"></i> Concluir</button><button class="f-btn" data-o>Abrir</button>` }),
      bind(el) {
        el.querySelector("[data-c]").onclick = () => { const r = Quest.complete(t.id); if (r) { done(el, `✓ +${r.e.xp} XP${r.dmg && r.boss ? ` · ${esc(r.boss.name)} −${r.dmg}` : ""}`, true); App.refreshBadges(); } };
        el.querySelector("[data-o]").onclick = () => App.go("quest", { tab: "mural" });
      }
    };
  }
  function textDuePost(t) {
    return {
      html: shell({ cls: "f-news", av: ic("book"), who: "Revisão de texto vencida", sub: "a revisão espaçada fixa por mais tempo", body: `<p class="f-title">${esc(t.title)}</p>`, act: `<button class="f-btn f-ok" data-r>Revisar agora</button>` }),
      bind(el) { el.querySelector("[data-r]").onclick = () => App.go("reading", { itemId: t.id }); }
    };
  }
  function progressPosts() {
    const out = [], rec = Store.s.records || {};
    let s = 0; try { s = Quest.streak(); } catch (e) {}
    if (s >= 2) out.push(["fire", "Ofensiva", `<b>${s} dias</b> seguidos batendo a meta. Não quebre a corrente hoje.`]);
    if (rec.ml80Score) out.push(["medal", "Recorde", `Seu recorde no 80 dígitos é <b>${rec.ml80Score}</b>.`]);
    if (rec.wordsBest) out.push(["feather", "Recorde", `Recorde em palavras aleatórias: <b>${rec.wordsBest}</b> palavras.`]);
    // antes e depois de latência
    let best = null;
    Object.entries(Store.s.codeStats || {}).forEach(([c, v]) => { const a = v.s || []; if (a.length >= 4) { const d = a[0] - a[a.length - 1]; if (d > 250 && (!best || d > best.d)) best = { c, d, a: a[0], b: a[a.length - 1] }; } });
    if (best) out.push(["boost", "Antes e depois", `O código <b>${best.c}</b> levava <b>${(best.a / 1000).toFixed(1)} s</b>; agora leva <b>${(best.b / 1000).toFixed(1)} s</b>.`]);
    const learned = Object.values(SRS.S()).filter(e => e.st >= 4).length;
    if (learned) out.push(["book", "Memória de longo prazo", `<b>${learned}</b> itens já passaram de 14 dias na revisão espaçada.`]);
    try { const tb = Quest.leagueTable(); const me = tb.findIndex(x => x.me); if (me >= 0) out.push(["sword", "Liga semanal", `Você está em <b>${me + 1}º lugar</b> com ${tb[me].xp} XP. ${me > 0 ? `Falta ${tb[me - 1].xp - tb[me].xp + 1} XP para passar ${esc(tb[me - 1].name)}.` : "Segure a liderança!"}`]); } catch (e) {}
    return out.filter(p => !used[p[2]]).map(([i, who, txt]) => ({ html: shell({ cls: "f-news f-prog", av: ic(i), who, sub: "seu progresso", body: `<p>${txt}</p>` }), once: txt }));
  }
  function notifPost() {
    if (!window.Notifier || Notifier.isOn()) return null;
    return { html: shell({ cls: "f-news", av: ic("torch"), who: "Lembretes", sub: "diárias, revisões e vilões", body: "<p>Ative os lembretes para o celular avisar quando um vilão estiver para evoluir ou quando as revisões vencerem.</p>", act: `<button class="f-btn f-ok" data-n>Ativar</button>` }),
      bind(el) { el.querySelector("[data-n]").onclick = () => { Notifier.enable(); done(el, "✓ Lembretes ativados (ajuste em Ajustes › Metas)", true); }; } };
  }
  function emptyPost() {
    return { html: shell({ cls: "f-news", av: ic("key"), who: "Seu feed ainda está vazio", sub: "ele se alimenta do que você cria", body: "<p>Preencha códigos PAO, monte um palácio ou adicione um texto. Cada item vira card de revisão aqui, no ritmo certo para você não esquecer.</p>",
      act: `<button class="f-btn" data-go="pao">PAO</button><button class="f-btn" data-go="palaces">Palácio</button><button class="f-btn" data-go="reading">Texto</button>` }),
      bind(el) { el.querySelectorAll("[data-go]").forEach(b => b.onclick = () => App.go(b.dataset.go, b.dataset.go === "pao" ? { tab: "table" } : {})); } };
  }
  const caughtPost = () => ({ html: `<div class="f-caught"><span>✓</span><b>Você está em dia</b><small>Daqui para baixo é treino extra: não mexe na agenda das revisões.</small></div>` });
  const endPost = () => ({ html: `<div class="f-caught f-end"><b>Fim do feed</b><small>Crie mais conteúdo para ter treino infinito.</small></div>`, end: true });

  /* ---------- montagem do fluxo ---------- */
  const reviewPost = (k, extra) => k[0] === "p" ? paoPost(k.slice(2), extra) : locusPost(k, extra);
  function build() {
    stream = []; pos = 0; caughtUp = false; used = {}; reinserted = {};
    const q = Quest.Q(), today = Store.dayKey(Date.now());
    const pri = [];
    q.bosses.filter(b => !b.defeated && !b.taskId).map(b => ({ b, fc: Quest.vForecast(b) })).filter(x => x.fc && x.fc <= 3 || (x.b.rage || 0) >= 3).slice(0, 3).forEach(x => pri.push(villainPost(x.b)));
    q.tasks.filter(t => !t.archived && !t.fused && (Quest.lateHours(t) > 0 || Quest.lateOn(t, today) > 0)).slice(0, 5).forEach(t => pri.push(taskPost(t)));
    (Store.dueTexts ? Store.dueTexts() : []).slice(0, 3).forEach(t => pri.push(textDuePost(t)));
    const np = notifPost(); if (np) pri.push(np);
    if (window.FeedX) try { pri.unshift(...FeedX.top()); } catch (e) { console.warn(e); }
    stream.push(...pri);
    const keys = SRS.due(120), prog = progressPosts();
    if (!keys.length && !SRS.items().length && !(Store.s.library || []).length) { stream.push(...prog, emptyPost()); if (window.FeedX) for (let i = 0; i < 4; i++) { const t = FeedX.tipPost(); if (t) stream.push(t); } stream.push(endPost()); return; }
    let n = 0;
    keys.forEach(k => {
      const p = reviewPost(k, false); if (!p) return;
      stream.push(p); n++;
      if (n % 6 === 0 && prog.length) stream.push(prog.shift());
      if (n % 7 === 0) { const g = gapPost(); if (g) stream.push(g); }
      if (n % 5 === 0 && window.FeedX) { const t = FeedX.tipPost(); if (t) stream.push(t); }
      if (n % 9 === 0) { const [a, b] = flashPair(); stream.push(a, { later: b, after: 4 }); }
    });
    stream.push(...prog);
    if (window.FeedX && !keys.length) { const t = FeedX.tipPost(); if (t) stream.push(t); }
    stream.push({ caught: true });
  }
  // treino extra infinito: itens fracos aparecem mais
  function extraBatch(n = 8) {
    const all = SRS.items(), s = SRS.S(), out = [];
    const w = all.map(k => { const e = s[k]; return e ? 1 + e.miss * 2 + Math.max(0, 3 - e.st) : 2; });
    const tot = w.reduce((a, b) => a + b, 0);
    for (let i = 0; i < n; i++) {
      const r = Math.random();
      if (r < 0.15) { const g = gapPost(); if (g) { out.push(g); continue; } }
      if (r < 0.27 && window.FeedX) { const t = FeedX.tipPost(); if (t) { out.push(t); continue; } }
      if (r > 0.95) { const [a, b] = flashPair(); out.push(a, { later: b, after: 3 }); continue; }
      if (!all.length) { const g = gapPost(); if (g) out.push(g); continue; }
      let x = Math.random() * tot, j = 0; while (x > w[j] && j < w.length - 1) { x -= w[j]; j++; }
      const p = reviewPost(all[j], true); if (p) out.push(p);
    }
    if (!out.length) out.push(endPost());
    return out;
  }

  /* ---------- render com rolagem infinita ---------- */
  function renderNext(n = 6) {
    if (!list) return;
    let added = 0;
    while (added < n) {
      if (pos >= stream.length) {
        if (!caughtUp) { caughtUp = true; }
        const more = extraBatch(); stream.push(...more);
        if (more.length === 1 && more[0].end) { append(more[0]); pos = stream.length; stopIO(); return; }
      }
      let p = stream[pos++];
      if (!p) continue;
      if (p.caught) { append(caughtPost()); continue; }
      if (p.later) { stream.splice(Math.min(stream.length, pos + p.after), 0, p.later); continue; }
      if (p.once) used[p.once] = 1;
      append(p); added++;
      if (p.end) { stopIO(); return; }
    }
  }
  function append(p) {
    const wrap = document.createElement("div"); wrap.innerHTML = p.html;
    const el = wrap.firstElementChild; list.appendChild(el);
    if (p.bind) try { p.bind(el); } catch (e) { console.warn("feed:", e); }
    if (p.visible && cardIO) { el._vis = p.visible; cardIO.observe(el); }
    U.icons(el);
  }
  function stopIO() { if (io) io.disconnect(); const s = document.getElementById("fSentinel"); if (s) s.remove(); }

  function targetHtml() {
    const q = Quest.Q(), live = q.bosses.filter(b => !b.defeated);
    if (!live.length) return "";
    const cur = Quest.dojoBoss();
    return `<label class="z-target" title="Treinos e acertos no feed atacam este vilão">${ic("sword")}<span>Atacando</span><select data-dojo-target>${live.map(b => `<option value="${b.id}" ${cur && cur.id === b.id ? "selected" : ""}>${esc(b.name)} · Nv ${b.lvl || 1}</option>`).join("")}</select></label>`;
  }
  function bindTarget(root) { root.querySelectorAll("[data-dojo-target]").forEach(s => s.onchange = () => { Quest.setDojoTarget(s.value); U.toast("Alvo dos treinos: " + s.options[s.selectedIndex].text); }); }

  function mount(el) {
    if (io) io.disconnect(); if (cardIO) cardIO.disconnect();
    build();
    const sec = document.createElement("section");
    sec.className = "f-feed";
    const dueN = SRS.due(500).length;
    sec.innerHTML = `<div class="f-head"><b>${ic("scroll")}Feed</b><small>${dueN ? `${dueN} revis${dueN === 1 ? "ão" : "ões"} para hoje` : "nenhuma revisão vencida"}</small>${targetHtml()}</div><div class="f-list"></div><div id="fSentinel" class="f-sentinel">carregando…</div>`;
    el.appendChild(sec);
    bindTarget(sec);
    list = sec.querySelector(".f-list");
    cardIO = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting && e.intersectionRatio > 0.6 && e.target._vis) { e.target._vis(e.target); cardIO.unobserve(e.target); } }), { threshold: [0.6] });
    renderNext(6);
    const sen = sec.querySelector("#fSentinel");
    if (sen) { io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) renderNext(6); }, { rootMargin: "600px 0px" }); io.observe(sen); }
  }

  const prevHome = Views.home.render;
  Views.home.render = function (el) {
    const r = prevHome.apply(this, arguments);
    try { mount(el); } catch (e) { console.warn("feed:", e); }
    return r;
  };
  return { mount, targetHtml, bindTarget, build, _stream: () => stream };
})();
