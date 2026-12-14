/* Dojo da Memória v7 — casca no estilo Instagram
   · barra inferior só com ícones + botão de perfil (rosto do herói)
   · Início com fileira de "stories" (atalhos com anel em gradiente) e feed de cartões
   lucide-names: house swords timer compass menu sun-moon */
(() => {
  const STORIES = [
    ["quest", "Jornada", "sword", { tab: "arena" }], ["numbers", "Números", "boost"], ["reading", "Leitura", "book"],
    ["palaces", "Palácios", "map"], ["director", "Diretor", "telescope"], ["pao", "PAO", "crystal"],
    ["words", "Palavras", "feather"], ["progress", "Progresso", "medal"]
  ];
  const heroFace = () => { try { return Art.face(Store.s.quest.hero); } catch (e) { return ""; } };

  function paintProfileBtn() {
    const f = heroFace();
    document.querySelectorAll("#mobProfile .ig-av, #sideProfile .ig-av").forEach(x => x.innerHTML = f);
  }

  function stories(root) {
    const head = root.querySelector(".page-head");
    const row = document.createElement("div");
    row.className = "ig-stories";
    let pend = 0; try { pend = Quest.pending ? Quest.pending() : 0; } catch (e) {}
    row.innerHTML = `<button class="ig-story is-me" data-go="quest" data-tab="heroi"><span class="ig-ring">${heroFace()}</span><small>Seu herói</small></button>` +
      STORIES.map(([v, n, ic, p]) => `<button class="ig-story${v === "quest" && pend ? " is-new" : ""}" data-go="${v}"${p && p.tab ? ` data-tab="${p.tab}"` : ""}><span class="ig-ring">${Art.icon(ic)}</span><small>${n}</small></button>`).join("");
    if (head) head.after(row); else root.prepend(row);
    row.querySelectorAll("[data-go]").forEach(b => b.onclick = () => App.go(b.dataset.go, b.dataset.tab ? { tab: b.dataset.tab } : {}));
  }

  const baseHome = Views.home.render;
  Views.home.render = function (el, params) {
    const r = baseHome.apply(this, arguments);
    try { stories(el); el.classList.add("ig-feed"); } catch (e) { console.warn(e); }
    return r;
  };

  const baseGo = App.go;
  App.go = function (name, params) {
    const r = baseGo.apply(this, arguments);
    const b = document.getElementById("mobProfile");
    const prof = name === "quest" && params && params.tab === "heroi";
    if (b) b.classList.toggle("active", prof);
    if (prof) document.querySelectorAll('.mnav-btn[data-v="quest"]').forEach(x => x.classList.remove("active"));
    paintProfileBtn();
    return r;
  };

  document.addEventListener("DOMContentLoaded", () => {
    // o boot liga os botões ao go() interno; religa ao App.go para o perfil acompanhar
    document.querySelectorAll(".nav-item[data-v], .mnav-btn[data-v]").forEach(x => x.onclick = () => App.go(x.dataset.v));
    paintProfileBtn();
    const b = document.getElementById("mobProfile");
    if (b) b.onclick = () => App.go("quest", { tab: "heroi" });
    const s = document.getElementById("sideProfile");
    if (s) s.onclick = () => App.go("quest", { tab: "heroi" });
  });
  window.Shell = { paintProfileBtn };
})();
