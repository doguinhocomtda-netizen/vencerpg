# Vencerpg 2.2 — Anki (.apkg), Avisos e Cosméticos com imagem — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Importar baralhos `.apkg` como personagens-carta e chefes de baralho, adicionar avisos nativos com destino, 4 botões de nota e miniaturas reais dos cosméticos.

**Architecture:** Lógica pura em arquivos novos testáveis no Node (`vr-srs.js`, `vr-anki-core.js`, `vr-notify-plan.js`), padrão UMD (`module.exports` no Node, `VR.X` no navegador). Cartas do Anki em IndexedDB (`vr-anki-store.js`); UI e integração em `vr-anki.js` / `vr-notify.js` + edições pontuais nos módulos existentes. Android: `Notif.java` ganha origem (`vr`/`dojo`) e destino (`go`).

**Tech Stack:** HTML/CSS/JS puro offline; libs MIT embutidas em `vendor/`: fflate 0.8.4 (zip), fzstd 0.1.1 (zstd), sql.js 1.17.0 (SQLite wasm); testes `node --test` (Node 26) + `fake-indexeddb` (dev); Playwright (skill webapp-testing) para checagens de UI; Java/aapt2 via `tools\build-apk.ps1`.

**Spec:** `docs/superpowers/specs/2026-12-14-anki-e-avisos-design.md`

## Global Constraints
- Offline, sem servidor; libs do Anki carregadas só ao importar (lazy).
- Saves `vencerpg-v1` existentes não quebram; regra 0/1/2 de `grade` idêntica à atual.
- Botões: **De novo · Difícil · Bom · Fácil**. Fácil = +2 estágios (teto = último de `SRS=[0,1,3,7,16,30,60]`).
- Cartas do Anki só em IndexedDB (store `anki_cards`), nunca em `VR.S.cards`. Agenda começa do zero.
- Avisos: máx. 6/dia; nada entre o corte de sono (`settings.sleepHour` padrão 23 + `econ.sleepMin`) e 07:00; plano cobre 7 dias; padrões: cartas 17:30, memorização 13:30, Reflexo 21:30, dever com hora = 30 min antes, vilão = início da janela + 24 h antes do fim.
- Alarmes com `setAndAllowWhileIdle` (sem alarme exato). Slots: `dojo` 0–11, `vr` 12–47.
- Versão **2.2.0, versionCode 7**; mesma keystore; `CACHE_NAME` do `sw.js` → `vencerpg-v2-2-0-cache`.
- Texto da UI em PT-BR, tom do jogo; HTML do Anki sanitizado (só `img,b,i,u,br,div,span,p,sub,sup`; sem atributos exceto `src` de img).
- Sem animações novas de personagens/vilões (adiadas).

## Review Focus
1. `.apkg` novo do Anki atual (só `collection.anki21b` + `collection.anki2` "atualize") → deve importar pelo anki21b, não mostrar a carta "atualize o Anki". Teste na Task 3.
2. Reimportar o mesmo baralho → atualiza texto, não duplica, mantém agenda. Teste na Task 4.
3. Carta de omissão com `{{c1::texto::dica}}` e várias lacunas na mesma nota → 1 carta por número, dica aparece como `[dica]`. Teste na Task 3.
4. Aviso que cairia depois do corte de sono ou antes das 07:00 → adiantado para 30 min antes do corte, ou descartado se isso o puser no passado. Teste na Task 9.
5. Dojo embutido agenda lembretes → avisos do Vencerpg continuam agendados (slots separados). Verificação na Task 11.

---

### Task 0: Repositório local, testes e libs embutidas

**Files:**
- Create: `.gitignore` (`downloads/`, `node_modules/`, `android-project/build/`, `*.apk`, `*.keystore`, `tmp*/`), `package.json` (privado; devDeps `fflate@0.8.4`, `fzstd@0.1.1`, `sql.js@1.17.0`, `fake-indexeddb`; script `"test": "node --test tests/"`), `tests/.gitkeep`
- Create: `vendor/fflate.min.js` (de `node_modules/fflate/umd/index.js`), `vendor/fzstd.min.js` (de `node_modules/fzstd/umd/index.js`), `vendor/sql-wasm.js` + `vendor/sql-wasm.wasm` (de `node_modules/sql.js/dist/`)
- Modify: `CREDITOS.md` (3 libs MIT com links)

