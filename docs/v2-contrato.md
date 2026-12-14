# Vencerpg v2 — contrato para os módulos (leia inteiro antes de codar)

Raiz: `C:\Users\Teteu\OneDrive\Desktop\Nova pasta\vencerpg\` · App offline HTML/CSS/JS + Canvas 2D, empacotado como APK (WebView) e ZIP web. Sem build, sem CDN, sem frameworks, sem servidor.

## Para quem e por quê
Usuário único: Theus (adulto, TDAH + ansiedade + epilepsia mioclônica juvenil → sono regular é tratamento). Quer um RPG que **gamifique TODOS os afazeres** (estudo de qualquer matéria, leitura de livros, treino de memória, exercício/TAF, afazeres de casa, cuidar dos avós, consultas próprias) e o deixe "viciado" em executá-los. **Inimigos e vilões = os deveres dele.** Concursos PMAL (17/01/2027) e CBMAL (24/01/2027) são só uma das frentes.

Padrões dele (do cofre — use para design e falas):
- Planeja demais e trava para executar; cria sistemas perfeitos e não usa (Metodologia 1.0→1.2, ATLAS, OMEGA, ARIA). Frase dele: *"fico colocando obstáculos… Solução: apenas começar."*
- Tarefas concretas (verbo + objeto: "levar vó no PAM") ele cumpre; vagas ("estudar", "ler", "organizar o obsidian") ficam abertas por meses.
- Reorganizar o Obsidian/sistema como procrastinação.
- Acordar tarde → cancela o dia inteiro. Inércia: parado hoje → 64% de chance de parar amanhã; estudou → 86% de continuar.
- Começa muitos livros e não termina.
- Cuida dos outros (avós, mãe) e deixa as próprias coisas (consultas, estudo) por último.
- O que funciona: fricção zero ("só 1 questão", "só calçar o tênis"), dia mínimo em vez de dia perdido.
- Gosta de: palácios da memória (recorde 120 números/22 min), PAO, Anki, Feynman, xadrez, jogos de palavras (Contexto, Conexo), Obsidian, IAs, NotebookLM.

Pesquisas já feitas (leia o relatório que toca o seu módulo, por trecho):
- `reports/Design viciante aplicado a hábitos.md` (mecânicas priorizadas + o que NÃO copiar)
- `reports/Vencerpg jogo de estudo melhorias.md` (ciência da aprendizagem, NotebookLM, memória esportiva, repositórios)
- notas em `research_notes/*/`

Regras de design obrigatórias (vêm da pesquisa):
1. XP **fixo e imediato** por ação real, sempre via `VR.reward(...)`. Sorteio só no conteúdo do baú-surpresa (já implementado no núcleo). Nada de sorteio na recompensa básica, nada de dinheiro real.
2. **Dano/XP só com prova** (número de páginas, acertos, minutos cronometrados, texto escrito, foto opcional). Abrir telas não dá XP.
3. Sem punição pesada. Luz/progresso conquistado nunca se perde. Atraso vira "patente" do inimigo (Nêmesis) e bônus de revanche, não perda.
4. Sessões com fim claro. Nada de feed infinito, autoplay, notificação aleatória, FOMO.
5. Depois do horário de sono (`VR.sleepLocked()`), nada dá XP e as falas só mandam dormir.
6. Mexer em estrutura (criar/editar hábitos fixos, chefes, áreas, apagar em massa) passa por `await VR.campGuard("o quê")` (Acampamento de domingo). Criar o inimigo do dia NÃO é estrutura.
7. Texto da interface em PT-BR, frases curtas, sem jargão, sem emojis em excesso. Nunca usar brasões/emblemas oficiais da PMAL/CBMAL.
8. Reflexo e qualquer fala provocadora **nunca** atacam epilepsia, remédios, família, corpo ou aparência. Provocam comportamentos (reorganizar, adiar, abrir mais um livro, cuidar de todos menos de si), nunca a pessoa.

## Arquivos
Cada módulo é dono **apenas** dos seus dois arquivos: `js/vr/vr-<mod>.js` e `css/vr-<mod>.css` (já existem como placeholders e já estão no `index.html`). **Não edite** `index.html`, `vr-core.js`, `vr-econ.js`, `vr-maps.js`, `vr-world.js`, `vr-ui.js`, `vr-battle.js`, `vr-content.js`, `vr-main.js`, `css/vr.css` nem arquivos de outro módulo. Se precisar de um gancho nesses arquivos, descreva no seu relatório final numa seção **"PRECISO DO INTEGRADOR"** (o coordenador aplica). Monkeypatch em runtime dentro do seu arquivo é permitido só se não houver alternativa, e precisa ser defensivo.

Ordem de carga: confetti → tiles.js → v7-art.js → v11-edital.js → vr-core → vr-maps → vr-content → **vr-econ** → vr-world → vr-battle → vr-ui → vr-duties → vr-reflexo → vr-library → vr-mind → vr-palace → vr-town → vr-main (boot). O estado `VR.S` só existe depois de `VR.load()` (no boot). Então: no topo do arquivo só registre coisas (painéis, estações, ganchos, ouvintes); acesse `VR.S` dentro de funções. Para inicializar estado use `VR.on("boot", …)`? — NÃO existe; use `VR.ns("chave", defaults)` preguiçoso dentro das funções (cria/completa o namespace na hora).

Padrão de arquivo:
```js
/* VENCERPG v2 — <módulo>: o que faz */
(function (VR) {
  "use strict";
  const U = VR.U, esc = U.esc;
  const st = () => VR.ns("<chave>", { ... });   // estado salvo deste módulo
  ...
})(window.VR);
```

## API disponível (núcleo)
- `VR.U`: `$`, `$$`, `esc`, `uid`, `clamp`, `dk(ts)` (chave do dia "AAAA-MM-DD"), `norm`, `fmtDur(ms)`, `fmtDate(ts)`, `similar(a,b)` (0..1, palavras-chave), `rng(seed)`, `hash`, `pick`, `shuffle`, `url(path)`.
- Estado: `VR.S` (objeto salvo em localStorage `vencerpg-v1`), `VR.save(now?)`, `VR.ns(key, defaults)`. **Não guarde arquivos binários em VR.S** (limite do localStorage ~5 MB) — mídia vai para IndexedDB (`VR.Media`, do módulo library).
- Economia: `VR.reward({ area, kind, txt, xp, gold, units:{pages,questions,correct,minutes,words,digits}, small, silent })` → `{xp,gold,first,capped,locked,chest}`. Áreas: `VR.AREAS` (estudo, mente, livros, corpo, saude, familia, casa, projetos) e `VR.areaOf(k)`. Valores de XP sugeridos: golpe pequeno 8–12, tarefa média 20–35, chefe/livro terminado 80–150. Ouro ~ XP/4.
- Dia/semana: `VR.metric(dk?)` (métricas reais do dia: acts, xp, areas, pages, questions, correct, minutes, words, digits, first, last, late, appMs, smalls, won, short), `VR.dayWon(dk)`, `VR.dayActive(dk)`, `VR.streak()`, `VR.weekKeys(offset)`, `VR.weekScore(offset)` → `{won, goal:5, acts, xp}`, `VR.repairState()`, `VR.sleepLocked()`, `VR.campOpen()`, `VR.campGuard(what)` (Promise<bool>), `VR.dayOpen()`.
- XP direto (evite; prefira reward): `VR.gain(xp, txt, kind)`, `VR.coins(n, txt)`, `VR.heal(n)`, `VR.hurt(n)`.
- Interface: `VR.sheet({ title, eyebrow, cls, body, full, render(api), onClose, noClose })` → `{ el, body, set(html), close(silent) }`; `VR.toast(html, kind)` (kind: "", "ok", "warn"); `VR.confirm(title, text, yes, no)` (Promise<bool>); `VR.celebrate(title, html)`; `VR.sfx(name)` (bau brilho click corte cura dano drop erro golpe moedas nivel ok perda tick); `VR.buzz(ms)`; `VR.sheets()`; `VR.closeAll()`; `VR.openPanel(id, arg)`.
- Recordação (componente pronto de pergunta→resposta digitada/autoavaliada): `VR.recall(box, card, opt)` → Promise `{g}` (g>0 acertou). `card = { q, a, tag }`. Veja `js/vr/vr-battle.js` para o formato. Cartas do jogador: `VR.Cards.add({q,a,tag,src})`, `VR.Cards.due()`, `VR.Cards.grade(card,g)`.
- Eventos: `VR.on(ev, fn)` / `VR.emit(ev, data)`. Já existem: `"action"` (toda recompensa; payload = o objeto passado ao reward + `res`), `"daywon"`, `"shortday"`, `"reorganize"`, `"hud"`, `"enter"` (idx do reino), `"interact"`, `"sheets"`, `"beforesave"`. Eventos que os módulos devem emitir (contratos entre módulos):
  - deveres: `"duty:new" {d}`, `"duty:hit" {d, res}`, `"duty:done" {d}`, `"duty:postpone" {d}`, `"duty:rank" {d}` (subiu de patente), `"duty:vague" {txt}` (tentou criar tarefa vaga)
  - biblioteca: `"book:open" {b}`, `"book:pages" {b, pages}`, `"book:done" {b}`, `"book:abandon" {b}`, `"media:seen" {m}`
  - mente/palácio: `"mind:record" {mode, score}`, `"mind:train" {mode, score}`, `"palace:review" {p, ok, total}`
  - reflexo: `"reflexo:bet" {bet}`, `"reflexo:won" {bet}`, `"reflexo:lost" {bet}`
- Registros (veja `js/vr/vr-econ.js`):
  - `VR.registerPanel(id, { title, desc, icon, group, open(arg) })` — `group`: `"vida"` (deveres/reflexo), `"mente"`, `"biblioteca"`, `"cidade"`. `icon` = nome de arquivo em `assets/px/icons/` sem extensão (bolt bomba book boost buff chest_* clover coin crystal escudo eye feather fire gem helm holy key map medal mirror pocao ruby sapphire scroll silver staff sword telescope torch). `VR.openPanel(id)` abre.
  - `VR.registerStation({ id, name, tile, desc, panel, arg, atrio: true|false, kingdoms: [idx…], roam: bool })` — prédio/santuário no mapa (desenhado com um tile do atlas; tiles úteis: altar altar_dark altar_srs arch book_blue book_brown book_cyan column0 fountain golden_statue plate sarcophagus statue_angel statue_hero statue_orb statue_sword statue_twins statue_wraith teleporter tree0 tree_red0). Ao interagir, abre `panel`. Registre no topo do arquivo (antes do boot).
  - `VR.addEnts((idx, W) => [ {t:"<tipo>", id, x, y, ...} ])` — entidades extras no reino atual (chamado a cada `W.rebuild()`); `VR.onInteract("<tipo>", e => …)`; `VR.onDraw("<tipo>", (ctx, e, dx, dy, T, t, W) => …)` (dx,dy = canto do tile na tela; T = tamanho do tile; t = segundos). Helpers de mundo: `VR.World` (`idx`, `hx`, `hy`, `m` (mapa: W,H,t,entry,ents), `st`, `rebuild()`, `nearFree([x,y], r)` → [x,y]|undefined, `label(ctx,text,cx,y,color,T)`, `GLOW()` → {G,R,C} imagens de brilho, `burst(x,y,"g"|"c",n)`, `float(x,y,text,color)`), `VR.monImg(key)` (assets/px/bosses), `VR.iconImg(key)`, `VR.petImg(key)`, `VR.drawTile(ctx,name,dx,dy,T)`, `VR.drawLPC(ctx, look, dir, frame, cx, footY, T, alpha)` (looks: hero, mirror, ghost, constante, executor, estrategista, oficial, mentor), `VR.portrait(look, size)` → canvas, `VR.randomFloor(idx, avoid)`.
- Dados do Dojo da Memória (mesmo localStorage, chave `dojo-memoria-v8`): `VR.Dojo.raw()`, `.pao()`, `.palaces()`, `.errors()`, `.hero()`. O Dojo **não será mais aberto dentro do jogo**: cada módulo deve **importar uma vez** (com flag no seu namespace) o que for dele, e daí em diante usar os dados próprios do Vencerpg. Os arquivos do Dojo (`js/v3-*.js`, `js/v10-academy.js`, `js/v11-palacios.js`, `js/v12-arena.js`, `js/v7-quest.js`) são **referência de conteúdo e formato de dados** — pode portar conteúdo/textos/listas, mas a interface e a mecânica devem ser novas, no estilo do Vencerpg.

## CSS / visual
Paleta e fontes em `css/vr.css` (`--mid #101725`, `--dun #202B42`, `--dun2`, `--cyan #58DCCB`, `--gold #F3C969`, `--paper #F3EFDF`, `--coral #E97878`, `--line`, `--mute`, `--px` Pixelify (títulos), `--sans` Instrument Sans (texto), `--mono` Red Hat Mono (números/rótulos)). Visual pixel/masmorra, sombras duras, sem gradientes chamativos de app genérico. Reaproveite classes existentes: `.vr-btn` (+ `.ghost`, `.danger`, `.sm`, `.wide`), `.vr-p`, `.vr-hint` (+ ok/mid/bad), `.vr-h3`, `.vr-mono`, `.vr-eyebrow`, `.vr-row` (+ end/between/center/wrap/sticky), `.vr-2`, `.vr-f` (label de formulário: `<label class="vr-f"><span>Rótulo</span><input></label>`), `.vr-in`, `.vr-tabs`/`.vr-tab.on`, `.vr-list`/`.vr-li`, `.vr-chip`, `.vr-pill` (ok/bad/mid), `.vr-stats`, `.vr-empty`, `.vr-bar` (+ me/xp/foe/oil/rival, com `<i style="width:x%">`), `.vr-result` (ok/miss) com `.vr-res-ic`, `.vr-say` (fala entre aspas), `.vr-npc`. Novas classes: prefixo `vr-<mod>-` e só no seu CSS. Mobile primeiro (390×844) e também 1280×800. Respeite `VR.S.settings.reduce` (menos animação).

