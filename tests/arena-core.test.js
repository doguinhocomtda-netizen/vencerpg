const test = require("node:test");
const assert = require("node:assert");
const A = require("../js/vr/vr-arena-core.js");
const DAY = 86400000, now = 1765700000000;
const rng = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(9);

test("constantes do Dojo v12", () => {
  assert.deepEqual(Object.keys(A.DISC), ["numeros", "nomes", "rostos", "textos"]);
  assert.deepEqual(Object.keys(A.MODES), ["livre", "tempo", "custom"]);
  assert.ok(A.PRESETS.numeros.some(p => p.n === 500 && p.t === 60));
});
test("gen", () => {
  const it = A.gen("numeros", { n: 40, g: 2 }, rng, {});
  assert.equal(it.length, 20); assert.ok(it.every(x => /^\d\d$/.test(x)));
  const nm = A.gen("nomes", { n: 15 }, rng, {});
  assert.equal(nm.length, 15); assert.equal(new Set(nm.map(p => p.first + p.last)).size, 15);
  const fc = A.gen("rostos", { n: 4 }, rng, { randomLook: () => ({ skin: 1 }) });
  assert.equal(fc.length, 4); assert.deepEqual(fc[0].look, { skin: 1 });
  const tx = A.gen("textos", { chunk: "linha" }, rng, { text: "a b\n\nc d e\n" });
  assert.deepEqual(tx, ["a b", "c d e"]);
  const t3 = A.gen("textos", { chunk: 2, mode: "custom", n: 3 }, rng, { text: "um dois tres quatro cinco" });
  assert.deepEqual(t3, ["um dois", "tres quatro"]);
});
test("limitOf", () => {
  assert.deepEqual(A.limitOf({ mode: "custom", n: 500, t: 60 }), { n: 500, ms: 3600000 });
  assert.deepEqual(A.limitOf({ mode: "livre", n: 40 }), { n: 40, ms: null });
  assert.deepEqual(A.limitOf({ mode: "tempo", t: 2 }), { n: Infinity, ms: 120000 });
});
test("score", () => {
  assert.deepEqual(pick(A.score("nomes", [{ first: "João", last: "Silva" }], ["Joao Silva"])), { ok: 2, total: 2, acc: 1 });
  assert.deepEqual(pick(A.score("rostos", [{ first: "Ana", last: "Souza" }, { first: "Caio", last: "Lima" }], ["ana", ""])), { ok: 1, total: 4, acc: 0.25 });
  assert.deepEqual(pick(A.score("numeros", ["1234", "56"], ["1294", "56"])), { ok: 5, total: 6, acc: 5 / 6 });
  assert.deepEqual(pick(A.score("textos", ["o rato roeu a roupa"], ["O rato a roupa"])), { ok: 4, total: 5, acc: 0.8 });
});
const pick = r => ({ ok: r.ok, total: r.total, acc: r.acc });
test("retentionDue: 1 antes de 7, sem duplicar", () => {
  const h = [{ id: "a", at: now - 10 * DAY }, { id: "b", at: now - 2 * 3600000 }, { id: "c", at: now - 8 * DAY, ret: { 1: { acc: 1 } } }, { id: "d", at: now - 8 * DAY, ret: { 1: {}, 7: {} } }];
  assert.deepEqual(A.retentionDue(h, now), [{ id: "a", day: 1 }, { id: "c", day: 7 }]);
});
test("slowest", () => {
  assert.deepEqual(A.slowest([100, 900, 300], ["a", "b", "c"], 2).map(x => x.i), [1, 2]);
});