- [ ] **Step 1:** `git init` na pasta `vencerpg` (só local, sem remoto); criar `.gitignore`, `package.json`; `npm install`.
- [ ] **Step 2:** Conferir os caminhos dist reais nos pacotes instalados (não chutar) e copiar para `vendor/`. Verificar: `node -e "require('./vendor/fflate.min.js')"` não erra; `vendor/sql-wasm.wasm` > 500 KB.
- [ ] **Step 3:** Commit inicial: `chore: repo local, testes node e libs do Anki`.

### Task 1: Nota em 4 níveis (De novo/Difícil/Bom/Fácil)

**Files:**
- Create: `js/vr/vr-srs.js`, `tests/srs.test.js`
- Modify: `js/vr/vr-content.js:13-28` (`VR.Cards.grade` delega), `js/vr/vr-battle.js:12-45` (`VR.recall`), callers de `VR.Cards.grade` em `vr-battle.js` (97, 111, 216, 262, 269) e `vr-ui.js` (250, 453), `index.html` (script `vr-srs.js` antes de `vr-content.js`)

**Interfaces:**
- Produces: `SRS.grade(card, g, now) -> card` (muta e devolve; `g ∈ {0,1,2,3}`), `SRS.STAGES = [0,1,3,7,16,30,60]`; no navegador `VR.SRS = SRS.STAGES` e `VR.gradeCard = SRS.grade`. `VR.recall` resolve `{g: 0|1|2, easy: boolean, typed, sim, ms}`; Fácil → `g:2, easy:true` (callers que testam `r.g === 2` continuam valendo). Para gravar: `VR.Cards.grade(c, r.easy ? 3 : r.g)`.

- [ ] **Step 1: Teste** `tests/srs.test.js` (DAY=86400000, HOUR=3600000, now fixo):
```js
test("De novo zera e volta em 20 min", () => { const c = {stage:3,hits:0,miss:0}; grade(c,0,now); assert.equal(c.stage,0); assert.equal(c.due, now+20*60000); assert.equal(c.miss,1); });
test("Difícil = quase atual: mantém estágio, metade do intervalo, mín 1 dia", () => { const c={stage:3,hits:0,miss:0}; grade(c,1,now); assert.equal(c.stage,3); assert.equal(c.due, now + 3.5*DAY - HOUR); const n={stage:0,hits:0,miss:0}; grade(n,1,now); assert.equal(n.due, now + 1*DAY - HOUR); });
test("Bom sobe 1", () => { const c={stage:2,hits:0,miss:0}; grade(c,2,now); assert.equal(c.stage,3); assert.equal(c.due, now+7*DAY-HOUR); });
test("Fácil sobe 2 com teto", () => { const c={stage:5,hits:0,miss:0}; grade(c,3,now); assert.equal(c.stage,6); assert.equal(c.due, now+60*DAY-HOUR); assert.equal(c.hits,1); });
```
- [ ] **Step 2:** `npm test` → FAIL (módulo não existe).
- [ ] **Step 3:** Implementar `vr-srs.js` (regras 0/1/2 copiadas de `vr-content.js:24-27`; `last = now`). `VR.Cards.grade(c,g)` = `VR.gradeCard(c,g,Date.now()); VR.save()`.
- [ ] **Step 4:** `npm test` → PASS.
- [ ] **Step 5:** `VR.recall`: 4 botões `data-g="0..3"` com rótulos De novo / Difícil / Bom / Fácil (subtítulos: "volta em minutos" / "meio golpe" / "golpe cheio" / "golpe cheio, volta bem depois"); sugestão por similaridade igual à atual (≥0.75 → Bom). Atualizar callers para `r.easy ? 3 : r.g`.
- [ ] **Step 6:** Playwright (skill webapp-testing): abrir `index.html`, enfrentar uma runa, ver 4 botões, clicar Fácil, sem erro no console.
- [ ] **Step 7:** Commit `feat: nota em 4 níveis`.

