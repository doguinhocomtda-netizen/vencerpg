/* VENCERPG — regras da Arena (portado do Dojo v12; puro; Node e navegador)
   gen · limitOf · score · retentionDue · slowest */
(function (root) {
  const DAY = 86400000;
  const DISC = {
    numeros: { n: "Números", unit: "dígitos", desc: "Dígitos aleatórios em grupos (pares, PAO de 6…)." },
    nomes:   { n: "Nomes", unit: "pontos", desc: "Lista de nomes completos para lembrar em ordem." },
    rostos:  { n: "Rostos", unit: "pontos", desc: "Rosto + nome e sobrenome; na prova os rostos vêm embaralhados." },
    textos:  { n: "Textos", unit: "palavras", desc: "Poemas, artigos de lei ou textos seus, em trechos." }
  };
  const MODES = {
    livre:  { n: "Teste livre", d: "Sem limite de tempo: o jogo cronometra cada item." },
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
    numeros: { mode: "livre", n: 40, t: 5, g: 2, pal: "" },
    nomes:   { mode: "livre", n: 15, t: 5, pal: "" },
    rostos:  { mode: "livre", n: 8, t: 5 },
    textos:  { mode: "livre", n: 0, t: 10, src: "b:camoes", chunk: "linha" }
  };
  const FIRST_F = ["Ana", "Beatriz", "Carla", "Débora", "Elisa", "Fernanda", "Gabriela", "Helena", "Isabela", "Júlia", "Larissa", "Marina", "Natália", "Olívia", "Paula", "Rafaela", "Sofia", "Tainá", "Vitória", "Yasmin", "Alice", "Bianca", "Cecília", "Diana", "Eduarda", "Flávia", "Giovana", "Heloísa", "Iara", "Joana", "Kátia", "Lívia", "Mirela", "Nina", "Priscila", "Raquel", "Sabrina", "Teresa", "Úrsula", "Valentina"];
  const FIRST_M = ["Bruno", "Caio", "Daniel", "Eduardo", "Felipe", "Gustavo", "Heitor", "Igor", "João", "Kaique", "Leonardo", "Marcos", "Nícolas", "Otávio", "Pedro", "Renato", "Samuel", "Tiago", "Vinícius", "Wagner", "André", "Benício", "César", "Davi", "Enzo", "Fábio", "Gabriel", "Henrique", "Ícaro", "Jorge", "Lucas", "Mateus", "Noah", "Orlando", "Paulo", "Rodrigo", "Sérgio", "Túlio", "Ulisses", "Xavier"];
  const LAST = ["Silva", "Santos", "Oliveira", "Souza", "Rodrigues", "Ferreira", "Alves", "Pereira", "Lima", "Gomes", "Costa", "Ribeiro", "Martins", "Carvalho", "Almeida", "Lopes", "Soares", "Fernandes", "Vieira", "Barbosa", "Rocha", "Dias", "Nascimento", "Andrade", "Moreira", "Nunes", "Marques", "Machado", "Mendes", "Freitas", "Cardoso", "Ramos", "Gonçalves", "Santana", "Teixeira", "Moura", "Campos", "Correia", "Pinto", "Araújo", "Cavalcanti", "Batista", "Monteiro", "Bezerra", "Farias", "Siqueira", "Brandão", "Queiroz", "Toledo", "Peixoto", "Aragão", "Falcão", "Leite", "Barros", "Melo", "Pacheco", "Coelho", "Guimarães", "Tavares", "Prado"];
  const BUILTIN = {
    camoes: { t: "Camões · Amor é fogo que arde sem se ver", x: "Amor é fogo que arde sem se ver,\né ferida que dói, e não se sente;\né um contentamento descontente,\né dor que desatina sem doer.\nÉ um não querer mais que bem querer;\né um andar solitário entre a gente;\né nunca contentar-se de contente;\né um cuidar que ganha em se perder.\nÉ querer estar preso por vontade;\né servir a quem vence, o vencedor;\né ter com quem nos mata, lealdade.\nMas como causar pode seu favor\nnos corações humanos amizade,\nse tão contrário a si é o mesmo Amor?" },
    exilio: { t: "Gonçalves Dias · Canção do Exílio", x: "Minha terra tem palmeiras,\nOnde canta o Sabiá;\nAs aves, que aqui gorjeiam,\nNão gorjeiam como lá.\nNosso céu tem mais estrelas,\nNossas várzeas têm mais flores,\nNossos bosques têm mais vida,\nNossa vida mais amores.\nEm cismar, sozinho, à noite,\nMais prazer encontro eu lá;\nMinha terra tem palmeiras,\nOnde canta o Sabiá.\nMinha terra tem primores,\nQue tais não encontro eu cá;\nEm cismar — sozinho, à noite —\nMais prazer encontro eu lá;\nMinha terra tem palmeiras,\nOnde canta o Sabiá.\nNão permita Deus que eu morra,\nSem que eu volte para lá;\nSem que desfrute os primores\nQue não encontro por cá;\nSem qu'inda aviste as palmeiras,\nOnde canta o Sabiá." },
    cf5: { t: "CF/88 · Art. 5º, caput", x: "Art. 5º Todos são iguais perante a lei, sem distinção de qualquer natureza, garantindo-se aos brasileiros e aos estrangeiros residentes no País a inviolabilidade do direito à vida, à liberdade, à igualdade, à segurança e à propriedade, nos termos seguintes:" },
    cf144: { t: "CF/88 · Art. 144 (órgãos da segurança pública)", x: "Art. 144. A segurança pública, dever do Estado, direito e responsabilidade de todos, é exercida para a preservação da ordem pública e da incolumidade das pessoas e do patrimônio, através dos seguintes órgãos:\nI - polícia federal;\nII - polícia rodoviária federal;\nIII - polícia ferroviária federal;\nIV - polícias civis;\nV - polícias militares e corpos de bombeiros militares;\nVI - polícias penais federal, estaduais e distrital." }
  };
  const norm = s => String(s == null ? "" : s).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim();
  const words = s => norm(s).split(" ").filter(Boolean);
  function lev(a, b) {
    if (a === b) return 0; const m = a.length, n = b.length; if (!m || !n) return m || n;
    let p = Array.from({ length: n + 1 }, (_, j) => j);
    for (let i = 1; i <= m; i++) { const c = [i]; for (let j = 1; j <= n; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = c; }
    return p[n];
  }
  function lcs(a, b) {
    const m = a.length, n = b.length; let p = new Array(n + 1).fill(0);
    for (let i = 1; i <= m; i++) { const c = [0]; for (let j = 1; j <= n; j++) c[j] = a[i - 1] === b[j - 1] ? p[j - 1] + 1 : Math.max(p[j], c[j - 1]); p = c; }
    return p[n];
  }
  const pickR = (a, rng) => a[Math.floor(rng() * a.length)];
  function chunkText(x, mode) {
    const clean = String(x || "").replace(/\r/g, "").trim();
    if (!mode || mode === "linha") return clean.split("\n").map(s => s.trim()).filter(Boolean);
    const per = Number(mode) || 5, w = clean.replace(/\s+/g, " ").split(" ").filter(Boolean), out = [];
    for (let i = 0; i < w.length; i += per) out.push(w.slice(i, i + per).join(" "));
    return out;
  }
  const textSources = (extra) => Object.entries(BUILTIN).map(([k, v]) => ({ id: "b:" + k, t: v.t, x: v.x })).concat(extra || []);

  /* items: numeros → ["12", ...] · nomes → [{first,last}] · rostos → [{first,last,look}] · textos → ["trecho", ...]
     ctx: {randomLook(rng), text, used:[itens já gerados, p/ não repetir]} */
  function gen(disc, cfg, rng, ctx) {
    ctx = ctx || {}; cfg = cfg || {};
    const out = [], prev = ctx.used || [];
    if (disc === "numeros") {
      const g = Math.max(1, Math.min(8, +cfg.g || 2)), count = ctx.count || (cfg.mode === "tempo" ? 20 : Math.max(1, Math.ceil((+cfg.n || 40) / g)));
      for (let k = 0; k < count; k++) { let s = ""; for (let i = 0; i < g; i++) s += Math.floor(rng() * 10); out.push(s); }
      return out;
    }
    if (disc === "nomes" || disc === "rostos") {
      const count = ctx.count || (cfg.mode === "tempo" ? (disc === "rostos" ? 8 : 12) : Math.max(1, +cfg.n || (disc === "rostos" ? 8 : 15)));
      const used = new Set(prev.map(x => x.first + " " + x.last)), usedF = new Set(prev.map(x => x.first));
      let guard = 0;
      while (out.length < count && guard++ < 5000) {
        const look = disc === "rostos" && ctx.randomLook ? ctx.randomLook(rng) : null;
        const fem = look ? look.gender === "f" || (look.gender == null && rng() < 0.5) : rng() < 0.5;
        const p = { first: pickR(fem ? FIRST_F : FIRST_M, rng), last: pickR(LAST, rng) };
        const k = p.first + " " + p.last; if (used.has(k)) continue;
        const recent = prev.concat(out).slice(-12);
        if (disc === "rostos" ? usedF.has(p.first) && guard < 4000 : recent.some(x => x.first === p.first) && guard < 4000) continue;
        used.add(k); usedF.add(p.first);
        if (look) p.look = look;
        out.push(p);
      }
      return out;
    }
    let ch = chunkText(ctx.text, cfg.chunk);
    if (cfg.mode === "custom" && +cfg.n > 0) { const o = []; let wc = 0; for (const x of ch) { if (wc >= +cfg.n) break; o.push(x); wc += words(x).length; } ch = o; }
    return ch;
  }
  function limitOf(cfg) {
    const m = cfg.mode || "livre";
    if (m === "tempo") return { n: Infinity, ms: Math.round((+cfg.t || 2) * 60000) };
    if (m === "custom") return { n: +cfg.n || 0, ms: Math.round((+cfg.t || 5) * 60000) };
    return { n: +cfg.n || 0, ms: null };
  }
  function nameHit(parts, want) { const w = norm(want); return parts.some(x => x === w || lev(x, w) <= (w.length > 5 ? 1 : 0)); }
  /* devolve {ok, total, acc, res:[{c, got, exp}]} */
  function score(disc, items, answers) {
    let ok = 0, total = 0; const res = [];
    items.forEach((it, i) => {
      const got = String((answers || [])[i] || "");
      if (disc === "numeros") {
        const g = got.replace(/\D/g, ""); let k = 0; for (let j = 0; j < it.length; j++) if (g[j] === it[j]) k++;
        ok += k; total += it.length; res.push({ c: k / it.length, got, exp: it });
      } else if (disc === "nomes" || disc === "rostos") {
        const parts = words(got), f = nameHit(parts, it.first), l = nameHit(parts, it.last), k = (f ? 1 : 0) + (l ? 1 : 0);
        ok += k; total += 2; res.push({ c: k / 2, got, exp: it.first + " " + it.last });
      } else {
        const w = words(it), k = got.trim() ? lcs(words(got), w) : 0;
        ok += k; total += w.length; res.push({ c: w.length ? k / w.length : 0, got, exp: it });
      }
    });
    return { ok, total, acc: total ? ok / total : 0, res };
  }
  /* testes de retenção: dia 1 e dia 7, o 7 só depois do 1; uma entrada por prova */
  function retentionDue(hist, now) {
    const out = [];
    (hist || []).forEach(h => {
      if (!h || !h.id || !h.at || h.retOf) return;
      const r = h.ret || {};
      const day = !r[1] ? 1 : !r[7] ? 7 : 0;
      if (day && now >= h.at + day * DAY) out.push({ id: h.id, day });
    });
    return out;
  }
  const slowest = (times, items, k) => (times || []).map((ms, i) => ({ i, ms: ms || 0, item: items[i] })).filter(x => x.ms > 0).sort((a, b) => b.ms - a.ms).slice(0, k || 5);

  const ArenaCore = { DAY, DISC, MODES, PRESETS, DEF, BUILTIN, textSources, chunkText, gen, limitOf, score, retentionDue, slowest, norm, words };
  if (typeof module !== "undefined" && module.exports) module.exports = ArenaCore;
  else { root.VR = root.VR || {}; root.VR.ArenaCore = ArenaCore; }
})(typeof self !== "undefined" ? self : this);
