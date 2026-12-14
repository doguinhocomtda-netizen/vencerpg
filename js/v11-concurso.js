/* Dojo da Memória v11 — Concurso PMAL + CBMAL (Oficial CFO · Cebraspe)
   O sistema de estudo do Obsidian (capivara/estudo_pmal + cofre "Sistema PMAL") dentro do app:
   · Hoje: blocos do dia, revisões 1/7/30, dia mínimo, erros para revisar, contagem regressiva;
   · Semana: grade de dias × blocos (horários, blocos por dia, grade fixa opcional);
   · Cronograma até a prova (rodízio por prioridade = peso × fraqueza, igual ao estudo.py);
   · Edital: as 22 disciplinas e os 230 assuntos oficiais, com roteiro e prompts prontos;
   · Métodos: protocolo do bloco, taxonomia de erros, protocolos anti-armadilha, núcleo duro, TAF;
   · Diário de erros (K R I A T M) com revisão espaçada.
   Dados: window.EDITAL (js/v11-edital.js, gerado por tools/build-edital.py). Progresso: Store.s.concurso.
   lucide-names: target calendar-days calendar-range list-checks book-marked lightbulb notebook-pen sliders-horizontal copy external-link check rotate-ccw plus trash-2 x play flag alarm-clock battery-low search chevron-right pause skip-back skip-forward compass download timer swords */
