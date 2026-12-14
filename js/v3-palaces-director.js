/* ==========================================================================
   Dojo da Memória v3 — Palácios da Memória (CRUD + Saltos RAM + Rodízio 72h)
                        & Diretor de Cena (Visualização Cinematográfica)
   ========================================================================== */

/* ================= TELA: MEUS PALÁCIOS, LÓCI, RAM & RODÍZIO 72h ================= */
Views.palaces = {
  tab: "manage",
  selectedId: null,
  _lastRoom: "",
  ramCfg: {
    mode: "revelar",
    n: 15,
    pals: null,
    types: { nb: true, room: true, num: true, jump: true, idx: true }
  },

  render(el, params = {}) {
    this.el = el;
    if (params.tab) this.tab = params.tab;
    if (params.palaceId !== undefined) this.selectedId = params.palaceId;
    this.draw();
  },

  leave() {
    clearTimeout(this._ramTimer);
    this.phase = "off";
  },

  syncRamPals() {
    const validIds = new Set(Store.activePalaces().filter(p => p.loci.length >= 3).map(p => p.id));
    if (!Array.isArray(this.ramCfg.pals)) {
      this.ramCfg.pals = [...validIds];
      return;
    }
    this.ramCfg.pals = this.ramCfg.pals.filter(id => validIds.has(id));
    if (!this.ramCfg.pals.length && validIds.size) {
      this.ramCfg.pals = [...validIds];
    }
  },

  draw() {
    this.phase = "idle";
    if (this.selectedId && !Store.s.palaces.some(p => p.id === this.selectedId)) {
      this.selectedId = null;
    }

    const showAddBtn = this.tab === "manage" && !this.selectedId;

    this.el.innerHTML = `
      <div class="page-head">
        <div>
          <h1>Meus Palácios</h1>
          <p>Organize seus lugares e lóci, treine saltos espaciais rápidos e acompanhe o descanso de ${Store.s.settings.restHours}h.</p>
        </div>
        ${showAddBtn ? `<button type="button" class="btn btn-primary" id="btnNewPalace"><i data-lucide="plus"></i> Novo Palácio</button>` : ""}
      </div>

      <div class="tabs" role="tablist">
        <button type="button" class="tab-btn ${this.tab === "manage" ? "active" : ""}" data-tab="manage">
          <i data-lucide="map-pin"></i> Gerenciar Palácios &amp; Lóci
        </button>
        <button type="button" class="tab-btn ${this.tab === "ram" ? "active" : ""}" data-tab="ram">
          <i data-lucide="zap"></i> Saltos Aleatórios (RAM)
        </button>
        <button type="button" class="tab-btn ${this.tab === "rotation" ? "active" : ""}" data-tab="rotation">
          <i data-lucide="clock"></i> Rodízio de ${Store.s.settings.restHours}h
        </button>
      </div>

      <div id="palTabBody"></div>
    `;

    U.$$("[data-tab]", this.el).forEach(btn => {
      btn.onclick = () => {
        this.tab = btn.dataset.tab;
        this.draw();
      };
    });

    const newBtn = U.$("#btnNewPalace", this.el);
    if (newBtn) newBtn.onclick = () => this.openCreatePalaceModal();

    const body = U.$("#palTabBody", this.el);
    if (this.tab === "manage") {
      if (this.selectedId) this.renderPalaceDetail(body);
      else this.renderPalaceGrid(body);
    } else if (this.tab === "ram") {
      this.renderRamSetup(body);
    } else {
      this.renderRotation(body);
    }

    U.icons(this.el);
  },

  /* ---------------- ABA 1: GERENCIAR PALÁCIOS & LÓCI ---------------- */
  palaceStatusMeta(p) {
    if (!p.active) {
      return { badge: "badge", label: "Inativo", restText: "Fora do rodízio automático" };
    }
    if (!p.loci.length) {
      return { badge: "badge-warning", label: "Ativo · Vazio", restText: "Adicione lóci para usar nos treinos" };
    }
    const left = Store.palaceRestLeft(p);
    if (left <= 0) {
      return { badge: "badge-success", label: "Ativo", restText: "Liberado (72h cumpridas)" };
    }
    return { badge: "badge-warning", label: "Ativo", restText: `Em descanso · faltam ${U.fmtH(left)}` };
  },

  renderPalaceGrid(body) {
    const palaces = Store.s.palaces;
    if (!palaces.length) {
      body.innerHTML = `
        <div class="card" style="text-align:center;padding:44px 24px">
          <h3 style="margin:0 0 8px">Nenhum palácio cadastrado ainda</h3>
          <p class="muted" style="margin:0 auto 20px;max-width:46ch">
            Crie seu primeiro palácio da memória (sua casa, escola, trabalho ou trajeto) e adicione os móveis na ordem em que você caminha.
          </p>
          <button type="button" class="btn btn-primary btn-lg" id="emptyNewPalace">
            <i data-lucide="plus"></i> Criar Primeiro Palácio
          </button>
        </div>
      `;
      U.$("#emptyNewPalace", body).onclick = () => this.openCreatePalaceModal();
      return;
    }

    const totalLoci = palaces.reduce((acc, p) => acc + p.loci.length, 0);
    const activeCount = palaces.filter(p => p.active).length;
    const readyCount = Store.activePalaces().filter(Store.palaceReady).length;

    body.innerHTML = `
      <div class="summary-strip">
        <div class="metric-box">
          <div class="lbl">Total de palácios</div>
          <div class="val">${palaces.length}</div>
          <div class="sub">${activeCount} ativo(s) no rodízio</div>
        </div>
        <div class="metric-box">
          <div class="lbl">Lóci mapeados</div>
          <div class="val">${totalLoci}</div>
          <div class="sub">Móveis e pontos de ancoragem</div>
        </div>
        <div class="metric-box">
          <div class="lbl">Prontos agora</div>
          <div class="val">${readyCount}</div>
          <div class="sub">Livres de imagens fantasmas</div>
        </div>
      </div>

      <div class="grid grid-2">
        ${palaces.map(p => {
          const st = this.palaceStatusMeta(p);
          const rooms = Store.rooms(p);
          const ready = p.active && p.loci.length > 0 && Store.palaceReady(p);
          return `
            <div class="card" style="display:flex;flex-direction:column;gap:14px;${p.active ? "" : "opacity:0.78"}">
              <div class="between" style="align-items:flex-start">
                <div>
                  <h3 style="margin:0;font-size:18px">${U.esc(p.name)}</h3>
                  <div class="muted" style="font-size:13.5px;margin-top:3px">
                    <b class="mono">${p.loci.length}</b> lóci${rooms.length ? ` · ${rooms.length} cômodo(s)` : ""}
                  </div>
                </div>
                <span class="badge ${p.active ? "badge-success" : ""}">${p.active ? "Ativo" : "Inativo"}</span>
              </div>

              <div class="row" style="gap:8px">
                <span class="badge ${ready ? "badge-primary" : p.active && p.loci.length && !ready ? "badge-warning" : ""}">
                  <i data-lucide="${ready ? "check-circle-2" : "clock"}" style="width:14px;height:14px"></i>
                  ${U.esc(st.restText)}
                </span>
              </div>

              <div class="spacer"></div>
              <hr class="divider" style="margin:2px 0">

              <div class="between" style="gap:8px">
                <button type="button" class="btn btn-primary btn-sm" data-open="${U.esc(p.id)}">
                  <i data-lucide="list-ordered"></i> Editar Lóci (${p.loci.length})
                </button>
                <div class="row" style="gap:6px">
                  <button type="button" class="btn btn-sm" data-toggle="${U.esc(p.id)}">
                    ${p.active ? "Desativar" : "Ativar"}
                  </button>
                  <button type="button" class="btn btn-danger btn-sm" data-del="${U.esc(p.id)}">
                    <i data-lucide="trash-2"></i> Excluir
                  </button>
                </div>
              </div>
            </div>
          `;
        }).join("")}
      </div>
    `;

    U.$$("[data-open]", body).forEach(b => {
      b.onclick = () => {
        this.selectedId = b.dataset.open;
        this._lastRoom = "";
        this.draw();
      };
    });

    U.$$("[data-toggle]", body).forEach(b => {
      b.onclick = () => {
        const p = Store.s.palaces.find(x => x.id === b.dataset.toggle);
        if (!p) return;
        p.active = !p.active;
        Store.save();
        U.toast(p.active ? `“${p.name}” ativado no rodízio.` : `“${p.name}” movido para inativos.`);
        this.draw();
      };
    });

    U.$$("[data-del]", body).forEach(b => {
      b.onclick = () => this.confirmDeletePalace(b.dataset.del);
    });
  },

  openCreatePalaceModal() {
    App.modal(`
      <div class="between" style="margin-bottom:14px">
        <h3 style="margin:0;font-size:20px">Novo Palácio da Memória</h3>
        <button type="button" class="icon-btn" data-close aria-label="Fechar"><i data-lucide="x"></i></button>
      </div>
      <p class="muted" style="margin:0 0 18px;font-size:14px">
        Escolha um lugar que você conhece bem. Você pode adicionar os lóci agora ou cadastrar um por um na tela seguinte.
      </p>

      <div class="field">
        <label for="npName">Nome do palácio</label>
        <input type="text" id="npName" placeholder="Ex.: Casa da Praia, Academia, Caminho da Padaria" autocomplete="off">
      </div>

      <div class="field">
        <label for="npRoom">Primeiro cômodo / setor (opcional)</label>
        <input type="text" id="npRoom" value="Entrada" placeholder="Ex.: Entrada, Sala, Recepção" autocomplete="off">
      </div>

      <div class="field" style="margin-bottom:20px">
        <label for="npInitial">Lóci iniciais — opcional (1 por linha ou <code>Cômodo: Móvel</code>)</label>
        <textarea id="npInitial" placeholder="Ex.:\nPortão de ferro\nTapete de boas-vindas\nSala: Sofá cinza\nSala: Abajur de canto"></textarea>
      </div>

      <div class="between">
        <button type="button" class="btn btn-ghost" data-close>Cancelar</button>
        <button type="button" class="btn btn-primary" id="npSave"><i data-lucide="check"></i> Criar e Abrir Palácio</button>
      </div>
    `, (m, close) => {
      U.$$("[data-close]", m).forEach(b => (b.onclick = close));
      const inpName = U.$("#npName", m);
      const inpRoom = U.$("#npRoom", m);
      const inpInit = U.$("#npInitial", m);
      setTimeout(() => inpName.focus(), 20);

      const submit = () => {
        const name = inpName.value.trim();
        if (!name) {
          inpName.focus();
          U.toast("Digite um nome para o palácio.");
          return;
        }
        const defaultRoom = inpRoom.value.trim() || "Entrada";
        const p = Store.addPalace(name, defaultRoom);
        const added = this.parseAndAddBulkLoci(p.id, inpInit.value, defaultRoom);
        this.selectedId = p.id;
        this._lastRoom = p.loci.length ? p.loci[p.loci.length - 1].room : defaultRoom;
        close();
        U.toast(added ? `Palácio “${p.name}” criado com ${added} lóci!` : `Palácio “${p.name}” criado! Adicione seus lóci.`);
        this.draw();
      };

      inpName.onkeydown = e => {
        if (e.key === "Enter") { e.preventDefault(); submit(); }
      };
      U.$("#npSave", m).onclick = submit;
    });
  },

  parseAndAddBulkLoci(palaceId, rawText, fallbackRoom = "Geral") {
    const lines = String(rawText || "").split(/\r?\n/).map(s => s.trim()).filter(Boolean);
    let curRoom = fallbackRoom || "Geral";
    let count = 0;
    lines.forEach(line => {
      const cleaned = line.replace(/^\d+[\.\)\-\s]+/, "").trim();
      if (!cleaned) return;
      if (/^\[.+\]$/.test(cleaned)) {
        curRoom = cleaned.slice(1, -1).trim() || curRoom;
        return;
      }
      const colonIdx = cleaned.indexOf(":");
      if (colonIdx > 0 && colonIdx < 32) {
        const maybeRoom = cleaned.slice(0, colonIdx).trim();
        const maybeName = cleaned.slice(colonIdx + 1).trim();
        if (maybeRoom && maybeName) {
          curRoom = maybeRoom;
          if (Store.addLocus(palaceId, maybeName, curRoom)) count++;
          return;
        }
      }
      if (Store.addLocus(palaceId, cleaned, curRoom)) count++;
    });
    return count;
  },

  confirmDeletePalace(id) {
    const p = Store.s.palaces.find(x => x.id === id);
    if (!p) return;
    App.modal(`
      <div class="between" style="margin-bottom:10px">
        <h3 style="margin:0;font-size:19px">Excluir palácio?</h3>
        <button type="button" class="icon-btn" data-close aria-label="Fechar"><i data-lucide="x"></i></button>
      </div>
      <p class="muted" style="margin:0 0 20px">
        Tem certeza que deseja remover <b>${U.esc(p.name)}</b> (${p.loci.length} lóci)? Esta ação remove o palácio e seus lóci da sua lista.
      </p>
      <div class="between">
        <button type="button" class="btn btn-ghost" data-close>Cancelar</button>
        <button type="button" class="btn btn-danger" id="confirmDelBtn"><i data-lucide="trash-2"></i> Sim, excluir palácio</button>
      </div>
    `, (m, close) => {
      U.$$("[data-close]", m).forEach(b => (b.onclick = close));
      U.$("#confirmDelBtn", m).onclick = () => {
        const name = p.name;
        const ok = Store.deletePalace(id);
        if (this.selectedId === id) this.selectedId = null;
        close();
        if (ok) U.toast(`Palácio “${name}” removido.`);
        this.draw();
      };
    });
  },

  renderPalaceDetail(body, focusNewInput = false) {
    const p = Store.s.palaces.find(x => x.id === this.selectedId);
    if (!p) {
      this.selectedId = null;
      return this.renderPalaceGrid(body);
    }

    const rooms = Store.rooms(p);
    const defaultRoom = this._lastRoom || (p.loci.length ? p.loci[p.loci.length - 1].room : p._defaultRoom || "Entrada");

    // Agrupa blocos contíguos por cômodo preservando 100% a numeração real #1..#N e os botões ↑/↓
    const groups = [];
    p.loci.forEach((loc, idx) => {
      const rm = loc.room || "Geral";
      const last = groups[groups.length - 1];
      if (last && last.room === rm) {
        last.items.push({ ...loc, idx });
      } else {
        groups.push({ room: rm, items: [{ ...loc, idx }] });
      }
    });

    body.innerHTML = `
      <div class="between" style="margin-bottom:18px">
        <button type="button" class="btn btn-sm" id="btnBackPalaces">
          <i data-lucide="arrow-left"></i> Todos os palácios
        </button>
        <div class="row" style="gap:8px">
          <button type="button" class="btn btn-sm" id="btnToggleDetailActive">
            <i data-lucide="${p.active ? "pause-circle" : "check-circle-2"}"></i>
            ${p.active ? "Ativo no rodízio" : "Inativo (ativar)"}
          </button>
          <button type="button" class="btn btn-danger btn-sm" id="btnDeleteOpenedPalace">
            <i data-lucide="trash-2"></i> Excluir Palácio
          </button>
        </div>
      </div>

      <div class="card" style="margin-bottom:18px">
        <div class="grid grid-2" style="align-items:end">
          <div class="field" style="margin-bottom:0">
            <label for="editPalaceName">Nome do Palácio</label>
            <input type="text" id="editPalaceName" value="${U.esc(p.name)}" placeholder="Nome do palácio">
          </div>
          <div class="row" style="justify-content:flex-end;gap:10px">
            <span class="badge badge-primary"><b class="mono">${p.loci.length}</b> lóci no total</span>
            <span class="badge">${rooms.length} cômodo(s)</span>
          </div>
        </div>
      </div>

      <div class="card" style="margin-bottom:22px">
        <div class="card-title">
          <span>Adicionar Novo Lócus</span>
          <span class="subtle" style="font-size:12.5px;font-weight:500">Pressione Enter para adicionar em sequência</span>
        </div>

        <div class="grid" style="grid-template-columns:minmax(0,1.5fr) minmax(0,1fr) auto;gap:10px;align-items:end" id="quickAddBar">
          <div class="field" style="margin-bottom:0">
            <label for="newLocusName">Nome do lócus</label>
            <input type="text" id="newLocusName" placeholder="Ex.: Poltrona azul" autocomplete="off">
          </div>
          <div class="field" style="margin-bottom:0">
            <label for="newLocusRoom">Cômodo / Sala</label>
            <input type="text" id="newLocusRoom" list="palRoomList" value="${U.esc(defaultRoom)}" placeholder="Ex.: Sala" autocomplete="off">
            <datalist id="palRoomList">
              ${rooms.map(r => `<option value="${U.esc(r)}"></option>`).join("")}
            </datalist>
          </div>
          <button type="button" class="btn btn-primary" id="btnAddLocus" style="height:45px">
            <i data-lucide="plus"></i> Adicionar Lócus
          </button>
        </div>

        <details class="adv" style="margin:14px 0 0">
          <summary>Adicionar vários lóci de uma vez (lista)</summary>
          <p class="muted" style="margin:0 0 10px;font-size:13.5px">
            Cole um móvel por linha (usará o cômodo preenchido acima) ou escreva <code>Cômodo: Nome do lócus</code>.
          </p>
          <textarea id="bulkLociTxt" placeholder="Ex.:\nSofá de couro\nTapete listrado\nCozinha: Geladeira inox\nCozinha: Cafeteira vermelha"></textarea>
          <div class="row" style="margin-top:10px;justify-content:flex-end">
            <button type="button" class="btn btn-primary btn-sm" id="btnAddBulkLoci">
              <i data-lucide="list-plus"></i> Adicionar lista ao palácio
            </button>
          </div>
        </details>
      </div>

      ${!p.loci.length ? `
        <div class="card-subtle" style="text-align:center;padding:34px 20px">
          <p class="muted" style="margin:0">
            Este palácio ainda não tem lóci. Digite o primeiro móvel ou ponto de referência no campo acima!
          </p>
        </div>
      ` : `
        <div class="grid" style="gap:18px">
          ${groups.map(g => `
            <div class="card" style="padding:18px 20px">
              <div class="between" style="margin-bottom:12px">
                <div class="row" style="gap:8px">
                  <span class="badge badge-primary">${U.esc(g.room)}</span>
                  <span class="subtle" style="font-size:13px">${g.items.length} ${g.items.length === 1 ? "lócus" : "lóci"}</span>
                </div>
                <button type="button" class="btn btn-ghost btn-sm" data-use-room="${U.esc(g.room)}" title="Usar este cômodo no campo acima">
                  + Adicionar em ${U.esc(g.room)}
                </button>
              </div>
              <div class="locus-list">
                ${g.items.map(it => `
                  <div class="locus-row">
                    <div class="locus-num">#${it.idx + 1}</div>
                    <span class="badge" style="flex:none">${U.esc(it.room)}</span>
                    <div style="font-weight:600;flex:1;min-width:120px">${U.esc(it.name)}</div>
                    <div class="row" style="gap:6px;flex:none">
                      <button type="button" class="btn btn-sm" data-up="${it.idx}" ${it.idx === 0 ? "disabled" : ""} title="Subir posição">↑</button>
                      <button type="button" class="btn btn-sm" data-dn="${it.idx}" ${it.idx === p.loci.length - 1 ? "disabled" : ""} title="Descer posição">↓</button>
                      <button type="button" class="btn btn-sm" data-edit="${it.idx}">Editar</button>
                      <button type="button" class="btn btn-danger btn-sm" data-rm="${it.idx}">Remover</button>
                    </div>
                  </div>
                `).join("")}
              </div>
            </div>
          `).join("")}
        </div>
      `}
    `;

    // Responsividade limpa da barra rápida em telas estreitas
    const quickBar = U.$("#quickAddBar", body);
    if (quickBar && window.innerWidth <= 720) {
      quickBar.style.gridTemplateColumns = "1fr";
    }

    U.$("#btnBackPalaces", body).onclick = () => {
      this.selectedId = null;
      this.draw();
    };

    U.$("#btnToggleDetailActive", body).onclick = () => {
      p.active = !p.active;
      Store.save();
      U.toast(p.active ? "Palácio ativado no rodízio." : "Palácio desativado do rodízio.");
      this.renderPalaceDetail(body);
      U.icons(body);
    };

    U.$("#btnDeleteOpenedPalace", body).onclick = () => this.confirmDeletePalace(p.id);

    const nameInp = U.$("#editPalaceName", body);
    const savePalaceName = () => {
      const val = nameInp.value.trim();
      if (!val) {
        nameInp.value = p.name;
        return;
      }
      if (val !== p.name) {
        p.name = val;
        Store.save();
        U.toast("Nome do palácio atualizado.");
      }
    };
    nameInp.onchange = savePalaceName;
    nameInp.onkeydown = e => {
      if (e.key === "Enter") { e.preventDefault(); nameInp.blur(); }
    };

    const inpLocus = U.$("#newLocusName", body);
    const inpRoom = U.$("#newLocusRoom", body);
    const addOne = () => {
      const lName = inpLocus.value.trim();
      const lRoom = inpRoom.value.trim() || "Geral";
      if (!lName) {
        inpLocus.focus();
        U.toast("Digite o nome do lócus para adicionar.");
        return;
      }
      Store.addLocus(p.id, lName, lRoom);
      this._lastRoom = lRoom;
      this.renderPalaceDetail(body, true);
      U.icons(body);
    };

    U.$("#btnAddLocus", body).onclick = addOne;
    inpLocus.onkeydown = e => { if (e.key === "Enter") { e.preventDefault(); addOne(); } };
    inpRoom.onkeydown = e => { if (e.key === "Enter") { e.preventDefault(); addOne(); } };

    U.$("#btnAddBulkLoci", body).onclick = () => {
      const raw = U.$("#bulkLociTxt", body).value;
      const roomFallback = inpRoom.value.trim() || defaultRoom || "Geral";
      const n = this.parseAndAddBulkLoci(p.id, raw, roomFallback);
      if (!n) return U.toast("Cole ao menos uma linha com o nome do lócus.");
      this._lastRoom = p.loci[p.loci.length - 1]?.room || roomFallback;
      U.toast(`${n} lóci adicionados com sucesso!`);
      this.renderPalaceDetail(body, false);
      U.icons(body);
    };

    U.$$("[data-use-room]", body).forEach(b => {
      b.onclick = () => {
        inpRoom.value = b.dataset.useRoom;
        this._lastRoom = b.dataset.useRoom;
        inpLocus.focus();
        inpLocus.scrollIntoView({ behavior: "smooth", block: "center" });
      };
    });

    U.$$("[data-up]", body).forEach(b => {
      b.onclick = () => {
        Store.moveLocus(p.id, +b.dataset.up, -1);
        this.renderPalaceDetail(body, false);
        U.icons(body);
      };
    });

    U.$$("[data-dn]", body).forEach(b => {
      b.onclick = () => {
        Store.moveLocus(p.id, +b.dataset.dn, 1);
        this.renderPalaceDetail(body, false);
        U.icons(body);
      };
    });

    U.$$("[data-edit]", body).forEach(b => {
      b.onclick = () => this.openEditLocusModal(p, +b.dataset.edit, body);
    });

    U.$$("[data-rm]", body).forEach(b => {
      b.onclick = () => {
        const idx = +b.dataset.rm;
        const removed = p.loci[idx]?.name;
        Store.deleteLocus(p.id, idx);
        if (removed) U.toast(`Lócus “${removed}” removido.`);
        this.renderPalaceDetail(body, false);
        U.icons(body);
      };
    });

    if (focusNewInput) {
      const freshInp = U.$("#newLocusName", body);
      if (freshInp) freshInp.focus();
    }
  },

  openEditLocusModal(palace, idx, detailContainer) {
    const loc = palace.loci[idx];
    if (!loc) return;
    const rooms = Store.rooms(palace);

    App.modal(`
      <div class="between" style="margin-bottom:14px">
        <h3 style="margin:0;font-size:19px">Editar Lócus #${idx + 1}</h3>
        <button type="button" class="icon-btn" data-close aria-label="Fechar"><i data-lucide="x"></i></button>
      </div>

      <div class="field">
        <label for="edLocName">Nome do lócus</label>
        <input type="text" id="edLocName" value="${U.esc(loc.name)}" autocomplete="off">
      </div>

      <div class="field" style="margin-bottom:20px">
        <label for="edLocRoom">Cômodo / Sala</label>
        <input type="text" id="edLocRoom" list="modalRoomList" value="${U.esc(loc.room)}" autocomplete="off">
        <datalist id="modalRoomList">
          ${rooms.map(r => `<option value="${U.esc(r)}"></option>`).join("")}
        </datalist>
      </div>

      <div class="between">
        <button type="button" class="btn btn-ghost" data-close>Cancelar</button>
        <button type="button" class="btn btn-primary" id="edLocSave"><i data-lucide="check"></i> Salvar alterações</button>
      </div>
    `, (m, close) => {
      U.$$("[data-close]", m).forEach(b => (b.onclick = close));
      const inpN = U.$("#edLocName", m);
      const inpR = U.$("#edLocRoom", m);
      setTimeout(() => { inpN.focus(); inpN.select(); }, 20);

      const save = () => {
        const newName = inpN.value.trim();
        const newRoom = inpR.value.trim() || "Geral";
        if (!newName) {
          inpN.focus();
          U.toast("O nome do lócus não pode ficar vazio.");
          return;
        }
        Store.updateLocus(palace.id, idx, newName, newRoom);
        this._lastRoom = newRoom;
        close();
        U.toast(`Lócus #${idx + 1} atualizado.`);
        this.renderPalaceDetail(detailContainer, false);
        U.icons(detailContainer);
      };

      inpN.onkeydown = e => { if (e.key === "Enter") { e.preventDefault(); save(); } };
      inpR.onkeydown = e => { if (e.key === "Enter") { e.preventDefault(); save(); } };
      U.$("#edLocSave", m).onclick = save;
    });
  },

  /* ---------------- ABA 2: SALTOS ALEATÓRIOS (MEMÓRIA RAM) ---------------- */
  renderRamSetup(body) {
    this.syncRamPals();
    const eligible = Store.activePalaces().filter(p => p.loci.length >= 3);
    const drillLabels = {
      nb: "Vizinhos (antes e depois de X)",
      room: "Salto direto ao lócus N de um cômodo",
      num: "Qual o número do lócus X?",
      jump: "Avançar ou recuar K lóci",
      idx: "Qual é o lócus Nº G?"
    };

    body.innerHTML = `
      <div class="card" style="max-width:680px">
        <div class="card-title">
          <span>Saltos Aleatórios (Memória RAM)</span>
          <span class="badge badge-primary">${eligible.length} palácio(s) elegível(is)</span>
        </div>
        <p class="muted" style="margin:0 0 20px">
          Domine a planta dos seus palácios sem precisar contar desde a porta de entrada. Acesse qualquer móvel instantaneamente pelo número ou pelos vizinhos.
        </p>

        <div class="field">
          <label>Estilo de resposta</label>
          ${App.pills("ramMode", [
            ["revelar", "Pensar e revelar"],
            ["digitar", "Digitar resposta"]
          ], this.ramCfg.mode)}
        </div>

        <div class="field">
          <label>Quantidade de perguntas</label>
          ${App.pills("ramN", [
            [10, "10 perguntas"],
            [15, "15 perguntas"],
            [25, "25 perguntas"]
          ], this.ramCfg.n)}
        </div>

        <details class="adv">
          <summary>Escolher palácios e tipos de salto</summary>
          <div class="field">
            <label>Palácios ativos incluídos (mínimo 3 lóci)</label>
            <div class="grid" style="gap:8px">
              ${eligible.length ? eligible.map(p => `
                <label class="row" style="font-weight:500;color:var(--text);cursor:pointer">
                  <input type="checkbox" data-ram-pal="${U.esc(p.id)}" ${this.ramCfg.pals.includes(p.id) ? "checked" : ""} style="width:17px;height:17px">
                  <span>${U.esc(p.name)}</span>
                  <span class="subtle mono" style="font-size:12.5px">(${p.loci.length} lóci)</span>
                </label>
              `).join("") : `<span class="muted">Ative um palácio com ao menos 3 lóci na aba Gerenciar.</span>`}
            </div>
          </div>

          <div class="field" style="margin-bottom:0">
            <label>Tipos de pergunta</label>
            <div class="grid" style="gap:8px">
              ${Object.entries(drillLabels).map(([k, lbl]) => `
                <label class="row" style="font-weight:500;color:var(--text);cursor:pointer">
                  <input type="checkbox" data-ram-type="${k}" ${this.ramCfg.types[k] ? "checked" : ""} style="width:17px;height:17px">
                  <span>${lbl}</span>
                </label>
              `).join("")}
            </div>
          </div>
        </details>

        <div class="row" style="margin-top:20px">
          <button type="button" class="btn btn-primary btn-lg" id="btnStartRam" ${eligible.length ? "" : "disabled"}>
            <i data-lucide="zap"></i> Iniciar Saltos Relâmpago
          </button>
        </div>
      </div>
    `;

    App.bindPills(body, (name, val) => {
      if (name === "ramMode") this.ramCfg.mode = val;
      if (name === "ramN") this.ramCfg.n = +val;
    });

    U.$$("[data-ram-pal]", body).forEach(chk => {
      chk.onchange = () => {
        this.ramCfg.pals = U.$$("[data-ram-pal]:checked", body).map(x => x.dataset.ramPal);
      };
    });

    U.$$("[data-ram-type]", body).forEach(chk => {
      chk.onchange = () => {
        this.ramCfg.types[chk.dataset.ramType] = chk.checked;
      };
    });

    const goBtn = U.$("#btnStartRam", body);
    if (goBtn) goBtn.onclick = () => this.startRam(body);
  },

  genRamQuestion() {
    const pals = Store.activePalaces().filter(p => this.ramCfg.pals.includes(p.id) && p.loci.length >= 3);
    const types = Object.keys(this.ramCfg.types).filter(k => this.ramCfg.types[k]);
    if (!pals.length || !types.length) return null;

    for (let guard = 0; guard < 25; guard++) {
      const p = U.pick(pals);
      const t = U.pick(types);
      const L = p.loci;
      const n = L.length;
      const gi = U.rand(n);
      const l = L[gi];
      const badge = `<span class="badge badge-primary" style="margin-bottom:14px">${U.esc(p.name)}</span>`;

      if (t === "nb" && n >= 3) {
        const g = 1 + U.rand(n - 2);
        return {
          p,
          gi: g,
          kind: "nb",
          a: [L[g - 1].name, L[g + 1].name],
          html: `${badge}<h2 style="margin:0;font-size:clamp(21px,3.6vw,28px);max-width:26ch">O que está antes e depois de <span style="color:var(--primary)">“${U.esc(L[g].name)}”</span>?</h2>`
        };
      }
      if (t === "room") {
        const rl = Store.roomLoci(p, l.room);
        const pos = rl.findIndex(x => x.gi === gi);
        return {
          p,
          gi,
          kind: "name",
          a: [l.name],
          html: `${badge}<h2 style="margin:0;font-size:clamp(21px,3.6vw,28px);max-width:26ch">Pule direto para o lócus <span class="mono" style="color:var(--primary)">#${pos + 1}</span> da sala <u>${U.esc(l.room)}</u></h2>`
        };
      }
      if (t === "num") {
        const matches = L.map((x, idx) => (U.norm(x.name) === U.norm(l.name) ? idx + 1 : 0)).filter(Boolean);
        return {
          p,
          gi,
          kind: "num",
          a: matches.map(String),
          show: "#" + matches.join(" ou #"),
          html: `${badge}<h2 style="margin:0;font-size:clamp(21px,3.6vw,28px);max-width:26ch">Qual o número de <span style="color:var(--primary)">“${U.esc(l.name)}”</span>?</h2>`
        };
      }
      if (t === "jump") {
        const maxStep = Math.min(5, n - 1);
        const step = (1 + U.rand(maxStep)) * (Math.random() < 0.4 ? -1 : 1);
        const tgt = gi + step;
        if (tgt < 0 || tgt >= n) continue;
        return {
          p,
          gi: tgt,
          kind: "name",
          a: [L[tgt].name],
          html: `${badge}<h2 style="margin:0;font-size:clamp(21px,3.6vw,28px);max-width:28ch">Parta de <span style="color:var(--primary)">“${U.esc(l.name)}”</span> e ${step > 0 ? "avance" : "recue"} <span class="mono">${Math.abs(step)}</span> ${Math.abs(step) === 1 ? "lócus" : "lóci"}</h2>`
        };
      }
      if (t === "idx") {
        return {
          p,
          gi,
          kind: "name",
          a: [l.name],
          html: `${badge}<div class="subtle" style="font-size:14px;margin-bottom:4px">Qual é o lócus</div><div class="hero-digits sm">Nº ${gi + 1}</div>`
        };
      }
    }
    return null;
  },

  startRam(body) {
    const first = this.genRamQuestion();
    if (!first) {
      U.toast("Selecione ao menos um palácio ativo (3+ lóci) e um tipo de pergunta.");
      return;
    }
    this.ramBody = body;
    this.ramQs = Array.from({ length: this.ramCfg.n }, () => this.genRamQuestion()).filter(Boolean);
    this.ramIdx = 0;
    this.ramResults = [];
    this.renderRamArena();
  },

  ramAnswerDisplay(q) {
    if (q.kind === "nb") return `Antes: ${q.a[0]}  ·  Depois: ${q.a[1]}`;
    if (q.kind === "num") return q.show;
    return q.a[0];
  },

  renderRamArena() {
    if (this.ramIdx >= this.ramQs.length) return this.finishRam();
    const q = (this.curQ = this.ramQs[this.ramIdx]);
    this.phase = "ram_ask";
    this.ramT0 = performance.now();

    const pct = Math.round((this.ramIdx / this.ramQs.length) * 100);
    const controlsHtml = this.ramCfg.mode === "digitar"
      ? `
        <div style="width:min(480px,100%);margin-top:24px">
          ${q.kind === "nb" ? `
            <div class="grid grid-2" style="gap:10px">
              <input type="text" id="ramAns0" placeholder="Lócus antes..." autocomplete="off">
              <input type="text" id="ramAns1" placeholder="Lócus depois..." autocomplete="off">
            </div>
          ` : `
            <input type="text" id="ramAns0" inputmode="${q.kind === "num" ? "numeric" : "text"}"
              placeholder="${q.kind === "num" ? "Digite o número do lócus..." : "Digite o nome do lócus..."}" autocomplete="off" style="text-align:center">
          `}
          <div class="row" style="justify-content:center;margin-top:14px">
            <button type="button" class="btn btn-primary" id="btnRamSubmit">Confirmar resposta</button>
          </div>
        </div>
      `
      : `
        <div style="margin-top:28px">
          <button type="button" class="btn btn-primary btn-lg" id="btnRamReveal">Revelar resposta</button>
          <div class="subtle" style="font-size:12.5px;margin-top:8px">Atalho: barra de espaço ou Enter</div>
        </div>
      `;

    this.ramBody.innerHTML = `
      <div class="arena">
        <div class="arena-bar">
          <span class="mono">Salto ${this.ramIdx + 1} / ${this.ramQs.length}</span>
          <button type="button" class="btn btn-ghost btn-sm" id="btnRamStop">Encerrar</button>
        </div>

        <div style="display:flex;flex-direction:column;align-items:center;width:100%">
          ${q.html}
          <div id="ramActionZone" style="width:100%;display:flex;flex-direction:column;align-items:center">
            ${controlsHtml}
          </div>
        </div>

        <div class="arena-progress" style="width:${pct}%"></div>
      </div>
    `;

    U.$("#btnRamStop", this.ramBody).onclick = () => this.finishRam();

    if (this.ramCfg.mode === "digitar") {
      const a0 = U.$("#ramAns0", this.ramBody);
      const a1 = U.$("#ramAns1", this.ramBody);
      a0.focus();
      const onEnter = e => {
        if (e.key === "Enter") {
          e.preventDefault();
          if (a1 && e.target === a0 && !a1.value.trim()) {
            a1.focus();
            return;
          }
          this.submitTypedRam();
        }
      };
      a0.onkeydown = onEnter;
      if (a1) a1.onkeydown = onEnter;
      U.$("#btnRamSubmit", this.ramBody).onclick = () => this.submitTypedRam();
    } else {
      U.$("#btnRamReveal", this.ramBody).onclick = () => this.revealRamAnswer();
    }
  },

  revealRamAnswer() {
    if (this.phase !== "ram_ask") return;
    this.ramMs = performance.now() - this.ramT0;
    this.phase = "ram_reveal";
    const zone = U.$("#ramActionZone", this.ramBody);
    if (!zone) return;

    zone.innerHTML = `
      <div class="card-subtle" style="margin-top:24px;min-width:min(440px,100%)">
        <div class="subtle" style="font-size:12.5px">Resposta correta · <span class="mono">${U.ms(this.ramMs)}</span></div>
        <div style="font-size:20px;font-weight:700;margin-top:4px;color:var(--primary)">${U.esc(this.ramAnswerDisplay(this.curQ))}</div>
      </div>
      <div class="row" style="justify-content:center;margin-top:18px;gap:12px">
        <button type="button" class="btn btn-danger" id="btnRamWrong" style="min-width:130px">Errei (F)</button>
        <button type="button" class="btn btn-success" id="btnRamRight" style="min-width:130px">Acertei (J)</button>
      </div>
    `;

    U.$("#btnRamWrong", zone).onclick = () => this.recordRamStep(false, this.ramMs);
    U.$("#btnRamRight", zone).onclick = () => this.recordRamStep(true, this.ramMs);
  },

  submitTypedRam() {
    if (this.phase !== "ram_ask") return;
    const ms = performance.now() - this.ramT0;
    const q = this.curQ;
    const v0 = U.$("#ramAns0", this.ramBody)?.value || "";
    const v1 = U.$("#ramAns1", this.ramBody)?.value || "";

    let ok = false;
    if (q.kind === "num") {
      const parsed = String(parseInt(v0.replace(/\D/g, ""), 10));
      ok = q.a.includes(parsed);
    } else if (q.kind === "nb") {
      ok = U.similar(v0, q.a[0]) >= 0.58 && U.similar(v1, q.a[1]) >= 0.58;
    } else {
      ok = U.similar(v0, q.a[0]) >= 0.58;
    }

    this.phase = "ram_wait";
    Store.recordLocus(q.p.id, q.gi, ms, ok);
    Store.save();
    this.ramResults.push({ ok, ms, q });
    this.ramIdx++;

    const zone = U.$("#ramActionZone", this.ramBody);
    if (!zone) return;
    zone.innerHTML = `
      <div class="card-subtle" style="margin-top:22px;border-color:${ok ? "var(--success)" : "var(--danger)"}">
        <span class="badge ${ok ? "badge-success" : "badge-danger"}">${ok ? "Correto!" : "Confira o gabarito"}</span>
        <div style="font-size:18px;font-weight:700;margin-top:8px">${U.esc(this.ramAnswerDisplay(q))}</div>
        <div class="subtle mono" style="font-size:12.5px;margin-top:4px">${U.ms(ms)}</div>
        ${ok ? "" : `<button type="button" class="btn btn-primary btn-sm" id="btnRamNext" style="margin-top:12px">Próximo salto</button>`}
      </div>
    `;

    if (ok) {
      this._ramTimer = setTimeout(() => this.renderRamArena(), 650);
    } else {
      const nb = U.$("#btnRamNext", zone);
      if (nb) { nb.focus(); nb.onclick = () => this.renderRamArena(); }
    }
  },

  recordRamStep(ok, ms) {
    const q = this.curQ;
    Store.recordLocus(q.p.id, q.gi, ms, ok);
    Store.save();
    this.ramResults.push({ ok, ms, q });
    this.ramIdx++;
    this.renderRamArena();
  },

  finishRam() {
    clearTimeout(this._ramTimer);
    this.phase = "idle";
    const res = this.ramResults || [];
    if (!res.length) return this.renderRamSetup(this.ramBody);

    const hits = res.filter(x => x.ok).length;
    const med = U.median(res.filter(x => x.ok).map(x => x.ms));
    const acc = hits / res.length;
    Store.logSession("palace", {
      summary: `${res.length} saltos RAM · ${hits} certos · mediana ${U.ms(med)}`,
      acc
    });

    const blurred = res.filter(x => !x.ok || (med != null && x.ms > med * 1.6));

    this.ramBody.innerHTML = `
      <div class="summary-strip">
        <div class="metric-box">
          <div class="lbl">Acertos</div>
          <div class="val">${hits}/${res.length}</div>
          <div class="sub">${Math.round(acc * 100)}% de precisão espacial</div>
        </div>
        <div class="metric-box">
          <div class="lbl">Mediana de acesso</div>
          <div class="val">${U.ms(med)}</div>
          <div class="sub">Tempo até localizar o lócus</div>
        </div>
        <div class="metric-box">
          <div class="lbl">Pontos borrados</div>
          <div class="val">${blurred.length}</div>
          <div class="sub">Erros ou hesitação acima de 1,6×</div>
        </div>
      </div>

      <div class="card">
        <div class="card-title">
          <span>Pontos borrados para reforçar</span>
          <div class="row" style="gap:8px">
            <button type="button" class="btn btn-sm" id="btnRamBackCfg">Configurar</button>
            <button type="button" class="btn btn-primary btn-sm" id="btnRamAgain"><i data-lucide="rotate-ccw"></i> Repetir bateria</button>
          </div>
        </div>

        ${!blurred.length ? `
          <p style="margin:0;color:var(--success);font-weight:600">
            Excelente! Nenhum ponto borrado detectado nesta sessão — sua navegação espacial está afiada.
          </p>
        ` : `
          <p class="muted" style="margin:0 0 14px;font-size:14px">
            Passeie mentalmente por estes móveis enxergando iluminação, cor e vizinhos com nitidez:
          </p>
          <div class="locus-list">
            ${blurred.map(b => {
              const loc = b.q.p.loci[b.q.gi];
              return `
                <div class="locus-row">
                  <div class="locus-num">#${b.q.gi + 1}</div>
                  <span class="badge badge-primary">${U.esc(b.q.p.name)}</span>
                  <span class="badge">${U.esc(loc?.room || "Geral")}</span>
                  <div style="font-weight:600;flex:1">${U.esc(loc?.name || "—")}</div>
                  <span class="badge ${b.ok ? "badge-warning" : "badge-danger"} mono">
                    ${b.ok ? "Lento · " + U.ms(b.ms) : "Falha"}
                  </span>
                  <button type="button" class="btn btn-sm" data-inspect-pal="${U.esc(b.q.p.id)}">Ver lóci</button>
                </div>
              `;
            }).join("")}
          </div>
        `}
      </div>
    `;

    U.$("#btnRamBackCfg", this.ramBody).onclick = () => this.renderRamSetup(this.ramBody);
    U.$("#btnRamAgain", this.ramBody).onclick = () => this.startRam(this.ramBody);
    U.$$("[data-inspect-pal]", this.ramBody).forEach(b => {
      b.onclick = () => {
        this.tab = "manage";
        this.selectedId = b.dataset.inspectPal;
        this.draw();
      };
    });
    U.icons(this.ramBody);
  },

  /* ---------------- ABA 3: RODÍZIO DE 72h ---------------- */
  renderRotation(body) {
    const restH = Store.s.settings.restHours || 72;
    const active = Store.s.palaces.filter(p => p.active);
    const inactive = Store.s.palaces.filter(p => !p.active);
    const nextP = Store.nextPalace();
    const readyCount = Store.activePalaces().filter(Store.palaceReady).length;

    body.innerHTML = `
      <div class="summary-strip">
        <div class="metric-box">
          <div class="lbl">Próximo escalado</div>
          <div class="val" style="font-size:20px;font-family:var(--sans)">${nextP ? U.esc(nextP.name) : "Nenhum ativo"}</div>
          <div class="sub">${nextP ? (Store.palaceReady(nextP) ? "100% limpo e pronto" : "O mais descansado da fila") : "Ative um palácio com lóci"}</div>
        </div>
        <div class="metric-box">
          <div class="lbl">Livres agora</div>
          <div class="val">${readyCount}/${active.length}</div>
          <div class="sub">Palácios ativos prontos p/ uso</div>
        </div>
        <div class="metric-box">
          <div class="lbl">Janela de limpeza</div>
          <div class="val">${restH}h</div>
          <div class="sub">Evita sombra da sessão anterior</div>
        </div>
      </div>

      ${!active.length ? `
        <div class="card-subtle" style="text-align:center;padding:32px 20px">
          <p class="muted" style="margin:0 0 12px">Nenhum palácio está ativo no rodízio.</p>
          <button type="button" class="btn btn-primary btn-sm" id="rotGoManage">Ativar palácios</button>
        </div>
      ` : `
        <div class="grid grid-2">
          ${active.map(p => {
            const left = Store.palaceRestLeft(p);
            const ready = left <= 0;
            const pctRest = ready ? 0 : Math.min(100, Math.round((left / restH) * 100));
            const lastStr = p.lastUsed
              ? new Date(p.lastUsed).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" })
              : "Sem uso registrado";

            return `
              <div class="card" style="display:flex;flex-direction:column;gap:14px">
                <div class="between">
                  <div>
                    <h3 style="margin:0;font-size:17.5px">${U.esc(p.name)}</h3>
                    <div class="subtle" style="font-size:13px">${p.loci.length} lóci</div>
                  </div>
                  <span class="badge ${!p.loci.length ? "badge-warning" : ready ? "badge-success" : "badge-warning"}">
                    ${!p.loci.length ? "Sem lóci" : ready ? "Liberado" : `Faltam ${left.toFixed(1).replace(".0", "")}h`}
                  </span>
                </div>

                <div>
                  <div class="between" style="font-size:12.5px;margin-bottom:6px">
                    <span class="muted">${ready ? "Descanso completo" : "Tempo restante de limpeza"}</span>
                    <span class="mono subtle">${ready ? "0h / " + restH + "h" : U.fmtH(left) + " restantes"}</span>
                  </div>
                  <div style="height:8px;border-radius:99px;background:var(--surface-2);overflow:hidden;border:1px solid var(--border)">
                    <div style="height:100%;width:${ready ? 100 : 100 - pctRest}%;background:${ready ? "var(--success)" : "var(--warning)"};transition:width 0.25s"></div>
                  </div>
                </div>

                <div class="subtle" style="font-size:13px">
                  Último uso: <b>${U.esc(lastStr)}</b>${p.lastPayload ? ` · ${U.esc(p.lastPayload)}` : ""}
                </div>

                <div class="row" style="gap:8px;margin-top:auto">
                  <button type="button" class="btn btn-sm" data-rot-use="${U.esc(p.id)}">
                    <i data-lucide="play"></i> Marcar como usado agora
                  </button>
                  <button type="button" class="btn btn-ghost btn-sm" data-rot-free="${U.esc(p.id)}" ${ready && !p.lastUsed ? "disabled" : ""}>
                    <i data-lucide="unlock"></i> Liberar descanso
                  </button>
                </div>
              </div>
            `;
          }).join("")}
        </div>
      `}

      ${inactive.length ? `
        <details class="adv" style="margin-top:20px">
          <summary>Palácios inativos na reserva (${inactive.length})</summary>
          <div class="locus-list">
            ${inactive.map(p => `
              <div class="locus-row">
                <div style="font-weight:600;flex:1">${U.esc(p.name)}</div>
                <span class="subtle mono" style="font-size:13px">${p.loci.length} lóci</span>
                <button type="button" class="btn btn-sm" data-rot-activate="${U.esc(p.id)}">Ativar no rodízio</button>
              </div>
            `).join("")}
          </div>
        </details>
      ` : ""}
    `;

    const goM = U.$("#rotGoManage", body);
    if (goM) goM.onclick = () => { this.tab = "manage"; this.draw(); };

    U.$$("[data-rot-use]", body).forEach(b => {
      b.onclick = () => {
        const p = Store.usePalace(b.dataset.rotUse, "Marcado manualmente");
        if (p) U.toast(`“${p.name}” entrou em descanso de ${restH}h.`);
        this.renderRotation(body);
        U.icons(body);
      };
    });

    U.$$("[data-rot-free]", body).forEach(b => {
      b.onclick = () => {
        const p = Store.s.palaces.find(x => x.id === b.dataset.rotFree);
        if (!p) return;
        p.lastUsed = null;
        p.lastPayload = "";
        Store.save();
        U.toast(`Descanso liberado para “${p.name}”.`);
        this.renderRotation(body);
        U.icons(body);
      };
    });

    U.$$("[data-rot-activate]", body).forEach(b => {
      b.onclick = () => {
        const p = Store.s.palaces.find(x => x.id === b.dataset.rotActivate);
        if (!p) return;
        p.active = true;
        Store.save();
        U.toast(`“${p.name}” ativado no rodízio.`);
        this.renderRotation(body);
        U.icons(body);
      };
    });
  },

  onKey(e) {
    if (e.repeat) return;
    const tag = (e.target?.tagName || "").toLowerCase();
    if (tag === "input" || tag === "textarea" || tag === "select") return;

    if (this.phase === "ram_ask" && this.ramCfg.mode === "revelar" && (e.code === "Space" || e.key === "Enter")) {
      e.preventDefault();
      this.revealRamAnswer();
    } else if (this.phase === "ram_reveal") {
      const k = e.key.toLowerCase();
      if (k === "j" || e.key === "Enter") {
        e.preventDefault();
        this.recordRamStep(true, this.ramMs);
      } else if (k === "f") {
        e.preventDefault();
        this.recordRamStep(false, this.ramMs);
      }
    }
  }
};

