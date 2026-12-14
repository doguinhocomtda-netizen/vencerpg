/* ==========================================================================
   Dojo da Memória v12 — Arena de Memorização
   · 4 modalidades: Números, Nomes, Rostos (nome + sobrenome) e Textos
   · 3 modos: Teste livre (cronômetro por item), Por tempo (quantos você
     consegue em X min) e Personalizado (N itens em X min, ex.: 500 dígitos/60 min)
   · mede o tempo gasto em cada item na memorização (1ª passada + revisões)
     e na recordação; sessão de feedback com diagnóstico, dicas dos livros e
     autoavaliação; testes de retenção em 1 e 7 dias (O'Brien)
   · sessão longa é salva a cada 10 s e pode ser retomada se o app fechar
   lucide-names: hourglass hash users scan-face scroll-text trophy play clock brain flag check x arrow-left chevron-right chevron-left history repeat sliders target
   ========================================================================== */
(() => {
  const esc = U.esc;
  const DAY = 86400000;
  const now = () => Date.now();

  const A = () => {
    const s = Store.s;
    if (!s.arena) s.arena = { hist: [], codeMemo: {}, live: null, prefs: {} };
    const a = s.arena;
    a.hist = a.hist || []; a.codeMemo = a.codeMemo || {}; a.prefs = a.prefs || {};
    return a;
  };

  /* ---------------- modalidades, modos e predefinições ---------------- */
  const DISC = {
    numeros: { n: "Números", ic: "hash", unit: "dígitos", desc: "Dígitos aleatórios em grupos (pares, PAO de 6…)." },
    nomes:   { n: "Nomes", ic: "users", unit: "nomes", desc: "Lista de nomes completos para lembrar em ordem." },
    rostos:  { n: "Rostos", ic: "scan-face", unit: "pontos", desc: "Rosto + nome e sobrenome; na prova os rostos vêm embaralhados." },
    textos:  { n: "Textos", ic: "scroll-text", unit: "palavras", desc: "Poemas, artigos de lei ou textos da sua biblioteca, em trechos." }
  };
  const MODES = {
    livre:  { n: "Teste livre", d: "Sem limite de tempo: o app cronometra cada item." },
    tempo:  { n: "Por tempo", d: "Só o tempo é fixo: quantos itens você consegue?" },
    custom: { n: "Personalizado", d: "Você escolhe quantidade e tempo (ex.: 500 dígitos em 60 min)." }
  };
  const PRESETS = {
    numeros: [
      { l: "80 dígitos · 1 min", mode: "custom", n: 80, t: 1 },
      { l: "Por tempo · 2 min", mode: "tempo", t: 2 },
      { l: "Speed Numbers · 5 min", mode: "tempo", t: 5 },
      { l: "Maratona · 15 min", mode: "tempo", t: 15 },
      { l: "Hour Numbers · 500 em 60 min", mode: "custom", n: 500, t: 60 }
    ],
    nomes: [
      { l: "Por tempo · 2 min", mode: "tempo", t: 2 },
      { l: "20 nomes · 5 min", mode: "custom", n: 20, t: 5 },
      { l: "Por tempo · 15 min", mode: "tempo", t: 15 }
    ],
    rostos: [
      { l: "Por tempo · 2 min", mode: "tempo", t: 2 },
      { l: "Nomes e rostos · 5 min", mode: "tempo", t: 5 },
      { l: "30 rostos · 15 min", mode: "custom", n: 30, t: 15 }
    ],
    textos: [
      { l: "Por tempo · 2 min", mode: "tempo", t: 2 },
      { l: "Por tempo · 10 min", mode: "tempo", t: 10 },
      { l: "Texto inteiro · 15 min", mode: "custom", n: 0, t: 15 }
    ]
  };
  const DEF = {
    numeros: { mode: "livre", n: 40, t: 5, g: 2, recall: "livre", pal: "" },
    nomes:   { mode: "livre", n: 15, t: 5, recall: "livre", pal: "" },
    rostos:  { mode: "livre", n: 8, t: 5, recall: "livre" },
    textos:  { mode: "livre", n: 0, t: 10, recall: "livre", src: "b:camoes", chunk: "linha" }
  };
  const cfgOf = d => { const p = A().prefs; p[d] = Object.assign({}, DEF[d], p[d] || {}); return p[d]; };

  /* ---------------- geradores ---------------- */
  const FIRST_F = ["Ana", "Beatriz", "Carla", "Débora", "Elisa", "Fernanda", "Gabriela", "Helena", "Isabela", "Júlia", "Larissa", "Marina", "Natália", "Olívia", "Paula", "Rafaela", "Sofia", "Tainá", "Vitória", "Yasmin", "Alice", "Bianca", "Cecília", "Diana", "Eduarda", "Flávia", "Giovana", "Heloísa", "Iara", "Joana", "Kátia", "Lívia", "Mirela", "Nina", "Priscila", "Raquel", "Sabrina", "Teresa", "Úrsula", "Valentina"];
  const FIRST_M = ["Bruno", "Caio", "Daniel", "Eduardo", "Felipe", "Gustavo", "Heitor", "Igor", "João", "Kaique", "Leonardo", "Marcos", "Nícolas", "Otávio", "Pedro", "Renato", "Samuel", "Tiago", "Vinícius", "Wagner", "André", "Benício", "César", "Davi", "Enzo", "Fábio", "Gabriel", "Henrique", "Ícaro", "Jorge", "Lucas", "Mateus", "Noah", "Orlando", "Paulo", "Rodrigo", "Sérgio", "Túlio", "Ulisses", "Xavier"];
  const LAST = ["Silva", "Santos", "Oliveira", "Souza", "Rodrigues", "Ferreira", "Alves", "Pereira", "Lima", "Gomes", "Costa", "Ribeiro", "Martins", "Carvalho", "Almeida", "Lopes", "Soares", "Fernandes", "Vieira", "Barbosa", "Rocha", "Dias", "Nascimento", "Andrade", "Moreira", "Nunes", "Marques", "Machado", "Mendes", "Freitas", "Cardoso", "Ramos", "Gonçalves", "Santana", "Teixeira", "Moura", "Campos", "Correia", "Pinto", "Araújo", "Cavalcanti", "Batista", "Monteiro", "Bezerra", "Farias", "Siqueira", "Brandão", "Queiroz", "Toledo", "Peixoto", "Aragão", "Falcão", "Leite", "Barros", "Melo", "Pacheco", "Coelho", "Guimarães", "Tavares", "Prado"];

  function genNumbers(run, groups) {
    const g = run.cfg.g;
    for (let k = 0; k < groups; k++) { let s = ""; for (let i = 0; i < g; i++) s += U.rand(10); run.items.push(s); }
  }
  function genNames(run, count) {
    const used = new Set(run.items.map(x => x.first + " " + x.last));
    let guard = 0;
    while (count > 0 && guard++ < 5000) {
      const f = Math.random() < 0.5;
      const p = { first: U.pick(f ? FIRST_F : FIRST_M), last: U.pick(LAST) };
      const k = p.first + " " + p.last; if (used.has(k)) continue;
      // evita o mesmo primeiro nome repetido em sequência curta
      if (run.items.slice(-12).some(x => x.first === p.first)) continue;
      used.add(k); run.items.push(p); count--;
    }
  }
  function genFaces(run, count) {
    const used = new Set(run.items.map(x => x.first));
    let guard = 0;
    while (count > 0 && guard++ < 5000) {
      let face; try { face = Academy.randomFace(run.items.length); } catch (e) { face = { h: {} }; }
      const fem = face.h && face.h.gender === "f";
      const first = U.pick(fem ? FIRST_F : FIRST_M); if (used.has(first)) continue;
      used.add(first);
      run.items.push({ h: face.h, first, last: U.pick(LAST) });
      count--;
    }
  }

  /* textos prontos (domínio público / texto oficial de lei) */
  const BUILTIN = {
    camoes: { t: "Camões · Amor é fogo que arde sem se ver", x: "Amor é fogo que arde sem se ver,\né ferida que dói, e não se sente;\né um contentamento descontente,\né dor que desatina sem doer.\nÉ um não querer mais que bem querer;\né um andar solitário entre a gente;\né nunca contentar-se de contente;\né um cuidar que ganha em se perder.\nÉ querer estar preso por vontade;\né servir a quem vence, o vencedor;\né ter com quem nos mata, lealdade.\nMas como causar pode seu favor\nnos corações humanos amizade,\nse tão contrário a si é o mesmo Amor?" },
    exilio: { t: "Gonçalves Dias · Canção do Exílio", x: "Minha terra tem palmeiras,\nOnde canta o Sabiá;\nAs aves, que aqui gorjeiam,\nNão gorjeiam como lá.\nNosso céu tem mais estrelas,\nNossas várzeas têm mais flores,\nNossos bosques têm mais vida,\nNossa vida mais amores.\nEm cismar, sozinho, à noite,\nMais prazer encontro eu lá;\nMinha terra tem palmeiras,\nOnde canta o Sabiá.\nMinha terra tem primores,\nQue tais não encontro eu cá;\nEm cismar — sozinho, à noite —\nMais prazer encontro eu lá;\nMinha terra tem palmeiras,\nOnde canta o Sabiá.\nNão permita Deus que eu morra,\nSem que eu volte para lá;\nSem que desfrute os primores\nQue não encontro por cá;\nSem qu'inda aviste as palmeiras,\nOnde canta o Sabiá." },
    cf5: { t: "CF/88 · Art. 5º, caput", x: "Art. 5º Todos são iguais perante a lei, sem distinção de qualquer natureza, garantindo-se aos brasileiros e aos estrangeiros residentes no País a inviolabilidade do direito à vida, à liberdade, à igualdade, à segurança e à propriedade, nos termos seguintes:" },
    cf144: { t: "CF/88 · Art. 144 (órgãos da segurança pública)", x: "Art. 144. A segurança pública, dever do Estado, direito e responsabilidade de todos, é exercida para a preservação da ordem pública e da incolumidade das pessoas e do patrimônio, através dos seguintes órgãos:\nI - polícia federal;\nII - polícia rodoviária federal;\nIII - polícia ferroviária federal;\nIV - polícias civis;\nV - polícias militares e corpos de bombeiros militares;\nVI - polícias penais federal, estaduais e distrital." }
  };
  function textSources() {
    const out = Object.entries(BUILTIN).map(([k, v]) => ({ id: "b:" + k, t: v.t, x: v.x }));
    (Store.s.library || []).forEach(it => { if (it.rawText && it.rawText.trim()) out.push({ id: "l:" + it.id, t: it.title, x: it.rawText }); });
    return out;
  }
  function chunkText(x, mode) {
    const clean = String(x || "").replace(/\r/g, "").trim();
    if (mode === "linha") return clean.split("\n").map(s => s.trim()).filter(Boolean);
    const per = Number(mode) || 5;
    const w = clean.replace(/\s+/g, " ").split(" ").filter(Boolean), out = [];
    for (let i = 0; i < w.length; i += per) out.push(w.slice(i, i + per).join(" "));
    return out;
  }
  const words = s => U.norm(s).split(" ").filter(Boolean).length;

  /* ---------------- estado ---------------- */
  let root = null, view = "nova", disc = "numeros", run = null, timer = null, lastSnap = 0, fbView = null;

  function stopTimer() { if (timer) clearInterval(timer); timer = null; }

  function newRun() {
    const c = Object.assign({}, cfgOf(disc));
    if (c.mode === "livre") c.t = 0;
    if (c.mode === "tempo") c.n = 0;
    const r = {
      id: "ar_" + now(), ts: now(), disc, mode: c.mode, cfg: c, items: [], order: null,
      limitMs: c.mode === "livre" ? 0 : Math.round(Number(c.t) * 60000), cur: 0, maxSeen: 0,
      dwell: [], first: [], visits: [], left1: [], answers: [], recallT: [], phase: "mem",
      memoMs: 0, recallMs: 0, elapsedMem: 0, elapsedRec: 0
    };
    if (disc === "numeros") {
      const g = Math.max(1, Math.min(8, Number(c.g) || 2)); c.g = g;
      const groups = c.mode === "tempo" ? 30 : Math.max(1, Math.ceil((Number(c.n) || 40) / g));
      genNumbers(r, groups);
    } else if (disc === "nomes") genNames(r, c.mode === "tempo" ? 12 : Math.max(1, Number(c.n) || 15));
    else if (disc === "rostos") genFaces(r, c.mode === "tempo" ? 8 : Math.max(1, Number(c.n) || 8));
    else {
      const src = textSources().find(s => s.id === c.src) || textSources()[0];
      c.srcTitle = src.t;
      let ch = chunkText(src.x, c.chunk);
      if (c.mode === "custom" && Number(c.n) > 0) { const out = []; let wc = 0; for (const x of ch) { if (wc >= Number(c.n)) break; out.push(x); wc += words(x); } ch = out; }
      r.items = ch;
    }
    if (disc === "numeros" || disc === "nomes") {
      const p = c.pal ? Store.s.palaces.find(x => x.id === c.pal) : null;
      if (p && p.loci.length) { r.loci = p.loci.map(l => l.name + (l.room ? " (" + l.room + ")" : "")); r.palName = p.name; try { Store.usePalace(p.id, "Arena: " + DISC[disc].n); } catch (e) {} }
    }
    return r;
  }

  const isOpen = r => r.mode === "tempo" && r.disc !== "textos";
  function ensureAhead() {
    if (!run || !isOpen(run) || run.cur < run.items.length - 4) return;
    if (run.disc === "numeros") genNumbers(run, 20);
    else if (run.disc === "nomes") genNames(run, 10);
    else if (run.disc === "rostos") genFaces(run, 6);
    drawBoard();
  }

  /* ---------------- cronometragem por item ---------------- */
  let segStart = 0;
  function closeSeg() {
    if (!run || run.phase !== "mem" || !segStart) return;
    const i = run.cur, d = Math.max(0, now() - segStart);
    run.dwell[i] = (run.dwell[i] || 0) + d;
    if (!run.left1[i]) run.first[i] = (run.first[i] || 0) + d;
    segStart = now();
  }
  function goItem(to) {
    if (!run || run.phase !== "mem") return;
    if (to < 0) to = 0;
    if (to >= run.items.length) { if (!isOpen(run)) to = run.items.length - 1; }
    if (to === run.cur) return;
    closeSeg();
    run.left1[run.cur] = 1;
    run.cur = to;
    run.visits[to] = (run.visits[to] || 0) + 1;
    run.maxSeen = Math.max(run.maxSeen, to);
    ensureAhead();
    drawFocus();
  }
  document.addEventListener("visibilitychange", () => {
    if (!run || run.phase !== "mem") return;
    if (document.hidden) { closeSeg(); segStart = 0; snapshot(true); } else segStart = now();
  });

  /* ---------------- salvar / retomar ---------------- */
  function snapshot(force) {
    if (!run || !["mem", "recall"].includes(run.phase)) return;
    if (!force && now() - lastSnap < 10000) return;
    lastSnap = now();
    if (run.phase === "mem") run.elapsedMem = now() - run.t0; else run.elapsedRec = now() - run.rt0;
    A().live = JSON.parse(JSON.stringify(run));
    Store.save();
  }
  function resume() {
    const l = A().live; if (!l) return;
    run = l; A().live = null;
    disc = run.disc;
    if (run.phase === "mem") { run.t0 = now() - (run.elapsedMem || 0); segStart = now(); }
    else { run.rt0 = now() - (run.elapsedRec || 0); run.lastFill = now(); }
    startTimer(); draw();
  }

  /* ---------------- início / fim das fases ---------------- */
  function start() {
    run = newRun();
    if (!run.items.length) { U.toast("Esse texto está vazio."); run = null; return; }
    run.t0 = now(); segStart = now(); run.visits[0] = 1;
    startTimer(); draw();
  }
  function startTimer() {
    stopTimer();
    timer = setInterval(tick, 250);
  }
  const fmt = ms => { ms = Math.max(0, ms); const s = Math.floor(ms / 1000), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60); return (h ? h + ":" + U.pad(m) : m) + ":" + U.pad(s % 60); };
  function tick() {
    if (!run || !root || !root.isConnected) return;
    const t = now();
    if (run.phase === "mem") {
      const el = t - run.t0, tEl = root.querySelector("#arT"), bar = root.querySelector("#arBar");
      if (run.limitMs) {
        const left = run.limitMs - el;
        if (tEl) { tEl.textContent = fmt(left); tEl.classList.toggle("is-low", left < Math.min(30000, run.limitMs * 0.15)); }
        if (bar) bar.style.width = Math.max(0, left / run.limitMs * 100) + "%";
        if (left <= 0) { endMem(true); return; }
      } else if (tEl) tEl.textContent = fmt(el);
      const it = root.querySelector("#arItemT");
      if (it) it.textContent = (((run.dwell[run.cur] || 0) + (segStart ? t - segStart : 0)) / 1000).toFixed(1) + " s neste item";
    } else if (run.phase === "recall") {
      const el = t - run.rt0, tEl = root.querySelector("#arT");
      if (run.recallLimitMs) {
        const left = run.recallLimitMs - el;
        if (tEl) { tEl.textContent = fmt(left); tEl.classList.toggle("is-low", left < 30000); }
        if (left <= 0) { submitRecall(true); return; }
      } else if (tEl) tEl.textContent = fmt(el);
    }
    snapshot(false);
  }
  function endMem(auto) {
    if (!run || run.phase !== "mem") return;
    closeSeg(); segStart = 0;
    run.left1[run.cur] = 1;
    run.memoMs = Math.min(now() - run.t0, run.limitMs || Infinity);
    // por tempo: só entra na prova o que você chegou a ver
    run.n = run.mode === "tempo" ? run.maxSeen + 1 : run.items.length;
    if (run.disc === "rostos") run.order = U.shuffle([...Array(run.n).keys()]);
    const rc = run.cfg.recall;
    run.recallLimitMs = rc === "igual" ? Math.max(60000, run.memoMs) : rc === "dobro" ? Math.max(120000, run.memoMs * 2) : 0;
    run.phase = "recall"; run.rt0 = now(); run.lastFill = now();
    run.answers = Array(run.n).fill(""); run.recallT = Array(run.n).fill(null);
    if (auto) U.toast("Tempo de memorização esgotado. Hora de recordar!");
    draw();
  }

  /* ---------------- correção ---------------- */
  const n2 = s => U.norm(s).replace(/\s+/g, " ");
  function scoreRun(r) {
    const res = [];
    let score = 0, max = 0;
    if (r.disc === "numeros") {
      for (let i = 0; i < r.n; i++) {
        const exp = r.items[i], got = String(r.answers[i] || "").replace(/\D/g, "");
        let ok = 0; for (let k = 0; k < exp.length; k++) if (got[k] === exp[k]) ok++;
        score += ok; max += exp.length;
        let kind = "ok";
        if (!got) kind = r.visits[i] ? "branco" : "naoVisto";
        else if (got !== exp) {
          if (got.length === exp.length && [...got].sort().join("") === [...exp].sort().join("")) kind = "transp";
          else if (r.items[i - 1] === got || r.items[i + 1] === got) kind = "ordem";
          else kind = "troca";
        }
        res.push({ c: ok / exp.length, kind, got, exp });
      }
    } else if (r.disc === "nomes" || r.disc === "rostos") {
      const all = r.items.slice(0, r.n).map(p => n2(p.first + " " + p.last));
      for (let i = 0; i < r.n; i++) {
        const p = r.items[i], got = n2(r.answers[i] || ""), parts = got.split(" ").filter(Boolean);
        const okF = parts.some(w => w === n2(p.first) || U.lev(w, n2(p.first)) <= (p.first.length > 5 ? 1 : 0));
        const okL = parts.some(w => w === n2(p.last) || U.lev(w, n2(p.last)) <= (p.last.length > 5 ? 1 : 0));
        let kind = "ok", c;
        if (!got) kind = r.visits[i] ? "branco" : "naoVisto";
        else if (okF && okL) kind = got === n2(p.first + " " + p.last) ? "ok" : "grafia";
        else if (all.some((x, j) => j !== i && (x === got || x.split(" ")[0] === parts[0]))) kind = "trocou";
        else if (okF || okL) kind = "parcial";
        else kind = "troca";
        if (r.disc === "rostos") { const pts = (okF ? 1 : 0) + (okL ? 1 : 0); score += pts; max += 2; c = pts / 2; }
        else { c = okF && okL ? 1 : okF || okL ? 0.5 : 0; score += okF && okL ? 1 : 0; max += 1; }
        res.push({ c, kind, got: r.answers[i] || "", exp: p.first + " " + p.last });
      }
    } else {
      for (let i = 0; i < r.n; i++) {
        const exp = r.items[i], got = r.answers[i] || "", w = words(exp);
        const lcs = got.trim() ? U.wordLCS(got, exp) : 0, ok = Math.round(lcs * w);
        score += ok; max += w;
        res.push({ c: w ? ok / w : 0, kind: !got.trim() ? (r.visits[i] ? "branco" : "naoVisto") : ok === w ? "ok" : "parcial", got, exp });
      }
    }
    return { res, score, max, acc: max ? score / max : 0 };
  }

  function submitRecall(auto) {
    if (!run || run.phase !== "recall") return;
    collectAnswers();
    run.recallMs = now() - run.rt0;
    const sc = scoreRun(run);
    run.res = sc.res; run.score = sc.score; run.max = sc.max; run.acc = sc.acc;
    run.phase = "fb";
    stopTimer();
    A().live = null;
    if (run.retentionOf) { saveRetention(); }
    else saveSession();
    if (auto) U.toast("Tempo de recordação esgotado.");
    fbView = run; draw();
  }

  /* ---------------- persistência e recordes ---------------- */
  const keyOf = r => r.disc + "|" + r.mode + "|" + (r.mode === "custom" ? r.cfg.n + "/" + r.cfg.t : r.mode === "tempo" ? r.cfg.t : r.cfg.n) + (r.disc === "numeros" ? "|g" + r.cfg.g : "") + (r.disc === "textos" ? "|" + r.cfg.src : "");
  function saveSession() {
    const r = run, a = A();
    const prev = a.hist.filter(h => h.key === keyOf(r));
    r.key = keyOf(r);
    r.prevBest = prev.length ? Math.max(...prev.map(h => h.score)) : null;
    r.prevAvg = prev.length ? U.mean(prev.slice(-5).map(h => h.acc)) : null;
    r.ret = [{ d: 1, due: r.ts + DAY }, { d: 7, due: r.ts + 7 * DAY }];
    // tempo de memorização por par 00–99 (números), para achar os códigos lentos
    if (r.disc === "numeros") {
      for (let i = 0; i < r.n; i++) {
        const g = r.items[i], d = r.first[i] || r.dwell[i];
        if (!d || g.length < 2) continue;
        const pairs = []; for (let k = 0; k + 1 < g.length; k += 2) pairs.push(g.slice(k, k + 2));
        pairs.forEach(c => { const arr = a.codeMemo[c] || (a.codeMemo[c] = []); arr.push(Math.round(d / pairs.length)); if (arr.length > 12) arr.shift(); });
        if (r.answers[i]) pairs.forEach((c, k) => { try { Store.touchCode(c, String(r.answers[i]).slice(k * 2, k * 2 + 2) === c); } catch (e) {} });
      }
    }
    a.hist.push(stripRun(r));
    if (a.hist.length > 80) a.hist.splice(0, a.hist.length - 80);
    try { Store.logSession("arena", { disc: r.disc, mode: r.mode, score: r.score, max: r.max, memoMs: r.memoMs }); } catch (e) { Store.save(); }
    // XP e golpes na Jornada
    try {
      const hits = Math.max(1, Math.round(r.acc * 6));
      for (let k = 0; k < hits; k++) Quest.feedHit(true, "Arena: " + DISC[r.disc].n);
      if (r.acc < 0.5) Quest.feedHit(false, "Arena: " + DISC[r.disc].n);
    } catch (e) {}
  }
  function stripRun(r) {
    const o = {};
    ["id", "ts", "disc", "mode", "cfg", "items", "order", "n", "dwell", "first", "visits", "answers", "recallT", "res", "memoMs", "recallMs", "limitMs", "recallLimitMs", "score", "max", "acc", "key", "prevBest", "prevAvg", "ret", "fb", "palName", "loci", "maxSeen"].forEach(k => { if (r[k] !== undefined) o[k] = r[k]; });
    o.items = (r.items || []).slice(0, r.n);
    return o;
  }
  function saveRetention() {
    const h = A().hist.find(x => x.id === run.retentionOf); if (!h) return;
    const slot = h.ret && h.ret[run.retIdx];
    if (slot) { slot.done = now(); slot.score = run.score; slot.acc = run.acc; slot.answers = run.answers; }
    Store.save();
    try { for (let k = 0; k < Math.max(1, Math.round(run.acc * 4)); k++) Quest.feedHit(true, "Arena: retenção"); } catch (e) {}
  }
  function startRetention(id, idx) {
    const h = A().hist.find(x => x.id === id); if (!h) return;
    run = JSON.parse(JSON.stringify(h));
    run.retentionOf = id; run.retIdx = idx; run.orig = { score: h.score, acc: h.acc };
    run.phase = "recall"; run.rt0 = now(); run.lastFill = now();
    if (run.disc === "rostos") run.order = U.shuffle([...Array(run.n).keys()]);
    run.answers = Array(run.n).fill(""); run.recallT = Array(run.n).fill(null); run.recallLimitMs = 0;
    disc = run.disc; startTimer(); draw();
  }
  const dueRetention = () => {
    const out = [];
    A().hist.forEach(h => (h.ret || []).forEach((s, i) => { if (!s.done && s.due <= now() && now() - s.due < 14 * DAY) out.push({ h, i, s }); }));
    return out.sort((a, b) => a.s.due - b.s.due);
  };

  /* ---------------- análise para a sessão de feedback ---------------- */
  const sec = ms => ms == null ? "—" : (ms / 1000).toFixed(ms < 10000 ? 1 : 0) + " s";
  const itemLabel = (r, i) => r.disc === "numeros" ? r.items[i] : r.disc === "textos" ? "trecho " + (i + 1) : r.items[i].first + " " + r.items[i].last;
  function analyze(r) {
    const N = r.n, res = r.res || [];
    const idx = [...Array(N).keys()];
    const seen = idx.filter(i => r.dwell[i]);
    const good = seen.filter(i => res[i] && res[i].c >= 1), bad = seen.filter(i => res[i] && res[i].c < 1);
    const avg = arr => arr.length ? U.mean(arr.map(i => r.first[i] || r.dwell[i])) : null;
    const an = {
      N, seen: seen.length, acc: r.acc, score: r.score, max: r.max,
      pace: seen.length ? r.memoMs / seen.length : null,
      avgGood: avg(good), avgBad: avg(bad),
      slow: seen.slice().sort((a, b) => (r.dwell[b] || 0) - (r.dwell[a] || 0)).slice(0, 8),
      reviewed: idx.filter(i => (r.visits[i] || 0) > 1).length,
      reviewMs: idx.reduce((s, i) => s + Math.max(0, (r.dwell[i] || 0) - (r.first[i] || 0)), 0),
      unused: r.limitMs ? Math.max(0, r.limitMs - r.memoMs) : 0,
      kinds: {}, quarters: []
    };
    res.forEach(x => { if (x.kind !== "ok") an.kinds[x.kind] = (an.kinds[x.kind] || 0) + 1; });
    const q = Math.max(1, Math.ceil(N / 4));
    for (let k = 0; k < 4 && k * q < N; k++) { const part = res.slice(k * q, (k + 1) * q); an.quarters.push(part.length ? U.mean(part.map(x => x.c)) : 0); }
    const rt = (r.recallT || []).filter(v => v != null);
    an.recallAvg = rt.length ? U.mean(rt) : null;
    an.slowRecall = idx.filter(i => r.recallT && r.recallT[i] != null).sort((a, b) => r.recallT[b] - r.recallT[a]).slice(0, 5);
    if (r.disc === "numeros") {
      const pc = {};
      idx.forEach(i => {
        const g = r.items[i], got = String(r.answers[i] || ""), d = r.first[i] || r.dwell[i] || 0;
        for (let k = 0; k + 1 < g.length; k += 2) { const c = g.slice(k, k + 2), o = pc[c] || (pc[c] = { c, t: [], err: 0 }); if (d) o.t.push(d / Math.floor(g.length / 2)); if (got.slice(k, k + 2) !== c) o.err++; }
      });
      an.pairs = Object.values(pc).map(o => ({ c: o.c, t: o.t.length ? U.mean(o.t) : null, err: o.err })).filter(o => o.t != null).sort((a, b) => b.t - a.t);
    }
    an.tips = tips(r, an);
    an.next = nextSuggestion(r, an);
    return an;
  }

  function tips(r, an) {
    const out = [], k = an.kinds, wrong = (r.res || []).filter(x => x.c < 1).length;
    if (an.avgBad != null && an.avgGood != null && wrong >= 2) {
      if (an.avgBad < an.avgGood * 0.8) out.push({ src: "O'Brien", t: `Você errou justamente onde passou mais rápido (${sec(an.avgBad)} contra ${sec(an.avgGood)} nos acertos). A imagem não chegou a se formar. Nesses pontos, desacelere até ver a cena com nitidez; a velocidade vem depois, com confiança no método.` });
      else if (an.avgBad > an.avgGood * 1.25) out.push({ src: "Lorayne & Lucas", t: `Os erros ficaram nos itens em que você travou (${sec(an.avgBad)} contra ${sec(an.avgGood)}). Isso indica imagem fraca ou que demora a aparecer. Deixe essas imagens prontas antes da próxima prova${r.disc === "numeros" ? " (Cirurgia PAO, logo abaixo)" : ""}, com ação, exagero e absurdo.` });
    }
    if ((k.ordem || 0) + (k.trocou || 0) >= 2) out.push({ src: "Rhetorica ad Herennium", t: `${(k.ordem || 0) + (k.trocou || 0)} itens saíram do lugar ou foram trocados entre si. É sinal de lóci parecidos demais ou de imagens sem ligação forte com o lugar. A regra antiga é usar lugares distintos, em ordem fixa, e marcar cada 5º lócus.` });
    if ((k.branco || 0) >= 2) out.push({ src: "Ad Herennium / O'Brien", t: `${k.branco} em branco: você passou pelo item, mas ele não ficou. Costuma ser um lócus vazio ou uma imagem passiva. Faça a imagem interagir com o lugar (bater, quebrar, molhar) e percorra a rota de novo antes de recordar.` });
    if (k.transp) out.push({ src: "Dellis", t: `${k.transp} grupo(s) com dígitos certos e ordem errada. Garanta que a imagem guarde a ordem: no PAO, pessoa (1º par) faz ação (2º) com objeto (3º), sempre nessa sequência.` });
    if (k.grafia) out.push({ src: "Lorayne", t: `${k.grafia} nome(s) com a grafia quase certa. A palavra substituta está funcionando; ajuste o detalhe que diferencia (ex.: Mirela × Marina) dentro da própria imagem.` });
    if (k.parcial && (r.disc === "nomes" || r.disc === "rostos")) out.push({ src: "Dellis · SEE–LINK–GO", t: `${k.parcial} meio acerto (só nome ou só sobrenome). Ligue as duas imagens numa única cena presa ao traço marcante do rosto, não em duas cenas soltas.` });
    if (an.reviewed === 0 && an.unused > 15000 && an.acc < 1) out.push({ src: "O'Brien", t: `Sobraram ${fmt(an.unused)} e você não revisou nada. Use o tempo restante para percorrer a rota mais uma vez antes de recordar. Revisar custa pouco e segura o que estava fraco.` });
    if (an.quarters.length === 4) {
      const [a, , , d] = an.quarters;
      if (d < a - 0.2) out.push({ src: "Atkinson", t: `A precisão caiu no final (${Math.round(a * 100)}% no início, ${Math.round(d * 100)}% no último quarto). É atenção cansada. Em provas longas, faça blocos com uma pausa curta e uma revisão rápida a cada bloco.` });
      else if (a < d - 0.2) out.push({ src: "O'Brien", t: `O começo foi o mais fraco (${Math.round(a * 100)}%). Faça um aquecimento de 1 minuto (Flash ou Latência) antes de começar a prova.` });
    }
    if (r.disc === "textos" && an.acc < 0.8) out.push({ src: "Quintiliano / Lynne Kelly", t: "Para texto literal, decore por partes curtas e marque cada parte com um sinal (uma imagem num lócus). Depois junte as partes em voz alta, sem olhar. Quintiliano recomenda dividir, e não ler o todo de uma vez." });
    if (an.acc >= 0.95) out.push({ src: "Dojo", t: "Acima de 95%: está fácil demais para treinar. Suba a carga (mais itens ou menos tempo) para continuar evoluindo." });
    if (!out.length) out.push({ src: "Dojo", t: "Sem padrão claro de erro. Repita a mesma configuração mais 2 ou 3 vezes para ter base de comparação." });
    return out.slice(0, 5);
  }
  function nextSuggestion(r, an) {
    const c = r.cfg, d = DISC[r.disc];
    if (r.mode === "tempo") return an.acc >= 0.9 ? `Mesmo tempo (${c.t} min), meta de ${Math.ceil(r.n * 1.15)} ${r.disc === "numeros" ? "grupos" : "itens"} vistos.` : `Mesmo tempo, mas priorize a precisão: meta de ${Math.max(90, Math.round(an.acc * 100) + 10)}% de acertos.`;
    if (r.mode === "custom") return an.acc >= 0.9 ? `Personalizado: ${Math.ceil((c.n || r.max) * 1.15)} ${d.unit} em ${c.t} min.` : an.acc < 0.7 ? `Personalizado: ${Math.max(1, Math.floor((c.n || r.max) * 0.8))} ${d.unit} em ${c.t} min.` : `Repita ${c.n || "o texto"} em ${c.t} min até passar de 90%.`;
    return an.acc >= 0.9 ? `Teste livre com ${Math.ceil((c.n || r.n) * 1.2)} ${r.disc === "numeros" ? "dígitos" : "itens"}; tente baixar o tempo médio por item.` : "Repita o teste livre com a mesma quantidade e mire nos itens lentos.";
  }

  /* ---------------- desenho ---------------- */
  function draw() {
    if (!root) return;
    if (run && run.phase === "mem") return drawMem();
    if (run && run.phase === "recall") return drawRecall();
    if (fbView) return drawFeedback(fbView);
    drawHome();
  }

  function head(extra = "") {
    return `<div class="page-head"><div><h1>Arena de Memorização</h1><p>Teste cronometrado, treino por tempo e provas personalizadas de números, nomes, rostos e textos.</p></div>${extra}</div>`;
  }

  function drawHome() {
    const a = A(), live = a.live, due = dueRetention();
    root.innerHTML = `${head()}
      ${live ? `<div class="card ar-alert"><div><b>Sessão interrompida</b><small>${esc(DISC[live.disc].n)} · ${esc(MODES[live.mode].n)} · ${live.phase === "mem" ? "memorização" : "recordação"} em andamento</small></div><div class="row"><button class="btn btn-primary btn-sm" data-resume><i data-lucide="play"></i> Continuar</button><button class="btn btn-ghost btn-sm" data-drop>Descartar</button></div></div>` : ""}
      ${due.length ? `<div class="card ar-alert ar-ret"><div><b>Teste de retenção</b><small>${due.length} prova(s) para recordar de novo, sem rever. O'Brien revisa depois de 24 h e de 1 semana.</small></div><div class="row">${due.slice(0, 3).map(x => `<button class="btn btn-sm" data-ret="${x.h.id}" data-ri="${x.i}"><i data-lucide="repeat"></i> ${esc(DISC[x.h.disc].n)} · ${x.s.d === 1 ? "24 h" : "7 dias"}</button>`).join("")}</div></div>` : ""}
      <div class="tabs ar-tabs"><button class="tab-btn ${view === "nova" ? "active" : ""}" data-view="nova"><i data-lucide="play"></i> Nova prova</button><button class="tab-btn ${view === "hist" ? "active" : ""}" data-view="hist"><i data-lucide="history"></i> Histórico &amp; recordes</button></div>
      <div id="arBody"></div>`;
    root.querySelectorAll("[data-view]").forEach(b => b.onclick = () => { view = b.dataset.view; draw(); });
    const rb = root.querySelector("[data-resume]"); if (rb) rb.onclick = resume;
    const db = root.querySelector("[data-drop]"); if (db) db.onclick = () => { a.live = null; Store.save(); draw(); };
    root.querySelectorAll("[data-ret]").forEach(b => b.onclick = () => startRetention(b.dataset.ret, +b.dataset.ri));
    const body = root.querySelector("#arBody");
    view === "hist" ? drawHist(body) : drawSetup(body);
    U.icons(root);
  }

  function drawSetup(body) {
    const c = cfgOf(disc);
    const pals = (Store.s.palaces || []).filter(p => p.loci && p.loci.length);
    const srcs = disc === "textos" ? textSources() : [];
    const best = A().hist.filter(h => h.disc === disc && h.key === keyOfCfg(c)).reduce((m, h) => Math.max(m, h.score), -1);
    body.innerHTML = `
      <div class="ar-discs">${Object.entries(DISC).map(([k, d]) => `<button class="ar-disc ${k === disc ? "active" : ""}" data-disc="${k}"><i data-lucide="${d.ic}"></i><b>${d.n}</b><small>${d.desc}</small></button>`).join("")}</div>
      <div class="card">
        <div class="card-title"><span>Modo</span>${best >= 0 ? `<span class="badge badge-primary mono"><i data-lucide="trophy"></i> Recorde nesta configuração: ${best} ${DISC[disc].unit}</span>` : ""}</div>
        <div class="ar-modes">${Object.entries(MODES).map(([k, m]) => `<button class="ar-mode ${c.mode === k ? "active" : ""}" data-mode="${k}"><b>${m.n}</b><small>${m.d}</small></button>`).join("")}</div>
        <div class="ar-presets"><span class="subtle">Atalhos:</span>${PRESETS[disc].map((p, i) => `<button class="badge ar-chip" data-pre="${i}">${esc(p.l)}</button>`).join("")}</div>
        <div class="grid grid-2 ar-fields">
          ${c.mode !== "tempo" && !(disc === "textos" && c.mode === "livre") ? `<div class="field"><label>${disc === "numeros" ? "Quantidade de dígitos" : disc === "textos" ? "Palavras (0 = texto inteiro)" : "Quantidade de " + DISC[disc].n.toLowerCase()}</label><input type="number" min="${disc === "textos" ? 0 : 1}" max="5000" id="arN" value="${c.n}"></div>` : ""}
          ${c.mode !== "livre" ? `<div class="field"><label>Tempo de memorização (minutos)</label><input type="number" min="0.25" max="240" step="0.25" id="arTm" value="${c.t}"></div>` : ""}
          ${disc === "numeros" ? `<div class="field"><label>Dígitos por item (o tempo é medido por item)</label>${App.pills("arG", [["1", "1"], ["2", "2"], ["3", "3"], ["4", "4"], ["6", "6 (PAO)"]], c.g)}</div>` : ""}
          ${disc === "textos" ? `<div class="field"><label>Texto</label><select id="arSrc">${srcs.map(s => `<option value="${esc(s.id)}" ${s.id === c.src ? "selected" : ""}>${esc(s.t)}</option>`).join("")}</select></div>
            <div class="field"><label>Dividir em</label>${App.pills("arChunk", [["linha", "linhas / versos"], ["5", "5 palavras"], ["10", "10 palavras"]], c.chunk)}</div>` : ""}
          ${disc === "numeros" || disc === "nomes" ? `<div class="field"><label>Palácio guia (mostra o lócus de cada item)</label><select id="arPal"><option value="">Nenhum</option>${pals.map(p => `<option value="${p.id}" ${p.id === c.pal ? "selected" : ""}>${esc(p.name)} · ${p.loci.length} lóci</option>`).join("")}</select></div>` : ""}
          <div class="field"><label>Tempo de recordação</label>${App.pills("arRec", [["livre", "sem limite"], ["igual", "igual ao da memorização"], ["dobro", "2× (competição)"]], c.recall)}</div>
        </div>
        <p class="muted ar-sum">${summaryText(c)}</p>
        <button class="btn btn-primary btn-lg" id="arGo"><i data-lucide="play"></i> Começar</button>
      </div>
      <details class="adv ar-how"><summary>Como funciona a medição</summary>
        <p>Na memorização, um item aparece por vez. Avance com <b>→</b>, <b>Espaço</b>, <b>Enter</b> ou o botão. Volte com <b>←</b> ou tocando no item do quadro. O app registra quanto tempo você ficou em cada item, separando a primeira passada das revisões. Se o app fechar no meio, a sessão é salva a cada 10 s e pode ser retomada. Na recordação, ele mede quanto você leva para preencher cada item.</p>
      </details>`;
    body.querySelectorAll("[data-disc]").forEach(b => b.onclick = () => { disc = b.dataset.disc; drawSetup(body); U.icons(body); });
    body.querySelectorAll("[data-mode]").forEach(b => b.onclick = () => { c.mode = b.dataset.mode; Store.save(); drawSetup(body); U.icons(body); });
    body.querySelectorAll("[data-pre]").forEach(b => b.onclick = () => { const p = PRESETS[disc][+b.dataset.pre]; c.mode = p.mode; if (p.t != null) c.t = p.t; if (p.n != null) c.n = p.n; Store.save(); drawSetup(body); U.icons(body); });
    const bindNum = (id, k) => { const el = body.querySelector(id); if (el) el.oninput = () => { c[k] = Math.max(0, Number(el.value) || 0); Store.save(); body.querySelector(".ar-sum").innerHTML = summaryText(c); }; };
    bindNum("#arN", "n"); bindNum("#arTm", "t");
    App.bindPills(body, (k, v) => { if (k === "arG") c.g = Number(v); if (k === "arChunk") c.chunk = v; if (k === "arRec") c.recall = v; Store.save(); body.querySelector(".ar-sum").innerHTML = summaryText(c); });
    const ps = body.querySelector("#arPal"); if (ps) ps.onchange = () => { c.pal = ps.value; Store.save(); };
    const ss = body.querySelector("#arSrc"); if (ss) ss.onchange = () => { c.src = ss.value; Store.save(); body.querySelector(".ar-sum").innerHTML = summaryText(c); };
    body.querySelector("#arGo").onclick = () => {
      if (c.mode !== "livre" && !(Number(c.t) > 0)) { U.toast("Defina o tempo de memorização."); return; }
      if (c.mode !== "tempo" && disc !== "textos" && !(Number(c.n) > 0)) { U.toast("Defina a quantidade."); return; }
      start();
    };
  }
  const keyOfCfg = c => keyOf({ disc, mode: c.mode, cfg: Object.assign({}, c, c.mode === "tempo" ? { n: 0 } : {}, c.mode === "livre" ? { t: 0 } : {}) });
  function summaryText(c) {
    const u = DISC[disc].unit, rec = { livre: "recordação sem limite", igual: "recordação com o mesmo tempo", dobro: "recordação com o dobro do tempo" }[c.recall];
    let s;
    if (disc === "textos") { const src = textSources().find(x => x.id === c.src); s = `${src ? esc(src.t) : "Texto"}: ${c.mode === "custom" && c.n > 0 ? "primeiras " + c.n + " palavras" : "texto inteiro"}`; }
    else s = c.mode === "tempo" ? `Quantos ${disc === "numeros" ? "dígitos" : u} você consegue` : `${c.n} ${disc === "numeros" ? "dígitos" : u}`;
    if (c.mode === "livre") return `${s}, sem limite: cronômetro por item; ${rec}.`;
    const per = c.mode === "custom" && c.n > 0 && disc !== "textos" ? ` (≈ ${((c.t * 60) / c.n).toFixed(1)} s por ${disc === "numeros" ? "dígito" : "item"})` : "";
    return `${s} em ${c.t} min${per}; ${rec}.`;
  }

  /* --- memorização --- */
  function focusHtml(i) {
    const it = run.items[i];
    const loc = run.loci && run.loci.length ? `<span class="ar-loc"><i data-lucide="target"></i> Lócus ${i + 1}: ${esc(run.loci[i % run.loci.length])}${i >= run.loci.length ? " (2ª volta)" : ""}</span>` : "";
    let main;
    if (run.disc === "numeros") main = `<div class="ar-big mono">${esc(it)}</div>`;
    else if (run.disc === "nomes") main = `<div class="ar-big ar-name">${esc(it.first)} <b>${esc(it.last)}</b></div>`;
    else if (run.disc === "rostos") main = `<div class="ar-face-big">${Art.face(it.h)}</div><div class="ar-name ar-name-sm">${esc(it.first)} <b>${esc(it.last)}</b></div>`;
    else main = `<div class="ar-text">${esc(it)}</div>`;
    return `${main}${loc}`;
  }
  function boardHtml() {
    const r = run;
    if (r.disc === "numeros") {
      const per = Math.max(1, Math.round(20 / r.cfg.g));
      let h = "";
      for (let i = 0; i < r.items.length; i += per) h += `<div class="ar-row"><span class="ar-rn">${i * r.cfg.g + 1}</span>${r.items.slice(i, i + per).map((g, k) => `<span class="ar-cell mono ${i + k === r.cur ? "cur" : ""} ${r.visits[i + k] ? "seen" : ""}" data-i="${i + k}">${isOpen(r) && i + k > r.maxSeen + 1 ? "··" : g}</span>`).join("")}</div>`;
      return `<div class="ar-board ar-board-num">${h}</div>`;
    }
    if (r.disc === "rostos") return `<div class="ar-board ar-board-faces">${r.items.map((p, i) => `<button class="ar-fthumb ${i === r.cur ? "cur" : ""} ${r.visits[i] ? "seen" : ""}" data-i="${i}">${i <= r.maxSeen + 1 ? Art.face(p.h) : ""}<small>${i + 1}</small></button>`).join("")}</div>`;
    return `<ol class="ar-board ar-board-list">${r.items.map((p, i) => `<li class="${i === r.cur ? "cur" : ""} ${r.visits[i] ? "seen" : ""}" data-i="${i}">${r.disc === "nomes" ? (i <= r.maxSeen + 1 ? esc(p.first + " " + p.last) : "…") : esc(p)}</li>`).join("")}</ol>`;
  }
  function drawMem() {
    root.innerHTML = `
      <div class="ar-run">
        <div class="ar-top">
          <span class="ar-timer mono" id="arT">0:00</span>
          <span class="ar-prog" id="arProg"></span>
          <button class="btn btn-primary btn-sm" id="arEnd"><i data-lucide="check"></i> Já memorizei · recordar</button>
        </div>
        ${run.limitMs ? `<div class="ar-bar"><i id="arBar" style="width:100%"></i></div>` : ""}
        <div class="ar-focus" id="arFocus"></div>
        <div class="ar-nav">
          <button class="btn btn-lg" id="arPrev" aria-label="Item anterior"><i data-lucide="chevron-left"></i></button>
          <small id="arItemT" class="mono subtle"></small>
          <button class="btn btn-primary btn-lg" id="arNext" aria-label="Próximo item">Próximo <i data-lucide="chevron-right"></i></button>
        </div>
        <div id="arBoardBox"></div>
        <button class="btn btn-ghost btn-sm ar-quit" id="arQuit"><i data-lucide="x"></i> Abandonar prova</button>
      </div>`;
    root.querySelector("#arPrev").onclick = () => goItem(run.cur - 1);
    root.querySelector("#arNext").onclick = () => goItem(run.cur + 1);
    root.querySelector("#arEnd").onclick = () => endMem(false);
    root.querySelector("#arQuit").onclick = () => { if (confirmQuit()) { stopTimer(); run = null; A().live = null; Store.save(); draw(); } };
    drawFocus(); drawBoard(); tick(); U.icons(root);
  }
  const confirmQuit = () => { const b = root.querySelector("#arQuit"); if (b.dataset.sure) return true; b.dataset.sure = "1"; b.innerHTML = "Toque de novo para abandonar"; setTimeout(() => { if (b.isConnected) { delete b.dataset.sure; b.innerHTML = `<i data-lucide="x"></i> Abandonar prova`; U.icons(b); } }, 2500); return false; };
  function drawFocus() {
    const f = root && root.querySelector("#arFocus"); if (!f) return;
    f.innerHTML = focusHtml(run.cur);
    const pr = root.querySelector("#arProg");
    const tot = isOpen(run) ? "" : ` de ${run.items.length}`;
    if (pr) pr.textContent = `Item ${run.cur + 1}${tot} · ${run.disc === "numeros" ? `dígitos ${run.cur * run.cfg.g + 1}–${(run.cur + 1) * run.cfg.g}` : (run.maxSeen + 1) + " vistos"}`;
    const nx = root.querySelector("#arNext"); if (nx) nx.disabled = !isOpen(run) && run.cur >= run.items.length - 1;
    const pv = root.querySelector("#arPrev"); if (pv) pv.disabled = run.cur === 0;
    root.querySelectorAll("#arBoardBox [data-i]").forEach(el => { const i = +el.dataset.i; el.classList.toggle("cur", i === run.cur); el.classList.toggle("seen", !!run.visits[i]); });
    const cur = root.querySelector("#arBoardBox .cur"); if (cur && cur.scrollIntoView) { const box = cur.closest(".ar-board"); if (box && (cur.offsetTop < box.scrollTop || cur.offsetTop > box.scrollTop + box.clientHeight - 30)) box.scrollTop = cur.offsetTop - 40; }
    U.icons(f);
  }
  function drawBoard() {
    const b = root && root.querySelector("#arBoardBox"); if (!b || !run) return;
    b.innerHTML = boardHtml();
    b.querySelectorAll("[data-i]").forEach(el => el.onclick = () => { const i = +el.dataset.i; if (i <= run.maxSeen + 1) goItem(i); });
  }

  /* --- recordação --- */
  function drawRecall() {
    const r = run, N = r.n;
    let grid;
    if (r.disc === "numeros") {
      const per = Math.max(1, Math.round(20 / r.cfg.g));
      grid = `<div class="ar-rgrid">`;
      for (let i = 0; i < N; i += per) grid += `<div class="ar-row"><span class="ar-rn">${i * r.cfg.g + 1}</span>${[...Array(Math.min(per, N - i)).keys()].map(k => `<input class="ar-in mono" data-a="${i + k}" inputmode="numeric" maxlength="${r.items[i + k].length}" autocomplete="off" value="${esc(r.answers[i + k] || "")}" aria-label="Item ${i + k + 1}">`).join("")}</div>`;
      grid += `</div>`;
    } else if (r.disc === "nomes") {
      grid = `<ol class="ar-rlist">${[...Array(N).keys()].map(i => `<li><input class="ar-in" data-a="${i}" autocomplete="off" placeholder="nome e sobrenome" value="${esc(r.answers[i] || "")}"></li>`).join("")}</ol>`;
    } else if (r.disc === "rostos") {
      grid = `<div class="ar-rfaces">${r.order.map(i => `<label class="ar-rface"><span>${Art.face(r.items[i].h)}</span><input class="ar-in" data-a="${i}" autocomplete="off" placeholder="nome e sobrenome" value="${esc(r.answers[i] || "")}"></label>`).join("")}</div>`;
    } else {
      grid = `<ol class="ar-rlist ar-rtext">${[...Array(N).keys()].map(i => `<li><textarea class="ar-in" data-a="${i}" rows="2" placeholder="trecho ${i + 1}">${esc(r.answers[i] || "")}</textarea></li>`).join("")}</ol>`;
    }
    const orig = r.retentionOf ? `<p class="muted">Teste de retenção da prova de ${new Date(r.ts).toLocaleDateString("pt-BR")}: na hora você fez ${r.orig.score}. Agora é sem rever.</p>` : "";
    root.innerHTML = `
      <div class="ar-run">
        <div class="ar-top"><span class="ar-timer mono" id="arT">0:00</span><span class="ar-prog">Recordação · ${N} ${r.disc === "numeros" ? "grupos" : r.disc === "textos" ? "trechos" : "itens"}${r.disc === "rostos" ? " (embaralhados)" : " em ordem"}</span>
        <button class="btn btn-primary btn-sm" id="arSubmit"><i data-lucide="check"></i> Corrigir</button></div>
        ${orig}
        ${grid}
        <button class="btn btn-primary btn-lg ar-submit2" id="arSubmit2"><i data-lucide="check"></i> Corrigir</button>
      </div>`;
    const ins = [...root.querySelectorAll("[data-a]")];
    ins.forEach((inp, k) => {
      inp.onfocus = () => { if (!r.recallT[+inp.dataset.a]) r._focusAt = now(); };
      const mark = () => {
        const i = +inp.dataset.a;
        if (inp.value.trim() && r.recallT[i] == null) r.recallT[i] = now() - Math.max(r.lastFill || r.rt0, r._focusAt || 0);
        r.answers[i] = inp.value; r.lastFill = now();
      };
      inp.oninput = () => {
        r.answers[+inp.dataset.a] = inp.value;
        if (r.disc === "numeros") {
          inp.value = inp.value.replace(/\D/g, "");
          if (inp.value.length >= Number(inp.maxLength)) { mark(); const nx = ins[k + 1]; if (nx) nx.focus(); }
        }
      };
      inp.onchange = mark;
      inp.onkeydown = e => {
        if (e.key === "Enter" && inp.tagName === "INPUT") { e.preventDefault(); mark(); const nx = ins[k + 1]; nx ? nx.focus() : null; }
        if (e.key === "Backspace" && !inp.value && r.disc === "numeros" && ins[k - 1]) { e.preventDefault(); ins[k - 1].focus(); }
      };
    });
    const sub = () => {
      collectAnswers();
      const blanks = r.answers.filter(x => !String(x).trim()).length;
      const b = root.querySelector("#arSubmit2");
      if (blanks && !b.dataset.sure) { b.dataset.sure = "1"; b.innerHTML = `${blanks} em branco · toque de novo para corrigir`; root.querySelector("#arSubmit").innerHTML = `${blanks} em branco · confirmar`; return; }
      submitRecall(false);
    };
    root.querySelector("#arSubmit").onclick = () => { const b = root.querySelector("#arSubmit2"); if (b.dataset.sure) return submitRecall(false); sub(); };
    root.querySelector("#arSubmit2").onclick = sub;
    if (ins[0]) setTimeout(() => ins[0].focus(), 50);
    tick(); U.icons(root);
  }
  function collectAnswers() {
    if (!root || !run) return;
    root.querySelectorAll("[data-a]").forEach(inp => { run.answers[+inp.dataset.a] = inp.value; });
  }

  /* --- sessão de feedback --- */
  function barsSvg(r, an) {
    const N = Math.min(r.n, 400), vals = [...Array(N).keys()].map(i => r.dwell[i] || 0), mx = Math.max(1, ...vals);
    const W = 640, H = 120, bw = W / N;
    const bars = vals.map((v, i) => { const h = Math.max(1, v / mx * (H - 14)), c = !r.res[i] ? "var(--text-3)" : r.res[i].c >= 1 ? "var(--success)" : r.res[i].c > 0 ? "var(--warning)" : "var(--danger)"; const rev = Math.max(0, v - (r.first[i] || 0)) / mx * (H - 14); return `<rect x="${(i * bw).toFixed(1)}" y="${(H - h).toFixed(1)}" width="${Math.max(1, bw - 1).toFixed(1)}" height="${h.toFixed(1)}" fill="${c}"><title>${esc(itemLabel(r, i))}: ${sec(v)}${r.visits[i] > 1 ? ` (${r.visits[i]} visitas)` : ""}</title></rect>${rev > 1 ? `<rect x="${(i * bw).toFixed(1)}" y="${(H - h).toFixed(1)}" width="${Math.max(1, bw - 1).toFixed(1)}" height="${rev.toFixed(1)}" fill="#000" opacity=".18"/>` : ""}`; }).join("");
    const avgY = an.pace ? H - Math.min(H - 14, an.pace / mx * (H - 14)) : null;
    return `<svg class="ar-bars" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="Tempo de memorização por item">${bars}${avgY != null ? `<line x1="0" x2="${W}" y1="${avgY}" y2="${avgY}" stroke="var(--text-2)" stroke-dasharray="4 4"/>` : ""}</svg>`;
  }
  function drawFeedback(r) {
    const an = analyze(r), d = DISC[r.disc];
    const isRet = !!r.retentionOf;
    const pb = !isRet && r.prevBest != null && r.score > r.prevBest;
    const cmp = isRet ? `Na hora: ${r.orig.score} (${Math.round(r.orig.acc * 100)}%) → agora: ${r.score} (${Math.round(r.acc * 100)}%)` : r.prevAvg != null ? `Média das últimas provas iguais: ${Math.round(r.prevAvg * 100)}% · recorde anterior: ${r.prevBest}` : "Primeira prova nesta configuração: ela vira sua linha de base.";
    const kinds = { branco: "em branco", naoVisto: "não vistos", troca: "trocados", transp: "dígitos invertidos", ordem: "fora de ordem", trocou: "pessoas trocadas", grafia: "grafia", parcial: "parciais" };
    const res = r.res || [];
    const pairsHtml = an.pairs && an.pairs.length ? `<div class="card"><div class="card-title"><span>Pares mais lentos nesta prova</span><small class="subtle">tempo da 1ª passada · toque para operar no PAO</small></div><div class="ar-pairs">${an.pairs.slice(0, 10).map(p => `<button class="ar-pair ${p.err ? "bad" : ""}" data-surg="${p.c}"><b class="mono">${p.c}</b><span>${esc(Store.s.pao && Store.s.pao[p.c] ? Store.s.pao[p.c].p || "—" : "—")}</span><small class="mono">${sec(p.t)}${p.err ? " · errou" : ""}</small></button>`).join("")}</div></div>` : "";
    const table = `<div class="ar-table-wrap"><table class="ar-table"><thead><tr><th>#</th><th>Item</th><th>Sua resposta</th><th>1ª passada</th><th>Total</th><th>Visitas</th><th>Recordar</th></tr></thead><tbody>${[...Array(r.n).keys()].map(i => { const x = res[i] || {}; return `<tr class="${x.c >= 1 ? "ok" : x.c > 0 ? "mid" : "no"}"><td>${i + 1}</td><td class="${r.disc === "numeros" ? "mono" : ""}">${esc(r.disc === "textos" ? x.exp : itemLabel(r, i))}</td><td class="${r.disc === "numeros" ? "mono" : ""}">${esc(x.got || "—")}${x.kind && x.kind !== "ok" ? ` <em>${kinds[x.kind] || ""}</em>` : ""}</td><td class="mono">${sec(r.first[i])}</td><td class="mono">${sec(r.dwell[i])}</td><td>${r.visits[i] || 0}</td><td class="mono">${sec(r.recallT && r.recallT[i])}</td></tr>`; }).join("")}</tbody></table></div>`;
    const fb = r.fb || {};
    const scale = (k, lbl) => `<div class="field"><label>${lbl}</label><div class="pills" data-fb="${k}">${[1, 2, 3, 4, 5].map(v => `<button type="button" data-val="${v}" class="${fb[k] == v ? "active" : ""}">${v}</button>`).join("")}</div></div>`;
    const strat = ["Palácio / lóci", "PAO", "História encadeada", "Palavra substituta", "Repetição", "Outro"];
    root.innerHTML = `
      <div class="ar-fb">
        <div class="between ar-fb-head"><button class="btn btn-ghost btn-sm" id="arBack"><i data-lucide="arrow-left"></i> Arena</button><span class="subtle">${new Date(r.ts).toLocaleString("pt-BR")}${isRet ? " · teste de retenção" : ""}</span></div>
        <div class="card ar-score ${pb ? "is-pb" : ""}">
          <div class="ar-score-main"><b class="mono">${r.score}</b><span>de ${r.max} ${d.unit}</span></div>
          <div class="ar-score-meta">
            <span><i data-lucide="target"></i> ${Math.round(r.acc * 100)}% de acerto</span>
            <span><i data-lucide="clock"></i> memorização ${fmt(r.memoMs || 0)}${r.limitMs ? ` de ${fmt(r.limitMs)}` : ""}</span>
            <span><i data-lucide="hourglass"></i> ${sec(an.pace)} por item · ${an.seen} vistos</span>
            <span><i data-lucide="repeat"></i> ${an.reviewed} revisados (${sec(an.reviewMs)} em revisão)</span>
            <span><i data-lucide="brain"></i> recordação ${fmt(r.recallMs || 0)}${an.recallAvg ? ` · ${sec(an.recallAvg)} por item` : ""}</span>
          </div>
          <p class="muted">${pb ? "<b>Novo recorde nesta configuração!</b> " : ""}${cmp}</p>
        </div>
        ${!isRet ? `<div class="card"><div class="card-title"><span>Tempo em cada item</span><small class="subtle">verde = certo · amarelo = parcial · vermelho = erro · sombra = revisão · tracejado = média</small></div>${barsSvg(r, an)}
          <div class="ar-slow"><b>Mais demorados:</b> ${an.slow.map(i => `<span class="badge ${res[i] && res[i].c >= 1 ? "badge-success" : "badge-danger"}">${esc(itemLabel(r, i))} · ${sec(r.dwell[i])}</span>`).join(" ")}</div>
          ${an.avgGood != null ? `<p class="muted">Tempo médio na 1ª passada: <b>${sec(an.avgGood)}</b> nos acertos${an.avgBad != null ? ` e <b>${sec(an.avgBad)}</b> nos erros` : ""}.${an.quarters.length === 4 ? ` Precisão por quarto da prova: ${an.quarters.map(q => Math.round(q * 100) + "%").join(" → ")}.` : ""}</p>` : ""}
        </div>` : ""}
        ${pairsHtml}
        <div class="card"><div class="card-title"><span>Diagnóstico e dicas</span></div>
          ${Object.keys(an.kinds).length ? `<div class="ar-kinds">${Object.entries(an.kinds).map(([k, v]) => `<span class="badge badge-warning">${v} ${kinds[k] || k}</span>`).join(" ")}</div>` : `<p class="muted">Nenhum erro.</p>`}
          <ul class="ar-tips">${an.tips.map(t => `<li><b>${esc(t.src)}:</b> ${esc(t.t)}</li>`).join("")}</ul>
          <p class="ar-next"><i data-lucide="chevron-right"></i> <b>Próxima prova sugerida:</b> ${esc(an.next)}</p>
        </div>
        ${!isRet ? `<div class="card ar-self"><div class="card-title"><span>Sua avaliação da sessão</span><small class="subtle">fica salva no histórico</small></div>
          <div class="grid grid-2">${scale("clareza", "Clareza das imagens (1–5)")}${scale("foco", "Foco (1–5)")}${scale("energia", "Energia / disposição (1–5)")}${scale("confianca", "Confiança antes de corrigir (1–5)")}</div>
          <div class="field"><label>Estratégia usada</label><div class="ar-strat">${strat.map(s => `<button type="button" class="badge ar-chip ${(fb.estrategia || []).includes(s) ? "active" : ""}" data-st="${esc(s)}">${esc(s)}</button>`).join("")}</div></div>
          <div class="field"><label>O que travou ou atrapalhou?</label><textarea id="arTrav" rows="2" placeholder="ex.: lóci 12 a 15 muito parecidos; o par 74 não tem imagem forte">${esc(fb.travou || "")}</textarea></div>
          <div class="field"><label>O que vou fazer diferente na próxima?</label><textarea id="arPlano" rows="2">${esc(fb.plano || "")}</textarea></div>
          <button class="btn btn-primary" id="arSaveFb"><i data-lucide="check"></i> Salvar avaliação</button>
          ${histNotes(r)}
        </div>` : ""}
        <details class="adv"><summary>Item por item (${r.n})</summary>${table}</details>
        <div class="row ar-fb-actions">
          ${!isRet ? `<button class="btn btn-primary" id="arAgain"><i data-lucide="repeat"></i> Repetir configuração</button>` : ""}
          <button class="btn" id="arHome"><i data-lucide="history"></i> Histórico</button>
        </div>
      </div>`;
    root.querySelector("#arBack").onclick = () => { fbView = null; run = null; view = "nova"; draw(); };
    root.querySelector("#arHome").onclick = () => { fbView = null; run = null; view = "hist"; draw(); };
    const ag = root.querySelector("#arAgain"); if (ag) ag.onclick = () => { fbView = null; disc = r.disc; Object.assign(cfgOf(r.disc), r.cfg, r.mode === "tempo" ? { n: cfgOf(r.disc).n } : {}, r.mode === "livre" ? { t: cfgOf(r.disc).t } : {}); Store.save(); start(); };
    root.querySelectorAll("[data-surg]").forEach(b => b.onclick = () => { try { Views.pao.openSurgeryModal(b.dataset.surg, () => {}); } catch (e) { App.go("pao"); } });
    const sv = root.querySelector("#arSaveFb");
    if (sv) {
      const h = A().hist.find(x => x.id === r.id) || r;
      const f = h.fb = h.fb || {};
      root.querySelectorAll("[data-fb]").forEach(p => p.querySelectorAll("button").forEach(b => b.onclick = () => { p.querySelectorAll("button").forEach(x => x.classList.remove("active")); b.classList.add("active"); f[p.dataset.fb] = +b.dataset.val; }));
      root.querySelectorAll("[data-st]").forEach(b => b.onclick = () => { f.estrategia = f.estrategia || []; const s = b.dataset.st, i = f.estrategia.indexOf(s); i >= 0 ? f.estrategia.splice(i, 1) : f.estrategia.push(s); b.classList.toggle("active", i < 0); });
      sv.onclick = () => { f.travou = root.querySelector("#arTrav").value.trim(); f.plano = root.querySelector("#arPlano").value.trim(); f.ts = now(); r.fb = f; Store.save(); U.toast("Avaliação salva. Ela aparece no histórico e na próxima prova igual."); sv.innerHTML = `<i data-lucide="check"></i> Salvo`; U.icons(sv); };
    }
    U.icons(root);
    const vp = document.querySelector("#viewport"); if (vp) vp.scrollTop = 0;
  }
  function histNotes(r) {
    const prev = A().hist.filter(h => h.key === r.key && h.id !== r.id && h.fb && (h.fb.plano || h.fb.travou)).slice(-1)[0];
    return prev ? `<p class="muted ar-prevnote"><b>Na última prova igual você anotou:</b> ${prev.fb.plano ? "plano: “" + esc(prev.fb.plano) + "”" : ""}${prev.fb.travou ? " · travou: “" + esc(prev.fb.travou) + "”" : ""}</p>` : "";
  }

  /* --- histórico e recordes --- */
  function spark(vals) {
    if (vals.length < 2) return "";
    const W = 120, H = 28, mx = Math.max(...vals), mn = Math.min(...vals), span = mx - mn || 1;
    const pts = vals.map((v, i) => `${(i / (vals.length - 1) * W).toFixed(1)},${(H - 3 - (v - mn) / span * (H - 6)).toFixed(1)}`).join(" ");
    return `<svg class="ar-spark" viewBox="0 0 ${W} ${H}" aria-hidden="true"><polyline points="${pts}" fill="none" stroke="var(--primary)" stroke-width="2"/></svg>`;
  }
  function drawHist(body) {
    const a = A(), H = a.hist.slice().reverse();
    const groups = {};
    a.hist.forEach(h => { (groups[h.key] = groups[h.key] || []).push(h); });
    const label = h => `${DISC[h.disc].n} · ${MODES[h.mode].n}${h.mode === "tempo" ? " " + h.cfg.t + " min" : h.mode === "custom" ? ` ${h.cfg.n || "texto"}${h.disc === "numeros" ? "d" : ""} / ${h.cfg.t} min` : h.cfg.n ? " " + h.cfg.n + (h.disc === "numeros" ? "d" : "") : ""}${h.disc === "numeros" ? " · grupos de " + h.cfg.g : ""}${h.disc === "textos" && h.cfg.srcTitle ? " · " + h.cfg.srcTitle : ""}`;
    const recs = Object.values(groups).map(g => { const b = g.reduce((m, h) => h.score > m.score ? h : m, g[0]); return { g, b }; }).sort((x, y) => y.g[y.g.length - 1].ts - x.g[x.g.length - 1].ts);
    const cm = a.codeMemo, codes = Store.codes || [];
    const meds = codes.map(c => cm[c] && cm[c].length ? U.median(cm[c]) : null);
    const has = meds.some(v => v != null), mx = Math.max(1, ...meds.filter(v => v != null));
    body.innerHTML = `
      ${!H.length ? `<div class="card"><p class="muted">Nenhuma prova ainda. Comece em “Nova prova”.</p></div>` : ""}
      ${recs.length ? `<div class="card"><div class="card-title"><span>Recordes por configuração</span></div><div class="ar-recs">${recs.map(({ g, b }) => `<div class="ar-rec"><div><b>${esc(label(b))}</b><small>${g.length} prova(s) · recorde ${b.score} ${DISC[b.disc].unit} (${Math.round(b.acc * 100)}%) em ${new Date(b.ts).toLocaleDateString("pt-BR")}</small></div>${spark(g.slice(-10).map(h => h.score))}</div>`).join("")}</div></div>` : ""}
      ${has ? `<div class="card"><div class="card-title"><span>Tempo de memorização por par (00–99)</span><small class="subtle">mediana das últimas provas · vermelho = lento</small></div><div class="ar-heat">${codes.map((c, i) => { const v = meds[i]; const r = v == null ? null : Math.min(1, v / mx); return `<button class="ar-hc" data-surg="${c}" style="${r == null ? "" : `background:hsl(${Math.round(140 - 140 * r)},65%,${45 + (1 - r) * 10}%);color:#fff`}" title="${c}: ${v == null ? "sem dado" : sec(v)}">${c}</button>`; }).join("")}</div></div>` : ""}
      ${H.length ? `<div class="card"><div class="card-title"><span>Todas as provas</span></div><div class="ar-hlist">${H.map(h => `<button class="ar-hitem" data-open="${h.id}"><span class="ar-hic"><i data-lucide="${DISC[h.disc].ic}"></i></span><span><b>${esc(label(h))}</b><small>${new Date(h.ts).toLocaleString("pt-BR")} · ${sec(h.memoMs)} de memorização${h.fb && h.fb.ts ? " · avaliada" : ""}${(h.ret || []).filter(s => s.done).map(s => ` · ${s.d === 1 ? "24 h" : "7 d"}: ${Math.round(s.acc * 100)}%`).join("")}</small></span><b class="mono">${h.score}/${h.max}</b></button>`).join("")}</div></div>` : ""}`;
    body.querySelectorAll("[data-open]").forEach(b => b.onclick = () => { const h = a.hist.find(x => x.id === b.dataset.open); if (h) { run = null; fbView = h; draw(); } });
    body.querySelectorAll("[data-surg]").forEach(b => b.onclick = () => { try { Views.pao.openSurgeryModal(b.dataset.surg, () => {}); } catch (e) {} });
    U.icons(body);
  }

  /* ---------------- view ---------------- */
  Views.arena = {
    render(el, params = {}) {
      root = el;
      if (params.disc && DISC[params.disc]) disc = params.disc;
      if (params.view) view = params.view;
      if (run && ["mem", "recall"].includes(run.phase)) startTimer();
      draw();
    },
    leave() {
      if (run && ["mem", "recall"].includes(run.phase)) { closeSeg(); snapshot(true); run = null; }
      stopTimer(); fbView = null;
    },
    onKey(e) {
      if (!run || run.phase !== "mem" || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
      if (["ArrowRight", " ", "Enter"].includes(e.key)) { e.preventDefault(); goItem(run.cur + 1); }
      else if (e.key === "ArrowLeft") { e.preventDefault(); goItem(run.cur - 1); }
    }
  };
  // ao sair da tela no meio da prova, a sessão vai para "Sessão interrompida" e pode ser retomada

  /* ---------------- integrações ---------------- */
  try { if (window.Zones && Zones.ZONES) Zones.ZONES.arena = { n: "Arena", scene: "quartel", ic: "medal", tag: "Arena de Memorização", mon: "golem" }; } catch (e) {}

  // atalho na tela de Números
  if (Views.numbers) {
    const prev = Views.numbers.render;
    Views.numbers.render = function (el) {
      const r = prev.apply(this, arguments);
      try {
        const tabs = el.querySelector(".tabs");
        if (tabs && !el.querySelector(".ar-numlink")) {
          const w = document.createElement("button"); w.type = "button"; w.className = "card ar-numlink";
          w.innerHTML = `<i data-lucide="hourglass"></i><span><b>Arena: teste cronometrado</b><small>Tempo em cada número, prova por tempo (ex.: 2 min) ou personalizada (ex.: 500 dígitos em 60 min), com sessão de feedback.</small></span><i data-lucide="chevron-right"></i>`;
          w.onclick = () => App.go("arena", { disc: "numeros" });
          tabs.before(w); U.icons(w);
        }
      } catch (e) { console.warn(e); }
      return r;
    };
  }

  window.Arena = { analyze, scoreRun, dueRetention, A, DISC, MODES, chunkText, textSources, get run() { return run; } };
})();