### Task 2: Fixtures de teste `.apkg`

**Files:**
- Create: `tools/make_anki_fixtures.py`, `tests/fixtures/legacy.apkg` (cópia de `Desktop\capivara\anki_pmal\cartoes_cpm.apkg`), `tests/fixtures/modern.apkg`

- [ ] **Step 1:** Script com o pacote PyPI `anki` (26.11; se não instalar no Python 3.14, usar `uv run --python 3.12 --with anki`): cria coleção com baralho `Teste::Sub`, 2 notas Básico, 1 nota Omissão `{{c1::Recife::capital}} e {{c2::Maceió}}`, 1 nota com `<img src="bandeira.png">` (PNG 2×2 gerado) e exporta `modern.apkg` no formato atual (sem compatibilidade legada). Conferir dentro do zip: há `collection.anki21b` e `media`.
- [ ] **Step 2:** Se o pacote `anki` falhar de todo: parar e pedir ao Theus que exporte 1 baralho do Anki dele (com imagem) para `tests/fixtures/modern.apkg`.
- [ ] **Step 3:** Commit `test: fixtures apkg antigo e novo`.

### Task 3: Leitor `.apkg` puro (`vr-anki-core.js`)

**Files:**
- Create: `js/vr/vr-anki-core.js`, `tests/anki-core.test.js`

**Interfaces:**
- Consumes: `fflate.unzipSync`, `fzstd.decompress`, `initSqlJs` (injetados: `deps = {unzipSync, zstd, SQL}`).
- Produces:
  - `AnkiCore.parseApkg(bytes: Uint8Array, deps) -> {decks: [{name, count}], cards: [{ankiId, deck, q, a, imgs: string[]}], media: Map<string, Uint8Array>}`
  - `AnkiCore.noteToCards(fields: string[], isCloze: boolean) -> [{ord, q, a}]`
  - `AnkiCore.sanitize(html: string) -> string`
  - `ankiId` = `"<noteId>"` (básico) ou `"<noteId>:c<n>"` (omissão).

- [ ] **Step 1: Testes:**
```js
test("antigo: cartoes_cpm", () => { const r = parseApkg(read("legacy.apkg"), deps); assert.ok(r.cards.length > 0); assert.ok(r.cards.every(c => c.q && c.deck)); });
test("novo: usa anki21b, ignora carta 'atualize'", () => { const r = parseApkg(read("modern.apkg"), deps); assert.deepEqual(r.decks.map(d=>d.name).sort(), ["Teste::Sub"]); assert.ok(!r.cards.some(c => /update|atualiz/i.test(c.q))); });
test("omissão: 1 carta por número, dica", () => { const cs = noteToCards(["{{c1::Recife::capital}} e {{c2::Maceió}}", ""], true); assert.equal(cs.length, 2); assert.equal(cs[0].q, "[capital] e Maceió"); assert.equal(cs[0].a, "Recife"); assert.equal(cs[1].q, "Recife e [...]"); });
test("básico: frente=campo1, verso=demais não vazios", () => { assert.deepEqual(noteToCards(["Q","A","","Extra"], false), [{ord:0,q:"Q",a:"A<br>Extra"}]); });
test("imagem vem na mídia", () => { const r = parseApkg(read("modern.apkg"), deps); const c = r.cards.find(c=>c.imgs.length); assert.ok(r.media.get(c.imgs[0]).length > 0); });
test("sanitize tira script e atributos", () => { assert.equal(sanitize('<b onclick="x">a</b><script>1</script><img src="f.png" onerror="y">'), '<b>a</b><img src="f.png">'); });
```
- [ ] **Step 2:** `npm test` → FAIL.
- [ ] **Step 3:** Implementar. Ordem: `collection.anki21b` (zstd→sqlite) › `collection.anki21` › `collection.anki2`; sem nenhum utilizável → `throw new Error("apkg-sem-colecao")`. Baralhos: tabela `decks` (schema 18) ou JSON `col.decks` (antigo); nomes do schema 18 usam `\x1f` como separador → trocar por `::`. Omissão: notetype com tipo cloze (schema 18: `notetypes.config` protobuf, campo kind; antigo: `col.models[mid].type === 1`); fallback: algum campo contém `{{c\d+::`. Mídia: `media` JSON (antigo) ou zstd+protobuf (novo: entradas `{name, size, sha1}` em ordem → arquivo `"0"`, `"1"`…, cada um possivelmente zstd — detectar pelo magic `28 B5 2F FD`). Decodificador protobuf mínimo (varint + length-delimited) dentro do arquivo. Fora `<img>`, campos viram texto sanitizado; `[sound:...]` removido.
- [ ] **Step 4:** `npm test` → PASS.
- [ ] **Step 5:** Commit `feat: leitor apkg (antigo e novo, omissão, mídia)`.

