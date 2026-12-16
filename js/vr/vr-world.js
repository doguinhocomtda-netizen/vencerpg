/* ==========================================================================
   VENCERPG — o mundo: canvas com névoa, lanterna e caminho aceso; herói LPC
   andando por teclado, D-pad ou toque; runas, baús, fontes, santuários,
   vilões, suas versões e o fantasma da semana passada.
   ========================================================================== */
(function (VR) {
  "use strict";
  const U = VR.U, bit = VR.bit;
  const TL = window.VR_TILES;
  VR.HERO_FX = VR.HERO_FX || []; // [{ under(ctx,cx,dy,T,t,W), over(...) }] aura, trilha, efeitos de poder
  const DIRS = [[0, 1], [-1, 0], [1, 0], [0, -1]]; // baixo, esquerda, direita, cima

  /* ---------------- imagens ---------------- */
  const IMG = {};
  function img(src) {
    if (IMG[src]) return IMG[src];
    const i = new Image(); i.decoding = "async"; i.src = U.url(src); IMG[src] = i; return i;
  }
  const atlas = img("assets/vr/tiles.webp");
  /* variante que não existe no atlas (ex.: catacumbas só tem 2 pisos) cai para uma que existe */
  const TCACHE = {};
  const tileIdx = name => {
    if (name in TCACHE) return TCACHE[name];
    let i = TL.tiles[name];
    if (i == null) { const m = /^(.*?)(\d+)$/.exec(name); if (m) { const vs = []; for (let k = 0; k < 8; k++) if (TL.tiles[m[1] + k] != null) vs.push(TL.tiles[m[1] + k]); if (vs.length) i = vs[+m[2] % vs.length]; } }
    return (TCACHE[name] = i);
  };
  function drawTile(ctx, name, dx, dy, ds) {
    const i = tileIdx(name); if (i == null || !atlas.complete) return;
    ctx.drawImage(atlas, (i % TL.cols) * 32, ((i / TL.cols) | 0) * 32, 32, 32, dx, dy, ds, ds);
  }
  VR.drawTile = drawTile;

  /* ---------------- sprites LPC compostos (herói, versões, fantasma) ---------------- */
  const SPR = {};
  const DEF_HERO = () => ({ skin: 1, hair: "curto", hairColor: (window.Art && Art.HAIRC[0]) || "#2b1d0e", eyes: "determinado", beard: "nenhuma", colors: { body: "#3B82F6" }, eq: { body: "camisa" } });
  function cfgFor(look) {
    const h = (VR.heroLook && VR.heroLook()) || VR.Dojo.hero() || DEF_HERO();
    if (look === "hero" || look === "mirror" || look === "ghost") return h;
    if (look === "oficial") return { ...h, eq: { ...(h.eq || {}), body: "farda", head: "quepe_pm", cape: "capa_azul", hand: "", offhand: "" } };
    return (window.Art && Art.RIVALS[look]) || h;
  }
  function sprite(look) {
    if (SPR[look]) return SPR[look];
    const s = { ready: false, c: document.createElement("canvas") };
    s.c.width = 1152; s.c.height = 256;
    SPR[look] = s;
    if (!window.Art) return s;
    const names = Art.layers(cfgFor(look));
    const imgs = names.map(n => { const i = new Image(); i.src = U.url("assets/px/hero/" + n + ".webp"); return i; });
    Promise.all(imgs.map(i => new Promise(r => { if (i.complete) r(); else { i.onload = r; i.onerror = r; } }))).then(() => {
      const g = s.c.getContext("2d");
      imgs.forEach(i => { if (i.naturalWidth) g.drawImage(i, 0, 0, 1152, 256, 0, 0, 1152, 256); });
      if (look === "mirror" || look === "ghost") {
        g.globalCompositeOperation = "source-atop";
        g.fillStyle = look === "mirror" ? "rgba(40,16,70,0.72)" : "rgba(88,220,203,0.55)";
        g.fillRect(0, 0, 1152, 256);
        g.globalCompositeOperation = "source-over";
      }
      s.ready = true;
    });
    return s;
  }
  VR.sprite = sprite;
  VR.resetSprites = () => { for (const k in SPR) delete SPR[k]; VR._lookV = (VR._lookV || 0) + 1; };
  /* desenha o quadro (dir: 0 baixo, 1 esq, 2 dir, 3 cima) com os pés no ponto (fx, fy) */
  function drawLPC(ctx, look, dir, frame, fx, fy, T, alpha = 1) {
    const s = sprite(look); if (!s.ready) return;
    const k = T / 30, row = dir === 0 || dir === 3 ? 0 : 1, flip = dir === 1;
    const sx = (frame % 9) * 128, sy = row * 128, dw = 128 * k;
    ctx.save(); ctx.globalAlpha = alpha;
    if (flip) { ctx.translate(fx, 0); ctx.scale(-1, 1); ctx.drawImage(s.c, sx, sy, 128, 128, -dw / 2, fy - 94 * k, dw, dw); }
    else ctx.drawImage(s.c, sx, sy, 128, 128, fx - dw / 2, fy - 94 * k, dw, dw);
    ctx.restore();
  }
  VR.drawLPC = drawLPC;
  /* retrato para os diálogos */
  VR.portrait = function (look, size = 96) {
    const c = document.createElement("canvas"); c.width = c.height = size; c.className = "vr-portrait";
    const g = c.getContext("2d"); g.imageSmoothingEnabled = false;
    const paint = () => { g.clearRect(0, 0, size, size); drawLPC(g, look, 0, 0, size / 2, size * 0.98, size * 0.62); };
    const s = sprite(look); if (s.ready) paint(); else { let n = 0; const t = setInterval(() => { if (sprite(look).ready || ++n > 40) { clearInterval(t); paint(); } }, 100); }
    return c;
  };
  VR.monImg = key => img("assets/px/bosses/" + key + ".webp");
  VR.petImg = key => img("assets/px/pets/" + key + ".webp");
  VR.iconImg = key => img("assets/px/icons/" + key + ".webp");

  /* brilhos pré-renderizados */
  function glow(color, size) {
    const c = document.createElement("canvas"); c.width = c.height = size; const g = c.getContext("2d");
    const gr = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    gr.addColorStop(0, color); gr.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = gr; g.fillRect(0, 0, size, size); return c;
  }
  const GLOW_C = glow("rgba(88,220,203,0.9)", 64), GLOW_G = glow("rgba(243,201,105,0.9)", 64), GLOW_R = glow("rgba(233,120,120,0.95)", 64), GLOW_W = glow("rgba(255,190,110,0.55)", 256);
  const RUNES = ["ᚱ", "ᛗ", "ᚨ", "ᛟ", "ᛉ", "ᚹ", "ᛞ", "ᛇ"];

  /* ---------------- estado do mundo ---------------- */
  const W = VR.World = {
    m: null, st: null, idx: 0,
    hx: 0, hy: 0, px: 0, py: 0, dir: 0, moving: false, from: null, prog: 0, frame: 0,
    path: [], trail: [], vis: null, keys: new Set(), ents: new Map(), parts: [], t0: performance.now(), shake: 0,
    paused: false
  };

  W.init = function (canvas) {
    W.cv = canvas; W.ctx = canvas.getContext("2d");
    const resize = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      W.dpr = dpr; W.w = canvas.clientWidth; W.h = canvas.clientHeight;
      canvas.width = Math.round(W.w * dpr); canvas.height = Math.round(W.h * dpr);
      W.T = Math.round(U.clamp(Math.min(W.w, W.h) / 11, 30, 52));
    };
    resize(); window.addEventListener("resize", resize);
    bindInput();
    requestAnimationFrame(loop);
    setInterval(() => { VR.Villains.tick(); rebuildEnts(); regen(); ghostRecord(true); }, 60000);
  };

  function regen() { // 1 de vida a cada 6 min e lanterna recarrega devagar fora de combate
    const S = VR.S, now = Date.now(), last = S.lastRegen || now;
    const n = Math.floor((now - last) / 360000);
    const rm = VR.regenMul ? VR.regenMul() : 1;
    if (n > 0) { S.hero.hp = Math.min(VR.maxHp(), S.hero.hp + Math.round(n * rm)); S.hero.oil = Math.min(100, S.hero.oil + n * 2); S.lastRegen = last + n * 360000; VR.save(); VR.emit("hud"); }
    if (!S.lastRegen) S.lastRegen = now;
  }
  W.regen = regen;

  W.enter = function (idx, pos, quiet) {
    const S = VR.S;
    if (W.st) { W.st.pos = [W.hx, W.hy]; }
    W.idx = idx; W.m = VR.map(idx); W.st = VR.mapState(idx);
    const p = pos || W.st.pos || W.m.entry;
    W.hx = W.px = p[0]; W.hy = W.py = p[1]; W.moving = false; W.path = []; W.trail = [];
    S.cur.map = idx; S.cur.x = W.hx; S.cur.y = W.hy;
    W.st.visits++;
    VR.Villains.all().forEach(v => { if (v.x < 0) VR.Villains.place(v); });
    rebuildEnts(); reveal(); findNear(); VR.save();
    if (!quiet) VR.emit("enter", idx);
    VR.emit("hud");
  };

  /* entidades vivas do reino atual */
  function rebuildEnts() {
    if (!W.m) return;
    const E = new Map(), key = (x, y) => y * W.m.W + x;
    W.m.ents.forEach(e => E.set(key(e.x, e.y), e));
    VR.Villains.onMap(W.idx).forEach(v => E.set(key(v.x, v.y), { t: "villain", id: v.id, x: v.x, y: v.y, v }));
    if (W.idx === 0) { // amigos da guilda ficam perto da entrada
      VR.S.friends.forEach((f, k) => {
        if (f.x == null || f.map !== 0) { const p = W.m.spot ? nearFree(W.m.entry, 3 + k * 2) : null; if (p) { f.x = p[0]; f.y = p[1]; f.map = 0; } }
        if (f.x != null) E.set(key(f.x, f.y), { t: "friend", id: f.id, x: f.x, y: f.y, f });
      });
    }
    // entidades de módulos (deveres, estações…)
    W.ents = E;
    (VR.ENT_HOOKS || []).forEach(fn => { try { (fn(W.idx, W) || []).forEach(e => { if (e && e.x >= 0 && !E.has(key(e.x, e.y))) E.set(key(e.x, e.y), e); }); } catch (err) { console.error(err); } });
    if (W.st) findNear();
    // marcas (pontos de retorno) não bloqueiam; ficam à parte
  }
  W.rebuild = rebuildEnts;
  W.nearFree = (p, r) => nearFree(p, r);
  function nearFree(p, r) {
    for (let d = r; d < r + 12; d++) for (let a = 0; a < 16; a++) {
      const x = Math.round(p[0] + Math.cos(a / 16 * 6.283) * d), y = Math.round(p[1] + Math.sin(a / 16 * 6.283) * d);
      if (x > 0 && y > 0 && x < W.m.W - 1 && y < W.m.H - 1 && W.m.t[y * W.m.W + x] === 1 && !W.ents.has(y * W.m.W + x)) return [x, y];
    }
    return null;
  }
  VR.on("villains", () => rebuildEnts());

  /* ---------------- luz e névoa ---------------- */
  W.radius = function () {
    const S = VR.S, R = W.m ? W.m.reino.light : 1;
    const oilF = 0.55 + 0.45 * (S.hero.oil / 100);
    return (VR.lightBase() * oilF + (VR.buffOn("luz") ? 1.5 : 0)) * R;
  };
  function los(x0, y0, x1, y1) {
    const m = W.m; let dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1, err = dx + dy, x = x0, y = y0;
    while (true) {
      if (x === x1 && y === y1) return true;
      if (!(x === x0 && y === y0)) { const v = m.t[y * m.W + x]; if (v === 0) return false; }
      const e2 = 2 * err; if (e2 >= dy) { err += dy; x += sx; } if (e2 <= dx) { err += dx; y += sy; }
    }
  }
  function reveal() {
    const m = W.m, r = W.radius(), R = Math.ceil(r) + 1, vis = new Map();
    for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
      const x = W.hx + dx, y = W.hy + dy; if (x < 0 || y < 0 || x >= m.W || y >= m.H) continue;
      const d = Math.hypot(dx, dy); if (d > r + 0.5) continue;
      if (!los(W.hx, W.hy, x, y)) continue;
      const i = y * m.W + x; vis.set(i, d / (r + 0.5)); bit.set(W.st._seen, i);
    }
    W.vis = vis;
  }
  W.reveal = reveal;

  /* ---------------- movimento ---------------- */
  function canStep(x, y) {
    const m = W.m; if (x < 0 || y < 0 || x >= m.W || y >= m.H) return false;
    return VR.walkable(m.t[y * m.W + x]); // v2.4: ninguém bloqueia o caminho; interagir é escolha
  }
  function tryMove(d) {
    const [dx, dy] = DIRS[d]; W.dir = d;
    const nx = W.hx + dx, ny = W.hy + dy, i = ny * W.m.W + nx;
    if (!canStep(nx, ny)) { W.path = []; return false; }
    W.from = [W.hx, W.hy]; W.hx = nx; W.hy = ny; W.moving = true; W.prog = 0;
    return true;
  }
  function arrived() {
    const S = VR.S, m = W.m, i = W.hy * m.W + W.hx;
    S.cur.x = W.hx; S.cur.y = W.hy; S.stats.steps++; VR.today().steps++;
    if (!bit.get(W.st._lit, i)) { W.trail.push(i); if (W.trail.length > 400) W.trail.shift(); }
    if (S.stats.steps % 10 === 0 && !(VR.oilFree && VR.oilFree())) { S.hero.oil = Math.max(0, S.hero.oil - 1); VR.emit("hud"); }
    reveal(); ghostRecord();
    const e = W.ents.get(i);
    if (e && (e.t === "portal" || e.t === "back") && !W.path.length) { interact(e); }
    findNear();
    if (W.want && !W.path.length) { const w = W.want; W.want = null; const en = W.ents.get(w); if (en && en.t !== "portal" && en.t !== "back") interact(en); }
    VR.emit("step", { x: W.hx, y: W.hy });
    const mk = S.marks.find(k => k.map === W.idx && k.x === W.hx && k.y === W.hy && !k.done);
    if (mk && !W.path.length) VR.emit("mark", mk);
    VR.save();
  }

  /* entidade "ao alcance": a do próprio tile, a da frente ou a vizinha (botão de ação contextual) */
  function entAt(x, y) { return W.m && x >= 0 && y >= 0 && x < W.m.W && y < W.m.H ? W.ents.get(y * W.m.W + x) : null; }
  function findNear() {
    let e = entAt(W.hx, W.hy);
    if (!e) { const [dx, dy] = DIRS[W.dir]; e = entAt(W.hx + dx, W.hy + dy); }
    if (!e) DIRS.some(([dx, dy]) => (e = entAt(W.hx + dx, W.hy + dy)));
    if (e && (e.t === "back")) e = null;
    const prev = W.near; W.near = e || null;
    if ((prev && prev.id) !== (W.near && W.near.id) || prev !== W.near) VR.emit("near", W.near);
    return W.near;
  }
  W.findNear = findNear;
  W.actNear = function () { const e = findNear(); if (e) interact(e); return !!e; };

  /* toque/clique: caminho por BFS só pelo que você já viu */
  function pathTo(tx, ty) {
    const m = W.m, N = m.W * m.H, start = W.hy * m.W + W.hx, goal = ty * m.W + tx;
    const target = W.ents.get(goal);
    const prev = new Int32Array(N).fill(-1); const q = [start]; prev[start] = start;
    let found = -1, lim = 0;
    while (q.length && lim++ < 40000) {
      const c = q.shift(); const x = c % m.W, y = (c / m.W) | 0;
      if (c === goal) { found = c; break; }
      for (const [dx, dy] of DIRS) {
        const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= m.W || ny >= m.H) continue;
        const n = ny * m.W + nx; if (prev[n] >= 0) continue;
        if (!bit.get(W.st._seen, n)) continue;
        if (!VR.walkable(m.t[n])) continue;
        prev[n] = c; q.push(n);
      }
    }
    if (found < 0) return [];
    const out = []; let c = found; while (c !== start) { out.unshift(c); c = prev[c]; }
    return out;
  }
  W.goTo = function (tx, ty) { W.path = pathTo(tx, ty); };
  /* revela o reino inteiro (poderes, itens) */
  W.revealAll = function () { const m = W.m; for (let i = 0; i < m.W * m.H; i++) if (m.t[i] !== 0 || [1, -1, m.W, -m.W].some(o => m.t[i + o] && m.t[i + o] !== 0)) bit.set(W.st._seen, i); VR.save(); };
  W.entAt = entAt;
  W.teleport = function (x, y, idx) {
    if (idx != null && idx !== W.idx) { W.enter(idx, [x, y]); return; }
    W.hx = W.px = x; W.hy = W.py = y; W.moving = false; W.path = []; W.trail = []; reveal(); VR.S.cur.x = x; VR.S.cur.y = y; VR.save();
    burst(x, y, "c", 24); VR.sfx("brilho"); findNear();
  };

  /* ---------------- interações ---------------- */
  function interact(e) {
    if (VR.sheets()) return;
    W.keys.clear();
    VR.sfx("click");
    VR.emit("interact", e);
  }
  W.interact = interact;

  /* acende o rastro desde o último ponto aceso: "cada tentativa abre um caminho" */
  W.lightTrail = function (cx, cy) {
    const m = W.m, all = W.trail.slice();
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const x = cx + dx, y = cy + dy; if (VR.walkable(m.t[y * m.W + x])) all.push(y * m.W + x); }
    let n = 0;
    all.forEach((i, k) => { if (!bit.get(W.st._lit, i)) { bit.set(W.st._lit, i); n++; if (k % 2 === 0) setTimeout(() => burst(i % m.W, (i / m.W) | 0, "c", 3), Math.min(1400, k * 12)); } });
    W.trail = []; VR.save();
    return n;
  };
  W.litCount = function (idx = W.idx) {
    const st = VR.mapState(idx); let n = 0; for (let i = 0; i < st._lit.length; i++) { let b = st._lit[i]; while (b) { n += b & 1; b >>= 1; } } return n;
  };

  /* ---------------- partículas ---------------- */
  function burst(x, y, kind, n = 12) {
    for (let k = 0; k < n; k++) W.parts.push({ x: x + 0.5, y: y + 0.5, vx: (Math.random() - 0.5) * 3, vy: -Math.random() * 3 - 0.5, life: 1, kind });
  }
  W.burst = burst;
  W.float = function (x, y, text, color) { W.parts.push({ x: x + 0.5, y: y, vx: 0, vy: -1.2, life: 1.4, text, color }); };

  /* ---------------- fantasma da semana passada ---------------- */
  function weekKey() { const w = VR.week(); return String(w.ws); }
  function ghostRecord(tickOnly) {
    const g = VR.S.ghost, wk = weekKey();
    if (g.cur.wk !== wk) { if (g.cur.wk) g.prev = g.cur; g.cur = { wk, path: [] }; }
    if (tickOnly) return;
    const t = Math.round((Date.now() - VR.week().ws) / 1000);
    const p = g.cur.path, last = p[p.length - 1];
    if (!last || last[0] !== W.idx || Math.abs(last[1] - W.hx) + Math.abs(last[2] - W.hy) >= 3 || t - last[3] > 30) { p.push([W.idx, W.hx, W.hy, t]); if (p.length > 6000) p.splice(0, 1000); }
  }
  function ghostPos() {
    const g = VR.S.ghost.prev; if (!g || !g.path || !g.path.length) return null;
    const t = (Date.now() - VR.week().ws) / 1000;
    let best = null; for (const p of g.path) { if (p[3] > t) break; if (p[0] === W.idx) best = p; }
    if (!best || t - best[3] > 3600 * 6) return null;
    return best;
  }

  /* ---------------- entrada ---------------- */
  function bindInput() {
    const map = { ArrowDown: 0, s: 0, S: 0, ArrowLeft: 1, a: 1, A: 1, ArrowRight: 2, d: 2, D: 2, ArrowUp: 3, w: 3, W: 3 };
    window.addEventListener("keydown", e => {
      if (e.target.closest && e.target.closest("input, textarea, select, [contenteditable]")) return;
      if (VR.sheets()) return;
      if (e.key in map) { W.keys.add(map[e.key]); W.path = []; W.want = null; e.preventDefault(); }
      if (e.key === "m" || e.key === "M") VR.emit("open", "mapa");
      if (e.key === "e" || e.key === "E" || e.key === " " || e.key === "Enter") { W.actNear(); e.preventDefault(); }
    });
    window.addEventListener("keyup", e => { if (e.key in map) W.keys.delete(map[e.key]); });
    window.addEventListener("blur", () => W.keys.clear());
    W.cv.addEventListener("pointerdown", e => {
      if (VR.sheets() || !W.m) return;
      const r = W.cv.getBoundingClientRect(), T = W.T;
      const camX = W.px * T + T / 2 - W.w / 2, camY = W.py * T + T / 2 - W.h / 2;
      const tx = Math.floor((e.clientX - r.left + camX) / T), ty = Math.floor((e.clientY - r.top + camY) / T);
      if (tx < 0 || ty < 0 || tx >= W.m.W || ty >= W.m.H) return;
      const en = W.ents.get(ty * W.m.W + tx);
      if (VR.tapHook && VR.tapHook(tx, ty, en) === true) return; // poderes que miram um ponto
      if (en && Math.abs(tx - W.hx) + Math.abs(ty - W.hy) <= 1) { interact(en); return; }
      W.path = pathTo(tx, ty); W.want = en ? ty * W.m.W + tx : null;
      W.tapMark = { x: tx, y: ty, t: performance.now() };
    });
  }
  W.press = d => { W.keys.add(d); W.path = []; W.want = null; };
  W.release = d => W.keys.delete(d);

  /* ---------------- laço principal ---------------- */
  let last = performance.now();
  function loop(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (W.m && !W.paused) update(dt);
    if (W.m) draw(now);
    requestAnimationFrame(loop);
  }
  function update(dt) {
    let speed = 7.5; try { if (VR.speedMul) speed *= VR.speedMul(); } catch (e) {}
    if (W.moving) {
      W.prog += dt * speed;
      W.frame += dt * speed * 1.6;
      if (W.prog >= 1) { W.moving = false; W.px = W.hx; W.py = W.hy; arrived(); }
      else { W.px = W.from[0] + (W.hx - W.from[0]) * W.prog; W.py = W.from[1] + (W.hy - W.from[1]) * W.prog; }
    }
    if (!W.moving && !VR.sheets()) {
      if (W.keys.size) { const d = [...W.keys].pop(); tryMove(d); }
      else if (W.path.length) {
        const n = W.path.shift(), x = n % W.m.W, y = (n / W.m.W) | 0;
        const d = DIRS.findIndex(([dx, dy]) => W.hx + dx === x && W.hy + dy === y);
        if (d >= 0) tryMove(d); else W.path = [];
      } else W.frame = 0;
    }
    W.parts.forEach(p => { p.x += p.vx * dt; p.y += p.vy * dt; if (!p.text) p.vy += 4 * dt; p.life -= dt * (p.text ? 0.8 : 1.4); });
    W.parts = W.parts.filter(p => p.life > 0);
    if (W.shake > 0) W.shake = Math.max(0, W.shake - dt * 30);
  }

  function draw(now) {
    const ctx = W.ctx, T = W.T, m = W.m, S = VR.S, t = (now - W.t0) / 1000;
    ctx.setTransform(W.dpr, 0, 0, W.dpr, 0, 0);
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = "#05080f"; ctx.fillRect(0, 0, W.w, W.h);
    const sh = W.shake ? (Math.random() - 0.5) * W.shake : 0;
    const camX = Math.round(W.px * T + T / 2 - W.w / 2 + sh), camY = Math.round(W.py * T + T / 2 - W.h / 2);
    const x0 = Math.max(0, Math.floor(camX / T)), y0 = Math.max(0, Math.floor(camY / T));
    const x1 = Math.min(m.W - 1, Math.ceil((camX + W.w) / T)), y1 = Math.min(m.H - 1, Math.ceil((camY + W.h) / T));
    const th = m.reino.theme;
    const seen = W.st._seen, lit = W.st._lit, vis = W.vis;
    // 1) chão e paredes
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const i = y * m.W + x; if (!bit.get(seen, i)) continue;
      const v = m.t[i], dx = x * T - camX, dy = y * T - camY;
      if (v === 0) {
        drawTile(ctx, th + "_wall" + (m.v[i] % 4), dx, dy, T);
        if (m.d[i] === 3) drawTile(ctx, "tree0", dx, dy, T);
        // sombra na base da parede que encosta no chão
        if (y + 1 < m.H && m.t[i + m.W] !== 0) { ctx.fillStyle = "rgba(0,0,0,.35)"; ctx.fillRect(dx, dy + T - 4, T, 4); }
      } else {
        drawTile(ctx, th + "_floor" + (m.v[i] % 4), dx, dy, T);
        if (v === 2) drawTile(ctx, "door_open", dx, dy, T);
        else if (v === 3) drawTile(ctx, th === "forja" ? "fountain_dry" : "deep_water", dx, dy, T);
        else if (v === 4) drawTile(ctx, m.d[i] === 2 ? (x % 3 ? "book_brown" : "book_blue") : "column" + (x % 3), dx, dy, T);
        else if (th === "catacumbas" && m.v[i] === 3) drawTile(ctx, "bones" + (x % 3), dx, dy, T);
      }
    }
    // 2) caminho aceso (ciano)
    ctx.globalCompositeOperation = "lighter";
    const pulse = 0.75 + Math.sin(t * 2) * 0.12;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const i = y * m.W + x; if (!bit.get(lit, i)) continue;
      const dx = x * T - camX, dy = y * T - camY;
      ctx.globalAlpha = 0.32 * pulse; ctx.drawImage(GLOW_C, dx - T * 0.5, dy - T * 0.5, T * 2, T * 2);
    }
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = "source-over";
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const i = y * m.W + x; if (!bit.get(lit, i)) continue;
      const dx = x * T - camX, dy = y * T - camY, g = Math.max(2, T * 0.12);
      ctx.fillStyle = `rgba(88,220,203,${0.42 * pulse})`; ctx.fillRect(dx + g, dy + g, T - 2 * g, T - 2 * g);
    }
    // rastro ainda não aceso (pegadas fracas)
    ctx.fillStyle = "rgba(243,239,223,0.10)";
    W.trail.forEach(i => { const x = i % m.W, y = (i / m.W) | 0; if (x >= x0 && x <= x1 && y >= y0 && y <= y1) ctx.fillRect(x * T - camX + T * 0.38, y * T - camY + T * 0.38, T * 0.24, T * 0.24); });
    // 3) pontos de retorno (erros)
    S.marks.forEach(k => {
      if (k.map !== W.idx || k.done || k.x < x0 || k.x > x1 || k.y < y0 || k.y > y1) return;
      const dx = k.x * T - camX, dy = k.y * T - camY, due = k.due <= Date.now();
      ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = due ? 0.55 + Math.sin(t * 4) * 0.25 : 0.3;
      ctx.drawImage(GLOW_R, dx - T * 0.4, dy - T * 0.4, T * 1.8, T * 1.8);
      ctx.globalCompositeOperation = "source-over"; ctx.globalAlpha = 1;
      ctx.fillStyle = "#E97878"; const g = T * 0.18; ctx.fillRect(dx + g, dy + g, T - 2 * g, T - 2 * g);
      ctx.fillStyle = "#101725"; ctx.font = `700 ${Math.round(T * 0.42)}px "Pixelify Sans", monospace`; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("!", dx + T / 2, dy + T / 2 + 1);
    });
    // 4) entidades (por linha, para sobrepor corretamente)
    const drawList = [];
    W.ents.forEach(e => { if (e.x >= x0 - 1 && e.x <= x1 + 1 && e.y >= y0 - 1 && e.y <= y1 + 2 && (e.always || e.t === "duty" || bit.get(seen, e.y * m.W + e.x))) drawList.push(e); });
    const gp = ghostPos(); if (gp && bit.get(seen, gp[2] * m.W + gp[1])) drawList.push({ t: "ghost", x: gp[1], y: gp[2] });
    drawList.push({ t: "hero", x: W.px, y: W.py });
    drawList.sort((a, b) => a.y - b.y);
    drawList.forEach(e => drawEnt(ctx, e, camX, camY, T, t));
    // 5) escuridão (por tile) + lanterna quente
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const i = y * m.W + x, dx = x * T - camX, dy = y * T - camY;
      if (!bit.get(seen, i)) { ctx.fillStyle = "#05080f"; ctx.fillRect(dx, dy, T + 1, T + 1); continue; }
      const f = vis.get(i);
      let a;
      if (f != null) a = Math.min(0.62, f * f * 0.75);
      else a = bit.get(lit, i) ? 0.36 : 0.6;
      if (a > 0.01) { ctx.fillStyle = `rgba(5,8,15,${a})`; ctx.fillRect(dx, dy, T + 1, T + 1); }
    }
    ctx.globalCompositeOperation = "lighter";
    const r = W.radius() * T * 1.25, hxp = W.px * T - camX + T / 2, hyp = W.py * T - camY + T / 2;
    ctx.globalAlpha = 0.35 + Math.sin(t * 7) * 0.03; ctx.drawImage(GLOW_W, hxp - r, hyp - r, r * 2, r * 2);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = "source-over";
    // 6) partículas e textos
    W.parts.forEach(p => {
      const dx = p.x * T - camX, dy = p.y * T - camY;
      if (p.text) { ctx.globalAlpha = Math.min(1, p.life); ctx.font = `700 ${Math.round(T * 0.42)}px "Pixelify Sans", monospace`; ctx.textAlign = "center"; ctx.fillStyle = "#05080f"; ctx.fillText(p.text, dx + 1, dy + 1); ctx.fillStyle = p.color || "#F3EFDF"; ctx.fillText(p.text, dx, dy); ctx.globalAlpha = 1; return; }
      ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = Math.max(0, p.life);
      ctx.drawImage(p.kind === "g" ? GLOW_G : p.kind === "r" ? GLOW_R : GLOW_C, dx - T * 0.25, dy - T * 0.25, T * 0.5, T * 0.5);
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = "source-over";
    });
    // marca do toque
    if (W.tapMark && now - W.tapMark.t < 500) { ctx.strokeStyle = "rgba(88,220,203,.8)"; ctx.lineWidth = 2; const k = (now - W.tapMark.t) / 500; ctx.strokeRect(W.tapMark.x * T - camX + k * 4, W.tapMark.y * T - camY + k * 4, T - k * 8, T - k * 8); }
  }

  W.label = (ctx, text, cx, y, color, T) => label(ctx, text, cx, y, color, T);
  W.GLOW = () => ({ G: GLOW_G, R: GLOW_R, C: GLOW_C });
  function label(ctx, text, cx, y, color, T) {
    ctx.font = `600 ${Math.max(10, Math.round(T * 0.3))}px "Red Hat Mono", monospace`; ctx.textAlign = "center"; ctx.textBaseline = "bottom";
    const w = ctx.measureText(text).width + 8;
    ctx.fillStyle = "rgba(16,23,37,.85)"; ctx.fillRect(cx - w / 2, y - T * 0.36, w, T * 0.36);
    ctx.fillStyle = color; ctx.fillText(text, cx, y - 2);
  }

  function drawEnt(ctx, e, camX, camY, T, t) {
    const dx = e.x * T - camX, dy = e.y * T - camY, cx = dx + T / 2, S = VR.S;
    if (VR.DRAW && VR.DRAW[e.t]) { try { VR.DRAW[e.t](ctx, e, dx, dy, T, t, W); } catch (err) { console.error(err); } return; }
    switch (e.t) {
      case "hero": {
        const fr = W.moving ? 1 + (Math.floor(W.frame) % 8) : 0;
        (VR.HERO_FX || []).forEach(f => { if (f.under) try { f.under(ctx, cx, dy, T, t, W); } catch (err) {} });
        ctx.fillStyle = "rgba(0,0,0,.35)"; ctx.beginPath(); ctx.ellipse(cx, dy + T * 0.9, T * 0.32, T * 0.12, 0, 0, 6.283); ctx.fill();
        drawLPC(ctx, "hero", W.dir, fr, cx, dy + T * 0.95, T);
        (VR.HERO_FX || []).forEach(f => { if (f.over) try { f.over(ctx, cx, dy, T, t, W); } catch (err) {} });
        // companheiro
        const pet = VR.petImg(S.hero.pet || "coruja");
        if (pet.complete && pet.naturalWidth) { const bob = Math.sin(t * 3) * T * 0.06; ctx.drawImage(pet, dx - T * 0.55, dy + T * 0.15 + bob, T * 0.7, T * 0.7); }
        break;
      }
      case "ghost": drawLPC(ctx, "ghost", 0, Math.floor(t * 4) % 9, cx, dy + T * 0.95, T, 0.45 + Math.sin(t * 2) * 0.1); label(ctx, "você, há 7 dias", cx, dy - T * 0.55, "#58DCCB", T); break;
      case "rune": {
        const rs = W.st.runes[e.id], due = rs && rs.due <= Date.now();
        const state = !rs ? "new" : rs.ok && !due ? "ok" : due ? "due" : "miss";
        const col = state === "ok" ? GLOW_G : state === "miss" ? GLOW_R : GLOW_C;
        ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = state === "ok" ? 0.35 : 0.55 + Math.sin(t * 3 + e.x) * 0.25;
        ctx.drawImage(col, dx - T * 0.6, dy - T * 0.6, T * 2.2, T * 2.2); ctx.globalAlpha = 1; ctx.globalCompositeOperation = "source-over";
        const g = T * 0.16; ctx.fillStyle = state === "ok" ? "#3b3320" : "#0f2f33"; ctx.fillRect(dx + g, dy + g, T - 2 * g, T - 2 * g);
        ctx.strokeStyle = state === "ok" ? "#F3C969" : state === "miss" ? "#E97878" : "#58DCCB"; ctx.lineWidth = Math.max(2, T * 0.06); ctx.strokeRect(dx + g, dy + g, T - 2 * g, T - 2 * g);
        ctx.fillStyle = ctx.strokeStyle; ctx.font = `700 ${Math.round(T * 0.42)}px serif`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.fillText(RUNES[(e.x + e.y) % RUNES.length], cx, dy + T / 2 + 1);
        if (state === "due") label(ctx, "revisar", cx, dy - 2, "#F3C969", T);
        break;
      }
      case "chest": {
        const open = W.st.chests[e.id];
        const ic = VR.iconImg(open ? "chest_madeira" : ["chest_madeira", "chest_prata", "chest_ouro"][e.tier || 0]);
        if (!open) { ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = 0.35 + Math.sin(t * 2 + e.y) * 0.15; ctx.drawImage(GLOW_G, dx - T * 0.3, dy - T * 0.3, T * 1.6, T * 1.6); ctx.globalAlpha = 1; ctx.globalCompositeOperation = "source-over"; }
        ctx.globalAlpha = open ? 0.45 : 1; if (ic.complete) ctx.drawImage(ic, dx + T * 0.1, dy + T * 0.1, T * 0.8, T * 0.8); ctx.globalAlpha = 1;
        break;
      }
      case "fountain": drawTile(ctx, (W.st.fount || {})[e.id] ? "fountain_spark" : "fountain", dx, dy, T); break;
      case "shrine": {
        const s = VR.SHRINES.find(x => x.id === e.shrine);
        ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = 0.3; ctx.drawImage(GLOW_G, dx - T * 0.5, dy - T * 0.5, T * 2, T * 2); ctx.globalAlpha = 1; ctx.globalCompositeOperation = "source-over";
        drawTile(ctx, s ? s.tile : "altar", dx, dy, T);
        if (Math.abs(e.x - W.hx) + Math.abs(e.y - W.hy) < 6 && s) label(ctx, s.name, cx, dy - 2, "#F3C969", T);
        break;
      }
      case "portal": {
        const open = VR.portalOpen(W.idx);
        ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = open ? 0.7 + Math.sin(t * 3) * 0.2 : 0.25; ctx.drawImage(open ? GLOW_C : GLOW_R, dx - T, dy - T, T * 3, T * 3); ctx.globalAlpha = 1; ctx.globalCompositeOperation = "source-over";
        drawTile(ctx, open ? "portal_open" : "portal_locked", dx, dy, T);
        label(ctx, open ? "portal aberto" : "portal selado", cx, dy - 2, open ? "#58DCCB" : "#E97878", T);
        break;
      }
      case "back": drawTile(ctx, "arch", dx, dy, T); break;
      case "station": {
        const s = (VR.STATIONS || []).find(x => x.id === e.station);
        ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = 0.3 + Math.sin(t * 2 + e.x) * 0.08; ctx.drawImage(GLOW_G, dx - T * 0.5, dy - T * 0.5, T * 2, T * 2); ctx.globalAlpha = 1; ctx.globalCompositeOperation = "source-over";
        drawTile(ctx, s ? s.tile : "altar", dx, dy, T);
        if (Math.abs(e.x - W.hx) + Math.abs(e.y - W.hy) < 6 && s) label(ctx, s.name, cx, dy - 2, "#F3C969", T);
        break;
      }
      case "npc": {
        const n = VR.NPCS[e.npc]; if (!n) break;
        const look = n.look;
        if (look === "mirror") { ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = 0.35; ctx.drawImage(GLOW_R, dx - T * 0.5, dy - T * 0.8, T * 2, T * 2); ctx.globalAlpha = 1; ctx.globalCompositeOperation = "source-over"; }
        ctx.fillStyle = "rgba(0,0,0,.35)"; ctx.beginPath(); ctx.ellipse(cx, dy + T * 0.9, T * 0.3, T * 0.1, 0, 0, 6.283); ctx.fill();
        drawLPC(ctx, look, 0, 0, cx, dy + T * 0.95, T, look === "mirror" ? 0.92 : 1);
        if (Math.abs(e.x - W.hx) + Math.abs(e.y - W.hy) < 7) label(ctx, n.name, cx, dy - T * 0.7, look === "mirror" ? "#E97878" : "#F3EFDF", T);
        break;
      }
      case "friend": {
        drawLPC(ctx, "constante", 0, 0, cx, dy + T * 0.95, T);
        label(ctx, e.f.name, cx, dy - T * 0.7, "#58DCCB", T);
        break;
      }
      case "villain": {
        const v = e.v, ph = VR.Villains.phase(v), fury = ph === "furia";
        const bob = Math.sin(t * 2.4 + e.x) * T * 0.06, s = T * (1.25 + v.power * 0.07);
        ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = fury ? 0.6 + Math.sin(t * 6) * 0.25 : 0.35; ctx.drawImage(GLOW_R, cx - s, dy + T / 2 - s, s * 2, s * 2); ctx.globalAlpha = 1; ctx.globalCompositeOperation = "source-over";
        ctx.fillStyle = "rgba(0,0,0,.4)"; ctx.beginPath(); ctx.ellipse(cx, dy + T * 0.92, s * 0.35, T * 0.12, 0, 0, 6.283); ctx.fill();
        const im = VR.monImg(v.sprite); if (im.complete && im.naturalWidth) ctx.drawImage(im, cx - s / 2, dy + T - s + bob, s, s);
        // barra de vida
        const bw = T * 1.1, hp = v.hp / v.maxHp; ctx.fillStyle = "rgba(16,23,37,.9)"; ctx.fillRect(cx - bw / 2, dy + T - s - 8 + bob, bw, 5); ctx.fillStyle = fury ? "#ff5050" : "#E97878"; ctx.fillRect(cx - bw / 2, dy + T - s - 8 + bob, bw * hp, 5);
        if (Math.abs(e.x - W.hx) + Math.abs(e.y - W.hy) < 5) label(ctx, (fury ? "⚡ " : "") + v.name, cx, dy + T - s - 10 + bob, "#E97878", T);
        break;
      }
    }
  }

  /* portal: precisa de algumas runas acesas no reino */
  VR.portalNeed = idx => Math.min(VR.map(idx).ents.filter(e => e.t === "rune").length, 3 + idx * 2);
  VR.portalHave = idx => { const st = VR.mapState(idx); return Object.values(st.runes).filter(r => r.ok).length; };
  VR.portalOpen = idx => VR.portalHave(idx) >= VR.portalNeed(idx) || VR.S.unlocked > idx + 1;
})(window.VR);
