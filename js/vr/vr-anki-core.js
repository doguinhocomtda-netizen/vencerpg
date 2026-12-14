/* VENCERPG — leitor de baralhos do Anki (.apkg), puro (Node e navegador).
   deps = { unzipSync (fflate), zstd (fzstd.decompress), SQL (sql.js já iniciado) }
   Formatos: collection.anki21b (zstd, schema 18) › collection.anki21 › collection.anki2. */
(function (root) {
  const ZSTD = [0x28, 0xb5, 0x2f, 0xfd];
  const isZstd = b => b && b.length > 4 && ZSTD.every((x, i) => b[i] === x);
  const ALLOWED = new Set(["img", "b", "i", "u", "br", "div", "span", "p", "sub", "sup"]);
  const ALIAS = { strong: "b", em: "i" };

  /* ---------- HTML seguro ---------- */
  function sanitize(html) {
    let s = String(html || "")
      .replace(/<(script|style|iframe|object|embed|template)\b[\s\S]*?<\/\1\s*>/gi, "")
      .replace(/<!--[\s\S]*?-->/g, "")
      .replace(/\[sound:[^\]]*\]/g, "");
    let out = "", last = 0;
    const re = /<\/?([a-zA-Z][a-zA-Z0-9]*)\b([^>]*)>/g;
    const text = t => t.replace(/</g, "&lt;").replace(/>/g, "&gt;");
    let m;
    while ((m = re.exec(s))) {
      out += text(s.slice(last, m.index)); last = re.lastIndex;
      let tag = m[1].toLowerCase(); tag = ALIAS[tag] || tag;
      if (!ALLOWED.has(tag)) continue;
      const closing = m[0][1] === "/";
      if (tag === "img") {
        if (closing) continue;
        const sm = /\bsrc\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i.exec(m[2]);
        const src = sm ? (sm[1] || sm[2] || sm[3] || "").trim() : "";
        if (!src || /[:\\]/.test(src) || src.startsWith("/") || src.includes("..")) continue;
        out += `<img src="${src.replace(/"/g, "&quot;")}">`;
      } else if (tag === "br") { if (!closing) out += "<br>"; }
      else out += closing ? `</${tag}>` : `<${tag}>`;
    }
    out += text(s.slice(last));
    return out.replace(/^(\s|<br>|&nbsp;)+|(\s|<br>|&nbsp;)+$/g, "");
  }
  const imgsOf = html => [...String(html).matchAll(/<img src="([^"]+)">/g)].map(m => m[1]);
  const empty = f => !sanitize(f).replace(/<br>/g, "").trim() && !/<img/i.test(f);

  /* ---------- nota → cartas ---------- */
  const CLOZE = /\{\{c(\d+)::([\s\S]*?)(?:::([\s\S]*?))?\}\}/g;
  function noteToCards(fields, isCloze) {
    fields = fields.map(f => String(f || ""));
    if (!isCloze) {
      const rest = fields.slice(1).filter(f => !empty(f));
      return [{ ord: 0, q: sanitize(fields[0]), a: rest.map(sanitize).join("<br>") }];
    }
    const text = fields[0], extra = fields.slice(1).filter(f => !empty(f)).map(sanitize);
    const nums = [...new Set([...text.matchAll(CLOZE)].map(m => +m[1]))].sort((a, b) => a - b);
    return nums.map(n => {
      const ans = [];
      const q = text.replace(CLOZE, (_, k, body, hint) => {
        if (+k !== n) return body;
        ans.push(body);
        return "[" + (hint ? hint : "...") + "]";
      });
      return { ord: n - 1, q: sanitize(q), a: [ans.map(sanitize).join(" · ")].concat(extra).join("<br>") };
    });
  }

  /* ---------- protobuf mínimo ---------- */
  function pbRead(buf) {
    const out = []; let i = 0;
    const varint = () => { let r = 0, mul = 1, b; do { b = buf[i++]; r += (b & 0x7f) * mul; mul *= 128; } while (b & 0x80); return r; };
    while (i < buf.length) {
      const key = varint(), field = Math.floor(key / 8), wt = key & 7;
      if (wt === 0) out.push({ field, v: varint() });
      else if (wt === 2) { const n = varint(); out.push({ field, bytes: buf.subarray(i, i + n) }); i += n; }
      else if (wt === 1) i += 8; else if (wt === 5) i += 4; else break;
    }
    return out;
  }
  const utf8 = b => new TextDecoder().decode(b);

  /* ---------- .apkg ---------- */
  function rows(db, sql) { const r = db.exec(sql); return r.length ? r[0].values : []; }
  function openCollection(files, deps) {
    if (files["collection.anki21b"]) return { db: new deps.SQL.Database(deps.zstd(files["collection.anki21b"])), modern: true };
    const raw = files["collection.anki21"] || files["collection.anki2"];
    if (!raw) throw new Error("apkg-sem-colecao");
    const db = new deps.SQL.Database(isZstd(raw) ? deps.zstd(raw) : raw);
    const notes = rows(db, "select flds from notes limit 2");
    if (notes.length === 1 && /^Please update to the latest Anki/i.test(notes[0][0])) throw new Error("apkg-sem-colecao");
    return { db, modern: rows(db, "select name from sqlite_master where name='notetypes'").length > 0 };
  }
  function readMedia(files, deps) {
    const map = new Map(), raw = files.media;
    if (!raw) return map;
    let names = [];
    const data = isZstd(raw) ? deps.zstd(raw) : raw;
    const txt = utf8(data).trim();
    if (txt.startsWith("{")) { const j = JSON.parse(txt); names = Object.keys(j).map(k => [k, j[k]]); }
    else pbRead(data).filter(e => e.field === 1).forEach((e, idx) => {
      const name = pbRead(e.bytes).find(x => x.field === 1);
      if (name) names.push([String(idx), utf8(name.bytes)]);
    });
    names.forEach(([k, name]) => { const f = files[k]; if (f) map.set(name, isZstd(f) ? deps.zstd(f) : f); });
    return map;
  }
  function parseApkg(bytes, deps) {
    let files;
    try { files = deps.unzipSync(bytes); } catch (e) { throw new Error("apkg-sem-colecao"); }
    const { db, modern } = openCollection(files, deps);
    try {
      const deckName = {}, clozeMid = new Set();
      if (modern) {
        rows(db, "select id, name from decks").forEach(([id, n]) => { deckName[id] = String(n).split("\x1f").join("::"); });
        rows(db, "select id, config from notetypes").forEach(([id, cfg]) => {
          const k = pbRead(cfg || new Uint8Array()).find(x => x.field === 1);
          if (k && k.v === 1) clozeMid.add(id);
        });
      } else {
        const [dj, mj] = rows(db, "select decks, models from col")[0];
        Object.values(JSON.parse(dj)).forEach(d => { deckName[d.id] = d.name; });
        Object.values(JSON.parse(mj)).forEach(m => { if (m.type === 1) clozeMid.add(+m.id); });
      }
      const notes = {};
      rows(db, "select id, mid, flds from notes").forEach(([id, mid, flds]) => { notes[id] = { mid, fields: String(flds).split("\x1f") }; });
      const cards = [], seen = new Set(), counts = {}, cache = {};
      rows(db, "select nid, ord, did from cards order by nid, ord").forEach(([nid, ord, did]) => {
        const n = notes[nid]; if (!n) return;
        const cloze = clozeMid.has(n.mid) || (!n.fields.slice(1).some(f => f) && /\{\{c\d+::/.test(n.fields[0]));
        if (!cloze && ord !== 0) return; // "Básico (e invertido)": 1 carta só
        const list = cache[nid] || (cache[nid] = noteToCards(n.fields, cloze));
        const c = cloze ? list.find(x => x.ord === ord) : list[0];
        if (!c || !c.q) return;
        const ankiId = cloze ? `${nid}:c${ord + 1}` : String(nid);
        if (seen.has(ankiId)) return; seen.add(ankiId);
        const deck = deckName[did] || "Anki";
        counts[deck] = (counts[deck] || 0) + 1;
        cards.push({ ankiId, deck, q: c.q, a: c.a, imgs: [...new Set(imgsOf(c.q).concat(imgsOf(c.a)))] });
      });
      const media = readMedia(files, deps), used = new Set(cards.flatMap(c => c.imgs));
      for (const k of [...media.keys()]) if (!used.has(k)) media.delete(k);
      return { decks: Object.keys(counts).map(name => ({ name, count: counts[name] })), cards, media };
    } finally { db.close(); }
  }

  const AnkiCore = { parseApkg, noteToCards, sanitize, imgsOf };
  if (typeof module !== "undefined" && module.exports) module.exports = AnkiCore;
  else { root.VR = root.VR || {}; root.VR.AnkiCore = AnkiCore; }
})(typeof self !== "undefined" ? self : this);