/* ================= TELA: DIRETOR DE CENA (VISUALIZAÇÃO CINEMATOGRÁFICA) ================= */
Views.director = {
  cfg: {
    digits: 6,
    count: 5,
    showHint: true
  },
  palId: null,

  render(el) {
    this.el = el;
    this.setup();
  },

  leave() {
    if (this.rec) {
      try { this.rec.stop(); } catch (e) {}
      this.rec = null;
    }
    this.phase = "off";
  },

  setup() {
    this.phase = "setup";
    const set = Store.s.settings;
    const pals = Store.activePalaces();
    const nextP = Store.nextPalace();
    if (!this.palId || !pals.some(p => p.id === this.palId)) {
      this.palId = nextP ? nextP.id : null;
    }
    const recent = Store.s.scenes.slice(-6).reverse();

    this.el.innerHTML = `
      <div class="page-head">
        <div>
          <h1>Diretor de Cena</h1>
          <p>Transforme dígitos em cenas físicas intensas no lócus — com impacto no móvel, movimento real e estímulo sensorial.</p>
        </div>
        <button type="button" class="btn" id="btnGotoPao">
          <i data-lucide="wrench"></i> Ir para Cirurgia PAO
        </button>
      </div>

      <div class="card" style="max-width:680px">
        <div class="card-title">
          <span>Configurar Gravação</span>
          <span class="badge badge-primary">Meta: ${set.sceneThreshold}/100 pts</span>
        </div>

        <div class="field">
          <label for="dirPalaceSel">Palácio da sessão (auto-selecionado pelo rodízio)</label>
          ${pals.length ? `
            <select id="dirPalaceSel">
              ${pals.map(p => `
                <option value="${U.esc(p.id)}" ${p.id === this.palId ? "selected" : ""}>
                  ${Store.palaceReady(p) ? "✓ Liberado — " : "⏳ Em descanso — "}${U.esc(p.name)} (${p.loci.length} lóci)
                </option>
              `).join("")}
            </select>
          ` : `
            <div class="card-subtle" style="padding:14px 16px">
              <span class="muted">Nenhum palácio ativo com lóci encontrado.</span>
              <button type="button" class="btn btn-sm" id="dirGoPalaces" style="margin-left:10px">Gerenciar Palácios</button>
            </div>
          `}
        </div>

        <div class="grid grid-2">
          <div class="field">
            <label>Carga por lócus</label>
            ${App.pills("dirDigits", [
              [6, "6 dígitos (PAO)"],
              [2, "2 dígitos"]
            ], this.cfg.digits)}
          </div>

          <div class="field">
            <label>Quantidade de cenas</label>
            ${App.pills("dirCount", [
              [3, "3 cenas"],
              [5, "5 cenas"],
              [8, "8 cenas"]
            ], this.cfg.count)}
          </div>
        </div>

        <details class="adv">
          <summary>Opções e critérios do Diretor</summary>
          <label class="row" style="cursor:pointer;font-weight:500;margin-bottom:12px">
            <input type="checkbox" id="dirShowHint" ${this.cfg.showHint ? "checked" : ""} style="width:17px;height:17px">
            <span>Mostrar dica do trio PAO automaticamente</span>
          </label>
          <div class="muted" style="font-size:13.5px;line-height:1.65">
            • <b>Deformação do lócus:</b> o móvel deve quebrar, rachar, derreter, afundar ou balançar.<br>
            • <b>Zero pose estática:</b> evite “sentado”, “em cima de”, “parado” ou “segurando”.<br>
            • <b>Sentidos vivos:</b> inclua barulho alto (estrondo, estalo), textura (gosma, gelo, fogo) ou cheiro.
          </div>
        </details>

        <div class="between" style="margin-top:20px">
          <button type="button" class="btn btn-primary btn-lg" id="btnStartDirector" ${pals.length ? "" : "disabled"}>
            <i data-lucide="clapperboard"></i> Iniciar Diretor de Cena
          </button>
          ${Store.s.scenes.length >= 3 ? `
            <button type="button" class="btn btn-ghost btn-sm" id="btnLateRecall">
              Revisar últimas ${Math.min(8, Store.s.scenes.length)} cenas
            </button>
          ` : ""}
        </div>
      </div>

      ${recent.length ? `
        <details class="adv" style="max-width:680px;margin-top:18px">
          <summary>Histórico recente de cenas gravadas (${recent.length})</summary>
          <div style="overflow-x:auto">
            <table class="clean-table">
              <thead>
                <tr><th>Lócus</th><th>Dígitos</th><th>Cena</th><th>Nota</th></tr>
              </thead>
              <tbody>
                ${recent.map(s => `
                  <tr>
                    <td><b>${U.esc(s.locus)}</b><div class="subtle" style="font-size:12px">${U.esc(s.palace || "")}</div></td>
                    <td class="mono">${U.esc(s.digits)}</td>
                    <td>${U.esc(s.text)}</td>
                    <td class="mono"><span class="badge ${s.final >= set.sceneThreshold ? "badge-success" : "badge-warning"}">${s.final}</span></td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          </div>
        </details>
      ` : ""}
    `;

    U.$("#btnGotoPao", this.el).onclick = () => App.go("pao");
    const gp = U.$("#dirGoPalaces", this.el);
    if (gp) gp.onclick = () => App.go("palaces");

    const sel = U.$("#dirPalaceSel", this.el);
    if (sel) sel.onchange = () => { this.palId = sel.value; };

    App.bindPills(this.el, (name, val) => {
      if (name === "dirDigits") this.cfg.digits = +val;
      if (name === "dirCount") this.cfg.count = +val;
    });

    const sh = U.$("#dirShowHint", this.el);
    if (sh) sh.onchange = e => { this.cfg.showHint = e.target.checked; };

    const goBtn = U.$("#btnStartDirector", this.el);
    if (goBtn) goBtn.onclick = () => this.startSession();

    const lateBtn = U.$("#btnLateRecall", this.el);
    if (lateBtn) lateBtn.onclick = () => this.startLateRecall();

    U.icons(this.el);
  },

  buildSceneItem(locus, li) {
    if (this.cfg.digits === 6) {
      const codes = Store.weightedCodes(3);
      const [c1, c2, c3] = codes;
      return {
        li,
        locus,
        digits: c1 + c2 + c3,
        codes,
        cast: [
          { kind: "P", label: "Pessoa", code: c1, text: Store.s.pao[c1].p },
          { kind: "A", label: "Ação", code: c2, text: Store.s.pao[c2].a },
          { kind: "O", label: "Objeto", code: c3, text: Store.s.pao[c3].o }
        ],
        tries: 0,
        firstScore: null,
        finalScore: null,
        text: ""
      };
    }
    const [c1] = Store.weightedCodes(1);
    return {
      li,
      locus,
      digits: c1,
      codes: [c1],
      cast: [
        { kind: "P", label: "Pessoa", code: c1, text: Store.s.pao[c1].p },
        { kind: "A", label: "Ação", code: c1, text: Store.s.pao[c1].a },
        { kind: "O", label: "Objeto", code: c1, text: Store.s.pao[c1].o }
      ],
      tries: 0,
      firstScore: null,
      finalScore: null,
      text: ""
    };
  },

  refreshItemCast(it) {
    it.cast.forEach(c => {
      const row = Store.s.pao[c.code];
      if (!row) return;
      c.text = c.kind === "P" ? row.p : c.kind === "A" ? row.a : row.o;
    });
  },

  startSession() {
    const p = Store.usePalace(this.palId, `Diretor (${this.cfg.count} cenas)`);
    if (!p || !p.loci.length) {
      U.toast("Escolha um palácio ativo com lóci.");
      return;
    }
    this.pal = p;
    const count = Math.min(this.cfg.count, p.loci.length);
    const offset = p.loci.length > count ? U.rand(p.loci.length - count + 1) : 0;
    this.items = Array.from({ length: count }, (_, k) => this.buildSceneItem(p.loci[offset + k], offset + k));
    this.idx = 0;
    this.renderSceneArena();
  },

  paoTrioHtml(it) {
    return `
      <div class="pao-trio">
        ${it.cast.map(c => `
          <div class="pao-box">
            <small>${U.esc(c.label)} · <span class="mono">${c.code}</span></small>
            <b>${U.esc(c.text)}</b>
          </div>
        `).join("")}
      </div>
    `;
  },

  renderSceneArena() {
    if (this.idx >= this.items.length) return this.startRecall();
    this.phase = "recording";
    const it = this.items[this.idx];
    this.refreshItemCast(it);

    const formattedDigits = (it.digits.match(/../g) || [it.digits]).join(" · ");
    const pct = Math.round((this.idx / this.items.length) * 100);

    this.el.innerHTML = `
      <div class="arena" style="justify-content:flex-start;padding-top:68px">
        <div class="arena-bar">
          <span>Cena ${this.idx + 1} de ${this.items.length} · <b>${U.esc(this.pal.name)}</b></span>
          <button type="button" class="btn btn-ghost btn-sm" id="btnDirAbort">Sair</button>
        </div>

        <span class="badge badge-primary">#${it.li + 1} · ${U.esc(it.locus.room)}</span>
        <h2 style="margin:8px 0 6px;font-size:clamp(24px,4.5vw,34px)">${U.esc(it.locus.name)}</h2>

        <div class="hero-digits sm" style="color:var(--primary);margin:4px 0">${formattedDigits}</div>

        <div id="dirHintZone" style="width:100%">
          ${this.cfg.showHint ? this.paoTrioHtml(it) : `
            <button type="button" class="btn btn-ghost btn-sm" id="btnRevealHint" style="margin-top:10px">
              <i data-lucide="eye"></i> Mostrar dica PAO
            </button>
          `}
        </div>

        <div style="width:min(640px,100%);margin-top:20px;text-align:left">
          <textarea id="dirSceneInput" placeholder="Descreva em 1 frase o impacto físico acontecendo em “${U.esc(it.locus.name)}”...">${U.esc(it.text)}</textarea>

          <div class="between" id="dirLiveBadges" style="margin-top:10px;gap:8px"></div>

          <div class="between" style="margin-top:16px;gap:10px">
            <div class="row" style="gap:8px">
              <button type="button" class="btn" id="btnVoiceDictate">🎤 Ditado por voz</button>
              <button type="button" class="btn btn-ghost btn-sm" id="btnOperateStuck">
                <i data-lucide="wrench"></i> Operar código que travou
              </button>
            </div>
            <button type="button" class="btn btn-primary" id="btnEvalScene">
              <i data-lucide="sparkles"></i> Avaliar Cena
            </button>
          </div>

          <div id="dirCritiqueBox" style="margin-top:18px"></div>
        </div>

        <div class="arena-progress" style="width:${pct}%"></div>
      </div>
    `;

    U.$("#btnDirAbort", this.el).onclick = () => this.setup();
    const revHint = U.$("#btnRevealHint", this.el);
    if (revHint) {
      revHint.onclick = () => {
        U.$("#dirHintZone", this.el).innerHTML = this.paoTrioHtml(it);
      };
    }

    const ta = U.$("#dirSceneInput", this.el);
    const liveBox = U.$("#dirLiveBadges", this.el);

    const updateLive = () => {
      it.text = ta.value;
      const lv = AI.liveCheckScene(ta.value, it.locus, it.cast);
      liveBox.innerHTML = `
        <div class="row" style="gap:6px">
          <span class="badge ${lv.hasLocus ? "badge-success" : ""}">Lócus na cena</span>
          <span class="badge ${lv.strongCount ? "badge-success" : ""}">Verbo físico (${lv.strongCount})</span>
          <span class="badge ${lv.senses.length ? "badge-success" : ""}">Som/Textura (${lv.senses.length})</span>
          <span class="badge ${lv.castHit === lv.castTotal ? "badge-success" : ""}">PAO (${lv.castHit}/${lv.castTotal})</span>
          ${lv.staticHit ? `<span class="badge badge-danger">Pose estática: “${U.esc(lv.staticHit)}”</span>` : ""}
        </div>
      `;
    };

    ta.oninput = updateLive;
    updateLive();
    ta.focus();
    ta.onkeydown = e => {
      if (!e.shiftKey && e.key === "Enter") {
        e.preventDefault();
        this.evaluateCurrentScene();
      }
    };

    U.$("#btnVoiceDictate", this.el).onclick = e => {
      const btn = e.currentTarget;
      if (this.rec) {
        try { this.rec.stop(); } catch (err) {}
        this.rec = null;
        btn.textContent = "🎤 Ditado por voz";
        return;
      }
      this.rec = U.dictate(
        transcript => {
          ta.value = transcript;
          updateLive();
        },
        listening => {
          btn.textContent = listening ? "🔴 Ouvindo... (toque p/ parar)" : "🎤 Ditado por voz";
          if (!listening) this.rec = null;
        }
      );
    };

    U.$("#btnEvalScene", this.el).onclick = () => this.evaluateCurrentScene();
    U.$("#btnOperateStuck", this.el).onclick = () => this.openStuckCodePicker(it);

    U.icons(this.el);
  },

  openStuckCodePicker(it) {
    const uniqueCodes = [...new Set(it.codes)];
    if (uniqueCodes.length === 1) {
      this.launchSurgeryForCode(uniqueCodes[0], it);
      return;
    }

    App.modal(`
      <div class="between" style="margin-bottom:12px">
        <h3 style="margin:0;font-size:19px">Qual código travou nesta cena?</h3>
        <button type="button" class="icon-btn" data-close aria-label="Fechar"><i data-lucide="x"></i></button>
      </div>
      <p class="muted" style="margin:0 0 16px;font-size:14px">
        Escolha o elemento que ficou passivo ou difícil de visualizar para operá-lo agora mesmo:
      </p>
      <div class="grid" style="gap:10px">
        ${it.cast.map(c => `
          <button type="button" class="btn" style="justify-content:space-between" data-pick-code="${c.code}">
            <span><b class="mono">${c.code}</b> · ${U.esc(c.label)}</span>
            <span class="muted">${U.esc(c.text)}</span>
          </button>
        `).join("")}
      </div>
    `, (m, close) => {
      U.$$("[data-close]", m).forEach(b => (b.onclick = close));
      U.$$("[data-pick-code]", m).forEach(b => {
        b.onclick = () => {
          const code = b.dataset.pickCode;
          close();
          this.launchSurgeryForCode(code, it);
        };
      });
    });
  },

  launchSurgeryForCode(code, it) {
    const afterEdit = () => {
      this.refreshItemCast(it);
      if (this.phase === "recording" || this.phase === "evaluated") {
        this.renderSceneArena();
      }
    };

    if (Views.pao && typeof Views.pao.openSurgeryModal === "function") {
      let refreshed = false;
      const doneOnce = () => {
        if (refreshed) return;
        refreshed = true;
        afterEdit();
      };
      Views.pao.openSurgeryModal(code, doneOnce);

      // Garante atualização do elenco mesmo se openSurgeryModal fechar sem invocar callback
      const backdrop = document.querySelector(".modal-backdrop:last-of-type");
      if (backdrop) {
        const obs = new MutationObserver(() => {
          if (!document.body.contains(backdrop)) {
            obs.disconnect();
            doneOnce();
          }
        });
        obs.observe(document.body, { childList: true });
      }
      return;
    }

    // Fallback cirúrgico autônomo caso Views.pao ainda não esteja carregado
    this.fallbackSurgeryModal(code, afterEdit);
  },

  fallbackSurgeryModal(code, onDone) {
    const cur = Store.s.pao[code];
    if (!cur) return;

    App.modal(`
      <div class="between" style="margin-bottom:12px">
        <h3 style="margin:0;font-size:19px">Cirurgia PAO · Código <span class="mono">${code}</span></h3>
        <button type="button" class="icon-btn" data-close aria-label="Fechar"><i data-lucide="x"></i></button>
      </div>
      <p class="muted" id="fbSurgWhy" style="margin:0 0 14px;font-size:13.5px">Carregando diagnóstico...</p>

      <div class="field">
        <label for="fbP">Pessoa (${code})</label>
        <input type="text" id="fbP" value="${U.esc(cur.p)}">
      </div>
      <div class="field">
        <label for="fbA">Ação (verbo físico forte)</label>
        <input type="text" id="fbA" value="${U.esc(cur.a)}">
        <div class="row" id="fbASug" style="margin-top:8px;gap:6px"></div>
      </div>
      <div class="field" style="margin-bottom:20px">
        <label for="fbO">Objeto concreto</label>
        <input type="text" id="fbO" value="${U.esc(cur.o)}">
      </div>

      <div class="between">
        <button type="button" class="btn btn-ghost" data-close>Cancelar</button>
        <button type="button" class="btn btn-primary" id="fbSaveSurg"><i data-lucide="check"></i> Salvar código</button>
      </div>
    `, async (m, close) => {
      U.$$("[data-close]", m).forEach(b => (b.onclick = () => { close(); onDone && onDone(); }));
      const ip = U.$("#fbP", m), ia = U.$("#fbA", m), io = U.$("#fbO", m);
      const sug = await AI.surgerySuggestions(code);
      U.$("#fbSurgWhy", m).textContent = sug.why;
      U.$("#fbASug", m).innerHTML = sug.a.map(s => `<button type="button" class="btn btn-sm" data-sug="${U.esc(s)}">+ ${U.esc(s)}</button>`).join("");
      U.$$("[data-sug]", m).forEach(b => (b.onclick = () => { ia.value = b.dataset.sug; }));

      U.$("#fbSaveSurg", m).onclick = () => {
        Store.setPao(code, "p", ip.value.trim() || cur.p);
        Store.setPao(code, "a", ia.value.trim() || cur.a);
        Store.setPao(code, "o", io.value.trim() || cur.o);
        delete Store.s.flags[code];
        Store.save();
        App.refreshBadges();
        U.toast(`Código ${code} atualizado!`);
        close();
        onDone && onDone();
      };
    });
  },

  async evaluateCurrentScene() {
    const it = this.items[this.idx];
    const ta = U.$("#dirSceneInput", this.el);
    const txt = (ta?.value || "").trim();
    if (!txt) {
      ta?.focus();
      U.toast("Escreva ou dite sua cena antes de avaliar.");
      return;
    }
    it.text = txt;

    const evalBtn = U.$("#btnEvalScene", this.el);
    if (evalBtn) {
      evalBtn.disabled = true;
      evalBtn.textContent = "Avaliando...";
    }

    const critique = await AI.critiqueScene({ text: txt, locus: it.locus, cast: it.cast });
    if (evalBtn) {
      evalBtn.disabled = false;
      evalBtn.innerHTML = `<i data-lucide="sparkles"></i> Reavaliar Cena`;
    }

    it.tries++;
    if (it.firstScore === null) it.firstScore = critique.score;
    it.finalScore = critique.score;
    this.phase = "evaluated";

    const threshold = Store.s.settings.sceneThreshold || 70;
    const passed = critique.score >= threshold;
    const box = U.$("#dirCritiqueBox", this.el);
    if (!box) return;

    box.innerHTML = `
      <div class="card" style="border-color:${passed ? "var(--success)" : "var(--warning)"};padding:20px">
        <div class="between" style="margin-bottom:10px">
          <div class="row" style="gap:10px">
            <span class="mono" style="font-size:26px;font-weight:700;color:${passed ? "var(--success)" : "var(--warning)"}">${critique.score}/100</span>
            <span class="badge ${passed ? "badge-success" : "badge-warning"}">
              ${passed ? "Cena aprovada!" : `Meta: ${threshold} pts`}
            </span>
          </div>
          <span class="subtle" style="font-size:12.5px">${AI.hasKey() ? "Análise IA" : "Análise instantânea"}</span>
        </div>

        ${critique.praise?.length ? `
          <div style="margin-bottom:8px;font-size:14px;color:var(--success);font-weight:500">
            ${critique.praise.map(p => `✓ ${U.esc(p)}`).join("<br>")}
          </div>
        ` : ""}

        ${critique.issues?.length ? `
          <ul style="margin:6px 0 12px;padding-left:18px;color:var(--text-2);font-size:14px">
            ${critique.issues.map(iss => `<li>${U.esc(iss)}</li>`).join("")}
          </ul>
        ` : ""}

        ${!passed ? `
          <div class="card-subtle" style="padding:12px 14px;margin-bottom:14px;border-color:var(--warning)">
            <div style="font-size:12.5px;font-weight:700;color:var(--warning);margin-bottom:3px">EXIGÊNCIA DE IMPACTO FÍSICO &amp; SENSORIAL</div>
            <div style="font-size:14px">${U.esc(critique.demand)}</div>
          </div>
        ` : ""}

        ${critique.suggestion ? `
          <div class="muted" style="font-size:13.5px;margin-bottom:14px">
            <b>Exemplo cinematográfico:</b> “${U.esc(critique.suggestion)}”
          </div>
        ` : ""}

        <div class="between">
          ${passed ? `
            <span class="subtle" style="font-size:13px">Imagem pronta para o recall final</span>
            <button type="button" class="btn btn-success" id="btnNextLocus">
              ${this.idx + 1 < this.items.length ? "Próximo lócus →" : "Ir para Prova Real de Recall →"}
            </button>
          ` : `
            <button type="button" class="btn btn-primary btn-sm" id="btnRewriteScene">Reescrever com deformação/som</button>
            <button type="button" class="btn btn-ghost btn-sm" id="btnForceNext">Próximo lócus mesmo assim</button>
          `}
        </div>
      </div>
    `;

    const nxt = U.$("#btnNextLocus", box);
    if (nxt) {
      nxt.focus();
      nxt.onclick = () => this.commitAndAdvance();
    }
    const rew = U.$("#btnRewriteScene", box);
    if (rew) rew.onclick = () => ta?.focus();
    const force = U.$("#btnForceNext", box);
    if (force) force.onclick = () => this.commitAndAdvance();

    U.icons(this.el);
  },

  commitAndAdvance() {
    const it = this.items[this.idx];
    Store.s.scenes.push({
      ts: Date.now(),
      palace: this.pal.name,
      locus: it.locus.name,
      digits: it.digits,
      text: it.text,
      first: it.firstScore ?? 0,
      final: it.finalScore ?? 0,
      tries: it.tries
    });
    if (Store.s.scenes.length > 250) Store.s.scenes.shift();
    Store.save();

    this.idx++;
    this.renderSceneArena();
  },

  /* ---------------- PROVA REAL DE RECALL ---------------- */
  startLateRecall() {
    const recent = Store.s.scenes.slice(-8);
    if (!recent.length) return;
    this.pal = { name: "Revisão de cenas gravadas" };
    this.items = recent.map((s, idx) => ({
      li: idx,
      locus: { name: s.locus, room: s.palace || "Cena salva" },
      digits: s.digits,
      codes: s.digits.match(/../g) || [],
      text: s.text,
      firstScore: s.first,
      finalScore: s.final
    }));
    this.startRecall(true);
  },

  startRecall(isLate = false) {
    this.phase = "recall";
    this.el.innerHTML = `
      <div class="page-head">
        <div>
          <h1>Prova Real de Recall</h1>
          <p>Olhe apenas para cada lócus de <b>${U.esc(this.pal.name)}</b> e reconstrua os dígitos a partir da cena que aconteceu nele.</p>
        </div>
        <button type="button" class="btn btn-ghost" id="btnCancelRecall">Voltar</button>
      </div>

      <div class="card">
        <div class="locus-list" id="dirRecallList">
          ${this.items.map((it, idx) => `
            <div class="locus-row" style="flex-wrap:wrap;justify-content:space-between;padding:14px 16px">
              <div class="row" style="gap:10px;min-width:220px;flex:1">
                <div class="locus-num">#${it.li + 1}</div>
                <div>
                  <div style="font-weight:700;font-size:16px">${U.esc(it.locus.name)}</div>
                  <div class="subtle" style="font-size:12.5px">${U.esc(it.locus.room || "")}</div>
                </div>
              </div>
              <div style="width:200px">
                <input type="text" class="mono" inputmode="numeric" maxlength="${it.digits.length}"
                  data-rec-idx="${idx}" placeholder="${it.digits.length} dígitos" autocomplete="off"
                  style="text-align:center;font-size:18px;font-weight:700;letter-spacing:0.08em">
                <div data-rec-fb="${idx}" style="margin-top:6px;text-align:center"></div>
              </div>
            </div>
          `).join("")}
        </div>

        <div class="between" style="margin-top:22px" id="dirRecallFooter">
          <span class="subtle" style="font-size:13.5px">Preencha os números na sequência e pressione Enter</span>
          <button type="button" class="btn btn-primary btn-lg" id="btnCheckRecall">
            <i data-lucide="check-circle-2"></i> Conferir Recall
          </button>
        </div>
      </div>

      <div id="dirRecallSummary" style="margin-top:20px"></div>
    `;

    U.$("#btnCancelRecall", this.el).onclick = () => this.setup();
    const inputs = U.$$("[data-rec-idx]", this.el);
    if (inputs[0]) inputs[0].focus();

    inputs.forEach((inp, idx) => {
      const targetLen = this.items[idx].digits.length;
      inp.oninput = () => {
        inp.value = inp.value.replace(/\D/g, "").slice(0, targetLen);
        if (inp.value.length >= targetLen && inputs[idx + 1]) {
          inputs[idx + 1].focus();
        }
      };
      inp.onkeydown = e => {
        if (e.key === "Enter") {
          e.preventDefault();
          this.gradeRecall(isLate);
        }
      };
    });

    U.$("#btnCheckRecall", this.el).onclick = () => this.gradeRecall(isLate);
    U.icons(this.el);
  },

  gradeRecall(isLate = false) {
    if (this.phase !== "recall") return;
    this.phase = "done";

    const inputs = U.$$("[data-rec-idx]", this.el);
    let totalDigits = 0;
    let hitDigits = 0;
    let perfectLoci = 0;

    inputs.forEach((inp, idx) => {
      const it = this.items[idx];
      const truth = it.digits;
      const ans = inp.value.padEnd(truth.length, " ");

      for (let k = 0; k < truth.length; k++) {
        totalDigits++;
        if (ans[k] === truth[k]) hitDigits++;
      }

      const exact = inp.value === truth;
      if (exact) perfectLoci++;

      inp.disabled = true;
      inp.style.borderColor = exact ? "var(--success)" : "var(--danger)";
      inp.style.background = exact ? "var(--success-soft)" : "var(--danger-soft)";

      (it.codes || []).forEach((code, cIdx) => {
        Store.touchCode(code, ans.slice(cIdx * 2, cIdx * 2 + 2) === code);
      });

      const fb = U.$(`[data-rec-fb="${idx}"]`, this.el);
      if (fb) {
        if (exact) {
          fb.innerHTML = `<span class="badge badge-success">Perfeito</span>`;
        } else {
          const pretty = (truth.match(/../g) || [truth]).join(" · ");
          fb.innerHTML = `
            <div class="mono" style="font-size:13.5px;font-weight:700;color:var(--danger)">Correto: ${pretty}</div>
            ${it.text ? `<div class="subtle" style="font-size:12px;margin-top:2px">“${U.esc(it.text)}”</div>` : ""}
          `;
        }
      }
    });

    const acc = totalDigits ? hitDigits / totalDigits : 0;
    const avgFirst = Math.round(U.mean(this.items.map(x => x.firstScore || 0)) || 0);
    const avgFinal = Math.round(U.mean(this.items.map(x => x.finalScore || 0)) || 0);

    if (!isLate) {
      Store.logSession("director", {
        summary: `${this.items.length} cenas em ${this.pal.name} · nota ${avgFirst}→${avgFinal} · recall ${Math.round(acc * 100)}%`,
        acc
      });
    }
    Store.save();

    U.$("#dirRecallFooter", this.el)?.remove();
    const sum = U.$("#dirRecallSummary", this.el);
    if (sum) {
      sum.innerHTML = `
        <div class="summary-strip">
          <div class="metric-box">
            <div class="lbl">Dígitos lembrados</div>
            <div class="val">${hitDigits}/${totalDigits}</div>
            <div class="sub">${perfectLoci}/${this.items.length} lóci 100% exatos</div>
          </div>
          <div class="metric-box">
            <div class="lbl">Retenção da prova</div>
            <div class="val">${Math.round(acc * 100)}%</div>
            <div class="sub">Recuperação pelo móvel</div>
          </div>
          <div class="metric-box">
            <div class="lbl">Nitidez média das cenas</div>
            <div class="val">${avgFinal}</div>
            <div class="sub">1ª versão: ${avgFirst} pts</div>
          </div>
        </div>

        <div class="row" style="justify-content:center;gap:12px">
          <button type="button" class="btn" id="btnDirBackSetup">Voltar ao Diretor</button>
          <button type="button" class="btn btn-primary" id="btnDirNewRound">
            <i data-lucide="clapperboard"></i> Nova Sessão
          </button>
        </div>
      `;

      U.$("#btnDirBackSetup", sum).onclick = () => this.setup();
      U.$("#btnDirNewRound", sum).onclick = () => {
        this.palId = Store.nextPalace()?.id || null;
        this.startSession();
      };
      U.icons(sum);
    }
  }
};
