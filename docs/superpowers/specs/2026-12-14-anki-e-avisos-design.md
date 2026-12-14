# Vencerpg v2.2 — Baralhos do Anki (.apkg) + Avisos (check-ins)

Data: 14/12/2026 · Base: v2.1.3 (versionCode 6) · Pasta: `Desktop\Nova pasta\vencerpg`

## Por quê
Theus estuda para PMAL (17/01/2027) e CBMAL (24/01/2027), tem TDAH e trava em começar. Dois pedidos:
1. **Avisos (check-ins):** o celular lembra do que fazer (deveres, vilões, cartas, memorização) com o app fechado. Hoje o Vencerpg não avisa nada.
2. **Baralhos do Anki dentro do jogo:** revisar os baralhos que ele já tem como parte do RPG, com os 4 botões do Anki.

Sucesso = abrir o app pelo aviso e já cair na tarefa; revisar um baralho Anki inteiro como batalha, ou carta a carta pelo caminho.

## Metas
- Importar `.apkg` (Anki desktop e AnkiDroid, versões atuais e antigas), com imagens.
- Cartas do Anki aparecem de 2 jeitos: (a) **personagens secundários** no caminho (1 carta por encontro); (b) **Chefe do baralho**: responder o baralho inteiro numa sessão.
- Resposta com 4 botões: **De novo · Difícil · Bom · Fácil**.
- Avisos nativos no Android para: deveres com horário, vilões, cartas vencidas, memorização, check-in noturno do Reflexo. Tocar abre o jogo direto no alvo.

## Não-metas (decididas)
- **Sem sincronização com o Anki** (opção A): o jogo copia o baralho e tem agenda própria; nada volta ao Anki.
- **Sem exportar cartas do jogo para o Anki** nesta versão.
- Sem áudio das cartas (só texto + imagens). *Chamada minha: áudio é raro nos baralhos dele; fica para depois.*

## Antimetas (falharia mesmo "funcionando")
- Avisos demais / no horário de sono → ele desliga tudo. Teto diário e respeito ao corte do Guardião do Sono.
- Importação que trava o app, ou baralho grande que deixa o jogo lento.
- Aviso que só abre a tela inicial (perde o empurrão para agir).

## Abordagens consideradas
1. **Texto simples exportado do Anki** — simples, leve, sem imagens. Rejeitada pelo Theus.
2. **`.apkg` lido no próprio jogo (ESCOLHIDA pelo Theus)** — um toque, traz imagens; custo: leitor de SQLite (sql.js/wasm) + descompressor zstd embutidos, e lidar com os formatos do Anki.
3. Ligação direta com AnkiDroid (API) — rejeitada (opção A: sem vínculo com o Anki).

Avisos: uma só forma sensata — reaproveitar a ponte nativa já existente no APK (`DojoNative` → `Notif.java`, AlarmManager, BOOT_COMPLETED).

## Como funciona hoje (relevante)
- Cartas: `VR.Cards` em `js/vr/vr-content.js` — `{id,q,a,tag,src,stage,due,hits,miss,...}` em `VR.S.cards` (localStorage `vencerpg-v1`); `grade(c, 0|1|2)` com estágios fixos `SRS=[0,1,3,7,16,30,60]` dias.
- Tela de resposta: `VR.recall` em `js/vr/vr-battle.js` (digitar/Revelar → 3 botões).
- Importação: `js/vr/vr-import.js` (painel "importar" na Cidade; leitura por bytes já robusta).
- Mídia grande já vai para IndexedDB (visões da Biblioteca, `vr-library.js`).
- Android: `NotifBridge` exposto como `DojoNative` (`schedule(json)`, `permitted()`, `requestPermission()`, `test()`); `Notif.schedule` faz `cancelAll` e agenda até 48 alarmes `{at,title,text}`; notificação abre `MainActivity` sem destino.
- **Conflito:** o Dojo embutido (`dojo.html?embed=1`, `js/v9-notify.js`) usa o mesmo `DojoNative.schedule` → cada chamada apaga o plano do outro.

## Desenho

