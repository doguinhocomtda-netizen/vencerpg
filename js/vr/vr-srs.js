/* VENCERPG — revisão espaçada (puro; Node e navegador)
   Notas: 0 De novo · 1 Difícil · 2 Bom · 3 Fácil. 0/1/2 = regra antiga (errei/quase/acertei). */
(function (root) {
  const DAY = 86400000, HOUR = 3600000;
  const STAGES = [0, 1, 3, 7, 16, 30, 60]; // dias
  function grade(c, g, now) {
    c.last = now;
    if (g >= 2) {
      c.hits = (c.hits || 0) + 1;
      c.stage = Math.min(STAGES.length - 1, (c.stage || 0) + (g === 3 ? 2 : 1));
      c.due = now + STAGES[c.stage] * DAY - HOUR;
    } else if (g === 1) {
      c.hits = (c.hits || 0) + 1;
      c.due = now + Math.max(1, STAGES[Math.max(1, c.stage || 0)] / 2) * DAY - HOUR;
    } else {
      c.miss = (c.miss || 0) + 1; c.stage = 0; c.due = now + 20 * 60000;
    }
    return c;
  }
  const SRS = { STAGES, grade };
  if (typeof module !== "undefined" && module.exports) module.exports = SRS;
  else { root.VR = root.VR || {}; root.VR.SRS = STAGES; root.VR.gradeCard = grade; }
})(typeof self !== "undefined" ? self : this);