### Task 4: Armazém IndexedDB das cartas do Anki

**Files:**
- Create: `js/vr/vr-anki-store.js`, `tests/anki-store.test.js` (com `require("fake-indexeddb/auto")`)

**Interfaces:**
- Produces (todas async; DB `vencerpg-anki` v1, stores `anki_cards` keyPath `ankiId` índices `deck`,`due`; `anki_media` keyPath `name`):
  - `AnkiStore.upsertDeck(parsed, {now}) -> {added, updated}` — novo: `stage:0, due:now, hits:0, miss:0, last:0`; existente: troca `q,a,imgs,deck`, mantém agenda.
  - `AnkiStore.due(deck|null, now, limit) -> card[]` (vencidas por `due` asc)
  - `AnkiStore.fresh(deck|null, limit) -> card[]` (`hits+miss === 0`)
  - `AnkiStore.all(deck) -> card[]`, `AnkiStore.put(card)`, `AnkiStore.countDue(now) -> number`
  - `AnkiStore.deleteDeck(name)` (cartas + mídia que nenhuma outra carta usa)
  - `AnkiStore.media(name) -> Blob|null`
  - `AnkiStore.exportAll() -> {cards, media: [{name, b64}]}`, `AnkiStore.importAll(obj)`
- `VR.S.anki = {decks: [{name, count, map: -1|idx, at}]}` (lista leve, no save normal).

- [ ] **Step 1: Testes:** reimportar mesmo `parsed` → `added 0, updated N`, `stage` preservado após `put`; `due()` ordena e filtra por deck; `deleteDeck` remove cartas e mídia órfã; `countDue` conta só `due <= now`.
- [ ] **Step 2:** FAIL → **Step 3:** implementar → **Step 4:** PASS.
- [ ] **Step 5:** Commit `feat: armazém indexeddb do anki`.

### Task 5: Importar `.apkg` pela UI + painel Baralhos

**Files:**
- Create: `js/vr/vr-anki.js`
- Modify: `js/vr/vr-import.js` (aceitar `.apkg` no seletor/arquivo → `VR.Anki.importFile(file)`), `js/vr/vr-library.js` (aba "Baralhos"), `index.html` (scripts `vr-anki-core.js`, `vr-anki-store.js`, `vr-anki.js` após `vr-import.js`), `css/vr-library.css`, `sw.js` (novos js + vendor no `ASSETS`, `CACHE_NAME`)

**Interfaces:**
- Consumes: Tasks 3–4.
- Produces: `VR.Anki.importFile(file) -> Promise<{added, updated, decks}>`; `VR.Anki.loadLibs() -> Promise<deps>` (injeta `<script>` de `vendor/` uma vez; wasm via `fetch("vendor/sql-wasm.wasm").then(r=>r.arrayBuffer())` → `initSqlJs({wasmBinary})`, evitando o MIME do WebViewAssetLoader); `VR.Anki.openDecks()` (abre a aba).

