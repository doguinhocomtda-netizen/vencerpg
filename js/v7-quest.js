/* ==========================================================================
   Dojo da Memória v7 — JORNADA ÔMEGA (pixel art + layout estilo Instagram; base de regras da v6)
   Núcleo da v5 preservado (missões, livro-caixa com estorno, chefões, Reflexo,
   rivais, loja, diário) + sistemas novos:
   vida do herói · ofensiva com multiplicador e escudos · combo · baús ·
   desafios do dia · desafio relâmpago · pacto (aposta) · liga semanal ·
   trilha de níveis com evoluções · chefes que se enfurecem com atrasos ·
   relatório diário de punições · modo descanso.
   Estado continua em Store.s.quest (migração automática da v5).
   ========================================================================== */
/* lucide-names: swords layout-list shirt skull scan-face trophy store scroll-text settings footprints flame zap rocket medal award crown calendar-check calendar-heart brain shield rotate-ccw gift ghost check-circle-2 package-open layers timer circle gamepad-2 tv pizza coffee sun book-marked music ice-cream-cone shopping-bag bed plane map heart heart-crack heart-pulse coins star hourglass bomb flask-conical snowflake shield-check target swords crosshair bolt sparkles party-popper skip-forward check check-check play pause x plus pencil trash-2 undo-2 eye ban calendar list-checks headphones chevron-right chevron-up chevron-down lock moon refresh-cw handshake alarm-clock dumbbell house graduation-cap pen-tool volume-2 volume-x arrow-up arrow-down minus */
window.Quest = (() => {
  const DAY = 86400000;
  const LEGACY_AREAS = [
    { id: "concursos", name: "Concursos", icon: "target", c1: "#2563EB", c2: "#60A5FA" },
    { id: "tcc", name: "TCC", icon: "pen-tool", c1: "#7C3AED", c2: "#C4B5FD" },
    { id: "facul", name: "Faculdade", icon: "graduation-cap", c1: "#0D9488", c2: "#5EEAD4" },
    { id: "taf", name: "TAF & Treino", icon: "dumbbell", c1: "#EA580C", c2: "#FDBA74" },
    { id: "memoria", name: "Memória", icon: "brain", c1: "#DB2777", c2: "#F9A8D4" },
    { id: "casa", name: "Casa & Família", icon: "house", c1: "#16A34A", c2: "#86EFAC" },
    { id: "saude", name: "Saúde", icon: "heart-pulse", c1: "#DC2626", c2: "#FCA5A5" },
    { id: "pessoal", name: "Pessoal", icon: "sparkles", c1: "#475569", c2: "#CBD5E1" }
  ];
  const DEFAULT_AREAS = [
    { id: "estudos", name: "Estudos", icon: "graduation-cap", c1: "#2563EB", c2: "#60A5FA" },
    { id: "trabalho", name: "Trabalho", icon: "pen-tool", c1: "#7C3AED", c2: "#C4B5FD" },
    { id: "saude", name: "Saúde & Treino", icon: "dumbbell", c1: "#EA580C", c2: "#FDBA74" },
    { id: "memoria", name: "Memória", icon: "brain", c1: "#DB2777", c2: "#F9A8D4" },
    { id: "casa", name: "Casa & Família", icon: "house", c1: "#16A34A", c2: "#86EFAC" },
    { id: "pessoal", name: "Pessoal", icon: "sparkles", c1: "#475569", c2: "#CBD5E1" }
  ];
  const AREA_ICONS = ["graduation-cap", "target", "pen-tool", "dumbbell", "brain", "house", "heart-pulse", "sparkles"];
  const AREAS = DEFAULT_AREAS.map(a => ({ ...a }));
  const areaOf = id => AREAS.find(a => a.id === id) || AREAS[AREAS.length - 1];
  const DIFFS = [null, { n: "Trivial", xp: 10, c: 3 }, { n: "Fácil", xp: 25, c: 8 }, { n: "Média", xp: 45, c: 15 }, { n: "Difícil", xp: 80, c: 30 }];
  const TYPES = { unica: "Única", diaria: "Diária", semanal: "Semanal" };
  const CLASSES = {
    estrategista: { name: "Estrategista", desc: "+15% XP em Estudos e Memória", areas: ["estudos", "concursos", "memoria"] },
    erudito: { name: "Erudito", desc: "+15% XP em Trabalho e Pessoal", areas: ["trabalho", "tcc", "facul", "pessoal"] },
    guardiao: { name: "Guardião", desc: "+15% XP em Saúde e Casa", areas: ["saude", "taf", "casa"] }
  };
  const TITLES = [[1, "Aspirante"], [3, "Recruta da Memória"], [5, "Cadete"], [8, "Aspirante a Oficial"], [12, "Tenente Mnemônico"], [16, "Capitão do Foco"], [20, "Major da Disciplina"], [25, "Coronel Ômega"], [30, "Lenda Ômega"]];
  const DOJO_XP = { latency: 18, flash: 18, ml80: 30, stress6: 22, palace: 24, director: 24, reading: 22, abstract: 18, words: 22 };
  const DOJO_NAMES = { obs: "Observação", nomes: "Nomes e rostos", major: "Código fonético", latency: "Latência PAO", flash: "Modo Flash", ml80: "Números ML", stress6: "Estresse 6", palace: "Palácio", director: "Diretor de Cena", reading: "Leitura", abstract: "Palavras abstratas", words: "Palavras aleatórias" };
  const PATTERNS = {
    confusao: { n: "Confusão conceitual", fala: "Cria alternativas parecidas para você distinguir." },
    interpretacao: { n: "Erro de interpretação", fala: "Esconde uma condição importante no enunciado." },
    esquecimento: { n: "Esquecimento", fala: "Reapresenta o conteúdo depois de um intervalo." },
    tarefa_grande: { n: "Tarefa grande demais", fala: "Transforma a pendência num labirinto." },
    reorganizacao: { n: "Reorganização excessiva", fala: "Oferece desvios enquanto a missão principal espera." }
  };
  const SRS = [1, 3, 7, 14];
  const STREAK_TIERS = [[100, 2], [60, 1.8], [30, 1.6], [14, 1.4], [7, 1.25], [3, 1.1]];
  const PUNISH = { leve: { cap: 12, coinKo: 0, name: "Leve" }, padrao: { cap: 25, coinKo: 0.15, name: "Padrão" }, hardcore: { cap: 40, coinKo: 0.25, name: "Hardcore" } };
  const CHEST = { madeira: { n: "Baú de madeira", img: "box_wood_1", c: "#C98A4B" }, prata: { n: "Baú de prata", img: "box_metal_1", c: "#94A3B8" }, ouro: { n: "Baú de ouro", img: "box", c: "#F5B83B" }, omega: { n: "Baú Ômega", img: "box", c: "#38BDF8" } };
  const CONSUMABLES = {
    pocao: { n: "Poção de vida", d: "+35 de vida", price: 45, img: "pot2", icon: "flask-conical" },
    escudo: { n: "Escudo de ofensiva", d: "Congela a sequência num dia ruim (máx. 3)", price: 70, img: "box_ice_1", icon: "snowflake" },
    boost: { n: "Hora dobrada", d: "XP ×2 por 30 minutos", price: 90, img: "balloon", icon: "hourglass" },
    bomba: { n: "Bomba de dano", d: "60 de dano num chefe", price: 110, img: "bomb", icon: "bomb" }
  };
  const LEAGUES = [["Bronze", "#CD7F32"], ["Prata", "#94A3B8"], ["Ouro", "#EAB308"], ["Safira", "#2563EB"], ["Rubi", "#E11D48"], ["Ametista", "#9333EA"], ["Ômega", "#0F172A"]];
  const BOT_NAMES = ["Coruja Notívaga", "Dona Revisão", "Capitão Café", "Ninja do Edital", "Sargento Soneca", "Lebre Ligeira", "Tartaruga Tenaz", "Mestre Flashcard", "Barão da Barra", "Rainha da Crase", "Professor Pomodoro", "Lobo do Simulado", "Fênix do TAF", "Duque do Vade", "Monge da Memória", "Cabo Constância"];

  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const dk = ts => Store.dayKey(ts);
  const dayStart = k => new Date(k + "T00:00:00").getTime();
  const addDays = (k, n) => { const d = new Date(k + "T12:00:00"); d.setDate(d.getDate() + n); return dk(d.getTime()); };
  const weekKey = ts => {
    const d = new Date(ts); d.setHours(12, 0, 0, 0);
    d.setDate(d.getDate() + 3 - ((d.getDay() + 6) % 7));
    const w1 = new Date(d.getFullYear(), 0, 4);
    const n = 1 + Math.round(((d - w1) / DAY - 3 + ((w1.getDay() + 6) % 7)) / 7);
    return d.getFullYear() + "-W" + U.pad(n);
  };
  const weekStart = ts => { const d = new Date(ts); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d.getTime(); };
  const hash = s => { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
  const rng = seed => { let a = hash(seed) || 1; return () => { a ^= a << 13; a ^= a >>> 17; a ^= a << 5; return ((a >>> 0) % 100000) / 100000; }; };
  const fmtLeft = ms => { ms = Math.max(0, ms); const h = Math.floor(ms / 3600000), m = Math.floor((ms % 3600000) / 60000); return h ? `${h}h${U.pad(m)}` : `${m} min`; };

  /* ================= ESTADO ================= */
  const T = (title, area, type, diff, extra = {}) => ({ id: uid(), title, area, type, diff, steps: (extra.steps || []).map(t => ({ t, done: false })), bundle: extra.bundle || "", due: extra.due || "", bossId: extra.boss || "", notes: extra.notes || "", auto: extra.auto || "", done: false, archived: false, created: Date.now() });
  const seedTasks = () => [
    T("Bloco de estudo PMAL do dia (🎯 Hoje.md)", "concursos", "diaria", 3, { steps: ["Abrir o 🎯 Hoje.md", "Fazer o 1º bloco (25 min)", "Registrar os erros no Reflexo"], boss: "pmal", bundle: "Café + playlist de foco" }),
    T("Português: 10 questões de crase/regência", "concursos", "diaria", 2, { boss: "pmal" }),
    T("Penal Militar: 1 assunto + 10 questões", "concursos", "semanal", 3, { boss: "pmal", steps: ["Ler o resumo do assunto", "Resolver 10 questões", "Corrigir e anotar erros"] }),
    T("CBMAL: lista de física/química", "concursos", "semanal", 3, { boss: "cbmal" }),
    T("Flashcards das 17:30 (Anki)", "memoria", "diaria", 1),
    T("Treino do Dojo (qualquer exercício)", "memoria", "diaria", 1, { auto: "dojo", notes: "Conclui sozinha quando você termina um treino do Dojo." }),
    T("TCC 12:30: escrever 1 parágrafo", "tcc", "diaria", 2, { boss: "tcc", steps: ["Abrir o arquivo do Cap. 1", "Escrever uma frase provisória", "Completar o parágrafo"] }),
    T("Cap. 1: fichar Malaguti + Foucault", "tcc", "unica", 4, { boss: "tcc", steps: ["Escolher as referências", "Fichar Malaguti", "Fichar Foucault", "Juntar as ideias num esboço"] }),
    T("Falar com o Prof. França sobre o Cap. 1", "tcc", "unica", 2, { boss: "tcc" }),
    T("Eleitoral: AV3 + ata (até 07h)", "facul", "unica", 3, { due: "2026-12-01" }),
    T("Estudar Previdenciário", "facul", "unica", 2, { due: "2026-12-01" }),
    T("Estudar Processo do Trabalho", "facul", "unica", 2, { due: "2026-12-02" }),
    T("Evento de Sucessões (5h complementares)", "facul", "unica", 2, { due: "2026-12-04" }),
    T("Registrar horas complementares/extensão", "facul", "semanal", 2, { notes: "Faltam 160h complementares + 440h de extensão." }),
    T("Corrida (TAF)", "taf", "diaria", 2, { boss: "taf", bundle: "Podcast favorito só na corrida" }),
    T("Barra fixa: séries", "taf", "diaria", 2, { boss: "taf" }),
    T("Natação", "taf", "semanal", 3, { boss: "taf" }),
    T("Pagar o boleto do carro (R$ 160)", "casa", "unica", 1, { due: "2026-11-30" }),
    T("Agendar nutri/fisio/pilates dos avós", "casa", "unica", 2),
    T("Remédios no horário (08h · 09h · 13h)", "saude", "diaria", 1),
    T("Sono regular: deitar no horário", "saude", "diaria", 2),
    T("Marcar as consultas pendentes", "saude", "unica", 3, { steps: ["Psiquiatra", "Endócrino", "Dermato", "Urologista", "Proctologista"] })
  ];
  const B = (id, name, area, kind, color, maxHp, date, loot, phases) => ({ id, name, area, kind, color, maxHp, hp: maxHp, date, loot, phases, defeated: null, custom: false, rage: 0 });
  const seedBosses = () => [
    B("pmal", "Hidra do CFO — PMAL", "concursos", "hidra", "#2563EB", 1600, "2027-01-17", ["farda", "quepe_pm"], ["Português", "Penal Militar", "Teoria do crime"]),
    B("cbmal", "Golem do CBMAL", "concursos", "golem", "#DC2626", 1200, "2027-01-24", ["bombeiro", "capacete_bombeiro"], ["Física", "Química", "Revisão final"]),
    B("tcc", "Leviatã do TCC", "tcc", "serpente", "#7C3AED", 900, "", ["toga", "capelo"], ["Referências", "Parágrafos", "Revisão"]),
    B("taf", "Titã do TAF", "taf", "tita", "#EA580C", 700, "2027-01-17", ["capa_ouro", "louros"], ["Corrida", "Barra", "Natação"]),
    B("memoria", "Guardião do Esquecimento", "memoria", "espectro", "#DB2777", 800, "", ["coruja"], ["Códigos lentos", "Palácios", "Textos"])
  ];

  /* ================= VILÕES v8: força, golpes, ações e evolução ================= */
  const TIERS = {
    fraco: { n: "Fraco", hp: 300, atk: 2, speed: 0.7, c: "#16A34A" },
    medio: { n: "Médio", hp: 600, atk: 4, speed: 1, c: "#2563EB" },
    forte: { n: "Forte", hp: 1000, atk: 6, speed: 1.3, c: "#EA580C" },
    lendario: { n: "Lendário", hp: 1600, atk: 9, speed: 1.7, c: "#9333EA" }
  };
  const MOVE_KINDS = { golpe: "Golpe: tira sua vida", cura: "Cura: recupera a vida dele", furia: "Fúria: fica mais resistente", roubo: "Roubo: leva suas moedas" };
  const MOVE_SETS = {
    fraco: [["Empurrão", "golpe", 3, 1], ["Lamber feridas", "cura", 3, 2], ["Provocação", "furia", 1, 3]],
    medio: [["Investida", "golpe", 5, 1], ["Regenerar", "cura", 4, 1], ["Rugido", "furia", 2, 2], ["Mão leve", "roubo", 6, 3]],
    forte: [["Golpe pesado", "golpe", 8, 1], ["Pele de pedra", "furia", 2, 1], ["Drenar", "cura", 5, 2], ["Saque", "roubo", 10, 3], ["Esmagar", "golpe", 12, 5]],
    lendario: [["Golpe do caos", "golpe", 11, 1], ["Renascer", "cura", 7, 1], ["Ira ancestral", "furia", 3, 2], ["Tributo", "roubo", 15, 3], ["Cataclismo", "golpe", 18, 6]]
  };
  const defMoves = tier => (MOVE_SETS[tier] || MOVE_SETS.medio).map(([name, kind, pow, lvl]) => ({ name, kind, pow, lvl }));
  const GRACE = [0, 1, 2, 4, 7]; // dias de tolerância por dificuldade quando a missão não tem prazo
  /* v10 · missão-vilão: ritmo de regeneração e ataque */
  const MODES = {
    calmo: { n: "Calmo", every: 3, pct: 6, atkIdle: false, pre: 0, d: "Regenera 6% a cada 3 dias parados. Só ataca no dia do prazo." },
    normal: { n: "Normal", every: 2, pct: 10, atkIdle: true, pre: 1, d: "Regenera 10% e ataca a cada 2 dias parados. Ataca na véspera e no dia do prazo." },
    implacavel: { n: "Implacável", every: 1, pct: 14, atkIdle: true, pre: 3, d: "Regenera 14% e ataca todo dia parado. Ataca nos 3 dias antes do prazo." }
  };
  // cada etapa tira uma fatia igual do que resta; a conclusão (fatality) leva o resto
  const stepDmg = (b, t) => Math.max(1, Math.round(b.hp / (t.steps.filter(s => !s.done).length + 2)));
  const evoNeed = b => Math.round(50 + (b.lvl || 1) * 40);
  function vNorm(b) {
    if (!b) return b;
    if (!TIERS[b.tier]) b.tier = b.maxHp >= 1400 ? "lendario" : b.maxHp >= 900 ? "forte" : b.maxHp >= 500 ? "medio" : "fraco";
    if (!b.lvl) b.lvl = 1;
    if (b.atk == null) b.atk = TIERS[b.tier].atk;
    if (!Array.isArray(b.moves) || !b.moves.length) b.moves = defMoves(b.tier);
    if (b.evo == null) b.evo = 0;
    if (!Array.isArray(b.log)) b.log = [];
    return b;
  }
  const linkedTo = (b, t) => !t.archived && (t.bossId === b.id || (!t.bossId && t.area === b.area));
  const daysBetween = (a, b) => Math.round((dayStart(b) - dayStart(a)) / DAY);
  function lateOn(t, d) {
    if (t.type !== "unica" || t.archived || t.done) return 0;
    if (t.fused && !t.due) return 0; // missão-vilão sem prazo: o castigo é a regeneração, não o atraso
    const ref = t.due || addDays(dk(t.created), GRACE[t.diff] || 2);
    return Math.max(0, daysBetween(ref, d));
  }
  function evoGain(b, d, missed = []) {
    let g = 0;
    Q().tasks.filter(t => linkedTo(b, t)).forEach(t => { const l = lateOn(t, d); if (l > 0) g += t.diff * 4 * (1 + Math.min(14, l) / 7); });
    missed.filter(t => linkedTo(b, t)).forEach(t => { g += t.diff * 3; });
    return Math.round(g * TIERS[b.tier].speed * (1 + (b.lvl - 1) * 0.08));
  }
  function evolve(b, items) {
    while (b.evo >= evoNeed(b) && b.lvl < 30) {
      b.evo -= evoNeed(b); b.lvl++;
      const add = Math.round(b.maxHp * 0.12); b.maxHp += add; b.hp += add; b.atk += 1;
      const nm = b.moves.filter(m => +m.lvl === b.lvl).map(m => m.name);
      items.push({ ic: "skull", t: `${b.name} EVOLUIU para o nível ${b.lvl}: +${add} de vida máxima, ataque ${b.atk}${nm.length ? ` e aprendeu ${nm.join(", ")}` : ""}.`, bad: 1 });
      b.log.unshift({ ts: Date.now(), t: `Evoluiu para o nível ${b.lvl}` });
      queueFx({ b: b.id, k: "evolve", lvl: b.lvl });
    }
    if (b.log.length > 20) b.log.length = 20;
  }
  function strike(b, d, items) {
    const q = Q(), ms = b.moves.filter(m => (+m.lvl || 1) <= b.lvl);
    if (!ms.length) return 0;
    const R = rng(b.id + d), m = ms[Math.floor(R() * ms.length)];
    const p = Math.round((+m.pow || 1) * (1 + (b.lvl - 1) * 0.1));
    let txt = "", dmg = 0;
    if (m.kind === "golpe") { dmg = p + (b.atk || 0); txt = `−${dmg} de vida`; }
    else if (m.kind === "cura") { const r = Math.min(b.maxHp - b.hp, Math.round(b.maxHp * p / 100)); b.hp += r; txt = `recuperou ${r} de vida`; }
    else if (m.kind === "furia") { b.rage = Math.min(10, (b.rage || 0) + p); txt = `fúria +${p}`; }
    else if (m.kind === "roubo") { const r = Math.min(q.coins, p * 2); if (r) award("penal", `${b.name} usou ${m.name}`, 0, -r); txt = r ? `roubou ${r} ${cur()}` : "tentou roubar, mas você estava sem moedas"; }
    items.push({ ic: "swords", t: `${b.name} (Nv ${b.lvl}) usou ${m.name}: ${txt}.`, bad: 1 });
    queueFx({ b: b.id, k: "strike", m: m.name, kind: m.kind, n: dmg, txt });
    b.log.unshift({ ts: Date.now(), t: `${fmtDay(d)} · ${m.name}: ${txt}` });
    return dmg;
  }

  /* ================= v11: contra-ataque em tempo real (erros e atrasos tiram vida na hora) ================= */
  function counter(b, why, base = 2) {
    const q = Q(); if (!b || b.defeated || q.settings.rest) return 0; vNorm(b);
    const ms = b.moves.filter(m => m.kind === "golpe" && (+m.lvl || 1) <= b.lvl);
    const m = ms[Math.floor(Math.random() * ms.length)] || { name: "Golpe", pow: 2 };
    const P = PUNISH[q.settings.punish] || PUNISH.padrao;
    const mult = q.settings.punish === "leve" ? 0.6 : q.settings.punish === "hardcore" ? 1.5 : 1;
    const dmg = Math.max(1, Math.round((base + Math.ceil((b.atk || 2) / 2) + Math.floor((b.rage || 0) / 3)) * mult));
    const real = Math.min(dmg, P.cap);
    const ko = hurt(real, why);
    q.combo = { n: 0, ts: 0 };
    const txt = `−${real} de vida`;
    b.log.unshift({ ts: Date.now(), t: `${m.name} (${why}): ${txt}` }); if (b.log.length > 20) b.log.length = 20;
    queueFx({ b: b.id, k: "strike", m: m.name, kind: "golpe", n: real, txt });
    save();
    try { sfx("dano"); } catch (e) {}
    U.toast(`${b.name} contra-atacou com ${m.name}: ${txt} (${q.hp}/${q.maxHp})`);
    if (navigator.vibrate) try { navigator.vibrate(120); } catch (e) {}
    flashHurt();
    if (ko) setTimeout(() => showKo(ko), 400);
    refreshHud(); try { App.refreshBadges(); } catch (e) {}
    return real;
  }
  function flashHurt() {
    const f = document.createElement("div"); f.className = "v-hurt-flash"; document.body.appendChild(f);
    setTimeout(() => f.remove(), 650);
  }
  function showKo(ko) {
    App.modal(`<div class="g-cele"><div class="g-cele-hero">${heroArt({ pose: "sad" })}</div><h2>Nocaute!</h2><p>Sua vida chegou a zero${ko.why ? ` (${U.esc(ko.why)})` : ""}.${ko.lost ? ` Perdeu ${ko.lost} ${cur()}.` : ""}${ko.xpLost ? ` Perdeu ${ko.xpLost} XP.` : ""} Você volta com 50 de vida.</p><button class="g-btn g-btn-go" data-x>Levantar</button></div>`, (m, close) => { m.querySelector("[data-x]").onclick = () => { close(); rerender(); }; });
  }

  /* ================= v9: missões com horário (atraso contado por hora) ================= */
  function dueAt(t) {
    if (!t || !t.at || t.archived) return null;
    const [h, mi] = String(t.at).split(":").map(Number);
    if (!isFinite(h)) return null;
    let day;
    if (t.type === "diaria") { if (isDone(t)) return null; day = dk(Date.now()); }
    else if (t.type === "unica") { if (t.done) return null; day = t.due || dk(t.created); }
    else return null;
    const d = new Date(day + "T00:00:00"); d.setHours(h, mi || 0, 0, 0);
    return d.getTime();
  }
  const lateHours = t => { const a = dueAt(t); return a && Date.now() > a ? Math.floor((Date.now() - a) / 3600000) : 0; };
  function hourTick() {
    const q = Q(), now = Date.now(), items = []; let changed = false;
    q.tasks.forEach(t => {
      const a = dueAt(t); if (!a || now <= a) return;
      const until = Math.min(now, dayStart(dk(a)) + DAY);
      const hrs = Math.floor((until - a) / 3600000), key = dk(a);
      if (!t.hk || t.hk.d !== key) t.hk = { d: key, n: 0 };
      const add = hrs - t.hk.n; if (add <= 0) return;
      t.hk.n = hrs; changed = true;
      const b = bossFor(t); if (!b) return; vNorm(b);
      const g = Math.max(1, Math.round(t.diff * 1.5 * add * TIERS[b.tier].speed));
      b.evo += g; b.log.unshift({ ts: now, t: `+${g} de evolução: "${t.title}" atrasada há ${hrs}h` });
      evolve(b, items);
      const hits = Math.floor(hrs / 2) - Math.floor((hrs - add) / 2);
      for (let k = 0; k < Math.min(3, hits); k++) counter(b, `"${t.title}" atrasada ${hrs}h`, 1 + t.diff);
    });
    if (changed) save();
    items.forEach(i => U.toast(i.t));
    return items.length;
  }

  function queueFx(e) { const q = Q(); if (!Array.isArray(q.vfx)) q.vfx = []; q.vfx.push(e); if (q.vfx.length > 12) q.vfx.splice(0, q.vfx.length - 12); }
  const vScale = b => 1 + Math.min(0.4, ((b.lvl || 1) - 1) * 0.05);
  const vStars = b => (b.lvl || 1) >= 10 ? "★★★" : (b.lvl || 1) >= 6 ? "★★" : (b.lvl || 1) >= 3 ? "★" : "";
  function playFx(stage) {
    const q = Q(); if (!stage || !Array.isArray(q.vfx) || !q.vfx.length) return;
    if (document.querySelector(".modal-backdrop")) { if ((playFx.w = (playFx.w || 0) + 1) < 120) setTimeout(() => stage.isConnected && playFx(stage), 500); return; }
    playFx.w = 0;
    const ev = q.vfx.splice(0); save();
    const bossEl = stage.querySelector(".g-stage-boss"), heroEl = stage.querySelector(".g-stage-hero");
    let t = 300;
    ev.forEach(e => {
      const b = q.bosses.find(x => x.id === e.b); if (!b) return;
      setTimeout(() => {
        const ban = document.createElement("div"); ban.className = "v-fx-banner" + (e.k === "evolve" ? " evo" : e.k === "hit" ? " hit" : e.k === "regen" ? " regen" : "");
        ban.innerHTML = e.k === "evolve" ? `<b>${U.esc(b.name)} EVOLUIU!</b><small>Nível ${e.lvl}</small>` : e.k === "hit" ? `<b>Etapa concluída!</b><small>${U.esc(e.m || "")} · −${e.n} de vida</small>` : e.k === "regen" ? `<b>${U.esc(b.name)} se regenerou</b><small>+${e.n} de vida · missão parada</small>` : `<b>${U.esc(e.m)}</b><small>${U.esc(b.name)} · ${U.esc(e.txt || "")}</small>`;
        stage.appendChild(ban);
        if (e.k === "hit" || e.k === "regen") {
          if (bossEl) { bossEl.classList.remove("v-hit", "v-regen"); void bossEl.offsetWidth; bossEl.classList.add(e.k === "hit" ? "v-hit" : "v-regen"); const fl = document.createElement("b"); fl.className = "v-fx-dmg" + (e.k === "regen" ? " heal" : ""); fl.textContent = (e.k === "hit" ? "−" : "+") + e.n; bossEl.appendChild(fl); setTimeout(() => fl.remove(), 1400); }
          if (heroEl && e.k === "hit") { const keep = heroEl.innerHTML; heroEl.innerHTML = heroArt({ noBg: true, pose: "attack" }); setTimeout(() => { heroEl.innerHTML = keep; }, 800); }
          sfx(e.k === "hit" ? "golpe" : "erro");
        } else if (e.k === "strike") {
          if (bossEl) { bossEl.classList.remove("v-lunge"); void bossEl.offsetWidth; bossEl.classList.add("v-lunge"); }
          if (heroEl && e.kind === "golpe") {
            const keep = heroEl.innerHTML; heroEl.innerHTML = heroArt({ noBg: true, pose: "hurt" });
            setTimeout(() => { heroEl.innerHTML = keep; }, 900);
            const fl = document.createElement("b"); fl.className = "v-fx-dmg"; fl.textContent = "−" + e.n; heroEl.appendChild(fl);
          }
          sfx(e.kind === "golpe" ? "dano" : "erro");
        } else {
          if (bossEl) { bossEl.classList.remove("v-evolve"); void bossEl.offsetWidth; bossEl.classList.add("v-evolve"); }
          sfx("nivel");
        }
        setTimeout(() => ban.remove(), 1500);
      }, t);
      t += 1700;
    });
  }
  function vForecast(b) {
    const g = evoGain(b, dk(Date.now()));
    return g > 0 ? Math.max(1, Math.ceil((evoNeed(b) - b.evo) / g)) : null;
  }
  const seedShop = () => [
    { id: uid(), title: "30 min de videogame", price: 40, icon: "gamepad-2" },
    { id: uid(), title: "Um episódio de série", price: 30, icon: "tv" },
    { id: uid(), title: "Lanche favorito", price: 60, icon: "pizza" },
    { id: uid(), title: "Tarde livre sem culpa", price: 220, icon: "sun" },
    { id: uid(), title: "Comprar um livro", price: 320, icon: "book-marked" }
  ];
  const defaults = () => ({
    v: 2,
    hero: { name: "", cls: "estrategista", skin: 1, hair: "curto", hairColor: Avatar.HAIRC[0], eyes: "determinado", beard: "nenhuma", colors: { body: "#3B82F6" }, eq: { body: "camisa", bg: "dojo" } },
    totalXp: 0, coins: 0,
    owned: ["camisa", "dojo"], wish: "",
    tasks: [], doneKeys: {}, ledger: [], days: {},
    shop: [], bosses: [], errors: [], areas: null,
    round: { n: 0 }, ach: {}, weeksPaid: {},
    stats: { tasks: 0, steps: 0, dojo: 0, fixed: 0, absorbed: 0, bosses: 0, buys: 0, drops: 0, chests: 0, perfect: 0, ko: 0, comboMax: 0, pacts: 0 },
    settings: { currency: "Ômegas", xpBase: 120, growth: 1.16, tone: "tatico", roundSize: 5, dojoXp: true, sound: true, confetti: true, focusMin: 10, onboarded: false, goal: 40, punish: "padrao", rest: false },
    /* v6 */
    hp: 100, maxHp: 100, inv: { pocao: 1, escudo: 1, boost: 0, bomba: 0 }, chests: [], frozen: {},
    combo: { n: 0, ts: 0 }, boost: { until: 0 }, lastProc: "", migratedAt: "", loginChest: "", perfectDay: "",
    challenges: { day: "", list: [], bonus: false }, flash: null, pact: null, lostStreak: null, streakReset: "",
    league: { tier: 0, week: "", last: null }, report: null, target: "", seenStage: 0
  });
  function Q() {
    const s = Store.s;
    if (!s.quest) { s.quest = defaults(); s.quest.migratedAt = dk(Date.now()); s.quest.lastProc = addDays(dk(Date.now()), -1); Store.save(); }
    const d = defaults(), q = s.quest;
    for (const k in d) if (q[k] === undefined) q[k] = d[k];
    for (const k in d.settings) if (q.settings[k] === undefined) q.settings[k] = d.settings[k];
    for (const k in d.stats) if (q.stats[k] === undefined) q.stats[k] = d.stats[k];
    for (const k in d.inv) if (q.inv[k] === undefined) q.inv[k] = d.inv[k];
    if (!q.migratedAt) q.migratedAt = dk(Date.now());
    ["regata", "vestido", "saia"].forEach(id => { if (!q.owned.includes(id)) q.owned.push(id); });
    if (!q.lastProc) q.lastProc = addDays(dk(Date.now()), -1);
    if (q.v < 2) { q.v = 2; q.bosses.forEach(b => { if (b.rage == null) b.rage = 0; }); }
    if (!Array.isArray(q.areas) || !q.areas.length) q.areas = (q.tasks.some(t => LEGACY_AREAS.some(a => a.id === t.area && !DEFAULT_AREAS.some(d => d.id === a.id))) ? LEGACY_AREAS : DEFAULT_AREAS).map(a => ({ ...a }));
    AREAS.splice(0, AREAS.length, ...q.areas);
    q.bosses.forEach(vNorm);
    return q;
  }
  const save = () => Store.save();
  const cur = () => Q().settings.currency || "Ômegas";

  /* ================= NÍVEIS & EVOLUÇÃO ================= */
  function levelInfo(xp = Q().totalXp) {
    const st = Q().settings; let lvl = 1, need = st.xpBase, acc = 0;
    while (xp >= acc + need && lvl < 99) { acc += need; lvl++; need = Math.round(st.xpBase * Math.pow(st.growth, lvl - 1)); }
    return { lvl, into: xp - acc, need, pct: Math.min(100, ((xp - acc) / need) * 100) };
  }
  const titleFor = lvl => TITLES.filter(t => lvl >= t[0]).pop()[1];
  const stage = () => Avatar.stageOf(levelInfo().lvl);
  const heroArt = (o = {}) => Avatar.svg(Q().hero, { stage: stage(), ...o });

  /* ================= OFENSIVA, COMBO, BOOST ================= */
  function dayMet(k) {
    const q = Q();
    if (q.streakReset && k <= q.streakReset) return false;
    if (q.frozen[k]) return true;
    const v = q.days[k] || 0;
    return k < q.migratedAt ? v > 0 : v >= q.settings.goal;
  }
  function streak() {
    let k = dk(Date.now()), n = 0;
    if (!dayMet(k)) k = addDays(k, -1);
    for (let i = 0; i < 2000 && dayMet(k); i++) { n++; k = addDays(k, -1); }
    return n;
  }
  const streakMult = (s = streak()) => (STREAK_TIERS.find(t => s >= t[0]) || [0, 1])[1];
  const nextTier = (s = streak()) => STREAK_TIERS.slice().reverse().find(t => s < t[0]);
  const comboLive = () => { const c = Q().combo; return c.n > 0 && Date.now() - c.ts < 45 * 60000 ? c.n : 0; };
  const comboMult = () => 1 + Math.min(4, Math.max(0, comboLive() - 1)) * 0.1;
  const boostOn = () => Q().boost.until > Date.now();
  function bumpCombo() {
    const q = Q(); const live = comboLive();
    q.combo = { n: live ? live + 1 : 1, ts: Date.now() };
    q.stats.comboMax = Math.max(q.stats.comboMax, q.combo.n);
    return q.combo.n;
  }
  const todayXp = () => Q().days[dk(Date.now())] || 0;

  /* ================= LIVRO-CAIXA ================= */
  function award(kind, label, xp, coins, meta = {}) {
    const q = Q();
    const before = levelInfo().lvl;
    const e = { id: uid(), ts: Date.now(), kind, label, xp: Math.round(xp), coins: Math.round(coins), ...meta };
    q.ledger.push(e);
    if (q.ledger.length > 3000) q.ledger.shift();
    q.totalXp = Math.max(0, q.totalXp + e.xp);
    q.coins = Math.max(0, q.coins + e.coins);
    if (e.xp > 0 || kind === "task") { const k = dk(e.ts); q.days[k] = (q.days[k] || 0) + Math.max(0, e.xp); }
    if (e.xp > 0) track("xp", e.xp);
    save();
    const after = levelInfo().lvl;
    if (after > before) setTimeout(() => celebrateLevel(before, after), 500);
    checkAch();
    return e;
  }
  function reverse(entryId) {
    const q = Q(); const e = q.ledger.find(x => x.id === entryId);
    if (!e || e.rev) return false;
    if (e.coins > 0 && q.coins < e.coins) { U.toast(`Saldo insuficiente para estornar (precisa de ${e.coins} ${cur()}).`); return false; }
    e.rev = Date.now();
    q.totalXp = Math.max(0, q.totalXp - e.xp);
    q.coins = Math.max(0, q.coins - e.coins);
    if (e.xp > 0) { const k = dk(e.ts); q.days[k] = Math.max(0, (q.days[k] || 0) - e.xp); if (!q.days[k]) delete q.days[k]; }
    if (e.doneKey) { delete q.doneKeys[e.doneKey]; const t = q.tasks.find(x => x.id === e.taskId); if (t && t.type === "unica") { t.done = false; t.archived = false; } if (e.kind === "task") q.stats.tasks = Math.max(0, q.stats.tasks - 1); }
    if (e.stepOf) { const t = q.tasks.find(x => x.id === e.stepOf); if (t && t.steps[e.stepIdx]) t.steps[e.stepIdx].done = false; }
    if (e.bossId && e.dmg) { const b = q.bosses.find(x => x.id === e.bossId); if (b && !b.defeated) b.hp = Math.min(b.maxHp, b.hp + e.dmg); }
    if (e.heal) q.hp = Math.max(1, q.hp - e.heal);
    if (e.item && e.kind === "item") { q.owned = q.owned.filter(i => i !== e.item); const it = Avatar.byId[e.item]; if (it && q.hero.eq[it.slot] === e.item) delete q.hero.eq[it.slot]; if (it && it.slot === "body") q.hero.eq.body = "camisa"; }
    if (e.cons && e.kind === "consumable") q.inv[e.cons] = Math.max(0, (q.inv[e.cons] || 0) - 1);
    save();
    return true;
  }

  /* ================= VIDA ================= */
  function heal(n) { const q = Q(); const before = q.hp; q.hp = Math.min(q.maxHp, q.hp + n); return q.hp - before; }
  function hurt(n, why) {
    const q = Q(); if (n <= 0) return null;
    q.hp = Math.max(0, q.hp - n);
    if (q.hp > 0) return null;
    // NOCAUTE
    const P = PUNISH[q.settings.punish] || PUNISH.padrao;
    const lost = Math.round(q.coins * P.coinKo);
    q.stats.ko++;
    q.combo = { n: 0, ts: 0 }; q.boost = { until: 0 };
    if (lost) award("penal", "Nocaute: perdeu " + lost + " " + cur(), 0, -lost);
    let xpLost = 0;
    if (q.settings.punish === "hardcore") { xpLost = levelInfo().into; if (xpLost) award("penal", "Nocaute: XP do nível perdido", -xpLost, 0); q.streakReset = addDays(dk(Date.now()), -1); }
    q.hp = 50; save();
    return { lost, xpLost, why };
  }

  /* ================= MISSÕES ================= */
  const periodKey = t => t.type === "diaria" ? dk(Date.now()) : t.type === "semanal" ? weekKey(Date.now()) : "once";
  const isDone = t => t.type === "unica" ? t.done : !!Q().doneKeys[t.id + "|" + periodKey(t)];
  function rewardFor(t, peek = true) {
    const d = DIFFS[t.diff] || DIFFS[2];
    const cls = CLASSES[Q().hero.cls];
    const clsB = cls && cls.areas.includes(t.area) ? 0.15 : 0;
    const sm = streakMult(), cm = peek ? 1 + Math.min(4, comboLive()) * 0.1 : comboMult(), bm = boostOn() ? 2 : 1;
    const xp = Math.round((t.xp || d.xp) * (1 + clsB) * sm * cm * bm);
    return { xp, coins: Math.round((t.coins || d.c) * (1 + (sm - 1) / 2)), sm, cm, bm, clsB };
  }
  function daysTo(dateStr) { if (!dateStr) return null; const t = new Date(); t.setHours(12, 0, 0, 0); return Math.round((new Date(dateStr + "T12:00:00").getTime() - t.getTime()) / DAY); }
  function pending(area) {
    return Q().tasks.filter(t => !t.archived && !isDone(t) && (!area || t.area === area)).sort((a, b) => {
      const da = daysTo(a.due), db = daysTo(b.due);
      if ((da ?? 999) !== (db ?? 999)) return (da ?? 999) - (db ?? 999);
      const o = { diaria: 0, unica: 1, semanal: 2 };
      return o[a.type] - o[b.type] || b.diff - a.diff;
    });
  }
  function bossFor(t) {
    const bs = Q().bosses.filter(b => !b.defeated);
    return bs.find(b => b.id === t.bossId) || bs.find(b => b.area === t.area) || null;
  }
  function hitBoss(b, dmg, final) {
    if (!b || b.defeated) return 0;
    const armor = final ? 1 : 1 - Math.min(0.45, (b.rage || 0) * 0.03 + ((b.lvl || 1) - 1) * 0.01);
    b.evo = Math.max(0, (b.evo || 0) - 6);
    let real = Math.min(b.hp, Math.max(1, Math.round(dmg * armor)));
    // missão-vilão: só cai no golpe final (concluir a missão)
    const mt = b.taskId && Q().tasks.find(t => t.id === b.taskId);
    if (mt && !mt.done && !final) real = Math.max(0, Math.min(real, b.hp - 1));
    if (mt) b.lastHit = Date.now();
    b.hp -= real;
    if (b.rage) b.rage = Math.max(0, b.rage - 1);
    track("dmg", real);
    if (b.hp <= 0) { b.hp = 0; b.defeated = Date.now(); setTimeout(() => defeatBoss(b), 900); }
    return real;
  }
  function defeatBoss(b) {
    const q = Q();
    (b.loot || []).forEach(i => { if (!q.owned.includes(i)) q.owned.push(i); });
    q.stats.bosses++;
    if (b.taskId) return fatality(b);
    award("boss", "Chefão derrotado: " + b.name, 200, 80);
    grantChest("omega", "Chefão derrotado");
    sfx("nivel");
    App.modal(`<div class="g-cele"><div class="g-cele-duo"><div class="g-cele-hero">${heroArt({ pose: "win", noBg: true })}</div>${Avatar.boss(b, { state: "dead" })}</div><h2>${U.esc(b.name)} caiu!</h2><p class="g-cele-gain">+200 XP · +80 ${U.esc(cur())} · Baú Ômega</p>${(b.loot || []).length ? `<p class="muted">Recompensa lendária: <b>${b.loot.map(i => U.esc(Avatar.byId[i]?.name || i)).join(", ")}</b> — já está no guarda-roupa.</p>` : ""}<button class="g-btn g-btn-go" data-x>Glória!</button></div>`, (m, close) => { m.querySelector("[data-x]").onclick = () => { close(); rerender(); }; });
    fx(true);
  }

  function complete(taskId, opts = {}) {
    const q = Q(); const t = q.tasks.find(x => x.id === taskId);
    if (!t || isDone(t)) return null;
    const combo = opts.silent ? comboLive() : bumpCombo();
    const r = rewardFor(t, false);
    const key = t.id + "|" + periodKey(t);
    const b = bossFor(t);
    const fin = !!(t.fused && b && b.taskId === t.id);
    if (fin) t.steps.forEach(s => (s.done = true));
    const dmg = fin ? hitBoss(b, b.hp, true) : hitBoss(b, (t.diff * 14 + (t.steps.length ? 6 : 0)) * (1 + Math.min(4, combo - 1) * 0.1));
    if (t.type === "unica") { t.done = true; t.archived = true; t.doneAt = Date.now(); }
    q.doneKeys[key] = Date.now();
    q.stats.tasks++;
    const healed = heal(2 + t.diff);
    const e = award("task", t.title, r.xp, r.coins, { taskId: t.id, doneKey: key, area: t.area, bossId: b ? b.id : "", dmg, heal: healed });
    if (t.type !== "unica") t.steps.forEach(s => (s.done = false));
    track("task", 1, { diff: t.diff, area: t.area });
    const drop = opts.noDrop ? null : rollDrop(t.diff);
    checkPerfectDay();
    save();
    return { e, r, drop, boss: b, dmg, combo, healed };
  }
  function completeStep(taskId, idx) {
    const q = Q(); const t = q.tasks.find(x => x.id === taskId);
    if (!t || !t.steps[idx] || t.steps[idx].done) return;
    t.steps[idx].done = true; q.stats.steps++; t.stepAt = Date.now();
    const b = bossFor(t), fusedB = t.fused && b && b.taskId === t.id;
    const dmg = hitBoss(b, fusedB ? stepDmg(b, t) : 5);
    if (fusedB) queueFx({ b: b.id, k: "hit", n: dmg, m: t.steps[idx].t });
    award("step", "Etapa: " + t.steps[idx].t + " (" + t.title + ")", 6 * (boostOn() ? 2 : 1), 1, { stepOf: t.id, stepIdx: idx, bossId: b ? b.id : "", dmg });
    track("step", 1);
    sfx("tick");
    if (t.steps.every(s => s.done)) { const res = complete(t.id); if (res) battle(res); }
  }
  const nextStep = t => t.steps.find(s => !s.done);
  function rollDrop(diff) {
    if (Math.random() > 0.06 + diff * 0.04) return null;
    const tier = diff >= 4 && Math.random() < 0.35 ? "ouro" : diff >= 3 && Math.random() < 0.5 ? "prata" : "madeira";
    grantChest(tier, "Achado na missão");
    return { chest: tier };
  }
  function checkPerfectDay() {
    const q = Q(), k = dk(Date.now());
    if (q.perfectDay === k) return;
    const ds = q.tasks.filter(t => t.type === "diaria" && !t.archived);
    if (ds.length < 2 || !ds.every(isDone)) return;
    q.perfectDay = k; q.stats.perfect++;
    heal(10); grantChest("ouro", "Dia perfeito");
    setTimeout(() => { U.toast("Dia perfeito! Todas as diárias feitas: +10 de vida e Baú de ouro."); sfx("nivel"); fx(true); }, 1400);
  }

  /* ================= BAÚS & ITENS DE JOGO ================= */
  function grantChest(tier, why) {
    const q = Q(); q.chests.push({ id: uid(), tier, why, ts: Date.now() }); save();
    setTimeout(() => { if (root && root.isConnected) paintChests(); }, 50);
  }
  function rollLoot(tier) {
    const q = Q(), r = Math.random();
    const itemPool = rar => Avatar.ITEMS.filter(i => !q.owned.includes(i.id) && !i.req.boss && !i.req.level && rar.includes(i.rarity));
    const coins = (a, b) => ({ type: "coins", n: a + Math.floor(Math.random() * (b - a + 1)) });
    const item = rar => { const p = itemPool(rar); return p.length ? { type: "item", it: U.pick(p) } : coins(40, 80); };
    const cons = list => ({ type: "cons", k: U.pick(list) });
    if (tier === "madeira") return r < 0.66 ? coins(8, 20) : r < 0.82 ? cons(["pocao"]) : r < 0.94 ? { type: "xp", n: 15 + Math.floor(Math.random() * 16) } : item(["comum"]);
    if (tier === "prata") return r < 0.5 ? coins(20, 45) : r < 0.65 ? cons(["pocao"]) : r < 0.75 ? cons(["escudo"]) : r < 0.85 ? cons(["boost"]) : item(["comum", "raro"]);
    if (tier === "ouro") return r < 0.35 ? coins(45, 90) : r < 0.5 ? cons(["escudo"]) : r < 0.63 ? cons(["boost"]) : r < 0.73 ? cons(["bomba"]) : item(["raro", "epico"]);
    return item(["epico", "lendario"]);
  }
  function applyLoot(l, tier) {
    const q = Q();
    if (l.type === "coins") { award("chest", CHEST[tier].n + ": moedas", 0, l.n); return `<b>+${l.n}</b> ${U.esc(cur())}`; }
    if (l.type === "xp") { award("chest", CHEST[tier].n + ": XP", l.n, 0); return `<b>+${l.n}</b> XP`; }
    if (l.type === "cons") { q.inv[l.k] = Math.min(l.k === "escudo" ? 3 : 99, (q.inv[l.k] || 0) + 1); save(); return `${Avatar.prop(CONSUMABLES[l.k].img)}<b>${CONSUMABLES[l.k].n}</b>`; }
    if (l.type === "item") { q.owned.push(l.it.id); q.stats.drops++; save(); const h = JSON.parse(JSON.stringify(q.hero)); h.eq[l.it.slot] = l.it.id; return `<div class="g-loot-hero">${Avatar.svg(h, { stage: stage(), round: 18 })}</div><span class="g-rar g-rar-${l.it.rarity}">${Avatar.R[l.it.rarity]}</span><b>${U.esc(l.it.name)}</b>`; }
    return "";
  }
  function openChest(id) {
    const q = Q(), c = q.chests.find(x => x.id === id); if (!c) return;
    const T0 = CHEST[c.tier];
    App.modal(`<div class="g-chest-open g-tier-${c.tier}"><small class="muted">${U.esc(c.why || "")}</small><h2>${T0.n}</h2>
      <button class="g-chest-big" data-tap aria-label="Abrir">${Avatar.prop(T0.img)}<span class="g-chest-glow"></span></button>
      <p class="g-chest-hint">Toque para abrir</p><div class="g-loot" hidden></div><button class="g-btn g-btn-go" data-x hidden>Pegar</button></div>`, (m, close) => {
      const btn = m.querySelector("[data-tap]"); let taps = 0;
      btn.onclick = () => {
        taps++; sfx("click"); btn.classList.remove("shake"); void btn.offsetWidth; btn.classList.add("shake");
        if (taps < 3) { m.querySelector(".g-chest-hint").textContent = taps === 1 ? "Mais um…" : "Quase!"; return; }
        btn.disabled = true; btn.classList.add("burst");
        q.chests = q.chests.filter(x => x.id !== id); q.stats.chests++;
        const rolls = c.tier === "omega" ? [rollLoot("omega"), rollLoot("ouro")] : [rollLoot(c.tier)];
        const html = rolls.map(l => `<div class="g-loot-i">${applyLoot(l, c.tier)}</div>`).join("");
        save(); sfx("bau"); setTimeout(() => sfx("brilho"), 250); fx(c.tier !== "madeira");
        const L = m.querySelector(".g-loot"); L.innerHTML = html; L.hidden = false;
        m.querySelector(".g-chest-hint").hidden = true;
        const x = m.querySelector("[data-x]"); x.hidden = false; x.onclick = () => { close(); rerender(); };
        checkAch();
      };
    });
  }
  function useItem(k, bossId) {
    const q = Q(); if (!q.inv[k]) return U.toast("Você não tem esse item.");
    if (k === "pocao") { if (q.hp >= q.maxHp) return U.toast("Vida já está cheia."); q.inv.pocao--; const h = heal(35); sfx("cura"); U.toast(`+${h} de vida`); }
    else if (k === "boost") { q.inv.boost--; q.boost = { until: Math.max(Date.now(), q.boost.until) + 30 * 60000 }; sfx("brilho"); U.toast("Hora dobrada ativa: XP ×2 por 30 min!"); fx(); }
    else if (k === "bomba") {
      const b = q.bosses.find(x => x.id === bossId && !x.defeated) || targetBoss(); if (!b) return U.toast("Nenhum chefe vivo.");
      q.inv.bomba--; const d = hitBoss(b, 60); award("bomba", "Bomba em " + b.name, 0, 0, { bossId: b.id, dmg: d }); sfx("dano"); battle({ boss: b, dmg: d, r: { xp: 0, coins: 0 } });
    } else if (k === "escudo") return U.toast("O escudo é usado sozinho no dia em que você não bater a meta.");
    save(); rerender();
  }

  /* ================= DESAFIOS DO DIA, RELÂMPAGO, PACTO ================= */
  const CH_POOL = [
    { k: "xp", t: n => `Ganhe ${n} XP`, n: [60, 90, 130] },
    { k: "task", t: n => `Conclua ${n} missões`, n: [2, 3, 4] },
    { k: "step", t: n => `Complete ${n} etapas`, n: [2, 3] },
    { k: "hard", t: n => `Conclua ${n} missão Média ou Difícil`, n: [1] },
    { k: "dojo", t: n => `Faça ${n} treino${n > 1 ? "s" : ""} no Dojo`, n: [1, 2] },
    { k: "duel", t: n => `Vença ${n} duelo${n > 1 ? "s" : ""} no Reflexo`, n: [1, 2], need: q => q.errors.some(e => !e.absorbed) },
    { k: "dmg", t: n => `Cause ${n} de dano em chefes`, n: [60, 100] },
    { k: "focus", t: n => `Termine ${n} bloco de foco`, n: [1] }
  ];
  function ensureChallenges() {
    const q = Q(), k = dk(Date.now());
    if (q.challenges.day === k) return;
    const R = rng("ch" + k), pool = CH_POOL.filter(c => !c.need || c.need(q)), list = [];
    while (list.length < 3 && pool.length) { const c = pool.splice(Math.floor(R() * pool.length), 1)[0]; const n = c.n[Math.floor(R() * c.n.length)]; list.push({ k: c.k, n, p: 0, label: c.t(n), done: false }); }
    q.challenges = { day: k, list, bonus: false };
  }
  function track(kind, amount = 1, meta = {}) {
    const q = Q(); if (!q.challenges) return;
    const hit = c => c.k === kind || (c.k === "hard" && kind === "task" && (meta.diff || 0) >= 3);
    if (q.challenges.day === dk(Date.now())) q.challenges.list.forEach((c, i) => {
      if (c.done || !hit(c)) return;
      c.p = Math.min(c.n, c.p + (c.k === "hard" ? 1 : amount));
      if (c.p >= c.n) { c.done = true; const tier = i === 2 ? "ouro" : "prata"; setTimeout(() => { grantChest(tier, "Desafio: " + c.label); U.toast(`Desafio cumprido! ${CHEST[tier].n} ganho.`); sfx("ok"); }, 900); }
    });
    if (q.challenges.list.length && q.challenges.list.every(c => c.done) && !q.challenges.bonus) {
      q.challenges.bonus = true; q.boost = { until: Math.max(Date.now(), q.boost.until) + 20 * 60000 };
      setTimeout(() => { U.toast("Os 3 desafios do dia! Hora dobrada por 20 min."); fx(true); }, 1800);
    }
    const f = q.flash;
    if (f && f.status === "active" && Date.now() < f.until && (f.k === kind)) { f.p = Math.min(f.n, f.p + amount); if (f.p >= f.n) { f.status = "won"; setTimeout(() => { award("flash", "Desafio relâmpago vencido", 30, f.stake * 2); grantChest("ouro", "Desafio relâmpago"); U.toast(`Relâmpago vencido! +${f.stake * 2} ${cur()} e Baú de ouro.`); fx(true); }, 1000); } }
  }
  function maybeFlash() {
    const q = Q(), k = dk(Date.now()), h = new Date().getHours();
    if (q.flash && q.flash.status === "active" && Date.now() > q.flash.until) {
      q.flash.status = "lost";
      const lost = Math.min(q.coins, q.flash.stake);
      if (lost) award("penal", "Relâmpago perdido (aposta)", 0, -lost);
      hurt(5, "relâmpago");
      setTimeout(() => { U.toast(`Desafio relâmpago perdido: −${lost} ${cur()} e −5 de vida.`); sfx("perda"); }, 600);
    }
    if (q.flash && q.flash.day === k) return;
    if (h < 7 || h > 21) return;
    const R = rng("fl" + k); if (R() > 0.55) { q.flash = { day: k, status: "none" }; return; }
    const kind = R() < 0.6 ? "task" : "xp";
    q.flash = { day: k, status: "offer", k: kind, n: kind === "task" ? 2 + Math.floor(R() * 2) : 80, mins: 90 + Math.floor(R() * 4) * 30, stake: 15, p: 0 };
  }
  function startPact(days, stake) {
    const q = Q(); if (q.coins < stake) return U.toast(`Você precisa de ${stake} ${cur()}.`);
    award("pact", `Pacto de ${days} dias (aposta)`, 0, -stake);
    q.pact = { days, stake, start: dk(Date.now()), count: 0, status: "active" }; save(); sfx("ok"); rerender();
  }
  const PACT_MULT = { 7: 2, 14: 2.5, 30: 3 };

  /* ================= LIGA SEMANAL ================= */
  function leagueBots(week, tier) {
    const R = rng("lg" + week + "|" + tier), names = BOT_NAMES.slice(), base = 200 * Math.pow(1.32, tier);
    return Array.from({ length: 7 }, (_, i) => { const n = names.splice(Math.floor(R() * names.length), 1)[0]; return { name: n, total: Math.round(base * (0.35 + R() * 1.2)), shape: 0.8 + R() * 0.5, seed: n + week }; });
  }
  function leagueTable(now = Date.now()) {
    const q = Q(), ws = weekStart(now), wk = weekKey(now), frac = Math.min(1, (now - ws) / (7 * DAY));
    const bots = leagueBots(wk, q.league.tier).map(b => ({ ...b, xp: Math.round(b.total * Math.pow(frac, b.shape)) }));
    const me = { name: q.hero.name, me: true, xp: weekStats(ws).xp };
    return [...bots, me].sort((a, b) => b.xp - a.xp);
  }
  function settleLeague() {
    const q = Q(), wk = weekKey(Date.now());
    if (!q.league.week) { q.league.week = wk; return; }
    if (q.league.week === wk) return;
    const prevWs = weekStart(Date.now()) - 7 * DAY, prevWk = weekKey(prevWs + DAY);
    const bots = leagueBots(prevWk, q.league.tier).map(b => ({ name: b.name, xp: b.total }));
    const myXp = weekStats(prevWs).xp;
    const rank = 1 + bots.filter(b => b.xp > myXp).length;
    const from = q.league.tier;
    let to = from;
    if (rank <= 3 && from < LEAGUES.length - 1) to = from + 1; else if (rank >= 7 && from > 0) to = from - 1;
    q.league = { tier: to, week: wk, last: { week: prevWk, rank, from, to, xp: myXp, seen: false } };
    if (rank === 1) grantChest("omega", "Liga: 1º lugar"); else if (rank <= 3) grantChest("ouro", "Liga: pódio"); else if (rank <= 5) grantChest("prata", "Liga: meio da tabela");
    if (to > from) q.ach.league = q.ach.league || Date.now();
    save();
  }

  /* ================= PROCESSAMENTO DIÁRIO (punições e fúria dos chefes) ================= */
  function runDaily() {
    const q = Q(), today = dk(Date.now());
    if (q.lastProc >= addDays(today, -1)) return;
    let d = addDays(q.lastProc, 1), n = 0;
    if (d < addDays(today, -7)) d = addDays(today, -7);
    const items = [], hp0 = q.hp; let ko = null;
    const P = PUNISH[q.settings.punish] || PUNISH.padrao;
    const sessions = (Store.s.sessions || []);
    while (d < today && n < 8) {
      n++;
      const d0 = dayStart(d), d1 = d0 + DAY;
      if (q.settings.rest) { q.frozen[d] = 1; items.push({ ic: "moon", t: `${fmtDay(d)}: modo descanso — nada foi cobrado.` }); q.lastProc = d; d = addDays(d, 1); continue; }
      let dmg = 0;
      // ofensiva
      if (!dayMet(d)) {
        if (q.pact && q.pact.status === "active" && d >= q.pact.start) { q.pact.status = "lost"; items.push({ ic: "handshake", t: `Pacto quebrado em ${fmtDay(d)}: a aposta de ${q.pact.stake} ${cur()} foi perdida.`, bad: 1 }); }
        if (q.inv.escudo > 0) { q.inv.escudo--; q.frozen[d] = 1; items.push({ ic: "snowflake", t: `${fmtDay(d)}: meta não batida — um Escudo de ofensiva protegeu sua sequência.` }); }
        else {
          const len = (() => { let k = addDays(d, -1), c = 0; while (c < 2000 && dayMet(k)) { c++; k = addDays(k, -1); } return c; })();
          if (len >= 2) { q.lostStreak = { len, day: d, exp: Date.now() + 2 * DAY }; items.push({ ic: "flame", t: `Ofensiva de ${len} dias perdida em ${fmtDay(d)}. Dá para reparar por 48h.`, bad: 1 }); }
        }
      } else if (q.pact && q.pact.status === "active" && d >= q.pact.start) {
        q.pact.count++;
        if (q.pact.count >= q.pact.days) { q.pact.status = "won"; q.stats.pacts++; const win = Math.round(q.pact.stake * PACT_MULT[q.pact.days]); award("pact", `Pacto de ${q.pact.days} dias cumprido`, 60, win); items.push({ ic: "handshake", t: `Pacto cumprido! +${win} ${cur()}.` }); }
      }
      // diárias não feitas
      const missed = q.tasks.filter(t => t.type === "diaria" && !t.archived && t.created < d0 && !q.doneKeys[t.id + "|" + d]);
      missed.forEach(t => { dmg += 3 + t.diff * 2; });
      if (missed.length) items.push({ ic: "heart-crack", t: `${fmtDay(d)}: ${missed.length} diária${missed.length > 1 ? "s" : ""} sem fazer (${missed.slice(0, 3).map(t => t.title.split(":")[0]).join(", ")}${missed.length > 3 ? "…" : ""}).`, bad: 1 });
      // únicas atrasadas
      const late = q.tasks.filter(t => t.type === "unica" && !t.done && !t.archived && t.due && t.due < d);
      if (late.length) { dmg += Math.min(5, late.length) * 2; items.push({ ic: "alarm-clock", t: `${late.length} missão${late.length > 1 ? "ões" : ""} com prazo vencido.`, bad: 1 }); }
      // revisões atrasadas e fúria dos chefes
      const lateRev = q.errors.filter(e => !e.absorbed && e.due < d0 - DAY).length;
      const noDojo = !sessions.some(s => s.ts >= d0 && s.ts < d1);
      q.bosses.filter(b => !b.defeated).forEach(b => {
        vNorm(b);
        // v10 · missão-vilão: regenera quando a missão fica parada e ataca perto do prazo
        const mt = b.taskId && q.tasks.find(t => t.id === b.taskId && !t.done && !t.archived);
        if (mt) {
          const M = MODES[(b.cfg || {}).mode] || MODES.normal;
          const idle = daysBetween(dk(b.lastHit || mt.created), d);
          if (idle >= M.every && idle % M.every === 0) {
            const r = Math.min(b.maxHp - b.hp, Math.round(b.maxHp * M.pct / 100));
            if (r > 0) { b.hp += r; items.push({ ic: "skull", t: `${fmtDay(d)}: "${mt.title}" parada há ${idle} dia${idle > 1 ? "s" : ""} — ${b.name} regenerou +${r} de vida.`, bad: 1 }); b.log.unshift({ ts: Date.now(), t: `${fmtDay(d)} · regenerou +${r} (missão parada)` }); queueFx({ b: b.id, k: "regen", n: r }); }
            if (M.atkIdle) { dmg += strike(b, d, items); b.struck = d; }
          }
          if (mt.due && b.struck !== d) { const left = daysBetween(d, mt.due); if (left >= 0 && left <= M.pre) { dmg += strike(b, d, items); b.struck = d; } }
        }
        const lt = q.tasks.filter(t => linkedTo(b, t) && lateOn(t, d) > 0).length + missed.filter(t => linkedTo(b, t)).length;
        const add = lt + (b.area === "memoria" ? lateRev + (noDojo ? 1 : 0) : ["estudos", "concursos"].includes(b.area) && b.id === nearestConcurso() ? lateRev : 0);
        if (add > 0) {
          b.rage = Math.min(10, (b.rage || 0) + add);
          const cure = Math.round(b.maxHp * 0.01 * Math.min(6, add));
          const real = Math.min(cure, b.maxHp - b.hp); b.hp += real;
          if (real) items.push({ ic: "skull", t: `${b.name} se fortaleceu: +${real} HP${b.rage >= 3 ? " e está ENFURECIDO" : ""}.`, bad: 1 });
          if (b.rage >= 3) dmg += 3;
          if (b.struck !== d) dmg += strike(b, d, items);
        } else if (b.rage) b.rage = Math.max(0, b.rage - 1);
        const g = evoGain(b, d, missed);
        if (g) { b.evo += g; evolve(b, items); }
      });
      dmg = Math.min(P.cap, dmg);
      if (dmg) { const r = hurt(dmg, "dia " + d); if (r) ko = r; }
      q.lastProc = d; d = addDays(d, 1);
    }
    q.lastProc = addDays(today, -1);
    if (items.length || q.hp !== hp0) q.report = { items, hp0, hp1: q.hp, ko, seen: false };
    save();
  }
  const fmtDay = k => k.split("-").reverse().slice(0, 2).join("/");
  const nearestConcurso = () => { const bs = Q().bosses.filter(b => !b.defeated && ["estudos", "concursos"].includes(b.area)).sort((a, b) => (daysTo(a.date) ?? 999) - (daysTo(b.date) ?? 999)); return bs[0] ? bs[0].id : ""; };
  function targetBoss() {
    const q = Q(), live = q.bosses.filter(b => !b.defeated);
    return live.find(b => b.id === q.target) || live.slice().sort((a, b) => (b.rage || 0) - (a.rage || 0) || (daysTo(a.date) ?? 999) - (daysTo(b.date) ?? 999))[0] || null;
  }

  /* ================= DOJO → JORNADA ================= */
  function onDojo(type, data = {}) {
    const q = Q();
    if (!q.settings.dojoXp) return;
    let xp = DOJO_XP[type] || 15;
    const acc = typeof data.acc === "number" ? data.acc : typeof data.score === "number" ? (data.score > 1 ? data.score / 100 : data.score) : null;
    if (acc != null && isFinite(acc)) xp = Math.round(xp * (0.7 + Math.min(1, Math.max(0, acc)) * 0.6));
    const cls = CLASSES[q.hero.cls]; if (cls && cls.areas.includes("memoria")) xp = Math.round(xp * 1.15);
    xp = Math.round(xp * streakMult() * (boostOn() ? 2 : 1));
    const coins = Math.max(2, Math.round(xp / 5));
    const b = dojoBoss();
    const dmg = hitBoss(b, 10 + Math.round(xp / 3));
    if (acc != null && isFinite(acc) && acc < 0.5) setTimeout(() => counter(b, "treino com menos de 50%", 2), 1800);
    q.stats.dojo++;
    award("dojo", "Dojo: " + (DOJO_NAMES[type] || type), xp, coins, { bossId: b ? b.id : "", dmg, area: "memoria" });
    track("dojo", 1);
    q.tasks.filter(t => t.auto === "dojo" && !t.archived && !isDone(t)).forEach(t => complete(t.id, { silent: true, noDrop: true }));
    setTimeout(() => { U.toast(`Jornada: +${xp} XP · +${coins} ${cur()}${dmg ? ` · ${b.name} −${dmg}` : ""}`); sfx("moedas"); }, 1200);
  }


  function dojoBoss() {
    const q = Q(), live = q.bosses.filter(x => !x.defeated);
    return live.find(x => x.id === q.dojoTarget) || live.find(x => x.area === "memoria") || targetBoss();
  }
  function setDojoTarget(id) { Q().dojoTarget = id || ""; save(); }
  function feedHit(ok, label) {
    const q = Q(), b = dojoBoss();
    if (!ok) { track("feed", 0); const hit = counter(b, "erro: " + (label || "revisão"), 1); return { xp: 0, dmg: 0, b, hurt: hit }; }
    const dmg = hitBoss(b, 3 + Math.min(4, comboLive()));
    const xp = Math.round(3 * (boostOn() ? 2 : 1));
    award("feed", label || "Revisão no feed", xp, 1, { bossId: b ? b.id : "", dmg, area: "memoria" });
    save();
    return { xp, dmg, b };
  }

  /* ================= REFLEXO ================= */
  const dueErrors = () => Q().errors.filter(e => !e.absorbed && e.due <= Date.now());
  function addError(o) { Q().errors.push({ id: uid(), subject: o.subject || "Geral", q: o.q, a: o.a || "", pattern: o.pattern || "confusao", hp: 3, stage: 0, due: Date.now(), created: Date.now(), hits: 0, miss: 0, absorbed: null }); save(); }
  function duelResult(id, ok) {
    const q = Q(); const e = q.errors.find(x => x.id === id); if (!e) return;
    if (ok) {
      e.hp--; e.hits++; e.stage = Math.min(SRS.length - 1, e.stage + 1);
      e.due = Date.now() + SRS[e.stage] * DAY - 3600000;
      q.stats.fixed++; bumpCombo();
      const b = q.bosses.find(x => x.id === nearestConcurso() && !x.defeated) || q.bosses.find(x => !x.defeated && ["estudos", "concursos"].includes(x.area));
      award("reflexo", "Reflexo: acertou " + e.subject, Math.round(12 * comboMult() * (boostOn() ? 2 : 1)), 3, { bossId: b ? b.id : "", dmg: hitBoss(b, 8) });
      track("duel", 1);
      if (e.hp <= 0) { e.absorbed = Date.now(); q.stats.absorbed++; award("reflexo", "Habilidade absorvida: " + e.subject, 50, 15); setTimeout(() => U.toast(`Você tomou do Reflexo a habilidade “${PATTERNS[e.pattern]?.n || e.pattern}” em ${e.subject}!`), 600); fx(); }
    } else { counter(q.bosses.find(x => x.id === nearestConcurso() && !x.defeated) || dojoBoss(), "duelo perdido: " + e.subject, 3); e.miss++; e.stage = 0; e.hp = Math.min(3, e.hp + (e.hp < 3 ? 1 : 0)); e.due = Date.now() + DAY - 3600000; q.combo = { n: 0, ts: 0 }; save(); }
  }
  function reflexLine(kind) {
    const tone = Q().settings.tone;
    if (tone === "silencio") return "";
    const L = {
      acolhedor: { idle: "Estou aqui só para mostrar o que ainda falta. Um passo pequeno já me enfraquece.", due: "Você reconheceu essa resposta antes. Vamos ver se ela ficou?", win: "Boa. Essa parte de mim já é sua.", none: "Sem erros cadastrados. Quando errar uma questão, me alimente — é assim que você cresce.", miss: "Tudo bem errar aqui. É exatamente para isso que eu existo." },
      provocador: { idle: "Planejar de novo? Eu adoro quando você reorganiza em vez de fazer.", due: "Aposto que você esqueceu. Prove o contrário.", win: "Sorte... na próxima eu volto mais forte.", none: "Nenhum erro anotado? Ou você não erra, ou está fugindo de mim.", miss: "Ha! Esse pedaço ainda é meu. Até amanhã." },
      tatico: { idle: "Ponto fraco detectado: execução. Ataque com uma etapa de 10 minutos.", due: "Duelo disponível. Responda sem consultar, depois confira.", win: "Golpe confirmado. Próxima verificação agendada.", none: "Cadastre um erro real: assunto, o que errou e a regra certa.", miss: "Falha registrada. Nova tentativa em 24h; combo zerado." }
    };
    return (L[tone] || L.tatico)[kind] || "";
  }

  /* ================= RIVAIS & FANTASMA ================= */
  function weekStats(ws) {
    const we = ws + 7 * DAY, L = Q().ledger.filter(e => !e.rev && e.ts >= ws && e.ts < we);
    const days = new Set(L.filter(e => e.xp > 0).map(e => dk(e.ts))).size;
    return {
      days, xp: L.reduce((a, e) => a + Math.max(0, e.xp), 0),
      done: L.filter(e => e.kind === "task").length,
      fixed: L.filter(e => e.kind === "reflexo").length,
      xpAt: t => L.filter(e => e.ts - ws <= t).reduce((a, e) => a + Math.max(0, e.xp), 0)
    };
  }
  function rivals(now = Date.now()) {
    const ws = weekStart(now), frac = Math.min(1, (now - ws) / (7 * DAY));
    const me = weekStats(ws), last = weekStats(ws - 7 * DAY);
    const pace = t => Math.round(t * frac * 10) / 10;
    return [
      { id: "constante", name: "O Constante", what: "Dias ativos na semana", me: me.days, rival: pace(5), goal: 5, unit: "dias", line: "Eu não sou rápido. Só não paro." },
      { id: "executor", name: "O Executor", what: "Missões concluídas", me: me.done, rival: pace(Math.max(8, last.done + 2)), goal: Math.max(8, last.done + 2), unit: "missões", line: "Feito é melhor que perfeito." },
      { id: "estrategista", name: "O Estrategista", what: "Erros corrigidos no Reflexo", me: me.fixed, rival: pace(Math.max(5, last.fixed + 1)), goal: Math.max(5, last.fixed + 1), unit: "acertos", line: "Quem revisa o erro não repete o erro." },
      { id: "fantasma", name: "Fantasma da semana passada", ghost: true, what: "XP até este momento da semana", me: me.xp, rival: last.xpAt(now - ws), goal: last.xp, unit: "XP", line: "Eu sou você, sete dias atrás." }
    ];
  }
  function payLastWeek() {
    const q = Q(), prevWs = weekStart(Date.now()) - 7 * DAY, key = weekKey(prevWs + DAY);
    settleLeague();
    if (q.weeksPaid[key] || !q.ledger.some(e => e.ts >= prevWs && e.ts < prevWs + 7 * DAY)) return;
    q.weeksPaid[key] = Date.now();
    const res = rivals(prevWs + 7 * DAY - 1000).filter(r => r.me > 0 && r.goal > 0 && r.me >= r.goal);
    if (res.length) { award("rival", `Semana ${key}: venceu ${res.map(r => r.name).join(", ")}`, 30 * res.length, 20 * res.length); if (res.some(r => r.ghost)) q.ach.ghost = q.ach.ghost || Date.now(); }
    save();
  }

  /* ================= CONQUISTAS ================= */
  const ACH = [
    ["first", "Primeiro passo", "Conclua a primeira missão", q => q.stats.tasks >= 1, "footprints"],
    ["t10", "Ritmo", "10 missões concluídas", q => q.stats.tasks >= 10, "flame"],
    ["t50", "Máquina", "50 missões concluídas", q => q.stats.tasks >= 50, "zap"],
    ["t200", "Imparável", "200 missões concluídas", q => q.stats.tasks >= 200, "rocket"],
    ["l5", "Cadete", "Chegue ao nível 5", () => levelInfo().lvl >= 5, "medal"],
    ["l10", "Oficial em formação", "Chegue ao nível 10", () => levelInfo().lvl >= 10, "award"],
    ["l20", "Major", "Chegue ao nível 20", () => levelInfo().lvl >= 20, "crown"],
    ["s7", "Semana de ferro", "7 dias seguidos batendo a meta", () => streak() >= 7, "calendar-check"],
    ["s30", "Hábito formado", "30 dias seguidos", () => streak() >= 30, "calendar-heart"],
    ["dojo10", "Dojo constante", "10 treinos do Dojo pela Jornada", q => q.stats.dojo >= 10, "brain"],
    ["boss1", "Caçador de chefões", "Derrote um chefão", q => q.stats.bosses >= 1, "swords"],
    ["abs1", "Espelho rachado", "Tome uma habilidade do Reflexo", q => q.stats.absorbed >= 1, "shield"],
    ["fix20", "Revisor", "20 acertos no Reflexo", q => q.stats.fixed >= 20, "rotate-ccw"],
    ["buy1", "Mereceu", "Resgate uma recompensa da loja", q => q.stats.buys >= 1, "gift"],
    ["ward5", "Estilo próprio", "Tenha 8 itens no guarda-roupa", q => q.owned.length >= 8, "shirt"],
    ["ghost", "Superou a si mesmo", "Vença o Fantasma da semana passada", q => !!q.ach.ghost, "ghost"],
    ["chest10", "Caçador de baús", "Abra 10 baús", q => q.stats.chests >= 10, "package-open"],
    ["combo5", "Embalado", "Faça um combo ×5", q => q.stats.comboMax >= 5, "zap"],
    ["perfect", "Dia perfeito", "Todas as diárias num dia", q => q.stats.perfect >= 1, "star"],
    ["league", "Subiu de liga", "Seja promovido na Liga", q => !!q.ach.league, "trophy"],
    ["pact", "Palavra cumprida", "Vença um Pacto", q => q.stats.pacts >= 1, "handshake"]
  ].map(([id, n, d, test, icon]) => ({ id, n, d, test, icon }));
  function checkAch() {
    const q = Q();
    ACH.forEach(a => { if (!q.ach[a.id] && a.test(q)) { q.ach[a.id] = Date.now(); save(); setTimeout(() => { U.toast("Conquista desbloqueada: " + a.n); sfx("brilho"); }, 1600); } });
  }

  /* ================= EFEITOS (som, confete, batalha) ================= */
  const SND = {};
  function sfx(kind) {
    if (!Q().settings.sound) return;
    const map = { win: "ok", lvl: "nivel" }; const k = map[kind] || kind;
    try {
      let a = SND[k];
      if (!a) { a = SND[k] = new Audio(Avatar.url("assets/game/sfx/" + k + ".ogg")); a.preload = "auto"; }
      const p = a.paused ? a : a.cloneNode(); p.volume = 0.55; p.currentTime = 0;
      const pr = p.play(); if (pr && pr.catch) pr.catch(() => beep(k));
    } catch (e) { beep(k); }
  }
  function beep(k) { try { if (k === "erro" || k === "perda") U.beep(220, 0.15, 0.05); else U.beep(880, 0.06, 0.04); } catch (e) {} }
  function fx(big) {
    if (!Q().settings.confetti || typeof window.confetti !== "function") return;
    try { window.confetti({ particleCount: big ? 160 : 70, spread: big ? 100 : 70, origin: { y: 0.6 }, colors: ["#FFC83D", "#2EC4F1", "#FF5C8A", "#7C5CFF", "#2BD98F"], disableForReducedMotion: true }); } catch (e) {}
  }
  function floatText(x, y, html, cls) {
    const el = document.createElement("div"); el.className = "g-float " + (cls || ""); el.innerHTML = html;
    el.style.left = x + "px"; el.style.top = y + "px"; document.body.appendChild(el); setTimeout(() => el.remove(), 1300);
  }
  function coinBurst(fromEl, n = 6) {
    const to = document.querySelector(".g-hud .g-chip-coin"); if (!fromEl || !to) return;
    const a = fromEl.getBoundingClientRect(), b = to.getBoundingClientRect();
    for (let i = 0; i < n; i++) {
      const c = document.createElement("img"); c.src = Avatar.propUrl("coin"); c.className = "g-coinfly";
      c.style.left = a.left + a.width / 2 + "px"; c.style.top = a.top + a.height / 2 + "px";
      document.body.appendChild(c);
      const dx = b.left + b.width / 2 - (a.left + a.width / 2), dy = b.top + b.height / 2 - (a.top + a.height / 2);
      c.animate([{ transform: "translate(-50%,-50%) scale(.6)", opacity: 1 }, { transform: `translate(calc(-50% + ${(Math.random() - .5) * 80}px), calc(-50% - ${30 + Math.random() * 40}px)) scale(1)`, opacity: 1, offset: 0.35 }, { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(.5)`, opacity: .6 }], { duration: 750 + i * 60, easing: "cubic-bezier(.5,0,.6,1)" }).onfinish = () => { c.remove(); to.classList.remove("bump"); void to.offsetWidth; to.classList.add("bump"); };
    }
  }
  function shake(el) { if (!el) return; el.classList.remove("g-shake"); void el.offsetWidth; el.classList.add("g-shake"); }
  // Sequência de batalha: herói ataca → chefe sofre → números → moedas
  function battle(res) {
    const st = root && root.isConnected ? U.$(".g-stage", root) : null;
    const vis = st && st.getBoundingClientRect().bottom > 60 && st.getBoundingClientRect().top < innerHeight - 60;
    if (vis) {
      const hb = U.$(".g-stage-hero", st), bb = U.$(".g-stage-boss .g-mon", st);
      hb.innerHTML = heroArt({ pose: "attack", noBg: true }); sfx("corte");
      setTimeout(() => {
        if (bb && res.dmg) { bb.classList.remove("g-mon-hit"); void bb.offsetWidth; bb.classList.add("g-mon-hit"); sfx("golpe"); const r = bb.getBoundingClientRect(); floatText(r.left + r.width / 2, r.top + 10, `−${res.dmg}`, "g-float-dmg"); }
        const r2 = hb.getBoundingClientRect(); if (res.r && res.r.xp) floatText(r2.left + r2.width / 2, r2.top, `+${res.r.xp} XP`, "g-float-xp");
        if (res.combo > 1) floatText(r2.left + r2.width / 2, r2.top + 34, `Combo ×${res.combo}`, "g-float-combo");
        if (res.r && res.r.coins) { coinBurst(bb || hb, Math.min(8, 3 + Math.round(res.r.coins / 6))); setTimeout(() => sfx("moedas"), 500); }
      }, 260);
      setTimeout(() => { hb.innerHTML = heroArt({ pose: "idle", noBg: true }); refreshHud(); }, 900);
    } else {
      const el = document.createElement("div"); el.className = "g-pop";
      el.innerHTML = `${res.boss ? `<div class="g-pop-boss">${Avatar.boss(res.boss, { state: "hit" })}</div>` : ""}<div><b>+${res.r ? res.r.xp : 0} XP</b><span>+${res.r ? res.r.coins : 0} ${U.esc(cur())}</span>${res.dmg ? `<em>−${res.dmg} HP · ${U.esc(res.boss.name)}</em>` : ""}${res.combo > 1 ? `<i>Combo ×${res.combo}</i>` : ""}</div>`;
      document.body.appendChild(el); setTimeout(() => el.remove(), 1700);
      sfx("golpe"); setTimeout(() => sfx("moedas"), 350);
    }
    if (!res.drop) fx();
  }
  function celebrateLevel(from, lvl) {
    sfx("nivel"); fx(true);
    const unlock = Avatar.ITEMS.filter(i => i.req.level && i.req.level > from && i.req.level <= lvl);
    unlock.filter(i => !i.price).forEach(i => { if (!Q().owned.includes(i.id)) Q().owned.push(i.id); });
    const evo = Avatar.STAGES.find(s => s.lvl > from && s.lvl <= lvl);
    grantChest(lvl % 5 === 0 ? "ouro" : "prata", "Subiu para o nível " + lvl);
    Q().maxHp = 100 + Math.min(50, Math.floor(lvl / 5) * 10); heal(Q().maxHp);
    save();
    App.modal(`<div class="g-cele${evo ? " g-evo" : ""}"><div class="g-cele-hero g-cele-up">${heroArt({ pose: "win" })}</div>${evo ? `<div class="g-evo-tag">Evolução!</div>` : ""}<div class="g-lvl-big">Nível ${lvl}</div><h2>${evo ? U.esc(evo.name) + " · " : ""}${U.esc(titleFor(lvl))}</h2>
      <p class="g-cele-gain">Vida restaurada (${Q().maxHp}) · ${lvl % 5 === 0 ? "Baú de ouro" : "Baú de prata"}</p>
      ${unlock.length ? `<p>Desbloqueado: <b>${unlock.map(i => U.esc(i.name)).join(", ")}</b></p>` : ""}<button class="g-btn g-btn-go" data-x>Continuar</button></div>`, (m, close) => { m.querySelector("[data-x]").onclick = () => { close(); rerender(); }; });
  }

  /* ================= INTERFACE ================= */
  let root = null, tab = "arena", areaFilter = "", deck = [], deckPos = 0, ticker = null;
  const rerender = () => { if (root && root.isConnected) View.render(root, {}); App.refreshBadges(); };

  function hudHtml(compact) {
    const q = Q(), L = levelInfo(), s = streak(), sm = streakMult(s), c = comboLive(), st = Avatar.STAGES[stage()];
    const hpPct = (q.hp / q.maxHp) * 100;
    return `<div class="g-hud${compact ? " g-hud-compact" : ""}">
      <div class="g-hud-av">${Avatar.face(q.hero)}<span class="g-lvl-badge">${L.lvl}</span></div>
      <div class="g-hud-main">
        <div class="g-hud-name"><b>${U.esc(q.hero.name)}</b><span>${U.esc(st.name)} · ${U.esc(titleFor(L.lvl))}</span></div>
        <div class="g-bar g-bar-hp${hpPct < 30 ? " low" : ""}" title="Vida"><i style="width:${hpPct.toFixed(1)}%"></i><span><svg viewBox="0 0 24 24"><path d="M12 21s-7.5-4.6-9.6-9.2C.9 8.4 3 4.5 6.7 4.5c2.1 0 3.6 1.2 4.3 2.4.7-1.2 2.2-2.4 4.3-2.4 3.7 0 5.8 3.9 4.3 7.3C19.5 16.4 12 21 12 21z"/></svg>${q.hp}/${q.maxHp}</span></div>
        <div class="g-bar g-bar-xp" title="Experiência"><i style="width:${L.pct.toFixed(1)}%"></i><span><svg viewBox="0 0 24 24"><path d="M12 2l2.9 6.6 7.1.6-5.4 4.7 1.6 7L12 17.3 5.8 20.9l1.6-7L2 9.2l7.1-.6z"/></svg>${L.into}/${L.need} XP</span></div>
      </div>
      <div class="g-hud-chips">
        <span class="g-chip g-chip-coin" title="${U.esc(cur())}"><img src="${Avatar.propUrl("coin")}" alt="">${q.coins}</span>
        <span class="g-chip g-chip-fire${s ? " on" : ""}" title="Ofensiva: dias seguidos batendo a meta de ${q.settings.goal} XP"><i data-lucide="flame"></i>${s}${sm > 1 ? `<em>×${sm}</em>` : ""}</span>
        ${c > 1 ? `<span class="g-chip g-chip-combo" title="Combo (missões em sequência)"><i data-lucide="zap"></i>×${c}</span>` : ""}
        ${boostOn() ? `<span class="g-chip g-chip-boost" title="Hora dobrada"><i data-lucide="hourglass"></i>${fmtLeft(q.boost.until - Date.now())}</span>` : ""}
      </div>
    </div>`;
  }
  function refreshHud() { if (!root || !root.isConnected) return; const h = U.$(".g-hud", root); if (h) { h.outerHTML = hudHtml(); U.icons(); } }

  const TABS = [["arena", "Batalha", "swords", "#EF4462"], ["missoes", "Missões", "skull", "#DC2626"], ["trilha", "Trilha", "map", "#16A34A"], ["heroi", "Herói", "shirt", "#7C3AED"], ["reflexo", "Reflexo", "scan-face", "#DB2777"], ["liga", "Liga", "trophy", "#EAB308"], ["loja", "Loja", "store", "#EA580C"], ["diario", "Diário", "scroll-text", "#0D9488"], ["ajustes", "Ajustes", "settings", "#475569"]];

  const View = {
    render(el, params = {}) {
      root = el;
      if (params.tab) tab = params.tab;
      if (tab === "mural" || tab === "chefoes") tab = "missoes";
      runDaily(); hourTick(); payLastWeek(); ensureChallenges(); maybeFlash(); loginChest();
      const q = Q(); save();
      const dueN = dueErrors().length;
      el.innerHTML = `<div class="g-root${q.hp < 30 ? " g-danger" : ""}">
        ${hudHtml()}
        <nav class="g-nav" role="tablist">${TABS.map(([id, n, ic, c]) => `<button class="g-nav-b${tab === id ? " active" : ""}" data-tab="${id}" style="--tc:${c}"><span><i data-lucide="${ic}"></i>${id === "reflexo" && dueN ? `<b class="g-dot">${dueN}</b>` : ""}${id === "arena" && q.chests.length ? `<b class="g-dot">${q.chests.length}</b>` : ""}</span><small>${n}</small></button>`).join("")}</nav>
        <div id="gBody" class="g-body"></div></div>`;
      U.$$("[data-tab]", el).forEach(b => b.onclick = () => { tab = b.dataset.tab; sfx("click"); View.render(el); });
      const body = U.$("#gBody", el);
      ({ arena: tabArena, missoes: tabMissions, mural: tabBoard, trilha: tabTrail, heroi: tabHero, chefoes: tabBosses, reflexo: tabReflex, liga: tabLeague, loja: tabShop, diario: tabLog, ajustes: tabSettings }[tab] || tabArena)(body);
      U.icons();
      const t = U.$(".g-nav-b.active", el); if (t && t.scrollIntoView) t.scrollIntoView({ block: "nearest", inline: "center" });
      if (!q.hero.name) { if (!window.__onb) createHero(); } else if (!q.settings.onboarded) { if (!window.__onb) onboarding(); }
      else if (q.report && !q.report.seen) showReport();
      else if (q.league.last && !q.league.last.seen) showLeagueResult();
      else if (q.lostStreak && q.lostStreak.exp > Date.now() && !q.lostStreak.seen) showStreakRepair();
      clearInterval(ticker); ticker = setInterval(() => { if (!root || !root.isConnected) return clearInterval(ticker); U.$$("[data-left]", root).forEach(x => x.textContent = fmtLeft(+x.dataset.left - Date.now())); }, 30000);
    },
    leave() { root = null; clearInterval(ticker); }
  };
  function loginChest() { const q = Q(), k = dk(Date.now()); if (q.loginChest === k) return; q.loginChest = k; q.chests.push({ id: uid(), tier: "madeira", why: "Bônus de presença do dia", ts: Date.now() }); }

  /* ---------- Batalha (tela principal) ---------- */
  function tabArena(body) {
    const q = Q(), b = targetBoss(), ch = q.challenges, f = q.flash;
    const mid = Date.now() + (DAY - (Date.now() - dayStart(dk(Date.now()))));
    const pctB = b ? b.hp / b.maxHp : 0;
    const ph = b && b.phases && b.phases.length ? b.phases[Math.min(b.phases.length - 1, Math.floor((1 - pctB) * b.phases.length))] : "";
    const s = streak(), nt = nextTier(s), goalPct = Math.min(100, todayXp() / q.settings.goal * 100);
    body.innerHTML = `
      <div class="g-stage-wrap"><section class="g-stage${b && pctB <= 0.25 && !b.defeated ? " v-final" : ""}" style="--bc:${b ? b.color : "#7C3AED"}">
        <div class="g-stage-bg" style="background-image:url('${Avatar.sceneUrl(q.hero.eq.bg || "dojo")}')"></div>
        <div class="g-stage-hero">${heroArt({ noBg: true, pose: q.hp < 30 ? "sad" : "idle" })}</div>
        ${b ? `<div class="g-stage-boss" style="--vsc:${vScale(b)}">${Avatar.boss(b)}</div>${pctB <= 0.25 && !b.defeated ? `<div class="v-final-tag">FASE FINAL</div>` : ""}
        <div class="g-stage-info"><b>${U.esc(b.name)} <em class="v-lv">Nv ${b.lvl || 1}${vStars(b) ? " " + vStars(b) : ""}</em></b><div class="g-bar g-bar-boss"><i style="width:${pctB * 100}%"></i><span>${b.hp}/${b.maxHp}</span></div><small>${ph ? "Fase: " + U.esc(ph) : ""}${b.date ? ` · ${daysTo(b.date)} dias` : ""}${(b.rage || 0) ? ` · <span class="g-rage-pips" title="Fúria: cura e armadura extra">${"▲".repeat(Math.min(5, Math.ceil(b.rage / 2)))} fúria</span>` : ""}</small></div>` : `<div class="g-stage-info"><b>Nenhum chefe vivo</b><small>Crie um novo em Chefes.</small></div>`}
      </section>
        <div class="g-stage-act"><button class="g-btn g-btn-go" id="gAttack"><i data-lucide="swords"></i> Atacar</button>${q.bosses.filter(x => !x.defeated).length > 1 ? `<button class="g-btn g-btn-soft" id="gSwap" title="Trocar alvo"><i data-lucide="refresh-cw"></i></button>` : ""}</div></div>
      ${q.report && q.report.seen === "later" ? `<button class="g-banner g-banner-bad" id="gRep"><i data-lucide="heart-crack"></i><span>Relatório do dia: veja o que aconteceu enquanto você esteve fora</span></button>` : ""}
      <div id="gChests"></div>
      <div class="g-grid2">
        <section class="g-panel g-goal"><div class="g-panel-h"><i data-lucide="flame"></i><b>Ofensiva</b><span class="g-chip-mini">${s} dia${s === 1 ? "" : "s"}${streakMult(s) > 1 ? " · XP ×" + streakMult(s) : ""}</span></div>
          <div class="g-ring" style="--p:${goalPct}"><div><b>${todayXp()}</b><small>/ ${q.settings.goal} XP</small></div></div>
          <p class="g-mini">${goalPct >= 100 ? "Meta de hoje batida. A ofensiva está garantida." : `Faltam ${q.settings.goal - todayXp()} XP para manter a ofensiva.`}${nt ? ` Em ${nt[0] - s} dia${nt[0] - s === 1 ? "" : "s"}: XP ×${nt[1]}.` : ""}</p>
          <div class="g-inv-row">${["escudo", "pocao", "boost", "bomba"].map(k => `<button class="g-inv" data-use="${k}" title="${CONSUMABLES[k].n}: ${CONSUMABLES[k].d}">${Avatar.prop(CONSUMABLES[k].img)}<b>${q.inv[k] || 0}</b></button>`).join("")}</div></section>
        <section class="g-panel"><div class="g-panel-h"><i data-lucide="target"></i><b>Desafios do dia</b><span class="g-chip-mini"><i data-lucide="alarm-clock"></i><span data-left="${mid}">${fmtLeft(mid - Date.now())}</span></span></div>
          ${ch.list.map((c, i) => `<div class="g-ch${c.done ? " done" : ""}"><span class="g-ch-ic">${Avatar.prop(i === 2 ? "box" : "box_metal_1").replace("g-prop", "g-prop g-pt-" + (i === 2 ? "ouro" : "prata"))}</span><div><b>${U.esc(c.label)}</b><div class="g-bar g-bar-ch"><i style="width:${(c.p / c.n) * 100}%"></i><span>${c.k === "xp" || c.k === "dmg" ? Math.round(c.p) : c.p}/${c.n}</span></div></div></div>`).join("")}
          <p class="g-mini">${ch.bonus ? "Todos feitos! Hora dobrada liberada." : "Complete os 3 para ganhar 20 min de XP ×2."}</p></section>
      </div>
      ${f && f.status === "offer" ? `<section class="g-flash"><i data-lucide="zap"></i><div><b>Desafio relâmpago</b><span>${f.k === "task" ? `Conclua ${f.n} missões` : `Ganhe ${f.n} XP`} em ${f.mins} min. Prêmio: Baú de ouro + ${f.stake * 2} ${U.esc(cur())}. Se falhar: −${f.stake} ${U.esc(cur())} e −5 de vida.</span></div><button class="g-btn g-btn-warn" id="gFlashGo">Aceitar</button><button class="g-btn g-btn-soft" id="gFlashNo"><i data-lucide="x"></i></button></section>` : ""}
      ${f && f.status === "active" ? `<section class="g-flash on"><i data-lucide="zap"></i><div><b>Relâmpago: ${f.p}/${f.n}</b><span>Termina em <span data-left="${f.until}">${fmtLeft(f.until - Date.now())}</span></span><div class="g-bar g-bar-ch"><i style="width:${(f.p / f.n) * 100}%"></i></div></div></section>` : ""}
      <section class="g-deck-wrap" id="gDeckWrap">
        <div class="g-stories">
          <button class="g-story${!areaFilter ? " active" : ""}" data-area=""><span style="--c1:#7C5CFF;--c2:#FFC83D"><i data-lucide="layers"></i></span><small>Todas</small></button>
          ${AREAS.map(a => { const n = pending(a.id).length; return `<button class="g-story${areaFilter === a.id ? " active" : ""}${n ? "" : " empty"}" data-area="${a.id}"><span style="--c1:${a.c1};--c2:${a.c2}"><i data-lucide="${a.icon}"></i>${n ? `<em>${n}</em>` : ""}</span><small>${a.name}</small></button>`; }).join("")}
        </div>
        <div class="g-round"><span>Rodada</span><div class="g-round-dots">${Array.from({ length: q.settings.roundSize }, (_, i) => `<i class="${i < q.round.n ? "on" : ""}"></i>`).join("")}</div><b>${Math.min(q.round.n, q.settings.roundSize)}/${q.settings.roundSize}</b></div>
        <div class="g-deck" id="gDeck"></div>
        <div class="g-deck-actions">
          <button class="g-btn g-btn-soft g-btn-lg" id="gSkip" title="Pular (deslize para a esquerda)"><i data-lucide="skip-forward"></i><span>Pular</span></button>
          <button class="g-btn g-btn-soft g-btn-lg" id="gFocus"><i data-lucide="timer"></i><span>Foco ${q.settings.focusMin}′</span></button>
          <button class="g-btn g-btn-go g-btn-lg" id="gDone" title="Concluir (deslize para a direita)"><i data-lucide="check"></i><span>Concluir</span></button>
        </div>
        <p class="g-hint">Deslize o cartão: → concluir · ← pular. Tudo pode ser estornado no Diário.</p>
      </section>`;
    paintChests();
    const list = pending(areaFilter);
    deck = list.map(t => t.id); if (deckPos >= deck.length) deckPos = 0;
    U.$("#gAttack", body).onclick = () => { const w = U.$("#gDeckWrap", body); w.scrollIntoView({ behavior: "smooth", block: "start" }); if (b) { areaFilter = ""; } };
    const sw = U.$("#gSwap", body); if (sw) sw.onclick = () => { const live = q.bosses.filter(x => !x.defeated); const i = live.findIndex(x => x.id === (b && b.id)); q.target = live[(i + 1) % live.length].id; save(); sfx("click"); tabArena(body); U.icons(); };
    U.$$("[data-use]", body).forEach(x => x.onclick = () => useItem(x.dataset.use, b && b.id));
    U.$$("[data-area]", body).forEach(x => x.onclick = () => { areaFilter = x.dataset.area; deckPos = 0; tabArena(body); U.icons(); U.$("#gDeckWrap", body).scrollIntoView({ block: "start" }); });
    const fg = U.$("#gFlashGo", body); if (fg) fg.onclick = () => { f.status = "active"; f.until = Date.now() + f.mins * 60000; f.p = 0; save(); sfx("ok"); rerender(); };
    const fn = U.$("#gFlashNo", body); if (fn) fn.onclick = () => { f.status = "declined"; save(); rerender(); };
    const rp = U.$("#gRep", body); if (rp) rp.onclick = () => { q.report.seen = false; showReport(); };
    drawCard(body);
    setTimeout(() => playFx(body.querySelector(".g-stage")), 60);
  }
  function paintChests() {
    const box = root && U.$("#gChests", root); if (!box) return;
    const q = Q();
    box.innerHTML = q.chests.length ? `<section class="g-chests"><b>Baús para abrir</b><div>${q.chests.slice(0, 8).map(c => `<button class="g-chest g-tier-${c.tier}" data-chest="${c.id}" title="${U.esc(CHEST[c.tier].n + (c.why ? " — " + c.why : ""))}">${Avatar.prop(CHEST[c.tier].img)}</button>`).join("")}${q.chests.length > 8 ? `<span class="g-more">+${q.chests.length - 8}</span>` : ""}</div></section>` : "";
    U.$$("[data-chest]", box).forEach(x => x.onclick = () => openChest(x.dataset.chest));
  }
  function drawCard(body) {
    const box = U.$("#gDeck", body);
    const t = Q().tasks.find(x => x.id === deck[deckPos]);
    const actions = U.$(".g-deck-actions", body);
    if (!t) {
      box.innerHTML = `<div class="g-card g-card-empty"><div class="g-card-top" style="--c1:#16A34A;--c2:#86EFAC">${Avatar.prop("flag")}</div><div class="g-card-body"><h3>Mural limpo${areaFilter ? " nesta área" : ""}!</h3><p class="muted">Nada pendente agora. Crie uma missão, treine no Dojo ou resgate algo na Loja.</p><div class="row" style="gap:8px;flex-wrap:wrap"><button class="g-btn g-btn-go" data-go="mural"><i data-lucide="plus"></i> Nova missão</button><button class="g-btn g-btn-soft" data-dojo><i data-lucide="brain"></i> Treinar no Dojo</button></div></div></div>`;
      actions.hidden = true;
      U.$("[data-go]", box).onclick = () => newMission();
      U.$("[data-dojo]", box).onclick = () => App.go("home");
      U.icons(); return;
    }
    actions.hidden = false;
    const a = areaOf(t.area), r = rewardFor(t), ns = nextStep(t), b = bossFor(t), dd = daysTo(t.due);
    const stepsDone = t.steps.filter(s => s.done).length;
    const mult = [r.sm > 1 ? `ofensiva ×${r.sm}` : "", r.cm > 1 ? `combo ×${r.cm.toFixed(1)}` : "", r.bm > 1 ? "hora dobrada ×2" : "", r.clsB ? "classe +15%" : ""].filter(Boolean);
    box.innerHTML = `
      <div class="g-card" id="gCard" style="--c1:${a.c1};--c2:${a.c2}">
        <div class="g-card-top">
          <span class="g-card-area"><i data-lucide="${a.icon}"></i>${a.name}</span>
          <span class="g-card-count">${deckPos + 1}/${deck.length}</span>
          ${b ? `<div class="g-card-boss">${Avatar.boss(b)}<small>−${t.diff * 14} HP</small></div>` : ""}
          <div class="g-card-stamp ok">FEITO!</div><div class="g-card-stamp skip">DEPOIS</div>
        </div>
        <div class="g-card-body">
          <div class="g-tags"><span class="g-tag">${TYPES[t.type]}</span><span class="g-tag g-d${t.diff}">${DIFFS[t.diff].n}</span>${dd != null ? `<span class="g-tag ${dd <= 1 ? "g-tag-bad" : dd <= 3 ? "g-tag-warn" : ""}"><i data-lucide="calendar"></i>${dd < 0 ? "atrasada" : dd === 0 ? "hoje" : dd === 1 ? "amanhã" : "em " + dd + " dias"}</span>` : ""}${t.at ? `<span class="g-tag ${lateHours(t) ? "g-tag-bad" : ""}"><i data-lucide="alarm-clock"></i>${lateHours(t) ? "atrasada " + lateHours(t) + "h" : t.at}</span>` : ""}</div>
          <h3>${U.esc(t.title)}</h3>
          ${ns ? `<div class="g-next"><i data-lucide="footprints"></i><div><small>Próximo passo (${stepsDone}/${t.steps.length})</small><b>${U.esc(ns.t)}</b></div><button class="g-btn g-btn-soft g-btn-sm" data-step="${t.steps.indexOf(ns)}" aria-label="Passo feito"><i data-lucide="check"></i></button></div>` : `<div class="g-next"><i data-lucide="footprints"></i><div><small>Próximo passo</small><b>Comece pelos primeiros 5 minutos.</b></div></div>`}
          ${t.bundle ? `<div class="g-bundle"><i data-lucide="headphones"></i> ${U.esc(t.bundle)}</div>` : ""}
          ${t.notes ? `<p class="muted g-notes">${U.esc(t.notes)}</p>` : ""}
          <div class="g-reward"><span><img src="${Avatar.propUrl("coin")}" alt=""> +${r.coins}</span><span class="g-reward-xp"><i data-lucide="star"></i> +${r.xp} XP</span><span><i data-lucide="heart"></i> +${2 + t.diff}</span></div>
          ${mult.length ? `<small class="g-mults">${mult.join(" · ")}</small>` : ""}
        </div>
      </div>`;
    const card = U.$("#gCard", box);
    const st = U.$("[data-step]", box);
    if (st) st.onclick = e => { e.stopPropagation(); completeStep(t.id, +st.dataset.step); rerender(); };
    U.$("#gSkip", body).onclick = () => fly(card, -1, () => { deckPos = (deckPos + 1) % Math.max(1, deck.length); drawCard(body); sfx("click"); });
    U.$("#gDone", body).onclick = () => fly(card, 1, () => doneFromFeed(t.id));
    U.$("#gFocus", body).onclick = () => focusMode(t.id);
    swipe(card, dir => dir > 0 ? doneFromFeed(t.id) : (deckPos = (deckPos + 1) % Math.max(1, deck.length), drawCard(body)));
    U.icons();
  }
  function fly(card, dir, cb) { card.classList.add(dir > 0 ? "g-swipe-ok" : "g-swipe-skip"); card.style.transition = "transform .3s cubic-bezier(.5,-0.3,.7,1), opacity .3s"; card.style.transform = `translateX(${dir * 130}%) rotate(${dir * 16}deg)`; card.style.opacity = "0"; setTimeout(cb, 280); }
  function swipe(card, cb) {
    let x0 = null, dx = 0;
    card.addEventListener("pointerdown", e => { if (e.target.closest("button")) return; x0 = e.clientX; dx = 0; card.setPointerCapture(e.pointerId); card.style.transition = "none"; });
    card.addEventListener("pointermove", e => { if (x0 == null) return; dx = e.clientX - x0; card.style.transform = `translateX(${dx}px) rotate(${dx / 18}deg)`; card.classList.toggle("g-swipe-ok", dx > 60); card.classList.toggle("g-swipe-skip", dx < -60); });
    const end = () => { if (x0 == null) return; x0 = null; if (Math.abs(dx) > 110) fly(card, Math.sign(dx), () => cb(Math.sign(dx))); else { card.style.transition = "transform .35s cubic-bezier(.3,1.6,.5,1)"; card.style.transform = ""; card.classList.remove("g-swipe-ok", "g-swipe-skip"); } };
    card.addEventListener("pointerup", end); card.addEventListener("pointercancel", end);
  }
  function doneFromFeed(id) {
    const q = Q();
    const res = complete(id);
    if (!res) { rerender(); return; }
    q.round.n++;
    const size = q.settings.roundSize;
    if (q.round.n >= size) {
      q.round.n = 0; const bonus = size * 4;
      award("round", `Rodada de ${size} missões completa`, size * 5, bonus);
      if (size >= 3) grantChest(size >= 7 ? "ouro" : "prata", `Rodada de ${size}`);
      save(); fx(true); sfx("nivel");
      setTimeout(() => App.modal(`<div class="g-cele"><div class="g-cele-hero">${heroArt({ pose: "win" })}</div><h2>Rodada completa!</h2><p class="g-cele-gain">${size} missões · +${size * 5} XP · +${bonus} ${U.esc(cur())}${size >= 3 ? " · baú" : ""}</p><button class="g-btn g-btn-go" data-x>Próxima rodada</button></div>`, (m, close) => { m.querySelector("[data-x]").onclick = () => { close(); rerender(); }; }), 700);
    } else save();
    const keepTab = tab;
    rerender();
    if (keepTab === "arena") battle(res); else battle(res);
  }

  /* ---------- Modo foco ---------- */
  function focusMode(id) {
    const t = Q().tasks.find(x => x.id === id); if (!t) return;
    let secs = Q().settings.focusMin * 60, left = secs, timer = null, running = false;
    App.modal(`<div class="g-focus"><div class="between"><h3>Modo foco</h3><button class="icon-btn" data-x><i data-lucide="x"></i></button></div>
      <p class="muted">${U.esc(t.title)}</p>
      <div class="g-focus-ring"><svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="52" class="bg"/><circle cx="60" cy="60" r="52" class="fg" id="fRing"/></svg><b id="fTime"></b><div class="g-focus-hero">${heroArt({ noBg: true })}</div></div>
      <div class="g-next"><i data-lucide="footprints"></i><div><small>Só isto agora</small><b>${U.esc((nextStep(t) || { t: "Os primeiros minutos da missão" }).t)}</b></div></div>
      ${App.pills("fmin", [[5, "5"], [10, "10"], [15, "15"], [25, "25"]], Q().settings.focusMin)}
      <div class="row" style="gap:8px;justify-content:center;margin-top:12px;flex-wrap:wrap"><button class="g-btn g-btn-go" data-play><i data-lucide="play"></i> Começar</button>${nextStep(t) ? `<button class="g-btn g-btn-soft" data-stepdone><i data-lucide="check"></i> Passo feito</button>` : ""}<button class="g-btn g-btn-soft" data-done><i data-lucide="check-check"></i> Missão concluída</button></div></div>`, (m, close) => {
      const ring = U.$("#fRing", m), tm = U.$("#fTime", m), C = 2 * Math.PI * 52;
      ring.style.strokeDasharray = C;
      const paint = () => { tm.textContent = Math.floor(left / 60) + ":" + U.pad(left % 60); ring.style.strokeDashoffset = C * (1 - left / secs); };
      const stop = () => { clearInterval(timer); timer = null; running = false; };
      const shut = () => { stop(); close(); rerender(); };
      paint();
      App.bindPills(m, (k, v) => { if (running) return; Q().settings.focusMin = +v; save(); secs = left = +v * 60; paint(); });
      m.querySelector("[data-x]").onclick = shut;
      m.querySelector("[data-play]").onclick = e => {
        if (running) { stop(); e.currentTarget.textContent = "Continuar"; return; }
        running = true; e.currentTarget.textContent = "Pausar"; sfx("click");
        timer = setInterval(() => {
          if (!m.isConnected) return stop();
          left--; paint();
          if (left <= 0) { stop(); sfx("nivel"); award("focus", "Foco de " + Math.round(secs / 60) + " min: " + t.title, Math.round(secs / 60) * (boostOn() ? 2 : 1), 1); track("focus", 1); U.toast("Tempo! Bloco de foco registrado (+XP)."); fx(); }
        }, 1000);
      };
      const sd = m.querySelector("[data-stepdone]");
      if (sd) sd.onclick = () => { const ns = nextStep(t); if (ns) completeStep(t.id, t.steps.indexOf(ns)); shut(); };
      m.querySelector("[data-done]").onclick = () => { stop(); close(); doneFromFeed(t.id); };
    });
  }

  /* ---------- Missões: criar/editar ---------- */
  function tabBoard(body) {
    const q = Q();
    const groups = AREAS.map(a => ({ a, ts: q.tasks.filter(t => t.area === a.id && !t.archived && !t.fused) })).filter(g => g.ts.length);
    const archived = q.tasks.filter(t => t.archived && !t.fused);
    body.innerHTML = `
      <div class="g-head"><p>Tudo que você tem para fazer vira missão. Divida as grandes em etapas de 5–15 min. Diárias não feitas tiram vida no dia seguinte.</p><button class="g-btn g-btn-go" id="qNew"><i data-lucide="plus"></i> Nova missão</button></div>
      ${groups.map(({ a, ts }) => `<section class="g-panel g-group" style="--c1:${a.c1}"><div class="g-group-h"><span class="g-group-ic"><i data-lucide="${a.icon}"></i></span><b>${a.name}</b><span class="muted">${ts.length}</span></div>
        ${ts.map(t => { const r = rewardFor(t), done = isDone(t); return `<div class="g-row${done ? " done" : ""}">
          <button class="g-check" data-done="${t.id}" ${done ? "disabled" : ""} aria-label="Concluir"><i data-lucide="${done ? "check" : "circle"}"></i></button>
          <div class="g-row-main"><b>${U.esc(t.title)}</b><small>${TYPES[t.type]} · ${DIFFS[t.diff].n} · +${r.xp} XP · +${r.coins}${t.due ? " · até " + t.due.split("-").reverse().join("/") : ""}${t.at ? " · ⏰ " + t.at : ""}${!done && lateHours(t) ? ` · <b class="v-late">atrasada há ${lateHours(t)}h</b>` : ""}${t.steps.length ? ` · ${t.steps.filter(s => s.done).length}/${t.steps.length} etapas` : ""}${done ? " · feita neste período" : ""}</small></div>
          <button class="icon-btn" data-edit="${t.id}" aria-label="Editar"><i data-lucide="pencil"></i></button></div>`; }).join("")}</section>`).join("") || `<div class="g-empty">Nenhuma missão ativa.</div>`}
      ${archived.length ? `<details class="g-panel g-group"><summary><b>Concluídas (${archived.length})</b></summary>${archived.slice(-40).reverse().map(t => `<div class="g-row done"><i data-lucide="check-circle-2"></i><div class="g-row-main"><b>${U.esc(t.title)}</b><small>${areaOf(t.area).name}${t.doneAt ? " · " + new Date(t.doneAt).toLocaleDateString("pt-BR") : ""}</small></div><button class="icon-btn" data-edit="${t.id}"><i data-lucide="pencil"></i></button></div>`).join("")}</details>` : ""}`;
    U.$("#qNew", body).onclick = () => editTask(null);
    U.$$("[data-edit]", body).forEach(b => b.onclick = () => editTask(b.dataset.edit));
    U.$$("[data-done]", body).forEach(b => b.onclick = () => { const r = complete(b.dataset.done); rerender(); if (r) battle(r); });
  }
  function editTask(id, preBoss) {
    const q = Q(); const t = id ? q.tasks.find(x => x.id === id) : null;
    const pb = preBoss ? q.bosses.find(x => x.id === preBoss) : null;
    const v = t || { title: "", area: areaFilter || (AREAS[0] || {}).id || "pessoal", type: "unica", diff: 2, steps: [], bundle: "", due: "", bossId: pb ? pb.id : "", notes: "" };
    if (pb && !t) v.area = pb.area;
    App.modal(`<h3>${t ? "Editar missão" : "Nova missão"}</h3>
      <div class="field"><label>O que precisa ser feito</label><input id="fT" value="${U.esc(v.title)}" placeholder="Ex.: Resolver 10 questões de crase"></div>
      <div class="grid grid-2"><div class="field"><label>Área</label><select id="fA">${AREAS.map(a => `<option value="${a.id}" ${a.id === v.area ? "selected" : ""}>${a.name}</option>`).join("")}</select></div>
      <div class="field"><label>Prazo (opcional)</label><input id="fD" type="date" value="${v.due || ""}"></div></div>
      <div class="field"><label>Horário (opcional)</label><input id="fH" type="time" value="${v.at || ""}"><small class="muted">Com horário, a missão (única ou diária) conta como atrasada por hora: cada hora parada alimenta o vilão dela, e você recebe lembrete 30 min antes.</small></div>
      <div class="field"><label>Repetição</label>${App.pills("type", Object.entries(TYPES), v.type)}</div>
      <div class="field"><label>Dificuldade</label>${App.pills("diff", [[1, "Trivial"], [2, "Fácil"], [3, "Média"], [4, "Difícil"]], v.diff)}<small class="muted">Sem prazo, a missão entra em atraso depois de 1, 2, 4 ou 7 dias, conforme a dificuldade. Atrasada, ela alimenta a evolução do vilão.</small></div>
      <div class="field"><label>Etapas / checkpoints (uma por linha)</label><textarea id="fS" rows="3" placeholder="Abrir o material&#10;Fazer a primeira parte&#10;Revisar">${U.esc(v.steps.map(s => s.t).join("\n"))}</textarea></div>
      <div class="field"><label>Combinação com algo prazeroso (opcional)</label><input id="fB" value="${U.esc(v.bundle)}" placeholder="Ex.: arrumar o quarto ouvindo minha playlist"></div>
      <div class="field"><label>Vilão que essa missão ataca</label><select id="fBoss"><option value="">Automático pela área</option>${q.bosses.filter(b => !b.defeated).map(b => `<option value="${b.id}" ${b.id === v.bossId ? "selected" : ""}>${U.esc(b.name)}</option>`).join("")}</select></div>
      <div class="field"><label>Notas</label><input id="fN" value="${U.esc(v.notes)}"></div>
      <div class="between" style="margin-top:10px">${t ? `<button class="btn btn-danger" data-del><i data-lucide="trash-2"></i> Excluir</button>` : "<span></span>"}<div class="row" style="gap:8px"><button class="btn" data-x>Cancelar</button><button class="g-btn g-btn-go" data-ok>Salvar</button></div></div>`, (m, close) => {
      let type = v.type, diff = v.diff;
      App.bindPills(m, (k, val) => { if (k === "type") type = val; if (k === "diff") diff = +val; });
      m.querySelector("[data-x]").onclick = close;
      const del = m.querySelector("[data-del]");
      if (del) del.onclick = () => { if (del.dataset.sure) { q.tasks = q.tasks.filter(x => x.id !== id); save(); close(); rerender(); } else { del.dataset.sure = 1; del.textContent = "Toque de novo para excluir"; } };
      m.querySelector("[data-ok]").onclick = () => {
        const title = U.$("#fT", m).value.trim(); if (!title) return U.toast("Escreva o nome da missão.");
        const oldSteps = t ? t.steps : [];
        const steps = U.$("#fS", m).value.split("\n").map(s => s.trim()).filter(Boolean).map(s => ({ t: s, done: !!(oldSteps.find(o => o.t === s) || {}).done }));
        const o = { title, area: U.$("#fA", m).value, type, diff, steps, due: U.$("#fD", m).value, bundle: U.$("#fB", m).value.trim(), bossId: U.$("#fBoss", m).value, notes: U.$("#fN", m).value.trim(), at: U.$("#fH", m).value };
        if (t) Object.assign(t, o); else q.tasks.push({ ...T(title, o.area, type, diff), ...o });
        save(); close(); sfx("ok"); rerender();
      };
      m.classList.add("is-sheet", "is-full");
      setTimeout(() => U.$("#fT", m).focus(), 50);
    });
  }

  /* ---------- Trilha de progresso ---------- */
  const REGIONS = [[1, "Dojo das Origens", "#F59E0B", "dojo"], [9, "Quartel dos Cadetes", "#2563EB", "quartel"], [17, "Biblioteca Infinita", "#7C3AED", "biblioteca"], [25, "Castelo do Tribunal", "#DB2777", "castelo"], [33, "Monte Ômega", "#0F172A", "cosmos"]];
  function tabTrail(body) {
    const q = Q(), L = levelInfo(), MAX = 40;
    const nodeOf = lvl => {
      const evo = Avatar.STAGES.find(s => s.lvl === lvl && lvl > 1);
      const items = Avatar.ITEMS.filter(i => i.req.level === lvl);
      if (evo) return { k: "evo", ic: "sparkles", t: `Evolução: ${evo.name}`, d: "Novo emblema e brilho no herói + Baú de ouro" };
      if (items.length) return { k: "item", ic: "gift", t: items.map(i => i.name).join(", "), d: items.some(i => !i.price) ? "Item liberado de graça" : "Item liberado na loja" };
      if (lvl % 5 === 0) return { k: "chest", ic: "package-open", t: "Baú de ouro", d: "Recompensa de marco" };
      return { k: "lvl", ic: "star", t: "Nível " + lvl, d: "Baú de prata + vida cheia" };
    };
    let html = "";
    for (let lvl = 1; lvl <= MAX; lvl++) {
      const reg = REGIONS.find(r => r[0] === lvl);
      if (reg) html += `<div class="g-region" style="--rc:${reg[2]}"><i class="g-region-bg" style="background-image:url('${Avatar.sceneUrl(reg[3])}')"></i><b>${reg[1]}</b><small>Níveis ${reg[0]}–${reg[0] + 7}</small></div>`;
      const n = nodeOf(lvl), state = lvl < L.lvl ? "done" : lvl === L.lvl ? "cur" : "lock";
      const x = Math.round(Math.sin(lvl * 0.85) * 34);
      html += `<div class="g-node-row" style="--x:${x}%"><button class="g-node g-node-${n.k} g-${state}" data-lvl="${lvl}" aria-label="Nível ${lvl}"><i data-lucide="${state === "lock" ? (n.k === "lvl" ? "lock" : n.ic) : state === "done" ? "check" : n.ic}"></i><span>${lvl}</span></button>${state === "cur" ? `<div class="g-node-hero">${heroArt({ noBg: true })}</div><div class="g-node-tip">Você está aqui · ${L.into}/${L.need} XP</div>` : ""}</div>`;
    }
    body.innerHTML = `<div class="g-head"><p>Cada nível é um passo na trilha. Marcos dão baús, itens e evoluções do herói.</p></div><div class="g-trail">${html}</div>`;
    U.$$("[data-lvl]", body).forEach(b => b.onclick = () => { const lvl = +b.dataset.lvl, n = nodeOf(lvl); sfx("click"); App.modal(`<div class="g-cele"><div class="g-node g-node-${n.k} g-${lvl <= L.lvl ? "done" : "lock"} g-node-big"><i data-lucide="${n.ic}"></i><span>${lvl}</span></div><h2>${U.esc(n.t)}</h2><p class="muted">${U.esc(n.d)}</p><p>${lvl <= L.lvl ? "Conquistado!" : `Faltam ${Math.max(0, xpToLevel(lvl) - q.totalXp)} XP.`}</p><button class="g-btn g-btn-go" data-x>Ok</button></div>`, (m, close) => { m.querySelector("[data-x]").onclick = close; }); });
    setTimeout(() => { const c = U.$(".g-cur", body); if (c) c.scrollIntoView({ block: "center" }); }, 60);
  }
  function xpToLevel(target) { const st = Q().settings; let acc = 0; for (let l = 1; l < target; l++) acc += l === 1 ? st.xpBase : Math.round(st.xpBase * Math.pow(st.growth, l - 1)); return acc; }

  /* ---------- Herói ---------- */
  let wardSlot = "body";
  // Bottom sheet "Editar aparência" (estilo Instagram): prévia + escolhas, cabe na tela do celular
  function editLook(done) {
    const q = Q(), h = q.hero, stg = stage();
    if (!h.colors) h.colors = { body: Avatar.BODYC[0] };
    const LOOK_TABS = [["corpo", "Corpo"], ["rosto", "Rosto"], ["cabelo", "Cabelo"], ["roupa", "Roupa"]];
    let lt = "corpo";
    const sw = (list, val, key, bg) => list.map((c, i) => `<button class="g-swatch${String(val) === String(key === "skin" || key === "eye" ? i : c) ? " active" : ""}" style="background:${bg ? bg[i] : c}" data-${key}="${key === "skin" || key === "eye" ? i : c}" aria-label="${c}"></button>`).join("");
    const starters = () => Avatar.ITEMS.filter(i => i.slot === "body" && !i.price && !i.req.boss && !i.req.level && (!i.req.fem || Avatar.isFem(h)));
    const fields = () => {
      if (lt === "corpo") return `<div class="field"><label>Corpo</label>${App.pills("gender", Avatar.GENDERS, h.gender || "m")}</div>
        <div class="field"><label>Tom de pele</label><div class="g-swatches">${sw(Avatar.SKINS, h.skin, "skin", Avatar.SKIN_SW)}</div><small class="muted">Os 3 últimos tons são de fantasia.</small></div>`;
      if (lt === "rosto") return `<div class="field"><label>Cor dos olhos</label><div class="g-swatches">${sw(Avatar.EYEC, +h.eye || 0, "eye")}</div></div>
        <div class="field"><label>Expressão</label>${App.pills("eyes", Avatar.EYES, h.eyes)}</div>
        ${Avatar.isFem(h) ? "" : `<div class="field"><label>Barba</label>${App.pills("beard", Avatar.BEARDS, h.beard)}</div>`}
        <div class="field"><label>Acessório</label>${App.pills("acc", Avatar.ACCS, h.acc || "nenhum")}</div>`;
      if (lt === "cabelo") return `<div class="field"><label>Corte</label>${App.pills("hair", Avatar.HAIRS, h.hair)}</div>
        <div class="field"><label>Cor do cabelo</label><div class="g-swatches">${sw(Avatar.HAIRC, h.hairColor, "hc")}</div></div>`;
      const st = starters();
      return `<div class="field"><label>Roupa</label>${App.pills("outfit", st.map(i => [i.id, i.name]), st.some(i => i.id === h.eq.body) ? h.eq.body : "")}<small class="muted">Roupas especiais ficam no guarda-roupa (loja e chefões).</small></div>
        <div class="field"><label>Cor da roupa</label><div class="g-swatches">${sw(Avatar.BODYC, h.colors.body, "bc")}</div></div>`;
    };
    const body = () => `<div class="ig-sheet-prev">${Avatar.hero(h, { stage: stg })}</div>
      <div class="v-look-tabs">${LOOK_TABS.map(([k, n]) => `<button type="button" class="${lt === k ? "on" : ""}" data-lt="${k}">${n}</button>`).join("")}<button type="button" data-rand title="Sortear aparência">🎲</button></div>
      <div class="ig-sheet-fields">${fields()}</div><button class="btn btn-primary" data-ok style="width:100%">Concluir</button>`;
    App.modal(`<div class="ig-sheet"><h3>${h.name ? "Editar aparência" : "Monte seu herói"}</h3><div data-sheet>${body()}</div></div>`, (m, close) => {
      const bind = () => {
        const box = U.$("[data-sheet]", m);
        App.bindPills(box, (k, v) => {
          if (k === "outfit") { h.eq.body = v; if (!q.owned.includes(v)) q.owned.push(v); }
          else if (k === "gender") { h.gender = v; if (v === "f") h.beard = "nenhuma"; else if (Avatar.byId[h.eq.body] && Avatar.byId[h.eq.body].req.fem) h.eq.body = "camisa"; }
          else h[k] = v;
          redraw();
        });
        U.$$("[data-lt]", box).forEach(b => b.onclick = () => { lt = b.dataset.lt; redraw(); });
        U.$$("[data-skin]", box).forEach(b => b.onclick = () => { h.skin = +b.dataset.skin; redraw(); });
        U.$$("[data-eye]", box).forEach(b => b.onclick = () => { h.eye = +b.dataset.eye; redraw(); });
        U.$$("[data-hc]", box).forEach(b => b.onclick = () => { h.hairColor = b.dataset.hc; redraw(); });
        U.$$("[data-bc]", box).forEach(b => b.onclick = () => { h.colors.body = b.dataset.bc; redraw(); });
        U.$("[data-rand]", box).onclick = () => {
          const r = a => a[Math.floor(Math.random() * a.length)];
          h.skin = Math.floor(Math.random() * 7); h.eye = Math.floor(Math.random() * 5); h.hair = r(Avatar.HAIRS)[0]; h.hairColor = r(Avatar.HAIRC.slice(0, 10)); h.eyes = r(Avatar.EYES)[0];
          h.acc = Math.random() < 0.3 ? r(Avatar.ACCS.slice(1))[0] : "nenhum"; h.colors.body = r(Avatar.BODYC);
          if (!Avatar.isFem(h)) h.beard = Math.random() < 0.35 ? r(Avatar.BEARDS.slice(1))[0] : "nenhuma";
          const o = r(starters()).id; h.eq.body = o; if (!q.owned.includes(o)) q.owned.push(o);
          redraw();
        };
        U.$("[data-ok]", box).onclick = () => { close(); done && done(); };
      };
      const redraw = () => { save(); const box = U.$("[data-sheet]", m), f0 = box.querySelector(".ig-sheet-fields"), y = f0 ? f0.scrollTop : 0; box.innerHTML = body(); const f = box.querySelector(".ig-sheet-fields"); if (f) f.scrollTop = y; bind(); sfx("tick"); };
      m.classList.add("is-sheet", "is-full"); bind();
    });
  }
  function tabHero(body) {
    const q = Q(), h = q.hero, L = levelInfo(), stg = stage();
    const items = Avatar.ITEMS.filter(i => i.slot === wardSlot && (!i.req.fem || Avatar.isFem(h)));
    const sw = (list, val, key) => list.map(c => `<button class="g-swatch${val === c ? " active" : ""}" style="background:${c}" data-${key}="${c}" aria-label="${c}"></button>`).join("");
    body.innerHTML = `
      <section class="ig-profile">
        <div class="ig-prof-top"><div class="ig-prof-av">${Avatar.face(h)}</div>
          <ul class="ig-stats"><li><b>${L.lvl}</b><span>nível</span></li><li><b>${q.coins}</b><span>${U.esc(cur())}</span></li><li><b>${streak()}</b><span>ofensiva</span></li><li><b>${q.owned.length}</b><span>itens</span></li></ul></div>
        <div class="ig-bio"><b>${U.esc(h.name)}</b><span>${U.esc(Avatar.STAGES[stg].name)} · ${U.esc(CLASSES[h.cls]?.name || "")}</span><small>${U.esc(CLASSES[h.cls]?.desc || "")}</small></div>
        <div class="ig-prof-btns"><button class="ig-btn" data-edit><i data-lucide="pencil"></i> Editar aparência</button><button class="ig-btn" data-editname><i data-lucide="user-round"></i> Nome e classe</button></div>
        <div class="ig-highlights">${[["idle", "Parado"], ["walk", "Andar"], ["attack", "Ataque"], ["hurt", "Dano"], ["win", "Vitória"]].map(([p, n]) => `<button class="ig-hl" data-pose="${p}"><span>${Avatar.hero(h, { noBg: true, pose: p, stage: stg, cls: "is-mini" })}</span><small>${n}</small></button>`).join("")}</div>
      </section>
      <section class="g-panel g-hero-stage"><div class="g-hero-big" id="qHeroBig">${heroArt({})}</div>
        <div class="g-evo-line">${Avatar.STAGES.map((s, i) => `<span class="${i <= stg ? "on" : ""}" title="Nível ${s.lvl}" style="--sc:${s.c || "#CBD5E1"}">${U.esc(s.name)}</span>`).join("")}</div>
      </section>
      <section class="g-panel">
        <div class="between" style="flex-wrap:wrap;gap:8px"><div class="g-sub-h" style="margin:0">Guarda-roupa <span class="muted">${q.owned.length}/${Avatar.ITEMS.length}</span></div><span class="g-chip g-chip-coin"><img src="${Avatar.propUrl("coin")}" alt="">${q.coins}</span></div>
        <div class="g-slot-tabs">${Object.entries(Avatar.SLOTS).map(([k, n]) => `<button class="g-pill${wardSlot === k ? " active" : ""}" data-slot="${k}">${n}</button>`).join("")}</div>
        <div class="g-items">
          ${["body", "bg"].includes(wardSlot) ? "" : `<button class="g-item${!h.eq[wardSlot] ? " equipped" : ""}" data-unequip><div class="g-item-art g-item-none"><i data-lucide="ban"></i></div><b>Nenhum</b></button>`}
          ${items.map(i => {
            const own = q.owned.includes(i.id), eq = h.eq[i.slot] === i.id;
            const lockLvl = i.req.level && L.lvl < i.req.level, lockBoss = i.req.boss && !own;
            const prev = JSON.parse(JSON.stringify(h)); prev.eq[i.slot] = i.id;
            const foot = own ? (eq ? "Equipado" : "Equipar") : lockBoss ? `Derrote: ${U.esc((q.bosses.find(b => b.id === i.req.boss) || {}).name || "chefe")}` : lockLvl ? `Nível ${i.req.level}` : i.price ? `<img src="${Avatar.propUrl("coin")}" alt=""> ${i.price}` : "Grátis";
            return `<button class="g-item${eq ? " equipped" : ""}${own ? " owned" : " locked"} g-r-${i.rarity}" data-item="${i.id}"><div class="g-item-art">${Avatar.hero(prev, { stage: stg, noBg: i.slot !== "bg" })}</div><span class="g-rar g-rar-${i.rarity}">${Avatar.R[i.rarity]}</span><b>${U.esc(i.name)}</b><small>${foot}</small></button>`;
          }).join("")}
        </div>
        <div class="field" style="margin-top:12px"><label>Próximo item que quero conquistar</label><select id="hWish"><option value="">— escolher —</option>${Avatar.ITEMS.filter(i => !q.owned.includes(i.id)).map(i => `<option value="${i.id}" ${q.wish === i.id ? "selected" : ""}>${U.esc(i.name)}${i.price ? " — " + i.price : ""}</option>`).join("")}</select>${wishBar()}</div>
      </section>`;
    const upd = () => { save(); tabHero(body); U.icons(); };
    U.$$("[data-pose]", body).forEach(b => b.onclick = () => { U.$("#qHeroBig", body).innerHTML = heroArt({ pose: b.dataset.pose }); sfx(b.dataset.pose === "attack" ? "corte" : b.dataset.pose === "hurt" ? "dano" : b.dataset.pose === "win" ? "ok" : "click"); });
    U.$("[data-edit]", body).onclick = () => editLook(() => upd());
    U.$("[data-editname]", body).onclick = () => App.modal(`<h3>Nome e classe</h3><div class="field"><label>Nome do herói</label><input id="hName" value="${U.esc(h.name)}" maxlength="24"></div><div class="field"><label>Classe</label>${App.pills("cls", Object.entries(CLASSES).map(([k, c]) => [k, c.name]), h.cls)}</div><button class="btn btn-primary" data-ok style="width:100%">Salvar</button>`, (m, close) => {
      let cls = h.cls;
      App.bindPills(m, (k, v) => { cls = v; });
      U.$("[data-ok]", m).onclick = () => { h.name = U.$("#hName", m).value.trim() || "Herói"; h.cls = cls; save(); close(); rerender(); };
    });
    U.$$("[data-slot]", body).forEach(b => b.onclick = () => { wardSlot = b.dataset.slot; upd(); });
    const un = U.$("[data-unequip]", body); if (un) un.onclick = () => { delete h.eq[wardSlot]; upd(); };
    U.$("#hWish", body).onchange = e => { q.wish = e.target.value; upd(); };
    U.$$("[data-item]", body).forEach(b => b.onclick = () => {
      const i = Avatar.byId[b.dataset.item];
      if (q.owned.includes(i.id)) { h.eq[i.slot] = i.id; sfx("tick"); return upd(); }
      if (i.req.boss) return U.toast("Item lendário: só cai ao derrotar o chefe.");
      if (i.req.level && levelInfo().lvl < i.req.level) return U.toast(`Disponível no nível ${i.req.level}.`);
      if (q.coins < i.price) { sfx("erro"); return U.toast(`Faltam ${i.price - q.coins} ${cur()}. Defina como “próximo item” para acompanhar.`); }
      App.modal(`<h3>Comprar ${U.esc(i.name)}?</h3><div class="g-loot-hero" style="max-width:180px;margin:0 auto">${Avatar.svg({ ...h, eq: { ...h.eq, [i.slot]: i.id } }, { stage: stg })}</div><p style="text-align:center">${i.price} ${U.esc(cur())} · saldo após: ${q.coins - i.price}</p><div class="row" style="gap:8px;justify-content:center"><button class="btn" data-x>Cancelar</button><button class="g-btn g-btn-go" data-ok>Comprar e equipar</button></div>`, (m, close) => {
        m.querySelector("[data-x]").onclick = close;
        m.querySelector("[data-ok]").onclick = () => { q.owned.push(i.id); h.eq[i.slot] = i.id; if (q.wish === i.id) q.wish = ""; award("item", "Guarda-roupa: " + i.name, 0, -i.price, { item: i.id }); sfx("moedas"); fx(); close(); rerender(); };
      });
    });
  }
  function wishBar() {
    const q = Q(); const i = Avatar.byId[q.wish]; if (!i) return "";
    if (i.req.boss) { const b = q.bosses.find(x => x.id === i.req.boss); return b ? `<div class="g-wish"><small>${U.esc(b.name)}: ${b.maxHp - b.hp}/${b.maxHp} de dano</small><div class="g-bar g-bar-ch"><i style="width:${(1 - b.hp / b.maxHp) * 100}%"></i></div></div>` : ""; }
    if (i.req.level && !i.price) { const L = levelInfo(); return `<div class="g-wish"><small>Nível ${L.lvl}/${i.req.level}</small><div class="g-bar g-bar-ch"><i style="width:${Math.min(100, L.lvl / i.req.level * 100)}%"></i></div></div>`; }
    return `<div class="g-wish"><small>${Math.min(q.coins, i.price)}/${i.price} ${U.esc(cur())}</small><div class="g-bar g-bar-ch"><i style="width:${Math.min(100, q.coins / i.price * 100)}%"></i></div></div>`;
  }

  /* ---------- Chefes ---------- */
  function tabBosses(body) {
    const q = Q();
    body.innerHTML = `<div class="g-head"><p>Vilões são as suas pendências. Cada um tem <b>força</b>, <b>nível</b>, <b>ataque</b> e <b>golpes</b>. Missões ligadas a ele tiram vida dele; missões atrasadas fazem ele <b>evoluir</b> e usar golpes contra você. Quanto maior a força e o nível, mais rápido ele cresce.</p><button class="g-btn g-btn-go" id="bNew"><i data-lucide="plus"></i> Novo vilão</button></div>
      ${q.bosses.some(b => !b.taskId) ? "" : `<section class="g-panel v-empty">${Avatar.boss({ kind: "hydra" }, { state: "idle" })}<b>Nenhum vilão ainda</b><p class="muted">Crie o primeiro: dê o nome de uma grande pendência (uma prova, um projeto, uma dívida) e escolha a força dele.</p></section>`}
      <div class="g-boss-grid">${q.bosses.filter(b => !b.taskId).map(b => {
        vNorm(b);
        const pct = b.hp / b.maxHp, dd = daysTo(b.date), ph = b.phases && b.phases.length ? b.phases[Math.min(b.phases.length - 1, Math.floor((1 - pct) * b.phases.length))] : "";
        const linked = q.tasks.filter(t => linkedTo(b, t)).length, lateN = q.tasks.filter(t => linkedTo(b, t) && lateOn(t, dk(Date.now())) > 0).length;
        const fc = b.defeated ? null : vForecast(b), T0 = TIERS[b.tier];
        return `<section class="g-panel g-boss v-card${b.defeated ? " defeated" : ""}${(b.rage || 0) >= 3 ? " enraged" : ""}" style="--bc:${b.color}"><div class="g-boss-art" style="--vsc:${vScale(b)}">${Avatar.boss(b)}<span class="v-badge" style="--tc:${T0.c}">Nv ${b.lvl}${vStars(b) ? " " + vStars(b) : ""}</span></div><div class="g-boss-info">
          <b>${U.esc(b.name)}</b><small class="muted"><span class="v-tier" style="--tc:${T0.c}">${T0.n}</span> · ${U.esc(areaOf(b.area).name)}${b.date ? ` · ${dd < 0 ? "data passou" : dd === 0 ? "é hoje!" : dd + " dias"}` : ""}</small>
          <div class="g-bar g-bar-boss"><i style="width:${pct * 100}%"></i><span>${b.hp}/${b.maxHp}</span></div>
          <div class="v-evo" title="Evolução: cresce enquanto missões dele ficam atrasadas"><i style="width:${Math.min(100, b.evo / evoNeed(b) * 100)}%"></i><span>Evolução ${b.evo}/${evoNeed(b)}</span></div>
          <div class="v-stats"><span>Ataque <b>${b.atk}</b></span><span>Fúria <b>${b.rage || 0}/10</b></span><span>Missões <b>${linked}</b></span>${lateN ? `<span class="bad">Atrasadas <b>${lateN}</b></span>` : ""}</div>
          ${b.defeated ? `<small>Derrotado em ${new Date(b.defeated).toLocaleDateString("pt-BR")}</small>` : `<small>${ph ? `Fase: <b>${U.esc(ph)}</b> · ` : ""}${fc ? `<span class="bad">evolui em ~${fc} dia${fc > 1 ? "s" : ""} se nada mudar</span>` : "sem atrasos: ele não evolui"}</small>`}
          <div class="v-moves">${b.moves.map(m => `<span class="v-move-chip k-${m.kind}${(+m.lvl || 1) > b.lvl ? " locked" : ""}" title="${U.esc(MOVE_KINDS[m.kind] || "")} · poder ${m.pow}${(+m.lvl || 1) > b.lvl ? ` · destrava no Nv ${m.lvl}` : ""}">${U.esc(m.name)}${(+m.lvl || 1) > b.lvl ? ` · Nv ${m.lvl}` : ""}</span>`).join("")}</div>
          ${b.log.length ? `<details class="v-log"><summary>Últimas ações</summary><ul>${b.log.slice(0, 6).map(l => `<li>${U.esc(l.t)}</li>`).join("")}</ul></details>` : ""}
          <div class="row" style="gap:6px;margin-top:6px">${!b.defeated ? `<button class="g-btn g-btn-go g-btn-sm" data-attack="${b.id}"><i data-lucide="swords"></i> Enfrentar</button><button class="g-btn g-btn-soft g-btn-sm" data-btask="${b.id}"><i data-lucide="plus"></i> Missão</button>` : ""}<button class="g-btn g-btn-soft g-btn-sm" data-bedit="${b.id}" aria-label="Editar vilão"><i data-lucide="pencil"></i></button></div></div></section>`;
      }).join("")}</div>`;
    U.$$("[data-attack]", body).forEach(b => b.onclick = () => { q.target = b.dataset.attack; areaFilter = q.bosses.find(x => x.id === b.dataset.attack).area; tab = "arena"; deckPos = 0; save(); rerender(); });
    U.$$("[data-btask]", body).forEach(b => b.onclick = () => editTask(null, b.dataset.btask));
    U.$("#bNew", body).onclick = () => editBoss(null);
    U.$$("[data-bedit]", body).forEach(b => b.onclick = () => editBoss(b.dataset.bedit));
  }
  function editBoss(id) {
    const q = Q(); const b = id ? vNorm(q.bosses.find(x => x.id === id)) : null;
    const v = b ? JSON.parse(JSON.stringify(b)) : { name: "", area: (AREAS[0] || {}).id || "pessoal", kind: "hydra", color: "#7C3AED", tier: "medio", lvl: 1, atk: TIERS.medio.atk, maxHp: TIERS.medio.hp, date: "", phases: [], moves: defMoves("medio") };
    let kind = Avatar.monKey(v), tier = v.tier, moves = v.moves.map(m => ({ ...m }));
    const movesHtml = () => moves.map((mv, i) => `<div class="v-move" data-mi="${i}"><input data-mf="name" value="${U.esc(mv.name)}" placeholder="Nome do golpe" aria-label="Nome do golpe"><select data-mf="kind" aria-label="Tipo">${Object.entries(MOVE_KINDS).map(([k, n]) => `<option value="${k}" ${k === mv.kind ? "selected" : ""}>${n}</option>`).join("")}</select><label>Poder<input data-mf="pow" type="number" min="1" max="50" value="${mv.pow}"></label><label>Nível<input data-mf="lvl" type="number" min="1" max="30" value="${mv.lvl}"></label><button type="button" class="v-mdel" data-mdel="${i}" aria-label="Remover golpe"><i data-lucide="trash-2"></i></button></div>`).join("");
    App.modal(`<div class="v-sheet"><h3>${b ? "Editar vilão" : "Novo vilão"}</h3>
      <div class="v-prev" style="--bc:${v.color}"><div class="v-prev-mon" id="vPrev">${Avatar.boss({ kind, color: v.color }, { state: "idle" })}</div><div><b id="vPrevT"></b><small id="vPrevS"></small></div></div>
      <div class="field"><label>Nome (a pendência que ele representa)</label><input id="bN" value="${U.esc(v.name)}" placeholder="Ex.: Dragão da Monografia"></div>
      <div class="field"><label>Força</label>${App.pills("tier", Object.entries(TIERS).map(([k, t]) => [k, t.n]), tier)}<small class="muted">A força define vida, ataque e a velocidade com que ele evolui quando você atrasa as missões dele.</small></div>
      <div class="v-nums"><div class="field"><label>Nível</label><input id="bL" type="number" min="1" max="30" value="${v.lvl}"></div><div class="field"><label>Ataque</label><input id="bK" type="number" min="0" max="60" value="${v.atk}"></div><div class="field"><label>Vida</label><input id="bH" type="number" min="50" step="50" value="${v.maxHp}"></div></div>
      <div class="grid grid-2"><div class="field"><label>Área</label><select id="bA">${AREAS.map(a => `<option value="${a.id}" ${a.id === v.area ? "selected" : ""}>${U.esc(a.name)}</option>`).join("")}</select></div>
      <div class="field"><label>Data-limite</label><input id="bD" type="date" value="${v.date || ""}"></div></div>
      <div class="field"><label>Aparência</label><div class="g-mon-pick">${Avatar.MONSTERS.map(([k, n]) => `<button type="button" class="g-mon-opt${k === kind ? " active" : ""}" data-kind="${k}" title="${U.esc(n)}">${Avatar.boss({ kind: k, color: v.color }, { state: "idle" })}</button>`).join("")}</div></div>
      <div class="field"><label>Cor</label><input id="bC" type="color" value="${v.color}"></div>
      <div class="field"><label>Golpes e ações</label><small class="muted">Nos dias em que missões dele ficam atrasadas, ele usa um destes. Golpes com nível maior só destravam quando ele evolui.</small><div id="vMoves">${movesHtml()}</div><div class="row" style="gap:6px;flex-wrap:wrap"><button type="button" class="btn btn-sm" id="vAdd"><i data-lucide="plus"></i> Golpe</button><button type="button" class="btn btn-sm btn-ghost" id="vDef">Usar golpes padrão da força</button></div></div>
      <div class="field"><label>Fases (uma por linha, opcional)</label><textarea id="bP" rows="2" placeholder="Ex.: Pesquisa&#10;Escrita&#10;Revisão">${U.esc((v.phases || []).join("\n"))}</textarea></div>
      <div class="v-foot">${b ? `<button class="btn btn-danger" data-del><i data-lucide="trash-2"></i></button>` : "<span></span>"}<div class="row" style="gap:8px"><button class="btn" data-x>Cancelar</button><button class="g-btn g-btn-go" data-ok>Salvar</button></div></div></div>`, (m, close) => {
      m.classList.add("is-sheet", "is-full");
      const readMoves = () => U.$$("[data-mi]", m).forEach(r => { const mv = moves[+r.dataset.mi]; r.querySelectorAll("[data-mf]").forEach(f => { mv[f.dataset.mf] = ["pow", "lvl"].includes(f.dataset.mf) ? Math.max(1, Math.min(f.dataset.mf === "pow" ? 50 : 30, +f.value || 1)) : f.value; }); });
      const drawMoves = () => { U.$("#vMoves", m).innerHTML = movesHtml(); U.icons(m); U.$$("[data-mdel]", m).forEach(x => x.onclick = () => { readMoves(); moves.splice(+x.dataset.mdel, 1); drawMoves(); }); };
      const stat = () => { const T0 = TIERS[tier]; U.$("#vPrevT", m).textContent = `${T0.n} · Nv ${+U.$("#bL", m).value || 1}`; U.$("#vPrevS", m).textContent = `Vida ${+U.$("#bH", m).value || 0} · Ataque ${+U.$("#bK", m).value || 0} · evolui ${String(T0.speed).replace(".", ",")}× mais rápido`; };
      drawMoves(); stat();
      App.bindPills(m, (k, val) => { if (k !== "tier") return; readMoves(); if (JSON.stringify(moves) === JSON.stringify(defMoves(tier))) { moves = defMoves(val); drawMoves(); } tier = val; U.$("#bH", m).value = TIERS[tier].hp; U.$("#bK", m).value = TIERS[tier].atk; stat(); sfx("click"); });
      ["#bL", "#bK", "#bH"].forEach(sel => U.$(sel, m).oninput = stat);
      U.$$("[data-kind]", m).forEach(x => x.onclick = () => { kind = x.dataset.kind; U.$$("[data-kind]", m).forEach(y => y.classList.toggle("active", y === x)); U.$("#vPrev", m).innerHTML = Avatar.boss({ kind, color: U.$("#bC", m).value }, { state: "idle" }); sfx("click"); });
      U.$("#vAdd", m).onclick = () => { readMoves(); moves.push({ name: "", kind: "golpe", pow: 5, lvl: 1 }); drawMoves(); const ins = U.$$("[data-mf=name]", m); ins[ins.length - 1].focus(); };
      U.$("#vDef", m).onclick = () => { moves = defMoves(tier); drawMoves(); };
      m.querySelector("[data-x]").onclick = close;
      const del = m.querySelector("[data-del]");
      if (del) del.onclick = () => { if (del.dataset.sure) { q.bosses = q.bosses.filter(x => x.id !== id); q.tasks.forEach(t => { if (t.bossId === id) t.bossId = ""; }); save(); close(); rerender(); } else { del.dataset.sure = 1; del.textContent = "Confirmar"; } };
      m.querySelector("[data-ok]").onclick = () => {
        const name = U.$("#bN", m).value.trim(); if (!name) return U.toast("Dê um nome ao vilão.");
        readMoves(); moves = moves.filter(x => String(x.name).trim()); if (!moves.length) moves = defMoves(tier);
        const maxHp = Math.max(50, +U.$("#bH", m).value || TIERS[tier].hp);
        const o = { name, area: U.$("#bA", m).value, date: U.$("#bD", m).value, color: U.$("#bC", m).value, kind, tier, lvl: Math.max(1, Math.min(30, +U.$("#bL", m).value || 1)), atk: Math.max(0, +U.$("#bK", m).value || 0), moves, phases: U.$("#bP", m).value.split("\n").map(s => s.trim()).filter(Boolean) };
        if (b) { const dmg = b.maxHp - b.hp; Object.assign(b, o, { maxHp, hp: Math.max(b.defeated ? 0 : 1, maxHp - dmg) }); }
        else q.bosses.push({ ...o, id: uid(), maxHp, hp: maxHp, loot: [], defeated: null, custom: true, rage: 0, evo: 0, log: [] });
        save(); close(); sfx("ok"); rerender(); App.refreshBadges();
      };
    });
  }

  /* ================= v10 · MISSÃO = VILÃO ================= */
  const tierForSteps = n => n <= 3 ? "fraco" : n <= 6 ? "medio" : n <= 10 ? "forte" : "lendario";
  const missionOf = b => b && b.taskId ? Q().tasks.find(t => t.id === b.taskId) : null;
  const fusedBosses = () => Q().bosses.filter(b => b.taskId);
  function createMission(o) {
    const q = Q(), steps = (o.steps || []).map(s => String(s).trim()).filter(Boolean);
    const tier = TIERS[o.tier] ? o.tier : tierForSteps(steps.length), T0 = TIERS[tier];
    const area = o.area || (AREAS.find(a => a.id === "memoria") || AREAS[0] || {}).id || "pessoal";
    const diff = o.diff || Math.min(4, 1 + Math.ceil(steps.length / 3));
    const t = { ...T(o.title, area, "unica", diff, { steps }), fused: true, due: o.due || "", at: o.at || "", tech: o.tech || "", notes: o.notes || "", starter: !!o.starter };
    const maxHp = Math.max(50, +o.maxHp || T0.hp);
    const b = { id: uid(), name: o.name || "Vilão de " + o.title, area, kind: o.kind || "hydra", color: o.color || T0.c, tier, lvl: 1, atk: T0.atk, moves: defMoves(tier), maxHp, hp: maxHp, date: o.due || "", phases: [], loot: o.loot || [], defeated: null, custom: true, rage: 0, evo: 0, log: [], taskId: t.id, cfg: { mode: MODES[o.mode] ? o.mode : "normal" }, lastHit: Date.now(), tech: o.tech || "" };
    t.bossId = b.id;
    q.tasks.push(t); q.bosses.push(b);
    if (!q.target || !q.bosses.some(x => x.id === q.target && !x.defeated)) q.target = b.id;
    save();
    return { t, b };
  }
  const techName = id => { try { return window.Academy && Academy.tech(id) ? Academy.tech(id).name : ""; } catch (e) { return ""; } };
  const finisher = b => { try { return (window.Academy && Academy.finisher(b.tech)) || "Golpe Final da Memória"; } catch (e) { return "Golpe Final da Memória"; } };
  function fatality(b) {
    const t = missionOf(b), xp = 120 + (t ? t.steps.length * 15 : 0) + Math.round(b.maxHp / 20), coins = 40 + Math.round(b.maxHp / 25);
    award("boss", "FATALITY: " + b.name, xp, coins, { bossId: b.id });
    grantChest(b.tier === "lendario" ? "omega" : b.tier === "forte" ? "ouro" : "prata", "Fatality: " + b.name);
    sfx("nivel"); save();
    App.modal(`<div class="v-fatal"><div class="v-fatal-sky" style="--bc:${b.color}"></div>
      <div class="v-fatal-stage"><div class="v-fatal-hero">${heroArt({ pose: "attack", noBg: true, face: "side" })}</div><div class="v-fatal-mon">${Avatar.boss(b, { state: "idle" })}<i class="v-fatal-slash"></i></div></div>
      <div class="v-fatal-word" aria-hidden="true">FATALITY</div>
      <h2>${U.esc(finisher(b))}!</h2><p class="muted">${U.esc(b.name)} foi derrotado: <b>${U.esc(t ? t.title : "")}</b> está concluída.</p>
      <p class="g-cele-gain">+${xp} XP · +${coins} ${U.esc(cur())} · Baú ${b.tier === "lendario" ? "Ômega" : b.tier === "forte" ? "de ouro" : "de prata"}</p>
      <div class="row" style="gap:8px;justify-content:center;flex-wrap:wrap"><button class="g-btn g-btn-soft" data-new><i data-lucide="plus"></i> Próxima missão</button><button class="g-btn g-btn-go" data-x>Glória!</button></div></div>`, (m, close) => {
      m.closest(".modal-backdrop").classList.add("v-fatal-bg");
      setTimeout(() => (m.querySelector(".v-fatal") || m).classList.add("go"), 30);
      setTimeout(() => { sfx("golpe"); fx(true); }, 650);
      m.querySelector("[data-x]").onclick = () => { close(); rerender(); };
      m.querySelector("[data-new]").onclick = () => { close(); newMission(); };
    });
  }

  /* Assistente: criar/editar missão-vilão em 4 passos */
  const PRAZOS = [["0", "Hoje"], ["1", "Amanhã"], ["3", "3 dias"], ["7", "1 semana"], ["14", "2 semanas"], ["", "Sem prazo"]];
  function newMission(id, preset = {}) {
    const q = Q(), b0 = id ? q.bosses.find(x => x.id === id) : null, t0 = missionOf(b0);
    const st = {
      title: t0 ? t0.title : preset.title || "", cat: preset.cat || "", tech: (t0 && t0.tech) || preset.tech || "",
      steps: t0 ? t0.steps.map(s => s.t) : (preset.steps || []), due: t0 ? t0.due : preset.due || "", at: t0 ? t0.at || "" : "",
      name: b0 ? b0.name : preset.name || "", kind: b0 ? Avatar.monKey(b0) : preset.kind || Avatar.MONSTERS[Math.floor(Math.random() * Avatar.MONSTERS.length)][0],
      color: b0 ? b0.color : preset.color || "#7C3AED", tier: b0 ? b0.tier : preset.tier || "", mode: b0 ? (b0.cfg || {}).mode || "normal" : preset.mode || "normal",
      area: t0 ? t0.area : preset.area || (AREAS.find(a => a.id === "memoria") || AREAS[0] || {}).id, page: 0
    };
    const CATS = (window.Academy && Academy.CATS) || [];
    const PAGES = ["O quê", "Etapas", "Prazo e ritmo", "Vilão"];
    const tierNow = () => st.tier || tierForSteps(st.steps.length);
    const preview = () => { const T0 = TIERS[tierNow()], n = st.steps.length, hp = b0 ? b0.maxHp : T0.hp; return `<div class="v-wiz-prev" style="--bc:${st.color}"><div class="v-wiz-mon">${Avatar.boss({ kind: st.kind, color: st.color }, { state: "idle" })}</div><div><b>${U.esc(st.name || "Seu vilão")}</b><small>${T0.n} · vida ${hp} · ${n ? `cada etapa ≈ −${Math.round(hp / (n + 1))}` : "sem etapas: um golpe só"} · conclusão = <em>FATALITY</em></small><small>${MODES[st.mode].n}: ${MODES[st.mode].d}</small></div></div>`; };
    const page = () => {
      if (st.page === 0) return `<div class="field"><label>O que você quer memorizar ou concluir?</label><input id="wT" maxlength="80" value="${U.esc(st.title)}" placeholder="Ex.: Memorizar os 10 primeiros artigos da Constituição"></div>
        <div class="field"><label>Tipo</label><div class="v-cats">${CATS.map(c => `<button type="button" class="v-cat${st.cat === c.id ? " active" : ""}" data-cat="${c.id}">${Art.icon(c.ic)}<span>${c.n}</span></button>`).join("")}</div></div>
        ${st.tech && techName(st.tech) ? `<div class="v-tech-tip">${Art.icon("book")}<span>Técnica sugerida: <b>${U.esc(techName(st.tech))}</b>. <button type="button" class="v-link" data-tech="${st.tech}">Ver como fazer</button></span></div>` : ""}
        <div class="field"><label>Área</label><select id="wA">${AREAS.map(a => `<option value="${a.id}" ${a.id === st.area ? "selected" : ""}>${U.esc(a.name)}</option>`).join("")}</select></div>`;
      if (st.page === 1) return `<p class="muted">Cada etapa concluída é um golpe no vilão. A última etapa (ou concluir a missão) é o <b>fatality</b>. Etapas de 5 a 15 minutos funcionam melhor.</p>
        <div class="field"><label>Etapas (uma por linha) · <b id="wN">${st.steps.length}</b></label><textarea id="wS" rows="7" placeholder="Escolher 10 lugares da casa&#10;Criar uma imagem para cada item&#10;Revisar de trás para frente">${U.esc(st.steps.join("\n"))}</textarea></div>
        <button type="button" class="btn btn-sm" id="wSug">${Art.icon("crystal")} Sugerir etapas pela técnica</button>`;
      if (st.page === 2) return `<div class="field"><label>Data-limite</label><div class="pills" id="wQuick">${PRAZOS.map(([v, l]) => `<button type="button" data-days="${v}">${l}</button>`).join("")}</div><input id="wD" type="date" value="${st.due}" style="margin-top:8px"></div>
        <div class="field"><label>Horário (opcional)</label><input id="wH" type="time" value="${st.at}"><small class="muted">Com horário, cada hora de atraso no dia alimenta a evolução do vilão.</small></div>
        <div class="field"><label>Ritmo do vilão</label>${App.pills("mode", Object.entries(MODES).map(([k, m]) => [k, m.n]), st.mode)}<small class="muted" id="wMd">${MODES[st.mode].d}</small></div>`;
      return `<div class="field"><label>Nome do vilão</label><input id="wB" maxlength="40" value="${U.esc(st.name)}" placeholder="${U.esc(suggestName())}"></div>
        <div class="field"><label>Força</label>${App.pills("tier", [["", "Automática"], ...Object.entries(TIERS).map(([k, t]) => [k, t.n])], st.tier)}<small class="muted">Automática: pela quantidade de etapas.</small></div>
        <div class="field"><label>Aparência</label><div class="g-mon-pick">${Avatar.MONSTERS.map(([k, n]) => `<button type="button" class="g-mon-opt${k === st.kind ? " active" : ""}" data-kind="${k}" title="${U.esc(n)}">${Avatar.boss({ kind: k, color: st.color }, { state: "idle" })}</button>`).join("")}</div></div>
        <div class="field"><label>Cor da aura</label><input id="wC" type="color" value="${st.color}"></div>`;
    };
    const suggestName = () => { const m = (Avatar.MONSTERS.find(x => x[0] === st.kind) || [0, "Vilão"])[1]; const w = (st.title || "").split(/\s+/).filter(x => x.length > 3).slice(-1)[0] || "Esquecimento"; return `${m} ${/^[aeiouáéíóú]/i.test(w) ? "do" : "do"} ${w.replace(/[^\p{L}\p{N}-]/gu, "")}`; };
    const read = m => {
      const g = s => U.$(s, m);
      if (g("#wT")) st.title = g("#wT").value.trim();
      if (g("#wA")) st.area = g("#wA").value;
      if (g("#wS")) st.steps = g("#wS").value.split("\n").map(s => s.trim()).filter(Boolean);
      if (g("#wD")) st.due = g("#wD").value;
      if (g("#wH")) st.at = g("#wH").value;
      if (g("#wB")) st.name = g("#wB").value.trim();
      if (g("#wC")) st.color = g("#wC").value;
    };
    App.modal(`<div class="v-wiz"><div class="v-wiz-top"><h3>${b0 ? "Editar missão-vilão" : "Nova missão-vilão"}</h3><button class="icon-btn" data-x aria-label="Fechar"><i data-lucide="x"></i></button></div><div class="v-wiz-steps"></div><div data-prev></div><div class="v-wiz-body"></div>
      <div class="v-wiz-foot">${b0 ? `<button class="btn btn-danger" data-del><i data-lucide="trash-2"></i></button>` : ""}<button class="btn" data-back>Voltar</button><button class="g-btn g-btn-go" data-next>Próximo</button></div></div>`, (m, close) => {
      m.classList.add("is-sheet", "is-full");
      const draw = () => {
        U.$(".v-wiz-steps", m).innerHTML = PAGES.map((p, i) => `<button type="button" class="${i === st.page ? "on" : i < st.page ? "ok" : ""}" data-pg="${i}"><b>${i + 1}</b><span>${p}</span></button>`).join("");
        U.$("[data-prev]", m).innerHTML = preview();
        U.$(".v-wiz-body", m).innerHTML = page();
        U.$("[data-back]", m).style.visibility = st.page ? "visible" : "hidden";
        U.$("[data-next]", m).innerHTML = st.page === 3 ? `<i data-lucide="swords"></i> ${b0 ? "Salvar" : "Invocar vilão"}` : "Próximo";
        U.icons(m); bind();
      };
      const bind = () => {
        U.$$("[data-pg]", m).forEach(x => x.onclick = () => { read(m); if (+x.dataset.pg > 0 && !st.title) return U.toast("Escreva primeiro o que você quer fazer."); st.page = +x.dataset.pg; draw(); });
        U.$$("[data-cat]", m).forEach(x => x.onclick = () => { read(m); st.cat = x.dataset.cat; const s = window.Academy && Academy.suggest(st.cat, st.title); if (s) { st.tech = s.tech; if (!st.steps.length) st.steps = s.steps; if (s.mode && !b0) st.mode = s.mode; } sfx("click"); draw(); });
        U.$$("[data-tech]", m).forEach(x => x.onclick = () => window.Academy && Academy.open(x.dataset.tech));
        const sg = U.$("#wSug", m); if (sg) sg.onclick = () => { const s = window.Academy && Academy.suggest(st.cat || "outro", st.title); if (s) { st.steps = s.steps; st.tech = st.tech || s.tech; draw(); } };
        const ta = U.$("#wS", m); if (ta) ta.oninput = () => { read(m); U.$("#wN", m).textContent = st.steps.length; U.$("[data-prev]", m).innerHTML = preview(); };
        U.$$("[data-days]", m).forEach(x => x.onclick = () => { st.due = x.dataset.days === "" ? "" : addDays(dk(Date.now()), +x.dataset.days); U.$("#wD", m).value = st.due; });
        App.bindPills(m, (k, v) => { read(m); if (k === "mode") { st.mode = v; U.$("#wMd", m).textContent = MODES[v].d; } if (k === "tier") st.tier = v; U.$("[data-prev]", m).innerHTML = preview(); });
        U.$$("[data-kind]", m).forEach(x => x.onclick = () => { st.kind = x.dataset.kind; U.$$("[data-kind]", m).forEach(y => y.classList.toggle("active", y === x)); U.$("[data-prev]", m).innerHTML = preview(); const bn = U.$("#wB", m); if (bn) bn.placeholder = suggestName(); sfx("click"); });
        const wc = U.$("#wC", m); if (wc) wc.oninput = () => { st.color = wc.value; U.$("[data-prev]", m).innerHTML = preview(); };
        const wt = U.$("#wT", m); if (wt) { wt.oninput = () => { st.title = wt.value; }; setTimeout(() => !st.title && wt.focus(), 60); }
      };
      U.$("[data-x]", m).onclick = close;
      U.$("[data-back]", m).onclick = () => { read(m); st.page = Math.max(0, st.page - 1); draw(); };
      U.$("[data-next]", m).onclick = () => {
        read(m);
        if (!st.title) return U.toast("Escreva o que você quer memorizar ou concluir.");
        if (st.page < 3) { st.page++; draw(); return; }
        const name = st.name || suggestName();
        if (b0 && t0) {
          const old = t0.steps;
          t0.title = st.title; t0.area = st.area; t0.due = st.due; t0.at = st.at; t0.tech = st.tech;
          t0.steps = st.steps.map(s => ({ t: s, done: !!(old.find(o => o.t === s) || {}).done }));
          const tier = tierNow(); Object.assign(b0, { name, kind: st.kind, color: st.color, area: st.area, date: st.due, tech: st.tech, cfg: { mode: st.mode } });
          if (tier !== b0.tier) { const lost = b0.maxHp - b0.hp; b0.tier = tier; b0.maxHp = TIERS[tier].hp; b0.hp = Math.max(1, b0.maxHp - lost); b0.moves = defMoves(tier); b0.atk = TIERS[tier].atk; }
          save(); close(); sfx("ok"); rerender(); return;
        }
        const r = createMission({ title: st.title, steps: st.steps, due: st.due, at: st.at, tier: st.tier, mode: st.mode, name, kind: st.kind, color: st.color, tech: st.tech, area: st.area });
        close(); sfx("nivel"); summon(r.b);
      };
      const del = U.$("[data-del]", m);
      if (del) del.onclick = () => { if (!del.dataset.sure) { del.dataset.sure = 1; del.textContent = "Confirmar exclusão"; return; } q.tasks = q.tasks.filter(x => x.id !== b0.taskId); q.bosses = q.bosses.filter(x => x.id !== b0.id); save(); close(); rerender(); };
      draw();
    });
  }
  function summon(b) {
    const t = missionOf(b);
    App.modal(`<div class="g-cele v-summon"><div class="v-summon-mon" style="--bc:${b.color}">${Avatar.boss(b, { state: "rage" })}</div><h2>${U.esc(b.name)} apareceu!</h2>
      <p class="muted">Missão: <b>${U.esc(t.title)}</b>. ${t.steps.length ? `${t.steps.length} etapa${t.steps.length > 1 ? "s" : ""} até o fatality.` : "Conclua para dar o golpe final."}${t.due ? ` Prazo: ${t.due.split("-").reverse().join("/")}.` : ""}</p>
      <p class="v-summon-mode">${U.esc(MODES[(b.cfg || {}).mode || "normal"].d)}</p>
      <div class="row" style="gap:8px;justify-content:center;flex-wrap:wrap">${b.tech && techName(b.tech) ? `<button class="g-btn g-btn-soft" data-tech>${Art.icon("book")} Como fazer</button>` : ""}<button class="g-btn g-btn-go" data-x><i data-lucide="swords"></i> Para a batalha</button></div></div>`, (m, close) => {
      const tb = m.querySelector("[data-tech]"); if (tb) tb.onclick = () => { close(); Academy.open(b.tech); };
      m.querySelector("[data-x]").onclick = () => { close(); App.go("quest", { tab: "missoes" }); };
    });
  }

  /* Aba Missões: missões-vilão no topo, depois hábitos e vilões clássicos */
  function missionCard(b) {
    const t = missionOf(b), q = Q(); if (!t) return "";
    const pct = b.hp / b.maxHp, n = t.steps.length, done = t.steps.filter(s => s.done).length, dd = daysTo(t.due), M = MODES[(b.cfg || {}).mode] || MODES.normal;
    const idle = Math.max(0, Math.round((dayStart(dk(Date.now())) - dayStart(dk(b.lastHit || t.created))) / DAY));
    const regenIn = Math.max(0, M.every - idle), nextDmg = Math.round(b.hp / (Math.max(0, n - done) + 1));
    return `<section class="g-panel v-mis${b.defeated ? " defeated" : ""}${pct <= 0.25 && !b.defeated ? " v-final" : ""}" style="--bc:${b.color}" data-mis="${b.id}">
      <div class="v-mis-top"><div class="v-mis-art" style="--vsc:${vScale(b)}">${Avatar.boss(b, { state: b.defeated ? "dead" : (b.rage || 0) >= 3 ? "rage" : "idle" })}<span class="v-badge" style="--tc:${TIERS[b.tier].c}">Nv ${b.lvl}${vStars(b) ? " " + vStars(b) : ""}</span></div>
        <div class="v-mis-info"><small class="v-mis-kicker">${U.esc(b.name)}</small><b>${U.esc(t.title)}</b>
          <div class="g-bar g-bar-boss"><i style="width:${pct * 100}%"></i><span>${b.hp}/${b.maxHp}</span></div>
          <div class="v-mis-meta">${t.due ? `<span class="${dd < 0 ? "bad" : dd <= 1 ? "warn" : ""}">${Art.icon("torch")}${dd < 0 ? "prazo vencido" : dd === 0 ? "prazo hoje" : dd === 1 ? "amanhã" : dd + " dias"}</span>` : `<span>${Art.icon("torch")}sem prazo</span>`}<span>${M.n}</span>${!b.defeated ? `<span class="${regenIn <= 0 ? "bad" : ""}">${regenIn <= 0 ? "regenerando" : `regenera em ${regenIn}d se parar`}</span>` : ""}${b.tech && techName(b.tech) ? `<button type="button" class="v-link" data-tech="${b.tech}">${U.esc(techName(b.tech))}</button>` : ""}</div></div></div>
      ${n ? `<div class="v-mis-prog"><i style="width:${done / n * 100}%"></i></div><ol class="v-mis-steps">${t.steps.map((s, i) => `<li class="${s.done ? "ok" : ""}"><button type="button" data-mstep="${i}" ${s.done || b.defeated ? "disabled" : ""}><i data-lucide="${s.done ? "check" : "circle"}"></i></button><span>${U.esc(s.t)}</span>${!s.done && !b.defeated && i === t.steps.findIndex(x => !x.done) ? `<em>−${nextDmg}${i === n - 1 ? " · fatality" : ""}</em>` : ""}</li>`).join("")}</ol>` : ""}
      <div class="v-mis-act">${!b.defeated ? `<button class="g-btn g-btn-go g-btn-sm" data-fatal><i data-lucide="swords"></i> ${done === n || !n ? "Fatality" : "Concluir tudo"}</button><button class="g-btn g-btn-soft g-btn-sm" data-focus><i data-lucide="timer"></i> Foco</button>` : `<small>Derrotado em ${new Date(b.defeated).toLocaleDateString("pt-BR")}</small>`}<button class="g-btn g-btn-soft g-btn-sm" data-medit aria-label="Editar"><i data-lucide="pencil"></i></button></div>
      ${b.log.length ? `<details class="v-log"><summary>Últimas ações do vilão</summary><ul>${b.log.slice(0, 5).map(l => `<li>${U.esc(l.t)}</li>`).join("")}</ul></details>` : ""}</section>`;
  }
  function tabMissions(body) {
    const q = Q(), live = fusedBosses().filter(b => !b.defeated && missionOf(b)), dead = fusedBosses().filter(b => b.defeated && missionOf(b));
    body.innerHTML = `<div class="g-head"><p><b>Cada missão é um vilão.</b> Etapas concluídas tiram vida dele; concluir a missão é o <b>fatality</b>. Se a missão fica parada, ele se regenera e ataca. Perto do prazo, ataca mais.</p>
      <div class="row" style="gap:8px;flex-wrap:wrap"><button class="g-btn g-btn-go" id="mNew"><i data-lucide="plus"></i> Nova missão-vilão</button><button class="g-btn g-btn-soft" id="mHab"><i data-lucide="repeat"></i> Hábito diário</button></div></div>
      ${live.length ? `<div class="v-mis-list">${live.sort((a, b) => (daysTo(missionOf(a).due) ?? 999) - (daysTo(missionOf(b).due) ?? 999)).map(missionCard).join("")}</div>` : `<section class="g-panel v-empty">${Avatar.boss({ kind: "hydra" }, { state: "idle" })}<b>Nenhuma missão-vilão ativa</b><p class="muted">Diga o que quer memorizar ou concluir, divida em etapas e escolha o prazo. O vilão nasce da missão.</p></section>`}
      <div id="mHabits"></div><div id="mClassic"></div>
      ${dead.length ? `<details class="g-panel g-group"><summary><b>Derrotados (${dead.length})</b></summary><div class="v-mis-list">${dead.slice(-12).reverse().map(missionCard).join("")}</div></details>` : ""}`;
    U.$("#mNew", body).onclick = () => newMission();
    U.$("#mHab", body).onclick = () => editTask(null);
    U.$$("[data-mis]", body).forEach(card => {
      const b = q.bosses.find(x => x.id === card.dataset.mis), t = missionOf(b);
      U.$$("[data-mstep]", card).forEach(x => x.onclick = () => {
        const i = +x.dataset.mstep; if (!t.steps[i] || t.steps[i].done) return;
        const art = U.$(".v-mis-art", card), before = b.hp;
        completeStep(t.id, i);
        if (!t.done) { art.classList.remove("v-hit"); void art.offsetWidth; art.classList.add("v-hit"); const r = art.getBoundingClientRect(); floatText(r.left + r.width / 2, r.top + 10, `−${before - b.hp}`, "g-float-dmg"); sfx("golpe"); q.vfx = (q.vfx || []).filter(e => !(e.b === b.id && e.k === "hit")); save(); setTimeout(rerender, 650); }
      });
      const fa = U.$("[data-fatal]", card); if (fa) fa.onclick = () => { const r = complete(t.id); if (r) { rerender(); } };
      const fo = U.$("[data-focus]", card); if (fo) fo.onclick = () => focusMode(t.id);
      U.$("[data-medit]", card).onclick = () => newMission(b.id);
      U.$$("[data-tech]", card).forEach(x => x.onclick = () => Academy.open(x.dataset.tech));
    });
    // hábitos (diárias/semanais e missões avulsas) reaproveitam o mural
    const hab = U.$("#mHabits", body), keep = q.tasks.filter(t => !t.fused);
    if (keep.length) { const box = document.createElement("div"); tabBoard(box); const head = box.querySelector(".g-head"); if (head) head.innerHTML = `<p><b>Hábitos e tarefas avulsas.</b> Diárias não feitas tiram vida no dia seguinte e alimentam o vilão da área.</p>`; hab.append(...box.childNodes); }
    const classic = q.bosses.filter(b => !b.taskId);
    if (classic.length) { const box = document.createElement("div"); tabBosses(box); const head = box.querySelector(".g-head"); if (head) head.innerHTML = `<p><b>Vilões clássicos</b> (criados antes da v10): continuam valendo pela área.</p>`; U.$("#mClassic", body).append(...box.childNodes); }
  }

  /* ---------- Reflexo ---------- */
  function tabReflex(body) {
    const q = Q(), live = q.errors.filter(e => !e.absorbed), due = dueErrors(), done = q.errors.filter(e => e.absorbed);
    const armor = live.reduce((a, e) => a + e.hp, 0), maxArmor = Math.max(1, live.length * 3);
    const flags = Object.keys(Store.s.flags || {}).length;
    const slow = Store.codes.filter(c => { const m = Store.codeMedian && Store.codeMedian(c); return m != null && m > Store.s.settings.targetMs * 1.6; }).length;
    const byPat = Object.keys(PATTERNS).map(k => [k, live.filter(e => e.pattern === k).length]).filter(x => x[1]);
    const lateN = live.filter(e => e.due < Date.now() - DAY).length;
    const line = reflexLine(live.length ? (due.length ? "due" : "idle") : "none");
    body.innerHTML = `
      <section class="g-panel g-reflex-top">
        <div class="g-reflex-art"><div class="g-mirror">${Avatar.svg(q.hero, { mirror: true, noBg: true, cracks: Math.round((done.length / Math.max(1, q.errors.length)) * 6), pose: due.length ? "attack" : "idle" })}</div>${line ? `<div class="g-speech">${U.esc(line)}</div>` : ""}</div>
        <div class="g-reflex-info">
          <b>Reflexo de ${U.esc(q.hero.name)}</b>
          <small class="muted">Um espelho das suas falhas. Cada acerto espaçado (1, 3, 7 e 14 dias) arranca um pedaço da armadura dele. Revisões atrasadas enfurecem o Guardião do Esquecimento.</small>
          <div class="g-bar g-bar-dark"><i style="width:${(armor / maxArmor) * 100}%"></i><span>Armadura ${armor}/${maxArmor}</span></div>
          ${lateN ? `<div class="g-banner g-banner-bad"><i data-lucide="alarm-clock"></i><span>${lateN} revisão${lateN > 1 ? "ões" : ""} atrasada${lateN > 1 ? "s" : ""}: amanhã os chefes ficam mais fortes.</span></div>` : ""}
          <div class="g-chips-row">${byPat.map(([k, n]) => `<span class="g-chip" title="${U.esc(PATTERNS[k].fala)}">${PATTERNS[k].n}: ${n}</span>`).join("")}${flags || slow ? `<span class="g-chip g-chip-warn" title="Do Dojo">Lacaios do Esquecimento: ${flags} códigos fracos · ${slow} lentos</span>` : ""}</div>
          <div class="row" style="gap:8px;flex-wrap:wrap;margin-top:8px"><button class="g-btn g-btn-go" id="rDuel" ${due.length ? "" : "disabled"}><i data-lucide="swords"></i> Duelar (${due.length})</button><button class="g-btn g-btn-soft" id="rAdd"><i data-lucide="plus"></i> Registrar erro</button>${flags || slow ? `<button class="g-btn g-btn-soft" id="rDojo"><i data-lucide="timer"></i> Caçar lacaios no Dojo</button>` : ""}</div>
        </div>
      </section>
      <section class="g-panel"><div class="g-sub-h">Golpes ativos do Reflexo (${live.length})</div>
        ${live.length ? live.sort((a, b) => a.due - b.due).map(e => `<div class="g-row"><span class="g-pips">${"<i></i>".repeat(e.hp)}${"<s></s>".repeat(3 - e.hp)}</span><div class="g-row-main"><b>${U.esc(e.subject)}: ${U.esc(e.q)}</b><small>${PATTERNS[e.pattern]?.n || ""} · ${e.due <= Date.now() ? (e.due < Date.now() - DAY ? "ATRASADO" : "duelo disponível") : "próximo duelo " + new Date(e.due).toLocaleDateString("pt-BR")} · ${e.hits}✓ ${e.miss}✗</small></div><button class="icon-btn" data-edel="${e.id}" aria-label="Excluir"><i data-lucide="trash-2"></i></button></div>`).join("") : `<div class="g-empty">Errou uma questão? Registre aqui: o Reflexo vai te cobrar em 1, 3, 7 e 14 dias (prática de recuperação).</div>`}
      </section>
      ${done.length ? `<section class="g-panel"><div class="g-sub-h">Habilidades tomadas do Reflexo (${done.length})</div><div class="g-chips-row">${done.map(e => `<span class="g-chip g-chip-ok"><i data-lucide="shield-check"></i>${U.esc(e.subject)} — ${U.esc(e.q.slice(0, 40))}</span>`).join("")}</div></section>` : ""}`;
    U.$("#rAdd", body).onclick = addErrorModal;
    if (U.$("#rDojo", body)) U.$("#rDojo", body).onclick = () => App.go("numbers");
    U.$("#rDuel", body).onclick = () => duel(due.map(e => e.id));
    U.$$("[data-edel]", body).forEach(b => b.onclick = () => { if (b.dataset.sure) { q.errors = q.errors.filter(e => e.id !== b.dataset.edel); save(); rerender(); } else { b.dataset.sure = 1; b.style.color = "var(--danger)"; U.toast("Toque de novo para excluir."); } });
  }
  function addErrorModal() {
    App.modal(`<h3>Registrar erro no Reflexo</h3>
      <div class="field"><label>Matéria / assunto</label><input id="eS" placeholder="Ex.: Português — crase" list="eSubj"><datalist id="eSubj">${["Português — crase", "Português — regência", "Penal Militar", "Teoria do crime", "Física", "Química", "Constitucional", "Administrativo"].map(s => `<option value="${s}">`).join("")}</datalist></div>
      <div class="field"><label>Pergunta / o que errei</label><textarea id="eQ" rows="2" placeholder="Ex.: Crase antes de nome de cidade?"></textarea></div>
      <div class="field"><label>Resposta certa / regra</label><textarea id="eA" rows="2" placeholder="Ex.: Só se a cidade vier determinada (vou à Roma antiga)."></textarea></div>
      <div class="field"><label>Padrão da falha</label>${App.pills("pat", Object.entries(PATTERNS).map(([k, p]) => [k, p.n]), "confusao")}</div>
      <div class="row" style="gap:8px;justify-content:flex-end"><button class="btn" data-x>Cancelar</button><button class="g-btn g-btn-go" data-ok>Registrar</button></div>`, (m, close) => {
      let pat = "confusao"; App.bindPills(m, (k, v) => pat = v);
      m.querySelector("[data-x]").onclick = close;
      m.querySelector("[data-ok]").onclick = () => {
        const qq = U.$("#eQ", m).value.trim(); if (!qq) return U.toast("Descreva o erro.");
        addError({ subject: U.$("#eS", m).value.trim() || "Geral", q: qq, a: U.$("#eA", m).value.trim(), pattern: pat });
        award("reflexo-add", "Erro registrado (coragem!)", 4, 1);
        close(); sfx("ok"); rerender();
      };
    });
  }
  function duel(ids) {
    let i = 0, wins = 0;
    const step = (m, close) => {
      const e = Q().errors.find(x => x.id === ids[i]);
      if (!e) {
        m.innerHTML = `<div class="g-cele"><div class="g-cele-duo"><div class="g-cele-hero">${heroArt({ pose: wins ? "win" : "sad", noBg: true })}</div><div class="g-cele-hero">${Avatar.svg(Q().hero, { mirror: true, noBg: true, cracks: wins, pose: wins ? "hurt" : "win" })}</div></div><h2>Duelo encerrado</h2><p class="g-cele-gain">${wins}/${ids.length} golpes acertados no Reflexo</p>${reflexLine("win") ? `<div class="g-speech">${U.esc(reflexLine("win"))}</div>` : ""}<button class="g-btn g-btn-go" data-x>Fechar</button></div>`;
        m.querySelector("[data-x]").onclick = () => { close(); rerender(); }; if (wins) fx(); return;
      }
      m.innerHTML = `<div class="between"><small class="muted">Duelo ${i + 1}/${ids.length} · ${U.esc(PATTERNS[e.pattern]?.n || "")}</small><button class="icon-btn" data-x><i data-lucide="x"></i></button></div>
        <div class="g-duel"><div class="g-duel-av" id="dHero">${heroArt({ noBg: true })}</div><div class="g-duel-vs">VS</div><div class="g-duel-av" id="dMirror">${Avatar.svg(Q().hero, { mirror: true, noBg: true, cracks: 3 - e.hp })}</div></div>
        <div class="g-duel-q"><small>${U.esc(e.subject)}</small><h3>${U.esc(e.q)}</h3></div>
        <div class="field"><label>Responda sem consultar</label><textarea id="dA" rows="2" placeholder="Sua resposta…"></textarea></div>
        <div id="dRev" hidden class="g-reveal"><small>Resposta registrada</small><b>${U.esc(e.a || "(sem resposta registrada — confira no seu caderno)")}</b></div>
        <div class="row" style="gap:8px;justify-content:center;margin-top:10px" id="dBtns"><button class="g-btn g-btn-go" data-rev><i data-lucide="eye"></i> Conferir</button></div>`;
      U.icons(m);
      m.querySelector("[data-x]").onclick = () => { close(); rerender(); };
      m.querySelector("[data-rev]").onclick = () => {
        U.$("#dRev", m).hidden = false;
        const sim = e.a ? U.similar(U.$("#dA", m).value, e.a) : 0;
        U.$("#dBtns", m).innerHTML = `${sim >= 0.6 ? `<small class="muted" style="width:100%;text-align:center">Parecido com a resposta (${Math.round(sim * 100)}%)</small>` : ""}<button class="g-btn g-btn-bad" data-no><i data-lucide="x"></i> Errei</button><button class="g-btn g-btn-go" data-yes><i data-lucide="check"></i> Acertei</button>`;
        U.icons(m);
        const next = () => { i++; step(m, close); };
        m.querySelector("[data-no]").onclick = () => {
          duelResult(e.id, false); sfx("erro");
          U.$("#dHero", m).innerHTML = heroArt({ noBg: true, pose: "hurt" });
          U.$("#dMirror", m).innerHTML = Avatar.svg(Q().hero, { mirror: true, noBg: true, pose: "attack" });
          shake(m); const t = reflexLine("miss"); if (t) U.toast(t);
          setTimeout(next, 900);
        };
        m.querySelector("[data-yes]").onclick = () => {
          duelResult(e.id, true); sfx("corte"); wins++;
          U.$("#dHero", m).innerHTML = heroArt({ noBg: true, pose: "attack" });
          setTimeout(() => { sfx("golpe"); const mm = U.$("#dMirror", m); if (mm) { mm.innerHTML = Avatar.svg(Q().hero, { mirror: true, noBg: true, pose: "hurt", cracks: 3 - e.hp + 1 }); const r = mm.getBoundingClientRect(); floatText(r.left + r.width / 2, r.top + 10, "−1", "g-float-dmg"); } }, 220);
          setTimeout(next, 900);
        };
      };
    };
    App.modal("", (m, close) => step(m, close));
  }

  /* ---------- Liga + rivais ---------- */
  function tabLeague(body) {
    const q = Q(), tbl = leagueTable(), lg = LEAGUES[q.league.tier], ws = weekStart(Date.now()), end = ws + 7 * DAY;
    const rs = rivals();
    body.innerHTML = `
      <section class="g-panel g-league" style="--lc:${lg[1]}">
        <div class="g-league-h"><div class="g-league-gem">${Avatar.prop("coin")}</div><div><b>Liga ${lg[0]}</b><small>Top 3 sobem · 7º e 8º descem · termina em <span data-left="${end}">${fmtLeft(end - Date.now())}</span></small></div></div>
        <div class="g-tiers">${LEAGUES.map((l, i) => `<span class="${i === q.league.tier ? "on" : i < q.league.tier ? "past" : ""}" style="--lc:${l[1]}" title="${l[0]}"></span>`).join("")}</div>
        <ol class="g-table">${tbl.map((p, i) => `<li class="${p.me ? "me" : ""}${i < 3 ? " up" : i >= 6 ? " down" : ""}"><span class="g-pos">${i + 1}</span><span class="g-face">${p.me ? heroArt({ noBg: true }) : Avatar.avatarFace(p.seed)}</span><b>${U.esc(p.name)}${p.me ? " (você)" : ""}</b><em>${p.xp} XP</em></li>${i === 2 ? `<li class="g-cut up">zona de promoção ↑</li>` : i === 5 ? `<li class="g-cut down">zona de rebaixamento ↓</li>` : ""}`).join("")}</ol>
        <p class="g-mini">Seu XP da semana conta aqui. Prêmios na segunda-feira: 1º Baú Ômega · 2º–3º Baú de ouro · 4º–5º Baú de prata.</p>
      </section>
      <div class="g-sub-h" style="margin-top:6px">Rivais da semana</div>
      <div class="g-rivals">${rs.map(r => {
        const max = Math.max(r.goal, r.me, r.rival, 1), ahead = r.me >= r.rival;
        return `<section class="g-panel g-rival-card"><div class="g-rival-av${r.ghost ? " ghost" : ""}">${r.ghost ? Avatar.svg(Q().hero, { ghost: true, noBg: true }) : Avatar.rival(r.id)}</div><div class="g-rival-main">
          <b>${r.name}</b><small class="muted">${r.what} · meta ${Math.round(r.goal)} ${r.unit}</small><small class="g-rival-line">“${U.esc(r.line)}”</small>
          <div class="g-vs"><span>Você</span><div class="g-bar g-bar-me"><i style="width:${(r.me / max) * 100}%"></i></div><b>${Math.round(r.me)}</b></div>
          <div class="g-vs"><span>${r.ghost ? "Fantasma" : "Rival"}</span><div class="g-bar g-bar-rival"><i style="width:${(r.rival / max) * 100}%"></i></div><b>${Math.round(r.rival)}</b></div>
          <span class="g-tag ${ahead ? "g-tag-ok" : "g-tag-warn"}">${ahead ? "Você está na frente" : `Faltam ${Math.ceil(r.rival - r.me)} ${r.unit}`}</span></div></section>`;
      }).join("")}</div>`;
  }

  /* ---------- Loja ---------- */
  function tabShop(body) {
    const q = Q();
    const recent = q.ledger.filter(e => (e.kind === "buy" || e.kind === "consumable") && !e.rev).slice(-6).reverse();
    const pact = q.pact;
    body.innerHTML = `
      <section class="g-panel"><div class="g-sub-h">Itens de jogo</div><div class="g-shop">${Object.entries(CONSUMABLES).map(([k, c]) => `<div class="g-shop-i"><div class="g-shop-art">${Avatar.prop(c.img)}<b class="g-own">${q.inv[k] || 0}</b></div><b>${c.n}</b><small>${c.d}</small><button class="g-btn g-btn-go g-btn-sm" data-cons="${k}" ${q.coins < c.price || (k === "escudo" && q.inv.escudo >= 3) ? "disabled" : ""}><img src="${Avatar.propUrl("coin")}" alt=""> ${c.price}</button></div>`).join("")}</div></section>
      <section class="g-panel g-pact"><div class="g-sub-h"><i data-lucide="handshake"></i> Pacto (aposta com você mesmo)</div>
        ${pact && pact.status === "active" ? `<p>Pacto de <b>${pact.days} dias</b> em andamento: <b>${pact.count}/${pact.days}</b>. Aposta: ${pact.stake} ${U.esc(cur())} → prêmio ${Math.round(pact.stake * PACT_MULT[pact.days])}. Escudos não salvam pactos.</p><div class="g-bar g-bar-ch"><i style="width:${pact.count / pact.days * 100}%"></i></div>`
        : `<p class="muted">Aposte moedas que você vai bater a meta diária (${q.settings.goal} XP) todos os dias. Cumpriu: recebe multiplicado. Falhou um dia: perde a aposta. Opcional — só entra quem quer.</p><div class="row" style="gap:8px;flex-wrap:wrap">${[[7, 50], [14, 100], [30, 200]].map(([d, s]) => `<button class="g-btn g-btn-warn" data-pact="${d}|${s}" ${q.coins < s ? "disabled" : ""}>${d} dias · aposta ${s} → ${Math.round(s * PACT_MULT[d])}</button>`).join("")}</div>${pact ? `<small class="muted">Último pacto: ${pact.status === "won" ? "cumprido" : "perdido"}.</small>` : ""}`}
      </section>
      <div class="g-head"><p>Recompensas da vida real, com preços escolhidos por você.</p><button class="g-btn g-btn-soft" id="sNew"><i data-lucide="plus"></i> Nova recompensa</button></div>
      <div class="g-shop">${q.shop.map(s => `<div class="g-shop-i g-reward-card"><div class="g-shop-art g-shop-ic"><i data-lucide="${U.esc(s.icon || "gift")}"></i></div><b>${U.esc(s.title)}</b><div class="g-bar g-bar-ch"><i style="width:${Math.min(100, q.coins / s.price * 100)}%"></i></div><div class="row" style="gap:6px;justify-content:center"><button class="g-btn g-btn-go g-btn-sm" data-buy="${s.id}" ${q.coins < s.price ? "disabled" : ""}><img src="${Avatar.propUrl("coin")}" alt=""> ${s.price}</button><button class="icon-btn" data-sedit="${s.id}"><i data-lucide="pencil"></i></button></div></div>`).join("")}</div>
      ${recent.length ? `<section class="g-panel"><div class="g-sub-h">Compras recentes</div>${recent.map(e => `<div class="g-row"><i data-lucide="gift"></i><div class="g-row-main"><b>${U.esc(e.label)}</b><small>${new Date(e.ts).toLocaleString("pt-BR")} · ${e.coins} ${U.esc(cur())}</small></div><button class="g-btn g-btn-soft g-btn-sm" data-ref="${e.id}"><i data-lucide="undo-2"></i> Devolver</button></div>`).join("")}</section>` : ""}`;
    U.$("#sNew", body).onclick = () => editReward(null);
    U.$$("[data-sedit]", body).forEach(b => b.onclick = () => editReward(b.dataset.sedit));
    U.$$("[data-cons]", body).forEach(b => b.onclick = () => { const k = b.dataset.cons, c = CONSUMABLES[k]; if (q.coins < c.price) return; q.inv[k] = (q.inv[k] || 0) + 1; award("consumable", "Loja: " + c.n, 0, -c.price, { cons: k }); sfx("moedas"); U.toast(`${c.n} comprado.`); rerender(); });
    U.$$("[data-pact]", body).forEach(b => b.onclick = () => { const [d, s] = b.dataset.pact.split("|").map(Number); startPact(d, s); });
    U.$$("[data-buy]", body).forEach(b => b.onclick = () => {
      const s = q.shop.find(x => x.id === b.dataset.buy); if (!s || q.coins < s.price) return;
      q.stats.buys++; award("buy", s.title, 0, -s.price); sfx("moedas"); fx();
      U.toast(`Resgatado: ${s.title}. Aproveite sem culpa!`); rerender();
    });
    U.$$("[data-ref]", body).forEach(b => b.onclick = () => { if (reverse(b.dataset.ref)) { U.toast("Devolvido."); rerender(); } });
  }
  function editReward(id) {
    const q = Q(); const s = id ? q.shop.find(x => x.id === id) : null;
    const v = s || { title: "", price: 50, icon: "gift" };
    const ICONS = ["gift", "gamepad-2", "tv", "pizza", "coffee", "sun", "book-marked", "music", "ice-cream-cone", "shopping-bag", "bed", "plane"];
    App.modal(`<h3>${s ? "Editar" : "Nova"} recompensa</h3>
      <div class="field"><label>Recompensa</label><input id="rT" value="${U.esc(v.title)}" placeholder="Ex.: Pedir um açaí"></div>
      <div class="field"><label>Preço (${U.esc(cur())})</label><input id="rP" type="number" min="1" value="${v.price}"></div>
      <div class="field"><label>Ícone</label><div class="g-icon-pick">${ICONS.map(ic => `<button class="icon-btn${ic === v.icon ? " active" : ""}" data-ic="${ic}"><i data-lucide="${ic}"></i></button>`).join("")}</div></div>
      <div class="between">${s ? `<button class="btn btn-danger" data-del><i data-lucide="trash-2"></i></button>` : "<span></span>"}<div class="row" style="gap:8px"><button class="btn" data-x>Cancelar</button><button class="g-btn g-btn-go" data-ok>Salvar</button></div></div>`, (m, close) => {
      let icon = v.icon;
      U.$$("[data-ic]", m).forEach(b => b.onclick = () => { icon = b.dataset.ic; U.$$("[data-ic]", m).forEach(x => x.classList.toggle("active", x === b)); });
      m.querySelector("[data-x]").onclick = close;
      const del = m.querySelector("[data-del]"); if (del) del.onclick = () => { q.shop = q.shop.filter(x => x.id !== id); save(); close(); rerender(); };
      m.querySelector("[data-ok]").onclick = () => {
        const title = U.$("#rT", m).value.trim(); if (!title) return U.toast("Dê um nome.");
        const o = { title, price: Math.max(1, Math.round(+U.$("#rP", m).value || 1)), icon };
        if (s) Object.assign(s, o); else q.shop.push({ id: uid(), ...o });
        save(); close(); rerender();
      };
    });
  }

  /* ---------- Diário ---------- */
  function tabLog(body) {
    const q = Q();
    const L = q.ledger.slice(-80).reverse();
    const K = { task: "check-circle-2", step: "footprints", dojo: "brain", boss: "skull", buy: "gift", item: "shirt", drop: "package-open", chest: "package-open", reflexo: "scan-face", "reflexo-add": "scan-face", round: "layers", rival: "users", focus: "timer", penal: "heart-crack", pact: "handshake", consumable: "flask-conical", flash: "zap", bomba: "bomb" };
    const days = Array.from({ length: 28 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - 27 + i); const k = dk(d.getTime()); return [k, q.days[k] || 0, d, q.frozen[k]]; });
    const maxD = Math.max(1, ...days.map(x => x[1]));
    body.innerHTML = `
      <section class="g-panel"><div class="g-sub-h">Últimas 4 semanas <small class="muted">(meta: ${q.settings.goal} XP/dia)</small></div><div class="g-cal">${days.map(([k, v, d, fr]) => `<div class="g-cal-c${v >= q.settings.goal || (k < q.migratedAt && v > 0) ? " met" : ""}${fr ? " frozen" : ""}" title="${d.toLocaleDateString("pt-BR")}: ${v} XP${fr ? " (protegido)" : ""}" style="--a:${v ? 0.2 + (v / maxD) * 0.8 : 0}"><span>${d.getDate()}</span></div>`).join("")}</div>
        <div class="g-stats">${[["Missões", q.stats.tasks], ["Etapas", q.stats.steps], ["Treinos Dojo", q.stats.dojo], ["Acertos Reflexo", q.stats.fixed], ["Chefes", q.stats.bosses], ["Baús", q.stats.chests], ["Combo máx.", q.stats.comboMax], ["Nocautes", q.stats.ko]].map(([n, v]) => `<div><b>${v}</b><small>${n}</small></div>`).join("")}</div></section>
      <section class="g-panel"><div class="g-sub-h">Conquistas ${Object.keys(q.ach).filter(k => ACH.some(a => a.id === k)).length}/${ACH.length}</div><div class="g-ach">${ACH.map(a => `<div class="g-ach-i${q.ach[a.id] ? " on" : ""}" title="${U.esc(a.d)}"><span><i data-lucide="${a.icon}"></i></span><b>${a.n}</b><small>${a.d}</small></div>`).join("")}</div></section>
      <section class="g-panel"><div class="g-sub-h">Histórico de ganhos, gastos, punições e correções</div>
        ${L.length ? L.map(e => `<div class="g-row${e.rev ? " rev" : ""}${e.kind === "penal" ? " bad" : ""}"><i data-lucide="${K[e.kind] || "circle"}"></i><div class="g-row-main"><b>${U.esc(e.label)}</b><small>${new Date(e.ts).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}${e.xp ? ` · ${e.xp > 0 ? "+" : ""}${e.xp} XP` : ""}${e.coins ? ` · ${e.coins > 0 ? "+" : ""}${e.coins} ${U.esc(cur())}` : ""}${e.rev ? " · estornado" : ""}</small></div>${!e.rev && ["task", "step", "buy", "item", "dojo", "focus", "consumable"].includes(e.kind) ? `<button class="g-btn g-btn-soft g-btn-sm" data-rev="${e.id}" title="Estornar"><i data-lucide="undo-2"></i></button>` : ""}</div>`).join("") : `<div class="g-empty">Ainda nada por aqui. Conclua sua primeira missão!</div>`}</section>`;
    U.$$("[data-rev]", body).forEach(b => b.onclick = () => {
      if (!b.dataset.sure) { b.dataset.sure = 1; b.innerHTML = "Confirmar estorno"; return; }
      if (reverse(b.dataset.rev)) { U.toast("Estornado. O histórico foi preservado."); rerender(); }
    });
  }

  /* ---------- Ajustes ---------- */
  function tabSettings(body) {
    const q = Q(), st = q.settings;
    body.innerHTML = `<section class="g-panel">
      <div class="g-sub-h">Regras do jogo</div>
      <div class="field"><label>Meta diária de XP (mantém a ofensiva)</label>${App.pills("goal", [[20, "20 · leve"], [40, "40 · normal"], [80, "80 · sério"], [120, "120 · intenso"]], st.goal)}</div>
      <div class="field"><label>Punições</label>${App.pills("punish", [["leve", "Leve"], ["padrao", "Padrão"], ["hardcore", "Hardcore"]], st.punish)}<small class="muted">Leve: só vida (máx. −12/dia), nocaute sem perda. Padrão: até −25/dia; nocaute custa 15% das moedas. Hardcore: até −40/dia; nocaute custa 25% das moedas, o XP do nível e a ofensiva.</small></div>
      <div class="field"><label>Modo descanso (doença, viagem, folga planejada)</label>${App.pills("rest", [["0", "Desligado"], ["1", "Ligado: pausa punições e protege a ofensiva"]], st.rest ? "1" : "0")}</div>
      <div class="grid grid-2">
        <div class="field"><label>Nome da moeda</label><input id="aCur" value="${U.esc(st.currency)}" maxlength="16"></div>
        <div class="field"><label>XP para o nível 2</label><input id="aBase" type="number" min="30" step="10" value="${st.xpBase}"></div>
      </div>
      <div class="field"><label>Crescimento por nível</label>${App.pills("growth", [[1.1, "Suave"], [1.16, "Normal"], [1.25, "Desafiador"]], st.growth)}</div>
      <div class="field"><label>Missões por rodada</label>${App.pills("roundSize", [1, 3, 5, 7, 10].map(n => [n, String(n)]), st.roundSize)}</div>
      <div class="field"><label>Tom das falas do Reflexo</label>${App.pills("tone", [["acolhedor", "Acolhedor"], ["tatico", "Tático"], ["provocador", "Provocador"], ["silencio", "Silenciar"]], st.tone)}</div>
      <div class="field"><label>Treinos do Dojo rendem XP</label>${App.pills("dojoXp", [["1", "Sim"], ["0", "Não"]], st.dojoXp ? "1" : "0")}</div>
      <div class="field"><label>Sons</label>${App.pills("sound", [["1", "Ligados"], ["0", "Mudo"]], st.sound ? "1" : "0")}</div>
      <div class="field"><label>Confete</label>${App.pills("confetti", [["1", "Sim"], ["0", "Não"]], st.confetti ? "1" : "0")}</div>
      <p class="muted">XP base: Trivial 10 · Fácil 25 · Média 45 · Difícil 80. Multiplicadores: classe +15% · ofensiva ×1,1 (3 dias) até ×2 (100 dias) · combo até ×1,4 · hora dobrada ×2. Cada tarefa só premia uma vez por período; estornos preservam o histórico; os dados da Jornada entram no backup JSON do Dojo.</p>
      <div class="row" style="gap:8px;flex-wrap:wrap"><button class="btn" id="aExport"><i data-lucide="download"></i> Exportar só a Jornada</button><label class="btn" style="cursor:pointer"><i data-lucide="upload"></i> Importar Jornada<input type="file" id="aImport" accept=".json" hidden></label><button class="btn btn-danger" id="aReset"><i data-lucide="rotate-ccw"></i> Recomeçar a Jornada</button></div>
    </section>`;
    U.$("#aCur", body).onchange = e => { st.currency = e.target.value.trim() || "Ômegas"; save(); rerender(); };
    U.$("#aBase", body).onchange = e => { st.xpBase = Math.max(30, +e.target.value || 120); save(); rerender(); };
    App.bindPills(body, (k, v) => { if (["dojoXp", "sound", "confetti", "rest"].includes(k)) st[k] = v === "1"; else if (k === "tone" || k === "punish") st[k] = v; else st[k] = +v; save(); sfx("click"); if (k !== "tone") rerender(); });
    U.$("#aExport", body).onclick = () => U.download("jornada-omega-" + dk(Date.now()) + ".json", JSON.stringify(Q(), null, 2), "application/json");
    U.$("#aImport", body).onchange = e => {
      const f = e.target.files[0]; if (!f) return;
      f.text().then(txt => { try { const o = JSON.parse(txt); if (!o.hero || !o.tasks) throw 0; Store.s.quest = o; save(); U.toast("Jornada importada."); rerender(); } catch (er) { U.toast("Arquivo inválido."); } });
    };
    U.$("#aReset", body).onclick = e => { const b = e.currentTarget; if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = "Toque de novo: apaga XP, itens e missões"; return; } Store.s.quest = null; Q(); save(); rerender(); };
    const areaPanel = document.createElement("section");
    areaPanel.className = "g-panel"; areaPanel.style.marginTop = "12px";
    const AREA_NAMES = { "graduation-cap": "Estudo", target: "Alvo", "pen-tool": "Escrita", dumbbell: "Treino", brain: "Mente", house: "Casa", "heart-pulse": "Saúde", sparkles: "Pessoal" };
    const drawAreas = () => {
      areaPanel.innerHTML = `<div class="g-sub-h">Áreas da sua vida</div><p class="muted" style="margin:0 0 8px">Organizam missões e vilões. Renomeie, troque cor e ícone, crie ou remova.</p>
        ${q.areas.map((a, i) => `<div class="v-area" data-ai="${i}"><span class="v-area-ic" style="--c1:${a.c1}"><i data-lucide="${a.icon}"></i></span><input data-af="name" value="${U.esc(a.name)}" maxlength="24" aria-label="Nome da área"><select data-af="icon" aria-label="Ícone">${AREA_ICONS.map(ic => `<option value="${ic}" ${ic === a.icon ? "selected" : ""}>${AREA_NAMES[ic]}</option>`).join("")}</select><input data-af="c1" type="color" value="${a.c1}" aria-label="Cor"><button type="button" class="v-mdel" data-adel="${i}" aria-label="Remover área"><i data-lucide="trash-2"></i></button></div>`).join("")}
        <button class="btn btn-sm" id="aAdd"><i data-lucide="plus"></i> Nova área</button>`;
      U.icons(areaPanel);
      U.$$("[data-ai]", areaPanel).forEach(r => r.querySelectorAll("[data-af]").forEach(f => f.onchange = () => { const a = q.areas[+r.dataset.ai]; a[f.dataset.af] = f.dataset.af === "name" ? (f.value.trim() || a.name) : f.value; if (f.dataset.af === "c1") a.c2 = f.value + "99"; AREAS.splice(0, AREAS.length, ...q.areas); save(); if (f.dataset.af !== "name") drawAreas(); }));
      U.$$("[data-adel]", areaPanel).forEach(x => x.onclick = () => { if (q.areas.length <= 1) return U.toast("Mantenha pelo menos uma área."); const a = q.areas[+x.dataset.adel]; if (q.tasks.some(t => t.area === a.id && !t.archived) || q.bosses.some(b => b.area === a.id && !b.defeated)) return U.toast("Essa área ainda tem missões ou vilões ativos."); q.areas.splice(+x.dataset.adel, 1); AREAS.splice(0, AREAS.length, ...q.areas); save(); drawAreas(); });
      U.$("#aAdd", areaPanel).onclick = () => { q.areas.push({ id: "a" + uid(), name: "Nova área", icon: "sparkles", c1: "#0EA5E9", c2: "#7DD3FC" }); AREAS.splice(0, AREAS.length, ...q.areas); save(); drawAreas(); };
    };
    drawAreas(); body.appendChild(areaPanel);
  }

  /* ---------- Modais de eventos ---------- */
  function showReport() {
    const q = Q(), r = q.report; if (!r) return;
    r.seen = true; save();
    const lost = r.hp0 - r.hp1;
    App.modal(`<div class="g-report"><div class="g-cele-hero">${heroArt({ pose: r.ko ? "ko" : lost > 0 ? "hurt" : "idle", noBg: true })}</div>
      <h2>${r.ko ? "Nocaute!" : lost > 0 ? "Enquanto você esteve fora…" : "Relatório do dia"}</h2>
      ${lost > 0 || r.ko ? `<div class="g-bar g-bar-hp g-bar-anim" style="--from:${r.hp0}%;--to:${r.ko ? 0 : r.hp1}%"><i></i><span>Vida −${r.ko ? r.hp0 : lost}</span></div>` : ""}
      <ul>${r.items.map(i => `<li class="${i.bad ? "bad" : ""}"><i data-lucide="${i.ic}"></i><span>${U.esc(i.t)}</span></li>`).join("")}</ul>
      ${r.ko ? `<p class="g-ko-box">Você foi nocauteado: ${r.ko.lost ? `−${r.ko.lost} ${U.esc(cur())}` : "sem perda de moedas"}${r.ko.xpLost ? `, −${r.ko.xpLost} XP` : ""}. Voltou com 50 de vida. Levanta e bate de volta!</p>` : ""}
      <div class="row" style="gap:8px;justify-content:center;flex-wrap:wrap">${q.inv.pocao && q.hp < q.maxHp ? `<button class="g-btn g-btn-soft" data-pot>${Avatar.prop("pot2")} Usar poção</button>` : ""}<button class="g-btn g-btn-go" data-x>Revanche</button></div></div>`, (m, close) => {
      if (lost > 0 || r.ko) { sfx("dano"); setTimeout(() => sfx("perda"), 400); shake(m); }
      m.querySelector("[data-x]").onclick = () => { close(); rerender(); };
      const p = m.querySelector("[data-pot]"); if (p) p.onclick = () => { close(); useItem("pocao"); };
    });
  }
  function showLeagueResult() {
    const q = Q(), l = q.league.last; l.seen = true; save();
    const up = l.to > l.from, down = l.to < l.from;
    App.modal(`<div class="g-cele"><div class="g-cele-hero">${heroArt({ pose: up ? "win" : down ? "sad" : "idle", noBg: true })}</div><h2>${up ? "Promovido!" : down ? "Rebaixado…" : "Semana fechada"}</h2><p class="g-cele-gain">${l.rank}º lugar · ${l.xp} XP · Liga ${LEAGUES[l.to][0]}</p><p class="muted">${up ? "Nova liga, rivais mais fortes." : down ? "Os outros treinaram mais. Essa semana é a revanche." : "Mantenha o ritmo para subir."}</p><button class="g-btn g-btn-go" data-x>Ver a liga</button></div>`, (m, close) => { sfx(up ? "nivel" : down ? "perda" : "ok"); if (up) fx(true); m.querySelector("[data-x]").onclick = () => { close(); tab = "liga"; rerender(); }; });
  }
  function showStreakRepair() {
    const q = Q(), ls = q.lostStreak; ls.seen = true; save();
    const cost = Math.min(300, 30 + ls.len * 5);
    App.modal(`<div class="g-cele"><div class="g-cele-hero">${heroArt({ pose: "sad", noBg: true })}</div><h2>Ofensiva de ${ls.len} dias perdida</h2><p class="muted">Você pode reparar até <span data-left="${ls.exp}">${fmtLeft(ls.exp - Date.now())}</span> por ${cost} ${U.esc(cur())}.</p><div class="row" style="gap:8px;justify-content:center"><button class="btn" data-x>Deixar quebrar</button><button class="g-btn g-btn-warn" data-fix ${q.coins < cost ? "disabled" : ""}><i data-lucide="flame"></i> Reparar (${cost})</button></div></div>`, (m, close) => {
      sfx("perda");
      m.querySelector("[data-x]").onclick = () => { q.lostStreak = null; save(); close(); };
      m.querySelector("[data-fix]").onclick = () => { if (q.coins < cost) return; award("penal", `Reparo da ofensiva (${ls.len} dias)`, 0, -cost); q.frozen[ls.day] = 1; q.lostStreak = null; save(); close(); sfx("brilho"); fx(); U.toast("Ofensiva reparada!"); rerender(); };
    });
  }
  function createHero(done) {
    const q = Q(), h = q.hero; let cls = h.cls || "estrategista";
    App.modal(`<div class="v-sheet v-create"><div class="v-create-stage" style="background-image:url('${Avatar.sceneUrl("dojo")}')">${Avatar.hero(h, { noBg: true, pose: "walk" })}</div>
      <h2>Crie seu herói</h2><p class="muted">O Dojo começa do zero. Você monta o herói e depois cria suas missões, vilões, palácios e textos.</p>
      <div class="field"><label>Nome do herói</label><input id="cName" maxlength="24" placeholder="Como você quer ser chamado?" value="${U.esc(h.name)}"></div>
      <div class="field"><label>Classe</label>${App.pills("cls", Object.entries(CLASSES).map(([k, c]) => [k, c.name]), cls)}<small class="muted" id="cDesc">${U.esc(CLASSES[cls].desc)}</small></div>
      <button class="g-btn g-btn-go g-btn-lg" data-ok style="width:100%">Próximo: aparência</button></div>`, (m, close) => {
      m.classList.add("is-sheet", "is-full");
      App.bindPills(m, (k, val) => { cls = val; U.$("#cDesc", m).textContent = CLASSES[val].desc; });
      U.$("[data-ok]", m).onclick = () => { const n = U.$("#cName", m).value.trim(); if (!n) { U.toast("Dê um nome ao herói."); return U.$("#cName", m).focus(); } h.name = n; h.cls = cls; save(); close(); editLook(() => { if (!q.settings.onboarded) onboarding(); done && done(); }); };
      setTimeout(() => U.$("#cName", m).focus(), 80);
    });
  }
  function onboarding() {
    const q = Q(); q.settings.onboarded = true; save();
    App.modal(`<div class="g-cele"><div class="g-cele-hero">${heroArt({ pose: "win" })}</div><h2>Jornada Ômega 9</h2>
      <ol class="g-onb"><li><b>Missões</b> são golpes: conclua e o herói ataca o chefe, ganhando XP, moedas e vida.</li><li><b>Ofensiva</b>: bata a meta diária de XP e o multiplicador sobe até ×2.</li><li><b>Combo</b>: missões em sequência valem mais.</li><li><b>Baús</b> caem em desafios, níveis, chefes e por sorte.</li><li><b>Vilões</b>: você cria cada um com força, nível, ataque e golpes. Missões atrasadas fazem o vilão evoluir e atacar você.</li><li><b>Cuidado</b>: diárias esquecidas tiram vida.</li><li><b>Liga</b> semanal: suba de Bronze até Ômega.</li></ol>
      <button class="g-btn g-btn-go" data-x>Bora!</button></div>`, (m, close) => { m.querySelector("[data-x]").onclick = () => { close(); rerender(); }; });
  }

  return { View, Q, counter, hitBoss, vNorm, LEGACY_AREAS, createHero, completeStep, newMission, createMission, missionOf, MODES, stepDmg, fatality, editLook: d => editLook(d), sfx, hourTick, dueAt, lateHours, dojoBoss, setDojoTarget, feedHit, vForecast, linkedTo, lateOn, evoNeed, editTask: id => editTask(id), editBoss: id => editBoss(id), TIERS, onDojo, levelInfo, titleFor, streak, streakMult, pending, hud: hudHtml, dueErrors, complete, reverse, award, rivals, weekKey, isDone, AREAS, runDaily, leagueTable, grantChest, _test: { addDays, dayMet, rollLoot, settleLeague } };
})();

/* ================= LIGAÇÕES COM O DOJO ================= */
Views.quest = Quest.View;

(() => {
  const orig = Store.logSession;
  Store.logSession = (type, data = {}) => { orig(type, data); try { Quest.onDojo(type, data); } catch (e) { console.warn("Jornada:", e); } };

  // Faixa do herói no topo da tela inicial
  const homeRender = Views.home.render;
  Views.home.render = function (el, p) {
    homeRender.call(this, el, p);
    try { Quest.runDaily(); } catch (e) {}
    const next = Quest.pending()[0];
    const due = Quest.dueErrors().length;
    const box = document.createElement("button");
    box.className = "g-home"; box.type = "button";
    box.innerHTML = `${Quest.hud(true)}<div class="g-home-next"><small>${next ? "Próxima missão" : "Mural limpo"}</small><b>${next ? U.esc(next.title) : "Abrir a Jornada"}</b>${due ? `<em>${due} duelo${due > 1 ? "s" : ""} com o Reflexo</em>` : ""}</div><i data-lucide="chevron-right"></i>`;
    box.onclick = () => App.go("quest");
    const head = el.querySelector(".page-head");
    head ? head.after(box) : el.prepend(box);
    U.icons();
  };

  const refresh = App.refreshBadges;
  App.refreshBadges = () => {
    refresh();
    const q = Quest.Q();
    const n = Quest.pending().filter(t => t.type === "diaria").length + Quest.dueErrors().length + (q.chests ? q.chests.length : 0);
    U.$$("[data-qbadge]").forEach(b => { b.hidden = !n; b.textContent = n; });
  };
})();