window.Concurso = (() => {
  const E = window.EDITAL || { assuntos: [], config: {}, fontes: {}, estado: {}, exatas: [], parecidas: {} };
  const esc = s => U.esc(String(s == null ? "" : s));
  const DIAS = ["seg", "ter", "qua", "qui", "sex", "sab", "dom"];
  const NOME_DIA = ["segunda", "terça", "quarta", "quinta", "sexta", "sábado", "domingo"];
  const LETRAS = {
    K: ["Conhecimento", "Não sabia o conteúdo. Estudar a teoria (Feynman) e fazer cartão."],
    R: ["Leitura", "Leu rápido ou pulou palavra (\"exceto\", \"somente\", \"não\")."],
    I: ["Interpretação", "Leu certo, mas entendeu o comando ou o texto de outro jeito."],
    A: ["Atenção", "Sabia, mas marcou errado por descuido."],
    T: ["Tempo", "Chutou ou correu por falta de tempo."],
    M: ["Memória", "Já tinha estudado e esqueceu: vai para o palácio ou para o Anki."]
  };
  const byId = Object.fromEntries(E.assuntos.map(a => [a.id, a]));
  const DISC = [...new Set(E.assuntos.map(a => a.d))];

  /* ---------- estado ---------- */
  function S() {
    const s = Store.s;
    if (!s.concurso) {
      const st = {};
      E.assuntos.forEach(a => { st[a.id] = { ...a.st }; });
      s.concurso = { cfg: JSON.parse(JSON.stringify(E.config)), st, planos: { ...(E.estado.planos || {}) }, credito: { ...(E.estado.credito || {}) },
        minimos: [...(E.estado.minimos || [])], erros: [], grade: {}, feitos: {}, simulados: [], tab: "hoje", criado: Date.now() };
      Store.save();
    }
    const c = s.concurso;
    E.assuntos.forEach(a => { if (!c.st[a.id]) c.st[a.id] = { ...a.st }; });
    c.cfg.grade = c.cfg.grade || {};
    c.feitos = c.feitos || {}; c.erros = c.erros || []; c.simulados = c.simulados || [];
    return c;
  }
  const save = () => Store.save();

  /* ---------- datas ---------- */
  const pad = n => String(n).padStart(2, "0");
  const key = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const parse = s => { if (!s) return null; const [y, m, d] = String(s).slice(0, 10).split("-").map(Number); return new Date(y, m - 1, d); };
  const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
  const today = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
  const diffDays = (a, b) => Math.round((parse(key(a)) - parse(key(b))) / 864e5);
  const dow = d => (d.getDay() + 6) % 7; // 0 = segunda
  const br = d => `${pad(d.getDate())}/${pad(d.getMonth() + 1)}`;

  /* ---------- regras (porte do estudo.py) ---------- */
  const cfg = () => S().cfg;
  const ativo = a => a.p === "ambas" || cfg().estudar.includes(a.p);
  function stOf(a) { const c = S(); return a.segue && byId[a.segue] ? c.st[a.segue] : c.st[a.id]; }
  function taxa(st) { const t = (st.ac || 0) + (st.er || 0); return t ? st.ac / t : null; }
  function prio(a) {
    const m = cfg().materias[a.d] || { peso: 2, fraqueza: 2 };
    const tx = taxa(S().st[a.id]);
    return m.peso * m.fraqueza + (tx != null && tx < 0.6 ? 3 : 0);
  }
  function status(a) {
    const st = stOf(a);
    if (st.status === "pendente" || !st.estudado) return "pendente";
    return (st.rev || 0) >= cfg().revisoes_dias.length ? "dominado" : "estudado";
  }
  function proxRev(a) {
    const st = stOf(a);
    if (status(a) !== "estudado") return null;
    const base = parse(st.ult) || parse(st.estudado);
    return addDays(base, cfg().revisoes_dias[st.rev || 0]);
  }
  function primeiraProva() { const c = cfg(); return new Date(Math.min(...c.estudar.map(p => parse(c.provas[p])))); }
  function ultimaProva() { const c = cfg(); return new Date(Math.max(...c.estudar.map(p => parse(c.provas[p])))); }
  function tipoDia(d) {
    const c = cfg(), s = key(d);
    if (c.folgas.includes(s)) return "folga";
    if (d >= addDays(primeiraProva(), -c.reta_final_dias)) return "reta";
    if (c.dias_leves.includes(s)) return "leve";
    const v = c.semana[DIAS[dow(d)]];
    return /^\d+$/.test(String(v)) ? +v : v;
  }
  function filas(excluir = new Set()) {
    const f = {};
    E.assuntos.forEach(a => {
      if (ativo(a) && !a.segue && status(a) === "pendente" && !excluir.has(a.id)) (f[a.d] = f[a.d] || []).push(a);
    });
    return f;
  }
  // Rodízio: cada matéria acumula crédito = prioridade; a de maior crédito entra, sem repetir matéria no dia.
  // Se a grade fixa tiver uma matéria para o slot, ela entra primeiro.
  function escolher(pend, credito, n, fixos = []) {
    const out = [], usadas = new Set();
    for (let i = 0; i < n; i++) {
      const fx = fixos[i];
      if (fx && pend[fx] && pend[fx].length && !usadas.has(fx)) { out.push(pend[fx].shift()); usadas.add(fx); continue; }
      const vivas = Object.keys(pend).filter(d => pend[d].length && !usadas.has(d));
      if (!vivas.length) break;
      vivas.forEach(d => { credito[d] = (credito[d] || 0) + prio(pend[d][0]); });
      const d = vivas.reduce((m, x) => credito[x] > credito[m] ? x : m, vivas[0]);
      credito[d] -= vivas.reduce((s, x) => s + prio(pend[x][0]), 0);
      out.push(pend[d].shift()); usadas.add(d);
    }
    return out;
  }
  const nBlocos = t => typeof t === "number" ? t : t === "leve" ? 1 : 0;
  const fixosDo = d => (cfg().grade[DIAS[dow(d)]] || []);
  function planoDe(d) {
    const c = S(), k = key(d);
    if (c.planos[k]) return c.planos[k].map(id => byId[id]).filter(Boolean);
    const t = tipoDia(d);
    const plano = escolher(filas(), c.credito, nBlocos(t), t === "leve" ? [] : fixosDo(d));
    c.planos[k] = plano.map(a => a.id); save();
    return plano;
  }
  function refazerHoje() { const c = S(); delete c.planos[key(today())]; save(); }
  function revisoesVencidas(d = today()) {
    return E.assuntos.filter(a => !a.segue && ativo(a) && proxRev(a) && proxRev(a) <= d)
      .sort((x, y) => proxRev(x) - proxRev(y) || prio(y) - prio(x));
  }
  function cronograma() {
    const hoje = today(), fim = ultimaProva(), c = cfg();
    const planoHoje = planoDe(hoje);
    const pend = filas(new Set(planoHoje.map(a => a.id))), cred = { ...S().credito }, dias = [];
    let total = 0;
    for (let d = hoje; d <= fim; d = addDays(d, 1)) {
      const t = tipoDia(d);
      const blocos = +d === +hoje ? planoHoje : escolher(pend, cred, nBlocos(t), t === "leve" ? [] : fixosDo(d));
      total += blocos.length;
      dias.push({ d, t, blocos, provas: Object.keys(c.provas).filter(p => c.estudar.includes(p) && key(parse(c.provas[p])) === key(d)) });
    }
    const sobra = Object.values(pend).flat();
    return { dias, total, sobra };
  }

  /* ---------- registrar ---------- */
  function xp(label, n, coins) { try { Quest.award("concurso", label, n, coins); } catch (e) {} }
  /* v11 · cada disciplina é um vilão na Jornada. Vida = assuntos que faltam (pendente 100, em revisão 50, dominado 0).
     Estudar e revisar batem nele; bloco fraco, revisão abaixo da meta e bloco não feito fazem ele revidar
     com uma "pegadinha" tirada dos próprios assuntos. */
  const VIL = {
    "Português": ["Esfinge da Crase", "sphinx"], "Matemática": ["Golem dos Números", "golem"], "Raciocínio Lógico": ["Orbe dos Paradoxos", "orb_eyes"],
    "Informática": ["Colosso Ransomware", "juggernaut"], "Inglês": ["Serpe do False Friend", "wyvern"], "Atualidades (discursiva)": ["Espectro da Discursiva", "spectre"],
    "Direito Constitucional": ["Titã da Constituição", "titan"], "Direito Administrativo": ["Lich da Burocracia", "lich"], "Direitos Humanos": ["Dragão dos Tratados", "golden_dragon"],
    "Cidadania e Direitos Humanos": ["Dragão Oriental da Cidadania", "eastern_dragon"], "Direito Penal": ["Ceifador do Código Penal", "reaper"], "Processo Penal": ["Troll do Inquérito", "troll"],
    "Penal Militar": ["Cavaleiro da Deserção", "death_knight"], "Processo Penal Militar": ["Dragão Sombrio do IPM", "shadow_dragon"], "Legislação PMAL": ["Hidra do Estatuto PMAL", "hydra"],
    "Legislação CBMAL": ["Gigante de Fogo do CBMAL", "fire_giant"], "Alagoas": ["Naga do São Francisco", "naga"], "Ciências Sociais": ["Ogro dos Filósofos", "ogre"],
    "Ciências da Natureza": ["Elemental da Terra", "earth_elemental"], "Física": ["Elemental da Termodinâmica", "fire_elemental"], "Química": ["Dragão da Tabela Periódica", "ice_dragon"],
    "Biologia": ["Golem das Células", "golem"]
  };
  const COR = ["#2563EB", "#DC2626", "#7C3AED", "#EA580C", "#0891B2", "#16A34A", "#DB2777", "#CA8A04"];
  const vilId = d => "cc-" + d.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-");
  const vilAlvo = d => E.assuntos.filter(a => a.d === d && ativo(a) && !a.segue);
  const vilHp = d => vilAlvo(d).reduce((s, a) => s + ({ pendente: 100, estudado: 50, dominado: 0 }[status(a)] || 0), 0);
  function vilMoves(d) {
    const its = vilAlvo(d), pick = i => its[Math.floor(i * its.length / 4)] || its[0];
    const curto = a => {
      if (!a) return d;
      const par = a.t.match(/\(([^)]+)\)/);
      const t = /^(Lei|Decreto|Emenda|Constitui)/i.test(a.t) && par ? par[1] : a.t.replace(/\(.*?\)/g, "");
      return t.split(/[;:]|\s[-–]\s|, /)[0].trim().split(/\s+/).slice(0, 4).join(" ").replace(/[,.]$/, "");
    };
    return [
      { name: `Pegadinha: ${curto(pick(0))}`, kind: "golpe", pow: 4, lvl: 1 },
      { name: "Curva do esquecimento", kind: "cura", pow: 4, lvl: 1 },
      { name: `Exceção de ${curto(pick(1))}`, kind: "golpe", pow: 6, lvl: 2 },
      { name: "Item certo/errado traiçoeiro", kind: "furia", pow: 2, lvl: 3 },
      { name: `Prazo de ${curto(pick(2))}`, kind: "golpe", pow: 8, lvl: 4 }];
  }
  function viloes() {
    let q; try { q = Quest.Q(); } catch (e) { return []; }
    const c = S(), out = [];
    // chefões finais e o Guardião (desafio dos números) existem mesmo sem a Jornada semeada
    [["pmal", "Hidra do CFO — PMAL", "concursos", "hydra", "#2563EB", 1600, c.cfg.provas.PMAL, ["farda", "quepe_pm"]],
     ["cbmal", "Golem do CBMAL", "concursos", "golem", "#DC2626", 1200, c.cfg.provas.CBMAL, ["bombeiro", "capacete_bombeiro"]],
     ["memoria", "Guardião do Esquecimento", "memoria", "spectre", "#DB2777", 800, "", ["coruja"]]].forEach(([id, name, area, kind, color, hp, date, loot]) => {
      if (!q.bosses.some(b => b.id === id)) q.bosses.push({ id, name, area, kind, color, maxHp: hp, hp, date, loot, phases: [], defeated: null, custom: false, rage: 0, tier: hp >= 1400 ? "lendario" : "forte" });
    });
    DISC.filter(d => vilAlvo(d).length).forEach((d, i) => {
      const id = vilId(d), max = vilAlvo(d).length * 100, hp = vilHp(d);
      let b = q.bosses.find(x => x.id === id);
      const provas = [...new Set(vilAlvo(d).map(a => a.p))];
      const data = provas.includes("PMAL") || provas.includes("ambas") ? c.cfg.provas.PMAL : c.cfg.provas.CBMAL;
      const peso = (c.cfg.materias[d] || {}).peso || 3;
      if (!b) {
        const [nome, kind] = VIL[d] || [`Vilão de ${d}`, "golem"];
        b = { id, name: nome, area: "concursos", kind, color: COR[i % COR.length], maxHp: max, hp: hp, date: data, loot: [], phases: vilAlvo(d).slice(0, 3).map(a => a.t.slice(0, 40)), defeated: null, custom: false, rage: 0,
          tier: peso >= 5 ? "lendario" : peso >= 4 ? "forte" : peso >= 3 ? "medio" : "fraco", moves: vilMoves(d), disc: d, cc: 1 };
        q.bosses.push(b);
      }
      b.maxHp = max; b.date = data; b.moves = vilMoves(d).concat((b.moves || []).filter(m => m.custom));
      if (!b.defeated) { b.hp = Math.max(hp ? 1 : 0, Math.min(max, hp)); if (!hp) b.defeated = Date.now(); }
      else if (hp > 0) { b.defeated = null; b.hp = hp; }
      try { Quest.vNorm(b); } catch (e) {}
      out.push(b);
    });
    Store.save();
    return out;
  }
  function vilao(d) {
    try {
      const bs = Quest.Q().bosses.filter(b => !b.defeated);
      return (d && bs.find(b => b.id === vilId(d))) || bs.find(b => b.cc) || bs.find(b => ["concursos", "estudos"].includes(b.area)) || bs[0] || null;
    } catch (e) { return null; }
  }
  // dano no vilão da disciplina = vida que ele perdeu com o novo status do assunto
  function bater(a, antes) {
    try {
      const b = vilao(a.d); if (!b || b.id !== vilId(a.d)) return viloes();
      const dmg = Math.max(0, antes - vilHp(a.d));
      if (dmg) { Quest.hitBoss(b, dmg, true); U.toast(`${b.name} −${dmg} de vida`); }
      viloes();
    } catch (e) { console.warn("vilão", e); }
  }
  function golpe(why, base, d) { try { const b = vilao(d); if (b && Quest.counter) Quest.counter(b, why, base); } catch (e) { console.warn("golpe", e); } }
  function cobrar() {
    const c = S(); c.cobrado = c.cobrado || {};
    const hoje = today(); let n = 0;
    for (let i = 3; i >= 1; i--) {
      const d = addDays(hoje, -i), k = key(d);
      if (c.cobrado[k] || !c.planos[k] || c.minimos.includes(k) || d < parse(key(new Date(c.criado || Date.now())))) continue;
      c.cobrado[k] = 1;
      const falt = planoDe(d).filter(a => !c.feitos[`${k}|estudo|${a.id}`]).length;
      planoDe(d).filter(a => !c.feitos[`${k}|estudo|${a.id}`]).slice(0, 3).forEach(a => setTimeout(() => golpe(`bloco de ${br(d)} não feito: ${a.d} ${a.n}`, 3, a.d), 900 * ++n));
    }
    save();
  }
  function marcarEstudo(a, ac, tot) {
    const c = S(), st = c.st[a.id], k = key(today()), hp0 = vilHp(a.d);
    st.status = "estudado"; st.estudado = k; st.rev = 0; st.ult = k;
    if (tot) { st.ac = (st.ac || 0) + ac; st.er = (st.er || 0) + (tot - ac); }
    c.feitos[`${k}|estudo|${a.id}`] = { ac, tot, ts: Date.now() };
    save(); xp(`Estudou ${a.d} ${a.n}`, 40 + (ac || 0), 6);
    bater(a, hp0);
    if (tot && ac / tot < cfg().taxa_minima) setTimeout(() => golpe(`${a.d} ${a.n}: ${ac}/${tot} no bloco`, 2, a.d), 1400);
    U.toast(`Bloco feito: ${a.d} ${a.n}. Revisão em ${cfg().revisoes_dias[0]} dia(s).`);
  }
  function marcarRevisao(a, ac, tot) {
    const c = S(), st = c.st[a.id], k = key(today()), hp0 = vilHp(a.d);
    const boa = !tot || ac / tot >= cfg().taxa_minima;
    st.ult = k; if (boa) st.rev = (st.rev || 0) + 1;
    if (tot) { st.ac = (st.ac || 0) + ac; st.er = (st.er || 0) + (tot - ac); }
    c.feitos[`${k}|revisao|${a.id}`] = { ac, tot, ts: Date.now(), boa };
    save(); xp(`Revisou ${a.d} ${a.n}`, boa ? 20 : 8, boa ? 3 : 1);
    bater(a, hp0);
    if (!boa) setTimeout(() => golpe(`revisão de ${a.d} ${a.n} abaixo da meta`, 2, a.d), 1400);
    U.toast(boa ? (st.rev >= cfg().revisoes_dias.length ? "Assunto dominado! 🟩" : "Revisão registrada.") : `Abaixo de ${Math.round(cfg().taxa_minima * 100)}%: a revisão repete.`);
  }
  function desfazer(a) {
    const c = S(), st = c.st[a.id];
    Object.assign(st, { status: "pendente", estudado: null, rev: 0, ult: null });
    Object.keys(c.feitos).forEach(k => { if (k.endsWith("|" + a.id)) delete c.feitos[k]; });
    save();
  }
  function pedirAcertos(titulo, cb) {
    App.modal(`<div class="cc-ask"><div class="between"><h3>${esc(titulo)}</h3><button class="icon-btn" data-x><i data-lucide="x"></i></button></div>
      <p class="muted">Quantas questões Cebraspe você acertou? (Deixe em branco se não fez questões.)</p>
      <div class="cc-ask-row"><input type="number" min="0" inputmode="numeric" data-ac placeholder="acertos"><span>de</span><input type="number" min="0" inputmode="numeric" data-tot placeholder="total"></div>
      <div class="row cc-ask-foot"><button class="btn" data-x2>Cancelar</button><button class="g-btn g-btn-go" data-ok><i data-lucide="check"></i> Registrar</button></div></div>`, (m, close) => {
      m.classList.add("is-sheet");
      m.querySelector("[data-x]").onclick = close; m.querySelector("[data-x2]").onclick = close;
      m.querySelector("[data-ok]").onclick = () => {
        const ac = parseInt(m.querySelector("[data-ac]").value, 10), tot = parseInt(m.querySelector("[data-tot]").value, 10);
        if (tot && (isNaN(ac) || ac > tot || ac < 0)) { U.toast("Confira: acertos precisa ser entre 0 e o total."); return; }
        close(); cb(tot ? ac : 0, tot || 0);
      };
      setTimeout(() => m.querySelector("[data-ac]").focus(), 50);
    });
  }

  /* ---------- textos por assunto (roteiro e prompts do Sistema PMAL) ---------- */
  function roteiro(a) {
    if (E.exatas.includes(a.d)) return [
      ["10 min", "Gemini ou Claude: teoria curta e 1 exemplo resolvido (prompt A)."],
      ["45 min", "Questões Cebraspe deste assunto. Errou? Peça a resolução passo a passo (prompt B)."],
      ["15 min", "Erros no diário (K, R, I, A, T ou M) e 3 questões parecidas para refazer."],
      ["5 min", "Fórmulas esquecidas viram cartão no Anki."]];
    return [
      ["10 min", `NotebookLM, caderno ${a.cad || "—"}: resumo esquematizado (prompt A) e mapa mental (prompt B).`],
      ["45 min", "Questões Cebraspe deste assunto. Na dúvida, deixe em branco (errado desconta)."],
      ["15 min", "Cada erro vai para o diário com a letra (K, R, I, A, T ou M); o NotebookLM explica com a fonte (prompt C)."],
      ["5 min", "Mnemônico do que não entrou (prompt D) → palácio da memória ou cartão no Anki."]];
  }
  function prompts(a) {
    const tema = `${a.d}: ${a.t}`;
    if (E.exatas.includes(a.d)) return [
      ["A. Teoria rápida (Gemini/Claude)", `Explique ${tema} para a prova da Cebraspe (Oficial PMAL/CBMAL), em até 15 linhas, com as fórmulas\nque mais caem e 1 exemplo resolvido passo a passo. Depois me dê 5 itens certo/errado para treinar.`],
      ["B. Resolver a questão que errei", "Errei esta questão: [COLE]. Resolva passo a passo, diga em que passo eu provavelmente errei\ne crie 3 questões parecidas, com gabarito no final."],
      [`C. Teoria no NotebookLM (caderno ${a.cad || "—"})`, `Com base só nas fontes, faça um resumo esquematizado de ${tema}, com as fórmulas e as unidades.`]];
    return [
      ["A. Resumo (NotebookLM)", `Faça um resumo esquematizado de "${a.t}" (${a.d}) só com base nas fontes, na ordem do edital.\nTópicos curtos, negrito em prazos, números, competências e exceções. Cite o artigo em cada tópico.\nTermine com "Pegadinhas da Cebraspe": 5 trocas que a banca costuma fazer.`],
      ["B. Mapa mental (NotebookLM)", `Foque só em "${a.t}": no máximo 4 níveis, 1 a 4 palavras por ramo, separando regra × exceção e prazos.`],
      ["C. Quiz e explicação de erro (NotebookLM)", `Crie 15 itens certo/errado no estilo Cebraspe sobre "${a.t}", 40% errados com pegadinhas reais\n(prazo, fração, competência, regra × exceção). Depois do gabarito, explique cada item citando o artigo.`],
      ["D. Mnemônico (Claude)", `Crie 3 mnemônicos (acróstico, frase absurda e história curta) para memorizar [LISTA/PRAZO] de ${tema}.\nPortuguês do dia a dia. Diga qual combina mais com palácio da memória.`]];
  }
  const provaTag = p => p === "ambas" ? `<span class="cc-tag amb">PMAL + CBMAL</span>` : `<span class="cc-tag ${p === "PMAL" ? "pm" : "bm"}">${p}</span>`;
  const cadUrl = a => (cfg().cadernos[a.cad] || {}).url || "";
  async function copiar(txt) {
    try { await navigator.clipboard.writeText(txt); U.toast("Prompt copiado."); }
    catch (e) { const t = document.createElement("textarea"); t.value = txt; document.body.appendChild(t); t.select(); try { document.execCommand("copy"); U.toast("Prompt copiado."); } catch (x) {} t.remove(); }
  }

  /* ---------- folha do assunto ---------- */
  function abrir(id, after) {
    const a = byId[id]; if (!a) return;
    const c = S(), st = c.st[a.id], base = a.segue ? byId[a.segue] : null;
    const stt = status(a), pr = proxRev(a), tx = taxa(st);
    const iguais = (a.iguais || []).map(i => byId[i]).filter(Boolean);
    const url = cadUrl(a);
    App.modal(`<div class="cc-sheet">
      <div class="between"><div class="cc-sheet-h">${provaTag(a.p)}<small>${esc(a.d)} · item ${esc(a.n)}</small></div><button class="icon-btn" data-x><i data-lucide="x"></i></button></div>
      <h3>${esc(a.t)}</h3>
      <div class="cc-edital"><small>Texto do edital</small>${esc(a.c)}</div>
      ${base ? `<p class="cc-note">🔁 Igual ao assunto da PMAL <button class="v-link" data-go="${base.id}">${esc(base.d)} ${esc(base.n)}</button>: estudar lá vale para os dois.</p>` : iguais.length ? `<p class="cc-note">🔁 Mesmo conteúdo cobrado em: ${iguais.map(o => `<button class="v-link" data-go="${o.id}">${o.p} ${esc(o.d)} ${esc(o.n)}</button>`).join(" · ")}</p>` : ""}
      <div class="cc-stat"><span class="cc-st ${stt}">${{ pendente: "⬜ pendente", estudado: "🟨 em revisão", dominado: "🟩 dominado" }[stt]}</span>
        ${stOf(a).estudado ? `<span>estudado em ${br(parse(stOf(a).estudado))}</span>` : ""}${pr ? `<span>próxima revisão ${br(pr)}</span>` : ""}${tx != null ? `<span>acertos ${Math.round(tx * 100)}% (${st.ac}/${st.ac + st.er})</span>` : ""}<span>prioridade ${prio(a)}</span></div>
      <h4>Roteiro do bloco</h4>
      <ol class="cc-rot">${roteiro(a).map(([t, x]) => `<li><b>${t}</b> ${esc(x)}</li>`).join("")}</ol>
      <div class="cc-links">${url ? `<a class="g-btn g-btn-soft g-btn-sm" href="${esc(url)}" target="_blank" rel="noopener"><i data-lucide="external-link"></i> Caderno ${esc(a.cad)}</a>` : a.cad ? `<span class="muted">Caderno: ${esc(a.cad)} (cole o link em Ajustes do concurso)</span>` : ""}
        <button class="g-btn g-btn-soft g-btn-sm" data-pal><i data-lucide="book-marked"></i> Guardar no palácio</button></div>
      <h4>Prompts prontos</h4>
      ${prompts(a).map(([t, p], i) => `<div class="cc-prompt"><div class="between"><b>${esc(t)}</b><button class="g-btn g-btn-soft g-btn-sm" data-cp="${i}"><i data-lucide="copy"></i> Copiar</button></div><pre>${esc(p)}</pre></div>`).join("")}
      <h4>🎙️ Minhas explicações (protégé)</h4><div class="cc-auds" data-auds><p class="muted">Carregando…</p></div>
      <h4>Minhas anotações</h4>
      <textarea class="cc-notes" data-notes rows="4" placeholder="Resumo, artigo, pegadinha, gancho do palácio…">${esc(st.nota || "")}</textarea>
      <div class="cc-sheet-foot">
        ${a.segue ? "" : stt === "pendente" ? `<button class="g-btn g-btn-go" data-done><i data-lucide="check"></i> Marcar como estudado</button>` : `${pr && pr <= today() ? `<button class="g-btn g-btn-go" data-rev><i data-lucide="rotate-ccw"></i> Registrar revisão</button>` : ""}<button class="btn" data-undo>Voltar para pendente</button>`}
        <button class="btn" data-err><i data-lucide="notebook-pen"></i> Anotar erro</button>
      </div></div>`, (m, close) => {
      m.classList.add("is-sheet", "is-full");
      const fin = () => { st.nota = m.querySelector("[data-notes]").value; save(); close(); after && after(); };
      m.querySelector("[data-x]").onclick = fin;
      m.querySelector("[data-notes]").onchange = () => { st.nota = m.querySelector("[data-notes]").value; save(); };
      audiosHtml(a, m.querySelector("[data-auds]"));
      m.querySelectorAll("[data-cp]").forEach(b => b.onclick = () => copiar(prompts(a)[+b.dataset.cp][1]));
      m.querySelectorAll("[data-go]").forEach(b => b.onclick = () => { fin(); abrir(b.dataset.go, after); });
      m.querySelector("[data-pal]").onclick = () => { fin(); U.toast("Crie as imagens do assunto num palácio livre."); App.go("palaces"); };
      const d = m.querySelector("[data-done]"); if (d) d.onclick = () => { fin(); pedirAcertos(`${a.d} ${a.n}`, (ac, tot) => { marcarEstudo(a, ac, tot); after && after(); }); };
      const r = m.querySelector("[data-rev]"); if (r) r.onclick = () => { fin(); pedirAcertos(`Revisão · ${a.d} ${a.n}`, (ac, tot) => { marcarRevisao(a, ac, tot); after && after(); }); };
      const u = m.querySelector("[data-undo]"); if (u) u.onclick = () => { desfazer(a); fin(); U.toast("Assunto voltou para pendente."); };
      m.querySelector("[data-err]").onclick = () => { fin(); novoErro({ d: a.d, id: a.id }, after); };
    });
  }

  /* ---------- diário de erros ---------- */
  function novoErro(pre = {}, after) {
    App.modal(`<div class="cc-ask"><div class="between"><h3>Anotar erro</h3><button class="icon-btn" data-x><i data-lucide="x"></i></button></div>
      <label class="cc-f">Disciplina<select data-d>${DISC.map(d => `<option ${d === pre.d ? "selected" : ""}>${esc(d)}</option>`).join("")}</select></label>
      <label class="cc-f">Tópico / questão<input data-t placeholder="ex.: crase antes de pronome possessivo" value="${esc(pre.id ? byId[pre.id].t.slice(0, 80) : "")}"></label>
      <div class="cc-f">Tipo de erro<div class="cc-letras">${Object.entries(LETRAS).map(([k, [n]]) => `<button type="button" data-l="${k}" title="${esc(LETRAS[k][1])}"><b>${k}</b><small>${n}</small></button>`).join("")}</div><small class="muted" data-ld>Escolha a letra.</small></div>
      <label class="cc-f">O que é certo (a regra, o artigo)<textarea data-c rows="3" placeholder="Escreva com suas palavras (Feynman)."></textarea></label>
      <div class="row cc-ask-foot"><button class="btn" data-x2>Cancelar</button><button class="g-btn g-btn-go" data-ok><i data-lucide="check"></i> Salvar</button></div></div>`, (m, close) => {
      m.classList.add("is-sheet");
      let letra = "";
      m.querySelector("[data-x]").onclick = close; m.querySelector("[data-x2]").onclick = close;
      m.querySelectorAll("[data-l]").forEach(b => b.onclick = () => { letra = b.dataset.l; m.querySelectorAll("[data-l]").forEach(x => x.classList.toggle("on", x === b)); m.querySelector("[data-ld]").textContent = LETRAS[letra][1]; });
      m.querySelector("[data-ok]").onclick = () => {
        const t = m.querySelector("[data-t]").value.trim(); if (!t) { U.toast("Escreva o tópico do erro."); return; }
        if (!letra) { U.toast("Escolha a letra do erro."); return; }
        S().erros.push({ id: "e" + Date.now().toString(36), d: m.querySelector("[data-d]").value, a: pre.id || null, t, l: letra, c: m.querySelector("[data-c]").value.trim(), dia: key(today()), rev: 0, ult: key(today()) });
        save(); close(); xp("Diário de erros", 5, 1); U.toast("Erro anotado. Revisão amanhã."); after && after();
      };
    });
  }
  const erroProx = e => e.rev >= cfg().revisoes_dias.length ? null : addDays(parse(e.ult), cfg().revisoes_dias[e.rev]);
  const errosVencidos = () => S().erros.filter(e => erroProx(e) && erroProx(e) <= today());

  /* ---------- v11 · rotina do dia (cofre: PAINEL PMAL + Metodologia 1.2) ---------- */
  const mins = s => { const m = String(s || "").match(/(\d{1,2})[:h](\d{2})/); return m ? +m[1] * 60 + +m[2] : null; };
  const faixa = s => { const p = String(s || "").split(/[–-]/); const a = mins(p[0]), b = mins(p[1]); return a != null && b != null ? [a, b] : null; };
  const hhmm = n => `${pad(Math.floor(n / 60))}:${pad(n % 60)}`;
  function rotOpts() { const c = S(); c.cfg.rotina = Object.assign({ aulas: true, tcc: true, cards: true }, c.cfg.rotina || {}); return c.cfg.rotina; }
  function rotinaDoDia(d, plano, k) {
    const c = S(), o = rotOpts(), t = tipoDia(d), w = dow(d), hor = c.cfg.horarios, it = [];
    const add = (a, b, ic, n, extra = {}) => it.push({ a: mins(a), b: mins(b), ic, n, ...extra });
    if (o.aulas && w < 5 && t !== "folga") add("08:20", "12:00", "🏫", "Faculdade", { off: 1 });
    if (o.tcc && w < 6 && t !== "folga") add("12:30", "13:30", "📜", "TCC — slot fixo e protegido");
    if (plano.length) plano.forEach((a, i) => { const f = faixa(hor[i]) || [mins("13:30") + i * 90, mins("13:30") + i * 90 + 80]; it.push({ a: f[0], b: f[1], ic: "⚔️", n: `${(vilao(a.d) || {}).disc === a.d ? vilao(a.d).name + " · " : ""}${a.d} ${a.n}`, sub: a.t, id: a.id, done: !!c.feitos[`${k}|estudo|${a.id}`], blk: i }); });
    else if (t === "simulado") { add("13:30", "15:30", "📝", "Simulado PMAL (Cebraspe)"); add("15:40", "17:00", "📝", "Simulado CBMAL ou correção"); add("17:00", "17:30", "🔁", "Erros do simulado → diário"); }
    else if (t === "revisao" || t === "reta") { add("13:30", "15:00", "🔁", "Revisão geral dos diários de erros"); add("15:00", "16:30", "🃏", "Zerar a fila do Anki"); if (t === "reta") add("16:30", "17:30", "📝", "Simulado curto + lei seca no palácio"); else add("16:30", "17:30", "🏖️", "Descanso intencional"); }
    if (o.cards && t !== "folga") add("17:30", "18:20", "🃏", "Flashcards + revisões do dia (Template C)", { tpl: "C" });
    if (o.aulas && w < 5 && t !== "folga") add("18:20", "22:00", "🏫", "Faculdade", { off: 1 });
    return it.sort((x, y) => x.a - y.a);
  }
  function rotinaHtml(d, plano, k) {
    const it = rotinaDoDia(d, plano, k), o = rotOpts();
    const now = new Date(), nm = now.getHours() * 60 + now.getMinutes(), hoje = key(d) === key(today());
    const cur = hoje ? it.find(x => nm >= x.a && nm < x.b) : null, nxt = hoje ? it.find(x => x.a > nm) : null;
    return `<section class="cc-card cc-rotina"><div class="between"><h3>🕒 Rota do dia</h3><div class="cc-rot-opts">${[["aulas", "🏫 aulas"], ["tcc", "📜 TCC"], ["cards", "🃏 cards"]].map(([k2, n]) => `<button class="cc-tg${o[k2] ? " on" : ""}" data-rotopt="${k2}">${n}</button>`).join("")}</div></div>
      ${hoje ? `<p class="cc-agora">${cur ? `<b>Agora:</b> ${cur.ic} ${esc(cur.n)} <small>até ${hhmm(cur.b)}</small>` : nxt ? `<b>Próximo:</b> ${nxt.ic} ${esc(nxt.n)} <small>às ${hhmm(nxt.a)}</small>` : `<b>Dia encerrado.</b> Descanse: o sono consolida a memória.`}</p>` : ""}
      <ol class="cc-tl">${it.map(x => `<li class="${x.off ? "off" : ""}${x === cur ? " now" : ""}${x.done ? " done" : ""}"><span class="cc-tl-h">${hhmm(x.a)}<small>${hhmm(x.b)}</small></span><span class="cc-tl-ic">${x.ic}</span><div class="cc-tl-t"><b>${esc(x.n)}</b>${x.sub ? `<small>${esc(x.sub)}</small>` : ""}</div>${x.id && !x.done ? `<button class="g-btn g-btn-go g-btn-sm" data-sess="${x.id}" data-blk="${x.blk}"><i data-lucide="swords"></i></button>` : x.done ? `<span class="cc-ok"><i data-lucide="check"></i></span>` : x.tpl ? `<button class="g-btn g-btn-soft g-btn-sm" data-sessc title="Sessão guiada"><i data-lucide="play"></i></button>` : ""}</li>`).join("")}</ol></section>`;
  }

  /* ---------- v11 · sessão guiada do bloco (8 passos: Templates A, B e C) ---------- */
  const TPL = {
    A: { n: "Template A · Teoria nova", fases: [
      [5, "P7 · Diário de erros", "Releia o diário de erros deste tema (ou da disciplina). O que você já errou aqui?"],
      [5, "P1 · Zona", "Confirme a prioridade: tópico 🔴 (cai muito)? Se for ⚪, reduza o tempo e volte aos 🔴."],
      [12, "P2 · Estudo invertido", "8–10 questões Cebraspe ANTES da teoria. Errar é o objetivo: elas mostram as lacunas reais."],
      [40, "P3 · Feynman", "Teoria focada nas dúvidas do P2. A cada seção, pare e explique em voz alta. Gaguejou = lacuna.", "A"],
      [13, "P4 · Codificação", "Lei seca, prazo ou lista → palácio da memória. O resto → dual coding (árvore, fluxograma, tabela).", "D"],
      [12, "P5 · Active recall", "Feche tudo. Folha em branco: escreva ou desenhe tudo o que lembrar. O que faltar vira cartão (P6)."],
      [3, "P8 · Protégé", "Grave um áudio de 3 min explicando o assunto para um calouro."]] },
    B: { n: "Template B · Questões e feedback", fases: [
      [50, "P2 + P5 · Questões", "Questões Cebraspe com calibração: antes de marcar, diga sua confiança (certeza, dúvida, chute). Na dúvida, branco.", "C"],
      [25, "P7 · Diário de erros", "Cada erro com a letra (K R I A T M), por que errou e o antídoto. Classifique a zona 🔴🟡⚪."],
      [15, "P8 · Explicar os erros", "Explique em voz alta os 3 erros mais críticos, como numa aula."]] },
    C: { n: "Template C · Revisão noturna", fases: [
      [5, "Diário do dia", "Leia os erros de hoje."],
      [15, "Recall oral", "Fale em voz alta o que estudou hoje, sem olhar."],
      [20, "Anki", "Zere a fila (cartões 🔴 primeiro)."],
      [5, "Síntese", "Uma frase de encerramento: o que ficou de mais importante hoje?"]] }
  };
  let sess = null;
  function sessao(a, blk, tplKey) {
    const c = S(), hor = c.cfg.horarios[blk] || "";
    const tk = tplKey || (a && status(a) !== "pendente" ? "B" : "A"), T = TPL[tk];
    const total = T.fases.reduce((s, x) => s + x[0], 0);
    const f = faixa(hor), alvo = tk !== "C" && f ? f[1] - f[0] : total;
    const fases = T.fases.map(([m, t, d, p]) => ({ s: Math.max(60, Math.round(m * 60 * alvo / total)), t, d, p }));
    sess = { a, blk, tk, fases, i: 0, left: fases[0].s, run: true, last: Date.now(), wl: null };
    App.modal(`<div class="cc-sess"></div>`, (m, close) => {
      m.classList.add("is-sheet", "is-full");
      const s = sess;
      s.m = m; s.close = () => { clearInterval(s.iv); try { s.wl && s.wl.release(); } catch (e) {} if (sess === s) sess = null; close(); rerender(); };
      try { navigator.wakeLock && navigator.wakeLock.request("screen").then(w => { s.wl = w; }).catch(() => {}); } catch (e) {}
      s.iv = setInterval(tick, 500); drawSess();
    });
  }
  function beep() {
    try { const ac = new (window.AudioContext || window.webkitAudioContext)(), o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = 880; g.gain.value = .08; o.connect(g); g.connect(ac.destination); o.start(); setTimeout(() => { o.frequency.value = 1320; }, 180); setTimeout(() => { o.stop(); ac.close(); }, 380); } catch (e) {}
    if (navigator.vibrate) try { navigator.vibrate([120, 80, 120]); } catch (e) {}
  }
  function tick() {
    if (!sess || !sess.m || !sess.m.isConnected) { if (sess) { clearInterval(sess.iv); sess = null; } return; }
    const now = Date.now(), dt = (now - sess.last) / 1000; sess.last = now;
    if (!sess.run) return;
    sess.left -= dt;
    if (sess.left <= 0) { beep(); golpeFase(); if (sess.i < sess.fases.length - 1) { sess.i++; sess.left = sess.fases[sess.i].s; } else { sess.left = 0; sess.run = false; } drawSess(); return; }
    const el = sess.m.querySelector("[data-clock]"); if (el) el.textContent = fmtT(sess.left);
    const pb = sess.m.querySelector("[data-pf]"); if (pb) pb.style.width = (100 - sess.left / sess.fases[sess.i].s * 100) + "%";
  }
  function golpeFase() {
    if (!sess || !sess.a) return;
    sess.hit = Math.max(1, Math.round((status(sess.a) === "pendente" ? 50 : 25) / sess.fases.length));
    try { Quest.sfx && Quest.sfx("golpe"); } catch (e) {}
    clearTimeout(sess.ht); sess.ht = setTimeout(() => { if (sess) { sess.hit = 0; } }, 900);
  }
  const fmtT = s => `${Math.floor(Math.max(0, s) / 60)}:${pad(Math.floor(Math.max(0, s) % 60))}`;
  function drawSess() {
    const s = sess, F = s.fases[s.i], a = s.a, fim = !s.run && s.left <= 0 && s.i === s.fases.length - 1;
    const pr = F.p && a ? prompts(a).find(x => x[0].startsWith(F.p + ".")) : null;
    const V = a ? vilao(a.d) : null, VV = V && V.disc === a.d ? V : null;
    const golpes = s.i + (fim ? 1 : 0), ganho = a ? (status(a) === "pendente" ? 50 : 25) : 0, prev = VV ? Math.max(0, VV.hp - Math.round(ganho * golpes / s.fases.length)) : 0;
    s.m.querySelector(".cc-sess").innerHTML = `${VV ? `<div class="cc-arena"><div class="cc-arena-mon${s.hit ? " hit" : ""}">${Avatar.boss(VV, { state: fim ? "dead" : undefined })}${s.hit ? `<b class="cc-dmg">−${s.hit}</b>` : ""}</div><div class="cc-arena-tx"><b>${esc(VV.name)}</b><small>Nv ${VV.lvl || 1} · ${esc(VV.disc)}</small><span class="cc-vil-hp big"><i style="width:${prev / VV.maxHp * 100}%"></i></span><small>${prev}/${VV.maxHp} · cada fase vencida é um golpe</small></div></div>` : ""}
      <div class="between"><div class="cc-sess-h"><small class="muted">${TPL[s.tk].n}</small><h3>${a ? `${esc(a.d)} ${esc(a.n)}` : "Revisão do dia"}</h3>${a ? `<p class="muted cc-sub">${esc(a.t)}</p>` : ""}</div><button class="icon-btn" data-sx><i data-lucide="x"></i></button></div>
      ${a ? `<div class="cc-tpl">${["A", "B"].map(k => `<button class="cc-tg${k === s.tk ? " on" : ""}" data-tpl="${k}">${TPL[k].n.split("·")[0].trim()} · ${k === "A" ? "teoria nova" : "questões"}</button>`).join("")}</div>` : ""}
      <ol class="cc-fases">${s.fases.map((f, i) => `<li class="${i < s.i ? "ok" : i === s.i ? "on" : ""}" data-fi="${i}"><span>${Math.round(f.s / 60)}′</span>${esc(f.t)}</li>`).join("")}</ol>
      <div class="cc-fase"><small>Fase ${s.i + 1} de ${s.fases.length}</small><h2>${esc(F.t)}</h2><div class="cc-clock" data-clock>${fmtT(s.left)}</div><div class="cc-pbar"><i data-pf style="width:${100 - s.left / F.s * 100}%"></i></div><p>${esc(F.d)}</p>
        <div class="cc-fase-btns">${pr ? `<button class="g-btn g-btn-soft g-btn-sm" data-cpp><i data-lucide="copy"></i> Copiar prompt ${esc(pr[0].split(" ")[0])}</button>` : ""}
        ${/P4/.test(F.t) ? `<button class="g-btn g-btn-soft g-btn-sm" data-pal><i data-lucide="compass"></i> Palácios</button>` : ""}
        ${a && cadUrl(a) && /P3|P2/.test(F.t) ? `<a class="g-btn g-btn-soft g-btn-sm" href="${esc(cadUrl(a))}" target="_blank" rel="noopener"><i data-lucide="external-link"></i> Caderno</a>` : ""}
        ${a && /P8/.test(F.t) ? `<button class="g-btn g-btn-go g-btn-sm cc-recbtn" data-grav>🎙️ Gravar explicação (até 3 min)</button>` : ""}
        ${a && /P7/.test(F.t) ? `<button class="g-btn g-btn-soft g-btn-sm" data-errn><i data-lucide="notebook-pen"></i> Anotar erro</button>` : ""}</div></div>
      <div class="cc-sess-ctl">${fim ? `<button class="g-btn g-btn-go" data-fim><i data-lucide="swords"></i> ${a ? "Golpe final: registrar acertos" : "Concluir"}</button>` : `<button class="btn" data-prev ${s.i ? "" : "disabled"} aria-label="Fase anterior"><i data-lucide="skip-back"></i></button><button class="g-btn g-btn-go" data-pp><i data-lucide="${s.run ? "pause" : "play"}"></i> ${s.run ? "Pausar" : "Continuar"}</button><button class="btn" data-next aria-label="Próxima fase"><i data-lucide="skip-forward"></i></button>`}</div>
      ${!fim ? `<button class="v-link cc-sess-end" data-fim>Terminei antes: ${a ? "registrar agora" : "concluir"}</button>` : ""}`;
    U.icons(s.m);
    const q = sel => s.m.querySelector(sel);
    q("[data-sx]").onclick = () => s.close();
    s.m.querySelectorAll("[data-tpl]").forEach(b => b.onclick = () => { if (b.dataset.tpl === s.tk) return; const aa = s.a, bk = s.blk; s.close(); setTimeout(() => sessao(aa, bk, b.dataset.tpl), 50); });
    s.m.querySelectorAll("[data-fi]").forEach(b => b.onclick = () => { s.i = +b.dataset.fi; s.left = s.fases[s.i].s; s.run = true; s.last = Date.now(); drawSess(); });
    const pp = q("[data-pp]"); if (pp) pp.onclick = () => { s.run = !s.run; s.last = Date.now(); drawSess(); };
    const pv = q("[data-prev]"); if (pv) pv.onclick = () => { s.i = Math.max(0, s.i - 1); s.left = s.fases[s.i].s; drawSess(); };
    const nx = q("[data-next]"); if (nx) nx.onclick = () => { golpeFase(); if (s.i < s.fases.length - 1) { s.i++; s.left = s.fases[s.i].s; } else { s.left = 0; s.run = false; } drawSess(); };
    const cp = q("[data-cpp]"); if (cp) cp.onclick = () => copiar(pr[1]);
    const gr = q("[data-grav]"); if (gr) gr.onclick = () => { s.run = false; gravar(a, gr); };
    const pl = q("[data-pal]"); if (pl) pl.onclick = () => { s.close(); App.go("palaces", { tab: "flash" }); };
    const en = q("[data-errn]"); if (en) en.onclick = () => { s.run = false; drawSess(); try { novoErro({ d: a.d, t: a.t }); } catch (e) { U.toast("Use a aba Erros para anotar."); } };
    s.m.querySelectorAll("[data-fim]").forEach(b => b.onclick = () => {
      const aa = s.a; s.close();
      if (!aa) { xp("Revisão noturna (Template C)", 15, 2); return; }
      const st = status(aa);
      pedirAcertos(`${aa.d} ${aa.n}`, (ac, tot) => { st === "pendente" ? marcarEstudo(aa, ac, tot) : marcarRevisao(aa, ac, tot); rerender(); });
    });
  }

  /* ---------- v11 · desempenho por disciplina × meta (PAINEL PMAL: 85%) ---------- */
  function desempenhoHtml() {
    const META = 0.85, rows = DISC.map(d => { let ac = 0, er = 0; E.assuntos.filter(a => a.d === d).forEach(a => { const s = S().st[a.id]; ac += s.ac || 0; er += s.er || 0; }); return { d, ac, er, t: ac + er }; }).filter(r => r.t);
    if (!rows.length) return `<section class="cc-card"><h3>📊 Desempenho × meta 85%</h3><p class="muted">Registre os acertos de cada bloco ("Feito" → acertos de total) e o gráfico aparece aqui.</p></section>`;
    rows.sort((x, y) => x.ac / x.t - y.ac / y.t);
    return `<section class="cc-card"><h3>📊 Força de ataque × meta 85%</h3><p class="muted cc-sub">Das questões registradas nos blocos e revisões. Abaixo da meta: mais blocos para essa matéria.</p>
      <div class="cc-perf">${rows.map(r => { const p = r.ac / r.t; return `<div class="cc-pf-r"><span class="cc-pf-n">${esc(r.d)}</span><div class="cc-pf-b"><i class="${p >= META ? "ok" : p >= 0.7 ? "mid" : "bad"}" style="width:${p * 100}%"></i><em style="left:${META * 100}%"></em></div><b>${Math.round(p * 100)}%</b></div>`; }).join("")}</div></section>`;
  }

  /* ======================================================================
     v11.2 · (1) cicatrizes do cofre · (2) elites e chefões finais ·
     (4) conselho de guerra · (6) desafio de números · (7) protégé gravado
     ====================================================================== */

  /* ---------- (1) Diário de erros do Obsidian → cicatrizes ---------- */
  const cofPendentes = () => { const c = S(), have = new Set(c.erros.map(e => e.id)), ign = new Set(c.cofIgn || []); return (E.erros_cofre || []).filter(x => !have.has(x.id) && !ign.has(x.id)); };
  function importarCofre() {
    const c = S(), novos = cofPendentes();
    novos.forEach((x, i) => c.erros.push({ id: x.id, d: x.d, a: null, t: x.t, l: "?", c: x.ok ? `Gabarito: ${x.ok}` : "", q: x.q, ok: x.ok, mine: x.mine, dia: x.dia || key(today()), rev: 0, ult: key(addDays(today(), Math.floor(i / 6) - 1)), cof: x.fonte }));
    save(); if (novos.length) xp(`Importou ${novos.length} cicatrizes do Obsidian`, 20, 5);
    return novos.length;
  }
  // duelo de cicatriz: refaz a questão; acertou = cicatriz fecha um pouco, errou = o vilão da disciplina revida
  function curar(e, after) {
    const v = vilao(e.d), meu = v && v.disc === e.d;
    App.modal(`<div class="cc-ask cc-cic"><div class="between"><h3>🩸 Curar cicatriz</h3><button class="icon-btn" data-x><i data-lucide="x"></i></button></div>
      ${meu ? `<div class="cc-arena sm"><div class="cc-arena-mon">${Avatar.boss(v)}</div><div class="cc-arena-tx"><b>${esc(v.name)}</b><small>${esc(e.d)} · a cicatriz é dele</small></div></div>` : ""}
      <p class="cc-cic-q">${esc(e.q || e.t)}</p>
      <div class="cc-cic-ans" hidden>${e.ok ? `<p class="cc-cic-ok"><b>Gabarito:</b> ${esc(e.ok)}</p>` : ""}${e.mine ? `<p class="cc-cic-mine"><b>Você marcou:</b> ${esc(e.mine)}</p>` : ""}${e.c && !e.ok ? `<p><b>Regra:</b> ${esc(e.c)}</p>` : ""}
        ${e.l === "?" ? `<div class="cc-f">Por que errou? <div class="cc-letras">${Object.entries(LETRAS).map(([k, [n]]) => `<button type="button" data-l="${k}" title="${esc(LETRAS[k][1])}"><b>${k}</b><small>${n}</small></button>`).join("")}</div></div>` : ""}</div>
      <div class="row cc-ask-foot"><button class="g-btn g-btn-go" data-rv>Revelar o gabarito</button></div></div>`, (m, close) => {
      m.classList.add("is-sheet");
      const fim = () => { close(); after && after(); };
      m.querySelector("[data-x]").onclick = close;
      m.querySelectorAll("[data-l]").forEach(b => b.onclick = () => { e.l = b.dataset.l; m.querySelectorAll("[data-l]").forEach(x => x.classList.toggle("on", x === b)); save(); });
      m.querySelector("[data-rv]").onclick = () => {
        m.querySelector(".cc-cic-ans").hidden = false;
        m.querySelector(".cc-ask-foot").innerHTML = `<button class="btn" data-no><i data-lucide="x"></i> Errei de novo</button><button class="g-btn g-btn-go" data-yes><i data-lucide="check"></i> Acertei</button>`;
        U.icons(m);
        m.querySelector("[data-yes]").onclick = () => { e.rev++; e.ult = key(today()); save(); xp(`Curou uma cicatriz de ${e.d}`, 6, 1); U.toast(e.rev >= cfg().revisoes_dias.length ? "Cicatriz fechada de vez! ✨" : `Cicatriz curando: volta em ${cfg().revisoes_dias[e.rev]} dia(s).`); fim(); };
        m.querySelector("[data-no]").onclick = () => { e.rev = 0; e.ult = key(today()); e.reab = key(today()); save(); fim(); setTimeout(() => golpe(`cicatriz reaberta: ${e.t.slice(0, 40)}`, 2, e.d), 300); };
      };
    });
  }

  /* ---------- (2) elites do núcleo duro + chefões finais ---------- */
  const ELITES = () => [...TOP_PMAL.map((x, i) => ({ id: "tp" + i, p: "PMAL", d: x[0], t: x[1], n: x[2] })), ...TOP_CBMAL.map((x, i) => ({ id: "tc" + i, p: "CBMAL", d: x[0], t: x[1], n: x[2] }))];
  const eliteSt = id => (S().elite = S().elite || {})[id] || null;
  const escudo = p => { const es = ELITES().filter(x => x.p === p), w = es.filter(x => (eliteSt(x.id) || {}).won).length; return { w, n: es.length, mult: 0.25 + 0.75 * (es.length ? w / es.length : 1) }; };
  const chefao = p => { try { return Quest.Q().bosses.find(b => b.id === (p === "PMAL" ? "pmal" : "cbmal")) || null; } catch (e) { return null; } };
  function duelarElite(x, after) {
    pedirAcertos(`⭐ Elite: ${x.t}`, (ac, tot) => {
      if (!tot) { U.toast("Para vencer a elite: pelo menos 10 questões desse tópico."); return; }
      const st = S().elite[x.id] = Object.assign({ ac: 0, tot: 0, won: 0, n: 0 }, eliteSt(x.id) || {});
      st.ac += ac; st.tot += tot; st.n++; st.ts = Date.now();
      const venceu = tot >= 10 && ac / tot >= 0.85;
      if (venceu && !st.won) { st.won = Date.now(); xp(`Elite derrotada: ${x.t.slice(0, 40)}`, 50, 12); const e = escudo(x.p); U.toast(`⭐ Elite derrotada! Escudo do chefão ${x.p}: ${e.w}/${e.n} quebrados.`); }
      else if (!venceu) { U.toast(`A elite resistiu: precisa de 85% em 10+ questões (${ac}/${tot}).`); setTimeout(() => golpe(`elite ${x.t.slice(0, 30)} resistiu`, 3), 600); }
      save(); after && after();
    });
  }
  function elitesHtml() {
    const es = ELITES(), won = es.filter(x => (eliteSt(x.id) || {}).won).length;
    const fin = ["PMAL", "CBMAL"].map(p => { const b = chefao(p), e = escudo(p); return b ? `<div class="cc-final"><div class="cc-final-mon">${Avatar.boss(b)}</div><div class="cc-arena-tx"><b>👑 ${esc(b.name)}</b><small>Chefão final · cai com simulados ${p}</small><span class="cc-vil-hp big"><i style="width:${b.hp / b.maxHp * 100}%"></i></span><small>${b.hp}/${b.maxHp} · escudo ${e.n - e.w}/${e.n} · seu dano ${Math.round(e.mult * 100)}%</small></div></div>` : ""; }).join("");
    return `<section class="cc-card"><h3>👑 Chefões finais</h3><p class="muted cc-sub">Cada simulado registrado bate no chefão da prova (nota × 8). O escudo dele são as elites do núcleo duro: cada elite derrotada aumenta o seu dano.</p>${fin}</section>
      <section class="cc-card"><div class="between"><h3>⭐ Elites do núcleo duro</h3><span class="cc-pill">${won}/${es.length}</span></div><p class="muted cc-sub">Os tópicos que mais caem (provas de 2006–2021). Vença com 85% em 10+ questões do tópico.</p>
        <div class="cc-elites">${es.map(x => { const st = eliteSt(x.id) || {}; return `<div class="cc-elite${st.won ? " won" : ""}"><span class="cc-el-ic">${st.won ? "☠️" : x.p === "PMAL" ? "🔵" : "🔴"}</span><div class="cc-li-main"><b>${esc(x.t)}</b><small>${esc(x.d)} · ${star(x.n)}${st.tot ? ` · ${st.ac}/${st.tot}` : ""}</small></div>${st.won ? `<span class="cc-ok">derrotada</span>` : `<button class="g-btn g-btn-go g-btn-sm" data-elite="${x.id}"><i data-lucide="swords"></i> Duelar</button>`}</div>`; }).join("")}</div></section>`;
  }
  function baterChefao(p, nota) {
    const b = chefao(p); if (!b || b.defeated || nota <= 0) return;
    const e = escudo(p), dmg = Math.round(nota * 8 * e.mult);
    try { Quest.hitBoss(b, dmg, true); Store.save(); U.toast(`👑 ${b.name} −${dmg} (escudo ${e.n - e.w}/${e.n})`); } catch (x) {}
  }

  /* ---------- (4) conselho de guerra (reavaliação de segunda, 15 min) ---------- */
  const semanaKey = d => key(addDays(d, -dow(d)));
  function semanaDados() {
    const c = S(), ini = addDays(today(), -7), dados = {};
    const add = d => dados[d] || (dados[d] = { ac: 0, tot: 0, err: 0, letras: {} });
    Object.entries(c.feitos).forEach(([k, f]) => { const [dia, , id] = k.split("|"); const a = byId[id]; if (!a || parse(dia) < ini || !f.tot) return; const x = add(a.d); x.ac += f.ac; x.tot += f.tot; });
    c.erros.forEach(e => { if (parse(e.dia) >= ini || (e.reab && parse(e.reab) >= ini)) { const x = add(e.d); x.err++; if (e.l && e.l !== "?") x.letras[e.l] = (x.letras[e.l] || 0) + 1; } });
    return dados;
  }
  function sugereFraqueza(x, atual) {
    let f = atual;
    if (x.tot >= 5) f = x.ac / x.tot < 0.6 ? 3 : x.ac / x.tot < 0.8 ? 2 : 1;
    if (x.err >= 3) f = Math.min(3, f + 1);
    return f;
  }
  function conselho() {
    const c = S(), dados = semanaDados(), ds = Object.keys(dados).filter(d => c.cfg.materias[d]);
    App.modal(`<div class="cc-ask"><div class="between"><h3>🧭 Conselho de guerra</h3><button class="icon-btn" data-x><i data-lucide="x"></i></button></div>
      <p class="muted">Reavaliação de segunda (15 min): os vilões que mais te feriram na semana ganham mais batalhas. Fraqueza 3 = aparece mais no plano.</p>
      ${ds.length ? `<div class="cc-cons">${ds.map(d => { const x = dados[d], m = c.cfg.materias[d], s = sugereFraqueza(x, m.fraqueza), top = Object.entries(x.letras).sort((a, b) => b[1] - a[1])[0];
        return `<label class="cc-cons-r"><input type="checkbox" data-d="${esc(d)}" data-f="${s}" ${s !== m.fraqueza ? "checked" : ""}><div class="cc-li-main"><b>${esc(d)}</b><small>${x.tot ? `${x.ac}/${x.tot} (${Math.round(x.ac / x.tot * 100)}%)` : "sem questões registradas"} · ${x.err} cicatriz(es)${top ? ` · mais ${top[0]} (${LETRAS[top[0]][0]})` : ""}</small></div><span class="cc-cons-f">${m.fraqueza} → <b>${s}</b></span></label>`; }).join("")}</div>`
        : `<p class="cc-empty">Sem dados desta semana. Registre acertos nos blocos e anote erros: o conselho fica mais esperto.</p>`}
      <div class="row cc-ask-foot"><button class="btn" data-x2>Depois</button><button class="g-btn g-btn-go" data-ok><i data-lucide="check"></i> Aplicar e encerrar o conselho</button></div></div>`, (m, close) => {
      m.classList.add("is-sheet");
      m.querySelector("[data-x]").onclick = close; m.querySelector("[data-x2]").onclick = close;
      m.querySelector("[data-ok]").onclick = () => {
        const mud = [];
        m.querySelectorAll("[data-d]:checked").forEach(i => { const d = i.dataset.d, f = +i.dataset.f; if (c.cfg.materias[d].fraqueza !== f) { mud.push(`${d} ${c.cfg.materias[d].fraqueza}→${f}`); c.cfg.materias[d].fraqueza = f; } });
        (c.reaval = c.reaval || {})[semanaKey(today())] = { ts: Date.now(), mud };
        save(); close(); xp("Conselho de guerra da semana", 30, 6);
        U.toast(mud.length ? `Plano ajustado: ${mud.join(", ")}.` : "Conselho encerrado: nada a mudar."); rerender();
      };
    });
  }
  const conselhoPendente = () => !((S().reaval || {})[semanaKey(today())]);

  /* ---------- (6) desafio semanal de números (Guardião do Esquecimento) ---------- */
  function desafio() {
    const s = Store.s, wk = semanaKey(today());
    const d = s.desafioNum = s.desafioNum || { wk: "", alvo: 20, feito: 0, melhor: 0, hist: [] };
    if (d.wk !== wk) {
      if (d.wk) { d.hist.unshift({ wk: d.wk, alvo: d.alvo, feito: d.feito, melhor: d.melhor }); d.hist.length = Math.min(d.hist.length, 12); if (d.feito) d.alvo = Math.min(80, d.alvo + 10); else if (d.wk) setTimeout(() => { try { const g = Quest.Q().bosses.find(b => b.id === "memoria" && !b.defeated); g && Quest.counter(g, "desafio de números da semana passada não cumprido", 4); } catch (e) {} }, 1500); }
      d.wk = wk; d.feito = 0; d.melhor = 0; Store.save();
    }
    return d;
  }
  function desafioHtml() {
    const d = desafio(), dias = 7 - dow(today());
    return `<section class="cc-card cc-desafio${d.feito ? " done" : ""}"><div class="between"><h3>🧠 Desafio dos números</h3><span class="cc-pill">semana · ${d.feito ? "✓ vencido" : `${dias} dia(s)`}</span></div>
      <p>Prova ML (60 s): acerte <b>${d.alvo} dígitos</b>. Vencer machuca o Guardião do Esquecimento e sobe a meta (+10 por semana, até 80). Seu recorde no caderno: 120 números em 22 min.</p>
      <div class="z-xp cc-xp"><i style="width:${Math.min(100, d.melhor / d.alvo * 100)}%"></i><span>melhor da semana: ${d.melhor}/${d.alvo}</span></div>
      ${d.feito ? "" : `<div class="cc-row-btns"><button class="g-btn g-btn-go" data-desafio><i data-lucide="timer"></i> Encarar o desafio</button></div>`}</section>`;
  }
  function irDesafio() { const d = desafio(); Store.s.settings.mlDigits = d.alvo > 40 ? 80 : 40; Store.save(); App.go("numbers", { tab: "ml" }); }
  const prevLog = Store.logSession;
  Store.logSession = function (type, data = {}) {
    const r = prevLog.apply(this, arguments);
    try {
      if (type === "ml80") {
        const d = desafio(), sc = +data.score || 0; d.melhor = Math.max(d.melhor, sc);
        if (!d.feito && sc >= d.alvo) {
          d.feito = Date.now(); xp(`Desafio dos números: ${sc} dígitos`, 80, 15);
          const g = Quest.Q().bosses.find(b => b.id === "memoria" && !b.defeated); if (g) Quest.hitBoss(g, 150, true);
          setTimeout(() => U.toast(`🧠 Desafio vencido! ${sc}/${d.alvo}. Guardião do Esquecimento −150. Próxima semana: ${Math.min(80, d.alvo + 10)}.`), 1500);
        }
        Store.save();
      }
    } catch (e) { console.warn("desafio", e); }
    return r;
  };

  /* ---------- (7) protégé gravado (P8): áudio guardado no aparelho ---------- */
  const AUD = (() => {
    let dbp = null;
    const db = () => dbp || (dbp = new Promise((ok, no) => { const r = indexedDB.open("dojo-audio", 1); r.onupgradeneeded = () => r.result.createObjectStore("clips", { keyPath: "id" }).createIndex("aid", "aid"); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }));
    const tx = (m, f) => db().then(d => new Promise((ok, no) => { const t = d.transaction("clips", m), st = t.objectStore("clips"), r = f(st); t.oncomplete = () => ok(r && r.result); t.onerror = () => no(t.error); }));
    return { put: c => tx("readwrite", s => s.put(c)), del: id => tx("readwrite", s => s.delete(id)), list: aid => tx("readonly", s => s.index("aid").getAll(aid)) };
  })();
  let rec = null;
  async function gravar(a, btn) {
    if (rec) { rec.stop(); return; }
    if (!navigator.mediaDevices || !window.MediaRecorder) { U.toast("Este aparelho não grava áudio aqui."); return; }
    let stream; try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch (e) { U.toast("Sem acesso ao microfone."); return; }
    const mr = new MediaRecorder(stream), parts = [], t0 = Date.now();
    rec = mr; btn.classList.add("rec"); const tick = setInterval(() => { const s = Math.round((Date.now() - t0) / 1000); btn.innerHTML = `⏹️ Parar · ${Math.floor(s / 60)}:${pad(s % 60)}`; if (s >= 180) mr.stop(); }, 500);
    mr.ondataavailable = ev => ev.data.size && parts.push(ev.data);
    mr.onstop = async () => {
      clearInterval(tick); stream.getTracks().forEach(t => t.stop()); rec = null; btn.classList.remove("rec"); btn.innerHTML = "🎙️ Gravar de novo";
      const dur = Math.round((Date.now() - t0) / 1000); if (dur < 5) { U.toast("Gravação curta demais."); return; }
      const blob = new Blob(parts, { type: mr.mimeType || "audio/webm" });
      try { await AUD.put({ id: "au" + Date.now().toString(36), aid: a.id, d: a.d, dia: key(today()), dur, blob }); xp(`Protégé gravado: ${a.d} ${a.n}`, 12, 2); U.toast(`Explicação salva (${dur}s). Ela fica na folha do assunto.`); }
      catch (e) { U.toast("Não consegui salvar o áudio."); }
    };
    mr.start();
  }
  async function audiosHtml(a, box) {
    try {
      const cs = (await AUD.list(a.id)).sort((x, y) => y.dia.localeCompare(x.dia));
      box.innerHTML = cs.length ? cs.map(c => `<div class="cc-aud"><small>${br(parse(c.dia))} · ${Math.floor(c.dur / 60)}:${pad(c.dur % 60)}</small><audio controls preload="none" src="${URL.createObjectURL(c.blob)}"></audio><button class="icon-btn" data-adel="${c.id}" aria-label="Apagar"><i data-lucide="trash-2"></i></button></div>`).join("") : `<p class="muted">Nenhuma ainda. Na batalha, a fase P8 tem o botão 🎙️ para gravar 3 min explicando o assunto.</p>`;
      U.icons(box);
      box.querySelectorAll("[data-adel]").forEach(b => b.onclick = async () => { await AUD.del(b.dataset.adel); audiosHtml(a, box); });
    } catch (e) { box.innerHTML = `<p class="muted">Áudios indisponíveis neste navegador.</p>`; }
  }

  /* ---------- telas ---------- */
  const TABS = [["hoje", "⚔️ Missão"], ["edital", "🐉 Bestiário"], ["crono", "🗺️ Campanha"], ["semana", "🗓️ Semana"], ["metodos", "📜 Técnicas"], ["erros", "🩸 Cicatrizes"], ["ajustes", "⚙️ Ajustes"]];
  let discAberta = "", busca = "";

  function countdown() {
    const c = cfg();
    return `<div class="cc-count">${Object.entries(c.provas).map(([p, d]) => {
      const n = diffDays(parse(d), today());
      return `<div class="cc-cd ${p === "PMAL" ? "pm" : "bm"}${c.estudar.includes(p) ? "" : " off"}"><b>${n > 0 ? n : n === 0 ? "HOJE" : "✓"}</b><span>${n > 0 ? "dias para a " : ""}${p}</span><small>${br(parse(d))}/${parse(d).getFullYear()}</small></div>`;
    }).join("")}</div>`;
  }
  function bloco(a, i, hora, feito) {
    const v = vilao(a.d), meu = v && v.disc === a.d, pct = meu && v.maxHp ? v.hp / v.maxHp * 100 : 0;
    return `<div class="cc-blk cc-bat${feito ? " done" : ""}">
      ${meu ? `<div class="cc-bat-mon">${Avatar.boss(v, { state: feito ? "dead" : undefined })}</div>` : ""}
      <button class="cc-blk-main" data-open="${a.id}"><span class="cc-blk-h">${esc(hora || `Batalha ${i + 1}`)}</span>
        ${meu ? `<span class="cc-bat-vn">${esc(v.name)} <em>Nv ${v.lvl || 1}</em></span><span class="cc-vil-hp"><i style="width:${pct}%"></i></span>` : ""}
        <b>${esc(a.d)} ${esc(a.n)}</b><small>${esc(a.t)}</small>${provaTag(a.p)}</button>
      ${feito ? `<span class="cc-ok cc-win"><i data-lucide="check"></i>${feito.tot ? `${feito.ac}/${feito.tot}` : "vitória"}</span>` : `<div class="cc-blk-act"><button class="g-btn g-btn-go g-btn-sm" data-sess="${a.id}" data-blk="${i}" title="Batalha guiada: os 8 passos com cronômetro"><i data-lucide="swords"></i> Batalhar</button><button class="g-btn g-btn-soft g-btn-sm" data-done="${a.id}" title="Já estudei: registrar acertos">Venci</button></div>`}</div>`;
  }
  function viewHoje(el) {
    const c = S(), d = today(), k = key(d), t = tipoDia(d), plano = planoDe(d), hor = c.cfg.horarios;
    const revs = revisoesVencidas(d), mostra = revs.slice(0, c.cfg.max_revisoes_dia), errs = errosVencidos();
    const feitos = plano.filter(a => c.feitos[`${k}|estudo|${a.id}`]).length;
    const minimo = c.minimos.includes(k);
    const tipoTxt = { simulado: "📝 Dia de simulado", revisao: "🔁 Dia de revisão", folga: "🌴 Folga", reta: "🏁 Reta final: só revisão e simulado", leve: "🪫 Dia leve: 1 bloco" }[t] || `⚔️ ${t} batalha(s)`;
    const primeiro = plano.find(a => !c.feitos[`${k}|estudo|${a.id}`]);
    el.innerHTML = `${countdown()}
      ${rotinaHtml(d, plano, k)}
      <section class="cc-card"><div class="between"><h3>⚔️ Missão de ${NOME_DIA[dow(d)]}, ${br(d)}</h3><span class="cc-pill">${tipoTxt}</span></div>
        ${primeiro ? `<p class="cc-first"><b>Primeiro golpe (5 min):</b> abra <button class="v-link" data-open="${primeiro.id}">${esc(primeiro.d)} ${esc(primeiro.n)}</button> e copie o prompt A. Só isso já conta.</p>` : ""}
        ${plano.length ? `<div class="cc-blks">${plano.map((a, i) => bloco(a, i, hor[i], c.feitos[`${k}|estudo|${a.id}`])).join("")}</div>
          <div class="z-xp cc-xp"><i style="width:${feitos / plano.length * 100}%"></i><span>${feitos}/${plano.length} vilões abatidos hoje</span></div>`
        : t === "simulado" ? `<p>Simulado Cebraspe de 120 itens (PMAL ou CBMAL, alternando). Depois, cada erro vai para o diário.</p><button class="g-btn g-btn-go" data-sim><i data-lucide="flag"></i> Registrar simulado</button>`
        : t === "revisao" || t === "reta" ? `<p>Revise os diários de erros e zere a fila de revisões abaixo.${t === "reta" ? " Na reta final, simulados curtos e lei seca no palácio." : ""}</p>${t === "reta" ? `<button class="g-btn g-btn-go" data-sim><i data-lucide="flag"></i> Registrar simulado</button>` : ""}`
        : `<p>Dia de descanso. Recuperar também é treino.</p>`}
        ${plano.length ? `<div class="cc-row-btns"><button class="btn btn-sm" data-refazer><i data-lucide="rotate-ccw"></i> Sortear outros inimigos</button></div>` : ""}
      </section>
      <section class="cc-card"><div class="between"><h3>🔁 Revanches de hoje <small class="muted">(revisões)</small></h3><span class="muted">${revs.length ? `${revs.length} vencida(s)` : ""}</span></div>
        <p class="muted cc-sub">No horário do Anki, 10 min cada: 10 itens do assunto. Abaixo de ${Math.round(c.cfg.taxa_minima * 100)}% a revisão repete.</p>
        ${mostra.length ? `<div class="cc-list">${mostra.map(a => { const atras = diffDays(d, proxRev(a)); return `<div class="cc-li"><button class="cc-li-main" data-open="${a.id}"><b>${esc(a.d)} ${esc(a.n)}</b><small>${esc(a.t)}</small></button><span class="cc-due${atras > 0 ? " late" : ""}">${atras > 0 ? `${atras}d atrasada` : "hoje"} · ${c.cfg.revisoes_dias[stOf(a).rev || 0]}d</span><button class="g-btn g-btn-go g-btn-sm" data-rev="${a.id}">Revisei</button></div>`; }).join("")}</div>${revs.length > mostra.length ? `<p class="muted">+${revs.length - mostra.length} ficam para amanhã (limite de ${c.cfg.max_revisoes_dia} por dia).</p>` : ""}` : `<p class="cc-empty">Nenhuma revisão vencida. 👏</p>`}
      </section>
      ${errs.length ? `<section class="cc-card"><div class="between"><h3>🩸 Cicatrizes para curar <small class="muted">(erros)</small></h3><span class="muted">${errs.length}</span></div><div class="cc-list">${errs.slice(0, 8).map(e => `<div class="cc-li"><div class="cc-li-main"><b><span class="cc-letra">${e.l}</span> ${esc(e.t)}</b><small>${esc(e.d)}${e.ok ? " · questão do seu diário" : e.c ? " · " + esc(e.c) : ""}</small></div><button class="g-btn g-btn-go g-btn-sm" data-erev="${e.id}"><i data-lucide="swords"></i> Curar</button></div>`).join("")}</div></section>` : ""}
      ${conselhoPendente() ? `<section class="cc-card cc-cons-card"><div class="between"><h3>🧭 Conselho de guerra</h3><span class="cc-pill">${dow(d) === 0 ? "hoje é segunda!" : "pendente nesta semana"}</span></div><p class="muted">15 min: veja quem mais te feriu na semana e ajuste as fraquezas. Os vilões mais perigosos ganham mais batalhas.</p><div class="cc-row-btns"><button class="g-btn g-btn-go" data-cons><i data-lucide="compass"></i> Reunir o conselho</button></div></section>` : ""}
      ${desafioHtml()}
      <section class="cc-card cc-min${minimo ? " done" : ""}"><div><h3>🛡️ Modo sobrevivência <small class="muted">(dia mínimo)</small></h3><p class="muted">Se o dia apertar: 10 questões do primeiro bloco + 10 flashcards. Conta como dia feito.</p></div>
        ${minimo ? `<span class="cc-ok"><i data-lucide="check"></i>feito</span>` : `<button class="g-btn g-btn-soft" data-min>Fiz o mínimo</button>`}</section>
      <section class="cc-card"><h3>⚠️ Armadilhas do dia</h3><div class="cc-protos">${PROTOS.map((p, i) => `<button class="cc-proto" data-proto="${i}">${p[0]}</button>`).join("")}</div><div class="cc-proto-txt" data-ptxt></div></section>`;
    el.querySelectorAll("[data-open]").forEach(b => b.onclick = () => abrir(b.dataset.open, rerender));
    el.querySelectorAll("[data-sess]").forEach(b => b.onclick = () => sessao(byId[b.dataset.sess], +b.dataset.blk || 0));
    el.querySelectorAll("[data-sessc]").forEach(b => b.onclick = () => sessao(null, 0, "C"));
    el.querySelectorAll("[data-rotopt]").forEach(b => b.onclick = () => { const o = rotOpts(); o[b.dataset.rotopt] = !o[b.dataset.rotopt]; save(); rerender(); });
    el.querySelectorAll("[data-done]").forEach(b => b.onclick = () => { const a = byId[b.dataset.done]; pedirAcertos(`${a.d} ${a.n}`, (ac, tot) => { marcarEstudo(a, ac, tot); rerender(); }); });
    el.querySelectorAll("[data-rev]").forEach(b => b.onclick = () => { const a = byId[b.dataset.rev]; pedirAcertos(`Revisão · ${a.d} ${a.n}`, (ac, tot) => { marcarRevisao(a, ac, tot); rerender(); }); });
    el.querySelectorAll("[data-erev]").forEach(b => b.onclick = () => { const e = c.erros.find(x => x.id === b.dataset.erev); curar(e, rerender); });
    const cs = el.querySelector("[data-cons]"); if (cs) cs.onclick = conselho;
    el.querySelectorAll("[data-desafio]").forEach(b => b.onclick = irDesafio);
    const mn = el.querySelector("[data-min]"); if (mn) mn.onclick = () => { c.minimos.push(k); save(); xp("Dia mínimo do concurso", 15, 2); rerender(); };
    const rf = el.querySelector("[data-refazer]"); if (rf) rf.onclick = () => {
      if (plano.some(a => c.feitos[`${k}|estudo|${a.id}`])) { U.toast("Você já marcou um bloco hoje: o plano fica."); return; }
      refazerHoje(); c.credito = {}; save(); rerender();
    };
    const sm = el.querySelector("[data-sim]"); if (sm) sm.onclick = () => simulado();
    el.querySelectorAll("[data-proto]").forEach(b => b.onclick = () => { el.querySelector("[data-ptxt]").innerHTML = `<b>${PROTOS[b.dataset.proto][0]}</b><ul>${PROTOS[b.dataset.proto][1].map(x => `<li>${esc(x)}</li>`).join("")}</ul>`; });
  }
  function simulado() {
    App.modal(`<div class="cc-ask"><div class="between"><h3>Registrar simulado</h3><button class="icon-btn" data-x><i data-lucide="x"></i></button></div>
      <label class="cc-f">Prova<select data-p><option>PMAL</option><option>CBMAL</option></select></label>
      <div class="cc-ask-row"><input type="number" data-c placeholder="certos"><input type="number" data-e placeholder="errados"><input type="number" data-b placeholder="brancos"></div>
      <p class="muted">Nota Cebraspe = certos − errados (120 itens). A nota × 8 vira dano no chefão final da prova (PMAL ${Math.round(escudo("PMAL").mult * 100)}% · CBMAL ${Math.round(escudo("CBMAL").mult * 100)}% de força, conforme as elites derrotadas).</p>
      <div class="row cc-ask-foot"><button class="btn" data-x2>Cancelar</button><button class="g-btn g-btn-go" data-ok>Salvar</button></div></div>`, (m, close) => {
      m.classList.add("is-sheet");
      m.querySelector("[data-x]").onclick = close; m.querySelector("[data-x2]").onclick = close;
      m.querySelector("[data-ok]").onclick = () => {
        const v = s => parseInt(m.querySelector(s).value, 10) || 0, c = v("[data-c]"), e = v("[data-e]"), b = v("[data-b]");
        if (!c && !e) { U.toast("Preencha certos e errados."); return; }
        const pv = m.querySelector("[data-p]").value;
        S().simulados.push({ dia: key(today()), p: pv, c, e, b, nota: c - e }); save();
        setTimeout(() => baterChefao(pv, c - e), 900);
        close(); xp("Simulado Cebraspe", 60, 10); U.toast(`Simulado salvo: nota ${c - e}.`); rerender();
      };
    });
  }

  function viewSemana(el) {
    const c = S().cfg, hor = c.horarios, hoje = today();
    const max = Math.max(3, ...DIAS.map(d => typeof c.semana[d] === "number" ? c.semana[d] : 0));
    const ini = addDays(hoje, -dow(hoje));
    const dias = DIAS.map((dd, i) => addDays(ini, i));
    const cr = cronograma(), mapa = Object.fromEntries(cr.dias.map(x => [key(x.d), x.blocos]));
    const cell = (d, i) => {
      const t = tipoDia(d), past = d < hoje;
      const bl = past ? (S().planos[key(d)] || []).map(id => byId[id]).filter(Boolean) : (mapa[key(d)] || []);
      if (!past && typeof t !== "number" && t !== "leve") return i === 0 ? `<td class="cc-special" rowspan="${max}">${{ simulado: "📝 Simulado", revisao: "🔁 Revisão", folga: "🌴 Folga", reta: "🏁 Reta final" }[t] || esc(t)}</td>` : "";
      const a = bl[i];
      return `<td class="${past ? "past" : ""}">${a ? `<button data-open="${a.id}" class="${status(a) !== "pendente" ? "ok" : ""}">${esc(a.d)} ${esc(a.n)}</button>` : ""}</td>`;
    };
    el.innerHTML = `<section class="cc-card"><h3>Grade da semana</h3>
      <p class="muted cc-sub">Linhas = blocos (com horário), colunas = dias. Toque num bloco para abrir o assunto. A matéria vem do rodízio por prioridade, ou da grade fixa se você definir uma em Ajustes.</p>
      <div class="cc-grid-wrap"><table class="cc-grid"><thead><tr><th></th>${dias.map(d => `<th class="${+d === +hoje ? "now" : ""}">${NOME_DIA[dow(d)].slice(0, 3)}<small>${br(d)}</small></th>`).join("")}</tr></thead>
      <tbody>${Array.from({ length: max }, (_, i) => `<tr><th>${esc(hor[i] || `Bloco ${i + 1}`)}</th>${dias.map(d => cell(d, i)).join("")}</tr>`).join("")}
      <tr class="cc-fixed"><th>17:30</th><td colspan="7">🃏 Flashcards / Anki + revisões do dia</td></tr></tbody></table></div></section>
      <section class="cc-card"><h3>Rotina fixa</h3><ul class="cc-ul">
        <li><b>08:20–12:00</b> e <b>18:20–22:00</b>: faculdade (indisponível)</li>
        <li><b>12:30–13:30</b>: TCC (slot protegido)</li>
        <li><b>${esc((hor[0] || "13:30").split("–")[0])}–${esc((hor[hor.length - 1] || "17:30").split("–").pop())}</b>: blocos do concurso</li>
        <li><b>17:30–18:20</b>: flashcards e revisões</li>
        <li><b>Sábado</b>: simulado PMAL e CBMAL · <b>Domingo</b>: revisão geral dos diários e zerar o Anki</li></ul></section>`;
    el.querySelectorAll("[data-open]").forEach(b => b.onclick = () => abrir(b.dataset.open, rerender));
  }

  function viewCrono(el) {
    const cr = cronograma(), c = S();
    const feitos = E.assuntos.filter(a => ativo(a) && !a.segue && status(a) !== "pendente").length;
    const alvo = E.assuntos.filter(a => ativo(a) && !a.segue).length;
    const por = {}; cr.sobra.forEach(a => { por[a.d] = (por[a.d] || 0) + 1; });
    let semana = -1;
    el.innerHTML = `${desempenhoHtml()}<section class="cc-card"><h3>🗺️ Campanha até a prova</h3>
      <p><b>${feitos}</b> já estudados · <b>${cr.total}</b> cabem até a prova · <b>${cr.sobra.length}</b> ficam de fora · total ${alvo} assuntos.</p>
      ${cr.sobra.length ? `<p class="cc-warn">⚠️ Não cabe tudo do edital no tempo que falta, e isso é normal: ficam de fora os de menor prioridade. ${Object.entries(por).sort((x, y) => y[1] - x[1]).map(([k, v]) => `${esc(k)} (${v})`).join(", ")}. Para cobrir mais, ponha 1 bloco no sábado ou estude 2 assuntos curtos por bloco.</p>` : ""}
      <p class="muted cc-sub">Ele se refaz sozinho quando você marca blocos, muda pesos ou dias em Ajustes.</p></section>
      <div class="cc-crono">${cr.dias.map(x => {
        const w = Math.floor((x.d - parse("2026-01-05")) / (7 * 864e5)); let h = "";
        if (w !== semana) { semana = w; h = `<h4 class="cc-wk">Semana de ${br(x.d)}</h4>`; }
        const txt = x.provas.length ? `<b class="cc-prova">🎖️ PROVA ${x.provas.join(" e ")}</b>`
          : x.blocos.length ? x.blocos.map(a => `<button class="cc-chip${status(a) !== "pendente" ? " ok" : ""}" data-open="${a.id}">${esc(a.d)} ${esc(a.n)}</button>`).join("") + (x.t === "leve" ? `<em>dia leve</em>` : "")
          : `<span class="muted">${{ simulado: "📝 simulado", revisao: "🔁 revisão", folga: "🌴 folga", reta: "🏁 revisão + simulado" }[x.t] || "—"}</span>`;
        return `${h}<div class="cc-day${+x.d === +today() ? " now" : ""}"><span class="cc-day-d">${NOME_DIA[dow(x.d)].slice(0, 3)} ${br(x.d)}</span><div class="cc-day-b">${txt}</div></div>`;
      }).join("")}</div>`;
    el.querySelectorAll("[data-open]").forEach(b => b.onclick = () => abrir(b.dataset.open, rerender));
  }

  function discStats(d) {
    const its = E.assuntos.filter(a => a.d === d);
    const est = its.filter(a => status(a) !== "pendente").length, dom = its.filter(a => status(a) === "dominado").length;
    let ac = 0, er = 0; its.forEach(a => { const s = S().st[a.id]; ac += s.ac || 0; er += s.er || 0; });
    const provas = [...new Set(its.map(a => a.p))];
    const p = provas.includes("ambas") || (provas.includes("PMAL") && provas.includes("CBMAL")) ? "ambas" : provas[0];
    return { its, est, dom, ac, er, p };
  }
  function fortalezaHtml() {
    const vs = viloes(); if (!vs.length) return "";
    const vivos = vs.filter(b => !b.defeated).sort((x, y) => (y.hp / y.maxHp) - (x.hp / x.maxHp));
    const mortos = vs.filter(b => b.defeated);
    const card = b => { const pct = b.maxHp ? b.hp / b.maxHp * 100 : 0, falt = Math.ceil(b.hp / 100);
      return `<button class="cc-vil${b.defeated ? " dead" : ""}" data-vil="${esc(b.disc)}"><div class="cc-vil-art">${Avatar.boss(b, { cls: "cc-vil-mon" })}</div><div class="cc-vil-tx"><b>${esc(b.name)}</b><small>${esc(b.disc)} · Nv ${b.lvl || 1}${b.rage >= 3 ? " · 😡" : ""}</small>
        <span class="cc-vil-hp"><i style="width:${pct}%"></i></span><small>${b.defeated ? "Derrotado: disciplina dominada" : `${b.hp}/${b.maxHp} · ~${falt} assunto(s) a vencer`}</small></div></button>`; };
    return `<section class="cc-card cc-fort"><h3>🐉 Bestiário: os vilões do edital</h3><p class="muted cc-sub">Cada disciplina é um vilão. Estudar um assunto tira 50 de vida e revisar até dominar tira mais 50. Bloco fraco, revisão abaixo de ${Math.round(cfg().taxa_minima * 100)}% ou bloco não feito: ele revida com uma pegadinha.</p>
      <div class="cc-vils">${vivos.map(card).join("")}</div>${mortos.length ? `<details class="cc-det"><summary>☠️ Derrotados (${mortos.length})</summary><div class="cc-vils">${mortos.map(card).join("")}</div></details>` : ""}</section>`;
  }
  function viewEdital(el) {
    const c = cfg();
    const grupos = [["ambas", "🟣 Comuns às duas provas"], ["PMAL", "🔵 Só PMAL"], ["CBMAL", "🔴 Só CBMAL"]];
    const q = busca.trim().toLowerCase();
    const achados = q ? E.assuntos.filter(a => (a.t + " " + a.c + " " + a.d).toLowerCase().includes(q)).slice(0, 40) : [];
    el.innerHTML = `${q ? "" : fortalezaHtml() + elitesHtml()}<section class="cc-card"><div class="cc-search"><i data-lucide="search"></i><input data-q placeholder="Buscar no edital (ex.: deserção, crase, termodinâmica)" value="${esc(busca)}"></div>
      ${q ? `<div class="cc-list">${achados.length ? achados.map(a => `<button class="cc-li cc-li-btn" data-open="${a.id}"><div class="cc-li-main"><b>${esc(a.d)} ${esc(a.n)} · ${esc(a.t)}</b><small>${provaTag(a.p)}</small></div></button>`).join("") : `<p class="cc-empty">Nada encontrado.</p>`}</div>` : ""}</section>
      ${grupos.map(([g, nome]) => {
        const ds = DISC.filter(d => discStats(d).p === g);
        return ds.length ? `<h3 class="ac-h">${nome}</h3><div class="cc-discs">${ds.map(d => {
          const s = discStats(d), m = c.materias[d] || { peso: 2, fraqueza: 2 }, tx = s.ac + s.er ? Math.round(s.ac / (s.ac + s.er) * 100) : null, open = discAberta === d;
          return `<div class="cc-disc${open ? " open" : ""}"><button class="cc-disc-h" data-disc="${esc(d)}"><b>${esc(d)}</b><small>${s.its.length} assuntos · peso ${m.peso} · fraqueza ${m.fraqueza}${tx != null ? ` · ${tx}% acertos` : ""}</small>
            <span class="cc-bar"><i class="e" style="width:${s.est / s.its.length * 100}%"></i><i class="d" style="width:${s.dom / s.its.length * 100}%"></i></span><em>${s.est}/${s.its.length}</em></button>
            ${open ? `<div class="cc-disc-b">${s.its.map(a => { const st = status(a); return `<button class="cc-item" data-open="${a.id}"><span class="cc-mob ${st}" title="${{ pendente: "lacaio vivo", estudado: "ferido (em revisão)", dominado: "derrotado" }[st]}">${{ pendente: "👹", estudado: "🩸", dominado: "☠️" }[st]}</span><b>${esc(a.n)}</b><span>${esc(a.t)}</span>${a.p !== g ? provaTag(a.p) : ""}${a.segue ? `<small>segue PMAL</small>` : ""}</button>`; }).join("")}
              ${E.parecidas[d] ? `<p class="muted cc-conf">Confunde com: ${E.parecidas[d].map(x => `<button class="v-link" data-disc="${esc(x)}">${esc(x)}</button>`).join(" · ")}</p>` : ""}</div>` : ""}</div>`;
        }).join("")}</div>` : "";
      }).join("")}
      <p class="muted cc-legend">Cada assunto é um lacaio do vilão: 👹 vivo (pendente) · 🩸 ferido (estudado, em revisão) · ☠️ derrotado (3 revanches vencidas)</p>`;
    const inp = el.querySelector("[data-q]");
    inp.oninput = () => { busca = inp.value; const pos = inp.selectionStart; rerender(); const n = document.querySelector("[data-q]"); if (n) { n.focus(); n.setSelectionRange(pos, pos); } };
    el.querySelectorAll("[data-disc]").forEach(b => b.onclick = () => { discAberta = discAberta === b.dataset.disc ? "" : b.dataset.disc; rerender(); });
    el.querySelectorAll("[data-elite]").forEach(b => b.onclick = () => duelarElite(ELITES().find(x => x.id === b.dataset.elite), rerender));
    el.querySelectorAll("[data-vil]").forEach(b => b.onclick = () => { discAberta = b.dataset.vil; rerender(); setTimeout(() => { const h = [...el.querySelectorAll(".cc-disc-h")].find(x => x.dataset.disc === b.dataset.vil); if (h) h.scrollIntoView({ block: "start", behavior: "smooth" }); }, 60); });
    el.querySelectorAll("[data-open]").forEach(b => b.onclick = () => abrir(b.dataset.open, rerender));
  }

  /* ---------- métodos (PAINEL PMAL/CBMAL, Métodos de estudo, Desempenho) ---------- */
  const PROTOS = [
    ["Acordei tarde", ["Não cancele o estudo: faça o bloco 1 antes do almoço (10h–11h30).", "Bloco 2 à tarde (13h–14h30).", "Flashcards à noite."]],
    ["Dia cheio", ["10 questões Cebraspe no celular (transporte, fila, intervalo).", "10 flashcards antes de dormir.", "Marque o dia mínimo: não deixe em branco."]],
    ["Tô inspirado", ["Não mude a ordem dos blocos: adicione questões ao final.", "Use a energia para criar mais flashcards.", "Anote o estado no diário (padrão futuro)."]],
    ["Dispersão", ["Organizando app, cofre ou pesquisando técnica no horário de estudo?", "Feche o organizador e abra as questões.", "Organizar é recompensa depois do bloco, não antes."]],
    ["Dois concursos", ["Português, Matemática, Informática, Direitos Humanos, Constitucional e Administrativo são um só estudo para as duas provas.", "Priorize os comuns (🟣); os exclusivos (🔵 🔴) completam."]]
  ];
  const TOP_PMAL = [["D. Administrativo", "Art. 37, caput CF: princípios LIMPE", 3], ["Leg. Militar/AL", "Deserção: prazo de 8 dias, consequências, apresentação voluntária", 3], ["D. Penal", "Art. 15 CP: desistência voluntária e arrependimento eficaz", 3], ["D. Constitucional", "Art. 144 CF: segurança pública e Polícia Militar", 3], ["D. Constitucional", "Art. 5º, LXI: prisão como medida excepcional", 3], ["D. Constitucional", "Art. 142 CF: sindicalização, greve e filiação partidária do militar", 3], ["Leg. Militar/AL", "Militar ativo: proibição de filiação partidária", 3], ["Direitos Humanos", "Historicidade e universalidade dos DH", 3], ["D. Penal", "Art. 26 CP: inimputabilidade por doença mental", 2], ["D. Penal", "Art. 4º CP: tempo do crime (teoria da atividade)", 2], ["D. Penal", "Art. 23, I CP: estado de necessidade", 2], ["D. Proc. Penal", "Art. 24 CPP: ação penal pública, tipo e titular", 2], ["D. Proc. Penal", "IP: instauração, sigilo e finalidade", 2], ["D. Administrativo", "Art. 37, §6º CF: responsabilidade objetiva do Estado", 2], ["D. Administrativo", "Dispensa e inexigibilidade de licitação", 2], ["D. Administrativo", "Anulação × revogação do ato administrativo", 2], ["D. Administrativo", "Entidades da administração indireta", 2], ["D. Administrativo", "TCU: controle externo", 2], ["Direitos Humanos", "CADH art. 7.7: prisão civil por dívida (só alimentos)", 2], ["Direitos Humanos", "CADH art. 27: suspensão de garantias em guerra", 2]];
  const TOP_CBMAL = [["Física", "Leis de Newton (1ª, 2ª e 3ª): aplicações", 3], ["Física", "Trabalho e energia (cinética, potencial, conservação)", 3], ["Leg. CBMAL", "Hierarquia e disciplina no CBMAL", 3], ["Leg. CBMAL", "Missões constitucionais do Corpo de Bombeiros (art. 144 CF)", 3], ["Matemática", "Lógica proposicional e tabela-verdade", 3], ["Física", "1ª e 2ª leis da termodinâmica e entropia", 2], ["Física", "Arquimedes e Pascal (fluidos)", 2], ["Física", "Dilatação térmica e mudanças de fase", 2], ["Português", "Interpretação de texto", 2], ["Leg. CBMAL", "Regulamento disciplinar e transgressões", 2], ["Direitos Humanos", "CADH art. 7.7: prisão civil por dívida", 2], ["Matemática", "Combinatória e probabilidade", 2], ["Informática", "Segurança da informação: malwares, ransomware", 1], ["Biologia", "Primeiros socorros: PCR, hemorragias, fraturas", 1], ["Química", "Reações de combustão", 1]];
  const FRACOS = [["Português", "Regência verbal/nominal, crase, pontuação, orações (13/07: 1/5)"], ["Penal Militar / CPPM", "Aplicação do CPM, crime militar, IPM (30/04: 3/15; 23/07: 6/12)"], ["Direito Penal", "Teoria do crime: tipicidade, ilicitude, tentativa (5/10)"], ["Direito Administrativo", "Atos, poderes e princípios LIMPE (7/11)"], ["Direito Constitucional", "Controle de constitucionalidade; arts. 5º, 142, 144; remédios (3/5)"], ["Alagoas", "Emancipação política, geografia (9/14)"], ["Processo Penal", "Prisão, liberdade provisória, inquérito"], ["Matemática", "Álgebra e matemática básica"]];
  const TAF = [["Abdominal", "40 em 1 min", "🟢"], ["Barra fixa", "4 repetições", "🟢"], ["Shuttle run", "≤ 11 s", "🟢"], ["Corrida 2 km", "≤ 13 min", "🟡"], ["Natação 50 m", "≤ 1 min 05 s", "🔴 treinar 1×/semana"]];
  const star = n => "🔴".repeat(n);
  function viewMetodos(el) {
    el.innerHTML = `
      <section class="cc-card cc-rule"><b>Regra Cebraspe:</b> certo soma, errado <u>desconta</u>, branco vale 0. Na dúvida, deixe em branco. 120 itens + discursiva (Atualidades).</section>
      <section class="cc-card"><h3>⏱️ Protocolo do bloco (≈ 80–90 min)</h3><ol class="cc-rot">
        <li><b>10 min</b> Resumo esquematizado e mapa mental no NotebookLM (caderno da matéria, prompts A e B).</li>
        <li><b>45 min</b> 15–20 questões Cebraspe (certo/errado) do assunto do bloco.</li>
        <li><b>15 min</b> Cada erro no diário com a letra K, R, I, A, T ou M; o NotebookLM explica com a fonte (prompt C).</li>
        <li><b>5 min</b> Estude o erro com Feynman (explique com suas palavras), crie o mnemônico (prompt D) e faça o cartão.</li>
        <li><b>Lei seca</b> (prazos, listas, artigos): vai para o <button class="v-link" data-go="palaces">palácio da memória</button>.</li></ol></section>
      <section class="cc-card"><h3>🔁 Revisão espaçada</h3><p>Todo assunto estudado volta em <b>${cfg().revisoes_dias.join(", ")} dias</b>. Revisão com menos de ${Math.round(cfg().taxa_minima * 100)}% de acerto não conta e repete. Depois das ${cfg().revisoes_dias.length} revisões, o assunto fica 🟩 dominado. Os erros do diário seguem o mesmo ritmo.</p>
        <p class="muted">No seu diário antigo as revisões r24h/r7d/r30d quase nunca eram marcadas: aqui elas aparecem sozinhas na aba Hoje.</p></section>
      <section class="cc-card"><h3>📓 Taxonomia de erros</h3><div class="cc-letras big">${Object.entries(LETRAS).map(([k, [n, d]]) => `<div><b>${k}</b><span><strong>${n}</strong>${esc(d)}</span></div>`).join("")}</div></section>
      <section class="cc-card"><h3>🧰 Ferramentas</h3><ul class="cc-ul">
        <li><b>NotebookLM</b>: um caderno por grupo de matérias, com a lei oficial e o edital como fontes (aba Ajustes → fontes).</li>
        <li><b>Questões Cebraspe</b> (QConcursos): o centro do bloco.</li>
        <li><b>Feynman em camadas</b>: explicar o erro como para uma criança, depois com os termos técnicos.</li>
        <li><b>Anki</b> diário: cartões certo/errado dos erros e das fórmulas.</li>
        <li><b>Palácio da memória + PAO 00–99</b>: artigos, prazos e listas (ex.: deserção = 8 dias).</li>
        <li><b>Dual coding</b> em Física e Química: diagrama + fórmula.</li>
        <li><b>Anotações</b> estilo Dell'Isola: 80/20, Cornell, mapa mental (1 palavra por ramo, cores).</li></ul></section>
      <section class="cc-card"><h3>⚠️ Protocolos anti-armadilha</h3>${PROTOS.map(([t, l]) => `<details class="cc-det"><summary>${t}</summary><ul>${l.map(x => `<li>${esc(x)}</li>`).join("")}</ul></details>`).join("")}</section>
      <section class="cc-card"><h3>🎯 Pontos fracos (seu diário de erros)</h3><div class="cc-list">${FRACOS.map(([d, t]) => `<div class="cc-li"><div class="cc-li-main"><b>${esc(d)}</b><small>${esc(t)}</small></div></div>`).join("")}</div></section>
      <section class="cc-card"><h3>🔵 Núcleo duro PMAL: top 20</h3><p class="muted cc-sub">Provas de 2006, 2017, 2018 e 2021: ~70% das questões de Direito.</p><ol class="cc-top">${TOP_PMAL.map(([d, t, n]) => `<li><span>${star(n)}</span><b>${esc(t)}</b><small>${esc(d)}</small></li>`).join("")}</ol></section>
      <section class="cc-card"><h3>🔴 Núcleo duro CBMAL: top 15</h3><ol class="cc-top">${TOP_CBMAL.map(([d, t, n]) => `<li><span>${star(n)}</span><b>${esc(t)}</b><small>${esc(d)}</small></li>`).join("")}</ol></section>
      <section class="cc-card"><h3>📋 Estrutura das provas</h3><table class="cc-tbl"><tr><th></th><th>PMAL</th><th>CBMAL</th></tr>
        <tr><td>Cargo</td><td>Oficial CFO</td><td>Oficial CFO</td></tr><tr><td>Prova</td><td>${br(parse(cfg().provas.PMAL))}/2027</td><td>${br(parse(cfg().provas.CBMAL))}/2027</td></tr>
        <tr><td>Objetiva</td><td>120 itens C/E</td><td>50 básicos + 70 específicos</td></tr><tr><td>Discursiva</td><td>Atualidades</td><td>Atualidades</td></tr>
        <tr><td>Exclusivas</td><td>Penal, Proc. Penal, Penal Militar, CPPM, Leg. PMAL, C. Sociais, Alagoas, C. da Natureza</td><td>Física, Química, Biologia/1º socorros, Leg. CBMAL</td></tr></table></section>
      <section class="cc-card"><h3>💪 TAF (referência PMAL)</h3><table class="cc-tbl">${TAF.map(r => `<tr>${r.map(x => `<td>${esc(x)}</td>`).join("")}</tr>`).join("")}</table><p class="muted">CBMAL: confira os índices no edital (podem diferir).</p></section>`;
    el.querySelectorAll("[data-go]").forEach(b => b.onclick = () => App.go(b.dataset.go));
  }

  let filtroErro = "";
  function viewErros(el) {
    const c = S(), errs = c.erros.filter(e => !filtroErro || e.d === filtroErro).slice().reverse();
    const cont = {}; c.erros.forEach(e => { if (LETRAS[e.l]) cont[e.l] = (cont[e.l] || 0) + 1; });
    const pend = cofPendentes(), semLetra = c.erros.filter(e => e.l === "?").length;
    const pior = Object.entries(cont).sort((a, b) => b[1] - a[1])[0];
    el.innerHTML = `${pend.length ? `<section class="cc-card cc-import"><h3>📥 Seu Diário de erros do Obsidian</h3><p>Achei <b>${pend.length} questões erradas</b> nas suas notas de erros (${[...new Set(pend.map(x => x.d))].join(", ")}). Elas viram cicatrizes: voltam aos poucos (6 por dia) para você refazer a questão.</p><div class="cc-row-btns"><button class="g-btn g-btn-go" data-imp><i data-lucide="download"></i> Importar ${pend.length} cicatrizes</button></div></section>` : ""}
      ${semLetra ? `<p class="cc-warn">${semLetra} cicatriz(es) sem a letra do erro: ao curar, escolha K R I A T M.</p>` : ""}
      <section class="cc-card"><div class="between"><h3>🩸 Cicatrizes (diário de erros)</h3><button class="g-btn g-btn-go g-btn-sm" data-new><i data-lucide="plus"></i> Anotar erro</button></div>
      <div class="cc-letras">${Object.keys(LETRAS).map(k => `<div class="cc-lc"><b>${k}</b><span>${cont[k] || 0}</span></div>`).join("")}</div>
      ${pior ? `<p class="muted">Seu erro mais comum: <b>${pior[0]} · ${LETRAS[pior[0]][0]}</b>. ${esc(LETRAS[pior[0]][1])}</p>` : `<p class="muted">Cada questão errada vira uma linha aqui, com a letra do tipo de erro. Os erros voltam para revisão em 1, 7 e 30 dias.</p>`}
      <select class="cc-sel" data-f><option value="">Todas as disciplinas</option>${DISC.map(d => `<option ${d === filtroErro ? "selected" : ""}>${esc(d)}</option>`).join("")}</select></section>
      ${c.simulados.length ? `<section class="cc-card"><h3>📝 Simulados</h3><div class="cc-list">${c.simulados.slice().reverse().map(s => `<div class="cc-li"><div class="cc-li-main"><b>${s.p} · nota ${s.nota}</b><small>${br(parse(s.dia))} · ${s.c} certos, ${s.e} errados, ${s.b} brancos</small></div></div>`).join("")}</div></section>` : ""}
      <div class="cc-list">${errs.length ? errs.map(e => { const p = erroProx(e); return `<div class="cc-li"><div class="cc-li-main cc-li-click" data-cur="${e.id}"><b><span class="cc-letra">${e.l}</span> ${esc(e.t)}</b><small>${esc(e.d)} · ${br(parse(e.dia))}${p ? ` · revisar ${br(p)}` : " · ✓ revisado 3×"}</small>${e.c ? `<em>${esc(e.c)}</em>` : ""}</div><button class="icon-btn" data-del="${e.id}" aria-label="Apagar"><i data-lucide="trash-2"></i></button></div>`; }).join("") : `<p class="cc-empty">Nenhum erro anotado${filtroErro ? " nesta disciplina" : ""}.</p>`}</div>`;
    el.querySelector("[data-new]").onclick = () => novoErro({ d: filtroErro || DISC[0] }, rerender);
    const im = el.querySelector("[data-imp]"); if (im) im.onclick = () => { const n = importarCofre(); U.toast(`${n} cicatrizes importadas. As primeiras já estão na Missão de hoje.`); rerender(); };
    el.querySelectorAll("[data-cur]").forEach(b => b.onclick = () => curar(c.erros.find(e => e.id === b.dataset.cur), rerender));
    el.querySelector("[data-f]").onchange = ev => { filtroErro = ev.target.value; rerender(); };
    el.querySelectorAll("[data-del]").forEach(b => b.onclick = () => { c.erros = c.erros.filter(e => e.id !== b.dataset.del); save(); rerender(); });
  }

  function viewAjustes(el) {
    const c = S().cfg;
    const opts = v => [["0", "0"], ["1", "1"], ["2", "2"], ["3", "3"], ["4", "4"], ["simulado", "simulado"], ["revisao", "revisão"], ["folga", "folga"]].map(([k, n]) => `<option value="${k}" ${String(v) === k ? "selected" : ""}>${n}</option>`).join("");
    const nMax = Math.max(...DIAS.map(d => typeof c.semana[d] === "number" ? c.semana[d] : 0), 0);
    el.innerHTML = `<section class="cc-card"><h3>Provas</h3>
      ${Object.entries(c.provas).map(([p, d]) => `<label class="cc-f cc-inline"><input type="checkbox" data-est="${p}" ${c.estudar.includes(p) ? "checked" : ""}> Estudar ${p}<input type="date" data-prova="${p}" value="${d}"></label>`).join("")}
      <p class="muted">Desmarque uma prova para focar só na outra.</p></section>
      <section class="cc-card"><h3>Dias e blocos</h3><div class="cc-week">${DIAS.map((d, i) => `<label>${NOME_DIA[i].slice(0, 3)}<select data-sem="${d}">${opts(c.semana[d])}</select></label>`).join("")}</div>
      <h4>Horários dos blocos</h4><div class="cc-hrs">${Array.from({ length: Math.max(nMax, c.horarios.length) }, (_, i) => `<input data-hor="${i}" value="${esc(c.horarios[i] || "")}" placeholder="13:30–14:50">`).join("")}</div>
      <label class="cc-f">Dias leves (1 bloco) — datas separadas por vírgula<input data-leves value="${esc(c.dias_leves.join(", "))}" placeholder="2026-12-01, 2026-12-04"></label>
      <label class="cc-f">Folgas<input data-folgas value="${esc(c.folgas.join(", "))}"></label>
      <div class="cc-hrs"><label class="cc-f">Reta final (dias)<input type="number" data-reta value="${c.reta_final_dias}"></label><label class="cc-f">Revisões (dias)<input data-revd value="${c.revisoes_dias.join(", ")}"></label><label class="cc-f">Meta da revisão (%)<input type="number" data-taxa value="${Math.round(c.taxa_minima * 100)}"></label><label class="cc-f">Máx. revisões/dia<input type="number" data-maxr value="${c.max_revisoes_dia}"></label></div></section>
      <section class="cc-card"><h3>Grade fixa (opcional)</h3><p class="muted cc-sub">Deixe "automático" para o rodízio por prioridade. Escolha uma matéria para prender um bloco a um dia (como na grade do PAINEL).</p>
        <div class="cc-grid-wrap"><table class="cc-grid cc-gfix"><thead><tr><th></th>${DIAS.slice(0, 6).map((d, i) => `<th>${NOME_DIA[i].slice(0, 3)}</th>`).join("")}</tr></thead><tbody>
        ${Array.from({ length: Math.max(nMax, 1) }, (_, i) => `<tr><th>${i + 1}</th>${DIAS.slice(0, 6).map(d => `<td><select data-gf="${d}|${i}"><option value="">automático</option>${DISC.map(x => `<option ${(c.grade[d] || [])[i] === x ? "selected" : ""}>${esc(x)}</option>`).join("")}</select></td>`).join("")}</tr>`).join("")}</tbody></table></div>
        <div class="cc-row-btns"><button class="btn btn-sm" data-painel>Usar a grade do PAINEL PMAL</button><button class="btn btn-sm" data-auto>Tudo automático</button></div></section>
      <section class="cc-card"><h3>Peso e fraqueza por matéria</h3><p class="muted cc-sub">Peso = quanto vale na prova (1–5). Fraqueza = quanto você erra (1 vai bem, 3 erra muito). Prioridade = peso × fraqueza (+3 se acerta menos de 60%).</p>
        <div class="cc-mats">${DISC.map(d => { const m = c.materias[d] || { peso: 2, fraqueza: 2 }; return `<div class="cc-mat"><b>${esc(d)}</b><label>peso<input type="number" min="1" max="5" data-peso="${esc(d)}" value="${m.peso}"></label><label>fraq.<input type="number" min="1" max="3" data-fraq="${esc(d)}" value="${m.fraqueza}"></label></div>`; }).join("")}</div></section>
      <section class="cc-card"><h3>Cadernos do NotebookLM</h3>${Object.entries(c.cadernos).map(([n, v]) => `<label class="cc-f">${esc(n)}<small class="muted">${esc(v.materias.join(", ") || "itens de leis especiais da Legislação PMAL")}</small><input data-cad="${esc(n)}" value="${esc(v.url)}" placeholder="https://notebooklm.google.com/notebook/…"></label>`).join("")}</section>
      <section class="cc-card"><h3>📚 Fontes oficiais</h3><p class="muted cc-sub">Use a lei compilada (vigente na data do edital). Suba o edital em todo caderno.</p>${Object.entries(E.fontes).map(([g, l]) => `<details class="cc-det"><summary>${esc(g)} (${l.length})</summary><ul>${l.map(([t, u]) => `<li><a href="${esc(u)}" target="_blank" rel="noopener">${esc(t)}</a></li>`).join("")}</ul></details>`).join("")}</section>
      <div class="cc-row-btns"><button class="g-btn g-btn-go" data-salvar><i data-lucide="check"></i> Salvar e refazer o plano</button></div>
      <section class="cc-card"><h3>Levar o progresso</h3><p class="muted cc-sub">O mesmo arquivo funciona no Dojo da Memória, no Margem e no Esmerald.</p>
        <div class="cc-row-btns"><button class="btn btn-sm" data-exp>Exportar progresso</button><button class="btn btn-sm" data-imp>Importar progresso</button></div></section>
      <section class="cc-card cc-danger"><h3>Recomeçar</h3><p class="muted">Apaga o progresso do concurso neste aparelho (assuntos, erros, simulados) e volta ao que veio do Obsidian.</p><button class="btn btn-sm" data-reset>Recomeçar o concurso</button></section>`;
    const list = s => s.split(/[,;\s]+/).map(x => x.trim()).filter(x => /^\d{4}-\d{2}-\d{2}$/.test(x));
    const lerGrade = () => { const g = {}; el.querySelectorAll("[data-gf]").forEach(s => { const [d, i] = s.dataset.gf.split("|"); (g[d] = g[d] || [])[+i] = s.value || ""; }); return g; };
    el.querySelector("[data-painel]").onclick = () => {
      const P = { seg: ["Direito Administrativo", "Português", "Alagoas"], ter: ["Física", "Matemática", "Direito Constitucional"], qua: ["Direito Penal", "Processo Penal", "Legislação CBMAL"], qui: ["Penal Militar", "Física", "Direitos Humanos"], sex: ["Português", "Informática", "Ciências Sociais"] };
      el.querySelectorAll("[data-gf]").forEach(s => { const [d, i] = s.dataset.gf.split("|"); s.value = (P[d] || [])[+i] || ""; });
      U.toast("Grade do PAINEL aplicada. Toque em Salvar.");
    };
    el.querySelector("[data-auto]").onclick = () => el.querySelectorAll("[data-gf]").forEach(s => s.value = "");
    el.querySelector("[data-salvar]").onclick = () => {
      const est = [...el.querySelectorAll("[data-est]")].filter(x => x.checked).map(x => x.dataset.est);
      if (!est.length) { U.toast("Escolha pelo menos uma prova."); return; }
      c.estudar = est;
      el.querySelectorAll("[data-prova]").forEach(x => { if (x.value) c.provas[x.dataset.prova] = x.value; });
      el.querySelectorAll("[data-sem]").forEach(x => { c.semana[x.dataset.sem] = /^\d$/.test(x.value) ? +x.value : x.value; });
      c.horarios = [...el.querySelectorAll("[data-hor]")].map(x => x.value.trim()).filter(Boolean);
      c.dias_leves = list(el.querySelector("[data-leves]").value); c.folgas = list(el.querySelector("[data-folgas]").value);
      c.reta_final_dias = Math.max(0, +el.querySelector("[data-reta]").value || 0);
      const rd = el.querySelector("[data-revd]").value.split(/[,\s]+/).map(Number).filter(n => n > 0); if (rd.length) c.revisoes_dias = rd;
      c.taxa_minima = Math.min(1, Math.max(0, (+el.querySelector("[data-taxa]").value || 70) / 100));
      c.max_revisoes_dia = Math.max(1, +el.querySelector("[data-maxr]").value || 8);
      DISC.forEach(d => { const m = c.materias[d] = c.materias[d] || {}; m.peso = Math.min(5, Math.max(1, +el.querySelector(`[data-peso="${CSS.escape(d)}"]`).value || 2)); m.fraqueza = Math.min(3, Math.max(1, +el.querySelector(`[data-fraq="${CSS.escape(d)}"]`).value || 2)); });
      el.querySelectorAll("[data-cad]").forEach(x => { c.cadernos[x.dataset.cad].url = x.value.trim(); });
      c.grade = lerGrade();
      const k = key(today()), cc = S();
      if (!Object.keys(cc.feitos).some(f => f.startsWith(k + "|estudo"))) delete cc.planos[k];
      Object.keys(cc.planos).forEach(d => { if (d > k) delete cc.planos[d]; });
      save(); U.toast("Ajustes salvos. Plano refeito."); tab = "hoje"; rerender();
    };
    el.querySelector("[data-exp]").onclick = () => {
      const blob = new Blob([JSON.stringify({ tipo: "concurso-pmal-cbmal", versao: 1, estado: S() }, null, 1)], { type: "application/json" });
      if (window.DojoNative && DojoNative.saveFile) { blob.text().then(t => DojoNative.saveFile(`concurso-progresso-${key(today())}.json`, t)); return; }
      const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = `concurso-progresso-${key(today())}.json`; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    };
    el.querySelector("[data-imp]").onclick = () => {
      const inp = document.createElement("input"); inp.type = "file"; inp.accept = ".json,application/json";
      inp.onchange = async () => {
        try {
          const j = JSON.parse(await inp.files[0].text()); const novo = j.estado || j.concurso || j;
          if (!novo.st || !novo.cfg) throw new Error("arquivo sem progresso do concurso");
          Store.s.concurso = novo; S(); save(); U.toast("Progresso importado."); tab = "hoje"; rerender();
        } catch (e) { U.toast("Não consegui importar: " + e.message); }
      };
      inp.click();
    };
    el.querySelector("[data-reset]").onclick = () => {
      App.modal(`<h3>Recomeçar o concurso?</h3><p>Isso apaga o progresso, os erros e os simulados deste aparelho.</p><div class="row cc-ask-foot"><button class="btn" data-n>Cancelar</button><button class="g-btn g-btn-go" data-y>Recomeçar</button></div>`, (m, close) => {
        m.querySelector("[data-n]").onclick = close;
        m.querySelector("[data-y]").onclick = () => { delete Store.s.concurso; save(); close(); S(); tab = "hoje"; rerender(); };
      });
    };
  }

  /* ---------- view principal ---------- */
  let tab = null, root = null;
  function rerender() { if (root && document.body.contains(root)) { render(root); U.icons(root); } }
  function render(el) {
    root = el; const c = S(); tab = tab || c.tab || "hoje";
    el.classList.add("cc-game");
    try { viloes(); } catch (e) {}
    if (!render.cob) { render.cob = 1; try { cobrar(); } catch (e) {} }
    el.innerHTML = `<div class="page-head"><div><h1>Concurso PMAL + CBMAL</h1><p>Oficial CFO · Cebraspe · edital, dias, blocos, revisões e métodos num lugar só.</p></div></div>
      <div class="pills cc-tabs">${TABS.map(([k, n]) => `<button type="button" data-tab="${k}" class="${tab === k ? "active" : ""}">${n}</button>`).join("")}</div>
      <div class="cc-body"></div>`;
    const body = el.querySelector(".cc-body");
    ({ hoje: viewHoje, semana: viewSemana, crono: viewCrono, edital: viewEdital, metodos: viewMetodos, erros: viewErros, ajustes: viewAjustes }[tab] || viewHoje)(body);
    const tb = el.querySelector(".cc-tabs"), ac = tb && tb.querySelector(".active");
    if (ac) tb.scrollLeft = ac.offsetLeft - (tb.clientWidth - ac.offsetWidth) / 2;
    el.querySelectorAll("[data-tab]").forEach(b => b.onclick = () => { tab = b.dataset.tab; c.tab = tab; save(); rerender(); window.scrollTo(0, 0); const vp = U.$("#viewport"); if (vp) vp.scrollTop = 0; });
  }
  Views.concurso = { render(el, p = {}) { if (p.tab) tab = p.tab; render(el); if (p.open) setTimeout(() => abrir(p.open, rerender), 60); } };

  /* ---------- desafio dos números na tela Números ---------- */
  if (Views.numbers) {
    const prevNum = Views.numbers.render;
    Views.numbers.render = function (el) {
      const r = prevNum.apply(this, arguments);
      try { const tabs = el.querySelector(".tabs"); if (tabs && !el.querySelector(".cc-desafio")) { const w = document.createElement("div"); w.className = "cc-game cc-num-des"; w.innerHTML = desafioHtml(); tabs.before(w); const b = w.querySelector("[data-desafio]"); if (b) b.onclick = () => { irDesafio(); }; U.icons(w); } } catch (e) { console.warn(e); }
      return r;
    };
  }

  /* ---------- cartão no Início ---------- */
  function homeCard() {
    try {
      if (!render.cob) { render.cob = 1; setTimeout(() => { try { viloes(); cobrar(); } catch (e) {} }, 2500); }
      const c = S(), d = today(), k = key(d), plano = planoDe(d), revs = revisoesVencidas(d).length + errosVencidos().length;
      const feitos = plano.filter(a => c.feitos[`${k}|estudo|${a.id}`]).length;
      const n = diffDays(primeiraProva(), d);
      const t = tipoDia(d);
      const linha = plano.length ? plano.map(a => `${a.d} ${a.n}`).join(" · ") : { simulado: "Dia de simulado", revisao: "Dia de revisão", folga: "Folga", reta: "Reta final: revisão + simulado" }[t] || "";
      const sec = document.createElement("section");
      sec.className = "cc-home";
      sec.innerHTML = `<div class="cc-home-ic">${Art.icon("helm")}</div><div class="cc-home-tx"><small>Concurso · ${n > 0 ? `${n} dias para a 1ª prova` : "prova!"}</small><b>${plano.length ? `Hoje: ${feitos}/${plano.length} blocos` : esc(linha)}</b><span>${plano.length ? esc(linha) : ""}${revs ? `${plano.length ? " · " : ""}${revs} revisão(ões)` : ""}</span></div><i data-lucide="chevron-right"></i>`;
      sec.onclick = () => App.go("concurso");
      return sec;
    } catch (e) { console.warn("concurso home:", e); return null; }
  }
  const prevHome = Views.home.render;
  Views.home.render = function (el) {
    const r = prevHome.apply(this, arguments);
    const card = homeCard();
    if (card) { const st = el.querySelector(".f-stories, .ig-stories, [class*='stories']"); if (st && st.parentNode) st.after(card); else el.prepend(card); }
    return r;
  };

  return { importarCofre, conselho, desafio, ELITES, escudo, viloes, vilId, sessao, rotinaDoDia, S, planoDe, cronograma, revisoesVencidas, abrir, status, tipoDia, byId, _t: { key, parse, escolher, filas } };
})();
