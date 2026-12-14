/* VENCERPG — regras dos treinos de palácios (puro; Node e navegador)
   Portado do Dojo v11 (força do lócus, Flash de lóci) e v3 (Saltos RAM, rodízio 72 h).
   Palácio: {id, name, loci:[{name, room, item}]} · stats: {[lkey]: {n, ok, mid, last}} · rest: {[palId]: {last, off}} */
(function (root) {
  const H = 3600000, DAY = 24 * H;
  const lkey = (p, l) => `${p.name}|${l.room || "Geral"}|${l.name}`;
  function forca(st, now) {
    if (!st || !st.n) return null;
    const base = (st.ok + st.mid * 0.5) / st.n;
    const dias = (now - (st.last || 0)) / DAY;
    return Math.max(0, Math.min(1, base * Math.pow(0.97, Math.max(0, dias - 3))));
  }
  const cor = f => (f == null ? "none" : f >= 0.8 ? "good" : f >= 0.5 ? "mid" : "bad");
  function gradeLocus(stats, key, g, now) {
    const s = stats[key] || (stats[key] = { n: 0, ok: 0, mid: 0, last: 0 });
    s.n++; if (g >= 2) s.ok++; else if (g === 1) s.mid++;
    s.last = now; return s;
  }
  function shuffle(a, rng) { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

  function flashQueue(items, o, stats, rng, now) {
    let q;
    const ord = o.ordem || "rnd";
    if (ord === "seq") q = [...items];
    else if (ord === "rev") q = [...items].reverse();
    else if (ord === "fracos") q = shuffle(items, rng).map(x => ({ x, f: forca(stats[lkey(x.p, x.l)], now) ?? 0 })).sort((a, b) => a.f - b.f).map(o => o.x);
    else q = shuffle(items, rng);
    const n = +o.n || 0;
    return n > 0 ? q.slice(0, n) : q;
  }

  const MODOS = { num: "Número → lócus", loc: "Lócus → número", prox: "Lócus → próximo", room: "Lócus → cômodo" };
  /* cartão do Flash de lóci: {front, back} */
  function card(p, i, modo) {
    const l = p.loci[i], nx = p.loci[i + 1];
    if (modo === "loc") return { front: l.name, back: "#" + (i + 1) + (l.room ? " · " + l.room : "") };
    if (modo === "prox") return { front: l.name, back: nx ? nx.name : "(é o último lócus)" };
    if (modo === "room") return { front: l.name, back: l.room || "Geral" };
    return { front: "#" + (i + 1), back: l.name + (l.room ? " · " + l.room : "") };
  }

  const RAM_T = { nb: "Vizinhos", room: "Posição no cômodo", num: "Lócus → número", jump: "Salto", idx: "Número → lócus" };
  function ramOne(t, p, i, rng) {
    const L = p.loci, n = L.length, l = L[i];
    if (t === "nb") { if (n < 3 || i < 1 || i > n - 2) return null; return { prompt: `O que vem antes e depois de «${l.name}»?`, answer: `antes: ${L[i - 1].name} · depois: ${L[i + 1].name}` }; }
    if (t === "room") {
      const rl = L.map((x, k) => ({ x, k })).filter(o => (o.x.room || "Geral") === (l.room || "Geral"));
      if (rl.length < 2) return null;
      const pos = rl.findIndex(o => o.k === i);
      return { prompt: `Que posição «${l.name}» ocupa no cômodo ${l.room || "Geral"}?`, answer: `${pos + 1}º de ${rl.length}` };
    }
    if (t === "num") return { prompt: `Qual o número de «${l.name}»?`, answer: "#" + (i + 1) };
    if (t === "jump") {
      if (n < 2) return null;
      const max = Math.min(5, n - 1);
      const opts = [];
      for (let s = 1; s <= max; s++) { if (i + s < n) opts.push(s); if (i - s >= 0) opts.push(-s); }
      if (!opts.length) return null;
      const s = opts[Math.floor(rng() * opts.length)], tg = L[i + s];
      return { prompt: `Parta de «${l.name}» (#${i + 1}) e ande ${s > 0 ? "+" + s : s}. Onde você está?`, answer: `${tg.name} (#${i + s + 1})` };
    }
    if (t === "idx") return { prompt: `Pule direto para o lócus #${i + 1} de ${p.name}.`, answer: l.name };
    return null;
  }
  function ramQuestion(pals, types, rng) {
    const ps = (pals || []).filter(p => p && p.loci && p.loci.length);
    const ts = Object.keys(types || {}).filter(k => types[k] && RAM_T[k]);
    if (!ps.length || !ts.length) return null;
    for (let k = 0; k < 40; k++) {
      const p = ps[Math.floor(rng() * ps.length)], i = Math.floor(rng() * p.loci.length), t = ts[Math.floor(rng() * ts.length)];
      const q = ramOne(t, p, i, rng);
      if (q) return Object.assign({ type: t, p, i }, q);
    }
    // varredura determinística antes de desistir
    for (const p of ps) for (let i = 0; i < p.loci.length; i++) for (const t of ts) { const q = ramOne(t, p, i, rng); if (q) return Object.assign({ type: t, p, i }, q); }
    return null;
  }

  function restLeft(p, rest, hours, now) {
    const r = rest && rest[p.id];
    if (!r || r.off || !r.last) return 0;
    return Math.max(0, hours - (now - r.last) / H);
  }
  function markUsed(rest, palId, now) { const r = rest[palId] || (rest[palId] = { last: 0, off: false }); r.last = now; return r; }
  function nextFree(pals, rest, hours, now) {
    const ps = (pals || []).filter(p => p && p.loci && p.loci.length && !(rest && rest[p.id] && rest[p.id].off));
    if (!ps.length) return null;
    const free = ps.filter(p => restLeft(p, rest, hours, now) === 0);
    if (free.length) return free.sort((a, b) => ((rest[a.id] || {}).last || 0) - ((rest[b.id] || {}).last || 0))[0];
    return [...ps].sort((a, b) => restLeft(a, rest, hours, now) - restLeft(b, rest, hours, now))[0];
  }

  const PalaceCore = { lkey, forca, cor, gradeLocus, flashQueue, card, MODOS, RAM_T, ramQuestion, restLeft, markUsed, nextFree };
  if (typeof module !== "undefined" && module.exports) module.exports = PalaceCore;
  else { root.VR = root.VR || {}; root.VR.PalaceCore = PalaceCore; }
})(typeof self !== "undefined" ? self : this);
