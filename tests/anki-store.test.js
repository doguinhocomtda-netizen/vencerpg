require("fake-indexeddb/auto");
const test = require("node:test");
const assert = require("node:assert");
const S = require("../js/vr/vr-anki-store.js");
const now = 1765700000000;
const parsed = () => ({
  decks: [{ name: "A", count: 2 }, { name: "B", count: 1 }],
  cards: [
    { ankiId: "1", deck: "A", q: "q1", a: "a1", imgs: ["x.png"] },
    { ankiId: "2", deck: "A", q: "q2", a: "a2", imgs: [] },
    { ankiId: "3", deck: "B", q: "q3", a: "a3", imgs: ["y.png"] }
  ],
  media: new Map([["x.png", new Uint8Array([1, 2])], ["y.png", new Uint8Array([3])]])
});
test.beforeEach(async () => { await S._reset(); });

test("importa e reimporta sem duplicar, mantendo agenda", async () => {
  assert.deepEqual(await S.upsertDeck(parsed(), { now }), { added: 3, updated: 0 });
  const [c] = (await S.all("A")).filter(c => c.ankiId === "1");
  assert.equal(c.stage, 0); assert.equal(c.due, now); assert.equal(c.hits, 0);
  c.stage = 4; c.due = now + 999; await S.put(c);
  const p = parsed(); p.cards[0].q = "q1 novo";
  assert.deepEqual(await S.upsertDeck(p, { now: now + 5 }), { added: 0, updated: 3 });
  const [c2] = (await S.all("A")).filter(c => c.ankiId === "1");
  assert.equal(c2.q, "q1 novo"); assert.equal(c2.stage, 4); assert.equal(c2.due, now + 999);
});
test("só os baralhos escolhidos", async () => {
  assert.deepEqual(await S.upsertDeck(parsed(), { now, only: ["B"] }), { added: 1, updated: 0 });
  assert.equal((await S.all("A")).length, 0);
  assert.equal(await S.media("x.png"), null);
});
test("due ordena, filtra por baralho e limite; fresh; countDue", async () => {
  await S.upsertDeck(parsed(), { now });
  const all = await S.all("A"); all[0].due = now + 10; all[0].hits = 1; await S.put(all[0]);
  assert.equal(await S.countDue(now), 2);
  const d = await S.due(null, now + 20, 10); assert.deepEqual(d.map(c => c.ankiId), ["2", "3", "1"]);
  assert.deepEqual((await S.due("B", now, 10)).map(c => c.ankiId), ["3"]);
  assert.equal((await S.due(null, now, 1)).length, 1);
  assert.deepEqual((await S.fresh("A", 10)).map(c => c.ankiId), ["2"]);
});
test("apagar baralho remove cartas e mídia órfã", async () => {
  await S.upsertDeck(parsed(), { now });
  await S.deleteDeck("A");
  assert.equal((await S.all("A")).length, 0);
  assert.equal(await S.media("x.png"), null);
  const y = await S.media("y.png"); assert.equal(y.size, 1);
});
test("exportAll / importAll", async () => {
  await S.upsertDeck(parsed(), { now });
  const dump = await S.exportAll();
  await S._reset();
  await S.importAll(JSON.parse(JSON.stringify(dump)));
  assert.equal((await S.all("A")).length, 2);
  assert.equal((await S.media("x.png")).size, 2);
});

test("importAll sanitiza backup hostil", async () => {
  await S._reset();
  await S.importAll({ kind: "vencerpg-anki", v: 1, media: [], cards: [
    { ankiId: "h1", deck: "X", html: true, q: '<img src=x onerror="alert(1)"><b>ok</b>', a: '<svg onload=alert(1)>', imgs: ["../a.png", "b.png", "http://x/y.png"], stage: 2, due: 5, hits: 1, miss: 0, last: 0, evil: "z" }
  ] });
  const [c] = await S.all();
  assert.ok(!/onerror|onload|svg/i.test(c.q + c.a), c.q + " | " + c.a);
  assert.ok(c.q.includes("<b>ok</b>"));
  assert.deepStrictEqual(c.imgs, ["b.png"]);
  assert.strictEqual(c.evil, undefined);
  assert.strictEqual(c.stage, 2);
});
