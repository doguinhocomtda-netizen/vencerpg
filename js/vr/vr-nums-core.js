/* VENCERPG — regras dos treinos de números (puro; Node e navegador)
   Portado do Dojo v3 (Store.codeStats / codeWeight / weightedCodes / latência / flash).
   st = { codeStats: {"07": {hit, err, last, s:[ms]}}, flags: {"07": "motivo"}, settings: {targetMs, restHours} } */
(function (root) {
  const H = 3600000;
  const CODES = Array.from({ length: 100 }, (_, i) => String(i).padStart(2, "0"));
  const KEEP = 40, WIN = 8;
  const med = a => { if (!a.length) return null; const s = [...a].sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
  const tgt = st => (st.settings && st.settings.targetMs) || 1500;
  const restH = st => (st.settings && st.settings.restHours) || 72;

  function record(st, code, ms, ok, now) {
    const c = st.codeStats[code] || (st.codeStats[code] = { hit: 0, err: 0, last: 0, s: [] });
    if (ok) c.hit++; else c.err++;
    c.last = now; c.s.push(Math.round(ms));
    if (c.s.length > KEEP) c.s.splice(0, c.s.length - KEEP);
    return c;
  }
  const median = (st, code) => { const c = st.codeStats[code]; return c && c.s.length ? med(c.s.slice(-WIN)) : null; };
  const errRate = (st, code) => { const c = st.codeStats[code]; return c && c.hit + c.err ? c.err / (c.hit + c.err) : 0; };
  const hoursAgo = (st, code, now) => { const c = st.codeStats[code]; return c && c.last ? (now - c.last) / H : Infinity; };

  function weight(st, code, now) {
    const m = median(st, code);
    let w = m == null ? 3 : Math.max(0.3, m / tgt(st)) ** 2;
    w += errRate(st, code) * 4;
    if (m != null && hoursAgo(st, code, now) >= restH(st)) w += 1.5;
    if (st.flags && st.flags[code]) w += 2;
    return w;
  }
  function weighted(st, n, pool, rng, now) {
    const out = [], ws = pool.map(c => weight(st, c, now));
    let guard = 0;
    while (out.length < n && guard++ < n * 50) {
      const tot = ws.reduce((a, b) => a + b, 0);
      let r = rng() * tot, i = 0;
      while (r > ws[i] && i < ws.length - 1) { r -= ws[i]; i++; }
      if (pool.length > 1 && out[out.length - 1] === pool[i]) continue;
      out.push(pool[i]);
    }
    return out;
  }
  function shuffle(a, rng) { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

  function queue(st, o, rng, now) {
    const n = Math.max(1, +o.n || 20), dec = o.decade == null || o.decade === "" ? "all" : String(o.decade);
    const pool = dec === "all" ? CODES : CODES.filter(c => c[0] === dec);
    if (!pool.length) return [];
    if (o.mode === "varredura") {
      const out = [];
      while (out.length < n) {
        const ch = shuffle(pool, rng);
        if (out.length && ch.length > 1 && ch[0] === out[out.length - 1]) [ch[0], ch[1]] = [ch[1], ch[0]];
        out.push(...ch);
      }
      return out.slice(0, n);
    }
    if (o.mode === "lentos") {
      const t = tgt(st), sc = c => (median(st, c) ?? t * 1.35) + errRate(st, c) * 1200 + (st.flags && st.flags[c] ? 800 : 0);
      const ranked = [...pool].sort((a, b) => sc(b) - sc(a));
      const sub = ranked.slice(0, Math.max(4, Math.min(pool.length, Math.ceil(pool.length * 0.35))));
      return weighted(st, n, sub, rng, now);
    }
    return weighted(st, n, pool, rng, now);
  }

  const fmtH = h => (h < 1 ? "<1h" : h < 48 ? Math.round(h) + "h" : Math.round(h / 24) + "d");
  function heat(st, code, metric, now) {
    const c = st.codeStats[code];
    if (metric === "erro") {
      if (!c || !(c.hit + c.err)) return { level: null, sub: "—" };
      const r = errRate(st, code);
      return { level: Math.min(1, r * 2), sub: Math.round(r * 100) + "%" };
    }
    if (metric === "idade") {
      if (!c || !c.last) return { level: null, sub: "—" };
      const h = hoursAgo(st, code, now);
      return { level: Math.min(1, h / (restH(st) * 1.5)), sub: fmtH(h) };
    }
    const m = median(st, code);
    if (m == null) return { level: null, sub: "—" };
    return { level: Math.max(0, Math.min(1, (m / tgt(st) - 0.6) / 1.4)), sub: (m / 1000).toFixed(1).replace(".", ",") + "s" };
  }

  function flashAdapt(ms, acc) {
    if (acc >= 90 && ms > 250) return Math.max(250, Math.round((ms * 0.9) / 50) * 50);
    if (acc < 70 && ms < 5000) return Math.min(5000, Math.round((ms * 1.15) / 50) * 50);
    return ms;
  }
  function digitsScore(target, typed) {
    const a = String(target || "").replace(/\D/g, ""), b = String(typed || "").replace(/\D/g, "");
    let ok = 0; for (let i = 0; i < a.length; i++) if (a[i] === b[i]) ok++;
    return { ok, total: a.length };
  }
  const stressCombos = (n, rng) => Array.from({ length: n }, () => Array.from({ length: 6 }, () => Math.floor(rng() * 10)).join(""));
  const randomDigits = (len, rng) => Array.from({ length: len }, () => Math.floor(rng() * 10)).join("");

  const NumsCore = { CODES, record, median, errRate, weight, weighted, queue, heat, flashAdapt, digitsScore, stressCombos, randomDigits, fmtH };
  if (typeof module !== "undefined" && module.exports) module.exports = NumsCore;
  else { root.VR = root.VR || {}; root.VR.NumsCore = NumsCore; }
})(typeof self !== "undefined" ? self : this);
