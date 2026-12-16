/* VENCERPG v2.4 — cosméticos só de código: aura sob o herói, trilha de passos, cor da lanterna,
   cor do nome e tema da interface. As peças entram no catálogo da cidade (vr-town: VR.COSM),
   são compradas no Mercador e equipadas no Guarda-roupa (st().equip.aura/trilha/luz/nome/tema).
   Ganchos: VR.HERO_FX (sob/sobre o herói no mapa) e VR.on("step"). Não mexe no vr-world. */
(function (VR) {
  "use strict";
  const eqp = () => { try { return (VR.S && VR.S.town && VR.S.town.equip) || {}; } catch (e) { return {}; } };
  const reduce = () => { try { return !!(VR.S && VR.S.settings && VR.S.settings.reduce); } catch (e) { return false; } };
  const rnd = (a, b) => a + Math.random() * (b - a);
  const TAU = Math.PI * 2;

  /* ---------- definições (kind = slot = chave de equip) ---------- */
  const AURA = { cian: "88,220,203", ouro: "243,201,105", coral: "233,120,120", violeta: "180,140,255", arco: "rainbow" };
  const RAINBOW = "linear-gradient(135deg, #ff6b6b, #ffd166, #7bed9f, #5ad8ff, #c490ff)";
  const LUZ = { luar: "106,168,255", esmeralda: "61,220,151", rosa: "255,143,208", rubi: "255,90,90" };
  const DEFS = [
    { kind: "aura", ref: "cian", name: "Aura ciano", rar: "comum", price: 80, color: "#58DCCB" },
    { kind: "aura", ref: "ouro", name: "Aura de ouro", rar: "raro", price: 140, color: "#F3C969" },
    { kind: "aura", ref: "coral", name: "Aura de coral", rar: "raro", price: 140, color: "#E97878" },
    { kind: "aura", ref: "violeta", name: "Aura violeta", rar: "epico", price: 220, color: "#B48CFF" },
    { kind: "aura", ref: "arco", name: "Aura arco-íris", rar: "lendario", price: 450, color: RAINBOW },
    { kind: "trilha", ref: "brasas", name: "Trilha de brasas", rar: "comum", price: 90, color: "#ff8a3d" },
    { kind: "trilha", ref: "petalas", name: "Trilha de pétalas", rar: "comum", price: 90, color: "#f7a8c8" },
    { kind: "trilha", ref: "neve", name: "Trilha de neve", rar: "raro", price: 120, color: "#dff1ff" },
    { kind: "trilha", ref: "estrelas", name: "Trilha de estrelas", rar: "raro", price: 160, color: "#F5E27A" },
    { kind: "trilha", ref: "runas", name: "Trilha de runas", rar: "epico", price: 260, color: "#58DCCB" },
    { kind: "luz", ref: "luar", name: "Lanterna da lua azul", rar: "comum", price: 90, color: "#6aa8ff" },
    { kind: "luz", ref: "esmeralda", name: "Lanterna esmeralda", rar: "comum", price: 90, color: "#3ddc97" },
    { kind: "luz", ref: "rosa", name: "Lanterna rosa", rar: "comum", price: 90, color: "#ff8fd0" },
    { kind: "luz", ref: "rubi", name: "Lanterna rubra", rar: "raro", price: 120, color: "#ff5a5a" },
    { kind: "nome", ref: "ouro", name: "Nome dourado", rar: "comum", price: 70, color: "#F5C33B" },
    { kind: "nome", ref: "coral", name: "Nome coral", rar: "comum", price: 70, color: "#FF8A7A" },
    { kind: "nome", ref: "violeta", name: "Nome violeta", rar: "comum", price: 70, color: "#C4A0FF" },
    { kind: "nome", ref: "esmeralda", name: "Nome esmeralda", rar: "comum", price: 70, color: "#5EE6A0" },
    { kind: "nome", ref: "arco", name: "Nome arco-íris", rar: "lendario", price: 300, color: RAINBOW },
    { kind: "tema", ref: "ouro", name: "Tema ouro", rar: "raro", price: 120, color: "#F3C969" },
    { kind: "tema", ref: "coral", name: "Tema coral", rar: "raro", price: 120, color: "#F08A82" },
    { kind: "tema", ref: "violeta", name: "Tema violeta", rar: "raro", price: 120, color: "#B48CFF" },
    { kind: "tema", ref: "verde", name: "Tema verde", rar: "raro", price: 120, color: "#8FDC7A" }
  ];
  VR.COSM = VR.COSM || [];
  DEFS.forEach(d => { if (!VR.COSM.some(x => x.kind === d.kind && x.ref === d.ref)) VR.COSM.push(d); });

  /* ---------- nome e tema: classes no <body> ---------- */
  function applyBody() {
    const e = eqp(), b = document.body; if (!b) return;
    [...b.classList].forEach(c => { if (/^(theme|nome)-/.test(c)) b.classList.remove(c); });
    if (e.tema) b.classList.add("theme-" + e.tema);
    if (e.nome) b.classList.add("nome-" + e.nome);
  }
  VR.on("town:equip", applyBody); VR.on("enter", applyBody);
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", applyBody); else applyBody();

  /* ---------- efeitos no mapa ---------- */
  const hsl = (h, a, l = 62) => `hsla(${Math.round(h % 360)},95%,${l}%,${a})`;
  const col = (rgb, a, t, k = 0) => rgb === "rainbow" ? hsl(t * 70 + k * 55, a) : `rgba(${rgb},${a})`;

  function drawAura(ctx, cx, dy, T, t, key) {
    const rgb = AURA[key]; if (!rgb) return;
    const fy = dy + T * 0.9, p = 0.5 + 0.5 * Math.sin(t * 2.4), R = T * (0.8 + 0.12 * p);
    ctx.save(); ctx.globalCompositeOperation = "lighter";
    ctx.translate(cx, fy); ctx.scale(1, 0.42);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, R);
    g.addColorStop(0, col(rgb, 0.5 + 0.15 * p, t)); g.addColorStop(0.65, col(rgb, 0.18, t, 2)); g.addColorStop(1, col(rgb, 0, t, 3));
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, R, 0, TAU); ctx.fill();
    ctx.lineWidth = Math.max(1.5, T * 0.05); ctx.strokeStyle = col(rgb, 0.6 + 0.3 * p, t, 1);
    ctx.beginPath(); ctx.arc(0, 0, T * (0.44 + 0.06 * p), 0, TAU); ctx.stroke();
    ctx.restore();
    if (reduce()) return;
    ctx.save(); ctx.globalCompositeOperation = "lighter";
    for (let i = 0; i < 6; i++) {
      const ph = (t * 0.55 + i / 6) % 1, a = Math.sin(ph * Math.PI), x = cx + Math.cos(i * 2.1 + t) * T * 0.4, y = fy - ph * T * 0.95;
      ctx.fillStyle = col(rgb, 0.8 * a, t, i); ctx.fillRect(Math.round(x), Math.round(y), Math.max(2, T * 0.06), Math.max(2, T * 0.06));
    }
    ctx.restore();
  }

  function drawLight(ctx, cx, dy, T, t, W, key) {
    const rgb = LUZ[key]; if (!rgb || !W || !W.radius) return;
    const R = W.radius() * T, y = dy + T * 0.5, fl = 0.5 + 0.06 * Math.sin(t * 7);
    ctx.save(); ctx.globalCompositeOperation = "lighter";
    const g = ctx.createRadialGradient(cx, y, 0, cx, y, R);
    g.addColorStop(0, `rgba(${rgb},${0.62 * fl + 0.1})`); g.addColorStop(0.55, `rgba(${rgb},${0.22 * fl})`); g.addColorStop(1, `rgba(${rgb},0)`);
    ctx.fillStyle = g; ctx.fillRect(cx - R, y - R, R * 2, R * 2);
    ctx.restore();
  }

  /* ---------- trilha de passos: partículas próprias (tile → tela via W.px/W.py) ---------- */
  const P = [];
  let lastT = 0;
  const SPAWN = {
    brasas: (x, y) => ({ x: x + rnd(-0.22, 0.22), y: y + rnd(0.2, 0.4), vx: rnd(-0.25, 0.25), vy: rnd(-0.9, -0.4), life: rnd(0.8, 1.3), k: "brasa" }),
    petalas: (x, y) => ({ x: x + rnd(-0.3, 0.3), y: y + rnd(-0.1, 0.2), vx: rnd(-0.2, 0.2), vy: rnd(0.15, 0.35), life: rnd(1.3, 1.9), k: "petala", r: rnd(0, TAU) }),
    neve: (x, y) => ({ x: x + rnd(-0.35, 0.35), y: y + rnd(-0.5, -0.1), vx: rnd(-0.1, 0.1), vy: rnd(0.3, 0.55), life: rnd(1.1, 1.7), k: "neve" }),
    estrelas: (x, y) => ({ x: x + rnd(-0.3, 0.3), y: y + rnd(-0.2, 0.35), vx: rnd(-0.15, 0.15), vy: rnd(-0.35, -0.05), life: rnd(1, 1.5), k: "estrela", r: rnd(0, 3) }),
    runas: (x, y) => ({ x, y: y + 0.38, vx: 0, vy: 0, life: 2.6, k: "runa", r: Math.floor(rnd(0, 4)) })
  };
  const SPN = { brasas: 3, petalas: 2, neve: 3, estrelas: 2, runas: 1 };
  VR.on("step", e => {
    const key = eqp().trilha, f = SPAWN[key]; if (!f || !e) return;
    let n = SPN[key]; if (reduce()) n = 1;
    for (let i = 0; i < n; i++) P.push(f(e.x, e.y));
    if (P.length > 140) P.splice(0, P.length - 140);
  });
  const RUNE = [[[-1, -1, -1, 1], [-1, 0, 1, -1], [-1, 0, 1, 1]], [[0, -1, 0, 1], [-1, -0.5, 0, -1], [0, -1, 1, -0.5]], [[-1, -1, 1, -1], [-1, -1, 0, 1], [1, -1, 0, 1]], [[-1, 1, 0, -1], [0, -1, 1, 1], [-0.6, 0.2, 0.6, 0.2]]];
  function drawTrail(ctx, cx, dy, T, t, W) {
    const dt = Math.min(0.05, Math.max(0, t - lastT)); lastT = t;
    if (!P.length) return;
    for (const p of P) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.k === "petala" || p.k === "neve") p.vx += Math.sin(t * 3 + p.x * 5) * 0.4 * dt; if (p.r != null && p.k !== "runa") p.r += dt * 3; }
    for (let i = P.length - 1; i >= 0; i--) if (P[i].life <= 0) P.splice(i, 1);
    const hy = dy + T * 0.5;
    ctx.save();
    for (const p of P) {
      const x = (p.x - W.px) * T + cx, y = (p.y - W.py) * T + hy, a = Math.min(1, p.life * (p.k === "runa" ? 0.9 : 1.6)), s = Math.max(2, T * 0.07);
      if (p.k === "brasa") { ctx.globalCompositeOperation = "lighter"; ctx.fillStyle = `rgba(255,${Math.round(110 + 90 * p.life / 1.3)},40,${a})`; ctx.fillRect(Math.round(x), Math.round(y), s, s); ctx.fillStyle = `rgba(255,140,50,${a * 0.18})`; ctx.fillRect(Math.round(x - s), Math.round(y - s), s * 3, s * 3); }
      else if (p.k === "petala") { ctx.globalCompositeOperation = "source-over"; ctx.save(); ctx.translate(x, y); ctx.rotate(p.r); ctx.globalAlpha = a; ctx.fillStyle = "#f7a8c8"; ctx.fillRect(-s * 0.9, -s * 0.5, s * 1.8, s); ctx.fillStyle = "#ffd0e2"; ctx.fillRect(-s * 0.9, -s * 0.5, s * 0.8, s); ctx.restore(); }
      else if (p.k === "neve") { ctx.globalCompositeOperation = "source-over"; ctx.globalAlpha = a; ctx.fillStyle = "#f2f9ff"; ctx.fillRect(Math.round(x), Math.round(y), s, s); }
      else if (p.k === "estrela") { ctx.globalCompositeOperation = "lighter"; const tw = 0.6 + 0.4 * Math.sin(t * 12 + p.r * 5); ctx.globalAlpha = a * tw; ctx.fillStyle = "#F5E27A"; const q = s * 1.8, th = Math.max(2, Math.round(T * 0.035)); ctx.fillRect(Math.round(x - q), Math.round(y), q * 2, th); ctx.fillRect(Math.round(x), Math.round(y - q), th, q * 2); }
      else if (p.k === "runa") {
        ctx.globalCompositeOperation = "lighter"; ctx.save(); ctx.translate(x, y); ctx.scale(1, 0.55); ctx.globalAlpha = a * 0.85; ctx.strokeStyle = "#58DCCB"; ctx.lineWidth = Math.max(2, T * 0.05); ctx.lineCap = "round";
        const r = T * 0.2; ctx.beginPath(); RUNE[p.r % 4].forEach(([x0, y0, x1, y1]) => { ctx.moveTo(x0 * r, y0 * r); ctx.lineTo(x1 * r, y1 * r); }); ctx.stroke(); ctx.restore();
      }
    }
    ctx.restore();
  }

  VR.HERO_FX = VR.HERO_FX || [];
  if (!VR.HERO_FX.some(f => f.__cosm)) {
    VR.HERO_FX.push({
      __cosm: true,
      under(ctx, cx, dy, T, t, W) {
        const e = eqp();
        if (e.luz) drawLight(ctx, cx, dy, T, t, W, e.luz);
        if (e.aura) drawAura(ctx, cx, dy, T, t, e.aura);
        drawTrail(ctx, cx, dy, T, t, W);
      }
    });
  }

  VR.Cosmetics = { DEFS, apply: applyBody, equipped: eqp, AURA, LUZ, particles: () => P.length };
})(window.VR);
