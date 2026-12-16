/* ==========================================================================
   VENCERPG — os 12 reinos: geração procedural com semente (labirintos,
   castelos, catacumbas, biblioteca, jardins, palácio espelhado) e posições
   de runas, baús, fontes, santuários e portais.
   Códigos de tile: 0 parede · 1 piso · 2 porta · 3 água · 4 obstáculo
   ========================================================================== */
(function (VR) {
  "use strict";
  const U = VR.U;

  VR.REINOS = [
    { id: "atrio", name: "Átrio do Despertar", theme: "atrio", gen: "castle", size: 52, mood: "Onde todo caminho começa. Aqui vivem suas outras versões.", light: 1.0 },
    { id: "labirinto", name: "Labirinto das Normas", theme: "labirinto", gen: "maze", size: 81, mood: "Corredores que se repetem até você lembrar por onde passou.", light: 0.95 },
    { id: "cidadela", name: "Cidadela da Constituição", theme: "cidadela", gen: "castle", size: 104, mood: "Salões de mármore, artigos gravados nas paredes.", light: 1.0 },
    { id: "catacumbas", name: "Catacumbas do Esquecimento", theme: "catacumbas", gen: "caves", size: 112, mood: "O que não é revisto vem morar aqui.", light: 0.85 },
    { id: "biblioteca", name: "Biblioteca Infinita", theme: "biblioteca", gen: "library", size: 124, mood: "Estantes sem fim. Ler não basta: tente lembrar.", light: 0.95 },
    { id: "fortaleza", name: "Fortaleza do Código Militar", theme: "fortaleza", gen: "castle", size: 140, mood: "Muralhas negras, runas de disciplina.", light: 0.9 },
    { id: "jardins", name: "Jardins dos Lóci", theme: "jardins", gen: "garden", size: 145, mood: "Cada canteiro é um lugar para guardar uma imagem.", light: 1.0 },
    { id: "forja", name: "Forja dos Números", theme: "forja", gen: "caves", size: 150, mood: "Onde dígitos viram pessoas, ações e objetos.", light: 0.9 },
    { id: "cristal", name: "Torres de Cristal", theme: "cristal", gen: "castle", size: 162, mood: "Fórmulas e reações refletidas em mil faces.", light: 1.0 },
    { id: "gelo", name: "Abismo Gelado", theme: "gelo", gen: "maze", size: 171, mood: "Inércia: o que não se move, congela.", light: 0.85 },
    { id: "espelho", name: "Palácio Espelhado", theme: "espelho", gen: "mirror", size: 176, mood: "Território do Reflexo. Cada lado copia o outro.", light: 0.8 },
    { id: "torre", name: "Torre do Oficial", theme: "torre", gen: "castle", size: 210, mood: "O último andar. Quem chega aqui já é outra pessoa.", light: 0.9 }
  ];

  const cache = {};

  function make(W, H) { return { W, H, t: new Uint8Array(W * H), v: new Uint8Array(W * H), d: new Uint8Array(W * H) }; }
  const I = (m, x, y) => y * m.W + x;
  const inb = (m, x, y) => x > 0 && y > 0 && x < m.W - 1 && y < m.H - 1;
  function carve(m, x, y, val = 1) { if (inb(m, x, y)) m.t[I(m, x, y)] = val; }
  function rect(m, x0, y0, w, h, val = 1) { for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) carve(m, x, y, val); }

  /* ---------- castelo: BSP com salas e corredores ---------- */
  function genCastle(m, r, opt = {}) {
    const leaves = [], minL = opt.minLeaf || 12;
    (function split(x, y, w, h, depth) {
      const canH = w > minL * 2, canV = h > minL * 2;
      if ((!canH && !canV) || (depth > 3 && r() < 0.12)) { leaves.push({ x, y, w, h }); return; }
      const horiz = canH && (!canV || (w > h ? r() < 0.8 : r() < 0.2));
      if (horiz) { const s = Math.floor(minL + r() * (w - 2 * minL)); split(x, y, s, h, depth + 1); split(x + s, y, w - s, h, depth + 1); }
      else { const s = Math.floor(minL + r() * (h - 2 * minL)); split(x, y, w, s, depth + 1); split(x, y + s, w, h - s, depth + 1); }
    })(1, 1, m.W - 2, m.H - 2, 0);
    const rooms = leaves.map(L => {
      const w = Math.max(5, Math.floor(L.w * (0.55 + r() * 0.35))), h = Math.max(5, Math.floor(L.h * (0.55 + r() * 0.35)));
      const x = L.x + 1 + Math.floor(r() * Math.max(1, L.w - w - 1)), y = L.y + 1 + Math.floor(r() * Math.max(1, L.h - h - 1));
      return { x, y, w: Math.min(w, L.w - 2), h: Math.min(h, L.h - 2) };
    }).filter(R => R.w >= 4 && R.h >= 4);
    rooms.forEach(R => rect(m, R.x, R.y, R.w, R.h));
    // liga cada sala à mais próxima seguinte (ordem por posição) + algumas pontes extras → ciclos
    const order = rooms.slice().sort((a, b) => (a.x + a.y * 0.7) - (b.x + b.y * 0.7));
    const ctr = R => [Math.floor(R.x + R.w / 2), Math.floor(R.y + R.h / 2)];
    const corridor = (A, B, wide) => {
      let [x, y] = ctr(A); const [tx, ty] = ctr(B);
      const horizFirst = r() < 0.5;
      const step = (ax) => {
        if (ax === "x") while (x !== tx) { x += Math.sign(tx - x); carve(m, x, y); if (wide) carve(m, x, y + 1); }
        else while (y !== ty) { y += Math.sign(ty - y); carve(m, x, y); if (wide) carve(m, x + 1, y); }
      };
      if (horizFirst) { step("x"); step("y"); } else { step("y"); step("x"); }
    };
    const used = new Set([0]);
    for (let i = 1; i < order.length; i++) {
      // conecta à sala já ligada mais próxima
      let best = 0, bd = 1e9; const [cx, cy] = ctr(order[i]);
      used.forEach(j => { const [x2, y2] = ctr(order[j]); const d = Math.abs(cx - x2) + Math.abs(cy - y2); if (d < bd) { bd = d; best = j; } });
      corridor(order[best], order[i], r() < (opt.wide || 0.25)); used.add(i);
    }
    const extra = Math.floor(rooms.length * 0.25);
    for (let k = 0; k < extra; k++) { const a = U.pick(rooms, r), b = U.pick(rooms, r); if (a !== b) corridor(a, b, false); }
    // portas: piso de corredor encostado na borda de sala, com paredes dos lados
    rooms.forEach(R => {
      const edges = [];
      for (let x = R.x; x < R.x + R.w; x++) { edges.push([x, R.y - 1]); edges.push([x, R.y + R.h]); }
      for (let y = R.y; y < R.y + R.h; y++) { edges.push([R.x - 1, y]); edges.push([R.x + R.w, y]); }
      edges.forEach(([x, y]) => {
        if (!inb(m, x, y) || m.t[I(m, x, y)] !== 1) return;
        const wl = m.t[I(m, x - 1, y)] === 0 && m.t[I(m, x + 1, y)] === 0, wv = m.t[I(m, x, y - 1)] === 0 && m.t[I(m, x, y + 1)] === 0;
        if ((wl || wv) && r() < 0.55) m.t[I(m, x, y)] = 2;
      });
      // colunas em salas grandes
      if (R.w >= 11 && R.h >= 9 && r() < 0.6) {
        for (let y = R.y + 2; y < R.y + R.h - 2; y += 3) for (let x = R.x + 2; x < R.x + R.w - 2; x += 4) { if (x === R.x + 2 || x >= R.x + R.w - 4 || y === R.y + 2 || y >= R.y + R.h - 4) { m.t[I(m, x, y)] = 4; m.d[I(m, x, y)] = 1; } }
      }
    });
    return rooms;
  }

  /* ---------- labirinto: backtracker + becos removidos + salões ---------- */
  function genMaze(m, r, k = 1, opt = {}) {
    const cw = Math.floor((m.W - 1) / (k + 1)), ch = Math.floor((m.H - 1) / (k + 1));
    const seen = new Uint8Array(cw * ch);
    const cell = (cx, cy) => rect(m, 1 + cx * (k + 1), 1 + cy * (k + 1), k, k);
    const link = (ax, ay, bx, by) => {
      const x0 = 1 + Math.min(ax, bx) * (k + 1), y0 = 1 + Math.min(ay, by) * (k + 1);
      if (ax !== bx) rect(m, x0 + k, y0, 1, k); else rect(m, x0, y0 + k, k, 1);
    };
    const st = [[Math.floor(r() * cw), Math.floor(r() * ch)]]; seen[st[0][1] * cw + st[0][0]] = 1; cell(st[0][0], st[0][1]);
    const D = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    while (st.length) {
      const [cx, cy] = st[st.length - 1];
      const opts = D.map(([dx, dy]) => [cx + dx, cy + dy]).filter(([x, y]) => x >= 0 && y >= 0 && x < cw && y < ch && !seen[y * cw + x]);
      if (!opts.length) { st.pop(); continue; }
      const [nx, ny] = opts[Math.floor(r() * opts.length)];
      seen[ny * cw + nx] = 1; cell(nx, ny); link(cx, cy, nx, ny); st.push([nx, ny]);
    }
    // remove parte dos becos sem saída (labirinto "trançado" = menos frustrante)
    const braid = opt.braid == null ? 0.35 : opt.braid;
    for (let cy = 0; cy < ch; cy++) for (let cx = 0; cx < cw; cx++) {
      const x = 1 + cx * (k + 1), y = 1 + cy * (k + 1);
      const open = D.filter(([dx, dy]) => { const tx = dx > 0 ? x + k : dx < 0 ? x - 1 : x, ty = dy > 0 ? y + k : dy < 0 ? y - 1 : y; return inb(m, tx, ty) && m.t[I(m, tx, ty)]; }).length;
      if (open === 1 && r() < braid) {
        const cand = D.map(([dx, dy]) => [cx + dx, cy + dy]).filter(([a, b]) => a >= 0 && b >= 0 && a < cw && b < ch);
        const [nx, ny] = cand[Math.floor(r() * cand.length)]; link(cx, cy, nx, ny);
      }
    }
    // salões abertos espalhados
    const halls = Math.floor((cw * ch) / 90);
    const rooms = [];
    for (let i = 0; i < halls; i++) {
      const w = 5 + Math.floor(r() * 7), h = 5 + Math.floor(r() * 6);
      const x = 2 + Math.floor(r() * (m.W - w - 4)), y = 2 + Math.floor(r() * (m.H - h - 4));
      rect(m, x, y, w, h); rooms.push({ x, y, w, h });
    }
    return rooms;
  }

  /* ---------- cavernas: autômato celular ---------- */
  function genCaves(m, r) {
    const { W, H } = m;
    let g = new Uint8Array(W * H);
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) g[y * W + x] = r() < 0.55 ? 1 : 0;
    for (let it = 0; it < 5; it++) {
      const n = new Uint8Array(W * H);
      for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
        let c = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (!(dx === 0 && dy === 0) && g[(y + dy) * W + x + dx]) c++;
        n[y * W + x] = c >= 5 || (g[y * W + x] && c >= 4) ? 1 : 0;
      }
      g = n;
    }
    m.t.set(g);
    // túneis largos para garantir travessia de ponta a ponta
    for (let i = 0; i < 6; i++) {
      let x = 2 + Math.floor(r() * (W - 4)), y = 2 + Math.floor(r() * (H - 4));
      for (let s = 0; s < W * 1.5; s++) { rect(m, x, y, 2, 2); x = U.clamp(x + Math.round(r() * 2 - 1) * 2, 2, W - 4); y = U.clamp(y + Math.round(r() * 2 - 1) * 2, 2, H - 4); }
    }
    // poças/lava decorativas (bloqueiam)
    for (let i = 0; i < W / 14; i++) {
      const cx = 4 + Math.floor(r() * (W - 8)), cy = 4 + Math.floor(r() * (H - 8)), rad = 1 + r() * 2.2;
      for (let y = -3; y <= 3; y++) for (let x = -3; x <= 3; x++) if (x * x + y * y <= rad * rad && inb(m, cx + x, cy + y) && m.t[I(m, cx + x, cy + y)] === 1) m.t[I(m, cx + x, cy + y)] = 3;
    }
    return [];
  }

  /* ---------- biblioteca: castelo + estantes em fileiras ---------- */
  function genLibrary(m, r) {
    const rooms = genCastle(m, r, { minLeaf: 14, wide: 0.5 });
    rooms.forEach(R => {
      if (R.w < 8 || R.h < 7) return;
      for (let y = R.y + 2; y < R.y + R.h - 2; y += 3) for (let x = R.x + 1; x < R.x + R.w - 1; x++) {
        if ((x - R.x) % 6 === 3) continue; // corredor no meio da fileira
        if (m.t[I(m, x, y)] === 1) { m.t[I(m, x, y)] = 4; m.d[I(m, x, y)] = 2; }
      }
    });
    return rooms;
  }

  /* ---------- jardim: labirinto de corredores largos com árvores ---------- */
  function genGarden(m, r) {
    const rooms = genMaze(m, r, 2, { braid: 0.5 });
    for (let i = 0; i < m.W * m.H / 60; i++) {
      const x = 1 + Math.floor(r() * (m.W - 2)), y = 1 + Math.floor(r() * (m.H - 2));
      if (m.t[I(m, x, y)] === 0) m.d[I(m, x, y)] = 3; // árvore sobre a parede-cerca
    }
    return rooms;
  }

  /* ---------- palácio espelhado: metade gerada, outra metade refletida ---------- */
  function genMirror(m, r) {
    const half = make(Math.floor(m.W / 2) + 1, m.H);
    const rooms = genCastle(half, r, { minLeaf: 12 });
    for (let y = 0; y < m.H; y++) for (let x = 0; x < half.W; x++) {
      const v = half.t[y * half.W + x], dd = half.d[y * half.W + x];
      m.t[I(m, x, y)] = v; m.d[I(m, x, y)] = dd;
      const mx = m.W - 1 - x; m.t[I(m, mx, y)] = v; m.d[I(m, mx, y)] = dd;
    }
    const mid = Math.floor(m.W / 2);
    for (let y = 3; y < m.H - 3; y += 14) rect(m, 2, y, m.W - 4, 1); // pontes entre as metades
    rect(m, mid - 1, 2, 3, m.H - 4);
    return rooms;
  }

  /* ---------- conectividade e distâncias ---------- */
  const walk = v => v === 1 || v === 2;
  VR.walkable = walk;
  function bfs(m, sx, sy) {
    const dist = new Int32Array(m.W * m.H).fill(-1), q = new Int32Array(m.W * m.H);
    let h = 0, t = 0; const s = I(m, sx, sy); dist[s] = 0; q[t++] = s;
    while (h < t) {
      const c = q[h++], x = c % m.W, y = (c / m.W) | 0;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= m.W || ny >= m.H) continue;
        const n = ny * m.W + nx; if (dist[n] >= 0 || !walk(m.t[n])) continue;
        dist[n] = dist[c] + 1; q[t++] = n;
      }
    }
    return dist;
  }
  VR.bfs = bfs;

  function build(idx, seed) {
    const R = VR.REINOS[idx], r = U.rng(seed + idx * 7919);
    const N = R.size, m = make(N, N);
    m.idx = idx; m.reino = R;
    let rooms = [];
    if (R.gen === "castle") rooms = genCastle(m, r, { minLeaf: N > 150 ? 16 : 12 });
    else if (R.gen === "maze") rooms = genMaze(m, r, 1);
    else if (R.gen === "caves") rooms = genCaves(m, r);
    else if (R.gen === "library") rooms = genLibrary(m, r);
    else if (R.gen === "garden") rooms = genGarden(m, r);
    else if (R.gen === "mirror") rooms = genMirror(m, r);
    // entrada: piso mais perto do canto de cima à esquerda; isola o maior componente
    let entry = null;
    for (let s = 2; s < N * 2 && !entry; s++) for (let x = 1; x <= s && !entry; x++) { const y = s - x; if (x < N - 1 && y < N - 1 && y > 0 && m.t[I(m, x, y)] === 1) entry = [x, y]; }
    let dist = bfs(m, entry[0], entry[1]);
    let reach = 0; for (let i = 0; i < dist.length; i++) if (dist[i] >= 0) reach++;
    // se a entrada caiu numa ilha pequena, recomeça do maior bloco
    if (reach < N * N * 0.08) {
      let best = null, bestN = 0; const mark = new Uint8Array(N * N);
      for (let i = 0; i < N * N; i++) if (walk(m.t[i]) && !mark[i]) {
        const d = bfs(m, i % N, (i / N) | 0); let c = 0; for (let j = 0; j < d.length; j++) if (d[j] >= 0) { mark[j] = 1; c++; }
        if (c > bestN) { bestN = c; best = [i % N, (i / N) | 0]; }
      }
      entry = best; dist = bfs(m, entry[0], entry[1]);
    }
    for (let i = 0; i < N * N; i++) if (walk(m.t[i]) && dist[i] < 0) m.t[i] = 0; // ilhas inalcançáveis viram parede
    // variações visuais
    for (let i = 0; i < N * N; i++) { const rr = r(); m.v[i] = rr < 0.7 ? 0 : rr < 0.85 ? 1 : rr < 0.95 ? 2 : 3; }
    // portal: o piso mais distante da entrada
    let far = 0, fi = 0; for (let i = 0; i < dist.length; i++) if (dist[i] > far && m.t[i] === 1) { far = dist[i]; fi = i; }
    const portal = [fi % N, (fi / N) | 0];
    m.entry = entry; m.portal = portal; m.dist = dist; m.maxDist = far;
    // entidades
    const floors = []; for (let i = 0; i < N * N; i++) if (m.t[i] === 1 && dist[i] > 3) floors.push(i);
    const taken = new Set([I(m, entry[0], entry[1]), fi]);
    const spot = (minD = 0) => {
      for (let k = 0; k < 300; k++) {
        const i = floors[Math.floor(r() * floors.length)];
        if (taken.has(i) || dist[i] < minD) continue;
        const x = i % N, y = (i / N) | 0;
        // evita colar em outra entidade
        let ok = true; for (const j of taken) { const jx = j % N, jy = (j / N) | 0; if (Math.abs(jx - x) + Math.abs(jy - y) < 4) { ok = false; break; } }
        if (!ok && k < 250) continue;
        taken.add(i); return [x, y];
      }
      return null;
    };
    const ents = [];
    const nR = U.clamp(Math.round(floors.length / 170), 8, 150);
    for (let k = 0; k < nR; k++) { const p = spot(); if (p) ents.push({ id: "r" + k, t: "rune", x: p[0], y: p[1] }); }
    for (let k = 0; k < Math.max(3, Math.round(nR / 4)); k++) { const p = spot(6); if (p) ents.push({ id: "c" + k, t: "chest", x: p[0], y: p[1], tier: r() < 0.12 ? 2 : r() < 0.4 ? 1 : 0 }); }
    for (let k = 0; k < Math.max(2, Math.round(nR / 9)); k++) { const p = spot(4); if (p) ents.push({ id: "f" + k, t: "fountain", x: p[0], y: p[1] }); }
    // santuários do Dojo (ferramentas)
    // estações (prédios da cidade no Átrio; santuários espalhados nos outros reinos)
    const ST = (VR.STATIONS || []).slice();
    let shr;
    if (idx === 0) shr = ST.filter(s => s.atrio !== false);
    else {
      const fixed = ST.filter(s => (s.kingdoms || []).includes(idx));
      const roam = ST.filter(s => s.roam);
      shr = fixed.concat(roam.length ? [roam[(idx * 3) % roam.length], roam[(idx * 5 + 1) % roam.length]] : []);
      shr = shr.filter((s, i) => shr.indexOf(s) === i);
    }
    shr.forEach(s => { const p = spot(idx === 0 ? 2 : 10); if (p) ents.push({ id: "st-" + s.id, t: "station", x: p[0], y: p[1], station: s.id }); });
    // Reflexo mora em todo reino; no Átrio moram as outras versões
    const pr = spot(8); if (pr) ents.push({ id: "npc-reflexo", t: "npc", npc: "reflexo", x: pr[0], y: pr[1] });
    if (idx === 0) ["constante", "executor", "estrategista", "oficial", "guardiao"].forEach(n => { const p = spot(2); if (p) ents.push({ id: "npc-" + n, t: "npc", npc: n, x: p[0], y: p[1] }); });
    else if (idx === VR.REINOS.length - 1) { const p = spot(20); if (p) ents.push({ id: "npc-oficial", t: "npc", npc: "oficial", x: p[0], y: p[1] }); }
    else if (r() < 0.6) { const n = U.pick(["constante", "executor", "estrategista"], r), p = spot(12); if (p) ents.push({ id: "npc-" + n, t: "npc", npc: n, x: p[0], y: p[1] }); }
    ents.push({ id: "portal", t: "portal", x: portal[0], y: portal[1] });
    if (idx > 0) ents.push({ id: "back", t: "back", x: entry[0], y: entry[1] });
    m.ents = ents; m.floors = floors; m.rooms = rooms;
    m.spot = spot; m.rand = r;
    return m;
  }

  VR.SHRINES = [
    { id: "arena", name: "Arena de Memorização", tile: "statue_sword", view: "arena", desc: "Números, nomes, rostos e textos com tempo." },
    { id: "palaces", name: "Santuário dos Palácios", tile: "statue_angel", view: "palaces", desc: "Seus palácios e lóci." },
    { id: "pao", name: "Oráculo PAO", tile: "statue_orb", view: "pao", desc: "Sistema PAO 00–99." },
    { id: "concurso", name: "Estátua do Edital", tile: "golden_statue", view: "concurso", desc: "Edital, blocos de estudo e revisões." },
    { id: "reading", name: "Púlpito da Leitura", tile: "book_cyan", view: "reading", desc: "Textos, PDFs e revisão espaçada." },
    { id: "academy", name: "Academia dos Mestres", tile: "statue_twins", view: "academy", desc: "Técnicas e treinos guiados." }
  ];

  VR.map = function (idx) {
    if (!cache[idx]) cache[idx] = build(idx, VR.S.seed);
    return cache[idx];
  };
  VR.clearMaps = () => { for (const k in cache) delete cache[k]; };

  /* estado salvo por reino: visto (névoa), caminho aceso, runas e baús */
  VR.mapState = function (idx) {
    const m = VR.map(idx), n = Math.ceil(m.W * m.H / 8);
    let st = VR.S.maps[idx];
    if (!st) st = VR.S.maps[idx] = { seen: "", lit: "", runes: {}, chests: {}, visits: 0, first: Date.now() };
    if (!st._seen) {
      Object.defineProperty(st, "_seen", { value: U.unb64(st.seen, n), writable: true, enumerable: false });
      Object.defineProperty(st, "_lit", { value: U.unb64(st.lit, n), writable: true, enumerable: false });
    }
    return st;
  };
  VR.bit = { get: (b, i) => (b[i >> 3] >> (i & 7)) & 1, set: (b, i) => { b[i >> 3] |= 1 << (i & 7); } };
  VR.flushMaps = function () {
    for (const k in VR.S.maps) { const st = VR.S.maps[k]; if (st._seen) { st.seen = U.b64(st._seen); st.lit = U.b64(st._lit); } }
  };
  VR.on("beforesave", () => VR.flushMaps());

  /* pontos de piso aleatórios (para vilões) longe do herói */
  VR.randomFloor = function (idx, avoid, minD = 18) {
    const m = VR.map(idx), r = Math.random;
    for (let k = 0; k < 400; k++) {
      const i = m.floors[Math.floor(r() * m.floors.length)], x = i % m.W, y = (i / m.W) | 0;
      if (avoid && Math.abs(avoid[0] - x) + Math.abs(avoid[1] - y) < minD && k < 300) continue;
      if (m.ents.some(e => e.x === x && e.y === y)) continue;
      return [x, y];
    }
    return m.portal.slice();
  };
})(window.VR);
