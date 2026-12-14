/* ==========================================================================
   Dojo da Memória v3 — Livros, PDF, Poemas da Internet & Tradutor de Abstrações
   Treino de sequência de palavras ancorado em Palácios + Recall com diff exato
   ========================================================================== */

(() => {
  // Coletânea clássica instantânea (funciona inclusive 100% offline no celular/avião)
  const CURATED_CLASSICS = [
    {
      id: "cur_fidelidade",
      title: "Soneto de Fidelidade — Vinicius de Moraes",
      author: "Vinicius de Moraes",
      source: "Poema clássico",
      chunkSize: 0,
      text: [
        "De tudo, ao meu amor serei atento",
        "Antes, e com tal zelo, e sempre, e tanto",
        "Que mesmo em face do maior encanto",
        "Dele se encante mais meu pensamento.",
        "Quero vivê-lo em cada vão momento",
        "E em seu louvor hei de espalhar meu canto",
        "E rir meu riso e derramar meu pranto",
        "Ao seu pesar ou seu contentamento.",
        "E assim, quando mais tarde me procure",
        "Quem sabe a morte, angústia de quem vive",
        "Quem sabe a solidão, fim de quem ama",
        "Eu possa me dizer do amor (que tive):",
        "Que não seja imortal, posto que é chama",
        "Mas que seja infinito enquanto dure."
      ].join("\n")
    },
    {
      id: "cur_tabacaria",
      title: "Tabacaria (Abertura) — Fernando Pessoa / Álvaro de Campos",
      author: "Fernando Pessoa",
      source: "Poema clássico",
      chunkSize: 0,
      text: [
        "Não sou nada.",
        "Nunca serei nada.",
        "Não posso querer ser nada.",
        "À parte isso, tenho em mim todos os sonhos do mundo.",
        "Janelas do meu quarto,",
        "Do meu quarto de um dos milhões do mundo que ninguém sabe quem é",
        "(E se soubessem quem é, o que saberiam?),",
        "Dais para o mistério de uma rua cruzada constantemente por gente,",
        "Para uma rua inacessível a todos os pensamentos,",
        "Real, impossivelmente real, certa, desconhecidamente certa,",
        "Com o mistério das coisas por baixo das pedras e dos seres,",
        "Com a morte a pôr umidade nas paredes e cabelos brancos nos homens,",
        "Com o Destino a conduzir a carroça de tudo pela estrada de nada."
      ].join("\n")
    },
    {
      id: "cur_mar_portugues",
      title: "Mar Português — Fernando Pessoa",
      author: "Fernando Pessoa",
      source: "Poema clássico",
      chunkSize: 0,
      text: [
        "Ó mar salgado, quanto do teu sal",
        "São lágrimas de Portugal!",
        "Por te cruzarmos, quantas mães choraram,",
        "Quantos filhos em vão rezaram!",
        "Quantas noivas ficaram por casar",
        "Para que fosses nosso, ó mar!",
        "Valeu a pena? Tudo vale a pena",
        "Se a alma não é pequena.",
        "Quem quer passar além do Bojador",
        "Tem que passar além da dor.",
        "Deus ao mar o perigo e o abismo deu,",
        "Mas nele é que espelhou o céu."
      ].join("\n")
    },
    {
      id: "cur_corvo",
      title: "O Corvo (Abertura) — Edgar Allan Poe (Trad. Machado de Assis)",
      author: "Edgar Allan Poe / Machado de Assis",
      source: "Poema clássico",
      chunkSize: 0,
      text: [
        "Em certo dia, à hora, à hora",
        "Da meia-noite que apavora,",
        "Eu, caindo de sono e exausto de fadiga,",
        "Ao pé de muita lauda antiga,",
        "De uma velha doutrina, agora morta,",
        "Ia pensando, quando ouvi à porta",
        "Do meu quarto um soar devagarinho,",
        "E disse estas palavras tais:",
        "“É alguém que me bate à porta de mansinho;",
        "Há de ser isso e nada mais.”"
      ].join("\n")
    },
    {
      id: "cur_bras_cubas",
      title: "Memórias Póstumas de Brás Cubas (Abertura) — Machado de Assis",
      author: "Machado de Assis",
      source: "Livro clássico",
      chunkSize: 5,
      text: "Ao verme que primeiro roeu as frias carnes do meu cadáver dedico como saudosa lembrança estas Memórias Póstumas. Algum tempo hesitei se devia abrir estas memórias pelo princípio ou pelo fim, isto é, se poria em primeiro lugar o meu nascimento ou a minha morte. Suposto o uso vulgar seja começar pelo nascimento, duas considerações me levaram a adotar diferente método: a primeira é que eu não sou propriamente um autor defunto, mas um defunto autor, para quem a campa foi outro berço; a segunda é que o escrito ficaria assim mais galante e mais novo."
    },
    {
      id: "cur_lusiadas",
      title: "Os Lusíadas (Canto I, Estrofes 1–2) — Luís de Camões",
      author: "Luís de Camões",
      source: "Poema épico",
      chunkSize: 0,
      text: [
        "As armas e os barões assinalados,",
        "Que da ocidental praia Lusitana,",
        "Por mares nunca de antes navegados,",
        "Passaram ainda além da Taprobana,",
        "Em perigos e guerras esforçados,",
        "Mais do que prometia a força humana,",
        "E entre gente remota edificaram",
        "Novo Reino, que tanto sublimaram;",
        "E também as memórias gloriosas",
        "Daqueles Reis, que foram dilatando",
        "A Fé, o Império, e as terras viciosas",
        "De África e de Ásia andaram devastando;",
        "E aqueles, que por obras valerosas",
        "Se vão da lei da Morte libertando;",
        "Cantando espalharei por toda parte,",
        "Se a tanto me ajudar o engenho e arte."
      ].join("\n")
    }
  ];

  const SEARCH_CHIPS = [
    "Machado de Assis",
    "Fernando Pessoa",
    "Camões",
    "Poe",
    "Marcus Aurelius"
  ];

  const CHUNK_OPTIONS = [
    [3, "3 palavras"],
    [5, "5 palavras"],
    [8, "8 palavras"],
    [0, "Por verso/linha"]
  ];

  function chunkLabel(sz) {
    const n = parseInt(sz, 10) || 0;
    if (n <= 0) return "Por verso/linha";
    return `${n} palavras`;
  }

  function countWords(txt) {
    return String(txt || "").trim().split(/\s+/).filter(Boolean).length;
  }

  function sourceBadgeClass(src) {
    const s = String(src || "").toLowerCase();
    if (s.includes("pdf")) return "badge-danger";
    if (s.includes("internet") || s.includes("gutenberg") || s.includes("wikip") || s.includes("poetry")) return "badge-primary";
    if (s.includes("poema") || s.includes("livro")) return "badge-success";
    return "";
  }

  // Alinhamento palavra a palavra via LCS preservando pontuação e quebras originais
  function wordDiffMarkup(answer, target) {
    const rawParts = String(target || "").split(/([A-Za-zÀ-ÖØ-öø-ÿ0-9]+)/g);
    const targetWords = [];
    rawParts.forEach((part, idx) => {
      if (idx % 2 === 1) {
        const n = U.norm(part);
        if (n) targetWords.push({ partIdx: idx, raw: part, norm: n });
      }
    });

    const ansWords = U.norm(answer).split(" ").filter(Boolean);
    const m = ansWords.length;
    const n = targetWords.length;

    if (!n) return { html: "", pct: 100, hits: 0, total: 0 };

    // Tabela LCS
    const dp = Array.from({ length: m + 1 }, () => new Uint16Array(n + 1));
    for (let i = 1; i <= m; i++) {
      const aw = ansWords[i - 1];
      for (let j = 1; j <= n; j++) {
        if (aw === targetWords[j - 1].norm) dp[i][j] = dp[i - 1][j - 1] + 1;
        else dp[i][j] = dp[i - 1][j] >= dp[i][j - 1] ? dp[i - 1][j] : dp[i][j - 1];
      }
    }

    // Backtrack para marcar cada palavra do texto-alvo como acerto ou omissão
    const hitSet = new Set();
    let i = m, j = n;
    while (i > 0 && j > 0) {
      if (ansWords[i - 1] === targetWords[j - 1].norm) {
        hitSet.add(targetWords[j - 1].partIdx);
        i--;
        j--;
      } else if (dp[i - 1][j] >= dp[i][j - 1]) {
        i--;
      } else {
        j--;
      }
    }

    const lcsScore = Math.round(U.wordLCS(answer, target) * 100);
    const html = rawParts.map((part, idx) => {
      if (idx % 2 === 1 && U.norm(part)) {
        return hitSet.has(idx)
          ? `<span class="diff-hit">${U.esc(part)}</span>`
          : `<span class="diff-miss">${U.esc(part)}</span>`;
      }
      return U.esc(part).replace(/\n/g, "<br>");
    }).join("");

    return { html, pct: lcsScore, hits: hitSet.size, total: n };
  }

  // Carregamento sob demanda e configuração do PDF.js local
  async function ensurePdfJs() {
    if (!window.pdfjsLib) {
      await new Promise((resolve, reject) => {
        const sc = document.createElement("script");
        sc.src = "vendor/pdf.min.js";
        sc.onload = resolve;
        sc.onerror = () => reject(new Error("Não foi possível carregar vendor/pdf.min.js"));
        document.head.appendChild(sc);
      });
    }
    if (!window.pdfjsLib) throw new Error("Biblioteca PDF indisponível.");
    window.pdfjsLib.GlobalWorkerOptions.workerSrc = "vendor/pdf.worker.min.js";
    return window.pdfjsLib;
  }

  async function openPdfDocument(arrayBuffer) {
    const pdfjsLib = await ensurePdfJs();
    const copy1 = new Uint8Array(arrayBuffer.slice(0));
    try {
      return await pdfjsLib.getDocument({ data: copy1 }).promise;
    } catch (err) {
      // Fallback caso aberto diretamente em file:// sem suporte a Web Worker
      const copy2 = new Uint8Array(arrayBuffer.slice(0));
      return await pdfjsLib.getDocument({ data: copy2, disableWorker: true }).promise;
    }
  }

  async function extractPdfPages(doc, startPage, endPage) {
    const s = Math.max(1, Math.min(doc.numPages, parseInt(startPage, 10) || 1));
    const e = Math.max(s, Math.min(doc.numPages, parseInt(endPage, 10) || s));
    const pagesText = [];

    for (let p = s; p <= e; p++) {
      const page = await doc.getPage(p);
      const tc = await page.getTextContent();
      const lines = [];
      let cur = "";
      let lastY = null;

      for (const item of tc.items) {
        if (typeof item.str !== "string") continue;
        const y = item.transform ? Math.round(item.transform[5]) : null;
        if (lastY !== null && y !== null && Math.abs(y - lastY) > 4) {
          if (cur.trim()) lines.push(cur.trim());
          cur = item.str;
        } else {
          const needSpace = cur && !cur.endsWith(" ") && !cur.endsWith("-") && item.str && !item.str.startsWith(" ");
          cur += (needSpace ? " " : "") + item.str;
        }
        if (item.hasEOL) {
          if (cur.trim()) lines.push(cur.trim());
          cur = "";
          lastY = null;
        } else if (y !== null) {
          lastY = y;
        }
      }
      if (cur.trim()) lines.push(cur.trim());
      if (lines.length) pagesText.push(lines.join("\n"));
    }

    return pagesText
      .join("\n\n")
      .replace(/-\n([a-zà-öø-ÿ])/g, "$1")
      .replace(/[ \t]+/g, " ")
      .trim();
  }

  async function fetchJsonWithTimeout(url, timeoutMs = 7500) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      const res = await fetch(url, { signal: ctrl.signal });
      if (!res.ok) throw new Error("HTTP " + res.status);
      return await res.json();
    } finally {
      clearTimeout(timer);
    }
  }

  async function fetchTextWithTimeout(url, timeoutMs = 6500) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      const res = await fetch(url, { signal: ctrl.signal });
      if (!res.ok) throw new Error("HTTP " + res.status);
      return await res.text();
    } finally {
      clearTimeout(timer);
    }
  }

  /* ========================================================================
     VIEW PRINCIPAL: Views.reading
     ======================================================================== */
  Views.reading = {
    tab: "library",
    importMode: "pdf",

    // Estado de importação (PDF / Internet / Colar)
    pdfState: null,
    webState: {
      query: "",
      loading: false,
      searched: false,
      results: [],
      importingId: null
    },
    draft: null, // { title, source, rawText, chunkSize }

    // Estado do Treinador de Sequência de Palavras
    trainer: null,

    // Estado do Tradutor de Abstração (3s)
    absDrill: null,

    // Timers e reconhecimento de voz ativos
    _flashTimer: null,
    _absRaf: null,
    _rec: null,

    render(el, params = {}) {
      this.el = el;
      this.stopTimers();
      if (params.tab) this.tab = params.tab;
      if (params.importMode) this.importMode = params.importMode;
      if (params.itemId) {
        this.openTrainer(params.itemId, false);
      }
      this.draw();
    },

    leave() {
      this.stopTimers();
    },

    stopTimers() {
      if (this._flashTimer) {
        clearInterval(this._flashTimer);
        this._flashTimer = null;
      }
      if (this.trainer) this.trainer.autoFlash = false;
      if (this._absRaf) {
        cancelAnimationFrame(this._absRaf);
        this._absRaf = null;
      }
      if (this._rec) {
        try { this._rec.stop(); } catch (e) {}
        this._rec = null;
      }
    },

    onKey(e) {
      const tag = (e.target && e.target.tagName) || "";
      const inInput = tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";

      // Atalhos na etapa de Memorização da Sequência
      if (this.trainer && this.trainer.stage === "memorize" && !inInput) {
        if (e.key === "ArrowRight" || e.key === " ") {
          e.preventDefault();
          this.stepTrainer(1);
        } else if (e.key === "ArrowLeft") {
          e.preventDefault();
          this.stepTrainer(-1);
        } else if (e.key === "Enter") {
          e.preventDefault();
          this.startRecall();
        }
      }
    },

    draw() {
      this.stopTimers();

      // Se um livro/poema estiver aberto no Treinador de Sequência, foca 100% nele
      if (this.trainer) {
        const item = Store.s.library.find(x => x.id === this.trainer.itemId);
        if (item) {
          this.drawTrainer(item);
          U.icons(this.el);
          return;
        }
        this.trainer = null;
      }

      // Se o Drill de Abstração estiver rodando na Arena, foca 100% nele
      if (this.absDrill && this.tab === "abstract") {
        this.drawAbstractArena();
        U.icons(this.el);
        return;
      }

      this.el.innerHTML = `
        <div class="page-head">
          <div>
            <h1>Livros, PDF &amp; Poemas</h1>
            <p>Importe um PDF ou busque obras na internet. O Dojo divide o texto em sequência de palavras e testa seu recall.</p>
          </div>
          ${this.tab === "library" ? `
            <button class="btn btn-primary" id="topGoImport">
              <i data-lucide="plus"></i> Importar PDF ou Buscar na Internet
            </button>
          ` : ""}
        </div>

        <div class="tabs" role="tablist">
          <button class="tab-btn ${this.tab === "library" ? "active" : ""}" data-tab="library">
            <i data-lucide="book-open"></i> Meus Livros &amp; Poemas
          </button>
          <button class="tab-btn ${this.tab === "import" ? "active" : ""}" data-tab="import">
            <i data-lucide="file-plus-2"></i> + Adicionar (PDF / Internet / Texto)
          </button>
          <button class="tab-btn ${this.tab === "abstract" ? "active" : ""}" data-tab="abstract">
            <i data-lucide="zap"></i> Tradutor de Abstração (3s)
          </button>
        </div>

        <div id="readingBody"></div>
      `;

      U.$$("[data-tab]", this.el).forEach(btn => {
        btn.onclick = () => {
          this.tab = btn.dataset.tab;
          this.draw();
        };
      });

      const topImp = U.$("#topGoImport", this.el);
      if (topImp) {
        topImp.onclick = () => {
          this.tab = "import";
          this.draw();
        };
      }

      const body = U.$("#readingBody", this.el);
      if (this.tab === "library") this.drawLibrary(body);
      else if (this.tab === "import") this.drawImport(body);
      else if (this.tab === "abstract") this.drawAbstractSetup(body);

      U.icons(this.el);
    },

    /* ======================================================================
       ABA 1: MEUS LIVROS & POEMAS (library)
       ====================================================================== */
    drawLibrary(body) {
      const items = Store.s.library;

      if (!items.length) {
        body.innerHTML = `
          <div class="card" style="text-align:center;padding:44px 24px">
            <div class="action-icon" style="margin:0 auto 14px"><i data-lucide="book-open"></i></div>
            <h3 style="margin:0 0 8px">Sua biblioteca está vazia</h3>
            <p class="muted" style="max-width:46ch;margin:0 auto 20px">
              Envie um arquivo PDF do seu computador/celular ou busque poemas e livros clássicos gratuitamente na internet.
            </p>
            <div class="row" style="justify-content:center">
              <button class="btn btn-primary" id="emptyGoImport">
                <i data-lucide="plus"></i> + Importar PDF ou Buscar na Internet
              </button>
              <button class="btn" id="restoreSamples">
                <i data-lucide="rotate-ccw"></i> Restaurar Camões &amp; Pessoa
              </button>
            </div>
          </div>
        `;
        U.$("#emptyGoImport", body).onclick = () => {
          this.tab = "import";
          this.draw();
        };
        U.$("#restoreSamples", body).onclick = () => {
          DEFAULT_DATA.sampleTexts.forEach(t => {
            Store.addLibraryItem({ title: t.title, source: t.source, rawText: t.text, chunkSize: t.chunkSize });
          });
          U.toast("Poemas clássicos restaurados!");
          this.draw();
        };
        return;
      }

      body.innerHTML = `
        <div class="grid grid-2" id="libGrid">
          ${items.map(it => {
            const words = countWords(it.rawText);
            const totalChunks = it.chunks.length;
            const mastered = it.chunks.filter(c => c.best != null && c.best >= 85).length;
            const curSize = parseInt(it.chunkSize, 10) || 0;
            const previewSnippet = String(it.rawText || "").replace(/\s+/g, " ").slice(0, 125) + (String(it.rawText || "").length > 125 ? "…" : "");

            return `
              <div class="card" style="display:flex;flex-direction:column;justify-content:space-between;gap:16px">
                <div>
                  <div class="between" style="align-items:flex-start;margin-bottom:10px">
                    <span class="badge ${sourceBadgeClass(it.source)}">${U.esc(it.source || "Texto")}</span>
                    <span class="subtle mono" style="font-size:12px">
                      ${words} palavras · ${totalChunks} ${totalChunks === 1 ? "sequência" : "sequências"}
                    </span>
                  </div>

                  <h3 style="margin:0 0 8px;font-size:18px;line-height:1.3">${U.esc(it.title)}</h3>
                  <p class="muted" style="margin:0 0 14px;font-size:13.5px;line-height:1.5">${U.esc(previewSnippet)}</p>

                  ${mastered > 0 ? `
                    <div style="margin-bottom:12px">
                      <span class="badge badge-success">✓ ${mastered} de ${totalChunks} sequências dominadas</span>
                    </div>
                  ` : ""}

                  <div class="field" style="margin-bottom:4px">
                    <label style="font-size:12.5px">Como separar a sequência</label>
                    <select data-rechunk="${U.esc(it.id)}" style="padding:8px 12px;font-size:14px">
                      ${CHUNK_OPTIONS.map(([val, lbl]) => `
                        <option value="${val}" ${curSize === val ? "selected" : ""}>${lbl}</option>
                      `).join("")}
                    </select>
                  </div>
                </div>

                <div class="between" style="padding-top:12px;border-top:1px solid var(--border)">
                  <button class="btn btn-primary" data-train="${U.esc(it.id)}">
                    <i data-lucide="play"></i> Memorizar sequência
                  </button>
                  <button class="btn btn-danger btn-sm" data-del="${U.esc(it.id)}" title="Excluir texto">
                    <i data-lucide="trash-2"></i> Excluir
                  </button>
                </div>
              </div>
            `;
          }).join("")}
        </div>

        <div class="card-subtle between" style="margin-top:20px">
          <div>
            <b style="font-size:15px">Quer memorizar um novo livro, capítulo em PDF ou poema?</b>
            <div class="muted" style="font-size:13.5px">Extraia páginas específicas de qualquer PDF ou importe direto da internet.</div>
          </div>
          <button class="btn" id="bottomGoImport">
            <i data-lucide="plus"></i> + Importar PDF ou Buscar na Internet
          </button>
        </div>
      `;

      U.$$("[data-rechunk]", body).forEach(sel => {
        sel.onchange = () => {
          const id = sel.dataset.rechunk;
          const size = parseInt(sel.value, 10) || 0;
          Store.rechunkItem(id, size);
          const updated = Store.s.library.find(x => x.id === id);
          U.toast(`Separado em: ${chunkLabel(size)} (${updated ? updated.chunks.length : 0} sequências).`);
          this.draw();
        };
      });

      U.$$("[data-train]", body).forEach(btn => {
        btn.onclick = () => {
          this.openTrainer(btn.dataset.train, true);
        };
      });

      U.$$("[data-del]", body).forEach(btn => {
        btn.onclick = () => {
          const id = btn.dataset.del;
          const it = Store.s.library.find(x => x.id === id);
          if (!it) return;
          App.modal(`
            <h3 style="margin-top:0">Excluir da biblioteca?</h3>
            <p class="muted">O texto <b>${U.esc(it.title)}</b> e suas anotações de sequência serão removidos.</p>
            <div class="row" style="justify-content:flex-end;margin-top:18px">
              <button class="btn" id="delCancel">Cancelar</button>
              <button class="btn btn-danger" id="delConfirm">Sim, excluir</button>
            </div>
          `, (m, close) => {
            U.$("#delCancel", m).onclick = close;
            U.$("#delConfirm", m).onclick = () => {
              Store.deleteLibraryItem(id);
              close();
              U.toast("Texto removido da biblioteca.");
              this.draw();
            };
          });
        };
      });

      U.$("#bottomGoImport", body).onclick = () => {
        this.tab = "import";
        this.draw();
      };
    },

    /* ======================================================================
       ABA 2: + ADICIONAR (PDF / INTERNET / TEXTO)
       ====================================================================== */
    drawImport(body) {
      body.innerHTML = `
        <div style="margin-bottom:20px">
          ${App.pills("impMode", [
            ["pdf", "📄 Enviar PDF"],
            ["web", "🌐 Buscar na Internet"],
            ["paste", "✍️ Colar Texto"]
          ], this.importMode)}
        </div>
        <div id="importModePane"></div>
      `;

      App.bindPills(body, (_, val) => {
        this.importMode = val;
        this.draft = null;
        this.draw();
      });

      const pane = U.$("#importModePane", body);
      if (this.importMode === "pdf") this.drawImportPdf(pane);
      else if (this.importMode === "web") this.drawImportWeb(pane);
      else this.drawImportPaste(pane);
    },

    // --- Opção A: Enviar PDF ---
    drawImportPdf(pane) {
      const ps = this.pdfState;

      pane.innerHTML = `
        <div class="card">
          <h3 class="card-title">
            <span>📄 Extrair Livro ou Apostila em PDF</span>
            ${ps ? `<span class="badge badge-danger">${ps.numPages} ${ps.numPages === 1 ? "página" : "páginas"} no PDF</span>` : ""}
          </h3>

          <div id="pdfDropzone" class="card-subtle" style="text-align:center;padding:28px 20px;border-style:dashed;cursor:pointer">
            <div class="action-icon" style="margin:0 auto 10px"><i data-lucide="file-up"></i></div>
            <div style="font-weight:600;font-size:15.5px;margin-bottom:4px">
              ${ps ? `Arquivo carregado: ${U.esc(ps.fileName)}` : "Clique para escolher um arquivo .PDF ou arraste-o aqui"}
            </div>
            <div class="muted" style="font-size:13.5px;margin-bottom:14px">
              Processamento 100% local e privado no seu aparelho. Escolha o intervalo de páginas para não sobrecarregar a sessão.
            </div>
            <label class="btn btn-primary" style="cursor:pointer" id="pdfPickLabel">
              <i data-lucide="folder-open"></i> ${ps ? "Trocar arquivo PDF" : "Selecionar arquivo PDF"}
              <input type="file" id="pdfFileInput" accept=".pdf,application/pdf" hidden>
            </label>
          </div>

          ${ps ? `
            <div class="divider"></div>

            <div class="card-subtle" style="margin-bottom:18px">
              <div class="between" style="margin-bottom:10px">
                <b>Intervalo de páginas para extrair</b>
                <span class="subtle" style="font-size:13px">Total disponível: 1 até ${ps.numPages}</span>
              </div>
              <div class="grid grid-3" style="align-items:end">
                <div class="field" style="margin-bottom:0">
                  <label>Página inicial</label>
                  <input type="number" id="pdfStartPage" min="1" max="${ps.numPages}" value="${ps.startPage}">
                </div>
                <div class="field" style="margin-bottom:0">
                  <label>Página final</label>
                  <input type="number" id="pdfEndPage" min="1" max="${ps.numPages}" value="${ps.endPage}">
                </div>
                <div>
                  <button class="btn btn-primary" id="pdfExtractBtn" style="width:100%" ${ps.extracting ? "disabled" : ""}>
                    <i data-lucide="sparkles"></i> ${ps.extracting ? "Extraindo…" : "Extrair páginas"}
                  </button>
                </div>
              </div>
            </div>

            <div class="grid grid-2">
              <div class="field">
                <label>Título para salvar na biblioteca</label>
                <input type="text" id="pdfTitle" value="${U.esc(ps.title)}">
              </div>
              <div class="field">
                <label>Separar a cada X palavras</label>
                <select id="pdfChunkSize">
                  ${CHUNK_OPTIONS.map(([v, l]) => `<option value="${v}" ${(parseInt(ps.chunkSize, 10) === v) ? "selected" : ""}>${l}</option>`).join("")}
                </select>
              </div>
            </div>

            <div class="field">
              <div class="between" style="margin-bottom:6px">
                <label style="margin-bottom:0">Prévia editável do trecho extraído (você pode limpar cabeçalhos ou ajustar)</label>
                <span class="badge" id="pdfLiveStats"></span>
              </div>
              <textarea id="pdfPreviewText" rows="8" placeholder="O texto extraído das páginas selecionadas aparecerá aqui…">${U.esc(ps.extractedText)}</textarea>
            </div>

            <div class="row">
              <button class="btn btn-primary btn-lg" id="pdfSaveTrain">
                <i data-lucide="play"></i> Salvar e Começar a Memorizar
              </button>
              <button class="btn" id="pdfSaveOnly">
                Salvar na Biblioteca
              </button>
            </div>
          ` : ""}
        </div>
      `;

      const fileInput = U.$("#pdfFileInput", pane);
      const dropzone = U.$("#pdfDropzone", pane);
      const pickLabel = U.$("#pdfPickLabel", pane);

      pickLabel.onclick = e => e.stopPropagation();
      dropzone.onclick = e => {
        if (e.target === fileInput || pickLabel.contains(e.target)) return;
        fileInput.click();
      };
      dropzone.ondragover = e => { e.preventDefault(); dropzone.style.borderColor = "var(--primary)"; };
      dropzone.ondragleave = () => { dropzone.style.borderColor = ""; };
      dropzone.ondrop = e => {
        e.preventDefault();
        dropzone.style.borderColor = "";
        const f = e.dataTransfer?.files?.[0];
        if (f) this.handlePdfFile(f);
      };
      fileInput.onchange = e => {
        const f = e.target.files?.[0];
        if (f) this.handlePdfFile(f);
      };

      if (ps) {
        const titleEl = U.$("#pdfTitle", pane);
        const chunkEl = U.$("#pdfChunkSize", pane);
        const textEl = U.$("#pdfPreviewText", pane);
        const statsEl = U.$("#pdfLiveStats", pane);

        const refreshStats = () => {
          ps.title = titleEl.value;
          ps.chunkSize = parseInt(chunkEl.value, 10) || 0;
          ps.extractedText = textEl.value;
          const w = countWords(ps.extractedText);
          const c = Store.makeChunks(ps.extractedText, ps.chunkSize).length;
          statsEl.textContent = `${w} palavras · ${c} sequências`;
        };
        titleEl.oninput = refreshStats;
        chunkEl.onchange = refreshStats;
        textEl.oninput = refreshStats;
        refreshStats();

        const runRangeExtract = async () => {
          const s = Math.max(1, Math.min(ps.numPages, parseInt(U.$("#pdfStartPage", pane).value, 10) || 1));
          const e = Math.max(s, Math.min(ps.numPages, parseInt(U.$("#pdfEndPage", pane).value, 10) || s));
          ps.startPage = s;
          ps.endPage = e;
          ps.extracting = true;
          this.draw();
          try {
            const txt = await extractPdfPages(ps.doc, s, e);
            ps.extractedText = txt;
            ps.title = `${ps.baseName} (p. ${s}${e > s ? "–" + e : ""})`;
            if (!txt) U.toast("Nenhum texto selecionável encontrado nessas páginas (PDF pode ser imagem escaneada).");
            else U.toast(`Páginas ${s} a ${e} extraídas!`);
          } catch (err) {
            U.toast("Erro ao extrair páginas do PDF.");
          } finally {
            ps.extracting = false;
            this.draw();
          }
        };

        U.$("#pdfExtractBtn", pane).onclick = runRangeExtract;

        const savePdfItem = startNow => {
          const rawText = textEl.value.trim();
          if (!rawText) { U.toast("Extraia ou digite algum texto antes de salvar."); return; }
          const item = Store.addLibraryItem({
            title: titleEl.value.trim() || ps.baseName || "Livro PDF",
            source: "PDF",
            rawText,
            chunkSize: parseInt(chunkEl.value, 10)
          });
          this.pdfState = null;
          U.toast("PDF salvo em Meus Livros & Poemas!");
          if (startNow) {
            this.openTrainer(item.id, true);
          } else {
            this.tab = "library";
            this.draw();
          }
        };

        U.$("#pdfSaveTrain", pane).onclick = () => savePdfItem(true);
        U.$("#pdfSaveOnly", pane).onclick = () => savePdfItem(false);
      }
    },

    async handlePdfFile(file) {
      U.toast("Lendo arquivo PDF…");
      try {
        const buf = await file.arrayBuffer();
        const doc = await openPdfDocument(buf);
        const baseName = file.name.replace(/\.pdf$/i, "").trim() || "Documento PDF";
        const startPage = 1;
        const endPage = Math.min(5, doc.numPages);
        const extractedText = await extractPdfPages(doc, startPage, endPage);

        this.pdfState = {
          doc,
          fileName: file.name,
          baseName,
          numPages: doc.numPages,
          startPage,
          endPage,
          title: doc.numPages > endPage ? `${baseName} (p. ${startPage}–${endPage})` : baseName,
          chunkSize: 5,
          extractedText,
          extracting: false
        };

        if (!extractedText) {
          U.toast("PDF aberto, mas sem texto selecionável nas primeiras páginas.");
        } else {
          U.toast(`PDF carregado (${doc.numPages} páginas)!`);
        }
        this.draw();
      } catch (err) {
        U.toast("Não foi possível ler este PDF. Verifique se o arquivo é válido.");
      }
    },

    // --- Opção B: Buscar na Internet ---
    drawImportWeb(pane) {
      const ws = this.webState;

      pane.innerHTML = `
        ${this.draft ? `
          <div class="card" style="margin-bottom:20px;border-color:var(--primary)">
            <div class="between" style="margin-bottom:12px">
              <h3 style="margin:0;font-size:18px">✨ Trecho importado — revise e comece a memorizar</h3>
              <button class="btn btn-ghost btn-sm" id="closeDraftBtn">✕ Fechar prévia</button>
            </div>

            <div class="grid grid-2">
              <div class="field">
                <label>Título da obra / poema</label>
                <input type="text" id="draftTitle" value="${U.esc(this.draft.title)}">
              </div>
              <div class="field">
                <label>Como separar a sequência</label>
                <select id="draftChunk">
                  ${CHUNK_OPTIONS.map(([v, l]) => `<option value="${v}" ${parseInt(this.draft.chunkSize, 10) === v ? "selected" : ""}>${l}</option>`).join("")}
                </select>
              </div>
            </div>

            <div class="field">
              <div class="between" style="margin-bottom:6px">
                <label style="margin-bottom:0">Recorte exatamente o poema, estrofe ou capítulo que deseja memorizar</label>
                <span class="badge badge-primary" id="draftStats"></span>
              </div>
              <textarea id="draftText" rows="9">${U.esc(this.draft.rawText)}</textarea>
            </div>

            <div class="row">
              <button class="btn btn-primary btn-lg" id="draftSaveTrain">
                <i data-lucide="play"></i> Salvar e Memorizar
              </button>
              <button class="btn" id="draftSaveOnly">
                Apenas Salvar na Biblioteca
              </button>
            </div>
          </div>
        ` : ""}

        <div class="card" style="margin-bottom:20px">
          <h3 class="card-title" style="margin-bottom:8px">🌐 Buscar Livros, Poemas e Textos na Internet</h3>
          <p class="muted" style="margin:0 0 14px;font-size:14px">
            Pesquisa ao vivo simultânea no <b>Project Gutenberg (Gutendex)</b>, <b>Wikipédia PT</b> e <b>PoetryDB</b>.
          </p>

          <form id="webSearchForm" class="row" style="flex-wrap:nowrap;margin-bottom:12px">
            <input type="search" id="webQueryInput" value="${U.esc(ws.query)}" placeholder="Ex: Dom Casmurro, Fernando Pessoa, Soneto, Camões, Sherlock Holmes…">
            <button type="submit" class="btn btn-primary" ${ws.loading ? "disabled" : ""}>
              <i data-lucide="search"></i> ${ws.loading ? "Buscando…" : "Buscar"}
            </button>
          </form>

          <div class="row" style="gap:6px">
            <span class="subtle" style="font-size:12.5px">Sugestões rápidas:</span>
            ${SEARCH_CHIPS.map(chip => `
              <button type="button" class="btn btn-sm" data-chip="${U.esc(chip)}" style="padding:4px 10px;font-size:12.5px">
                ${U.esc(chip)}
              </button>
            `).join("")}
          </div>

          ${ws.loading ? `
            <div class="card-subtle" style="margin-top:16px;text-align:center">
              <span class="muted">Consultando Project Gutenberg, Wikipédia PT e PoetryDB…</span>
            </div>
          ` : ""}

          ${!ws.loading && ws.searched ? `
            <div class="divider"></div>
            <div class="between" style="margin-bottom:12px">
              <b>Resultados encontrados (${ws.results.length})</b>
              ${ws.results.length ? `<span class="subtle" style="font-size:12.5px">Clique em “Importar trecho” para abrir no editor</span>` : ""}
            </div>
            ${ws.results.length ? `
              <div class="locus-list">
                ${ws.results.map((r, idx) => `
                  <div class="locus-row" style="justify-content:space-between;flex-wrap:wrap;padding:12px 16px">
                    <div style="min-width:220px;flex:1">
                      <div class="row" style="gap:8px;margin-bottom:3px">
                        <span class="badge ${sourceBadgeClass(r.badge)}">${U.esc(r.badge)}</span>
                        <b style="font-size:15px">${U.esc(r.title)}</b>
                      </div>
                      <div class="muted" style="font-size:13px">${U.esc(r.subtitle || "")}</div>
                    </div>
                    <button class="btn btn-primary btn-sm" data-imp-res="${idx}" ${ws.importingId === idx ? "disabled" : ""}>
                      <i data-lucide="download"></i> ${ws.importingId === idx ? "Importando…" : "Importar trecho"}
                    </button>
                  </div>
                `).join("")}
              </div>
            ` : `
              <div class="card-subtle" style="text-align:center">
                <p class="muted" style="margin:0">Nenhum resultado externo encontrado (verifique sua conexão ou tente outro autor). Você pode usar os clássicos instantâneos abaixo mesmo offline!</p>
              </div>
            `}
          ` : ""}
        </div>

        <div class="card">
          <div class="between" style="margin-bottom:12px">
            <div>
              <h3 style="margin:0;font-size:17px">⚡ Clássicos em Domínio Público (Carregamento Instantâneo &amp; Offline)</h3>
              <p class="muted" style="margin:4px 0 0;font-size:13.5px">Toque em qualquer obra abaixo para abrir o texto completo na hora, mesmo sem internet.</p>
            </div>
          </div>

          <div class="grid grid-2">
            ${CURATED_CLASSICS.map(c => `
              <div class="card-subtle between" style="align-items:flex-start;flex-direction:column;gap:10px">
                <div>
                  <span class="badge badge-success" style="margin-bottom:6px">${U.esc(c.source)}</span>
                  <div style="font-weight:700;font-size:15px;line-height:1.3">${U.esc(c.title)}</div>
                  <div class="muted" style="font-size:12.5px;margin-top:4px">${countWords(c.text)} palavras prontas para treino</div>
                </div>
                <button class="btn btn-sm btn-primary" data-curated="${U.esc(c.id)}">
                  <i data-lucide="sparkles"></i> Importar trecho
                </button>
              </div>
            `).join("")}
          </div>
        </div>
      `;

      // Bind do formulário de busca
      const form = U.$("#webSearchForm", pane);
      const qInput = U.$("#webQueryInput", pane);
      form.onsubmit = e => {
        e.preventDefault();
        const q = qInput.value.trim();
        if (!q) { U.toast("Digite o nome de um livro, poema ou autor."); return; }
        this.runWebSearch(q);
      };

      U.$$("[data-chip]", pane).forEach(btn => {
        btn.onclick = () => {
          this.runWebSearch(btn.dataset.chip);
        };
      });

      U.$$("[data-curated]", pane).forEach(btn => {
        btn.onclick = () => {
          const found = CURATED_CLASSICS.find(x => x.id === btn.dataset.curated);
          if (!found) return;
          this.draft = {
            title: found.title,
            source: "Internet · Clássico",
            rawText: found.text,
            chunkSize: found.chunkSize
          };
          U.toast("Obra carregada na prévia! Ajuste se quiser e clique em Salvar e Memorizar.");
          this.draw();
          U.$("#viewport").scrollTo({ top: 0, behavior: "smooth" });
        };
      });

      U.$$("[data-imp-res]", pane).forEach(btn => {
        btn.onclick = () => {
          const idx = parseInt(btn.dataset.impRes, 10);
          const res = ws.results[idx];
          if (res) this.importWebResult(res, idx);
        };
      });

      // Bind do painel de prévia editável (draft)
      if (this.draft) {
        const dTitle = U.$("#draftTitle", pane);
        const dChunk = U.$("#draftChunk", pane);
        const dText = U.$("#draftText", pane);
        const dStats = U.$("#draftStats", pane);

        const syncDraft = () => {
          this.draft.title = dTitle.value;
          this.draft.chunkSize = parseInt(dChunk.value, 10) || 0;
          this.draft.rawText = dText.value;
          const w = countWords(this.draft.rawText);
          const c = Store.makeChunks(this.draft.rawText, this.draft.chunkSize).length;
          dStats.textContent = `${w} palavras · ${c} sequências`;
        };
        dTitle.oninput = syncDraft;
        dChunk.onchange = syncDraft;
        dText.oninput = syncDraft;
        syncDraft();

        U.$("#closeDraftBtn", pane).onclick = () => {
          this.draft = null;
          this.draw();
        };

        const commitDraft = startNow => {
          const txt = dText.value.trim();
          if (!txt) { U.toast("O trecho está vazio."); return; }
          const item = Store.addLibraryItem({
            title: dTitle.value.trim() || "Texto da Internet",
            source: this.draft.source || "Internet",
            rawText: txt,
            chunkSize: parseInt(dChunk.value, 10)
          });
          this.draft = null;
          U.toast("Salvo na biblioteca!");
          if (startNow) this.openTrainer(item.id, true);
          else { this.tab = "library"; this.draw(); }
        };

        U.$("#draftSaveTrain", pane).onclick = () => commitDraft(true);
        U.$("#draftSaveOnly", pane).onclick = () => commitDraft(false);
      }
    },

    async runWebSearch(query) {
      this.webState.query = query;
      this.webState.loading = true;
      this.webState.searched = true;
      this.webState.results = [];
      this.draw();

      const enc = encodeURIComponent(query);
      const gutUrl = `https://gutendex.com/books/?search=${enc}`;
      const wikiUrl = `https://pt.wikipedia.org/w/api.php?action=query&list=search&srsearch=${enc}&format=json&origin=*`;
      const poetryTitleUrl = `https://poetrydb.org/title/${enc}`;
      const poetryAuthorUrl = `https://poetrydb.org/author/${enc}`;

      const [gutRes, wikiRes, pTitleRes, pAuthRes] = await Promise.allSettled([
        fetchJsonWithTimeout(gutUrl, 8000),
        fetchJsonWithTimeout(wikiUrl, 7000),
        fetchJsonWithTimeout(poetryTitleUrl, 6000),
        fetchJsonWithTimeout(poetryAuthorUrl, 6000)
      ]);

      const combined = [];

      // 1. Gutendex (Project Gutenberg)
      if (gutRes.status === "fulfilled" && Array.isArray(gutRes.value?.results)) {
        gutRes.value.results.slice(0, 6).forEach(b => {
          const authors = (b.authors || []).map(a => a.name).join("; ") || "Autor clássico";
          const langs = (b.languages || []).join(", ").toUpperCase();
          combined.push({
            kind: "gutendex",
            badge: "Internet · Gutenberg",
            title: b.title,
            subtitle: `${authors}${langs ? ` (${langs})` : ""}`,
            book: b
          });
        });
      }

      // 2. Wikipédia PT
      if (wikiRes.status === "fulfilled" && Array.isArray(wikiRes.value?.query?.search)) {
        wikiRes.value.query.search.slice(0, 6).forEach(w => {
          const cleanSnippet = String(w.snippet || "").replace(/<[^>]+>/g, "").replace(/&quot;/g, '"').replace(/&amp;/g, "&");
          combined.push({
            kind: "wikipedia",
            badge: "Internet · Wikipédia PT",
            title: w.title,
            subtitle: cleanSnippet,
            pageid: w.pageid
          });
        });
      }

      // 3. PoetryDB (por título e por autor)
      const poems = [];
      if (pTitleRes.status === "fulfilled" && Array.isArray(pTitleRes.value)) poems.push(...pTitleRes.value);
      if (pAuthRes.status === "fulfilled" && Array.isArray(pAuthRes.value)) poems.push(...pAuthRes.value);
      const seenPoems = new Set();
      poems.slice(0, 8).forEach(pm => {
        const key = `${pm.title}__${pm.author}`;
        if (seenPoems.has(key) || !Array.isArray(pm.lines)) return;
        seenPoems.add(key);
        if (combined.length < 18) {
          combined.push({
            kind: "poetrydb",
            badge: "Internet · PoetryDB",
            title: `${pm.title} — ${pm.author || "Poeta"}`,
            subtitle: `${pm.lines.length} versos · "${(pm.lines[0] || "").slice(0, 70)}…"`,
            lines: pm.lines
          });
        }
      });

      this.webState.loading = false;
      this.webState.results = combined;
      this.draw();
    },

    async importWebResult(res, idx) {
      this.webState.importingId = idx;
      this.draw();

      try {
        if (res.kind === "poetrydb") {
          const text = (res.lines || []).join("\n").trim();
          this.draft = {
            title: res.title,
            source: "Internet · PoetryDB",
            rawText: text.slice(0, 8000),
            chunkSize: 0
          };
          U.toast("Poema importado! Revise os versos e salve.");
        } else if (res.kind === "wikipedia") {
          const url = `https://pt.wikipedia.org/w/api.php?action=query&prop=extracts&explaintext=1&pageids=${encodeURIComponent(res.pageid)}&format=json&origin=*`;
          const data = await fetchJsonWithTimeout(url, 8000);
          const page = data?.query?.pages?.[res.pageid];
          const extract = String(page?.extract || "").trim();
          if (!extract) throw new Error("Extrato vazio");
          // Limita a ~3500 caracteres iniciais para facilitar o recorte, mantendo texto limpo
          const trimmed = extract.length > 3600 ? extract.slice(0, 3600).trim() + "\n…" : extract;
          this.draft = {
            title: page?.title || res.title,
            source: "Internet · Wikipédia",
            rawText: trimmed,
            chunkSize: 5
          };
          U.toast("Texto importado da Wikipédia PT! Recorte o trecho desejado.");
        } else if (res.kind === "gutendex") {
          const b = res.book || {};
          const fmts = b.formats || {};
          const txtKey = Object.keys(fmts).find(k => k.startsWith("text/plain") && !k.includes("zip"));
          let loadedText = "";

          if (txtKey && fmts[txtKey]) {
            const httpsUrl = String(fmts[txtKey]).replace(/^http:\/\//i, "https://");
            try {
              const raw = await fetchTextWithTimeout(httpsUrl, 6000);
              // Pula o cabeçalho técnico do Gutenberg se existir
              const marker = raw.indexOf("*** START OF");
              const startIdx = marker >= 0 ? raw.indexOf("\n", marker) + 1 : 0;
              loadedText = raw.slice(startIdx, startIdx + 4500).trim();
            } catch (corsErr) {
              loadedText = "";
            }
          }

          // Fallback elegante caso o servidor de arquivos do Gutenberg bloqueie CORS no navegador
          if (!loadedText) {
            const summaries = Array.isArray(b.summaries) && b.summaries.length ? b.summaries.join("\n\n") : "";
            let wikiExtract = "";
            try {
              const qTitle = encodeURIComponent(b.title.split(/[;:]/)[0]);
              const ws = await fetchJsonWithTimeout(`https://pt.wikipedia.org/w/api.php?action=query&list=search&srsearch=${qTitle}&format=json&origin=*`, 5500);
              const firstPid = ws?.query?.search?.[0]?.pageid;
              if (firstPid) {
                const we = await fetchJsonWithTimeout(`https://pt.wikipedia.org/w/api.php?action=query&prop=extracts&explaintext=1&pageids=${firstPid}&format=json&origin=*`, 5500);
                wikiExtract = String(we?.query?.pages?.[firstPid]?.extract || "").slice(0, 2800).trim();
              }
            } catch (e) {}

            loadedText = [summaries, wikiExtract].filter(Boolean).join("\n\n").trim();
          }

          if (!loadedText) {
            loadedText = `${b.title} — ${(b.authors || []).map(a => a.name).join(", ")}\n\n(Cole aqui o capítulo ou baixe o PDF desta obra para extrair páginas completas.)`;
          }

          const authorStr = (b.authors || [])[0]?.name ? ` — ${b.authors[0].name}` : "";
          this.draft = {
            title: `${b.title}${authorStr}`,
            source: "Internet · Gutenberg",
            rawText: loadedText,
            chunkSize: 5
          };
          U.toast("Obra carregada na prévia editável!");
        }
      } catch (err) {
        U.toast("Não foi possível baixar este trecho agora. Tente outro resultado ou use a coleção offline.");
      } finally {
        this.webState.importingId = null;
        this.draw();
        const vp = U.$("#viewport");
        if (vp) vp.scrollTo({ top: 0, behavior: "smooth" });
      }
    },

    // --- Opção C: Colar Texto ---
    drawImportPaste(pane) {
      pane.innerHTML = `
        <div class="card">
          <h3 class="card-title">✍️ Colar Poema, Trecho de Livro ou Discurso</h3>

          <div class="grid grid-2">
            <div class="field">
              <label>Título</label>
              <input type="text" id="pasteTitle" placeholder="Ex: Dom Casmurro — Cap. 2 / Soneto de Camões">
            </div>
            <div class="field">
              <label>Separar sequência em</label>
              <select id="pasteChunk">
                ${CHUNK_OPTIONS.map(([v, l]) => `<option value="${v}" ${v === 5 ? "selected" : ""}>${l}</option>`).join("")}
              </select>
            </div>
          </div>

          <div class="field">
            <div class="between" style="margin-bottom:6px">
              <label style="margin-bottom:0">Texto para memorizar</label>
              <span class="badge" id="pasteStats">0 palavras · 0 sequências</span>
            </div>
            <textarea id="pasteText" rows="9" placeholder="Cole ou digite aqui os versos ou parágrafos do livro…"></textarea>
          </div>

          <div class="row">
            <button class="btn btn-primary btn-lg" id="pasteSaveTrain">
              <i data-lucide="play"></i> Salvar e Memorizar
            </button>
            <button class="btn" id="pasteSaveOnly">
              Apenas Salvar na Biblioteca
            </button>
          </div>
        </div>
      `;

      const titleEl = U.$("#pasteTitle", pane);
      const chunkEl = U.$("#pasteChunk", pane);
      const textEl = U.$("#pasteText", pane);
      const statsEl = U.$("#pasteStats", pane);

      const updateStats = () => {
        const w = countWords(textEl.value);
        const c = Store.makeChunks(textEl.value, parseInt(chunkEl.value, 10) || 0).length;
        statsEl.textContent = `${w} palavras · ${c} sequências`;
      };
      chunkEl.onchange = updateStats;
      textEl.oninput = updateStats;

      const savePaste = startNow => {
        const rawText = textEl.value.trim();
        if (!rawText) { U.toast("Cole ou digite o texto primeiro."); textEl.focus(); return; }
        const item = Store.addLibraryItem({
          title: titleEl.value.trim() || "Texto personalizado",
          source: "Texto colado",
          rawText,
          chunkSize: parseInt(chunkEl.value, 10)
        });
        U.toast("Texto salvo na biblioteca!");
        if (startNow) this.openTrainer(item.id, true);
        else { this.tab = "library"; this.draw(); }
      };

      U.$("#pasteSaveTrain", pane).onclick = () => savePaste(true);
      U.$("#pasteSaveOnly", pane).onclick = () => savePaste(false);
    },

    /* ======================================================================
       TREINADOR INTERATIVO DE SEQUÊNCIA DE PALAVRAS & RECALL
       ====================================================================== */
    openTrainer(itemId, redraw = true) {
      const item = Store.s.library.find(x => x.id === itemId);
      if (!item) return;
      if (!item.chunks || !item.chunks.length) {
        item.chunks = Store.makeChunks(item.rawText, item.chunkSize);
        Store.save();
      }

      const nextP = Store.nextPalace();
      const total = item.chunks.length;
      const batchEnd = total <= 12 ? total : Math.min(10, total);
      const indices = Array.from({ length: batchEnd }, (_, i) => i);

      this.trainer = {
        itemId: item.id,
        palaceId: nextP ? nextP.id : (Store.activePalaces()[0]?.id || "none"),
        batchStart: 0,
        batchEnd,
        indices,
        customRetry: false,
        stage: "memorize", // "memorize" | "recall"
        pos: 0,
        autoFlash: false,
        flashSec: 3.5,

        // Recall state
        recallMode: "block", // "block" | "full"
        showHints: true,
        rPos: 0,
        blockInput: "",
        blockChecked: null, // { pct, html, answer, chunkIdx }
        blockResults: [],   // [{ chunkIdx, pct, html, answer }]
        fullInput: "",
        fullResult: null    // { overallPct, html, missedIndices, perChunk }
      };

      if (redraw) this.draw();
    },

    setTrainerBatch(start, end) {
      const t = this.trainer;
      if (!t) return;
      this.stopTimers();
      t.batchStart = start;
      t.batchEnd = end;
      t.indices = Array.from({ length: Math.max(0, end - start) }, (_, i) => start + i);
      t.customRetry = false;
      t.stage = "memorize";
      t.pos = 0;
      t.rPos = 0;
      t.blockChecked = null;
      t.blockResults = [];
      t.fullResult = null;
      this.draw();
    },

    stepTrainer(delta) {
      const t = this.trainer;
      if (!t) return;
      const next = t.pos + delta;
      if (next >= 0 && next < t.indices.length) {
        t.pos = next;
        this.draw();
      }
    },

    toggleAutoFlash() {
      const t = this.trainer;
      if (!t) return;
      if (this._flashTimer) {
        clearInterval(this._flashTimer);
        this._flashTimer = null;
        t.autoFlash = false;
        this.draw();
        return;
      }
      t.autoFlash = true;
      this.renderFlashTick();
    },

    renderFlashTick() {
      const t = this.trainer;
      if (!t || !t.autoFlash) return;
      if (this._flashTimer) clearInterval(this._flashTimer);

      // Redesenha preservando o estado autoFlash=true
      const item = Store.s.library.find(x => x.id === t.itemId);
      if (!item) return;
      this.drawTrainer(item, true);
      U.icons(this.el);

      this._flashTimer = setInterval(() => {
        if (!this.trainer || !this.trainer.autoFlash || this.trainer.stage !== "memorize") {
          clearInterval(this._flashTimer);
          this._flashTimer = null;
          return;
        }
        if (this.trainer.pos < this.trainer.indices.length - 1) {
          this.trainer.pos++;
          U.beep(720, 0.03, 0.03);
          const curItem = Store.s.library.find(x => x.id === this.trainer.itemId);
          if (curItem) {
            this.drawTrainer(curItem, true);
            U.icons(this.el);
          }
        } else {
          clearInterval(this._flashTimer);
          this._flashTimer = null;
          this.trainer.autoFlash = false;
          U.beep(980, 0.06, 0.05);
          U.toast("Auto-Flash concluído! Hora do Recall.");
          this.draw();
        }
      }, Math.round((t.flashSec || 3.5) * 1000));
    },

    startRecall() {
      const t = this.trainer;
      if (!t) return;
      this.stopTimers();
      const item = Store.s.library.find(x => x.id === t.itemId);
      if (t.palaceId && t.palaceId !== "none" && item) {
        Store.usePalace(t.palaceId, `Leitura: ${item.title}`);
      }
      t.stage = "recall";
      t.rPos = 0;
      t.blockInput = "";
      t.blockChecked = null;
      t.blockResults = [];
      t.fullInput = "";
      t.fullResult = null;
      this.draw();
    },

    locusForPos(palace, pos) {
      if (!palace || !palace.loci || !palace.loci.length) return null;
      const idx = pos % palace.loci.length;
      return { num: idx + 1, ...palace.loci[idx] };
    },

    drawTrainer(item, keepTimer = false) {
      if (!keepTimer) this.stopTimers();
      const t = this.trainer;
      const palaces = Store.activePalaces();
      const palace = palaces.find(p => p.id === t.palaceId) || null;
      const total = item.chunks.length;

      // Gera opções de lotes de 10 em 10 (ou Todos se pequeno)
      const batchRanges = [];
      if (total <= 12) {
        batchRanges.push({ start: 0, end: total, label: `Todos os blocos (1 a ${total})` });
      } else {
        for (let s = 0; s < total; s += 10) {
          const e = Math.min(total, s + 10);
          const doneAll = item.chunks.slice(s, e).every(c => c.best != null && c.best >= 85);
          batchRanges.push({
            start: s,
            end: e,
            label: `Bloco ${s + 1} a ${e}${doneAll ? " ✓" : ""}`
          });
        }
        batchRanges.push({ start: 0, end: total, label: `Texto inteiro (1 a ${total})` });
      }

      const curRangeVal = t.customRetry ? "retry" : `${t.batchStart}:${t.batchEnd}`;

      this.el.innerHTML = `
        <div class="between" style="margin-bottom:18px">
          <button class="btn btn-sm" id="backToLib">
            <i data-lucide="arrow-left"></i> Voltar aos Livros &amp; Poemas
          </button>
          <div class="row">
            <span class="badge ${sourceBadgeClass(item.source)}">${U.esc(item.source)}</span>
            <span class="subtle mono" style="font-size:13px">${total} sequências no total</span>
          </div>
        </div>

        <div class="card-subtle" style="margin-bottom:20px;padding:16px 20px">
          <div class="between" style="margin-bottom:12px">
            <b style="font-size:17px">${U.esc(item.title)}</b>
            ${App.pills("trStage", [
              ["memorize", "1. Memorizar Sequência"],
              ["recall", "2. Fazer Recall"]
            ], t.stage)}
          </div>

          <div class="grid grid-3" style="gap:12px">
            <div>
              <label style="display:block;font-size:12px;font-weight:600;color:var(--text-2);margin-bottom:4px">Lote de blocos desta sessão</label>
              <select id="trBatchSel" style="padding:8px 11px;font-size:13.5px">
                ${t.customRetry ? `<option value="retry" selected>Apenas blocos com erro (${t.indices.length})</option>` : ""}
                ${batchRanges.map(r => `
                  <option value="${r.start}:${r.end}" ${curRangeVal === `${r.start}:${r.end}` ? "selected" : ""}>${r.label}</option>
                `).join("")}
              </select>
            </div>

            <div>
              <label style="display:block;font-size:12px;font-weight:600;color:var(--text-2);margin-bottom:4px">Palácio para ancorar cada sequência</label>
              <select id="trPalaceSel" style="padding:8px 11px;font-size:13.5px">
                <option value="none" ${!palace ? "selected" : ""}>Sem palácio (apenas sequência)</option>
                ${palaces.map(p => `
                  <option value="${U.esc(p.id)}" ${palace && palace.id === p.id ? "selected" : ""}>
                    ${U.esc(p.name)} (${p.loci.length} lóci)
                  </option>
                `).join("")}
              </select>
            </div>

            <div>
              <label style="display:block;font-size:12px;font-weight:600;color:var(--text-2);margin-bottom:4px">Separar sequência em</label>
              <select id="trChunkSel" style="padding:8px 11px;font-size:13.5px">
                ${CHUNK_OPTIONS.map(([v, l]) => `
                  <option value="${v}" ${(parseInt(item.chunkSize, 10) || 0) === v ? "selected" : ""}>${l}</option>
                `).join("")}
              </select>
            </div>
          </div>
        </div>

        <div id="trainerStagePane"></div>
      `;

      U.$("#backToLib", this.el).onclick = () => {
        this.stopTimers();
        this.trainer = null;
        this.tab = "library";
        this.draw();
      };

      App.bindPills(this.el, (name, val) => {
        if (name === "trStage") {
          if (val === "recall") this.startRecall();
          else {
            this.stopTimers();
            t.stage = "memorize";
            this.draw();
          }
        }
      });

      U.$("#trBatchSel", this.el).onchange = e => {
        if (e.target.value === "retry") return;
        const [s, end] = e.target.value.split(":").map(Number);
        this.setTrainerBatch(s, end);
      };

      U.$("#trPalaceSel", this.el).onchange = e => {
        t.palaceId = e.target.value;
        this.draw();
      };

      U.$("#trChunkSel", this.el).onchange = e => {
        const sz = parseInt(e.target.value, 10) || 0;
        Store.rechunkItem(item.id, sz);
        const newTotal = item.chunks.length;
        const newEnd = newTotal <= 12 ? newTotal : Math.min(10, newTotal);
        this.setTrainerBatch(0, newEnd);
        U.toast(`Texto redividido em ${chunkLabel(sz)} (${newTotal} sequências).`);
      };

      const stagePane = U.$("#trainerStagePane", this.el);
      if (t.stage === "memorize") this.drawMemorizeStage(stagePane, item, palace);
      else this.drawRecallStage(stagePane, item, palace);
    },

    // --- Etapa 1: Memorizar Sequência ---
    drawMemorizeStage(pane, item, palace) {
      const t = this.trainer;
      const chunkIdx = t.indices[t.pos] ?? 0;
      const chunk = item.chunks[chunkIdx];
      if (!chunk) return;

      const loc = this.locusForPos(palace, t.pos);
      const pctProgress = Math.round(((t.pos + 1) / Math.max(1, t.indices.length)) * 100);

      pane.innerHTML = `
        <div class="arena" style="min-height:400px">
          <div class="arena-bar" style="flex-wrap:wrap;gap:8px">
            <span class="mono" style="font-weight:600">
              Sequência ${t.pos + 1} de ${t.indices.length}
              <span class="subtle">(Bloco #${chunkIdx + 1})</span>
            </span>

            <div class="row" style="gap:8px">
              ${loc ? `
                <span class="badge badge-primary">
                  📍 Lócus #${loc.num}: ${U.esc(loc.name)} <span style="opacity:0.75">(${U.esc(loc.room)})</span>
                </span>
              ` : ""}
              ${chunk.best != null ? `<span class="badge badge-success">Melhor: ${chunk.best}%</span>` : ""}
            </div>
          </div>

          <div class="word-chunk-box" style="width:100%">
            ${U.esc(chunk.text).replace(/\n/g, "<br>")}
          </div>

          <div style="width:100%;max-width:560px;margin:6px 0 18px;text-align:left">
            <label style="display:block;font-size:12.5px;font-weight:600;color:var(--text-2);margin-bottom:5px">
              Imagem-núcleo / gancho rápido no lócus (opcional)
            </label>
            <input type="text" id="chunkNoteInput" value="${U.esc(chunk.note || "")}"
              placeholder="${loc ? `Ex: cena física acontecendo em “${loc.name}”…` : "Ex: imagem física absurda para esta sequência de palavras…"}">
          </div>

          <div class="row" style="justify-content:center;margin-bottom:16px">
            <button class="btn" id="memPrev" ${t.pos <= 0 ? "disabled" : ""}>
              ◀ Anterior
            </button>
            ${t.pos < t.indices.length - 1 ? `
              <button class="btn btn-primary" id="memNext">
                Próxima sequência ▶
              </button>
            ` : ""}
            <button class="btn ${t.pos === t.indices.length - 1 ? "btn-primary btn-lg" : "btn-success"}" id="memGoRecall">
              <i data-lucide="check-circle-2"></i> Ir para o Recall!
            </button>
          </div>

          <div class="row" style="justify-content:center;gap:8px;padding-top:10px;border-top:1px solid var(--border);width:100%;max-width:560px">
            <button class="btn btn-sm ${t.autoFlash ? "btn-primary" : ""}" id="toggleFlashBtn">
              <i data-lucide="${t.autoFlash ? "pause" : "play"}"></i>
              ${t.autoFlash ? "Pausar Auto-Flash" : "Modo Auto-Flash de Palavras"}
            </button>
            <select id="flashSpeedSel" style="width:auto;padding:5px 10px;font-size:13px" aria-label="Velocidade do Auto-Flash">
              ${[[2, "a cada 2s"], [3.5, "a cada 3.5s"], [5, "a cada 5s"], [8, "a cada 8s"]].map(([s, lbl]) => `
                <option value="${s}" ${Number(t.flashSec) === s ? "selected" : ""}>${lbl}</option>
              `).join("")}
            </select>
          </div>

          <div class="arena-progress" style="width:${pctProgress}%"></div>
        </div>
      `;

      const noteEl = U.$("#chunkNoteInput", pane);
      noteEl.oninput = () => {
        chunk.note = noteEl.value;
        Store.save();
      };

      U.$("#memPrev", pane).onclick = () => {
        if (t.autoFlash) this.stopTimers();
        this.stepTrainer(-1);
      };
      const nextBtn = U.$("#memNext", pane);
      if (nextBtn) {
        nextBtn.onclick = () => {
          if (t.autoFlash) this.stopTimers();
          this.stepTrainer(1);
        };
      }
      U.$("#memGoRecall", pane).onclick = () => this.startRecall();

      U.$("#toggleFlashBtn", pane).onclick = () => this.toggleAutoFlash();
      U.$("#flashSpeedSel", pane).onchange = e => {
        t.flashSec = parseFloat(e.target.value) || 3.5;
        if (t.autoFlash) this.renderFlashTick();
      };
    },

    // --- Etapa 2: Recall da Sequência (Bloco a bloco ou Texto corrido) ---
    drawRecallStage(pane, item, palace) {
      const t = this.trainer;

      pane.innerHTML = `
        <div class="between" style="margin-bottom:16px">
          ${App.pills("recMode", [
            ["block", "Bloco a bloco"],
            ["full", "Texto corrido completo"]
          ], t.recallMode)}

          <button class="btn btn-sm btn-ghost" id="toggleHintsBtn">
            <i data-lucide="${t.showHints ? "eye" : "eye-off"}"></i>
            ${t.showHints ? "Ganchos visíveis" : "Ganchos ocultos"}
          </button>
        </div>

        <div id="recallInner"></div>
      `;

      App.bindPills(pane, (name, val) => {
        if (name === "recMode") {
          this.stopTimers();
          t.recallMode = val;
          this.draw();
        }
      });

      U.$("#toggleHintsBtn", pane).onclick = () => {
        t.showHints = !t.showHints;
        this.draw();
      };

      const inner = U.$("#recallInner", pane);
      if (t.recallMode === "block") this.drawRecallBlock(inner, item, palace);
      else this.drawRecallFull(inner, item, palace);
    },

    drawRecallBlock(inner, item, palace) {
      const t = this.trainer;

      // Se já respondeu todos os blocos do lote, exibe o Resumo Final
      if (t.rPos >= t.indices.length) {
        const avgPct = Math.round(U.mean(t.blockResults.map(r => r.pct)) || 0);
        const missed = t.blockResults.filter(r => r.pct < 100).map(r => r.chunkIdx);
        this.drawBatchSummary(inner, item, {
          overallPct: avgPct,
          missedIndices: missed,
          breakdown: t.blockResults
        });
        return;
      }

      const chunkIdx = t.indices[t.rPos];
      const chunk = item.chunks[chunkIdx];
      const loc = this.locusForPos(palace, t.rPos);
      const pctProgress = Math.round(((t.rPos + (t.blockChecked ? 1 : 0)) / Math.max(1, t.indices.length)) * 100);

      inner.innerHTML = `
        <div class="arena" style="min-height:390px">
          <div class="arena-bar" style="flex-wrap:wrap;gap:8px">
            <span class="mono" style="font-weight:600">
              Recall ${t.rPos + 1} de ${t.indices.length}
              <span class="subtle">(Bloco #${chunkIdx + 1})</span>
            </span>
            ${loc ? `<span class="badge badge-primary">📍 Lócus #${loc.num}: ${U.esc(loc.name)} (${U.esc(loc.room)})</span>` : ""}
          </div>

          <div style="width:100%;max-width:640px">
            ${loc ? `
              <div style="margin-bottom:10px">
                <div class="subtle" style="font-size:12.5px;text-transform:uppercase;letter-spacing:0.04em">O que acontece neste ponto do palácio?</div>
                <div style="font-size:21px;font-weight:700;margin-top:2px">Lócus #${loc.num}: ${U.esc(loc.name)}</div>
              </div>
            ` : `
              <div style="margin-bottom:10px;font-size:18px;font-weight:700">
                Qual é a sequência #${t.rPos + 1} de palavras?
              </div>
            `}

            ${t.showHints && chunk.note ? `
              <div class="badge badge-warning" style="margin-bottom:14px;font-size:13.5px;padding:6px 12px">
                💡 Gancho: ${U.esc(chunk.note)}
              </div>
            ` : ""}

            ${!t.blockChecked ? `
              <div class="field" style="text-align:left;margin-top:8px">
                <div class="row" style="flex-wrap:nowrap;align-items:stretch">
                  <input type="text" id="blkAnswerInput" value="${U.esc(t.blockInput)}"
                    placeholder="Digite ou dite a sequência de palavras…" autocomplete="off">
                  <button type="button" class="btn" id="blkVoiceBtn" title="Ditar sequência por voz">
                    🎤
                  </button>
                </div>
              </div>

              <div class="row" style="justify-content:center;margin-top:14px">
                <button class="btn btn-primary btn-lg" id="blkCheckBtn">
                  <i data-lucide="check"></i> Conferir sequência
                </button>
                <button class="btn btn-ghost" id="blkRevealBtn">
                  Não lembrei / Revelar
                </button>
              </div>
            ` : `
              <div style="margin:14px 0">
                <span class="badge ${t.blockChecked.pct >= 85 ? "badge-success" : t.blockChecked.pct >= 50 ? "badge-warning" : "badge-danger"}" style="font-size:14.5px;padding:6px 14px">
                  ${t.blockChecked.pct}% de precisão (${t.blockChecked.hits}/${t.blockChecked.total} palavras em ordem)
                </span>
              </div>

              <div class="word-chunk-box" style="font-size:23px;padding:18px;margin:12px 0">
                ${t.blockChecked.html}
              </div>

              ${t.blockChecked.answer ? `
                <div class="muted" style="font-size:13.5px;margin-bottom:16px">
                  Sua resposta: “${U.esc(t.blockChecked.answer)}”
                </div>
              ` : ""}

              <div class="row" style="justify-content:center">
                <button class="btn" id="blkRetryOne">
                  <i data-lucide="rotate-ccw"></i> Repetir este bloco
                </button>
                <button class="btn btn-primary btn-lg" id="blkNextBtn">
                  ${t.rPos < t.indices.length - 1 ? "Próximo bloco ▶" : "Ver Resultado do Lote ▶"}
                </button>
              </div>
            `}
          </div>

          <div class="arena-progress" style="width:${pctProgress}%"></div>
        </div>
      `;

      if (!t.blockChecked) {
        const inp = U.$("#blkAnswerInput", inner);
        const voiceBtn = U.$("#blkVoiceBtn", inner);
        inp.focus();
        inp.oninput = () => { t.blockInput = inp.value; };

        const evaluateCurrent = forcedAnswer => {
          const ans = forcedAnswer !== undefined ? forcedAnswer : inp.value.trim();
          const diff = wordDiffMarkup(ans, chunk.text);
          chunk.best = Math.max(chunk.best ?? 0, diff.pct);
          Store.save();
          if (palace) Store.recordLocus(palace.id, (t.rPos % palace.loci.length), null, diff.pct >= 80);
          U.beep(diff.pct >= 85 ? 880 : 340, 0.05, 0.05);

          t.blockChecked = { ...diff, answer: ans, chunkIdx };
          // Substitui ou adiciona no resumo do lote
          const existingIdx = t.blockResults.findIndex(r => r.chunkIdx === chunkIdx);
          if (existingIdx >= 0) t.blockResults[existingIdx] = t.blockChecked;
          else t.blockResults.push(t.blockChecked);

          this.draw();
        };

        inp.onkeydown = e => {
          if (e.key === "Enter") {
            e.preventDefault();
            evaluateCurrent();
          }
        };

        U.$("#blkCheckBtn", inner).onclick = () => evaluateCurrent();
        U.$("#blkRevealBtn", inner).onclick = () => evaluateCurrent("");

        voiceBtn.onclick = () => {
          if (this._rec) {
            try { this._rec.stop(); } catch (e) {}
            this._rec = null;
            return;
          }
          this._rec = U.dictate(
            txt => {
              inp.value = txt;
              t.blockInput = txt;
            },
            listening => {
              voiceBtn.textContent = listening ? "🛑 Ouvindo…" : "🎤";
              if (!listening) this._rec = null;
            }
          );
        };
      } else {
        const nextBtn = U.$("#blkNextBtn", inner);
        nextBtn.focus();
        nextBtn.onclick = () => {
          t.rPos++;
          t.blockInput = "";
          t.blockChecked = null;
          if (t.rPos >= t.indices.length) {
            const avgPct = Math.round(U.mean(t.blockResults.map(r => r.pct)) || 0);
            Store.logSession("reading", {
              itemId: item.id,
              title: item.title,
              mode: "block",
              count: t.indices.length,
              score: avgPct
            });
          }
          this.draw();
        };

        U.$("#blkRetryOne", inner).onclick = () => {
          t.blockInput = "";
          t.blockChecked = null;
          this.draw();
        };
      }
    },

    drawRecallFull(inner, item, palace) {
      const t = this.trainer;

      if (t.fullResult) {
        this.drawBatchSummary(inner, item, t.fullResult);
        return;
      }

      const cues = t.indices.map((cIdx, pos) => {
        const loc = this.locusForPos(palace, pos);
        const note = item.chunks[cIdx]?.note;
        return { pos: pos + 1, loc, note };
      });

      inner.innerHTML = `
        <div class="card">
          <div class="between" style="margin-bottom:12px">
            <div>
              <h3 style="margin:0;font-size:18px">Recitação Completa (${t.indices.length} sequências em ordem)</h3>
              <p class="muted" style="margin:4px 0 0;font-size:13.5px">
                Percorra mentalmente os lóci abaixo e escreva ou dite todo o trecho do início ao fim.
              </p>
            </div>
            <button type="button" class="btn" id="fullVoiceBtn">
              🎤 Ditar por voz
            </button>
          </div>

          ${(palace || cues.some(c => c.note)) ? `
            <div class="row" style="gap:6px;margin-bottom:16px">
              ${cues.map(c => `
                <span class="badge" style="font-weight:500">
                  <b>#${c.pos}</b>
                  ${c.loc ? ` ${U.esc(c.loc.name)}` : ""}
                  ${t.showHints && c.note ? ` · 💡 ${U.esc(c.note)}` : ""}
                </span>
              `).join("")}
            </div>
          ` : ""}

          <div class="field">
            <textarea id="fullRecallText" rows="8" placeholder="Escreva ou recite aqui toda a sequência memorizada na ordem exata…">${U.esc(t.fullInput)}</textarea>
          </div>

          <div class="row">
            <button class="btn btn-primary btn-lg" id="evalFullBtn">
              <i data-lucide="award"></i> Avaliar Recall Completo
            </button>
          </div>
        </div>
      `;

      const ta = U.$("#fullRecallText", inner);
      const voiceBtn = U.$("#fullVoiceBtn", inner);
      ta.focus();
      ta.oninput = () => { t.fullInput = ta.value; };

      const baseBeforeDictation = () => (ta.value ? ta.value.trim() + " " : "");
      voiceBtn.onclick = () => {
        if (this._rec) {
          try { this._rec.stop(); } catch (e) {}
          this._rec = null;
          return;
        }
        const prefix = baseBeforeDictation();
        this._rec = U.dictate(
          txt => {
            ta.value = prefix + txt;
            t.fullInput = ta.value;
          },
          listening => {
            voiceBtn.textContent = listening ? "🛑 Ouvindo…" : "🎤 Ditar por voz";
            if (!listening) this._rec = null;
          }
        );
      };

      U.$("#evalFullBtn", inner).onclick = () => {
        const ans = ta.value.trim();
        const targetJoined = t.indices.map(i => item.chunks[i]?.text || "").join("\n");
        const fullDiff = wordDiffMarkup(ans, targetJoined);

        // Calcula também acerto individual de cada bloco para atualizar best e identificar erros
        const ansWords = U.norm(ans).split(" ").filter(Boolean);
        let cursor = 0;
        const missedIndices = [];
        const breakdown = [];

        t.indices.forEach(cIdx => {
          const ch = item.chunks[cIdx];
          if (!ch) return;
          const chWords = U.norm(ch.text).split(" ").filter(Boolean);
          const winLen = Math.max(chWords.length + 4, 6);
          const sliceAns = ansWords.slice(Math.max(0, cursor - 2), cursor + winLen).join(" ");
          const d = wordDiffMarkup(sliceAns, ch.text);
          cursor += chWords.length;

          ch.best = Math.max(ch.best ?? 0, d.pct);
          if (d.pct < 100) missedIndices.push(cIdx);
          breakdown.push({ chunkIdx: cIdx, pct: d.pct, html: d.html });
        });

        Store.save();
        Store.logSession("reading", {
          itemId: item.id,
          title: item.title,
          mode: "full",
          count: t.indices.length,
          score: fullDiff.pct
        });
        U.beep(fullDiff.pct >= 85 ? 920 : 380, 0.06, 0.05);

        t.fullResult = {
          overallPct: fullDiff.pct,
          fullHtml: fullDiff.html,
          hits: fullDiff.hits,
          total: fullDiff.total,
          missedIndices,
          breakdown
        };
        this.draw();
      };
    },

    drawBatchSummary(inner, item, summary) {
      const t = this.trainer;
      const hasErrors = summary.missedIndices && summary.missedIndices.length > 0;
      const nextStart = t.batchEnd;
      const hasMoreAhead = !t.customRetry && nextStart < item.chunks.length;
      const nextEnd = Math.min(item.chunks.length, nextStart + 10);

      inner.innerHTML = `
        <div class="card">
          <div class="between" style="margin-bottom:16px">
            <div>
              <span class="badge ${summary.overallPct >= 85 ? "badge-success" : summary.overallPct >= 60 ? "badge-warning" : "badge-danger"}" style="margin-bottom:6px">
                Resultado da Sessão
              </span>
              <h2 style="margin:0;font-size:26px">${summary.overallPct}% de fidelidade na sequência</h2>
              <p class="muted" style="margin:4px 0 0;font-size:14px">
                ${hasErrors
                  ? `${summary.missedIndices.length} de ${t.indices.length} blocos tiveram palavras omitidas ou trocadas.`
                  : `Perfeito! Todos os ${t.indices.length} blocos foram lembrados na ordem exata.`}
              </p>
            </div>
          </div>

          <div class="row" style="margin-bottom:20px">
            ${hasErrors ? `
              <button class="btn btn-primary" id="retryMissedBtn">
                <i data-lucide="repeat"></i> Repetir apenas os blocos com erro (${summary.missedIndices.length})
              </button>
            ` : ""}

            ${hasMoreAhead ? `
              <button class="btn ${hasErrors ? "" : "btn-primary btn-lg"}" id="nextTenBtn">
                <i data-lucide="fast-forward"></i> Avançar para os próximos ${nextEnd - nextStart} blocos (${nextStart + 1} a ${nextEnd})
              </button>
            ` : ""}

            <button class="btn" id="redoBatchBtn">
              <i data-lucide="rotate-ccw"></i> Revisar este lote
            </button>
          </div>

          <div class="divider"></div>

          ${summary.fullHtml ? `
            <h4 style="margin:0 0 10px;font-size:14.5px;color:var(--text-2)">
              Comparação palavra por palavra (<span class="diff-hit">acertos</span> · <span class="diff-miss">palavras omitidas</span>):
            </h4>
            <div class="card-subtle" style="font-size:17px;line-height:1.7">
              ${summary.fullHtml}
            </div>
          ` : `
            <h4 style="margin:0 0 10px;font-size:14.5px;color:var(--text-2)">Detalhamento bloco a bloco:</h4>
            <div class="locus-list">
              ${(summary.breakdown || []).map(b => `
                <div class="locus-row" style="justify-content:space-between;flex-wrap:wrap">
                  <div style="font-size:15.5px;flex:1;min-width:200px">${b.html}</div>
                  <span class="badge ${b.pct === 100 ? "badge-success" : b.pct >= 70 ? "badge-warning" : "badge-danger"} mono">
                    #${b.chunkIdx + 1} · ${b.pct}%
                  </span>
                </div>
              `).join("")}
            </div>
          `}
        </div>
      `;

      const retryBtn = U.$("#retryMissedBtn", inner);
      if (retryBtn) {
        retryBtn.onclick = () => {
          t.indices = [...summary.missedIndices];
          t.customRetry = true;
          t.stage = "memorize";
          t.pos = 0;
          t.rPos = 0;
          t.blockChecked = null;
          t.blockResults = [];
          t.fullResult = null;
          this.draw();
        };
      }

      const nextTenBtn = U.$("#nextTenBtn", inner);
      if (nextTenBtn) {
        nextTenBtn.onclick = () => {
          this.setTrainerBatch(nextStart, nextEnd);
        };
      }

      U.$("#redoBatchBtn", inner).onclick = () => {
        t.stage = "memorize";
        t.pos = 0;
        t.rPos = 0;
        t.blockChecked = null;
        t.blockResults = [];
        t.fullResult = null;
        this.draw();
      };
    },

    /* ======================================================================
       ABA 3: TRADUTOR DE ABSTRAÇÃO — 3 SEGUNDOS (abstract)
       ====================================================================== */
    allAbstractPool() {
      const base = DEFAULT_DATA.abstractWords.map(r => r[0]);
      const custom = (Store.s.customWords || []).map(w => String(w || "").trim()).filter(Boolean);
      const seen = new Set();
      const out = [];
      [...custom, ...base].forEach(w => {
        const k = U.norm(w);
        if (k && !seen.has(k)) {
          seen.add(k);
          out.push(w);
        }
      });
      return out;
    },

    drawAbstractSetup(body) {
      const sec = Store.s.settings.abstractSeconds || 3;
      const savedEntries = Object.entries(Store.s.abstract || {});
      const pool = this.allAbstractPool();

      body.innerHTML = `
        <div class="card" style="max-width:700px;margin:0 auto">
          <div class="between" style="margin-bottom:10px">
            <span class="badge badge-primary">Reflexo Visual Concreto</span>
            <span class="subtle" style="font-size:13px">${pool.length} palavras no banco · ${savedEntries.length} salvas no repertório</span>
          </div>

          <h3 style="margin:0 0 8px;font-size:21px">Tradutor de Abstração em ${sec} segundos</h3>
          <p class="muted" style="margin:0 0 20px;font-size:14.5px">
            Converta conceitos abstratos, filosóficos e literários em um objeto físico tangível na hora.
            O cronômetro <b>trava automaticamente na 1ª tecla</b> ou ao tocar no microfone 🎤.
          </p>

          <div class="field">
            <label>Tempo limite para surgir a imagem mental</label>
            ${App.pills("absSec", [
              [3, "3s (Reflexo rápido)"],
              [5, "5s (Intermediário)"],
              [8, "8s (Aquecimento)"]
            ], sec)}
          </div>

          <div class="row" style="margin-top:22px">
            <button class="btn btn-primary btn-lg" id="startAbsDrill">
              <i data-lucide="zap"></i> Iniciar Drill de Abstração
            </button>
            <button class="btn" id="openCustomWordsModal">
              <i data-lucide="plus"></i> + Adicionar minhas palavras
            </button>
          </div>

          ${savedEntries.length ? `
            <details class="adv" style="margin-top:22px;margin-bottom:0">
              <summary>Meu repertório salvo (${savedEntries.length} ganchos concretos)</summary>
              <div class="locus-list" style="max-height:260px;overflow-y:auto">
                ${savedEntries.slice().reverse().map(([w, info]) => `
                  <div class="locus-row" style="justify-content:space-between">
                    <div>
                      <b>${U.esc(w)}</b>
                      <span class="muted"> → ${U.esc(info.hook)}</span>
                    </div>
                    <span class="subtle mono" style="font-size:12px">${U.ms(info.ms)}</span>
                  </div>
                `).join("")}
              </div>
            </details>
          ` : ""}
        </div>
      `;

      App.bindPills(body, (name, val) => {
        if (name === "absSec") {
          Store.s.settings.abstractSeconds = parseInt(val, 10) || 3;
          Store.save();
          this.draw();
        }
      });

      U.$("#startAbsDrill", body).onclick = () => this.startAbstractDrill();
      U.$("#openCustomWordsModal", body).onclick = () => this.openCustomWordsDialog();
    },

    openCustomWordsDialog() {
      const renderModalContent = (m, close) => {
        const list = Store.s.customWords || [];
        m.innerHTML = `
          <div class="between" style="margin-bottom:12px">
            <h3 style="margin:0">+ Minhas Palavras Abstratas</h3>
            <button class="icon-btn" id="cwClose" aria-label="Fechar">✕</button>
          </div>
          <p class="muted" style="margin-top:0;font-size:14px">
            Adicione conceitos filosóficos, literários ou de estudo (separe por vírgula ou uma por linha).
          </p>
          <div class="field">
            <textarea id="cwInput" rows="4" placeholder="Ex: transcendência, catarse, efemeridade, sublime…"></textarea>
          </div>
          <div class="row" style="margin-bottom:16px">
            <button class="btn btn-primary" id="cwAddBtn">Adicionar palavras</button>
          </div>

          ${list.length ? `
            <div class="divider"></div>
            <label style="display:block;font-size:12.5px;font-weight:600;color:var(--text-2);margin-bottom:8px">
              Palavras personalizadas cadastradas (${list.length})
            </label>
            <div class="row" style="gap:6px">
              ${list.map((w, idx) => `
                <span class="badge" style="padding:5px 10px">
                  ${U.esc(w)}
                  <button type="button" data-rm-cw="${idx}" style="border:0;background:transparent;cursor:pointer;padding:0 0 0 4px;color:var(--danger);font-weight:700">×</button>
                </span>
              `).join("")}
            </div>
          ` : ""}
        `;

        U.$("#cwClose", m).onclick = () => { close(); this.draw(); };
        U.$("#cwAddBtn", m).onclick = () => {
          const raw = U.$("#cwInput", m).value;
          const parts = raw.split(/[\n,;]+/).map(s => s.trim()).filter(s => s.length >= 2);
          if (!parts.length) { U.toast("Digite ao menos uma palavra."); return; }
          Store.s.customWords = Store.s.customWords || [];
          let added = 0;
          parts.forEach(p => {
            if (!Store.s.customWords.some(x => U.norm(x) === U.norm(p))) {
              Store.s.customWords.push(p);
              added++;
            }
          });
          Store.save();
          U.toast(`${added} ${added === 1 ? "palavra adicionada" : "palavras adicionadas"}!`);
          renderModalContent(m, close);
        };

        U.$$("[data-rm-cw]", m).forEach(b => {
          b.onclick = () => {
            const idx = parseInt(b.dataset.rmCw, 10);
            Store.s.customWords.splice(idx, 1);
            Store.save();
            renderModalContent(m, close);
          };
        });
      };

      App.modal(`<div></div>`, renderModalContent);
    },

    startAbstractDrill(customList = null) {
      const pool = customList && customList.length ? customList : U.shuffle(this.allAbstractPool()).slice(0, 10);
      if (!pool.length) { U.toast("Nenhuma palavra disponível."); return; }

      this.absDrill = {
        words: pool,
        idx: 0,
        limitMs: (Store.s.settings.abstractSeconds || 3) * 1000,
        startedAt: performance.now(),
        lockedMs: null,
        hookText: "",
        evaluated: null, // { ok, reasons, reactionMs, alts, savedAltIdx }
        results: []      // { word, ok, ms, hook }
      };
      this.draw();
    },

    drawAbstractArena() {
      const d = this.absDrill;
      if (!d) return;

      // Fim da rodada
      if (d.idx >= d.words.length) {
        const okCount = d.results.filter(r => r.ok).length;
        const medMs = U.median(d.results.map(r => r.ms));
        const failedWords = d.results.filter(r => !r.ok).map(r => r.word);

        this.el.innerHTML = `
          <div class="card" style="max-width:680px;margin:0 auto;text-align:center;padding:34px 26px">
            <span class="badge ${okCount >= d.words.length * 0.7 ? "badge-success" : "badge-warning"}" style="margin-bottom:10px">
              Drill Concluído
            </span>
            <h2 style="margin:0 0 6px;font-size:28px">${okCount} de ${d.words.length} imagens no tempo!</h2>
            <p class="muted" style="margin:0 0 22px">
              Reação mediana na 1ª tecla: <b class="mono">${U.ms(medMs)}</b>
            </p>

            <div class="row" style="justify-content:center;margin-bottom:22px">
              ${failedWords.length ? `
                <button class="btn btn-primary" id="absRetryFailed">
                  <i data-lucide="repeat"></i> Treinar as ${failedWords.length} que travaram
                </button>
              ` : ""}
              <button class="btn ${failedWords.length ? "" : "btn-primary"}" id="absNewRound">
                <i data-lucide="zap"></i> Nova rodada de 10 palavras
              </button>
              <button class="btn btn-ghost" id="absBackSetup">
                Voltar
              </button>
            </div>

            <div class="locus-list" style="text-align:left">
              ${d.results.map(r => `
                <div class="locus-row" style="justify-content:space-between">
                  <div>
                    <b>${U.esc(r.word)}</b>
                    <span class="muted"> → ${U.esc(r.hook || "(sem imagem)")}</span>
                  </div>
                  <span class="badge ${r.ok ? "badge-success" : "badge-danger"} mono">${U.ms(r.ms)}</span>
                </div>
              `).join("")}
            </div>
          </div>
        `;

        const rf = U.$("#absRetryFailed", this.el);
        if (rf) rf.onclick = () => this.startAbstractDrill(failedWords);
        U.$("#absNewRound", this.el).onclick = () => this.startAbstractDrill();
        U.$("#absBackSetup", this.el).onclick = () => { this.absDrill = null; this.draw(); };
        return;
      }

      const word = d.words[d.idx];
      const pctDone = Math.round(((d.idx + (d.evaluated ? 1 : 0)) / d.words.length) * 100);

      this.el.innerHTML = `
        <div class="arena" style="max-width:760px;margin:0 auto;min-height:420px">
          <div class="arena-bar">
            <span class="mono" style="font-weight:600">Palavra ${d.idx + 1} de ${d.words.length}</span>
            <span class="mono" id="absTimerBadge" style="font-weight:600">
              ${d.lockedMs != null ? `🔒 Travado em ${U.ms(d.lockedMs)}` : `⏱ Meta: ${(d.limitMs / 1000).toFixed(0)}s`}
            </span>
            <button class="btn btn-ghost btn-sm" id="absQuitBtn">Encerrar</button>
          </div>

          <div class="hero-digits sm" style="font-family:var(--sans);letter-spacing:-0.02em;margin-bottom:14px">
            ${U.esc(word)}
          </div>

          <div style="width:100%;max-width:480px;height:8px;background:var(--surface-2);border-radius:99px;overflow:hidden;margin-bottom:22px">
            <div id="absCountdownFill" style="height:100%;width:100%;background:var(--primary);transition:background 0.15s"></div>
          </div>

          ${!d.evaluated ? `
            <div style="width:100%;max-width:560px">
              <div class="row" style="flex-wrap:nowrap;margin-bottom:14px">
                <input type="text" id="absHookInput" value="${U.esc(d.hookText)}"
                  placeholder="Descreva um objeto/cena física concreta (trava na 1ª tecla)…" autocomplete="off">
                <button type="button" class="btn" id="absMicBtn" title="Falar imagem concreta">🎤</button>
              </div>

              <div class="row" style="justify-content:center">
                <button class="btn btn-primary btn-lg" id="absEvalBtn">
                  <i data-lucide="check"></i> Avaliar imagem
                </button>
                <button class="btn btn-ghost" id="absSkipBtn">
                  Travou / Ver alternativas visuais
                </button>
              </div>
            </div>
          ` : `
            <div style="width:100%;max-width:620px">
              ${d.evaluated.ok ? `
                <div class="card-subtle" style="border-color:var(--success);background:var(--success-soft);margin-bottom:18px">
                  <b style="color:var(--success)">✓ Reflexo concreto aprovado em ${U.ms(d.evaluated.reactionMs)}!</b>
                  <div style="margin-top:4px;font-size:15px">“${U.esc(d.hookText)}” salvo no seu repertório.</div>
                </div>
              ` : `
                <div class="card-subtle" style="border-color:var(--warning);background:var(--warning-soft);margin-bottom:16px">
                  <b style="color:var(--warning)">⚠️ Precisa de gancho mais rápido ou concreto</b>
                  <div class="muted" style="font-size:13.5px;margin-top:4px">${U.esc(d.evaluated.reasons.join(" · "))}</div>
                </div>

                <div style="text-align:left;margin-bottom:18px">
                  <div class="subtle" style="font-size:12.5px;font-weight:600;margin-bottom:8px">
                    ESCOLHA UMA ALTERNATIVA VISUAL PRONTA PARA SALVAR EM 1 CLIQUE:
                  </div>
                  <div class="grid grid-2" style="gap:12px">
                    ${(d.evaluated.alts || []).map((alt, aIdx) => {
                      const isSaved = d.evaluated.savedAltIdx === aIdx;
                      return `
                        <div class="card-subtle" style="display:flex;flex-direction:column;justify-content:space-between;gap:10px;padding:14px">
                          <div style="font-size:14px;line-height:1.45">${U.esc(alt)}</div>
                          <button class="btn btn-sm ${isSaved ? "btn-success" : "btn-primary"}" data-save-alt="${aIdx}">
                            <i data-lucide="${isSaved ? "check" : "bookmark-plus"}"></i>
                            ${isSaved ? "Salvo no repertório!" : "Salvar no meu repertório"}
                          </button>
                        </div>
                      `;
                    }).join("")}
                  </div>
                </div>
              `}

              <div class="row" style="justify-content:center">
                <button class="btn btn-primary btn-lg" id="absNextWord">
                  ${d.idx < d.words.length - 1 ? "Próxima palavra ▶" : "Ver Resumo do Drill ▶"}
                </button>
              </div>
            </div>
          `}

          <div class="arena-progress" style="width:${pctDone}%"></div>
        </div>
      `;

      U.$("#absQuitBtn", this.el).onclick = () => {
        this.stopTimers();
        this.absDrill = null;
        this.draw();
      };

      const fillEl = U.$("#absCountdownFill", this.el);
      const timerBadge = U.$("#absTimerBadge", this.el);

      const updateBarVisual = msElapsed => {
        if (!fillEl) return;
        const ratio = Math.max(0, Math.min(1, 1 - msElapsed / d.limitMs));
        fillEl.style.width = `${(ratio * 100).toFixed(1)}%`;
        fillEl.style.background = msElapsed > d.limitMs
          ? "var(--danger)"
          : ratio < 0.35
            ? "var(--warning)"
            : "var(--primary)";
      };

      if (!d.evaluated) {
        d.startedAt = d.lockedMs != null ? performance.now() - d.lockedMs : performance.now();

        const tick = () => {
          if (!this.absDrill || this.absDrill.evaluated) return;
          if (d.lockedMs != null) {
            updateBarVisual(d.lockedMs);
            return;
          }
          const elapsed = performance.now() - d.startedAt;
          updateBarVisual(elapsed);
          if (timerBadge) {
            timerBadge.textContent = elapsed <= d.limitMs
              ? `⏱ ${(elapsed / 1000).toFixed(1)}s / ${(d.limitMs / 1000).toFixed(0)}s`
              : `⏰ Tempo esgotado (${(elapsed / 1000).toFixed(1)}s)`;
          }
          this._absRaf = requestAnimationFrame(tick);
        };
        this._absRaf = requestAnimationFrame(tick);

        const inp = U.$("#absHookInput", this.el);
        const micBtn = U.$("#absMicBtn", this.el);
        inp.focus();

        const lockClockNow = () => {
          if (d.lockedMs == null) {
            d.lockedMs = Math.round(performance.now() - d.startedAt);
            if (this._absRaf) { cancelAnimationFrame(this._absRaf); this._absRaf = null; }
            updateBarVisual(d.lockedMs);
            if (timerBadge) timerBadge.textContent = `🔒 Travado em ${U.ms(d.lockedMs)}`;
          }
        };

        inp.onkeydown = e => {
          if (e.key.length === 1) lockClockNow();
          if (e.key === "Enter") {
            e.preventDefault();
            submitHook(inp.value.trim());
          }
        };
        inp.oninput = () => {
          if (inp.value.trim()) lockClockNow();
          d.hookText = inp.value;
        };

        const submitHook = async hookStr => {
          const reactionMs = d.lockedMs != null ? d.lockedMs : Math.round(performance.now() - d.startedAt);
          d.lockedMs = reactionMs;
          d.hookText = hookStr;
          if (this._absRaf) { cancelAnimationFrame(this._absRaf); this._absRaf = null; }

          const verdict = AI.judgeHook(word, hookStr, reactionMs, d.limitMs);
          let alts = [];
          if (verdict.ok) {
            Store.s.abstract[word] = { hook: hookStr, ms: reactionMs, ts: Date.now() };
            Store.save();
            U.beep(880, 0.04, 0.05);
          } else {
            alts = await AI.altsForWord(word);
            U.beep(330, 0.05, 0.05);
          }

          d.evaluated = {
            ok: verdict.ok,
            reasons: verdict.reasons,
            reactionMs,
            alts,
            savedAltIdx: null
          };
          d.results.push({ word, ok: verdict.ok, ms: reactionMs, hook: hookStr });
          this.draw();
        };

        U.$("#absEvalBtn", this.el).onclick = () => submitHook(inp.value.trim());
        U.$("#absSkipBtn", this.el).onclick = () => {
          d.lockedMs = Math.max(d.limitMs + 100, Math.round(performance.now() - d.startedAt));
          submitHook("");
        };

        micBtn.onclick = () => {
          lockClockNow();
          if (this._rec) {
            try { this._rec.stop(); } catch (e) {}
            this._rec = null;
            return;
          }
          this._rec = U.dictate(
            txt => {
              inp.value = txt;
              d.hookText = txt;
            },
            listening => {
              micBtn.textContent = listening ? "🛑" : "🎤";
              if (!listening) this._rec = null;
            }
          );
        };
      } else {
        updateBarVisual(d.evaluated.reactionMs);

        U.$$("[data-save-alt]", this.el).forEach(btn => {
          btn.onclick = () => {
            const aIdx = parseInt(btn.dataset.saveAlt, 10);
            const chosen = d.evaluated.alts[aIdx];
            if (!chosen) return;
            Store.s.abstract[word] = { hook: chosen, ms: d.evaluated.reactionMs, ts: Date.now() };
            Store.save();
            d.evaluated.savedAltIdx = aIdx;
            const lastRes = d.results[d.results.length - 1];
            if (lastRes && lastRes.word === word) lastRes.hook = chosen;
            U.toast("Imagem concreta salva no seu repertório!");
            this.draw();
          };
        });

        const nextBtn = U.$("#absNextWord", this.el);
        nextBtn.focus();
        nextBtn.onclick = () => {
          d.idx++;
          d.lockedMs = null;
          d.hookText = "";
          d.evaluated = null;
          d.startedAt = performance.now();

          if (d.idx >= d.words.length) {
            const okCount = d.results.filter(r => r.ok).length;
            const medianMs = U.median(d.results.map(r => r.ms));
            Store.logSession("abstract", { count: d.words.length, okCount, medianMs });
          }
          this.draw();
        };
      }
    }
  };
})();
