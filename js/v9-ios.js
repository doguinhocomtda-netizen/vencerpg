/* Dojo da Memória v9 — iPhone/iPad (app web instalado pela Tela de Início)
   · no Safari (fora do app instalado): cartão no Início ensinando a instalar
   · instalado: pede armazenamento persistente (o iOS apaga dados de sites não instalados após 7 dias sem uso)
   lucide-names: share */
window.IOS = (() => {
  const ua = navigator.userAgent || "";
  const isIOS = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const standalone = window.navigator.standalone === true || (window.matchMedia && matchMedia("(display-mode: standalone)").matches);
  if (isIOS) document.documentElement.classList.add("is-ios");
  if (isIOS && standalone) { try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch (e) {} }

  function card() {
    const c = document.createElement("section");
    c.className = "card ios-card";
    c.innerHTML = `<div class="card-title">Instale no iPhone</div>
      <ol class="ios-steps">
        <li>Toque em <b>Compartilhar</b> <span class="ios-share" aria-hidden="true">⬆︎</span> na barra do Safari.</li>
        <li>Escolha <b>Adicionar à Tela de Início</b> e toque em <b>Adicionar</b>.</li>
        <li>Abra o Dojo pelo ícone novo: funciona offline, em tela cheia, e seus dados ficam guardados.</li>
      </ol>
      <p class="muted" style="font-size:12.5px;margin:8px 0 0">Aberto só pelo Safari, o iOS pode apagar os dados após 7 dias sem uso. Instalado, não.</p>
      <div class="row" style="margin-top:10px"><button class="btn" data-ios-hide>Agora não</button></div>`;
    c.querySelector("[data-ios-hide]").onclick = () => { Store.s.settings.iosHint = Date.now(); Store.save(); c.remove(); };
    return c;
  }
  document.addEventListener("DOMContentLoaded", () => {
    if (!isIOS || standalone || !window.Views || !Views.home) return;
    const prev = Views.home.render;
    Views.home.render = function (el) {
      const r = prev.apply(this, arguments);
      try {
        const h = Store.s.settings.iosHint;
        if (!h || Date.now() - h > 3 * 86400000) el.prepend(card());
      } catch (e) {}
      return r;
    };
  });
  return { isIOS, standalone };
})();
