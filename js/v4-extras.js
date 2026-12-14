/* ==========================================================================
   Dojo da Memória v4 — Progresso, Treino do Dia, Revisão Espaçada,
   Palavras Aleatórias e Lembrete de Backup
   (carregado depois dos módulos v3; só estende, não reescreve)
   ========================================================================== */

/* ================= EXTENSÕES DO STORE ================= */
(() => {
  const s = () => Store.s;
  const DAY = 86400000;

  const dayKey = ts => {
    const d = new Date(ts);
    return d.getFullYear() + "-" + U.pad(d.getMonth() + 1) + "-" + U.pad(d.getDate());
  };

  // Campos novos (migração silenciosa de dados antigos)
  if (!s().activity) {
    s().activity = {};
    (s().sessions || []).forEach(x => { const k = dayKey(x.ts); s().activity[k] = (s().activity[k] || 0) + 1; });
  }
  if (!s().records) s().records = {};
  if (s().records.wordsBest === undefined) s().records.wordsBest = 0;
  if (s().settings.dailyGoal === undefined) s().settings.dailyGoal = 3;
  if (s().settings.lastBackup === undefined) s().settings.lastBackup = null;
  Store.save();

  // logSession: histórico maior + atividade diária + revisão espaçada dos textos
  Store.logSession = (type, data = {}) => {
    const st = s();
    st.sessions.push({ type, ts: Date.now(), ...data });
    if (st.sessions.length > 1500) st.sessions.shift();
    const k = dayKey(Date.now());
    st.activity[k] = (st.activity[k] || 0) + 1;
    if (type === "reading" && data.itemId && typeof data.score === "number") Store.scheduleReview(data.itemId, data.score);
    Store.save();
  };

  /* Revisão espaçada (estilo SM-2 simplificado):
     nota ≥ 85% → intervalo cresce (1 → 2 → 5 → 12 → 28 dias...)
     60–84%    → intervalo encolhe
     < 60%     → volta para amanhã */
  Store.scheduleReview = (itemId, score) => {
    const it = s().library.find(x => x.id === itemId);
    if (!it) return;
    const r = it.srs || { interval: 0, reps: 0, due: 0 };
    if (score >= 85) { r.interval = r.interval ? Math.round(r.interval * 2.3) : 1; r.reps++; }
    else if (score >= 60) r.interval = Math.max(1, Math.round((r.interval || 1) * 0.5));
    else { r.interval = 1; r.reps = 0; }
    r.due = Date.now() + r.interval * DAY;
    r.lastScore = score;
    it.srs = r;
  };
  Store.dueTexts = () => s().library.filter(it => it.srs && it.srs.due <= Date.now());

  Store.dayKey = dayKey;
  Store.todayCount = () => s().activity[dayKey(Date.now())] || 0;
  Store.streak = () => {
    const a = s().activity; let n = 0; const d = new Date();
    if (!a[dayKey(d)]) d.setDate(d.getDate() - 1);
    while (a[dayKey(d)]) { n++; d.setDate(d.getDate() - 1); }
    return n;
  };
  Store.bestStreak = () => {
    const keys = Object.keys(s().activity).sort(); let best = 0, run = 0, prev = null;
    keys.forEach(k => {
      const t = new Date(k + "T12:00:00").getTime();
      run = prev && Math.round((t - prev) / DAY) === 1 ? run + 1 : 1;
      best = Math.max(best, run); prev = t;
    });
    return best;
  };

  // Marca a data do backup sempre que o JSON é exportado
  const origExport = Store.exportJSON;
  Store.exportJSON = () => { s().settings.lastBackup = Date.now(); Store.save(); return origExport(); };
})();

