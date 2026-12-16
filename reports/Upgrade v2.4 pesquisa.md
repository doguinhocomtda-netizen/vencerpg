# Upgrade v2.4 - pesquisa (HUD, grid, minigames, classes, loja, skills)

Nota de confiança: só o LPC (README) e o webapp-testing foram verificados na web nesta sessão. O resto vem de conhecimento de padrões conhecidos; URLs de libs são os repositórios oficiais, mas confira licença antes de copiar código.

## 1. HUD mínimo portrait

Princípios (padrão em Archero, Soul Knight, Genshin mobile, Stardew mobile):
- **Zona do polegar**: o terço inferior é de ação; o terço superior é só informação, nunca toque frequente. Joystick/d-pad no canto inferior (esquerda ou direita, configurável); botão de ação contextual no lado oposto.
- **Top bar de 1 linha (~32-40px)**: avatar+nível, barra fina de HP/XP, moedas, botão menu (☰). Todo o resto vai dentro do menu. Pokémon e Stardew escondem tudo em um menu único.
- **HUD que se esconde**: após 3-4 s sem mudança, reduzir a opacidade (0.35) ou deslizar para fora; reaparece ao tocar ou quando o valor muda. Archero deixa na tela só HP e botões de skill.
- **Quest tracker recolhível**: uma pílula de 1 linha ("Memorizar: Soneto 3 ▸") no topo, abaixo da top bar. Tocar expande um painel com 3 linhas; tocar de novo ou andar recolhe. Nunca fixar um painel grande sobre o mapa.
- **Botão contextual**: um botão circular grande (56-64px) que só aparece quando há objeto interagível a menos de 1 tile. Ele mostra o ícone da ação (💬, 📖, 🔮). Fade-in de 120 ms.
- **Safe-area**: `<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">` e `padding: max(8px, env(safe-area-inset-top)) ...` em cada borda. No WebView Android, `env()` pode vir como 0; mantenha uma margem mínima fixa de 8-12px.
- **Alvos de toque**: mínimo 44px (Apple HIG) / 48dp (Material). Desenhe o HUD em CSS/DOM sobre o canvas (`position:fixed; pointer-events:none` no contêiner, `pointer-events:auto` nos botões), não dentro do canvas. Fica nítido, acessível e barato.
- **Padrão de código**:
```css
#hud{position:fixed;inset:0;pointer-events:none;padding:max(8px,env(safe-area-inset-top)) max(8px,env(safe-area-inset-right)) max(8px,env(safe-area-inset-bottom)) max(8px,env(safe-area-inset-left))}
#hud>*{pointer-events:auto}
.fade{transition:opacity .3s}.fade.idle{opacity:.35}
```
```js
let t;function pokeHud(){hud.classList.remove('idle');clearTimeout(t);t=setTimeout(()=>hud.classList.add('idle'),3500)}
```
- Leitura: Game UI Database (gameuidatabase.com, para ver HUDs reais), "Mobile game UI thumb zone" (Steven Hoober, "How Do Users Really Hold Mobile Devices?", base da thumb zone), Apple HIG "Game controls".

## 2. Movimento em grid com entidades

