const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs"), path = require("path");
const { unzipSync } = require("fflate");
const { decompress } = require("fzstd");
const initSqlJs = require("sql.js");
const { parseApkg, noteToCards, sanitize } = require("../js/vr/vr-anki-core.js");
const read = f => new Uint8Array(fs.readFileSync(path.join(__dirname, "fixtures", f)));
let deps;
test.before(async () => { deps = { unzipSync, zstd: decompress, SQL: await initSqlJs() }; });

test("antigo: cartoes_cpm", () => {
  const r = parseApkg(read("legacy.apkg"), deps);
  assert.equal(r.cards.length, 33);
  assert.ok(r.cards.every(c => c.q && c.deck === "PMAL CFO - Penal Militar (CPM)"));
  assert.match(r.cards[0].a, /^(CERTO|ERRADO)<br>/);
  assert.deepEqual(r.decks, [{ name: "PMAL CFO - Penal Militar (CPM)", count: 33 }]);
});
test("novo: usa anki21b, ignora carta 'atualize'", () => {
  const r = parseApkg(read("modern.apkg"), deps);
  assert.deepEqual(r.decks.map(d => d.name).sort(), ["Teste::Sub"]);
  assert.ok(!r.cards.some(c => /update|atualiz/i.test(c.q)));
  assert.equal(r.cards.length, 5); // 3 básicas + 2 lacunas
  assert.ok(r.cards.some(c => c.ankiId.endsWith(":c2")));
});
test("omissão: 1 carta por número, dica", () => {
  const cs = noteToCards(["{{c1::Recife::capital}} e {{c2::Maceió}}", ""], true);
  assert.equal(cs.length, 2);
  assert.equal(cs[0].q, "[capital] e Maceió"); assert.equal(cs[0].a, "Recife");
  assert.equal(cs[1].q, "Recife e [...]"); assert.equal(cs[1].a, "Maceió");
});
test("básico: frente=campo1, verso=demais não vazios", () => {
  assert.deepEqual(noteToCards(["Q", "A", "", "Extra"], false), [{ ord: 0, q: "Q", a: "A<br>Extra" }]);
});
test("imagem vem na mídia", () => {
  const r = parseApkg(read("modern.apkg"), deps);
  const c = r.cards.find(c => c.imgs.length);
  assert.equal(c.imgs[0], "bandeira.png");
  assert.equal([...r.media.get("bandeira.png").slice(0, 4)].join(","), "137,80,78,71");
});
test("sanitize tira script e atributos", () => {
  assert.equal(sanitize('<b onclick="x">a</b><script>1</script><img src="f.png" onerror="y">'), '<b>a</b><img src="f.png">');
  assert.equal(sanitize('<img src="javascript:alert(1)">x [sound:a.mp3]'), "x");
  assert.equal(sanitize("1 < 2 & <a href=x>link</a>"), "1 &lt; 2 & link");
});
test("sem coleção → erro claro", () => {
  const { zipSync } = require("fflate");
  assert.throws(() => parseApkg(zipSync({ "x.txt": new Uint8Array([1]) }), deps), /apkg-sem-colecao/);
});
