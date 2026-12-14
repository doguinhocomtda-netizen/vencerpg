process.env.TZ = "America/Maceio";
const test = require("node:test");
const assert = require("node:assert");
const { build } = require("../js/vr/vr-notify-plan.js");
const at = (d, h, m = 0) => new Date(2026, 11, d, h, m).getTime();
const now = at(14, 8, 0); // 14/12 08:00
const OFF = { on: false };
const prefs = (o = {}) => Object.assign({ on: true, cards: { on: true, hm: "17:30" }, memo: { on: true, hm: "13:30" }, reflexo: { on: true, hm: "21:30" }, duties: { on: true }, villains: { on: true } }, o);
const base = (o = {}) => Object.assign({ prefs: prefs(), sleepCut: 23, dueCards: 0, duties: [], villains: [] }, o);
const hm = t => { const d = new Date(t); return d.getHours() * 60 + d.getMinutes(); };
const day = t => new Date(t).getDate();

test("cartas só com vencidas", () => {
  const none = build(base({ prefs: prefs({ memo: OFF, reflexo: OFF }) }), now);
  assert.equal(none.filter(x => x.go === "cartas").length, 0);
  const some = build(base({ dueCards: 12, prefs: prefs({ memo: OFF, reflexo: OFF }) }), now);
  const c = some.filter(x => x.go === "cartas");
  assert.equal(c.length, 7); assert.equal(hm(c[0].at), 17 * 60 + 30); assert.equal(day(c[0].at), 14);
  assert.match(c[0].text, /12/);
});
test("dever com hora: 30 min antes", () => {
  const r = build(base({ duties: [{ id: "d1", title: "Ler CPM", at: at(14, 15, 0) }, { id: "d2", title: "Sem hora", at: null }] }), now);
  const d = r.filter(x => x.go.startsWith("dever:"));
  assert.equal(d.length, 1); assert.equal(d[0].go, "dever:d1"); assert.equal(d[0].at, at(14, 14, 30));
});
test("vilão: início e 24 h antes do fim", () => {
  const v = { id: "v1", name: "Hidra", start: at(15, 10), end: at(18, 10), status: "ativo" };
  const r = build(base({ villains: [v] }), now).filter(x => x.go === "vilao:v1");
  assert.deepEqual(r.map(x => x.at), [at(15, 10), at(17, 10)]);
  assert.equal(build(base({ villains: [{ ...v, status: "derrotado" }] }), now).filter(x => x.go === "vilao:v1").length, 0);
});
test("teto 6 por dia, prioridade", () => {
  const duties = [10, 11, 12, 13].map((h, i) => ({ id: "d" + i, title: "D" + i, at: at(14, h) }));
  const villains = [14, 15, 16].map((h, i) => ({ id: "v" + i, name: "V" + i, start: at(14, h), end: at(30, 10), status: "ativo" }));
  const r = build(base({ duties, villains, dueCards: 3 }), now).filter(x => day(x.at) === 14);
  assert.equal(r.length, 6);
  assert.equal(r.filter(x => x.go.startsWith("dever:")).length, 4);
  assert.equal(r.filter(x => x.go.startsWith("vilao:")).length, 2);
});
test("sono: depois do corte vira 30 min antes do corte; antes das 7h descarta", () => {
  const r = build(base({ sleepCut: 23, prefs: prefs({ reflexo: { on: true, hm: "23:40" }, memo: { on: true, hm: "06:30" } }) }), now);
  const rf = r.filter(x => x.go === "reflexo");
  assert.equal(rf.length, 7); assert.equal(hm(rf[0].at), 22 * 60 + 30);
  assert.equal(r.filter(x => x.go === "mente").length, 0);
  const late = build(base({ sleepCut: 23 }), at(14, 22, 45)).filter(x => x.go === "reflexo");
  assert.equal(day(late[0].at), 15); // 22:30 de hoje já passou
});
test("prefs.on=false → []", () => { assert.deepEqual(build(base({ prefs: prefs({ on: false }), dueCards: 5 }), now), []); });
test("só futuro, até 7 dias, ordenado, máx 36", () => {
  const duties = Array.from({ length: 60 }, (_, i) => ({ id: "d" + i, title: "x", at: now + (i + 1) * 3 * 3600000 }));
  const r = build(base({ duties, dueCards: 1 }), now);
  assert.ok(r.length <= 36); assert.ok(r.every((x, i) => x.at > now && x.at <= now + 7 * 86400000 && (i === 0 || r[i - 1].at <= x.at)));
});
test("retenção do Coliseu pendente muda o texto do aviso de memória", () => {
  const r = build(base({ arenaDue: 2, prefs: prefs({ cards: OFF, reflexo: OFF }) }), now).filter(x => x.go === "mente");
  assert.equal(r.length, 7); assert.match(r[0].text, /retenção/); assert.match(r[0].text, /\(2\)/);
  const n = build(base({ prefs: prefs({ cards: OFF, reflexo: OFF }) }), now).filter(x => x.go === "mente");
  assert.doesNotMatch(n[0].text, /retenção/);
});