**Regra recomendada: NPCs/inimigos nunca bloqueiam o movimento; a interação é explícita.**
- Colisão só com terreno (um array `solid[y][x]`). Entidades ficam em outra camada e não entram no teste de colisão do jogador.
- **Press to interact**, não "bump": o jogador pode passar por cima ou ao lado. Se houver entidade com `dist <= 1` (Chebyshev), mostre o botão contextual (item 1). O toque no botão dispara a interação. Isso evita encontros acidentais que cortam a exploração.
- Opção "ao parar em cima": ao terminar um caminho de toque e parar no tile da entidade, abra o diálogo. Como o toque num NPC define o destino, isso funciona como um "ir até e falar" de um toque só.
- Bump to interact (Pokémon, Zelda clássico) é bom com d-pad físico e entidades sólidas. Em celular causa interações acidentais e trava corredores estreitos; evite.
- **Pathfinding que ignora entidades**: rode o A*/BFS só sobre `solid`. Para tocar-para-andar, converta o toque em tile (`Math.floor((x-camX)/tile)`), calcule o caminho e avance 1 tile por passo. Se o alvo for uma entidade, o destino é o tile dela e o caminho termina em cima.
- BFS mínimo (cabe em 20 linhas, sem lib): fila + `prev` em Map; vizinhos 4-direcionais. Para mapas até 100x100 roda em <2 ms.
- Referências (só para ideia):
  - EasyStar.js (https://github.com/prettymuchbryce/easystarjs), MIT, A* assíncrono; `setAcceptableTiles`.
  - rot.js (https://github.com/ondras/rot.js), BSD-3, `ROT.Path.AStar`, FOV, geração de mapas.
  - nipplejs (https://github.com/yoannmoinet/nipplejs), MIT, joystick virtual.
- **Entrada**: para estudo/RPG casual, a melhor ordem é (1) toque para andar com pathfinding, (2) joystick virtual flutuante (aparece onde o polegar encosta, na metade inferior), (3) d-pad fixo só como opção de acessibilidade. Swipe de 1 tile é impreciso em grid; só use para minigames. Joystick virtual com grid: leia o ângulo, quantize para 4 direções com histerese (~15°), mova a cada N ms.
- Se houver inimigos que "perseguem": dê a eles um timer de contato (ex.: 600 ms em cima do jogador) antes de iniciar a batalha, e mostre um aviso "!" por 300 ms. Dá tempo de fugir sem bloquear o caminho.

## 3. Minigames de memorização (6-8)

Referências de apps: Remember Me (versículos, esconde palavras progressivamente), Verse Locker, Bible Memory, Memorize Now (níveis de ocultação), apps de poemas (Poetry Memorizer), Anki (cloze, add-on "Image Occlusion Enhanced", "Hint" e "Type answer"). Padrão comum: **ocultação progressiva** + **teste ativo** + **repetição espaçada** (os níveis de dificuldade abaixo são os "níveis" desses apps).

Todos em tela cheia portrait: texto no terço superior/médio em fonte >=20px, entrada (botões de palavras ou teclado) no terço inferior, progresso visual em uma faixa fixa no topo ou ao fundo.

1. **Texto que some** (disappearing text). Mecânica: o texto aparece inteiro; a cada rodada some 20-25% das palavras (aleatórias, depois palavras de conteúdo). O jogador toca na lacuna e escolhe a palavra entre 4 opções, depois digita. Progresso: um pavio/vela que queima conforme o texto some; ou a tela escurece. Celular: texto central com rolagem, opções em 2x2 embaixo.
2. **Primeira letra** (first-letter). Mecânica: só "E p m a d n..." aparece; o jogador recita mentalmente e toca "revelar" por linha para conferir. Pontua autoavaliação (Errei/Quase/Acertei, alimenta o espaçamento). Progresso: cada linha acertada acende uma estrela numa constelação.
3. **Ordenar versos** (shuffle). Mecânica: 4-6 versos embaralhados em cartões; arrastar (ou tocar na ordem). Progresso: ponte/torre que ganha um bloco por verso correto na ordem. Celular: cartões empilhados verticais com alças de arrasto de 48px; alternativa "toque 1-2-3" para quem não gosta de arrastar.
4. **Cloze** (completar lacunas). Mecânica: 1-3 lacunas por frase, banco de palavras com distratores plausíveis (rimas, sinônimos). Progresso: jardim; cada acerto planta uma flor e erros murcham uma (sem punir demais). Celular: banco de palavras em chips quebrando linha embaixo.
5. **Digitar iniciais**. Mecânica: o jogador digita só a inicial de cada palavra; o jogo valida em tempo real (verde/vermelho no caractere). Progresso: um caminho/corrida onde o personagem avança uma casa por palavra. Teclado nativo ocupa metade da tela, então deixe o texto no topo e use `inputmode="text"` com `autocapitalize="off"`; ou desenhe um teclado A-Z próprio de 3 linhas (mais previsível no WebView).
6. **Torre/ponte que cresce**. Mecânica: recitar versos em sequência; cada verso certo adiciona um andar. Um erro derruba o último andar (não tudo). Progresso é o próprio jogo: a torre sobe e a câmera acompanha. Bom para streaks.
7. **Vitral/mosaico**. Mecânica: o poema é dividido em peças (um verso por peça); acertar o verso (cloze ou iniciais) acende a peça colorida de um vitral cinza. Ao final, o vitral completo vira recompensa colecionável. Celular: vitral ocupa o topo, minigame a metade inferior.
8. **Palácio com números** (específico do jogo). Mecânica: sequência de itens em salas; o jogador reconstrói a ordem tocando nos objetos numa planta da casa. Progresso: cada sala "acende" uma luz. Combina com recorde de números do jogador (120 em 22 min): mostrar uma barra de recorde pessoal.

Dicas gerais: (a) mostrar uma barra de domínio por texto (0-100%, subindo por níveis de ocultação); (b) feedback imediato <150 ms (vibração `navigator.vibrate(15)` quando disponível, flash verde); (c) falha gentil: mostrar a resposta certa 1,5 s e reenfileirar o item mais tarde (não repetir de imediato); (d) o jogador define a velocidade, sem timer, a menos que opte por modo desafio; (e) agendar revisões por intervalo (1, 3, 7, 16 dias) por texto, gravadas em localStorage.

## 4. Habilidades de classe, companheiros e a "Vidente"

**Padrões de sistema** (Slay the Spire, Hades, Darkest Dungeon, Fire Emblem, Divinity: OS2, Hollow Knight charms, Baldur's Gate 3):
- **Ativa com cooldown**: 1 uso por batalha/andar; simples de ler.
- **Cargas por dia**: 2-3 cargas que recarregam à meia-noite ou ao cumprir a meta de estudo diária (liga a mecânica ao hábito). Uma carga extra por streak de 3 dias.
- **Passiva**: sempre ligada, pequena (+1 dica grátis, +5% de XP ao revisar no horário).
- **Reação**: dispara em condição (errou uma resposta: reduz a penalidade uma vez).
- **Sinergia de companheiro**: cada pet/companheiro tem 1 passiva própria e 1 ativa que usa a carga compartilhada; a graça está em combos entre classe e companheiro (ex.: a Vidente + coruja revela 2 cartas em vez de 1).
- Criatividade: Hades dá "bênçãos" que modificam habilidades; Hollow Knight limita charms com um orçamento de slots; use **slots de poder** (3 slots, o jogador escolhe quais habilidades levar no dia).

**Classe "Vidente"** (nome sugerido: **Vidente**, **Cartomante**, **Oráculo** ou **Andarilha das Estrelas**). Questão de respeito: "Cigana" é um termo muitas vezes sentido como pejorativo pelos povos Romani e a figura "cigana que lê a sorte" é um estereótipo comum e carregado; evite o nome, o visual de caricatura (lenços, argolas, "maldição") e o tropo de golpe. Use uma fantasia neutra: astrônoma/cartomante com baralho de arcanos próprios, mapa estelar, esfera de cristal. Tom de "intuição treinada" ligado ao estudo (a vidente "prevê" porque revisou).

Poderes (todos ligados a estudo, nenhum quebra o jogo):
- **Carta do dia** (passiva, 1x/dia): revela o tipo do primeiro desafio (cloze, ordem, iniciais) antes de começar.
- **Próxima carta** (ativa, 2 cargas/dia): mostra a próxima carta do minigame ou o próximo verso de dica, e fica visível por 3 s.
- **Cristal** (ativa): revela o mapa da área (fog sai), mostra baús e NPCs com ícones.
- **Previsão do vilão** (ativa, 1 por batalha): mostra o próximo ataque ou a pergunta do chefe e o dano antecipado, e o jogador pode se preparar.
- **Ver o resultado antes de apostar** (ativa, 1/dia): num desafio de aposta de XP/ouro, mostra uma dica de probabilidade (ex.: "70% de acerto previsto com base no seu histórico de revisão"), o que reforça que o poder usa dados reais do estudo.
- **Mão de tarô** (passiva): sorteia 3 cartas por dia (Sol, Lua, Estrela...), cada uma dá um bônus pequeno e uma meta de estudo do dia.

## 5. Loja permanente e guarda-roupa (LPC)

Repositório: https://github.com/LiberatedPixelCup/Universal-LPC-Spritesheet-Character-Generator (gerador na GitHub Pages do repo, feito em Vite, ~2,3k estrelas).
- **Licenças** (verificado no README): código GPL-3.0; arte por arquivo, com mistura de CC0, CC-BY, CC-BY-SA (a mais restritiva), OGA-BY e GPL 3.0+. É preciso creditar todos os autores (exceto CC0): inclua `CREDITS.csv` completo ou a lista só dos assets usados (o gerador exporta em CSV/texto), em uma tela de Créditos fácil de achar no jogo. Exportar também o JSON do personagem. O README sugere usar só CC0/OGA-BY para plataformas com DRM (Steam, iOS); para APK na Play Store, confira a SA. Com CC-BY-SA, derivados dessas imagens ficam sob a mesma licença.
- **Categorias de camadas** (nomes típicos do gerador; as pastas exatas em `spritesheets/` não foram listadas na fonte consultada, confira lá): corpo, cabeça/rosto, cabelo, barba, olhos, torso (camisas, armaduras), pernas, pés/botas, mãos/luvas, cinto, capas, chapéus/elmos, óculos, ombreiras, escudos, armas, asas e caudas (algumas), acessórios. Auras, montarias, pets, molduras, trilhas e temas de UI **não** existem no LPC: serão arte própria/CSS/partículas.
- **Itens permanentes** (compra única, nunca diária):
  - Cosméticos LPC: capas (cor e estampa), chapéus, armaduras temáticas por classe, asas, tinturas de cabelo (palette swap).
  - **Aura**: halo/partículas em canvas ao redor do sprite (círculo pulsando, estrelinhas), 100% código, sem asset.
  - **Trilha de passos**: partículas que ficam 0,5 s atrás (folhas, faíscas, pegadas); fácil em canvas.
  - **Montarias**: ficam como sprite maior sob o personagem (arte própria; o LPC tem poucos animais), ou como simples "skin de deslocamento" (tapete voador, nuvem) que só desenha o sprite um pouco acima e troca a animação.
  - **Pets**: sprite pequeno que segue com atraso de N tiles (fila das últimas posições); adotar pet = item permanente com passiva própria.
  - **Moldura de perfil/avatar**: bordas CSS (border-image, gradientes) ligadas a conquistas.
  - **Tema de interface**: variáveis CSS (`--bg`, `--accent`, `--panel`) trocadas por classe no `<body>`; poucas linhas por tema.
  - **Mapa/palácio**: skins de sala (papel de parede, mobília).
  - **Upgrades permanentes de utilidade**: +1 slot de poder, +1 carga diária, caderno maior, atalho de revisão.
- Guarde o visual como `{layerId: variantId}` em localStorage e componha em um canvas offscreen uma vez (cache), em vez de compor a cada frame.

## 6. Skills/plugins de Claude Code úteis

- **webapp-testing** (oficial, https://github.com/anthropics/skills, pasta `skills/webapp-testing`): Playwright em Python, sobe o servidor local, tira screenshots, lê logs do console. Instalação: `npx skills add anthropics/skills --skill webapp-testing` ou `/plugin marketplace add anthropics/skills`. O SKILL.md não trata de celular; use emulação de dispositivo: `p.devices['Pixel 7']` ou `iPhone 13` em `browser.new_context(**p.devices['Pixel 7'])`, ou `viewport={'width':390,'height':844}, has_touch=True, is_mobile=True, device_scale_factor=3`. Teste de toque: `page.touchscreen.tap(x,y)`. Como o jogo é um canvas, é útil expor um gancho de depuração (`window.__game`) para ler o estado e fazer asserções; screenshot de comparação a cada mudança de HUD.
- Fonte consultada: https://agenticskills.io/skills/webapp-testing e https://mcp.directory/blog/claude-webapp-testing-skill-guide (receita mobile com `devices['iPhone 13']`).
- Já disponíveis nesta máquina: `webapp-testing`, `frontend-design`, `claude-in-chrome` (permite redimensionar a janela e testar no Chrome real com `resize_window`).
- Para testar o WebView do APK de verdade: Chrome remote debugging (`chrome://inspect`) com o WebView em modo debug (`WebView.setWebContentsDebuggingEnabled(true)`).

## Resumo acionável (ordem sugerida)

1. HUD: top bar de 1 linha + pílula de quest recolhível + botão contextual só perto de objeto + auto-idle de 3,5 s. Tudo em DOM sobre o canvas, com `env(safe-area-inset-*)`.
2. Entidades não colidem; interação por botão contextual; toque para andar com BFS só sobre terreno; joystick flutuante opcional.
3. Minigames: comece por texto-que-some, cloze, primeira letra e ordenar versos (reaproveitam o mesmo modelo de dados: texto -> tokens -> máscara); depois torre/jardim/vitral como camadas visuais de progresso.
4. Classe Vidente/Cartomante: poderes de "prever" ligados a dados de revisão, cargas diárias que recarregam com a meta de estudo; sem o nome "Cigana".
5. Loja permanente: auras, trilhas, molduras e temas de UI são código puro (sem licença); cosméticos LPC exigem tela de Créditos (CC-BY-SA).
6. Teste em celular: webapp-testing + emulação Pixel 7 / 390x844 com toque.