## Testes (obrigatórios antes de entregar)
- `node --check js/vr/vr-<mod>.js`.
- Teste Playwright (Python, já instalado) via `file://` com `--allow-file-access-from-files`. **Não suba servidor http** (é bloqueado). Script e capturas na SUA pasta: `C:\Users\Teteu\AppData\Local\Temp\claude\s\549598794049\scratchpad\v2-<mod>\`. Pule a abertura assim, antes do boot:
```python
p.add_init_script("localStorage.setItem('vencerpg-v1', JSON.stringify({v:1, onboarded:true, hero:{name:'Theus'}}))")
p.goto(Path(r"C:\Users\Teteu\OneDrive\Desktop\Nova pasta\vencerpg\index.html").as_uri()); p.wait_for_timeout(1500)
```
  (o estado é completado com os defaults no load). `window.__vr === VR`. Capture `console` error/warning e `pageerror`; o teste deve terminar com **0 erros vindos do seu módulo**. Abra cada painel seu com `VR.openPanel('<id>')`, exercite os fluxos principais (criar, concluir, salvar, recarregar a página e conferir que persistiu), tire screenshots em 390×844 e olhe-as (ferramenta Read na imagem) para checar layout.
- Outros módulos podem estar incompletos enquanto você trabalha (são escritos em paralelo). Seu código deve funcionar mesmo se os outros ainda não existirem (cheque `VR.X && VR.X.fn` antes de chamar algo de outro módulo).

## Entrega
No relatório final (curto): o que foi feito, ids de painéis/estações/eventos que você registrou e emitiu, resultado dos testes (com números), limitações e a seção **PRECISO DO INTEGRADOR** (se houver).
