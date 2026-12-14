/* VENCERPG v2 — Mente: Coliseu (arena de memorização: números, palavras, imagens, cartas),
   Bosque dos Sussurros (palavras aleatórias, regra IAM), Forja dos Números (PAO 00–99),
   Aquecimento de 2 minutos. API: VR.Mind.{warmup, pao, paoList, bests, importDojo}
   Pontuação (IAM/WMSC): linhas/colunas de 20 → 20 / 10 / 0; última linha parcial proporcional;
   imagens em linhas de 5 → +5 certa / −1 errada; cartas → acertos seguidos desde a primeira. */
(function (VR) {
  "use strict";
  const U = VR.U, esc = U.esc;
  const DISCS = ["numeros", "palavras", "imagens", "cartas"];
  const DN = { numeros: "Números", palavras: "Palavras", imagens: "Imagens", cartas: "Cartas" };
  const UNIT = { numeros: "pts", palavras: "pts", imagens: "pts", cartas: "cartas" };
  const st = () => {
    const M = VR.ns("mind", { v: 1, pao: {}, paoImported: false, hist: {}, pb: {}, ghost: { digits: 120, min: 22 }, prefs: {}, bosque: { paths: 0, runs: 0 }, forja: { best: {}, miss: {}, hit: {}, celebrated: false, runs: 0 }, warm: { n: 0, last: "" } });
    DISCS.forEach(d => { if (!Array.isArray(M.hist[d])) M.hist[d] = []; });
    ["best", "miss", "hit"].forEach(k => { if (!M.forja[k]) M.forja[k] = {}; });
    return M;
  };
  const reduce = () => !!(VR.S && VR.S.settings && VR.S.settings.reduce);
  const img = p => U.url("assets/px/" + p + ".webp");
  let RUN = null; // sessão ativa (exposta para testes em VR.Mind._run())

  /* ======================= lista de palavras PT-BR (IAM: 80% concretos, 10% abstratos, 10% verbos) ======================= */
  const W_CONC = `gato cachorro cavalo vaca porco galinha pato ganso coelho rato tigre leão onça zebra girafa elefante macaco gorila camelo urso lobo raposa veado tartaruga jacaré cobra lagarto sapo baleia golfinho tubarão polvo lula caranguejo camarão peixe sardinha pinguim coruja águia falcão papagaio arara pombo andorinha tucano pavão avestruz borboleta abelha formiga mosquito barata aranha escorpião minhoca lesma caracol grilo besouro joaninha libélula morcego esquilo canguru hipopótamo rinoceronte búfalo cabra ovelha burro mula foca morsa pantera hiena cisne flamingo canário galo peru bode touro bezerro potro lagosta ostra medusa
  pão queijo leite manteiga ovo arroz feijão macarrão pizza bolo biscoito chocolate sorvete pipoca mel açúcar sal pimenta azeite vinagre café chá suco sopa salada carne frango presunto salsicha linguiça tapioca cuscuz farinha milho batata cenoura tomate cebola alho alface repolho abóbora pepino beterraba banana maçã laranja limão uva melancia melão abacaxi manga mamão morango cereja pera pêssego coco goiaba caju acerola maracujá abacate amendoim castanha pudim brigadeiro coxinha pastel sanduíche hambúrguer panqueca torrada iogurte gelatina rapadura picolé churrasco espeto pirulito bombom
  mesa cadeira sofá cama travesseiro cobertor lençol armário gaveta espelho janela porta parede telhado escada tapete cortina lâmpada abajur vela relógio quadro vaso estante prateleira geladeira fogão forno panela frigideira prato copo xícara garfo faca colher concha bule jarra garrafa tigela bandeja toalha sabonete escova pente chuveiro banheira pia torneira balde vassoura rodo esponja tesoura agulha botão zíper cabide mala mochila bolsa carteira chave cadeado corrente martelo prego parafuso serrote alicate furadeira régua lápis caneta borracha caderno livro jornal revista envelope carta selo mapa calendário agenda grampeador clipe cola fita apito sino tambor violão guitarra piano flauta trompete violino pandeiro sanfona microfone rádio televisão computador teclado telefone celular câmera fone bateria pilha tomada antena controle ventilador aquecedor liquidificador batedeira torradeira chaleira peneira funil ralador rolo tábua
  camisa camiseta calça saia vestido casaco jaqueta blusa meia sapato tênis bota sandália chinelo chapéu boné gorro luva cachecol gravata cinto anel colar pulseira brinco pijama uniforme avental capa biquíni sunga peruca máscara
  árvore flor rosa girassol margarida orquídea cacto folha galho raiz semente tronco grama musgo cogumelo pedra rocha areia montanha vulcão rio lago mar oceano praia ilha cachoeira caverna deserto floresta selva campo colina vale nuvem chuva neve gelo raio trovão sol lua estrela cometa planeta vento fogo fumaça onda lama poeira cristal diamante ouro prata ferro cobre carvão petróleo pérola esmeralda rubi coqueiro palmeira bambu espinho pinha
  carro ônibus caminhão moto bicicleta trem metrô avião helicóptero barco navio canoa jangada submarino foguete trator ambulância táxi carroça patinete skate elevador ponte túnel estrada rua calçada praça parque escola hospital igreja castelo torre farol fazenda celeiro mercado padaria farmácia biblioteca museu teatro cinema estádio aeroporto porto estação prisão quartel palácio cabana barraca iglu moinho poço fonte jardim horta piscina circo zoológico banheiro cozinha sala quarto varanda garagem porão sótão chaminé
  mão pé braço perna joelho cotovelo ombro dedo unha cabelo olho nariz boca dente língua orelha barriga coração osso esqueleto caveira bigode barba
  rei rainha príncipe princesa cavaleiro pirata soldado bombeiro policial médico enfermeiro professor aluno juiz advogado padeiro açougueiro carteiro pescador fazendeiro palhaço mágico bruxa fada gigante anão dragão robô astronauta marinheiro piloto cozinheiro pintor escultor jardineiro motorista bebê noiva vampiro sereia duende ninja samurai viking caubói
  bola boneca pipa pião dado baralho peteca balão presente caixa cesta saco barril baú tesouro moeda cofre coroa espada escudo lança arco flecha machado canhão bomba armadura capacete bandeira tocha lanterna bússola binóculo telescópio microscópio lupa ímã engrenagem roda motor hélice âncora remo rede vara anzol corda ferradura sela trono cetro varinha pergaminho poção caldeirão múmia estátua troféu medalha diploma ingresso bilhete passaporte seringa termômetro curativo muleta sombrinha leque tijolo cimento telha madeira vidro plástico papel papelão algodão couro pneu volante buzina placa semáforo poste lixeira caixote bengala carrinho berço chupeta mamadeira fralda brinquedo boia prancha raquete tabuleiro peão cartola gaiola aquário ninho colmeia teia casulo pena chifre casco garra cachimbo charuto isqueiro fósforo dinamite pólvora foice enxada pá ancinho regador mangueira cerca porteira portão campainha maçaneta fechadura vitral lustre candelabro carimbo caixão lápide sarcófago pirâmide obelisco catapulta`;
  const W_ABS = `amor ódio medo coragem raiva alegria tristeza saudade esperança fé paz guerra liberdade justiça verdade mentira honra glória fama sorte azar destino tempo memória ideia sonho desejo vontade paciência preguiça orgulho inveja ciúme vergonha culpa perdão bondade maldade beleza sabedoria loucura silêncio calma pressa confiança dúvida certeza promessa segredo mistério poder força energia talento riqueza pobreza fome sede humor ironia nostalgia ternura respeito disciplina vitória derrota sucesso fracasso futuro passado infância juventude velhice amizade lealdade traição solidão curiosidade gratidão`;
  const W_VERB = `correr pular nadar voar cantar dançar comer beber dormir sonhar ler escrever desenhar pintar cozinhar lavar varrer quebrar consertar abrir fechar empurrar puxar jogar chutar morder beijar abraçar gritar sussurrar rir chorar cair subir descer girar cortar colar costurar plantar regar colher pescar caçar construir derrubar queimar congelar derreter brilhar explodir acender apagar esconder procurar encontrar perder ganhar lutar fugir esperar lembrar esquecer pensar falar ouvir olhar tocar cheirar assobiar mergulhar escalar`;
  const clean = s => s.split(/\s+/).map(w => w.trim()).filter(Boolean);
  const ABS = [...new Set(clean(W_ABS))], VERB = [...new Set(clean(W_VERB))];
  const CONC = [...new Set(clean(W_CONC))].filter(w => !ABS.includes(w) && !VERB.includes(w));
  const WORDS_ALL = CONC.concat(ABS, VERB);
  function genWords(cols, r = Math.random) {
    const c = U.shuffle(CONC, r), a = U.shuffle(ABS, r), v = U.shuffle(VERB, r), out = [];
    for (let i = 0; i < cols; i++) out.push(U.shuffle(c.slice(i * 16, i * 16 + 16).concat(a.slice(i * 2, i * 2 + 2), v.slice(i * 2, i * 2 + 2)), r));
    return out;
  }

  /* ======================= imagens e cartas ======================= */
  const IMG_POOL = [].concat(
    "bolt bomba book boost buff chest_ouro clover coin crystal escudo eye feather fire gem helm holy key map medal mirror pocao ruby sapphire scroll silver staff sword telescope torch".split(" ").map(x => "icons/" + x),
    "death_knight earth_elemental eastern_dragon fire_elemental fire_giant golden_dragon golem hydra ice_dragon juggernaut lich naga ogre orb_eyes reaper shadow_dragon spectre sphinx titan troll wyvern".split(" ").map(x => "bosses/" + x),
    "cachorro coelho coruja dragao elefante gato narval panda papagaio pinguim pintinho preguica raposa sapo".split(" ").map(x => "pets/" + x));
  const MAX_IMG_ROWS = Math.floor(IMG_POOL.length / 5);
  const SUITS = [{ s: "♠", n: "espadas", red: 0 }, { s: "♥", n: "copas", red: 1 }, { s: "♦", n: "ouros", red: 1 }, { s: "♣", n: "paus", red: 0 }];
  const RANKS = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"];
  const DECK = []; SUITS.forEach((_, s) => RANKS.forEach(r => DECK.push(r + s)));
  const cardHtml = (id, cls = "") => { const r = id.slice(0, -1), s = SUITS[+id.slice(-1)]; return `<span class="vr-mind-card ${s.red ? "red" : ""} ${cls}"><b>${r}</b><i>${s.s}</i><em>${r}${s.s}</em></span>`; };
  const cardName = id => id.slice(0, -1) + SUITS[+id.slice(-1)].s;

  /* ======================= PAO (dados próprios) ======================= */
  const pad = k => String(k == null ? "" : k).replace(/\D/g, "").padStart(2, "0").slice(-2);
  const KEYS = Array.from({ length: 100 }, (_, i) => String(i).padStart(2, "0"));
  function paoGet(k) { const e = st().pao[pad(k)] || {}; return { p: e.p || "", a: e.a || "", o: e.o || "" }; }
  const forged = k => { const e = paoGet(k); return !!(e.p && e.a && e.o); };
  const started = k => { const e = paoGet(k); return !!(e.p || e.a || e.o); };
  const forgedCount = () => KEYS.filter(forged).length;
  function importDojo(force) {
    const M = st(); if (M.paoImported && !force) return 0;
    let n = 0;
    try {
      const L = (VR.Dojo && VR.Dojo.pao) ? VR.Dojo.pao() : [];
      L.forEach(x => {
        const raw = String(x.k).replace(/\D/g, ""); if (!raw || raw.length > 2) return;
        const k = pad(raw), cur = Object.assign({ p: "", a: "", o: "" }, M.pao[k] || {}); let ch = false;
        ["p", "a", "o"].forEach(f => { if (!cur[f] && x[f]) { cur[f] = String(x[f]).trim().slice(0, 60); ch = true; } });
        if (ch) { M.pao[k] = cur; n++; }
      });
    } catch (e) { /* Dojo ausente */ }
    M.paoImported = true; VR.save();
    return n;
  }
  const dojoCount = () => { try { return (VR.Dojo && VR.Dojo.pao) ? VR.Dojo.pao().length : 0; } catch (e) { return 0; } };

  /* sistema Major (PT-BR) — sugestões */
  const MAJOR = [["0", "s, z, ç, ss", "sol, zebra"], ["1", "t, d", "teto, dado"], ["2", "n, nh", "neve, ninho"], ["3", "m", "mão, mel"], ["4", "r, rr", "rio, rei"], ["5", "l, lh", "lua, leão"], ["6", "j, ch, x, g (e/i)", "jaca, chá, gelo"], ["7", "c, k, q, g (duros)", "casa, gato"], ["8", "f, v", "faca, vaca"], ["9", "p, b", "pé, bola"]];
  function majorCode(word) {
    const s = String(word || "").toLowerCase().replace(/ç/g, "s").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z]/g, "");
    let out = "";
    for (let i = 0; i < s.length; i++) {
      const c = s[i], n = s[i + 1] || "";
      if ("aeiouyw".includes(c) || c === "h") continue;
      if (c === s[i - 1]) continue; // ss, rr, ll, tt
      if (c === "s" || c === "z") out += "0";
      else if (c === "t" || c === "d") out += "1";
      else if (c === "n") { out += "2"; if (n === "h") i++; }
      else if (c === "m") out += "3";
      else if (c === "r") out += "4";
      else if (c === "l") { out += "5"; if (n === "h") i++; }
      else if (c === "j" || c === "x") out += "6";
      else if (c === "c") { if (n === "h") { out += "6"; i++; } else out += "ei".includes(n) ? "0" : "7"; }
      else if (c === "g") out += "ei".includes(n) ? "6" : "7";
      else if (c === "k" || c === "q") out += "7";
      else if (c === "f" || c === "v") out += "8";
      else if (c === "p" || c === "b") out += "9";
    }
    return out;
  }
  let MAJ_IDX = null;
  function majorSuggest(k, max = 8) {
    if (!MAJ_IDX) { MAJ_IDX = {}; WORDS_ALL.forEach(w => { const c = majorCode(w); if (c.length >= 2) (MAJ_IDX[c.slice(0, 2)] = MAJ_IDX[c.slice(0, 2)] || []).push([w, c.length === 2 ? 0 : 1]); }); }
    return (MAJ_IDX[pad(k)] || []).slice().sort((a, b) => a[1] - b[1]).slice(0, max).map(x => x[0]);
  }

  /* ======================= pontuação IAM ======================= */
  /* lines: [{exp:[…], got:[…]}] → por linha {pts, errs, marks:[ok|bad|miss], att, full}; buraco no meio = erro */
  function iamScore(lines, eq) {
    let lastAtt = -1;
    lines.forEach((l, i) => { if (l.got.some(x => x !== "" && x != null)) lastAtt = i; });
    return lines.map((l, i) => {
      const len = l.exp.length;
      if (i > lastAtt) return { pts: 0, errs: 0, att: false, full: false, marks: l.exp.map(() => "miss") };
      let upto = len;
      if (i === lastAtt) { let ln = -1; l.got.forEach((x, j) => { if (x !== "" && x != null) ln = j; }); upto = Math.min(len, ln + 1); }
      const marks = l.exp.map((e, j) => j >= upto ? "miss" : (l.got[j] !== "" && l.got[j] != null && eq(l.got[j], e)) ? "ok" : "bad");
      const errs = marks.filter(m => m === "bad").length;
      const pts = errs === 0 ? upto : errs === 1 ? Math.round(upto / 2) : 0;
      return { pts, errs, att: true, full: upto === len && errs === 0, marks };
    });
  }
  const wordEq = (g, e) => U.norm(g) === U.norm(e); // só acento/maiúscula são perdoados

  /* ======================= estatísticas, ligas, Fantasma ======================= */
  const LEAGUES = ["Aprendiz", "Bronze", "Prata", "Ouro", "Platina", "Lenda"];
  const LBASE = { numeros: [0, 10, 20, 35, 55, 80], palavras: [0, 5, 10, 18, 28, 40], imagens: [0, 5, 10, 20, 30, 45], cartas: [0, 4, 8, 14, 22, 34] };
  const runsOf = (d, min) => st().hist[d].filter(r => min == null || r.min === min);
  const pbOf = (d, min) => st().pb[d + ":" + min] || null;
  const avg3 = (d, min) => { const rs = runsOf(d, min).slice(-3); return rs.length ? Math.round(10 * rs.reduce((a, r) => a + r.score, 0) / rs.length) / 10 : 0; };
  function league(d, min, score) {
    const f = Math.pow(Math.max(1, min), 0.75), th = LBASE[d].map(x => Math.ceil(x * f));
    let i = 0; th.forEach((t, j) => { if (j > 0 && score >= t) i = j; });
    return { i, name: LEAGUES[i], next: th[i + 1] != null ? th[i + 1] : null };
  }
  const level = d => 1 + Math.floor(Math.sqrt(st().hist[d].reduce((a, r) => a + r.score, 0) / 25));
  function ghost(d, min) {
    const pb = pbOf(d, min), g = st().ghost;
    const hist = d === "numeros" && g.digits > 0 && g.min > 0 ? Math.max(20, Math.round(g.digits / g.min * min)) : 0; // ritmo do recorde, no mínimo 1 linha
    const ps = pb ? pb.score : 0;
    if (!ps && !hist) return { target: 0, label: "Sua primeira corrida cria o Fantasma." };
    if (hist > ps) return { target: hist, label: `ritmo do recorde histórico (${g.digits} dígitos em ${g.min} min)` };
    return { target: ps, label: "seu recorde pessoal neste tempo" };
  }
  const xpFor = min => min <= 1 ? 15 : min <= 2 ? 18 : min <= 5 ? 22 : min <= 10 ? 26 : 30;
  function spark(vals, w = 150, h = 36) {
    if (!vals.length) return `<svg class="vr-mind-spark" viewBox="0 0 ${w} ${h}"><text x="4" y="${h / 2 + 4}">sem corridas ainda</text></svg>`;
    if (vals.length === 1) vals = [vals[0], vals[0]];
    const mx = Math.max(1, ...vals), pts = vals.map((v, i) => [4 + i * (w - 8) / (vals.length - 1), h - 4 - v / mx * (h - 10)]);
    const last = pts[pts.length - 1];
    return `<svg class="vr-mind-spark" viewBox="0 0 ${w} ${h}" aria-label="histórico"><polyline points="${pts.map(p => p.map(n => n.toFixed(1)).join(",")).join(" ")}"/><rect x="${(last[0] - 3).toFixed(1)}" y="${(last[1] - 3).toFixed(1)}" width="6" height="6"/></svg>`;
  }

  /* fecha uma corrida: salva histórico/recorde, paga XP fixo, emite eventos */
  function finishRun(d, min, score, units, detail) {
    const M = st(), key = d + ":" + min, prev = M.pb[key], prevScore = prev ? prev.score : 0;
    const gh = ghost(d, min);
    const isPB = score > prevScore;
    const rec = { ts: Date.now(), min, score, n: detail.n || 0, ok: detail.ok || 0, memMs: detail.memMs || 0 };
    M.hist[d].push(rec); if (M.hist[d].length > 80) M.hist[d].splice(0, M.hist[d].length - 80);
    if (isPB) M.pb[key] = { score, ts: rec.ts, n: rec.n, memMs: rec.memMs };
    let res = null, xp = 0;
    if (score > 0 && VR.reward) {
      xp = xpFor(min) + (isPB && prevScore > 0 ? 40 : 0);
      res = VR.reward({ area: "mente", kind: "arena", txt: `Coliseu · ${DN[d]}: ${score} ${UNIT[d]} em ${min} min`, xp, gold: Math.round(xp / 4), units });
    }
    let histBroken = false;
    if (d === "numeros" && score > 0 && M.ghost.digits > 0 && score >= M.ghost.digits && min <= M.ghost.min) {
      histBroken = { old: Object.assign({}, M.ghost) }; M.ghost.digits = score; M.ghost.min = min;
    }
    VR.save();
    VR.emit("mind:train", { mode: d, score, min });
    if (isPB) VR.emit("mind:record", { mode: d, score, min, prev: prevScore });
    const a = avg3(d, min);
    return { isPB, prevScore, gh, beat: gh.target > 0 && score > gh.target, res, xp: res ? res.xp : 0, avg: a, lg: league(d, min, a), histBroken };
  }

  function resultHtml(d, min, score, fin, extra) {
    const ok = score > 0;
    const ghostLine = fin.gh.target ? (fin.beat ? `Você passou o <b>Fantasma do Recorde</b> (${fin.gh.target}).` : `Fantasma do Recorde: <b>${fin.gh.target}</b> (${esc(fin.gh.label)}). Faltaram ${Math.max(0, fin.gh.target - score + 1)}.`) : "Agora o Fantasma existe: na próxima, ele corre com você.";
    const xpTxt = fin.res ? (fin.res.locked ? "Depois do horário de sono nada dá XP. Vá dormir." : `+${fin.xp} XP${fin.isPB && fin.prevScore > 0 ? " (com bônus de recorde)" : ""}`) : (ok ? "" : "Sem pontos, sem XP. Tente menos itens ou mais tempo.");
    return `<div class="vr-result ${ok ? "ok" : "miss"} vr-mind-res">
      <div class="vr-res-ic">${fin.isPB && ok ? "★" : ok ? "✦" : "·"}</div>
      <p class="vr-eyebrow vr-mind-center">${DN[d]} · ${min} min</p>
      <h3><span class="vr-mind-big" data-score>${score}</span> ${UNIT[d]}</h3>
      <p>${fin.isPB && ok ? `<b class="vr-gold">Novo recorde pessoal!</b> Antes: ${fin.prevScore}.` : `Recorde neste tempo: <b>${(pbOf(d, min) || {}).score || 0}</b>.`}</p>
      <p>${ghostLine}</p>
      ${fin.histBroken ? `<p class="vr-hint ok"><b>Recorde histórico quebrado:</b> ${fin.histBroken.old.digits} em ${fin.histBroken.old.min} min → ${score} em ${min} min.</p>` : ""}
      ${xpTxt ? `<span class="vr-chip">${xpTxt}</span>` : ""}
    </div>
    <div class="vr-stats sm">
      <div><b>${extra.okTxt}</b><small>acertos</small></div>
      <div><b>${fin.avg}</b><small>média 3 últimas</small></div>
      <div><b>${esc(fin.lg.name)}</b><small>liga${fin.lg.next ? " · próxima " + fin.lg.next : ""}</small></div>
      <div><b>${level(d)}</b><small>nível</small></div>
    </div>`;
  }

  /* ======================= utilidades de tela ======================= */
  function sheetOf(title, eyebrow, kind) {
    const sh = VR.sheet({ title: esc(title), eyebrow, full: true, cls: "vr-mind" + (reduce() ? " vr-mind-reduce" : ""), onClose: () => { if (RUN && RUN.sh === sh) RUN = null; } });
    sh.el.dataset.mind = kind; sh.acts = {};
    sh.body.addEventListener("click", e => {
      const b = e.target.closest("[data-act]"); if (!b || !sh.body.contains(b) || b.disabled) return;
      const f = sh.acts[b.dataset.act]; if (f) { e.preventDefault(); f(b, e); }
    });
    sh.view = (html, acts) => { sh.set(html); sh.acts = acts || {}; sh.body.scrollTop = 0; };
    sh.title = t => { const h = sh.el.querySelector(".vr-sheet-h h2"); if (h) h.textContent = t; };
    return sh;
  }
  const clock = s => Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
  function countdown(sh, secs, onTick, onEnd) {
    const end = Date.now() + secs * 1000; let done = false;
    const iv = setInterval(() => {
      if (!sh.el.isConnected || done) { clearInterval(iv); return; }
      const left = Math.max(0, Math.ceil((end - Date.now()) / 1000));
      onTick(left);
      if (left <= 0) { done = true; clearInterval(iv); onEnd(); }
    }, 250);
    onTick(secs);
    return { stop() { done = true; clearInterval(iv); } };
  }
  const tick = (sh, left, total) => {
    const t = sh.body.querySelector("[data-t]"); if (t) { t.textContent = clock(left); t.classList.toggle("low", left <= 10); }
    const g = sh.body.querySelector("[data-gbar]"); if (g) g.style.width = (100 * (1 - left / total)) + "%";
  };
  const memHead = (label, secs, gh) => `<div class="vr-mind-memhead"><div><span class="vr-eyebrow"><i></i>Memorize</span><b>${label}</b></div><span class="vr-timer" data-t>${clock(secs)}</span></div>
    <div class="vr-mind-ghost"><span>Fantasma${gh.target ? ` · ${gh.target}` : ""}</span><div class="vr-bar rival thin"><i data-gbar></i></div></div>`;
  const focusNext = (el, sel) => { const all = [...el.closest(".vr-sheet-b").querySelectorAll(sel)], i = all.indexOf(el); if (all[i + 1]) all[i + 1].focus(); };
  const sleepNote = () => (VR.sleepLocked && VR.sleepLocked()) ? `<p class="vr-hint bad">Passou do horário de sono: treinar agora não dá XP. O melhor treino de memória agora é dormir.</p>` : "";

  /* ======================= MOTORES DAS MODALIDADES ======================= */
  /* ---------- Números ---------- */
  function runNumbers(sh, cfg, back) {
    const n = U.clamp(+cfg.n || 80, 10, 1000), g = [2, 3, 4, 6].includes(+cfg.g) ? +cfg.g : 2, min = cfg.min, secs = Math.round(min * 60);
    const digits = Array.from({ length: n }, () => Math.floor(Math.random() * 10)).join("");
    const rows = digits.match(/.{1,20}/g), gh = ghost("numeros", min), t0 = Date.now();
    RUN = { sh, disc: "numeros", phase: "mem", digits, rows, min, t0 };
    const rowHtml = (r, i) => `<div class="vr-mind-nrow"><small>${i + 1}</small><span>${r.match(new RegExp(".{1," + g + "}", "g")).map(x => `<i>${x}</i>`).join("")}</span></div>`;
    sh.view(`${memHead(`${n} dígitos · linhas de 20`, secs, gh)}<div class="vr-mind-nums g${g}">${rows.map(rowHtml).join("")}</div>
      <div class="vr-row sticky end"><button class="vr-btn" data-act="go">Pronto · recordar</button></div>`, { go: () => recall() });
    const cd = countdown(sh, secs, l => tick(sh, l, secs), () => recall());
    function recall() {
      if (!RUN || RUN.sh !== sh || RUN.phase !== "mem") return; cd.stop();
      RUN.phase = "recall"; RUN.memMs = Date.now() - t0;
      sh.view(`<div class="vr-mind-memhead"><div><span class="vr-eyebrow"><i></i>Recorde</span><b>Digite na ordem, linha por linha</b></div></div>
        <p class="vr-hint">Linha inteira certa = 20 · um erro = 10 · mais = 0. Pare onde não lembra: linhas em branco no fim não contam contra.</p>
        <div class="vr-mind-nin">${rows.map((r, i) => `<label><small>${i + 1}</small><input class="vr-in mono" inputmode="numeric" pattern="[0-9]*" autocomplete="off" maxlength="${r.length}" data-row="${i}" placeholder="${"·".repeat(r.length)}"></label>`).join("")}</div>
        <div class="vr-row sticky end"><button class="vr-btn" data-act="chk">Conferir</button></div>`, { chk: check });
      sh.body.querySelectorAll("[data-row]").forEach(inp => {
        inp.addEventListener("input", () => { const v = inp.value.replace(/\D/g, ""); if (v !== inp.value) inp.value = v; if (v.length >= +inp.maxLength) focusNext(inp, "[data-row]"); });
        inp.addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); focusNext(inp, "[data-row]"); } });
      });
      const f = sh.body.querySelector("[data-row]"); if (f) setTimeout(() => f.focus(), 60);
    }
    function check() {
      const got = [...sh.body.querySelectorAll("[data-row]")].map(i => i.value.replace(/\D/g, ""));
      const lines = rows.map((r, i) => ({ exp: r.split(""), got: r.split("").map((_, j) => (got[i] || "")[j] || "") }));
      const sc = iamScore(lines, (a, b) => a === b);
      const score = sc.reduce((a, l) => a + l.pts, 0), okD = sc.reduce((a, l) => a + l.marks.filter(m => m === "ok").length, 0);
      RUN.phase = "done";
      const fin = finishRun("numeros", min, score, { digits: okD }, { n, ok: okD, memMs: RUN.memMs });
      const miss = new Set(); // pares errados → reforçar na Forja
      sc.forEach((l, i) => l.marks.forEach((m, j) => { if (m === "bad") { const pos = i * 20 + j, s = pos - pos % 2; miss.add(digits.slice(s, s + 2)); } }));
      const mp = [...miss].filter(k => k.length === 2).slice(0, 12);
      sh.view(`${resultHtml("numeros", min, score, fin, { okTxt: `${okD}/${n}` })}
        <h3 class="vr-h3">Linha por linha</h3>
        <div class="vr-digits">${sc.map((l, i) => l.att ? `<div class="vr-drow res"><small>${i + 1}</small>${rows[i].split("").map((dg, j) => `<span class="${l.marks[j]}">${dg}</span>`).join("")}<em>${l.pts}</em></div>` : "").join("") || `<p class="vr-empty">Nenhuma linha recordada.</p>`}</div>
        ${mp.length ? `<h3 class="vr-h3">Pares que escaparam</h3><div class="vr-mind-chips">${mp.map(k => { const p = paoGet(k); return `<button class="vr-mind-pair" data-act="forja" data-k="${k}"><b>${k}</b><small>${esc(p.p || "não forjado")}</small></button>`; }).join("")}</div><p class="vr-hint">Toque num par para reforçar a imagem na Forja dos Números.</p>` : ""}
        <div class="vr-row end wrap"><button class="vr-btn ghost" data-act="back">Voltar</button><button class="vr-btn" data-act="again">De novo</button></div>`,
        { back, again: () => runNumbers(sh, cfg, back), forja: b => VR.openPanel("forja", { edit: b.dataset.k }) });
      celebrateIf(fin, score);
    }
  }

  /* ---------- Palavras (motor do Bosque) ---------- */
  function forestSvg(paths, anim = 0) {
    const per = 20, clr = Math.floor(Math.max(0, paths - 1) / per), lit = paths <= 0 ? 0 : paths - clr * per;
    const r = U.rng(77 + clr), trees = [];
    for (let i = 0; i < 26; i++) { const x = 6 + r() * 308, y = 18 + r() * 118, s = 7 + r() * 9; trees.push(`<g class="t${i % 3}"><polygon points="${x.toFixed(1)},${(y - s * 1.6).toFixed(1)} ${(x - s).toFixed(1)},${y.toFixed(1)} ${(x + s).toFixed(1)},${y.toFixed(1)}"/><polygon points="${x.toFixed(1)},${(y - s * 2.3).toFixed(1)} ${(x - s * .7).toFixed(1)},${(y - s * .9).toFixed(1)} ${(x + s * .7).toFixed(1)},${(y - s * .9).toFixed(1)}"/><rect x="${(x - 1.5).toFixed(1)}" y="${y.toFixed(1)}" width="3" height="${(s * .5).toFixed(1)}"/></g>`); }
    const P = Array.from({ length: per }, (_, i) => { const t = i / (per - 1); return [18 + t * 284, 128 - t * 100 + Math.sin(i * 1.3) * 16]; });
    const poly = a => a.map(p => p.map(n => n.toFixed(1)).join(",")).join(" ");
    const fromI = Math.max(0, lit - anim);
    const seg = P.slice(Math.max(0, fromI - 1), lit);
    let len = 0; for (let i = 1; i < seg.length; i++) len += Math.hypot(seg[i][0] - seg[i - 1][0], seg[i][1] - seg[i - 1][1]);
    return `<svg class="vr-mind-forest" viewBox="0 0 320 150" role="img" aria-label="Bosque: ${lit} de ${per} lanternas acesas">
      <rect width="320" height="150" class="bg"/>${trees.join("")}
      <polyline class="path" points="${poly(P)}"/>
      ${fromI > 1 ? `<polyline class="trail" points="${poly(P.slice(0, fromI))}"/>` : ""}
      ${anim && seg.length > 1 ? `<polyline class="trail new" style="stroke-dasharray:${len.toFixed(0)};stroke-dashoffset:${len.toFixed(0)}" points="${poly(seg)}"/>` : ""}
      ${P.map((p, i) => `<rect class="lan ${i < lit ? "on" : ""} ${i >= fromI && i < lit && anim ? "pop" : ""}" style="animation-delay:${((i - fromI) * 0.25 + 0.3).toFixed(2)}s" x="${(p[0] - 3).toFixed(1)}" y="${(p[1] - 3).toFixed(1)}" width="6" height="6"/>`).join("")}
    </svg><p class="vr-mono vr-mind-center">Clareira ${clr + 1} · ${lit}/${per} lanternas · ${paths} coluna(s) perfeita(s) no total</p>`;
  }
  function runWords(sh, cfg, back) {
    const cols = U.clamp(+cfg.cols || 1, 1, 5), min = cfg.min, secs = Math.round(min * 60), ctx = cfg.ctx || "arena";
    const words = genWords(cols), gh = ghost("palavras", min), t0 = Date.now();
    RUN = { sh, disc: "palavras", phase: "mem", words, min, t0, col: 0, got: words.map(c => c.map(() => "")) };
    const tabs = sel => cols > 1 ? `<div class="vr-tabs">${words.map((_, i) => `<button class="vr-tab ${i === sel ? "on" : ""}" data-act="col" data-c="${i}">Coluna ${i + 1}</button>`).join("")}</div>` : "";
    const line = U.pick(["Escute... guarde na ordem.", "Cada palavra, uma imagem num lugar.", "Ande pelo seu palácio. Eu sussurro, você planta.", "Não decore: veja, ouça, cheire."]);
    const memView = () => {
      sh.view(`${memHead(`${cols * 20} palavras · ${cols} coluna(s) de 20`, secs, gh)}
        <div class="vr-mind-whisper"><img src="${img("pets/coruja")}" alt=""><p class="vr-say">“${esc(line)}”</p></div>
        ${tabs(RUN.col)}<ol class="vr-mind-words">${words[RUN.col].map((w, i) => `<li><small>${RUN.col * 20 + i + 1}</small><b>${esc(w)}</b></li>`).join("")}</ol>
        <div class="vr-row sticky end"><button class="vr-btn" data-act="go">Pronto · recordar</button></div>`, { go: () => recall(), col: b => { RUN.col = +b.dataset.c; memView(); } });
      tick(sh, Math.max(0, Math.ceil((t0 + secs * 1000 - Date.now()) / 1000)), secs);
    };
    memView();
    const cd = countdown(sh, secs, l => tick(sh, l, secs), () => recall());
    function recall() {
      if (!RUN || RUN.sh !== sh || RUN.phase === "done") return;
      if (RUN.phase === "mem") { cd.stop(); RUN.phase = "recall"; RUN.memMs = Date.now() - t0; RUN.col = 0; }
      const c = RUN.col;
      sh.view(`<div class="vr-mind-memhead"><div><span class="vr-eyebrow"><i></i>Recorde</span><b>Escreva na ordem${cols > 1 ? ` · coluna ${c + 1}` : ""}</b></div></div>
        <p class="vr-hint">Acento e maiúscula não importam. Plural, sinônimo ou buraco no meio contam como erro. Coluna certa = 20 · um erro = 10.</p>
        ${tabs(c)}<div class="vr-mind-win">${words[c].map((_, i) => `<label><small>${c * 20 + i + 1}</small><input class="vr-in" data-w="${i}" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="next" value="${esc(RUN.got[c][i])}"></label>`).join("")}</div>
        <div class="vr-row sticky end">${cols > 1 && c < cols - 1 ? `<button class="vr-btn ghost" data-act="col" data-c="${c + 1}">Coluna ${c + 2} ›</button>` : ""}<button class="vr-btn" data-act="chk">Conferir</button></div>`,
        { chk: check, col: b => { RUN.col = +b.dataset.c; recall(); } });
      sh.body.querySelectorAll("[data-w]").forEach(inp => {
        inp.addEventListener("input", () => { RUN.got[c][+inp.dataset.w] = inp.value; });
        inp.addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); focusNext(inp, "[data-w]"); } });
      });
      const f = sh.body.querySelector("[data-w]"); if (f) setTimeout(() => f.focus(), 60);
    }
    function check() {
      const lines = words.map((c, i) => ({ exp: c, got: RUN.got[i].map(x => String(x || "").trim()) }));
      const sc = iamScore(lines, wordEq);
      const score = sc.reduce((a, l) => a + l.pts, 0), okW = sc.reduce((a, l) => a + l.marks.filter(m => m === "ok").length, 0);
      const perfect = sc.filter(l => l.full).length;
      RUN.phase = "done";
      const B = st().bosque; B.paths += perfect; B.runs++;
      const fin = finishRun("palavras", min, score, { words: okW }, { n: cols * 20, ok: okW, memMs: RUN.memMs });
      sh.view(`${perfect || ctx === "bosque" ? `<div class="vr-mind-forestbox">${forestSvg(B.paths, perfect)}<p class="vr-hint ${perfect ? "ok" : ""} vr-mind-center">${perfect ? `${perfect} coluna(s) perfeita(s): o caminho se abriu. A luz não se apaga.` : "Nenhuma coluna perfeita desta vez. O caminho espera; a luz que já existe fica."}</p></div>` : ""}
        ${resultHtml("palavras", min, score, fin, { okTxt: `${okW}/${cols * 20}` })}
        <h3 class="vr-h3">Coluna por coluna</h3>
        ${sc.map((l, i) => `<div class="vr-mind-wres"><div class="vr-row between"><b>Coluna ${i + 1}</b><span class="vr-pill ${l.full ? "ok" : l.pts ? "gold" : "bad"}">${l.pts} pts</span></div>
          <ol>${words[i].map((w, j) => `<li class="${l.marks[j]}"><small>${i * 20 + j + 1}</small><b>${esc(w)}</b>${l.marks[j] === "bad" ? `<s>${esc(RUN.got[i][j] || "—")}</s>` : ""}</li>`).join("")}</ol></div>`).join("")}
        <div class="vr-row end wrap"><button class="vr-btn ghost" data-act="back">Voltar</button><button class="vr-btn" data-act="again">De novo</button></div>`,
        { back, again: () => runWords(sh, cfg, back) });
      if (perfect) VR.sfx("brilho");
      celebrateIf(fin, score);
    }
  }

  /* ---------- Imagens ---------- */
  function runImages(sh, cfg, back) {
    const rowsN = U.clamp(+cfg.rows || 6, 1, MAX_IMG_ROWS), min = cfg.min, secs = Math.round(min * 60);
    const pool = U.shuffle(IMG_POOL).slice(0, rowsN * 5), seq = Array.from({ length: rowsN }, (_, i) => pool.slice(i * 5, i * 5 + 5));
    const gh = ghost("imagens", min), t0 = Date.now();
    RUN = { sh, disc: "imagens", phase: "mem", seq, min, t0 };
    sh.view(`${memHead(`${rowsN * 5} imagens · ${rowsN} linha(s) de 5`, secs, gh)}
      <div class="vr-mind-imgs">${seq.map((r, i) => `<div class="vr-mind-irow"><small>${i + 1}</small>${r.map(p => `<img src="${img(p)}" alt="">`).join("")}</div>`).join("")}</div>
      <div class="vr-row sticky end"><button class="vr-btn" data-act="go">Pronto · recordar</button></div>`, { go: () => recall() });
    const cd = countdown(sh, secs, l => tick(sh, l, secs), () => recall());
    function recall() {
      if (!RUN || RUN.sh !== sh || RUN.phase !== "mem") return; cd.stop(); RUN.phase = "recall"; RUN.memMs = Date.now() - t0;
      RUN.tray = seq.map(r => { let s; do { s = U.shuffle(r); } while (r.length > 1 && s.every((x, i) => x === r[i])); return s; });
      RUN.pick = seq.map(() => []);
      sh.view(`<div class="vr-mind-memhead"><div><span class="vr-eyebrow"><i></i>Recorde</span><b>Toque na ordem em que viu</b></div></div>
        <p class="vr-hint">Cada linha veio embaralhada. Toque 1º, 2º, 3º… Toque de novo para desfazer. Linha certa +5 · errada −1 · em branco 0.</p>
        <div class="vr-mind-imgs rec">${RUN.tray.map((r, i) => `<div class="vr-mind-irow"><small>${i + 1}</small>${r.map((p, j) => `<button data-act="pick" data-r="${i}" data-j="${j}" aria-label="imagem ${j + 1}"><img src="${img(p)}" alt=""><em></em></button>`).join("")}</div>`).join("")}</div>
        <div class="vr-row sticky end"><button class="vr-btn" data-act="chk">Conferir</button></div>`, { pick, chk: check });
    }
    function pick(b) {
      const r = +b.dataset.r, j = +b.dataset.j, P = RUN.pick[r], at = P.indexOf(j);
      if (at >= 0) P.splice(at, 1); else if (P.length < 5) P.push(j);
      sh.body.querySelectorAll(`button[data-r="${r}"]`).forEach(x => { const k = P.indexOf(+x.dataset.j); x.querySelector("em").textContent = k >= 0 ? k + 1 : ""; x.classList.toggle("on", k >= 0); });
      VR.sfx("click");
    }
    function check() {
      let score = 0, okRows = 0;
      const rep = seq.map((r, i) => {
        const P = RUN.pick[i], order = P.map(j => RUN.tray[i][j]);
        const ok = P.length === 5 && order.every((x, k) => x === r[k]);
        const pts = ok ? 5 : P.length ? -1 : 0; score += pts; if (ok) okRows++;
        return { ok, pts, att: P.length > 0 };
      });
      score = Math.max(0, score); RUN.phase = "done";
      const fin = finishRun("imagens", min, score, { correct: okRows * 5 }, { n: rowsN * 5, ok: okRows * 5, memMs: RUN.memMs });
      sh.view(`${resultHtml("imagens", min, score, fin, { okTxt: `${okRows}/${rowsN} linhas` })}
        <h3 class="vr-h3">Ordem certa, linha por linha</h3>
        <div class="vr-mind-imgs res">${rep.map((x, i) => `<div class="vr-mind-irow ${x.ok ? "ok" : x.att ? "bad" : "miss"}"><small>${i + 1}</small>${seq[i].map(p => `<img src="${img(p)}" alt="">`).join("")}<em>${x.pts > 0 ? "+5" : x.pts}</em></div>`).join("")}</div>
        <div class="vr-row end wrap"><button class="vr-btn ghost" data-act="back">Voltar</button><button class="vr-btn" data-act="again">De novo</button></div>`,
        { back, again: () => runImages(sh, cfg, back) });
      celebrateIf(fin, score);
    }
  }

  /* ---------- Cartas ---------- */
  function runCards(sh, cfg, back) {
    const min = cfg.min, secs = Math.round(min * 60), g = U.clamp(+cfg.g || 2, 1, 3);
    const deck = U.shuffle(DECK), gh = ghost("cartas", min), t0 = Date.now();
    const lastPos = 51 - (51 % g);
    RUN = { sh, disc: "cartas", phase: "mem", deck, min, t0, pos: 0 };
    const memView = () => {
      const p = RUN.pos, cur = deck.slice(p, p + g), view = sh.body.querySelector("[data-view]"); if (!view) return;
      view.innerHTML = cur.map(id => cardHtml(id, "big")).join("");
      sh.body.querySelector("[data-pos]").textContent = `${p + 1}–${Math.min(52, p + g)} de 52`;
      sh.body.querySelector("[data-cbar]").style.width = (100 * Math.min(52, p + g) / 52) + "%";
    };
    sh.view(`${memHead(`Baralho de 52 · ${g} por vez`, secs, gh)}
      <div class="vr-mind-cview" data-view></div>
      <div class="vr-mind-cnav"><button class="vr-btn ghost" data-act="prev" aria-label="Anteriores">‹</button><span class="vr-mono" data-pos></span><button class="vr-btn" data-act="next" aria-label="Próximas">›</button></div>
      <div class="vr-bar me thin"><i data-cbar></i></div>
      <p class="vr-hint vr-mind-center">Toque › para avançar (ou setas do teclado). Pontos: cartas certas seguidas desde a primeira.</p>
      <div class="vr-row sticky end"><button class="vr-btn" data-act="go">Pronto · recordar</button></div>`,
      { go: () => recall(), prev: () => { RUN.pos = Math.max(0, RUN.pos - g); memView(); }, next: () => { RUN.pos = Math.min(lastPos, RUN.pos + g); memView(); } });
    memView();
    const key = e => { if (!sh.el.isConnected || !RUN || RUN.sh !== sh || RUN.phase !== "mem") { window.removeEventListener("keydown", key); return; } if (e.key === "ArrowRight") sh.acts.next(); if (e.key === "ArrowLeft") sh.acts.prev(); };
    window.addEventListener("keydown", key);
    const cd = countdown(sh, secs, l => tick(sh, l, secs), () => recall());
    function recall() {
      if (!RUN || RUN.sh !== sh || RUN.phase !== "mem") return; cd.stop(); window.removeEventListener("keydown", key);
      RUN.phase = "recall"; RUN.memMs = Date.now() - t0; RUN.pick = [];
      sh.view(`<div class="vr-mind-memhead"><div><span class="vr-eyebrow"><i></i>Recorde</span><b>Monte a ordem do baralho</b></div></div>
        <div class="vr-mind-cstrip" data-strip></div>
        <div class="vr-row between"><span class="vr-mono" data-cnt>0 cartas</span><button class="vr-btn ghost sm" data-act="undo">Desfazer</button></div>
        <div class="vr-mind-picker">${SUITS.map((s, si) => `<div class="vr-mind-psuit ${s.red ? "red" : ""}"><span>${s.s} ${s.n}</span><div>${RANKS.map(r => `<button data-act="pick" data-id="${r + si}">${r}<i>${s.s}</i></button>`).join("")}</div></div>`).join("")}</div>
        <div class="vr-row sticky end"><button class="vr-btn" data-act="chk">Conferir</button></div>`,
        { pick: b => { if (RUN.pick.includes(b.dataset.id)) return; RUN.pick.push(b.dataset.id); paintPick(); }, undo: () => { RUN.pick.pop(); paintPick(); }, chk: check });
      paintPick();
    }
    function paintPick() {
      const s = sh.body.querySelector("[data-strip]");
      s.innerHTML = RUN.pick.length ? RUN.pick.map((id, i) => `<span class="vr-mind-cs"><small>${i + 1}</small>${cardHtml(id, "sm")}</span>`).join("") : `<p class="vr-hint">Toque as cartas na ordem em que apareceram.</p>`;
      s.scrollLeft = s.scrollWidth;
      sh.body.querySelector("[data-cnt]").textContent = RUN.pick.length + " carta(s)";
      sh.body.querySelectorAll(".vr-mind-picker button").forEach(b => { b.disabled = RUN.pick.includes(b.dataset.id); });
    }
    function check() {
      let score = 0; while (score < RUN.pick.length && RUN.pick[score] === deck[score]) score++;
      const pos = RUN.pick.filter((id, i) => deck[i] === id).length;
      RUN.phase = "done";
      const fin = finishRun("cartas", min, score, { correct: score }, { n: 52, ok: pos, memMs: RUN.memMs });
      const shown = Math.max(RUN.pick.length, Math.min(52, score + 1));
      sh.view(`${resultHtml("cartas", min, score, fin, { okTxt: `${pos}/${RUN.pick.length}` })}
        <p class="vr-hint vr-mind-center">Pontos = cartas certas seguidas desde a primeira.${pos > score ? ` Você ainda acertou ${pos} posições no total.` : ""}</p>
        <h3 class="vr-h3">Ordem real × sua ordem</h3>
        <div class="vr-mind-cres">${deck.slice(0, shown).map((id, i) => `<div class="${RUN.pick[i] === id ? "ok" : RUN.pick[i] ? "bad" : "miss"}"><small>${i + 1}</small>${cardHtml(id, "sm")}${RUN.pick[i] && RUN.pick[i] !== id ? `<s>${cardName(RUN.pick[i])}</s>` : ""}</div>`).join("")}</div>
        <div class="vr-row end wrap"><button class="vr-btn ghost" data-act="back">Voltar</button><button class="vr-btn" data-act="again">De novo</button></div>`,
        { back, again: () => runCards(sh, cfg, back) });
      celebrateIf(fin, score);
    }
  }

  function celebrateIf(fin, score) {
    if (fin.isPB && fin.prevScore > 0 && score > 0) { VR.sfx("nivel"); if (window.confetti && !reduce()) try { confetti({ particleCount: 60, spread: 70, origin: { y: 0.35 }, colors: ["#58DCCB", "#F3C969", "#b48cff"] }); } catch (e) {} }
    else VR.sfx(score > 0 ? "ok" : "erro");
  }

  /* ======================= COLISEU ======================= */
  const DDESC = {
    numeros: ["Dígitos aleatórios em linhas de 20.", "Linha certa = 20 · um erro = 10 · mais = 0. A última linha parcial vale proporcional."],
    palavras: ["Palavras do Bosque em colunas de 20 (16 concretas, 2 abstratas, 2 verbos).", "Coluna certa = 20 · um erro = 10 · mais = 0. Só acento é perdoado."],
    imagens: ["Sequências de imagens em linhas de 5.", "Na prova cada linha vem embaralhada: linha certa +5 · errada −1."],
    cartas: ["Baralho embaralhado de 52 cartas.", "Pontos = cartas certas seguidas desde a primeira (estilo Speed Cards)."]
  };
  const PDEF = { numeros: { min: 1, n: 80, g: 2 }, palavras: { min: 1, cols: 1 }, imagens: { min: 1, rows: 6 }, cartas: { min: 5, g: 2 } };
  const prefs = d => { const P = st().prefs; P[d] = Object.assign({}, PDEF[d], P[d] || {}); return P[d]; };
  const suggest = (d, min) => d === "numeros" ? { n: U.clamp(Math.round((40 + 40 * min) / 20) * 20, 40, 400) } : d === "palavras" ? { cols: min <= 2 ? 1 : min <= 5 ? 2 : min <= 10 ? 3 : 5 } : d === "imagens" ? { rows: U.clamp(Math.round(4 + 2 * min), 4, MAX_IMG_ROWS) } : {};

  function openArena(arg) {
    const M = st(); let disc = DISCS.includes(arg) ? arg : (DISCS.includes(M.prefs.last) ? M.prefs.last : "numeros");
    const sh = sheetOf("Coliseu", "Arena de memorização", "arena");
    const home = () => {
      RUN = null; sh.title("Coliseu");
      const d = disc, P = prefs(d), min = P.min, pb = pbOf(d, min), a = avg3(d, min), lg = league(d, min, a), gh = ghost(d, min), G = st().ghost;
      const vals = runsOf(d, min).slice(-14).map(r => r.score), recent = runsOf(d).slice(-5).reverse();
      const timeChip = m => `<button class="vr-tab ${min === m ? "on" : ""}" data-act="min" data-m="${m}">${m} min</button>`;
      const custom = ![1, 5].includes(min);
      const extra = d === "numeros" ? `<label class="vr-f"><span>Dígitos</span><input class="vr-in mono" inputmode="numeric" data-set="n" value="${P.n}"></label>
          <div class="vr-f"><span>Agrupar</span><div class="vr-tabs">${[2, 3, 4, 6].map(x => `<button class="vr-tab ${P.g === x ? "on" : ""}" data-act="grp" data-g="${x}">${x === 6 ? "6 · PAO" : x}</button>`).join("")}</div></div>`
        : d === "palavras" ? `<label class="vr-f"><span>Colunas de 20</span><input class="vr-in mono" inputmode="numeric" data-set="cols" value="${P.cols}"></label>`
        : d === "imagens" ? `<label class="vr-f"><span>Linhas de 5 (até ${MAX_IMG_ROWS})</span><input class="vr-in mono" inputmode="numeric" data-set="rows" value="${P.rows}"></label>`
        : `<div class="vr-f"><span>Cartas por vez</span><div class="vr-tabs">${[1, 2, 3].map(x => `<button class="vr-tab ${P.g === x ? "on" : ""}" data-act="grp" data-g="${x}">${x}</button>`).join("")}</div></div>`;
      sh.view(`${sleepNote()}
        <div class="vr-mind-ghostcard"><img src="${img("bosses/spectre")}" alt=""><div><span class="vr-eyebrow"><i></i>Fantasma do Recorde</span>
          <p class="vr-p">Recorde histórico: <b class="vr-gold">${G.digits} dígitos em ${G.min} min</b>. Ele corre ao seu lado em todo treino.</p>
          <button class="vr-btn ghost sm" data-act="ghost">Editar recorde</button></div></div>
        <div class="vr-tabs vr-mind-dtabs">${DISCS.map(x => `<button class="vr-tab ${x === d ? "on" : ""}" data-act="disc" data-d="${x}">${DN[x]} <small>${level(x)}</small></button>`).join("")}</div>
        <div class="vr-mind-dhead"><div class="vr-mind-league l${lg.i}"><b>${esc(lg.name)}</b><small>Nv ${level(d)}</small></div>
          <div><p class="vr-p">${DDESC[d][0]}</p><p class="vr-hint">${DDESC[d][1]}</p></div></div>
        <div class="vr-stats sm">
          <div><b data-pb>${pb ? pb.score : 0}</b><small>recorde · ${min} min</small></div>
          <div><b>${a}</b><small>média 3 últimas</small></div>
          <div><b>${gh.target || "—"}</b><small>Fantasma</small></div>
        </div>
        <div class="vr-mind-sparkrow">${spark(vals)}<span class="vr-mono">${vals.length} corrida(s) em ${min} min${lg.next ? ` · ${esc(LEAGUES[lg.i + 1])} com média ${lg.next}` : ""}</span></div>
        <div class="vr-f"><span>Tempo de memorização</span><div class="vr-tabs">${timeChip(1)}${timeChip(5)}<button class="vr-tab ${custom ? "on" : ""}" data-act="custom">${custom ? min + " min" : "Outro"}</button></div></div>
        <div class="vr-2">${extra}</div>
        <button class="vr-btn big wide" data-act="start">Entrar na arena</button>
        ${VR.Arena2 ? (() => { const nd = VR.Arena2.due().length; return `<button class="vr-btn ghost wide" data-act="arena2">Treino com tempo: nomes, rostos, textos e números${nd ? ` <span class="vr-pill gold">${nd} retenç${nd === 1 ? "ão" : "ões"}</span>` : ""}</button>`; })() : ""}
        ${recent.length ? `<h3 class="vr-h3">Últimas corridas</h3><div class="vr-list">${recent.map(r => `<div class="vr-li vr-mind-hli"><span>${U.fmtDate(r.ts)}</span><span class="vr-mono">${r.min} min</span><b>${r.score} ${UNIT[d]}</b></div>`).join("")}</div>` : ""}`,
        {
          disc: b => { disc = b.dataset.d; st().prefs.last = disc; VR.save(); home(); },
          arena2: () => VR.openPanel("arena2"),
          min: b => { const m = +b.dataset.m; Object.assign(prefs(disc), { min: m }, suggest(disc, m)); VR.save(); home(); },
          custom: async () => { const v = await askNumber("Tempo de memorização", "Minutos (1 a 60). Ex.: 22 para encarar o recorde histórico.", min); if (v) { const m = U.clamp(Math.round(v), 1, 60); Object.assign(prefs(disc), { min: m }, suggest(disc, m)); VR.save(); home(); } },
          grp: b => { prefs(disc).g = +b.dataset.g; VR.save(); home(); },
          ghost: editGhost,
          start: () => {
            const p = prefs(disc);
            sh.body.querySelectorAll("[data-set]").forEach(i => { const v = parseInt(i.value, 10); if (v > 0) p[i.dataset.set] = v; });
            if (p.n) p.n = U.clamp(p.n, 10, 1000); if (p.cols) p.cols = U.clamp(p.cols, 1, 5); if (p.rows) p.rows = U.clamp(p.rows, 1, MAX_IMG_ROWS);
            VR.save(); sh.title("Coliseu · " + DN[disc]);
            const cfg = Object.assign({}, p);
            if (disc === "numeros") runNumbers(sh, cfg, home);
            else if (disc === "palavras") runWords(sh, Object.assign(cfg, { ctx: "arena" }), home);
            else if (disc === "imagens") runImages(sh, cfg, home);
            else runCards(sh, cfg, home);
          }
        });
    };
    function editGhost() {
      const G = st().ghost;
      const s2 = VR.sheet({ title: "Recorde histórico", eyebrow: "Fantasma do Recorde", cls: "small vr-mind", body: `<p class="vr-p">O Fantasma corre no ritmo do seu melhor. Ajuste se você já fez melhor fora do jogo.</p>
        <div class="vr-2"><label class="vr-f"><span>Dígitos</span><input class="vr-in mono" inputmode="numeric" data-gd value="${G.digits}"></label><label class="vr-f"><span>Minutos</span><input class="vr-in mono" inputmode="numeric" data-gm value="${G.min}"></label></div>
        <div class="vr-row end"><button class="vr-btn ghost" data-close>Cancelar</button><button class="vr-btn" data-ok>Salvar</button></div>` });
      s2.body.querySelector("[data-ok]").onclick = () => {
        const dd = parseInt(s2.body.querySelector("[data-gd]").value, 10), mm = parseInt(s2.body.querySelector("[data-gm]").value, 10);
        if (dd > 0 && mm > 0) { G.digits = U.clamp(dd, 1, 100000); G.min = U.clamp(mm, 1, 600); VR.save(); VR.toast("Fantasma atualizado: " + G.digits + " dígitos em " + G.min + " min."); }
        s2.close(true); home();
      };
    }
    home();
    return sh;
  }
  function askNumber(title, text, cur) {
    return new Promise(res => {
      const s = VR.sheet({ title: esc(title), cls: "small vr-mind", body: `<p class="vr-p">${text}</p><input class="vr-in mono" inputmode="numeric" data-v value="${esc(cur)}"><div class="vr-row end"><button class="vr-btn ghost" data-n>Cancelar</button><button class="vr-btn" data-y>Ok</button></div>`, onClose: () => res(0) });
      const i = s.body.querySelector("[data-v]"); setTimeout(() => { i.focus(); i.select(); }, 60);
      const ok = () => { s.close(true); res(parseFloat(String(i.value).replace(",", ".")) || 0); };
      s.body.querySelector("[data-y]").onclick = ok; i.onkeydown = e => { if (e.key === "Enter") ok(); };
      s.body.querySelector("[data-n]").onclick = () => { s.close(true); res(0); };
    });
  }

  /* ======================= BOSQUE DOS SUSSURROS ======================= */
  const BMODES = [
    { id: "q", name: "2 minutos", sub: "1 coluna · 20 palavras", min: 2, cols: 1, big: true },
    { id: "m", name: "5 minutos", sub: "2 colunas · 40 palavras", min: 5, cols: 2 },
    { id: "l", name: "15 minutos", sub: "5 colunas · regra IAM", min: 15, cols: 5 }
  ];
  function openBosque() {
    const sh = sheetOf("Bosque dos Sussurros", "Palavras aleatórias", "bosque");
    const home = () => {
      RUN = null; sh.title("Bosque dos Sussurros");
      const B = st().bosque;
      sh.view(`${sleepNote()}<div class="vr-mind-forestbox">${forestSvg(B.paths)}</div>
        <div class="vr-mind-whisper"><img src="${img("pets/coruja")}" alt=""><p class="vr-say">“${B.paths ? "Cada coluna perfeita acende uma lanterna. Vamos acender mais uma?" : "Eu sussurro 20 palavras. Você guarda na ordem. Uma coluna perfeita acende a primeira lanterna."}”</p></div>
        <div class="vr-mind-modes">${BMODES.map(m => { const pb = pbOf("palavras", m.min); return `<button class="vr-mind-mode ${m.big ? "big" : ""}" data-act="go" data-m="${m.id}"><b>${m.name}</b><small>${m.sub}</small><span class="vr-mono">recorde ${pb ? pb.score : 0} · média ${avg3("palavras", m.min)}</span></button>`; }).join("")}
          <button class="vr-mind-mode" data-act="custom"><b>Personalizar</b><small>tempo e colunas</small><span class="vr-mono">${B.runs} trilha(s) percorrida(s)</span></button></div>
        <p class="vr-hint">Lista embutida: ${WORDS_ALL.length} palavras (${CONC.length} concretas, ${ABS.length} abstratas, ${VERB.length} verbos). Cada coluna sai na proporção IAM: 16 concretas, 2 abstratas, 2 verbos. Sem plural.</p>`,
        {
          go: b => { const m = BMODES.find(x => x.id === b.dataset.m); sh.title("Bosque dos Sussurros"); runWords(sh, { min: m.min, cols: m.cols, ctx: "bosque" }, home); },
          custom: async () => { const mn = await askNumber("Tempo de memorização", "Minutos (1 a 60).", 5); if (!mn) return; const c = await askNumber("Colunas de 20", "Quantas colunas (1 a 5)?", suggest("palavras", mn).cols); if (!c) return; runWords(sh, { min: U.clamp(Math.round(mn), 1, 60), cols: U.clamp(Math.round(c), 1, 5), ctx: "bosque" }, home); }
        });
    };
    home();
    return sh;
  }

  /* ======================= FORJA DOS NÚMEROS (PAO) ======================= */
  const FL = { p: "Pessoa", a: "Ação", o: "Objeto" };
  function openForja(arg) {
    const M = st(); let imported = 0;
    if (!M.paoImported) imported = importDojo();
    const sh = sheetOf("Forja dos Números", "PAO · pessoa, ação, objeto", "forja");
    let tab = "colecao", filt = "todos";
    if (imported) setTimeout(() => VR.toast(`${imported} número(s) do seu PAO do Dojo chegaram à Forja.`, "ok"), 300);
    const meter = () => { const n = forgedCount(); return `<div class="vr-mind-meter"><div class="vr-row between"><span class="vr-eyebrow"><i></i>Forjados</span><b class="vr-mono"><span data-forged>${n}</span>/100</b></div><div class="vr-bar mid"><i style="width:${n}%"></i></div></div>`; };
    const tabs = () => `<div class="vr-tabs">${[["colecao", "Coleção"], ["treinos", "Treinos"], ["major", "Tabela Major"]].map(([k, n]) => `<button class="vr-tab ${tab === k ? "on" : ""}" data-act="tab" data-t="${k}">${n}</button>`).join("")}</div>`;
    const common = { tab: b => { tab = b.dataset.t; home(); } };
    const DRILLS = { num: () => drillTyped("num"), rev: () => drillTyped("rev"), speed: () => drillSpeed(), combo: () => drillCombo() };
    function home() {
      RUN = null; sh.title("Forja dos Números");
      if (tab === "colecao") {
        const F = st().forja, weak = k => (F.miss[k] || 0) > (F.hit[k] || 0);
        const list = KEYS.filter(k => filt === "todos" || (filt === "vazios" && !forged(k)) || (filt === "fracos" && weak(k)));
        const dn = dojoCount();
        sh.view(`${meter()}${tabs()}
          <div class="vr-row between wrap"><div class="vr-tabs vr-mind-filt">${[["todos", "Todos"], ["vazios", "Não forjados"], ["fracos", "Fracos"]].map(([k, n]) => `<button class="vr-tab ${filt === k ? "on" : ""}" data-act="filt" data-f="${k}">${n}</button>`).join("")}</div>
          <span class="vr-row">${dn ? `<button class="vr-btn ghost sm" data-act="imp">Importar do Dojo (${dn})</button>` : ""}<button class="vr-btn ghost sm" data-act="implist">Importar lista PAO</button></span></div>
          <div class="vr-mind-bestiary">${list.map(k => { const e = paoGet(k), f = forged(k), s = started(k); return `<button class="vr-mind-pc ${f ? "forged" : s ? "half" : "empty"} ${weak(k) ? "weak" : ""}" data-act="edit" data-k="${k}"><b>${k}</b><span>${esc(e.p || (s ? "…" : "não forjado"))}</span>${f ? `<small>${esc(e.a)} · ${esc(e.o)}</small>` : ""}</button>`; }).join("") || `<p class="vr-empty">Nada aqui. ${filt === "fracos" ? "Faça um treino para descobrir os fracos." : ""}</p>`}</div>`,
          Object.assign({}, common, {
            filt: b => { filt = b.dataset.f; home(); },
            edit: b => editor(b.dataset.k),
            implist: () => { if (VR.Import) VR.Import.open({ pre: ["pao"] }); },
            imp: () => { const n = importDojo(true); VR.toast(n ? `${n} número(s) completados com o Dojo (só campos vazios).` : "Nada novo: o que você já forjou aqui foi mantido."); home(); }
          }));
      } else if (tab === "treinos") {
        const F = st().forja, nP = KEYS.filter(k => paoGet(k).p).length;
        const D = [
          ["num", "Número → Pessoa / Ação / Objeto", "10 rodadas digitando a imagem do número.", F.best.num],
          ["rev", "Pessoa → Número", "Veja a pessoa, digite o número.", F.best.rev],
          ["speed", "Velocidade · 60 s", "Número → escolha a pessoa. Quantas em 1 minuto?", F.best.speed],
          ["combo", "Combo PAO · 6 dígitos", "Pessoa do 1º par, ação do 2º, objeto do 3º: escreva a cena.", F.best.combo]
        ];
        sh.view(`${meter()}${tabs()}${sleepNote()}
          ${nP < 4 ? `<p class="vr-hint mid">Forje pelo menos 4 números (com pessoa) para destravar os treinos. Agora: ${nP}.</p>` : ""}
          <div class="vr-mind-drills">${D.map(([id, n, desc, best]) => `<button class="vr-mind-drill" data-act="drill" data-d="${id}" ${nP < 4 ? "disabled" : ""}><b>${n}</b><small>${desc}</small><span class="vr-pill gold">recorde ${best || 0}</span></button>`).join("")}</div>
          ${VR.Nums ? `<button class="vr-btn wide" data-act="nums">Reflexo 00–99, Mapa de calor, Flash e Cirurgia PAO</button>` : ""}
          <div class="vr-f"><span>Campo do treino “Número →”</span><div class="vr-tabs">${[["p", "Pessoa"], ["a", "Ação"], ["o", "Objeto"], ["x", "Misto"]].map(([k, n]) => `<button class="vr-tab ${(st().prefs.drillField || "p") === k ? "on" : ""}" data-act="fld" data-f="${k}">${n}</button>`).join("")}</div></div>`,
          Object.assign({}, common, {
            fld: b => { st().prefs.drillField = b.dataset.f; VR.save(); home(); },
            drill: b => DRILLS[b.dataset.d](),
            nums: () => VR.openPanel("numeros")
          }));
      } else {
        sh.view(`${meter()}${tabs()}
          <p class="vr-p">Sistema Major: cada algarismo vira um som de consoante. Vogais, h, w e y não contam. Ajuda a inventar a pessoa ou o objeto de um número.</p>
          <div class="vr-mind-major">${MAJOR.map(([d, s, ex]) => `<div><b>${d}</b><span>${esc(s)}</span><small>${esc(ex)}</small></div>`).join("")}</div>
          <p class="vr-hint">Exemplo: 34 = m + r → <b>mar</b>, <b>Mário</b>, <b>muro</b>. 91 = p + t → <b>pato</b>, <b>bota</b>. No editor de cada número aparecem sugestões tiradas da lista do Bosque.</p>`, common);
      }
    }
    function editor(k) {
      k = pad(k); sh.title("Forja dos Números");
      const e = paoGet(k), sug = majorSuggest(k), F = st().forja;
      const snd = MAJOR[+k[0]][1].split(",")[0] + " + " + MAJOR[+k[1]][1].split(",")[0];
      const prev = pad((+k + 99) % 100), next = pad((+k + 1) % 100);
      sh.view(`<div class="vr-mind-ed"><div class="vr-mind-ednum ${forged(k) ? "forged" : ""}"><b>${k}</b><small>${forged(k) ? "forjado" : "na bigorna"}</small></div>
          <div>${["p", "a", "o"].map(f => `<label class="vr-f"><span>${FL[f]}</span><input class="vr-in" data-f="${f}" maxlength="60" autocomplete="off" value="${esc(e[f])}" placeholder="${f === "p" ? "Ex.: Mário" : f === "a" ? "Ex.: mergulhando" : "Ex.: muro"}"></label>`).join("")}</div></div>
        <p class="vr-hint bad" data-coll></p>
        <p class="vr-mono">Major ${k}: ${esc(snd)}${F.hit[k] || F.miss[k] ? ` · treinos: ${F.hit[k] || 0} certo(s), ${F.miss[k] || 0} erro(s)` : ""}</p>
        ${sug.length ? `<div class="vr-mind-chips">${sug.map(w => `<button class="vr-chip" data-act="sug" data-w="${esc(w)}">${esc(w)}</button>`).join("")}</div><p class="vr-hint">Toque numa sugestão para pôr no primeiro campo vazio.</p>` : ""}
        <div class="vr-row between"><button class="vr-btn ghost sm" data-act="nav" data-k="${prev}">‹ ${prev}</button><button class="vr-btn ghost sm" data-act="back">Coleção</button><button class="vr-btn ghost sm" data-act="nav" data-k="${next}">${next} ›</button></div>
        <button class="vr-btn wide" data-act="save">Forjar e ir ao ${next}</button>`,
        { nav: b => { save(true); editor(b.dataset.k); }, back: () => { save(true); home(); }, save: () => { save(); editor(next); },
          sug: b => { const i = [...sh.body.querySelectorAll("[data-f]")].find(x => !x.value.trim()) || sh.body.querySelector('[data-f="o"]'); i.value = b.dataset.w; i.dispatchEvent(new Event("input")); } });
      const coll = () => {
        const out = [];
        sh.body.querySelectorAll("[data-f]").forEach(i => { const v = U.norm(i.value); if (v.length < 2) return; const o = KEYS.find(x => x !== k && U.norm(paoGet(x)[i.dataset.f]) === v); if (o) out.push(`${FL[i.dataset.f]} igual ao ${o}`); });
        sh.body.querySelector("[data-coll]").textContent = out.length ? "Atenção: " + out.join(" · ") + ". Imagens repetidas se confundem." : "";
      };
      sh.body.querySelectorAll("[data-f]").forEach(i => { i.addEventListener("input", coll); i.addEventListener("keydown", ev => { if (ev.key === "Enter") { ev.preventDefault(); const nx = i.closest("label").nextElementSibling; if (nx && nx.querySelector("input")) nx.querySelector("input").focus(); else sh.acts.save(); } }); });
      coll();
      function save(quiet) {
        const v = {}; sh.body.querySelectorAll("[data-f]").forEach(i => { v[i.dataset.f] = i.value.trim().slice(0, 60); });
        const cur = paoGet(k); if (v.p === cur.p && v.a === cur.a && v.o === cur.o) return;
        const was = forged(k);
        if (v.p || v.a || v.o) st().pao[k] = v; else delete st().pao[k];
        VR.save();
        if (!was && forged(k)) { VR.sfx("golpe"); if (!quiet) VR.toast(`<b>${k}</b> forjado: ${esc(v.p)} · ${esc(v.a)} · ${esc(v.o)}.`, "ok"); }
        checkAll();
      }
    }
    function checkAll() {
      const F = st().forja;
      if (forgedCount() === 100 && !F.celebrated) { F.celebrated = true; VR.save(); VR.emit("mind:record", { mode: "pao-100", score: 100 }); VR.celebrate("Forja completa", "Os <b>100 números</b> têm pessoa, ação e objeto. Qualquer número agora vira uma cena. Próximo passo: o treino de velocidade."); }
    }
    /* ---- treinos ---- */
    function drillEnd(id, ok, total, xp, txt) {
      const F = st().forja; F.runs++;
      const isBest = ok > (F.best[id] || 0); if (isBest) F.best[id] = ok;
      let res = null; if (ok > 0 && VR.reward) res = VR.reward({ area: "mente", kind: "pao", txt: "Forja · " + txt + ": " + ok + " certo(s)", xp, gold: Math.round(xp / 4), units: { correct: ok } });
      VR.save(); VR.emit("mind:train", { mode: "pao-" + id, score: ok });
      if (isBest && ok) VR.emit("mind:record", { mode: "pao-" + id, score: ok });
      VR.sfx(ok > 0 ? "ok" : "erro");
      sh.view(`<div class="vr-result ${ok ? "ok" : "miss"} vr-mind-res"><div class="vr-res-ic">${isBest && ok ? "★" : ok ? "✦" : "·"}</div><h3><span class="vr-mind-big" data-score>${ok}</span>${total ? " / " + total : ""}</h3>
        <p>${esc(txt)}${isBest && ok ? ` · <b class="vr-gold">novo recorde</b>` : ` · recorde ${F.best[id] || 0}`}</p>
        ${res ? `<span class="vr-chip">${res.locked ? "Depois do horário de sono nada dá XP" : "+" + res.xp + " XP"}</span>` : ""}</div>
        <div class="vr-row end wrap"><button class="vr-btn ghost" data-act="back">Treinos</button><button class="vr-btn" data-act="again">De novo</button></div>`,
        { back: () => { tab = "treinos"; home(); }, again: () => DRILLS[id]() });
    }
    const mark = (k, ok) => { const F = st().forja; if (ok) F.hit[k] = (F.hit[k] || 0) + 1; else F.miss[k] = (F.miss[k] || 0) + 1; };
    const okAns = (g, a) => { const G = U.norm(g), A = U.norm(a); return !!G && !!A && (G === A || U.similar(g, a) >= 0.75); };
    function drillTyped(kind) {
      const fsel = st().prefs.drillField || "p";
      const pool = KEYS.filter(k => { const e = paoGet(k); return kind === "rev" ? e.p : fsel === "x" ? (e.p || e.a || e.o) : e[fsel]; });
      if (pool.length < 4) { VR.toast("Forje pelo menos 4 números primeiro.", "warn"); return; }
      let rounds = []; while (rounds.length < 10) rounds = rounds.concat(U.shuffle(pool)); rounds = rounds.slice(0, 10);
      let i = 0, ok = 0, answered = false;
      RUN = { sh, disc: "pao", kind, rounds, phase: "drill" };
      sh.title(kind === "rev" ? "Pessoa → Número" : "Número → " + (fsel === "x" ? "imagem" : FL[fsel]));
      const q = () => {
        const k = rounds[i], e = paoGet(k);
        const f = kind === "rev" ? "k" : fsel === "x" ? U.pick(["p", "a", "o"].filter(x => e[x])) : fsel;
        RUN.cur = { k, f, ans: f === "k" ? k : e[f] }; answered = false;
        sh.view(`<div class="vr-row between"><span class="vr-mono">Rodada ${i + 1}/10</span><span class="vr-mono">${ok} certo(s)</span></div>
          <div class="vr-mind-q">${kind === "rev" ? `<small>Pessoa</small><b class="txt">${esc(e.p)}</b>` : `<small>${FL[f]} do</small><b>${k}</b>`}</div>
          <input class="vr-in ${kind === "rev" ? "mono" : ""}" data-ans ${kind === "rev" ? 'inputmode="numeric" maxlength="2"' : ""} autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="${kind === "rev" ? "00" : FL[f] + "…"}">
          <p class="vr-hint" data-fb></p>
          <div class="vr-row end"><button class="vr-btn" data-act="ok">Responder</button></div>`, { ok: submit });
        const inp = sh.body.querySelector("[data-ans]"); setTimeout(() => inp.focus(), 50);
        inp.addEventListener("keydown", ev => { if (ev.key === "Enter") { ev.preventDefault(); submit(); } });
      };
      function submit() {
        if (answered) { i++; if (i >= 10) return drillEnd(kind, ok, 10, 10, kind === "rev" ? "Pessoa → Número" : "Número → imagem"); return q(); }
        const inp = sh.body.querySelector("[data-ans]"), c = RUN.cur;
        const good = c.f === "k" ? inp.value.replace(/\D/g, "").length > 0 && pad(inp.value) === c.k : okAns(inp.value, c.ans);
        if (good) ok++; mark(c.k, good); answered = true;
        const fb = sh.body.querySelector("[data-fb]"); fb.className = "vr-hint " + (good ? "ok" : "bad");
        const e = paoGet(c.k);
        fb.innerHTML = (good ? "Certo. " : "Era: ") + `<b>${esc(c.ans)}</b> · ${c.k}: ${esc([e.p, e.a, e.o].filter(Boolean).join(" · "))}`;
        sh.body.querySelector('[data-act="ok"]').textContent = i >= 9 ? "Ver resultado" : "Próxima";
        VR.sfx(good ? "click" : "erro"); if (!good) VR.buzz(30);
      }
      q();
    }
    function drillSpeed() {
      const pool = KEYS.filter(k => paoGet(k).p);
      if (pool.length < 4) { VR.toast("Forje pelo menos 4 pessoas primeiro.", "warn"); return; }
      let ok = 0, miss = 0, k = null, lock = false;
      RUN = { sh, disc: "pao", kind: "speed", phase: "drill" };
      const me = RUN;
      sh.title("Treino de velocidade");
      sh.view(`<div class="vr-row between"><span class="vr-timer" data-t>1:00</span><span class="vr-mono"><b data-ok>0</b> certo(s) · <span data-miss>0</span> erro(s)</span></div>
        <div class="vr-mind-q"><small>Quem é o</small><b data-k>--</b></div><div class="vr-mind-opts" data-opts></div>`, {
        opt: b => {
          if (lock || RUN !== me) return; lock = true;
          const good = b.dataset.k === k; mark(k, good); if (good) ok++; else { miss++; VR.buzz(25); }
          b.classList.add(good ? "ok" : "bad"); sh.body.querySelector("[data-ok]").textContent = ok; sh.body.querySelector("[data-miss]").textContent = miss;
          setTimeout(next, good ? 120 : 380);
        }
      });
      function next() {
        if (RUN !== me || me.phase !== "drill") return;
        lock = false;
        k = U.pick(pool); me.cur = { k, ans: paoGet(k).p };
        const opts = U.shuffle([k].concat(U.shuffle(pool.filter(x => x !== k && U.norm(paoGet(x).p) !== U.norm(paoGet(k).p))).slice(0, 3)));
        sh.body.querySelector("[data-k]").textContent = k;
        sh.body.querySelector("[data-opts]").innerHTML = opts.map(x => `<button class="vr-btn ghost" data-act="opt" data-k="${x}">${esc(paoGet(x).p)}</button>`).join("");
      }
      next();
      countdown(sh, 60, l => tick(sh, l, 60), () => { if (RUN === me) { me.phase = "done"; drillEnd("speed", ok, 0, 12, "Velocidade 60 s"); } });
    }
    function drillCombo() {
      const has = f => KEYS.filter(k => paoGet(k)[f]);
      const P = has("p"), A = has("a"), O = has("o");
      if (!P.length || !A.length || !O.length) { VR.toast("O combo precisa de pessoas, ações e objetos forjados.", "warn"); return; }
      let r = 0, ok = 0, answered = false; const R = 3;
      RUN = { sh, disc: "pao", kind: "combo", phase: "drill" };
      sh.title("Combo PAO");
      const q = () => {
        const c = { k1: U.pick(P), k2: U.pick(A), k3: U.pick(O) }; c.p = paoGet(c.k1).p; c.a = paoGet(c.k2).a; c.o = paoGet(c.k3).o; RUN.cur = c; answered = false;
        sh.view(`<div class="vr-row between"><span class="vr-mono">Cena ${r + 1}/${R}</span><span class="vr-mono">${ok}/${R * 3} elementos</span></div>
          <div class="vr-mind-q"><small>Monte a cena</small><b class="combo">${c.k1}<i>${c.k2}</i>${c.k3}</b></div>
          <p class="vr-hint">Pessoa do <b>${c.k1}</b> + ação do <b>${c.k2}</b> + objeto do <b>${c.k3}</b>. Escreva a cena numa frase.</p>
          <textarea class="vr-in" rows="3" data-scene placeholder="Ex.: Mário mergulhando num muro"></textarea>
          <div data-fb></div>
          <div class="vr-row end"><button class="vr-btn" data-act="ok">Conferir cena</button></div>`, { ok: submit });
        setTimeout(() => { const t = sh.body.querySelector("[data-scene]"); if (t) t.focus(); }, 50);
      };
      function submit() {
        if (answered) { r++; if (r >= R) return drillEnd("combo", ok, R * 3, 12, "Combo PAO"); return q(); }
        const c = RUN.cur, sc = sh.body.querySelector("[data-scene]").value, N = " " + U.norm(sc) + " ";
        const found = f => { const v = U.norm(c[f]); return !!v && (N.includes(" " + v + " ") || U.similar(sc, c[f]) >= 0.6); };
        const res = { p: found("p"), a: found("a"), o: found("o") };
        ["p", "a", "o"].forEach(f => { if (res[f]) ok++; mark(f === "p" ? c.k1 : f === "a" ? c.k2 : c.k3, res[f]); });
        answered = true;
        sh.body.querySelector("[data-fb]").innerHTML = `<div class="vr-mind-trio">${["p", "a", "o"].map(f => `<div class="${res[f] ? "ok" : "bad"}"><small>${FL[f]} · ${f === "p" ? c.k1 : f === "a" ? c.k2 : c.k3}</small><b>${esc(c[f])}</b></div>`).join("")}</div>`;
        sh.body.querySelector('[data-act="ok"]').textContent = r >= R - 1 ? "Ver resultado" : "Próxima cena";
      }
      q();
    }
    if (arg && arg.edit) editor(arg.edit); else if (arg && arg.tab) { tab = arg.tab; home(); } else home();
    return sh;
  }

  /* ======================= AQUECIMENTO (2 min: 10 dígitos + 10 palavras) ======================= */
  function warmup() {
    const sh = VR.sheet({ title: "Aquecimento", eyebrow: "2 minutos · 10 dígitos + 10 palavras", cls: "vr-mind" + (reduce() ? " vr-mind-reduce" : ""), onClose: () => { if (RUN && RUN.sh === sh) RUN = null; } });
    sh.el.dataset.mind = "warmup"; sh.acts = {};
    sh.body.addEventListener("click", e => { const b = e.target.closest("[data-act]"); if (b && sh.acts[b.dataset.act]) sh.acts[b.dataset.act](b); });
    const digits = Array.from({ length: 10 }, () => Math.floor(Math.random() * 10)).join("");
    const words = genWords(1)[0].slice(0, 10);
    RUN = { sh, disc: "aquecimento", phase: "mem", digits, words, t0: Date.now() };
    sh.set(`<div class="vr-mind-memhead"><div><span class="vr-eyebrow"><i></i>Memorize · 60 s</span><b>Dígitos e palavras, na ordem</b></div><span class="vr-timer" data-t>1:00</span></div>
      <div class="vr-mind-wdig">${digits.match(/../g).map(p => `<span>${p}</span>`).join("")}</div>
      <ol class="vr-mind-words two">${words.map((w, i) => `<li><small>${i + 1}</small><b>${esc(w)}</b></li>`).join("")}</ol>
      <div class="vr-row end"><button class="vr-btn" data-act="go">Pronto</button></div>`);
    sh.acts.go = () => recall();
    const cd = countdown(sh, 60, l => tick(sh, l, 60), () => recall());
    function recall() {
      if (!RUN || RUN.sh !== sh || RUN.phase !== "mem") return; cd.stop(); RUN.phase = "recall";
      sh.set(`<div class="vr-mind-memhead"><div><span class="vr-eyebrow"><i></i>Recorde</span><b>Escreva o que lembrar</b></div></div>
        <label class="vr-f"><span>10 dígitos</span><input class="vr-in mono" inputmode="numeric" maxlength="10" autocomplete="off" data-dg></label>
        <div class="vr-mind-win two">${words.map((_, i) => `<label><small>${i + 1}</small><input class="vr-in" data-w="${i}" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="next"></label>`).join("")}</div>
        <div class="vr-row end"><button class="vr-btn" data-act="chk">Conferir</button></div>`);
      sh.acts.chk = check;
      const d = sh.body.querySelector("[data-dg]"); setTimeout(() => d.focus(), 50);
      d.addEventListener("input", () => { d.value = d.value.replace(/\D/g, ""); if (d.value.length >= 10) sh.body.querySelector("[data-w]").focus(); });
      sh.body.querySelectorAll("[data-w]").forEach(i => i.addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); focusNext(i, "[data-w]"); } }));
    }
    function check() {
      const g = sh.body.querySelector("[data-dg]").value.replace(/\D/g, "");
      const okD = digits.split("").filter((x, i) => g[i] === x).length;
      const gw = [...sh.body.querySelectorAll("[data-w]")].map(i => i.value);
      const okW = words.filter((w, i) => gw[i] && wordEq(gw[i], w)).length;
      RUN.phase = "done";
      const W = st().warm; W.n++; W.last = U.dk();
      let res = null; if (okD + okW > 0 && VR.reward) res = VR.reward({ area: "mente", kind: "aquecimento", txt: `Aquecimento: ${okD}/10 dígitos, ${okW}/10 palavras`, xp: 10, gold: 2, units: { digits: okD, words: okW } });
      VR.save(); VR.emit("mind:train", { mode: "aquecimento", score: okD + okW });
      VR.sfx(okD + okW >= 10 ? "ok" : "click");
      sh.set(`<div class="vr-result ${okD + okW ? "ok" : "miss"} vr-mind-res"><div class="vr-res-ic">✦</div><h3><span class="vr-mind-big" data-score>${okD + okW}</span> / 20</h3>
        <p>Dígitos ${okD}/10 · palavras ${okW}/10. ${okD + okW >= 16 ? "Mente quente. Agora, a tarefa de verdade." : "Aquecido. A memória acorda fazendo."}</p>
        ${res ? `<span class="vr-chip">${res.locked ? "Depois do horário de sono nada dá XP" : "+" + res.xp + " XP"}</span>` : ""}</div>
        <div class="vr-mind-wdig res">${digits.split("").map((x, i) => `<span class="${g[i] === x ? "ok" : "bad"}">${x}</span>`).join("")}</div>
        <ol class="vr-mind-words two res">${words.map((w, i) => `<li class="${gw[i] && wordEq(gw[i], w) ? "ok" : "bad"}"><small>${i + 1}</small><b>${esc(w)}</b></li>`).join("")}</ol>
        <div class="vr-row end"><button class="vr-btn ghost" data-act="arena">Coliseu</button><button class="vr-btn" data-close>Fechar</button></div>`);
      sh.acts.arena = () => VR.openPanel("arena");
    }
    return sh;
  }

  /* ======================= API pública ======================= */
  function bests() {
    const M = st(), out = { historic: { digits: M.ghost.digits, min: M.ghost.min } };
    DISCS.forEach(d => {
      const byMin = {}; Object.keys(M.pb).filter(k => k.startsWith(d + ":")).forEach(k => { byMin[k.split(":")[1]] = M.pb[k]; });
      const all = M.hist[d], best = Object.values(byMin).reduce((a, p) => Math.max(a, p.score), 0), l3 = all.slice(-3);
      out[d] = { best, byMin, avg3: l3.length ? Math.round(10 * l3.reduce((a, r) => a + r.score, 0) / l3.length) / 10 : 0, runs: all.length, level: level(d) };
    });
    out.pao = { forged: forgedCount(), speed: M.forja.best.speed || 0 };
    out.bosque = { paths: M.bosque.paths };
    return out;
  }
  VR.Mind = {
    warmup,
    pao: k => paoGet(k),
    paoList: () => KEYS.filter(started).map(k => Object.assign({ k }, paoGet(k))),
    bests,
    importDojo: () => importDojo(true),
    major: majorCode,
    words: () => ({ total: WORDS_ALL.length, concrete: CONC.length, abstract: ABS.length, verbs: VERB.length }),
    _run: () => RUN,
    _score: iamScore
  };

  /* ======================= registros ======================= */
  VR.registerPanel("arena", { title: "Coliseu", desc: "Números, palavras, imagens e cartas contra o Fantasma do Recorde", icon: "crystal", group: "mente", open: a => openArena(a) });
  VR.registerPanel("bosque", { title: "Bosque dos Sussurros", desc: "Palavras aleatórias em colunas de 20 · 2 min", icon: "clover", group: "mente", open: a => openBosque(a) });
  VR.registerPanel("forja", { title: "Forja dos Números", desc: "Seu PAO 00–99: coleção e treinos", icon: "bolt", group: "mente", open: a => openForja(a) });
  VR.registerPanel("aquecimento", { title: "Aquecimento", desc: "2 min: 10 dígitos + 10 palavras", icon: "boost", group: "mente", open: () => warmup() });
  VR.registerStation({ id: "arena", name: "Coliseu", tile: "statue_sword", desc: "Arena de memorização", panel: "arena", atrio: true, roam: true });
  VR.registerStation({ id: "bosque", name: "Bosque dos Sussurros", tile: "tree0", desc: "Palavras aleatórias", panel: "bosque", atrio: true, kingdoms: [6] });
  VR.registerStation({ id: "forja", name: "Forja dos Números", tile: "altar_dark", desc: "PAO 00–99", panel: "forja", atrio: true, kingdoms: [7] });
})(window.VR);
