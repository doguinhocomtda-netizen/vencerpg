# Créditos e licenças — Dojo da Memória v7

A v7 refez o visual em **pixel art**, com um layout no estilo do Instagram. A arte em SVG e os personagens Seth Byrd/Kenney da v6 saíram do app.

## Arte, ícones e fontes

| Recurso | Autor | Licença | Onde aparece | Fonte |
|---|---|---|---|---|
| **Universal LPC Spritesheet Character Generator** (corpo, cabeças, rostos, cabelos, barbas, roupas, chapéus, armas, escudos, capas) | Vários autores (lista completa em **CREDITOS-LPC.md**), entre eles Stephen Challener (Redshrike), Johannes Sjölund (wulax), Eliza Wyatt, bluecarrot16, JaidynReiman, Matthew Krohn e Pierre Vigier | **CC-BY-SA 3.0 / GPL 3.0** (algumas camadas também OGA-BY 3.0 / CC-BY) | Herói, rivais, reflexo, fantasma e rostos da Liga (`assets/px/hero`) | https://github.com/LiberatedPixelCup/Universal-LPC-Spritesheet-Character-Generator |
| **Dungeon Crawl Stone Soup tiles** | Equipe e colaboradores do DCSS | **CC0 1.0** | Chefes (`assets/px/bosses`), companheiros (`assets/px/pets`), cenários montados a partir dos tiles (`assets/px/scenes`) | https://github.com/crawl/tiles |
| **496 pixel art icons for medieval/fantasy RPG** | 7Soul (Henrique Lazarini) | **CC0 1.0** | Moeda, baús, poção, escudo de ofensiva, relógio, bomba e atalhos da Início (`assets/px/icons`) | https://opengameart.org/content/496-pixel-art-icons-for-medievalfantasy-rpg |
| **pixelarticons** 2.4 | Gerrit Halfmann | **MIT** | Todos os ícones da interface (`vendor/lucide-lite.js`, gerado a partir de `tools/pixelarticons`) | https://github.com/halfmage/pixelarticons |
| **Pixelify Sans** | Stefie Justprince | **SIL OFL 1.1** | Títulos e números | https://github.com/eifetx/Pixelify-Sans · @fontsource-variable/pixelify-sans |
| Ícone do app (espada sobre livro, 32×32) | feito neste projeto com a skill **pixel-art-studio** (Gamezxz, **MIT**) | — | Favicon, PWA e ícone do APK (`tools/pixel-art/app-icon/build.py`) | https://github.com/Gamezxz/pixel-art-studio |
| Lucide (reserva) | Lucide contributors | **ISC** | Reserva do gerador de ícones; nenhum ícone em uso | https://lucide.dev |
| *Interface Sounds* e *RPG Audio* | Kenney (kenney.nl) | **CC0 1.0** | Efeitos sonoros (`assets/game/sfx`) | https://opengameart.org/content/interface-sounds · https://opengameart.org/content/50-rpg-sound-effects |
| canvas-confetti 1.9.3 | Kiril Vatev | **ISC** | Confete | https://github.com/catdad/canvas-confetti |
| Plus Jakarta Sans, JetBrains Mono, Fredoka | Tokotype / JetBrains / Milena Brandão | **SIL OFL 1.1** | Texto do app | — |
| PDF.js | Mozilla | **Apache 2.0** | Leitor de PDF | https://github.com/mozilla/pdf.js |

## Como os assets foram processados

- **LPC**: `tools/lpc_build.py` e `tools/make_spec.py` leem as definições do gerador. Cada camada é recolorida com as paletas oficiais (pele, cabelo, tecido, metal) e as animações andar, golpe, dano e magia são recortadas em tiras WebP de 9×5 quadros de 128 px. As camadas que ficam atrás do corpo (capa, escudo, cabo da arma) vão para `*_b.webp`. No app, as camadas são empilhadas e animadas com `background-position` e `steps()`.
- **DCSS**: `tools/dcss_fetch.py` baixa os tiles de 32 px. Os cenários são montados com fileiras de parede e piso. Na tela, tudo é ampliado com `image-rendering: pixelated`.
- **7Soul**: os ícones foram convertidos em WebP. Os baús de prata, ouro e Ômega são o baú de madeira recolorido.
- **Nomes**: os ids dos itens continuam os da v6, para o save não quebrar. Alguns nomes exibidos mudaram para combinar com a nova arte (ex.: "Dragão da floresta", "Fênix lendária", "Escudo Vade Mecum").

## Skills e referências

- **pixel-art-studio** (Gamezxz, MIT, ~130★): instalada em `~/.claude/skills`. Antes de instalar, os scripts foram revisados: só usam Pillow, sem rede e sem comandos de sistema. Foi usada no ícone do app.
- `frontend-design` (anthropics/skills, Apache-2.0) e `game-ui-design` serviram de referência de layout. A estrutura segue o Instagram: barra superior com logo, barra inferior só de ícones, stories com anel em gradiente, perfil com números, destaques e grade de 3 colunas, e bottom sheet de edição.
- Habitica e Duolingo continuam como referência de mecânicas (sem código copiado).

## Avaliado e não usado

- **Ninja Adventure** (Pixel-Boy, CC0, itch.io): o download direto falhou ("invalid key"), e o pacote só sai pela página da loja.
- **DiceBear pixel-art**: os rostos da Liga agora usam o próprio herói LPC (determinístico pelo nome). Assim fica um estilo só e o app tem ~180 KB a menos.
- **Rive**, **Kenney Toon Characters** (avaliados na v6): fora do estilo pixel.

## v9
- `android-project/src/main/res/drawable-nodpi/ic_notif.png` (espada pixel branca das notificações): desenhada para este projeto, sem licença de terceiros.
- Feed, revisão espaçada, lembretes e animações dos vilões: código próprio, reaproveitando os sprites já creditados acima (LPC, DCSS, 7Soul).

## Vencerpg (Caminho da Lembrança)

- **Tiles do calabouço** (paredes, pisos, estátuas, altares, portais, fontes, livros): *Dungeon Crawl Stone Soup* tiles, domínio público (CC0), repositório `crawl/tiles` (conjunto de nov/2015). Montados em `assets/vr/tiles.webp` por `tools/vr_tiles.py`.
- **Fontes**: Pixelify Sans (Stefie Justprince), Instrument Sans (Rodrigo Fuenzalida / Jordan Egstad) e Red Hat Mono (Red Hat): todas SIL Open Font License 1.1, arquivos locais em `vendor/fonts/`.
- **Herói e versões (Reflexo, Constante, Executor, Estrategista, Oficial, Fantasma)**: camadas LPC do Dojo da Memória (CC-BY-SA 3.0 / GPL 3.0; autores em `CREDITOS-LPC.md`).
- **Vilões, pets e ícones**: os mesmos do Dojo (DCSS CC0, 7Soul CC0). **Sons**: Kenney (CC0).
- Direção visual baseada no conceito "Caminho da Lembrança" (paleta midnight/dungeon/cyan/gold/paper/coral). Sem emblemas oficiais da PMAL ou do CBMAL.
- **Importar baralhos do Anki (.apkg)**: fflate 0.8.4 (101arrowz, MIT), fzstd 0.1.1 (101arrowz, MIT) e sql.js 1.17.0 (sql-js, MIT; SQLite em domínio público), arquivos locais em `vendor/`.
