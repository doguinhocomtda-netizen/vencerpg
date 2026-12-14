/* ==========================================================================
   Dojo da Memória v3 — Baixar App (Celular Android APK & Notebook), Ajustes & Backup
   ========================================================================== */

Views.install = {
  tab: "settings",
  render(el) {
    this.el = el;
    this.draw();
  },

  draw() {
    const set = Store.s.settings;
    this.el.innerHTML = `
      <div class="page-head">
        <div>
          <h1>Ajustes &amp; Backup</h1>
          <p>Metas, backup dos seus dados e instalação do app em outros aparelhos.</p>
        </div>
      </div>

      <div class="tabs">
        <button class="tab-btn ${this.tab === "settings" ? "active" : ""}" data-t="settings"><i data-lucide="sliders"></i> Metas &amp; IA</button>
        <button class="tab-btn ${this.tab === "backup" ? "active" : ""}" data-t="backup"><i data-lucide="database"></i> Backup</button>
        <button class="tab-btn ${this.tab === "download" ? "active" : ""}" data-t="download"><i data-lucide="smartphone"></i> Instalar</button>
      </div>

      <div id="instBody"></div>`;

    U.$$("[data-t]", this.el).forEach(b => b.onclick = () => { this.tab = b.dataset.t; this.draw(); });
    const body = U.$("#instBody", this.el);

    if (this.tab === "download") {
      const hasPrompt = !!window.DeferredInstallPrompt;
      body.innerHTML = `
        <div class="grid grid-2">
          <div class="card">
            <div class="action-icon" style="margin-bottom:14px"><i data-lucide="smartphone"></i></div>
            <h3 style="margin:0 0 8px">Para o Celular (Android / iPhone)</h3>
            <p class="muted" style="margin:0 0 18px;font-size:14px">Baixe o instalador nativo <b>.APK</b> para Android (funciona 100% offline com leitor de PDF incluso) ou instale direto pelo navegador.</p>
            <div class="row">
              <a class="btn btn-primary" href="downloads/Dojo-Memoria-Android.apk" download="Dojo-Memoria-Android.apk" style="text-decoration:none">
                <i data-lucide="download"></i> Baixar APK Android
              </a>
              <a class="btn" href="downloads/Dojo-Memoria-Portatil.html" download="Dojo-Memoria-Portatil.html" style="text-decoration:none">
                Arquivo Portátil (.html)
              </a>
            </div>
            <p class="subtle" style="margin:12px 0 0;font-size:12.5px">No iPhone/iPad o APK não funciona: abra o endereço do Dojo no <b>Safari</b> e toque em <b>Compartilhar → Adicionar à Tela de Início</b>. Vira app em tela cheia e funciona offline.</p>
          </div>

          <div class="card">
            <div class="action-icon" style="margin-bottom:14px"><i data-lucide="laptop"></i></div>
            <h3 style="margin:0 0 8px">Para o Notebook (Windows / Mac)</h3>
            <p class="muted" style="margin:0 0 18px;font-size:14px">Baixe o pacote completo para Desktop (abre em janela própria de aplicativo, sem abas de navegador, mesmo desligado da internet).</p>
            <div class="row">
              <a class="btn btn-primary" href="downloads/Dojo-Memoria-Notebook.zip" download="Dojo-Memoria-Notebook.zip" style="text-decoration:none">
                <i data-lucide="monitor-down"></i> Baixar App p/ Notebook (.zip)
              </a>
              ${hasPrompt ? `<button class="btn" id="pwaInstallBtn"><i data-lucide="sparkles"></i> Instalar direto agora</button>` : ""}
            </div>
            <p class="subtle" style="margin:12px 0 0;font-size:12.5px">Ao extrair o .zip no notebook, basta dar 2 cliques em <b>Iniciar Dojo (App).bat</b>.</p>
          </div>
        </div>`;

      const pwaBtn = U.$("#pwaInstallBtn", body);
      if (pwaBtn) {
        pwaBtn.onclick = async () => {
          if (!window.DeferredInstallPrompt) return;
          window.DeferredInstallPrompt.prompt();
          await window.DeferredInstallPrompt.userChoice;
          window.DeferredInstallPrompt = null;
          this.draw();
        };
      }
    } else if (this.tab === "settings") {
      body.innerHTML = `
        <div class="grid grid-2">
          <div class="card">
            <h3 class="card-title">Metas de Treino</h3>
            <div class="field">
              <label>Tempo alvo por código (milissegundos)</label>
              <input type="number" id="sTarget" value="${set.targetMs}" step="100">
            </div>
            <div class="field">
              <label>Descanso do rodízio de palácios (horas)</label>
              <input type="number" id="sRest" value="${set.restHours}">
            </div>
            <div class="field">
              <label>Nota mínima no Diretor de Cena (0 a 100)</label>
              <input type="number" id="sThresh" value="${set.sceneThreshold}">
            </div>
            <button class="btn btn-primary" id="saveGeneral">Salvar metas</button>
          </div>

          <div class="card">
            <h3 class="card-title">IA Generativa Gemini (Opcional)</h3>
            <p class="muted" style="margin-top:0;font-size:14px">O Dojo já possui avaliador local offline. Se quiser críticas mais criativas no Diretor de Cena, adicione sua chave gratuita do Google AI Studio.</p>
            <div class="field">
              <label>Chave da API Gemini</label>
              <input type="password" id="sGemKey" value="${U.esc(set.geminiKey)}" placeholder="AIza...">
            </div>
            <div class="field">
              <label>Modelo</label>
              <input type="text" id="sGemModel" value="${U.esc(set.geminiModel)}">
            </div>
            <div class="row">
              <button class="btn btn-primary" id="saveGem">Salvar chave</button>
              <button class="btn" id="testGem">Testar conexão</button>
              <span class="subtle" id="gemOut"></span>
            </div>
          </div>
        </div>`;

      U.$("#saveGeneral", body).onclick = () => {
        set.targetMs = +U.$("#sTarget", body).value || 1500;
        set.restHours = +U.$("#sRest", body).value || 72;
        set.sceneThreshold = +U.$("#sThresh", body).value || 70;
        Store.save();
        U.toast("Metas atualizadas com sucesso!");
      };
      U.$("#saveGem", body).onclick = () => {
        set.geminiKey = U.$("#sGemKey", body).value.trim();
        set.geminiModel = U.$("#sGemModel", body).value.trim() || "gemini-2.5-flash";
        Store.save();
        U.toast("Configuração Gemini salva!");
      };
      U.$("#testGem", body).onclick = async () => {
        U.$("#saveGem", body).click();
        const out = U.$("#gemOut", body);
        out.textContent = "Testando…";
        try {
          const j = await AI.gemini('Responda apenas JSON: {"ok":true}');
          out.textContent = j.ok ? "✅ Conectado!" : "Resposta inesperada";
        } catch (e) {
          out.textContent = "❌ Falha na chave";
        }
      };
    } else {
      body.innerHTML = `
        <div class="grid grid-2">
          <div class="card">
            <h3 class="card-title">Sincronizar entre Notebook e Celular</h3>
            <p class="muted" style="margin-top:0;font-size:14px">Exporte seus dados em JSON num aparelho e importe no outro. "Importar Backup" substitui tudo; para trazer só algumas partes, use "Importar por partes" abaixo.</p>
            <div class="row">
              <button class="btn btn-primary" id="expJson"><i data-lucide="upload"></i> Exportar Backup (.json)</button>
              <label class="btn" style="cursor:pointer"><i data-lucide="folder-open"></i> Importar Backup<input type="file" id="impJson" accept=".json,application/json" hidden></label>
            </div>
          </div>

          <div class="card">
            <h3 class="card-title">Zerar o Dojo</h3>
            <p class="muted" style="margin-top:0;font-size:14px">Apaga tudo o que está na v8 (palácios, PAO, textos, treinos) e volta ao zero. Faça um backup antes.</p>
            <button class="btn btn-danger" id="resetAll"><i data-lucide="rotate-ccw"></i> Zerar tudo</button>
          </div>
        </div>`;

      U.$("#expJson", body).onclick = () => U.download(`dojo-memoria-backup-${new Date().toISOString().slice(0, 10)}.json`, Store.exportJSON(), "application/json");
      U.$("#impJson", body).onchange = e => {
        const f = e.target.files[0]; if (!f) return;
        f.text().then(txt => {
          try { Store.importJSON(txt); U.toast("Backup importado com sucesso!"); App.go("home"); }
          catch (err) { U.toast("Arquivo JSON inválido."); }
        });
      };
      U.$("#resetAll", body).onclick = () => {
        App.modal(`<h3 style="margin-top:0">Restaurar dados iniciais?</h3><p class="muted">Todo o histórico de latência e textos adicionados será apagado.</p>
          <div class="row" style="justify-content:flex-end;margin-top:18px"><button class="btn" id="cNo">Cancelar</button><button class="btn btn-danger" id="cYes">Sim, zerar tudo</button></div>`,
          (m, close) => {
            U.$("#cNo", m).onclick = close;
            U.$("#cYes", m).onclick = () => { Store.reset(); close(); U.toast("Dados restaurados."); App.go("home"); };
          });
      };
    }
    U.icons(this.el);
  }
};
