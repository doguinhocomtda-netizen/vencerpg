const test = require("node:test");
const assert = require("node:assert");
const N = require("../js/vr/vr-nums-core.js");
const now = 1765700000000, H = 3600000;
const mk = () => ({ codeStats: {}, flags: {}, settings: { targetMs: 1500, restHours: 72 } });
const rng = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(42);

test("record e mediana dos últimos 8", () => {
  const st = mk();
  [100, 200, 300, 400, 500, 600, 700, 800, 900, 1000].forEach(ms => N.record(st, "07", ms, true, now));
  assert.equal(st.codeStats["07"].hit, 10);
  assert.equal(N.median(st, "07"), 650); // 300..1000
  assert.equal(N.median(st, "08"), null);
  N.record(st, "07", 50, false, now); assert.equal(N.errRate(st, "07"), 1 / 11);
  for (let i = 0; i < 50; i++) N.record(st, "07", 1, true, now);
  assert.equal(st.codeStats["07"].s.length, 40);
});
test("peso de código sem dados = 3 (+1,5 descanso só com treino antigo)", () => {
  const st = mk();
  assert.equal(N.weight(st, "11", now), 3);
  st.codeStats["12"] = { hit: 1, err: 0, last: now - 80 * H, s: [1500] };
  assert.equal(N.weight(st, "12", now), 1 + 1.5);
  st.flags["12"] = "x"; assert.equal(N.weight(st, "12", now), 4.5);
});
test("fila lentos = 35% piores; varredura cobre tudo; década filtra", () => {
  const st = mk();
  N.CODES.forEach((c, i) => { st.codeStats[c] = { hit: 1, err: 0, last: now, s: [100 + i * 100] }; });
  const q = N.queue(st, { mode: "lentos", n: 200, decade: "all" }, rng, now);
  const cut = 100 + 65 * 100;
  assert.ok(q.every(c => N.median(st, c) >= cut), "só lentos");
  const v = N.queue(st, { mode: "varredura", n: 100, decade: "all" }, rng, now);
  assert.equal(new Set(v).size, 100);
  const d = N.queue(st, { mode: "peso", n: 30, decade: "3" }, rng, now);
  assert.ok(d.every(c => c[0] === "3")); assert.equal(d.length, 30);
  for (let i = 1; i < d.length; i++) assert.notEqual(d[i], d[i - 1]);
});
test("flash adaptativo", () => {
  assert.equal(N.flashAdapt(1200, 95), 1100);
  assert.equal(N.flashAdapt(1200, 60), 1400);
  assert.equal(N.flashAdapt(250, 99), 250);
  assert.equal(N.flashAdapt(5000, 10), 5000);
  assert.equal(N.flashAdapt(1200, 80), 1200);
});
test("calor sem dados = traço; com dados dá nível", () => {
  const st = mk();
  assert.deepEqual(N.heat(st, "42", "tempo", now), { level: null, sub: "—" });
  st.codeStats["42"] = { hit: 1, err: 1, last: now - 2 * H, s: [3000] };
  assert.equal(N.heat(st, "42", "tempo", now).level, 1);
  assert.equal(N.heat(st, "42", "erro", now).sub, "50%");
  assert.ok(N.heat(st, "42", "idade", now).level > 0);
});
test("digitsScore e stressCombos", () => {
  assert.deepEqual(N.digitsScore("1234", "1294"), { ok: 3, total: 4 });
  assert.deepEqual(N.digitsScore("12", "123"), { ok: 2, total: 2 });
  const c = N.stressCombos(5, rng); assert.equal(c.length, 5); assert.ok(c.every(x => /^\d{6}$/.test(x)));
});
test("dezena numérica (vem do chip) filtra e não trava", () => {
  const R = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(5), st2 = { codeStats: {}, flags: {}, settings: { targetMs: 1500, restHours: 72 } };
  const v = N.queue(st2, { mode: "varredura", n: 12, decade: 3 }, R, 1765700000000);
  assert.equal(v.length, 12); assert.ok(v.every(c => c[0] === "3"));
  const z = N.queue(st2, { mode: "peso", n: 5, decade: 0 }, R, 1765700000000);
  assert.ok(z.length === 5 && z.every(c => c && c[0] === "0"));
  assert.deepEqual(N.queue(st2, { mode: "varredura", n: 5, decade: "x" }, R, 1765700000000), []);
});
