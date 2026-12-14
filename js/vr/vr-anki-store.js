/* VENCERPG — armazém das cartas do Anki (IndexedDB "vencerpg-anki").
   Cartas: store anki_cards (keyPath ankiId; índices deck, due). Mídia: anki_media (keyPath name, data Uint8Array).
   Fica fora do localStorage para aguentar baralhos grandes. */
(function (root) {
  const DB = "vencerpg-anki";
  let dbp = null;
  function open() {
    if (dbp) return dbp;
    dbp = new Promise((res, rej) => {
      const rq = indexedDB.open(DB, 1);
      rq.onupgradeneeded = () => {
        const db = rq.result;
        const cs = db.createObjectStore("anki_cards", { keyPath: "ankiId" });
        cs.createIndex("deck", "deck"); cs.createIndex("due", "due");
        db.createObjectStore("anki_media", { keyPath: "name" });
      };
      rq.onsuccess = () => res(rq.result);
      rq.onerror = () => { dbp = null; rej(rq.error); };
    });
    return dbp;
  }
  const done = tx => new Promise((res, rej) => { tx.oncomplete = () => res(); tx.onerror = tx.onabort = () => rej(tx.error); });
  const req = r => new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
  async function store(name, mode = "readonly") { const db = await open(); const tx = db.transaction(name, mode); return { tx, os: tx.objectStore(name) }; }
  const byDue = (a, b) => a.due - b.due || (a.ankiId < b.ankiId ? -1 : a.ankiId > b.ankiId ? 1 : 0);
  const MIME = { png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", gif: "image/gif", webp: "image/webp", svg: "image/svg+xml", bmp: "image/bmp" };

  async function all(deck) {
    const { os } = await store("anki_cards");
    return deck == null ? req(os.getAll()) : req(os.index("deck").getAll(deck));
  }
  async function upsertDeck(parsed, opt = {}) {
    const now = opt.now || Date.now(), only = opt.only ? new Set(opt.only) : null;
    const cards = parsed.cards.filter(c => !only || only.has(c.deck));
    const used = new Set(cards.flatMap(c => c.imgs || []));
    let added = 0, updated = 0;
    const BATCH = 500;
    for (let i = 0; i < cards.length; i += BATCH) {
      const { tx, os } = await store("anki_cards", "readwrite");
      for (const c of cards.slice(i, i + BATCH)) {
        const old = await req(os.get(c.ankiId));
        if (old) { Object.assign(old, { q: c.q, a: c.a, imgs: c.imgs || [], deck: c.deck }); os.put(old); updated++; }
        else { os.put({ ankiId: c.ankiId, deck: c.deck, q: c.q, a: c.a, imgs: c.imgs || [], html: true, src: "anki", tag: c.deck.split("::").pop(), stage: 0, due: now, hits: 0, miss: 0, last: 0, created: now }); added++; }
      }
      await done(tx);
      if (opt.onProgress) opt.onProgress(Math.min(cards.length, i + BATCH), cards.length);
    }
    if (parsed.media && parsed.media.size) {
      const { tx, os } = await store("anki_media", "readwrite");
      parsed.media.forEach((data, name) => { if (used.has(name)) os.put({ name, data }); });
      await done(tx);
    }
    return { added, updated };
  }
  async function put(card) { const { tx, os } = await store("anki_cards", "readwrite"); os.put(card); await done(tx); return card; }
  async function due(deck, now, limit) {
    let list;
    if (deck == null) { const { os } = await store("anki_cards"); list = await req(os.index("due").getAll(IDBKeyRange.upperBound(now))); }
    else list = (await all(deck)).filter(c => c.due <= now);
    return list.sort(byDue).slice(0, limit);
  }
  async function fresh(deck, limit) {
    return (await all(deck)).filter(c => !c.hits && !c.miss).sort((a, b) => (a.created || 0) - (b.created || 0) || byDue(a, b)).slice(0, limit);
  }
  async function countDue(now) { const { os } = await store("anki_cards"); return req(os.index("due").count(IDBKeyRange.upperBound(now))); }
  async function deleteDeck(name) {
    const gone = await all(name);
    { const { tx, os } = await store("anki_cards", "readwrite"); gone.forEach(c => os.delete(c.ankiId)); await done(tx); }
    const keep = new Set((await all()).flatMap(c => c.imgs || []));
    const drop = [...new Set(gone.flatMap(c => c.imgs || []))].filter(n => !keep.has(n));
    if (drop.length) { const { tx, os } = await store("anki_media", "readwrite"); drop.forEach(n => os.delete(n)); await done(tx); }
    return gone.length;
  }
  async function media(name) {
    const { os } = await store("anki_media");
    const r = await req(os.get(name));
    if (!r) return null;
    const ext = (name.split(".").pop() || "").toLowerCase();
    return new Blob([r.data], { type: MIME[ext] || "application/octet-stream" });
  }
  const toB64 = u8 => { let s = ""; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); };
  const fromB64 = b => { const s = atob(b), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; };
  async function exportAll() {
    const cards = await all();
    const { os } = await store("anki_media");
    const med = (await req(os.getAll())).map(m => ({ name: m.name, b64: toB64(new Uint8Array(m.data)) }));
    return { kind: "vencerpg-anki", v: 1, cards, media: med };
  }
  async function importAll(obj) {
    if (!obj || !Array.isArray(obj.cards)) throw new Error("anki-backup-invalido");
    const Core = typeof module === "object" && module.exports ? require("./vr-anki-core.js") : root.VR.AnkiCore;
    const okImg = n => typeof n === "string" && n && !/[:\\/&]|\.\./.test(n);
    const num = v => (typeof v === "number" && isFinite(v) ? v : 0);
    const clean = c => ({ /* backup pode ter sido editado: só campos conhecidos, HTML passado no sanitizador */
      ankiId: String(c.ankiId), deck: String(c.deck || "Anki"), tag: String(c.tag || ""), src: "anki", html: true,
      q: Core.sanitize(String(c.q || "")), a: Core.sanitize(String(c.a || "")), imgs: (Array.isArray(c.imgs) ? c.imgs : []).filter(okImg),
      stage: Math.max(0, Math.min(6, num(c.stage))), due: num(c.due), hits: num(c.hits), miss: num(c.miss), last: num(c.last), created: num(c.created)
    });
    const cards = obj.cards.filter(c => c && c.ankiId != null).map(clean);
    { const { tx, os } = await store("anki_cards", "readwrite"); cards.forEach(c => os.put(c)); await done(tx); }
    { const { tx, os } = await store("anki_media", "readwrite"); (obj.media || []).filter(m => m && okImg(m.name) && typeof m.b64 === "string").forEach(m => os.put({ name: m.name, data: fromB64(m.b64) })); await done(tx); }
    return cards.length;
  }
  async function decksSummary(now) {
    const out = {};
    (await all()).forEach(c => { const d = out[c.deck] || (out[c.deck] = { name: c.deck, count: 0, due: 0 }); d.count++; if (c.due <= now) d.due++; });
    return Object.values(out);
  }
  async function _reset() {
    const { tx: t1, os: a } = await store("anki_cards", "readwrite"); a.clear(); await done(t1);
    const { tx: t2, os: b } = await store("anki_media", "readwrite"); b.clear(); await done(t2);
  }

  const AnkiStore = { all, upsertDeck, put, due, fresh, countDue, deleteDeck, media, exportAll, importAll, decksSummary, _reset };
  if (typeof module !== "undefined" && module.exports) module.exports = AnkiStore;
  else { root.VR = root.VR || {}; root.VR.AnkiStore = AnkiStore; }
})(typeof self !== "undefined" ? self : this);
