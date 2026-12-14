/* ==========================================================================
   Dojo da Memória v3 — Números (Latência, Flash, 80d/60s, Mapa de Calor) & PAO
   Princípio: 1 card principal por tela, zero poluição visual, toque instantâneo
   ========================================================================== */

(() => {
  /* ================= HELPERS COMPARTILHADOS ================= */
  const cleanDigits = s => String(s ?? "").replace(/\D+/g, "");

  function randomDigits(len) {
    let out = "";
    for (let i = 0; i < len; i++) out += String(U.rand(10));
    return out;
  }

  function formatPairs(digits) {
    const out = [];
    for (let i = 0; i < digits.length; i += 2) out.push(digits.slice(i, i + 2));
    return out.join(" ");
  }

  function codeIssueReason(code) {
    const x = Store.s.pao[code];
    if (!x) return "";
    const reasons = [];
    if (Store.s.flags[code]) {
      const f = Store.s.flags[code];
      reasons.push(typeof f === "string" && f !== "1" ? f : "Marcado com alerta");
    }
    const pre = DEFAULT_DATA.surgery[code];
    const def = DEFAULT_DATA.pao[code];
    if (pre && def && x.a === def.a && x.o === def.o) {
      reasons.push(pre.why);
    } else {
      const diag = AI.diagnoseCode(code, x);
      if (diag.length) reasons.push(diag.join(" · "));
    }
    return reasons.join(" — ");
  }

  function suspectCodeList() {
    const list = [];
    Store.codes.forEach(c => {
      const x = Store.s.pao[c];
      if (!x || !(x.p || x.a || x.o)) return; // código ainda vazio: não é suspeito, só falta preencher
      const why = codeIssueReason(c);
      if (why) list.push({ code: c, why });
    });
    return list;
  }

  function findCollisions(code, draft) {
    const hits = [];
    const checkField = (field, label, val) => {
      const nv = U.norm(val);
      if (!nv || nv.length < 3) return;
      const kws = U.keywords(val);
      for (const other of Store.codes) {
        if (other === code) continue;
        const ox = Store.s.pao[other]?.[field] || "";
        const no = U.norm(ox);
        if (!no) continue;
        if (nv === no || (kws.length && kws.every(k => U.keywords(ox).includes(k)))) {
          hits.push(`${label} colide com ${other} (“${ox}”)`);
          break;
        }
      }
    };
    checkField("p", "Pessoa", draft.p);
    checkField("a", "Ação", draft.a);
    checkField("o", "Objeto", draft.o);
    return hits;
  }

  function palaceOptionsHtml(selectedId) {
    const pals = Store.s.palaces.filter(p => p.loci.length > 0);
    let html = `<option value="none" ${selectedId === "none" ? "selected" : ""}>Sem palácio (apenas mental)</option>`;
    pals.forEach(p => {
      const left = Store.palaceRestLeft(p);
      const status = left <= 0 ? "Livre" : `Descanso ${U.fmtH(left)}`;
      html += `<option value="${U.esc(p.id)}" ${p.id === selectedId ? "selected" : ""}>${U.esc(p.name)} (${p.loci.length} lóci · ${status})</option>`;
    });
    return html;
  }

  /* ==========================================================================
     VIEW 1: NUMBERS (Latência 00–99, Modo Flash, 80 Dígitos 60s, Mapa de Calor)
     ========================================================================== */
  let numRoot = null;
  let numTab = "lat";
  let latPreset = null;
  let latState = null;
  let flashState = null;
  let mlState = null;
  let hmMetric = "lat";
  let flashTimer = null;
  let mlInterval = null;

  function clearNumTimers() {
    if (flashTimer) { clearTimeout(flashTimer); flashTimer = null; }
    if (mlInterval) { clearInterval(mlInterval); mlInterval = null; }
  }

  function buildLatQueue(preset) {
    if (preset && preset.length) {
      if (preset.length === 1) return Array(5).fill(preset[0]);
      return U.shuffle([...preset]);
    }
    const st = Store.s.settings;
    const count = Number(st.latencyCount) || 20;
    const dec = st.latencyDecade || "all";
    const pool = dec === "all" ? Store.codes : Store.codes.filter(c => c.startsWith(dec));

    if (st.latencyMode === "varredura") {
      const out = [];
      while (out.length < count) {
        const chunk = U.shuffle(pool);
        if (out.length && chunk.length > 1 && chunk[0] === out[out.length - 1]) {
          [chunk[0], chunk[1]] = [chunk[1], chunk[0]];
        }
        out.push(...chunk);
      }
      return out.slice(0, count);
    }

    if (st.latencyMode === "lentos") {
      const ranked = [...pool].sort((a, b) => {
        const ma = Store.codeMedian(a) ?? (st.targetMs * 1.35);
        const mb = Store.codeMedian(b) ?? (st.targetMs * 1.35);
        const sa = ma + Store.codeErrRate(a) * 1200 + (Store.s.flags[a] ? 800 : 0);
        const sb = mb + Store.codeErrRate(b) * 1200 + (Store.s.flags[b] ? 800 : 0);
        return sb - sa;
      });
      const sub = ranked.slice(0, Math.max(4, Math.min(pool.length, Math.ceil(pool.length * 0.35))));
      return Store.weightedCodes(count, sub);
    }

    return Store.weightedCodes(count, pool);
  }

  function startLatDrill(customCodes = null) {
    const queue = buildLatQueue(customCodes || latPreset);
    latState = {
      queue,
      idx: 0,
      phase: "prompt",
      t0: performance.now(),
      ms: 0,
      typed: "",
      revealAt: 0,
      results: []
    };
    renderNumStage();
  }

  function finishLatDrill() {
    if (!latState || !latState.results.length) {
      latState = null;
      renderNumStage();
      return;
    }
    const msList = latState.results.map(r => r.ms);
    const hits = latState.results.filter(r => r.ok).length;
    const med = U.median(msList);
    const avg = U.mean(msList);
    const acc = Math.round((hits / latState.results.length) * 100);
    Store.logSession("latency", { count: latState.results.length, medianMs: Math.round(med || 0), meanMs: Math.round(avg || 0), acc });
    Store.save();
    latState.phase = "done";
    renderNumStage();
  }

  function triggerLatReveal(typedVal = "") {
    if (!latState || latState.phase !== "prompt") return;
    latState.ms = Math.max(40, Math.round(performance.now() - latState.t0));
    latState.typed = typedVal;
    latState.phase = "reveal";
    latState.revealAt = performance.now();
    renderNumStage();
  }

  function recordLatAnswer(ok) {
    if (!latState || latState.phase !== "reveal") return;
    if (performance.now() - latState.revealAt < 120) return;
    const code = latState.queue[latState.idx];
    Store.recordCode(code, latState.ms, ok);
    Store.save();
    latState.results.push({ code, ms: latState.ms, ok });
    latState.idx++;
    if (latState.idx >= latState.queue.length) {
      finishLatDrill();
    } else {
      latState.phase = "prompt";
      latState.t0 = performance.now();
      latState.typed = "";
      renderNumStage();
    }
  }

  function renderLatTab(box) {
    const st = Store.s.settings;

    if (!latState) {
      const meds = Store.codes.map(c => Store.codeMedian(c)).filter(v => v != null);
      const med = U.median(meds);
      const elemNames = { PAO: "PAO completo", P: "Pessoa", A: "Ação", O: "Objeto" };
      const modeNames = { foco: "Foco inteligente", varredura: "Varredura", lentos: "Mais lentos" };

      box.innerHTML = `
        <div class="card">
          <div class="card-title">
            <span>Treino de Reflexo 00–99</span>
            <span class="badge badge-primary mono">Mediana atual: ${U.ms(med)}</span>
          </div>
          <p class="muted" style="margin:0 0 20px">
            Meça em milissegundos quanto tempo cada par de dígitos leva para virar imagem nítida na mente.
          </p>

          ${latPreset && latPreset.length ? `
            <div class="between card-subtle" style="padding:12px 16px;margin-bottom:18px">
              <div class="row">
                <span class="badge badge-primary">Seleção ativa (${latPreset.length})</span>
                <span class="mono" style="font-size:13.5px">${U.esc(latPreset.slice(0, 12).join(", "))}${latPreset.length > 12 ? "…" : ""}</span>
              </div>
              <button class="btn btn-ghost btn-sm" id="latClearPreset">Limpar filtro</button>
            </div>
          ` : `
            <div class="row" style="margin-bottom:18px">
              <span class="badge">${st.latencyCount} itens</span>
              <span class="badge">${modeNames[st.latencyMode] || "Foco"}</span>
              <span class="badge">${elemNames[st.latencyElement] || "PAO"}</span>
              <span class="badge">${st.latencyInput === "reverse" ? "Reverso (digitar)" : "Toque rápido"}</span>
            </div>
          `}

          <button class="btn btn-primary btn-lg" id="btnStartLat">
            <i data-lucide="play"></i> Iniciar treino de latência
          </button>

          <details class="adv" style="margin-top:20px;margin-bottom:0">
            <summary>Opções avançadas</summary>
            <div class="grid grid-2">
              <div class="field" style="margin-bottom:0">
                <label>Quantidade de códigos</label>
                ${App.pills("latencyCount", [["10", "10"], ["20", "20"], ["30", "30"], ["50", "50"]], st.latencyCount)}
              </div>
              <div class="field" style="margin-bottom:0">
                <label>Modo de seleção</label>
                ${App.pills("latencyMode", [["foco", "Foco"], ["varredura", "Varredura"], ["lentos", "Lentos"]], st.latencyMode)}
              </div>
              <div class="field" style="margin-bottom:0">
                <label>Elemento exigido</label>
                ${App.pills("latencyElement", [["PAO", "PAO"], ["P", "P"], ["A", "A"], ["O", "O"]], st.latencyElement)}
              </div>
              <div class="field" style="margin-bottom:0">
                <label>Formato de resposta</label>
                ${App.pills("latencyInput", [["tap", "Número → Imagem por toque"], ["reverse", "Personagem → Digitar número"]], st.latencyInput)}
              </div>
            </div>
            <div class="field" style="margin-top:14px;margin-bottom:0">
              <label>Filtrar por universo / dezena</label>
              <select id="latDecadeSel">
                <option value="all" ${st.latencyDecade === "all" ? "selected" : ""}>Todos os universos (00–99)</option>
                ${DEFAULT_DATA.universes.map(u => `<option value="${u.d}" ${String(st.latencyDecade) === u.d ? "selected" : ""}>${U.esc(u.name)}</option>`).join("")}
              </select>
            </div>
          </details>
        </div>`;

      U.$("#btnStartLat", box).onclick = () => startLatDrill();
      const clr = U.$("#latClearPreset", box);
      if (clr) clr.onclick = () => { latPreset = null; renderNumStage(); };

      App.bindPills(box, (k, v) => {
        st[k] = k === "latencyCount" ? Number(v) : v;
        Store.save();
      });
      U.$("#latDecadeSel", box).onchange = e => {
        st.latencyDecade = e.target.value;
        Store.save();
      };
      U.icons(box);
      return;
    }

    if (latState.phase === "prompt") {
      const code = latState.queue[latState.idx];
      const pao = Store.s.pao[code];
      const elem = st.latencyElement || "PAO";
      const pct = Math.round((latState.idx / latState.queue.length) * 100);

      if (st.latencyInput === "reverse") {
        const clue = elem === "A" ? pao.a : elem === "O" ? pao.o : pao.p;
        const clueLbl = elem === "A" ? "Ação" : elem === "O" ? "Objeto" : "Personagem";

        box.innerHTML = `
          <div class="arena">
            <div class="arena-bar">
              <span class="mono">${latState.idx + 1} / ${latState.queue.length} · ${clueLbl} → Número</span>
              <button class="btn btn-ghost btn-sm" id="latEnd">Encerrar</button>
            </div>
            <div class="subtle" style="font-size:13px;font-weight:600;margin-bottom:8px">${clueLbl.toUpperCase()}</div>
            <div class="hero-digits sm" style="font-family:var(--sans);letter-spacing:-0.02em;max-width:560px">${U.esc(clue)}</div>
            <div style="margin-top:24px">
              <input type="text" id="latRevInp" class="mono" inputmode="numeric" maxlength="2" autocomplete="off"
                placeholder="00" style="width:124px;text-align:center;font-size:32px;font-weight:700;padding:10px" />
            </div>
            <p class="subtle" style="margin:12px 0 0;font-size:13.5px">Digite os 2 dígitos correspondentes</p>
            <div class="arena-progress" style="width:${pct}%"></div>
          </div>`;

        U.$("#latEnd", box).onclick = () => finishLatDrill();
        const inp = U.$("#latRevInp", box);
        latState.t0 = performance.now();
        setTimeout(() => inp && inp.focus(), 20);
        inp.oninput = () => {
          const d = cleanDigits(inp.value).slice(0, 2);
          inp.value = d;
          if (d.length === 2) triggerLatReveal(d);
        };
        inp.onkeydown = e => {
          if (e.key === "Enter" && cleanDigits(inp.value).length > 0) {
            e.preventDefault();
            triggerLatReveal(cleanDigits(inp.value).padStart(2, "0"));
          }
        };
        U.icons(box);
        return;
      }

      const elemLabel = elem === "P" ? "a Pessoa (P)" : elem === "A" ? "a Ação (A)" : elem === "O" ? "o Objeto (O)" : "a cena PAO";
      box.innerHTML = `
        <div class="arena">
          <div class="arena-bar">
            <span class="mono">${latState.idx + 1} / ${latState.queue.length} · ${elem}</span>
            <button class="btn btn-ghost btn-sm" id="latEnd">Encerrar</button>
          </div>
          <div class="tap-area" id="latTapArea">
            <div class="hero-digits">${code}</div>
            <p class="muted" style="margin:18px 0 0;font-size:14.5px">Toque assim que visualizar ${elemLabel}</p>
          </div>
          <div class="arena-progress" style="width:${pct}%"></div>
        </div>`;

      U.$("#latEnd", box).onclick = () => finishLatDrill();
      const tap = U.$("#latTapArea", box);
      latState.t0 = performance.now();
      tap.addEventListener("pointerdown", e => {
        e.preventDefault();
        triggerLatReveal();
      });
      U.icons(box);
      return;
    }

    if (latState.phase === "reveal") {
      const code = latState.queue[latState.idx];
      const pao = Store.s.pao[code];
      const elem = st.latencyElement || "PAO";
      const col = App.heatColor(latState.ms) || "var(--text)";
      const pct = Math.round(((latState.idx + 1) / latState.queue.length) * 100);
      const isRev = st.latencyInput === "reverse";
      const revOk = isRev && latState.typed === code;
      const hiStyle = "border-color:var(--primary);background:var(--primary-soft)";

      box.innerHTML = `
        <div class="arena">
          <div class="arena-bar">
            <span class="mono">${latState.idx + 1} / ${latState.queue.length} · Código ${code}</span>
            <button class="btn btn-ghost btn-sm" id="latEnd">Encerrar</button>
          </div>

          <div class="hero-digits md" style="color:${col}">${U.ms(latState.ms)}</div>
          ${isRev ? `
            <div style="margin-top:8px">
              <span class="badge ${revOk ? "badge-success" : "badge-danger"} mono">
                ${revOk ? `Digitou ${latState.typed} · Exato` : `Digitou ${U.esc(latState.typed || "—")} · Correto: ${code}`}
              </span>
            </div>
          ` : `<div class="badge mono" style="margin-top:8px">Código ${code}</div>`}

          <div class="pao-trio">
            <div class="pao-box" style="${elem === "P" ? hiStyle : ""}">
              <small>PESSOA</small>
              <b>${U.esc(pao.p)}</b>
            </div>
            <div class="pao-box" style="${elem === "A" ? hiStyle : ""}">
              <small>AÇÃO</small>
              <b>${U.esc(pao.a)}</b>
            </div>
            <div class="pao-box" style="${elem === "O" ? hiStyle : ""}">
              <small>OBJETO</small>
              <b>${U.esc(pao.o)}</b>
            </div>
          </div>

          <div class="row" style="justify-content:center;margin-top:26px">
            <button class="btn btn-danger" id="latBtnErr"><i data-lucide="x"></i> Errei</button>
            <button class="btn btn-success btn-lg" id="latBtnHit"><i data-lucide="check"></i> Acertei</button>
            <button class="btn" id="latBtnSurg"><i data-lucide="wrench"></i> Operar código</button>
          </div>

          <div class="arena-progress" style="width:${pct}%"></div>
        </div>`;

      U.$("#latEnd", box).onclick = () => finishLatDrill();
      U.$("#latBtnErr", box).onclick = () => recordLatAnswer(false);
      U.$("#latBtnHit", box).onclick = () => recordLatAnswer(true);
      U.$("#latBtnSurg", box).onclick = () => {
        if (Views.pao && Views.pao.openSurgeryModal) {
          Views.pao.openSurgeryModal(code, () => renderNumStage());
        }
      };
      U.icons(box);
      return;
    }

    // Summary screen
    const res = latState.results;
    const msList = res.map(r => r.ms);
    const med = U.median(msList);
    const avg = U.mean(msList);
    const hits = res.filter(r => r.ok).length;
    const acc = Math.round((hits / res.length) * 100);
    const sorted = [...res].sort((a, b) => (b.ms + (b.ok ? 0 : 1500)) - (a.ms + (a.ok ? 0 : 1500)));

    box.innerHTML = `
      <div class="summary-strip">
        <div class="metric-box">
          <div class="lbl">Mediana</div>
          <div class="val" style="color:${App.heatColor(med) || "var(--text)"}">${U.ms(med)}</div>
          <div class="sub">Meta: ${U.ms(st.targetMs)}</div>
        </div>
        <div class="metric-box">
          <div class="lbl">Média</div>
          <div class="val">${U.ms(avg)}</div>
          <div class="sub">${res.length} códigos testados</div>
        </div>
        <div class="metric-box">
          <div class="lbl">Precisão</div>
          <div class="val">${acc}%</div>
          <div class="sub">${hits} de ${res.length} acertos</div>
        </div>
      </div>

      <div class="card">
        <div class="card-title">
          <span>Códigos do mais lento ao mais rápido</span>
          <span class="subtle" style="font-size:12.5px;font-weight:500">Toque para operar</span>
        </div>

        <div class="row" style="gap:8px;margin-bottom:24px">
          ${sorted.map(r => {
            const bg = App.heatColor(r.ms);
            const style = bg ? `background:${bg};color:#fff;border:0` : "";
            return `<button type="button" class="badge mono" data-surg="${r.code}" style="cursor:pointer;padding:6px 12px;font-size:13px;${style}">
              ${r.code} · ${U.ms(r.ms)}${r.ok ? "" : " ✕"}
            </button>`;
          }).join("")}
        </div>

        <div class="row">
          <button class="btn btn-primary" id="latRepeatSlow"><i data-lucide="rotate-ccw"></i> Repetir os mais lentos</button>
          <button class="btn" id="latGoHeat"><i data-lucide="grid-3x3"></i> Ver Mapa de Calor</button>
          <button class="btn btn-ghost" id="latBackSetup">Voltar</button>
        </div>
      </div>`;

    U.$$("[data-surg]", box).forEach(b => {
      b.onclick = () => Views.pao.openSurgeryModal(b.dataset.surg, () => renderNumStage());
    });
    U.$("#latRepeatSlow", box).onclick = () => {
      const uniq = [...new Set(sorted.map(r => r.code))];
      const subset = uniq.slice(0, Math.max(3, Math.min(10, Math.ceil(uniq.length / 2))));
      latPreset = subset;
      startLatDrill(subset);
    };
    U.$("#latGoHeat", box).onclick = () => switchNumTab("heat");
    U.$("#latBackSetup", box).onclick = () => { latState = null; renderNumStage(); };
    U.icons(box);
  }

  /* ================= TAB 2: MODO FLASH ================= */
  function scheduleNextFlash() {
    clearNumTimers();
    if (!flashState || flashState.phase !== "run" || flashState.paused) return;
    flashTimer = setTimeout(() => {
      if (!flashState || flashState.phase !== "run" || flashState.paused) return;
      flashState.idx++;
      if (flashState.idx >= flashState.items.length) {
        goFlashRecall();
      } else {
        if (Store.s.settings.flashBeep) U.beep(740, 0.035, 0.04);
        renderNumStage();
        scheduleNextFlash();
      }
    }, flashState.ms);
  }

  function startFlash() {
    const st = Store.s.settings;
    const group = Number(st.flashGroup) || 2;
    const count = Number(st.flashItems) || 10;
    const ms = Math.max(250, Math.min(5000, Number(st.flashMs) || 1200));
    const palId = flashState?.selectedPalaceId || Store.nextPalace()?.id || "none";
    const palace = palId !== "none" ? Store.s.palaces.find(p => p.id === palId) : null;
    if (palace) Store.usePalace(palace.id, `Flash ${count}×${group}d`);

    const items = Array.from({ length: count }, () => randomDigits(group));
    flashState = {
      selectedPalaceId: palId,
      palace,
      items,
      group,
      ms,
      idx: 0,
      paused: false,
      phase: "run",
      answers: []
    };
    if (st.flashBeep) U.beep(740, 0.035, 0.04);
    renderNumStage();
    scheduleNextFlash();
  }

  function goFlashRecall() {
    clearNumTimers();
    if (!flashState) return;
    flashState.phase = "recall";
    flashState.paused = false;
    renderNumStage();
  }

  function scoreFlash(answers) {
    const st = Store.s.settings;
    flashState.answers = answers;
    let hitDigits = 0;
    let totDigits = 0;
    let hitBlocks = 0;
    const missedPairs = new Set();

    flashState.items.forEach((exp, i) => {
      const got = (answers[i] || "").padEnd(exp.length, " ");
      let blockOk = true;
      for (let k = 0; k < exp.length; k++) {
        totDigits++;
        if (got[k] === exp[k]) hitDigits++;
        else blockOk = false;
      }
      if (blockOk) hitBlocks++;
      for (let p = 0; p + 1 < exp.length; p += 2) {
        const pair = exp.slice(p, p + 2);
        const pairOk = got.slice(p, p + 2) === pair;
        Store.touchCode(pair, pairOk);
        if (!pairOk) missedPairs.add(pair);
      }
    });

    const acc = totDigits ? Math.round((hitDigits / totDigits) * 100) : 0;
    let speedNote = "";
    if (st.flashAdaptive) {
      const oldMs = st.flashMs;
      if (acc >= 90 && oldMs > 250) {
        st.flashMs = Math.max(250, Math.round((oldMs * 0.9) / 50) * 50);
        if (st.flashMs !== oldMs) speedNote = `Ritmo acelerado para ${st.flashMs}ms`;
      } else if (acc < 70 && oldMs < 5000) {
        st.flashMs = Math.min(5000, Math.round((oldMs * 1.15) / 50) * 50);
        if (st.flashMs !== oldMs) speedNote = `Ritmo suavizado para ${st.flashMs}ms`;
      }
    }

    Store.logSession("flash", { items: flashState.items.length, group: flashState.group, flashMs: flashState.ms, acc });
    Store.save();

    flashState.summary = { hitDigits, totDigits, hitBlocks, acc, speedNote, missedPairs: [...missedPairs] };
    flashState.phase = "done";
    renderNumStage();
  }

  function renderFlashTab(box) {
    const st = Store.s.settings;

    if (!flashState || flashState.phase === "setup") {
      const defPal = flashState?.selectedPalaceId || Store.nextPalace()?.id || "none";
      box.innerHTML = `
        <div class="card">
          <div class="card-title">
            <span>Modo Flash Automático</span>
            <span class="badge badge-primary mono" id="flashMsBadge">${st.flashMs}ms</span>
          </div>

          <div class="field">
            <label class="between">
              <span>Tempo de exposição por bloco</span>
              <span class="mono" id="flashMsTxt">${st.flashMs}ms (${(st.flashMs / 1000).toFixed(2)}s)</span>
            </label>
            <input type="range" id="flashRange" min="250" max="5000" step="50" value="${st.flashMs}"
              style="width:100%;accent-color:var(--primary);cursor:pointer;height:8px" />
          </div>

          <div class="grid grid-2" style="margin-bottom:16px">
            <div class="field" style="margin-bottom:0">
              <label>Dígitos por flash</label>
              ${App.pills("flashGroup", [["2", "2 dígitos"], ["4", "4 dígitos"], ["6", "6 dígitos"]], st.flashGroup)}
            </div>
            <div class="field" style="margin-bottom:0">
              <label>Quantidade de blocos</label>
              ${App.pills("flashItems", [["6", "6"], ["10", "10"], ["15", "15"], ["20", "20"]], st.flashItems)}
            </div>
          </div>

          <div class="field">
            <label>Palácio para ancoragem</label>
            <select id="flashPalSel">${palaceOptionsHtml(defPal)}</select>
          </div>

          <button class="btn btn-primary btn-lg" id="btnStartFlash">
            <i data-lucide="zap"></i> Iniciar Modo Flash
          </button>

          <details class="adv" style="margin-top:20px;margin-bottom:0">
            <summary>Opções avançadas</summary>
            <div class="grid grid-2">
              <div class="field" style="margin-bottom:0">
                <label>Velocidade adaptativa</label>
                ${App.pills("flashAdaptive", [["true", "Ligada"], ["false", "Fixa"]], String(!!st.flashAdaptive))}
              </div>
              <div class="field" style="margin-bottom:0">
                <label>Sinal sonoro por flash</label>
                ${App.pills("flashBeep", [["true", "Ligado"], ["false", "Silencioso"]], String(!!st.flashBeep))}
              </div>
            </div>
          </details>
        </div>`;

      const rng = U.$("#flashRange", box);
      rng.oninput = () => {
        st.flashMs = Number(rng.value);
        U.$("#flashMsTxt", box).textContent = `${st.flashMs}ms (${(st.flashMs / 1000).toFixed(2)}s)`;
        U.$("#flashMsBadge", box).textContent = `${st.flashMs}ms`;
        Store.save();
      };
      const palSel = U.$("#flashPalSel", box);
      palSel.onchange = () => {
        flashState = { phase: "setup", selectedPalaceId: palSel.value };
      };
      App.bindPills(box, (k, v) => {
        if (k === "flashAdaptive" || k === "flashBeep") st[k] = v === "true";
        else st[k] = Number(v);
        Store.save();
      });
      U.$("#btnStartFlash", box).onclick = () => {
        flashState = { phase: "setup", selectedPalaceId: palSel.value };
        startFlash();
      };
      U.icons(box);
      return;
    }

    if (flashState.phase === "run") {
      const cur = flashState.items[flashState.idx];
      const pal = flashState.palace;
      const locus = pal && pal.loci.length ? pal.loci[flashState.idx % pal.loci.length] : null;
      const pct = Math.round(((flashState.idx + 1) / flashState.items.length) * 100);

      box.innerHTML = `
        <div class="arena">
          <div class="arena-bar">
            <span class="mono">Bloco ${flashState.idx + 1} / ${flashState.items.length} · ${flashState.ms}ms</span>
            <div class="row" style="gap:8px">
              <button class="btn btn-sm" id="flashPauseBtn">
                <i data-lucide="${flashState.paused ? "play" : "pause"}"></i> ${flashState.paused ? "Retomar" : "Pausar"}
              </button>
              <button class="btn btn-primary btn-sm" id="flashSkipBtn">Ir para resposta</button>
            </div>
          </div>

          ${locus ? `<div class="badge badge-primary" style="margin-bottom:18px">Lócus ${flashState.idx + 1}: ${U.esc(locus.name)}</div>` : ""}
          <div class="hero-digits ${flashState.group >= 6 ? "md" : ""}" style="opacity:${flashState.paused ? "0.25" : "1"}">
            ${formatPairs(cur)}
          </div>
          ${flashState.paused ? `<div class="badge badge-warning" style="margin-top:14px">Pausado</div>` : ""}

          <div class="arena-progress" style="width:${pct}%"></div>
        </div>`;

      U.$("#flashPauseBtn", box).onclick = () => {
        flashState.paused = !flashState.paused;
        if (flashState.paused) clearNumTimers();
        else scheduleNextFlash();
        renderNumStage();
      };
      U.$("#flashSkipBtn", box).onclick = () => goFlashRecall();
      U.icons(box);
      return;
    }

    if (flashState.phase === "recall") {
      const pal = flashState.palace;
      box.innerHTML = `
        <div class="card">
          <div class="card-title">
            <span>Transcrição do Modo Flash</span>
            <span class="badge mono">${flashState.items.length} × ${flashState.group} dígitos</span>
          </div>
          <p class="muted" style="margin:0 0 18px">Digite cada bloco na ordem memorizada. O cursor avança automaticamente.</p>

          <div class="grid grid-2" style="gap:12px;margin-bottom:22px">
            ${flashState.items.map((_, i) => {
              const loc = pal && pal.loci.length ? pal.loci[i % pal.loci.length] : null;
              return `
                <div class="locus-row" style="padding:10px 12px">
                  <div class="locus-num">${i + 1}</div>
                  <div style="flex:1;min-width:0">
                    ${loc ? `<div class="subtle" style="font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${U.esc(loc.name)}</div>` : ""}
                    <input type="text" inputmode="numeric" maxlength="${flashState.group}" autocomplete="off"
                      class="mono flash-inp" data-idx="${i}" placeholder="${"·".repeat(flashState.group)}"
                      style="font-size:18px;font-weight:700;padding:7px 10px;letter-spacing:0.08em" />
                  </div>
                </div>`;
            }).join("")}
          </div>

          <div class="row">
            <button class="btn btn-primary btn-lg" id="flashCheckBtn"><i data-lucide="check"></i> Conferir resposta</button>
            <button class="btn btn-ghost" id="flashAbortBtn">Cancelar</button>
          </div>
        </div>`;

      const inps = U.$$(".flash-inp", box);
      setTimeout(() => inps[0] && inps[0].focus(), 20);
      inps.forEach((inp, i) => {
        inp.oninput = () => {
          const d = cleanDigits(inp.value).slice(0, flashState.group);
          inp.value = d;
          if (d.length === flashState.group && inps[i + 1]) inps[i + 1].focus();
        };
        inp.onkeydown = e => {
          if (e.key === "Backspace" && !inp.value && inps[i - 1]) {
            inps[i - 1].focus();
          } else if (e.key === "Enter") {
            e.preventDefault();
            if (inps[i + 1]) inps[i + 1].focus();
            else U.$("#flashCheckBtn", box).click();
          }
        };
      });

      U.$("#flashCheckBtn", box).onclick = () => scoreFlash(inps.map(x => cleanDigits(x.value)));
      U.$("#flashAbortBtn", box).onclick = () => { flashState = null; renderNumStage(); };
      U.icons(box);
      return;
    }

    // Flash Done
    const sum = flashState.summary;
    const pal = flashState.palace;
    box.innerHTML = `
      <div class="summary-strip">
        <div class="metric-box">
          <div class="lbl">Dígitos corretos</div>
          <div class="val">${sum.hitDigits}/${sum.totDigits}</div>
          <div class="sub">${sum.acc}% de precisão</div>
        </div>
        <div class="metric-box">
          <div class="lbl">Blocos perfeitos</div>
          <div class="val">${sum.hitBlocks}/${flashState.items.length}</div>
          <div class="sub">${flashState.group} dígitos por bloco</div>
        </div>
        <div class="metric-box">
          <div class="lbl">Ritmo do flash</div>
          <div class="val">${flashState.ms}ms</div>
          <div class="sub">${sum.speedNote || "Velocidade mantida"}</div>
        </div>
      </div>

      <div class="card">
        <div class="card-title"><span>Gabarito bloco a bloco</span></div>
        <div class="grid grid-2" style="gap:10px;margin-bottom:20px">
          ${flashState.items.map((exp, i) => {
            const got = flashState.answers[i] || "";
            const ok = got === exp;
            const loc = pal && pal.loci.length ? pal.loci[i % pal.loci.length] : null;
            return `
              <div class="locus-row" style="border-color:${ok ? "var(--success)" : "var(--danger)"}">
                <div class="locus-num">${i + 1}</div>
                <div style="flex:1">
                  ${loc ? `<div class="subtle" style="font-size:11.5px">${U.esc(loc.name)}</div>` : ""}
                  <div class="mono" style="font-size:15px">
                    <b>${formatPairs(exp)}</b>
                    ${ok ? `<span class="diff-hit" style="margin-left:8px">✓</span>` : `<span class="diff-miss" style="margin-left:8px">${U.esc(got || "vazio")}</span>`}
                  </div>
                </div>
              </div>`;
          }).join("")}
        </div>

        ${sum.missedPairs.length ? `
          <div style="margin-bottom:20px">
            <div class="subtle" style="font-size:12.5px;font-weight:600;margin-bottom:8px">Pares que falharam (toque para operar PAO):</div>
            <div class="row" style="gap:6px">
              ${sum.missedPairs.map(c => `<button type="button" class="badge badge-danger mono" data-surg="${c}" style="cursor:pointer;border:0;padding:5px 11px">${c} · ${U.esc(Store.s.pao[c]?.p || "")}</button>`).join("")}
            </div>
          </div>
        ` : ""}

        <div class="row">
          <button class="btn btn-primary" id="flashAgainBtn"><i data-lucide="play"></i> Novo Flash (${st.flashMs}ms)</button>
          <button class="btn btn-ghost" id="flashSetupBtn">Ajustar opções</button>
        </div>
      </div>`;

    U.$$("[data-surg]", box).forEach(b => {
      b.onclick = () => Views.pao.openSurgeryModal(b.dataset.surg, () => renderNumStage());
    });
    U.$("#flashAgainBtn", box).onclick = () => {
      const keepPal = flashState.selectedPalaceId;
      flashState = { phase: "setup", selectedPalaceId: keepPal };
      startFlash();
    };
    U.$("#flashSetupBtn", box).onclick = () => {
      flashState = { phase: "setup", selectedPalaceId: flashState.selectedPalaceId };
      renderNumStage();
    };
    U.icons(box);
  }

  /* ================= TAB 3: 80 DÍGITOS / 60s (MEMORY LEAGUE) ================= */
  function startMlTrial() {
    clearNumTimers();
    const st = Store.s.settings;
    const total = Number(st.mlDigits) || 80;
    const step = Number(st.mlStep) || 2;
    const palId = mlState?.selectedPalaceId || Store.nextPalace()?.id || "none";
    const palace = palId !== "none" ? Store.s.palaces.find(p => p.id === palId) : null;
    if (palace) Store.usePalace(palace.id, `Prova ${total}d / 60s`);

    mlState = {
      selectedPalaceId: palId,
      palace,
      total,
      step,
      digits: randomDigits(total),
      cursor: 0,
      t0: performance.now(),
      limitMs: 60000,
      memTimeSec: 60,
      phase: "mem",
      typed: Array(total).fill("")
    };

    renderNumStage();
    mlInterval = setInterval(() => {
      if (!mlState || mlState.phase !== "mem") { clearNumTimers(); return; }
      const elapsed = performance.now() - mlState.t0;
      const left = Math.max(0, mlState.limitMs - elapsed);
      const tEl = U.$("#mlCountdown");
      const pEl = U.$("#mlProgBar");
      if (tEl) {
        const s = (left / 1000).toFixed(1) + "s";
        tEl.textContent = s;
        if (left <= 10000) tEl.className = "badge badge-danger mono";
      }
      if (pEl) pEl.style.width = `${(left / mlState.limitMs) * 100}%`;
      if (left <= 0) finishMlMem();
    }, 100);
  }

  function finishMlMem() {
    clearNumTimers();
    if (!mlState || mlState.phase !== "mem") return;
    const elapsedSec = Math.min(60, Math.max(0.5, (performance.now() - mlState.t0) / 1000));
    mlState.memTimeSec = elapsedSec;
    mlState.phase = "recall";
    renderNumStage();
  }

  function updateMlCursorDom() {
    if (!mlState || mlState.phase !== "mem" || !numRoot) return;
    const { cursor, step, total, digits, palace } = mlState;
    U.$$(".ml-cell[data-mi]", numRoot).forEach(el => {
      const i = Number(el.dataset.mi);
      el.classList.toggle("active", i >= cursor && i < cursor + step);
    });
    const chunkEl = U.$("#mlActiveChunk", numRoot);
    if (chunkEl) chunkEl.textContent = formatPairs(digits.slice(cursor, cursor + step));
    const posEl = U.$("#mlPosLabel", numRoot);
    if (posEl) posEl.textContent = `Dígitos ${cursor + 1}–${Math.min(total, cursor + step)} de ${total}`;
    const locEl = U.$("#mlLocusBadge", numRoot);
    if (locEl && palace && palace.loci.length) {
      const li = Math.floor(cursor / step);
      const loc = palace.loci[li % palace.loci.length];
      locEl.textContent = `Lócus ${li + 1}: ${loc.name} (${loc.room})`;
    }
  }

  function moveMlCursor(deltaGroups) {
    if (!mlState || mlState.phase !== "mem") return;
    const next = mlState.cursor + deltaGroups * mlState.step;
    if (next < 0) mlState.cursor = 0;
    else if (next >= mlState.total) mlState.cursor = Math.max(0, mlState.total - mlState.step);
    else mlState.cursor = next;
    updateMlCursorDom();
  }

  function submitMlRecall() {
    if (!mlState || mlState.phase !== "recall") return;
    let score = 0;
    const missedPairs = new Set();
    for (let i = 0; i < mlState.total; i++) {
      if (mlState.typed[i] === mlState.digits[i]) score++;
    }
    for (let p = 0; p + 1 < mlState.total; p += 2) {
      const exp = mlState.digits.slice(p, p + 2);
      const got = (mlState.typed[p] || "") + (mlState.typed[p + 1] || "");
      if (got.trim().length > 0) {
        const ok = got === exp;
        Store.touchCode(exp, ok);
        if (!ok) missedPairs.add(exp);
      }
    }

    const rec = Store.s.records;
    let isNewPB = false;
    if (score > (rec.ml80Score || 0) || (score > 0 && score === rec.ml80Score && (rec.ml80Time == null || mlState.memTimeSec < rec.ml80Time))) {
      rec.ml80Score = score;
      rec.ml80Time = Number(mlState.memTimeSec.toFixed(2));
      isNewPB = true;
    }
    Store.logSession("ml80", { total: mlState.total, score, timeSec: Number(mlState.memTimeSec.toFixed(2)) });
    Store.save();

    mlState.result = { score, isNewPB, missedPairs: [...missedPairs] };
    mlState.phase = "done";
    renderNumStage();
  }

  function renderMlTab(box) {
    const st = Store.s.settings;
    const rec = Store.s.records;

    if (!mlState || mlState.phase === "setup") {
      const defPal = mlState?.selectedPalaceId || Store.nextPalace()?.id || "none";
      const pbTxt = rec.ml80Score > 0
        ? `${rec.ml80Score} dígitos${rec.ml80Time != null ? ` em ${Number(rec.ml80Time).toFixed(1)}s` : ""}`
        : "Sem marca registrada";

      box.innerHTML = `
        <div class="card">
          <div class="card-title">
            <span>Prova 80 Dígitos em 60 Segundos</span>
            <span class="badge badge-primary mono"><i data-lucide="trophy"></i> Recorde: ${pbTxt}</span>
          </div>
          <p class="muted" style="margin:0 0 20px">
            Formato oficial estilo Memory League: avance pelos grupos no seu ritmo dentro de 60 segundos e transcreva o tabuleiro.
          </p>

          <div class="grid grid-2" style="margin-bottom:20px">
            <div class="field" style="margin-bottom:0">
              <label>Tamanho do tabuleiro</label>
              ${App.pills("mlDigits", [["40", "40 dígitos"], ["80", "80 dígitos"]], st.mlDigits)}
            </div>
            <div class="field" style="margin-bottom:0">
              <label>Agrupamento do cursor</label>
              ${App.pills("mlStep", [["2", "2 dígitos"], ["4", "4 dígitos"], ["6", "6 dígitos"]], st.mlStep)}
            </div>
          </div>

          <button class="btn btn-primary btn-lg" id="btnStartMl">
            <i data-lucide="play"></i> Iniciar Prova de 60s
          </button>

          <details class="adv" style="margin-top:20px;margin-bottom:0">
            <summary>Opções avançadas</summary>
            <div class="field" style="margin-bottom:0">
              <label>Palácio guia para os lóci</label>
              <select id="mlPalSel">${palaceOptionsHtml(defPal)}</select>
            </div>
          </details>
        </div>`;

      App.bindPills(box, (k, v) => {
        st[k] = Number(v);
        Store.save();
      });
      const palSel = U.$("#mlPalSel", box);
      palSel.onchange = () => { mlState = { phase: "setup", selectedPalaceId: palSel.value }; };
      U.$("#btnStartMl", box).onclick = () => {
        mlState = { phase: "setup", selectedPalaceId: palSel.value };
        startMlTrial();
      };
      U.icons(box);
      return;
    }

    if (mlState.phase === "mem") {
      const { digits, total, step, cursor, palace } = mlState;
      const li = Math.floor(cursor / step);
      const loc = palace && palace.loci.length ? palace.loci[li % palace.loci.length] : null;
      const leftSec = Math.max(0, (mlState.limitMs - (performance.now() - mlState.t0)) / 1000);

      box.innerHTML = `
        <div class="arena" style="padding:58px 20px 34px">
          <div class="arena-bar">
            <span class="mono" id="mlPosLabel">Dígitos ${cursor + 1}–${Math.min(total, cursor + step)} de ${total}</span>
            <span class="badge badge-primary mono" id="mlCountdown" style="font-size:14px">${leftSec.toFixed(1)}s</span>
          </div>

          ${loc ? `<div class="badge badge-primary" id="mlLocusBadge" style="margin-bottom:8px">Lócus ${li + 1}: ${U.esc(loc.name)} (${U.esc(loc.room)})</div>` : ""}
          <div class="mono" id="mlActiveChunk" style="font-size:clamp(28px,5vw,42px);font-weight:700;letter-spacing:0.06em;margin-bottom:6px">
            ${formatPairs(digits.slice(cursor, cursor + step))}
          </div>

          <div class="ml-grid">
            ${Array.from({ length: total }, (_, i) => `
              <div class="ml-cell ${i >= cursor && i < cursor + step ? "active" : ""}" data-mi="${i}" style="cursor:pointer">${digits[i]}</div>
            `).join("")}
          </div>

          <div class="row" style="justify-content:center;margin-top:16px;gap:12px">
            <button class="btn btn-lg" id="mlPrevBtn">◀ Anterior</button>
            <button class="btn btn-primary btn-lg" id="mlNextBtn">Próximo ▶</button>
            <button class="btn btn-success btn-lg" id="mlDoneMemBtn">Já memorizei!</button>
          </div>

          <div class="arena-progress" id="mlProgBar" style="width:${(leftSec / 60) * 100}%"></div>
        </div>`;

      U.$$(".ml-cell[data-mi]", box).forEach(el => {
        el.onclick = () => {
          mlState.cursor = Math.floor(Number(el.dataset.mi) / mlState.step) * mlState.step;
          updateMlCursorDom();
        };
      });
      U.$("#mlPrevBtn", box).onclick = () => moveMlCursor(-1);
      U.$("#mlNextBtn", box).onclick = () => moveMlCursor(1);
      U.$("#mlDoneMemBtn", box).onclick = () => finishMlMem();
      U.icons(box);
      return;
    }

    if (mlState.phase === "recall") {
      const { total, step, palace } = mlState;
      box.innerHTML = `
        <div class="card">
          <div class="between" style="margin-bottom:10px">
            <div>
              <h3 style="margin:0;font-size:18px">Preencha os ${total} dígitos</h3>
              <span class="subtle" style="font-size:13px">Tempo de memorização: ${mlState.memTimeSec.toFixed(1)}s</span>
            </div>
            <span class="badge badge-primary" id="mlRecallLoc">${palace && palace.loci.length ? `Lócus 1: ${U.esc(palace.loci[0].name)}` : `Grupo de ${step}`}</span>
          </div>

          <div class="ml-grid" style="margin:18px auto 22px">
            ${Array.from({ length: total }, (_, i) => `
              <input type="text" inputmode="numeric" maxlength="1" autocomplete="off"
                class="ml-cell ml-inp" data-ri="${i}" value="${U.esc(mlState.typed[i] || "")}"
                style="width:100%;padding:8px 0;outline:none" />
            `).join("")}
          </div>

          <div class="row">
            <button class="btn btn-primary btn-lg" id="mlSubmitBtn"><i data-lucide="check"></i> Corrigir prova</button>
            <button class="btn btn-ghost" id="mlCancelBtn">Cancelar</button>
          </div>
        </div>`;

      const inps = U.$$(".ml-inp", box);
      const locBadge = U.$("#mlRecallLoc", box);
      setTimeout(() => inps[0] && inps[0].focus(), 20);

      inps.forEach((inp, i) => {
        inp.onfocus = () => {
          inp.select();
          if (locBadge && palace && palace.loci.length) {
            const li = Math.floor(i / step);
            const loc = palace.loci[li % palace.loci.length];
            locBadge.textContent = `Lócus ${li + 1}: ${loc.name}`;
          }
        };
        inp.oninput = () => {
          const d = cleanDigits(inp.value).slice(-1);
          inp.value = d;
          mlState.typed[i] = d;
          if (d && inps[i + 1]) inps[i + 1].focus();
        };
        inp.onkeydown = e => {
          if (e.key === "Backspace") {
            if (inp.value) {
              inp.value = "";
              mlState.typed[i] = "";
              e.preventDefault();
            } else if (inps[i - 1]) {
              e.preventDefault();
              inps[i - 1].value = "";
              mlState.typed[i - 1] = "";
              inps[i - 1].focus();
            }
          } else if (e.key === "ArrowLeft" && inps[i - 1]) {
            e.preventDefault(); inps[i - 1].focus();
          } else if (e.key === "ArrowRight" && inps[i + 1]) {
            e.preventDefault(); inps[i + 1].focus();
          } else if (e.key === "Enter") {
            e.preventDefault(); submitMlRecall();
          }
        };
      });

      U.$("#mlSubmitBtn", box).onclick = () => submitMlRecall();
      U.$("#mlCancelBtn", box).onclick = () => { mlState = null; renderNumStage(); };
      U.icons(box);
      return;
    }

    // ML Done
    const { score, isNewPB, missedPairs } = mlState.result;
    box.innerHTML = `
      <div class="summary-strip">
        <div class="metric-box">
          <div class="lbl">Pontuação</div>
          <div class="val">${score} / ${mlState.total}</div>
          <div class="sub">${Math.round((score / mlState.total) * 100)}% de acerto</div>
        </div>
        <div class="metric-box">
          <div class="lbl">Tempo de memorização</div>
          <div class="val">${mlState.memTimeSec.toFixed(1)}s</div>
          <div class="sub">Limite de 60.0s</div>
        </div>
        <div class="metric-box">
          <div class="lbl">Recorde Pessoal</div>
          <div class="val">${rec.ml80Score} díg.</div>
          <div class="sub">${isNewPB ? "Novo recorde batido!" : (rec.ml80Time != null ? `Melhor tempo: ${Number(rec.ml80Time).toFixed(1)}s` : "Marca atual")}</div>
        </div>
      </div>

      <div class="card">
        <div class="card-title">
          <span>Correção do Tabuleiro</span>
          ${isNewPB ? `<span class="badge badge-success">Novo Recorde Pessoal!</span>` : ""}
        </div>

        <div class="ml-grid" style="margin-bottom:20px">
          ${Array.from({ length: mlState.total }, (_, i) => {
            const exp = mlState.digits[i];
            const got = mlState.typed[i] || "";
            const ok = got === exp;
            const style = ok
              ? "background:var(--success-soft);color:var(--success);border-color:var(--success)"
              : "background:var(--danger-soft);color:var(--danger);border-color:var(--danger)";
            return `<div class="ml-cell" style="${style}" title="Posição ${i + 1}: esperado ${exp}, digitado ${got || "vazio"}">${exp}</div>`;
          }).join("")}
        </div>

        ${missedPairs.length ? `
          <div style="margin-bottom:20px">
            <div class="subtle" style="font-size:12.5px;font-weight:600;margin-bottom:8px">Códigos com falha na prova (toque para operar PAO):</div>
            <div class="row" style="gap:6px">
              ${missedPairs.slice(0, 14).map(c => `<button type="button" class="badge badge-danger mono" data-surg="${c}" style="cursor:pointer;border:0;padding:5px 11px">${c} · ${U.esc(Store.s.pao[c]?.p || "")}</button>`).join("")}
            </div>
          </div>
        ` : ""}

        <div class="row">
          <button class="btn btn-primary" id="mlRetryBtn"><i data-lucide="rotate-ccw"></i> Nova Prova de 60s</button>
          <button class="btn btn-ghost" id="mlBackSetupBtn">Configurar</button>
        </div>
      </div>`;

    U.$$("[data-surg]", box).forEach(b => {
      b.onclick = () => Views.pao.openSurgeryModal(b.dataset.surg, () => renderNumStage());
    });
    U.$("#mlRetryBtn", box).onclick = () => {
      const keepPal = mlState.selectedPalaceId;
      mlState = { phase: "setup", selectedPalaceId: keepPal };
      startMlTrial();
    };
    U.$("#mlBackSetupBtn", box).onclick = () => {
      mlState = { phase: "setup", selectedPalaceId: mlState.selectedPalaceId };
      renderNumStage();
    };
    U.icons(box);
  }

  /* ================= TAB 4: MAPA DE CALOR 00–99 ================= */
  function hmCellVisual(code) {
    const cs = Store.s.codeStats[code];
    if (hmMetric === "err") {
      const tot = (cs?.hit || 0) + (cs?.err || 0);
      if (!tot) return { bg: null, sub: "—" };
      const rate = Store.codeErrRate(code);
      const r = Math.min(1, rate * 2);
      return { bg: `hsl(${Math.round(150 - 148 * r)}, 70%, 40%)`, sub: `${Math.round(rate * 100)}%` };
    }
    if (hmMetric === "age") {
      if (!cs?.last) return { bg: null, sub: "—" };
      const h = U.hoursAgo(cs.last);
      const r = Math.min(1, h / (Store.s.settings.restHours * 1.5));
      return { bg: `hsl(${Math.round(150 - 145 * r)}, 68%, 40%)`, sub: U.fmtH(h) };
    }
    const m = Store.codeMedian(code);
    if (m == null) return { bg: null, sub: "—" };
    return { bg: App.heatColor(m), sub: U.ms(m) };
  }

  function openHeatmapCodeModal(code) {
    const pao = Store.s.pao[code];
    const cs = Store.s.codeStats[code] || { hit: 0, err: 0, last: 0, s: [] };
    const med = Store.codeMedian(code);
    const uName = DEFAULT_DATA.universes[Number(code[0])]?.name || "";
    const flagged = !!Store.s.flags[code];

    App.modal(`
      <div class="between" style="margin-bottom:16px">
        <div>
          <span class="subtle" style="font-size:12.5px;font-weight:600">${U.esc(uName)}</span>
          <h2 style="margin:2px 0 0;font-size:24px" class="mono">Código ${code}</h2>
        </div>
        <button class="btn btn-sm ${flagged ? "btn-danger" : ""}" id="hmToggleFlag">
          <i data-lucide="flag"></i> ${flagged ? "Com alerta" : "Marcar alerta"}
        </button>
      </div>

      <div class="pao-trio" style="justify-content:stretch;margin:0 0 18px">
        <div class="pao-box" style="flex:1"><small>PESSOA</small><b>${U.esc(pao.p)}</b></div>
        <div class="pao-box" style="flex:1"><small>AÇÃO</small><b>${U.esc(pao.a)}</b></div>
        <div class="pao-box" style="flex:1"><small>OBJETO</small><b>${U.esc(pao.o)}</b></div>
      </div>

      <div class="summary-strip" style="margin-bottom:20px">
        <div class="metric-box" style="padding:12px 14px">
          <div class="lbl">Mediana</div>
          <div class="val" style="font-size:20px;color:${App.heatColor(med) || "var(--text)"}">${U.ms(med)}</div>
        </div>
        <div class="metric-box" style="padding:12px 14px">
          <div class="lbl">Acertos / Erros</div>
          <div class="val" style="font-size:20px">${cs.hit || 0} / ${cs.err || 0}</div>
        </div>
        <div class="metric-box" style="padding:12px 14px">
          <div class="lbl">Último treino</div>
          <div class="val" style="font-size:17px;font-family:var(--sans)">${cs.last ? "há " + U.fmtH(U.hoursAgo(cs.last)) : "Nunca"}</div>
        </div>
      </div>

      <div class="row">
        <button class="btn btn-primary" id="hmModalTrain"><i data-lucide="play"></i> Treinar código</button>
        <button class="btn" id="hmModalSurg"><i data-lucide="wrench"></i> Operar PAO</button>
        <span class="spacer"></span>
        <button class="btn btn-ghost" id="hmModalClose">Fechar</button>
      </div>
    `, (card, close) => {
      U.$("#hmToggleFlag", card).onclick = () => {
        if (Store.s.flags[code]) delete Store.s.flags[code];
        else Store.s.flags[code] = "Marcado no mapa de calor";
        Store.save();
        App.refreshBadges();
        close();
        renderNumStage();
      };
      U.$("#hmModalTrain", card).onclick = () => {
        close();
        latPreset = [code];
        numTab = "lat";
        syncNumTabsDom();
        startLatDrill([code]);
      };
      U.$("#hmModalSurg", card).onclick = () => {
        close();
        Views.pao.openSurgeryModal(code, () => renderNumStage());
      };
      U.$("#hmModalClose", card).onclick = close;
    });
  }

  function renderHeatTab(box) {
    box.innerHTML = `
      <div class="card">
        <div class="between" style="margin-bottom:18px">
          ${App.pills("hmMetric", [
            ["lat", "Latência"],
            ["err", "Erros"],
            ["age", "Tempo sem treino"]
          ], hmMetric)}
          <button class="btn btn-primary btn-sm" id="hmTrain10Btn">
            <i data-lucide="flame"></i> Treinar os 10 mais lentos
          </button>
        </div>

        <div class="heatmap">
          <div class="hm-label"></div>
          ${Array.from({ length: 10 }, (_, col) => `<div class="hm-label hm-col">_${col}</div>`).join("")}

          ${DEFAULT_DATA.universes.map(u => {
            let row = `<div class="hm-label" title="${U.esc(u.name)}">${U.esc(u.short)}</div>`;
            for (let col = 0; col < 10; col++) {
              const c = u.d + col;
              const vis = hmCellVisual(c);
              const flagged = !!Store.s.flags[c];
              const cls = `hm-cell ${vis.bg ? "colored" : ""} ${flagged ? "flagged" : ""}`;
              const st = vis.bg ? `style="background:${vis.bg}"` : "";
              row += `<div class="${cls}" data-hmc="${c}" ${st}><span>${c}</span><small>${vis.sub}</small></div>`;
            }
            return row;
          }).join("")}
        </div>
      </div>`;

    App.bindPills(box, (_, v) => {
      hmMetric = v;
      renderNumStage();
    });

    U.$$("[data-hmc]", box).forEach(cell => {
      cell.onclick = () => openHeatmapCodeModal(cell.dataset.hmc);
    });

    U.$("#hmTrain10Btn", box).onclick = () => {
      let codes = Store.slowCodes(10).map(x => x.c);
      if (codes.length < 10) {
        const extra = Store.weightedCodes(10 - codes.length, Store.codes.filter(c => !codes.includes(c)));
        codes = [...codes, ...extra];
      }
      latPreset = codes;
      numTab = "lat";
      syncNumTabsDom();
      startLatDrill(codes);
    };

    U.icons(box);
  }

  function syncNumTabsDom() {
    if (!numRoot) return;
    U.$$(".tab-btn[data-ntab]", numRoot).forEach(b => b.classList.toggle("active", b.dataset.ntab === numTab));
  }

  function switchNumTab(t) {
    clearNumTimers();
    numTab = t;
    syncNumTabsDom();
    renderNumStage();
  }

  function renderNumStage() {
    if (!numRoot) return;
    const box = U.$("#numStage", numRoot);
    if (!box) return;
    if (numTab === "lat") renderLatTab(box);
    else if (numTab === "flash") renderFlashTab(box);
    else if (numTab === "ml") renderMlTab(box);
    else renderHeatTab(box);
  }

  Views.numbers = {
    render(el, params = {}) {
      clearNumTimers();
      numRoot = el;
      if (params.tab) numTab = params.tab;
      else if (params.codes) numTab = "lat";

      if (params.codes && Array.isArray(params.codes) && params.codes.length) {
        latPreset = [...params.codes];
        latState = null;
      }

      el.innerHTML = `
        <div class="page-head">
          <div>
            <h1>Números &amp; Reflexo</h1>
            <p>Velocidade de conversão 00–99, exposição rápida e resistência em 60 segundos.</p>
          </div>
        </div>

        <div class="tabs">
          <button class="tab-btn ${numTab === "lat" ? "active" : ""}" data-ntab="lat">Latência 00–99</button>
          <button class="tab-btn ${numTab === "flash" ? "active" : ""}" data-ntab="flash">Modo Flash</button>
          <button class="tab-btn ${numTab === "ml" ? "active" : ""}" data-ntab="ml">80 Dígitos (60s)</button>
          <button class="tab-btn ${numTab === "heat" ? "active" : ""}" data-ntab="heat">Mapa de Calor</button>
        </div>

        <div id="numStage"></div>`;

      U.$$(".tab-btn[data-ntab]", el).forEach(b => {
        b.onclick = () => switchNumTab(b.dataset.ntab);
      });

      if (params.codes && params.codes.length && params.autoStart !== false) {
        startLatDrill(latPreset);
      } else {
        renderNumStage();
      }
      U.icons(el);
    },

    onKey(e) {
      const tag = document.activeElement?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;

      if (numTab === "lat" && latState) {
        if (latState.phase === "prompt" && Store.s.settings.latencyInput !== "reverse") {
          if (e.code === "Space" || e.key === "Enter") {
            e.preventDefault();
            triggerLatReveal();
          }
        } else if (latState.phase === "reveal") {
          if (e.code === "Space" || e.key === "Enter" || e.key === "1" || e.key === "ArrowRight") {
            e.preventDefault();
            recordLatAnswer(true);
          } else if (e.key === "0" || e.key === "Backspace" || e.key === "x" || e.key === "X") {
            e.preventDefault();
            recordLatAnswer(false);
          }
        }
      } else if (numTab === "ml" && mlState && mlState.phase === "mem") {
        if (e.key === "ArrowRight" || e.code === "Space") {
          e.preventDefault(); moveMlCursor(1);
        } else if (e.key === "ArrowLeft") {
          e.preventDefault(); moveMlCursor(-1);
        } else if (e.key === "Enter") {
          e.preventDefault(); finishMlMem();
        }
      }
    },

    leave() {
      clearNumTimers();
      if (flashState && flashState.phase === "run") flashState.paused = true;
      numRoot = null;
    }
  };

  /* ==========================================================================
     VIEW 2: PAO (Cirurgia em Tempo Real, Teste de Estresse 6 Dígitos & Tabela)
     ========================================================================== */
  let paoRoot = null;
  let paoTab = "surg";
  let paoQuery = "";
  let stressState = null;

  function pickSuspectPool() {
    const set = new Set();
    Object.keys(Store.s.flags).forEach(c => set.add(c));
    Object.keys(DEFAULT_DATA.surgery).forEach(c => {
      if (codeIssueReason(c)) set.add(c);
    });
    Store.codes.forEach(c => {
      if (AI.diagnoseCode(c, Store.s.pao[c]).length) set.add(c);
    });
    Store.slowCodes(8).forEach(x => set.add(x.c));
    if (!set.size) ["46", "49", "55", "56", "07", "11", "23", "29"].forEach(c => set.add(c));
    return [...set];
  }

  function makeStressCombo(suspectPool) {
    const target = U.pick(suspectPool);
    const slot = Math.random() < 0.72 ? "A" : "O";
    const others = Store.codes.filter(c => c !== target);
    const c1 = U.pick(others);
    const c2 = U.pick(others.filter(c => c !== c1));
    if (slot === "A") return { cP: c1, cA: target, cO: c2, suspect: target, slot: "A" };
    return { cP: c1, cA: c2, cO: target, suspect: target, slot: "O" };
  }

  function startStressBattery() {
    const pool = pickSuspectPool();
    const combos = Array.from({ length: 8 }, () => makeStressCombo(pool));
    stressState = {
      combos,
      idx: 0,
      phase: "prompt",
      t0: performance.now(),
      ms: 0,
      revealAt: 0,
      flowed: 0,
      operated: 0,
      times: []
    };
    renderPaoStage();
  }

  function triggerStressReveal() {
    if (!stressState || stressState.phase !== "prompt") return;
    stressState.ms = Math.max(60, Math.round(performance.now() - stressState.t0));
    stressState.phase = "reveal";
    stressState.revealAt = performance.now();
    renderPaoStage();
  }

  function advanceStress(didFlow) {
    if (!stressState || stressState.phase !== "reveal") return;
    if (performance.now() - stressState.revealAt < 120) return;
    const cur = stressState.combos[stressState.idx];
    if (didFlow) {
      stressState.flowed++;
      Store.touchCode(cur.cP, true);
      Store.touchCode(cur.cA, true);
      Store.touchCode(cur.cO, true);
    }
    stressState.times.push(stressState.ms);
    stressState.idx++;
    if (stressState.idx >= stressState.combos.length) {
      Store.logSession("stress6", { count: stressState.combos.length, flowed: stressState.flowed, medianMs: Math.round(U.median(stressState.times) || 0) });
      Store.save();
      stressState.phase = "done";
    } else {
      stressState.phase = "prompt";
      stressState.t0 = performance.now();
    }
    renderPaoStage();
  }

  function openSurgeryModal(rawCode, onDone, comboCtx = null) {
    const code = U.pad(Math.max(0, Math.min(99, Number(rawCode) || 0)));
    const cur = Store.s.pao[code] || { p: "", a: "", o: "" };
    const uName = DEFAULT_DATA.universes[Number(code[0])]?.name || "";

    // Sample partners for live 6-digit collision preview
    const samplePCode = code === "04" ? "37" : "04";
    const sampleOCode = code === "96" ? "05" : "96";
    const sampleACode = code === "05" ? "44" : "05";

    const closeModal = App.modal(`
      <div class="between" style="margin-bottom:14px">
        <div>
          <span class="subtle" style="font-size:12.5px;font-weight:600">${U.esc(uName)}</span>
          <h2 style="margin:2px 0 0;font-size:22px">Cirurgia PAO · <span class="mono">${code}</span></h2>
        </div>
        <button class="icon-btn" id="surgCloseTop" aria-label="Fechar"><i data-lucide="x"></i></button>
      </div>

      ${comboCtx ? `
        <div class="row" style="margin-bottom:14px;gap:6px">
          <span class="subtle" style="font-size:12.5px">Combo:</span>
          <button type="button" class="badge ${comboCtx.cP === code ? "badge-primary" : ""}" data-switch="${comboCtx.cP}" style="border:0;cursor:pointer">P · ${comboCtx.cP} (${U.esc(Store.s.pao[comboCtx.cP]?.p || "")})</button>
          <button type="button" class="badge ${comboCtx.cA === code ? "badge-primary" : ""}" data-switch="${comboCtx.cA}" style="border:0;cursor:pointer">A · ${comboCtx.cA} (${U.esc(Store.s.pao[comboCtx.cA]?.a || "")})</button>
          <button type="button" class="badge ${comboCtx.cO === code ? "badge-primary" : ""}" data-switch="${comboCtx.cO}" style="border:0;cursor:pointer">O · ${comboCtx.cO} (${U.esc(Store.s.pao[comboCtx.cO]?.o || "")})</button>
        </div>
      ` : ""}

      <div class="card-subtle" style="padding:12px 16px;margin-bottom:16px">
        <div style="font-size:12.5px;font-weight:700;color:var(--warning);margin-bottom:3px">DIAGNÓSTICO</div>
        <div id="surgWhyTxt" style="font-size:14px">${U.esc(codeIssueReason(code) || "Analisando verbo e objeto...")}</div>
      </div>

      <div class="field">
        <label>Pessoa (P)</label>
        <input type="text" id="surgInpP" value="${U.esc(cur.p)}" />
      </div>

      <div class="field">
        <label>Ação física e transitiva (A)</label>
        <input type="text" id="surgInpA" value="${U.esc(cur.a)}" />
        <div class="row" id="surgSugA" style="gap:6px;margin-top:8px"></div>
      </div>

      <div class="field">
        <label>Objeto concreto (O)</label>
        <input type="text" id="surgInpO" value="${U.esc(cur.o)}" />
        <div class="row" id="surgSugO" style="gap:6px;margin-top:8px"></div>
      </div>

      <div class="card-subtle" style="padding:14px 16px;margin-bottom:20px" id="surgPreviewBox"></div>

      <div class="row" style="justify-content:flex-end">
        <button class="btn btn-ghost" id="surgCancelBtn">Cancelar</button>
        <button class="btn btn-primary" id="surgSaveBtn"><i data-lucide="check"></i> Salvar alterações</button>
      </div>
    `, (card, close) => {
      const inpP = U.$("#surgInpP", card);
      const inpA = U.$("#surgInpA", card);
      const inpO = U.$("#surgInpO", card);
      const prevBox = U.$("#surgPreviewBox", card);

      function updateLivePreview() {
        const draft = {
          p: inpP.value.trim() || cur.p,
          a: inpA.value.trim() || cur.a,
          o: inpO.value.trim() || cur.o
        };
        const collisions = findCollisions(code, draft);
        const verbIssues = AI.diagnoseCode(code, draft);
        const warnings = [...collisions, ...verbIssues];

        const pSample = Store.s.pao[samplePCode]?.p || "Homer";
        const oSample = Store.s.pao[sampleOCode]?.o || "Vassoura";
        const aSample = Store.s.pao[sampleACode]?.a || "Esfaqueando";

        prevBox.innerHTML = `
          <div class="between" style="margin-bottom:8px">
            <span style="font-size:12px;font-weight:700;color:var(--text-2)">PRÉVIA DE COLISÃO AO VIVO</span>
            ${warnings.length
              ? `<span class="badge badge-warning">${warnings.length} alerta(s)</span>`
              : `<span class="badge badge-success">Sem colisões · Verbo ativo</span>`}
          </div>
          <div style="font-size:13.5px;line-height:1.55">
            <div><span class="mono subtle">${samplePCode}·${code}·${sampleOCode}:</span> <b>${U.esc(pSample)}</b> → <b style="color:var(--primary)">${U.esc(draft.a)}</b> → <b>${U.esc(oSample)}</b></div>
            <div><span class="mono subtle">${code}·${sampleACode}·${code}:</span> <b>${U.esc(draft.p)}</b> → ${U.esc(aSample)} → <b style="color:var(--primary)">${U.esc(draft.o)}</b></div>
          </div>
          ${warnings.length ? `<div style="margin-top:8px;font-size:12.5px;color:var(--danger)">${warnings.map(w => "• " + U.esc(w)).join("<br>")}</div>` : ""}
        `;
      }

      inpP.oninput = updateLivePreview;
      inpA.oninput = updateLivePreview;
      inpO.oninput = updateLivePreview;
      updateLivePreview();

      AI.surgerySuggestions(code).then(sug => {
        if (!document.body.contains(card)) return;
        const whyEl = U.$("#surgWhyTxt", card);
        if (whyEl && sug.why) whyEl.textContent = sug.why;

        const boxA = U.$("#surgSugA", card);
        if (boxA && sug.a?.length) {
          boxA.innerHTML = sug.a.map(a => `<button type="button" class="badge badge-primary" data-picka="${U.esc(a)}" style="border:0;cursor:pointer;padding:5px 10px">+ ${U.esc(a)}</button>`).join("");
          U.$$("[data-picka]", boxA).forEach(b => {
            b.onclick = () => { inpA.value = b.dataset.picka; updateLivePreview(); };
          });
        }

        const boxO = U.$("#surgSugO", card);
        if (boxO && sug.o?.length) {
          boxO.innerHTML = sug.o.map(o => `<button type="button" class="badge" data-picko="${U.esc(o)}" style="border:1px solid var(--border-strong);cursor:pointer;padding:5px 10px">+ ${U.esc(o)}</button>`).join("");
          U.$$("[data-picko]", boxO).forEach(b => {
            b.onclick = () => { inpO.value = b.dataset.picko; updateLivePreview(); };
          });
        }
      }).catch(() => {});

      U.$$("[data-switch]", card).forEach(b => {
        b.onclick = () => {
          const targetCode = b.dataset.switch;
          if (targetCode === code) return;
          close();
          openSurgeryModal(targetCode, onDone, comboCtx);
        };
      });

      U.$("#surgCloseTop", card).onclick = close;
      U.$("#surgCancelBtn", card).onclick = close;
      U.$("#surgSaveBtn", card).onclick = () => {
        const np = inpP.value.trim();
        const na = inpA.value.trim();
        const no = inpO.value.trim();
        if (!np || !na || !no) {
          U.toast("Preencha Pessoa, Ação e Objeto.");
          return;
        }
        Store.setPao(code, "p", np);
        Store.setPao(code, "a", na);
        Store.setPao(code, "o", no);
        delete Store.s.flags[code];
        Store.save();
        App.refreshBadges();
        U.toast(`Código ${code} atualizado!`);
        close();
        if (onDone) onDone(code);
      };
    });

    return closeModal;
  }

  function renderPaoSurgTab(box) {
    const suspects = suspectCodeList();

    let topHtml = "";
    if (!stressState) {
      topHtml = `
        <div class="card" style="margin-bottom:20px">
          <div class="card-title">
            <span>Teste de Estresse de 6 Dígitos</span>
            <span class="badge badge-primary">${suspects.length} suspeitos na fila</span>
          </div>
          <p class="muted" style="margin:0 0 20px">
            Combinações de 6 dígitos (<span class="mono">P · A · O</span>) forçam seus códigos suspeitos a atuarem na posição de Ação e Objeto. Se a cena travar, opere na mesma hora.
          </p>
          <button class="btn btn-primary btn-lg" id="btnStartStress">
            <i data-lucide="zap"></i> Iniciar bateria de 6 dígitos
          </button>
        </div>`;
    } else if (stressState.phase === "prompt") {
      const cur = stressState.combos[stressState.idx];
      const pct = Math.round((stressState.idx / stressState.combos.length) * 100);
      topHtml = `
        <div class="arena" style="margin-bottom:20px;min-height:360px">
          <div class="arena-bar">
            <span class="mono">Bateria 6 dígitos · ${stressState.idx + 1} / ${stressState.combos.length}</span>
            <button class="btn btn-ghost btn-sm" id="stressEndBtn">Encerrar</button>
          </div>
          <div class="tap-area" id="stressTapArea">
            <div class="hero-digits md">${cur.cP} · ${cur.cA} · ${cur.cO}</div>
            <p class="muted" style="margin:16px 0 0">Toque assim que a cena fundida (P + A + O) ficar clara</p>
          </div>
          <div class="arena-progress" style="width:${pct}%"></div>
        </div>`;
    } else if (stressState.phase === "reveal") {
      const cur = stressState.combos[stressState.idx];
      const pP = Store.s.pao[cur.cP];
      const pA = Store.s.pao[cur.cA];
      const pO = Store.s.pao[cur.cO];
      const col = App.heatColor(stressState.ms / 2.2) || "var(--text)";
      const pct = Math.round(((stressState.idx + 1) / stressState.combos.length) * 100);

      topHtml = `
        <div class="arena" style="margin-bottom:20px;min-height:380px">
          <div class="arena-bar">
            <span class="mono">${cur.cP} · ${cur.cA} · ${cur.cO} (${stressState.idx + 1}/${stressState.combos.length})</span>
            <button class="btn btn-ghost btn-sm" id="stressEndBtn">Encerrar</button>
          </div>

          <div class="hero-digits sm" style="color:${col}">${U.ms(stressState.ms)}</div>

          <div class="pao-trio">
            <div class="pao-box" data-boxcode="${cur.cP}" style="cursor:pointer">
              <small>PESSOA (${cur.cP})</small>
              <b>${U.esc(pP.p)}</b>
            </div>
            <div class="pao-box" data-boxcode="${cur.cA}" style="cursor:pointer;${cur.slot === "A" ? "border-color:var(--warning)" : ""}">
              <small>AÇÃO (${cur.cA})</small>
              <b>${U.esc(pA.a)}</b>
            </div>
            <div class="pao-box" data-boxcode="${cur.cO}" style="cursor:pointer;${cur.slot === "O" ? "border-color:var(--warning)" : ""}">
              <small>OBJETO (${cur.cO})</small>
              <b>${U.esc(pO.o)}</b>
            </div>
          </div>

          <div class="row" style="justify-content:center;margin-top:24px">
            <button class="btn btn-success btn-lg" id="stressFlowBtn"><i data-lucide="check"></i> Cena fluiu!</button>
            <button class="btn btn-danger" id="stressOperateBtn"><i data-lucide="wrench"></i> Operar código que travou</button>
          </div>

          <div class="arena-progress" style="width:${pct}%"></div>
        </div>`;
    } else {
      const med = U.median(stressState.times);
      topHtml = `
        <div class="card" style="margin-bottom:20px">
          <div class="card-title">
            <span>Bateria Concluída</span>
            <span class="badge badge-success">${stressState.flowed} de ${stressState.combos.length} fluíram</span>
          </div>
          <p class="muted" style="margin:0 0 18px">
            Tempo mediano de fusão PAO (6 dígitos): <b class="mono">${U.ms(med)}</b> · Cirurgias realizadas na sessão: <b>${stressState.operated}</b>.
          </p>
          <div class="row">
            <button class="btn btn-primary" id="btnRestartStress"><i data-lucide="rotate-ccw"></i> Nova bateria de 6 dígitos</button>
            <button class="btn btn-ghost" id="btnCloseStress">Concluir</button>
          </div>
        </div>`;
    }

    box.innerHTML = `
      ${topHtml}

      <div class="card">
        <div class="between" style="margin-bottom:16px">
          <h3 style="margin:0;font-size:17px">Códigos com Verbos Fracos / Alertas (${suspects.length})</h3>
          <div class="row" style="gap:8px">
            <input type="text" id="quickJumpCode" class="mono" inputmode="numeric" maxlength="2" placeholder="00–99"
              style="width:86px;padding:7px 10px;text-align:center" />
            <button class="btn btn-sm" id="quickJumpBtn"><i data-lucide="wrench"></i> Ir para código</button>
          </div>
        </div>

        ${suspects.length ? `
          <div class="locus-list">
            ${suspects.map(({ code, why }) => {
              const x = Store.s.pao[code];
              return `
                <div class="locus-row" style="justify-content:space-between;flex-wrap:wrap;gap:12px">
                  <div class="row" style="gap:12px;flex:1;min-width:220px">
                    <div class="locus-num" style="${Store.s.flags[code] ? "background:var(--danger-soft);color:var(--danger)" : ""}">${code}</div>
                    <div>
                      <div style="font-weight:600">${U.esc(x.p)} · <span style="color:var(--primary)">${U.esc(x.a)}</span> · ${U.esc(x.o)}</div>
                      <div class="subtle" style="font-size:12.5px">${U.esc(why)}</div>
                    </div>
                  </div>
                  <button class="btn btn-sm" data-op="${code}"><i data-lucide="wrench"></i> Operar</button>
                </div>`;
            }).join("")}
          </div>
        ` : `
          <div class="card-subtle" style="text-align:center;padding:24px">
            <b style="display:block;margin-bottom:4px">Zero alertas pendentes!</b>
            <span class="muted" style="font-size:14px">Todos os seus códigos 00–99 possuem ações ativas e sem marcas de travamento.</span>
          </div>
        `}
      </div>`;

    const startBtn = U.$("#btnStartStress", box);
    if (startBtn) startBtn.onclick = () => startStressBattery();

    const restartBtn = U.$("#btnRestartStress", box);
    if (restartBtn) restartBtn.onclick = () => startStressBattery();

    const closeBtn = U.$("#btnCloseStress", box);
    if (closeBtn) closeBtn.onclick = () => { stressState = null; renderPaoStage(); };

    const endBtn = U.$("#stressEndBtn", box);
    if (endBtn) endBtn.onclick = () => { stressState = null; renderPaoStage(); };

    const tapArea = U.$("#stressTapArea", box);
    if (tapArea) {
      stressState.t0 = performance.now();
      tapArea.addEventListener("pointerdown", e => {
        e.preventDefault();
        triggerStressReveal();
      });
    }

    const flowBtn = U.$("#stressFlowBtn", box);
    if (flowBtn) flowBtn.onclick = () => advanceStress(true);

    const opBtn = U.$("#stressOperateBtn", box);
    if (opBtn) {
      opBtn.onclick = () => {
        if (performance.now() - stressState.revealAt < 120) return;
        const cur = stressState.combos[stressState.idx];
        Store.s.flags[cur.suspect] = "Travou na bateria de 6 dígitos";
        Store.save();
        App.refreshBadges();
        stressState.operated++;
        openSurgeryModal(cur.suspect, () => renderPaoStage(), { cP: cur.cP, cA: cur.cA, cO: cur.cO });
      };
    }

    U.$$("[data-boxcode]", box).forEach(el => {
      el.onclick = () => {
        const cur = stressState.combos[stressState.idx];
        stressState.operated++;
        openSurgeryModal(el.dataset.boxcode, () => renderPaoStage(), { cP: cur.cP, cA: cur.cA, cO: cur.cO });
      };
    });

    U.$$("[data-op]", box).forEach(b => {
      b.onclick = () => openSurgeryModal(b.dataset.op, () => renderPaoStage());
    });

    const jumpInp = U.$("#quickJumpCode", box);
    const jumpBtn = U.$("#quickJumpBtn", box);
    const goJump = () => {
      const d = cleanDigits(jumpInp.value);
      if (!d) { U.toast("Digite um código entre 00 e 99."); return; }
      const c = U.pad(Math.min(99, Number(d)));
      jumpInp.value = "";
      openSurgeryModal(c, () => renderPaoStage());
    };
    jumpBtn.onclick = goJump;
    jumpInp.onkeydown = e => { if (e.key === "Enter") { e.preventDefault(); goJump(); } };

    U.icons(box);
  }

  /* ================= TAB 2 (PAO): TABELA 00–99 EDITÁVEL ================= */
  function renderPaoRowsHtml(query) {
    const q = U.norm(query);
    const rows = Store.codes.filter(c => {
      if (!q) return true;
      const x = Store.s.pao[c];
      const u = DEFAULT_DATA.universes[Number(c[0])]?.name || "";
      return c.includes(q) || U.norm(`${x.p} ${x.a} ${x.o} ${u}`).includes(q);
    });

    if (!rows.length) {
      return `<tr><td colspan="5" class="muted" style="text-align:center;padding:24px">Nenhum código encontrado para “${U.esc(query)}”.</td></tr>`;
    }

    return rows.map(c => {
      const x = Store.s.pao[c];
      const warn = codeIssueReason(c);
      return `
        <tr>
          <td class="mono" style="width:62px;font-weight:700">
            ${c}
            ${warn ? `<span title="${U.esc(warn)}" style="display:inline-block;width:7px;height:7px;border-radius:50%;background:var(--warning);margin-left:4px;vertical-align:middle"></span>` : ""}
          </td>
          <td><input type="text" data-pcode="${c}" data-pfield="p" value="${U.esc(x.p)}" style="padding:7px 10px;font-size:14px" /></td>
          <td><input type="text" data-pcode="${c}" data-pfield="a" value="${U.esc(x.a)}" style="padding:7px 10px;font-size:14px" /></td>
          <td><input type="text" data-pcode="${c}" data-pfield="o" value="${U.esc(x.o)}" style="padding:7px 10px;font-size:14px" /></td>
          <td style="width:46px;text-align:right">
            <button class="icon-btn" data-rowop="${c}" title="Cirurgia assistida em ${c}"><i data-lucide="wrench"></i></button>
          </td>
        </tr>`;
    }).join("");
  }

  function bindPaoTableRows(tbody) {
    U.$$("input[data-pcode]", tbody).forEach(inp => {
      inp.onchange = () => {
        const c = inp.dataset.pcode;
        const f = inp.dataset.pfield;
        const val = inp.value.trim();
        if (!val) {
          inp.value = Store.s.pao[c][f];
          return;
        }
        if (val !== Store.s.pao[c][f]) {
          Store.setPao(c, f, val);
          U.toast(`Código ${c} salvo!`);
        }
      };
      inp.onkeydown = e => {
        if (e.key === "Enter") { e.preventDefault(); inp.blur(); }
      };
    });

    U.$$("[data-rowop]", tbody).forEach(btn => {
      btn.onclick = () => openSurgeryModal(btn.dataset.rowop, () => {
        tbody.innerHTML = renderPaoRowsHtml(paoQuery);
        bindPaoTableRows(tbody);
        U.icons(tbody);
      });
    });
  }

  function renderPaoTableTab(box) {
    box.innerHTML = `
      <div class="card">
        <div class="between" style="margin-bottom:18px;gap:12px">
          <div style="flex:1;min-width:220px">
            <input type="search" id="paoSearchInp" value="${U.esc(paoQuery)}"
              placeholder="Buscar por código, personagem, ação, objeto ou universo..." />
          </div>
          <button class="btn" id="paoCopyMdBtn">
            <i data-lucide="copy"></i> Copiar Markdown (Obsidian)
          </button>
        </div>

        <div style="overflow-x:auto">
          <table class="clean-table" style="min-width:620px">
            <thead>
              <tr>
                <th>Cód.</th>
                <th>Pessoa (P)</th>
                <th>Ação (A)</th>
                <th>Objeto (O)</th>
                <th></th>
              </tr>
            </thead>
            <tbody id="paoTbody">${renderPaoRowsHtml(paoQuery)}</tbody>
          </table>
        </div>
      </div>`;

    const tbody = U.$("#paoTbody", box);
    bindPaoTableRows(tbody);

    const searchInp = U.$("#paoSearchInp", box);
    searchInp.oninput = () => {
      paoQuery = searchInp.value;
      tbody.innerHTML = renderPaoRowsHtml(paoQuery);
      bindPaoTableRows(tbody);
      U.icons(tbody);
    };

    U.$("#paoCopyMdBtn", box).onclick = async () => {
      const md = Store.paoMarkdown();
      try {
        await navigator.clipboard.writeText(md);
        U.toast("Tabela Markdown copiada para o Obsidian!");
      } catch (e) {
        const ta = document.createElement("textarea");
        ta.value = md;
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        ta.remove();
        U.toast("Tabela Markdown copiada!");
      }
    };

    U.icons(box);
  }

  function renderPaoStage() {
    if (!paoRoot) return;
    const box = U.$("#paoStage", paoRoot);
    if (!box) return;
    if (paoTab === "table") renderPaoTableTab(box);
    else renderPaoSurgTab(box);
  }

  Views.pao = {
    openSurgeryModal,

    render(el, params = {}) {
      paoRoot = el;
      if (params.tab) paoTab = params.tab;

      el.innerHTML = `
        <div class="page-head">
          <div>
            <h1>Cirurgia &amp; Tabela PAO</h1>
            <p>Teste verbos sob colisão real de 6 dígitos e edite qualquer código de 00 a 99.</p>
          </div>
        </div>

        <div class="tabs">
          <button class="tab-btn ${paoTab === "surg" ? "active" : ""}" data-ptab="surg">Cirurgia em Tempo Real</button>
          <button class="tab-btn ${paoTab === "table" ? "active" : ""}" data-ptab="table">Tabela 00–99</button>
        </div>

        <div id="paoStage"></div>`;

      U.$$(".tab-btn[data-ptab]", el).forEach(b => {
        b.onclick = () => {
          paoTab = b.dataset.ptab;
          U.$$(".tab-btn[data-ptab]", el).forEach(x => x.classList.toggle("active", x.dataset.ptab === paoTab));
          renderPaoStage();
        };
      });

      renderPaoStage();
      U.icons(el);

      if (params.code !== undefined) {
        openSurgeryModal(params.code, () => renderPaoStage());
      }
    },

    onKey(e) {
      const tag = document.activeElement?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (paoTab === "surg" && stressState) {
        if (stressState.phase === "prompt" && (e.code === "Space" || e.key === "Enter")) {
          e.preventDefault();
          triggerStressReveal();
        } else if (stressState.phase === "reveal" && (e.code === "Space" || e.key === "Enter")) {
          e.preventDefault();
          advanceStress(true);
        }
      }
    },

    leave() {
      paoRoot = null;
    }
  };
})();
