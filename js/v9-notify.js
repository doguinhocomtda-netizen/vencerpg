/* Dojo da Memória v9 — lembretes
   · o app monta a agenda (diárias, revisões vencidas, vilão prestes a evoluir, missões com horário)
   · Android: window.DojoNative agenda no sistema e o aviso chega com o app fechado
   · PC/navegador: só com o app aberto (Notification API)
   lucide-names: bell */
window.Notifier = (() => {
  const st = () => { const s = Store.s.settings; if (!s.notif) s.notif = { on: false, daily: "20:00", rev: "09:00", vil: true, tasks: true }; return s.notif; };
  const native = () => !!window.DojoNative;
  const at = (off, hhmm) => { const d = new Date(); d.setDate(d.getDate() + off); const [h, m] = String(hhmm || "09:00").split(":").map(Number); d.setHours(h || 0, m || 0, 0, 0); return d.getTime(); };

  function plan() {
    const n = st(), out = [], now = Date.now();
    if (!n.on) return out;
    const q = Quest.Q();
    const dailies = q.tasks.filter(t => t.type === "diaria" && !t.archived);
    for (let i = 0; i < 7; i++) {
      const t = at(i, n.daily); if (t <= now) continue;
      if (i === 0) { const pend = Quest.pending().filter(x => x.type === "diaria").length; if (pend) out.push({ at: t, title: "Diárias pendentes", text: `Faltam ${pend} diária${pend > 1 ? "s" : ""} hoje. Se ficarem para amanhã, os vilões cobram.` }); }
      else if (dailies.length) out.push({ at: t, title: "Hora das diárias", text: `Você tem ${dailies.length} diária${dailies.length > 1 ? "s" : ""}. Mantenha a ofensiva!` });
    }
    for (let i = 0; i < 3; i++) {
      const t = at(i, n.rev); if (t <= now) continue;
      const c = SRS.dueCount(t);
      if (c) out.push({ at: t, title: "Revisões no feed", text: `${c} revis${c > 1 ? "ões" : "ão"} de PAO e palácios esperando. Leva poucos minutos.` });
    }
    if (n.vil) q.bosses.filter(b => !b.defeated).forEach(b => {
      const fc = Quest.vForecast(b); if (!fc) return;
      out.push({ at: Math.max(now + 30 * 60000, at(fc - 1, "19:00")), title: `${b.name} vai evoluir`, text: `Se nada mudar, ele sobe para o nível ${(b.lvl || 1) + 1} ${fc <= 1 ? "amanhã" : "em " + fc + " dias"}. Conclua uma missão dele para atrasar.` });
    });
    if (n.tasks) q.tasks.forEach(t => {
      const a = Quest.dueAt(t); if (!a) return;
      if (a - 30 * 60000 > now) out.push({ at: a - 30 * 60000, title: `Em 30 min: ${t.title}`, text: `Missão marcada para ${t.at}.` });
      if (a + 3600000 > now) out.push({ at: a + 3600000, title: `Atrasada: ${t.title}`, text: "Cada hora parada alimenta o vilão. Ainda dá tempo!" });
    });
    return out.sort((x, y) => x.at - y.at).slice(0, 40);
  }

  let timers = [], deb = 0;
  function show(title, text) {
    if (native()) return window.DojoNative.test(title, text);
    try {
      if (navigator.serviceWorker && navigator.serviceWorker.controller) navigator.serviceWorker.ready.then(r => r.showNotification(title, { body: text, icon: "assets/icons/icon-192.png" }));
      else new Notification(title, { body: text, icon: "assets/icons/icon-192.png" });
    } catch (e) {}
  }
  function sync() {
    try {
      const p = plan();
      if (native()) { window.DojoNative.schedule(JSON.stringify(p)); return p.length; }
      timers.forEach(clearTimeout); timers = [];
      if (!("Notification" in window) || Notification.permission !== "granted") return 0;
      p.filter(x => x.at - Date.now() < 86400000).forEach(x => timers.push(setTimeout(() => show(x.title, x.text), x.at - Date.now())));
      return p.length;
    } catch (e) { console.warn("lembretes:", e); return 0; }
  }
  const soon = () => { clearTimeout(deb); deb = setTimeout(sync, 1500); };
  const permitted = () => native() ? window.DojoNative.permitted() : ("Notification" in window && Notification.permission === "granted");
  async function enable() {
    st().on = true; Store.save();
    if (native()) { if (!window.DojoNative.permitted()) window.DojoNative.requestPermission(); }
    else if ("Notification" in window && Notification.permission === "default") { try { await Notification.requestPermission(); } catch (e) {} }
    sync();
  }
  function disable() { st().on = false; Store.save(); sync(); }

  /* cartão em Ajustes › Metas & IA */
  const prevDraw = Views.install.draw;
  Views.install.draw = function () {
    const r = prevDraw.apply(this, arguments);
    try {
      if (this.tab !== "settings") return r;
      const n = st(), body = this.el.querySelector("#instBody");
      const c = document.createElement("div");
      c.className = "card"; c.style.marginBottom = "12px";
      const ios = window.IOS && IOS.isIOS;
      const status = ios && !window.DojoNative ? (n.on ? "No iPhone os lembretes só aparecem com o app aberto (limite da Apple para apps instalados pela Tela de Início)." : "Desligados. No iPhone eles só aparecem com o app aberto.") : !n.on ? "Desligados." : permitted() ? (native() ? "Ligados: chegam mesmo com o app fechado." : "Ligados: no PC/navegador só aparecem com o app aberto.") : "Ligados, mas falta permitir as notificações no aparelho.";
      c.innerHTML = `<div class="card-title">Lembretes</div>
        <p class="muted" style="margin:0 0 10px;font-size:14px">${status}</p>
        <div class="field">${App.pills("notifOn", [["1", "Ligados"], ["0", "Desligados"]], n.on ? "1" : "0")}</div>
        <div class="grid grid-2"><div class="field"><label>Lembrete das diárias</label><input type="time" id="nDaily" value="${n.daily}"></div><div class="field"><label>Revisões do feed</label><input type="time" id="nRev" value="${n.rev}"></div></div>
        <label class="z-check"><input type="checkbox" id="nVil" ${n.vil ? "checked" : ""}> Avisar quando um vilão estiver para evoluir</label>
        <label class="z-check"><input type="checkbox" id="nTask" ${n.tasks ? "checked" : ""}> Avisar 30 min antes e 1 h depois de missões com horário</label>
        <div class="row" style="gap:8px;margin-top:10px"><button class="btn" id="nTest"><i data-lucide="bell"></i> Testar agora</button><span class="muted" id="nCount" style="font-size:12.5px"></span></div>`;
      body.prepend(c);
      const count = () => { const k = plan().length; c.querySelector("#nCount").textContent = n.on ? `${k} lembrete${k === 1 ? "" : "s"} agendado${k === 1 ? "" : "s"}` : ""; };
      App.bindPills(c, (k, v) => { if (v === "1") enable().then(() => this.draw()); else { disable(); this.draw(); } });
      c.querySelector("#nDaily").onchange = e => { n.daily = e.target.value || "20:00"; Store.save(); sync(); count(); };
      c.querySelector("#nRev").onchange = e => { n.rev = e.target.value || "09:00"; Store.save(); sync(); count(); };
      c.querySelector("#nVil").onchange = e => { n.vil = e.target.checked; Store.save(); sync(); count(); };
      c.querySelector("#nTask").onchange = e => { n.tasks = e.target.checked; Store.save(); sync(); count(); };
      c.querySelector("#nTest").onclick = async () => { if (!permitted()) await enable(); show("Dojo da Memória", "Lembretes funcionando! É assim que os avisos vão chegar."); if (!permitted()) U.toast("Permita as notificações no aparelho para receber os lembretes."); };
      count(); U.icons(c);
    } catch (e) { console.warn("lembretes:", e); }
    return r;
  };

  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") sync(); });
  document.addEventListener("DOMContentLoaded", () => {
    const go = App.go;
    App.go = function () { const r = go.apply(this, arguments); soon(); return r; };
    soon();
    // atraso por hora também conta com o app aberto
    setInterval(() => { try { if (Quest.hourTick()) App.refreshBadges(); } catch (e) {} }, 10 * 60000);
  });
  return { plan, sync, enable, disable, isOn: () => st().on, permitted, show };
})();
