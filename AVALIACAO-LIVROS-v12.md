# Avaliação do Dojo da Memória à luz dos livros (v12, 05/12/2026)

**Base:** os 13 livros de `capivara\livros memória`. Extraí o texto de 12 deles e procurei os trechos que tratam de lóci, revisão, nomes e rostos, números, textos e competição. *The Memory Code* (Lynne Kelly) é um PDF sem camada de texto, então usei o que sei do livro. O app avaliado é a v11.2 somada à Arena nova da v12.

---

## 1. O que o app já faz bem, segundo os livros

- **Palácio da memória e jornada** (Ad Herennium, Quintiliano, O'Brien). Há palácios editáveis, flash de lóci e o lócus aparece durante as provas.
- **Sistema de pares e PAO** (O'Brien, Dellis). A latência é medida para cada código de 00 a 99, a Cirurgia PAO conserta imagens fracas e o mapa de calor mostra os códigos lentos.
- **Código fonético** (Feinaigle, Lorayne & Lucas). O validador está adaptado ao português.
- **Palavra substituta e nomes** (Lorayne). Há lição e treino.
- **Revisão espaçada** no feed, na leitura e no concurso (O'Brien, *How to Pass Exams*: "imediatamente; depois 24 horas, uma semana, um mês, três meses").
- **Aplicar a técnica a conteúdo real** (Kelly, *Memory Craft*): a aba Concurso, as disciplinas e os palácios de estudo.

## 2. Falhas encontradas

Cada item traz o problema, o que o livro diz e a melhoria. Marquei **[feito na v12]** o que esta versão já resolve.

### Medição e treino
1. **Só se media o reconhecimento, e não a codificação.** A Latência mede quanto tempo você leva para *lembrar* a imagem de um código. O gargalo numa prova, porém, é *criar a cena e prendê-la no lócus*. O'Brien chega a "100 dígitos em 100 segundos" porque treina a sequência completa.
   **[feito na v12]** A Arena mede o tempo de cada item na 1ª passada e nas revisões, e na recordação também. Os tempos por par (00–99) ficam no Histórico, num mapa de calor próprio.
2. **Faltavam provas por tempo e com formato livre.** Os formatos de campeonato listados em *Memory Craft* (cap. 10) são: Random Numbers (15 min no nacional, 1 h no internacional), Speed Numbers (5 min), Names and Faces (5 min no nacional, 15 min no internacional), Random Words, Spoken Numbers, Binary, Fictional Dates e cartas. O app tinha só a prova de 80 dígitos em 60 s.
   **[feito na v12]** Modos "Por tempo" e "Personalizado" para números, nomes, rostos e textos, com atalhos para esses formatos.
3. **Não havia retenção depois da prova.** Quintiliano diz que "o intervalo de uma única noite aumenta muito a força da memória", e O'Brien revisa em 24 h, 1 semana e 1 mês. O app só testava na hora.
   **[feito na v12]** Teste de retenção em 24 h e 7 dias, sem rever o material.
   *Falta:* incluir 30 dias e mostrar a curva de esquecimento por modalidade.
4. **Faltava feedback de processo.** O app dava só a nota final. Não dizia *por que* você errou (pressa, imagem fraca, troca de lócus, fadiga).
   **[feito na v12]** A sessão de feedback mostra:
   - o tempo dos acertos comparado ao dos erros;
   - a precisão por quarto da prova;
   - o tipo de erro (em branco, invertido, fora de ordem, pessoa trocada, grafia);
   - de 1 a 5 dicas com a fonte;
   - a próxima carga sugerida;
   - a sua autoavaliação (clareza, foco, energia, confiança, estratégia, o que travou e o plano), que volta a aparecer na próxima prova igual.
5. **A revisão dentro da prova não era incentivada.** O'Brien percorre a rota de novo antes de recordar ("The Review"). A Arena agora conta revisões e avisa quando sobrou tempo sem revisão.
   *Falta:* um botão "voltar ao início da rota" e uma meta de % de tempo gasta em revisão.
6. **Pontuação de competição.** Nas provas de números, uma linha perfeita vale a linha inteira, uma linha com 1 erro vale metade e uma linha com mais erros vale zero. Isso pune o chute. O app conta dígito a dígito.
   *Sugestão:* mostrar também a "nota oficial".

### Palácios (Rhetorica ad Herennium)
7. **Faltava a marca a cada 5º lócus.** O livro diz: "para não errar o número dos lugares, cada quinto lugar deve ser marcado", por exemplo com uma mão de ouro no 5º e um amigo chamado Décimo no 10º. O app numera, mas não ajuda a criar essas âncoras.
   *Melhoria:* no editor, destacar cada 5º lócus e pedir uma imagem âncora fixa. Na Arena, o erro "fora de ordem" passaria a apontar a qual bloco de 5 pertence.
8. **Faltava checar a qualidade dos lóci.** O livro pede lugares desertos, diferentes entre si, de tamanho médio e a intervalos moderados. O app aceita lóci quase iguais ("porta", "porta 2").
   *Melhoria:* um aviso de lóci parecidos (pela semelhança de nome) e um checklist rápido (iluminado? distinto? cabe uma pessoa?).
9. **O descanso de 72 h é fixo.** Nenhum dos livros dá esse número; ele serve para evitar "fantasmas" de imagens antigas.
   *Melhoria:* deixar o descanso adaptativo. Se a Arena registrar mais erros "fora de ordem" ou "trocados" num palácio usado há pouco, o app aumenta o descanso dele; se não houver fantasmas, encurta.
10. **Faltava um gerador de lóci por cômodo.** Feinaigle divide cada parede em 9 lugares, o que dá 36 por sala, em ordem fixa.
    *Melhoria:* um assistente "criar palácio a partir de um cômodo" (4 paredes × 9, ou um modelo mais simples) para montar palácios grandes rápido, como os de 500 dígitos.

### Nomes e rostos (Lorayne & Lucas; Dellis)
11. **Os rostos em pixel quase não têm traço marcante.** Lorayne pede o *outstanding feature* (nariz, orelhas, rugas), e Dellis faz o mesmo no SEE–LINK–GO. Nos avatares, o que diferencia é quase sempre o cabelo ou o acessório. Isso treina "lembrar roupa", não rosto.
    *Melhoria:* importar fotos (de pessoas do concurso, colegas, figuras públicas; ficam só no aparelho) ou gerar rostos com variação de nariz, orelha, sobrancelha e marcas.
12. **Na vida real o nome é ouvido.** Lorayne diz que você não esqueceu o nome, nunca chegou a ouvi-lo (*Original Awareness*).
    *Melhoria:* um modo "nome falado" (voz do aparelho), em que o nome não aparece escrito.

### Números e outras modalidades
13. **Não há Números Falados** (1 dígito por segundo, sem voltar) nem **Binário** (O'Brien, cap. 23).
    *Melhoria:* novas modalidades na Arena, pela voz do aparelho.
14. **Não há baralho.** O'Brien dedica um capítulo a memorizar um baralho. É a modalidade clássica de velocidade e também usa o seu sistema de pares.
    *Melhoria:* uma modalidade Cartas, com cronômetro por carta.
15. **Não há Datas Fictícias.** São úteis para o concurso (leis, súmulas e anos).
    *Melhoria:* uma modalidade "Datas" (ano + evento).

### Textos (Quintiliano; Lynne Kelly; Loisette)
16. **A recordação de texto é só digitação.** Quintiliano recomenda decorar por partes e ensaiar em voz baixa; Kelly usa ritmo e canção.
    *Melhoria:* recitar por voz, usando o ditado que já existe no app, e um degrau intermediário com só a primeira letra de cada palavra.
17. **As relações lógicas não são treinadas.** Loisette (*Recollective Analysis*) liga fatos por relações de inclusão (In), exclusão (Ex) e concorrência (Con), e cria um elo ("Synthesis") quando não há relação. Para matéria de concurso isso costuma funcionar melhor que imagem absurda.
    *Melhoria:* um exercício In/Ex/Con na aba Concurso, ligando pares de conceitos do edital.

### Atenção e gamificação (Atkinson; Hilton; O'Brien)
18. **A observação não tem progressão.** Atkinson e Hilton põem atenção e interesse como base de tudo. O treino de Observação da Academia é avulso.
    *Melhoria:* um "jogo de Kim" com nível e tempo, registrado no Progresso.
19. **O XP premia volume.** O'Brien insiste na confiança antes da velocidade. A Arena já dá mais golpes para mais precisão e conta como erro uma prova abaixo de 50%.
    *Melhoria:* bônus só acima de 90% e nenhum XP para quantidade sem acerto.
20. **Excesso de camadas.** O princípio do próprio app é "1 card principal por tela". Jornada, vilões, feed, stories, concurso e loja competem com o treino.
    *Melhoria:* um "modo foco", que esconde a gamificação durante as provas. A Arena já esconde o banner enquanto a prova corre.

### Kelly e Bruno (uso para conhecimento)
21. **Faltam palácios por disciplina.** Kelly mostra que culturas orais guardam conhecimento em lugares e objetos fixos (*memory boards*, *lukasa*), um local por assunto, revisado sempre no mesmo caminho.
    *Melhoria:* ligar cada palácio a uma disciplina do edital (um assunto por lócus) e revisar pelo Flash de lóci, com o conteúdo junto.
22. **Bruno (rodas combinatórias)** gera imagens por combinação de sílabas. Isso só ajudaria com vocabulário estrangeiro. Prioridade baixa.

---

## 3. O que entrou na v12

- **Arena de Memorização**, no menu e num atalho na tela de Números:
  - **Modalidades:** Números, Nomes, Rostos (nome + sobrenome; na prova os rostos vêm embaralhados) e Textos (Camões, Canção do Exílio, CF art. 5º caput, CF art. 144 ou qualquer texto da sua biblioteca).
  - **Modos:**
    - Teste livre: sem limite, com cronômetro por item;
    - Por tempo: só o tempo é fixo, por exemplo 2 minutos;
    - Personalizado: quantidade e tempo, por exemplo 500 dígitos em 60 min.
  - **Tempo de recordação:** sem limite, igual ao da memorização ou o dobro (como em competição).
  - **Cronometragem:** tempo da 1ª passada, tempo de revisão, número de visitas e tempo para recordar cada item.
  - **Palácio guia:** mostra o lócus de cada item nas provas de números e de nomes.
  - **Sessão de feedback:**
    - gráfico do tempo em cada item;
    - pares mais lentos, com atalho para a Cirurgia PAO;
    - tipos de erro;
    - dicas com fonte;
    - próxima carga sugerida;
    - autoavaliação;
    - tabela item por item.
  - **Retenção:** testes de 24 h e 7 dias.
  - **Histórico:** recordes por configuração com mini-gráfico e mapa de calor do tempo de memorização dos pares 00–99.
  - **Sessão interrompida:** salva a cada 10 s e pode ser retomada, o que importa em provas de 60 min no celular.
  - **Jornada:** acertos na Arena viram golpes no vilão.

## 4. Sugestões para a próxima versão (escolha os números)

| # | Sugestão | Base | Esforço |
|---|---|---|---|
| 1 | Marca no 5º lócus + aviso de lóci parecidos | Ad Herennium | baixo |
| 2 | Descanso adaptativo dos palácios (pelos fantasmas medidos) | Ad Herennium / prática | médio |
| 3 | Palácio a partir de um cômodo (paredes × 9) | Feinaigle | baixo |
| 4 | Números Falados + Binário na Arena | Memory Craft / O'Brien | médio |
| 5 | Baralho na Arena | O'Brien | médio |
| 6 | Datas (ano + evento, também do edital) | Memory Craft | baixo |
| 7 | Nome falado + rostos com fotos importadas | Lorayne / Dellis | médio |
| 8 | Texto por voz + degrau "primeira letra" | Quintiliano / Kelly | médio |
| 9 | Exercício In/Ex/Con no Concurso | Loisette | médio |
| 10 | Nota oficial de competição (linhas) nos números | regras de campeonato | baixo |
| 11 | Retenção em 30 dias + curva de esquecimento | O'Brien / Quintiliano | baixo |
| 12 | Modo foco (esconde a gamificação nas provas) e XP só por precisão | O'Brien / princípio do app | baixo |
| 13 | Jogo de Kim com níveis | Atkinson / Hilton | baixo |
| 14 | Palácio por disciplina do edital | Lynne Kelly | médio |