/* ================= GRÁFICO DE LINHA SVG (sem dependências) ================= */
window.MiniChart = {
  // pts: [{x: label, y: number, tip: string}]
  line(pts, { height = 200, fmt = v => v, invertHint = "" } = {}) {
    if (pts.length < 2) return `<div class="v4-empty">Faça pelo menos 2 sessões para ver a evolução.</div>`;
    const W = 640, H = height, L = 46, R = 12, T = 14, B = 26;
    const ys = pts.map(p => p.y);
    let lo = Math.min(...ys), hi = Math.max(...ys);
    if (lo === hi) { lo -= 1; hi += 1; }
    const pad = (hi - lo) * 0.12; lo = Math.max(0, lo - pad); hi += pad;
    const X = i => L + (i * (W - L - R)) / (pts.length - 1);
    const Y = v => T + (1 - (v - lo) / (hi - lo)) * (H - T - B);
    const ticks = [lo, (lo + hi) / 2, hi];
    const path = pts.map((p, i) => (i ? "L" : "M") + X(i).toFixed(1) + " " + Y(p.y).toFixed(1)).join(" ");
    const last = pts[pts.length - 1];
    return `
      <div class="v4-chart">
        <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Gráfico de evolução">
          ${ticks.map(t => `<line x1="${L}" x2="${W - R}" y1="${Y(t)}" y2="${Y(t)}" class="v4-grid"/>
            <text x="${L - 8}" y="${Y(t) + 4}" text-anchor="end" class="v4-axis">${U.esc(fmt(t))}</text>`).join("")}
          <text x="${L}" y="${H - 6}" class="v4-axis">${U.esc(pts[0].x)}</text>
          <text x="${W - R}" y="${H - 6}" text-anchor="end" class="v4-axis">${U.esc(last.x)}</text>
          <path d="${path}" class="v4-line"/>
          ${pts.map((p, i) => `<circle cx="${X(i)}" cy="${Y(p.y)}" r="4" class="v4-dot"/>
            <rect x="${X(i) - (W - L - R) / (pts.length - 1) / 2}" y="${T}" width="${(W - L - R) / (pts.length - 1)}" height="${H - T - B}" class="v4-hit" data-tip="${U.esc(p.tip)}"/>`).join("")}
        </svg>
        <div class="v4-tip" hidden></div>
        ${invertHint ? `<div class="subtle" style="font-size:12px;margin-top:4px">${invertHint}</div>` : ""}
      </div>`;
  },
  bind(root) {
    U.$$(".v4-chart", root).forEach(ch => {
      const tip = ch.querySelector(".v4-tip");
      ch.querySelectorAll(".v4-hit").forEach(h => {
        const show = () => {
          tip.textContent = h.dataset.tip; tip.hidden = false;
          const r = h.getBoundingClientRect(), cr = ch.getBoundingClientRect();
          tip.style.left = Math.min(cr.width - 160, Math.max(0, r.left - cr.left + r.width / 2 - 80)) + "px";
        };
        h.addEventListener("mouseenter", show);
        h.addEventListener("click", show);
        h.addEventListener("mouseleave", () => (tip.hidden = true));
      });
    });
  }
};

