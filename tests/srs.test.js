const test = require("node:test");
const assert = require("node:assert");
const { grade } = require("../js/vr/vr-srs.js");
const DAY = 86400000, HOUR = 3600000, now = 1765700000000;
const c0 = (stage) => ({ stage, hits: 0, miss: 0 });

test("De novo zera e volta em 20 min", () => { const c = c0(3); grade(c, 0, now); assert.equal(c.stage, 0); assert.equal(c.due, now + 20 * 60000); assert.equal(c.miss, 1); assert.equal(c.last, now); });
test("Difícil = quase atual: mantém estágio, metade do intervalo, mín 1 dia", () => { const c = c0(3); grade(c, 1, now); assert.equal(c.stage, 3); assert.equal(c.due, now + 3.5 * DAY - HOUR); const n = c0(0); grade(n, 1, now); assert.equal(n.due, now + 1 * DAY - HOUR); assert.equal(n.hits, 1); });
test("Bom sobe 1", () => { const c = c0(2); grade(c, 2, now); assert.equal(c.stage, 3); assert.equal(c.due, now + 7 * DAY - HOUR); });
test("Fácil sobe 2 com teto", () => { const c = c0(5); grade(c, 3, now); assert.equal(c.stage, 6); assert.equal(c.due, now + 60 * DAY - HOUR); assert.equal(c.hits, 1); const d = c0(1); grade(d, 3, now); assert.equal(d.stage, 3); });