- [ ] **Step 1:** Importação: depois de ler, lista dos (sub)baralhos com caixas marcadas e contagem → só os marcados são gravados. Tela com barra de progresso (ler → abrir coleção → gravar em lotes de 500 com `await` entre lotes); resumo (cartas, baralhos, imagens) + escolher reino (lista dos 12 ou "todos") por baralho → grava em `VR.S.anki.decks`. Erros: `apkg-sem-colecao` → "Esse arquivo não tem baralho que o jogo consiga ler. No Anki, exporte de novo como 'Pacote de baralho (.apkg)'."; outros → mesma tela de erro detalhada de `vr-import.js`.
- [ ] **Step 2:** Aba "Baralhos" na Biblioteca: por baralho nome, total, vencidas hoje, reino, botões **Enfrentar o chefe** (Task 7), **Trocar reino**, **Apagar** (confirma na própria folha, sem `confirm()`).
- [ ] **Step 3:** Playwright: importar `tests/fixtures/modern.apkg` e `legacy.apkg` via input de arquivo; ver contagens; reimportar → "0 novas"; console sem erro.
- [ ] **Step 4:** Commit `feat: importar apkg e aba Baralhos`.

### Task 6: Mostrar carta do Anki (HTML + imagens) no `VR.recall`

**Files:**
- Modify: `js/vr/vr-battle.js` (`VR.recall`), `css/vr.css`

**Interfaces:**
- Consumes: `AnkiStore.media`.
- Produces: carta com `card.html === true` renderiza `q`/`a` como HTML já sanitizado; cada `<img src=X>` troca por `URL.createObjectURL(await AnkiStore.media(X))` (revogar ao fechar); imagem ausente → some sem quebrar. Comparação por similaridade usa texto sem tags.

- [ ] **Step 1:** Implementar; cartas do jogo (sem `html`) seguem com `U.esc`.
- [ ] **Step 2:** Playwright: carta da fixture com imagem mostra `<img>` com `blob:`; carta com `<script>` no texto não executa.
- [ ] **Step 3:** Commit `feat: cartas do anki com imagem no recall`.

### Task 7: Personagens-carta no caminho e Chefe do baralho

**Files:**
- Modify: `js/vr/vr-world.js` (nova entidade `ankinpc`: geração, desenho, toque), `js/vr/vr-anki.js` (sessão do chefe), `js/vr/vr-content.js` (falas curtas dos personagens-carta, 6 frases)

**Interfaces:**
- Consumes: `AnkiStore.due/fresh/put`, `VR.gradeCard`, `VR.recall`, `VR.reward`.
- Produces: `VR.Anki.npcCards(mapIdx, n=3) -> Promise<card[]>` (baralhos com `map === idx` ou `-1`; vencidas, senão novas); `VR.Anki.bossFight(deckName, {all:boolean})`.

- [ ] **Step 1: Personagens:** ao gerar o mapa, até 3 entidades `ankinpc` em células livres (mesma busca usada para `npc`); desenho = `drawLPC` com um `look` de NPC existente escolhido por hash do nome do baralho + rótulo do baralho. Encostar → fala + `VR.recall` → `gradeCard` + `AnkiStore.put` → XP como runa (Bom/Fácil 12, Difícil 7, De novo 3) → entidade some.
- [ ] **Step 2: Chefe:** fila = vencidas do baralho (sem vencidas: até 20 novas; opção "o baralho inteiro"); vida = nº de cartas; Bom/Fácil tira 1; Difícil tira 0,5; De novo → carta vai pro fim da fila; botão Pausar salva a fila em `VR.S.anki.fight = {deck, ids, pos}` e "Continuar" na aba Baralhos retoma; vitória → `VR.reward({area:"estudo", kind:"chefe-baralho", xp: 20 + 3*cartas})`.
- [ ] **Step 3:** Playwright: reino com baralho atribuído mostra personagem; responder some; chefe com 4 cartas da fixture vence após 4 Bons; pausar/continuar retoma na mesma carta.
- [ ] **Step 4:** Commit `feat: personagens-carta e chefe do baralho`.

### Task 8: Backup com as cartas do Anki

**Files:**
- Modify: o exportar/importar backup dos Ajustes (Guardião do Sono, `vr-town.js`/`vr-import.js` — achar por `saveFile`/`Exportar backup`)

- [ ] **Step 1:** Exportar oferece "Incluir baralhos do Anki" (marcado); se marcado, gera um segundo arquivo `vencerpg-anki-AAAA-MM-DD.json` com `AnkiStore.exportAll()`. Importar aceita esse arquivo (detecta `{cards, media}`) → `AnkiStore.importAll`.
- [ ] **Step 2:** Playwright: exportar, apagar baralho, importar → contagens voltam.
- [ ] **Step 3:** Commit `feat: backup dos baralhos do anki`.

