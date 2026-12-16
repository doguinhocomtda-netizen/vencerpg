/* ==========================================================================
   VENCERPG v2 — Biblioteca
   · VR.Media: arquivos (áudio, vídeo, imagens, textos grandes) no IndexedDB
   · Livros = torres (10 páginas por andar; no máximo 2 torres ativas)
   · Pergaminhos: relatórios/notas/PDF → leitura, runas (cartas), Certo/Errado
   · Visões: áudio/vídeo (NotebookLM) → tocar no jogo → batalha de lembrança
   · Vitrais: slides PDF/imagens/quadrinhos → oclusão, cenas antes do chefe
   · Decorar: torre por verso, dica de iniciais, recitação completa no topo
   Pesquisa: medir páginas/minutos, não livros (viés Goodreads); 2 chefes de
   leitura no máximo; efeito de geração ("o que ficou?"); recordação livre.
   ========================================================================== */
(function (VR) {
  "use strict";
  const U = VR.U, esc = U.esc;
  const st = () => VR.ns("library", { v: 1, tab: "livros", books: [], scrolls: [], visions: [], vitrais: [], poems: [], media: {}, scenes: {}, readDays: {}, dojoImported: false, persistAsked: false });
  const reduce = () => !!(VR.S && VR.S.settings && VR.S.settings.reduce);
  const save = () => VR.save();
  const sfx = n => { try { VR.sfx(n); } catch (e) {} };
  const bossSrc = k => U.url("assets/px/bosses/" + k + ".webp");
  const iconSrc = k => U.url("assets/px/icons/" + k + ".webp");
  /* chama fn quando a folha sair da tela (também quando fechada em silêncio) */
  const onGone = (sh, fn) => { const t = setInterval(() => { if (!sh.el.isConnected) { clearInterval(t); try { fn(); } catch (e) {} } }, 600); };
  const isTop = sh => { const all = document.querySelectorAll(".vr-sheet-wrap:not(.out)"); return all[all.length - 1] === sh.el; };
  const fmtBytes = n => { n = +n || 0; if (n < 1024) return n + " B"; if (n < 1048576) return (n / 1024).toFixed(0) + " KB"; if (n < 1073741824) return (n / 1048576).toFixed(1).replace(".", ",") + " MB"; return (n / 1073741824).toFixed(2).replace(".", ",") + " GB"; };
  const fmtT = s => { s = Math.max(0, Math.floor(+s || 0)); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = String(s % 60).padStart(2, "0"); return h ? `${h}:${String(m).padStart(2, "0")}:${x}` : `${m}:${x}`; };
  const areaSel = (sel, attr) => `<select ${attr}>${Object.entries(VR.AREAS).map(([k, a]) => `<option value="${k}" ${k === sel ? "selected" : ""}>${esc(a.name)}</option>`).join("")}</select>`;
  const baseName = n => String(n || "").replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ").trim();
  const reinoName = k => (VR.REINOS && VR.REINOS[k] && VR.REINOS[k].name) || "Reino " + (k + 1);
  async function blobText(b) { if (b.text) return b.text(); return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = () => rej(r.error); r.readAsText(b); }); }

  /* =====================================================================
     VR.Media — IndexedDB "vencerpg-media" (blobs, nunca base64)
     ===================================================================== */
  const DBN = "vencerpg-media", STO = "files";
  let dbP = null, dbErr = null;
  function openDb() {
    if (dbP) return dbP;
    const p = new Promise((res, rej) => {
      let rq;
      try { if (!window.indexedDB) throw new Error("IndexedDB indisponível"); rq = indexedDB.open(DBN, 1); } catch (e) { rej(e); return; }
      rq.onupgradeneeded = () => { const d = rq.result; if (!d.objectStoreNames.contains(STO)) d.createObjectStore(STO, { keyPath: "id" }); };
      rq.onsuccess = () => { const d = rq.result; d.onversionchange = () => { try { d.close(); } catch (e) {} dbP = null; }; res(d); };
      rq.onerror = () => rej(rq.error || new Error("IndexedDB falhou"));
      rq.onblocked = () => rej(new Error("IndexedDB bloqueado"));
    });
    dbP = p;
    p.catch(e => { dbErr = e; if (dbP === p) dbP = null; });
    return p;
  }
  function req(mode, fn) {
    return openDb().then(d => new Promise((res, rej) => {
      let t; try { t = d.transaction(STO, mode); } catch (e) { rej(e); return; }
      let out; const r = fn(t.objectStore(STO));
      if (r) r.onsuccess = () => { out = r.result; };
      t.oncomplete = () => res(out);
      t.onerror = () => rej(t.error || new Error("erro no IndexedDB"));
      t.onabort = () => rej(t.error || new Error("gravação cancelada (sem espaço?)"));
    }));
  }
  const URLS = new Map(); // id → objectURL (LRU)
  function revoke(id) { const u = URLS.get(id); if (u) { try { URL.revokeObjectURL(u); } catch (e) {} URLS.delete(id); } }
  function kindOf(type, name) {
    const t = String(type || ""), n = String(name || "").toLowerCase();
    if (t.startsWith("video/") || /\.(mp4|webm|mov|mkv|m4v)$/.test(n)) return "video";
    if (t.startsWith("audio/") || /\.(mp3|m4a|wav|ogg|oga|aac|opus|flac)$/.test(n)) return "audio";
    if (t.startsWith("image/") || /\.(png|jpe?g|webp|gif)$/.test(n)) return "image";
    if (t === "application/pdf" || n.endsWith(".pdf")) return "pdf";
    if (t.startsWith("text/") || /\.(txt|md|markdown)$/.test(n)) return "text";
    return "file";
  }
  function askPersist() {
    const L = st(); if (L.persistAsked) return;
    L.persistAsked = true; save();
    try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); } catch (e) {}
  }
  VR.Media = {
    ok() { return openDb().then(() => true, () => false); },
    error: () => dbErr,
    /* put(file|blob, {title, kind, ...}) → id */
    async put(file, meta = {}) {
      if (!file || typeof file.size !== "number") throw new Error("arquivo inválido");
      const id = meta.id || "m" + U.uid();
      const m = Object.assign({ title: meta.title || baseName(file.name) || "arquivo", kind: meta.kind || kindOf(file.type, file.name), mime: file.type || "", size: file.size || 0, name: file.name || "", created: Date.now() }, meta, { id });
      await req("readwrite", s => s.put({ id, blob: file, meta: m }));
      st().media[id] = m; save(); askPersist();
      return id;
    },
    /* get(id) → {blob, meta} | null */
    async get(id) { const r = await req("readonly", s => s.get(id)); return r ? { blob: r.blob, meta: r.meta } : null; },
    /* url(id) → Promise<objectURL|null> (em cache; release/releaseAll revogam) */
    async url(id) {
      if (!id) return null;
      if (URLS.has(id)) { const u = URLS.get(id); URLS.delete(id); URLS.set(id, u); return u; }
      let r = null; try { r = await VR.Media.get(id); } catch (e) { return null; }
      if (!r || !r.blob) return null;
      if (URLS.has(id)) return URLS.get(id);
      const u = URL.createObjectURL(r.blob); URLS.set(id, u);
      while (URLS.size > 120) revoke(URLS.keys().next().value);
      return u;
    },
    release: id => revoke(id),
    releaseAll() { [...URLS.keys()].forEach(revoke); },
    async del(id) { revoke(id); try { await req("readwrite", s => s.delete(id)); } catch (e) {} delete st().media[id]; save(); },
    /* list(kind?) → metadados (espelho em VR.S.library.media) */
    list(kind) { return Object.values(st().media).filter(m => !kind || m.kind === kind).sort((a, b) => b.created - a.created); },
    async usage() {
      const ours = Object.values(st().media).reduce((a, m) => a + (m.size || 0), 0);
      let usage = null, quota = null, persisted = null;
      try { if (navigator.storage && navigator.storage.estimate) { const e = await navigator.storage.estimate(); usage = e.usage; quota = e.quota; } } catch (e) {}
      try { if (navigator.storage && navigator.storage.persisted) persisted = await navigator.storage.persisted(); } catch (e) {}
      return { ours, usage, quota, persisted };
    }
  };
  /* textos: curtos ficam no estado; grandes vão para o IndexedDB */
  const INLINE = 12000;
  async function putText(text, title) {
    if (text.length <= INLINE) return { text };
    try { const id = await VR.Media.put(new Blob([text], { type: "text/plain" }), { kind: "text", title, name: title + ".txt" }); return { textId: id }; }
    catch (e) { if (text.length <= 250000) return { text }; throw new Error("Texto grande demais e o armazenamento interno não está disponível."); }
  }
  async function getText(o) { if (o.text != null) return o.text; if (!o.textId) return ""; const r = await VR.Media.get(o.textId); return r && r.blob ? blobText(r.blob) : ""; }

  /* ---------- pdf.js sob demanda (vendor/, sem CDN) ---------- */
  let pdfP = null;
  function ensurePdf() {
    const setW = () => { try { window.pdfjsLib.GlobalWorkerOptions.workerSrc = U.url("vendor/pdf.worker.min.js"); } catch (e) {} };
    if (window.pdfjsLib) { setW(); return Promise.resolve(window.pdfjsLib); }
    if (pdfP) return pdfP;
    pdfP = new Promise((res, rej) => {
      const sc = document.createElement("script"); sc.src = U.url("vendor/pdf.min.js");
      sc.onload = () => { if (!window.pdfjsLib) { pdfP = null; rej(new Error("Leitor de PDF indisponível.")); return; } setW(); res(window.pdfjsLib); };
      sc.onerror = () => { pdfP = null; rej(new Error("Não carregou vendor/pdf.min.js")); };
      document.head.appendChild(sc);
    });
    return pdfP;
  }
  async function openPdf(file) {
    const lib = await ensurePdf(), buf = await file.arrayBuffer();
    try { return await lib.getDocument({ data: new Uint8Array(buf.slice(0)) }).promise; }
    catch (e) { return await lib.getDocument({ data: new Uint8Array(buf.slice(0)), disableWorker: true }).promise; }
  }
  async function pdfText(doc, onp) {
    const out = [];
    for (let p = 1; p <= doc.numPages; p++) {
      if (onp) onp(p, doc.numPages);
      const page = await doc.getPage(p), tc = await page.getTextContent();
      const lines = []; let cur = "", lastY = null;
      for (const it of tc.items) {
        if (typeof it.str !== "string") continue;
        const y = it.transform ? Math.round(it.transform[5]) : null;
        if (lastY !== null && y !== null && Math.abs(y - lastY) > 4) { if (cur.trim()) lines.push(cur.trim()); cur = it.str; }
        else { const sp = cur && !cur.endsWith(" ") && !cur.endsWith("-") && it.str && !it.str.startsWith(" "); cur += (sp ? " " : "") + it.str; }
        if (it.hasEOL) { if (cur.trim()) lines.push(cur.trim()); cur = ""; lastY = null; } else if (y !== null) lastY = y;
      }
      if (cur.trim()) lines.push(cur.trim());
      if (lines.length) out.push(lines.join("\n"));
      try { page.cleanup(); } catch (e) {}
    }
    return out.join("\n\n").replace(/-\n([a-zà-öø-ÿ])/g, "$1").replace(/[ \t]+/g, " ").trim();
  }
  async function pdfPageBlob(doc, p) {
    const page = await doc.getPage(p), v1 = page.getViewport({ scale: 1 });
    const scale = Math.min(2.2, 1400 / Math.max(1, v1.width)), vp = page.getViewport({ scale });
    const c = document.createElement("canvas"); c.width = Math.round(vp.width); c.height = Math.round(vp.height);
    const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height);
    await page.render({ canvasContext: g, viewport: vp }).promise;
    const blob = await new Promise(r => c.toBlob(r, "image/webp", 0.86));
    try { page.cleanup(); } catch (e) {}
    c.width = c.height = 0;
    return blob;
  }

  /* =====================================================================
     Torre (canvas pixel): usada pelos livros (10 páginas/andar) e Decorar
     ===================================================================== */
  const BOSSES = ["sphinx", "lich", "golem", "naga", "wyvern", "hydra", "titan", "spectre", "troll", "ogre", "juggernaut", "earth_elemental"];
  const IMGC = {};
  const imgOf = src => { if (!IMGC[src]) { const i = new Image(); i.src = src; IMGC[src] = i; } return IMGC[src]; };
  function drawTower(cv, o) {
    const g = cv.getContext("2d"), W = o.W || cv.width, H = o.H || cv.height; g.imageSmoothingEnabled = false;
    const F = Math.max(1, o.F | 0), VIS = Math.min(F, 7), crown = 92, base = 26;
    const fh = Math.min(64, (H - crown - base) / VIS), pos = U.clamp(o.pos, 0, F);
    const vb = U.clamp(pos - VIS / 2 + 0.5, 0, F - VIS), baseY = H - base;
    const yOf = i => baseY - (i - vb) * fh;
    g.fillStyle = "#0b1120"; g.fillRect(0, 0, W, H);
    const r = U.rng(o.seed || 7); g.fillStyle = "rgba(243,239,223,.45)";
    for (let k = 0; k < 24; k++) g.fillRect(Math.floor(r() * W), Math.floor(r() * H * 0.85), 2, 2);
    const tw = Math.min(W - 76, 260), x0 = Math.max(46, Math.round((W - tw) / 2)), x1 = x0 + tw, curF = Math.min(F - 1, Math.floor(pos));
    g.font = "bold 17px 'Red Hat Mono', ui-monospace, monospace"; g.textAlign = "right"; g.textBaseline = "alphabetic";
    for (let i = Math.floor(vb) - 1; i <= Math.ceil(vb + VIS); i++) {
      if (i < 0 || i >= F) continue;
      const yb = yOf(i), yt = yb - fh; if (yt > H || yb < 0) continue;
      g.fillStyle = i % 2 ? "#232f49" : "#27344f"; g.fillRect(x0, yt, tw, fh);
      g.fillStyle = "rgba(5,8,15,.38)";
      for (let row = 0; row < fh - 1; row += 11) { g.fillRect(x0, yt + row, tw, 2); const off = ((row / 11) | 0) % 2 ? 11 : 0; for (let bx = x0 + off; bx < x1; bx += 22) g.fillRect(bx, yt + row, 2, Math.min(11, fh - row)); }
      const right = i % 2 === 0; g.fillStyle = "#3d4b6e";
      for (let s = 0; s < 7; s++) { const sx = right ? x0 + 16 + s * (tw - 40) / 7 : x1 - 16 - (s + 1) * (tw - 40) / 7; g.fillRect(sx, yb - 4 - (s + 1) * (fh - 6) / 7, (tw - 40) / 7 + 2, 5); }
      const lit = i < curF || (o.done && i <= curF), cur = i === curF && !o.done;
      const wx = right ? x1 - 34 : x0 + 14, wy = yt + fh * 0.25, ww = 18, wh = Math.min(26, fh * 0.45);
      if (lit || cur) { g.fillStyle = lit ? "rgba(243,201,105,.25)" : "rgba(88,220,203,.28)"; g.fillRect(wx - 5, wy - 5, ww + 10, wh + 10); }
      g.fillStyle = lit ? "#F3C969" : cur ? "#58DCCB" : "#0c1220"; g.fillRect(wx, wy, ww, wh);
      g.fillStyle = "#1a2338"; g.fillRect(wx + ww / 2 - 1, wy, 2, wh);
      g.fillStyle = "#43527a"; g.fillRect(x0 - 5, yb - 4, tw + 10, 5);
      g.fillStyle = lit ? "#F3C969" : cur ? "#58DCCB" : "rgba(243,239,223,.45)";
      g.fillText(o.label ? o.label(i) : String(i * (o.per || 10)), x0 - 9, yb - 2);
    }
    if (vb < 0.01) { g.fillStyle = "#141c2e"; g.fillRect(0, baseY, W, base); g.fillStyle = "#0a0f1a"; g.fillRect(x0 + tw / 2 - 12, baseY - 26, 24, 26); }
    const yTop = yOf(F);
    if (yTop > -20) {
      g.fillStyle = "#2e3b5a"; g.fillRect(x0 - 8, yTop - 12, tw + 16, 12);
      for (let bx = x0 - 8; bx < x1 + 8; bx += 20) g.fillRect(bx, yTop - 24, 12, 12);
      const bi = imgOf(bossSrc(o.boss || "sphinx"));
      if (bi.complete && bi.naturalWidth) { g.save(); if (o.done) g.globalAlpha = 0.25; g.drawImage(bi, x0 + tw / 2 - 32, yTop - 90, 64, 64); g.restore(); }
      else if (!bi._w) { bi._w = 1; if (!o.W) bi.addEventListener("load", () => { if (cv.isConnected) paintTower(cv, cv._o || o); }, { once: true }); }
      if (o.done) { g.fillStyle = "#F3C969"; g.fillRect(x1 - 6, yTop - 74, 3, 50); g.fillRect(x1 - 3, yTop - 74, 22, 14); }
    }
    if (VR.drawLPC) {
      const k = fh * 0.95 / 64, T = 30 * k;
      if (pos >= F) VR.drawLPC(g, "hero", 0, 0, x0 + tw / 2 - 36, yTop - 12, T);
      else {
        const fi = Math.floor(pos), fr = pos - fi, right = fi % 2 === 0;
        const hx = right ? x0 + 22 + fr * (tw - 48) : x1 - 22 - fr * (tw - 48), hy = yOf(fi) - 5 - fr * (fh - 8);
        VR.drawLPC(g, "hero", o.walk ? (right ? 2 : 1) : 0, o.walk ? 1 + (o.frame || 0) % 8 : 0, hx, hy, T);
      }
    }
  }
  function paintTower(cv, o) {
    cv._o = o; drawTower(cv, o);
    const ready = () => !VR.sprite || VR.sprite("hero").ready;
    if (!ready() && !cv._poll) { let n = 0; cv._poll = setInterval(() => { if (!cv.isConnected || ready() || ++n > 40) { clearInterval(cv._poll); cv._poll = 0; if (cv.isConnected) drawTower(cv, cv._o); } }, 150); }
  }
  function animTower(cv, o, from, to) {
    return new Promise(res => {
      if (reduce() || from === to || !cv) { if (cv) paintTower(cv, Object.assign({}, o, { pos: to })); res(); return; }
      const dur = U.clamp(Math.abs(to - from) * 450, 700, 2400), t0 = performance.now();
      const step = now => {
        if (!cv.isConnected) { res(); return; }
        const k = Math.min(1, (now - t0) / dur), e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
        drawTower(cv, Object.assign({}, o, { pos: from + (to - from) * e, walk: k < 1, frame: Math.floor(now / 90) }));
        if (k < 1) requestAnimationFrame(step); else { paintTower(cv, Object.assign({}, o, { pos: to })); res(); }
      };
      requestAnimationFrame(step);
    });
  }

  /* =====================================================================
     Texto: palavras, LCS, diferença, iniciais, markdown leve
     ===================================================================== */
  const wordsOf = s => U.norm(s).split(" ").filter(Boolean);
  function lcsHits(typed, target) {
    const a = wordsOf(typed).slice(0, 1600), b = target.slice(0, 1600), m = a.length, n = b.length;
    const dp = Array.from({ length: m + 1 }, () => new Uint16Array(n + 1));
    for (let i = 1; i <= m; i++) for (let j = 1; j <= n; j++) dp[i][j] = a[i - 1] === b[j - 1] ? dp[i - 1][j - 1] + 1 : Math.max(dp[i - 1][j], dp[i][j - 1]);
    const hit = new Set(); let i = m, j = n;
    while (i > 0 && j > 0) { if (a[i - 1] === b[j - 1]) { hit.add(j - 1); i--; j--; } else if (dp[i - 1][j] >= dp[i][j - 1]) i--; else j--; }
    return { hit, typedN: m };
  }
  const WRE = /([A-Za-zÀ-ÖØ-öø-ÿ0-9]+)/g;
  function diffCheck(typed, target) {
    const parts = String(target).split(WRE), tw = [];
    parts.forEach((p, i) => { if (i % 2 === 1) { const n = U.norm(p); if (n) tw.push({ i, n }); } });
    const { hit, typedN } = lcsHits(typed, tw.map(t => t.n));
    const hitParts = new Set([...hit].map(k => tw[k].i));
    const html = parts.map((p, i) => i % 2 === 1 && U.norm(p) ? `<span class="${hitParts.has(i) ? "vr-lib-hit" : "vr-lib-miss"}">${esc(p)}</span>` : esc(p).replace(/\n/g, "<br>")).join("");
    const pct = tw.length ? hit.size / tw.length : 1;
    return { html, pct, hits: hit.size, total: tw.length, typedN };
  }
  const initials = s => String(s).replace(/([A-Za-zÀ-ÖØ-öø-ÿ0-9])[A-Za-zÀ-ÖØ-öø-ÿ0-9]*/g, "$1");
  function inl(s) { return esc(s).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").replace(/(^|[^*])\*([^*\n]+)\*/g, "$1<i>$2</i>"); }
  function mdLite(txt) {
    const blocks = String(txt).replace(/\r/g, "").split(/\n\s*\n/);
    return blocks.map(b => {
      const t = b.trim(); if (!t) return "";
      const lines = t.split("\n").map(l => l.trim()).filter(Boolean);
      const h = t.match(/^#{1,6}\s+(.+)$/); if (h && lines.length === 1) return `<h3>${inl(h[1])}</h3>`;
      if (lines.every(l => /^([-*•]|\d+[.)])\s+/.test(l))) return `<ul>${lines.map(l => `<li>${inl(l.replace(/^([-*•]|\d+[.)])\s+/, ""))}</li>`).join("")}</ul>`;
      if (lines.length === 1 && t.length < 90 && /^[A-ZÀ-Ú0-9][^.!?;:]*$/.test(t) && t === t.toUpperCase() && /[A-Z]/.test(t)) return `<h3>${inl(t)}</h3>`;
      return `<p>${lines.map((l, i) => (i && /^#{1,6}\s/.test(l)) ? "<br><b>" + inl(l.replace(/^#+\s/, "")) + "</b>" : inl(l.replace(/^#+\s/, ""))).join(" ")}</p>`;
    }).join("");
  }

  /* ---------- gerador de itens Certo/Errado (estilo Cebraspe) ---------- */
  const SW = [["sempre", "nunca"], ["obrigatório", "facultativo"], ["obrigatória", "facultativa"], ["maior", "menor"], ["mais", "menos"], ["permitido", "proibido"], ["permitida", "proibida"], ["antes", "depois"], ["absoluta", "relativa"], ["absoluto", "relativo"], ["pública", "privada"], ["público", "privado"], ["aumenta", "diminui"], ["inferior", "superior"], ["mínimo", "máximo"], ["mínima", "máxima"], ["dolosa", "culposa"], ["doloso", "culposo"], ["ativa", "passiva"], ["ativo", "passivo"], ["direta", "indireta"], ["direto", "indireto"], ["exclusiva", "concorrente"], ["lícito", "ilícito"], ["legal", "ilegal"], ["primeiro", "último"], ["início", "fim"], ["todos", "nenhum"], ["possível", "impossível"], ["necessário", "dispensável"], ["vinculado", "discricionário"], ["formal", "material"]];
  const NEGV = ["é", "são", "pode", "podem", "deve", "devem", "tem", "têm", "há", "será", "serão", "possui", "possuem", "cabe", "compete", "depende", "inclui", "exige", "admite", "permite", "está", "estão", "foi", "foram", "constitui", "configura", "existe", "existem"];
  const LT = "A-Za-zÀ-ÖØ-öø-ÿ";
  const wre = w => new RegExp(`(^|[^${LT}0-9])(${w})(?=$|[^${LT}0-9])`, "i");
  const matchCase = (w, y) => w[0] === w[0].toUpperCase() && w[0] !== w[0].toLowerCase() ? y[0].toUpperCase() + y.slice(1) : y;
  function falsify(s, r) {
    const opts = [];
    const nm = s.match(/(^|[^\d.,º°])(\d{1,4})(?![\d.,]?\d)/);
    if (nm) opts.push(() => {
      const n = +nm[2]; let m2 = n <= 2 ? n + 1 + Math.floor(r() * 2) : n + (r() < 0.5 ? -1 : 1) * Math.max(1, Math.round(n * (0.2 + r() * 0.3)));
      if (m2 === n || m2 < 0) m2 = n + 1;
      return { txt: s.slice(0, nm.index) + nm[1] + m2 + s.slice(nm.index + nm[0].length), why: `Número trocado: ${n} virou ${m2}.` };
    });
    for (const [a, b] of SW) {
      let done = false;
      for (const [x, y] of [[a, b], [b, a]]) {
        const re = wre(x), m = s.match(re);
        if (m) { opts.push(() => ({ txt: s.replace(re, (all, pre, w) => pre + matchCase(w, y)), why: `“${m[2]}” virou “${y}”.` })); done = true; break; }
      }
      if (done && opts.length >= 3) break;
    }
    const nr = /(^|[\s(,;])(não|Não)\s+/;
    if (nr.test(s)) opts.push(() => { let t = s.replace(nr, (all, pre) => pre); t = t.charAt(0).toUpperCase() + t.slice(1); return { txt: t, why: "Tiraram o “não” do original." }; });
    for (const v of NEGV) {
      const re = new RegExp(`(\\s)(${v})(\\s)`);
      if (re.test(s) && !new RegExp(`não\\s+${v}\\s`).test(s)) { opts.push(() => ({ txt: s.replace(re, `$1não $2$3`), why: `Inseriram “não” antes de “${v}”.` })); break; }
    }
    if (!opts.length) return null;
    return opts[Math.floor(r() * Math.min(2, opts.length))]();
  }
  function sentences(text) {
    const flat = String(text).replace(/\r/g, "").replace(/^#{1,6}\s.*$/gm, " ").replace(/^\s*([-*•]|\d+[.)])\s+/gm, "").replace(/\*\*|__/g, "").replace(/\s+/g, " ");
    return flat.split(/(?<=[.!?;])\s+(?=["“(]?[A-ZÀ-Ú0-9])/).map(s => s.trim()).filter(s => s.length >= 40 && s.length <= 300 && !/[?:]$/.test(s) && s.split(" ").length >= 7);
  }
  function makeCE(text, n, seed) {
    const r = U.rng(seed), cands = U.shuffle(sentences(text), r).slice(0, 40), items = [];
    for (const c of cands) {
      if (items.length >= n) break;
      if (r() < 0.5) { const f = falsify(c, r); if (f && f.txt !== c) { items.push({ txt: f.txt, ok: false, orig: c, why: f.why }); continue; } }
      items.push({ txt: c, ok: true });
    }
    const need = Math.ceil(items.length * 0.4);
    for (let i = 0; i < items.length && items.filter(x => !x.ok).length < need; i++) {
      if (!items[i].ok) continue; const f = falsify(items[i].txt, r);
      if (f && f.txt !== items[i].txt) items[i] = { txt: f.txt, ok: false, orig: items[i].txt, why: f.why };
    }
    return items;
  }

  /* =====================================================================
     Painel principal
     ===================================================================== */
  const TABS = [["livros", "Livros"], ["pergaminhos", "Pergaminhos"], ["visoes", "Visões"], ["vitrais", "Vitrais"], ["decorar", "Decorar"], ["baralhos", "Baralhos"]];
  let MAIN = null;
  const refresh = () => { if (MAIN && MAIN.sh.el.isConnected) MAIN.draw(); };
  function openLibrary(arg) {
    const L = st();
    let tab = TABS.some(t => t[0] === arg) ? arg : (TABS.some(t => t[0] === L.tab) ? L.tab : "livros");
    importDojoOnce();
    const sh = VR.sheet({ title: "Biblioteca", eyebrow: "Torres, pergaminhos e visões", cls: "full vr-lib", onClose: () => { MAIN = null; } });
    const draw = () => {
      if (!sh.el.isConnected) return;
      const cnt = { livros: activeBooks().length + "/2", pergaminhos: L.scrolls.length || "", visoes: L.visions.length || "", vitrais: L.vitrais.length || "", decorar: L.poems.length || "", baralhos: (VR.S.anki && VR.S.anki.decks.length) || "" };
      sh.set(`<div class="vr-tabs wide vr-lib-tabs">${TABS.map(([k, n]) => `<button class="vr-tab ${tab === k ? "on" : ""}" data-t="${k}">${n} <small>${cnt[k]}</small></button>`).join("")}</div>
        <div class="vr-lib-pane" data-pane></div><p class="vr-mono vr-lib-store" data-store></p>`);
      sh.body.querySelectorAll("[data-t]").forEach(b => b.onclick = () => { tab = b.dataset.t; L.tab = tab; save(); sfx("click"); draw(); });
      RENDER[tab](sh.body.querySelector("[data-pane]"));
      storageLine(sh.body.querySelector("[data-store]"));
    };
    MAIN = { sh, draw, tab: () => tab };
    onGone(sh, () => { if (MAIN && MAIN.sh === sh) MAIN = null; });
    draw();
    return sh;
  }
  function storageLine(el) {
    VR.Media.usage().then(u => {
      if (!el.isConnected) return;
      el.textContent = `Mídia guardada na Biblioteca: ${fmtBytes(u.ours)}` + (u.usage != null ? ` · aparelho: ${fmtBytes(u.usage)}${u.quota ? " de " + fmtBytes(u.quota) : ""}` : "") + (u.persisted ? " · armazenamento persistente" : "");
    });
  }
  function idbBanner(pane) {
    VR.Media.ok().then(ok => { if (ok || !pane.isConnected) return; const p = document.createElement("p"); p.className = "vr-hint bad vr-lib-idb"; p.textContent = "Este aparelho não liberou o armazenamento interno (IndexedDB). Visões e vitrais precisam dele; livros, pergaminhos curtos e Decorar funcionam normalmente."; pane.prepend(p); });
  }

  /* =====================================================================
     LIVROS = TORRES
     ===================================================================== */
  const PER = 10;
  const activeBooks = () => st().books.filter(b => b.status === "active");
  const floorsOf = b => Math.max(1, Math.ceil(b.total / PER));
  const towerOpt = b => ({ F: floorsOf(b), pos: Math.min(b.page, b.total) / PER, per: PER, boss: b.boss, done: b.status === "done" || b.page >= b.total, seed: U.hash(b.id), label: i => String(i * PER) });
  function bookStats() {
    const L = st(), wk = VR.weekKeys(0), week = wk.reduce((a, k) => a + (L.readDays[k] || 0), 0);
    const byWeek = {};
    Object.entries(L.readDays).forEach(([k, v]) => { const d = new Date(k + "T12:00:00"); d.setDate(d.getDate() - (d.getDay() + 6) % 7); const w = U.dk(d.getTime()); byWeek[w] = (byWeek[w] || 0) + v; });
    const thisW = wk[0], best = Math.max(0, ...Object.values(byWeek)), prevBest = Math.max(0, ...Object.entries(byWeek).filter(([k]) => k !== thisW).map(([, v]) => v));
    let streak = 0, t = Date.now(); if (!(L.readDays[U.dk(t)] > 0)) t -= VR.DAY;
    for (let i = 0; i < 2000 && L.readDays[U.dk(t)] > 0; i++) { streak++; t -= VR.DAY; }
    return { week, best, prevBest, streak, done: L.books.filter(b => b.status === "done").length, today: L.readDays[U.dk()] || 0 };
  }
  function renderBooks(pane) {
    const L = st(), act = activeBooks(), s = bookStats();
    const shelf = L.books.filter(b => b.status !== "active").sort((a, b) => (b.closed || b.created) - (a.closed || a.created));
    pane.innerHTML = `
      <div class="vr-stats sm vr-lib-bstats"><div><b>${s.week}</b><small>páginas na semana</small></div><div><b>${s.streak}</b><small>dias seguidos lendo</small></div><div><b>${s.done}</b><small>livros terminados</small></div><div><b>${s.best}</b><small>recorde semanal</small></div></div>
      ${s.week > 0 && s.week > s.prevBest && s.prevBest > 0 ? `<p class="vr-hint ok">Semana recorde: ${s.week} páginas.</p>` : ""}
      <div class="vr-lib-towers">${act.map(bookCard).join("") || `<div class="vr-empty vr-lib-emptyt"><img src="${iconSrc("book")}" alt=""><p>Nenhuma torre aberta. Escolha <b>um</b> livro: cada 10 páginas é um andar, e o guardião espera no topo.</p></div>`}</div>
      <details class="vr-lib-add" ${act.length ? "" : "open"}><summary>${act.length >= 2 ? "Abrir outra torre (antes, feche uma)" : "Abrir a torre de um livro"}</summary>
        <label class="vr-f"><span>Título</span><input data-bt maxlength="120" placeholder="Ex.: O Processo"></label>
        <div class="vr-2"><label class="vr-f"><span>Autor</span><input data-ba maxlength="80" placeholder="Opcional"></label><label class="vr-f"><span>Área</span>${areaSel("livros", "data-bar")}</label></div>
        <div class="vr-2"><label class="vr-f"><span>Total de páginas</span><input data-btot type="number" inputmode="numeric" min="1" max="9999" placeholder="Ex.: 280"></label><label class="vr-f"><span>Página atual</span><input data-bcur type="number" inputmode="numeric" min="0" value="0"></label></div>
        <p class="vr-hint">Conta página, não livro. No máximo 2 torres ao mesmo tempo: é assim que livro termina.</p>
        <div class="vr-row end"><button class="vr-btn" data-badd>Abrir torre</button></div>
      </details>
      ${shelf.length ? `<h3 class="vr-h3">Estante</h3><div class="vr-clist">${shelf.map(shelfRow).join("")}</div>` : ""}`;
    pane.querySelectorAll("[data-tower]").forEach(cv => { const b = L.books.find(x => x.id === cv.dataset.tower); if (b) paintTower(cv, towerOpt(b)); });
    const byId = el => L.books.find(b => b.id === el.closest("[data-b]").dataset.b);
    pane.querySelectorAll("[data-sess]").forEach(x => x.onclick = () => readingSession(byId(x)));
    pane.querySelectorAll("[data-notes]").forEach(x => x.onclick = () => notesSheet(byId(x)));
    pane.querySelectorAll("[data-shut]").forEach(x => x.onclick = () => shutSheet([byId(x)], false).then(refresh));
    pane.querySelectorAll("[data-resume]").forEach(x => x.onclick = async () => {
      const b = byId(x); if (activeBooks().length >= 2 && !(await shutSheet(activeBooks(), true))) return;
      b.status = "active"; b.closed = 0; save(); VR.toast(`Torre reaberta: <b>${esc(b.title)}</b>.`); refresh();
    });
    pane.querySelectorAll("[data-bdel]").forEach(x => x.onclick = async () => {
      const b = byId(x); if (!(await VR.confirm("Apagar registro?", `“${esc(b.title)}” sai da estante. Use só se foi criado por engano.`, "Apagar"))) return;
      L.books = L.books.filter(y => y !== b); save(); refresh();
    });
    pane.querySelector("[data-badd]").onclick = async () => {
      const q = k => pane.querySelector(k);
      const title = q("[data-bt]").value.trim(), total = parseInt(q("[data-btot]").value, 10), cur = parseInt(q("[data-bcur]").value, 10) || 0;
      if (!title) { VR.toast("Escreva o título do livro."); return; }
      if (!(total > 0)) { VR.toast("Quantas páginas o livro tem?"); return; }
      if (cur >= total) { VR.toast("A página atual precisa ser menor que o total."); return; }
      const o = { title, author: q("[data-ba]").value.trim(), total, cur: Math.max(0, cur), area: q("[data-bar]").value };
      if (activeBooks().length >= 2 && !(await shutSheet(activeBooks(), true))) return;
      createBook(o);
    };
  }
  function bookCard(b) {
    const F = floorsOf(b), f = Math.min(F, Math.floor(b.page / PER)), pct = Math.round(b.page / b.total * 100), left = b.total - b.page;
    return `<div class="vr-lib-book" data-b="${b.id}"><canvas class="vr-lib-tower" data-tower="${b.id}" width="240" height="400"></canvas>
      <div class="vr-lib-binfo"><span class="vr-eyebrow"><i></i>${esc(VR.areaOf(b.area).name)} · torre</span><b class="vr-lib-btitle">${esc(b.title)}</b>${b.author ? `<small>${esc(b.author)}</small>` : ""}
        <div class="vr-bar mid"><i style="width:${pct}%"></i><span>${b.page}/${b.total}</span></div>
        <span class="vr-mono">Andar ${f} de ${F} · faltam ${left} pág.${b.notes.length ? " · " + b.notes.length + " nota" + (b.notes.length > 1 ? "s" : "") : ""}</span>
        <div class="vr-row wrap"><button class="vr-btn sm" data-sess>Ler agora</button><button class="vr-btn sm ghost" data-notes>Notas</button><button class="vr-btn sm ghost" data-shut>Fechar…</button></div>
      </div></div>`;
  }
  function shelfRow(b) {
    const lbl = b.status === "done" ? `<span class="vr-pill gold">conquistado ${U.fmtDate(b.closed).slice(0, 5)}</span>` : b.status === "paused" ? `<span class="vr-pill mid">selado</span>` : `<span class="vr-pill mid">fechado</span>`;
    return `<div class="vr-cc vr-lib-shelf ${b.status}" data-b="${b.id}"><div><b>${b.status === "done" ? `<img class="vr-lib-medal" src="${iconSrc("medal")}" alt="">` : ""}${esc(b.title)}</b><small>${b.page}/${b.total} pág. ${b.author ? "· " + esc(b.author) : ""}</small></div>
      <span class="vr-row">${lbl}${b.notes.length ? `<button class="vr-btn sm ghost" data-notes>Notas</button>` : ""}${b.status !== "done" ? `<button class="vr-btn sm ghost" data-resume>Retomar</button>` : ""}</span>${!b.sessions.length && b.status !== "done" ? `<button class="vr-x sm" data-bdel title="Apagar">✕</button>` : "<span></span>"}</div>`;
  }
  function createBook(o) {
    const L = st();
    const b = { id: "b" + U.uid(), title: o.title.slice(0, 120), author: o.author || "", total: o.total, page: o.cur, start: o.cur, area: o.area || "livros", status: "active", created: Date.now(), closed: 0, sessions: [], notes: [], boss: BOSSES[U.hash(o.title) % BOSSES.length] };
    L.books.push(b); save(); sfx("ok");
    VR.toast(`Torre aberta: <b>${esc(b.title)}</b>. ${floorsOf(b)} andares.`, "ok");
    refresh();
    return b;
  }
  /* fechar torre(s): selar (pausa declarada) ou abandonar (honesto, sem castigo) */
  function shutSheet(list, forNew) {
    return new Promise(res => {
      const sh = VR.sheet({ title: forNew ? "Duas torres já estão abertas" : "Fechar esta torre?", eyebrow: "Livros", cls: "small vr-lib-shut", onClose: () => res(false) });
      sh.set(`${forNew ? `<p class="vr-say">Mais um livro aberto? É assim que eles se acumulam. Termine um ou feche com honestidade.</p>` : ""}
        <div class="vr-clist">${list.map(b => `<div class="vr-lib-shutrow" data-b="${b.id}"><div><b>${esc(b.title)}</b><small class="vr-mono">${b.page}/${b.total} pág.</small></div>
          <div class="vr-row wrap"><button class="vr-btn sm ghost" data-seal>Selar (pausa)</button><button class="vr-btn sm danger" data-aband>Abandonar</button></div></div>`).join("")}</div>
        <p class="vr-hint">Selar guarda o livro na estante para depois. Abandonar é uma decisão honesta: não tira nada de você.</p>
        <div class="vr-row end"><button class="vr-btn ghost" data-no>Voltar</button></div>`);
      const pick = (el, how) => {
        const b = list.find(x => x.id === el.closest("[data-b]").dataset.b); if (!b) return;
        b.status = how; b.closed = Date.now(); save();
        if (how === "abandoned") { VR.emit("book:abandon", { b }); VR.toast("Livro fechado. Escolher o que não ler também é decisão."); }
        else VR.toast(`<b>${esc(b.title)}</b> selado na estante.`);
        sh.close(true); res(true);
      };
      sh.body.querySelectorAll("[data-seal]").forEach(x => x.onclick = () => pick(x, "paused"));
      sh.body.querySelectorAll("[data-aband]").forEach(x => x.onclick = () => pick(x, "abandoned"));
      sh.body.querySelector("[data-no]").onclick = () => { sh.close(true); res(false); };
    });
  }
  function readingSession(b) {
    if (!b) return;
    const L = st();
    VR.emit("book:open", { b });
    const T = { run: false, acc: 0, t0: 0 }, ms = () => T.acc + (T.run ? Date.now() - T.t0 : 0);
    const sh = VR.sheet({ title: esc(b.title), eyebrow: "Sessão de leitura", cls: "vr-lib-sess", onClose: () => refresh() });
    const nextFloor = Math.min(b.total, (Math.floor(b.page / PER) + 1) * PER);
    sh.set(`<div class="vr-lib-sessg"><canvas class="vr-lib-tower big" width="240" height="400" data-cv></canvas><div class="vr-lib-sessm" data-form>
        <p class="vr-p">Página <b>${b.page}</b> de ${b.total}. Próximo andar na página <b>${nextFloor}</b>.</p>
        <div class="vr-lib-timer"><span class="vr-timer" data-tm>0:00</span><button class="vr-btn sm ghost" data-tgo>Iniciar cronômetro</button></div>
        <p class="vr-hint">O cronômetro é opcional. A prova é a página.</p>
        <label class="vr-f"><span>Cheguei na página</span><input type="number" inputmode="numeric" data-pg min="${b.page + 1}" max="${b.total}" placeholder="${Math.min(b.total, b.page + PER)}"></label>
        <button class="vr-btn wide" data-hit>Registrar páginas</button>
      </div></div><div data-after></div>`);
    const cv = sh.body.querySelector("[data-cv]"), tm = sh.body.querySelector("[data-tm]"), tg = sh.body.querySelector("[data-tgo]");
    paintTower(cv, towerOpt(b));
    const iv = setInterval(() => { if (!sh.el.isConnected) { clearInterval(iv); return; } tm.textContent = fmtT(ms() / 1000); }, 500);
    tg.onclick = () => { if (T.run) { T.acc += Date.now() - T.t0; T.run = false; tg.textContent = "Continuar"; } else { T.t0 = Date.now(); T.run = true; tg.textContent = "Pausar"; } };
    const inp = sh.body.querySelector("[data-pg]");
    inp.addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); sh.body.querySelector("[data-hit]").click(); } });
    sh.body.querySelector("[data-hit]").onclick = async () => {
      const n = parseInt(inp.value, 10);
      if (!(n > b.page)) { VR.toast(`Digite a página em que você parou (maior que ${b.page}).`); return; }
      if (n > b.total) { VR.toast(`O livro tem ${b.total} páginas.`); return; }
      const pages = n - b.page;
      if (pages > 150 && !(await VR.confirm("Tudo isso?", `Foram mesmo ${pages} páginas nesta sessão?`, "Sim, foram", "Corrigir"))) return;
      if (T.run) { T.acc += Date.now() - T.t0; T.run = false; }
      const from = b.page, dur = ms(), minutes = Math.round(dur / 60000), dk = U.dk();
      const before = bookStats();
      b.page = n; b.sessions.push({ ts: Date.now(), from, to: n, ms: dur }); if (b.sessions.length > 400) b.sessions.shift();
      L.readDays[dk] = (L.readDays[dk] || 0) + pages;
      const res = VR.reward({ area: b.area || "livros", kind: "leitura", txt: `Leu ${pages} pág. de “${b.title}”`, xp: pages * 2, gold: Math.ceil(pages / 2), units: { pages, minutes } });
      VR.emit("book:pages", { b, pages });
      sfx("golpe");
      sh.body.querySelector("[data-form]").innerHTML = `<p class="vr-p">Subindo a torre…</p>`;
      await animTower(cv, towerOpt(b), from / PER, n / PER);
      const crossed = Math.floor(n / PER) - Math.floor(from / PER), s = bookStats();
      const record = s.week > before.prevBest && before.prevBest > 0 && before.week <= before.prevBest;
      const fin = n >= b.total;
      sh.body.querySelector("[data-form]").innerHTML = `<div class="vr-result ok vr-lib-sessres"><div class="vr-res-ic">${crossed ? "▲" : "✦"}</div>
          <h3>+${pages} página${pages > 1 ? "s" : ""}${crossed ? ` · ${crossed} andar${crossed > 1 ? "es" : ""}` : ""}</h3>
          <p>${res.locked ? "Registrado (fora do horário: sem XP)." : `+${res.xp} XP`} · hoje ${s.today} pág. · semana ${s.week}${record ? " · <b>recorde da semana</b>" : ""}${minutes ? ` · ${minutes} min` : ""}</p></div>`;
      const after = sh.body.querySelector("[data-after]");
      after.innerHTML = `<label class="vr-f"><span>O que ficou? (1 linha, com suas palavras)</span><input data-note maxlength="220" placeholder="Ex.: a culpa vem antes do processo, não depois"></label>
        <label class="vr-check"><input type="checkbox" data-card> Virar carta de recordação</label>
        <div class="vr-row end"><button class="vr-btn ghost" data-close>Fechar</button><button class="vr-btn" data-savenote>Guardar nota</button></div>`;
      const ni = after.querySelector("[data-note]");
      setTimeout(() => { try { ni.focus({ preventScroll: true }); } catch (e) {} }, 100);
      after.querySelector("[data-savenote]").onclick = () => {
        const txt = ni.value.trim(); if (!txt) { VR.toast("Uma linha basta. Ou feche sem nota."); return; }
        b.notes.push({ ts: Date.now(), txt, from, to: n });
        if (after.querySelector("[data-card]").checked && VR.Cards) VR.Cards.add({ q: `“${b.title}”, p. ${from}–${n}: qual ideia ficou?`, a: txt, tag: b.title.slice(0, 40), src: "livro" });
        save(); sfx("ok"); VR.toast("Nota guardada na torre."); sh.close();
      };
      if (fin) finishBook(b);
      save();
    };
  }
  function finishBook(b) {
    b.status = "done"; b.closed = Date.now(); save();
    const res = VR.reward({ area: b.area || "livros", kind: "livro", txt: `Terminou “${b.title}”`, xp: 100, gold: 25, units: {} });
    VR.emit("book:done", { b });
    sfx("nivel");
    VR.celebrate("Torre conquistada", `<img class="vr-lib-trophy" src="${iconSrc("medal")}" alt=""><br><b>${esc(b.title)}</b> chegou ao fim: ${b.total} páginas, ${b.sessions.length} sessões.<br>${res.locked ? "" : `+${res.xp} XP. `}Livro terminado vale mais que dez abertos. A vaga na estante está livre.`);
  }
  function notesSheet(b) {
    if (!b) return;
    const sh = VR.sheet({ title: esc(b.title), eyebrow: "Notas da torre", cls: "vr-lib-notes" });
    const draw = () => {
      sh.set(`${b.notes.length ? `<div class="vr-clist">${b.notes.slice().reverse().map((n, k) => `<div class="vr-cc" data-n="${b.notes.length - 1 - k}"><div><b>${esc(n.txt)}</b><small>p. ${n.from}–${n.to} · ${U.fmtDate(n.ts)}</small></div><span></span><button class="vr-btn sm ghost" data-nc>Carta</button></div>`).join("")}</div>` : `<p class="vr-empty">Sem notas ainda. Depois de cada sessão, uma linha: “o que ficou?”.</p>`}
        <label class="vr-f"><span>Nova nota</span><input data-nn maxlength="220" placeholder="Uma ideia, com suas palavras"></label><div class="vr-row end"><button class="vr-btn sm" data-nadd>Guardar</button></div>`);
      sh.body.querySelectorAll("[data-nc]").forEach(x => x.onclick = () => { const n = b.notes[+x.closest("[data-n]").dataset.n]; if (VR.Cards && VR.Cards.add({ q: `“${b.title}”, p. ${n.from}–${n.to}: qual ideia ficou?`, a: n.txt, tag: b.title.slice(0, 40), src: "livro" })) { VR.toast("Virou carta."); x.disabled = true; } });
      sh.body.querySelector("[data-nadd]").onclick = () => { const t = sh.body.querySelector("[data-nn]").value.trim(); if (!t) return; b.notes.push({ ts: Date.now(), txt: t, from: b.page, to: b.page }); save(); draw(); };
    };
    draw();
  }

  /* =====================================================================
     PERGAMINHOS
     ===================================================================== */
  function renderScrolls(pane) {
    const L = st(), list = L.scrolls.slice().sort((a, b) => (b.last || b.created) - (a.last || a.created));
    pane.innerHTML = `<p class="vr-hint">Relatórios, notas e resumos (NotebookLM ou seus) viram pergaminhos. Leia até o fim, marque trechos (viram runas) e prove no Certo/Errado.</p>
      <div class="vr-row"><button class="vr-btn" data-new>Novo pergaminho</button></div>
      <div class="vr-clist vr-lib-list">${list.map(s => `<div class="vr-cc vr-lib-item" data-s="${s.id}"><div><b>${esc(s.title)}</b><small>${s.words || 0} palavras · ${esc(s.srcLbl || "colado")}${s.rounds ? ` · ${s.rounds} rodada${s.rounds > 1 ? "s" : ""}, melhor ${s.best > 0 ? "+" : ""}${s.best}` : ""}${s.hl && s.hl.length ? ` · ${s.hl.length} runa${s.hl.length > 1 ? "s" : ""}` : ""}</small>
          <div class="vr-bar thin mid"><i style="width:${Math.round((s.max || 0) * 100)}%"></i></div></div>
          <span class="vr-row">${s.rewarded ? `<span class="vr-pill ok">lido</span>` : ""}<button class="vr-btn sm" data-read>Ler</button></span><button class="vr-x sm" data-del title="Apagar">✕</button></div>`).join("") || `<p class="vr-empty">Nenhum pergaminho ainda. Cole um relatório do NotebookLM ou importe um .txt, .md ou PDF.</p>`}</div>`;
    const byId = el => L.scrolls.find(s => s.id === el.closest("[data-s]").dataset.s);
    pane.querySelector("[data-new]").onclick = () => newScroll();
    pane.querySelectorAll("[data-read]").forEach(x => x.onclick = () => openReader(byId(x)));
    pane.querySelectorAll("[data-del]").forEach(x => x.onclick = async () => {
      const s = byId(x); if (!(await VR.confirm("Apagar pergaminho?", `“${esc(s.title)}” sai da Biblioteca. As cartas já criadas ficam.`, "Apagar"))) return;
      if (s.textId) VR.Media.del(s.textId);
      L.scrolls = L.scrolls.filter(y => y !== s); save(); refresh();
    });
  }
  async function addScroll(o) {
    const L = st(), text = String(o.text || "").replace(/\r/g, "").trim();
    const stored = await putText(text, o.title);
    const s = Object.assign({ id: "s" + U.uid(), title: (o.title || "Pergaminho").slice(0, 140), srcLbl: o.srcLbl || "colado", area: o.area || "estudo", created: Date.now(), last: 0, words: text.split(/\s+/).filter(Boolean).length, excerpt: text.slice(0, 160), pos: 0, max: 0, hl: [], rounds: 0, best: 0, rewarded: false, dojo: o.dojo || "" }, stored);
    L.scrolls.push(s); save();
    return s;
  }
  function newScroll() {
    const sh = VR.sheet({ title: "Novo pergaminho", eyebrow: "Relatório, notas, resumo", cls: "vr-lib-new" });
    sh.set(`<label class="vr-f"><span>Título</span><input data-ti maxlength="140" placeholder="Ex.: Relatório — Teoria do crime"></label>
      <label class="vr-f"><span>Área da recompensa</span>${areaSel("estudo", "data-ar")}</label>
      <label class="vr-f"><span>Cole o texto</span><textarea data-tx rows="8" placeholder="Cole aqui o relatório, a nota ou o resumo."></textarea></label>
      <div class="vr-row wrap"><label class="vr-btn ghost sm vr-lib-file">Arquivo .txt, .md ou PDF<input type="file" data-file accept=".txt,.md,.markdown,.pdf,text/plain,text/markdown,application/pdf"></label><span class="vr-mono" data-prog></span></div>
      <div class="vr-row end"><button class="vr-btn" data-ok>Guardar pergaminho</button></div>`);
    const q = k => sh.body.querySelector(k), prog = q("[data-prog]");
    let srcLbl = "colado";
    q("[data-file]").onchange = async e => {
      const f = e.target.files && e.target.files[0]; if (!f) return;
      if (!q("[data-ti]").value.trim()) q("[data-ti]").value = baseName(f.name).slice(0, 140);
      try {
        if (kindOf(f.type, f.name) === "pdf") {
          prog.textContent = "Abrindo PDF…";
          const doc = await openPdf(f);
          const txt = await pdfText(doc, (i, n) => { prog.textContent = `Lendo página ${i}/${n}…`; });
          try { doc.destroy(); } catch (er) {}
          if (txt.length < 20) { prog.textContent = "Esse PDF parece só imagem (sem texto). Importe em Vitrais."; return; }
          q("[data-tx]").value = txt; srcLbl = "PDF"; prog.textContent = `PDF lido: ${txt.split(/\s+/).length} palavras.`;
        } else {
          const txt = await blobText(f); q("[data-tx]").value = txt; srcLbl = /\.md|markdown/i.test(f.name) ? "markdown" : "arquivo"; prog.textContent = "Arquivo lido.";
        }
      } catch (er) { prog.textContent = "Não consegui ler esse arquivo: " + (er && er.message || er); }
    };
    q("[data-ok]").onclick = async () => {
      const text = q("[data-tx]").value.trim();
      if (text.length < 40) { VR.toast("Texto curto demais para um pergaminho."); return; }
      const title = q("[data-ti]").value.trim() || text.split("\n")[0].slice(0, 60);
      q("[data-ok]").disabled = true;
      try { const s = await addScroll({ title, text, area: q("[data-ar]").value, srcLbl }); sh.close(true); sfx("ok"); refresh(); openReader(s); }
      catch (er) { q("[data-ok]").disabled = false; VR.toast(esc(er.message || "Falha ao guardar."), "warn"); }
    };
  }
  async function openReader(sc) {
    if (!sc) return;
    const sh = VR.sheet({ title: esc(sc.title), eyebrow: "Pergaminho", cls: "full vr-lib-reader", onClose: () => refresh() });
    sh.set(`<p class="vr-empty">Desenrolando…</p>`);
    let text = ""; try { text = await getText(sc); } catch (e) {}
    if (!sh.el.isConnected) return;
    if (!text) { sh.set(`<p class="vr-hint bad">Não achei o texto deste pergaminho neste aparelho.</p>`); return; }
    sc.last = Date.now(); save();
    sh.set(`<div class="vr-lib-rprog"><i data-rp></i></div>
      <article class="vr-lib-art" data-art>${mdLite(text)}</article>
      <div class="vr-lib-selbar" data-sel hidden><span class="vr-mono" data-seln></span><button class="vr-btn sm" data-rune>Virar runa</button></div>
      <div class="vr-lib-end" data-end><div class="vr-lib-seal">✦</div><h3>Fim do pergaminho</h3>
        <p class="vr-p">Agora prove: Certo ou Errado (estilo Cebraspe), tirado deste texto.</p>
        <label class="vr-f"><span>Área da recompensa</span>${areaSel(sc.area || "estudo", "data-ar")}</label>
        <button class="vr-btn wide" data-ce>Rodada Certo/Errado</button>
        <p class="vr-hint">+1 certa · −1 errada · 0 em branco. ${sc.rewarded ? "Você já recebeu a recompensa cheia deste pergaminho; agora é treino com XP menor." : "Primeira rodada depois de ler: recompensa cheia."}</p>
        <p class="vr-hint">Dica: selecione um trecho do texto e toque em <b>Virar runa</b> para criar uma carta.</p></div>`);
    const art = sh.body.querySelector("[data-art]"), rp = sh.body.querySelector("[data-rp]"), bar = sh.body.querySelector("[data-sel]"), body = sh.body;
    markHl(art, sc);
    const onScroll = () => {
      const h = body.scrollHeight - body.clientHeight, f = h > 0 ? U.clamp(body.scrollTop / h, 0, 1) : 1;
      rp.style.width = Math.round(f * 100) + "%";
      sc.pos = f; if (f > (sc.max || 0)) sc.max = f; save();
    };
    body.addEventListener("scroll", onScroll, { passive: true });
    requestAnimationFrame(() => { const h = body.scrollHeight - body.clientHeight; if (h > 0 && sc.pos > 0.02 && sc.pos < 0.97) body.scrollTop = sc.pos * h; onScroll(); });
    let lastSel = "";
    const onSel = () => {
      if (!sh.el.isConnected) { document.removeEventListener("selectionchange", onSel); return; }
      const s = window.getSelection(), t = s && s.rangeCount ? String(s).replace(/\s+/g, " ").trim() : "";
      const inside = t && art.contains(s.getRangeAt(0).commonAncestorContainer);
      if (t.length >= 3 && inside) { lastSel = t.slice(0, 600); bar.hidden = false; sh.body.querySelector("[data-seln]").textContent = `${lastSel.split(" ").length} palavra(s) selecionada(s)`; }
      else if (!t) bar.hidden = true;
    };
    document.addEventListener("selectionchange", onSel);
    onGone(sh, () => document.removeEventListener("selectionchange", onSel));
    bar.addEventListener("mousedown", e => e.preventDefault());
    sh.body.querySelector("[data-rune]").onclick = () => { if (!lastSel) return; const p = lastSel; bar.hidden = true; try { window.getSelection().removeAllRanges(); } catch (e) {} runeSheet(p, sc, () => markHl(art, sc)); };
    sh.body.querySelector("[data-ce]").onclick = () => { sc.area = sh.body.querySelector("[data-ar]").value; sc.max = 1; save(); ceRound(sc, text); };
  }
  function markHl(art, sc) {
    (sc.hl || []).forEach(h => {
      const needle = esc(h.txt).slice(0, 200); if (needle.length < 3) return;
      for (const el of art.querySelectorAll("p,li,h3")) { if (el.innerHTML.includes(needle) && !el.innerHTML.includes(`<mark class="vr-lib-mark">${needle}`)) { el.innerHTML = el.innerHTML.replace(needle, `<mark class="vr-lib-mark">${needle}</mark>`); break; } }
    });
  }
  function runeSheet(passage, sc, done) {
    const toks = passage.split(/(\s+)/), wIdx = [];
    toks.forEach((t, i) => { if (i % 2 === 0 && /[A-Za-zÀ-ÿ0-9]/.test(t)) wIdx.push(i); });
    const clean = t => t.replace(/^[^A-Za-zÀ-ÿ0-9]+|[^A-Za-zÀ-ÿ0-9]+$/g, "");
    let auto = wIdx.find(i => /\d/.test(toks[i]));
    if (auto == null) { let best = -1; wIdx.forEach(i => { const l = clean(toks[i]).length; if (l > best) { best = l; auto = i; } }); }
    const hide = new Set(auto != null ? [auto] : []);
    let mode = wIdx.length > 1 ? "lacuna" : "explique";
    const sh = VR.sheet({ title: "Virar runa", eyebrow: "Trecho → carta de recordação", cls: "vr-lib-rune" });
    const build = () => {
      if (mode === "explique") return { q: `Explique: ${passage.length > 240 ? passage.slice(0, 240) + "…" : passage}`, a: passage };
      const q = toks.map((t, i) => hide.has(i) ? t.replace(clean(t), "[____]") : t).join("");
      return { q: `Complete: ${q}`, a: [...hide].sort((a, b) => a - b).map(i => clean(toks[i])).join(", ") };
    };
    const draw = () => {
      const c = build();
      sh.set(`<div class="vr-tabs"><button class="vr-tab ${mode === "lacuna" ? "on" : ""}" data-m="lacuna">Lacuna</button><button class="vr-tab ${mode === "explique" ? "on" : ""}" data-m="explique">Explique</button></div>
        ${mode === "lacuna" ? `<p class="vr-hint">Toque nas palavras que vão sumir (números e termos-chave primeiro).</p><div class="vr-lib-words">${toks.map((t, i) => wIdx.includes(i) ? `<button class="vr-lib-w ${hide.has(i) ? "on" : ""}" data-w="${i}">${esc(t)}</button>` : "").join("")}</div>` : `<p class="vr-hint">A carta pede para explicar o trecho com suas palavras (efeito Feynman).</p>`}
        <div class="vr-lib-prev"><div class="vr-a-lbl">Pergunta</div><p>${esc(c.q)}</p><div class="vr-a-lbl">Resposta</div><p>${esc(c.a)}</p></div>
        <label class="vr-f"><span>Assunto</span><input data-tag maxlength="60" value="${esc(sc.title.slice(0, 60))}"></label>
        <div class="vr-row end"><button class="vr-btn ghost" data-close>Cancelar</button><button class="vr-btn" data-save>Criar carta</button></div>`);
      sh.body.querySelectorAll("[data-m]").forEach(b => b.onclick = () => { mode = b.dataset.m; draw(); });
      sh.body.querySelectorAll("[data-w]").forEach(b => b.onclick = () => { const i = +b.dataset.w; if (hide.has(i)) hide.delete(i); else hide.add(i); draw(); });
      sh.body.querySelector("[data-save]").onclick = () => {
        if (mode === "lacuna" && !hide.size) { VR.toast("Escolha ao menos uma palavra para esconder."); return; }
        const cc = build(), tag = sh.body.querySelector("[data-tag]").value.trim() || sc.title.slice(0, 40);
        const card = VR.Cards ? VR.Cards.add({ q: cc.q, a: cc.a, tag, src: "pergaminho" }) : null;
        sc.hl = sc.hl || []; sc.hl.push({ txt: passage.slice(0, 300), ts: Date.now(), card: card ? card.id : "" }); save();
        sfx("ok"); VR.toast("Runa gravada: virou carta no grimório.", "ok"); sh.close(true); if (done) done();
      };
    };
    draw();
  }
  function ceRound(sc, text) {
    const items = makeCE(text, 8, (U.hash(sc.id) + (sc.rounds || 0) * 7919) >>> 0);
    const area = sc.area || "estudo";
    const sh = VR.sheet({ title: "Certo ou Errado", eyebrow: sc.title, cls: "vr-lib-ce", onClose: () => refresh() });
    if (items.length < 3) {
      const first = sentences(text).slice(0, 3).join(" ") || text.slice(0, 400);
      VR.recall(sh.body, { q: "Este texto não deu frases boas para Certo/Errado. Diga com suas palavras: qual é a ideia principal?", a: first, tag: sc.title, explain: true }).then(r => {
        const first2 = !sc.rewarded, xp = r.g > 0 ? (first2 ? 15 + 5 * r.g : 3 * r.g) : 0;
        const res = VR.reward({ area, kind: "pergaminho", txt: `Pergaminho: “${sc.title}”`, xp, gold: Math.round(xp / 4), units: { questions: 1, correct: r.g > 0 ? 1 : 0 } });
        sc.rewarded = true; sc.rounds = (sc.rounds || 0) + 1; save();
        sh.set(`<div class="vr-result ${r.g ? "ok" : "miss"}"><div class="vr-res-ic">${r.g ? "✦" : "!"}</div><h3>${r.g ? "Lembrou." : "Ainda não."}</h3><p>${res.xp ? "+" + res.xp + " XP" : "Sem XP desta vez."}</p><button class="vr-btn wide" data-close>Fechar</button></div>`);
      });
      return;
    }
    let i = 0, conf = 75, net = 0; const ans = [];
    const head = () => `<div class="vr-row between vr-lib-cehead"><span class="vr-mono">Item ${Math.min(i + 1, items.length)}/${items.length}</span><span class="vr-mono">Líquido <b class="${net > 0 ? "vr-lib-pos" : net < 0 ? "vr-lib-neg" : ""}">${net > 0 ? "+" : ""}${net}</b></span></div>`;
    const item = () => {
      const it = items[i];
      sh.set(`${head()}<p class="vr-q vr-lib-ceq">${esc(it.txt)}</p>
        <div class="vr-lib-conf"><span class="vr-mono">Certeza</span>${[50, 75, 90].map(c => `<button class="vr-chip ${conf === c ? "on" : ""}" data-cf="${c}">${c}%</button>`).join("")}</div>
        <div class="vr-lib-ceb"><button class="vr-btn" data-a="C">Certo</button><button class="vr-btn danger" data-a="E">Errado</button><button class="vr-btn ghost" data-a="B">Em branco</button></div>
        <p class="vr-hint">Na dúvida real, deixar em branco vale 0. Errar custa 1.</p>`);
      sh.body.querySelectorAll("[data-cf]").forEach(b => b.onclick = () => { conf = +b.dataset.cf; sh.body.querySelectorAll("[data-cf]").forEach(x => x.classList.toggle("on", x === b)); });
      sh.body.querySelectorAll("[data-a]").forEach(b => b.onclick = () => answer(b.dataset.a));
    };
    const answer = a => {
      const it = items[i], right = (a === "C" && it.ok) || (a === "E" && !it.ok), pts = a === "B" ? 0 : right ? 1 : -1;
      net += pts; ans.push({ a, conf, right, pts }); sfx(pts > 0 ? "ok" : pts < 0 ? "erro" : "click");
      sh.set(`${head()}<p class="vr-q vr-lib-ceq">${esc(it.txt)}</p>
        <div class="vr-lib-cefb ${pts > 0 ? "ok" : pts < 0 ? "bad" : ""}"><b>${pts > 0 ? "+1 · acertou" : pts < 0 ? "−1 · errou" : "0 · em branco"}</b> · gabarito: <b>${it.ok ? "CERTO" : "ERRADO"}</b>
        ${it.ok ? "" : `<p class="vr-lib-orig"><span class="vr-a-lbl">Original</span>${esc(it.orig)}</p><p class="vr-hint">${esc(it.why)}</p>`}</div>
        <button class="vr-btn wide" data-next>${i + 1 < items.length ? "Próximo" : "Ver resultado"}</button>`);
      sh.body.querySelector("[data-next]").onclick = () => { i++; if (i < items.length) item(); else end(); };
    };
    const end = () => {
      const answered = ans.filter(x => x.a !== "B"), rights = answered.filter(x => x.right).length, wrongs = answered.length - rights, blanks = ans.length - answered.length;
      const first = !sc.rewarded;
      const xp = first ? 15 + 3 * Math.max(0, net) + Math.min(15, Math.round((sc.words || 0) / 400)) : 2 * Math.max(0, net);
      const res = VR.reward({ area, kind: "pergaminho", txt: `Certo/Errado: “${sc.title}” (${net > 0 ? "+" : ""}${net})`, xp, gold: Math.round(xp / 4), units: { questions: answered.length, correct: rights } });
      sc.rewarded = true; sc.rounds = (sc.rounds || 0) + 1; sc.best = sc.rounds === 1 ? net : Math.max(sc.best || 0, net); sc.lastNet = net; save();
      const cal = [50, 75, 90].map(c => { const g = answered.filter(x => x.conf === c); return g.length ? `<div><b>${Math.round(g.filter(x => x.right).length / g.length * 100)}%</b><small>acerto quando apostou ${c}%</small></div>` : ""; }).join("");
      const wrongItems = items.filter((it, k) => ans[k] && ans[k].pts < 0);
      sh.set(`<div class="vr-result ${net > 0 ? "ok" : "miss"}"><div class="vr-res-ic">${net > 0 ? "✦" : "!"}</div><h3>Líquido ${net > 0 ? "+" : ""}${net}</h3>
          <p>${rights} certa${rights !== 1 ? "s" : ""} · ${wrongs} errada${wrongs !== 1 ? "s" : ""} · ${blanks} em branco${res.xp ? ` · +${res.xp} XP` : ""}</p></div>
        ${cal ? `<h3 class="vr-h3">Calibragem</h3><div class="vr-stats sm">${cal}</div><p class="vr-hint">Se você acerta menos do que aposta, deixe mais em branco na prova.</p>` : ""}
        ${wrongItems.length ? `<button class="vr-btn ghost wide" data-wc>Virar cartas dos ${wrongItems.length} erros</button>` : ""}
        <button class="vr-btn wide" data-close>Fechar</button>`);
      const wc = sh.body.querySelector("[data-wc]");
      if (wc) wc.onclick = () => { let n = 0; wrongItems.forEach(it => { if (VR.Cards && VR.Cards.add({ q: `Certo ou errado? ${it.txt}`, a: it.ok ? "CERTO." : `ERRADO. Original: ${it.orig}`, tag: sc.title.slice(0, 40), src: "pergaminho" })) n++; }); wc.disabled = true; VR.toast(n + " carta(s) criada(s)."); };
    };
    item();
  }

  /* =====================================================================
     VISÕES (áudio/vídeo)
     ===================================================================== */
  function renderVisions(pane) {
    const L = st(), list = L.visions.slice().sort((a, b) => (b.last || b.created) - (a.last || a.created));
    pane.innerHTML = `<p class="vr-hint">Resumo em áudio ou vídeo (NotebookLM): baixe o arquivo e traga para o santuário. Toca aqui dentro; depois de 80% visto, vem a batalha de lembrança.</p>
      <div class="vr-row wrap"><label class="vr-btn vr-lib-file">Importar áudio ou vídeo<input type="file" data-file multiple accept="audio/*,video/*,.mp3,.m4a,.mp4,.webm,.wav,.ogg,.aac"></label><span class="vr-mono" data-prog></span></div>
      <div class="vr-clist vr-lib-list">${list.map(v => `<div class="vr-cc vr-lib-item vr-lib-vrow" data-v="${v.id}"><div><b><span class="vr-lib-kind">${v.kind === "video" ? "▶ vídeo" : "♪ áudio"}</span> ${esc(v.title)}</b>
          <small>${v.dur ? fmtT(v.dur) + " · " : ""}${fmtBytes(v.size)} · visto ${v.seenPct || 0}%${v.bm.length ? ` · ${v.bm.length} marcaç${v.bm.length > 1 ? "ões" : "ão"}` : ""}${v.battles ? ` · ${v.battles} batalha${v.battles > 1 ? "s" : ""}` : ""}</small>
          <div class="vr-bar thin me"><i style="width:${v.seenPct || 0}%"></i></div></div>
          <span class="vr-row">${(v.seenPct || 0) >= 80 ? `<span class="vr-pill ok">batalha</span>` : ""}<button class="vr-btn sm" data-play>${v.kind === "video" ? "Assistir" : "Ouvir"}</button></span><button class="vr-x sm" data-del title="Apagar">✕</button></div>`).join("") || `<p class="vr-empty">Nenhuma visão ainda. Formatos: mp3, m4a, mp4, webm, wav.</p>`}</div>`;
    idbBanner(pane);
    const byId = el => L.visions.find(v => v.id === el.closest("[data-v]").dataset.v);
    pane.querySelectorAll("[data-play]").forEach(x => x.onclick = () => openVision(byId(x)));
    pane.querySelectorAll("[data-del]").forEach(x => x.onclick = async () => {
      const v = byId(x); if (!(await VR.confirm("Apagar visão?", `“${esc(v.title)}” e o arquivo saem deste aparelho.`, "Apagar"))) return;
      await VR.Media.del(v.mediaId); L.visions = L.visions.filter(y => y !== v); save(); refresh();
    });
    const prog = pane.querySelector("[data-prog]");
    pane.querySelector("[data-file]").onchange = async e => {
      const files = [...(e.target.files || [])]; if (!files.length) return;
      let ok = 0, last = null;
      for (let k = 0; k < files.length; k++) {
        const f = files[k], kind = kindOf(f.type, f.name);
        if (kind !== "audio" && kind !== "video") { VR.toast(`“${esc(f.name)}” não é áudio nem vídeo.`); continue; }
        prog.textContent = `Guardando ${k + 1}/${files.length} (${fmtBytes(f.size)})…`;
        try {
          const id = await VR.Media.put(f, { kind, title: baseName(f.name) });
          last = { id: "v" + U.uid(), mediaId: id, title: baseName(f.name).slice(0, 120) || "Visão", kind, mime: f.type, size: f.size, dur: 0, pos: 0, rate: 1, seen: "", seenPct: 0, bm: [], seenRewarded: false, battles: 0, lastBattle: "", recalls: [], area: "estudo", created: Date.now(), last: 0 };
          L.visions.push(last); ok++;
        } catch (er) { prog.textContent = "Não consegui guardar: " + (er && er.message || er); VR.toast("Armazenamento interno indisponível ou cheio.", "warn"); }
      }
      save();
      if (ok) { sfx("ok"); VR.toast(`${ok} visão(ões) no santuário.`, "ok"); refresh(); if (ok === 1 && last) openVision(last); }
    };
  }
  function drawMedit(cv, t, playing) {
    const g = cv.getContext("2d"), W = cv.width, H = cv.height; g.imageSmoothingEnabled = false;
    g.fillStyle = "#0b1120"; g.fillRect(0, 0, W, H);
    g.fillStyle = "rgba(32,43,66,.75)";
    for (let y = 0; y < H * 0.72; y += 18) { const off = (y / 18) % 2 ? 18 : 0; for (let x = -off; x < W; x += 36) g.fillRect(x + 1, y + 1, 34, 16); }
    g.fillStyle = "#141c2e"; g.fillRect(0, H * 0.72, W, H * 0.28);
    const cx = W / 2, fy = H * 0.84, pulse = playing && !reduce() ? (Math.sin(t * 2.2) + 1) / 2 : 0.4;
    const gr = g.createRadialGradient(cx, fy - 40, 4, cx, fy - 40, 120);
    gr.addColorStop(0, `rgba(88,220,203,${0.25 + pulse * 0.25})`); gr.addColorStop(1, "rgba(88,220,203,0)");
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    g.strokeStyle = `rgba(88,220,203,${0.45 + pulse * 0.4})`; g.lineWidth = 2;
    g.beginPath(); g.ellipse(cx, fy, 70 + pulse * 8, 16 + pulse * 2, 0, 0, Math.PI * 2); g.stroke();
    g.beginPath(); g.ellipse(cx, fy, 50, 11, 0, 0, Math.PI * 2); g.stroke();
    if (playing && !reduce()) {
      g.font = "16px serif"; g.textAlign = "center"; const R = ["ᚱ", "ᛗ", "ᚨ", "ᛟ", "ᛉ", "ᚹ"];
      for (let k = 0; k < 6; k++) { const p = (t * 0.25 + k / 6) % 1; g.fillStyle = `rgba(243,201,105,${(1 - p) * 0.8})`; g.fillText(R[k], cx + Math.sin(k * 2.1 + t) * 70, fy - 10 - p * 130); }
    }
    for (const tx of [30, W - 30]) { g.fillStyle = "#3a2a1a"; g.fillRect(tx - 3, 40, 6, 26); g.fillStyle = `rgba(243,160,80,${0.7 + Math.sin(t * 9 + tx) * 0.2})`; g.fillRect(tx - 5, 30, 10, 12); }
    if (VR.drawLPC) VR.drawLPC(g, "hero", 0, 0, cx, fy + 2, 56);
  }
  async function openVision(v) {
    if (!v) return;
    const isV = v.kind === "video";
    v.last = Date.now(); save();
    const sh = VR.sheet({ title: esc(v.title), eyebrow: isV ? "Visão · vídeo" : "Visão · áudio", cls: "full vr-lib-vis", onClose: () => refresh() });
    sh.set(`<div class="vr-lib-frame ${isV ? "video" : "audio"}">
        ${isV ? `<video data-m playsinline preload="metadata"></video>` : `<canvas class="vr-lib-medit" width="360" height="210" data-cv></canvas><audio data-m preload="metadata"></audio>`}</div>
      <div class="vr-lib-ctrl">
        <input type="range" class="vr-lib-seek" data-seek min="0" max="1000" value="0" aria-label="Posição">
        <div class="vr-row between"><span class="vr-mono" data-time>0:00 / --:--</span><span class="vr-mono" data-seen>visto ${v.seenPct || 0}%</span></div>
        <div class="vr-row center"><button class="vr-btn ghost sm" data-jb>−10s</button><button class="vr-btn vr-lib-playb" data-play>Tocar</button><button class="vr-btn ghost sm" data-jf>+10s</button></div>
        <div class="vr-row center vr-lib-speeds">${[1, 1.25, 1.5, 2].map(r => `<button class="vr-chip ${(v.rate || 1) === r ? "on" : ""}" data-rate="${r}">${String(r).replace(".", ",")}×</button>`).join("")}</div>
      </div>
      <div class="vr-lib-gate" data-gate></div>
      <h3 class="vr-h3">Marcações</h3>
      <div class="vr-row"><input class="vr-in" data-bn maxlength="220" placeholder="O que foi dito aqui? (vira resposta de carta)"><button class="vr-btn sm" data-bm>Marcar</button></div>
      <div class="vr-clist vr-lib-bms" data-bms></div>`);
    const q = k => sh.body.querySelector(k), m = q("[data-m]"), seek = q("[data-seek]"), tEl = q("[data-time]"), seenEl = q("[data-seen]"), playB = q("[data-play]"), cv = q("[data-cv]");
    const src = await VR.Media.url(v.mediaId);
    if (!sh.el.isConnected) return;
    if (!src) q(".vr-lib-frame").insertAdjacentHTML("afterend", `<p class="vr-hint bad">O arquivo desta visão não está neste aparelho (ou o armazenamento interno falhou). Importe de novo.</p>`);
    else m.src = src;
    let bits = null, nsec = 0, last = null, raf = 0, lastSave = 0;
    const ensureBits = () => { if (!bits && isFinite(m.duration) && m.duration > 0) { nsec = Math.max(1, Math.ceil(m.duration)); bits = U.unb64(v.seen, Math.ceil(nsec / 8)); } };
    const mark = (a, b) => { ensureBits(); if (!bits) return; for (let s = Math.max(0, Math.floor(a)); s <= Math.min(nsec - 1, Math.floor(b)); s++) bits[s >> 3] |= 1 << (s & 7); };
    const pct = () => { if (!bits) return v.seenPct || 0; let c = 0; for (let s = 0; s < nsec; s++) if (bits[s >> 3] & (1 << (s & 7))) c++; return Math.round(c / nsec * 100); };
    const persist = () => { if (bits) v.seen = U.b64(bits); v.pos = m.currentTime || 0; save(); };
    const paint = now => { if (!cv || !cv.isConnected) return; drawMedit(cv, (now || performance.now()) / 1000, !m.paused); if (!m.paused && !reduce()) raf = requestAnimationFrame(paint); };
    if (cv) { paint(); if (VR.sprite && !VR.sprite("hero").ready) { let n = 0; const pt = setInterval(() => { if (!cv.isConnected || VR.sprite("hero").ready || ++n > 40) { clearInterval(pt); if (cv.isConnected && m.paused) paint(); } }, 150); } }
    const ui = () => {
      const d = isFinite(m.duration) ? m.duration : 0;
      tEl.textContent = `${fmtT(m.currentTime)} / ${d ? fmtT(d) : "--:--"}`;
      if (d && !seek._drag) seek.value = Math.round(m.currentTime / d * 1000);
      seenEl.textContent = `visto ${v.seenPct || 0}%`;
      playB.textContent = m.paused ? (m.ended ? "De novo" : "Tocar") : "Pausar";
    };
    const check = () => {
      const p = pct(); if (p > (v.seenPct || 0)) v.seenPct = p;
      if ((v.seenPct || 0) >= 80 && !v.seenRewarded) {
        v.seenRewarded = true; persist();
        const mins = Math.max(1, Math.round((v.dur || m.duration || 60) / 60));
        VR.reward({ area: v.area || "estudo", kind: "visao", txt: `Visão: “${v.title}”`, xp: U.clamp(4 + Math.round(mins / 2), 4, 15), small: true, units: {} });
        VR.emit("media:seen", { m: v });
        sfx("brilho"); VR.toast("Batalha de lembrança liberada.", "ok"); gate();
      }
    };
    m.addEventListener("loadedmetadata", () => {
      if (isFinite(m.duration) && m.duration > 0) { v.dur = m.duration; ensureBits(); }
      if (v.pos > 1 && v.dur && v.pos < v.dur - 2) m.currentTime = v.pos;
      m.playbackRate = v.rate || 1; ui(); save();
    });
    m.addEventListener("play", () => { last = m.currentTime; cancelAnimationFrame(raf); if (cv) raf = requestAnimationFrame(paint); ui(); });
    m.addEventListener("pause", () => { ui(); persist(); if (cv) paint(); });
    m.addEventListener("seeking", () => { last = null; });
    m.addEventListener("seeked", () => { last = m.currentTime; ui(); });
    m.addEventListener("timeupdate", () => {
      const t = m.currentTime;
      if (!m.paused && !m.seeking && last != null) { const d = t - last; if (d >= 0 && d < 3 * (m.playbackRate || 1) + 1) mark(last, t); }
      last = t; ui(); check();
      if (Date.now() - lastSave > 4000) { lastSave = Date.now(); persist(); }
    });
    m.addEventListener("ended", () => { ensureBits(); if (last != null) mark(last, nsec); check(); persist(); ui(); });
    m.addEventListener("error", () => { if (m.getAttribute("src")) q(".vr-lib-frame").classList.add("err"); });
    playB.onclick = () => { if (m.paused) { const p = m.play(); if (p && p.catch) p.catch(() => VR.toast("Este aparelho não conseguiu tocar esse formato.", "warn")); } else m.pause(); };
    q("[data-jb]").onclick = () => { m.currentTime = Math.max(0, m.currentTime - 10); };
    q("[data-jf]").onclick = () => { m.currentTime = Math.min(m.duration || 0, m.currentTime + 10); };
    seek.addEventListener("input", () => { seek._drag = true; const d = m.duration; if (isFinite(d)) tEl.textContent = `${fmtT(seek.value / 1000 * d)} / ${fmtT(d)}`; });
    seek.addEventListener("change", () => { seek._drag = false; const d = m.duration; if (isFinite(d)) m.currentTime = seek.value / 1000 * d; });
    sh.body.querySelectorAll("[data-rate]").forEach(b => b.onclick = () => { v.rate = +b.dataset.rate; m.playbackRate = v.rate; save(); sh.body.querySelectorAll("[data-rate]").forEach(x => x.classList.toggle("on", x === b)); });
    const bmList = () => {
      const box = q("[data-bms]");
      box.innerHTML = v.bm.map((b, k) => `<div class="vr-cc vr-lib-bm" data-k="${k}"><div><button class="vr-lib-ts" data-to>${fmtT(b.t)}</button><input class="vr-in" data-bmn maxlength="220" value="${esc(b.note)}" placeholder="Escreva o que foi dito"></div><button class="vr-btn sm ghost" data-bc ${b.card ? "disabled" : ""}>${b.card ? "carta ✓" : "Carta"}</button><button class="vr-x sm" data-bx title="Apagar">✕</button></div>`).join("") || `<p class="vr-hint">Marque os momentos importantes. Cada marcação vira pergunta na batalha e pode virar carta.</p>`;
      const bk = el => v.bm[+el.closest("[data-k]").dataset.k];
      box.querySelectorAll("[data-to]").forEach(x => x.onclick = () => { m.currentTime = bk(x).t; });
      box.querySelectorAll("[data-bmn]").forEach(x => x.onchange = () => { bk(x).note = x.value.trim(); save(); });
      box.querySelectorAll("[data-bx]").forEach(x => x.onclick = () => { v.bm.splice(+x.closest("[data-k]").dataset.k, 1); save(); bmList(); gate(); });
      box.querySelectorAll("[data-bc]").forEach(x => x.onclick = () => {
        const b = bk(x); if (!b.note) { VR.toast("Escreva a nota primeiro: ela é a resposta da carta."); return; }
        const c = VR.Cards && VR.Cards.add({ q: `“${v.title}” (${fmtT(b.t)}): o que foi dito aqui?`, a: b.note, tag: v.title.slice(0, 40), src: "visao" });
        if (c) { b.card = c.id; save(); VR.toast("Virou carta."); bmList(); }
      });
    };
    q("[data-bm]").onclick = () => {
      const inp = q("[data-bn]"), t = m.currentTime || 0;
      v.bm.push({ t, note: inp.value.trim(), ts: Date.now() }); v.bm.sort((a, b) => a.t - b.t); inp.value = ""; save(); sfx("tick"); bmList(); gate();
      VR.toast(`Marcado em ${fmtT(t)}.`);
    };
    q("[data-bn]").addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); q("[data-bm]").click(); } });
    const gate = () => {
      const g = q("[data-gate]"), open = (v.seenPct || 0) >= 80 || v.seenRewarded, nb = v.bm.filter(b => b.note).length;
      g.className = "vr-lib-gate" + (open ? " open" : "");
      g.innerHTML = open
        ? `<img src="${bossSrc("spectre")}" alt=""><div><b>Batalha de lembrança</b><small>3 perguntas de memória${nb ? ` + ${Math.min(2, nb)} das suas marcações` : ""}. Sem consultar.${v.lastBattle === U.dk() ? " (Hoje já valeu XP: agora é treino.)" : ""}</small></div><button class="vr-btn sm" data-battle>Enfrentar</button>`
        : `<img src="${bossSrc("spectre")}" alt=""><div><b>Batalha de lembrança</b><small>Abre com 80% visto (agora ${v.seenPct || 0}%). Pular não conta.</small><div class="vr-bar thin foe"><i style="width:${Math.min(100, (v.seenPct || 0) / 0.8)}%"></i></div></div>`;
      const bt = g.querySelector("[data-battle]"); if (bt) bt.onclick = () => { m.pause(); memoryBattle(v); };
    };
    bmList(); gate(); ui();
    onGone(sh, () => { cancelAnimationFrame(raf); try { persist(); m.pause(); m.removeAttribute("src"); m.load(); } catch (e) {} VR.Media.release(v.mediaId); });
  }
  function memoryBattle(v) {
    const dk = U.dk(), bms = (v.bm || []).filter(b => b.note && b.note.trim());
    const notes = bms.length ? "Suas marcações:\n" + bms.map(b => fmtT(b.t) + " — " + b.note).join("\n") : "";
    const P = ["Qual foi a ideia principal?", "Cite 2 detalhes ou números que apareceram.", "Como isso cai numa questão de prova?"]
      .map(q => ({ q, a: notes || "(Sem marcações. Compare com o que você lembra e avalie com honestidade.)", base: true }));
    U.shuffle(bms).slice(0, 2).forEach(b => P.push({ q: `Aos ${fmtT(b.t)} você marcou um trecho. O que foi dito ali?`, a: b.note }));
    const sh = VR.sheet({ title: "Batalha de lembrança", eyebrow: v.title, cls: "vr-lib-bat", onClose: () => refresh() });
    sh.set(`<div class="vr-lib-foe"><img src="${bossSrc("spectre")}" alt=""><div><b>Esquecimento</b><small class="vr-mono">só a lembrança causa dano</small><div class="vr-bar foe"><i data-hp style="width:100%"></i></div></div></div><div data-box></div>`);
    const box = sh.body.querySelector("[data-box]"), hp = sh.body.querySelector("[data-hp]");
    let k = 0, sumG = 0; const out = [];
    const next = () => {
      if (!sh.el.isConnected) return;
      if (k >= P.length) return end();
      const p = P[k];
      VR.recall(box, { q: p.q, a: p.a, tag: v.title.slice(0, 40), explain: !!p.base }).then(r => {
        sumG += r.g; out.push({ q: p.q, typed: r.typed || "", g: r.g, base: p.base });
        hp.style.width = Math.max(0, 100 - sumG / (2 * P.length) * 100) + "%";
        sfx(r.g ? "golpe" : "erro"); k++; next();
      });
    };
    const end = () => {
      const hits = out.filter(o => o.g > 0).length, first = !v.battles, can = v.lastBattle !== dk;
      const xp = !can ? 0 : first ? 15 + 5 * sumG : 8 + 3 * sumG;
      const mins = Math.max(1, Math.round((v.dur || 60) / 60));
      let res = null;
      if (can) res = VR.reward({ area: v.area || "estudo", kind: "lembranca", txt: `Batalha de lembrança: “${v.title}”`, xp, gold: Math.round(xp / 4), units: { minutes: mins, questions: P.length, correct: hits } });
      v.battles = (v.battles || 0) + 1; v.lastBattle = dk;
      v.recalls = [{ ts: Date.now(), items: out }].concat(v.recalls || []).slice(0, 5); save();
      const won = sumG >= P.length;
      if (won) sfx("nivel");
      sh.set(`<div class="vr-result ${won ? "ok" : "miss"}"><div class="vr-res-ic">${won ? "✦" : "!"}</div><h3>${won ? "O Esquecimento recuou." : "Parte ficou no escuro."}</h3>
          <p>${hits}/${P.length} lembradas${res && res.xp ? ` · +${res.xp} XP` : can ? "" : " · treino (o XP desta visão hoje já foi)"}. ${won ? "" : "Reveja o trecho marcado e volte amanhã."}</p></div>
        ${out.some(o => o.base && o.typed) ? `<button class="vr-btn ghost wide" data-rc>Guardar minhas respostas como cartas</button>` : ""}
        <button class="vr-btn wide" data-close>Fechar</button>`);
      const rc = sh.body.querySelector("[data-rc]");
      if (rc) rc.onclick = () => { let n = 0; out.filter(o => o.base && o.typed).forEach(o => { if (VR.Cards && VR.Cards.add({ q: `“${v.title}”: ${o.q}`, a: o.typed, tag: v.title.slice(0, 40), src: "visao" })) n++; }); rc.disabled = true; VR.toast(n + " carta(s) criada(s)."); };
    };
    next();
  }

  /* =====================================================================
     VITRAIS (slides, imagens, quadrinhos)
     ===================================================================== */
  const VK = { slides: "Slides", imagens: "Imagens", quadrinho: "Quadrinho" };
  function scenesOf(vid) { const S = st().scenes; return Object.keys(S).filter(k => S[k] === vid).map(Number); }
  function renderVitrais(pane) {
    const L = st(), list = L.vitrais.slice().sort((a, b) => b.created - a.created);
    pane.innerHTML = `<p class="vr-hint">Slides (PDF), infográficos, mapas mentais e quadrinhos. Esconda partes e tente lembrar; quadrinhos podem virar cena antes do chefe de um reino.</p>
      <div class="vr-row"><button class="vr-btn" data-new>Importar vitral</button></div>
      <div class="vr-lib-grid">${list.map(vt => { const sc = scenesOf(vt.id), occ = Object.values(vt.occ || {}).reduce((a, r) => a + r.length, 0); return `<div class="vr-lib-vt" data-vt="${vt.id}"><button class="vr-lib-thumb" data-open><img data-thumb="${vt.pages[0] || ""}" alt=""><span class="vr-pill gold">${VK[vt.kind] || "Vitral"}</span></button>
        <div class="vr-lib-vtt"><b>${esc(vt.title)}</b><small>${vt.pages.length} pág.${occ ? ` · ${occ} parte${occ > 1 ? "s" : ""} escondida${occ > 1 ? "s" : ""}` : ""}${sc.length ? ` · cena: ${sc.map(k => esc(reinoName(k))).join(", ")}` : ""}</small></div><button class="vr-x sm" data-del title="Apagar">✕</button></div>`; }).join("") || `<p class="vr-empty">Nenhum vitral ainda.</p>`}</div>`;
    idbBanner(pane);
    pane.querySelectorAll("[data-thumb]").forEach(img => { const id = img.dataset.thumb; if (id) VR.Media.url(id).then(u => { if (u && img.isConnected) img.src = u; }); });
    const byId = el => L.vitrais.find(v => v.id === el.closest("[data-vt]").dataset.vt);
    pane.querySelector("[data-new]").onclick = () => newVitral();
    pane.querySelectorAll("[data-open]").forEach(x => x.onclick = () => openVitral(byId(x)));
    pane.querySelectorAll("[data-del]").forEach(x => x.onclick = async () => {
      const vt = byId(x); if (!(await VR.confirm("Apagar vitral?", `“${esc(vt.title)}” e as ${vt.pages.length} imagens saem deste aparelho.`, "Apagar"))) return;
      for (const id of vt.pages) await VR.Media.del(id);
      scenesOf(vt.id).forEach(k => delete L.scenes[k]);
      L.vitrais = L.vitrais.filter(y => y !== vt); save(); refresh();
    });
  }
  function newVitral() {
    const L = st();
    const sh = VR.sheet({ title: "Importar vitral", eyebrow: "Slides, imagens, quadrinhos", cls: "vr-lib-new" });
    sh.set(`<label class="vr-f"><span>Título</span><input data-ti maxlength="120" placeholder="Ex.: Slides — Inquérito policial"></label>
      <label class="vr-f"><span>Tipo</span><select data-k><option value="slides">Slides (PDF)</option><option value="imagens">Imagens: infográfico, mapa mental</option><option value="quadrinho">Quadrinho (cenas de história)</option></select></label>
      <div class="vr-row wrap"><label class="vr-btn vr-lib-file">Escolher PDF ou imagens<input type="file" data-file multiple accept=".pdf,application/pdf,image/png,image/jpeg,image/webp,image/gif"></label></div>
      <div class="vr-bar mid vr-lib-impbar" hidden data-bar><i style="width:0%"></i></div><p class="vr-mono" data-prog></p>
      <p class="vr-hint">PDF vira uma imagem por página (fica guardado neste aparelho).</p>`);
    const q = k => sh.body.querySelector(k), prog = q("[data-prog]"), bar = q("[data-bar]");
    const setP = (txt, f) => { prog.textContent = txt; if (f != null) { bar.hidden = false; bar.firstElementChild.style.width = Math.round(f * 100) + "%"; } };
    q("[data-file]").onchange = async e => {
      const files = [...(e.target.files || [])]; if (!files.length) return;
      if (!(await VR.Media.ok())) { setP("Armazenamento interno (IndexedDB) indisponível neste aparelho."); return; }
      const kind = q("[data-k]").value, title = (q("[data-ti]").value.trim() || baseName(files[0].name) || "Vitral").slice(0, 120);
      const vt = { id: "t" + U.uid(), title, kind, pages: [], occ: {}, practiced: {}, area: "estudo", created: Date.now() };
      q("[data-file]").disabled = true;
      try {
        for (let fi = 0; fi < files.length; fi++) {
          const f = files[fi], k = kindOf(f.type, f.name);
          if (k === "pdf") {
            setP("Abrindo PDF…", 0);
            const doc = await openPdf(f);
            for (let p = 1; p <= doc.numPages; p++) {
              if (!sh.el.isConnected) break;
              setP(`Pintando página ${p}/${doc.numPages}…`, (p - 1) / doc.numPages);
              const blob = await pdfPageBlob(doc, p);
              vt.pages.push(await VR.Media.put(blob, { kind: "page", title: `${title} · ${p}`, parent: vt.id, name: `${title}-${p}.webp` }));
            }
            try { doc.destroy(); } catch (er) {}
          } else if (k === "image") {
            setP(`Guardando imagem ${fi + 1}/${files.length}…`, fi / files.length);
            vt.pages.push(await VR.Media.put(f, { kind: "image", title: baseName(f.name), parent: vt.id }));
          }
        }
      } catch (er) { setP("Parou no meio: " + (er && er.message || er)); }
      if (!vt.pages.length) { setP("Nada importado. Use PDF, PNG, JPG ou WebP."); q("[data-file]").disabled = false; return; }
      L.vitrais.push(vt); save(); setP(`${vt.pages.length} página(s) prontas.`, 1); sfx("ok");
      sh.close(true); refresh(); openVitral(vt);
    };
  }
  function openVitral(vt, start) {
    if (!vt) return;
    let i = U.clamp(start || 0, 0, vt.pages.length - 1), mode = "ver", prac = null;
    const sh = VR.sheet({ title: esc(vt.title), eyebrow: "Vitral · " + (VK[vt.kind] || ""), cls: "full vr-lib-viewer", onClose: () => refresh() });
    const used = new Set();
    const kd = e => { if (!sh.el.isConnected || !isTop(sh)) return; if (e.target.closest && e.target.closest("input,textarea,select")) return; if (mode === "praticar") return; if (e.key === "ArrowLeft") go(-1); else if (e.key === "ArrowRight") go(1); };
    window.addEventListener("keydown", kd);
    onGone(sh, () => { window.removeEventListener("keydown", kd); used.forEach(id => VR.Media.release(id)); });
    const go = d => { const n = U.clamp(i + d, 0, vt.pages.length - 1); if (n !== i) { i = n; mode = "ver"; prac = null; draw(); } };
    const draw = () => {
      const id = vt.pages[i];
      sh.set(`<div class="vr-lib-stage" data-stage><div class="vr-lib-imgbox ${mode}" data-box><img data-img alt="Página ${i + 1}" draggable="false"><div class="vr-lib-rects" data-rects></div></div></div>
        <div class="vr-row center vr-lib-nav"><button class="vr-btn ghost sm" data-prev ${i ? "" : "disabled"}>‹</button><span class="vr-mono">${i + 1} / ${vt.pages.length}</span><button class="vr-btn ghost sm" data-next ${i < vt.pages.length - 1 ? "" : "disabled"}>›</button></div>
        <div data-tools></div>`);
      const img = sh.body.querySelector("[data-img]");
      used.add(id); VR.Media.url(id).then(u => { if (u && img.isConnected) img.src = u; else if (!u && img.isConnected) img.alt = "Imagem não encontrada neste aparelho"; });
      sh.body.querySelector("[data-prev]").onclick = () => go(-1);
      sh.body.querySelector("[data-next]").onclick = () => go(1);
      drawRects(); tools(); bindBox();
      if (vt.pages[i + 1]) { used.add(vt.pages[i + 1]); VR.Media.url(vt.pages[i + 1]); }
    };
    const drawRects = () => {
      const id = vt.pages[i], rects = vt.occ[id] || [], box = sh.body.querySelector("[data-rects]");
      box.innerHTML = rects.map((r, k) => { const s = prac ? prac.state[k] : ""; return `<div class="vr-lib-occ ${mode} ${s || ""} ${prac && prac.cur === k ? "cur" : ""}" data-r="${k}" style="left:${r[0]}%;top:${r[1]}%;width:${r[2]}%;height:${r[3]}%"><span>${k + 1}</span></div>`; }).join("");
      box.querySelectorAll("[data-r]").forEach(el => el.onclick = e => {
        e.stopPropagation(); const k = +el.dataset.r;
        if (mode === "editar") { rects.splice(k, 1); vt.occ[id] = rects; save(); drawRects(); tools(); }
        else if (mode === "praticar" && !prac.state[k] && prac.cur == null) { prac.cur = k; prac.state[k] = "open"; drawRects(); tools(); }
      });
    };
    const tools = () => {
      const id = vt.pages[i], rects = vt.occ[id] || [], t = sh.body.querySelector("[data-tools]"), sc = scenesOf(vt.id);
      if (mode === "editar") {
        t.innerHTML = `<p class="vr-hint">Arraste sobre a imagem para cobrir uma parte. Toque num retângulo para apagar.</p><div class="vr-row end"><button class="vr-btn" data-done>Pronto (${rects.length})</button></div>`;
        t.querySelector("[data-done]").onclick = () => { mode = "ver"; draw(); };
      } else if (mode === "praticar") {
        const left = prac.state.filter(x => !x || x === "open").length, cur = prac.cur;
        if (cur != null && prac.state[cur] === "open") {
          t.innerHTML = `<p class="vr-hint">Parte ${cur + 1}: você lembrou o que estava aí?</p><div class="vr-row center"><button class="vr-btn danger" data-g="0">Não lembrei</button><button class="vr-btn" data-g="1">Lembrei</button></div>`;
          t.querySelectorAll("[data-g]").forEach(b => b.onclick = () => { prac.state[cur] = b.dataset.g === "1" ? "ok" : "miss"; prac.cur = null; sfx(b.dataset.g === "1" ? "ok" : "erro"); if (prac.state.every(x => x === "ok" || x === "miss")) finishPrac(); else { drawRects(); tools(); } });
        } else t.innerHTML = `<p class="vr-hint">Diga (ou pense) o que está escondido; depois toque na parte para revelar. Faltam ${left}.</p><div class="vr-row end"><button class="vr-btn ghost sm" data-stop>Parar</button></div>`;
        const stp = t.querySelector("[data-stop]"); if (stp) stp.onclick = () => { mode = "ver"; prac = null; draw(); };
      } else {
        t.innerHTML = `<div class="vr-row wrap center vr-lib-tools"><button class="vr-btn ghost sm" data-edit>Esconder partes${rects.length ? ` (${rects.length})` : ""}</button><button class="vr-btn sm" data-prac ${rects.length ? "" : "disabled"}>Praticar</button><button class="vr-btn ghost sm" data-scene>Cena antes do chefe…</button></div>
          ${sc.length ? `<p class="vr-hint ok">Cena antes do chefe de: ${sc.map(k => esc(reinoName(k))).join(", ")}.</p>` : vt.kind === "quadrinho" ? `<p class="vr-hint">Quadrinho: use como cena de história antes do chefe de um reino.</p>` : ""}
          ${vt.practiced[id] === U.dk() ? `<p class="vr-hint">Esta página já valeu XP hoje. Treinar de novo continua valendo para a memória.</p>` : ""}`;
        t.querySelector("[data-edit]").onclick = () => { mode = "editar"; draw(); };
        t.querySelector("[data-prac]").onclick = () => { mode = "praticar"; prac = { state: rects.map(() => ""), cur: null }; draw(); };
        t.querySelector("[data-scene]").onclick = () => scenePicker(vt).then(() => { if (sh.el.isConnected) tools(); });
      }
    };
    const finishPrac = () => {
      const id = vt.pages[i], n = prac.state.length, k = prac.state.filter(x => x === "ok").length;
      let res = null;
      if (vt.practiced[id] !== U.dk()) { vt.practiced[id] = U.dk(); res = VR.reward({ area: vt.area || "estudo", kind: "vitral", txt: `Vitral: “${vt.title}” p. ${i + 1} (${k}/${n})`, xp: Math.min(20, 4 + 2 * k), small: true, units: { questions: n, correct: k } }); }
      save(); drawRects();
      sh.body.querySelector("[data-tools]").innerHTML = `<div class="vr-result ${k === n ? "ok" : "miss"}"><div class="vr-res-ic">${k === n ? "✦" : "!"}</div><h3>${k}/${n} lembradas</h3><p>${res && res.xp ? "+" + res.xp + " XP" : "Treino registrado."}</p></div><div class="vr-row center"><button class="vr-btn ghost sm" data-again>De novo</button><button class="vr-btn sm" data-ok>Ok</button></div>`;
      sh.body.querySelector("[data-again]").onclick = () => { prac = { state: prac.state.map(() => ""), cur: null }; draw(); };
      sh.body.querySelector("[data-ok]").onclick = () => { mode = "ver"; prac = null; draw(); };
    };
    const bindBox = () => {
      const box = sh.body.querySelector("[data-box]"), stage = sh.body.querySelector("[data-stage]");
      let drag = null, sw = null;
      stage.addEventListener("pointerdown", e => { if (mode === "ver") sw = { x: e.clientX, y: e.clientY }; });
      stage.addEventListener("pointerup", e => { if (mode === "ver" && sw) { const dx = e.clientX - sw.x; if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(e.clientY - sw.y)) go(dx < 0 ? 1 : -1); } sw = null; });
      box.addEventListener("pointerdown", e => {
        if (mode !== "editar" || e.target.closest("[data-r]")) return;
        e.preventDefault(); const R = box.getBoundingClientRect(); if (!R.width) return;
        drag = { R, x: (e.clientX - R.left) / R.width * 100, y: (e.clientY - R.top) / R.height * 100, el: document.createElement("div") };
        drag.el.className = "vr-lib-occ editar new"; sh.body.querySelector("[data-rects]").appendChild(drag.el);
        try { box.setPointerCapture(e.pointerId); } catch (er) {}
      });
      box.addEventListener("pointermove", e => {
        if (!drag) return; const R = drag.R, x = U.clamp((e.clientX - R.left) / R.width * 100, 0, 100), y = U.clamp((e.clientY - R.top) / R.height * 100, 0, 100);
        drag.r = [Math.min(drag.x, x), Math.min(drag.y, y), Math.abs(x - drag.x), Math.abs(y - drag.y)];
        Object.assign(drag.el.style, { left: drag.r[0] + "%", top: drag.r[1] + "%", width: drag.r[2] + "%", height: drag.r[3] + "%" });
      });
      const up = () => {
        if (!drag) return; const r = drag.r; drag.el.remove(); drag = null;
        if (r && r[2] > 1.5 && r[3] > 1.5) { const id = vt.pages[i]; (vt.occ[id] = vt.occ[id] || []).push(r.map(v => Math.round(v * 10) / 10)); save(); sfx("tick"); }
        drawRects(); tools();
      };
      box.addEventListener("pointerup", up); box.addEventListener("pointercancel", up);
    };
    draw();
  }
  function scenePicker(vt) {
    return new Promise(res => {
      const L = st(), R = VR.REINOS || [];
      const sh = VR.sheet({ title: "Cena antes do chefe", eyebrow: vt.title, cls: "small vr-lib-scenep", onClose: () => res() });
      onGone(sh, () => res());
      const draw = () => {
        sh.set(`<p class="vr-hint">Antes de enfrentar o chefe do reino escolhido, as páginas deste vitral passam em tela cheia como cena de história.</p>
          <div class="vr-list">${R.map((r, k) => `<button class="vr-li ${L.scenes[k] === vt.id ? "on" : ""}" data-k="${k}"><span>${esc(r.name)}</span><small>${L.scenes[k] === vt.id ? "esta cena ✓" : L.scenes[k] ? "outra cena" : ""}</small></button>`).join("") || `<p class="vr-empty">Reinos indisponíveis.</p>`}</div>
          <div class="vr-row end"><button class="vr-btn ghost sm" data-prev>Ver a cena</button><button class="vr-btn sm" data-close>Pronto</button></div>`);
        sh.body.querySelectorAll("[data-k]").forEach(b => b.onclick = () => { const k = +b.dataset.k; if (L.scenes[k] === vt.id) delete L.scenes[k]; else L.scenes[k] = vt.id; save(); sfx("click"); draw(); });
        sh.body.querySelector("[data-prev]").onclick = () => playPages(vt.pages, vt.title);
      };
      draw();
    });
  }
  function sceneFor(k) {
    const L = st(), id = L.scenes[k]; if (!id) return [];
    const vt = L.vitrais.find(v => v.id === id); if (!vt) return [];
    return vt.pages.filter(m => L.media[m]);
  }
  function playPages(ids, caption) {
    if (!ids || !ids.length) return Promise.resolve(false);
    return new Promise(res => {
      const el = document.createElement("div"); el.className = "vr-lib-scene";
      el.innerHTML = `<img data-img alt="" draggable="false"><div class="vr-lib-scene-h"><span class="vr-eyebrow"><i></i>${esc(caption || "Cena")}</span><span class="vr-mono" data-n></span><button class="vr-btn ghost sm" data-skip>Pular</button></div><p class="vr-lib-scene-tap vr-mono">toque para continuar</p>`;
      document.body.appendChild(el);
      const img = el.querySelector("[data-img]"), nEl = el.querySelector("[data-n]");
      let i = 0, over = false;
      const show = async () => { nEl.textContent = `${i + 1}/${ids.length}`; img.classList.remove("on"); const u = await VR.Media.url(ids[i]); if (over) return; if (u) { img.src = u; requestAnimationFrame(() => img.classList.add("on")); } else next(); if (ids[i + 1]) VR.Media.url(ids[i + 1]); };
      const end = () => { if (over) return; over = true; window.removeEventListener("keydown", kd, true); el.classList.add("out"); setTimeout(() => el.remove(), 220); res(true); };
      const next = () => { if (over) return; if (++i >= ids.length) end(); else { sfx("tick"); show(); } };
      el.addEventListener("click", e => { if (e.target.closest("[data-skip]")) end(); else next(); });
      const kd = e => { if (["ArrowRight", " ", "Enter"].includes(e.key)) { e.preventDefault(); e.stopPropagation(); next(); } else if (e.key === "Escape") { e.stopPropagation(); end(); } };
      window.addEventListener("keydown", kd, true);
      requestAnimationFrame(() => el.classList.add("in"));
      show();
    });
  }
  const playScene = k => playPages(sceneFor(k), reinoName(k) + " · cena");

  /* =====================================================================
     DECORAR (torre de versos)
     ===================================================================== */
  function splitLines(text) {
    const out = [];
    String(text).replace(/\r/g, "").split("\n").map(l => l.trim()).filter(Boolean).forEach(l => {
      if (l.length <= 140) { out.push(l); return; }
      const ss = l.split(/(?<=[.;:!?])\s+/); let cur = "";
      ss.forEach(s => { if ((cur + " " + s).trim().split(" ").length > 16 && cur) { out.push(cur.trim()); cur = s; } else cur = (cur + " " + s).trim(); });
      if (cur) cur.split(" ").reduce((acc, w) => { const last = acc[acc.length - 1]; if (!last || last.split(" ").length >= 16) acc.push(w); else acc[acc.length - 1] = last + " " + w; return acc; }, []).forEach(x => out.push(x));
    });
    return out.slice(0, 400);
  }
  const CLASSICS = [
    { title: "Soneto de Fidelidade", author: "Vinicius de Moraes", text: "De tudo, ao meu amor serei atento\nAntes, e com tal zelo, e sempre, e tanto\nQue mesmo em face do maior encanto\nDele se encante mais meu pensamento.\nQuero vivê-lo em cada vão momento\nE em seu louvor hei de espalhar meu canto\nE rir meu riso e derramar meu pranto\nAo seu pesar ou seu contentamento.\nE assim, quando mais tarde me procure\nQuem sabe a morte, angústia de quem vive\nQuem sabe a solidão, fim de quem ama\nEu possa me dizer do amor (que tive):\nQue não seja imortal, posto que é chama\nMas que seja infinito enquanto dure." },
    { title: "Mar Português", author: "Fernando Pessoa", text: "Ó mar salgado, quanto do teu sal\nSão lágrimas de Portugal!\nPor te cruzarmos, quantas mães choraram,\nQuantos filhos em vão rezaram!\nQuantas noivas ficaram por casar\nPara que fosses nosso, ó mar!\nValeu a pena? Tudo vale a pena\nSe a alma não é pequena.\nQuem quer passar além do Bojador\nTem que passar além da dor.\nDeus ao mar o perigo e o abismo deu,\nMas nele é que espelhou o céu." },
    { title: "CF/88, art. 5º, caput", author: "Constituição", text: "Todos são iguais perante a lei,\nsem distinção de qualquer natureza,\ngarantindo-se aos brasileiros e aos estrangeiros residentes no País\na inviolabilidade do direito à vida, à liberdade, à igualdade,\nà segurança e à propriedade, nos termos seguintes:" }
  ];
  function addPoem(o) {
    const lines = splitLines(o.text); if (!lines.length) return null;
    const p = { id: "p" + U.uid(), title: (o.title || lines[0]).slice(0, 120), author: o.author || "", text: String(o.text).slice(0, 30000), lines, floor: 0, best: 0, hint: true, done: 0, lastDone: "", recits: 0, created: Date.now(), last: 0, dojo: o.dojo || "" };
    st().poems.push(p); save(); return p;
  }
  const poemOpt = p => ({ F: p.lines.length, pos: Math.min(p.floor, p.lines.length), per: 1, boss: "orb_eyes", done: p.floor >= p.lines.length, seed: U.hash(p.id), label: i => "v" + (i + 1) });
  function renderPoems(pane) {
    const L = st(), list = L.poems.slice().sort((a, b) => (b.last || b.created) - (a.last || a.created));
    pane.innerHTML = `<p class="vr-hint">Poema, artigo de lei, trecho para recitar. Cada verso é um andar: veja, esconda, escreva de memória. Errou? Desce um andar, só isso. No topo, a recitação inteira.</p>
      <div class="vr-row wrap"><button class="vr-btn" data-new>Novo texto</button></div>
      <div class="vr-clist vr-lib-list">${list.map(p => `<div class="vr-cc vr-lib-item" data-p="${p.id}"><div><b>${esc(p.title)}</b><small>${p.lines.length} versos${p.author ? " · " + esc(p.author) : ""} · andar ${Math.min(p.floor, p.lines.length)}/${p.lines.length}${p.done ? ` · decorado ${p.done}×` : ""}</small>
          <div class="vr-bar thin xp"><i style="width:${Math.round(Math.min(p.floor, p.lines.length) / p.lines.length * 100)}%"></i></div></div>
          <span class="vr-row">${p.done ? `<span class="vr-pill ok">decorado</span>` : ""}<button class="vr-btn sm" data-go>Subir</button></span><button class="vr-x sm" data-del title="Apagar">✕</button></div>`).join("") || `<p class="vr-empty">Nada para decorar ainda.</p>`}</div>`;
    const byId = el => L.poems.find(p => p.id === el.closest("[data-p]").dataset.p);
    pane.querySelector("[data-new]").onclick = () => newPoem();
    pane.querySelectorAll("[data-go]").forEach(x => x.onclick = () => openPoem(byId(x)));
    pane.querySelectorAll("[data-del]").forEach(x => x.onclick = async () => { const p = byId(x); if (!(await VR.confirm("Apagar texto?", `“${esc(p.title)}” sai do Decorar.`, "Apagar"))) return; L.poems = L.poems.filter(y => y !== p); save(); refresh(); });
  }
  function newPoem() {
    const L = st(), have = new Set(L.poems.map(p => p.title));
    const sh = VR.sheet({ title: "Novo texto para decorar", eyebrow: "Decorar", cls: "vr-lib-new" });
    sh.set(`<div class="vr-lib-pdfbox"><div><b>Tem o texto em PDF?</b><small>O jogo lê o PDF, você escolhe o trecho que quer decorar e ele vira torre e minijogo.</small></div><label class="vr-btn sm">Importar PDF<input type="file" accept="application/pdf,.pdf" data-pdf hidden></label></div>
      <label class="vr-f"><span>Título</span><input data-ti maxlength="120" placeholder="Ex.: Art. 144 da CF"></label>
      <label class="vr-f"><span>Texto (um verso ou trecho por linha)</span><textarea data-tx rows="9" placeholder="Cole o poema ou o artigo. Linhas longas são quebradas em trechos."></textarea></label>
      <div class="vr-row end"><button class="vr-btn ghost" data-ok>Criar torre</button><button class="vr-btn" data-okm>Criar e treinar no minijogo</button></div>
      <h3 class="vr-h3">Coletânea</h3><div class="vr-list">${CLASSICS.map((c, k) => `<button class="vr-li" data-c="${k}" ${have.has(c.title) ? "disabled" : ""}><span>${esc(c.title)}</span><small>${esc(c.author)}${have.has(c.title) ? " · já está" : ""}</small></button>`).join("")}</div>`);
    const create = mini => {
      const text = sh.body.querySelector("[data-tx]").value.trim(); if (text.length < 10) { VR.toast("Cole o texto ou importe um PDF primeiro."); return; }
      const p = addPoem({ title: sh.body.querySelector("[data-ti]").value.trim(), text }); if (!p) return;
      sh.close(true); sfx("ok"); refresh();
      if (mini && VR.Mini && VR.Mini.startPoem) VR.Mini.startPoem(p); else openPoem(p);
    };
    sh.body.querySelector("[data-ok]").onclick = () => create(false);
    sh.body.querySelector("[data-okm]").onclick = () => create(true);
    sh.body.querySelector("[data-pdf]").onchange = async e => {
      const f = e.target.files && e.target.files[0]; e.target.value = ""; if (!f) return;
      const pick = await pdfPick(f); if (!pick) return;
      sh.body.querySelector("[data-tx]").value = pick.text;
      const ti = sh.body.querySelector("[data-ti]"); if (!ti.value.trim()) ti.value = pick.title;
      VR.toast(`Trecho com ${pick.n} linhas pronto. Confira e crie.`, "ok");
    };
    sh.body.querySelectorAll("[data-c]").forEach(b => b.onclick = () => { const c = CLASSICS[+b.dataset.c], p = addPoem(c); sh.close(true); refresh(); if (p) openPoem(p); });
  }
  /* PDF → texto → o jogador escolhe o trecho (toque no início e no fim) */
  async function pdfLines(file, onp) {
    const doc = await openPdf(file), out = [];
    for (let p = 1; p <= doc.numPages; p++) {
      if (onp) onp(p, doc.numPages);
      const page = await doc.getPage(p), tc = await page.getTextContent();
      let cur = "", lastY = null; const push = () => { const t = cur.replace(/[ \t]+/g, " ").trim(); if (t) out.push({ pg: p, t }); cur = ""; };
      for (const it of tc.items) {
        if (typeof it.str !== "string") continue;
        const y = it.transform ? Math.round(it.transform[5]) : null;
        if (lastY !== null && y !== null && Math.abs(y - lastY) > 4) { push(); cur = it.str; }
        else { const sp = cur && !cur.endsWith(" ") && !cur.endsWith("-") && it.str && !it.str.startsWith(" "); cur += (sp ? " " : "") + it.str; }
        if (it.hasEOL) { push(); lastY = null; } else if (y !== null) lastY = y;
      }
      push(); try { page.cleanup(); } catch (e) {}
    }
    // junta palavra hifenizada no fim da linha
    for (let i = out.length - 2; i >= 0; i--) if (/[a-zà-öø-ÿ]-$/.test(out[i].t) && /^[a-zà-öø-ÿ]/.test(out[i + 1].t) && out[i].pg === out[i + 1].pg) { out[i].t = out[i].t.slice(0, -1) + out[i + 1].t; out.splice(i + 1, 1); }
    return { lines: out, pages: doc.numPages };
  }
  function pdfPick(file) {
    return new Promise(done => {
      let data = null, a = -1, b = -1, pg = 1, q = "", ended = false, prose = null;
      const name = String(file.name || "PDF").replace(/\.pdf$/i, "");
      const sh = VR.sheet({ title: "Escolha o trecho", eyebrow: "Importar PDF · " + esc(name), cls: "full vr-lib-pick", onClose: () => { if (!ended) done(null); } });
      sh.set(`<p class="vr-hint" data-prog>Abrindo o PDF…</p>`);
      const isProse = () => { if (prose !== null) return prose; if (a < 0) return false; const part = data.lines.slice(lo(), hi() + 1); if (part.length < 2) return false; const open = part.filter(l => !/[.;:!?,]$/.test(l.t)).length, avg = part.reduce((s, l) => s + l.t.length, 0) / part.length; return avg > 55 && open / part.length > 0.5; };
      const lo = () => Math.min(a, b < 0 ? a : b), hi = () => Math.max(a, b < 0 ? a : b);
      const draw = () => {
        const L = data.lines, P = data.pages;
        const idx = q ? L.map((l, i) => i).filter(i => L[i].t.toLowerCase().includes(q.toLowerCase())) : L.map((l, i) => i).filter(i => L[i].pg === pg);
        const sel = a >= 0, n = sel ? hi() - lo() + 1 : 0;
        sh.set(`<p class="vr-hint">${sel ? (b < 0 ? "Agora toque na <b>última</b> linha do trecho (pode ser em outra página)." : `Trecho escolhido: <b>${n} linhas</b>. Toque numa linha para recomeçar.`) : "Toque na <b>primeira</b> linha do trecho que você quer decorar."}</p>
          <div class="vr-lib-pick-bar"><input class="vr-in" data-q placeholder="Buscar no PDF (ex.: Art. 5º)" value="${esc(q)}">
          ${q ? `<button class="vr-btn sm ghost" data-qx>Limpar</button>` : `<div class="vr-row"><button class="vr-btn sm ghost" data-pp ${pg <= 1 ? "disabled" : ""}>‹</button><span class="vr-mono">pág. ${pg}/${P}</span><button class="vr-btn sm ghost" data-pn ${pg >= P ? "disabled" : ""}>›</button></div>`}</div>
          <div class="vr-lib-pick-list">${idx.length ? idx.slice(0, 400).map(i => `<button class="vr-lib-ln ${sel && i >= lo() && i <= hi() ? "on" : ""} ${i === a || i === b ? "edge" : ""}" data-i="${i}"><small>${q ? "p" + L[i].pg : i + 1}</small><span>${esc(L[i].t)}</span></button>`).join("") : `<p class="vr-empty">${q ? "Nada encontrado." : "Página sem texto (pode ser imagem escaneada)."}</p>`}</div>
          ${n > 1 ? `<label class="vr-check"><input type="checkbox" data-prose ${isProse() ? "checked" : ""}> Texto corrido: juntar as linhas em frases (desmarque para poema, um verso por linha)</label>` : ""}
          <div class="vr-row sticky"><button class="vr-btn ghost" data-all>Página inteira</button><button class="vr-btn" data-use ${n ? "" : "disabled"}>Usar ${n ? n + " linhas" : "trecho"}</button></div>`);
        const $ = s => sh.body.querySelector(s);
        const qi = $("[data-q]"); qi.onchange = () => { q = qi.value.trim(); draw(); };
        const qx = $("[data-qx]"); if (qx) qx.onclick = () => { q = ""; draw(); };
        const pp = $("[data-pp]"); if (pp) pp.onclick = () => { pg--; draw(); };
        const pn = $("[data-pn]"); if (pn) pn.onclick = () => { pg++; draw(); };
        sh.body.querySelectorAll("[data-i]").forEach(el => el.onclick = () => { const i = +el.dataset.i; if (a < 0 || b >= 0) { a = i; b = -1; } else b = i; if (q && b >= 0) { q = ""; pg = L[i].pg; } VR.sfx && VR.sfx("click"); draw(); });
        const pr = $("[data-prose]"); if (pr) pr.onchange = () => { prose = pr.checked; };
        $("[data-all]").onclick = () => { const ids = L.map((l, i) => i).filter(i => L[i].pg === pg); if (ids.length) { a = ids[0]; b = ids[ids.length - 1]; draw(); } };
        $("[data-use]").onclick = () => {
          const part = L.slice(lo(), hi() + 1), p0 = part[0].pg, p1 = part[part.length - 1].pg;
          ended = true; sh.close(true);
          const txt = isProse() ? part.map(l => l.t).join(" ").replace(/\s+/g, " ").replace(/([a-zà-öø-ÿ)]{3}[.;:!?])\s+(?=[A-ZÀ-Ý§“"(]|[IVX]+ [-–])/g, "$1\n") : part.map(l => l.t).join("\n");
          done({ text: txt, n: txt.split("\n").length, title: (name + " · p. " + (p0 === p1 ? p0 : p0 + "–" + p1)).slice(0, 120) });
        };
      };
      pdfLines(file, (i, n) => { const pr = sh.body.querySelector("[data-prog]"); if (pr) pr.textContent = `Lendo página ${i} de ${n}…`; })
        .then(d => { data = d; if (!d.lines.length) { sh.set(`<p class="vr-empty">Não achei texto neste PDF. Se for escaneado (foto), o texto não é extraível: copie e cole o trecho.</p>`); return; } pg = d.lines[0].pg; draw(); })
        .catch(err => { sh.set(`<p class="vr-hint bad">Não consegui ler este PDF (${esc(err && err.message || "erro")}).</p>`); });
    });
  }
  VR.pdfPick = pdfPick;
  /* Decorar usa o motor de minijogos em tela cheia (VR.Mini); aqui fica só o progresso e a recompensa */
  function openPoem(p) {
    if (!p) return;
    if (!VR.Mini) { VR.toast("Minijogos indisponíveis."); return; }
    const L = p.lines.length, all = p.lines.join("\n");
    p.last = Date.now(); save();
    VR.Mini.play({
      title: p.title, kind: "texto", items: p.lines.map(t => ({ text: t })), startAt: Math.min(p.floor, L), seed: U.hash(p.id), boss: "orb_eyes", labelPrefix: "v",
      hint: !!p.hint, onHint: v => { p.hint = !!v; save(); },
      onStep(pos) {
        p.floor = pos; let bonus = null;
        if (p.floor > p.best) {
          p.best = p.floor;
          if (p.best % 5 === 0 && p.best < L) { const w = p.lines.slice(p.best - 5, p.best).join(" ").split(/\s+/).length; bonus = VR.reward({ area: "mente", kind: "decorar", txt: `Decorar: “${p.title}” andar ${p.best}`, xp: 6, small: true, units: { words: w } }); }
        }
        save();
        return bonus && bonus.xp ? { msg: `+${bonus.xp} XP (marco de ${p.best} andares).` } : null;
      },
      recite: { text: all, rows: Math.min(12, L + 1) },
      onRestart() { p.floor = 0; save(); },
      onRecite(typed) {
        const dk = U.dk(), d = diffCheck(typed, all), ok = d.pct >= 0.9 && d.typedN <= d.total + 4;
        p.recits = (p.recits || 0) + 1;
        if (ok) {
          let res = null; const firstEver = !p.done;
          if (p.lastDone !== dk) { p.lastDone = dk; const xp = Math.round((20 + Math.min(40, L * 2)) * (p.hint ? 0.5 : 1)); res = VR.reward({ area: "mente", kind: "decorar", txt: `Recitou “${p.title}”${p.hint ? " (com iniciais)" : ""}`, xp, gold: Math.round(xp / 4), units: { words: d.total } }); }
          p.done = (p.done || 0) + 1; save(); sfx("nivel");
          if (firstEver) setTimeout(() => VR.celebrate("Texto decorado", `<b>${esc(p.title)}</b> agora mora em você: ${L} versos, de cor.`), 350);
          return { ok: true, diff: d.html, title: "Recitação completa", msg: `${Math.round(d.pct * 100)}% das palavras${res && res.xp ? ` · +${res.xp} XP` : ""}${p.hint ? " · da próxima vez, tente sem as iniciais" : ""}.` };
        }
        p.floor = Math.max(0, L - 1); save(); sfx("erro");
        return { ok: false, diff: d.html, pos: p.floor, msg: `<b>${Math.round(d.pct * 100)}%.</b> Faltou pouco: desce um andar e revisa o último verso.` };
      },
      doneNote: () => p.lastDone === U.dk() ? "Hoje este texto já valeu XP. Recitar de novo ainda fixa." : "",
      onClose: () => refresh()
    });
  }

  /* =====================================================================
     Importação única do Dojo (textos de leitura) → Pergaminhos / Decorar
     ===================================================================== */
  function importDojoOnce() {
    const L = st(); if (L.dojoImported) return;
    L.dojoImported = true; save();
    let lib = [];
    try { const d = VR.Dojo && VR.Dojo.raw(); lib = (d && Array.isArray(d.library)) ? d.library : []; } catch (e) { lib = []; }
    lib = lib.filter(it => it && typeof it.rawText === "string" && it.rawText.trim().length > 10);
    if (!lib.length) return;
    (async () => {
      let np = 0, ns = 0;
      for (const it of lib) {
        const isPoem = (parseInt(it.chunkSize, 10) || 0) <= 0 || /poema/i.test(it.source || "");
        try {
          if (isPoem) { if (!L.poems.some(p => p.dojo === it.id) && addPoem({ title: it.title, text: it.rawText, dojo: it.id })) np++; }
          else if (!L.scrolls.some(s => s.dojo === it.id)) { await addScroll({ title: it.title || "Texto do Dojo", text: it.rawText, srcLbl: "Dojo", dojo: it.id }); ns++; }
        } catch (e) {}
      }
      save();
      if (np + ns) { VR.toast(`Do Dojo chegaram ${ns} pergaminho(s) e ${np} texto(s) para decorar.`, "ok"); refresh(); }
    })();
  }

  /* =====================================================================
     Registros
     ===================================================================== */
  const RENDER = { livros: renderBooks, pergaminhos: renderScrolls, visoes: renderVisions, vitrais: renderVitrais, decorar: renderPoems, baralhos: pane => VR.Anki ? VR.Anki.renderDecks(pane, refresh) : (pane.innerHTML = "") };
  VR.Library = {
    addPoem: o => { const p = addPoem(o); if (p) refresh(); return p; },
    diffCheck, initials, splitLines, drawTower, wordsOf,
    poems: () => st().poems.filter(p => p && p.lines && p.lines.length),
    open: tab => VR.openPanel("biblioteca", tab),
    activeBooks: () => activeBooks().slice(),
    books: () => st().books.slice(),
    stats: () => bookStats(),
    sceneFor: k => sceneFor(k),
    playScene,
    importDojo: () => { st().dojoImported = false; importDojoOnce(); }
  };
  VR.registerPanel("biblioteca", { title: "Biblioteca", desc: "Livros-torre, pergaminhos, visões, vitrais e textos para decorar", group: "biblioteca", icon: "book", open: arg => openLibrary(arg) });
  VR.registerStation({ id: "biblioteca", name: "Biblioteca", tile: "book_cyan", desc: "Livros, pergaminhos e textos para decorar", panel: "biblioteca", atrio: true, kingdoms: [4] });
  VR.registerStation({ id: "visoes", name: "Santuário das Visões", tile: "statue_orb", desc: "Áudios, vídeos e vitrais do NotebookLM", panel: "biblioteca", arg: "visoes", atrio: true, roam: true });
})(window.VR);