/* ================= TELA INICIAL: TREINO DO DIA + SEQUÊNCIA ================= */
(() => {
  const origRender = Views.home.render;

  function plan() {
    const items = [];
    const measured = Store.codes.filter(c => Store.codeMedian(c) != null);
    if (measured.length < 20) {
      items.push({ icon: "timer", title: "Medir latência 00–99", desc: `${measured.length} de 100 códigos medidos. Uma varredura completa cria seu mapa de calor.`, go: ["numbers", { tab: "lat" }] });
    } else {
      const slow = Store.slowCodes(10).map(x => x.c);
      const overdue = Store.overdueCodes().length;
      items.push({ icon: "flame", title: "Atacar os 10 códigos mais lentos", desc: `${slow.join(" · ")}${overdue ? ` — e ${overdue} códigos parados há ${Store.s.settings.restHours}h+` : ""}`, go: ["numbers", { codes: slow }] });
    }
    const p = Store.nextPalace();
    if (p) {
      const ready = Store.palaceReady(p);
      items.push({ icon: "compass", title: `Saltos RAM — ${p.name}`, desc: ready ? "Palácio livre no rodízio. Aqueça o mapa espacial antes de colocar dados." : `Em descanso (${U.fmtH(Store.palaceRestLeft(p))} restantes). Saltos de navegação não gastam o palácio.`, go: ["palaces", { tab: "ram", palaceId: p.id }] });
    }
    const due = Store.dueTexts();
    if (due.length) {
      items.push({ icon: "book-open-check", title: `Revisar: ${due[0].title}`, desc: due.length > 1 ? `+${due.length - 1} outros textos com revisão vencida.` : "Revisão espaçada vencida — recall agora fixa por mais tempo.", go: ["reading", { itemId: due[0].id }] });
    } else {
      items.push({ icon: "list-ordered", title: "Palavras aleatórias", desc: `Recorde atual: ${Store.s.records.wordsBest || 0} palavras. Use um palácio e tente bater.`, go: ["words", {}] });
    }
    return items;
  }

  Views.home.render = function (el) {
    origRender.call(this, el);
    const streak = Store.streak(), today = Store.todayCount(), goal = Store.s.settings.dailyGoal || 3;
    const pct = Math.min(100, Math.round((today / goal) * 100));
    const lb = Store.s.settings.lastBackup;
    const needBackup = Store.s.sessions.length >= 5 && (!lb || U.hoursAgo(lb) > 24 * 7);

    const block = document.createElement("div");
    block.innerHTML = `
      ${needBackup ? `
        <div class="v4-banner">
          <i data-lucide="shield-alert"></i>
          <div style="flex:1"><b>Faça um backup do seu progresso.</b>
            <div class="muted" style="font-size:13px">${lb ? `Último backup há ${U.fmtH(U.hoursAgo(lb))}.` : "Você ainda não fez nenhum backup."} Os dados ficam só neste aparelho — se o app for desinstalado, eles somem.</div></div>
          <button class="btn btn-sm" id="v4Backup"><i data-lucide="download"></i> Baixar backup</button>
        </div>` : ""}

      <div class="card v4-today">
        <div class="between" style="align-items:flex-start;gap:16px;flex-wrap:wrap">
          <div>
            <div class="card-title" style="margin:0">Treino do dia</div>
            <div class="muted" style="font-size:13.5px">Sugestões montadas a partir dos seus próprios dados.</div>
          </div>
          <div class="v4-streak" title="Dias seguidos treinando">
            <i data-lucide="flame"></i><b>${streak}</b><span>${streak === 1 ? "dia" : "dias"} seguidos</span>
          </div>
        </div>
        <div class="v4-goal">
          <div class="v4-goal-bar"><div style="width:${pct}%"></div></div>
          <span class="subtle mono" style="font-size:12px">${today}/${goal} sessões hoje</span>
        </div>
        <div class="v4-plan">
          ${plan().map((it, i) => `
            <button class="v4-plan-item" data-plan="${i}" style="--pc:var(${{ numbers: "--c-num", palaces: "--c-pal", reading: "--c-read", words: "--c-words" }[it.go[0]] || "--primary"})">
              <span class="v4-plan-n">${i + 1}</span>
              <span style="flex:1;min-width:0">
                <b>${U.esc(it.title)}</b>
                <span class="muted">${U.esc(it.desc)}</span>
              </span>
              <i data-lucide="chevron-right"></i>
            </button>`).join("")}
        </div>
      </div>`;

    const head = U.$(".page-head", el);
    const hr = new Date().getHours();
    const h1 = U.$("h1", head);
    if (h1) h1.textContent = hr < 5 ? "Boa madrugada!" : hr < 12 ? "Bom dia!" : hr < 18 ? "Boa tarde!" : "Boa noite!";
    const sub = U.$("p", head);
    if (sub) sub.textContent = streak ? `Você está há ${streak} ${streak === 1 ? "dia" : "dias"} sem quebrar a sequência. Bora manter.` : "Comece pelo treino do dia abaixo — uma atividade por vez.";
    head.after(...block.children);
    const items = plan();
    U.$$("[data-plan]", el).forEach(b => b.onclick = () => App.go(...items[+b.dataset.plan].go));
    const bk = U.$("#v4Backup", el);
    if (bk) bk.onclick = () => {
      U.download(`dojo-memoria-backup-${new Date().toISOString().slice(0, 10)}.json`, Store.exportJSON(), "application/json");
      U.toast("Backup baixado! Guarde no Drive ou no PC.");
      App.go("home");
    };

    // Atalhos extras no grid de ações
    const grid = U.$(".grid.grid-2", el);
    if (grid) {
      grid.classList.add("v4-actions");
      grid.insertAdjacentHTML("beforebegin", `<div class="v4-section-label">Todos os treinos</div>`);
      grid.insertAdjacentHTML("beforeend", `
        <button class="action-card" data-goto="words">
          <div class="action-icon"><i data-lucide="list-ordered"></i></div>
          <h3>Palavras Aleatórias</h3>
          <p>Modalidade de campeonato: memorize uma lista de palavras concretas no palácio e devolva na ordem.</p>
        </button>
        <button class="action-card" data-goto="progress">
          <div class="action-icon"><i data-lucide="trending-up"></i></div>
          <h3>Meu Progresso</h3>
          <p>Sequência de dias, calendário de treino e a evolução da sua latência e dos recordes.</p>
        </button>`);
      U.$$("[data-goto]", grid).forEach(b => b.onclick = () => App.go(b.dataset.goto));
    }
    U.icons();
  };
})();

