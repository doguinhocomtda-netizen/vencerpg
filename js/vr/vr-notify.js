/* VENCERPG — avisos (check-ins)
   · monta o plano (vr-notify-plan.js) e agenda no Android (DojoNative.scheduleVr: chega com o app fechado)
   · no navegador: Notification API só com o app aberto (próximas 12 h)
   · VR.go(destino): o toque no aviso abre a coisa certa
   API: VR.Notify.{reschedule, prefs, enable, test, permitted, native}, VR.go */
(function (VR) {
  const U = VR.U;
  const DEF = () => ({ on: false, cards: { on: true, hm: "17:30" }, memo: { on: true, hm: "13:30" }, reflexo: { on: true, hm: "21:30" }, duties: { on: true }, villains: { on: true } });
  function prefs() {
    const s = VR.S.settings, d = DEF();
    if (!s.notify) s.notify = d;
    for (const k in d) if (s.notify[k] === undefined) s.notify[k] = d[k];
    return s.notify;
  }
  const native = () => !!(window.DojoNative && DojoNative.scheduleVr);
  const permitted = () => {
    if (window.DojoNative && DojoNative.permitted) { try { return !!DojoNative.permitted(); } catch (e) { return false; } }
    return "Notification" in window && Notification.permission === "granted";
  };
  async function askPermission() {
    if (window.DojoNative && DojoNative.requestPermission) { try { DojoNative.requestPermission(); } catch (e) {} return; }
    if ("Notification" in window && Notification.permission === "default") { try { await Notification.requestPermission(); } catch (e) {} }
  }

  /* deveres com horário = âncora com HH:MM explícito ("13:30", "às 15:00") */
  const hmOf = a => { const m = String(a || "").match(/(\d{1,2}):(\d{2})/); return m && +m[1] < 24 && +m[2] < 60 ? [+m[1], +m[2]] : null; };
  function dutyTimes(now) {
    const out = [];
    if (!VR.Duties) return out;
    VR.Duties.all().forEach(d => {
      if (["feito", "abandonado"].includes(d.status)) return;
      const hm = hmOf(d.anchor); if (!hm) return;
      for (let k = 0; k < 7; k++) {
        const day = new Date(now); day.setDate(day.getDate() + k); day.setHours(hm[0], hm[1], 0, 0);
        if (d.type === "habito") {
          if (!(d.perWeek > 0) && !(d.days || []).includes(day.getDay())) continue;
          const key = U.dk(day);
          if (d.log && d.log[key] && d.log[key].done) continue;
          out.push({ id: d.id, title: d.title, at: day.getTime() });
        } else {
          if (d.status !== "hoje") return;
          const dueDay = d.due ? new Date(d.due + "T00:00:00") : null;
          if (dueDay && dueDay > day && k === 0) { const t = new Date(dueDay); t.setHours(hm[0], hm[1], 0, 0); out.push({ id: d.id, title: d.title, at: t.getTime() }); return; }
          out.push({ id: d.id, title: d.title, at: day.getTime() });
          return; // dever único: só a próxima ocorrência
        }
      }
    });
    return out;
  }
  async function input(now) {
    let anki = 0;
    try { if (VR.AnkiStore && VR.S.anki && VR.S.anki.decks.length) anki = await VR.AnkiStore.countDue(now); } catch (e) {}
    const ec = VR.S.econ || {};
    return {
      prefs: prefs(),
      sleepCut: (VR.S.settings.sleepHour || 23) + (ec.sleepMin || 0) / 60,
      dueCards: VR.Cards.due(now).length + anki,
      arenaDue: VR.Arena2 ? VR.Arena2.due().length : 0,
      duties: dutyTimes(now),
      villains: (VR.S.villains || []).map(v => ({ id: v.id, name: v.name, start: v.start, end: v.end, status: v.status === "derrotado" ? "derrotado" : now > v.end ? "fugiu" : "ativo" }))
    };
  }

  let webTimers = [];
  async function reschedule() {
    if (!VR.S || !VR.NotifyPlan) return 0;
    const now = Date.now();
    const plan = VR.NotifyPlan.build(await input(now), now);
    if (native()) { try { DojoNative.scheduleVr(JSON.stringify(plan)); } catch (e) { console.warn("avisos", e); } return plan.length; }
    // navegador / APK antigo sem scheduleVr: não mexe na agenda do Dojo; só avisa com o app aberto
    webTimers.forEach(clearTimeout); webTimers = [];
    if (!prefs().on || !("Notification" in window) || Notification.permission !== "granted") return 0;
    plan.filter(p => p.at - now < 12 * 3600000).forEach(p => webTimers.push(setTimeout(() => show(p.title, p.text, p.go), p.at - now)));
    return plan.length;
  }
  function show(title, text, go) {
    try {
      const n = new Notification(title, { body: text, icon: U.url("assets/icons/icon-192.png"), tag: go || title });
      n.onclick = () => { window.focus(); if (go) VR.go(go); n.close(); };
    } catch (e) {}
  }
  function test() {
    const t = "Vencerpg", x = "Avisos funcionando! É assim que os check-ins vão chegar.";
    if (window.DojoNative && DojoNative.test) { try { DojoNative.test(t, x); } catch (e) {} return; }
    if ("Notification" in window && Notification.permission === "granted") show(t, x, "");
  }
  async function enable(on) {
    prefs().on = !!on; VR.save();
    if (on && !permitted()) await askPermission();
    return reschedule();
  }

  /* ---------- destino do aviso ---------- */
  VR.go = function (dest) {
    const s = String(dest || ""), i = s.indexOf(":"), kind = i < 0 ? s : s.slice(0, i), arg = i < 0 ? "" : s.slice(i + 1);
    try {
      switch (kind) {
        case "cartas": VR.openPanel("grimorio"); return true;
        case "mente": VR.openPanel("mente"); return true;
        case "reflexo": VR.openPanel("reflexo"); return true;
        case "baralho": VR.openPanel("biblioteca", "baralhos"); return true;
        case "dever": if (VR.Duties && VR.Duties.get(arg)) { VR.Duties.open(arg); return true; } return false;
        case "vilao": if ((VR.S.villains || []).some(v => v.id === arg)) { VR.openPanel("viloes"); return true; } return false;
        default: return false;
      }
    } catch (e) { console.warn("VR.go", e); return false; }
  };

  let timer = 0;
  const soon = () => { clearTimeout(timer); timer = setTimeout(reschedule, 5000); };
  VR.on("boot", () => {
    setTimeout(reschedule, 1500);
    setTimeout(() => { try { const g = window.DojoNative && DojoNative.takeGo ? DojoNative.takeGo() : ""; if (g && VR.S.onboarded) VR.go(g); } catch (e) {} }, 1200);
  });
  VR.on("beforesave", soon);
  VR.on("anki:changed", soon);

  VR.Notify = { reschedule, prefs, enable, test, permitted, native, _input: input };
})(window.VR);
