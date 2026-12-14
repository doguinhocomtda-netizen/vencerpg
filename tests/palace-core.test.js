const test = require("node:test");
const assert = require("node:assert");
const P = require("../js/vr/vr-palace-core.js");
const now = 1765700000000, H = 3600000, DAY = 24 * H;
const rng = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(7);
const pal = (id, n) => ({ id, name: "P" + id, loci: Array.from({ length: n }, (_, i) => ({ name: "L" + i, room: i < 3 ? "Sala" : "Quarto", item: "" })) });

test("força: base, decaimento depois de 3 dias, sem dados", () => {
  assert.equal(P.forca({ n: 10, ok: 8, mid: 0, last: now }, now), 0.8);
  assert.equal(P.cor(0.8), "good"); assert.equal(P.cor(0.5), "mid"); assert.equal(P.cor(0.49), "bad"); assert.equal(P.cor(null), "none");
  assert.ok(Math.abs(P.forca({ n: 10, ok: 8, mid: 0, last: now }, now + 33 * DAY) - 0.8 * Math.pow(0.97, 30)) < 1e-9);
  assert.equal(P.forca({ n: 4, ok: 2, mid: 2, last: now }, now), 0.75);
  assert.equal(P.forca(null, now), null);
});
test("gradeLocus soma", () => {
  const s = {}; P.gradeLocus(s, "k", 2, now); P.gradeLocus(s, "k", 1, now); P.gradeLocus(s, "k", 0, now);
  assert.deepEqual(s.k, { n: 3, ok: 1, mid: 1, last: now });
});
test("RAM: palácio de 2 lóci só com vizinhos não gera; 5 lóci sempre válido", () => {
  assert.equal(P.ramQuestion([pal("a", 2)], { nb: true }, rng), null);
  const p = pal("b", 5);
  for (let k = 0; k < 200; k++) {
    const q = P.ramQuestion([p], { nb: true, room: true, num: true, jump: true, idx: true }, rng);
    assert.ok(q && q.prompt && q.answer, JSON.stringify(q));
    assert.ok(q.i >= 0 && q.i < 5);
  }
  assert.equal(P.ramQuestion([], { idx: true }, rng), null);
  assert.equal(P.ramQuestion([p], {}, rng), null);
});
test("fila fracos primeiro", () => {
  const p = pal("c", 3), items = p.loci.map((l, i) => ({ p, l, i })), st = {};
  st[P.lkey(p, p.loci[0])] = { n: 10, ok: 9, mid: 0, last: now };
  st[P.lkey(p, p.loci[1])] = { n: 10, ok: 2, mid: 0, last: now };
  const q = P.flashQueue(items, { modo: "num", ordem: "fracos", n: 3 }, st, rng, now);
  assert.ok(q.findIndex(x => x.i === 1) < q.findIndex(x => x.i === 0));
  assert.deepEqual(P.flashQueue(items, { ordem: "rev", n: 3 }, st, rng, now).map(x => x.i), [2, 1, 0]);
  assert.equal(P.flashQueue(items, { ordem: "seq", n: 2 }, st, rng, now).length, 2);
});
test("rodízio: restLeft, off, nextFree", () => {
  const rest = {}; P.markUsed(rest, "a", now - 10 * H);
  assert.equal(P.restLeft({ id: "a" }, rest, 72, now), 62);
  assert.equal(P.restLeft({ id: "z" }, rest, 72, now), 0);
  rest.a.off = true; assert.equal(P.restLeft({ id: "a" }, rest, 72, now), 0);
  const r2 = {}; P.markUsed(r2, "a", now - 10 * H); P.markUsed(r2, "b", now - 50 * H);
  const ps = [pal("a", 3), pal("b", 3)];
  assert.equal(P.nextFree(ps, r2, 72, now).id, "b");
  P.markUsed(r2, "b", now); assert.equal(P.nextFree(ps, r2, 72, now).id, "a");
  assert.equal(P.nextFree([pal("e", 0), pal("f", 2)], {}, 72, now).id, "f");
});
test("nextFree ignora palácio fora do rodízio", () => {
  const r = {}; P.markUsed(r, "a", now - 100 * H); r.a.off = true; P.markUsed(r, "b", now - 80 * H);
  assert.equal(P.nextFree([pal("a", 3), pal("b", 3)], r, 72, now).id, "b");
  const r2 = { a: { last: 0, off: true } };
  assert.equal(P.nextFree([pal("a", 3)], r2, 72, now), null);
});
