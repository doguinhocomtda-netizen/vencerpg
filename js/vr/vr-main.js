/* VENCERPG — boot */
(function (VR) {
  "use strict";
  function start() {
    const S = VR.load();
    VR.World.init(document.getElementById("world"));
    VR.bindHud();
    VR.Villains.tick();
    VR.checkFreeze();
    VR.World.regen();
    const idx = Math.min(Math.max(0, S.cur.map || 0), S.unlocked - 1);
    const m = VR.map(idx);
    const ok = S.cur.x >= 0 && VR.walkable(m.t[S.cur.y * m.W + S.cur.x]);
    VR.World.enter(idx, ok ? [S.cur.x, S.cur.y] : null, !S.onboarded);
    if (VR.Library && !VR.Library.active && VR.Library.activeBooks) VR.Library.active = VR.Library.activeBooks;
    VR.emit("boot");
    if (!S.onboarded) VR.intro().then(() => { VR.World.enter(0, null); VR.dayOpen(); VR.emit("onboarded"); if (VR.PANELS.deveres) setTimeout(() => VR.openPanel("deveres"), 900); });
    else {
      VR.dayOpen();
      const n = VR.Cards.syncDojo(); if (n) setTimeout(() => VR.toast(n + " erro(s) do Dojo viraram cartas do Reflexo."), 2500);
    }
    window.__vr = VR; // testes
    if ("serviceWorker" in navigator && location.protocol.startsWith("http")) navigator.serviceWorker.register("sw.js").catch(() => {});
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})(window.VR);
