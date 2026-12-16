/* ==========================================================================
   VENCERPG — conteúdo: cartas de recordação (revisão espaçada), vilões
   (criados por você, com janela de tempo, posição aleatória, fúria e fuga),
   sugestões pensadas para você, suas outras versões e a guilda de amigos.
   ========================================================================== */
(function (VR) {
  "use strict";
  const U = VR.U, DAY = VR.DAY, HOUR = VR.HOUR;
  const SRS = VR.SRS; // dias, de vr-srs.js: 24 h → 3 d → 7 d → ~2 sem → 30 d …

  /* ================= CARTAS ================= */
  VR.Cards = {
    all: () => VR.S.cards,
    add(o) {
      const c = { id: U.uid(), q: String(o.q || "").trim(), a: String(o.a || "").trim(), tag: o.tag || "Geral", src: o.src || "voce", ref: o.ref || "", stage: 0, due: Date.now(), hits: 0, miss: 0, last: 0, created: Date.now(), vid: o.vid || "" };
      if (!c.q) return null;
      VR.S.cards.push(c); VR.save(); return c;
    },
    tags() { const s = new Set(VR.S.cards.map(c => c.tag)); (window.EDITAL ? VR.disciplinas() : []).forEach(d => s.add(d)); return [...s].filter(Boolean).sort((a, b) => a.localeCompare(b, "pt")); },
    due: (now = Date.now()) => VR.S.cards.filter(c => c.due <= now),
    /* 0 De novo · 1 Difícil · 2 Bom · 3 Fácil (regra em vr-srs.js) */
    grade(c, g) { VR.gradeCard(c, g, Date.now()); VR.save(); },
    /* baralho para um vilão / runa: vencidas primeiro, depois novas, depois aleatórias */
    deck(filter, n = 8) {
      let pool = VR.S.cards.filter(filter || (() => true));
      const now = Date.now();
      const due = U.shuffle(pool.filter(c => c.due <= now)).sort((a, b) => a.due - b.due);
      const rest = U.shuffle(pool.filter(c => c.due > now)).sort((a, b) => a.stage - b.stage);
      return due.concat(rest).slice(0, n);
    },
    /* importa erros do Dojo (Reflexo) e cria cartas de explicação do edital */
    syncDojo() {
      let n = 0;
      VR.Dojo.errors().forEach(e => {
        if (VR.S.cards.some(c => c.ref === "dojo-err:" + e.id)) return;
        VR.S.cards.push({ id: U.uid(), q: e.q, a: e.a || "", tag: e.subject || "Geral", src: "dojo", ref: "dojo-err:" + e.id, stage: 0, due: Date.now(), hits: 0, miss: 0, last: 0, created: Date.now() });
        n++;
      });
      if (n) VR.save();
      return n;
    }
  };

  /* cartas "Explique pro Mestre" geradas do edital (não são salvas: vêm do conteúdo programático) */
  VR.disciplinas = function () {
    if (!window.EDITAL) return [];
    return [...new Set(window.EDITAL.assuntos.map(a => a.d))];
  };
  VR.editalCards = function (disc, n = 6) {
    if (!window.EDITAL) return [];
    const L = window.EDITAL.assuntos.filter(a => !disc || a.d === disc);
    return U.shuffle(L).slice(0, n).map(a => ({
      id: "ed:" + a.id, virtual: true, tag: a.d, src: "edital",
      q: `Explique sem olhar: ${a.t.length > 120 ? a.t.slice(0, 117) + "…" : a.t}`,
      a: a.c, explain: true, stage: 0, hits: 0, miss: 0
    }));
  };

  /* ================= VILÕES ================= */
  VR.KINDS = {
    cartas: { name: "Duelo de recordação", desc: "Perguntas suas ou do edital. Acertar sem olhar causa dano." },
    numeros: { name: "Muralha de números", desc: "Memorize dígitos com o PAO e recite. Cada linha certa é um golpe." },
    loci: { name: "Rota dos lóci", desc: "Percorra um palácio de memória na ordem, sem olhar." },
    missao: { name: "Cerco de foco", desc: "Sessão de estudo/treino com cronômetro. Cada minuto de foco é dano; no fim, recorde o que estudou." }
  };
  VR.SPRITES = [["hydra", "Hidra"], ["golem", "Golem de ferro"], ["naga", "Naga ancestral"], ["titan", "Titã"], ["spectre", "Espectro silencioso"], ["lich", "Lich ancião"], ["golden_dragon", "Dragão dourado"], ["ice_dragon", "Dragão de gelo"], ["shadow_dragon", "Dragão das sombras"], ["eastern_dragon", "Dragão oriental"], ["wyvern", "Serpe"], ["juggernaut", "Colosso"], ["sphinx", "Esfinge"], ["ogre", "Ogro de duas cabeças"], ["troll", "Troll de ferro"], ["fire_giant", "Gigante de fogo"], ["reaper", "Ceifador"], ["orb_eyes", "Orbe dos olhos"], ["fire_elemental", "Elemental de fogo"], ["earth_elemental", "Elemental de terra"], ["death_knight", "Cavaleiro da morte"]];

  VR.Villains = {
    all: () => VR.S.villains,
    get: id => VR.S.villains.find(v => v.id === id),
    create(o) {
      const now = Date.now();
      const power = U.clamp(+o.power || 3, 1, 5);
      const v = {
        id: U.uid(), name: o.name || "Vilão sem nome", sprite: o.sprite || "golem", tag: o.tag || "Geral", kind: o.kind || "cartas",
        desc: o.desc || "", line: o.line || "", weak: o.weak || "",
        power, maxHp: o.maxHp || 60 + power * 40, hp: 0,
        start: o.start || now, end: o.end || now + (o.days || 3) * DAY, hours: o.hours || null, // [h1, h2] janela diária
        map: o.map == null ? -1 : +o.map, x: -1, y: -1,
        status: "ativo", met: false, rage: 0, fled: 0, created: now, cfg: o.cfg || {}, from: o.from || "", ref: o.ref || "", log: []
      };
      v.hp = v.maxHp;
      VR.S.villains.push(v); this.place(v); VR.save();
      return v;
    },
    /* estado por tempo: dormindo (antes do início), fora do horário, ativo, fúria (último quarto), fugiu */
    phase(v, now = Date.now()) {
      if (v.status === "derrotado") return "derrotado";
      if (now < v.start) return "dormindo";
      if (now > v.end) return "fugiu";
      if (v.hours && v.hours.length === 2) {
        const h = new Date(now).getHours() + new Date(now).getMinutes() / 60, [a, b] = v.hours;
        const inside = a <= b ? h >= a && h < b : h >= a || h < b;
        if (!inside) return "fora";
      }
      return (now - v.start) / Math.max(1, v.end - v.start) > 0.75 ? "furia" : "ativo";
    },
    onMap(idx, now = Date.now()) { return VR.S.villains.filter(v => v.map === idx && ["ativo", "furia"].includes(this.phase(v, now)) && v.x >= 0); },
    place(v, avoid) {
      const maxMap = Math.max(0, VR.S.unlocked - 1);
      if (v.map < 0 || v.map > maxMap) v.map = v.prefMap != null && v.prefMap <= maxMap ? v.prefMap : Math.floor(Math.random() * (maxMap + 1));
      const p = VR.randomFloor(v.map, avoid || (VR.S.cur.map === v.map ? [VR.S.cur.x, VR.S.cur.y] : null));
      v.x = p[0]; v.y = p[1];
    },
    /* rodado ao abrir o jogo e a cada minuto: vilões que fugiram voltam mais fortes noutro canto */
    tick() {
      const now = Date.now(); let changed = false;
      VR.S.villains.forEach(v => {
        if (v.status === "derrotado") return;
        if (this.phase(v, now) === "fugiu") {
          const dur = Math.max(DAY, v.end - v.start);
          v.fled++; v.rage = Math.min(5, v.rage + 1); v.maxHp = Math.round(v.maxHp * 1.2); v.hp = Math.min(v.maxHp, v.hp + Math.round(v.maxHp * 0.25));
          v.start = now; v.end = now + dur; v.map = -1; v.met = false; this.place(v);
          v.log.unshift({ ts: now, txt: "Recuou e voltou mais forte para outro canto do mapa." });
          VR.S.stats.fled++; changed = true;
          VR.toast(`<b>${U.esc(v.name)}</b> recuou e voltou mais forte em outro lugar. Ainda dá para vencer.`, "warn");
        }
        if (v.x < 0) { this.place(v); changed = true; }
      });
      if (changed) VR.save();
    },
    defeat(v) {
      v.status = "derrotado"; v.hp = 0; v.defeatedAt = Date.now();
      VR.S.stats.villains++; VR.today().villains++;
      const xp = 40 + v.power * 25 + v.rage * 10;
      if (VR.reward) VR.reward({ area: "estudo", kind: "vilao", txt: "Vilão derrotado: " + v.name, xp, gold: 20 + v.power * 10, silent: true });
      else { VR.gain(xp, "Vilão derrotado: " + v.name, "vilao"); VR.coins(20 + v.power * 10, "Espólio de " + v.name); }
      if (v.from) { // vilão enviado por um amigo → gera pergaminho de resposta
        v.replyCode = VR.Guild.replyCode(v);
      }
      VR.save();
    }
  };

  /* sugestões de vilões: genéricas para qualquer jogador; o pacote "pmal" (edital PMAL/CBMAL) liga nos Ajustes */
  const GENERIC = [
    { name: "Sentinela da Crase", sprite: "sphinx", tag: "Português", kind: "cartas", power: 3, days: 4, desc: "Guarda o acento grave e a regência. Cai com cartas certas sem olhar.", weak: "crase, regência e concordância" },
    { name: "Esfinge dos Números", sprite: "orb_eyes", tag: "Matemática", kind: "cartas", power: 4, days: 6, desc: "Faz perguntas de cálculo. Só passa quem lembra a fórmula sem consultar.", weak: "porcentagem, razão e proporção" },
    { name: "Quimera da Redação", sprite: "eastern_dragon", tag: "Redação", kind: "missao", power: 3, days: 5, cfg: { minutes: 25, recall: false, task: "Escrever 1 parágrafo (introdução ou argumento) e reler em voz alta" }, desc: "Tem três cabeças: tese, argumento e conclusão.", weak: "um parágrafo por dia" },
    { name: "Titã do Conteúdo Atrasado", sprite: "titan", tag: "Estudo", kind: "missao", power: 4, days: 6, cfg: { minutes: 25, recall: true, task: "Um bloco no assunto mais atrasado e recordar 3 pontos sem olhar" }, desc: "Cresce com cada aula que você pulou.", weak: "blocos curtos e recordação" },
    { name: "Golem do Sofá", sprite: "golem", tag: "Corpo", kind: "missao", power: 3, days: 3, cfg: { minutes: 20, recall: false, task: "20 minutos de exercício: caminhada, corrida ou treino em casa" }, desc: "Parado, ele fica mais forte.", weak: "só calçar o tênis" },
    { name: "Espectro do Projeto Parado", sprite: "reaper", tag: "Projeto", kind: "missao", power: 2, days: 5, cfg: { minutes: 30, recall: true, task: "Avançar 1 parte do projeto parado (trabalho, TCC, artigo)" }, desc: "Mora no arquivo que você não abre há dias.", weak: "abrir o arquivo e escrever 3 linhas" },
    { name: "Olho Que Tudo Conta", sprite: "orb_eyes", tag: "Memória", kind: "numeros", power: 3, days: 3, cfg: { digits: 40, secs: 120 }, desc: "Memorize 40 dígitos em 2 minutos e recite.", weak: "imagens para os números" },
    { name: "Guardião da Rota", sprite: "spectre", tag: "Memória", kind: "loci", power: 3, days: 4, desc: "Percorra seu palácio sem errar a ordem.", weak: "rever a rota antes de dormir" }
  ];
  VR.goals = () => {
    const st = VR.S.settings;
    if (!Array.isArray(st.goals)) { // saves de antes da 2.4.1: mantém as provas do dono original
      const old = !!VR.S.onboarded;
      st.goals = old ? [{ name: "PMAL", date: "2027-01-17" }, { name: "CBMAL", date: "2027-01-24" }] : [];
      st.pack = old ? "pmal" : "";
    }
    return st.goals.filter(g => g && g.name && /^\d{4}-\d{2}-\d{2}$/.test(g.date || ""));
  };
  VR.suggestions = function () {
    VR.goals();
    if (VR.S.settings.pack !== "pmal") {
      const have0 = new Set(VR.S.villains.filter(v => v.status !== "derrotado").map(v => v.name));
      const l0 = GENERIC.map(s => Object.assign({}, s, { cfg: s.cfg ? Object.assign({}, s.cfg) : undefined }));
      VR.Dojo.bosses().slice(0, 6).forEach(b => { if (!VR.S.villains.some(v => v.ref === "dojo:" + b.id)) l0.push({ name: b.name || "Chefe do Dojo", sprite: (window.Art && Art.monKey ? Art.monKey(b) : "golem"), tag: b.area || "Geral", kind: "cartas", power: 4, days: 5, ref: "dojo:" + b.id, desc: "Trazido do Dojo." }); });
      return l0.filter(s => !have0.has(s.name));
    }
    const D = (n, d) => Date.now() + d * DAY;
    const list = [
      { name: "Sentinela da Crase", sprite: "sphinx", tag: "Português", kind: "cartas", power: 3, days: 4, desc: "Guarda o acento grave. Ataca quem não sabe a regência.", weak: "regência + crase", line: "À ou a? Você hesita, eu ataco." },
      { name: "Hidra da Teoria do Crime", sprite: "hydra", tag: "Direito Penal", kind: "cartas", power: 4, days: 5, desc: "Três cabeças: fato típico, ilicitude e culpabilidade. Corte as três.", weak: "conceito analítico de crime", line: "Corte uma cabeça e eu pergunto pela outra." },
      { name: "General do Código Penal Militar", sprite: "death_knight", tag: "Penal Militar", kind: "cartas", power: 5, days: 6, desc: "16 assuntos no edital. Comanda as tropas da Fortaleza.", weak: "crimes militares próprios × impróprios", line: "Disciplina e hierarquia. Você tem as duas?" },
      { name: "Lich do Inquérito Militar", sprite: "lich", tag: "Processo Penal Militar", kind: "cartas", power: 5, days: 7, desc: "21 assuntos. Só cai com revisão espaçada.", weak: "IPM, prazos e competência", line: "Prazos... você lembra dos prazos?" },
      { name: "Colosso do Estatuto", sprite: "juggernaut", tag: "Legislação PMAL", kind: "cartas", power: 4, days: 6, desc: "Feito de 17 assuntos de legislação da PMAL.", weak: "estatuto e regulamento disciplinar", line: "Artigo por artigo, eu não me movo." },
      { name: "Titã da Constituição", sprite: "titan", tag: "Direito Constitucional", kind: "cartas", power: 4, days: 6, desc: "Guarda os direitos fundamentais e a organização do Estado.", weak: "art. 5º e segurança pública (art. 144)", line: "Cláusula pétrea não se esquece." },
      { name: "Ogro da Burocracia", sprite: "ogre", tag: "Direito Administrativo", kind: "cartas", power: 3, days: 5, desc: "Duas cabeças: atos e poderes administrativos.", weak: "atributos do ato administrativo", line: "Presunção de legitimidade: eu sempre tenho razão." },
      { name: "Esfinge dos Números", sprite: "orb_eyes", tag: "Matemática", kind: "cartas", power: 4, days: 6, desc: "21 assuntos de Matemática. Responda ou vire pedra.", weak: "porcentagem e razão/proporção", line: "Decifra-me ou te devoro." },
      { name: "Golem da Inércia", sprite: "golem", tag: "Física", kind: "cartas", power: 4, days: 6, desc: "CBMAL: 11 assuntos de Física. Parado, ele fica mais forte.", weak: "leis de Newton e energia", line: "Um corpo em repouso tende a... ficar no sofá." },
      { name: "Elemental Instável", sprite: "fire_elemental", tag: "Química", kind: "cartas", power: 4, days: 7, desc: "CBMAL: 25 assuntos. Reage a tudo que você esquece.", weak: "funções inorgânicas e estequiometria", line: "Mol a mol, eu te consumo." },
      { name: "Olho Que Tudo Conta", sprite: "orb_eyes", tag: "Memória", kind: "numeros", power: 3, days: 3, cfg: { digits: 40, secs: 120 }, desc: "Mostra dígitos e cobra na ordem. Treine o PAO.", line: "Quarenta dígitos. Sem olhar." },
      { name: "Guardião da Rota", sprite: "spectre", tag: "Memória", kind: "loci", power: 3, days: 4, desc: "Percorra seu palácio sem errar a ordem dos lóci.", line: "Qual é o próximo lócus?" },
      { name: "Troll da Barra", sprite: "troll", tag: "TAF", kind: "missao", power: 3, days: 2, hours: [17, 21], cfg: { minutes: 20, recall: false, task: "Treino de barra fixa (séries + descanso)" }, desc: "Só aparece no fim da tarde. Vence quem treina.", line: "Mais uma repetição. Só mais uma." },
      { name: "Naga das Águas Frias", sprite: "naga", tag: "TAF", kind: "missao", power: 3, days: 4, cfg: { minutes: 30, recall: false, task: "Natação: técnica e resistência" }, desc: "Natação do TAF.", line: "Respira... se conseguir." },
      { name: "Serpe da Corrida", sprite: "wyvern", tag: "TAF", kind: "missao", power: 3, days: 3, cfg: { minutes: 30, recall: false, task: "Corrida: intervalado ou contínuo" }, desc: "Corrida do TAF.", line: "Eu voo. Você corre." },
      { name: "Espectro da Ficha Catalográfica", sprite: "reaper", tag: "TCC", kind: "missao", power: 2, days: 5, cfg: { minutes: 30, recall: true, task: "TCC: ficha catalográfica, termo ou páginas do livro físico" }, desc: "As pendências finais do TCC.", line: "Falta pouco. É aí que eu moro." },
      { name: "Dragão da Revisão de Português", sprite: "golden_dragon", tag: "Português", kind: "missao", power: 3, days: 3, hours: [13, 18], cfg: { minutes: 50, recall: true, task: "Bloco de estudo: Português (regência, crase, coesão)" }, desc: "Aparece no seu bloco de estudo da tarde.", line: "Cinquenta minutos. Eu conto cada um." }
    ];
    // vilões do Dojo que ainda não foram trazidos
    VR.Dojo.bosses().slice(0, 6).forEach(b => {
      if (VR.S.villains.some(v => v.ref === "dojo:" + b.id)) return;
      list.push({ name: b.name || "Chefe do Dojo", sprite: (window.Art && Art.monKey ? Art.monKey(b) : "golem"), tag: b.area || "Geral", kind: "cartas", power: 3, days: 5, desc: "Trazido do Dojo da Memória.", ref: "dojo:" + b.id, line: "Você me conhece do Dojo." });
    });
    const have = new Set(VR.S.villains.filter(v => v.status !== "derrotado").map(v => v.name));
    return list.filter(s => !have.has(s.name));
  };

  /* ================= SUAS VERSÕES (NPCs) ================= */
  const W = () => {
    const ws = (() => { const d = new Date(); d.setHours(0, 0, 0, 0); const wd = (d.getDay() + 6) % 7; return d.getTime() - wd * DAY; })();
    const days = Object.entries(VR.S.days).filter(([k]) => new Date(k + "T12:00").getTime() >= ws);
    return {
      ws,
      active: days.filter(([, d]) => d.ok > 0).length,
      villains: VR.S.villains.filter(v => v.defeatedAt >= ws).length,
      ok: days.reduce((a, [, d]) => a + d.ok, 0),
      frac: Math.min(1, (Date.now() - ws) / (7 * DAY))
    };
  };
  VR.week = W;
  /* contagem para as provas/metas do jogador (Ajustes); pmal/cbmal = 1ª e 2ª, por compatibilidade */
  VR.countdown = () => {
    const list = VR.goals().map(g => ({ name: g.name, days: Math.ceil((new Date(g.date + "T08:00:00").getTime() - Date.now()) / DAY) })).filter(g => g.days > 0).sort((a, b) => a.days - b.days);
    return { list, pmal: list[0] ? list[0].days : 0, cbmal: list[1] ? list[1].days : 0 };
  };

  VR.NPCS = {
    reflexo: {
      name: "O Reflexo", role: "sua face oculta", look: "mirror",
      intro: "Eu sou a parte de você que reconhece a resposta, mas não consegue lembrar dela sozinha.",
      lines: {
        acolhedor: ["Estou aqui só para mostrar o que ainda falta.", "Você reconheceu isso antes. Vamos ver se ficou?", "Cada erro que você revisa vira um pedaço do caminho."],
        provocador: ["Planejar de novo? Eu adoro quando você reorganiza em vez de fazer.", "Aposto que você esqueceu. Prove o contrário.", "Ler de novo é confortável, né? Tente lembrar."],
        tatico: ["Erros vencidos na fila. Duelo de 3 minutos.", "Responda sem consultar, depois confira.", "Ponto fraco detectado. Ataque agora."]
      }
    },
    constante: { name: "O Constante", role: "você, se não parasse", look: "constante", line: "Eu não sou rápido. Só não paro.", goal: () => ({ what: "dias com recordação nesta semana", me: W().active, goal: 5 }) },
    executor: { name: "O Executor", role: "você, quando decide", look: "executor", line: "Feito é melhor que perfeito.", goal: () => ({ what: "vilões vencidos nesta semana", me: W().villains, goal: 3 }) },
    estrategista: { name: "O Estrategista", role: "você, revisando", look: "estrategista", line: "Quem revisa o erro não repete o erro.", goal: () => ({ what: "recordações certas nesta semana", me: W().ok, goal: 60 }) },
    oficial: { name: "O Oficial", role: "você, em 18/01/2027", look: "oficial", line: "Eu já passei por aqui. Só lembro que não desisti." },
    guardiao: { name: "Guardião do Sono", role: "quem cuida do seu descanso", look: "mentor", line: "Sono regular é parte do treino. A memória consolida enquanto você dorme." },
    fantasma: { name: "Fantasma da semana passada", role: "você, sete dias atrás", look: "ghost", line: "Eu sou você, sete dias atrás." }
  };
  VR.npcLine = function (id) {
    const n = VR.NPCS[id]; if (!n) return "";
    if (id === "reflexo") { const L = n.lines[VR.S.settings.tone] || n.lines.acolhedor; return U.pick(L); }
    if (id === "oficial") {
      const c = VR.countdown();
      if (c.list.length) return `Faltam ${c.list.map(g => `${g.days} dias para ${g.name}`).join(" e ")}. Hoje, vença um vilão e revise o que errou. Só isso.`;
      return n.line;
    }
    if (id === "guardiao") {
      const h = new Date().getHours();
      if (h >= VR.S.settings.sleepHour || h < 5) return "Já passou da hora. A sequência de hoje está salva. Descansar agora também é treino.";
      return n.line;
    }
    return n.line;
  };

  /* ================= GUILDA (amigos, sem servidor) ================= */
  const enc = o => "VRPG1:" + btoa(unescape(encodeURIComponent(JSON.stringify(o))));
  const dec = s => { const m = String(s || "").trim().match(/VRPG1:([A-Za-z0-9+/=]+)/); if (!m) return null; try { return JSON.parse(decodeURIComponent(escape(atob(m[1])))); } catch (e) { return null; } };
  VR.Guild = {
    BUFFS: {
      luz: { name: "Lanterna emprestada", desc: "+1,5 de alcance da luz hoje" },
      escudo: { name: "Escudo de amigo", desc: "o próximo golpe de vilão não tira vida" },
      dano: { name: "Grito de guerra", desc: "+25% de dano na próxima batalha" },
      vida: { name: "Poção compartilhada", desc: "recupera 40 de vida" }
    },
    /* desafio: um vilão com as cartas dele, para um amigo enfrentar no Vencerpg dele */
    challengeCode(v) {
      const cards = VR.S.cards.filter(c => c.vid === v.id || c.tag === v.tag).slice(0, 15).map(c => ({ q: c.q, a: c.a }));
      return enc({ k: "desafio", from: VR.S.hero.name || "Um amigo", v: { name: v.name, sprite: v.sprite, tag: v.tag, kind: v.kind === "loci" ? "cartas" : v.kind, power: v.power, desc: v.desc, line: v.line, cfg: v.cfg }, cards, ts: Date.now() });
    },
    supportCode(name, msg, buff) { return enc({ k: "apoio", from: name || VR.S.hero.name || "Um amigo", msg, buff, ts: Date.now() }); },
    replyCode(v) { return enc({ k: "resposta", from: VR.S.hero.name || "Um amigo", vname: v.name, ts: Date.now(), secs: Math.round((v.defeatedAt - v.met) / 1000) || 0, acc: v.acc || null }); },
    receive(code) {
      const o = dec(code);
      if (!o || !o.k) return { ok: false, msg: "Esse pergaminho não é do Vencerpg ou veio cortado." };
      if (o.k === "desafio") {
        const v = VR.Villains.create({ ...o.v, days: 5, from: o.from, desc: (o.v.desc || "") + ` Enviado por ${o.from}.` });
        (o.cards || []).forEach(c => VR.Cards.add({ q: c.q, a: c.a, tag: v.tag, src: "amigo", vid: v.id }));
        return { ok: true, msg: `${o.from} te desafiou: <b>${U.esc(v.name)}</b> apareceu no reino ${VR.REINOS[v.map].name}.` };
      }
      if (o.k === "apoio") {
        VR.S.friends.push({ id: U.uid(), name: o.from, msg: o.msg || "", buff: o.buff in this.BUFFS ? o.buff : "vida", got: Date.now(), usedDay: "" });
        VR.save();
        return { ok: true, msg: `${U.esc(o.from)} entrou para a sua guilda. Fale com ele no Átrio.` };
      }
      if (o.k === "resposta") {
        VR.S.wall.unshift({ id: U.uid(), from: o.from, txt: `venceu ${o.vname}`, secs: o.secs, ts: o.ts });
        VR.save();
        return { ok: true, msg: `${U.esc(o.from)} venceu o seu desafio (${U.esc(o.vname)}).` };
      }
      return { ok: false, msg: "Tipo de pergaminho desconhecido." };
    },
    useBuff(f) {
      if (f.usedDay === U.dk()) return false;
      f.usedDay = U.dk();
      const b = f.buff, S = VR.S;
      S.buffs = S.buffs || {};
      if (b === "vida") VR.heal(40);
      else S.buffs[b] = U.dk();
      VR.save(); return true;
    }
  };
  VR.buffOn = b => VR.S.buffs && VR.S.buffs[b] === U.dk();
  VR.useBuff = b => { if (VR.S.buffs && VR.S.buffs[b]) { delete VR.S.buffs[b]; VR.save(); } };
})(window.VR);
