# Vencerpg 2.3 — Números, Arena v12 e Palácios v11 · Plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** trazer para dentro do jogo os treinos de Números (Reflexo 00–99, Mapa de Calor, Flash, 80d/60s, Tabela, Cirurgia), a Arena v12 (Nomes, Rostos, Textos, modos, tempo por item, retenção, retomar) e os Palácios v11 (Flash de lóci, força, Saltos RAM, rodízio 72 h, Prova Real), com as regras do Dojo.

**Architecture:** As regras puras ficam em três módulos UMD testados com `node --test`: `vr-nums-core.js`, `vr-palace-core.js` e `vr-arena-core.js`. As telas ficam em três módulos IIFE sobre `window.VR`, que registram painéis próprios (`numeros`, `treino-palacios`, `arena2`) com abas. As telas que já existem (Forja, Santuário, Coliseu) ganham só um botão de entrada para o painel novo.

**Tech Stack:** JS puro offline, localStorage via `VR.ns`, Playwright (`tests/ui/run.py`) e node:test.

**Spec:** `docs/superpowers/specs/2026-12-14-numeros-arena-palacios-design.md`

## Global Constraints
- Nenhuma biblioteca nova; offline.
- Namespaces novos: `VR.ns("nums")`, `VR.ns("arena2")`; `locStats` e `rest` dentro de `VR.ns("palace")`. Nada que já existe é apagado ou renomeado.
- Meta de tempo padrão 1500 ms; janela da mediana = últimos 8 tempos; descanso padrão 72 h (opções 24/48/72/96).
- Peso do código: `w = mediana==null ? 3 : max(0.3, mediana/meta)²`; `+ errRate*4`; `+1.5` se ≥ descanso sem treino; `+2` se marcado.
- Força do lócus: `base = (ok + 0.5*mid)/n`, vezes `0.97^max(0, dias-3)`, limitada a 0–1; cores: firme ≥ 0,8, médio ≥ 0,5, senão fraco; sem dados = "nunca".
- Flash adaptativo: acerto ≥ 90% → ms×0,9; < 70% → ms×1,15; arredondado a 50; limites 250–5000.
- Todo treino termina em `VR.reward({area: "mente", kind, txt, xp, units: {questions, correct}})`, com XP entre 5 e 60.
- Celular de 412 px: um cartão principal por tela, botões ≥ 44 px.
- `index.html` e `sw.js` (ASSETS + `CACHE_NAME` = `vencerpg-v2-3-0-cache`) recebem cada arquivo novo.
- Commits terminam com `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Review Focus
1. Código sem nenhum tempo registrado → mapa de calor mostra "—" (não 0 ms); a fila ponderada ainda sorteia esse código (peso 3).
2. Palácio com 1 ou 2 lóci → Saltos RAM não gera "vizinhos" nem um "salto" fora do palácio; nunca uma pergunta sem resposta.
3. Sessão da Arena interrompida (app fechado no meio da memorização) → ao reabrir, "Continuar" volta ao mesmo item, com o tempo já gasto preservado.
4. Retenção de 1 dia vencida há vários dias → aparece uma vez como pendente (não duplica); feita, some.
5. Todos os palácios em descanso → os treinos não travam: sugerem o que libera mais cedo e deixam escolher qualquer um.

---

### Task 0: Branch e ledger
- [ ] `git checkout -b v2.3` a partir de `v2.2`; ledger em `.superpowers/sdd/2026-12-14-numeros-arena-palacios/progress.md`.

### Task 1: `vr-nums-core.js` (regras dos números)

**Files:** Create `js/vr/vr-nums-core.js`, `tests/nums-core.test.js`

**Interfaces — Produces** (`module.exports`; `VR.NumsCore` no navegador). Todos são puros e recebem `st = {codeStats, flags, settings:{targetMs, restHours}}`.
- `CODES`: `["00".."99"]`.
- `record(st, code, ms, ok, now)`: `codeStats[code] = {hit, err, last, s:[ms...]}`, guardando no máximo 40 tempos.
- `median(st, code)` usa os últimos 8 ou devolve `null`. `errRate(st, code)` devolve um valor de 0 a 1.
- `weight(st, code, now)` e `weighted(st, n, pool, rng, now)`. A fila não repete o mesmo código em sequência.
- `queue(st, {mode: "peso"|"varredura"|"lentos", n, decade: "all"|"0".."9"}, rng, now)`.
  - `lentos` = os 35% piores, no mínimo 4, ordenados por `mediana(ou meta*1.35) + errRate*1200 + flag*800`.
- `heat(st, code, metric: "tempo"|"erro"|"idade", now)` devolve `{level: 0..1|null, sub: string}`.
- `flashAdapt(ms, acc)` devolve o novo ms.
- `digitsScore(target, typed)` devolve `{ok, total}`, comparando posição a posição.
- `stressCombos(n, rng)` devolve `n` strings de 6 dígitos.

- [ ] **Step 1:** testes em `tests/nums-core.test.js`:
  - `record` guarda e `median` dos últimos 8;
  - `weight` de código sem dados = 3, mais o bônus de descanso quando `last = 0`;
  - `queue lentos` devolve só os 35% piores (100 códigos com medianas 100..9999 → 35 itens, todos ≥ a mediana do 65º);
  - `varredura` com n = 100 traz os 100 códigos sem repetir;
  - `decade "3"` só traz códigos "3x";
  - `flashAdapt(1200, 95) = 1100`, `flashAdapt(1200, 60) = 1400` (1380 → 1400), `flashAdapt(250, 99) = 250`;
  - `heat` sem dados → `{level: null, sub: "—"}` (Focus 1);
  - `digitsScore("1234", "1294") = {ok: 3, total: 4}`.
- [ ] **Step 2:** `node --test tests/nums-core.test.js` → FAIL (módulo não existe).
- [ ] **Step 3:** implementar.
- [ ] **Step 4:** PASS.
- [ ] **Step 5:** commit `feat: regras dos treinos de números`.

### Task 2: `vr-palace-core.js` (regras dos palácios)

**Files:** Create `js/vr/vr-palace-core.js`, `tests/palace-core.test.js`

**Interfaces — Produces** (`VR.PalaceCore`). O palácio tem o formato de `vr-palace.js`: `{id, name, loci: [{name, room, item}]}`.
- `lkey(p, l)` = `p.name|room|nome`.
- `forca(stat, now)`, onde `stat = {n, ok, mid, last}`; devolve `null` sem dados. `cor(f)` devolve `"good"|"mid"|"bad"|"none"`.
- `gradeLocus(stats, key, g: 2|1|0, now)`.
- `flashQueue(items, {modo, ordem: "seq"|"rnd"|"rev"|"fracos", n}, stats, rng, now)`, onde `items = [{p, l, i}]`.
- `ramQuestion(pals, types: {nb, room, num, jump, idx}, rng)` devolve `{type, prompt, answer, p, i}` ou `null`.
  - `nb` exige palácio com ≥ 3 lóci e usa um índice entre 1 e n−2.
  - `jump` nunca sai do palácio.
  - Se nenhum tipo for possível, devolve `null` (Focus 2).
- `restLeft(p, rest, hours, now)` devolve as horas que faltam (0 = livre), com `rest = {[palId]: {last, off}}`.
- `nextFree(pals, rest, hours, now)` devolve o palácio livre, ou o que libera mais cedo (Focus 5).
- `markUsed(rest, palId, now)`.

- [ ] **Step 1:** testes:
  - `forca({n: 10, ok: 8, mid: 0, last: now})` = 0,8 e cor "good";
  - 33 dias depois = `0.8 * 0.97^30`;
  - `forca(null)` = `null`;
  - `ramQuestion` num palácio de 2 lóci só com `nb` → `null`; com 5 lóci, 200 sorteios → toda resposta definida e todo índice dentro do palácio;
  - `flashQueue "fracos"` põe o lócus de força 0,2 antes do de 0,9;
  - `restLeft` 10 h depois do uso com 72 → 62; `off: true` → 0;
  - `nextFree` com todos em descanso → devolve o de menor `restLeft`.
- [ ] **Step 2:** FAIL. **Step 3:** implementar. **Step 4:** PASS.
- [ ] **Step 5:** commit `feat: regras dos treinos de palácios`.

### Task 3: painel `treino-palacios` (Flash de lóci, força, RAM, rodízio, Prova Real)

**Files:** Create `js/vr/vr-palace-train.js`; Modify `js/vr/vr-palace.js` (botão de entrada "Treinos" na home e na tela do palácio; ponto de força em cada lócus da lista), `css/vr-palace.css`, `index.html`, `sw.js`. Test: `tests/ui/palace-train.js`.

**Interfaces:**
- Consumes: `VR.PalaceCore`; `VR.Palace` (lista: `VR.ns("palace").list`).
- Produces: `VR.PalaceTrain`:
  - `open(tab)`;
  - `scene(palId, locusName, digits, firstScore)`: grava em `palace.scenes2` (máx. 30), com `{at, pal, locus, digits, first}`;
  - `use(palId)`: rodízio;
  - `suggest()`: palácio sugerido;
  - `restLeft(p)`;
  - `force(p, l)`.

Abas:
- **Flash:** escolher palácio, cômodo, modo, ordem, n e auto.
  - Cartão: prompt → Revelar → Sabia / Mais ou menos / Não sabia. Grava `locStats`.
  - Fim: acerto, XP e `use(pal)`.
- **Saltos RAM:** liga/desliga os 5 tipos; n = 15. Pergunta → revelar → autoavaliar, com tempo por pergunta. Fim: mediana do tempo.
- **Rodízio:**
  - lista com estado ("livre" ou "em descanso · faltam Xh"), botão "tirar/voltar ao rodízio" e horas 24/48/72/96;
  - o número de lóci de cada palácio;
  - os contadores "firmes, fracos, nunca".
- **Prova Real:** cenas com ≥ 1 h (as últimas 8). Para cada uma, mostra o lócus, você digita os dígitos, e o resultado compara com `first`.

- [ ] **Step 1:** cenário `tests/ui/palace-train.js`. Ele cria 2 palácios via `VR.Palace` (um com 2 lóci e outro com 6), abre `VR.openPanel("treino-palacios", "flash")`, faz 3 cartões e confere `locStats` com 3 chaves. Depois:
  - aba RAM: a pergunta existe e tem resposta;
  - `VR.PalaceTrain.use(id)` → a aba Rodízio mostra "faltam";
  - `scene()` com `at` de 2 h atrás → Prova Real lista 1 cena;
  - `ERRORS: []`.
- [ ] **Step 2:** rodar → falha (painel não existe).
- [ ] **Step 3:** implementar.
- [ ] **Step 4:** passa; screenshot de cada aba conferido.
- [ ] **Step 5:** commit `feat: treinos dos palácios (flash, RAM, rodízio, prova real)`.

### Task 4: painel `numeros` (Reflexo, Calor, Flash, 80d, Tabela, Cirurgia)

**Files:** Create `js/vr/vr-nums.js`, `css/vr-nums.css`; Modify `js/vr/vr-mind.js` (na Forja, aba "Treinos": botão "Reflexo, Calor e Flash" → `VR.openPanel("numeros")`), `index.html`, `sw.js`. Test: `tests/ui/nums.js`.

**Interfaces:**
- Consumes: `VR.NumsCore`; PAO via `VR.Mind.pao(k)` e a edição via `VR.ns("mind").pao`; `VR.PalaceTrain.scene/use/suggest` (opcional).
- Produces: `VR.Nums = {open(tab), st}`, com o estado `VR.ns("nums", {codeStats: {}, flags: {}, settings: {targetMs: 1500, restHours: 72, latN: 20, latMode: "peso", latDec: "all", flashMs: 1200, flashG: 2, flashN: 10, flashAdaptive: true}, hist: [], best80: null})`.

Abas:
- **Reflexo:** o código grande aparece; tocar (ou Enter) marca o ms; revela P/A/O; Acertei / Errei. O fim mostra mediana, média e acerto.
- **Calor:** grade 10×10 com seletor de métrica; tocar abre a folha do código (Treinar 5×, Marcar, Cirurgia).
- **Flash:** grupo por grupo em ms; depois um campo para digitar tudo; com palácio sugerido, cada grupo vira `scene()` no lócus i.
- **80d:** 80 dígitos em linhas de 20 por 60 s, depois digitar; guarda `best80 {score, sec}`.
- **Tabela:** 100 linhas com P/A/O editáveis em linha e a mediana colorida.
- **Cirurgia:** os 10 piores (mediana + erro); editar P/A/O com a prévia "P de X + A de Y + O de Z"; "Estresse 6 dígitos" com 10 combos cronometrados; combo > 2× a meta → botão Cirurgia.

- [ ] **Step 1:** cenário `tests/ui/nums.js`:
  - abre `VR.openPanel("numeros", "reflexo")` e faz 3 códigos (toque, Acertei) → `codeStats` tem 3 entradas com `s.length = 1`;
  - aba Calor: 100 células, 97 com "—";
  - Flash com `flashN = 3` e digitação correta → acerto 100%, e `flashMs` caiu (adaptativo);
  - 80d: o campo existe; Tabela: 100 linhas; Cirurgia: lista ≥ 1;
  - `ERRORS: []`.
- [ ] **Step 2:** falha. **Step 3:** implementar. **Step 4:** passa + screenshots.
- [ ] **Step 5:** commit `feat: reflexo 00–99, mapa de calor, flash, 80d, tabela e cirurgia`.

### Task 5: `vr-arena-core.js` (regras da Arena v12)

**Files:** Create `js/vr/vr-arena-core.js`, `tests/arena-core.test.js`

**Interfaces — Produces** (`VR.ArenaCore`):
- `DISC`, `MODES` e `PRESETS`, copiados do Dojo v12 (`js/v12-arena.js:25-60`).
- `gen(disc, cfg, rng, ctx)` devolve `items`:
  - `numeros`: grupos de `cfg.g`;
  - `nomes`: `{first, last}`;
  - `rostos`: `{first, last, look}` (look gerado por `ctx.randomLook(rng)`);
  - `textos`: trechos de `ctx.text` por linha ou frase.
- `limitOf(cfg)` devolve `{n, ms}` para os 3 modos.
  - `livre`: `ms = null`;
  - `tempo`: `n = Infinity` (gera em blocos de 20 quando acaba);
  - `custom`: `n` e `t`.
- `score(disc, items, answers)` devolve `{ok, total, acc}`.
  - Nomes e rostos: nome e sobrenome valem 1 cada, sem acento nem caixa.
  - Textos: palavra a palavra.
- `retentionDue(hist, now)` devolve `[{id, day: 1|7}]`.
  - Vence quando `now ≥ at + day*DAY`, ainda não foi feita (`h.ret[day]`) e `day=1` vem antes de 7.
  - Cada entrada aparece uma só vez (Focus 4).
- `slowest(times, items, k = 5)`.

- [ ] **Step 1:** testes:
  - `gen numeros {n: 40, g: 2}` → 20 itens de 2 dígitos;
  - `limitOf({mode: "custom", n: 500, t: 60})` → `{n: 500, ms: 3600000}`;
  - `score nomes` com "joão silva" vs "Joao Silva" → 2/2;
  - `retentionDue` com h feito há 10 dias e sem retenção → só `day 1` (o de 7 só depois do 1), e não duplica;
  - `slowest` ordena por ms.
- [ ] **Step 2:** FAIL. **Step 3:** implementar. **Step 4:** PASS.
- [ ] **Step 5:** commit `feat: regras da arena v12`.

### Task 6: painel `arena2` (Treino com tempo) + retenção + retomar + aviso

**Files:** Create `js/vr/vr-arena.js`; Modify `js/vr/vr-mind.js` (botão "Treino com tempo" na home do Coliseu, com o selo "N retenções"), `js/vr/vr-notify.js` + `js/vr/vr-notify-plan.js` (input `arenaDue`: se > 0, o texto do aviso "mente" vira "Prova de retenção do Coliseu pendente (N)"), `tests/notify-plan.test.js`, `index.html`, `sw.js`. Test: `tests/ui/arena.js`.

**Interfaces:**
- Consumes: `VR.ArenaCore`; `VR.lookThumb(look, "head")` para os rostos; textos de `VR.ns("library")` (os de Decorar) + `CLASSICS` (3 poemas de domínio público, embutidos no próprio módulo); `VR.PalaceTrain.suggest/use/scene` (números com palácio).
- Produces: `VR.Arena2 = {open(disc), due(), resume()}`, com o estado `VR.ns("arena2", {prefs: {}, hist: [], run: null})`.

Fluxo:
1. Configurar: modalidade, modo e predefinição.
2. Memorizar: um item por vez, ◀ ▶. O tempo do item corrente soma a cada troca. Relógio do modo; 'Pronto'.
3. Recordar: campos por item; rostos embaralhados.
4. Resultado: acerto, tempo médio por item, 5 mais lentos, dica e autoavaliação.

A sessão grava `run` (com `items`, `times`, `pos` e `phase`) a cada 10 s, no `visibilitychange` e ao fechar a folha. Ao abrir com `run` → "Continuar de onde parou" / "Descartar" (Focus 3). Retenção: a pendência abre só a fase de recordação dos mesmos itens e salva em `h.ret[day]`.

- [ ] **Step 1:** teste do notify-plan (`arenaDue: 2` → o aviso "mente" diz "retenção") e cenário `tests/ui/arena.js`:
  - nomes, livre, n = 3: avança 3 itens, Pronto, digita 2 certos → acerto 2/3 e `times.length = 3`;
  - rostos: as 3 imagens são `data:`;
  - inicia números `custom` e grava `run`; recarrega via `VR.Arena2.resume()` no mesmo `pos`;
  - `hist[0].at` −2 dias → `due()` = 1;
  - `ERRORS: []`.
- [ ] **Step 2:** falha. **Step 3:** implementar. **Step 4:** passa + screenshots.
- [ ] **Step 5:** commit `feat: arena com tempo por item, retenção e retomar`.

### Task 7: importar do Dojo (tempos e força)

**Files:** Modify `js/vr/vr-import.js` (PARTS ganha `["treinos", "Tempos dos números e força dos lóci", "bolt", n => ...]`; `fromDojo` lê `o.codeStats`, `o.flags`, `o.locStats` e `o.settings.targetMs`/`restHours`). Test: `tests/ui/import-treinos.js`.
- Aplicação: soma sem apagar.
  - `codeStats`: junta as listas `s`, cortando em 40, e soma hit/err; `last` = o maior.
  - `locStats`: mapeia `p.name|room|nome` para o palácio do Vencerpg com o mesmo nome (normalizado) e ignora os sem par.
- [ ] **Step 1:** cenário com backup sintético (`{codeStats: {"07": {hit: 2, err: 1, last: 1, s: [900, 1100]}}, flags: {"07": "x"}, locStats: {"Casa|Sala|Sofá": {n: 3, ok: 2, mid: 1, last: 1}}, palaces: [{name: "Casa", loci: [{name: "Sofá", room: "Sala"}]}]}`) → depois de importar, `VR.ns("nums").codeStats["07"].s.length = 2` e há força para o lócus Sofá.
- [ ] **Step 2:** falha. **Step 3:** implementar. **Step 4:** passa.
- [ ] **Step 5:** commit `feat: importar tempos e força do Dojo`.

### Task 8: release 2.3.0
- [ ] `npm test` mais todos os cenários de `tests/ui/` (os antigos também) → `ERRORS: []`.
- [ ] Manifest versionCode 8 / versionName 2.3.0; mover os arquivos 2.2.0 de `downloads/` para `downloads/v2.2.0/` **antes** do build; `tools/build-apk.ps1`; copiar para `downloads/Vencerpg-Android-v2.3.0.apk`; refazer `Vencerpg-web.zip`.
- [ ] Cofre: linha v2.3.0 na nota do Vencerpg + `Retrospectiva Vencerpg v2.3.md`.
- [ ] Drive: só com o ok do Theus.
- [ ] Commit `release: Vencerpg 2.3.0`.
