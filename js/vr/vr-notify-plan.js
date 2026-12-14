/* VENCERPG — plano de avisos (puro; Node e navegador)
   build(input, now) -> [{ at, title, text, go }] para os próximos 7 dias.
   Regras: máx. 6 por dia (prioridade dever > vilão > cartas > Reflexo > memorização);
   nada depois do corte de sono (adianta para 30 min antes) nem antes das 07:00 (descarta). */
(function (root) {
  const MIN = 60000, HOUR = 60 * MIN, DAY = 24 * HOUR, MAX = 36, PER_DAY = 6;
  const PRI = { dever: 0, vilao: 1, cartas: 2, reflexo: 3, mente: 4 };
  const parseHm = s => { const m = /^(\d{1,2}):(\d{2})$/.exec(String(s || "")); return m ? [+m[1], +m[2]] : null; };
  const atDay = (base, d, h, m) => { const x = new Date(base); x.setDate(x.getDate() + d); x.setHours(h, m, 0, 0); return x.getTime(); };
  const dayKey = t => { const d = new Date(t); return d.getFullYear() * 10000 + d.getMonth() * 100 + d.getDate(); };
  const on = p => !!(p && p.on);

  /* ajusta ao sono; devolve null se não couber */
  function fitSleep(t, cut) {
    const d = new Date(t), h = d.getHours() + d.getMinutes() / 60;
    if (h < 7) return null;
    if (h >= cut) {
      const target = cut - 0.5, x = new Date(t);
      x.setHours(Math.floor(target), Math.round((target % 1) * 60), 0, 0);
      return x.getTime();
    }
    return t;
  }

  function build(input, now) {
    const p = input.prefs || {};
    if (!p.on) return [];
    const cut = typeof input.sleepCut === "number" ? input.sleepCut : 23;
    const end = now + 7 * DAY, out = [];
    const push = (at, kind, title, text, go) => { out.push({ at, kind, title, text, go }); };
    const daily = (pref, kind, title, text) => {
      const hm = parseHm(pref.hm); if (!hm) return;
      for (let d = 0; d <= 7; d++) push(atDay(now, d, hm[0], hm[1]), kind, title, typeof text === "function" ? text(d) : text, kind);
    };
    if (on(p.cards) && input.dueCards > 0) daily(p.cards, "cartas", "Cartas esperando", d => d === 0 ? `${input.dueCards} carta${input.dueCards === 1 ? "" : "s"} para revisar. Uma runa e já conta.` : "Hora das cartas. Revise as que venceram hoje.");
    if (on(p.memo)) daily(p.memo, "mente", "Treino de memória", input.arenaDue > 0 ? `Prova de retenção do Coliseu pendente (${input.arenaDue}). Sem rever: só recordar.` : "Palácios, PAO ou Coliseu: 10 minutos e o reino acende.");
    if (on(p.reflexo)) daily(p.reflexo, "reflexo", "Check-in do Reflexo", "O Reflexo apostou contra você hoje. Venha conferir.");
    if (on(p.duties)) (input.duties || []).forEach(d => { if (d && d.at) push(d.at - 30 * MIN, "dever", "Dever em 30 min", d.title || "Dever", "dever:" + d.id); });
    if (on(p.villains)) (input.villains || []).forEach(v => {
      if (!v || v.status === "derrotado" || v.status === "fugiu") return;
      push(v.start, "vilao", `${v.name} apareceu`, "Ele está no calabouço. Enfrente antes que fique mais forte.", "vilao:" + v.id);
      push(v.end - DAY, "vilao", `${v.name} foge amanhã`, "Se não for enfrentado, volta mais forte noutro canto.", "vilao:" + v.id);
    });
    const fitted = [];
    out.forEach(x => { const at = fitSleep(x.at, cut); if (at != null && at > now && at <= end) fitted.push(Object.assign(x, { at })); });
    const byDay = {};
    fitted.forEach(x => (byDay[dayKey(x.at)] = byDay[dayKey(x.at)] || []).push(x));
    const kept = [];
    Object.values(byDay).forEach(list => {
      list.sort((a, b) => PRI[a.kind] - PRI[b.kind] || a.at - b.at);
      kept.push(...list.slice(0, PER_DAY));
    });
    return kept.sort((a, b) => a.at - b.at).slice(0, MAX).map(({ at, title, text, go }) => ({ at, title, text, go }));
  }

  const NotifyPlan = { build };
  if (typeof module !== "undefined" && module.exports) module.exports = NotifyPlan;
  else { root.VR = root.VR || {}; root.VR.NotifyPlan = NotifyPlan; }
})(typeof self !== "undefined" ? self : this);
