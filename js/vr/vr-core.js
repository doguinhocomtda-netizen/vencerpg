/* ==========================================================================
   VENCERPG — núcleo: estado salvo, utilidades, sons, interface (toast/folha),
   ponte com os dados do Dojo da Memória (mesma origem → mesmo localStorage).
   ========================================================================== */
window.VR = window.VR || {};
(function (VR) {
  "use strict";
  const KEY = "vencerpg-v1";
  const DAY = 86400000, HOUR = 3600000, MIN = 60000;
  VR.DAY = DAY; VR.HOUR = HOUR; VR.MIN = MIN;

  /* ---------------- utilidades ---------------- */
  const U = VR.U = {
    $: (s, r = document) => r.querySelector(s),
    $$: (s, r = document) => Array.from(r.querySelectorAll(s)),
    esc: s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])),
    uid: () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7),
    clamp: (v, a, b) => Math.max(a, Math.min(b, v)),
    dk: (t = Date.now()) => { const d = new Date(t); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); },
    norm: s => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim(),
    fmtDur(ms) {
      if (ms <= 0) return "agora";
      const m = Math.round(ms / MIN);
      if (m < 60) return m + " min";
      const h = Math.floor(m / 60);
      if (h < 48) return h + " h" + (m % 60 && h < 10 ? " " + (m % 60) + " min" : "");
      return Math.round(h / 24) + " dias";
    },
    fmtDate: t => new Date(t).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" }) + " " + new Date(t).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }),
    /* semelhança entre a resposta digitada e a esperada (0..1), por palavras-chave */
    similar(a, b) {
      const A = U.norm(a), B = U.norm(b);
      if (!A || !B) return 0;
      if (A === B) return 1;
      const stop = new Set("a o as os de da do das dos e em no na nos nas um uma por para com que se ao aos".split(" "));
      const wa = new Set(A.split(" ").filter(w => w.length > 2 && !stop.has(w))), wb = B.split(" ").filter(w => w.length > 2 && !stop.has(w));
      if (!wb.length) return A.includes(B) || B.includes(A) ? 1 : 0;
      let hit = 0; wb.forEach(w => { if (wa.has(w) || [...wa].some(x => x.length > 4 && (x.startsWith(w.slice(0, 5)) || w.startsWith(x.slice(0, 5))))) hit++; });
      return hit / wb.length;
    },
    rng(seed) { // mulberry32
      let a = seed >>> 0;
      return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    },
    hash(s) { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; },
    pick: (arr, r = Math.random) => arr[Math.floor(r() * arr.length)],
    shuffle(arr, r = Math.random) { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; },
    /* bitset compacto (Uint8Array ↔ base64) */
    b64(u8) { let s = ""; for (let i = 0; i < u8.length; i += 8192) s += String.fromCharCode.apply(null, u8.subarray(i, i + 8192)); return btoa(s); },
    unb64(str, n) { const out = new Uint8Array(n); if (!str) return out; try { const s = atob(str); for (let i = 0; i < Math.min(n, s.length); i++) out[i] = s.charCodeAt(i); } catch (e) {} return out; },
    url: p => (window.GAME_ASSETS && window.GAME_ASSETS[p]) || p
  };

  /* ---------------- estado ---------------- */
  const defaults = () => ({
    v: 1, created: Date.now(), seed: (Math.random() * 2 ** 31) >>> 0, onboarded: false,
    hero: { name: "", lvl: 1, xp: 0, hp: 100, oil: 100, gold: 0, pet: "coruja", title: "Aprendiz" },
    cur: { map: 0, x: -1, y: -1, dir: 0 },
    unlocked: 1,
    maps: {},
    villains: [],
    cards: [],
    marks: [],         // pontos de retorno (erros) com posição no mapa
    log: [],
    days: {},          // "2026-12-13": {ok, miss, xp, steps}
    streak: { freezes: 1, weekendsFree: false, used: {} },
    ghost: { cur: { wk: "", path: [] }, prev: { wk: "", path: [] } },
    friends: [], wall: [], sentCodes: [],
    settings: { sound: true, tone: "acolhedor", dpad: "auto", reduce: false, sleepHour: 23, typed: true },
    stats: { recalls: 0, ok: 0, miss: 0, steps: 0, villains: 0, fled: 0, chests: 0, reflexo: 0 },
    weekly: {}
  });
  let S;
  function load() {
    try { S = JSON.parse(localStorage.getItem(KEY) || "null"); } catch (e) { S = null; }
    if (!S || S.v !== 1) S = defaults();
    const d = defaults();
    for (const k in d) if (S[k] === undefined) S[k] = d[k];
    for (const k in d.settings) if (S.settings[k] === undefined) S.settings[k] = d.settings[k];
    for (const k in d.stats) if (S.stats[k] === undefined) S.stats[k] = d.stats[k];
    for (const k in d.hero) if (S.hero[k] === undefined) S.hero[k] = d.hero[k];
    VR.S = S;
    return S;
  }
  let saveT = 0;
  function save(now) {
    clearTimeout(saveT);
    const go = () => { if (VR._noSave) return; try { VR.emit("beforesave"); localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { console.warn("save", e); } };
    if (now) go(); else saveT = setTimeout(go, 400);
  }
  VR.load = load; VR.save = save; VR.KEY = KEY; VR.defaults = defaults;
  window.addEventListener("pagehide", () => save(true));
  document.addEventListener("visibilitychange", () => { if (document.hidden) save(true); });

  /* ---------------- XP, níveis, dias ---------------- */
  const xpNeed = lvl => Math.round(80 * Math.pow(lvl, 1.35));
  VR.xpNeed = xpNeed;
  VR.maxHp = () => 90 + S.hero.lvl * 10;
  VR.lightBase = () => 4.3 + Math.min(2.4, S.hero.lvl * 0.12) + (S.hero.pet === "coruja" ? 0.8 : 0);
  const TITLES = [[1, "Aprendiz"], [3, "Explorador"], [6, "Guardião da Lembrança"], [10, "Cavaleiro dos Lóci"], [15, "Mestre do Caminho"], [22, "Lenda do Calabouço"], [30, "Oficial da Memória"]];
  function today() { const k = U.dk(); return S.days[k] || (S.days[k] = { ok: 0, miss: 0, xp: 0, steps: 0, villains: 0 }); }
  VR.today = today;
  function gain(xp, txt, kind = "xp") {
    xp = Math.round(xp);
    const h = S.hero;
    if (xp > 0) { h.xp += xp; today().xp += xp; }
    S.log.unshift({ ts: Date.now(), kind, xp, txt }); if (S.log.length > 400) S.log.length = 400;
    let up = false;
    while (h.xp >= xpNeed(h.lvl)) { h.xp -= xpNeed(h.lvl); h.lvl++; up = true; }
    if (up) {
      h.hp = VR.maxHp();
      h.title = TITLES.filter(t => h.lvl >= t[0]).pop()[1];
      VR.sfx("nivel");
      VR.celebrate("Nível " + h.lvl, `Você agora é <b>${U.esc(h.title)}</b>. Vida cheia e a lanterna alcança mais longe.`);
    }
    save(); VR.emit("hud");
    return xp;
  }
  VR.gain = gain;
  VR.coins = (n, txt) => { S.hero.gold = Math.max(0, S.hero.gold + n); if (txt) S.log.unshift({ ts: Date.now(), kind: "ouro", xp: 0, txt: txt + " (" + (n > 0 ? "+" : "") + n + " ouro)" }); save(); VR.emit("hud"); };
  VR.hurt = n => { S.hero.hp = Math.max(0, S.hero.hp - n); save(); VR.emit("hud"); VR.emit("hurt", n); return S.hero.hp; };
  VR.heal = n => { S.hero.hp = Math.min(VR.maxHp(), S.hero.hp + n); save(); VR.emit("hud"); };

  /* sequência: dia conta com ≥1 recordação correta; congelamento cobre falta; fim de semana livre opcional */
  VR.streak = function () {
    let n = 0, t = Date.now();
    const k0 = U.dk(t);
    const okDay = k => (S.days[k] && S.days[k].ok > 0) || S.streak.used[k];
    if (!okDay(k0)) t -= DAY; // hoje ainda não conta, mas não quebra
    for (let i = 0; i < 400; i++) {
      const k = U.dk(t), wd = new Date(t).getDay();
      if (okDay(k)) n++;
      else if (S.streak.weekendsFree && (wd === 0 || wd === 6)) { /* pula */ }
      else break;
      t -= DAY;
    }
    return n;
  };
  /* usa congelamento automaticamente para ontem, se faltou */
  VR.checkFreeze = function () {
    const y = U.dk(Date.now() - DAY), wd = new Date(Date.now() - DAY).getDay();
    const had = Object.keys(S.days).length > 0;
    if (!had || (S.days[y] && S.days[y].ok > 0) || S.streak.used[y]) return;
    if (S.streak.weekendsFree && (wd === 0 || wd === 6)) return;
    const d2 = U.dk(Date.now() - 2 * DAY);
    if (!(S.days[d2] && S.days[d2].ok > 0) && !S.streak.used[d2]) return; // já estava quebrada
    if (S.streak.freezes > 0) { S.streak.freezes--; S.streak.used[y] = 1; save(); VR.toast("Um congelamento protegeu sua sequência de ontem."); }
  };

  /* ---------------- eventos ---------------- */
  const subs = {};
  VR.on = (ev, fn) => (subs[ev] = subs[ev] || []).push(fn);
  VR.emit = (ev, data) => (subs[ev] || []).forEach(f => { try { f(data); } catch (e) { console.error(e); } });

  /* ---------------- sons (Kenney CC0, já no pacote) ---------------- */
  const SFX = {};
  VR.sfx = function (name) {
    if (!S || !S.settings.sound) return;
    try {
      let a = SFX[name];
      if (!a) a = SFX[name] = new Audio(U.url("assets/game/sfx/" + name + ".ogg"));
      const c = a.cloneNode(); c.volume = 0.5; c.play().catch(() => {});
    } catch (e) {}
  };
  VR.buzz = ms => { try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) {} };

  /* ---------------- interface ---------------- */
  VR.toast = function (html, kind = "") {
    let box = U.$("#vrToasts");
    if (!box) { box = document.createElement("div"); box.id = "vrToasts"; document.body.appendChild(box); }
    const t = document.createElement("div"); t.className = "vr-toast " + kind; t.innerHTML = html;
    box.appendChild(t);
    setTimeout(() => t.classList.add("out"), 2600); setTimeout(() => t.remove(), 3100);
  };
  /* folha (painel) em tela cheia no celular, centralizada no PC */
  const stack = [];
  VR.sheet = function (opt) {
    const el = document.createElement("div");
    el.className = "vr-sheet-wrap" + (opt.full ? " full" : "") + (opt.cls ? " " + opt.cls : "");
    el.innerHTML = `<div class="vr-sheet" role="dialog" aria-modal="true">
      <header class="vr-sheet-h">${opt.eyebrow ? `<span class="vr-eyebrow"><i></i>${U.esc(opt.eyebrow)}</span>` : ""}<h2>${opt.title || ""}</h2>${opt.noClose ? "" : `<button class="vr-x" data-close aria-label="Fechar">✕</button>`}</header>
      <div class="vr-sheet-b"></div></div>`;
    document.body.appendChild(el);
    const body = el.querySelector(".vr-sheet-b");
    if (typeof opt.body === "string") body.innerHTML = opt.body;
    const api = {
      el, body,
      close(silent) { const i = stack.indexOf(api); if (i < 0 && !el.isConnected) return; if (i >= 0) stack.splice(i, 1); el.classList.add("out"); setTimeout(() => el.remove(), 180); VR.emit("sheets", stack.length); if (!silent && opt.onClose) opt.onClose(); },
      set(html) { body.innerHTML = html; }
    };
    el.addEventListener("click", e => { if (e.target === el && !opt.noClose && !opt.sticky) api.close(); if (e.target.closest("[data-close]")) api.close(); });
    stack.push(api); VR.emit("sheets", stack.length);
    if (opt.render) opt.render(api);
    requestAnimationFrame(() => el.classList.add("in"));
    return api;
  };
  VR.sheets = () => stack.length;
  VR.closeAll = () => stack.slice().forEach(s => s.close(true));
  window.addEventListener("keydown", e => { if (e.key === "Escape" && stack.length) { const top = stack[stack.length - 1]; if (!top.el.querySelector("[data-close]")) return; top.close(); } });

  VR.confirm = (title, text, yes = "Confirmar", no = "Cancelar") => new Promise(res => {
    const s = VR.sheet({ title, cls: "small", body: `<p class="vr-p">${text}</p><div class="vr-row end"><button class="vr-btn ghost" data-n>${no}</button><button class="vr-btn" data-y>${yes}</button></div>`, onClose: () => res(false) });
    s.body.querySelector("[data-y]").onclick = () => { s.close(true); res(true); };
    s.body.querySelector("[data-n]").onclick = () => { s.close(true); res(false); };
  });

  VR.celebrate = function (title, html) {
    const s = VR.sheet({ title: U.esc(title), eyebrow: "Conquista", cls: "small celebrate", body: `<div class="vr-cele"><div class="vr-cele-burst"></div><p class="vr-p">${html}</p><button class="vr-btn wide" data-close>Continuar</button></div>` });
    try { if (window.confetti && !S.settings.reduce) confetti({ particleCount: 70, spread: 70, origin: { y: 0.4 }, colors: ["#58DCCB", "#F3C969", "#F3EFDF"] }); } catch (e) {}
    return s;
  };

  /* ---------------- ponte com o Dojo da Memória ---------------- */
  VR.Dojo = {
    raw() { try { return JSON.parse(localStorage.getItem("dojo-memoria-v8") || "null"); } catch (e) { return null; } },
    hero() { const d = this.raw(); return (d && d.quest && d.quest.hero) || null; },
    errors() { const d = this.raw(); return ((d && d.quest && d.quest.errors) || []).filter(e => !e.absorbed && e.q); },
    bosses() { const d = this.raw(); return ((d && d.quest && d.quest.bosses) || []).filter(b => !b.defeated); },
    pao() {
      const d = this.raw(); if (!d || !d.pao) return [];
      return Object.entries(d.pao).filter(([, v]) => v && (v.p || v.a || v.o)).map(([k, v]) => ({ k, p: v.p, a: v.a, o: v.o }));
    },
    palaces() { const d = this.raw(); return ((d && d.palaces) || []).filter(p => p && Array.isArray(p.loci) && p.loci.length); },
    open(view) { VR.emit("dojo", view || "home"); }
  };
})(window.VR);