### A. Importar `.apkg` (novo `js/vr/vr-anki.js` + entrada no painel importar)
- `.apkg` = zip. *Chamada minha (após revisão):* embutir um leitor zip pequeno (ex.: fflate) em vez de depender de `DecompressionStream` — evita depender da versão do WebView do aparelho.
- Coleção: preferir `collection.anki21b` (SQLite comprimido com zstd) → senão `collection.anki21` → senão `collection.anki2`. Se só houver o `collection.anki2` "atualize o Anki" (pacote novo sem compatibilidade) e nenhum `anki21b`, mostrar erro claro.
- Libs a embutir em `vendor/` (offline): **sql.js** (wasm) e **fzstd** (decodificar zstd). *Builder verificar versões/licenças antes; carregar só quando importar (lazy).*
- Mídia: arquivo `media` (JSON no formato antigo; protobuf comprimido no novo) mapeia nº→nome; arquivos podem vir comprimidos com zstd. Imagens vão para IndexedDB; a carta guarda referência.
- Conversão nota→carta:
  - Campos separados por `\x1f`. Frente = 1º campo, verso = demais campos não vazios. *Chamada minha: não renderizar os templates do Anki (complexo); cobre Básico/Básico invertido de forma aceitável.* Tipo "Básico (e invertido)": 1 carta só (frente→verso).
  - Omissão (`{{c1::...}}`): 1 carta por número de lacuna, pergunta com `[...]`, resposta com o texto.
  - HTML: manter `<img>`, `<b>/<i>/<u>`, `<br>`; tirar o resto (sanitizar: sem script/atributos de evento).
  - Baralhos/sub-baralhos viram `deck` (nome completo `Pai::Filho`).
- **Armazenamento (Theus não tem limite definido de baralhos/cartas → precisa aguentar dezenas de milhares):** cartas do Anki ficam em **IndexedDB** (store próprio `anki_cards`, índices por `deck` e `due`), NÃO em `VR.S.cards`/localStorage. `VR.S` guarda só a lista de baralhos (nome, nº de cartas, reino, data da importação). As cartas do jogo continuam onde estão.
- Mesma estrutura de carta (`q,a,stage,due,hits,miss,last`) + `deck`, `ankiId` (id da nota + nº da lacuna) para reimportar sem duplicar (atualiza texto, mantém agenda do jogo). A regra de nota (`grade`) é uma função só, usada pelos dois lugares; salvar a carta do Anki = gravar no IndexedDB. Agenda começa do zero. *Chamada minha: não aproveitar intervalos do Anki (opção A).*
- Backup/exportar do jogo passa a incluir as cartas do Anki (arquivo separado opcional, por tamanho); apagar baralho remove as cartas e imagens dele.
- Contagem de "cartas vencidas" (avisos, Reflexo) soma as do jogo + as do Anki via índice `due`.
- Tela pós-importação: nº de cartas/baralhos/imagens; escolher reino onde os personagens aparecem (ou "todos").
- Baralho grande: processar em lotes com barra de progresso, sem travar a tela; pode escolher importar só alguns sub-baralhos.

### B. 4 botões
- `VR.Cards.grade(c, g)` passa a aceitar 4 níveis: **De novo(0) · Difícil(1) · Bom(2) · Fácil(3)**. Mapeamento (o 0/1/2 é a regra atual, idêntica):
  - De novo = errei atual: estágio 0, volta em 20 min.
  - Difícil = "quase" atual: estágio não muda, volta em metade do intervalo do estágio (mín. 1 dia).
  - Bom = "acertei" atual: sobe 1 estágio.
  - Fácil (novo): sobe 2 estágios (teto = último).
- *Chamada minha: os 4 botões valem para TODAS as cartas do jogo, não só as do Anki — um sistema só.* XP: Fácil = Bom.

### C. Personagens secundários (encontros no caminho)
- Em cada reino, até **3** personagens-carta (sprite de NPC já existente, sorteado por baralho), escolhidos entre cartas Anki vencidas desse reino/baralho; sem vencidas, novas.
- Encostar → fala curta + carta em `VR.recall` → 4 botões → XP e o personagem some (volta outro na próxima geração do mapa).
- Mostrar imagens da carta (IndexedDB).

### D. Chefe do baralho
- No painel "Baralhos" (Cidade → Biblioteca ou Cidade → importar: *chamada minha: aba nova "Baralhos" na Biblioteca*), cada baralho tem botão **Enfrentar o chefe**.
- Sessão: todas as cartas vencidas do baralho (se nenhuma, as novas até 20; opção "o baralho inteiro"). Cada Bom/Fácil tira vida; De novo volta a carta para o fim da fila (como o Anki). Pode pausar e continuar.
- Fim: chefe derrotado, XP proporcional, entra no Progresso/Temporada.