### Task 9: Plano de avisos puro (`vr-notify-plan.js`)

**Files:**
- Create: `js/vr/vr-notify-plan.js`, `tests/notify-plan.test.js`

**Interfaces:**
- Produces: `NotifyPlan.build(input, now) -> [{at, title, text, go}]` (ordenado por `at`, só `at > now`, até 7 dias, ≤ 36 itens), com
  `input = {prefs: {on, cards:{on,hm:"17:30"}, memo:{on,hm:"13:30"}, reflexo:{on,hm:"21:30"}, duties:{on}, villains:{on}}, sleepCut: number /*horas, ex 23.5*/, dueCards: number, duties: [{id,title,at /*ms ou null*/}], villains: [{id,name,start,end,status}]}`.
  `go`: `"cartas"`, `"mente"`, `"reflexo"`, `"dever:<id>"`, `"vilao:<id>"`.

- [ ] **Step 1: Testes:**
```js
test("cartas só com vencidas", ...)            // dueCards 0 → sem aviso de cartas
test("dever com hora: 30 min antes", ...)       // at=hoje 15:00 → aviso 14:30, go "dever:d1"
test("vilão: início e 24 h antes do fim", ...)  // 2 avisos, go "vilao:v1"; status "derrotado" → nenhum
test("teto 6 por dia, prioridade", ...)         // 10 candidatos no mesmo dia → 6: deveres > vilões > cartas > Reflexo > memorização
test("sono: depois do corte vira 30 min antes do corte; antes das 7h descarta", ...)  // Review Focus 4
test("prefs.on=false → []", ...)
```
- [ ] **Step 2:** FAIL → **Step 3:** implementar → **Step 4:** PASS.
- [ ] **Step 5:** Commit `feat: plano de avisos`.

### Task 10: Avisos no jogo (agendar, Ajustes, destino)

**Files:**
- Create: `js/vr/vr-notify.js`
- Modify: `js/vr/vr-duties.js` (campo opcional "Horário" `HH:MM` no formulário do dever → `d.at`), `js/vr/vr-town.js` (Ajustes: seção "Avisos" — liga geral, por tipo com horário, botão "Testar aviso", dica da otimização de bateria), `js/vr/vr-main.js` (chamar `VR.Notify.reschedule()` no início e em `VR.on("save")` com debounce de 5 s; ler destino pendente), `index.html`

**Interfaces:**
- Consumes: `NotifyPlan.build`, `AnkiStore.countDue`, `VR.Cards.due`, `DojoNative.scheduleVr(json)`, `DojoNative.takeGo()`, `DojoNative.permitted/requestPermission/test`.
- Produces: `VR.Notify.reschedule() -> Promise<number>`; `VR.go(dest: string) -> boolean` — `cartas` → painel de cartas; `mente` → Mente; `reflexo` → check-in do Reflexo; `dever:<id>` → folha do dever; `vilao:<id>` → Bestiário no vilão; `baralho:<nome>` → aba Baralhos. Destino inválido → `false`, nada acontece. Sem Android: usa Notification API só com o app aberto (agenda com `setTimeout` os itens das próximas 12 h).
- `VR.S.settings.notify` = `input.prefs` (padrões da Global Constraints, `on:false` até o Theus ligar; ligar pede permissão).

- [ ] **Step 1:** Implementar; achar as funções de abrir cada tela nos módulos (não criar telas novas).
- [ ] **Step 2:** Playwright (navegador): ligar avisos, `VR.go("vilao:<id>")` abre o vilão; `VR.go("xyz")` devolve `false`.
- [ ] **Step 3:** Commit `feat: avisos no jogo e VR.go`.

### Task 11: Android — origem, destino e canal

**Files:**
- Modify: `android-project/src/main/java/com/dojomemoria/app/Notif.java`, `NotifBridge.java`, `NotifReceiver.java`, `MainActivity.java`, `android-project/src/main/AndroidManifest.xml` (versionCode 7, versionName 2.2.0)

