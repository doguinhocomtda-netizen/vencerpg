/* ==========================================================================
   VENCERPG v2 — Deveres: cada dever real é um inimigo.
   Tipos: monstro (único e concreto) · hábito (recorrente, com versão mínima)
          · chefe (projeto em fases) · névoa (vago: só se ataca depois de quebrar)
   Nêmesis: adiar sobe a patente (Recruta → Nêmesis), ganha epíteto e fala;
   vencer depois rende bônus de revanche (+25% por patente). Nunca tira vida.
   Eventos: duty:new · duty:hit · duty:done · duty:postpone · duty:rank · duty:vague
   ========================================================================== */
(function (VR) {
  "use strict";
  const U = VR.U, esc = U.esc;
  const st = () => VR.ns("duties", () => ({ list: [], max: 5, day: "", pos: { dk: "", m: {} }, siege: null, missions: null, log: {}, imported: false, introDone: false }));

  /* ---------------- constantes ---------------- */
  const SIZES = { pequeno: { n: "Pequeno", xp: 10 }, medio: { n: "Médio", xp: 25 }, grande: { n: "Grande", xp: 45 } };
  const PHASE_XP = 20, BOSS_XP = 120, MIN_XP = 6, START_XP = 5, MISSION_XP = 15;
  const RANKS = [{ n: "Recruta", at: 0 }, { n: "Soldado", at: 1 }, { n: "Sargento", at: 2 }, { n: "Capitão", at: 4 }, { n: "Nêmesis", at: 6 }];
  const PROOFS = { check: { n: "Feito", u: "" }, paginas: { n: "Páginas", u: "pág." }, questoes: { n: "Questões", u: "questões" }, minutos: { n: "Minutos", u: "min" }, texto: { n: "Uma linha", u: "" } };
  const TYPES = { monstro: "Monstro", habito: "Hábito", chefe: "Chefe", nevoa: "Névoa" };
  const ANCHORS = ["ao acordar", "depois do café", "12:30", "depois do almoço", "13:30", "17:30", "antes de dormir"];
  const WD = ["D", "S", "T", "Q", "Q", "S", "S"], WDN = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];
  const SPRITE = { estudo: "sphinx", mente: "orb_eyes", livros: "lich", corpo: "troll", saude: "naga", familia: "golem", casa: "earth_elemental", projetos: "juggernaut" };
  const BOSS_SPR = ["shadow_dragon", "hydra", "golden_dragon", "titan", "ice_dragon", "eastern_dragon"];
  const NEM_SPR = ["death_knight", "reaper"];
  const SIEGE_MINS = [5, 10, 15, 25];

  /* falas: provocam comportamento, nunca a pessoa, a saúde, a família ou o corpo */
  const TAUNT = {
    estudo: ["Reorganizar o material de novo? Eu espero.", "Uma questão. Só uma. Duvido.", "Amanhã você começa. Como ontem."],
    livros: ["Mais um livro aberto na pilha?", "Dez páginas. Você rola mais que isso no feed.", "Eu moro na página que você marcou."],
    corpo: ["O tênis está na porta. Eu também.", "Calçar o tênis já é o golpe. Ainda não veio.", "Quinze minutos. Eu conto cada um que você adia."],
    saude: ["Você cuidou do grupo inteiro. E você?", "Sempre tem alguém antes de você na fila, né?", "Marcar é um telefonema. Eu sei esperar."],
    casa: ["Cinco minutos. Eu cresço com cada adiamento.", "Arrumar o sistema não arruma a mesa."],
    mente: ["Treinar a memória pra esquecer de treinar?", "Cinco minutos de números. Eu duvido."],
    projetos: ["Planejar de novo não conta como fazer.", "Uma página. O projeto é feito de páginas."],
    familia: ["Seguimos juntos. Quando der, a gente resolve."],
    _: ["Eu cresço cada vez que você adia.", "Você planeja. Eu engordo.", "Só começar. Você sabe disso."]
  };
  const EPI = ["O Guardião", "A Sombra", "O Carcereiro", "A Muralha", "O Devorador", "A Fera", "O Senhor", "O Arauto"];

  /* sugestões feitas para ele (modelos, nada é criado sozinho) */
  const SUG = [
    { type: "monstro", verb: "Ler", obj: "10 páginas do livro atual", anchor: "depois do almoço", area: "livros", proof: "paginas", target: 10, size: "pequeno", min: "ler 1 página" },
    { type: "monstro", verb: "Fazer", obj: "10 questões de crase", anchor: "13:30", area: "estudo", proof: "questoes", target: 10, size: "medio", min: "fazer 1 questão" },
    { type: "monstro", verb: "Calçar", obj: "o tênis e correr 15 min", anchor: "ao acordar", area: "corpo", proof: "minutos", target: 15, size: "medio", min: "calçar o tênis e sair na porta" },
    { type: "monstro", verb: "Treinar", obj: "barra: 3 séries", anchor: "depois do café", area: "corpo", proof: "check", target: 1, size: "pequeno", min: "1 série de barra" },
    { type: "monstro", verb: "Revisar", obj: "1 página do TCC", anchor: "12:30", area: "projetos", proof: "paginas", target: 1, size: "pequeno", min: "abrir o arquivo e ler 1 parágrafo" },
    { type: "monstro", verb: "Marcar", obj: "consulta com a psiquiatra", anchor: "depois do café", area: "saude", proof: "check", target: 1, size: "pequeno", min: "achar o número da clínica" },
    { type: "habito", verb: "Tomar", obj: "os remédios no horário", anchor: "08:00 · 09:00 · 13:00", area: "saude", proof: "check", target: 1, size: "pequeno", min: "tomar o próximo do horário", days: [0, 1, 2, 3, 4, 5, 6] },
    { type: "monstro", verb: "Levar", obj: "a vó/vô à consulta", anchor: "no horário marcado", area: "familia", proof: "check", target: 1, size: "medio", min: "separar documentos e cartão" },
    { type: "monstro", verb: "Organizar", obj: "a mesa por 5 min", anchor: "depois do almoço", area: "casa", proof: "minutos", target: 5, size: "pequeno", min: "tirar 3 coisas da mesa" },
    { type: "monstro", verb: "Treinar", obj: "números por 5 min", anchor: "antes dos flashcards", area: "mente", proof: "minutos", target: 5, size: "pequeno", min: "memorizar 10 dígitos" },
    { type: "habito", verb: "Revisar", obj: "os flashcards do dia", anchor: "17:30", area: "estudo", proof: "check", target: 1, size: "pequeno", min: "revisar 5 cartas", days: [1, 2, 3, 4, 5, 6] }
  ];

  /* ---------------- utilidades de dia ---------------- */
  const today = () => U.dk();
  const wdOf = k => new Date(k + "T12:00:00").getDay();
  const addDays = (k, n) => U.dk(new Date(k + "T12:00:00").getTime() + n * VR.DAY);
  const cap = s => String(s || "").charAt(0).toUpperCase() + String(s || "").slice(1);
  const dayLog = (k = today()) => { const L = st().log; return L[k] || (L[k] = { hits: 0, defeats: 0, ranked: 0, mins: 0, starts: 0, siege: 0, splits: 0 }); };
  const W = () => VR.World;

  /* ---------------- leitura do texto (verbo + objeto + gatilho) ---------------- */
  const TIME_RE = /(?:\b(?:[àa]s?|a partir das)\s+)?\b([01]?\d|2[0-3])(?::|h)([0-5]\d)?h?(?![\wÀ-ú])/i;
  const ANCHOR_END = /\s*,?\s*\b((?:logo\s+)?(?:depois|ap[oó]s|antes)\s+[^,.;]+|ao\s+(?:acordar|levantar|chegar|sair|voltar|terminar|deitar|almo[çc]ar|jantar)[^,.;]*|assim\s+que\s+[^,.;]+|de\s+manh[ãa]|[àa]\s+tarde|[àa]\s+noite|hoje\s+cedo|no\s+hor[aá]rio(?:\s+marcado)?)\s*$/i;
  const ANCHOR_START = /^((?:logo\s+)?(?:depois|ap[oó]s|antes|ao|assim que)\s+[^,]+),\s*(.+)$/i;
  const AREA_KW = [
    ["familia", /\bvo\b|\bavo|\bavos\b|\bmae\b|\bpainho\b|\bpai\b|\btia\b|\birmao\b|\bigor\b|familia/],
    ["saude", /consulta|medic|psiquiat|remedi|dentist|exame|\bdormir\b|\bsono\b|terapia|endocrin|dermato|urolog|vacina|farmacia|clinica|dentista/],
    ["projetos", /\btcc\b|projeto|\bvideo|\bapp\b|artigo|orientador|monografia|canal/],
    ["mente", /palacio|numeros|memoriz|\bpao\b|baralho|xadrez|digitos/],
    ["corpo", /\bcorr|barra|treino|flexa|natac|nadar|abdominal|\btaf\b|academia|tenis|caminhad|alonga/],
    ["livros", /pagina|livro|capitulo|leitura|\bler\b/],
    ["estudo", /questo|estud|crase|penal|portugues|direito|flashcard|anki|revis|aula|edital|materia|resumo|simulado|fisica|quimica|concurso|regencia/],
    ["casa", /mesa|quarto|lixo|louca|roupa|compra|mercado|limp|arrum|organiz|conta|banco|casa/]
  ];
  const STRONG_VAGUE = new Set("estudar melhorar organizar resolver ver fazer cuidar adiantar focar trabalhar mexer planejar praticar tentar".split(" "));
  const SOFT_VAGUE = new Set("ler arrumar treinar revisar limpar terminar comecar continuar".split(" "));
  const GENERIC = new Set("materia materias coisas coisa tudo isso sistema obsidian conteudo conteudos assunto assuntos vida rotina casa livro livros projeto projetos tcc ingles portugues direito estudo estudos treino academia trabalho pendencias".split(" "));
  const STOP = new Set("a o as os um uma de do da dos das em no na nos nas e por para com que meu minha".split(" "));

  function guessArea(s) { const n = U.norm(s); for (const [a, re] of AREA_KW) if (re.test(n)) return a; return "casa"; }
  function guessProof(s) { const n = U.norm(s); if (/\bpag(ina)?s?\b|paginas?/.test(n)) return "paginas"; if (/quest/.test(n)) return "questoes"; if (/\d+\s*min(uto)?s?\b/.test(n)) return "minutos"; return "check"; }
  function guessSize(proof, target) {
    if (proof === "minutos") return target >= 60 ? "grande" : target >= 25 ? "medio" : "pequeno";
    if (proof === "questoes") return target >= 40 ? "grande" : target >= 10 ? "medio" : "pequeno";
    if (proof === "paginas") return target >= 40 ? "grande" : target >= 20 ? "medio" : "pequeno";
    return "pequeno";
  }
  function parse(txt) {
    let s = String(txt || "").replace(/\s+/g, " ").trim(), anchor = "";
    const t = s.match(TIME_RE);
    if (t) { anchor = String(+t[1]).padStart(2, "0") + ":" + (t[2] || "00"); s = (s.slice(0, t.index).replace(/\s*(?:[àa]s?|a partir das|até|ate)\s*$/i, "") + " " + s.slice(t.index + t[0].length)).replace(/\s+/g, " ").trim(); }
    let m = s.match(ANCHOR_START);
    if (m) { anchor = anchor ? m[1] + " · " + anchor : m[1]; s = m[2]; }
    else if ((m = s.match(ANCHOR_END)) && m.index > 0) { anchor = anchor ? m[1] + " · " + anchor : m[1]; s = s.slice(0, m.index); }
    s = s.replace(/[\s,;.]+$/, "").replace(/\s+(e|,)$/i, "").trim();
    const w = s.split(" "), verb = cap(w[0] || ""), obj = w.slice(1).join(" ");
    const num = (obj.match(/\b(\d+)\b/) || [])[1];
    const proof = guessProof(obj), target = proof === "check" ? 1 : Math.max(1, +num || (proof === "minutos" ? 10 : 5));
    return { verb, obj, anchor: anchor.trim(), area: guessArea(s + " " + anchor), proof, target, size: guessSize(proof, target), title: cap(s) };
  }
  function isVague(p) {
    const v = U.norm(p.verb), o = U.norm(p.obj);
    if (!v || !o) return true;
    if (/\d/.test(o)) return false;
    if (STRONG_VAGUE.has(v)) return true;
    const sig = o.split(" ").filter(x => x && !STOP.has(x));
    if (!sig.length) return true;
    return SOFT_VAGUE.has(v) && sig.every(x => GENERIC.has(x));
  }

  /* ---------------- epíteto do Nêmesis ---------------- */
  const FEM_E = new Set("crase mente ponte frase parte fase classe chave tarde noite pele lei".split(" "));
  function prepFor(word) {
    const n = U.norm(word);
    if (/(as|coes)$/.test(n)) return "das";
    if (/(a|cao|dade|gem|ice)$/.test(n) || FEM_E.has(n)) return "da";
    if (/s$/.test(n)) return "dos";
    if (/[oe]$/.test(n)) return "do";
    return "de";
  }
  function ofPhrase(obj) {
    let w = String(obj || "").replace(/[.:;,!?()]+/g, " ").trim().split(/\s+/).filter(Boolean);
    if (!w.length) return "do Adiamento";
    const PREP = /^(de|do|da|dos|das|em|no|na|nos|nas|por|para|com|e|ou|à|ao)$/i;
    let prep;
    if (/^\d+$/.test(w[0])) {
      const unit = U.norm(w[1] || ""), rest = w.slice(2);
      if (/^(questoes|questao|exercicios|min|minutos|cartas|flashcards|series)$/.test(unit) && rest.length > 1 && /^(de|do|da|dos|das)$/i.test(rest[0])) { w = rest.slice(1); if (/^(a|o|as|os)$/i.test(w[0])) w.shift(); prep = prepFor(w[0]); }
      else prep = /s$/.test(unit) ? (/(as|oes)$/.test(unit) ? "das" : "dos") : "de";
    } else if (/^(a|o|as|os)$/i.test(w[0])) { const a = w.shift().toLowerCase(); prep = { a: "da", o: "do", as: "das", os: "dos" }[a]; }
    else prep = prepFor(w[0]);
    const keep = [];
    for (const x of w) { if (keep.length >= 3) break; if (keep.length >= 1 && !/^\d+$/.test(keep[keep.length - 1]) && PREP.test(x)) break; keep.push(x); }
    return prep + " " + keep.map(x => /^[a-zà-ú]/.test(x) ? cap(x) : x).join(" ");
  }
  const epithet = d => d.epi || (EPI[U.hash(d.id) % EPI.length] + " " + ofPhrase(d.obj || d.title));
  function taunt(d) {
    if (VR.sleepLocked()) return "Agora não. Amanhã eu te espero. Vá dormir.";
    const L = TAUNT[d.area] || TAUNT._, all = d.area === "familia" ? L : L.concat(TAUNT._);
    return all[(U.hash(d.id) + (d.postponed || 0)) % all.length];
  }

  /* ---------------- modelo ---------------- */
  const rankOf = n => { let r = 0; RANKS.forEach((R, i) => { if (n >= R.at) r = i; }); return r; };
  const spriteOf = d => d.type === "nevoa" ? "spectre" : (d.rank || 0) >= 4 && d.area !== "familia" ? NEM_SPR[U.hash(d.id) % 2] : d.sprite || SPRITE[d.area] || "golem";
  const get = id => st().list.find(d => d.id === id);
  const sizeXp = d => (SIZES[d.size] || SIZES.pequeno).xp;
  const hasSteps = d => Array.isArray(d.steps) && d.steps.length > 0;
  function cur(d) { // contador do combate: hábito → instância de hoje
    if (d.type !== "habito") { d.dmg = d.dmg || 0; d.xpGiven = d.xpGiven || 0; return d; }
    const k = today();
    if (!d.inst || d.inst.dk !== k) d.inst = { dk: k, dmg: 0, xpGiven: 0, started: "", minned: "" };
    if (hasSteps(d) && d.stepsDay !== k) { d.steps.forEach(s => s.done = false); d.stepsDay = k; }
    return d.inst;
  }
  const maxHp = d => hasSteps(d) ? d.steps.length : ["check", "texto"].includes(d.proof) ? 1 : Math.max(1, +d.target || 1);
  const hpLeft = d => Math.max(0, maxHp(d) - (hasSteps(d) ? d.steps.filter(s => s.done).length : cur(d).dmg));
  function weekKeysOf(k) { const wd = (wdOf(k) + 6) % 7, mon = addDays(k, -wd); return Array.from({ length: 7 }, (_, i) => addDays(mon, i)); }
  function habitDue(d, k = today()) {
    if (d.type !== "habito" || d.status === "abandonado") return false;
    if (d.perWeek > 0) { const n = weekKeysOf(k).filter(x => x !== k && d.log && d.log[x] && d.log[x].done).length; return n < d.perWeek; }
    return (d.days || []).includes(wdOf(k));
  }
  const habitDone = (d, k = today()) => !!(d.log && d.log[k] && d.log[k].done);
  const snoozed = d => !!d.snooze && d.snooze > today();
  function anchorMin(a) {
    const n = U.norm(a), t = String(a || "").match(/(\d{1,2}):(\d{2})/);
    if (t) return +t[1] * 60 + +t[2];
    if (/acordar|levantar|manha|cedo/.test(n)) return 420; if (/cafe/.test(n)) return 480; if (/almoc/.test(n)) return 750;
    if (/tarde/.test(n)) return 900; if (/jantar|noite/.test(n)) return 1200; if (/dormir|deitar/.test(n)) return 1350; return 960;
  }
  function activeToday() {
    ensureDay();
    const k = today();
    return st().list.filter(d => {
      if (snoozed(d)) return false;
      if (d.type === "habito") return habitDue(d) && !habitDone(d) && !(d.log && d.log[k] && d.log[k].skip);
      return d.status === "hoje";
    }).sort((a, b) => anchorMin(a.anchor) - anchorMin(b.anchor) || (b.rank || 0) - (a.rank || 0));
  }
  const doneToday = () => { const k = today(); return st().list.filter(d => d.type === "habito" ? habitDone(d) : d.status === "feito" && U.dk(d.doneAt || 0) === k); };
  const countToday = () => activeToday().length;
  function streakOf(d) {
    let n = 0, k = today(); if (!habitDone(d, k)) k = addDays(k, -1);
    const born = U.dk(d.created || Date.now());
    for (let i = 0; i < 120 && k >= born; i++) {
      if (habitDone(d, k)) n++;
      else if (d.perWeek || !(d.days || []).includes(wdOf(k))) { /* folga ou semanal: não quebra */ }
      else break;
      k = addDays(k, -1);
    }
    return n;
  }

  /* virada do dia: inimigo evitado sobe de patente (sem perder vida) */
  function ensureDay() {
    if (!VR.S) return;
    const s = st(), k = today();
    if (s.day === k) return;
    const prev = s.day; s.day = k; s.missions = null;
    const ups = [];
    if (prev) s.list.forEach(d => {
      if (d.type === "habito") {
        if (d.status === "abandonado") return;
        if (!d.perWeek && habitDue(d, prev) && !habitDone(d, prev) && !(d.log && d.log[prev] && d.log[prev].skip) && U.dk(d.created) < prev) { if (bump(d)) ups.push(d); }
      } else if (d.status === "hoje" && d.type !== "nevoa" && d.snooze !== k && !(d.snooze && d.snooze > k) && d.lastHitDay !== prev && U.dk(d.created) < k) { if (bump(d)) ups.push(d); }
      if (d.snooze && d.snooze <= k) d.snooze = "";
    });
    const keys = Object.keys(s.log).sort(); while (keys.length > 40) delete s.log[keys.shift()];
    VR.save();
    if (ups.length) setTimeout(() => VR.toast(`${ups.length === 1 ? `<b>${esc(ups[0].title)}</b> subiu de patente` : `${ups.length} inimigos subiram de patente`} enquanto você não olhava. Vencer agora vale <b>bônus de revanche</b>.`, "warn"), 1800);
  }
  /* sobe a contagem de adiamentos; devolve true se subiu de patente */
  function bump(d) {
    d.postponed = (d.postponed || 0) + 1;
    VR.emit("duty:postpone", { d });
    if (d.area === "familia") return false; // cuidar da família nunca vira inimigo com patente
    const r = rankOf(d.postponed);
    if (r > (d.rank || 0)) { d.rank = r; if (r >= 2 && !d.epi) d.epi = EPI[U.hash(d.id) % EPI.length] + " " + ofPhrase(d.obj || d.title); VR.emit("duty:rank", { d }); return true; }
    return false;
  }

  /* ---------------- criação ---------------- */
  function create(o) {
    ensureDay();
    const s = st(), now = Date.now();
    const type = TYPES[o.type] ? o.type : "monstro";
    const p = o.title && !o.verb ? parse(o.title) : null;
    const verb = cap((o.verb || (p && p.verb) || "").trim()), obj = (o.obj != null ? o.obj : (p && p.obj) || "").trim();
    const d = {
      id: "d" + U.uid(), type, verb, obj, title: cap((o.titleFix || (verb + " " + obj)).trim()) || "Dever",
      anchor: (o.anchor || (p && p.anchor) || "").trim(), area: VR.AREAS[o.area] ? o.area : guessArea(verb + " " + obj),
      size: SIZES[o.size] ? o.size : (p && p.size) || "pequeno", proof: PROOFS[o.proof] ? o.proof : (p && p.proof) || "check",
      target: Math.max(1, +o.target || (p && p.target) || 1), min: (o.min || "").trim(), due: o.due || "",
      status: "hoje", created: now, postponed: 0, rank: 0, dmg: 0, xpGiven: 0, src: o.src || "",
      steps: (o.steps || []).filter(Boolean).map(t => typeof t === "string" ? { t: cap(t.trim()), done: false } : t), notes: []
    };
    if (type === "habito") { d.days = Array.isArray(o.days) ? o.days.slice() : [0, 1, 2, 3, 4, 5, 6]; d.perWeek = +o.perWeek || 0; d.log = {}; }
    if (type === "chefe") { d.size = "grande"; d.proof = "check"; d.sprite = BOSS_SPR[U.hash(d.id) % BOSS_SPR.length]; }
    else d.sprite = SPRITE[d.area];
    if (type !== "habito") d.status = o.status || (o.force || countToday() < s.max ? "hoje" : "espera");
    s.list.push(d);
    VR.save(); VR.emit("duty:new", { d }); refreshMap();
    return d;
  }
  function quick(title, area) {
    const p = parse(title);
    return create({ verb: p.verb, obj: p.obj, anchor: p.anchor || "agora", area: VR.AREAS[area] ? area : p.area, proof: p.proof, target: p.target, size: "pequeno", force: true, src: "rapido" });
  }

  /* ---------------- combate ---------------- */
  function normUnits(d, u) {
    if (u == null) u = {};
    if (typeof u === "number" || typeof u === "string") {
      const n = +u || 0;
      u = hasSteps(d) ? { done: n > 0 } : ({ paginas: { pages: n }, questoes: { questions: n, correct: n }, minutos: { minutes: n }, texto: { done: n > 0 }, check: { done: n > 0 } }[d.proof] || { done: n > 0 });
    }
    return u;
  }
  function dmgFrom(d, u) {
    if (u.dmg != null) return +u.dmg || 0;
    if (hasSteps(d)) return u.done ? 1 : 0;
    switch (d.proof) {
      case "paginas": return +u.pages || 0;
      case "questoes": return +u.questions || 0;
      case "minutos": return +u.minutes || 0;
      case "texto": return (u.text && String(u.text).trim()) || u.done ? 1 : 0;
      default: return u.done ? 1 : 0;
    }
  }
  function hit(id, units, opt = {}) {
    ensureDay();
    const d = get(id); if (!d) return null;
    if (d.type === "nevoa") { VR.toast("Névoa não se ataca: quebre em passos concretos primeiro."); return null; }
    if (d.status === "feito" || d.status === "abandonado" || (d.type === "habito" && habitDone(d))) { VR.toast("Esse já foi vencido."); return null; }
    const u = normUnits(d, units), c = cur(d), mx = maxHp(d), left = hpLeft(d);
    const dealt = U.clamp(Math.round(dmgFrom(d, u)), 0, left), bonus = Math.max(0, Math.round(opt.bonus || 0));
    if (dealt <= 0 && !bonus) { VR.toast("Registre a prova do golpe (número, minutos ou o que fez)."); return null; }
    const kills = dealt > 0 && dealt >= left;
    let xp = 0;
    if (dealt > 0) {
      if (hasSteps(d)) {
        const per = d.type === "chefe" ? PHASE_XP : Math.max(5, Math.round(sizeXp(d) / d.steps.length));
        xp = per * dealt; if (kills && d.type !== "chefe") xp = Math.max(per, sizeXp(d) - c.xpGiven);
        const s = d.steps.find(x => !x.done); if (s) { s.done = true; s.at = Date.now(); }
      } else {
        const total = sizeXp(d);
        xp = kills ? Math.max(3, total - c.xpGiven) : U.clamp(Math.round(total * dealt / mx), 3, Math.max(3, total - c.xpGiven - 3));
        c.dmg += dealt;
      }
    }
    let revenge = 0;
    if (kills) { const base = d.type === "chefe" ? BOSS_XP : sizeXp(d); revenge = Math.round(base * 0.25 * (d.rank || 0)); xp += (d.type === "chefe" ? BOSS_XP : 0) + revenge; }
    xp += bonus;
    const un = {};
    if (u.pages) un.pages = +u.pages; if (u.questions) un.questions = +u.questions; if (u.correct != null && u.questions) un.correct = +u.correct; if (u.minutes) un.minutes = +u.minutes;
    if (u.text) un.words = String(u.text).trim().split(/\s+/).length;
    const res = VR.reward({ area: d.area, kind: "dever", txt: (kills ? "Venceu: " : "Golpe: ") + d.title, xp, gold: Math.round(xp / 4), units: un, small: !!opt.small });
    c.xpGiven += xp; d.lastHitDay = today(); d.last = Date.now();
    if (u.text && String(u.text).trim()) { d.notes = d.notes || []; d.notes.unshift({ ts: Date.now(), t: String(u.text).trim().slice(0, 160) }); d.notes.length = Math.min(d.notes.length, 12); }
    const L = dayLog(); L.hits++; if (opt.siege) L.siege += +u.minutes || 0;
    if (d.area === "saude" && !res.locked) { VR.heal(8); setTimeout(() => VR.toast("Cuidar de si <b>cura o grupo</b>: +8 de vida.", "ok"), 400); }
    if (dealt) fx(d, "-" + dealt, "#E97878", false);
    VR.emit("duty:hit", { d, res, dealt });
    if (kills) defeat(d, res, revenge); else { VR.sfx("corte"); VR.save(); refreshMap(); }
    checkMissions();
    return Object.assign({ dealt, kills, revenge }, res);
  }
  function defeat(d, res, revenge) {
    const rk0 = d.rank || 0, L = dayLog(); L.defeats++; if (rk0) L.ranked++;
    d.rankAtDeath = rk0; d.revenge = revenge || 0;
    if (d.type === "habito") { d.log = d.log || {}; d.log[today()] = Object.assign(d.log[today()] || {}, { done: 1 }); if (rk0) { d.rank = 0; d.postponed = 0; d.epi = ""; } }
    else { d.status = "feito"; d.doneAt = Date.now(); }
    VR.sfx("golpe"); VR.buzz(40);
    fx(d, "+" + (res ? res.xp : 0) + " XP", "#F3C969", true);
    VR.save(); VR.emit("duty:done", { d }); refreshMap();
    const big = d.type === "chefe" || rk0 >= 2;
    if (big && !(res && res.locked)) setTimeout(() => {
      VR.celebrate(d.type === "chefe" ? "Chefe derrotado" : "Revanche!", `<b>${esc(d.title)}</b> caiu${rk0 >= 2 ? `: ${esc(d.epi || epithet(d))} não volta mais` : ""}. ${res ? `+${res.xp} XP` : ""}${revenge ? ` (com <b>+${revenge}</b> de revanche)` : ""}.`);
    }, 350);
    else VR.toast(`<b>Vencido:</b> ${esc(d.title)}${res && res.xp ? ` · +${res.xp} XP` : ""}${revenge ? ` · revanche +${revenge}` : ""}`, "ok");
  }
  function done(id) {
    const d = get(id); if (!d) return null;
    if (hasSteps(d)) { let r = null; for (let i = 0; i < 20 && hpLeft(d) > 0 && d.status !== "feito" && !(d.type === "habito" && habitDone(d)); i++) { r = hit(id, { done: true }); if (!r) break; } return r; }
    return hit(id, { dmg: hpLeft(d) });
  }
  /* primeiro passo: "Comecei (2 min)" — começar é recompensado */
  function start(id) {
    const d = get(id); if (!d || d.type === "nevoa") return null; const c = cur(d), k = today();
    if (c.started === k) { VR.toast("O começo já contou hoje. Agora é golpe."); return null; }
    c.started = k; dayLog().starts++;
    const res = VR.reward({ area: d.area, kind: "dever", txt: "Comecei: " + d.title, xp: START_XP, gold: 1, small: true });
    d.lastHitDay = k; VR.emit("duty:hit", { d, res, dealt: 0, start: true }); VR.save(); checkMissions();
    if (!res.first && !res.locked) VR.toast("Começou. <b>Só 2 minutos</b>: o resto vem de brinde.", "ok");
    return res;
  }
  /* versão mínima (hábito: salva o dia; outros: golpe pequeno sem dano) */
  function minimal(id) {
    const d = get(id); if (!d || d.type === "nevoa") return null; const c = cur(d), k = today();
    if (c.minned === k) { VR.toast("A versão mínima já contou hoje."); return null; }
    c.minned = k; dayLog().mins++;
    const res = VR.reward({ area: d.area, kind: "dever", txt: "Versão mínima: " + (d.min || d.title), xp: MIN_XP, gold: 1, small: true });
    d.lastHitDay = k;
    if (d.type === "habito") { d.log = d.log || {}; d.log[k] = { done: 1, min: 1 }; VR.emit("duty:hit", { d, res, dealt: 0, min: true }); VR.emit("duty:done", { d }); }
    else VR.emit("duty:hit", { d, res, dealt: 0, min: true });
    if (d.area === "saude" && !res.locked) VR.heal(5);
    VR.save(); refreshMap(); checkMissions();
    if (!res.first && !res.locked) VR.toast(`Versão mínima feita. ${d.type === "habito" ? "O hábito de hoje está salvo." : "Dia mínimo vale mais que dia perdido."}`, "ok");
    return res;
  }
  function postpone(id) {
    const d = get(id); if (!d) return null;
    const k = today(), was = d.rank || 0;
    if (d.type === "habito") { d.log = d.log || {}; d.log[k] = { skip: 1 }; }
    else { d.snooze = addDays(k, 1); if (d.status === "espera") d.status = "hoje"; }
    bump(d); VR.save(); refreshMap();
    const up = (d.rank || 0) > was;
    VR.toast(d.area === "familia" ? `Fica para amanhã. Sem drama: ${esc(d.title)} te espera.` : up ? `<b>${esc(d.title)}</b> virou <b>${RANKS[d.rank].n}</b>${d.rank >= 2 ? ` — agora é <i>${esc(epithet(d))}</i>` : ""}. Vencer depois vale <b>+${25 * d.rank}%</b> de revanche.` : `Adiado para amanhã. Ele ficou mais perto de subir de patente.`, up ? "warn" : "");
    return d;
  }
  function abandon(id) { const d = get(id); if (!d) return; d.status = "abandonado"; d.doneAt = Date.now(); VR.save(); refreshMap(); }
  function remove(id) { const s = st(); s.list = s.list.filter(d => d.id !== id); VR.save(); refreshMap(); }
  function split(id, steps) {
    const d = get(id); if (!d) return;
    d.steps = steps.map(t => ({ t: cap(t.trim()), done: false })); d.proof = "check";
    if (d.type === "nevoa") { d.type = "monstro"; d.sprite = SPRITE[d.area]; d.size = steps.length >= 4 ? "medio" : d.size || "pequeno"; }
    if (d.status === "espera" && countToday() < st().max) d.status = "hoje";
    dayLog().splits++; VR.save(); refreshMap(); checkMissions();
  }

  /* ---------------- missões do Oficial ---------------- */
  function missions() {
    ensureDay(); const s = st(), k = today();
    if (s.missions && s.missions.dk === k) return s.missions.list;
    const r = U.rng(U.hash(k + ":" + (VR.S.seed || 1))), act = activeToday();
    const areas = [...new Set(act.map(d => d.area))].filter(a => a !== "saude").sort();
    const a1 = areas.length ? U.pick(areas, r) : U.pick(["estudo", "livros", "corpo", "mente"], r);
    const alts = [{ k: "early", txt: "Primeiro golpe antes das 14:00" }, { k: "min", txt: "Use 1 “Comecei” ou versão mínima" }, { k: "siege", txt: "Um cerco de foco de 10 min" }, { k: "defeat", txt: "Derrote 1 inimigo" }];
    if (act.some(d => d.type === "nevoa")) alts.push({ k: "split", txt: "Quebre 1 névoa em passos" });
    const m2 = act.some(d => (d.rank || 0) >= 1) ? { k: "ranked", txt: "Derrote 1 inimigo com patente" } : U.pick(alts, r);
    const list = [{ k: "area", arg: a1, txt: `1 golpe em ${VR.AREAS[a1].name}` }, m2, { k: "saude", txt: "1 ação de Saúde (cuidar de si)" }].map(m => Object.assign({ done: false }, m));
    s.missions = { dk: k, list }; VR.save();
    return list;
  }
  function missionTest(m) {
    const me = VR.metric(), L = dayLog();
    switch (m.k) {
      case "area": return (me.areas[m.arg] || 0) >= 1;
      case "saude": return (me.areas.saude || 0) >= 1;
      case "ranked": return L.ranked >= 1;
      case "defeat": return L.defeats >= 1;
      case "early": return !!me.first && new Date(me.first).getHours() < 14;
      case "min": return L.mins + L.starts >= 1;
      case "siege": return L.siege >= 10;
      case "split": return L.splits >= 1;
    }
    return false;
  }
  function checkMissions() {
    if (!VR.S) return;
    const list = missions(); let n = 0;
    list.forEach(m => {
      if (m.done || !missionTest(m)) return;
      m.done = true; n++;
      const locked = VR.sleepLocked();
      if (!locked) { VR.gain(MISSION_XP, "Missão do Oficial: " + m.txt, "missao"); VR.coins(5); }
      setTimeout(() => VR.toast(`<b>Missão do Oficial</b> cumprida: ${esc(m.txt)}${locked ? "" : ` · +${MISSION_XP} XP`}`, "ok"), 1300);
    });
    if (n) { VR.save(); if (list.every(m => m.done)) setTimeout(() => VR.toast("As 3 missões do Oficial estão feitas. Hoje está ganho.", "ok"), 2600); }
  }
  VR.on("action", () => setTimeout(() => { try { checkMissions(); } catch (e) { console.error(e); } }, 60));

  /* ---------------- importação única do Dojo antigo ---------------- */
  const DOJO_AREA = { concursos: "estudo", estudos: "estudo", facul: "estudo", tcc: "projetos", trabalho: "projetos", taf: "corpo", memoria: "mente", casa: "casa", saude: "saude", pessoal: "casa" };
  function importDojo() {
    const s = st(); if (s.imported) return 0;
    s.imported = true;
    let n = 0;
    try {
      const raw = VR.Dojo && VR.Dojo.raw && VR.Dojo.raw(), T = raw && raw.quest && raw.quest.tasks;
      (Array.isArray(T) ? T : []).filter(t => t && t.type === "unica" && !t.done && !t.archived && !t.auto && t.title).slice(0, 30).forEach(t => {
        const p = parse(t.title), steps = (t.steps || []).filter(x => x && !x.done).map(x => x.t).filter(Boolean), vague = isVague(p) && steps.length < 2;
        create({ type: vague ? "nevoa" : "monstro", verb: p.verb, obj: p.obj, titleFix: t.title, anchor: p.anchor, area: DOJO_AREA[t.area] || p.area, proof: steps.length >= 2 ? "check" : p.proof, target: p.target, size: ["pequeno", "pequeno", "medio", "grande", "grande"][t.diff || 1] || "pequeno", steps: steps.length >= 2 ? steps.slice(0, 5) : [], status: "espera", src: "dojo" });
        n++;
      });
    } catch (e) { console.warn("duties import", e); }
    VR.save();
    return n;
  }

  /* ---------------- mapa: inimigos perto do herói ---------------- */
  function refreshMap() { try { const w = W(); if (w && w.m && w.rebuild) w.rebuild(); } catch (e) { console.error(e); } }
  function posOf(d) { const w = W(), P = st().pos; return w && P.dk === today() && P.m[w.idx] && P.m[w.idx][d.id]; }
  function fx(d, text, color, big) {
    try { const w = W(), p = posOf(d); if (!w || !p) return; if (big) w.burst(p[0], p[1], "g", VR.S.settings.reduce ? 8 : 26); w.float(p[0], p[1], text, color); } catch (e) { /* sem mapa */ }
  }
  VR.addEnts((idx, w) => {
    if (!VR.S || !w || !w.m) return [];
    ensureDay();
    const s = st(), k = today();
    if (s.pos.dk !== k) s.pos = { dk: k, m: {} };
    const P = s.pos.m[idx] || (s.pos.m[idx] = {}), M = w.m, used = new Set(), out = [];
    const key = (x, y) => y * M.W + x;
    const free = (x, y) => x > 0 && y > 0 && x < M.W - 1 && y < M.H - 1 && M.t[key(x, y)] === 1 && !w.ents.has(key(x, y)) && !used.has(key(x, y)) && !(x === w.hx && y === w.hy);
    /* o mundo só desenha entidades em chão já visto: prefira chão visto */
    const seenAt = (x, y) => { try { return !w.st || !w.st._seen || !VR.bit || !!VR.bit.get(w.st._seen, key(x, y)); } catch (e) { return true; } };
    const ring = (r0, r1, i, needSeen) => { for (let r = r0; r <= r1; r++) for (let a = 0; a < 24; a++) { const x = Math.round(w.hx + Math.cos((a + i * 5) / 24 * 6.283) * r), y = Math.round(w.hy + Math.sin((a + i * 5) / 24 * 6.283) * r); if (free(x, y) && (!needSeen || seenAt(x, y))) return [x, y]; } return null; };
    const list = activeToday(); let changed = false;
    list.forEach((d, i) => {
      let p = P[d.id];
      if (!p || !free(p[0], p[1])) {
        p = null;
        for (let tr = 0; tr < 8 && !p; tr++) { const q = w.nearFree([w.hx, w.hy], 5 + ((i * 3 + tr * 2) % 8)); if (q && free(q[0], q[1]) && seenAt(q[0], q[1])) p = q; }
        p = p || ring(5, 12, i, true) || ring(2, 4, i, true) || ring(5, 15, i, false);
        if (!p) return;
        P[d.id] = p; changed = true;
      }
      used.add(key(p[0], p[1]));
      out.push({ t: "duty", id: "duty:" + d.id, did: d.id, x: p[0], y: p[1], d });
    });
    Object.keys(P).forEach(id => { if (!list.some(d => d.id === id)) { delete P[id]; changed = true; } });
    if (changed) VR.save();
    return out;
  });
  VR.onDraw("duty", (ctx, e, dx, dy, T, t, w) => {
    const d = get(e.did) || e.d, rk = d.rank || 0, red = VR.S.settings.reduce, cx = dx + T / 2;
    const chefe = d.type === "chefe", nev = d.type === "nevoa";
    const s = T * (0.95 + rk * 0.14 + (chefe ? 0.35 : 0));
    const bob = red ? 0 : Math.sin(t * 2.2 + e.x) * T * 0.05;
    const G = w.GLOW(), gl = rk >= 3 ? G.R : rk >= 1 || chefe ? G.G : G.C;
    ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = rk >= 3 ? 0.5 + (red ? 0 : Math.sin(t * 5) * 0.2) : nev ? 0.18 : 0.28;
    ctx.drawImage(gl, cx - s, dy + T / 2 - s, s * 2, s * 2); ctx.globalAlpha = 1; ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = "rgba(0,0,0,.4)"; ctx.beginPath(); ctx.ellipse(cx, dy + T * 0.92, s * 0.33, T * 0.11, 0, 0, 6.283); ctx.fill();
    const im = VR.monImg(spriteOf(d));
    if (im.complete && im.naturalWidth) { if (nev) ctx.globalAlpha = 0.45 + (red ? 0 : Math.sin(t * 1.5 + e.y) * 0.12); ctx.drawImage(im, cx - s / 2, dy + T - s + bob, s, s); ctx.globalAlpha = 1; }
    const top = dy + T - s + bob;
    if (!nev) { const bw = T, mx = maxHp(d), p = mx ? hpLeft(d) / mx : 1; ctx.fillStyle = "rgba(16,23,37,.9)"; ctx.fillRect(cx - bw / 2, top - 7, bw, 5); ctx.fillStyle = rk >= 3 ? "#ff5a5a" : VR.areaOf(d.area).color; ctx.fillRect(cx - bw / 2, top - 7, bw * p, 5); }
    if (Math.abs(e.x - w.hx) + Math.abs(e.y - w.hy) < 4) { const nm = rk >= 2 ? epithet(d) : d.title, txt = (rk ? "✦".repeat(Math.min(4, rk)) + " " : nev ? "~ " : "") + (nm.length > 26 ? nm.slice(0, 25) + "…" : nm); w.label(ctx, txt, cx, top - 9, rk >= 2 ? "#E97878" : nev ? "#9fb0c8" : "#F3EFDF", T); }
  });
  VR.onInteract("duty", e => openCombat(e.did));

  /* ---------------- formulários de prova ---------------- */
  function proofHtml(d, compact) {
    const left = hpLeft(d), c = compact ? " sm" : "";
    if (hasSteps(d)) { const s = d.steps.find(x => !x.done); return `<p class="vr-duties-next">Próximo passo: <b>${esc(s ? s.t : "")}</b></p><input class="vr-in" data-p="text" placeholder="Uma linha: o que você fez (opcional)"><button class="vr-btn${c}" data-ok>Concluí este passo</button>`; }
    switch (d.proof) {
      case "paginas": return `<label class="vr-duties-num"><input class="vr-in" type="number" inputmode="numeric" min="1" data-p="pages" value="${Math.min(left, 10)}"><span>páginas</span></label><button class="vr-btn${c}" data-ok>Registrar</button>`;
      case "questoes": return `<label class="vr-duties-num"><input class="vr-in" type="number" inputmode="numeric" min="1" data-p="questions" value="${Math.min(left, 10)}"><span>feitas</span></label><label class="vr-duties-num"><input class="vr-in" type="number" inputmode="numeric" min="0" data-p="correct" value="${Math.min(left, 10)}"><span>certas</span></label><button class="vr-btn${c}" data-ok>Registrar</button>`;
      case "minutos": return `<label class="vr-duties-num"><input class="vr-in" type="number" inputmode="numeric" min="1" data-p="minutes" value="${left}"><span>min</span></label><button class="vr-btn${c}" data-ok>Registrar</button>`;
      case "texto": return `<input class="vr-in" data-p="text" placeholder="Uma linha: o que você fez"><button class="vr-btn${c}" data-ok>Registrar</button>`;
      default: return `<button class="vr-btn${c}" data-ok>Feito ✓</button>`;
    }
  }
  function readProof(box, d) {
    const v = k => { const i = box.querySelector(`[data-p="${k}"]`); return i ? i.value : ""; };
    const u = { pages: +v("pages") || 0, questions: +v("questions") || 0, correct: v("correct") === "" ? null : U.clamp(+v("correct"), 0, +v("questions") || 0), minutes: +v("minutes") || 0, text: v("text").trim(), done: true };
    if (d.proof === "texto" && !hasSteps(d) && !u.text) { VR.toast("Escreva em uma linha o que você fez."); return null; }
    if (!hasSteps(d) && ["paginas", "questoes", "minutos"].includes(d.proof) && !u.pages && !u.questions && !u.minutes) { VR.toast("Coloque o número feito."); return null; }
    return u;
  }

  /* ---------------- folha de combate ---------------- */
  function metaLine(d) {
    const A = VR.areaOf(d.area), rk = d.rank || 0;
    const bits = [`<span class="vr-duties-area" style="--c:${A.color}">${esc(A.name)}</span>`];
    if (d.anchor) bits.push(`<span class="vr-duties-anc">${esc(d.anchor)}</span>`);
    if (rk) bits.push(`<span class="vr-pill ${rk >= 3 ? "bad" : "gold"}">${RANKS[rk].n}</span>`);
    if (d.type !== "monstro") bits.push(`<span class="vr-pill mid">${TYPES[d.type]}</span>`);
    if (d.due) { const late = d.due < today(); bits.push(`<span class="vr-pill ${late ? "bad" : "mid"}">${late ? "venceu" : "até"} ${esc(d.due.slice(8, 10) + "/" + d.due.slice(5, 7))}</span>`); }
    return bits.join("");
  }
  function hpText(d) {
    const mx = maxHp(d), l = hpLeft(d);
    if (hasSteps(d)) return `${mx - l}/${mx} passos`;
    if (d.proof === "check" || d.proof === "texto") return l ? "1 golpe derruba" : "vencido";
    return `${mx - l}/${mx} ${PROOFS[d.proof].u}`;
  }
  function habitSched(d) { return d.perWeek ? `${d.perWeek}× por semana` : (d.days || []).length === 7 ? "todo dia" : (d.days || []).slice().sort().map(i => WDN[i]).join(" "); }
  function openCombat(id) {
    const d0 = get(id); if (!d0) return;
    let mode = "";
    VR.sheet({ title: esc(d0.title), eyebrow: d0.type === "nevoa" ? "Névoa: ainda não dá para atacar" : (d0.rank || 0) >= 2 ? "Nêmesis à vista" : "Dever = inimigo", cls: "vr-duties-sh", render: sh => {
      const draw = hitAnim => {
        const d = get(id); if (!d) { sh.close(true); return; }
        const c = cur(d), rk = d.rank || 0, k = today(), mx = maxHp(d), l = hpLeft(d);
        const finished = d.status === "feito" || d.status === "abandonado" || (d.type === "habito" && habitDone(d));
        const nev = d.type === "nevoa";
        const h2 = sh.el.querySelector(".vr-sheet-h h2"); if (h2) h2.textContent = d.title;
        sh.set(`<div class="vr-duties-foe r${rk} ${d.type}${hitAnim ? " hit" : ""}">
            <div class="vr-duties-spr"><img src="${U.url("assets/px/bosses/" + spriteOf(d) + ".webp")}" alt="">${rk ? `<i>${RANKS[rk].n}</i>` : ""}</div>
            <div class="vr-duties-foe-t">
              <div class="vr-duties-meta">${metaLine(d)}</div>
              ${rk >= 2 ? `<b class="vr-duties-epi">${esc(epithet(d))}</b>` : ""}
              ${rk >= 1 && !finished ? `<p class="vr-say">“${esc(taunt(d))}”</p>` : ""}
              ${nev ? "" : `<div class="vr-bar foe"><i style="width:${100 * l / mx}%"></i><span>${hpText(d)}</span></div>`}
              ${rk && !finished ? `<small class="vr-mono">Adiado ${d.postponed}× · revanche +${25 * rk}% ao vencer</small>` : ""}
            </div></div>
          ${hasSteps(d) ? `<ol class="vr-duties-steps">${d.steps.map((s, i) => `<li class="${s.done ? "ok" : d.steps.findIndex(x => !x.done) === i ? "next" : ""}">${esc(s.t)}</li>`).join("")}</ol>` : ""}
          ${d.min && !nev && !finished ? `<p class="vr-hint">Versão mínima: <b>${esc(d.min)}</b></p>` : ""}
          ${d.type === "habito" ? `<p class="vr-mono">${habitSched(d)} · sequência ${streakOf(d)}</p>` : ""}
          ${VR.sleepLocked() && !finished ? `<p class="vr-hint bad">Depois do horário de sono nada dá XP. Amanhã ele ainda vai estar aqui. Vá dormir.</p>` : ""}
          ${finished ? `<div class="vr-result ok"><div class="vr-res-ic">✦</div><h3>${d.status === "abandonado" ? "Abandonado sem culpa." : "Vencido."}</h3>${d.revenge ? `<p>Revanche: +${d.revenge} XP</p>` : ""}<button class="vr-btn wide" data-close>Seguir</button></div>`
          : nev ? `<p class="vr-p">Tarefa vaga fica aberta por meses. Quebre em <b>2 a 5 passos concretos</b> (verbo + objeto) e ela vira um inimigo de verdade.</p>
              <div class="vr-duties-acts"><button class="vr-btn" data-split>Quebrar em passos</button><button class="vr-btn ghost" data-abandon>Abandonar</button></div>`
          : `<div class="vr-duties-acts">
              <button class="vr-btn ghost" data-start ${c.started === k ? "disabled" : ""}>${c.started === k ? "Começo contou" : "Comecei (2 min)"}</button>
              <button class="vr-btn danger" data-hit>Golpe</button>
              <button class="vr-btn ghost" data-siege>Cerco de foco</button>
              ${d.min ? `<button class="vr-btn ghost" data-min ${c.minned === k ? "disabled" : ""}>Versão mínima</button>` : `<button class="vr-btn ghost" data-split>Quebrar em passos</button>`}
            </div>
            <div class="vr-duties-proof" ${mode === "hit" ? "" : "hidden"}>${mode === "hit" ? proofHtml(d) : ""}</div>
            <div class="vr-duties-more">
              <button class="vr-btn ghost sm" data-post>${d.type === "habito" ? "Pular hoje" : "Adiar para amanhã"}</button>
              ${d.min ? `<button class="vr-btn ghost sm" data-split>Quebrar em passos</button>` : ""}
              ${d.type === "monstro" ? `<button class="vr-btn ghost sm" data-wait>Para a espera</button>` : ""}
              <button class="vr-btn ghost sm" data-edit>Editar</button>
            </div>`}`);
        const $ = q => sh.body.querySelector(q), on = (q, f) => { const b = $(q); if (b) b.onclick = f; };
        on("[data-start]", () => { start(id); draw(); });
        on("[data-hit]", () => {
          const dd = get(id);
          if (!hasSteps(dd) && dd.proof === "check") { if (hit(id, { done: true })) draw(true); return; }
          mode = mode === "hit" ? "" : "hit"; draw(); const i = $(".vr-duties-proof input"); if (i) i.focus();
        });
        const pb = $(".vr-duties-proof [data-ok]"); if (pb) pb.onclick = () => { const u = readProof($(".vr-duties-proof"), get(id)); if (!u) return; if (hit(id, u)) { mode = ""; draw(true); } };
        on("[data-siege]", () => { sh.close(true); openSiege(id); });
        on("[data-min]", () => { minimal(id); draw(); });
        sh.body.querySelectorAll("[data-split]").forEach(b => b.onclick = () => splitSheet(id, () => draw()));
        on("[data-post]", () => { postpone(id); sh.close(true); });
        on("[data-wait]", () => { const dd = get(id); dd.status = "espera"; VR.save(); refreshMap(); VR.toast("Foi para a Masmorra de espera."); sh.close(true); });
        on("[data-abandon]", async () => { if (await VR.confirm("Abandonar?", "Ele sai da lista sem punição. Abandonar com consciência também é decisão.", "Abandonar")) { abandon(id); sh.close(true); } });
        on("[data-edit]", () => { sh.close(true); dutyForm(get(id)); });
      };
      draw();
    } });
  }

  /* ---------------- cerco de foco ---------------- */
  function openSiege(id) {
    const d = get(id); if (!d) return;
    const s = st();
    let tm = 0;
    VR.sheet({ title: "Cerco de foco", eyebrow: d.title, cls: "vr-duties-sh small", onClose: () => clearInterval(tm), render: sh => {
      const run = () => s.siege && s.siege.id === id ? s.siege : null;
      const fmt = ms => String(Math.floor(ms / 60000)).padStart(2, "0") + ":" + String(Math.floor(ms / 1000) % 60).padStart(2, "0");
      const endForm = (r, mins) => {
        clearInterval(tm);
        mins = U.clamp(mins, 1, r.mins);
        const dd = get(id), extra = hasSteps(dd) ? `<label class="vr-check"><input type="checkbox" data-p="step"> Concluí o passo: ${esc((dd.steps.find(x => !x.done) || {}).t || "")}</label>`
          : dd.proof === "paginas" ? `<label class="vr-duties-num"><input class="vr-in" type="number" min="0" data-p="pages" placeholder="0"><span>páginas lidas</span></label>`
          : dd.proof === "questoes" ? `<label class="vr-duties-num"><input class="vr-in" type="number" min="0" data-p="questions" placeholder="0"><span>feitas</span></label><label class="vr-duties-num"><input class="vr-in" type="number" min="0" data-p="correct" placeholder="0"><span>certas</span></label>`
          : dd.proof === "minutos" ? "" : `<label class="vr-check"><input type="checkbox" data-p="fin"> Terminei esse dever</label>`;
        sh.set(`<div class="vr-done"><h3>${mins >= r.mins ? "Cerco cumprido." : "Cerco encerrado."} ${mins} min de foco.</h3>
          <label class="vr-f"><span>Uma linha: o que você fez?</span><input class="vr-in" data-p="text" maxlength="160" placeholder="Ex.: li o cap. 2 e marquei 3 dúvidas"></label>
          ${extra ? `<div class="vr-row wrap">${extra}</div>` : ""}
          <button class="vr-btn wide" data-save>Registrar golpe</button></div>`);
        const $ = q => sh.body.querySelector(q);
        $("[data-save]").onclick = () => {
          const text = $('[data-p="text"]').value.trim(); if (!text) { VR.toast("Escreva em uma linha o que você fez."); return; }
          const g = k => { const i = $(`[data-p="${k}"]`); return i ? (i.type === "checkbox" ? i.checked : +i.value || 0) : 0; };
          const u = { minutes: mins, text, pages: g("pages"), questions: g("questions"), correct: g("questions") ? Math.min(g("correct"), g("questions")) : null };
          if (hasSteps(dd)) u.done = !!g("step");
          else if (dd.proof === "check" || dd.proof === "texto") { u.done = !!g("fin"); if (!u.done) u.dmg = 0; }
          const res = hit(id, u, { siege: true, bonus: Math.round(mins * 0.6) });
          if (res) { s.siege = null; VR.save(); sh.close(true); const nd = get(id); if (nd && nd.status !== "feito" && !(nd.type === "habito" && habitDone(nd))) openCombat(id); }
        };
      };
      const draw = () => {
        clearInterval(tm);
        const r = run();
        if (!r) {
          sh.set(`<p class="vr-p">Escolha o tamanho do cerco. Cada minuto de foco é dano. Celular de lado; se a cabeça fugir, volte para a tarefa.</p>
            <div class="vr-duties-mins">${SIEGE_MINS.map(m => `<button class="vr-btn ${m === 15 ? "" : "ghost"}" data-m="${m}">${m} min</button>`).join("")}</div>
            ${s.siege && s.siege.id !== id ? `<p class="vr-hint mid">Há outro cerco em andamento; começar este encerra aquele sem registrar.</p>` : ""}`);
          sh.body.querySelectorAll("[data-m]").forEach(b => b.onclick = () => { s.siege = { id, mins: +b.dataset.m, start: Date.now() }; VR.save(); VR.sfx("click"); draw(); });
          return;
        }
        const total = r.mins * 60000, el = Math.min(total, Date.now() - r.start);
        if (r.ended) return endForm(r, Math.round((r.ended - r.start) / 60000));
        if (el >= total) return endForm(r, r.mins);
        sh.set(`<div class="vr-siege"><p class="vr-mono">${esc(d.title)}</p>
          <div class="vr-ring" style="--p:${(el / total * 100).toFixed(1)}"><b>${fmt(total - el)}</b><small>foco</small></div>
          <p class="vr-hint">Pode sair do app: o tempo continua contando. Volte aqui quando acabar.</p>
          <div class="vr-row center"><button class="vr-btn ghost" data-stop>Terminei antes</button><button class="vr-btn ghost sm" data-cancel>Cancelar</button></div></div>`);
        sh.body.querySelector("[data-stop]").onclick = () => { r.ended = Date.now(); VR.save(); endForm(r, Math.max(1, Math.round((r.ended - r.start) / 60000))); };
        sh.body.querySelector("[data-cancel]").onclick = () => { s.siege = null; VR.save(); draw(); };
        tm = setInterval(() => {
          if (!sh.el.isConnected) return clearInterval(tm);
          const e2 = Math.min(total, Date.now() - r.start);
          if (e2 >= total) { VR.sfx("nivel"); VR.buzz(200); return draw(); }
          const b = sh.body.querySelector(".vr-ring b"); if (b) { b.textContent = fmt(total - e2); sh.body.querySelector(".vr-ring").style.setProperty("--p", (e2 / total * 100).toFixed(1)); }
        }, 1000);
      };
      draw();
    } });
  }

  /* ---------------- quebrar em passos (névoa → inimigo) ---------------- */
  function stepIdeas(d) {
    const o = (d.obj || "").trim(), v = U.norm(d.verb), de = o ? " de " + o : "";
    if (/estud|revis|resolv/.test(v)) return [o ? `Ler o resumo de ${o}` : "Abrir o material e ler 1 resumo", `Fazer 10 questões${de}`, "Corrigir e anotar os erros"];
    if (/^ler$/.test(v)) return [`Ler 10 páginas${de || " do livro atual"}`, "Anotar 1 ideia em uma linha"];
    if (/organiz|arrum|limp/.test(v)) return [`Arrumar ${o || "a mesa"} por 5 min`, "Guardar ou jogar fora 10 coisas"];
    if (/trein/.test(v)) return ["Calçar o tênis", `Fazer 10 min${de || " de treino"}`];
    return [o ? `Abrir ${o} e fazer o primeiro passo em 5 min` : "Escrever em 1 linha o que exatamente é", "Fazer a primeira parte por 10 min"];
  }
  function splitSheet(id, after) {
    const d = get(id); if (!d) return;
    const ideas = hasSteps(d) ? d.steps.filter(s => !s.done).map(s => s.t) : stepIdeas(d);
    VR.sheet({ title: "Quebrar em passos", eyebrow: d.title, cls: "vr-duties-sh small", render: sh => {
      let rows = ideas.slice(0, 5); while (rows.length < 2) rows.push("");
      const draw = () => {
        sh.set(`<p class="vr-hint">2 a 5 passos. Cada um com <b>verbo + objeto</b> (e um número quando der). Cada passo vira um golpe.</p>
          <div class="vr-duties-stepin">${rows.map((r, i) => `<div><span>${i + 1}</span><input class="vr-in" data-s="${i}" value="${esc(r)}" placeholder="Ex.: Fazer 10 questões de crase"></div>`).join("")}</div>
          <div class="vr-row between">${rows.length < 5 ? `<button class="vr-btn ghost sm" data-add>＋ Passo</button>` : "<span></span>"}<button class="vr-btn" data-save>Quebrar</button></div>`);
        const grab = () => { rows = rows.map((_, i) => sh.body.querySelector(`[data-s="${i}"]`).value); };
        const a = sh.body.querySelector("[data-add]"); if (a) a.onclick = () => { grab(); rows.push(""); draw(); };
        sh.body.querySelector("[data-save]").onclick = () => {
          grab(); const ok = rows.map(r => r.trim()).filter(Boolean);
          if (ok.length < 2) { VR.toast("Pelo menos 2 passos."); return; }
          if (ok.some(r => r.split(/\s+/).length < 2)) { VR.toast("Cada passo precisa de verbo + objeto."); return; }
          split(id, ok); sh.close(true); VR.toast("Virou inimigo de verdade. Primeiro passo: <b>" + esc(ok[0]) + "</b>.", "ok"); after && after();
        };
      };
      draw();
    } });
  }

  /* ---------------- criação rápida e névoa ---------------- */
  function announce(d) {
    if (d.status === "espera") VR.toast(`Hoje já tem ${st().max} inimigos. <b>${esc(d.title)}</b> foi para a Masmorra de espera.`);
    else VR.toast(`Novo inimigo: <b>${esc(d.title)}</b>. Ele apareceu perto de você no mapa.`, "ok");
  }
  function vagueSheet(p, txt, after) {
    VR.emit("duty:vague", { txt });
    VR.sheet({ title: "Isso é névoa", eyebrow: "Tarefa vaga", cls: "vr-duties-sh small", render: sh => {
      const ideas = stepIdeas({ verb: p.verb, obj: p.obj, title: p.title });
      sh.set(`<p class="vr-p">“${esc(txt)}” não tem número nem objeto claro. Tarefa assim fica aberta por meses.</p>
        <p class="vr-hint">Quebre em passos concretos (edite à vontade):</p>
        <div class="vr-duties-stepin">${ideas.slice(0, 3).map((r, i) => `<div><span>${i + 1}</span><input class="vr-in" data-s="${i}" value="${esc(r)}"></div>`).join("")}</div>
        <div class="vr-duties-acts"><button class="vr-btn" data-split>Quebrar em passos</button><button class="vr-btn ghost" data-fog>Guardar como névoa</button></div>
        <div class="vr-row end"><button class="vr-btn ghost sm" data-asis>Já é concreto, criar assim</button></div>`);
      const mk = (type, steps) => create({ type, verb: p.verb, obj: p.obj, anchor: p.anchor, area: p.area, proof: steps ? "check" : p.proof, target: p.target, size: p.size, steps: steps || [] });
      sh.body.querySelector("[data-split]").onclick = () => {
        const ok = [0, 1, 2].map(i => sh.body.querySelector(`[data-s="${i}"]`)).filter(Boolean).map(i => i.value.trim()).filter(Boolean);
        if (ok.length < 2 || ok.some(r => r.split(/\s+/).length < 2)) { VR.toast("Pelo menos 2 passos, cada um com verbo + objeto."); return; }
        const d = mk("monstro", ok); dayLog().splits++; checkMissions(); sh.close(true); announce(d); after && after();
      };
      sh.body.querySelector("[data-fog]").onclick = () => { const d = mk("nevoa"); sh.close(true); VR.toast(`Névoa guardada: <b>${esc(d.title)}</b>. Ela não pode ser atacada até virar passos.`); after && after(); };
      sh.body.querySelector("[data-asis]").onclick = () => { const d = mk("monstro"); sh.close(true); announce(d); after && after(); };
    } });
  }
  /* devolve true se criou, "anchor" se falta gatilho, "vague" se abriu a névoa */
  function quickAdd(txt, anchorSel, areaSel, after) {
    txt = String(txt || "").trim(); if (!txt) { VR.toast("Escreva verbo + objeto. Ex.: Ler 10 páginas"); return false; }
    const p = parse(txt);
    if (!p.anchor && anchorSel) p.anchor = anchorSel;
    if (areaSel) p.area = areaSel;
    if (!p.anchor) { VR.toast("Quando? Toque num <b>gatilho</b> (ex.: depois do almoço)."); return "anchor"; }
    if (isVague(p)) { vagueSheet(p, txt, after); return "vague"; }
    const d = create({ verb: p.verb, obj: p.obj, anchor: p.anchor, area: p.area, proof: p.proof, target: p.target, size: p.size });
    announce(d); return true;
  }

  /* ---------------- formulário completo ---------------- */
  async function dutyForm(d, preset, after) {
    const isNew = !d, o = d || preset || {};
    if (!isNew && (d.type === "habito" || d.type === "chefe") && !(await VR.campGuard(d.type === "habito" ? "hábitos" : "chefes"))) return;
    let type = o.type || "monstro", area = o.area || "estudo", size = o.size || "pequeno", proof = o.proof || "check", days = (o.days || [0, 1, 2, 3, 4, 5, 6]).slice();
    VR.sheet({ title: isNew ? "Novo inimigo" : "Editar", eyebrow: "Verbo + objeto + gatilho", cls: "vr-duties-sh form", render: sh => {
      const draw = () => {
        const keep = {}; sh.body.querySelectorAll("[data-k]").forEach(i => keep[i.dataset.k] = i.value);
        const val = k => keep[k] != null ? keep[k] : k === "steps" ? (o.steps || []).map(s => s.t || s).join("\n") : o[k] != null ? o[k] : "";
        sh.set(`${isNew ? `<div class="vr-duties-seg">${["monstro", "habito", "chefe"].map(t => `<button class="${type === t ? "on" : ""}" data-type="${t}">${TYPES[t]}</button>`).join("")}</div>
            <p class="vr-hint">${type === "monstro" ? "Um dever concreto, de uma vez." : type === "habito" ? "Volta nos dias escolhidos. Precisa de uma versão mínima de 2 minutos." : "Projeto grande em fases ordenadas. Cada fase é um golpe."}</p>` : ""}
          <div class="vr-duties-vo"><label class="vr-f"><span>Verbo</span><input data-k="verb" value="${esc(val("verb"))}" placeholder="Ler" list="vrDutyVerbs"></label>
          <label class="vr-f"><span>Objeto (concreto, com número)</span><input data-k="obj" value="${esc(val("obj"))}" placeholder="10 páginas do livro atual"></label></div>
          <datalist id="vrDutyVerbs">${"Ler Fazer Resolver Revisar Escrever Correr Treinar Marcar Levar Ligar Organizar Comprar Pagar Enviar Tomar Memorizar".split(" ").map(v => `<option value="${v}">`).join("")}</datalist>
          <label class="vr-f"><span>Gatilho (quando / depois do quê)</span><input data-k="anchor" value="${esc(val("anchor"))}" placeholder="depois do almoço"></label>
          <div class="vr-duties-chips">${ANCHORS.map(a => `<button type="button" class="vr-chip" data-a="${esc(a)}">${esc(a)}</button>`).join("")}</div>
          <div class="vr-f"><span>Área</span><div class="vr-duties-chips">${Object.entries(VR.AREAS).map(([k, A]) => `<button type="button" class="vr-duties-ac ${area === k ? "on" : ""}" style="--c:${A.color}" data-area="${k}">${esc(A.name)}</button>`).join("")}</div></div>
          ${type === "chefe" ? `<label class="vr-f"><span>Fases, em ordem (uma por linha, 2 a 12)</span><textarea data-k="steps" rows="5" placeholder="Escrever a introdução do TCC&#10;Revisar o capítulo 1 com o orientador&#10;Formatar nas normas">${esc(val("steps"))}</textarea></label>`
          : `<div class="vr-f"><span>Prova do golpe</span><div class="vr-duties-chips">${Object.entries(PROOFS).map(([k, P]) => `<button type="button" class="vr-duties-ac ${proof === k ? "on" : ""}" data-proof="${k}">${P.n}</button>`).join("")}</div></div>
            ${["paginas", "questoes", "minutos"].includes(proof) ? `<label class="vr-f"><span>Quantidade (${PROOFS[proof].u})</span><input type="number" min="1" data-k="target" value="${esc(val("target") || 10)}"></label>` : ""}
            <div class="vr-f"><span>Tamanho</span><div class="vr-duties-chips">${Object.entries(SIZES).map(([k, S]) => `<button type="button" class="vr-duties-ac ${size === k ? "on" : ""}" data-size="${k}">${S.n} · ${S.xp} XP</button>`).join("")}</div></div>`}
          ${type === "habito" ? `<div class="vr-f"><span>Dias</span><div class="vr-duties-days">${WD.map((w, i) => `<button type="button" class="${days.includes(i) ? "on" : ""}" data-day="${i}" title="${WDN[i]}">${w}</button>`).join("")}</div></div>
            <label class="vr-f"><span>Ou: vezes por semana (0 = usar os dias)</span><input type="number" min="0" max="7" data-k="perWeek" value="${esc(val("perWeek") || 0)}"></label>` : ""}
          ${type !== "chefe" ? `<label class="vr-f"><span>Versão mínima (2 min)${type === "habito" ? " · obrigatória" : ""}</span><input data-k="min" value="${esc(val("min"))}" placeholder="Ex.: calçar o tênis · ler 1 página"></label>` : ""}
          ${type !== "habito" ? `<label class="vr-f"><span>Prazo (opcional)</span><input type="date" data-k="due" value="${esc(val("due"))}"></label>` : ""}
          <div class="vr-row between sticky">${!isNew ? `<button class="vr-btn ghost danger-t" data-del>Apagar</button>` : "<span></span>"}<span class="vr-row" style="margin:0"><button class="vr-btn ghost" data-close>Cancelar</button><button class="vr-btn" data-save>${isNew ? "Soltar no mapa" : "Salvar"}</button></span></div>`);
        const B = sh.body;
        B.querySelectorAll("[data-type]").forEach(b => b.onclick = () => { type = b.dataset.type; draw(); });
        B.querySelectorAll("[data-a]").forEach(b => b.onclick = () => { B.querySelector('[data-k="anchor"]').value = b.dataset.a; });
        B.querySelectorAll("[data-area]").forEach(b => b.onclick = () => { area = b.dataset.area; B.querySelectorAll("[data-area]").forEach(x => x.classList.toggle("on", x === b)); });
        B.querySelectorAll("[data-proof]").forEach(b => b.onclick = () => { proof = b.dataset.proof; draw(); });
        B.querySelectorAll("[data-size]").forEach(b => b.onclick = () => { size = b.dataset.size; B.querySelectorAll("[data-size]").forEach(x => x.classList.toggle("on", x === b)); });
        B.querySelectorAll("[data-day]").forEach(b => b.onclick = () => { const i = +b.dataset.day; days = days.includes(i) ? days.filter(x => x !== i) : days.concat(i); b.classList.toggle("on"); });
        const del = B.querySelector("[data-del]"); if (del) del.onclick = async () => { if (await VR.confirm("Apagar?", `${esc(d.title)} some da lista. Sem punição.`, "Apagar")) { remove(d.id); sh.close(true); after && after(); } };
        B.querySelector("[data-save]").onclick = async () => {
          const g = k => { const i = B.querySelector(`[data-k="${k}"]`); return i ? i.value.trim() : ""; };
          const verb = g("verb"), obj = g("obj"), anchor = g("anchor");
          if (!verb || !obj) { VR.toast("Preencha verbo e objeto."); return; }
          if (!anchor) { VR.toast("Falta o gatilho: quando ou depois do quê?"); return; }
          const steps = type === "chefe" ? g("steps").split("\n").map(s => s.trim()).filter(Boolean).slice(0, 12) : null;
          if (type === "chefe" && steps.length < 2) { VR.toast("Chefe precisa de pelo menos 2 fases."); return; }
          if (type === "habito" && !g("min")) { VR.toast("Hábito precisa de uma versão mínima (2 min)."); return; }
          if (type === "habito" && !days.length && !(+g("perWeek") > 0)) { VR.toast("Escolha os dias ou quantas vezes por semana."); return; }
          const data = { verb: cap(verb), obj, anchor, area, size, proof: type === "chefe" ? "check" : proof, target: +g("target") || 1, min: g("min"), due: g("due") };
          if (type === "habito") { data.days = days.slice().sort(); data.perWeek = +g("perWeek") || 0; }
          if (isNew) {
            if ((type === "habito" || type === "chefe") && !o.__guarded && !(await VR.campGuard(type === "habito" ? "hábitos" : "chefes"))) return;
            if (type === "monstro" && isVague({ verb, obj })) { sh.close(true); vagueSheet(Object.assign(parse(verb + " " + obj + " " + anchor), { anchor, area }), verb + " " + obj, after); return; }
            const nd = create(Object.assign({ type, steps: steps || [] }, data)); sh.close(true); announce(nd);
          } else {
            Object.assign(d, data, { title: cap(verb + " " + obj) });
            if (steps) { const old = d.steps || []; d.steps = steps.map((t, i) => ({ t, done: !!(old[i] && old[i].done && old[i].t === t), at: old[i] && old[i].at })); }
            if (d.type !== "chefe") d.sprite = SPRITE[d.area];
            VR.save(); refreshMap(); sh.close(true); VR.toast("Salvo.");
          }
          after && after();
        };
      };
      draw();
    } });
  }

  /* ---------------- painel: Quadro de Deveres ---------------- */
  function itemHtml(d) {
    const A = VR.areaOf(d.area), rk = d.rank || 0, mx = maxHp(d), l = hpLeft(d), nev = d.type === "nevoa";
    const btn = nev ? `<button class="vr-btn sm ghost" data-split>Quebrar</button>` : `<button class="vr-btn sm danger" data-hit>Golpe</button>`;
    return `<div class="vr-duties-it r${rk} ${d.type}" data-d="${d.id}" style="--c:${A.color}">
      <button class="vr-duties-ava" data-open aria-label="Abrir"><img src="${U.url("assets/px/bosses/" + spriteOf(d) + ".webp")}" alt="">${rk ? `<i>${rk}</i>` : ""}</button>
      <div class="vr-duties-it-t" data-open>
        <b>${esc(d.title)}</b>
        <small><span class="vr-duties-dot"></span>${esc(A.name)}${d.anchor ? ` · ${esc(d.anchor)}` : ""}${rk ? ` · <em>${RANKS[rk].n}</em>` : ""}${d.type === "habito" ? " · hábito" : d.type === "chefe" ? " · chefe" : nev ? " · névoa" : ""}</small>
        ${rk >= 2 ? `<small class="vr-duties-epi">${esc(epithet(d))}</small>` : ""}
        ${!nev && mx > 1 ? `<div class="vr-bar foe thin"><i style="width:${100 * l / mx}%"></i></div>` : ""}
      </div>
      <div class="vr-duties-it-a">${btn}</div>
      <div class="vr-duties-inline" hidden></div>
    </div>`;
  }
  function bindItems(root, redraw) {
    root.querySelectorAll(".vr-duties-it").forEach(el => {
      const id = el.dataset.d;
      el.querySelectorAll("[data-open]").forEach(b => b.onclick = () => openCombat(id));
      const sp = el.querySelector("[data-split]"); if (sp) sp.onclick = () => splitSheet(id, redraw);
      const h = el.querySelector("[data-hit]");
      if (h) h.onclick = () => {
        const d = get(id); if (!d) return;
        if (hasSteps(d) || d.proof === "check") { if (hit(id, { done: true })) redraw(); return; }
        const box = el.querySelector(".vr-duties-inline");
        if (!box.hidden) { box.hidden = true; return; }
        box.hidden = false; box.innerHTML = proofHtml(d, true);
        const i = box.querySelector("input"); if (i) { i.focus(); if (i.select) i.select(); }
        box.querySelector("[data-ok]").onclick = () => { const u = readProof(box, d); if (!u) return; if (hit(id, u)) redraw(); };
      };
    });
  }
  function weekRing() {
    const w = VR.weekScore(), acts = VR.metric().acts, p = Math.min(100, w.won / w.goal * 100);
    return `<div class="vr-duties-top">
      <div class="vr-duties-ring" style="--p:${p.toFixed(0)}"><b>${w.won}<small>/${w.goal}</small></b><span>semana</span></div>
      <div class="vr-duties-day">
        <span class="vr-eyebrow"><i></i>Golpes de hoje</span>
        <div class="vr-duties-pips">${[0, 1, 2].map(i => `<i class="${acts > i ? "on" : ""}"></i>`).join("")}${acts > 3 ? `<em>+${acts - 3}</em>` : ""}</div>
        <small>${acts >= 3 ? "<b>Dia vencido.</b> O resto é bônus." : `Faltam ${3 - acts} para vencer o dia.`}</small>
      </div>
      <button class="vr-duties-lim" data-lim title="Limite de inimigos por dia (toque para mudar)"><b>${countToday()}/${st().max}</b><span>limite</span></button>
    </div>`;
  }
  function shortCard(act) {
    const m = VR.metric(); if (!m.short || m.acts >= 3) return "";
    const k = today(), items = act.filter(d => d.type !== "nevoa").slice(0, 5);
    return `<div class="vr-duties-card short"><span class="vr-eyebrow"><i></i>Dia Curto</span>
      <p class="vr-p"><b>Acordou tarde? O dia não está perdido.</b> 3 golpes mínimos salvam o dia.</p>
      <div class="vr-duties-minis">${items.map(d => { const c = cur(d), used = c.minned === k || c.started === k; return `<button class="vr-duties-mini" data-mini="${d.id}" ${used ? "disabled" : ""}><b>${esc(d.min ? cap(d.min) : "Começar: " + d.title)}</b><small>${used ? "feito ✓" : esc(d.title)}</small></button>`; }).join("") || `<p class="vr-hint">Adicione um inimigo pequeno abaixo.</p>`}</div></div>`;
  }
  function repairCard() {
    const r = VR.repairState(); if (!r) return "";
    const a = VR.metric().acts;
    return `<div class="vr-duties-card repair"><span class="vr-eyebrow"><i></i>Missão de reparo</span><p class="vr-p">Ontem passou em branco. <b>${Math.min(a, r.need)}/${r.need} golpes</b> hoje e a sequência volta inteira.</p><div class="vr-bar mid thin"><i style="width:${Math.min(100, 100 * a / r.need)}%"></i></div></div>`;
  }
  function missionsCard() {
    const L = missions();
    return `<div class="vr-duties-card off"><div class="vr-duties-cardh"><span class="vr-eyebrow"><i></i>Missões do Oficial</span><span class="vr-mono">+${MISSION_XP} XP cada</span></div>
      <ul class="vr-duties-mis">${L.map(m => `<li class="${m.done ? "ok" : ""}"><i></i>${esc(m.txt)}</li>`).join("")}</ul></div>`;
  }
  function sugExists(s) { return st().list.some(d => d.status !== "feito" && d.status !== "abandonado" && U.norm(d.verb + " " + d.obj) === U.norm(s.verb + " " + s.obj)); }
  function sugBtn(s, i, attr, on) {
    const A = VR.areaOf(s.area), has = attr === "data-sug" && sugExists(s);
    return `<button class="vr-duties-sg ${on ? "on" : ""}" ${attr}="${i}" ${has ? "disabled" : ""} style="--c:${A.color}"><img src="${U.url("assets/px/bosses/" + SPRITE[s.area] + ".webp")}" alt=""><span><b>${esc(s.verb + " " + s.obj)}</b><small>${esc(s.anchor)} · ${esc(A.name)}${s.type === "habito" ? " · hábito" : ""}</small></span><i>${has || on ? "✓" : attr === "data-sug" ? "＋" : ""}</i></button>`;
  }
  function sugHtml(filter) { return `<div class="vr-duties-sug">${SUG.map((s, i) => [s, i]).filter(([s]) => !filter || filter(s)).map(([s, i]) => sugBtn(s, i, "data-sug")).join("")}</div>`; }
  async function useSug(i, after, intro) {
    const s = SUG[i]; if (!s) return;
    if (s.type === "habito" && !intro && !(await VR.campGuard("hábitos"))) return;
    const d = create(Object.assign({}, s)); if (!intro) announce(d); after && after();
  }
  function introHtml(sel) {
    return `<div class="vr-duties-intro"><span class="vr-eyebrow"><i></i>Primeira caçada</span>
      <h3 class="vr-h3">Seus 3 primeiros inimigos</h3>
      <p class="vr-hint">Cada dever real vira um monstro no mapa. Escolha até 3 para hoje: pequenos e concretos. Começar é o golpe mais difícil.</p>
      <div class="vr-duties-sug">${SUG.map((s, i) => sugBtn(s, i, "data-pick", sel.includes(i))).join("")}</div>
      <div class="vr-row between sticky"><button class="vr-btn ghost sm" data-skipintro>Eu crio os meus</button><button class="vr-btn" data-go ${sel.length ? "" : "disabled"}>Soltar ${sel.length || ""} no mapa</button></div></div>`;
  }

  function panel(tab) {
    ensureDay();
    const imp = importDojo();
    if (imp) setTimeout(() => VR.toast(`${imp} tarefa(s) antiga(s) do Dojo foram para a <b>Masmorra de espera</b>.`), 600);
    tab = tab || "hoje";
    let anchorSel = "", areaSel = "", pick = [], typed = "";
    VR.sheet({ title: "Quadro de Deveres", eyebrow: "Cada dever é um inimigo", cls: "full vr-duties-panel", render: sh => {
      const draw = () => {
        if (!sh.el.isConnected) return;
        const s = st(), L = s.list, act = activeToday();
        const first = !s.introDone && !L.length;
        const habits = L.filter(d => d.type === "habito" && d.status !== "abandonado");
        const bosses = L.filter(d => d.type === "chefe" && d.status !== "abandonado");
        const wait = L.filter(d => d.type !== "habito" && d.status === "espera");
        const fin = L.filter(d => d.type !== "habito" && (d.status === "feito" || d.status === "abandonado")).sort((a, b) => (b.doneAt || 0) - (a.doneAt || 0));
        const tabs = [["hoje", "Hoje", act.length], ["habitos", "Hábitos", habits.length], ["chefes", "Chefes", bosses.filter(b => b.status !== "feito").length], ["espera", "Espera", wait.length], ["feitos", "Feitos", fin.length]];
        const sc = sh.body.scrollTop;
        let html = `<div class="vr-tabs">${tabs.map(([k, n, c]) => `<button class="vr-tab ${tab === k ? "on" : ""}" data-t="${k}">${n}${c ? ` <small>${c}</small>` : ""}</button>`).join("")}</div>`;
        if (tab === "hoje") {
          if (first) html += introHtml(pick);
          else {
            const dn = doneToday();
            html += weekRing()
              + (VR.sleepLocked() ? `<div class="vr-duties-card sleep"><p class="vr-p"><b>Hora de dormir.</b> Depois do horário de sono nada dá XP. Sono é treino; os inimigos esperam.</p></div>` : "")
              + shortCard(act) + repairCard() + missionsCard()
              + `<div class="vr-duties-quick"><div class="vr-duties-qrow"><input class="vr-in" data-q placeholder="Ler 10 páginas depois do almoço" value="${esc(typed)}" enterkeyhint="done" aria-label="Novo inimigo: verbo + objeto + gatilho"><button class="vr-btn" data-qadd aria-label="Adicionar">＋</button></div>
                  <div class="vr-duties-chips scroll" data-anc>${ANCHORS.map(a => `<button class="vr-chip ${anchorSel === a ? "on" : ""}" data-qa="${esc(a)}">${esc(a)}</button>`).join("")}</div>
                  <div class="vr-duties-chips scroll">${Object.entries(VR.AREAS).map(([k, A]) => `<button class="vr-duties-ac ${areaSel === k ? "on" : ""}" style="--c:${A.color}" data-qr="${k}">${esc(A.name)}</button>`).join("")}</div></div>`
              + `<div class="vr-duties-list">${act.map(itemHtml).join("") || `<p class="vr-empty">Nenhum inimigo vivo hoje. Escreva um acima ou pegue uma sugestão.</p>`}</div>`
              + (dn.length ? `<p class="vr-duties-won"><span class="vr-eyebrow"><i></i>Vencidos hoje</span>${dn.map(d => `<span>${esc(d.title)}</span>`).join("")}</p>` : "")
              + `<details class="vr-duties-det"><summary>Sugestões para você</summary>${sugHtml(x => x.type !== "habito")}</details>`
              + `<div class="vr-row end sticky"><button class="vr-btn ghost" data-full>＋ Inimigo completo</button></div>`;
          }
        } else if (tab === "habitos") {
          html += `<p class="vr-hint">Hábitos voltam sozinhos nos dias marcados. Criar e mudar hábito é coisa do <b>Acampamento de domingo</b>.</p>
            <div class="vr-duties-list">${habits.map(d => { const due = habitDue(d), dn = habitDone(d); return `<button class="vr-duties-hb" data-h="${d.id}" style="--c:${VR.areaOf(d.area).color}"><span><b>${esc(d.title)}</b><small>${esc(d.anchor)} · ${habitSched(d)} · mín.: ${esc(d.min || "—")}</small></span><span class="vr-duties-strk" title="sequência">${streakOf(d)}</span><span class="vr-pill ${dn ? "ok" : due ? "gold" : "mid"}">${dn ? (d.log[today()].min ? "mínimo" : "feito") : due ? "hoje" : "folga"}</span></button>`; }).join("") || `<p class="vr-empty">Nenhum hábito ainda.</p>`}</div>
            <details class="vr-duties-det"><summary>Sugestões de hábito</summary>${sugHtml(x => x.type === "habito")}</details>
            <div class="vr-row end sticky"><button class="vr-btn" data-newh>＋ Novo hábito</button></div>`;
        } else if (tab === "chefes") {
          html += `<p class="vr-hint">Projetos grandes (TCC, edital) em fases. Cada fase = golpe de ${PHASE_XP} XP; derrotar = ${BOSS_XP} XP.</p>
            <div class="vr-duties-list">${bosses.map(d => { const n = d.steps.filter(x => x.done).length; return `<button class="vr-duties-boss ${d.status}" data-b="${d.id}"><img src="${U.url("assets/px/bosses/" + spriteOf(d) + ".webp")}" alt=""><span><b>${esc(d.title)}</b><small>${esc(VR.areaOf(d.area).name)} · ${n}/${d.steps.length} fases · ${d.status === "feito" ? "derrotado" : d.status === "espera" ? "na espera" : "hoje"}</small><span class="vr-bar mid thin"><i style="width:${100 * n / d.steps.length}%"></i></span></span></button>`; }).join("") || `<p class="vr-empty">Nenhum chefe. Um projeto grande com fases? Crie no acampamento.</p>`}</div>
            <div class="vr-row end sticky"><button class="vr-btn" data-newb>＋ Novo chefe</button></div>`;
        } else if (tab === "espera") {
          html += `<p class="vr-hint">Masmorra de espera: o que não cabe hoje. Limite: ${s.max} inimigos por dia (${countToday()} ativos).</p>
            <div class="vr-duties-list">${wait.map(d => `<div class="vr-duties-w" data-w="${d.id}" style="--c:${VR.areaOf(d.area).color}"><button data-open><b>${esc(d.title)}</b><small>${esc(VR.areaOf(d.area).name)}${d.anchor ? " · " + esc(d.anchor) : ""}${d.type === "nevoa" ? " · névoa" : ""}${d.src === "dojo" ? " · do Dojo" : ""}</small></button><button class="vr-btn sm" data-today>Hoje</button><button class="vr-x sm" data-del aria-label="Apagar">✕</button></div>`).join("") || `<p class="vr-empty">Nada esperando.</p>`}</div>
            ${wait.length > 1 ? `<div class="vr-row end sticky"><button class="vr-btn ghost sm danger-t" data-bulk>Apagar todos</button></div>` : ""}`;
        } else {
          html += `<div class="vr-duties-list">${fin.slice(0, 60).map(d => `<div class="vr-duties-f ${d.status}"><b>${esc(d.title)}</b><small>${d.status === "abandonado" ? "abandonado" : "vencido"} ${U.fmtDate(d.doneAt || 0)}${d.rankAtDeath ? ` · era ${RANKS[d.rankAtDeath].n}` : ""}${d.revenge ? ` · revanche +${d.revenge}` : ""}</small>${(d.notes || [])[0] ? `<small class="vr-duties-note">“${esc(d.notes[0].t)}”</small>` : ""}</div>`).join("") || `<p class="vr-empty">Os vencidos aparecem aqui.</p>`}</div>
            ${fin.length ? `<div class="vr-row end sticky"><button class="vr-btn ghost sm" data-clear>Limpar histórico</button></div>` : ""}`;
        }
        sh.set(html); sh.body.scrollTop = sc;
        const B = sh.body, $ = q => B.querySelector(q), on = (q, f) => { const b = $(q); if (b) b.onclick = f; };
        B.querySelectorAll("[data-t]").forEach(b => b.onclick = () => { tab = b.dataset.t; draw(); sh.body.scrollTop = 0; });
        // primeira vez
        B.querySelectorAll("[data-pick]").forEach(b => b.onclick = () => { const i = +b.dataset.pick; pick = pick.includes(i) ? pick.filter(x => x !== i) : pick.length < 3 ? pick.concat(i) : pick; draw(); });
        on("[data-go]", () => { const n = pick.length; pick.forEach(i => useSug(i, null, true)); st().introDone = true; VR.save(); VR.toast(`${n} inimigo(s) soltos perto de você. Vá até eles no mapa, ou bata daqui mesmo.`, "ok"); pick = []; draw(); });
        on("[data-skipintro]", () => { st().introDone = true; VR.save(); draw(); });
        // hoje
        on("[data-lim]", () => { s.max = s.max >= 5 ? 3 : s.max + 1; VR.save(); VR.toast(`Limite: <b>${s.max}</b> inimigos por dia. Menos é mais.`); draw(); });
        const q = $("[data-q]");
        const add = () => {
          typed = q.value; const r = quickAdd(q.value, anchorSel, areaSel, () => { typed = ""; anchorSel = ""; draw(); });
          if (r === true) { typed = ""; anchorSel = ""; areaSel = ""; draw(); }
          else if (r === "anchor") { const c = $("[data-anc]"); if (c) { c.classList.remove("need"); void c.offsetWidth; c.classList.add("need"); } }
        };
        if (q) { q.onkeydown = e => { if (e.key === "Enter") add(); }; q.oninput = () => { typed = q.value; }; }
        on("[data-qadd]", add);
        B.querySelectorAll("[data-qa]").forEach(b => b.onclick = () => { anchorSel = anchorSel === b.dataset.qa ? "" : b.dataset.qa; if (q) typed = q.value; if (anchorSel && typed.trim()) { add(); return; } draw(); });
        B.querySelectorAll("[data-qr]").forEach(b => b.onclick = () => { areaSel = areaSel === b.dataset.qr ? "" : b.dataset.qr; if (q) typed = q.value; draw(); });
        B.querySelectorAll("[data-mini]").forEach(b => b.onclick = () => { const d = get(b.dataset.mini); if (!d) return; if (d.min) minimal(d.id); else start(d.id); draw(); });
        B.querySelectorAll("[data-sug]").forEach(b => b.onclick = () => useSug(+b.dataset.sug, draw));
        on("[data-full]", () => dutyForm(null, null, draw));
        bindItems(B, draw);
        // hábitos / chefes
        B.querySelectorAll("[data-h]").forEach(el => el.onclick = () => { const d = get(el.dataset.h); if (habitDue(d) && !habitDone(d)) openCombat(d.id); else dutyForm(d, null, draw); });
        on("[data-newh]", async () => { if (await VR.campGuard("hábitos")) dutyForm(null, { type: "habito", __guarded: true }, draw); });
        B.querySelectorAll("[data-b]").forEach(el => el.onclick = () => openCombat(el.dataset.b));
        on("[data-newb]", async () => { if (await VR.campGuard("chefes")) dutyForm(null, { type: "chefe", __guarded: true, area: "projetos" }, draw); });
        // espera
        B.querySelectorAll("[data-w]").forEach(el => {
          const id = el.dataset.w;
          el.querySelector("[data-open]").onclick = () => openCombat(id);
          el.querySelector("[data-today]").onclick = () => { if (countToday() >= s.max) { VR.toast(`Hoje já tem ${s.max}. Vença ou adie um antes.`); return; } get(id).status = "hoje"; get(id).snooze = ""; VR.save(); refreshMap(); draw(); };
          el.querySelector("[data-del]").onclick = async () => { if (await VR.confirm("Apagar?", "Some da espera. Sem punição.", "Apagar")) { remove(id); draw(); } };
        });
        on("[data-bulk]", async () => { if (!(await VR.campGuard("apagar a espera inteira"))) return; if (await VR.confirm("Apagar todos da espera?", `${wait.length} somem.`, "Apagar")) { const ids = new Set(wait.map(d => d.id)); s.list = s.list.filter(d => !ids.has(d.id)); VR.save(); draw(); } });
        on("[data-clear]", async () => { if (!(await VR.campGuard("limpar o histórico"))) return; s.list = s.list.filter(d => !(d.type !== "habito" && (d.status === "feito" || d.status === "abandonado"))); VR.save(); draw(); });
      };
      panelDraw = draw;
      draw();
    } });
  }
  let panelDraw = null;
  /* quando uma folha de cima fecha (combate, cerco), o quadro se atualiza */
  VR.on("sheets", () => { if (panelDraw) setTimeout(() => { try { panelDraw(); } catch (e) { console.error(e); } }, 30); });

  /* ---------------- registros ---------------- */
  VR.registerPanel("deveres", { title: "Quadro de Deveres", desc: "Seus deveres reais viram inimigos", group: "vida", icon: "sword", open: a => panel(a) });
  VR.registerStation({ id: "quadro", name: "Quadro de Deveres", tile: "plate", desc: "Os deveres de hoje viram inimigos perto de você. Daqui dá para bater sem andar.", panel: "deveres", atrio: true, roam: true });
  VR.on("boot", () => { try { ensureDay(); refreshMap(); } catch (e) { console.error(e); } });

  /* ---------------- API pública ---------------- */
  VR.Duties = {
    all: () => (VR.S ? st().list : []),
    today: () => (VR.S ? activeToday() : []),
    get, create, hit, done, postpone, quick, start, minimal, split, abandon, remove,
    nemeses: () => (VR.S ? st().list.filter(d => (d.rank || 0) >= 2 && d.status !== "feito" && d.status !== "abandonado") : []),
    epithet, parse, isVague, missions, open: openCombat, panel, siege: openSiege, form: dutyForm,
    RANKS, SUG
  };
})(window.VR);
