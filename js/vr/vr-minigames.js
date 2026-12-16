/* ==========================================================================
   VENCERPG v2.4 — Minijogos em tela cheia (VR.Mini)
   Cena de progresso (torre, constelação, ponte, jardim) no topo + jogo embaixo.
   Modos: escrever, ordenar, lacunas, iniciais, sumir. Cada item certo avança 1
   passo; errar recua 1, sem castigo. Usado pelo Decorar (vr-library) e pelo
   painel "Minijogos". Estado: VR.S.mini = { mode, scene, days, ptr }.
   ========================================================================== */
(function (VR) {
  "use strict";
  const U = VR.U, esc = U.esc;
  const reduce = () => !!(VR.S && VR.S.settings && VR.S.settings.reduce);
  const sfx = n => { try { VR.sfx(n); } catch (e) {} };
  const buzz = n => { try { VR.buzz(n); } catch (e) {} };
  const mst = () => VR.ns("mini", { mode: "escrever", scene: "torre", days: {}, ptr: {} });
  const LIB = () => VR.Library || {};
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const wordsOf = s => String(s).trim().split(/\s+/).filter(Boolean);
  const nw = w => U.norm(w) || String(w).toLowerCase();
  const clean = w => String(w).replace(/^[^A-Za-zÀ-ÖØ-öø-ÿ0-9]+|[^A-Za-zÀ-ÖØ-öø-ÿ0-9]+$/g, "");
  const R = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h))); };

  const MODES = [
    { id: "lacunas", name: "Lacunas", desc: "Escolha a palavra que falta, entre 4 opções.", ic: "key", lv: 1 },
    { id: "iniciais", name: "Iniciais", desc: "Toque a primeira letra de cada palavra. Rápido.", ic: "bolt", lv: 2 },
    { id: "ordenar", name: "Ordenar", desc: "Toque nas palavras embaralhadas na ordem certa.", ic: "scroll", lv: 2 },
    { id: "escrever", name: "Escrever", desc: "Veja, esconda e escreva de memória.", ic: "feather", lv: 3 },
    { id: "sumir", name: "Sumir", desc: "O texto some aos poucos. No fim, recite.", ic: "eye", lv: 3 }
  ];
  const SCENES = [
    { id: "torre", name: "Torre", desc: "O herói sobe um andar por item até o guardião.", up: "Subiu um andar.", down: "Desceu um andar.", bg: "linear-gradient(#0b1120,#27344f)" },
    { id: "constelacao", name: "Constelação", desc: "Cada acerto acende uma estrela e fecha o desenho.", up: "Uma estrela acendeu.", down: "Uma estrela se apagou.", bg: "linear-gradient(#070b18,#1b2a52)" },
    { id: "ponte", name: "Ponte", desc: "Cada acerto põe uma tábua. Atravesse o abismo.", up: "Tábua no lugar.", down: "Uma tábua caiu.", bg: "linear-gradient(#0b1120,#3a2a52)" },
    { id: "jardim", name: "Jardim", desc: "Cada acerto faz uma planta crescer até florir.", up: "A planta cresceu.", down: "A planta murchou um pouco.", bg: "linear-gradient(#0a1620,#1e4a33)" }
  ];
  const byId = (arr, id, def) => (arr.find(x => x.id === id) || arr.find(x => x.id === def) || arr[0]);

  /* =====================================================================
     CENÁRIOS (desenham em pixels CSS; s = {F,pos,f,t,walking,frame,done,seed,title,boss,labelPrefix})
     ===================================================================== */
  const cache = {};
  function stars(W, H, seed, n, ymax) {
    const k = ["s", W, H, seed, n, ymax].join("|");
    if (!cache[k]) { const r = U.rng((seed | 0) + 11), a = []; for (let i = 0; i < n; i++) a.push({ x: r() * W, y: r() * H * ymax, s: r() < 0.18 ? 3 : 2, p: r() * 6 }); cache[k] = a; }
    return cache[k];
  }
  function paintStars(g, W, H, s, n, ymax) {
    stars(W, H, s.seed, n, ymax).forEach(o => { g.globalAlpha = reduce() ? 0.7 : 0.45 + 0.4 * Math.sin(s.t / 600 + o.p); R(g, "#F3EFDF", o.x, o.y, o.s, o.s); });
    g.globalAlpha = 1;
  }
  const grad = (g, y0, y1, a, b) => { const gr = g.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, a); gr.addColorStop(1, b); return gr; };
  const heroT = H => Math.round(clamp(H * 0.085, 22, 40));
  const glowDot = (g, x, y, r, c, a) => { g.globalAlpha = a; g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 6.2832); g.fill(); g.globalAlpha = 1; };

  const IMPL = {
    torre: {
      draw(g, W, H, s) {
        const L = LIB(); if (!L.drawTower) { R(g, "#0b1120", 0, 0, W, H); return; }
        L.drawTower(g.canvas, { F: s.F, pos: s.pos, per: 1, boss: s.boss || "orb_eyes", done: s.done, seed: s.seed, label: i => (s.labelPrefix || "") + (i + 1), walk: s.walking, frame: s.frame, W, H });
      },
      focus: (s, W, H) => ({ x: W / 2, y: H * 0.55 })
    },
    constelacao: {
      pts(W, H, K, seed) {
        const k = ["c", W, H, K, seed].join("|");
        if (!cache[k]) {
          const r = U.rng((seed | 0) + 5), m = Math.max(30, W * 0.12), a = [];
          for (let i = 0; i < K; i++) { const u = K > 1 ? i / (K - 1) : 0.5; a.push({ x: m + u * (W - 2 * m) + (r() - 0.5) * W * 0.03, y: H * 0.46 + Math.sin(u * Math.PI * 2.4 + 1) * H * 0.22 + (r() - 0.5) * H * 0.1 }); }
          cache[k] = a;
        }
        return cache[k];
      },
      draw(g, W, H, s) {
        g.fillStyle = grad(g, 0, H, "#060a16", "#16264a"); g.fillRect(0, 0, W, H);
        paintStars(g, W, H, s, 70, 1);
        const K = Math.min(s.F, 24), nl = s.f * K, P = this.pts(W, H, K, s.seed), done = s.done;
        g.lineWidth = 2; g.lineCap = "round";
        for (let i = 1; i < K; i++) {
          const a = clamp(nl - i, 0, 1); if (a <= 0) continue;
          const p0 = P[i - 1], p1 = P[i]; g.strokeStyle = done ? "rgba(243,201,105,.95)" : "rgba(243,201,105,.7)";
          g.beginPath(); g.moveTo(p0.x, p0.y); g.lineTo(p0.x + (p1.x - p0.x) * a, p0.y + (p1.y - p0.y) * a); g.stroke();
        }
        if (done && K > 2) { g.strokeStyle = "rgba(243,201,105,.35)"; g.beginPath(); g.moveTo(P[K - 1].x, P[K - 1].y); g.lineTo(P[0].x, P[0].y); g.stroke(); }
        const u = Math.max(2, Math.round(W / 110)), pulse = reduce() ? 1 : 0.8 + 0.2 * Math.sin(s.t / 300);
        for (let i = 0; i < K; i++) {
          const p = P[i], a = clamp(nl - i, 0, 1), x = Math.round(p.x), y = Math.round(p.y);
          if (a <= 0) { glowDot(g, x, y, u * 3.2, "#8fa6e0", 0.12); R(g, "rgba(190,205,245,.6)", x - u / 2, y - u / 2, u + 1, u + 1); if (i > 0) { g.strokeStyle = "rgba(190,205,245,.14)"; g.lineWidth = 1; g.setLineDash([3, 5]); g.beginPath(); g.moveTo(P[i - 1].x, P[i - 1].y); g.lineTo(x, y); g.stroke(); g.setLineDash([]); g.lineWidth = 2; } continue; }
          const big = done ? 1.25 : (i === Math.floor(nl) && nl < K ? 1.15 * pulse : 1);
          glowDot(g, x, y, u * 5 * big * a, "#F3C969", done ? 0.3 : 0.2);
          const c = (i === Math.floor(nl) && nl < K) ? "#F3EFDF" : "#F3C969", z = Math.round(u * 1.6 * a * big);
          R(g, c, x - z, y - u / 2, z * 2 + 1, u); R(g, c, x - u / 2, y - z, u, z * 2 + 1); R(g, "#fff8dc", x - u / 2, y - u / 2, u, u);
        }
        if (done && s.title) {
          let px = Math.round(clamp(W / 14, 15, 26)); g.textAlign = "center"; g.textBaseline = "alphabetic";
          do { g.font = `700 ${px}px "Pixelify Sans", monospace`; px -= 1; } while (g.measureText(s.title).width > W - 28 && px > 10);
          g.fillStyle = "#F3C969"; g.shadowColor = "rgba(243,201,105,.7)"; g.shadowBlur = 10; g.fillText(s.title, W / 2, H - 16); g.shadowBlur = 0;
        }
      },
      focus(s, W, H) { const K = Math.min(s.F, 24), P = this.pts(W, H, K, s.seed), i = clamp(Math.ceil(s.f * K) - 1, 0, K - 1); return P[i] || { x: W / 2, y: H / 2 }; }
    },
    ponte: {
      geo(W, H) { const ts = Math.max(24, Math.round(W / 11)); return { ts, y0: Math.round(H * 0.6), cl: ts * 2, cr: W - ts * 2 }; },
      draw(g, W, H, s) {
        const { ts, y0, cl, cr } = this.geo(W, H), K = Math.min(s.F, 14), nl = s.f * K, gap = cr - cl;
        g.fillStyle = grad(g, 0, y0, "#0a0f20", "#2b2150"); g.fillRect(0, 0, W, y0);
        paintStars(g, W, H, s, 40, 0.55);
        glowDot(g, W * 0.78, H * 0.16, ts * 0.9, "#F3EFDF", 0.05); R(g, "#F3EFDF", W * 0.78 - ts * 0.35, H * 0.16 - ts * 0.35, ts * 0.7, ts * 0.7);
        g.fillStyle = grad(g, y0, H, "#0b0716", "#020409"); g.fillRect(cl, y0, gap, H - y0);
        if (!reduce()) { for (let i = 0; i < 4; i++) { g.globalAlpha = 0.07; R(g, "#8890c8", cl + ((s.t / 40 + i * 70) % (gap + 80)) - 40, y0 + H * 0.18 + i * H * 0.06, 90, 6); } g.globalAlpha = 1; }
        const T = VR.drawTile;
        if (T) {
          for (let x = 0; x < cl; x += ts) { T(g, "catacumbas_floor0", x, y0, ts); for (let y = y0 + ts; y < H; y += ts) T(g, "fortaleza_wall1", x, y, ts); }
          for (let x = cr; x < W; x += ts) { T(g, "catacumbas_floor0", x, y0, ts); for (let y = y0 + ts; y < H; y += ts) T(g, "fortaleza_wall1", x, y, ts); }
          T(g, "column0", ts * 0.2, y0 - ts * 1.6, ts * 1.6);
          if (s.done) glowDot(g, W - ts * 1.9, y0 - ts, ts * 1.6, "#58DCCB", 0.25 + (reduce() ? 0 : 0.08 * Math.sin(s.t / 250)));
          T(g, s.done ? "portal_open" : "portal_locked", W - ts * 2.9, y0 - ts * 2, ts * 2);
        }
        const pw = gap / K;
        for (let i = 0; i < K; i++) {
          const a = clamp(nl - i, 0, 1); if (a <= 0) continue;
          const x = cl + i * pw, y = y0 + 2 - (1 - a) * 28; g.globalAlpha = a;
          R(g, "#9a6a38", x + 1, y, pw - 2, 7); R(g, "#6b4423", x + 1, y + 7, pw - 2, 4); R(g, "#2a1a0c", x + 3, y + 2, 2, 2); R(g, "#2a1a0c", x + pw - 5, y + 2, 2, 2);
          g.globalAlpha = 1;
        }
        const hx = cl + clamp(s.f, 0, 1) * gap;
        if (VR.drawLPC) VR.drawLPC(g, "hero", 2, s.walking ? 1 + s.frame % 8 : 0, hx, y0 + 2, heroT(H));
      },
      focus(s, W, H) { const o = this.geo(W, H); return { x: o.cl + clamp(s.f, 0, 1) * (o.cr - o.cl), y: o.y0 - 20 }; }
    },
    jardim: {
      grid(W, H, K) {
        const gy = Math.round(H * 0.34), cols = K <= 4 ? K : Math.ceil(K / 2), rows = Math.ceil(K / cols), ch = (H - gy - 8) / rows, cw = W / cols, a = [];
        for (let i = 0; i < K; i++) { const rr = Math.floor(i / cols), cc = i % cols; a.push({ x: (cc + 0.5) * cw + (rows > 1 && rr % 2 ? cw * 0.14 : 0), y: gy + (rr + 0.88) * ch, ch, cw }); }
        return { gy, a, ch, cw };
      },
      draw(g, W, H, s) {
        const K = Math.min(s.F, 12), nl = s.f * K, G = this.grid(W, H, K), gy = G.gy;
        g.fillStyle = grad(g, 0, gy, "#070d18", "#12301f"); g.fillRect(0, 0, W, gy);
        paintStars(g, W, H, s, 28, 0.3);
        const T = VR.drawTile, ts = Math.round(Math.max(40, W / 5));
        if (T) { g.globalAlpha = 0.55; for (let x = -ts * 0.2, i = 0; x < W; x += ts * 0.86, i++) T(g, i % 3 === 1 ? "tree_red0" : "tree0", x, gy - ts * 0.98, ts); g.globalAlpha = 1; }
        g.fillStyle = grad(g, gy, H, "#33241a", "#1d140e"); g.fillRect(0, gy, W, H - gy);
        for (let y = gy + 6; y < H; y += Math.max(10, G.ch / 3)) { g.globalAlpha = 0.18; R(g, "#0b0706", 0, y, W, 2); }
        g.globalAlpha = 1;
        const pal = ["#E97878", "#F3C969", "#58DCCB", "#F3EFDF", "#b48cff"], u = Math.max(2, Math.round(Math.min(G.cw, G.ch * 1.2) / 15));
        G.a.forEach((p, i) => {
          const gr = clamp(nl - i, 0, 1), by = Math.round(p.y), cx = Math.round(p.x);
          R(g, "#2a1c12", cx - u * 4, by - u, u * 8, u * 2); R(g, "#4a3322", cx - u * 3, by - u * 2, u * 6, u * 1.2);
          if (gr <= 0) { R(g, "#5a4230", cx - u, by - u * 2.4, u * 2, u * 0.8); return; }
          const sw = reduce() ? 0 : Math.round(Math.sin(s.t / 700 + i) * u * 0.5), sh = Math.max(u, Math.round(gr * Math.min(p.ch * 0.8, u * 11)));
          R(g, "#2d8a45", cx - u / 2 + sw * 0.4, by - u * 2 - sh, u, sh);
          if (gr > 0.2) { R(g, "#3fae5a", cx - u * 3 + sw * 0.3, by - u * 2 - sh * 0.45 - u, u * 2.6, u * 1.3); R(g, "#3fae5a", cx + u * 0.5 + sw * 0.3, by - u * 2 - sh * 0.62 - u, u * 2.6, u * 1.3); }
          if (gr > 0.6) R(g, "#3fae5a", cx - u * 3 + sw * 0.5, by - u * 2 - sh * 0.85 - u, u * 2.4, u * 1.2);
          if (gr > 0.65) {
            const fr = Math.max(1, Math.round((gr - 0.65) / 0.35 * u * 1.9)), c = pal[i % pal.length], fx = cx + sw, fy = by - u * 2 - sh;
            if (s.done) glowDot(g, fx, fy, fr * 3, c, 0.1 + (reduce() ? 0 : 0.05 * Math.sin(s.t / 300 + i)));
            R(g, c, fx - fr * 1.5, fy - fr * 0.5, fr, fr); R(g, c, fx + fr * 0.5, fy - fr * 0.5, fr, fr); R(g, c, fx - fr * 0.5, fy - fr * 1.5, fr, fr); R(g, c, fx - fr * 0.5, fy + fr * 0.5, fr, fr); R(g, "#F3C969", fx - fr * 0.5, fy - fr * 0.5, fr, fr);
          } else if (gr > 0.3) R(g, "#8fd694", cx + sw - u * 0.5, by - u * 2 - sh - u, u, u);
        });
        if (!reduce()) for (let i = 0; i < 7; i++) { const fx = (Math.sin(s.t / 1700 + i * 2.1) * 0.5 + 0.5) * W, fy = gy * 0.3 + (Math.cos(s.t / 1300 + i * 1.7) * 0.5 + 0.5) * (H - gy * 0.5) * 0.9; glowDot(g, fx, fy, 3, "#F3C969", 0.5 + 0.4 * Math.sin(s.t / 300 + i)); }
      },
      focus(s, W, H) { const K = Math.min(s.F, 12), G = this.grid(W, H, K), i = clamp(Math.ceil(s.f * K) - 1, 0, K - 1), p = G.a[i] || { x: W / 2, y: H / 2 }; return { x: p.x, y: p.y - 30 }; }
    }
  };

  /* =====================================================================
     Itens e modos de jogo
     ===================================================================== */
  const normItem = it => {
    if (typeof it === "string") it = { text: it };
    it = it || {};
    const card = it.a != null;
    return { q: it.q ? String(it.q).trim() : "", target: String(card ? it.a : (it.text || "")).trim(), card };
  };
  const ask = it => it.q ? `<div class="vr-mini-q">${esc(it.q)}</div>` : "";

  function shuffleDiff(arr, key, r) {
    let a = U.shuffle(arr, r), tries = 0;
    while (arr.length > 1 && a.every((x, i) => key(x) === key(arr[i])) && tries++ < 8) a = U.shuffle(arr, r);
    return a;
  }
  const MODE = {};

  function viewPhase(c, label, then) {
    const it = c.item;
    c.area.innerHTML = `<div class="vr-mini-cap">${c.cap}</div>${c.cue ? `<p class="vr-mini-cue">${esc(c.cue)}</p>` : ""}${ask(it)}<p class="vr-mini-line">${esc(it.target)}</p>
      <p class="vr-mini-hint">Leia em voz alta duas vezes e imagine a cena. Depois esconda.</p>
      <div class="vr-mini-btns"><button class="vr-btn" data-go>${label}</button></div>`;
    c.area.querySelector("[data-go]").onclick = then;
  }

  MODE.escrever = c => {
    const it = c.item; let typed = "";
    const write = () => {
      const ini = (LIB().initials || (s => s.replace(/(\S)\S*/g, "$1")))(it.target);
      c.area.innerHTML = `<div class="vr-mini-cap">${c.cap} · de memória</div>${c.cue ? `<p class="vr-mini-cue">${esc(c.cue)}</p>` : ""}${ask(it)}
        ${c.hint.get() ? `<div class="vr-mini-hintline">${esc(ini)}</div>` : `<div class="vr-mini-hintline off">· · ·</div>`}
        <label class="vr-mini-chk"><input type="checkbox" data-hint ${c.hint.get() ? "checked" : ""}> Dica: só as iniciais</label>
        <textarea class="vr-mini-in" data-ty rows="3" placeholder="${it.card ? "Sua resposta" : "Escreva o verso"}"></textarea>
        <div class="vr-mini-btns"><button class="vr-btn ghost sm" data-peek>Ver de novo</button><button class="vr-btn" data-chk>Conferir</button></div>`;
      const ta = c.area.querySelector("[data-ty]"); ta.value = typed; ta.oninput = () => { typed = ta.value; };
      c.area.querySelector("[data-hint]").onchange = e => { c.hint.set(e.target.checked); write(); };
      c.area.querySelector("[data-peek]").onclick = view;
      ta.addEventListener("keydown", e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); c.area.querySelector("[data-chk]").click(); } });
      ta.addEventListener("focus", () => setTimeout(() => { try { ta.scrollIntoView({ block: "nearest" }); } catch (e) {} }, 300));
      if (!(window.matchMedia && matchMedia("(pointer:coarse)").matches)) setTimeout(() => { try { ta.focus({ preventScroll: true }); } catch (e) {} }, 80);
      c.area.querySelector("[data-chk]").onclick = () => {
        const t = ta.value; if (!t.trim()) { VR.toast("Escreva o que lembrar."); return; }
        if (it.card || !LIB().diffCheck) {
          const ok = U.similar(t, it.target) >= (it.card ? 0.6 : 0.8);
          c.conclude(ok, `${ask(it)}<p class="vr-mini-cue">Você: ${esc(t)}</p><div class="vr-mini-ans">${esc(it.target)}</div>`);
        } else {
          const d = LIB().diffCheck(t, it.target), ok = d.pct >= 0.9 && d.typedN <= d.total + 2;
          c.conclude(ok, `<div class="vr-mini-diff">${d.html}</div>`, { note: `${Math.round(d.pct * 100)}% das palavras na ordem.` });
        }
      };
    };
    const view = () => viewPhase(c, "Esconder e escrever", () => { typed = ""; write(); });
    view();
  };

  MODE.ordenar = c => {
    const it = c.item, all = wordsOf(it.target), words = all.slice(0, 16), exp = words.map(nw);
    const r = U.rng(U.hash(it.target) + c.idx), order = shuffleDiff(words.map((w, j) => j), j => words[j], r);
    let k = 0, errs = 0;
    c.area.innerHTML = `<div class="vr-mini-cap">${c.cap} · ordene as palavras</div>${ask(it)}<div class="vr-mini-built" data-b></div>
      <div class="vr-mini-chips">${order.map(j => `<button class="vr-mini-chip" data-j="${j}">${esc(words[j])}</button>`).join("")}</div>
      <p class="vr-mini-hint" data-st>Toque na primeira palavra. Até 1 erro conta como acerto.${all.length > 16 ? " (Só as 16 primeiras palavras.)" : ""}</p>`;
    const B = c.area.querySelector("[data-b]"), st = c.area.querySelector("[data-st]");
    const paint = () => { B.innerHTML = k ? esc(words.slice(0, k).join(" ")) : `<span class="ph">Sua frase aparece aqui</span>`; };
    paint();
    c.area.querySelectorAll(".vr-mini-chip").forEach(b => b.onclick = () => {
      if (b.classList.contains("used")) return;
      const j = +b.dataset.j;
      if (nw(words[j]) === exp[k]) {
        b.classList.add("used"); k++; sfx("tick"); paint();
        if (k >= words.length) c.conclude(errs <= 1, `<div class="vr-mini-diff">${esc(words.join(" "))}</div>`, { auto: errs === 0, note: errs ? `${errs} erro(s).` : "Sem erros." });
      } else { errs++; b.classList.remove("wrong"); void b.offsetWidth; b.classList.add("wrong"); buzz(30); c.shake(); st.textContent = `Erros: ${errs}`; }
    });
  };

  MODE.lacunas = c => {
    const it = c.item, toks = wordsOf(it.target), n = toks.length;
    const info = toks.map((w, i) => ({ i, l: nw(w).length })), cand = info.filter(x => x.l >= 4);
    const want = n <= 5 ? 1 : n <= 11 ? 2 : 3;
    const gaps = (cand.length ? cand : info).slice().sort((a, b) => b.l - a.l || a.i - b.i).slice(0, want).map(x => x.i).sort((a, b) => a - b);
    const r = U.rng(U.hash(it.target) + 3 + c.idx), pool = c.pool();
    const optsFor = ans => {
      const a = nw(ans), seen = new Set([a]), out = [];
      const ranked = U.shuffle(pool, r).sort((x, y) => Math.abs(nw(x).length - a.length) - Math.abs(nw(y).length - a.length) + (r() - 0.5) * 3);
      for (const w of ranked) { const k = nw(w); if (!seen.has(k)) { seen.add(k); out.push(w); } if (out.length >= 3) break; }
      for (const w of ["tempo", "vida", "amor", "mundo", "casa", "lei", "dia"]) { if (out.length >= 3) break; if (!seen.has(w)) { seen.add(w); out.push(w); } }
      return U.shuffle([ans].concat(out), r);
    };
    let cur = 0, errs = 0; const filled = {};
    const lineHtml = () => toks.map((w, i) => {
      if (!gaps.includes(i)) return esc(w);
      const m = w.match(/^([^A-Za-zÀ-ÖØ-öø-ÿ0-9]*)(.*?)([^A-Za-zÀ-ÖØ-öø-ÿ0-9]*)$/), state = filled[i] ? "fill" : gaps[cur] === i ? "cur" : "";
      return `${esc(m[1])}<span class="vr-mini-gap ${state}">${esc(m[2])}</span>${esc(m[3])}`;
    }).join(" ");
    const render = () => {
      const gi = gaps[cur], core = clean(toks[gi]);
      c.area.innerHTML = `<div class="vr-mini-cap">${c.cap} · complete${gaps.length > 1 ? ` (${cur + 1}/${gaps.length})` : ""}</div>${ask(it)}<p class="vr-mini-line">${lineHtml()}</p>
        <div class="vr-mini-options">${optsFor(core).map(o => `<button class="vr-mini-opt2" data-o>${esc(o)}</button>`).join("")}</div>`;
      c.area.querySelectorAll("[data-o]").forEach(b => b.onclick = () => {
        if (nw(b.textContent) === nw(core)) {
          filled[gi] = 1; sfx("tick"); cur++;
          if (cur >= gaps.length) c.conclude(errs <= 1, `<p class="vr-mini-line">${esc(it.target)}</p>`, { auto: errs === 0, note: errs ? `${errs} erro(s).` : "Sem erros." });
          else render();
        } else { errs++; b.disabled = true; b.classList.add("wrong"); buzz(30); c.shake(); }
      });
    };
    render();
  };

  MODE.iniciais = c => {
    const it = c.item;
    const go = () => {
      const words = wordsOf(it.target).slice(0, 16), ini = words.map(w => (nw(w).replace(/ /g, "")[0] || "?"));
      const need = [...new Set(ini)], extra = "aeosdmpctnrilqv".split("").filter(x => !need.includes(x)), r = U.rng(U.hash(it.target) + 7 + c.idx);
      const keys = U.shuffle(need.concat(U.shuffle(extra, r).slice(0, Math.max(0, 9 - need.length))), r);
      let k = 0, errs = 0;
      c.area.innerHTML = `<div class="vr-mini-cap">${c.cap} · toque as iniciais</div>${ask(it)}<div class="vr-mini-slots" data-sl></div>
        <div class="vr-mini-keys">${keys.map(x => `<button class="vr-mini-key" data-k="${x}">${esc(x)}</button>`).join("")}</div>`;
      const SL = c.area.querySelector("[data-sl]");
      const paint = () => { SL.innerHTML = words.map((w, i) => `<span class="vr-mini-slot ${i < k ? "fill" : i === k ? "cur" : ""}">${i < k ? esc(w) : "·"}</span>`).join(""); };
      paint();
      const allow = Math.floor(words.length / 8) + 1;
      c.area.querySelectorAll(".vr-mini-key").forEach(b => b.onclick = () => {
        if (b.dataset.k === ini[k]) {
          k++; sfx("tick"); paint();
          if (k >= words.length) c.conclude(errs <= allow, `<p class="vr-mini-line">${esc(words.join(" "))}</p>`, { auto: errs === 0, note: errs ? `${errs} erro(s).` : "Sem erros." });
        } else { errs++; b.classList.remove("wrong"); void b.offsetWidth; b.classList.add("wrong"); buzz(30); c.shake(); }
      });
    };
    viewPhase(c, "Esconder e tocar iniciais", go);
  };

  MODE.sumir = c => {
    const it = c.item, toks = wordsOf(it.target), n = toks.length, r = U.rng(U.hash(it.target) + 13);
    const order = U.shuffle(toks.map((w, i) => i), r); let stage = 0;
    const view = reveal => {
      const cnt = stage >= 4 ? n : Math.ceil(n * stage * 0.25), hide = new Set(reveal ? [] : order.slice(0, cnt));
      const html = toks.map((w, i) => hide.has(i) ? `<span class="vr-mini-dash" style="width:${clamp(w.length * 0.55, 1.2, 7)}em"></span>` : esc(w)).join(" ");
      let foot;
      if (reveal) foot = `<p class="vr-mini-hint">Conferiu? Seja sincero.</p><div class="vr-mini-btns"><button class="vr-btn ghost" data-no>Não lembrei</button><button class="vr-btn" data-yes>Lembrei</button></div>`;
      else if (stage >= 4) foot = `<p class="vr-mini-hint">Tudo apagado. Recite em voz alta ou escreva no papel. Depois confira.</p><div class="vr-mini-btns"><button class="vr-btn" data-rev>Conferir</button></div>`;
      else foot = `<p class="vr-mini-hint">Leia em voz alta. Cada toque apaga mais palavras.</p><div class="vr-mini-btns"><button class="vr-btn" data-more>${stage ? "Ler de novo" : "Já li"} · apagar ${25 * (stage + 1)}%</button></div>`;
      c.area.innerHTML = `<div class="vr-mini-cap">${c.cap} · ${reveal ? "conferir" : stage * 25 + "% apagado"}</div><div class="vr-mini-bar"><i style="width:${stage * 25}%"></i></div>${ask(it)}<p class="vr-mini-line">${html}</p>${foot}`;
      const q = s => c.area.querySelector(s);
      if (q("[data-more]")) q("[data-more]").onclick = () => { stage++; sfx("tick"); view(false); };
      if (q("[data-rev]")) q("[data-rev]").onclick = () => view(true);
      if (q("[data-yes]")) q("[data-yes]").onclick = () => c.conclude(true, `<p class="vr-mini-line">${esc(it.target)}</p>`);
      if (q("[data-no]")) q("[data-no]").onclick = () => c.conclude(false, `<p class="vr-mini-line">${esc(it.target)}</p>`);
    };
    view(false);
  };

  /* =====================================================================
     VR.Mini.play — motor
     ===================================================================== */
  function play(o) {
    o = o || {};
    const S = mst(), items = (o.items || []).map(normItem).filter(i => i.target), N = items.length;
    if (!N) { VR.toast("Nada para jogar ainda."); return null; }
    let mode = byId(MODES, o.mode || S.mode, "escrever").id, scene = byId(SCENES, o.scene || S.scene, "torre").id;
    let pos = clamp(o.startAt | 0, 0, N), hits = 0, miss = 0, doneCalled = false, hint = !!o.hint, tok = 0, E = null, PL = null, BD = null, pool = null;
    const kindName = o.kind === "carta" ? "Carta" : "Verso";
    const sh = VR.sheet({ title: esc(o.title || "Minijogo"), cls: "full vr-mini", onClose: () => { cleanup(); if (o.onClose) o.onClose(); } });
    const vv = window.visualViewport;
    const onVV = () => {
      if (!vv || !sh.el.isConnected) return;
      const h = Math.round(vv.height), kb = h < window.innerHeight * 0.8;
      sh.el.style.setProperty("--vr-mini-h", h + "px"); sh.el.classList.toggle("vr-mini-wrap-kb", kb);
      const s = sh.el.querySelector(".vr-sheet"); if (s) s.style.transform = vv.offsetTop ? `translateY(${Math.round(vv.offsetTop)}px)` : "";
    };
    if (vv) { vv.addEventListener("resize", onVV); vv.addEventListener("scroll", onVV); onVV(); }
    const gone = setInterval(() => { if (!sh.el.isConnected) cleanup(); }, 700);
    function cleanup() { clearInterval(gone); if (vv) { vv.removeEventListener("resize", onVV); vv.removeEventListener("scroll", onVV); } if (E) E.stop(); }

    /* ---------- tela inicial ---------- */
    function setup() {
      if (E) { E.stop(); E = null; }
      const pk = "t" + U.hash(o.title || "x"), plays = (S.plays && S.plays[pk]) | 0, sug = ["lacunas", "iniciais", "ordenar", "escrever", "sumir"][Math.min(4, plays)];
      if (!o.mode && !S.chosen) mode = sug;
      const sub = pos >= N ? "Tudo subido. Falta a recitação final." : `${N} ${o.kind === "carta" ? "cartas" : "versos"}${pos ? ` · você está no ${kindName.toLowerCase()} ${pos + 1}` : ""}. Escolha como treinar.`;
      sh.body.innerHTML = `<div class="vr-mini-setup"><div class="vr-mini-setup-in"><p class="vr-mini-sub">${sub}</p>
        <div class="vr-mini-h">Modo de jogo</div><p class="vr-mini-tip">Do mais fácil (reconhecer) ao mais difícil (lembrar sozinho). Lembrar com esforço é o que fixa.</p><div class="vr-mini-opts">${MODES.map(m => `<button class="vr-mini-opt row" data-mode="${m.id}" aria-pressed="${m.id === mode}"><img src="${U.url("assets/px/icons/" + m.ic + ".webp")}" alt=""><span><b>${m.name}${m.id === sug ? ` <em class="vr-mini-sug">sugerido</em>` : ""}</b><small>${m.desc}</small></span><span class="vr-mini-lv" aria-label="Dificuldade ${m.lv} de 3">${"▮".repeat(m.lv)}${"▯".repeat(3 - m.lv)}</span></button>`).join("")}</div>
        <div class="vr-mini-h">Cenário</div><div class="vr-mini-opts two">${SCENES.map(m => `<button class="vr-mini-opt" data-scene="${m.id}" aria-pressed="${m.id === scene}"><canvas class="vr-mini-prev" data-prev="${m.id}" width="160" height="64"></canvas><b>${m.name}</b><small>${m.desc}</small></button>`).join("")}</div></div>
        <div class="vr-mini-start"><button class="vr-btn big" data-start>Começar</button></div></div>`;
      const pick = (attr, set) => sh.body.querySelectorAll(`[${attr}]`).forEach(b => b.onclick = () => { set(b.getAttribute(attr)); sh.body.querySelectorAll(`[${attr}]`).forEach(x => x.setAttribute("aria-pressed", String(x === b))); sfx("tick"); });
      pick("data-mode", v => { mode = v; S.chosen = 1; }); pick("data-scene", v => { scene = v; });
      sh.body.querySelectorAll("canvas[data-prev]").forEach(cv => { const id = cv.dataset.prev, g = cv.getContext("2d"); g.imageSmoothingEnabled = false; const Fq = Math.max(4, Math.min(N, 10)); try { IMPL[id].draw(g, 160, 64, { F: Fq, seed: o.seed != null ? o.seed : U.hash(o.title || "x"), title: "", boss: o.boss || "orb_eyes", labelPrefix: "", pos: Fq * 0.6, f: 0.6, t: 0, walking: false, frame: 0, done: false }); } catch (e) { g.fillStyle = "#0b1120"; g.fillRect(0, 0, 160, 64); } });
      sh.body.querySelector("[data-start]").onclick = () => { S.mode = mode; S.scene = scene; S.plays = S.plays || {}; S.plays[pk] = plays + 1; VR.save(); build(); };
    }

    /* ---------- motor da cena ---------- */
    function makeEngine(box, cv) {
      const g = cv.getContext("2d"); let idleT = 0, wake = () => {}, W = 300, H = 300, dpr = 1, vpos = pos, target = pos, walking = false, parts = [], waits = [], last = performance.now(), lastDraw = 0, dirty = true, raf = 0, dead = false;
      const E = {};
      const resize = () => { const r = box.getBoundingClientRect(); W = Math.max(40, Math.round(r.width)); H = Math.max(40, Math.round(r.height)); dpr = Math.min(2, window.devicePixelRatio || 1); const cw = Math.round(W * dpr), ch = Math.round(H * dpr); if (cv.width !== cw || cv.height !== ch) { cv.width = cw; cv.height = ch; } dirty = true; wake(); };
      const ro = window.ResizeObserver ? new ResizeObserver(resize) : null; if (ro) ro.observe(box); else window.addEventListener("resize", resize);
      resize();
      const state = now => ({ F: N, seed: o.seed != null ? o.seed : U.hash(o.title || "x"), title: o.title || "", boss: o.boss, labelPrefix: o.labelPrefix || "", pos: vpos, f: vpos / N, t: now, walking, frame: Math.floor(now / 90), done: vpos >= N - 0.001 });
      function draw(now) {
        g.setTransform(dpr, 0, 0, dpr, 0, 0); g.imageSmoothingEnabled = false;
        try { IMPL[scene].draw(g, W, H, state(now)); } catch (e) { g.fillStyle = "#0b1120"; g.fillRect(0, 0, W, H); }
        parts.forEach(p => { g.globalAlpha = Math.max(0, p.l); g.fillStyle = p.c; g.fillRect(Math.round(p.x), Math.round(p.y), p.s, p.s); }); g.globalAlpha = 1;
      }
      function frame(now) {
        if (dead) return;
        if (!sh.el.isConnected) { E.stop(); return; }
        const dt = clamp((now - last) / 1000, 0, 0.05); last = now;
        const was = walking;
        if (target !== vpos) {
          const df = Math.abs(target - vpos), d = Math.max(2.4, df * 1.6) * dt;
          vpos = (df <= d || df < 0.002) ? target : vpos + Math.sign(target - vpos) * d; walking = vpos !== target;
          if (!walking) { dirty = true; const w = waits; waits = []; w.forEach(f => f()); }
        } else walking = false;
        if (was !== walking) dirty = true;
        parts = parts.filter(p => (p.l -= dt * 1.1) > 0); parts.forEach(p => { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 220 * dt; });
        const busy = walking || parts.length || dirty;
        if (busy || (!reduce() && now - lastDraw > 440)) { draw(now); lastDraw = now; dirty = false; }
        // ocioso: sem animação a 60 Hz (economiza bateria); acorda rápido quando algo muda
        if (busy) raf = requestAnimationFrame(frame);
        else { clearTimeout(idleT); idleT = setTimeout(() => { raf = requestAnimationFrame(frame); }, document.hidden ? 1500 : reduce() ? 900 : 450); }
      }
      wake = () => { if (dead) return; clearTimeout(idleT); cancelAnimationFrame(raf); last = performance.now(); raf = requestAnimationFrame(frame); };
      raf = requestAnimationFrame(frame);
      E.animTo = n => new Promise(res => { target = n; if (reduce() || target === vpos) { vpos = n; dirty = true; res(); } else waits.push(res); wake(); });
      E.burst = () => {
        if (reduce()) return;
        const sc = IMPL[scene], st = Object.assign(state(performance.now()), { f: Math.min(1, target / N) }), f = sc.focus ? sc.focus(st, W, H) : { x: W / 2, y: H / 2 }, cols = ["#F3C969", "#58DCCB", "#F3EFDF", "#E97878"];
        for (let i = 0; i < 18; i++) { const a = Math.random() * 6.283, v = 40 + Math.random() * 90; parts.push({ x: f.x, y: f.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, l: 1, s: 3 + (i % 2), c: cols[i % 4] }); }
        dirty = true; wake();
      };
      E.stop = () => { dead = true; clearTimeout(idleT); cancelAnimationFrame(raf); if (ro) ro.disconnect(); else window.removeEventListener("resize", resize); const w = waits; waits = []; w.forEach(f => f()); };
      return E;
    }

    function build() {
      sh.body.innerHTML = `<div class="vr-mini-root"><div class="vr-mini-scene" data-sc><canvas data-cv></canvas><div class="vr-mini-badge" data-bd></div></div><div class="vr-mini-play" data-pl></div></div>`;
      const box = sh.body.querySelector("[data-sc]"); PL = sh.body.querySelector("[data-pl]"); BD = sh.body.querySelector("[data-bd]");
      if (E) E.stop(); E = makeEngine(box, sh.body.querySelector("[data-cv]"));
      onVV(); renderItem();
    }
    const badge = () => { if (BD) BD.innerHTML = `${esc(kindName)} <b>${Math.min(pos + 1, N)}</b>/${N}`; };
    const shake = () => { const b = sh.body.querySelector("[data-sc]"); if (!b || reduce()) return; b.classList.remove("shake"); void b.offsetWidth; b.classList.add("shake"); setTimeout(() => b.classList.remove("shake"), 400); };
    const getPool = () => {
      if (pool) return pool; const seen = new Set(); pool = [];
      items.forEach(it => wordsOf(it.target).forEach(w => { const k = clean(w), n = nw(k); if (n.length >= 4 && !seen.has(n)) { seen.add(n); pool.push(k); } }));
      return pool;
    };

    function renderItem() {
      if (!PL) return;
      if (pos >= N) { finish(); return; }
      ++tok; badge(); PL.scrollTop = 0;
      const item = items[pos], idx = pos;
      MODE[mode]({
        item, idx, area: PL, cap: `${kindName} ${idx + 1} de ${N}`, cue: idx > 0 && !item.card ? items[idx - 1].target : "",
        hint: { get: () => hint, set: v => { hint = !!v; if (o.onHint) o.onHint(hint); } }, pool: getPool, shake, conclude
      });
    }

    function conclude(ok, html, opt) {
      opt = opt || {}; const mine = ++tok, from = pos, np = ok ? from + 1 : Math.max(0, from - 1), sc = byId(SCENES, scene);
      if (ok) hits++; else miss++;
      pos = np; let ex = null;
      try { ex = o.onStep ? o.onStep(np, ok, { from, item: items[from] }) : null; } catch (e) { console.error(e); }
      sfx(ok ? "ok" : "erro"); buzz(30); if (!ok) shake();
      PL.innerHTML = `${html || ""}<div class="vr-mini-fb ${ok ? "ok" : "bad"}"><b>${sc[ok ? "up" : "down"]}</b> ${opt.note ? esc(opt.note) : ""}${ex && ex.msg ? " " + esc(ex.msg) : ""}${!ok && from > 0 ? " Sem perda: o item de baixo é revisão." : ""}</div>
        <div class="vr-mini-btns"><button class="vr-btn" data-cont disabled>Continuar</button></div>`;
      PL.scrollTop = 0;
      const cont = PL.querySelector("[data-cont]"); let went = false;
      const go = () => { if (went || tok !== mine) return; went = true; renderItem(); };
      cont.onclick = go; badge();
      if (ok) E.burst();
      E.animTo(np).then(() => { if (tok !== mine) return; cont.disabled = false; if (ok && opt.auto) setTimeout(go, 650); else { try { cont.focus({ preventScroll: true }); } catch (e) {} } });
    }

    function finish() {
      ++tok; if (BD) BD.innerHTML = `${esc(kindName)} <b>${N}</b>/${N}`;
      if (o.recite) recitePhase(); else donePhase();
    }
    const confetti = () => { try { if (window.confetti && !reduce()) window.confetti({ particleCount: 80, spread: 70, origin: { y: 0.4 }, colors: ["#58DCCB", "#F3C969", "#F3EFDF"] }); } catch (e) {} };
    function resetRun(restartCb) { if (restartCb) restartCb(); pos = 0; hits = 0; miss = 0; doneCalled = false; E.animTo(0); renderItem(); }
    function donePhase() {
      sfx("nivel"); E.burst(); confetti();
      let res = null;
      if (!doneCalled) { doneCalled = true; try { res = o.onDone ? o.onDone({ items: N, hits, miss, mode, scene }) : null; } catch (e) { console.error(e); } }
      PL.innerHTML = `<div class="vr-mini-end vr-result ok"><div class="vr-res-ic">✦</div><h3>Concluído</h3><p>${hits} acerto(s) · ${miss} erro(s)${res && res.msg ? "<br>" + esc(res.msg) : ""}</p></div>
        <div class="vr-mini-btns"><button class="vr-btn ghost" data-again>Jogar de novo</button><button class="vr-btn" data-fin>Fechar</button></div>`;
      PL.querySelector("[data-again]").onclick = () => resetRun();
      PL.querySelector("[data-fin]").onclick = () => sh.close();
    }
    function recitePhase(saved) {
      const Rc = o.recite, note = o.doneNote ? o.doneNote() : "", ini = (LIB().initials || (s => s))(Rc.text);
      PL.innerHTML = `<div class="vr-mini-cap">Topo · recitação</div><div class="vr-mini-q" style="color:var(--paper)">Recite o texto inteiro</div>
        ${hint ? `<div class="vr-mini-hintline">${esc(ini).replace(/\n/g, "<br>")}</div>` : ""}
        <label class="vr-mini-chk"><input type="checkbox" data-hint ${hint ? "checked" : ""}> Dica: só as iniciais</label>
        <textarea class="vr-mini-in big" data-ty rows="${Rc.rows || 8}" placeholder="Escreva tudo de memória"></textarea>
        <div class="vr-mini-btns"><button class="vr-btn ghost sm" data-restart>Recomeçar</button><button class="vr-btn" data-chk>Conferir</button></div>${note ? `<p class="vr-mini-hint">${esc(note)}</p>` : ""}`;
      const ta = PL.querySelector("[data-ty]"); ta.value = saved || "";
      ta.addEventListener("focus", () => setTimeout(() => { try { ta.scrollIntoView({ block: "nearest" }); } catch (e) {} }, 300));
      PL.querySelector("[data-hint]").onchange = e => { hint = e.target.checked; if (o.onHint) o.onHint(hint); recitePhase(ta.value); };
      PL.querySelector("[data-restart]").onclick = () => resetRun(o.onRestart);
      PL.querySelector("[data-chk]").onclick = () => {
        const typed = ta.value; if (!typed.trim()) { VR.toast("Escreva o que lembrar."); return; }
        const res = (o.onRecite && o.onRecite(typed)) || {}, mine = ++tok;
        if (res.ok) {
          E.burst(); confetti();
          PL.innerHTML = `<div class="vr-mini-diff">${res.diff || ""}</div><div class="vr-mini-end vr-result ok"><div class="vr-res-ic">✦</div><h3>${esc(res.title || "Recitação completa")}</h3><p>${res.msg || ""}</p></div>
            <div class="vr-mini-btns"><button class="vr-btn ghost" data-again>Subir de novo</button><button class="vr-btn" data-fin>Fechar</button></div>`;
          PL.querySelector("[data-again]").onclick = () => resetRun(o.onRestart);
          PL.querySelector("[data-fin]").onclick = () => sh.close();
        } else {
          pos = res.pos != null ? res.pos : Math.max(0, N - 1); E.animTo(pos);
          PL.innerHTML = `<div class="vr-mini-diff">${res.diff || ""}</div><div class="vr-mini-fb bad">${res.msg || ""}</div><div class="vr-mini-btns"><button class="vr-btn" data-cont>Continuar</button></div>`;
          PL.querySelector("[data-cont]").onclick = () => { if (tok === mine) renderItem(); };
        }
        PL.scrollTop = 0;
      };
    }

    setup();
    return { close: () => sh.close(), sheet: sh };
  }

  /* =====================================================================
     Painel "Minijogos" (Reino da Mente)
     ===================================================================== */
  const CHUNK = 12;
  function dayReward(title) {
    const S = mst(), dk = U.dk(), n = (S.days && S.days[dk]) || 0;
    S.days = { [dk]: n };
    if (n >= 3) { VR.save(); return { msg: "Treino feito. O XP de minijogo de hoje já foi pago 3 vezes." }; }
    S.days[dk] = n + 1;
    const r = VR.reward({ area: "mente", kind: "minijogo", txt: "Minijogo: " + title, xp: 8, small: true }); VR.save();
    return { msg: r && r.xp ? `+${r.xp} XP (${n + 1}/3 hoje)` : `Registrado (${n + 1}/3 hoje)` };
  }
  function startPoem(p) {
    const L = p.lines.length, S = mst(); S.ptr = S.ptr || {};
    const from = L <= CHUNK ? 0 : (S.ptr[p.id] | 0) % L, n = Math.min(CHUNK, L);
    const lines = []; for (let i = 0; i < n; i++) lines.push(p.lines[(from + i) % L]);
    play({ title: p.title, kind: "texto", items: lines.map(t => ({ text: t })), seed: U.hash(p.id), boss: "orb_eyes", labelPrefix: "v", onDone: () => { S.ptr[p.id] = (from + n) % L; return dayReward(p.title); } });
  }
  function startCards(tag) {
    const all = (VR.S.cards || []).filter(c => c && c.q && c.a && (!tag || (c.tag || "") === tag));
    if (all.length < 2) { VR.toast("Poucas cartas nessa seleção."); return; }
    const ttl = tag ? "Grimório · " + tag : "Grimório";
    play({ title: ttl, kind: "carta", items: U.shuffle(all).slice(0, CHUNK).map(c => ({ q: c.q, a: c.a })), seed: U.hash(ttl), boss: "orb_eyes", onDone: () => dayReward(ttl) });
  }
  function openPanel() {
    const sh = VR.sheet({ title: "Minijogos", eyebrow: "Reino da Mente", cls: "full" }), S = mst();
    const poems = LIB().poems ? LIB().poems() : [], cards = (VR.S.cards || []).filter(c => c && c.q && c.a), tags = {};
    cards.forEach(c => { const t = c.tag || ""; tags[t] = (tags[t] || 0) + 1; });
    const used = (S.days && S.days[U.dk()]) || 0;
    sh.set(`<p class="vr-hint">Textos e cartas em tela cheia, com cenário e modos diferentes. Recompensa pequena, até 3 vezes por dia (hoje: ${used}/3).</p>
      <div class="vr-lib-pdfbox"><div><b>Decorar um trecho de PDF</b><small>Escolha o PDF, toque no começo e no fim do trecho e jogue.</small></div><label class="vr-btn sm">Escolher PDF<input type="file" accept="application/pdf,.pdf" data-pdf hidden></label></div>
      <h3 class="vr-h3">Textos para decorar</h3><div class="vr-mini-src">${poems.map((p, i) => `<button class="vr-li" data-p="${i}"><span>${esc(p.title)}</span><small>${p.lines.length} versos${p.author ? " · " + esc(p.author) : ""}</small></button>`).join("") || `<p class="vr-empty">Adicione um texto em Biblioteca, Decorar.</p>`}</div>
      <h3 class="vr-h3">Cartas do Grimório</h3><div class="vr-mini-src">${cards.length >= 2 ? `<button class="vr-li" data-t=""><span>Todas as cartas</span><small>${cards.length} cartas</small></button>` + Object.keys(tags).filter(t => t && tags[t] >= 2).sort((a, b) => a.localeCompare(b, "pt")).map(t => `<button class="vr-li" data-t="${esc(t)}"><span>${esc(t)}</span><small>${tags[t]} cartas</small></button>`).join("") : `<p class="vr-empty">Crie cartas no Grimório para jogar com elas.</p>`}</div>`);
    sh.body.querySelectorAll("[data-p]").forEach(b => b.onclick = () => startPoem(poems[+b.dataset.p]));
    sh.body.querySelectorAll("[data-t]").forEach(b => b.onclick = () => startCards(b.dataset.t));
    const pf = sh.body.querySelector("[data-pdf]"); if (pf) pf.onchange = async e => {
      const f = e.target.files && e.target.files[0]; e.target.value = ""; if (!f || !VR.pdfPick || !LIB().addPoem) return;
      const pick = await VR.pdfPick(f); if (!pick) return;
      const p = LIB().addPoem({ title: pick.title, text: pick.text }); if (!p) { VR.toast("Não deu para criar o texto."); return; }
      sh.close(true); startPoem(p);
    };
  }

  VR.Mini = { play, MODES, SCENES, open: openPanel, startPoem, startCards };
  VR.registerPanel("minijogos", { title: "Minijogos", desc: "Decore textos e cartas em tela cheia", icon: "crystal", group: "mente", open: () => openPanel() });
})(window.VR);