**Interfaces:**
- Produces (JS): `DojoNative.scheduleVr(json)` (origem `vr`, slots 12–47, prefs `plan_vr`), `DojoNative.schedule(json)` inalterado na assinatura (origem `dojo`, slots 0–11, prefs `plan`), `DojoNative.takeGo() -> string` (devolve e limpa).
- Java: `Notif.schedule(c, origin, json)` cancela só os slots da origem; alarme leva extra `go`; `Notif.show(c, id, title, text, go)` usa `requestCode = id` e canal `vr_lembretes` ("Lembretes do Vencerpg") quando origem `vr`; `NotifReceiver` no boot reagenda as duas origens; `MainActivity` guarda `go` de `onCreate`/`onNewIntent` em campo estático e, se a página já carregou, `evaluateJavascript("window.VR&&VR.go&&VR.go(" + JSONObject.quote(go) + ")")`.

- [ ] **Step 1:** Implementar.
- [ ] **Step 2:** `powershell -ExecutionPolicy Bypass -File tools\build-apk.ps1` → compila sem erro e gera `downloads\Vencerpg-Android.apk`.
- [ ] **Step 3:** Commit `feat(android): avisos por origem com destino`.

### Task 12: Cosméticos com imagem e prévia

**Files:**
- Modify: `js/vr/vr-town.js` (`thumb()` e lista do Herói/Mercador/Temporada), `js/vr/vr-world.js` (exportar helper de composição), `css/vr-town.css`

**Interfaces:**
- Consumes: `VR.sprite(look)` / `drawLPC`.
- Produces: `VR.lookThumb(look, slot) -> Promise<string /*dataURL*/>` — herói atual vestindo, quadro parado de frente, recorte: `head`/`acc` = cabeça ampliada; `body`/`cape`/`cor` = corpo inteiro; `hand`/`offhand` = meio corpo; cache por `JSON.stringify(look)+slot`. `thumb(c)` para `eq`/`acc`/`cor` usa `lookThumb({...lookAtual, peça aplicada})`; `pet`/`mol` seguem como estão.
- Vale em todo lugar que usa `thumb()`: **Guarda-roupa (aba "roupa" do Herói, peças que ele já tem)**, Mercador e Temporada. Pedido explícito do Theus (14/12): no guarda-roupa ver a imagem de cada peça, não só nomes.
- "Corpo e cabelo" (`lookEditor`): Cabelo, Barba e Expressão viram grade de miniaturas (`VR.lookThumb` com o valor aplicado, recorte de cabeça) em vez de `<select>`; Corpo, Tom de pele e Cor do cabelo viram amostras clicáveis. Mantém o `data-look` e a mesma gravação.
- Tocar na peça → folha de prévia com o herói inteiro vestindo (canvas maior) + Comprar/Equipar; não muda o `look` salvo até confirmar.

- [ ] **Step 1:** Implementar.
- [ ] **Step 2:** Playwright: guarda-roupa mostra imagens (não ícone genérico) das peças possuídas; grade de cabelos com miniaturas; Mercador mostra miniaturas diferentes para quepe PM, capacete de bombeiro e capelo (comparar dataURLs ≠); prévia não altera o herói ao fechar; screenshot para o Theus.
- [ ] **Step 3:** Commit `feat: cosméticos com imagem e prévia`.

### Task 13: Fechamento da versão

- [ ] **Step 1:** `npm test` tudo PASS; Playwright passeio geral (abrir, mapa, runa, importar, chefe, Ajustes) sem erro no console.
- [ ] **Step 2:** Build APK final; copiar para `downloads\Vencerpg-Android-v2.2.0.apk`; refazer `Vencerpg-web.zip`.
- [ ] **Step 3:** Drive `02_PROJETOS\Vencerpg\`: mover 2.1.3 para `v2.1.3/`, subir 2.2.0 (só com o "ok" do Theus para subir).
- [ ] **Step 4:** Cofre: linha da v2.2.0 em `Projetos/App/Vencerpg/Vencerpg.md`, tirar a pendência de notificações, retrospectiva `Retrospectiva Vencerpg v2.2.md`.
- [ ] **Step 5:** Commit `release: 2.2.0`.
