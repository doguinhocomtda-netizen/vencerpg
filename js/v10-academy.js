/* Dojo da Memória v10 — Academia
   O que foi estudado nos livros da pasta "livros memória" e no fórum Art of Memory, transformado em:
   · lições curtas (origem, passo a passo, regras, armadilhas) com quiz que rende XP;
   · modelos de etapas para o assistente de missão-vilão (Academy.suggest);
   · treinos novos: Observação (Atkinson), Nomes e rostos (Lorayne/Dellis) e Código fonético (Feinaigle → Major);
   · dicas dos mestres para o feed e os stories (Academy.TIPS / Academy.daily).
   Fontes: Rhetorica ad Herennium (trad. Caplan), Quintiliano XI.2, Giordano Bruno (De umbris idearum), Feinaigle (1813),
   Loisette (1899), Atkinson (1919), Hilton (1914), Lorayne & Lucas (The Memory Book), O'Brien (How to Develop a Perfect
   Memory; How to Pass Exams), Nelson Dellis (Remember It!), Lynne Kelly (Memory Craft; The Memory Code) e tópicos do fórum.
   lucide-names: graduation-cap book-open sparkles check x play repeat eye users hash */
window.Academy = (() => {
  const esc = s => U.esc(String(s == null ? "" : s));
  const A = () => Store.s.academy || (Store.s.academy = { read: {}, quiz: {}, best: {} });

  /* ---------- os mestres (contas que "postam" no feed) ---------- */
  const MASTERS = {
    simonides: { n: "Simônides de Ceos", s: "poeta grego · c. 500 a.C.", ic: "holy" },
    herennium: { n: "Rhetorica ad Herennium", s: "manual romano · c. 85 a.C.", ic: "scroll" },
    quintiliano: { n: "Quintiliano", s: "Institutio Oratoria · séc. I", ic: "staff" },
    bruno: { n: "Giordano Bruno", s: "De umbris idearum · 1582", ic: "sapphire" },
    feinaigle: { n: "Gregor von Feinaigle", s: "The New Art of Memory · 1813", ic: "key" },
    loisette: { n: "Alphonse Loisette", s: "Assimilative Memory · 1899", ic: "mirror" },
    atkinson: { n: "W. W. Atkinson", s: "Memory: How to Develop It · 1919", ic: "eye" },
    hilton: { n: "Warren Hilton", s: "The Trained Memory · 1914", ic: "torch" },
    lorayne: { n: "Harry Lorayne", s: "The Memory Book · 1974", ic: "helm" },
    obrien: { n: "Dominic O'Brien", s: "8× campeão mundial", ic: "medal" },
    dellis: { n: "Nelson Dellis", s: "Remember It! · campeão dos EUA", ic: "boost" },
    kelly: { n: "Lynne Kelly", s: "Memory Craft · The Memory Code", ic: "gem" },
    forum: { n: "Fórum Art of Memory", s: "comunidade de mnemonistas", ic: "feather" }
  };

  /* ---------- técnicas ---------- */
  const TAGS = [["", "Todas"], ["base", "Fundamentos"], ["num", "Números"], ["texto", "Textos"], ["pessoas", "Pessoas"], ["estudo", "Estudo"], ["vida", "Dia a dia"]];
  const TECHS = [
    { id: "palacio", tag: "base", ic: "map", name: "Palácio da memória (lugares e imagens)", m: ["simonides", "herennium", "quintiliano"],
      sum: "Guardar cada item como uma imagem num lugar de um caminho que você conhece. Para lembrar, você só refaz o caminho.",
      why: "Simônides reconheceu os mortos de um banquete pelos lugares onde estavam sentados. A Ad Herennium transformou isso em método: a ordem vem dos lugares, o conteúdo vem das imagens.",
      steps: ["Escolha um lugar real que você percorre de olhos fechados (casa, rua, escola).", "Defina um trajeto com começo e fim e sempre o mesmo sentido (ex.: da esquerda para a direita).", "Marque pontos (lóci) bem diferentes entre si: porta, sofá, janela, estante…", "Transforme cada item numa imagem ativa e exagerada e coloque-a num lócus, interagindo com ele.", "Refaça o caminho na mente, para frente e para trás."],
      rules: ["Lugares distintos: dois cantos parecidos se confundem.", "Tamanho médio e luz moderada: nem um galpão enorme, nem um armário escuro.", "Espaço entre lugares: o manual romano fala em uns 9 metros; o importante é não amontoar.", "Marque cada 5º lugar (uma mão de ouro no 5º, um amigo chamado Décio no 10º) para saber onde está.", "Prefira lugares tranquilos na imaginação: gente passando atrapalha as imagens."],
      pits: ["Imagem parada e sem graça some. Ela precisa agir.", "Usar o mesmo palácio no mesmo dia para listas diferentes cria imagens fantasmas: dê um intervalo."],
      drill: ["palaces", {}, "Abrir meus palácios"], fin: "Golpe dos Mil Salões",
      tpl: ["Escolher o lugar e o trajeto", "Marcar 10 lóci bem diferentes", "Criar uma imagem para cada item", "Percorrer de frente para trás", "Percorrer de trás para frente", "Revisar amanhã sem olhar"],
      quiz: [["Segundo a Ad Herennium, o que ajuda a não se perder num palácio longo?", ["Marcar cada 5º lugar", "Usar lugares escuros", "Colocar dois itens por lugar"], 0], ["Qual imagem gruda melhor?", ["Um livro sobre a mesa", "Um livro em chamas mordendo a mesa", "A palavra 'livro' escrita"], 1], ["Por que os lugares devem ser diferentes entre si?", ["Para ocupar menos espaço", "Para não se confundirem", "Porque é mais bonito"], 1]] },
    { id: "imagens", tag: "base", ic: "crystal", name: "Imagens que agem (imagines agentes)", m: ["herennium", "dellis", "lorayne"],
      sum: "A memória guarda o que é estranho, exagerado, engraçado, belo ou chocante. O banal escorre.",
      why: "O manual romano observa que ninguém se espanta com o pôr do sol, mas todos lembram de um eclipse. Lorayne chama isso de associação ridícula; Dellis resume em usar os sentidos, exagerar e dar energia.",
      steps: ["Concreto: troque a ideia por algo que dá para ver e tocar.", "Exagere o tamanho ou a quantidade (um milhão de canetas).", "Ponha em ação: a imagem bate, explode, canta, derrete.", "Use os sentidos: cheiro, som, temperatura, textura.", "Envolva-se: você está na cena, sentindo algo."],
      rules: ["Desfigure ou enfeite: sangue, tinta, coroa, manto roxo (dica literal da Ad Herennium).", "Substituição: o objeto faz o papel do outro (um sapato servindo de telefone).", "Desproporção: o pequeno vira gigante e vice-versa.", "Poucas imagens nítidas valem mais do que muitas vagas."],
      pits: ["Gastar minutos numa imagem perfeita: a primeira ideia forte costuma bastar.", "Imagens lógicas demais (o livro na estante) não chamam atenção."],
      drill: ["director", {}, "Treinar no Diretor de Cena"], fin: "Eclipse Absurdo",
      tpl: ["Escolher 10 itens para imagens", "Criar uma imagem exagerada por item", "Adicionar som, cheiro ou temperatura", "Testar a lembrança 1 hora depois"],
      quiz: [["Por que um eclipse é lembrado e o pôr do sol não?", ["É raro e espantoso", "É mais bonito", "Dura mais"], 0], ["Qual destas é uma imagem 'agente'?", ["Uma maçã vermelha", "Uma maçã gigante chutando a porta", "A palavra maçã"], 1]] },
    { id: "jornada", tag: "base", ic: "torch", name: "Construir uma jornada nova", m: ["obrien", "forum"],
      sum: "Quando os lugares conhecidos acabam, você constrói novos caminhos com método.",
      why: "O'Brien guarda baralhos inteiros em jornadas; no fórum, a receita mais citada para criar uma jornada tem quatro passos.",
      steps: ["Visite (ou relembre) um lugar e ande por ele algumas vezes; tire fotos se precisar.", "De olhos fechados, defina uma rota com início e fim. Percorra-a para frente e para trás.", "Escolha estações únicas, sempre vistas do mesmo ângulo.", "Opcional: coloque uma lista que você já sabe (o seu PAO 01, 02, 03…) para numerar as estações."],
      rules: ["Siga sempre o mesmo padrão ao entrar num cômodo (começa pela esquerda, por exemplo).", "Truque do fórum: ver as mesmas estações de outro ângulo (de cima, por exemplo) gera uma segunda jornada.", "Palácios pequenos, de 30 a 40 lóci por assunto, são mais rápidos de revisar (relato de um médico no fórum)."],
      pits: ["Estações parecidas (dois cantos vazios).", "Mudar o sentido do caminho de um dia para o outro."],
      drill: ["palaces", {}, "Criar palácio"], fin: "Passo da Jornada Infinita",
      tpl: ["Escolher um lugar novo", "Percorrer a rota 3 vezes", "Marcar 20 estações", "Numerar com o PAO 01–20", "Testar de trás para frente"],
      quiz: [["O que o passo opcional (pôr o PAO nas estações) dá a você?", ["Saber o número de cada estação", "Mais espaço", "Imagens mais bonitas"], 0]] },
    { id: "aninhado", tag: "base", ic: "gem", name: "Palácios aninhados (sistema do Gavino)", m: ["forum"],
      sum: "Cada lócus de um palácio base abre um mini-lugar (cena de filme, fase de jogo, quadro) com mais 4 a 10 lóci.",
      why: "No fórum, o 'Massive Memory Palace System' separa a estrutura do conteúdo: você monta a estrutura com o que já conhece e só depois guarda o que é novo.",
      steps: ["Faça um palácio base em casa (10 lóci por cômodo é fácil).", "Em cada lócus, ponha um gancho para algo que você conhece bem: filme, jogo, série, time.", "Esse gancho abre um mini-lugar com 4 a 10 pontos próprios.", "Guarde o assunto novo nos mini-lugares."],
      rules: ["Use lugares cheios de memória afetiva: eles grudam sozinhos.", "Um assunto grande cabe numa área pequena."],
      pits: ["Misturar estrutura e conteúdo na hora de memorizar: monte a estrutura antes."],
      drill: ["palaces", {}, "Montar palácio"], fin: "Labirinto de Gavino",
      tpl: ["Escolher 5 lóci base", "Ligar cada um a um filme ou jogo", "Marcar 5 pontos em cada mini-lugar", "Guardar o conteúdo novo"],
      quiz: [["Qual é a ideia central do sistema do Gavino?", ["Separar a estrutura do conteúdo", "Usar só lugares reais", "Não revisar"], 0]] },
    { id: "ligacao", tag: "base", ic: "bolt", name: "Ligação e história", m: ["lorayne", "obrien"],
      sum: "Ligar cada item ao seguinte com uma cena absurda, como uma corrente. Bom para listas curtas, sem palácio.",
      why: "O método da ligação é o primeiro sistema do Memory Book: uma imagem por par, sempre ridícula. O'Brien o recomenda como aquecimento antes da jornada.",
      steps: ["Veja o 1º item com nitidez.", "Faça o 1º interagir de forma absurda com o 2º.", "Esqueça o 1º: agora ligue o 2º ao 3º.", "Para lembrar, comece pelo 1º e siga a corrente."],
      rules: ["Só duas coisas por vez na cena.", "Ação, desproporção e substituição deixam o elo forte."],
      pits: ["Se um elo quebra, o resto da corrente cai: para listas longas, use o palácio."],
      drill: ["words", {}, "Palavras aleatórias"], fin: "Corrente Absurda",
      tpl: ["Listar os itens em ordem", "Criar a cena de cada par", "Recitar a corrente de olhos fechados", "Recitar de trás para frente"],
      quiz: [["Qual é o ponto fraco da ligação?", ["Um elo quebrado derruba o resto", "Não serve para listas", "É lenta demais"], 0]] },
    { id: "substituta", tag: "base", ic: "feather", name: "Palavra substituta (som parecido)", m: ["lorayne", "dellis"],
      sum: "O que é abstrato vira algo concreto que soa parecido. 'Mississippi' → Miss + sip + pi; 'Loisette' → loja + sete.",
      why: "Lorayne usa a palavra substituta para nomes, vocabulário e termos técnicos. Dellis pergunta: o que isso me lembra? Com o que se parece o som?",
      steps: ["Diga a palavra em voz alta.", "Pergunte: me lembra alguma coisa?", "Se não, quebre o som em pedaços concretos.", "Junte os pedaços numa cena e ligue-a ao significado."],
      rules: ["Não precisa ser exato: o som aproximado puxa o resto.", "Sempre ligue ao significado, não só ao som."],
      pits: ["Criar a imagem do som e esquecer de ligar ao significado."],
      drill: ["words", {}, "Treinar palavras"], fin: "Eco Substituto",
      tpl: ["Separar 10 termos difíceis", "Criar a palavra substituta de cada um", "Ligar cada imagem ao significado", "Testar no dia seguinte"],
      quiz: [["Qual é o primeiro passo da palavra substituta (Dellis)?", ["Perguntar o que ela lembra", "Escrever 10 vezes", "Traduzir"], 0]] },
    { id: "major", tag: "num", ic: "key", name: "Código fonético (Feinaigle → sistema Major)", m: ["feinaigle", "lorayne"],
      sum: "Cada algarismo vira um som consonantal; as vogais são livres. 32 = m + n → 'mina'. Assim números viram palavras.",
      why: "Feinaigle ensinava, em 1813, a trocar algarismos por consoantes. Lorayne popularizou o sistema que chegou até os campeonatos de hoje.",
      steps: ["0 = s, z, ç (c antes de e/i)", "1 = t, d · 2 = n · 3 = m · 4 = r · 5 = l", "6 = j, ch, x, g antes de e/i · 7 = k, q, c e g duros", "8 = f, v · 9 = p, b", "Vogais, h, w, y não contam: preencha com elas para formar palavras."],
      rules: ["Vale o som, não a letra: 'cinema' = 0-2-3.", "Letras dobradas contam uma vez (rr, ss).", "Monte uma lista fixa 00–99 e use-a como PAO ou cabides."],
      pits: ["Contar letras mudas.", "Escolher palavras abstratas: prefira objetos e pessoas."],
      drill: ["academy", { drill: "major" }, "Treinar o código"], fin: "Rajada Fonética de Feinaigle",
      tpl: ["Decorar a tabela 0–9", "Criar palavras para 00–19", "Criar palavras para 20–49", "Criar palavras para 50–99", "Usar a lista num número de telefone"],
      quiz: [["Pelo código fonético, qual número é 'mala'?", ["35", "53", "38"], 0], ["'Pato' vale…", ["91", "19", "81"], 0], ["Vogais no código fonético…", ["não valem nada", "valem 0", "valem 1"], 0]] },
    { id: "pao", tag: "num", ic: "sapphire", name: "PAO e o sistema Dominic", m: ["obrien", "bruno"],
      sum: "Cada número de 00 a 99 vira uma Pessoa com uma Ação e um Objeto. Seis dígitos cabem numa única cena: pessoa do 1º par + ação do 2º + objeto do 3º.",
      why: "O'Brien trocou números por iniciais de pessoas (Dominic System). Séculos antes, as rodas combinatórias de Giordano Bruno já combinavam agentes, ações e objetos para gerar imagens sem fim.",
      steps: ["Associe 00–99 a pessoas marcantes (pelas iniciais ou pelo código fonético).", "Dê a cada pessoa uma ação e um objeto típicos.", "Para 6 dígitos: pessoa(1º par) + ação(2º) + objeto(3º).", "Coloque cada cena num lócus."],
      rules: ["Pessoas com ação característica (um lutador socando, um chef flambando).", "Treine a latência: o código deve aparecer em menos de 1 segundo."],
      pits: ["Pessoas que você não consegue 'ver' agindo."],
      drill: ["pao", { tab: "table" }, "Abrir minha tabela PAO"], fin: "Roda de Bruno",
      tpl: ["Preencher pessoas 00–24", "Preencher pessoas 25–49", "Preencher 50–99", "Dar ação e objeto a cada uma", "Treinar latência 10 min"],
      quiz: [["No PAO, 6 dígitos viram…", ["Uma única cena", "Seis imagens", "Duas palavras"], 0], ["Quem já combinava agentes, ações e objetos em rodas?", ["Giordano Bruno", "Atkinson", "Feinaigle"], 0]] },
    { id: "cabides", tag: "num", ic: "scroll", name: "Cabides (peg) e alfabeto visual", m: ["lorayne", "kelly"],
      sum: "Uma lista fixa de imagens numeradas (1 = vela, 2 = cisne pelo formato) onde você pendura itens novos, em qualquer ordem.",
      why: "Lorayne usa cabides para listas que precisam ser consultadas por número. Lynne Kelly adaptou o alfabeto visual medieval: uma imagem para cada letra serve de gancho para tudo.",
      steps: ["Monte 10 cabides por forma (1 vela, 2 cisne, 3 algema, 4 cadeira, 5 gancho, 6 ioiô, 7 bumerangue, 8 boneco de neve, 9 balão, 10 bastão e bola).", "Ligue cada item ao cabide do número dele.", "Para consultar o 7º item, vá direto ao bumerangue."],
      rules: ["Cabides não mudam: o conteúdo sim.", "Um alfabeto de personagens (A = Arqueiro…) serve para nomes e siglas."],
      pits: ["Reutilizar os cabides no mesmo dia para listas diferentes."],
      drill: ["words", {}, "Treinar lista"], fin: "Gancho Numerado",
      tpl: ["Definir os 10 cabides", "Pendurar 10 itens", "Responder por número salteado"],
      quiz: [["Qual a vantagem dos cabides sobre a ligação?", ["Acesso direto por número", "Não precisa imaginar", "Não precisa revisar"], 0]] },
    { id: "nomes", tag: "pessoas", ic: "helm", name: "Nomes e rostos", m: ["lorayne", "dellis", "atkinson"],
      sum: "Ouvir de verdade, achar um traço marcante do rosto, transformar o nome em imagem e ligar as duas coisas.",
      why: "Lorayne: a maioria não esquece o nome, nunca chegou a ouvi-lo. Atkinson insiste no interesse e na atenção; Dellis pergunta o que o nome lembra e como ele soa.",
      steps: ["Ouça o nome; peça para repetir ou soletrar se preciso.", "Use o nome na conversa logo em seguida.", "Escolha um traço marcante: nariz, sobrancelha, cabelo, sorriso.", "Transforme o nome em imagem (palavra substituta: Carla → carro + lá).", "Ligue a imagem ao traço de forma absurda."],
      rules: ["Conhecido com o mesmo nome? Use-o: imagine o seu amigo ao lado da pessoa.", "Revise os nomes do dia antes de dormir."],
      pits: ["Pensar no que vai dizer enquanto a pessoa fala o nome."],
      drill: ["academy", { drill: "nomes" }, "Treinar nomes e rostos"], fin: "Aperto de Mão de Lorayne",
      tpl: ["Escolher 5 pessoas para memorizar", "Achar o traço marcante de cada uma", "Criar a imagem do nome", "Ligar nome e rosto", "Testar no dia seguinte"],
      quiz: [["Segundo Lorayne, por que esquecemos nomes?", ["Não chegamos a ouvi-los com atenção", "A memória enche", "É genético"], 0], ["Qual é o 3º passo?", ["Escolher um traço marcante", "Pedir o telefone", "Escrever num papel"], 0]] },
    { id: "atencao", tag: "vida", ic: "eye", name: "Atenção e observação", m: ["atkinson", "hilton", "lorayne"],
      sum: "Não existe lembrar do que nunca foi registrado. Treinar o olho e a atenção é o primeiro passo de qualquer sistema.",
      why: "Atkinson propõe olhar uma vitrine, desviar o olhar e listar o que havia; Hilton põe a atenção como condição de toda fixação; Lorayne chama de 'consciência original' o momento em que se registra de fato.",
      steps: ["Olhe um conjunto de objetos por poucos segundos.", "Feche os olhos e liste o que viu.", "Confira e repare no que escapou.", "Aumente a quantidade aos poucos."],
      rules: ["Interesse aumenta a atenção: procure algo curioso em tudo.", "Para distrações (onde deixei a chave?), crie uma imagem absurda no momento de largar o objeto."],
      pits: ["Fazer várias coisas ao mesmo tempo e esperar lembrar depois."],
      drill: ["academy", { drill: "obs" }, "Treinar observação"], fin: "Olho de Atkinson",
      tpl: ["Treino de observação 3×", "Descrever um cômodo de memória", "Comparar com o real"],
      quiz: [["Qual é o exercício clássico de Atkinson?", ["Olhar uma vitrine e listar o que havia", "Decorar o dicionário", "Ler em voz alta"], 0], ["Para não esquecer onde deixou a chave (Lorayne)…", ["Crie uma imagem absurda na hora de largar", "Repita 'chave' 10 vezes", "Compre outra chave"], 0]] },
    { id: "loisette", tag: "base", ic: "mirror", name: "Associação por sentido (Loisette)", m: ["loisette", "hilton"],
      sum: "Às vezes basta ligar duas ideias pelo que elas já têm em comum, sem imagem bizarra: parte e todo, gênero e espécie, opostos, mesmo som, coisas que andam juntas.",
      why: "Loisette chama isso de Inclusão (as ideias se sobrepõem), Exclusão (são opostas) e Concorrência (aparecem juntas). Quando não há ligação direta, ele cria uma corrente de palavras intermediárias.",
      steps: ["Inclusão: navio → leme (parte e todo), animal → cão (gênero e espécie).", "Exclusão: luz → sombra, rico → pobre.", "Concorrência: sino → igreja, pão → manteiga.", "Sem ligação? Crie pontes: Loisette → loja → vitrine → memória."],
      rules: ["Ótimo para matérias com conceitos: as ligações já ensinam algo.", "Combine com o palácio: a ponte vira a imagem."],
      pits: ["Pontes longas demais: 2 ou 3 passos bastam."],
      drill: ["director", {}, "Praticar cenas"], fin: "Ponte de Loisette",
      tpl: ["Listar 10 pares de conceitos", "Classificar a relação de cada par", "Criar pontes para os que não se ligam", "Testar na direção inversa"],
      quiz: [["'Sino → igreja' é que lei de Loisette?", ["Concorrência", "Exclusão", "Inclusão"], 0], ["'Frio → quente' é…", ["Exclusão", "Inclusão", "Concorrência"], 0]] },
    { id: "revisao", tag: "estudo", ic: "fire", name: "Regra dos cinco (revisão espaçada)", m: ["obrien", "quintiliano"],
      sum: "Revise logo depois de aprender, depois de 24 horas, de 1 semana, de 1 mês e de 3 meses. Cada revisão rápida empurra a lembrança para mais longe.",
      why: "É a regra dos cinco de O'Brien para provas. Quintiliano já notava que o que parecia confuso à noite aparece firme pela manhã: o sono e o intervalo consolidam. O feed do Dojo faz isso por você (1, 3, 7, 14, 30 e 60 dias).",
      steps: ["Revisão 1: logo após memorizar.", "Revisão 2: 24 horas depois.", "Revisão 3: 1 semana.", "Revisão 4: 1 mês.", "Revisão 5: 3 meses."],
      rules: ["Revise tentando lembrar antes de olhar (recuperação ativa).", "Memorizar à noite e revisar de manhã aproveita o sono."],
      pits: ["Reler passivamente: tem que puxar da memória."],
      drill: ["home", {}, "Ir para o feed de revisões"], fin: "Regra dos Cinco",
      tpl: ["Revisão imediata", "Revisão de 24 h", "Revisão de 1 semana", "Revisão de 1 mês", "Revisão de 3 meses"],
      quiz: [["Qual é a 3ª revisão da regra dos cinco?", ["1 semana depois", "1 hora depois", "1 ano depois"], 0], ["O que Quintiliano notou sobre a noite?", ["O que era confuso fica firme pela manhã", "Não se deve estudar à noite", "Sonhar apaga a memória"], 0]] },
    { id: "textos", tag: "texto", ic: "book", name: "Textos, livros e decoreba literal", m: ["quintiliano", "herennium", "forum"],
      sum: "Decida o nível: título e autor, capítulos, ideias principais, trechos ou o texto palavra por palavra. Quanto mais literal, mais etapas.",
      why: "A Ad Herennium separa a memória das coisas (ideias) da memória das palavras, que é mais difícil. Quintiliano manda dividir o texto em partes e aprender por trechos. No fórum, o guia mais lido define cinco níveis para um livro.",
      steps: ["Escolha o nível: 1 título, 2 capítulos, 3 ideias por capítulo, 4 ideia de cada parágrafo, 5 literal.", "Divida em trechos curtos (Quintiliano).", "Uma imagem por ideia, num lócus; para o literal, uma imagem por frase.", "Recite cada trecho de memória antes de avançar.", "Junte os trechos e recite tudo."],
      rules: ["Marcas nos pontos difíceis: um sinal mental onde você costuma travar.", "Leia em voz alta, num tom que ajude o ritmo.", "No literal, a repetição faz o trabalho pesado; as imagens dão a ordem."],
      pits: ["Tentar o texto inteiro de uma vez.", "Imagens demais por frase: atrasa e confunde."],
      drill: ["reading", {}, "Abrir Leitura"], fin: "Lâmina de Quintiliano",
      tpl: ["Escolher o nível (1 a 5)", "Dividir o texto em trechos", "Criar imagens do 1º terço", "Criar imagens do 2º terço", "Criar imagens do 3º terço", "Recitar tudo sem olhar"],
      quiz: [["O que a Ad Herennium considera mais difícil?", ["A memória das palavras", "A memória das coisas", "Os lugares"], 0], ["Conselho de Quintiliano para textos longos:", ["Dividir em partes", "Ler uma vez só", "Decorar de trás para frente"], 0]] },
    { id: "estudo", tag: "estudo", ic: "staff", name: "Estudar para provas", m: ["obrien", "forum", "kelly"],
      sum: "Mapa mental para entender, palácio para listas e fatos, perguntas para testar, e um plano de revisão até o dia da prova.",
      why: "O'Brien combina mapas mentais, jornadas e planejamento de revisão. No fórum, quem usa só palácios relata que eles não substituem entender e praticar; quem combina com perguntas (flashcards) vai melhor.",
      steps: ["Entenda primeiro: faça um mapa mental do capítulo.", "Guarde listas, números e termos num palácio por assunto (30 a 40 lóci).", "Escreva perguntas sobre o conteúdo e responda de memória.", "Planeje as revisões (regra dos cinco) até a prova.", "Faça questões e simulados: aplicar é outra habilidade."],
      rules: ["Um palácio por tema pequeno, não um gigante para a matéria toda.", "Repetir uma lembrança 10 a 20 vezes torna a imagem desnecessária: aí o saber ficou fluente."],
      pits: ["Achar que guardar é entender.", "Deixar as revisões para a véspera."],
      drill: ["reading", {}, "Abrir textos"], fin: "Mapa do Estrategista",
      tpl: ["Fazer o mapa mental do tema", "Criar o palácio com os pontos-chave", "Escrever 10 perguntas", "Responder sem consultar", "Fazer 10 questões de prova", "Revisar em 24 h"],
      quiz: [["Qual o limite do palácio da memória apontado no fórum?", ["Não substitui entender e praticar", "Não guarda números", "Esquece em 1 dia"], 0], ["Tamanho de palácio recomendado por tema:", ["30 a 40 lóci", "500 lóci", "3 lóci"], 0]] },
    { id: "vocab", tag: "estudo", ic: "feather", name: "Vocabulário e idiomas", m: ["obrien", "forum", "lorayne"],
      sum: "Palavra estrangeira → som parecido em português → cena com o significado. O gênero da palavra pode virar um lugar (masculinas na cozinha, femininas no jardim).",
      why: "É a palavra substituta aplicada a idiomas (Lorayne, O'Brien). No fórum, quem decorou milhares de palavras recomenda palácios em ordem alfabética: ao ler uma palavra, você sabe onde procurar.",
      steps: ["Leia a palavra em voz alta.", "Ache um som parecido em português.", "Crie uma cena ligando o som ao significado.", "Gênero ou classe? Um lugar para cada um.", "Use a palavra numa frase sua."],
      rules: ["Organize por letra inicial, não por tema: a palavra já diz onde está.", "Leia textos reais: o uso fixa de vez."],
      pits: ["Decorar listas por tema e não saber em que palácio procurar."],
      drill: ["words", {}, "Treinar palavras"], fin: "Grito Poliglota",
      tpl: ["Separar 20 palavras", "Criar o som parecido de cada uma", "Montar as cenas", "Usar 5 em frases", "Revisar em 24 h"],
      quiz: [["Organização recomendada no fórum para muitas palavras:", ["Alfabética", "Por cor", "Aleatória"], 0]] },
    { id: "discurso", tag: "texto", ic: "torch", name: "Discursos e apresentações", m: ["quintiliano", "lorayne", "obrien"],
      sum: "Uma imagem por ideia-chave, na ordem do caminho. Você fala com as próprias palavras, sem ler.",
      why: "A arte da memória nasceu para oradores: Quintiliano e a Ad Herennium ensinavam a guardar a sequência de um discurso em lugares. Lorayne e O'Brien usam o mesmo truque para palestras.",
      steps: ["Escreva o roteiro e destaque uma palavra-chave por parágrafo.", "Transforme cada palavra-chave numa imagem.", "Coloque as imagens num caminho conhecido.", "Ensaie falando com as suas palavras, andando pelo caminho na mente."],
      rules: ["Ideias, não frases: o literal só para citações.", "Comece e termine com imagens fortes."],
      pits: ["Decorar palavra por palavra e travar ao esquecer uma."],
      drill: ["palaces", {}, "Usar um palácio"], fin: "Voz do Fórum Romano",
      tpl: ["Escrever o roteiro", "Escolher as palavras-chave", "Criar as imagens", "Colocar no caminho", "Ensaiar 3 vezes em voz alta"],
      quiz: [["Num discurso, cada lócus guarda…", ["Uma ideia-chave", "Uma frase inteira", "Uma página"], 0]] },
    { id: "portatil", tag: "vida", ic: "sapphire", name: "Memória portátil: mão, objetos e música", m: ["kelly"],
      sum: "Antes da escrita, povos guardavam enciclopédias em objetos (a lukasa dos Luba), em cordões com nós, em músicas e nos próprios dedos.",
      why: "Lynne Kelly mostra que culturas orais usavam lugares, canções, danças e objetos de bolso como palácios. Ela memorizou países, a tabela periódica e a história do mundo assim.",
      steps: ["Use os dedos como 10 lóci de bolso (pontas e juntas).", "Uma placa ou pulseira com contas coloridas pode ser um mini-palácio portátil.", "Musique o conteúdo: ritmo e melodia seguram a ordem.", "Dê personagens a conceitos abstratos (a 'Gravidade' é uma senhora pesada)."],
      rules: ["Toque o objeto ao revisar: o tato também guarda.", "Deixe espaço para acrescentar coisas depois (lição medieval)."],
      pits: ["Objeto sem um significado por parte: cada conta precisa de uma história."],
      drill: ["palaces", {}, "Palácios"], fin: "Canto da Lukasa",
      tpl: ["Escolher a mão ou um objeto", "Definir 10 pontos nele", "Guardar 10 itens", "Revisar tocando cada ponto"],
      quiz: [["O que é a lukasa?", ["Uma placa de memória dos Luba", "Um baralho", "Um palácio grego"], 0]] },
    { id: "diario", tag: "vida", ic: "scroll", name: "Diário de uma imagem por dia", m: ["kelly", "forum", "obrien"],
      sum: "Guarde uma imagem-chave por dia. Em semanas, você lembra do que fez em cada data.",
      why: "No fórum há quem lembre de cada dia desde que começou; Kelly sugere um 'winter count', o calendário pictórico dos povos das planícies, com uma imagem por período. O'Brien usa um diário mental para compromissos.",
      steps: ["À noite, escolha o momento mais marcante do dia.", "Faça uma imagem dele e ponha num lócus do mês.", "Revise a semana no domingo."],
      rules: ["Uma imagem só: o resto vem junto.", "Revisar reconsolida: é o que fixa."],
      pits: ["Querer guardar tudo de cada dia."],
      drill: ["home", {}, "Ver o feed"], fin: "Calendário das Planícies",
      tpl: ["Escolher a imagem de hoje", "Repetir por 7 dias", "Revisar a semana no domingo"],
      quiz: [["Quantas imagens por dia o método sugere?", ["Uma imagem-chave", "Dez", "Nenhuma"], 0]] }
  ];
  const byId = Object.fromEntries(TECHS.map(t => [t.id, t]));
  const tech = id => byId[id] || null;
  const finisher = id => (byId[id] || {}).fin || "";

  /* ---------- dicas soltas (feed e stories) ---------- */
  const TIPS = [
    ["simonides", "Reconheci os convidados de um banquete pelo lugar onde cada um estava sentado. A ordem dos lugares guarda a ordem das coisas.", "palacio"],
    ["herennium", "Marque cada quinto lugar do caminho com algo especial. Assim você sabe em que ponto está sem contar desde o começo.", "palacio"],
    ["herennium", "Coisas banais escorrem da memória. Faça a imagem bela ou horrenda, engraçada ou suja de tinta: o espanto é o que fixa.", "imagens"],
    ["herennium", "Prefira lugares tranquilos na imaginação. Gente passando de um lado para o outro apaga as imagens.", "palacio"],
    ["quintiliano", "Divida o texto longo em partes e aprenda uma de cada vez. Não tente engolir o livro inteiro.", "textos"],
    ["quintiliano", "O que parecia confuso à noite aparece firme pela manhã. Memorize antes de dormir e revise ao acordar.", "revisao"],
    ["bruno", "Combine agentes, ações e objetos como numa roda: poucas peças geram imagens sem fim.", "pao"],
    ["feinaigle", "Troque cada algarismo por uma consoante e preencha com vogais. Um número frio vira uma palavra viva.", "major"],
    ["loisette", "Antes de inventar uma imagem maluca, veja se as ideias já se tocam: parte e todo, opostos, coisas que andam juntas.", "loisette"],
    ["atkinson", "Olhe uma vitrine por alguns segundos, vire de costas e liste o que viu. O olho treinado registra o que o distraído perde.", "atencao"],
    ["atkinson", "O interesse é o motor da atenção. Ache algo curioso no que você precisa lembrar.", "atencao"],
    ["hilton", "Sem atenção não há registro, e sem registro não há lembrança. A memória começa antes do esforço de lembrar.", "atencao"],
    ["lorayne", "Você não esqueceu o nome: nunca chegou a ouvi-lo de verdade. Peça para repetir e use-o logo na conversa.", "nomes"],
    ["lorayne", "Ao largar a chave, imagine-a derretendo em cima do móvel. Esse segundo de consciência evita meia hora de procura.", "atencao"],
    ["lorayne", "Ligue só duas coisas por vez, numa cena ridícula. A corrente inteira é feita de elos simples.", "ligacao"],
    ["obrien", "Revise logo depois, em 24 horas, em 1 semana, em 1 mês e em 3 meses. É a regra dos cinco.", "revisao"],
    ["obrien", "Números viram pessoas pelas iniciais: 15 = A.E., Albert Einstein. Pessoas agem; números não.", "pao"],
    ["obrien", "Mapa mental para entender, jornada para guardar. Um não substitui o outro.", "estudo"],
    ["dellis", "Pergunte: o que isso me lembra? Se nada vier, pergunte: com o que se parece o som?", "substituta"],
    ["dellis", "Use os sentidos, exagere e dê energia à imagem. Parada e sem graça, ela some.", "imagens"],
    ["kelly", "Seus dez dedos são um palácio de bolso. Pontas e juntas guardam uma lista em qualquer lugar.", "portatil"],
    ["kelly", "Culturas sem escrita guardavam enciclopédias em canções, danças e objetos. Música segura a ordem.", "portatil"],
    ["kelly", "Lição medieval: deixe espaço nas anotações e nos palácios para acrescentar depois.", "estudo"],
    ["forum", "Faltam lugares? Veja as mesmas estações de outro ângulo e ganhe uma segunda jornada.", "jornada"],
    ["forum", "Palácios pequenos (30 a 40 lóci por tema) são mais rápidos de revisar do que um gigante.", "estudo"],
    ["forum", "Guardar não é entender. Use o palácio para listas e fatos; para aplicar, faça questões.", "estudo"],
    ["forum", "Muitas palavras de um idioma? Organize os palácios por letra inicial: a palavra já diz onde procurar.", "vocab"],
    ["forum", "Um lócus de casa pode abrir uma cena de filme com mais dez pontos. Estrutura antes, conteúdo depois.", "aninhado"],
    ["forum", "Uma imagem por dia, revisada no fim de semana, e você passa a lembrar do que fez em cada data.", "diario"]
  ].map(([m, t, k], i) => ({ i, m, t, k }));
  const dayN = () => Math.floor(Date.now() / 86400000);
  const daily = () => TECHS[dayN() % TECHS.length];
  const tipOf = n => TIPS[((n % TIPS.length) + TIPS.length) % TIPS.length];

  /* ---------- categorias do assistente de missão ---------- */
  const CATS = [
    { id: "lista", n: "Lista em ordem", ic: "scroll", tech: "palacio" },
    { id: "texto", n: "Texto ou artigo", ic: "book", tech: "textos" },
    { id: "numeros", n: "Números e datas", ic: "key", tech: "major" },
    { id: "nomes", n: "Nomes e rostos", ic: "helm", tech: "nomes" },
    { id: "vocab", n: "Vocabulário", ic: "feather", tech: "vocab" },
    { id: "prova", n: "Matéria de prova", ic: "staff", tech: "estudo" },
    { id: "fala", n: "Fala ou apresentação", ic: "torch", tech: "discurso" },
    { id: "habito", n: "Tarefa da vida", ic: "fire", tech: "" },
    { id: "outro", n: "Outro", ic: "gem", tech: "imagens" }
  ];
  function suggest(cat, title) {
    const c = CATS.find(x => x.id === cat) || CATS[CATS.length - 1];
    if (c.id === "habito") return { tech: "", steps: ["Separar o que precisa", "Fazer os primeiros 10 minutos", "Terminar a parte principal", "Conferir e marcar como feito"], mode: "normal" };
    const t = byId[c.tech] || byId.imagens;
    return { tech: t.id, steps: t.tpl.slice(), mode: c.id === "prova" ? "implacavel" : "normal" };
  }

  /* ---------- tela da Academia ---------- */
  let filter = "";
  function cardHtml(t) {
    const a = A(), read = a.read[t.id], q = a.quiz[t.id];
    return `<button class="ac-card${read ? " read" : ""}" data-t="${t.id}"><span class="ac-card-ic">${Art.icon(t.ic)}</span><span class="ac-card-tx"><b>${esc(t.name)}</b><small>${esc(t.m.map(m => MASTERS[m].n).join(" · "))}</small><em>${esc(t.sum)}</em></span><span class="ac-card-st">${q ? `<i class="ac-star">${"★".repeat(q)}</i>` : read ? "lida" : "nova"}</span></button>`;
  }
  const Views_academy = {
    render(el, params = {}) {
      const a = A(), d = daily(), total = TECHS.length, readN = Object.keys(a.read).length;
      el.innerHTML = `<div class="page-head"><div><h1>Academia</h1><p>As técnicas dos grandes livros da arte da memória e da comunidade Art of Memory, em lições de 3 minutos.</p></div></div>
        <section class="ac-hero"><div class="ac-hero-tx"><small>Lição do dia</small><b>${esc(d.name)}</b><span>${esc(d.sum)}</span><button class="g-btn g-btn-go" data-open="${d.id}"><i data-lucide="book-open"></i> Estudar agora</button></div><div class="ac-hero-ic">${Art.icon(d.ic)}</div></section>
        <div class="ac-prog"><div class="z-xp"><i style="width:${readN / total * 100}%"></i><span>${readN}/${total} lições lidas · ${Object.values(a.quiz).reduce((s, x) => s + x, 0)} estrelas</span></div></div>
        <h3 class="ac-h">Treinos da Academia</h3>
        <div class="ac-drills">
          <button class="ac-drill" data-drill="obs"><span>${Art.icon("eye")}</span><b>Observação</b><small>Atkinson · o que sumiu?</small>${a.best.obs ? `<em>recorde ${a.best.obs}</em>` : ""}</button>
          <button class="ac-drill" data-drill="nomes"><span>${Art.icon("helm")}</span><b>Nomes e rostos</b><small>Lorayne · Dellis</small>${a.best.nomes ? `<em>recorde ${a.best.nomes}/5</em>` : ""}</button>
          <button class="ac-drill" data-drill="major"><span>${Art.icon("key")}</span><b>Código fonético</b><small>Feinaigle → Major</small>${a.best.major ? `<em>recorde ${a.best.major}</em>` : ""}</button>
        </div>
        <h3 class="ac-h">Lições</h3>
        <div class="pills ac-tags">${TAGS.map(([k, n]) => `<button type="button" data-tag="${k}" class="${filter === k ? "active" : ""}">${n}</button>`).join("")}</div>
        <div class="ac-list">${TECHS.filter(t => !filter || t.tag === filter).map(cardHtml).join("")}</div>
        <p class="muted ac-src">Fontes estudadas: Rhetorica ad Herennium · Quintiliano · Giordano Bruno · Feinaigle · Loisette · Atkinson · Hilton · Lorayne &amp; Lucas · Dominic O'Brien · Nelson Dellis · Lynne Kelly · fórum Art of Memory.</p>`;
      el.querySelectorAll("[data-open],[data-t]").forEach(b => b.onclick = () => open(b.dataset.open || b.dataset.t));
      el.querySelectorAll("[data-drill]").forEach(b => b.onclick = () => drill(b.dataset.drill));
      el.querySelectorAll("[data-tag]").forEach(b => b.onclick = () => { filter = b.dataset.tag; Views_academy.render(el); U.icons(el); });
      if (params.drill) setTimeout(() => drill(params.drill), 60);
      if (params.open) setTimeout(() => open(params.open), 60);
    }
  };
  Views.academy = Views_academy;

  /* lição: carrossel de cartões (como um post do Instagram) + quiz */
  function open(id) {
    const t = byId[id]; if (!t) return;
    const a = A(); a.read[t.id] = a.read[t.id] || Date.now(); Store.save();
    const slides = [
      `<div class="ac-sl ac-sl-cover"><span class="ac-sl-ic">${Art.icon(t.ic)}</span><h2>${esc(t.name)}</h2><p>${esc(t.sum)}</p><small>${t.m.map(m => `${esc(MASTERS[m].n)} <i>${esc(MASTERS[m].s)}</i>`).join("<br>")}</small></div>`,
      `<div class="ac-sl"><h4>De onde vem</h4><p>${esc(t.why)}</p></div>`,
      `<div class="ac-sl"><h4>Passo a passo</h4><ol>${t.steps.map(s => `<li>${esc(s)}</li>`).join("")}</ol></div>`,
      `<div class="ac-sl"><h4>Regras de ouro</h4><ul>${t.rules.map(s => `<li>${esc(s)}</li>`).join("")}</ul><h4 class="bad">Armadilhas</h4><ul>${t.pits.map(s => `<li>${esc(s)}</li>`).join("")}</ul></div>`,
      `<div class="ac-sl ac-sl-quiz"><h4>Quiz rápido</h4><div data-quiz></div></div>`
    ];
    App.modal(`<div class="ac-lesson"><div class="ac-l-top"><b>Academia</b><button class="icon-btn" data-x aria-label="Fechar"><i data-lucide="x"></i></button></div>
      <div class="ac-dots">${slides.map((_, i) => `<i data-dot="${i}"></i>`).join("")}</div>
      <div class="ac-track">${slides.map(s => `<div class="ac-slide">${s}</div>`).join("")}</div>
      <div class="ac-l-foot"><button class="btn" data-drillgo>${esc(t.drill[2])}</button><button class="g-btn g-btn-go" data-mis><i data-lucide="sparkles"></i> Virar missão-vilão</button></div></div>`, (m, close) => {
      m.closest(".modal-backdrop").classList.add("ac-bg");
      m.classList.add("is-sheet", "is-full");
      const track = m.querySelector(".ac-track"), dots = [...m.querySelectorAll("[data-dot]")];
      const paintDots = () => { const i = Math.round(track.scrollLeft / Math.max(1, track.clientWidth)); dots.forEach((d, k) => d.classList.toggle("on", k === i)); };
      track.addEventListener("scroll", () => requestAnimationFrame(paintDots)); paintDots();
      dots.forEach(d => d.onclick = () => track.scrollTo({ left: +d.dataset.dot * track.clientWidth, behavior: "smooth" }));
      quiz(t, m.querySelector("[data-quiz]"));
      m.querySelector("[data-x]").onclick = close;
      m.querySelector("[data-drillgo]").onclick = () => { close(); App.go(t.drill[0], t.drill[1]); };
      m.querySelector("[data-mis]").onclick = () => { close(); App.go("quest", { tab: "missoes" }); setTimeout(() => Quest.newMission(null, { tech: t.id, steps: t.tpl.slice(), cat: (CATS.find(c => c.tech === t.id) || {}).id || "outro" }), 120); };
    });
  }
  function quiz(t, box) {
    let i = 0, hits = 0;
    const qs = t.quiz.map(([q, o, a]) => { const ord = o.map((x, k) => [x, k]).sort(() => Math.random() - 0.5); return { q, o: ord, a }; });
    const draw = () => {
      if (i >= qs.length) {
        const stars = Math.max(1, Math.round(hits / qs.length * 3)), a = A(), prev = a.quiz[t.id] || 0;
        if (stars > prev) a.quiz[t.id] = stars; Store.save();
        box.innerHTML = `<div class="ac-q-end"><b>${hits}/${qs.length} certas</b><span class="ac-star">${"★".repeat(stars)}${"☆".repeat(3 - stars)}</span><small>${stars > prev ? "Novo recorde nesta lição!" : "Refaça para subir as estrelas."}</small></div>`;
        return;
      }
      const c = qs[i];
      box.innerHTML = `<p class="ac-q">${esc(c.q)}</p><div class="ac-opts">${c.o.map(([x, k]) => `<button type="button" data-k="${k}">${esc(x)}</button>`).join("")}</div><small class="muted">${i + 1}/${qs.length}</small>`;
      box.querySelectorAll("[data-k]").forEach(b => b.onclick = () => {
        const ok = +b.dataset.k === c.a; if (ok) hits++;
        box.querySelectorAll("[data-k]").forEach(x => { x.disabled = true; if (+x.dataset.k === c.a) x.classList.add("ok"); });
        if (!ok) b.classList.add("no");
        try { Quest.feedHit(ok, "Academia: " + t.name); } catch (e) {}
        setTimeout(() => { i++; draw(); }, 900);
      });
    };
    draw();
  }

  /* ---------- treinos ---------- */
  function drill(k) { ({ obs: drillObs, nomes: drillNames, major: drillMajor }[k] || drillObs)(); }
  const finish = (type, acc, label, best, val) => {
    const a = A(); if (!a.best[best] || val > a.best[best]) a.best[best] = val; Store.save();
    try { Store.logSession(type, { acc }); } catch (e) {}
    U.toast(label);
  };

  // Observação (Atkinson): grade de ícones por alguns segundos; depois um some e outro muda de lugar
  const OBS_IC = ["bolt", "book", "coin", "crystal", "eye", "feather", "fire", "gem", "helm", "key", "map", "medal", "mirror", "ruby", "sapphire", "scroll", "staff", "sword", "telescope", "torch", "holy", "clover", "pocao", "escudo"];
  function drillObs() {
    let lvl = 4, round = 0, score = 0;
    App.modal(`<div class="ac-drill-box"><div class="between"><h3>Observação</h3><button class="icon-btn" data-x><i data-lucide="x"></i></button></div><p class="muted" data-msg></p><div class="ac-obs" data-grid></div><div class="ac-obs-opts" data-opts></div></div>`, (m, close) => {
      m.classList.add("is-sheet");
      const msg = m.querySelector("[data-msg]"), grid = m.querySelector("[data-grid]"), opts = m.querySelector("[data-opts]");
      m.querySelector("[data-x]").onclick = () => { close(); if (round) finish("obs", score / round, `Observação: ${score}/${round}`, "obs", score); };
      const next = () => {
        round++; opts.innerHTML = "";
        const pool = OBS_IC.slice().sort(() => Math.random() - 0.5), show = pool.slice(0, lvl), gone = show[Math.floor(Math.random() * lvl)];
        msg.textContent = `Rodada ${round} · memorize os ${lvl} objetos (${Math.max(3, lvl - 1)} s)`;
        grid.innerHTML = show.map(n => `<span>${Art.icon(n)}</span>`).join("");
        setTimeout(() => {
          if (!m.isConnected) return;
          const rest = show.filter(n => n !== gone).sort(() => Math.random() - 0.5);
          grid.innerHTML = rest.map(n => `<span>${Art.icon(n)}</span>`).join("") + `<span class="gone">?</span>`;
          msg.textContent = "Qual objeto sumiu?";
          const choices = [gone, ...pool.slice(lvl, lvl + 3)].sort(() => Math.random() - 0.5);
          opts.innerHTML = choices.map(n => `<button data-c="${n}">${Art.icon(n)}</button>`).join("");
          opts.querySelectorAll("[data-c]").forEach(b => b.onclick = () => {
            const ok = b.dataset.c === gone;
            opts.querySelectorAll("[data-c]").forEach(x => { x.disabled = true; if (x.dataset.c === gone) x.classList.add("ok"); });
            if (!ok) b.classList.add("no");
            if (ok) { score++; lvl = Math.min(16, lvl + 1); } else lvl = Math.max(4, lvl - 1);
            try { Quest.feedHit(ok, "Observação"); } catch (e) {}
            msg.textContent = ok ? "Isso!" : "Era o destacado.";
            setTimeout(() => m.isConnected && (round < 8 ? next() : (close(), finish("obs", score / round, `Observação: ${score}/${round} · chegou a ${lvl} objetos`, "obs", score))), 900);
          });
        }, Math.max(3, lvl - 1) * 1000);
      };
      next();
    });
  }

  // Nomes e rostos: 5 heróis aleatórios com nome e profissão; depois, o rosto → nome
  const NAMES_F = ["Ana", "Beatriz", "Carla", "Débora", "Elisa", "Fernanda", "Gabriela", "Helena", "Isabela", "Júlia", "Larissa", "Marina", "Natália", "Olívia", "Paula", "Rafaela", "Sofia", "Tainá", "Vitória", "Yasmin"];
  const NAMES_M = ["Bruno", "Caio", "Daniel", "Eduardo", "Felipe", "Gustavo", "Heitor", "Igor", "João", "Kaique", "Leonardo", "Marcos", "Nícolas", "Otávio", "Pedro", "Renato", "Samuel", "Tiago", "Vinícius", "Wagner"];
  const JOBS = ["padeiro(a)", "advogado(a)", "bombeiro(a)", "dentista", "pintor(a)", "piloto", "chef", "professor(a)", "médico(a)", "músico(a)", "jardineiro(a)", "policial"];
  function randomFace(i) {
    const r = a => a[Math.floor(Math.random() * a.length)], f = Math.random() < 0.5;
    const h = { gender: f ? "f" : "m", skin: Math.floor(Math.random() * 6), eye: Math.floor(Math.random() * 5), hair: r(Art.HAIRS.filter(x => x[0] !== "careca"))[0], hairColor: r(Art.HAIRC.slice(0, 10)), eyes: r(Art.EYES)[0], beard: f ? "nenhuma" : r(Art.BEARDS)[0], acc: Math.random() < 0.3 ? r(Art.ACCS.slice(1))[0] : "nenhum", colors: { body: r(Art.BODYC) }, eq: { body: r(f ? ["camisa", "moletom", "regata", "vestido", "saia"] : ["camisa", "moletom", "regata"]) } };
    return { h, name: r(f ? NAMES_F : NAMES_M), job: r(JOBS), i };
  }
  function drillNames() {
    const used = new Set(), ppl = [];
    while (ppl.length < 5) { const p = randomFace(ppl.length); if (!used.has(p.name)) { used.add(p.name); ppl.push(p); } }
    App.modal(`<div class="ac-drill-box"><div class="between"><h3>Nomes e rostos</h3><button class="icon-btn" data-x><i data-lucide="x"></i></button></div><p class="muted" data-msg>Memorize: ache um traço marcante, transforme o nome em imagem e ligue os dois (Lorayne).</p><div data-body></div></div>`, (m, close) => {
      m.classList.add("is-sheet", "is-full");
      const body = m.querySelector("[data-body]"), msg = m.querySelector("[data-msg]");
      m.querySelector("[data-x]").onclick = close;
      body.innerHTML = `<div class="ac-people">${ppl.map(p => `<div class="ac-person"><div class="ac-face">${Art.face(p.h)}</div><b>${esc(p.name)}</b><small>${esc(p.job)}</small></div>`).join("")}</div><button class="g-btn g-btn-go" data-go style="width:100%">Já memorizei · testar</button>`;
      body.querySelector("[data-go]").onclick = () => {
        let hits = 0; const order = ppl.slice().sort(() => Math.random() - 0.5);
        msg.textContent = "Quem é? Digite o nome de cada pessoa.";
        body.innerHTML = `<div class="ac-people ac-test">${order.map((p, k) => `<label class="ac-person"><div class="ac-face">${Art.face(p.h)}</div><input data-n="${k}" autocomplete="off" placeholder="nome"></label>`).join("")}</div><button class="g-btn g-btn-go" data-chk style="width:100%">Conferir</button>`;
        body.querySelector("[data-chk]").onclick = () => {
          const norm = s => String(s).normalize("NFD").replace(/[̀-ͯ]/g, "").trim().toLowerCase();
          body.querySelectorAll("[data-n]").forEach(inp => { const p = order[+inp.dataset.n], ok = norm(inp.value) === norm(p.name); if (ok) hits++; inp.disabled = true; inp.classList.add(ok ? "ok" : "no"); if (!ok) inp.value = `${inp.value ? inp.value + " → " : ""}${p.name}`; });
          for (let k = 0; k < hits; k++) try { Quest.feedHit(true, "Nomes e rostos"); } catch (e) {}
          body.querySelector("[data-chk]").outerHTML = `<div class="ac-q-end"><b>${hits}/5 nomes</b><small>${hits === 5 ? "Perfeito!" : "Dica: use o nome na conversa logo depois de ouvir."}</small><button class="g-btn g-btn-go" data-again>De novo</button></div>`;
          body.querySelector("[data-again]").onclick = () => { close(); drillNames(); };
          finish("nomes", hits / 5, `Nomes e rostos: ${hits}/5`, "nomes", hits);
        };
      };
    });
  }

  // Código fonético: o app sorteia um número de 2 dígitos e você digita uma palavra; a conferência é automática
  function major(word) {
    let w = String(word).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, m => m === "̧" ? "̧" : "");
    w = w.replace(/ç/g, "ç").replace(/[^a-zç]/g, "");
    const out = []; const push = d => { if (out[out.length - 1] !== d || !push.last) out.push(d); };
    let prevLetter = "";
    for (let i = 0; i < w.length; i++) {
      const c = w[i], n = w[i + 1] || "";
      if (c === prevLetter && "rslmntdpbfvzc".includes(c)) continue; // dobradas valem uma vez
      prevLetter = c;
      if ("aeiouyhw".includes(c)) continue;
      if (c === "c" && n === "h") { out.push(6); i++; prevLetter = "h"; continue; }
      if (c === "l" && n === "h") { out.push(5); i++; prevLetter = "h"; continue; }
      if (c === "n" && n === "h") { out.push(2); i++; prevLetter = "h"; continue; }
      if (c === "q") { out.push(7); if (n === "u") { i++; prevLetter = "u"; } continue; }
      if (c === "g" && n === "u" && "ei".includes(w[i + 2] || "")) { out.push(7); i++; prevLetter = "u"; continue; }
      if (c === "c") { out.push("ei".includes(n) ? 0 : 7); continue; }
      if (c === "g") { out.push("ei".includes(n) ? 6 : 7); continue; }
      const map = { s: 0, z: 0, "ç": 0, t: 1, d: 1, n: 2, m: 3, r: 4, l: 5, j: 6, x: 6, k: 7, f: 8, v: 8, p: 9, b: 9 };
      if (c in map) out.push(map[c]);
    }
    return out.join("");
  }
  function drillMajor() {
    let round = 0, hits = 0, t0 = 0, num = "";
    App.modal(`<div class="ac-drill-box"><div class="between"><h3>Código fonético</h3><button class="icon-btn" data-x><i data-lucide="x"></i></button></div>
      <div class="ac-major-tab">${[["0", "s z ç"], ["1", "t d"], ["2", "n"], ["3", "m"], ["4", "r"], ["5", "l"], ["6", "j ch x"], ["7", "k q c g"], ["8", "f v"], ["9", "p b"]].map(([d, l]) => `<span><b>${d}</b>${l}</span>`).join("")}</div>
      <div class="f-big" data-num></div><input class="f-in" data-w autocomplete="off" placeholder="digite uma palavra"><p class="muted" data-fb>Vogais, h, w e y não contam. Ex.: 32 → mina, mono, Nemo não (23).</p>
      <div class="row" style="gap:8px;justify-content:center"><button class="btn" data-skip>Pular</button><button class="g-btn g-btn-go" data-ok>Conferir</button></div></div>`, (m, close) => {
      m.classList.add("is-sheet");
      const nb = m.querySelector("[data-num]"), inp = m.querySelector("[data-w]"), fb = m.querySelector("[data-fb]");
      const next = () => { round++; num = U.pad(Math.floor(Math.random() * 100)); nb.textContent = num; inp.value = ""; inp.focus(); t0 = Date.now(); };
      const end = () => { close(); if (round > 1) finish("major", hits / Math.max(1, round - 1), `Código fonético: ${hits} acertos`, "major", hits); };
      m.querySelector("[data-x]").onclick = end;
      m.querySelector("[data-skip]").onclick = () => { fb.textContent = `Pulado. Ideias para ${num}: pense em ${num.split("").map(d => ({ 0: "s/z", 1: "t/d", 2: "n", 3: "m", 4: "r", 5: "l", 6: "j/ch", 7: "k/g", 8: "f/v", 9: "p/b" })[d]).join(" + ")}.`; next(); };
      const check = () => {
        const w = inp.value.trim(); if (!w) return;
        const code = major(w), ok = code === num, secs = ((Date.now() - t0) / 1000).toFixed(1);
        if (ok) hits++;
        fb.innerHTML = ok ? `✓ <b>${esc(w)}</b> = ${num} em ${secs} s` : `✗ <b>${esc(w)}</b> vale <b>${code || "—"}</b>, não ${num}`;
        try { Quest.feedHit(ok, "Código fonético"); } catch (e) {}
        if (ok) next();
      };
      m.querySelector("[data-ok]").onclick = check;
      inp.onkeydown = e => { if (e.key === "Enter") check(); };
      next();
    });
  }

  return { TECHS, MASTERS, TIPS, CATS, TAGS, tech, finisher, suggest, open, drill, daily, tipOf, major, randomFace };
})();