/* ================= TELA: PROGRESSO ================= */
Views.progress = {
  render(el) {
    const st = Store.s;
    const ses = st.sessions;
    const names = { latency: "Latência", flash: "Flash", ml80: "80 Dígitos", stress6: "Bateria 6 díg.", palace: "Saltos RAM", director: "Diretor de Cena", reading: "Textos", abstract: "Abstração", words: "Palavras" };
    const last30 = ses.filter(x => U.hoursAgo(x.ts) <= 24 * 30);
    const days30 = new Set(last30.map(x => Store.dayKey(x.ts))).size;
    const fmtDate = ts => new Date(ts).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });

    // Calendário (últimas 18 semanas)
    const weeks = 18, cells = [];
    const end = new Date(); end.setHours(12, 0, 0, 0);
    const start = new Date(end); start.setDate(start.getDate() - (weeks * 7 - 1) - end.getDay());
    for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
      const k = Store.dayKey(d.getTime()), n = st.activity[k] || 0;
      const lvl = n === 0 ? 0 : n === 1 ? 1 : n <= 3 ? 2 : n <= 5 ? 3 : 4;
      cells.push(`<i class="v4-cal l${lvl}" title="${d.toLocaleDateString("pt-BR")}: ${n} ${n === 1 ? "sessão" : "sessões"}"></i>`);
    }

    const lat = ses.filter(x => x.type === "latency" && x.medianMs > 0).slice(-30)
      .map(x => ({ x: fmtDate(x.ts), y: x.medianMs, tip: `${fmtDate(x.ts)} · mediana ${U.ms(x.medianMs)} · ${Math.round((x.acc || 0) * 100)}% acerto` }));
    const ml = ses.filter(x => x.type === "ml80").slice(-30)
      .map(x => ({ x: fmtDate(x.ts), y: x.score, tip: `${fmtDate(x.ts)} · ${x.score}/${x.total} dígitos em ${x.timeSec}s` }));
    const wd = ses.filter(x => x.type === "words").slice(-30)
      .map(x => ({ x: fmtDate(x.ts), y: x.score, tip: `${fmtDate(x.ts)} · ${x.score}/${x.count} palavras` }));

    const counts = {};
    ses.forEach(x => (counts[x.type] = (counts[x.type] || 0) + 1));
    const maxC = Math.max(1, ...Object.values(counts));

    const describe = x => {
      if (x.summary) return x.summary;
      if (x.type === "latency") return `${x.count} códigos · mediana ${U.ms(x.medianMs)}`;
      if (x.type === "flash") return `${x.items} itens a ${x.flashMs}ms · ${Math.round((x.acc || 0) * 100)}%`;
      if (x.type === "ml80") return `${x.score}/${x.total} dígitos · ${x.timeSec}s`;
      if (x.type === "reading") return `${x.title || "Texto"} · ${x.score}%`;
      if (x.type === "words") return `${x.score}/${x.count} palavras · ${x.timeSec}s`;
      if (x.type === "abstract") return `${x.okCount}/${x.count} ganchos`;
      if (x.type === "stress6") return `${x.flowed}/${x.count} combos fluíram`;
      return "";
    };

    el.innerHTML = `
      <div class="page-head"><div>
        <h1>Meu Progresso</h1>
        <p>Constância vence intensidade. Acompanhe seus dias de treino e a evolução real dos números.</p>
      </div></div>

      <div class="summary-strip">
        <div class="metric-box"><div class="lbl">Sequência atual</div><div class="val">${Store.streak()}</div><div class="sub">recorde: ${Store.bestStreak()} dias</div></div>
        <div class="metric-box"><div class="lbl">Dias treinados (30d)</div><div class="val">${days30}</div><div class="sub">${last30.length} sessões no período</div></div>
        <div class="metric-box"><div class="lbl">Recordes</div><div class="val">${st.records.ml80Score || 0}</div><div class="sub">dígitos no 80 · ${st.records.wordsBest || 0} palavras</div></div>
      </div>

      <div class="card" style="margin-bottom:20px">
        <div class="between" style="flex-wrap:wrap;gap:10px;margin-bottom:12px">
          <div class="card-title" style="margin:0">Calendário de treino</div>
          <div class="field" style="margin:0;display:flex;align-items:center;gap:8px">
            <label style="margin:0;font-size:13px" for="v4Goal">Meta diária</label>
            <select id="v4Goal" style="padding:6px 10px;font-size:13px;width:auto">
              ${[1, 2, 3, 4, 5, 6, 8].map(n => `<option value="${n}" ${n === (st.settings.dailyGoal || 3) ? "selected" : ""}>${n} ${n === 1 ? "sessão" : "sessões"}</option>`).join("")}
            </select>
          </div>
        </div>
        <div class="v4-cal-wrap"><div class="v4-cal-grid">${cells.join("")}</div></div>
        <div class="v4-cal-legend subtle">menos <i class="v4-cal l0"></i><i class="v4-cal l1"></i><i class="v4-cal l2"></i><i class="v4-cal l3"></i><i class="v4-cal l4"></i> mais</div>
      </div>

      <div class="grid grid-2" style="margin-bottom:20px">
        <div class="card">
          <div class="card-title">Latência mediana por sessão</div>
          ${MiniChart.line(lat, { fmt: v => U.ms(v), invertHint: "Quanto mais baixo, melhor." })}
        </div>
        <div class="card">
          <div class="card-title">80 Dígitos — acertos por tentativa</div>
          ${MiniChart.line(ml, { fmt: v => Math.round(v) })}
        </div>
        <div class="card">
          <div class="card-title">Palavras aleatórias — acertos</div>
          ${MiniChart.line(wd, { fmt: v => Math.round(v) })}
        </div>
        <div class="card">
          <div class="card-title">Sessões por modalidade</div>
          ${Object.keys(counts).length ? Object.entries(counts).sort((a, b) => b[1] - a[1]).map(([k, n]) => `
            <div class="v4-bar-row"><span>${U.esc(names[k] || k)}</span>
              <div class="v4-bar"><div style="width:${(n / maxC) * 100}%"></div></div>
              <b class="mono">${n}</b></div>`).join("") : `<div class="v4-empty">Nenhuma sessão registrada ainda.</div>`}
        </div>
      </div>

      <div class="card">
        <div class="card-title">Últimas sessões</div>
        ${ses.length ? `<div class="v4-hist">${ses.slice(-15).reverse().map(x => `
          <div class="v4-hist-row">
            <span class="badge badge-primary">${U.esc(names[x.type] || x.type)}</span>
            <span style="flex:1;min-width:0" class="muted">${U.esc(describe(x))}</span>
            <span class="subtle mono" style="font-size:12px">${new Date(x.ts).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}</span>
          </div>`).join("")}</div>` : `<div class="v4-empty">Seu histórico aparece aqui depois do primeiro treino.</div>`}
      </div>`;

    MiniChart.bind(el);
    U.$("#v4Goal", el).onchange = e => { st.settings.dailyGoal = +e.target.value; Store.save(); U.toast("Meta diária atualizada."); };
    const wrap = U.$(".v4-cal-wrap", el); if (wrap) wrap.scrollLeft = wrap.scrollWidth;
  }
};

