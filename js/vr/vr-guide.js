/* ==========================================================================
   VENCERPG v2.5 — Guia: "Como jogar".
   · VR.Guide.tour(el): 6 cartões curtos na abertura (depois do questionário,
     da criação do herói e da história)
   · painel "guia": manual completo, uma seção por funcionalidade
   · botão "?" no topo de todo painel + explicação automática na 1ª vez que
     cada painel é aberto (S.guide.seen[id]); dá para desligar nos Ajustes
   Pesquisa (onboarding de jogos): ensinar no contexto e na hora do uso,
   em pedaços curtos, com uma ação por vez; manual sempre a um toque.
   ========================================================================== */
(function (VR) {
  "use strict";
  const U = VR.U, esc = U.esc;
  const st = () => { const S = VR.S; S.guide = S.guide || { seen: {}, auto: true }; S.guide.seen = S.guide.seen || {}; return S.guide; };

  /* cartões da abertura: o essencial para jogar hoje */
  const TOUR = [
    { ic: "map", t: "Ande pelo calabouço", d: "Arraste o dedo, use o direcional na tela ou as setas do teclado. A névoa abre onde você passa e a lanterna gasta óleo: agir de verdade reacende a luz." },
    { ic: "sword", t: "Seus deveres viram inimigos", d: "No Quadro de Deveres, escreva o que precisa fazer hoje (estudar 25 min, ler 10 páginas, treinar). Cada dever vira um monstro no mapa. Encoste nele e toque em Enfrentar." },
    { ic: "crystal", t: "Só lembrar causa dano", d: "Nas batalhas você responde de memória. Acertou: golpe. Errou: vira ponto de retorno e volta na revisão espaçada, sem bronca." },
    { ic: "coin", t: "Ação real dá XP e ouro", d: "3 ações no dia = dia vencido. O primeiro golpe do dia vale mais. Depois da hora de dormir nada dá XP: sono também é treino." },
    { ic: "book", t: "A cidade e os treinos", d: "No menu: Biblioteca (livros, PDFs e poemas para decorar), Coliseu e Minijogos (memória), Palácios, Mercador e Guarda-roupa, Classe e poderes." },
    { ic: "scroll", t: "Ajuda em todo lugar", d: "Todo painel tem um botão ? no topo, e o manual completo fica em Menu › Como jogar. Na primeira vez que você abrir cada parte, ela se explica." }
  ];

  /* manual: chave = id do painel */
  const G = {
    basico: { t: "Primeiros passos", d: "O Vencerpg transforma o seu dia real em um RPG.", li: ["Ande: arraste o dedo, use o direcional ou as setas.", "Perto de algo, aparece um botão de ação no rodapé (Enfrentar, Abrir, Falar).", "Topo da tela: nível, vida, lanterna, ouro, sequência e a contagem da sua prova.", "Menu (ícone da cidade) abre todas as partes do jogo.", "Dia vencido = 3 ações reais. Sequência semanal: 5 de 7 dias."], tip: "Comece pequeno: um dever de 10 minutos já acende o caminho." },
    deveres: { t: "Quadro de Deveres", d: "Seus deveres reais viram inimigos no mapa.", li: ["Monstro: tarefa única e concreta (ex.: ler 10 páginas).", "Hábito: tarefa que se repete, com uma versão mínima para dias difíceis.", "Chefe: projeto grande dividido em fases.", "Névoa: tarefa vaga; quebre-a em passos antes de atacar.", "Adiar sobe a patente do inimigo; vencer depois rende bônus de revanche."], tip: "Escreva o verbo e o tamanho: “Resolver 10 questões” é melhor que “estudar”." },
    viloes: { t: "Bestiário (vilões de prazo)", d: "Assuntos grandes com data, escondidos no mapa.", li: ["Cada vilão tem uma janela de tempo; o prazo aparece no card.", "Tipos: cartas (perguntas), números, palácio, missão com cronômetro.", "Rastrear liga a bússola até ele.", "Vencer rende XP, ouro e às vezes peças de roupa."], tip: "Dois vilões ativos por vez é o ideal." },
    grimorio: { t: "Grimório", d: "Suas cartas de pergunta e resposta.", li: ["Cartas vêm dos vilões, da Biblioteca, do Dojo e do Anki.", "Errou? A carta vira ponto de retorno e volta em 1, 3, 7 e 14 dias.", "Revisão rápida: responda as cartas vencidas de hoje."], tip: "Tente lembrar antes de virar a carta: é isso que fixa." },
    reflexo: { t: "Lago dos Espelhos (o Reflexo)", d: "A versão de você que planeja e não executa.", li: ["Ele comenta o seu dia e propõe apostas concretas.", "Duelo de erros: revisite o que você errou.", "Check-in da noite: “você se traiu hoje?”.", "Modo leve para dias pesados e sessão lado a lado (body double)."], tip: "O tom (acolhedor, provocador, tático ou silêncio) muda nos Ajustes." },
    biblioteca: { t: "Biblioteca", d: "Tudo o que você lê e decora.", li: ["Livros viram torres: 10 páginas por andar.", "Pergaminhos: textos, notas e PDFs viram leitura e cartas.", "Visões: áudios e vídeos para ouvir e depois lembrar.", "Vitrais: slides e imagens com partes escondidas.", "Decorar: poemas e textos; importe um PDF, escolha o trecho e treine nos minijogos."], tip: "Arquivos ficam só no aparelho e não vão no backup." },
    minijogos: { t: "Minijogos", d: "Treinos curtos de memória em tela cheia.", li: ["Textos: complete lacunas, ordene versos, digite as iniciais.", "Cartas: pares, sequência e flash.", "Use os seus poemas e trechos de PDF da Biblioteca.", "Cada partida dura 1 a 3 minutos."], tip: "Faça um minijogo antes de dormir: ajuda a consolidar." },
    arena: { t: "Coliseu", d: "Treino com tempo contra o seu recorde.", li: ["Números, nomes, rostos e textos.", "Modos: teste livre, por tempo e personalizado.", "Mede o tempo de cada item e a retenção em 1 e 7 dias."], tip: "Bata o Fantasma do Recorde por pouco: progresso pequeno conta." },
    bosque: { t: "Bosque dos Sussurros", d: "Palavras aleatórias em colunas de 20, 2 minutos.", li: ["Memorize em ordem, depois escreva o que lembrar.", "Pontuação de campeonato: coluna perfeita vale 20."], tip: "Junte as palavras numa história absurda." },
    forja: { t: "Forja dos Números", d: "Seu sistema PAO 00–99.", li: ["Cada número vira Pessoa, Ação e Objeto.", "Coleção mostra o que falta criar.", "Treinos de velocidade para tornar a imagem automática."], tip: "Imagens exageradas e engraçadas grudam mais." },
    numeros: { t: "Treinos de Números", d: "Exercícios focados para números.", li: ["Reflexo 00–99 por código.", "Mapa de calor: onde você erra e demora.", "Flash adaptativo, 80 dígitos, tabela e cirurgia PAO."], tip: "Treine primeiro os números do mapa de calor vermelho." },
    aquecimento: { t: "Aquecimento", d: "2 minutos: 10 dígitos e 10 palavras.", li: ["Bom para começar o dia de estudo.", "Conta como ação real."], tip: "" },
    palacios: { t: "Palácios", d: "Palácios da memória (método de loci).", li: ["Monte lugares no mapa com 5 lóci por cômodo.", "Coloque 1 item por lócus.", "Revise em lista ou andando na névoa.", "Espaçamento: 1, 3, 7 e 14 dias."], tip: "Funciona melhor para listas em ordem." },
    teatro: { t: "Teatro do Diretor", d: "Cenas absurdas para lembrar.", li: ["Monte uma cena com personagens e objetos.", "Quanto mais estranha, mais fácil de lembrar."], tip: "" },
    academia: { t: "Academia dos Mestres", d: "Lições curtas sobre memória e estudo.", li: ["Cada lição tem um teste rápido.", "Concluir libera vantagens no jogo."], tip: "" },
    importar: { t: "Importar", d: "Traga material de fora.", li: ["Backup do Dojo ou do Vencerpg.", "Lista PAO colada ou em .txt/.csv.", "Palácios colados e baralhos do Anki.", "Tudo é somado; repetidos são ignorados."], tip: "" },
    classe: { t: "Classe e poderes", d: "Sua classe dá passivos e poderes com cargas diárias.", li: ["7 classes, cada uma com um estilo (dano, ouro, luz, velocidade...).", "Aliados podem ser chamados no mapa.", "As cargas renovam todo dia."], tip: "O questionário do Oráculo recomenda a classe que combina com você." },
    perfil: { t: "Perfil (Oráculo)", d: "Questionário que ajusta o jogo a você.", li: ["16 perguntas rápidas.", "Define tom do Reflexo, tamanho das sessões e vilões do perfil.", "Pode refazer quando quiser."], tip: "" },
    heroi: { t: "Herói", d: "Atributos, troféus, guarda-roupa e companheiro.", li: ["Atributos medem o que você fez nos últimos 30 dias.", "Guarda-roupa: peças comuns são grátis; as outras vêm do Mercador, da Temporada ou de vilões.", "Salve até 3 visuais e use o Aleatório.", "Corpo e cabelo mudam de graça."], tip: "" },
    loja: { t: "Mercador", d: "Gaste o ouro ganho com ação real.", li: ["Balcão do dia com desconto.", "Catálogo completo de roupas, auras, trilhas e temas.", "Arsenal: botas, mochila, bússola, lanterna e consumíveis."], tip: "Escudo de sequência protege um dia ruim." },
    temporada: { t: "Temporada", d: "Capítulo da semana e passe sem prazo.", li: ["Metas semanais rendem recompensas.", "O passe não expira: avance no seu ritmo."], tip: "" },
    progresso: { t: "Meu progresso", d: "Resultados reais, não só pontos.", li: ["Placar 5/7, páginas lidas, questões, sono.", "Prontidão por assunto."], tip: "" },
    ajustes: { t: "Ajustes (Torre do Guardião)", d: "Sono, ritmo, som e backup.", li: ["Hora de dormir: depois dela nada dá XP.", "Provas e metas com data para a contagem do topo.", "Teto diário de XP e inimigos por dia.", "Exportar e importar backup.", "Ligar ou desligar as explicações automáticas."], tip: "Faça um backup por semana." },
    mapa: { t: "Mapa da Lembrança", d: "Reinos e viagem rápida.", li: ["Cada reino tem runas, baús e santuários.", "Viaje para reinos já visitados."], tip: "" },
    guilda: { t: "Guilda", d: "Amigos, desafios e suas versões.", li: ["Suas versões: o Constante, o Executor, o Estrategista.", "Desafios com amigos."], tip: "" }
  };
  VR.GUIDE = G;

  const sec = (k, open) => { const g = G[k]; if (!g) return ""; return `<details class="vr-gd" ${open ? "open" : ""}><summary><b>${esc(g.t)}</b><small>${esc(g.d)}</small></summary><ul>${g.li.map(x => `<li>${esc(x)}</li>`).join("")}</ul>${g.tip ? `<p class="vr-gd-tip"><b>Dica:</b> ${esc(g.tip)}</p>` : ""}${VR.PANELS && VR.PANELS[k] && k !== "basico" ? `<button class="vr-btn sm ghost" data-gopen="${k}">Abrir ${esc(g.t.split(" (")[0])}</button>` : ""}</details>`; };

  function help(k) {
    const g = G[k]; if (!g) return;
    VR.sheet({ title: g.t, eyebrow: "Como funciona", cls: "small vr-gd-sheet", body: `<p class="vr-p">${esc(g.d)}</p><ul class="vr-gd-ul">${g.li.map(x => `<li>${esc(x)}</li>`).join("")}</ul>${g.tip ? `<p class="vr-gd-tip"><b>Dica:</b> ${esc(g.tip)}</p>` : ""}<div class="vr-row end"><button class="vr-btn ghost sm" data-all>Manual completo</button><button class="vr-btn" data-close>Entendi</button></div>`,
      render: sh => { sh.body.querySelector("[data-all]").onclick = () => { VR.openPanel("guia", k); }; } });
  }

  function panel(focus) {
    const groups = [["Começo", ["basico", "deveres", "viloes", "grimorio", "reflexo"]], ["Mente e estudo", ["biblioteca", "minijogos", "arena", "bosque", "forja", "numeros", "aquecimento", "palacios", "teatro", "academia", "importar"]], ["Cidade", ["classe", "perfil", "heroi", "loja", "temporada", "progresso", "ajustes", "mapa", "guilda"]]];
    VR.sheet({ title: "Como jogar", eyebrow: "Manual do Vencerpg", cls: "full", render: sh => {
      sh.set(`<div class="vr-row wrap"><button class="vr-btn sm" data-tour>Rever o resumo (1 min)</button>${VR.intro ? `<button class="vr-btn sm ghost" data-intro>Ver a abertura</button>` : ""}</div>
        ${groups.map(([n, ks]) => `<h3 class="vr-h3">${n}</h3>${ks.map(k => sec(k, k === focus)).join("")}`).join("")}`);
      sh.body.querySelectorAll("[data-gopen]").forEach(b => b.onclick = () => VR.openPanel(b.dataset.gopen));
      sh.body.querySelector("[data-tour]").onclick = () => { sh.close(true); tourSheet(); };
      const iv = sh.body.querySelector("[data-intro]"); if (iv) iv.onclick = () => { sh.close(true); VR.intro(true); };
      const f = focus && sh.body.querySelector("details[open]"); if (f) setTimeout(() => f.scrollIntoView({ block: "start" }), 60);
    } });
  }
  VR.registerPanel("guia", { title: "Como jogar", desc: "Manual de todas as partes do jogo", icon: "scroll", group: "cidade", open: a => panel(a) });

  /* cartões (abertura e "rever o resumo") */
  function cards(el, done, inSheet) {
    let i = 0;
    const draw = () => {
      const c = TOUR[i];
      el.innerHTML = `<div class="vr-tour"><div class="vr-tour-bars">${TOUR.map((_, j) => `<i class="${j < i ? "done" : j === i ? "on" : ""}"></i>`).join("")}</div>
        <span class="vr-eyebrow"><i></i>Como jogar · ${i + 1} de ${TOUR.length}</span>
        <div class="vr-tour-ic" aria-hidden="true"><img src="${U.url("assets/px/icons/" + c.ic + ".webp")}" alt=""></div><h2>${esc(c.t)}</h2><p>${esc(c.d)}</p>
        <div class="vr-row end">${i ? `<button class="vr-btn ghost" data-b>Voltar</button>` : `<button class="vr-btn ghost" data-skip>Pular</button>`}<button class="vr-btn big" data-n>${i < TOUR.length - 1 ? "Próximo →" : inSheet ? "Fechar" : "Escolher meus vilões →"}</button></div></div>`;
      el.querySelector("[data-n]").onclick = () => { if (i < TOUR.length - 1) { i++; draw(); } else done(); };
      const b = el.querySelector("[data-b]"); if (b) b.onclick = () => { i--; draw(); };
      const s = el.querySelector("[data-skip]"); if (s) s.onclick = () => done();
    };
    draw();
  }
  function tourSheet() { const sh = VR.sheet({ title: "", cls: "small vr-tour-sheet" }); cards(sh.body, () => sh.close(true), true); }
  VR.Guide = { tour: el => new Promise(r => cards(el, r, false)), help, open: panel, G };

  /* "?" em todo painel + explicação na primeira abertura */
  function hook() {
    Object.keys(VR.PANELS || {}).forEach(id => {
      const P = VR.PANELS[id]; if (!P || P._g || !P.open || id === "guia") return;
      const orig = P.open; P._g = true;
      P.open = function (arg) {
        const n0 = document.querySelectorAll(".vr-sheet-wrap").length;
        const r = orig.apply(this, arguments);
        const key = G[id] ? id : null; if (!key) return r;
        requestAnimationFrame(() => {
          const ws = document.querySelectorAll(".vr-sheet-wrap"); if (ws.length <= n0 && ws.length === 0) return;
          const top = ws[ws.length - 1], h = top && top.querySelector(".vr-sheet-h");
          if (h && !h.querySelector(".vr-help")) { const b = document.createElement("button"); b.className = "vr-help"; b.setAttribute("aria-label", "Como funciona"); b.textContent = "?"; b.onclick = e => { e.stopPropagation(); help(key); }; const x = h.querySelector(".vr-x"); h.insertBefore(b, x || null); }
          const g = st();
          if (g.auto !== false && !g.seen[key] && VR.S.onboarded) { g.seen[key] = Date.now(); VR.save(); setTimeout(() => help(key), 250); }
        });
        return r;
      };
    });
  }
  VR.on("boot", hook); setTimeout(hook, 0);
  VR.Guide.hook = hook;
})(window.VR);
