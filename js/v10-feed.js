/* Dojo da Memória v10 — feed mais parecido com o Instagram
   · Stories de verdade no topo: dica do mestre, vilões (com "fazer etapa"), revisões, lição do dia, diário e salvos.
     Visualizador em tela cheia com barras de progresso, toque à esquerda/direita, segurar para pausar.
   · Posts novos no feed: dica do mestre em carrossel (deslize), diário do dia (uma imagem), vilão com próxima etapa.
   · Gestos: dois toques curtem (coração); em cartão de revisão já revelado, dois toques = "Acertei".
   · Salvar posts (marcador) → coleção "Salvos" nos stories.
   lucide-names: heart bookmark send x chevron-right */
window.FeedX = (() => {
  const esc = s => U.esc(String(s == null ? "" : s));
  const S = () => { const s = Store.s; s.feedx = s.feedx || { likes: 0, saved: [], diary: {} }; return s.feedx; };
  const today = () => Store.dayKey(Date.now());
  let tipCursor = Math.floor(Math.random() * 1000);

  /* ---------- barra de ações estilo Instagram ---------- */
  const igBar = (id, savable = true) => `<div class="f-ig"><button class="f-ig-b" data-like aria-label="Curtir"><i data-lucide="heart"></i></button><button class="f-ig-b" data-send aria-label="Compartilhar"><i data-lucide="send"></i></button>${savable ? `<button class="f-ig-b f-ig-save${S().saved.some(x => x.id === id) ? " on" : ""}" data-save="${esc(id)}" aria-label="Salvar"><i data-lucide="bookmark"></i></button>` : ""}</div>`;
  function bindIg(el, item) {
    const lk = el.querySelector("[data-like]"); if (lk) lk.onclick = () => like(el);
    const sv = el.querySelector("[data-save]"); if (sv) sv.onclick = () => { const f = S(), i = f.saved.findIndex(x => x.id === item.id); if (i >= 0) { f.saved.splice(i, 1); sv.classList.remove("on"); U.toast("Removido dos salvos"); } else { f.saved.unshift({ ...item, ts: Date.now() }); f.saved.length = Math.min(f.saved.length, 200); sv.classList.add("on"); U.toast("Salvo · veja nos stories em “Salvos”"); } Store.save(); };
    const sd = el.querySelector("[data-send]"); if (sd) sd.onclick = async () => { const txt = item.text ? `${item.text}\n— ${item.who || "Dojo da Memória"}` : (item.who || ""); try { if (navigator.share) await navigator.share({ text: txt }); else { await navigator.clipboard.writeText(txt); U.toast("Texto copiado"); } } catch (e) {} };
  }
  function like(el) {
    const b = el.querySelector("[data-like]"); if (b) b.classList.add("on");
    const h = document.createElement("i"); h.className = "f-heart-pop"; h.innerHTML = `<svg viewBox="0 0 24 24"><path d="M12 21s-7.5-4.6-9.6-9.2C.9 8.4 3 4.5 6.7 4.5c2.1 0 3.6 1.2 4.3 2.4.7-1.2 2.2-2.4 4.3-2.4 3.7 0 5.8 3.9 4.3 7.3C19.5 16.4 12 21 12 21z"/></svg>`;
    (el.querySelector(".f-body") || el).appendChild(h); setTimeout(() => h.remove(), 900);
    S().likes++; Store.save();
  }
  // dois toques em qualquer post
  function gestures(list) {
    if (list.dataset.gest) return; list.dataset.gest = 1;
    let last = 0, lastEl = null;
    list.addEventListener("click", e => {
      const post = e.target.closest(".f-post"); if (!post || e.target.closest("button,input,a,select,label")) return;
      const now = Date.now();
      if (lastEl === post && now - last < 320) {
        const ok = post.querySelector('[data-g="1"]');
        if (ok) ok.click(); else like(post);
        last = 0; return;
      }
      last = now; lastEl = post;
    });
  }

  /* ---------- posts ---------- */
  function tipPost() {
    if (!window.Academy) return null;
    const tip = Academy.tipOf(tipCursor++), M = Academy.MASTERS[tip.m], t = Academy.tech(tip.k);
    const id = "tip:" + tip.i;
    const slides = [`<div class="f-car-s f-quote"><p>“${esc(tip.t)}”</p><small>— ${esc(M.n)}</small></div>`];
    if (t) {
      slides.push(`<div class="f-car-s"><h4>${esc(t.name)}</h4><p>${esc(t.sum)}</p></div>`);
      slides.push(`<div class="f-car-s"><h4>Na prática</h4><ol>${t.steps.slice(0, 4).map(s => `<li>${esc(s)}</li>`).join("")}</ol></div>`);
    }
    return {
      html: `<article class="f-post f-news f-tip"><header class="f-h"><span class="f-av f-av-ring">${Art.icon(M.ic)}</span><div class="f-who"><b>${esc(M.n)}</b><small>${esc(M.s)}</small></div><span class="f-tag">dica</span></header>
        <div class="f-body"><div class="f-car">${slides.map(s => s).join("")}</div>${slides.length > 1 ? `<div class="f-car-dots">${slides.map((_, i) => `<i class="${i ? "" : "on"}"></i>`).join("")}</div>` : ""}</div>
        ${igBar(id)}${t ? `<footer class="f-act"><button class="f-btn" data-lesson="${t.id}">Ver lição completa</button><button class="f-btn f-ok" data-mis="${t.id}">Virar missão</button></footer>` : ""}</article>`,
      bind(el) {
        bindIg(el, { id, kind: "tip", who: M.n, text: tip.t, tech: tip.k });
        const car = el.querySelector(".f-car"), dots = [...el.querySelectorAll(".f-car-dots i")];
        if (car && dots.length) car.addEventListener("scroll", () => { const i = Math.round(car.scrollLeft / Math.max(1, car.clientWidth)); dots.forEach((d, k) => d.classList.toggle("on", k === i)); });
        const l = el.querySelector("[data-lesson]"); if (l) l.onclick = () => Academy.open(l.dataset.lesson);
        const mi = el.querySelector("[data-mis]"); if (mi) mi.onclick = () => { const tt = Academy.tech(mi.dataset.mis); App.go("quest", { tab: "missoes" }); setTimeout(() => Quest.newMission(null, { tech: tt.id, steps: tt.tpl.slice() }), 120); };
      }
    };
  }
  function diaryPost() {
    const d = S().diary[today()];
    if (d || new Date().getHours() < 17) return null;
    return {
      html: `<article class="f-post f-news f-diary"><header class="f-h"><span class="f-av">${Art.icon("scroll")}</span><div class="f-who"><b>Diário de memória</b><small>uma imagem por dia · Lynne Kelly</small></div></header>
        <div class="f-body"><p>Qual foi o momento mais marcante de hoje? Descreva <b>uma imagem</b> dele. No domingo, os stories trazem a sua semana para revisar.</p><input class="f-in f-in-wide" maxlength="120" placeholder="Ex.: o café derramado na reunião, todo mundo rindo"></div>
        <footer class="f-act"><button class="f-btn f-ok" data-dsave><i data-lucide="check"></i> Guardar</button></footer></article>`,
      bind(el) { el.querySelector("[data-dsave]").onclick = () => { const v = el.querySelector("input").value.trim(); if (!v) return U.toast("Descreva uma imagem do seu dia."); S().diary[today()] = v; Store.save(); try { Quest.feedHit(true, "Diário de memória"); } catch (e) {} el.querySelector(".f-act").innerHTML = `<span class="f-res ok">✓ Guardado. Amanhã ele aparece nos stories.</span>`; }; }
    };
  }
  // vilão de missão: próxima etapa direto do feed
  function missionPost(b) {
    const t = Quest.missionOf(b); if (!t) return null;
    const i = t.steps.findIndex(s => !s.done), n = t.steps.length, dd = t.due ? Math.round((new Date(t.due + "T12:00:00") - new Date(today() + "T12:00:00")) / 86400000) : null;
    return {
      html: `<article class="f-post f-news f-mission" style="--bc:${b.color}"><header class="f-h"><span class="f-av f-mon">${Art.boss(b, { state: (b.rage || 0) >= 3 ? "rage" : "idle" })}</span><div class="f-who"><b>${esc(b.name)}</b><small>Nv ${b.lvl || 1} · ${dd == null ? "sem prazo" : dd < 0 ? "prazo vencido" : dd === 0 ? "prazo hoje" : "prazo em " + dd + " dia" + (dd > 1 ? "s" : "")}</small></div><span class="f-tag">missão</span></header>
        <div class="f-body"><p class="f-title">${esc(t.title)}</p><div class="g-bar g-bar-boss"><i style="width:${b.hp / b.maxHp * 100}%"></i><span>${b.hp}/${b.maxHp}</span></div>${n ? `<p class="f-step">${i >= 0 ? `Próxima etapa (${i + 1}/${n}): <b>${esc(t.steps[i].t)}</b>` : "Todas as etapas feitas: falta o fatality!"}</p>` : ""}</div>
        <footer class="f-act">${i >= 0 ? `<button class="f-btn f-ok" data-step><i data-lucide="check"></i> Etapa feita</button>` : `<button class="f-btn f-ok" data-fatal>Fatality</button>`}<button class="f-btn" data-open>Abrir</button></footer></article>`,
      bind(el) {
        const st = el.querySelector("[data-step]");
        if (st) st.onclick = () => { const hp0 = b.hp; Quest.completeStep ? Quest.completeStep(t.id, i) : null; const dmg = hp0 - b.hp; el.querySelector(".f-act").innerHTML = `<span class="f-res ok">✓ Golpe! ${esc(b.name)} −${dmg}${t.done ? " · FATALITY" : ""}</span>`; const bar = el.querySelector(".g-bar i"); if (bar) bar.style.width = (b.hp / b.maxHp * 100) + "%"; el.querySelector(".f-mon").classList.add("v-hit"); App.refreshBadges(); };
        const fa = el.querySelector("[data-fatal]"); if (fa) fa.onclick = () => { Quest.complete(t.id); el.querySelector(".f-act").innerHTML = `<span class="f-res ok">FATALITY!</span>`; };
        el.querySelector("[data-open]").onclick = () => App.go("quest", { tab: "missoes" });
      }
    };
  }
  // o que entra no topo do feed (antes das revisões)
  function top() {
    const out = [];
    try {
      const q = Quest.Q();
      q.bosses.filter(b => b.taskId && !b.defeated).map(b => ({ b, t: Quest.missionOf(b) })).filter(x => x.t && !x.t.done)
        .sort((x, y) => (x.t.due || "9999") < (y.t.due || "9999") ? -1 : 1).slice(0, 3).forEach(x => { const p = missionPost(x.b); if (p) out.push(p); });
    } catch (e) {}
    const tp = tipPost(); if (tp) out.splice(Math.min(1, out.length), 0, tp);
    const dp = diaryPost(); if (dp) out.push(dp);
    return out;
  }

  /* ---------- stories ---------- */
  function storyList() {
    const out = [];
    const tip = window.Academy && Academy.tipOf(Math.floor(Date.now() / 86400000)), M = tip && Academy.MASTERS[tip.m];
    if (tip) out.push({ id: "tip", n: "Dica", av: Art.icon(M.ic), ring: "gold", pages: [{ k: "tip", tip }, { k: "tip", tip: Academy.tipOf(tip.i + 7) }, { k: "tip", tip: Academy.tipOf(tip.i + 13) }] });
    try {
      Quest.Q().bosses.filter(b => b.taskId && !b.defeated).forEach(b => { const t = Quest.missionOf(b); if (t && !t.done) out.push({ id: "b" + b.id, n: b.name.split(" ")[0], av: Art.boss(b, { state: "idle" }), ring: t.due && t.due <= today() ? "red" : "", pages: [{ k: "villain", b }] }); });
    } catch (e) {}
    const due = window.SRS ? SRS.due(500).length : 0;
    if (due) out.push({ id: "rev", n: "Revisões", av: Art.icon("fire"), ring: "red", pages: [{ k: "rev", n: due }] });
    if (window.Academy) { const d = Academy.daily(); out.push({ id: "lesson", n: "Lição", av: Art.icon(d.ic), ring: "", pages: [{ k: "lesson", t: d }] }); }
    const dia = Object.entries(S().diary).sort().slice(-7);
    if (dia.length) out.push({ id: "diary", n: "Sua semana", av: Art.icon("scroll"), ring: "", pages: dia.map(([d, v]) => ({ k: "diary", d, v })) });
    if (S().saved.length) out.push({ id: "saved", n: "Salvos", av: Art.icon("key"), ring: "", pages: S().saved.slice(0, 10).map(x => ({ k: "saved", x })) });
    return out;
  }
  function pageHtml(p) {
    if (p.k === "tip") { const M = Academy.MASTERS[p.tip.m]; return `<div class="st-pg st-tip"><span class="st-big">${Art.icon(M.ic)}</span><p>“${esc(p.tip.t)}”</p><small>${esc(M.n)} · ${esc(M.s)}</small><button class="st-cta" data-lesson="${p.tip.k}">Ver a técnica</button></div>`; }
    if (p.k === "villain") { const b = p.b, t = Quest.missionOf(b), i = t ? t.steps.findIndex(s => !s.done) : -1; return `<div class="st-pg st-vil" style="--bc:${b.color}"><div class="st-mon">${Art.boss(b, { state: (b.rage || 0) >= 3 ? "rage" : "idle" })}</div><b>${esc(b.name)}</b><div class="g-bar g-bar-boss"><i style="width:${b.hp / b.maxHp * 100}%"></i><span>${b.hp}/${b.maxHp}</span></div><p>${esc(t ? t.title : "")}</p>${t && i >= 0 ? `<p class="st-step">Próxima etapa: <b>${esc(t.steps[i].t)}</b></p><button class="st-cta" data-vstep="${b.id}">Etapa feita · golpe!</button>` : `<button class="st-cta" data-vgo>Abrir missão</button>`}</div>`; }
    if (p.k === "rev") return `<div class="st-pg"><span class="st-big">${Art.icon("fire")}</span><b class="st-n">${p.n}</b><p>revisões vencem hoje. Elas voltam no tempo certo para não sumirem da memória.</p><button class="st-cta" data-feed>Revisar no feed</button></div>`;
    if (p.k === "lesson") return `<div class="st-pg"><span class="st-big">${Art.icon(p.t.ic)}</span><small>Lição do dia</small><b>${esc(p.t.name)}</b><p>${esc(p.t.sum)}</p><button class="st-cta" data-lesson="${p.t.id}">Estudar (3 min)</button></div>`;
    if (p.k === "diary") return `<div class="st-pg st-diary"><small>${p.d.split("-").reverse().join("/")}</small><p class="st-q">Feche os olhos e veja:</p><b>${esc(p.v)}</b><small>Diário de uma imagem por dia</small></div>`;
    if (p.k === "saved") return `<div class="st-pg"><small>Salvo</small><p>“${esc(p.x.text || "")}”</p><small>${esc(p.x.who || "")}</small>${p.x.tech ? `<button class="st-cta" data-lesson="${p.x.tech}">Ver a técnica</button>` : ""}</div>`;
    return "";
  }
  function viewer(list, start) {
    let si = start, pi = 0, t0 = 0, paused = false, raf = 0, elapsed = 0;
    const DUR = 6500;
    const bg = document.createElement("div"); bg.className = "st-view"; document.body.appendChild(bg);
    const close = () => { cancelAnimationFrame(raf); bg.remove(); try { Views.home && App.go("home"); } catch (e) {} };
    const draw = () => {
      const s = list[si], p = s.pages[pi];
      bg.innerHTML = `<div class="st-card"><div class="st-bars">${s.pages.map((_, k) => `<i><b style="width:${k < pi ? 100 : 0}%"></b></i>`).join("")}</div>
        <header class="st-h"><span class="st-av">${s.av}</span><b>${esc(s.n)}</b><button class="st-x" aria-label="Fechar">✕</button></header>
        <div class="st-body">${pageHtml(p)}</div><button class="st-nav st-prev" aria-label="Anterior"></button><button class="st-nav st-next" aria-label="Próximo"></button></div>`;
      bg.querySelector(".st-x").onclick = e => { e.stopPropagation(); close(); };
      bg.querySelector(".st-prev").onclick = () => go(-1);
      bg.querySelector(".st-next").onclick = () => go(1);
      bg.querySelectorAll("[data-lesson]").forEach(b => b.onclick = () => { cancelAnimationFrame(raf); bg.remove(); Academy.open(b.dataset.lesson); });
      bg.querySelectorAll("[data-feed]").forEach(b => b.onclick = () => { cancelAnimationFrame(raf); bg.remove(); App.go("home"); setTimeout(() => { const f = document.querySelector(".f-feed"); if (f) f.scrollIntoView({ behavior: "smooth" }); }, 80); });
      bg.querySelectorAll("[data-vgo]").forEach(b => b.onclick = () => { cancelAnimationFrame(raf); bg.remove(); App.go("quest", { tab: "missoes" }); });
      bg.querySelectorAll("[data-vstep]").forEach(b => b.onclick = () => {
        const bo = Quest.Q().bosses.find(x => x.id === b.dataset.vstep), t = Quest.missionOf(bo), i = t.steps.findIndex(s => !s.done);
        if (i < 0) return; const hp0 = bo.hp; Quest.completeStep(t.id, i);
        b.outerHTML = `<p class="st-hit">−${hp0 - bo.hp}${t.done ? " · FATALITY!" : ""}</p>`; const m = bg.querySelector(".st-mon"); if (m) m.classList.add("v-hit");
        paused = true;
      });
      const card = bg.querySelector(".st-card");
      card.addEventListener("pointerdown", e => { if (!e.target.closest("button")) paused = true; });
      card.addEventListener("pointerup", () => { paused = false; });
      U.icons(bg); t0 = performance.now(); elapsed = 0;
    };
    const go = d => {
      const s = list[si];
      if (d > 0) { if (pi < s.pages.length - 1) pi++; else if (si < list.length - 1) { si++; pi = 0; } else return close(); }
      else { if (pi > 0) pi--; else if (si > 0) { si--; pi = 0; } }
      draw();
    };
    const tick = now => {
      if (!bg.isConnected) return;
      if (paused) t0 = now - elapsed; else elapsed = now - t0;
      const bar = bg.querySelectorAll(".st-bars b")[pi]; if (bar) bar.style.width = Math.min(100, elapsed / DUR * 100) + "%";
      if (elapsed >= DUR) go(1);
      raf = requestAnimationFrame(tick);
    };
    document.addEventListener("keydown", function k(e) { if (!bg.isConnected) return document.removeEventListener("keydown", k); if (e.key === "Escape") close(); if (e.key === "ArrowRight") go(1); if (e.key === "ArrowLeft") go(-1); });
    draw(); raf = requestAnimationFrame(tick);
  }
  function stories(el) {
    const row = el.querySelector(".ig-stories"); if (!row) return;
    const list = storyList(), seen = S().seenSt || {};
    const me = row.querySelector(".is-me");
    row.innerHTML = "";
    if (me) row.appendChild(me);
    const add = document.createElement("button"); add.className = "ig-story st-add"; add.innerHTML = `<span class="ig-ring">${Art.icon("sword")}<em>+</em></span><small>Missão</small>`;
    add.onclick = () => { App.go("quest", { tab: "missoes" }); setTimeout(() => Quest.newMission(), 120); };
    row.appendChild(add);
    list.forEach((s, i) => {
      const b = document.createElement("button");
      b.className = `ig-story st-real${seen[s.id + today()] ? " seen" : ""}${s.ring ? " r-" + s.ring : ""}`;
      b.innerHTML = `<span class="ig-ring">${s.av}</span><small>${esc(s.n)}</small>`;
      b.onclick = () => { S().seenSt = { ...(S().seenSt || {}), [s.id + today()]: 1 }; Store.save(); viewer(list, i); };
      row.appendChild(b);
    });
    // atalhos das zonas continuam na grade "Explorar zonas"
  }
  const prevHome = Views.home.render;
  Views.home.render = function (el) {
    const r = prevHome.apply(this, arguments);
    try { stories(el); const l = el.querySelector(".f-list"); if (l) gestures(l); } catch (e) { console.warn("feedx:", e); }
    return r;
  };
  return { top, tipPost, diaryPost, missionPost, like, gestures, stories, viewer, storyList };
})();
