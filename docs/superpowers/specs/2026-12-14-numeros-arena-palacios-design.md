# Vencerpg 2.3 — Números, Arena v12 e Palácios v11 dentro do jogo

## Por quê
O Theus usa o Vencerpg no lugar do Dojo da Memória, mas três blocos de treino só existiam no Dojo. O APK ainda traz o Dojo, só que nenhuma tela dele abre mais. Objetivo: refazer esses treinos como telas do jogo, com as mesmas regras do Dojo, dando XP e dano nos vilões como os outros treinos. Tudo sai numa versão só, a 2.3.0 (escolha do Theus).

## Metas
- **Números (Forja dos Números, abas novas):**
  - **Reflexo 00–99 (latência):** aparece um código e o cronômetro corre. Você toca quando "vê" a imagem PAO (ou digita), e esse tempo fica gravado. Depois vê a resposta e diz se acertou ou errou.
    - Fila igual à do Dojo: ponderada pelo peso do código, ou "varredura" (todos embaralhados), ou "lentos" (os 35% piores).
    - Opções: quantidade de códigos (10/20/50/100) e filtro por década.
    - Fim de rodada: mediana, média e acerto.
    - Peso do código: `(mediana/meta)²`, +4×taxa de erro, +1,5 se está há ≥72 h sem treino, +2 se marcado.
  - **Mapa de Calor 00–99:** grade 10×10 com três métricas: tempo (mediana dos últimos 8), erro e idade.
    - Tocar numa célula abre o código: P/A/O, tempos e botões "Treinar este" (5×), "Marcar" e "Cirurgia".
  - **Modo Flash:** grupos de N dígitos (1–6) passam por X ms. Depois você digita tudo.
    - Ritmo adaptativo opcional: ≥90% de acerto acelera ×0,9; <70% desacelera ×1,15; limites 250–5000 ms.
    - Pode usar um palácio: cada grupo é colocado num lócus e vira uma "cena" para a Prova Real.
  - **80 dígitos em 60 s:** memoriza 80 dígitos em 60 s e digita. Guarda o recorde e o tempo.
  - **Tabela 00–99:** os 100 códigos com P/A/O, mediana e cor de força. Edição rápida.
  - **Cirurgia PAO:**
    - Lista dos códigos mais lentos e errados. Editar P/A/O mostrando, em tempo real, uma prévia de 6 dígitos com dois códigos parceiros.
    - "Teste de estresse 6 dígitos": combos de 3 códigos, cronometrados. Combo lento → oferece Cirurgia.
  - Meta de tempo padrão de 1500 ms, ajustável.