/* ================= TELA: PALAVRAS ALEATÓRIAS ================= */
Views.words = (() => {
  const WORDS = ("abacaxi abelha agulha alicate âncora anel antena aquário aranha arco armadura aspirador avião balança balde baleia balão bambu banana banheira barco barril bateria baú bengala bicicleta bigode binóculo biscoito bola bolo bomba borboleta bota botão bússola cabide cachimbo cacto cadeado cadeira caixão calculadora cama camelo caminhão canhão caneca caneta canoa capacete caracol carimbo carrossel carta cavalo cebola cenoura cereja chaleira chapéu chave chicote chinelo chocolate chuveiro cobra coelho cogumelo colher coroa corrente corvo cristal cueca dado dardo dente diamante dinossauro disco dragão elefante elevador enxada escada escorpião escova espada espelho esponja estátua estrela faca farol ferradura ferro flauta flecha foguete forno frigideira fantasma gaiola garfo garrafa gato geladeira girafa girassol globo gorila granada guarda-chuva guitarra helicóptero hipopótamo iglu ímã jacaré janela jarra joaninha lagosta lâmpada lanterna lápis leão leque limão lixeira lobo locomotiva lua lupa machado maçã mala mamute manteiga mapa marreta martelo máscara medalha melancia mesa microfone milho mochila moeda morango mosquito motosserra navio ninho novelo óculos ovo palhaço panela papagaio paraquedas pato pena pente peruca piano picolé pimenta pinguim pipoca pirata pizza planeta polvo pneu pombo porco prego presunto pudim pulga queijo raquete rato relógio robô rosa sabonete sanduíche sapato sapo serrote sino sorvete submarino tambor tartaruga tatu teia telefone televisão tesoura tigre tijolo tomate tornado torre trator trem trombeta tubarão unicórnio urso vaca vampiro vaso vela ventilador vulcão xadrez zebra zíper").split(" ");

  let st = null, timer = null;
  const stop = () => { if (timer) clearInterval(timer); timer = null; };
  const cfg = () => Store.s.settings;
  if (cfg().wordsCount === undefined) cfg().wordsCount = 20;
  if (cfg().wordsSeconds === undefined) cfg().wordsSeconds = 120;
  if (cfg().wordsPalace === undefined) cfg().wordsPalace = "";

  const same = (a, b) => { a = U.norm(a); b = U.norm(b); return !!a && (a === b || (b.length > 4 && U.lev(a, b) <= 1)); };

  function setup(el) {
    const c = cfg();
    const pals = Store.s.palaces.filter(p => p.loci.length);
    el.innerHTML = `
      <div class="page-head"><div>
        <h1>Palavras Aleatórias</h1>
        <p>Memorize a lista na ordem, colocando cada palavra (ou dupla) num lócus. Depois devolva tudo na mesma sequência.</p>
      </div></div>
      <div class="card" style="max-width:640px">
        <div class="field"><label>Quantidade de palavras</label>${App.pills("count", [[10, "10"], [20, "20"], [30, "30"], [50, "50"], [80, "80"]], c.wordsCount)}</div>
        <div class="field"><label>Tempo de memorização</label>${App.pills("secs", [[60, "1 min"], [120, "2 min"], [300, "5 min"], [0, "Livre"]], c.wordsSeconds)}</div>
        <div class="field"><label>Mostrar lóci de um palácio ao lado (opcional)</label>
          <select id="wPal"><option value="">Não mostrar</option>${pals.map(p => `<option value="${U.esc(p.id)}" ${p.id === c.wordsPalace ? "selected" : ""}>${U.esc(p.name)} (${p.loci.length} lóci)</option>`).join("")}</select>
        </div>
        <div class="between" style="margin-top:8px">
          <span class="subtle" style="font-size:13px">Recorde: <b>${Store.s.records.wordsBest || 0}</b> palavras</span>
          <button class="btn btn-primary btn-lg" id="wStart"><i data-lucide="play"></i> Começar</button>
        </div>
      </div>`;
    App.bindPills(el, (k, v) => { if (k === "count") c.wordsCount = +v; if (k === "secs") c.wordsSeconds = +v; Store.save(); });
    U.$("#wPal", el).onchange = e => { c.wordsPalace = e.target.value; Store.save(); };
    U.$("#wStart", el).onclick = () => start(el);
  }

  function start(el) {
    const c = cfg();
    const pal = Store.s.palaces.find(p => p.id === c.wordsPalace) || null;
    st = { words: U.shuffle(WORDS).slice(0, c.wordsCount), t0: Date.now(), limit: c.wordsSeconds, pal };
    el.innerHTML = `
      <div class="between" style="margin-bottom:16px;gap:12px;flex-wrap:wrap">
        <div><h2 style="margin:0">Memorize na ordem</h2><div class="muted" style="font-size:13.5px">${st.words.length} palavras${pal ? ` · lóci de ${U.esc(pal.name)}` : ""}</div></div>
        <div class="row" style="gap:10px;align-items:center">
          <span class="mono v4-clock" id="wClock">0:00</span>
          <button class="btn btn-primary" id="wDone"><i data-lucide="check"></i> Terminei</button>
        </div>
      </div>
      <div class="v4-words">${st.words.map((w, i) => {
        const l = pal && pal.loci[i % pal.loci.length];
        return `<div class="v4-word"><span class="v4-word-n mono">${i + 1}</span><b>${U.esc(w)}</b>${l ? `<span class="subtle">${U.esc(l.name)}</span>` : ""}</div>`;
      }).join("")}</div>`;
    const clock = U.$("#wClock", el);
    stop();
    timer = setInterval(() => {
      const sec = (Date.now() - st.t0) / 1000;
      const show = st.limit ? Math.max(0, st.limit - sec) : sec;
      clock.textContent = Math.floor(show / 60) + ":" + U.pad(Math.floor(show % 60));
      if (st.limit && sec >= st.limit) recall(el);
    }, 250);
    U.$("#wDone", el).onclick = () => recall(el);
    U.icons();
  }

  function recall(el) {
    stop();
    st.memSec = Math.min((Date.now() - st.t0) / 1000, st.limit || Infinity);
    el.innerHTML = `
      <div class="between" style="margin-bottom:16px;gap:12px;flex-wrap:wrap">
        <div><h2 style="margin:0">Recall</h2><div class="muted" style="font-size:13.5px">Escreva as palavras na ordem. Deixe em branco o que não lembrar.</div></div>
        <button class="btn btn-primary" id="wCheck"><i data-lucide="check-check"></i> Corrigir</button>
      </div>
      <div class="v4-words">${st.words.map((_, i) => {
        const l = st.pal && st.pal.loci[i % st.pal.loci.length];
        return `<label class="v4-word"><span class="v4-word-n mono">${i + 1}</span><input data-wi="${i}" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="${l ? U.esc(l.name) : "…"}"></label>`;
      }).join("")}</div>`;
    const inputs = U.$$("[data-wi]", el);
    inputs.forEach((inp, i) => inp.addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); (inputs[i + 1] || U.$("#wCheck", el)).focus(); } }));
    inputs[0] && inputs[0].focus();
    U.$("#wCheck", el).onclick = () => grade(el, inputs.map(x => x.value));
    U.icons();
  }

  function grade(el, answers) {
    const ok = st.words.map((w, i) => same(answers[i], w));
    const score = ok.filter(Boolean).length;
    const rec = Store.s.records;
    const isRecord = score > (rec.wordsBest || 0);
    if (isRecord) rec.wordsBest = score;
    Store.logSession("words", { count: st.words.length, score, timeSec: Math.round(st.memSec), acc: score / st.words.length });
    U.beep(score === st.words.length ? 920 : 520, 0.06, 0.05);
    el.innerHTML = `
      <div class="summary-strip">
        <div class="metric-box"><div class="lbl">Acertos</div><div class="val">${score}/${st.words.length}</div><div class="sub">${isRecord ? "Novo recorde!" : `recorde: ${rec.wordsBest}`}</div></div>
        <div class="metric-box"><div class="lbl">Memorização</div><div class="val">${Math.round(st.memSec)}s</div><div class="sub">${(st.memSec / st.words.length).toFixed(1)}s por palavra</div></div>
        <div class="metric-box"><div class="lbl">Precisão</div><div class="val">${Math.round((score / st.words.length) * 100)}%</div><div class="sub">a primeira palavra errada costuma ser o lócus borrado</div></div>
      </div>
      <div class="v4-words" style="margin-bottom:20px">${st.words.map((w, i) => `
        <div class="v4-word ${ok[i] ? "v4-ok" : "v4-bad"}"><span class="v4-word-n mono">${i + 1}</span><b>${U.esc(w)}</b>
          ${ok[i] ? "" : `<span class="subtle">${answers[i] ? "você: " + U.esc(answers[i]) : "em branco"}</span>`}</div>`).join("")}</div>
      <div class="row" style="gap:10px">
        <button class="btn btn-primary" id="wAgain"><i data-lucide="rotate-ccw"></i> Nova lista</button>
        <button class="btn" id="wSetup">Ajustes</button>
      </div>`;
    U.$("#wAgain", el).onclick = () => start(el);
    U.$("#wSetup", el).onclick = () => setup(el);
    U.icons();
  }

  return { render(el) { stop(); setup(el); }, leave: stop };
})();

