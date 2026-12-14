/* Dojo da Memória v10 — boas-vindas
   · Tutorial de início (cartões deslizáveis) explicando a finalidade e a mecânica do app
   · Questionário rápido (objetivo, profissão, hobbies, jeito de ser, tempo, experiência)
     → gera missões-vilão pequenas e básicas, personalizadas (o usuário escolhe quais aceitar)
   · Usuário antigo: aviso de novidades da v10 com atalho para o tutorial e o questionário
   lucide-names: chevron-left chevron-right x sparkles check */
window.Onboard = (() => {
  const esc = s => U.esc(String(s == null ? "" : s));
  const Q = () => Quest.Q();
  const dk = ts => Store.dayKey(ts);
  const addDays = n => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + n); return dk(d.getTime()); };

  /* ---------- tutorial ---------- */
  function slides() {
    const h = (() => { try { return Q().hero; } catch (e) { return {}; } })();
    const hero = (o = {}) => Art.hero(h && h.name ? h : { gender: "f", skin: 2, hair: "rabo", hairColor: Art.HAIRC[1], eyes: "determinado", eye: 2, colors: { body: Art.BODYC[0] }, eq: { body: "camisa" } }, { noBg: true, ...o });
    const mon = k => Art.boss({ kind: k, color: "#7C3AED" }, { state: "idle" });
    return [
      { t: "Bem-vindo ao Dojo da Memória", d: "Aqui você treina a memória com as técnicas dos grandes mnemonistas, de Simônides a Dominic O'Brien, e transforma o que precisa memorizar ou concluir numa aventura de RPG.", art: `<div class="ob-duo">${hero({ pose: "walk" })}</div>`, bg: "dojo" },
      { t: "Cada missão é um vilão", d: "Diga o que quer memorizar ou concluir hoje e divida em etapas. Nasce um vilão com a sua cara: cada etapa feita é um golpe nele, e concluir a missão é o <b>FATALITY</b>.", art: `<div class="ob-duo">${hero({ pose: "attack", face: "side" })}<div class="ob-mon">${mon("hydra")}</div></div>`, bg: "castelo" },
      { t: "Se você parar, ele reage", d: "Missão parada faz o vilão <b>se regenerar e atacar</b> a sua vida. Perto do prazo ele fica mais agressivo e, se o prazo passa, evolui. Você escolhe o ritmo: calmo, normal ou implacável.", art: `<div class="ob-duo">${hero({ pose: "hurt" })}<div class="ob-mon ob-rage">${mon("shadow_dragon")}</div></div>`, bg: "cosmos" },
      { t: "Treinos rendem XP e dano", d: "PAO, palácios, números, textos e palavras: cada treino dá XP, moedas e tira vida do vilão que você escolher como alvo.", art: `<div class="ob-icons">${["crystal", "map", "bolt", "book", "feather"].map(i => Art.icon(i)).join("")}</div>`, bg: "quartel" },
      { t: "Um feed que te faz lembrar", d: "O Início é um feed infinito, como o do Instagram: stories, dicas dos mestres e cartões de revisão que voltam no tempo certo (1, 3, 7, 14, 30 e 60 dias). Quando acaba o que vence hoje, aparece <b>Você está em dia</b>.", art: `<div class="ob-phone"><i></i><i></i><i></i></div>`, bg: "praia" },
      { t: "Academia dos mestres", d: "Lições curtas tiradas dos livros clássicos (Ad Herennium, Quintiliano, Lorayne, O'Brien, Lynne Kelly…) e do fórum Art of Memory, com quiz e treinos de nomes, observação e código fonético.", art: `<div class="ob-icons">${["scroll", "staff", "helm", "medal", "gem"].map(i => Art.icon(i)).join("")}</div>`, bg: "biblioteca" },
      { t: "Seu herói evolui com você", d: "Suba de nível, mantenha a ofensiva, abra baús, compre itens na loja e dispute a liga semanal. Personalize o herói como quiser: corpo, pele, cabelo, olhos, acessórios e roupas.", art: `<div class="ob-duo">${hero({ pose: "win" })}</div>`, bg: "floresta" }
    ];
  }
  function tutorial(done) {
    const S = slides(); let i = 0;
    App.modal(`<div class="ob-tut"><button class="ob-skip" data-skip>Pular</button><div class="ob-track">${S.map(s => `<section class="ob-slide"><div class="ob-art" style="background-image:url('${Art.sceneUrl(s.bg)}')">${s.art}</div><h2>${s.t}</h2><p>${s.d}</p></section>`).join("")}</div>
      <div class="ob-foot"><div class="ob-dots">${S.map((_, k) => `<i data-k="${k}"></i>`).join("")}</div><button class="g-btn g-btn-go g-btn-lg" data-next>Próximo</button></div></div>`, (m, close) => {
      m.closest(".modal-backdrop").classList.add("ob-bg");
      m.classList.add("is-sheet", "is-full");
      const tr = m.querySelector(".ob-track"), dots = [...m.querySelectorAll("[data-k]")], nb = m.querySelector("[data-next]");
      const paint = () => { i = Math.round(tr.scrollLeft / Math.max(1, tr.clientWidth)); dots.forEach((d, k) => d.classList.toggle("on", k === i)); nb.textContent = i === S.length - 1 ? "Começar" : "Próximo"; };
      tr.addEventListener("scroll", () => requestAnimationFrame(paint)); paint();
      dots.forEach(d => d.onclick = () => tr.scrollTo({ left: +d.dataset.k * tr.clientWidth, behavior: "smooth" }));
      const end = () => { Store.s.settings.tutorialSeen = Date.now(); Store.save(); close(); done && done(); };
      nb.onclick = () => { if (i >= S.length - 1) return end(); tr.scrollTo({ left: (i + 1) * tr.clientWidth, behavior: "smooth" }); };
      m.querySelector("[data-skip]").onclick = end;
    });
  }

  /* ---------- questionário ---------- */
  const QS = [
    { k: "goals", multi: true, t: "O que você quer da sua memória?", s: "Pode marcar mais de um.", o: [["prova", "Passar em prova ou concurso"], ["facul", "Faculdade ou escola"], ["trabalho", "Render mais no trabalho"], ["idioma", "Aprender um idioma"], ["livros", "Lembrar do que leio"], ["nomes", "Guardar nomes de pessoas"], ["rotina", "Organizar a rotina"], ["recorde", "Bater recordes"]] },
    { k: "job", t: "O que você faz hoje?", o: [["estudante", "Estudante"], ["concurseiro", "Concurseiro(a)"], ["saude", "Saúde"], ["direito", "Direito"], ["tech", "Tecnologia"], ["educacao", "Educação"], ["negocios", "Negócios e vendas"], ["artes", "Artes e criação"], ["outro", "Outra coisa"]] },
    { k: "likes", multi: true, t: "Do que você gosta?", s: "Suas primeiras missões usam o que você já ama.", o: [["futebol", "Futebol e esportes"], ["musica", "Música"], ["games", "Games"], ["filmes", "Filmes e séries"], ["leitura", "Leitura"], ["cozinha", "Cozinha"], ["viagem", "Viagens"], ["fe", "Fé"], ["natureza", "Natureza"], ["historia", "História"], ["ciencia", "Ciência"]] },
    { k: "style", t: "Qual frase mais combina com você?", o: [["largo", "Começo muita coisa e largo no meio"], ["planejo", "Planejo demais e não executo"], ["ultimo", "Deixo tudo para o último minuto"], ["constante", "Sou constante e quero evoluir"]] },
    { k: "time", t: "Quanto tempo por dia você tem?", o: [["5", "5 min"], ["10", "10 min"], ["20", "20 min"], ["40", "40 min ou mais"]] },
    { k: "exp", t: "Já usou técnicas de memória?", o: [["nunca", "Nunca"], ["ouvi", "Já ouvi falar"], ["palacio", "Uso palácio da memória"], ["avancado", "Avançado (PAO, competições)"]] }
  ];
  // biblioteca de missões iniciais: [chave, condição, título, técnica, etapas, nome do vilão, monstro]
  const LIB = [
    ["pal1", a => ["nunca", "ouvi"].includes(a.exp), "Monte seu primeiro palácio: 10 lugares da sua casa", "palacio", ["Escolher o trajeto pela casa", "Marcar 10 lugares bem diferentes", "Percorrer de olhos fechados, ida e volta"], "Golem do Corredor Vazio", "golem"],
    ["compras", a => ["nunca", "ouvi"].includes(a.exp), "Lista de compras de 10 itens só com imagens absurdas", "imagens", ["Escrever a lista", "Criar uma imagem exagerada por item", "Ligar cada item ao próximo", "Recitar sem olhar"], "Ogro da Lista Esquecida", "ogre"],
    ["pao", a => a.exp === "palacio" || a.exp === "avancado", "Preencha 20 códigos do PAO (00–19)", "pao", ["Escolher pessoas para 00–09", "Escolher pessoas para 10–19", "Dar ação e objeto a cada uma", "Treinar a latência 5 min"], "Esfinge dos Números", "sphinx"],
    ["pi", a => a.goals.includes("recorde") || a.exp === "avancado", "Memorize os 20 primeiros dígitos de π", "major", ["Separar 3,14159265358979323846 em pares", "Criar uma imagem por par", "Guardar num caminho de 10 lóci", "Recitar 3 vezes"], "Orbe dos Dígitos", "orb_eyes"],
    ["prova", a => a.goals.includes("prova") || a.job === "concurseiro", "Escolha 1 tema da prova e guarde 10 pontos-chave num palácio", "estudo", ["Escolher o tema e listar 10 pontos", "Criar uma imagem para cada ponto", "Guardar no palácio", "Responder 5 questões do tema"], "Hidra do Edital", "hydra"],
    ["facul", a => a.goals.includes("facul") || a.job === "estudante", "Transforme a última aula em 10 perguntas e responda de memória", "estudo", ["Fazer um mapa mental da aula", "Escrever 10 perguntas", "Responder sem consultar", "Revisar as erradas amanhã"], "Lich da Última Aula", "lich"],
    ["idioma", a => a.goals.includes("idioma"), "Aprenda 10 palavras novas com a palavra substituta", "vocab", ["Escolher 10 palavras", "Achar o som parecido de cada uma", "Criar a cena com o significado", "Usar 3 em frases"], "Serpe Poliglota", "wyvern"],
    ["livro", a => a.goals.includes("livros") || a.likes.includes("leitura"), "Guarde título, autor e 5 ideias do último livro que leu", "textos", ["Anotar as 5 ideias principais", "Criar uma imagem para cada", "Colocar num caminho curto", "Contar o livro para alguém"], "Espectro do Livro Esquecido", "spectre"],
    ["nomes", a => a.goals.includes("nomes") || ["educacao", "negocios"].includes(a.job), "Memorize nome e um traço de 5 pessoas que você vai ver", "nomes", ["Fazer o treino de nomes da Academia", "Escolher 5 pessoas reais", "Ligar o nome ao traço de cada uma", "Chamar cada uma pelo nome"], "Ceifador de Nomes", "reaper"],
    ["diario", a => a.goals.includes("rotina") || a.style === "largo", "Diário de memória: 1 imagem por dia durante 3 dias", "diario", ["Imagem do dia 1", "Imagem do dia 2", "Imagem do dia 3", "Revisar os 3 dias de olhos fechados"], "Titã dos Dias Iguais", "titan"],
    ["saude", a => a.job === "saude", "Memorize os 12 pares de nervos cranianos em ordem", "palacio", ["Marcar 12 lugares", "Criar imagens para I–VI", "Criar imagens para VII–XII", "Recitar com as funções"], "Naga dos Nervos", "naga"],
    ["direito", a => a.job === "direito", "Memorize os incisos I a X do art. 5º da Constituição", "textos", ["Ler os incisos I–X", "Uma imagem por inciso", "Guardar num caminho de 10 lóci", "Recitar a ideia de cada inciso"], "Juggernaut Constitucional", "juggernaut"],
    ["tech", a => a.job === "tech", "Memorize 10 atalhos de teclado do seu editor", "ligacao", ["Listar 10 atalhos úteis", "Uma imagem para cada tecla + ação", "Usar cada um 3 vezes hoje"], "Elemental do Atalho", "fire_elemental"],
    ["artes", a => a.job === "artes", "Memorize 10 obras e seus autores", "substituta", ["Escolher as 10 obras", "Palavra substituta para cada autor", "Ligar obra e autor", "Testar na ordem inversa"], "Dragão da Galeria", "golden_dragon"],
    ["futebol", a => a.likes.includes("futebol"), "Memorize a escalação do seu time na ordem das camisas", "palacio", ["Listar os 11 titulares", "Uma imagem por jogador num lugar do estádio", "Recitar de trás para frente"], "Troll da Arquibancada", "troll"],
    ["musica", a => a.likes.includes("musica"), "Memorize a letra de um refrão que você ama", "textos", ["Escrever o refrão", "Uma imagem por verso", "Cantar sem olhar 3 vezes"], "Sereia Desafinada", "naga"],
    ["games", a => a.likes.includes("games"), "Transforme uma fase de jogo num palácio de 10 pontos", "aninhado", ["Escolher a fase", "Marcar 10 pontos marcantes", "Guardar 10 itens nela", "Percorrer ida e volta"], "Colosso do Último Chefe", "juggernaut"],
    ["filmes", a => a.likes.includes("filmes"), "Memorize seus 10 filmes favoritos em ordem", "palacio", ["Fazer o ranking", "Uma cena de cada filme num lugar", "Recitar do 10º ao 1º"], "Wyvern dos Créditos", "wyvern"],
    ["cozinha", a => a.likes.includes("cozinha"), "Memorize uma receita inteira (ingredientes e passos)", "ligacao", ["Separar ingredientes e passos", "Ligar os ingredientes numa corrente", "Passos num caminho da cozinha", "Cozinhar sem olhar"], "Gigante da Panela", "fire_giant"],
    ["viagem", a => a.likes.includes("viagem"), "Memorize 10 países e suas capitais", "substituta", ["Escolher 10 países", "Palavra substituta para cada capital", "Ligar país e capital", "Testar salteado"], "Dragão Oriental das Capitais", "eastern_dragon"],
    ["fe", a => a.likes.includes("fe"), "Memorize um texto curto da sua fé palavra por palavra", "textos", ["Escolher o texto", "Dividir em frases", "Uma imagem por frase", "Recitar 3 vezes"], "Sombra do Esquecimento", "spectre"],
    ["natureza", a => a.likes.includes("natureza"), "Memorize 10 plantas ou aves da sua região", "substituta", ["Listar as 10", "Uma imagem para cada nome", "Reconhecer 5 na rua"], "Elemental da Mata", "earth_elemental"],
    ["historia", a => a.likes.includes("historia"), "Memorize 10 datas históricas com o código fonético", "major", ["Escolher 10 datas", "Palavra fonética para cada ano", "Ligar data e fato", "Testar salteado"], "Cavaleiro das Eras", "death_knight"],
    ["ciencia", a => a.likes.includes("ciencia"), "Memorize os 10 primeiros elementos da tabela periódica", "palacio", ["Marcar 10 lugares", "Uma imagem por elemento", "Recitar com o número atômico"], "Golem Periódico", "golem"]
  ];
  const COLORS = ["#7C3AED", "#DC2626", "#2563EB", "#16A34A", "#EA580C", "#DB2777", "#0D9488", "#CA8A04"];
  function generate(a) {
    const n = { 5: 3, 10: 3, 20: 4, 40: 5 }[a.time] || 3;
    const maxSteps = { 5: 3, 10: 4, 20: 5, 40: 6 }[a.time] || 4;
    const mode = { largo: "normal", planejo: "normal", ultimo: "implacavel", constante: "calmo" }[a.style] || "normal";
    const pool = LIB.filter(x => { try { return x[1](a); } catch (e) { return false; } });
    const out = [], techs = new Set();
    // prioridade: base (iniciante) → objetivo/profissão → gostos; variando a técnica
    const order = [...pool.filter(x => ["pal1", "compras", "pao", "pi"].includes(x[0])), ...pool.filter(x => !["pal1", "compras", "pao", "pi"].includes(x[0]) && !["futebol", "musica", "games", "filmes", "cozinha", "viagem", "fe", "natureza", "historia", "ciencia"].includes(x[0])), ...pool.filter(x => ["futebol", "musica", "games", "filmes", "cozinha", "viagem", "fe", "natureza", "historia", "ciencia"].includes(x[0])).sort(() => Math.random() - 0.5)];
    order.forEach(x => { if (out.length < n && (!techs.has(x[3]) || out.length >= n - 1)) { out.push(x); techs.add(x[3]); } });
    if (out.length < 2) out.push(LIB[0], LIB[1]);
    return out.slice(0, n).map((x, i) => ({ key: x[0], title: x[2], tech: x[3], steps: x[4].slice(0, maxSteps), name: x[5], kind: x[6], color: COLORS[i % COLORS.length], due: addDays(i + 1), mode, tier: "fraco", starter: true, on: true }));
  }
  function questionnaire(done) {
    const a = { goals: [], likes: [], job: "", style: "", time: "", exp: "" }; let i = 0;
    App.modal(`<div class="ob-q"><div class="ob-q-top"><button class="icon-btn" data-back aria-label="Voltar"><i data-lucide="chevron-left"></i></button><div class="ob-q-bar"><i></i></div><button class="ob-skip" data-skip>Pular</button></div><div class="ob-q-body"></div><button class="g-btn g-btn-go g-btn-lg" data-next style="width:100%">Continuar</button></div>`, (m, close) => {
      m.classList.add("is-sheet", "is-full");
      const body = m.querySelector(".ob-q-body"), bar = m.querySelector(".ob-q-bar i"), nb = m.querySelector("[data-next]");
      const draw = () => {
        const q = QS[i], val = a[q.k];
        bar.style.width = (i / QS.length * 100) + "%";
        body.innerHTML = `<small class="ob-q-n">Pergunta ${i + 1} de ${QS.length}</small><h2>${q.t}</h2>${q.s ? `<p class="muted">${q.s}</p>` : ""}<div class="ob-chips${q.o.length > 6 ? " grid" : ""}">${q.o.map(([k, n]) => `<button type="button" class="ob-chip${(q.multi ? val.includes(k) : val === k) ? " on" : ""}" data-o="${k}">${esc(n)}</button>`).join("")}</div>`;
        body.querySelectorAll("[data-o]").forEach(b => b.onclick = () => {
          const k = b.dataset.o;
          if (q.multi) { const ix = a[q.k].indexOf(k); ix < 0 ? a[q.k].push(k) : a[q.k].splice(ix, 1); b.classList.toggle("on"); }
          else { a[q.k] = k; body.querySelectorAll("[data-o]").forEach(x => x.classList.toggle("on", x === b)); setTimeout(() => { if (i < QS.length - 1) { i++; draw(); } else finish(); }, 220); }
          try { Quest.sfx("click"); } catch (e) {}
        });
        m.querySelector("[data-back]").style.visibility = i ? "visible" : "hidden";
        nb.hidden = !q.multi;
      };
      const finish = () => {
        if (!a.time) a.time = "10"; if (!a.exp) a.exp = "ouvi";
        Store.s.profile = { ...a, at: Date.now() }; Store.save(); close(); done && done(a);
      };
      nb.onclick = () => { if (i < QS.length - 1) { i++; draw(); } else finish(); };
      m.querySelector("[data-back]").onclick = () => { if (i) { i--; draw(); } };
      m.querySelector("[data-skip]").onclick = () => { close(); done && done(null); };
      draw();
    });
  }
  function offer(a, done) {
    const list = generate(a);
    App.modal(`<div class="ob-offer"><h2>Suas primeiras missões</h2><p class="muted">Pequenas, básicas e feitas para você. Cada uma vira um vilão fraco; as etapas são golpes e concluir é o fatality. Desmarque as que não quiser.</p>
      <div class="ob-mis">${list.map((x, i) => `<label class="ob-mi" style="--bc:${x.color}"><input type="checkbox" data-i="${i}" checked><span class="ob-mi-mon">${Art.boss({ kind: x.kind, color: x.color }, { state: "idle" })}</span><span class="ob-mi-tx"><b>${esc(x.title)}</b><small>${esc(x.name)} · ${x.steps.length} etapas · prazo ${x.due.split("-").reverse().slice(0, 2).join("/")}</small><em>${esc((Academy.tech(x.tech) || {}).name || "")}</em></span></label>`).join("")}</div>
      <button class="g-btn g-btn-go g-btn-lg" data-ok style="width:100%"><i data-lucide="swords"></i> Invocar os vilões</button><button class="btn btn-ghost" data-no style="width:100%;margin-top:6px">Prefiro criar as minhas</button></div>`, (m, close) => {
      m.classList.add("is-sheet", "is-full");
      m.querySelector("[data-ok]").onclick = () => {
        const pick = [...m.querySelectorAll("[data-i]")].filter(c => c.checked).map(c => list[+c.dataset.i]);
        pick.forEach(x => Quest.createMission(x));
        Q().settings.onboarded = true; Store.save(); close();
        try { Quest.sfx("nivel"); } catch (e) {}
        U.toast(pick.length ? `${pick.length} vilõ${pick.length > 1 ? "es" : "ão"} invocado${pick.length > 1 ? "s" : ""}! Cada etapa é um golpe.` : "Tudo bem. Crie a sua primeira missão-vilão quando quiser.");
        done && done(pick.length);
      };
      m.querySelector("[data-no]").onclick = () => { Q().settings.onboarded = true; Store.save(); close(); done && done(0); };
    });
  }

  /* ---------- fluxos ---------- */
  function full() {
    window.__onb = true;
    tutorial(() => questionnaire(a => {
      const after = () => { if (a) offer(a, n => { window.__onb = false; App.go("quest", { tab: n ? "missoes" : "arena" }); }); else { Q().settings.onboarded = true; Store.save(); window.__onb = false; App.go("home"); } };
      Q().settings.onboarded = true; Store.save();
      if (!Q().hero.name) Quest.createHero(after); else after();
    }));
  }
  function news() {
    Store.s.settings.v10seen = Date.now(); Store.save();
    App.modal(`<div class="g-cele ob-news"><div class="g-cele-hero">${Art.hero(Q().hero, { pose: "win" })}</div><h2>Novidades da v10</h2>
      <ul class="ob-news-l"><li><b>Missão = vilão:</b> etapas são golpes, concluir é o fatality; parada, a missão regenera o vilão.</li><li><b>Academia:</b> lições dos livros clássicos e do fórum Art of Memory, com quiz e treinos novos.</li><li><b>Feed no estilo Instagram:</b> stories, dicas dos mestres, curtir com dois toques e salvar posts.</li><li><b>Herói:</b> corpo feminino, mais tons de pele, 21 cabelos, cor dos olhos e acessórios.</li></ul>
      <div class="row" style="gap:8px;justify-content:center;flex-wrap:wrap"><button class="btn" data-tut>Ver tutorial</button><button class="g-btn g-btn-soft" data-quiz>Questionário → missões</button><button class="g-btn g-btn-go" data-x>Explorar</button></div></div>`, (m, close) => {
      m.querySelector("[data-x]").onclick = close;
      m.querySelector("[data-tut]").onclick = () => { close(); tutorial(); };
      m.querySelector("[data-quiz]").onclick = () => { close(); questionnaire(a => a && offer(a, n => App.go("quest", { tab: n ? "missoes" : "arena" }))); };
    });
  }
  function boot() {
    let q; try { q = Q(); } catch (e) { return; }
    if (!q.hero.name) return full();
    if (!Store.s.settings.v10seen) setTimeout(news, 400);
  }
  // Ajustes: rever tutorial / refazer questionário
  const prevDraw = Views.install.draw;
  Views.install.draw = function () {
    const r = prevDraw.apply(this, arguments);
    try {
      const body = this.el && this.el.querySelector("#instBody");
      if (body && !body.querySelector(".ob-set")) {
        const c = document.createElement("div"); c.className = "card ob-set"; c.style.marginTop = "12px";
        c.innerHTML = `<div class="card-title">Tutorial e missões iniciais</div><p class="muted" style="margin:0 0 12px;font-size:14px">Reveja como o app funciona ou refaça o questionário para ganhar novas missões pequenas e personalizadas.</p><div class="row" style="gap:8px;flex-wrap:wrap"><button class="btn" data-tut>Ver tutorial</button><button class="btn btn-primary" data-quiz>Refazer questionário</button></div>`;
        body.prepend(c);
        c.querySelector("[data-tut]").onclick = () => tutorial();
        c.querySelector("[data-quiz]").onclick = () => questionnaire(a => a && offer(a, n => App.go("quest", { tab: n ? "missoes" : "arena" })));
      }
    } catch (e) { console.warn("onboard/ajustes:", e); }
    return r;
  };
  return { boot, tutorial, questionnaire, offer, generate, full, news };
})();