- **Arena v12 (Coliseu, nova aba "Treino com tempo"):**
  - **Modalidades:**
    - Números, em grupos;
    - Nomes: nome completo, lembrar em ordem;
    - Rostos: rosto + nome e sobrenome; na prova os rostos vêm embaralhados;
    - Textos: poemas e textos da Biblioteca, mais uma pequena coletânea clássica de domínio público, em trechos por linha ou frase.
  - **Modos:**
    - Teste livre: sem limite de tempo, cronometra cada item;
    - Por tempo: o tempo é fixo, quantos itens você consegue;
    - Personalizado: N itens em X min, por exemplo 500 dígitos em 60 min.
    - Inclui as predefinições do Dojo.
  - **Tempo por item:** os itens aparecem um a um (avançar/voltar), e o tempo de cada um é medido somando as passadas e revisões. A recordação também é cronometrada.
  - **Resultado:** acerto, tempo médio por item, os 5 itens mais lentos, uma dica e uma autoavaliação.
  - **Retenção (O'Brien):** 1 e 7 dias depois, a mesma prova volta pedindo só a recordação.
    - Aparece como pendência no Coliseu e no plano de avisos, no tipo "mente".
    - O resultado compara com a primeira tentativa.
  - **Retomar:** a sessão é salva a cada 10 s e ao sair. Ao voltar, "Continuar de onde parou".
  - Os rostos são gerados com as camadas do herói (`Art.layers` + `VR.lookThumb`), como no Dojo. Não há fotos.
- **Palácios v11 (Santuário dos Palácios, abas novas):**
  - **Flash de lóci:**
    - Modos: Número → lócus, Lócus → número, Lócus → próximo, Lócus → cômodo.
    - Ordem: na ordem, aleatório, de trás pra frente, fracos primeiro.
    - Filtros: palácio (ou todos) e cômodo. Quantidade: 10/20/50/todos. Avanço automático opcional (s).
    - Você se dá Sabia / Mais ou menos / Não sabia.
  - **Força do lócus:** `base = (ok + 0,5·mid)/n`, multiplicada por `0,97^(dias−3)` depois de 3 dias, limitada a 0–1.
    - Cores: firme ≥0,8, médio ≥0,5, fraco abaixo disso.
    - A lista do palácio mostra um ponto colorido em cada lócus. O topo mostra firmes, fracos e "nunca revisados".
  - **Saltos RAM:** perguntas aleatórias, de 5 tipos que dá para ligar ou desligar:
    - vizinhos (o que vem antes e depois);
    - posição no cômodo;
    - lócus → número;
    - salto ("parta de X, ande ±k");
    - número → lócus.

    Respostas por revelar e se autoavaliar, cronometradas.
  - **Rodízio de 72 h:**
    - Cada palácio usado num treino (Flash de dígitos, Arena, Saltos) entra em descanso por 72 h. Ajustável: 24/48/72/96.
    - Os treinos sugerem o próximo palácio livre. Mostra "em descanso · faltam Xh". Pode tirar um palácio do rodízio.
  - **Prova Real de recall:**
    - Escolhe entre as últimas 8 cenas gravadas (Flash de dígitos com palácio, Arena com palácio) que tenham pelo menos 1 h.
    - Você recorda os dígitos de cada lócus, e o resultado compara com a primeira nota.
- **Importar do Dojo** (painel Importar por partes, item novo "Tempos dos números e força dos lóci"):
  - `codeStats` e `flags` (tempos 00–99);
  - `locStats`, casado por nome do palácio + cômodo + lócus;
  - histórico de Flash e 80d, e as configurações de meta.
- **Recompensas:** `VR.reward` com `units` (questões/acertos) em todo treino. Mesma escala de XP dos treinos da Forja e do Coliseu.

## Fora do escopo
- Não é preciso reaproveitar o código do Dojo: as regras são portadas para módulos `vr-*`, no visual do jogo.
- Nada de fotos reais de rostos.
- Sincronizar com o Dojo: só importar, de uma vez.
- Animações.

## Coisas a evitar
- Não perder o PAO, os palácios ou os recordes que já existem.
- A Forja e o Coliseu atuais continuam funcionando igual; o que é novo entra como abas.
- Sem telas cheias de texto: um cartão principal por tela, toque grande, que funcione no celular de 412 px.

## Restrições
- JS offline, sem bibliotecas novas. Estado em `VR.S` (localStorage) com namespaces novos: `VR.ns("nums")`, `VR.ns("arena2")`, e um campo `locStats` no namespace `palace`.
- A sessão da Arena salva pode ter até 500 itens. Fica em localStorage, porque é pequena (texto).
- APK versionCode 8, versionName 2.3.0. Cache do service worker v2-3-0.

## Abordagens
1. **Portar as regras para módulos novos do jogo (escolhida).**
   - Arquivos: `vr-nums.js` (Reflexo, Calor, Flash, 80d, Tabela, Cirurgia), `vr-arena.js` (Treino com tempo) e `vr-palace-train.js` (Flash de lóci, Força, RAM, Rodízio, Prova Real).
   - As partes puras (peso do código, fila, força, gerador de perguntas RAM, pontuação) ficam em `vr-nums-core.js` e `vr-palace-core.js`, testadas com `node --test`.
2. Reabrir as telas do Dojo embutido: rápido, mas fora do visual do jogo, sem XP ou dano, e com dados separados. Descartada.
3. Reescrever o Coliseu inteiro como a Arena v12: arrisca quebrar a pontuação de campeonato que já existe. Descartada.

## Decisões minhas (o Theus pode corrigir)
- Onde fica cada coisa: Números na Forja, Arena no Coliseu, Palácios no Santuário.
- Rostos com a arte do herói.
- Prova Real usa as cenas dos treinos com palácio.
- Retenção 1 e 7 dias entra nos avisos.
- Rodízio padrão de 72 h.
- Meta padrão de 1500 ms.

## O que fica para o implementador
Layout exato das abas, textos curtos das telas, quantos XP cada treino dá (dentro da escala atual), e as cores do mapa de calor (verde → vermelho, mantendo contraste).