/* ================= BIBLIOTECA: SELO DE REVISÃO ESPAÇADA ================= */
(() => {
  const obs = new MutationObserver(() => {
    const grid = document.getElementById("libGrid");
    if (!grid || grid.dataset.srs) return;
    grid.dataset.srs = "1";
    U.$$("[data-train]", grid).forEach(btn => {
      const it = Store.s.library.find(x => x.id === btn.dataset.train);
      if (!it || !it.srs) return;
      const card = btn.closest(".card"); const h3 = card && card.querySelector("h3");
      if (!h3) return;
      const left = (it.srs.due - Date.now()) / 3600000;
      const b = document.createElement("div");
      b.style.margin = "-2px 0 10px";
      b.innerHTML = left <= 0
        ? `<span class="badge badge-warning">Revisar hoje</span>`
        : `<span class="badge">Próxima revisão em ${U.fmtH(left)}</span>`;
      h3.after(b);
    });
  });
  obs.observe(document.getElementById("viewport"), { childList: true, subtree: true });
})();

/* ================= BOTÃO "VOLTAR" (Android / navegador) ================= */
(() => {
  let popping = false, current = "home";
  Object.keys(Views).forEach(name => {
    const orig = Views[name].render;
    Views[name].render = function (...args) {
      if (!popping && name !== current) {
        try { history.pushState({ v: name }, ""); } catch (e) {}
      }
      current = name;
      return orig.apply(this, args);
    };
  });
  try { history.replaceState({ v: "home" }, ""); } catch (e) {}
  window.addEventListener("popstate", e => {
    const modal = document.querySelector(".modal-backdrop");
    if (modal) { modal.remove(); try { history.pushState({ v: current }, ""); } catch (er) {} return; }
    const sb = document.getElementById("sidebar");
    if (sb && sb.classList.contains("open")) { sb.classList.remove("open"); const ov = document.getElementById("drawerOverlay"); if (ov) ov.hidden = true; try { history.pushState({ v: current }, ""); } catch (er) {} return; }
    popping = true;
    try { App.go((e.state && e.state.v) || "home"); } finally { popping = false; }
  });
})();