### E. Avisos (check-ins)
- Novo `js/vr/vr-notify.js` monta o plano para os próximos 7 dias sempre que o app abre ou algo muda (dever, vilão, cartas).
- Tipos (cada um liga/desliga em Ajustes, com horário):
  - **Deveres com horário:** 30 min antes.
  - **Vilões:** quando a janela abre e no dia antes de fechar (ele foge/fica mais forte).
  - **Cartas vencidas:** 1×/dia no horário escolhido (padrão 17:30, hora dos flashcards), com contagem.
  - **Memorização:** 1×/dia (palácios/PAO/Coliseu), padrão 13:30.
  - **Check-in do Reflexo:** à noite, padrão 21:30.
- Teto: no máximo 6 avisos/dia; nada entre o corte de sono e 07:00. Corte = `VR.S.settings.sleepHour` (padrão 23) + `VR.S.econ.sleepMin` minutos (mesma conta de `cutoffH` em `vr-town.js`). Aviso que cairia no corte é adiantado para antes dele ou descartado.
- Toque no aviso abre o alvo: cada item leva `go` (ex.: `vilao:<id>`, `cartas`, `baralho:<deck>`, `reflexo`, `dever:<id>`).
- Android (Java):
  - `schedule` ganha **origem** (`vr` / `dojo`): planos guardados e agendados separadamente (faixas de slots distintas) → o Dojo embutido não apaga os avisos do Vencerpg. Manter `schedule(json)` antigo = origem `dojo`.
  - Extra `go` no alarme → `Notif.show` põe no Intent → `MainActivity` (onCreate/onNewIntent) guarda o destino; o JS busca com `DojoNative.takeGo()` ao terminar de carregar (abertura a frio) e o Java também chama `VR.go(destino)` se a página já está pronta. `VR.go` é novo: roteia para telas que já existem (vilão no Bestiário, dever, painel de cartas, baralho, Reflexo); destino inválido = abre normal.
  - Alarmes continuam com `setAndAllowWhileIdle` (como hoje, sem permissão de alarme exato). Se a bateria atrasar, atrasou: aceitável. Ajustes mostram dica para tirar o app da otimização de bateria.
  - Canal novo "Lembretes do Vencerpg".
  - Teto de 48 alarmes: dividir (ex.: 36 vr / 12 dojo).
- PC/navegador: só com o app aberto (Notification API), como no Dojo.
- Limitação conhecida: o plano cobre 7 dias a partir da última abertura.

## Restrições
- Offline, sem servidor; HTML/CSS/JS puro; carregar libs só ao importar.
- Saves existentes (`vencerpg-v1`) não podem quebrar.
- APK: `tools\build-apk.ps1`, mesma keystore; versão **2.2.0, versionCode 7**.
- Drive `02_PROJETOS\Vencerpg\` (2.1.3 vai para subpasta), como nas versões anteriores.

## Arquivos de teste
- Baralhos reais dele: `Desktop\capivara\anki_pmal\*.apkg` (CPM, CPPM, Estatuto PMAL, Lei 14.751, RDPMAL; gerados por script — formato antigo). Também exportar 1 baralho pelo Anki atual (formato novo, com imagem e omissão).

## Fica para o builder
- Versões exatas de sql.js/fzstd e como embutir o wasm no APK (assets locais).
- Leitura do protobuf de mídia/notetypes do formato novo (decodificador mínimo).
- Layout exato dos painéis (seguir o estilo atual do jogo).
- Testes: `.apkg` antigo e novo (com e sem mídia, com omissão) — criar arquivos de teste pequenos.

## F. Personalização com imagens (adendo aprovado 14/12)
- Hoje `thumb()` em `vr-town.js` mostra ícone genérico por slot para peças `eq`/`acc`. Passa a mostrar a **imagem da peça desenhada no herói do Theus** (composição LPC em canvas, quadro parado de frente, recorte na cabeça/corpo conforme o slot), com cache em memória.
- Tocar numa peça abre **prévia**: herói atual vestindo a peça (sem comprar/equipar), com botões Comprar/Equipar.
- Vale no Herói (editor), Mercador e Temporada.
- Animações de personagens/vilões: **adiadas** (Theus, 14/12).
- Guarda-roupa (peças que ele já tem) e "Corpo e cabelo" também com imagens (pedido 14/12): cabelo, barba e expressão em grade de miniaturas.
