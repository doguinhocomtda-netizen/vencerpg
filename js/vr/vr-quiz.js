/* ==========================================================================
   VENCERPG 2.4 — Questionário do Oráculo (personalidade do jogador)
   16 cenas de RPG, 1 por tela, só toque. Pesos inspirados em Mini-IPIP (Big
   Five, domínio público), Hexad (tipos de jogador em gamificação), motivos de
   procrastinação, cronotipo (rMEQ) e preferência de tom. Não diagnostica nada:
   é um ponto de partida que o jogo usa para sugerir vilões, o jeito do
   Reflexo, a classe, o tamanho das sessões e o horário dos lembretes.
   Pesquisa: reports/Questionario de personalidade.md
   ========================================================================== */
(function (VR) {
  "use strict";
  const U = VR.U, esc = U.esc;

  const Q = [
    { c: "O sino da manhã toca e a estrada está livre. Em que horário seu herói luta melhor?", o: [
      ["Ao amanhecer, com a mente limpa", { morn: 2, C: 1 }], ["Depois do almoço, já aquecido", { morn: 1 }], ["No fim da tarde", { eve: 1 }], ["Só à noite, quando o castelo dorme", { eve: 2 }]] },
    { c: "Uma carta chega à meia-noite pedindo ajuda. O que você faz?", o: [
      ["Durmo. A carta espera", { morn: 2, C: 1 }], ["Leio e volto a dormir", { morn: 1 }], ["Respondo de boa, a noite é minha", { eve: 2 }], ["Já estava acordado, quase não durmo", { eve: 2, N: 1 }]] },
    { c: "Você abre o pergaminho de uma missão. Quanto tempo seu foco aguenta sem quebrar?", o: [
      ["Um pulo rápido, uns 5 minutos", { s5: 2, over: 1 }], ["Uma batalha curta, uns 15 minutos", { s15: 2 }], ["Uma luta de verdade, uns 25 minutos", { s25: 2, C: 1 }], ["Uma campanha inteira, 45 minutos ou mais", { s45: 2, C: 1 }]] },
    { c: "Um dragão de assunto difícil bloqueia a ponte. Por que você hesita?", o: [
      ["E se eu estudar e ainda assim errar?", { fear: 2, N: 1 }], ["Só de olhar já dá preguiça e cansaço", { avers: 2 }], ["É chato, minha mente foge para outra coisa", { bore: 2, O: 1 }], ["É muita coisa, não sei por onde começar", { over: 2, N: 1 }]] },
    { c: "Dez pergaminhos de tarefa estão na mesa. O que acontece primeiro?", o: [
      ["Travo e não pego nenhum", { over: 2, N: 1 }], ["Pego o mais fácil, que parece mais seguro", { avers: 1, fear: 1 }], ["Faço uma lista e ataco em ordem", { C: 2, ach: 1 }], ["Pego o mais interessante; o resto fica para depois", { bore: 1, fre: 1, O: 1 }]] },
    { c: "Você tomou uma surra no simulado. Qual é a primeira reação?", o: [
      ["Me culpo e fico sem vontade de tentar de novo", { fear: 2, N: 2, warm: 1 }], ["Fico irritado e quero revanche já", { ach: 1, firm: 1, dis: 1 }], ["Analiso os erros com calma", { C: 2, firm: 1 }], ["Dou risada e sigo. Amanhã é outro dia", { play: 1, N: -1 }]] },
    { c: "Um aliado nota que você sumiu por três dias. Que fala funciona melhor em você?", o: [
      ["“Tudo bem, volta no seu ritmo. Estou aqui.”", { warm: 2 }], ["“Você sabe o que tem que fazer. Vamos.”", { firm: 2, C: 1 }], ["“Sumiu de novo? Duvido que aguente a semana.”", { prov: 2, dis: 1, ach: 1 }], ["“Missão secreta liberada: só 2 minutos hoje!”", { play: 2, fre: 1 }]] },
    { c: "O baú da vitória se abre. O que mais te faz querer voltar amanhã?", o: [
      ["Ver meu nível e meus recordes subindo", { ach: 2, pla: 1 }], ["Ouro, itens e roupas raras", { pla: 2 }], ["Ajudar um amigo a vencer também", { phi: 2, soc: 1 }], ["Um segredo ou um caminho novo", { fre: 2, O: 1 }]] },
    { c: "Uma taverna convida você para uma mesa de estudo coletivo. E aí?", o: [
      ["Entro. Rendo melhor com gente por perto", { soc: 2, E: 2 }], ["Entro para ensinar e apoiar os outros", { phi: 2, soc: 1 }], ["Entro às vezes, em doses curtas", { E: 1, fre: 1 }], ["Fico no meu canto. Rendo mais sozinho", { E: -1, fre: 1, ach: 1 }]] },
    { c: "Surge a sua sombra, o Reflexo. Que tipo de sombra você aguenta por perto?", o: [
      ["Uma que me entenda e me acalme", { warm: 2, N: 1 }], ["Uma rival séria que me puxa para cima", { firm: 2, ach: 1 }], ["Uma que me provoque e me tire do sério", { prov: 2, dis: 1 }], ["Uma bagunceira que vive fazendo piada", { play: 2, E: 1 }]] },
    { c: "Véspera da prova e a vela está acabando. Como está o seu peito?", o: [
      ["Acelerado, não paro de pensar", { N: 2, fear: 1 }], ["Tenso, mas dou um jeito de revisar", { N: 1, C: 1 }], ["Calmo. Já fiz minha parte", { N: -1, C: 1 }], ["Adio e vejo o que acontece amanhã", { avers: 1, fre: 1 }]] },
    { c: "A estrada se divide: uma trilha conhecida e uma floresta que ninguém explorou.", o: [
      ["A trilha conhecida, com mapa", { C: 1, O: -1 }], ["A trilha, com um desvio curto", { O: 1 }], ["A floresta. Quero ver o que tem lá", { O: 2, fre: 1 }], ["Rasgo o mapa e invento minha rota", { O: 2, fre: 2, dis: 1 }]] },
    { c: "Para estudar, o que te dá mais firmeza?", o: [
      ["Um plano fixo com hora marcada", { C: 2, ach: 1 }], ["Poucos blocos e liberdade para trocar a ordem", { C: 1, fre: 1 }], ["Escolher na hora, conforme a vontade", { fre: 2, C: -1 }], ["Um desafio-surpresa sorteado pelo jogo", { play: 1, bore: 1, O: 1 }]] },
    { c: "A missão está 80% pronta e ainda tem pontas soltas. O que você faz?", o: [
      ["Refaço até ficar perfeita, ou não entrego", { perf: 2, fear: 1, N: 1 }], ["Entrego e anoto o que melhorar depois", { C: 1, perf: -1 }], ["Entrego e corro para a próxima", { ach: 1, bore: 1 }], ["Largo. Perdi o interesse", { bore: 2, avers: 1 }]] },
    { c: "Você venceu uma missão difícil. Que prêmio faz mais sentido?", o: [
      ["Um elogio e um selo no meu diário", { warm: 1, pla: 1 }], ["Uma peça nova para o meu herói", { pla: 2 }], ["Um capítulo novo da história", { O: 1, fre: 1 }], ["Uma pausa de verdade: lanche, um episódio", { play: 1, N: 1 }]] },
    { c: "O corvo mensageiro vai te chamar. Qual é o jeito certo?", o: [
      ["Um aviso suave, sem cobrança", { warm: 2, N: 1 }], ["Direto, na hora marcada, firme", { firm: 2, C: 1 }], ["Provocador, que me dá vontade de responder", { prov: 2 }], ["Poucos avisos, só quando eu abrir o jogo", { fre: 2, N: 1 }]] }
  ];
  const KEYS = ["C", "N", "O", "E", "ach", "soc", "fre", "phi", "pla", "dis", "fear", "avers", "bore", "over", "morn", "eve", "warm", "firm", "prov", "play", "s5", "s15", "s25", "s45", "perf"];
  /* máximo possível por chave (soma dos maiores pesos positivos de cada pergunta) */
  const MAX = (() => { const m = {}; KEYS.forEach(k => { m[k] = Q.reduce((a, q) => a + Math.max(0, ...q.o.map(o => o[1][k] || 0)), 0) || 1; }); return m; })();

  /* perfil normalizado 0..1 a partir das respostas (índice da opção ou -1 = pulou) */
  function score(ans) {
    const raw = {}; KEYS.forEach(k => raw[k] = 0);
    ans.forEach((a, i) => { if (a == null || a < 0 || !Q[i]) return; const w = Q[i].o[a][1]; for (const k in w) raw[k] += w[k]; });
    const n = {}; KEYS.forEach(k => n[k] = U.clamp(raw[k] / MAX[k], 0, 1));
    return n;
  }
  const top = (p, ks) => ks.slice().sort((a, b) => p[b] - p[a])[0];
  const MOTIVE_N = { fear: "medo de errar", avers: "peso de começar", bore: "tédio", over: "excesso de coisas" };
  const TONE_OF = { warm: "acolhedor", firm: "tatico", prov: "provocador", play: "acolhedor" };

  /* classe recomendada: top 2 (o Cigano entra para quem gosta de mistério e quer antecipar o que vem) */
  const CLASS_F = {
    guerreiro: p => p.C + p.ach,
    mago: p => p.O + p.fre + p.bore * 0.6,
    curandeiro: p => p.phi + p.soc * 0.6 + p.warm,
    ladino: p => p.fre + p.dis + p.play * 0.8,
    bardo: p => p.soc + p.E + p.play * 0.8,
    patrulheiro: p => p.C + p.morn + (1 - p.fear) * 0.6,
    cigano: p => p.O * 0.8 + p.fear * 0.7 + p.N * 0.4 + p.fre * 0.4
  };
  function derive(p) {
    const motive = p.fear + p.avers + p.bore + p.over > 0 ? top(p, ["fear", "avers", "bore", "over"]) : "";
    let toneK = p.warm + p.firm + p.prov + p.play > 0 ? top(p, ["warm", "firm", "prov", "play"]) : "warm";
    if (toneK === "prov" && p.N >= 0.6 && p.fear >= 0.5) toneK = "firm"; // nunca começar provocando quem já sofre
    let session = p.s5 + p.s15 + p.s25 + p.s45 > 0 ? [5, 15, 25, 45][["s5", "s15", "s25", "s45"].indexOf(top(p, ["s5", "s15", "s25", "s45"]))] : 15;
    if ((p.over >= 0.5 || p.avers >= 0.5) && session > 15) session = 15;
    const player = top(p, ["ach", "soc", "fre", "phi", "pla", "dis"]);
    const chrono = p.morn > p.eve ? "manha" : p.eve > p.morn ? "noite" : "tarde";
    const classes = Object.keys(CLASS_F).sort((a, b) => CLASS_F[b](p) - CLASS_F[a](p));
    return { motive, toneK, tone: TONE_OF[toneK], playful: toneK === "play", session, player, chrono, classes: classes.slice(0, 2), gentle: p.N >= 0.7 && p.fear >= 0.5 };
  }

  /* vilões do perfil: o motivo de adiar vira um modificador de regra */
  const PROF_V = {
    fear: { name: "O Juiz Interior", sprite: "lich", tag: "Coragem", kind: "missao", power: 2, days: 5, cfg: { minutes: 10, recall: false, task: "10 questões sem olhar a nota: vale a tentativa, não o acerto" }, desc: "Ataca com dúvida. Cai com tentativas, não com nota.", line: "E se você errar? E se...", weak: "tentar sem garantia" },
    over: { name: "A Hidra das Listas", sprite: "hydra", tag: "Organização", kind: "missao", power: 2, days: 4, cfg: { minutes: 5, recall: false, task: "Escolher UMA tarefa e fazer só o primeiro passo de 5 minutos" }, desc: "Cada cabeça é uma tarefa. Corte uma de cada vez.", line: "Corte uma, nascem duas.", weak: "um passo de cada vez" },
    avers: { name: "O Golem do Peso", sprite: "golem", tag: "Começar", kind: "missao", power: 2, days: 4, cfg: { minutes: 5, recall: false, task: "Bloco de 5 minutos no assunto que você mais evita" }, desc: "Parado, fica mais pesado. Cai com blocos de 5 minutos.", line: "Amanhã você começa. Amanhã...", weak: "começar pequeno" },
    bore: { name: "O Camaleão Distraído", sprite: "naga", tag: "Foco", kind: "cartas", power: 2, days: 4, desc: "Muda de forma. Troque o formato: carta, questão, minijogo.", line: "Olha ali! Uma coisa mais legal!", weak: "variar o formato" },
    perf: { name: "O Escultor Infinito", sprite: "earth_elemental", tag: "Entregar", kind: "missao", power: 2, days: 5, cfg: { minutes: 15, recall: false, task: "Entregar a versão 80% de algo parado (TCC, resumo, plano)" }, desc: "Nunca termina a estátua. Vence quem entrega a versão 80%.", line: "Ainda não está perfeito.", weak: "pronto é melhor que perfeito" },
    night: { name: "A Coruja da Madrugada", sprite: "shadow_dragon", tag: "Sono", kind: "missao", power: 2, days: 3, hours: [21, 23], cfg: { minutes: 10, recall: false, task: "Ritual de desligar: tela longe, água, deitar no horário" }, desc: "Mora depois da meia-noite. O sono é a sua arma contra ela.", line: "Só mais um vídeo...", weak: "dormir no horário" }
  };
  function profileVillains(p, d) {
    const out = [];
    if (d.motive && PROF_V[d.motive] && p[d.motive] > 0) out.push(PROF_V[d.motive]);
    if (p.perf >= 0.5) out.push(PROF_V.perf);
    if (p.N >= 0.5 && p.eve >= 0.5) out.push(PROF_V.night);
    ["fear", "over", "avers", "bore"].filter(k => k !== d.motive && p[k] >= 0.6).forEach(k => out.push(PROF_V[k]));
    return out.filter((v, i, a) => a.indexOf(v) === i).slice(0, 3).map(v => Object.assign({ fromProfile: true }, v, { cfg: v.cfg ? Object.assign({}, v.cfg) : undefined }));
  }

  /* falas extras do Reflexo de acordo com o perfil */
  const RF = {
    fear: ["Errar aqui não custa nada. Eu sei, porque eu sou o medo de errar. Tenta.", "Uma tentativa vale mais que dez revisões na cabeça.", "Ninguém vai ver sua nota agora. Só tenta."],
    over: ["Esquece a lista. Uma coisa. Qual?", "Cinco minutos numa coisa só. O resto não existe agora.", "A Hidra cresce quando você olha para todas as cabeças."],
    avers: ["Só abre o material. Não precisa estudar ainda. Só abre.", "O mais pesado é o primeiro minuto. Eu seguro o cronômetro.", "Cinco minutos e você pode parar. Combinado?"],
    bore: ["Tá chato? Troca o formato: minijogo, carta, questão. Mas não troca de assunto.", "Aposto que você não acerta três seguidas no modo ordenar.", "Tédio é sinal de que o formato cansou, não você."],
    play: ["Se você vencer um dever agora, eu faço uma dancinha do outro lado do espelho.", "Missão secreta: dois minutos. Só isso. Vai.", "Eu ia te provocar, mas tô com preguiça. Ganha de mim antes que eu acorde."],
    perf: ["80% entregue vale mais que 100% imaginado.", "Pronto é melhor que perfeito. Entrega e me prova errado."]
  };
  function reflexoLine() {
    const P = VR.S && VR.S.profile; if (!P || !P.d) return "";
    const pool = [];
    if (P.d.motive && RF[P.d.motive]) pool.push(...RF[P.d.motive]);
    if (P.d.playful) pool.push(...RF.play, ...RF.play);
    if (P.p && P.p.perf >= 0.5) pool.push(...RF.perf);
    return pool.length ? U.pick(pool) : "";
  }

  const TYPE_N = { ach: "Conquistador", soc: "Companheiro de jornada", fre: "Espírito livre", phi: "Guardião dos outros", pla: "Colecionador", dis: "Quebra-regras" };
  const TYPE_D = { ach: "Você gosta de ver o progresso subir e de vencer desafios difíceis. Recordes e níveis vão contar muito.", soc: "Você rende com gente por perto. A Guilda e os aliados vão ser seu combustível.", fre: "Você precisa de escolha e de surpresa. O jogo vai variar formatos e liberar caminhos novos.", phi: "Você se move ajudando. Desafios para amigos e apoio da Guilda vão pesar a seu favor.", pla: "Você gosta de recompensa concreta. Baús, roupas e ouro vão marcar cada vitória.", dis: "Você testa limites. O Reflexo vai te desafiar de frente, e regras podem ser quebradas a seu favor." };

  /* ---------------- interface ---------------- */
  function run(host, opt = {}) {
    return new Promise(done => {
      const ans = new Array(Q.length).fill(-1);
      let i = 0;
      const own = !host;
      const el = host || document.createElement("div");
      if (own) { el.className = "vr-intro vr-quiz-host"; document.body.appendChild(el); if (VR.World) VR.World.paused = true; }
      const close = r => { if (own) { el.classList.add("out"); setTimeout(() => el.remove(), 300); if (VR.World) VR.World.paused = false; VR.emit("hud"); } done(r); };
      const intro = () => {
        el.innerHTML = `<div class="vr-quiz"><div class="vr-quiz-orb" aria-hidden="true"><i></i></div>
          <span class="vr-eyebrow"><i></i>${own ? "" : "Passo 1 de 4 · "}O Oráculo do Átrio</span>
          <h2>Antes de entrar, deixa eu te conhecer.</h2>
          <p class="vr-quiz-lead">16 cenas rápidas, só toque. Suas respostas ajustam os vilões sugeridos, o jeito do Reflexo falar com você, a sua classe, o tamanho das missões e a hora dos avisos.</p>
          <p class="vr-hint">Não é teste nem diagnóstico. Não tem resposta certa. Tudo fica só no seu aparelho, e dá para refazer quando quiser (Menu › Perfil e classe).</p>
          <div class="vr-quiz-f"><button class="vr-btn ghost" data-quiz-skip>Pular por agora</button><button class="vr-btn big" data-start>Começar →</button></div></div>`;
        el.querySelector("[data-start]").onclick = () => ask(0);
        el.querySelector("[data-quiz-skip]").onclick = () => close(null);
      };
      const ask = k => {
        i = k; const q = Q[k];
        el.innerHTML = `<div class="vr-quiz">
          <div class="vr-quiz-path" aria-label="Pergunta ${k + 1} de ${Q.length}">${Q.map((_, j) => `<i class="${j < k ? "done" : j === k ? "on" : ""}"></i>`).join("")}</div>
          <span class="vr-eyebrow"><i></i>Cena ${k + 1} de ${Q.length}</span>
          <h2 class="vr-quiz-q">${esc(q.c)}</h2>
          <div class="vr-quiz-opts">${q.o.map((o, j) => `<button class="vr-quiz-opt ${ans[k] === j ? "on" : ""}" data-a="${j}"><span>${"ABCD"[j]}</span>${esc(o[0])}</button>`).join("")}</div>
          <div class="vr-quiz-f">${k ? `<button class="vr-btn ghost sm" data-back>← Voltar</button>` : `<span></span>`}<button class="vr-btn ghost sm" data-pass>Pular esta</button></div></div>`;
        let lock = false;
        el.querySelectorAll("[data-a]").forEach(b => b.onclick = () => { if (lock) return; lock = true; ans[k] = +b.dataset.a; b.classList.add("on"); VR.sfx("click"); VR.buzz(12); setTimeout(next, 170); });
        const bk = el.querySelector("[data-back]"); if (bk) bk.onclick = () => ask(k - 1);
        el.querySelector("[data-pass]").onclick = () => { ans[k] = -1; next(); };
        el.scrollTop = 0;
      };
      const next = () => { if (i + 1 < Q.length) ask(i + 1); else result(); };
      const result = () => {
        const p = score(ans), d = derive(p);
        const P = { v: 1, ts: Date.now(), ans, p, d };
        VR.S.profile = P; VR.save();
        const C = VR.Powers ? VR.Powers.CLASSES : {};
        const bars = [["Organização", p.C], ["Curiosidade", p.O], ["Frio na barriga", p.N], ["Gosta de gente", p.E]];
        const pv = profileVillains(p, d);
        el.innerHTML = `<div class="vr-quiz vr-quiz-res">
          <span class="vr-eyebrow"><i></i>O que o Oráculo viu hoje</span>
          <h2>${esc(TYPE_N[d.player] || "Aventureiro")}</h2>
          <p class="vr-quiz-lead">${esc(TYPE_D[d.player] || "")}</p>
          <div class="vr-quiz-bars">${bars.map(([n, v]) => `<div><span>${n}</span><div class="vr-bar thin me"><i style="width:${Math.round(v * 100)}%"></i></div></div>`).join("")}</div>
          <ul class="vr-quiz-facts">
            ${d.motive && p[d.motive] > 0 ? `<li><b>O que mais te trava:</b> ${esc(MOTIVE_N[d.motive])}. O jogo vai sugerir um vilão para isso.</li>` : ""}
            <li><b>Reflexo:</b> ${esc({ acolhedor: "acolhedor", tatico: "firme e direto", provocador: "provocador" }[d.tone])}${d.playful ? ", com humor" : ""}.</li>
            <li><b>Missões de</b> ${d.session} minutos para começar. <b>Seu horário forte:</b> ${{ manha: "manhã", tarde: "tarde", noite: "noite" }[d.chrono]}.</li>
          </ul>
          ${pv.length ? `<h3 class="vr-h3">Vilões do seu perfil</h3><div class="vr-quiz-vil">${pv.map(v => `<div><img src="${U.url("assets/px/bosses/" + v.sprite + ".webp")}" alt=""><span><b>${esc(v.name)}</b><small>${esc(v.desc)}</small></span></div>`).join("")}</div>` : ""}
          <h3 class="vr-h3">Escolha sua classe</h3><p class="vr-hint">As marcadas combinam com você. Pode escolher qualquer uma, e trocar depois.</p>
          <div class="vr-quiz-cls">${Object.keys(C).map(k => `<button class="vr-quiz-c ${d.classes.includes(k) ? "rec" : ""}" data-c="${k}"><img src="${U.url("assets/px/icons/" + C[k].icon + ".webp")}" alt=""><b>${esc(C[k].name)}</b><small>${esc(C[k].tag)}</small>${d.classes[0] === k ? `<em>recomendada</em>` : d.classes.includes(k) ? `<em>combina</em>` : ""}</button>`).join("")}</div>
          <p class="vr-hint">Isso muda com o tempo, e você pode editar tudo. É um ponto de partida: o jogo também aprende com o que você faz de verdade.</p></div>`;
        const pick = k => { if (VR.Powers) VR.Powers.choose(k, true); applyProfile(P); close(P); };
        el.querySelectorAll("[data-c]").forEach(b => b.onclick = () => { el.querySelectorAll("[data-c]").forEach(x => x.classList.remove("on")); b.classList.add("on"); VR.sfx("brilho"); setTimeout(() => pick(b.dataset.c), 220); });
        el.scrollTop = 0;
      };
      if (opt.direct) ask(0); else intro();
    });
  }

  /* aplica o perfil: tom do Reflexo (respeitando quem escolheu "silêncio") e tamanho das missões */
  function applyProfile(P) {
    const S = VR.S; if (!P || !P.d) return;
    if (S.settings.tone !== "silencio") S.settings.tone = P.d.tone;
    S.settings.missionMin = P.d.session;
    VR.save();
  }

  /* sugestões de vilões: os do perfil vêm primeiro; missões longas encolhem para o fôlego do jogador */
  if (VR.suggestions && !VR.suggestions.__quiz) {
    const base = VR.suggestions;
    VR.suggestions = function () {
      const list = base.apply(this, arguments);
      try {
        const P = VR.S && VR.S.profile; if (!P || !P.p) return list;
        const have = new Set((VR.S.villains || []).filter(v => v.status !== "derrotado").map(v => v.name));
        const pv = profileVillains(P.p, P.d).filter(v => !have.has(v.name));
        const min = P.d.session;
        list.forEach(s => { if (s.kind === "missao" && s.cfg && min && s.cfg.minutes > min * 2) s.cfg = Object.assign({}, s.cfg, { minutes: Math.max(min, Math.round(s.cfg.minutes / 2)) }); });
        return pv.concat(list);
      } catch (e) { return list; }
    };
    VR.suggestions.__quiz = true;
  }

  VR.Quiz = { Q, score, derive, run, reflexoLine, profileVillains, applyProfile, open: () => run(null) };

  VR.registerPanel("perfil", { title: "Perfil e classe", desc: "Questionário do Oráculo, classe e poderes", icon: "eye", group: "cidade", open: () => {
    const P = VR.S.profile;
    VR.sheet({ title: "Perfil e classe", eyebrow: "O Oráculo do Átrio", cls: "small", body: `${P && P.d ? `<p class="vr-p">Última leitura: <b>${esc(TYPE_N[P.d.player] || "")}</b>, em ${U.fmtDate(P.ts)}. Reflexo ${esc(P.d.tone)}${P.d.playful ? " com humor" : ""}, missões de ${P.d.session} min.</p>` : `<p class="vr-p">Você ainda não respondeu o questionário do Oráculo. São 16 cenas rápidas, só toque.</p>`}
      <div class="vr-row wrap"><button class="vr-btn" data-q>${P ? "Refazer questionário" : "Responder agora"}</button><button class="vr-btn ghost" data-cls>Classe e poderes</button></div>`,
      render: sh => {
        sh.body.querySelector("[data-q]").onclick = () => { sh.close(true); run(null, { direct: !!P }); };
        sh.body.querySelector("[data-cls]").onclick = () => { sh.close(true); VR.openPanel("classe"); };
      } });
  } });

  /* quem já jogava antes da 2.4: convite único, sem bloquear */
  VR.on("boot", () => {
    const S = VR.S; if (!S.onboarded || S.profile || (S.ui && S.ui.quizAsk)) return;
    setTimeout(() => {
      if (VR.sheets() || document.querySelector(".vr-intro")) return;
      S.ui = S.ui || {}; S.ui.quizAsk = Date.now(); VR.save();
      VR.sheet({ title: "Novidade: sua classe", eyebrow: "Vencerpg 2.4", cls: "small", body: `<p class="vr-p">Agora seu herói tem <b>classe e poderes</b>, e o jogo pode se ajustar a você: vilões do seu perfil, o jeito do Reflexo e o tamanho das missões.</p><p class="vr-hint">16 cenas rápidas, só toque. Dá para pular.</p><div class="vr-row end"><button class="vr-btn ghost" data-close>Depois</button><button class="vr-btn" data-go>Responder</button></div>`,
        render: sh => sh.body.querySelector("[data-go]").onclick = () => { sh.close(true); run(null); } });
    }, 3500);
  });
})(window.VR);
