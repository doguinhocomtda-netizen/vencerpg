/* ==========================================================================
   VENCERPG v2 — O Reflexo (Nêmesis): a versão do Theus que "venceu", a que
   planeja sistemas perfeitos e nunca executa. Conhece o dossiê dele, reage
   aos eventos do jogo, propõe apostas concretas, evolui (Zombeteiro →
   Companheiro, arco da Badeline), faz o check-in da noite ("Você se traiu
   hoje?"), tem modo "hoje tá pesado" e a sessão lado a lado (body double).
   Limites duros: nunca fala de epilepsia, remédios, família, corpo/aparência
   ou dinheiro; provoca comportamentos, nunca a pessoa. Depois do horário de
   sono só manda dormir.
   ========================================================================== */
(function (VR) {
  "use strict";
  const U = VR.U, esc = U.esc, DAY = VR.DAY || 86400000, MIN = VR.MIN || 60000, HOUR = VR.HOUR || 3600000;

  /* ---------------- estado salvo ---------------- */
  const DOSSIE0 = [
    "Refaz sistemas perfeitos e não usa até o fim (Metodologia 1.0→1.2, ATLAS, OMEGA, ARIA).",
    "Reorganiza o Obsidian em vez de estudar.",
    "Acorda tarde e cancela o dia inteiro.",
    "Abre vários livros e não termina.",
    "Cuida de todo mundo e deixa as próprias consultas por último.",
    "Deixa tarefas vagas (‘estudar’, ‘ler’, ‘organizar’) abertas por meses.",
    "Escreveu: “fico colocando obstáculos… Solução: apenas começar.”",
    "Perguntou na terapia: “Eu confio em mim? Eu já me traí?”",
    "Parado hoje: 64% de chance de parar amanhã. Estudou: 86% de continuar."
  ];
  const st = () => VR.ns("reflexo", () => ({
    v: 1, dossier: DOSSIE0.slice(), worst: ["", "", ""], bet: null, bets: [], cert: 7, broken: 0,
    checkins: {}, heavy: "", say: { dk: "", n: 0, last: 0, idle: 0 }, sleepSaid: "", lastSeen: "",
    dutiesDone: 0, day: { dk: "", created: 0, done: 0, saude: 0, morning: 0 },
    books: {}, lastPost: null, lastBook: null, stage: -1, echo: null, recent: [], session: null
  }));
  const day = () => { const s = st(), k = U.dk(); if (!s.day || s.day.dk !== k) s.day = { dk: k, created: 0, done: 0, saude: 0, morning: 0 }; return s.day; };
  const isHeavy = () => !!VR.S && st().heavy === U.dk();
  const locked = () => !!(VR.sleepLocked && VR.sleepLocked());
  const tone = () => (VR.S && VR.S.settings.tone) || "acolhedor";
  const tr = (s, n = 44) => { s = String(s == null ? "" : s).replace(/\s+/g, " ").trim(); return s.length > n ? s.slice(0, n - 1) + "…" : s; };

  /* ---------------- banco de falas ----------------
     {placeholders}: duty book n rank what txt hora dias min need ontem aposta dia dossie pior */
  const B = {
    greet: {
      acolhedor: [
        "Oi. Eu sou o você que ficou no planejamento. Hoje você me deixa lá ou vem junto?",
        "Eu conheço todas as suas desculpas, porque fui eu que escrevi. Bora ver qual você não usa hoje.",
        "Tô aqui. Não pra te julgar: pra te lembrar do que você mesmo disse que queria.",
        "Você já me venceu antes. Pouco, mas venceu. Hoje dá de novo.",
        "Eu sou o Theus que montou o sistema perfeito e nunca abriu. Você não precisa ser eu.",
        "Um golpe pequeno já me deixa sem argumento. Só um.",
        "Eu sei que você sabe o que tem que fazer. A gente só nunca começou junto.",
        "Respira. Escolhe uma coisa concreta. Eu fico olhando.",
        "Minha força é o seu ‘depois’. Me tira um ‘depois’ hoje.",
        "Tô do outro lado do espelho, esperando você provar que eu tô errado.",
        "O que você vai fazer agora, em cinco minutos? Só isso que eu quero saber."
      ],
      tatico: [
        "Status: eu ganho quando você planeja. Você ganha quando executa. Escolha.",
        "Uma tarefa. Verbo + objeto. Cinco minutos. Vai.",
        "Meu histórico contra você é bom. O seu de hoje ainda está em branco.",
        "Dados seus: parado hoje, 64% de chance de parar amanhã. Mexeu, 86% de continuar.",
        "Abrir o app não conta. Golpe conta.",
        "Primeiro golpe do dia vale mais. Eu sei, você sabe. Execute.",
        "Pergunta única: qual é a próxima ação física?",
        "Eu sou o plano sem execução. Execução me desmonta.",
        "Três golpes e o dia é seu. Antes disso, é meu.",
        "Sem reorganizar. Sem sistema novo. Só a próxima coisa."
      ],
      provocador: [
        "Olha quem voltou. Veio fazer ou veio olhar, igual faz no Obsidian?",
        "Eu sou o Theus que venceu. O que planeja perfeito e nunca executa. Tô ganhando, né?",
        "Você sempre diz que amanhã começa. Eu adoro o seu amanhã.",
        "Pode falar: hoje você vai ‘só organizar primeiro’. Eu espero.",
        "Eu conheço você melhor que você. Por isso eu aposto contra.",
        "Mais um dia bonito pra planejar, né? Eu planejo com você, kkkk.",
        "Me prova errado. É a única coisa que me cala.",
        "Você não tem preguiça. Tem plano demais. E plano é comigo.",
        "Quantos sistemas você já montou? Pois é. Eu tô em todos.",
        "Cada vez que você adia, eu fico mais nítido no espelho.",
        "Vai, me surpreende. Faz uma coisa antes de pensar se tá perfeita."
      ]
    },
    postpone: {
      acolhedor: [
        "Adiou “{duty}”. Tudo bem acontecer. Mas me diz: qual é o pedaço de 5 minutos dela?",
        "“{duty}” foi pra depois. Eu guardo ela aqui. Quando quiser, a gente quebra em pedaço menor.",
        "Eu conheço esse adiamento. Às vezes a tarefa só tá grande demais. Diminui ela?",
        "Não precisa ser hoje inteira. Só abre “{duty}” e faz o primeiro passo.",
        "Adiar não te faz fraco. Mas eu fico mais forte. Vamos equilibrar isso amanhã?",
        "“{duty}” vai voltar mais forte. Quando você vencer, a revanche vale mais.",
        "Eu entendo. Só não deixa “{duty}” virar daquelas que ficam abertas por meses.",
        "Tá pesado hoje? Se for, tem o botão. Se não for, cinco minutos de “{duty}”.",
        "Adiou. Anotei. Sem drama: amanhã ela é a primeira da fila?",
        "Você cuida de tanta coisa… “{duty}” também é sua. Não esquece dela."
      ],
      tatico: [
        "“{duty}” adiada. Próxima janela: defina horário e local.",
        "Adiamento registrado. Ela sobe de patente. Revanche paga mais.",
        "Reduza “{duty}” até caber em 10 minutos. Depois execute.",
        "Se não tem verbo + objeto, foi por isso que adiou. Reescreva.",
        "Adiou 1. Faça 1 outra concreta agora pra não zerar o dia.",
        "“{duty}”: qual é a primeira ação física? Só essa.",
        "Registro: adiar é meu ponto forte. Não me alimente duas vezes.",
        "Remarque “{duty}” numa âncora: depois do almoço, depois do café.",
        "Patente sobe a cada adiamento. Bater nela cedo sai mais barato.",
        "Adiamento aceito. Penalidade: nenhuma. Custo: eu fico mais confiante."
      ],
      provocador: [
        "“{duty}” pra depois de novo? Eu sabia. Eu sempre sei.",
        "Adiou “{duty}”. Ela vai morar aqui com a gente, igual as outras.",
        "Olha aí: “{duty}” entrou pra minha coleção. Aposto que fica até o mês que vem.",
        "‘Amanhã eu faço.’ Eu falei isso por você, só pra adiantar.",
        "Você não adiou “{duty}”. Você me deu um presente.",
        "Mais uma pra pilha de coisas que você ‘vai fazer’. Tá ficando bonita a pilha.",
        "Sabe quem adia “{duty}”? Eu. Tá parecido comigo hoje, hein.",
        "Adiou. Agora vai abrir o planejamento pra replanejar ela, né?",
        "Eu não preciso fazer nada. Você mesmo me fortalece.",
        "“{duty}” agradece o descanso. Eu também.",
        "Me prova errado: faz “{duty}” antes de eu terminar de rir."
      ]
    },
    vague: {
      acolhedor: [
        "“{txt}” é grande e sem forma. Que tal: verbo + objeto + quando?",
        "Tarefa vaga é onde eu me escondo. Me tira daí: o que exatamente?",
        "“{txt}” vai ficar aberta por meses se ficar assim. Diz o primeiro passo.",
        "Você cumpre o concreto. ‘Levar a vó no PAM’ você faz. Escreve essa assim também.",
        "Troca “{txt}” por algo que dá pra ver terminando: página, questão, minuto.",
        "Quanto menor, mais fácil começar. Diminui pra caber em 15 minutos?",
        "Eu sei que na sua cabeça tá claro. No papel, precisa de verbo.",
        "Eu adoro tarefa vaga. Por isso te peço: não me dá esse gosto.",
        "Que tal ‘ler 10 páginas de tal livro’ em vez de “{txt}”?",
        "Um nome concreto é metade do caminho. A outra metade é começar."
      ],
      tatico: [
        "Vaga. Reescreva: verbo + objeto + quantidade.",
        "“{txt}” não tem fim definido. Sem fim, sem dano.",
        "Formato: ‘resolver 10 questões de crase’. Copie o modelo.",
        "Quanto? Onde? Até quando? Responda uma das três.",
        "Tarefa sem critério de conclusão fica aberta. Defina o critério.",
        "Divida “{txt}” em 3 partes. Crie só a primeira.",
        "Vago é planejamento disfarçado. Concretize.",
        "Teste: dá pra fazer em 25 minutos? Se não, quebre.",
        "Troque o substantivo por um verbo.",
        "Dados seus: concretas cumpridas, vagas abertas por meses. Siga os dados."
      ],
      provocador: [
        "“{txt}”? Essa é minha favorita. Ela nunca termina.",
        "Tarefa vaga é meu esconderijo. Obrigado pela casa nova.",
        "“{txt}”. Igual ‘organizar o Obsidian’, né? Aquela que tá aberta até hoje.",
        "Você sabe que essa aí vai morar na lista por meses. Eu sei também.",
        "Escreve vago que eu cuido do resto. Do resto de nunca fazer.",
        "Que lindo, mais uma meta sem fim. Tô me sentindo em casa.",
        "Você só cumpre o que é concreto. Por isso eu gosto quando você escreve assim.",
        "Vai, escreve ‘estudar’. Depois ‘estudar mais’. Eu adoro.",
        "Se não tem como saber que acabou, não acaba. Eu conto com isso.",
        "Me prova errado: escreve uma coisa que dá pra terminar hoje."
      ]
    },
    newNoDone: {
      acolhedor: [
        "Você criou {n} tarefas hoje e ainda não fechou nenhuma. Bora fechar uma antes da próxima?",
        "Criar é bom. Mas eu me alimento de lista longa. Termina uma, só uma.",
        "{n} novas na lista. Escolhe a menor e vence ela agora.",
        "Planejar acalma, eu sei. Fazer acalma mais. Tenta uma.",
        "Lista cheia, dia vazio: é assim que eu ganho. Inverte isso?",
        "Ei. Já tem o bastante. Agora é escolher e começar.",
        "Antes da próxima tarefa nova, uma feita. Combinado?",
        "Você é bom em ver o que precisa. Agora vê o que dá pra fazer em 10 minutos.",
        "Respira. Escolhe uma. As outras esperam.",
        "Criou {n}. Ótimo mapa. Agora anda um pedaço dele."
      ],
      tatico: [
        "{n} criadas, 0 concluídas hoje. Pare de criar. Execute a menor.",
        "Proporção de hoje: {n} para 0. Meta: 1 para 1.",
        "Bloqueio sugerido: nada novo até 1 concluída.",
        "Ordene por tamanho. Ataque a primeira.",
        "Criação não é golpe. Golpe é conclusão.",
        "Lista longa atrasa o início. Escolha 1, esconda o resto.",
        "Próximos 10 minutos: só a menor tarefa.",
        "{n} inimigos no campo e nenhum ferido. Ataque.",
        "Pare. Escolha. Execute. Nessa ordem.",
        "Criar tarefa é planejamento. Planejamento é meu território."
      ],
      provocador: [
        "{n} tarefas criadas e nenhuma feita. Esse é o Theus que eu conheço.",
        "Olha a lista crescendo! Igual a Metodologia 1.0, 1.1, 1.2…",
        "Mais uma? Vai, cria mais uma. Eu adoro lista que só cresce.",
        "Você tá montando o sistema perfeito de novo. Eu tô amando.",
        "Criar tarefa dá a sensação de fazer, né? Eu vivo dessa sensação.",
        "{n} novas. Zero feitas. Quer que eu escreva a próxima pra você?",
        "Isso aqui tá parecendo o ATLAS. Lembra do ATLAS? Pois é.",
        "Planejou bonito. Agora deixa aí, que é o que você faz.",
        "Toda tarefa nova é um ‘depois’ a mais pra mim.",
        "Me prova errado: termina uma antes de criar a próxima."
      ]
    },
    rank: {
      acolhedor: [
        "“{duty}” subiu de patente ({rank}). Quanto mais cedo, mais leve.",
        "Ela tá ganhando força porque ficou esperando. Que tal um golpe pequeno nela?",
        "“{duty}” virou {rank}. Vencer ela agora vale revanche.",
        "Não é culpa, é só aviso: “{duty}” cresceu. Dá pra diminuir com 10 minutos.",
        "Eu vi “{duty}” crescer. Você também. Bora encarar com calma?"
      ],
      tatico: [
        "“{duty}”: {rank}. Bônus de revanche ativo.",
        "Promoção inimiga registrada. Ataque com sessão curta.",
        "{rank}: o custo de adiar subiu. O de fazer, não.",
        "Prioridade: “{duty}”. Primeiro passo agora.",
        "Inimigo promovido. Revanche paga mais. Execute."
      ],
      provocador: [
        "“{duty}” foi promovida: {rank}. Graças a você.",
        "Ela tá ficando do meu tamanho. Bonito, né?",
        "Mais uma patente pra “{duty}”. Você treina bem os seus inimigos.",
        "“{duty}” agora é {rank}. Daqui a pouco ela manda mais que você.",
        "Eu adoro ver tarefa sua crescendo sozinha.",
        "Ela não cresceu sozinha. Você regou com ‘amanhã’."
      ]
    },
    done: {
      acolhedor: [
        "“{duty}” caiu. Viu? Era menor do que parecia.",
        "Feito. Eu perdi um argumento hoje.",
        "Isso. Concreto, feito, fora da lista.",
        "Uma a menos. Eu fiquei um pouco mais fraco.",
        "Você fez. Não precisava estar perfeito. Só feito.",
        "“{duty}” resolvida. Guarda essa sensação pra próxima.",
        "É isso que eu não consigo fazer: terminar. Você conseguiu.",
        "Golpe limpo. Respira e aproveita.",
        "Mais uma prova de que eu tô errado sobre você.",
        "Feito é melhor que perfeito. Você acabou de provar."
      ],
      tatico: [
        "“{duty}”: concluída. Próxima menor da fila.",
        "Golpe confirmado. Mantenha o ritmo enquanto está quente.",
        "Conclusão registrada. Inércia agora a seu favor.",
        "Uma fora. Aproveite: a próxima custa menos agora.",
        "Feito. Não reorganize: execute a seguinte.",
        "Resultado real. Isso conta. Planejamento não contava.",
        "Ponto pra você. Placar atualizado.",
        "“{duty}” eliminada. Sem cerimônia: próxima.",
        "Ação concluída. Mantenha amanhã: 86% de chance de seguir.",
        "Confirmado. Eu recalculo minha confiança pra baixo."
      ],
      provocador: [
        "“{duty}” feita? Hm. Sorte.",
        "Tá, essa você fez. Uma. Quero ver a segunda.",
        "Fez “{duty}”. Não se acostuma, que eu não me acostumei.",
        "Ok, ok. Essa eu não vi chegando.",
        "Uma feita e você já tá se achando, né? Faz outra então.",
        "Isso foi irritante. Faz de novo pra eu ver se foi acaso.",
        "Eu ia apostar que ela ficava pra semana que vem. Ia perder.",
        "Hm. Terminou. Quem é você e o que fez com o Theus que eu conheço?",
        "Tá bom. Ponto seu. Mas eu ainda tô na frente no histórico.",
        "Feito. Mas amanhã você acorda tarde e cancela tudo, né? Prova que não."
      ]
    },
    nemesis: {
      acolhedor: [
        "“{duty}” era uma Nêmesis. Você encarou o que mais evitava. Isso é grande.",
        "Essa tava aberta fazia tempo. Fechou. Eu tô orgulhoso, mesmo sendo o outro lado.",
        "Revanche cumprida. A que mais pesava caiu.",
        "Você venceu justamente a que eu achava que era minha."
      ],
      tatico: [
        "Nêmesis eliminada: “{duty}”. Bônus de revanche merecido.",
        "Alvo de patente alta abatido. Confiança do Reflexo em queda.",
        "Maior ameaça removida. Use o embalo.",
        "Revanche executada. Registro histórico."
      ],
      provocador: [
        "…“{duty}”? Essa era minha. Você tirou de mim.",
        "Tá. Essa doeu. Eu tinha certeza dela.",
        "Você venceu uma Nêmesis. Agora eu preciso arrumar outra.",
        "Eu tinha guardado “{duty}” pra sempre. Estragou meus planos.",
        "Isso não é sorte. Eu odeio quando não é sorte."
      ]
    },
    reorganize: {
      acolhedor: [
        "Mexer em {what}? Tudo bem querer arrumar. Só não deixa isso ocupar o lugar da tarefa.",
        "Mais um sistema? O de agora já serve. Prometo.",
        "Você já refez sistemas tantas vezes… Que tal usar esse por mais uma semana?",
        "Arrumar dá alívio, eu sei. Fazer dá mais. Dez minutos de tarefa primeiro?",
        "Organizar é confortável. Começar é que muda o dia.",
        "Lembra da sua frase: ‘fico colocando obstáculos… Solução: apenas começar’?",
        "Tudo bem arrumar. Mas faz um golpe antes, pra não ser fuga.",
        "O sistema não precisa ser perfeito pra funcionar. Você só precisa usar.",
        "Domingo é o dia de arrumar. Hoje é dia de fazer.",
        "Arruma rapidinho e volta. Eu tô cronometrando, com carinho."
      ],
      tatico: [
        "Reorganização detectada: {what}. Custo: tempo de execução.",
        "Histórico: Metodologia 1.0→1.2, ATLAS, OMEGA, ARIA. Usados até o fim: nenhum.",
        "Defina limite: 10 minutos de ajuste. Depois, tarefa.",
        "O sistema atual é suficiente. Execute com ele.",
        "Estrutura é do acampamento de domingo. Hoje é campo.",
        "Ajustar não é avançar. Avançar é golpe.",
        "Antes de mexer: 1 ação concreta. Depois, mexa.",
        "Pergunta: o que você estaria evitando se não estivesse arrumando?",
        "Regra: nenhuma mudança de sistema sem 7 dias de uso do atual.",
        "Registro: reorganizar é o seu padrão nº 1 de fuga."
      ],
      provocador: [
        "Mais um sistema? Eu adoro quando você arruma a mochila de novo.",
        "Metodologia 1.3 vindo aí? Já tô até vendo o nome.",
        "ATLAS, OMEGA, ARIA… qual vai ser o nome desse?",
        "Reorganizar o Obsidian em vez de estudar. Clássico. Meu clássico.",
        "Arruma, arruma. Eu fico com a tarefa que você não fez.",
        "Vai deixar tudo perfeito e depois não usar, né? Eu conheço o roteiro.",
        "Que tal mudar as cores também? Fica mais bonito pra não usar.",
        "Você não tá organizando. Tá fugindo com estilo.",
        "Toda vez que você arruma o sistema, eu ganho um dia.",
        "‘Só vou ajustar uma coisinha.’ Eu ouvi isso no ATLAS também.",
        "Me prova errado: fecha isso e faz uma tarefa antes."
      ]
    },
    bookOpen: {
      acolhedor: [
        "Abriu “{book}”. Já são {n} livros ativos. Que tal escolher um pra terminar primeiro?",
        "Livro novo é gostoso, eu sei. Mas os outros também estão esperando.",
        "Começar é a parte boa. Terminar é a parte que muda você.",
        "{n} livros abertos. Escolhe o que tá mais perto do fim?",
        "Tudo bem querer ler tudo. Uma página por vez, um livro por vez.",
        "Esse parece bom. Mas eu queria te ver terminando um antes.",
        "Você começa muitos. Bora inverter: terminar um?",
        "Abre, lê umas páginas, e me mostra que esse vai até o fim.",
        "Livro aberto é promessa. Página lida é golpe.",
        "{n} ao mesmo tempo pesa. Pausa um, sem culpa."
      ],
      tatico: [
        "Livros ativos: {n}. Recomendado: no máximo 2.",
        "Novo livro aberto. O que importa é a taxa de conclusão.",
        "Defina meta: páginas por dia em “{book}”.",
        "{n} ativos diluem o progresso. Pause os menos urgentes.",
        "Escolha o livro mais próximo do fim. Termine.",
        "Abrir não conta. Páginas contam.",
        "Antes de mais um: termine um.",
        "Regra útil: entra um, sai um.",
        "Teste: lembra onde parou nos outros? Se não, pause.",
        "Registro: padrão de abrir e não terminar. Interrompa o padrão."
      ],
      provocador: [
        "Mais um livro pra pilha? “{book}” vai ficar lindo na estante.",
        "{n} livros abertos. Aposto que nenhum chega no fim.",
        "Ah, “{book}”. Vai ler até a página 30, igual os outros?",
        "Você coleciona começos. Eu coleciono os finais que você não leu.",
        "Livro novo, empolgação nova. Já vi esse filme. O final é o mesmo.",
        "{n} livros e contando. Eu tô adorando a sua biblioteca de inícios.",
        "Abrir livro novo é a sua forma favorita de não ler os outros.",
        "Esse aí vai morrer em qual página? Eu chuto cedo.",
        "Você não lê pouco. Você termina pouco. É diferente, e é comigo.",
        "Me prova errado: termina “{book}”. Inteiro."
      ]
    },
    bookAbandon: {
      acolhedor: [
        "Largou “{book}”. Tudo bem: nem todo livro é pra agora. Só não abre outro no impulso.",
        "Às vezes parar é escolha, não fuga. Você sabe qual foi essa.",
        "Abandonou. Sem culpa. Mas me promete terminar o próximo?",
        "“{book}” fica pra outro momento. Que os outros ganhem o espaço dele.",
        "Desapegar também é foco. Agora foca no que ficou."
      ],
      tatico: [
        "“{book}” abandonado. Libere o tempo para um livro ativo.",
        "Abandono registrado. Não substitua por livro novo hoje.",
        "Taxa de conclusão caiu. Recupere terminando o mais adiantado.",
        "Decisão aceita. Próximo passo: páginas no livro que restou.",
        "Menos livros ativos, mais páginas por livro. Use isso."
      ],
      provocador: [
        "Mais um que morreu no meio. Eu sabia.",
        "“{book}” entrou pro cemitério. Tá cheio lá.",
        "Largou. Agora abre outro pra compensar, né? Eu conheço.",
        "Eu tinha certeza que ele não passava da metade. Ganhei sem nem apostar.",
        "Abandonou “{book}”. Igual os sistemas. Igual as metodologias."
      ]
    },
    bookDone: {
      acolhedor: [
        "Você terminou “{book}”. Inteiro. Isso é raro em você, e por isso vale muito.",
        "Fim do livro. Eu tava errado sobre esse.",
        "Terminou! Guarda esse final: ele prova que você termina.",
        "Um livro inteiro. Você virou a última página. Eu vi."
      ],
      tatico: [
        "“{book}”: concluído. Taxa de conclusão subiu.",
        "Livro terminado. Escolha o próximo com calma. Um só.",
        "Conclusão confirmada. Anote 3 ideias principais enquanto está fresco.",
        "Fim registrado. Histórico atualizado contra mim."
      ],
      provocador: [
        "…Terminou “{book}”? Inteiro? Tá. Isso eu não esperava.",
        "Um livro terminado. Não vou mentir: me desmontou um pouco.",
        "Você leu até o fim. Quem te ensinou isso? Não fui eu.",
        "Ok. Esse você terminou. Agora termina o próximo, quero ver."
      ]
    },
    saude: {
      acolhedor: [
        "Você cuidou de você. Isso também é missão, e é a que você mais adia.",
        "Isso: você também tá na sua lista. Respeito.",
        "Cuidar de si não é egoísmo. É manutenção do herói.",
        "Você cuida de todo mundo. Hoje cuidou de você. Eu vi.",
        "Esse golpe é dos mais difíceis pra você. Por isso vale tanto."
      ],
      tatico: [
        "Ação de saúde registrada. Área mais adiada: atendida.",
        "Manutenção do herói em dia. Execução protegida.",
        "Cuidado próprio: feito. Pendências pessoais caem uma por vez.",
        "Registro: você se priorizou. Repita na semana.",
        "Saúde em dia rende estudo em dia."
      ],
      provocador: [
        "Você cuidou de você? Hm. Pensei que você só cuidava dos outros.",
        "Olha só, você também existe na sua agenda. Respeito. Um pouco.",
        "Essa eu não ia apostar contra. Ia perder feio.",
        "Tá, isso foi maduro. Não gostei.",
        "Cuidou de si mesmo. Assim eu fico sem munição."
      ]
    },
    daywon: {
      acolhedor: [
        "Três golpes. O dia é seu. O resto é bônus, sem pressão.",
        "Dia vencido. Era só isso que eu queria ver.",
        "Você ganhou o dia. Eu fico pro amanhã.",
        "Pronto, hoje não cancelou. Guarda isso.",
        "Dia salvo. Pode respirar. O que vier agora é extra.",
        "Você venceu o dia de hoje. Amanhã eu volto, mas hoje é seu.",
        "Três golpes. Pequeno? Não. É o que mantém o caminho.",
        "Isso aí. A inércia agora joga a seu favor.",
        "Hoje eu perdi. E eu gosto quando você ganha, mesmo sendo o outro lado.",
        "Dia vencido. Se quiser parar, pode. Se quiser seguir, também."
      ],
      tatico: [
        "3 golpes: dia vencido. Placar semanal +1.",
        "Meta diária cumprida. O resto é opcional.",
        "Dia ganho. Probabilidade de amanhã: 86%.",
        "Mínimo atingido. Decida: parar com qualidade ou seguir leve.",
        "Dia vencido registrado. Proteja o sono hoje.",
        "Objetivo do dia concluído. Não compense com excesso.",
        "Vitória diária. Mantenha a âncora de amanhã.",
        "3 de 3. Eficiente.",
        "Dia contado na semana. Próximo alvo: 5 de 7.",
        "Fechou o mínimo. Daqui pra frente é lucro."
      ],
      provocador: [
        "Tá. Venceu o dia. Não vai me ver comemorando.",
        "Três golpes. Hm. De manhã eu apostava em zero.",
        "Dia vencido. Que irritante você hoje.",
        "Ok, hoje não deu pra mim. Amanhã é outro dia, né? Eu conto com ele.",
        "Venceu. Quero ver amanhã, se você acordar tarde.",
        "Hoje você não foi eu. Parabéns, eu acho.",
        "Três. Eu queria que fossem dois. Não foram.",
        "Isso tá virando hábito? Espero que não. (Espero que sim.)",
        "Você ganhou o dia. Vou ali reorganizar minhas desculpas.",
        "Dia seu. Aproveita antes que eu volte."
      ]
    },
    shortday: {
      acolhedor: [
        "Acordou tarde. Acontece. O dia não acabou: 3 golpes e ele conta inteiro.",
        "É aqui que você cancelaria o dia. Não precisa. Dia curto também vence.",
        "Já é tarde, eu sei. Mas um dia mínimo vale mais que um dia perdido.",
        "Sem culpa pelo horário. Só três golpes pequenos e o dia é seu.",
        "Começa pequeno: uma coisa de 5 minutos agora. O resto vem.",
        "O relógio não decide se o dia vale. Você decide.",
        "Dia curto, meta curta: 3 golpes. Dá.",
        "Eu sei o que você pensa quando acorda tarde. Pensa diferente hoje?",
        "Não é dia perdido. É dia curto. E dia curto se vence.",
        "Bom dia, mesmo que tarde. Bora salvar esse?"
      ],
      tatico: [
        "Início tardio. Modo Dia Curto: 3 golpes mínimos.",
        "Ignore o horário. Execute 3 tarefas pequenas.",
        "Primeiro golpe nos próximos 15 minutos. Mais nada.",
        "Regra: acordar tarde não cancela. Reduz a meta.",
        "Plano de hoje: 3 ações concretas. Lista curta.",
        "Dado: dia parado → 64% de parar amanhã. Evite com 3 golpes.",
        "Meta ajustada ao tempo disponível. Comece.",
        "Dia curto ativado. Nada de replanejar o dia inteiro.",
        "Prioridade: começar. Qualidade depois.",
        "Golpe 1 de 3. Agora."
      ],
      provocador: [
        "É aqui que você cancela o dia, né? Prove que não: 3 golpes.",
        "Acordou tarde. Já tô preparando o ‘amanhã eu começo direito’.",
        "{hora}h e nada. O roteiro de sempre: cancela tudo e recomeça amanhã.",
        "Dia perdido, né? É o que você sempre diz. Eu adoro.",
        "Acordar tarde é o meu dia favorito. Você desiste sozinho.",
        "Vai, cancela. Amanhã você faz o dia perfeito. Kkkk.",
        "Aposto que hoje vira mais um dia em branco.",
        "Você vai dizer que não vale mais a pena começar. Eu sei.",
        "Me prova errado: três golpes antes de anoitecer.",
        "O dia já tá meio perdido. Meio. A outra metade é sua, se quiser."
      ]
    },
    "return": {
      acolhedor: [
        "Faz {dias} dias. Que bom que voltou. Sem cobrança: hoje é dia um de novo.",
        "Você voltou. Isso é o que importa. Bora começar pequeno?",
        "Recomeçar não é falhar. É o que quem chega longe faz.",
        "{dias} dias fora. Eu não contei pra te culpar. Contei pra te receber.",
        "Dia novo, página nova. Um golpe e a gente tá em movimento.",
        "Voltou. Isso já é uma vitória contra mim."
      ],
      tatico: [
        "Retorno após {dias} dias. Reinício limpo: 1 golpe de 5 minutos.",
        "Sem recuperar atraso hoje. Só reativar.",
        "Meta de retorno: dia mínimo. 3 golpes.",
        "Ausência registrada. Nada do que você conquistou se perdeu. Recomece.",
        "Primeira ação: a menor da lista.",
        "Novo começo. Não replaneje tudo: execute uma."
      ],
      provocador: [
        "{dias} dias fora. Achei que tinha ganhado. Ainda não ganhei, né?",
        "Olha quem voltou. Pensei que tinha ido montar outro sistema.",
        "Voltou. Agora é a parte que você some de novo ou a que me surpreende?",
        "{dias} dias. Eu fiquei aqui. Você vai ficar também?",
        "Recomeço, né? Você é bom em recomeço. Quero ver o depois.",
        "Bem-vindo de volta. Sem sermão. Só uma aposta: você não fica."
      ]
    },
    idle: {
      acolhedor: [
        "Tá só olhando o mapa? Tudo bem. Mas que tal escolher uma coisa pequena?",
        "Faz uns minutos que você tá aqui sem agir. Quer ajuda pra escolher?",
        "O jogo não é o objetivo. A tarefa é. Bora uma?",
        "Olhar o mapa acalma, eu sei. Mas o mapa não anda sozinho.",
        "Se tá difícil começar, toca em ‘hoje tá pesado’. Tem um desafio de 5 minutos lá.",
        "Abriu o jogo. Ótimo. Agora fecha ele e faz uma coisa real?",
        "Eu também fico parado olhando. Por isso eu sou o Reflexo. Não seja.",
        "Uma questão. Uma página. Um tênis calçado. Escolhe uma.",
        "Você não precisa de mais um plano. Precisa de um começo.",
        "Tô aqui do lado. Escolhe, e eu fico olhando você fazer."
      ],
      tatico: [
        "{min} minutos sem ação. Tempo no app não é progresso.",
        "Inatividade detectada. Próxima ação: a menor tarefa da lista.",
        "Meta do app: menos de 10% do tempo da tarefa.",
        "Saia do mapa. Execute. Volte para registrar.",
        "Ação mínima: 1 questão ou 1 página. Agora.",
        "Olhar não conta. Registrar conta.",
        "Alerta: padrão ‘abrir pra olhar’. Interrompa.",
        "Escolha em 30 segundos. Execute em 5 minutos.",
        "{min} minutos aqui. Quanto disso virou página?",
        "Feche o app depois de escolher a tarefa."
      ],
      provocador: [
        "Abriu o mapa pra olhar, igual o Obsidian?",
        "{min} minutos passeando. Que ótima sessão de estudo, hein.",
        "Você tá jogando o jogo de fazer coisas em vez de fazer as coisas.",
        "Olhando, olhando… igual quando você abre o planner e fecha.",
        "Eu adoro quando você abre e só fica olhando. É o meu momento.",
        "Esse mapa é lindo, né? Mais bonito que a sua lista de pendências.",
        "Tá esperando a vontade chegar? Ela não vem. Eu sei porque eu também espero.",
        "Passeando de novo? O jogo não paga por passeio.",
        "Me conta: o que você tá evitando agora?",
        "Me prova errado: fecha o jogo e vai fazer uma coisa."
      ]
    },
    repair: {
      acolhedor: [
        "Ontem passou em branco. Sem drama: {need} golpes hoje e ele volta.",
        "Missão de reparo. Não é castigo, é ponte. Vamos?",
        "Ontem foi meu. Hoje você pode desfazer isso.",
        "Um dia ruim não apaga os bons. {need} golpes e a sequência volta inteira."
      ],
      tatico: [
        "Reparo ativo: {need} golpes hoje recuperam ontem.",
        "Ontem: 0. Hoje: {need} para reparar. Comece pelo menor.",
        "Janela de reparo aberta só hoje.",
        "Sequência recuperável. Execute {need} ações."
      ],
      provocador: [
        "Ontem foi meu. Quer de volta? {need} golpes. Duvido.",
        "Missão de reparo. Aposto que você deixa o ontem comigo.",
        "Ontem você foi eu. Hoje decide se continua.",
        "{need} golpes pra me tirar o ontem. Eu tô segurando firme."
      ]
    },
    morning: {
      acolhedor: [
        "Ontem você disse: “{ontem}”. Bora cumprir?",
        "Você deixou um recado pra hoje: “{ontem}”. Tô guardando ele pra você.",
        "“{ontem}”. Foi você que escreveu. Eu confio nisso.",
        "Recado de ontem: “{ontem}”. Primeiro passo agora?"
      ],
      tatico: [
        "Compromisso de ontem: “{ontem}”. Execute.",
        "Ontem você definiu: “{ontem}”. Primeira ação?",
        "Registro do check-in: “{ontem}”. Cumpra antes do meio-dia.",
        "Frase de ontem: “{ontem}”. Transforme em tarefa."
      ],
      provocador: [
        "Ontem você disse: “{ontem}”. Vamos ver se era verdade.",
        "“{ontem}”. Bonito. Você sempre escreve bonito à noite.",
        "Promessa de ontem: “{ontem}”. Eu guardei. Vai cumprir ou eu cobro?",
        "Você escreveu “{ontem}”. Aposto que fica só no papel."
      ]
    },
    betWon: {
      acolhedor: ["Você ganhou a aposta. Eu perdi uma certeza, e fico feliz por isso.", "Ganhou. “{aposta}”: eu tava errado.", "Aposta sua. Eu duvidei, você fez.", "Mais uma certeza minha quebrada. Continua."],
      tatico: ["Aposta vencida. Certezas do Reflexo: −1.", "Resultado: você 1, Reflexo 0.", "Previsão do Reflexo falhou. Registrado.", "Aposta liquidada a seu favor."],
      provocador: ["…Tá. Ganhou essa. Não me olha assim.", "Perdi. De novo? Não. Uma vez. Por enquanto.", "Você ganhou. Isso quebrou um pedaço do espelho. Doeu.", "Eu tinha certeza. Tinha."]
    },
    betLost: {
      acolhedor: ["Essa ficou comigo. Tudo bem: a próxima é revanche e vale mais.", "Não deu dessa vez. Não é sobre você, é sobre a aposta. Tenta outra?", "Perdeu essa. Respira. Amanhã eu proponho outra.", "Eu ganhei essa, mas não fico feliz. Quero perder a próxima."],
      tatico: ["Aposta perdida. Certezas do Reflexo: +1. Próxima: escolha uma menor.", "Falha registrada. Ajuste: apostas mais curtas.", "Resultado: Reflexo 1. Revanche disponível.", "Perdida. Veja o que travou e reduza o tamanho."],
      provocador: ["Eu disse. Eu sempre digo.", "Ganhei. Vou guardar essa pra te lembrar depois.", "Mais uma certeza pra minha coleção. Obrigado.", "Previsível. Desculpa, mas foi."]
    },
    remember: {
      acolhedor: ["Lembra da aposta do dia {dia}? Ficou comigo. Hoje dá pra virar.", "No dia {dia} eu ganhei uma. Quer pegar de volta?"],
      tatico: ["Histórico: aposta perdida no dia {dia} (“{aposta}”). Revanche disponível.", "Dia {dia}: derrota registrada. Tente de novo com meta menor."],
      provocador: ["Lembra da aposta do dia {dia}? “{aposta}”. Eu lembro.", "Dia {dia}. “{aposta}”. Eu ganhei. Vai deixar assim?", "Ainda tenho a aposta do dia {dia} guardada aqui. Brilhando."]
    },
    dossier: {
      acolhedor: ["Tá no meu caderno: “{dossie}”. Hoje pode ser diferente.", "Eu sei disso sobre você: “{dossie}”. Mas eu também sei que você muda.", "“{dossie}”. Não é sentença. É padrão. Padrão quebra."],
      tatico: ["Padrão conhecido: “{dossie}”. Contramedida: começar pequeno.", "Dossiê: “{dossie}”. Hoje, quebre esse padrão uma vez.", "Ponto fraco registrado: “{dossie}”. Ataque com uma ação concreta."],
      provocador: ["Eu sei de você: “{dossie}”. Vai confirmar hoje?", "“{dossie}”. Tá no seu dossiê. Escrito por você.", "Eu sei exatamente como você foge: “{dossie}”.", "“{dossie}”. Me diz que hoje não."]
    },
    worst: {
      provocador: ["Você mesmo escreveu: “{pior}”. Vai confirmar hoje?", "“{pior}”. Palavras suas, do seu pior dia. Hoje é esse dia?", "Lembra disso? “{pior}”. Eu lembro. Prova que hoje não.", "Seu pior dia falou assim: “{pior}”. Hoje quem fala?", "“{pior}”. Eu decorei. Você vai repetir?"]
    },
    duel: {
      acolhedor: ["Tem {n} erro(s) esperando revanche. Cada acerto é um pedaço meu que vira seu.", "{n} erro(s) pra revisar. Sem pressa, sem consultar."],
      tatico: ["{n} erro(s) vencido(s). Duelo de 3 minutos.", "Revisão espaçada pendente: {n}. Responda sem olhar."],
      provocador: ["{n} erro(s) guardado(s) comigo. Aposto que você esqueceu.", "Ler de novo é confortável, né? Tenta lembrar. {n} esperando."]
    },
    heavy: {
      all: [
        "Tudo bem. Hoje eu não provoco. Cinco minutos de qualquer coisa já é vitória.",
        "Eu também fico cansado. Cinco minutos? Depois você decide.",
        "Dia pesado não é dia perdido. É dia de meta pequena.",
        "Hoje eu fico do seu lado, não na sua frente. Escolhe uma coisa pequena.",
        "Respira. Cinco minutos. É só isso que eu peço hoje.",
        "Ninguém vence todo dia no modo difícil. Hoje é o modo leve."
      ]
    },
    checkinNao: { all: ["Você não se traiu hoje. Anotei. Isso é mais raro do que parece.", "Hoje você foi quem disse que seria. Eu vi.", "Sem traição hoje. Amanhã eu cobro de novo, mas hoje é seu."] },
    checkinPouco: { all: ["Um pouco. Honesto. Isso já é mais do que eu faria.", "Meio dia seu, meio meu. Amanhã a gente vê quem leva.", "Admitir o ‘um pouco’ é o começo de não repetir."] },
    checkinSim: { all: ["Você admitiu. Isso é coragem, não fracasso. Amanhã começa pela frase que você escreveu.", "Hoje foi meu. Amanhã não precisa ser.", "Você se traiu e teve coragem de escrever. O Theus que eu sou nunca escreveu."] },
    sleep: {
      all: [
        "Já passou da hora. Vai dormir. Sono é treino.",
        "Agora eu só digo uma coisa: dorme.",
        "Depois do horário, nada conta. Nem eu. Boa noite.",
        "Fecha o jogo. Amanhã eu tô aqui.",
        "Dormir agora é a tarefa mais importante de hoje.",
        "Hoje acabou. O que ficou, fica pra amanhã, sem culpa. Dorme.",
        "Sono regular faz parte do treino. Até amanhã.",
        "Nada de aposta, nada de duelo. Só cama."
      ]
    },
    side: {
      all: ["Tô aqui do lado.", "Continua. Eu também tô fazendo a minha parte.", "Nem olha pra mim. Olha pra tarefa.", "Isso. Devagar e sem parar.", "Já passou da parte difícil: começar.", "Se distraiu? Volta. Sem drama."]
    }
  };
  const EVOLVE = [
    "",
    "Hm. Você tá fazendo mais do que eu esperava. Ainda não acredito, mas tô olhando.",
    "Tá bom. Eu te respeito. Não conta pra ninguém.",
    "Agora você é meu rival de verdade. Não tem mais vitória fácil pra mim.",
    "Eu era o Theus que planejava e não fazia. Você me mostrou o outro. Agora eu ando com você."
  ];
  /* falas do arco (Badeline): a partir de Respeitoso, ele amolece */
  const EVO = {
    2: {
      any: ["Você tá me dando trabalho ultimamente. Continua.", "Eu achava que te conhecia. Tô revendo.", "Tá diferente. Eu percebo.", "Não vou mentir: tô te respeitando mais."],
      postpone: ["Adiou “{duty}”. Mas eu já te vi voltar. Volta de novo.", "Adiar uma não apaga as que você fez. Amanhã ela é a primeira?"],
      done: ["Mais uma. Tá ficando difícil apostar contra você.", "“{duty}” caiu. Eu já nem me surpreendo. E isso é elogio."],
      daywon: ["Dia vencido de novo. Tô começando a achar que é hábito."]
    },
    3: {
      any: ["Agora é jogo de igual pra igual. Bora ver quem ganha hoje.", "Você virou um rival de verdade. Eu gosto disso.", "Eu ainda conheço suas fugas. Mas você conhece as minhas também."],
      postpone: ["Adiou? Rival que é rival volta amanhã mais forte. Você volta?", "“{duty}” ficou pra depois. Tô anotando, rival."],
      done: ["Boa. Placar apertado. Gosto assim.", "“{duty}” foi sua. A próxima eu tento te segurar."],
      daywon: ["Dia seu, rival. Amanhã eu tento de novo."]
    },
    4: {
      any: ["Eu não tô mais contra você. Tô do lado.", "A gente era o mesmo. Agora a gente anda junto.", "Se quiser, eu sento do seu lado enquanto você faz.", "Eu ainda conheço suas fugas. Agora uso isso pra te avisar, não pra te prender."],
      postpone: ["Tudo bem adiar às vezes. Quer que eu sente do seu lado amanhã pra fazer “{duty}”?"],
      done: ["Isso. Do jeito que a gente combinou.", "“{duty}” feita. A gente tá bom nisso."],
      daywon: ["Dia vencido. A gente fez."],
      idle: ["Tô aqui. Quando quiser começar, a gente começa junto."]
    }
  };
  const EVO_ANY_OK = new Set(["greet", "idle"]);
  const EVO_P = [0, 0, 0.4, 0.55, 0.8];

  /* ---------------- estágios (evolução) ---------------- */
  const STAGES = [
    { n: "Zombeteiro", d: "Ri dos seus planos. Tem certeza de que você vai desistir.", at: 0 },
    { n: "Cético", d: "Já te viu fazer. Ainda não acredita.", at: 30 },
    { n: "Respeitoso", d: "Parou de rir. Começa a te levar a sério.", at: 90 },
    { n: "Rival", d: "Te trata de igual pra igual. As apostas ficam difíceis.", at: 200 },
    { n: "Companheiro", d: "Integrado. Senta do seu lado e trabalha junto (sessão lado a lado).", at: 360 }
  ];
  function points() {
    const s = st(), M = VR.S.metrics || {};
    let acts = 0; for (const k in M) acts += (M[k] && M[k].acts) || 0;
    const won = s.bets.filter(b => b.status === "won").length;
    const ck = Object.keys(s.checkins).length;
    return acts + won * 8 + s.dutiesDone * 4 + ck * 2 + ((VR.S.stats && VR.S.stats.reflexo) || 0) * 3;
  }
  function stage() {
    const p = points(); let i = 0;
    STAGES.forEach((x, k) => { if (p >= x.at) i = k; });
    const next = STAGES[i + 1];
    return { i, name: STAGES[i].n, desc: STAGES[i].d, pts: p, next: next ? next.n : null, need: next ? next.at - p : 0, from: STAGES[i].at, to: next ? next.at : STAGES[i].at };
  }
  function checkStage() {
    const s = st(), g = stage();
    if (s.stage < 0) { s.stage = g.i; VR.save(); return; } // primeira vez: sem festa
    if (g.i > s.stage) {
      s.stage = g.i; VR.save();
      VR.emit("reflexo:stage", { stage: g.i, name: g.name });
      VR.sfx("nivel");
      queue({ prio: 9, direct: true, text: EVOLVE[g.i], act: { label: "Ver", fn: () => VR.openPanel("reflexo") } });
      setTimeout(() => VR.toast(`O Reflexo agora é <b>${esc(g.name)}</b>. ${esc(g.desc)}`, "ok"), 300);
      rerender();
    }
  }

  /* ---------------- escolher / preencher falas ---------------- */
  const fill = (t, c) => {
    let ok = true;
    const s = t.replace(/\{(\w+)\}/g, (_, k) => { const v = c[k]; if (v === undefined || v === null || v === "") { ok = false; return ""; } return typeof v === "string" ? v.replace(/(?<!\.)\.\s*$/, "") : String(v); });
    return ok ? s : null;
  };
  function pickFrom(arr, ctx) {
    if (!arr || !arr.length) return null;
    const s = st(), rec = new Set(s.recent);
    const opts = U.shuffle(arr).map(t => ({ t, s: fill(t, ctx || {}) })).filter(o => o.s);
    if (!opts.length) return null;
    const fresh = opts.find(o => !rec.has(U.hash(o.t))) || opts[0];
    s.recent.unshift(U.hash(fresh.t)); if (s.recent.length > 40) s.recent.length = 40;
    return fresh.s;
  }
  function yesterdaySentence() {
    const s = st();
    for (let i = 1; i <= 3; i++) { const c = s.checkins[U.dk(Date.now() - i * DAY)]; if (c && c.tomorrow) return { txt: tr(c.tomorrow, 120), days: i }; }
    return null;
  }
  function lastLost() {
    const b = st().bets.find(x => x.status === "lost" && Date.now() - (x.end || 0) < 14 * DAY);
    return b ? { dia: new Date(b.end).getDate(), aposta: tr(b.text.replace(/^Aposto que /i, ""), 60) } : null;
  }
  const dueErrors = () => (VR.S.cards || []).filter(c => c.miss > 0 && c.due <= Date.now()).length;
  const allErrors = () => (VR.S.cards || []).filter(c => c.miss > 0).length;

  function line(trigger, ctx) {
    if (!VR.S) return "";
    ctx = Object.assign({}, ctx || {});
    if (locked()) return pickFrom(B.sleep.all, ctx) || B.sleep.all[0];
    const heavy = isHeavy();
    let t = tone(); if (!["acolhedor", "tatico", "provocador"].includes(t)) t = "acolhedor";
    if (heavy) t = "acolhedor";
    const sg = stage().i, s = st();
    if (!heavy && (trigger === "greet" || trigger === "idle" || trigger === "postpone") && VR.Quiz && Math.random() < 0.2) { const l = VR.Quiz.reflexoLine(); if (l) return l; }
    if (trigger === "greet") {
      const y = yesterdaySentence(), r = Math.random();
      if (y && y.days === 1 && !day().morning) { day().morning = 1; const l = pickFrom(B.morning[t], { ontem: y.txt }); if (l) return l; }
      if (heavy) return pickFrom(B.heavy.all, ctx);
      const worst = (s.worst || []).map(x => String(x || "").trim()).filter(Boolean);
      if (t === "provocador" && sg < 4 && worst.length && r < 0.22) { const l = pickFrom(B.worst.provocador, { pior: tr(U.pick(worst), 110) }); if (l) return l; }
      const dos = (s.dossier || []).filter(Boolean);
      if (dos.length && r < 0.42) { const l = pickFrom(B.dossier[t], { dossie: tr(U.pick(dos), 110) }); if (l) return l; }
      const ll = lastLost();
      if (ll && r < 0.55) { const l = pickFrom(B.remember[t], ll); if (l) return l; }
      const de = dueErrors();
      if (de && r < 0.68) { const l = pickFrom(B.duel[t], { n: de }); if (l) return l; }
    }
    if (trigger === "heavy") return pickFrom(B.heavy.all, ctx);
    if (sg >= 2 && !heavy && Math.random() < EVO_P[sg]) {
      const E = EVO[sg], arr = E[trigger] || (EVO_ANY_OK.has(trigger) ? E.any : null);
      const l = arr && pickFrom(arr, ctx); if (l) return l;
    }
    const bank = B[trigger]; if (!bank) return "";
    return pickFrom(bank[t] || bank.all || bank.acolhedor, ctx) || pickFrom(bank.acolhedor || bank.all || [], ctx) || "";
  }

  /* ---------------- balão de fala (com limite) ----------------
     espontâneas: ≥10 min entre elas, ≤6/dia, nunca com folha aberta.
     diretas (resposta a algo que ele fez): podem aparecer sobre a folha. */
  let Q = [], flushT = 0, bubT = 0;
  const PRIO = { sleep: 10, betWon: 8, betLost: 8, nemesis: 7, shortday: 7, "return": 7, repair: 6, bookDone: 6, postpone: 6, reorganize: 6, morning: 5, rank: 5, vague: 5, newNoDone: 5, bookOpen: 5, bookAbandon: 5, done: 4, daywon: 4, saude: 4, idle: 2 };
  const HEAVY_OK = new Set(["done", "nemesis", "daywon", "saude", "bookDone", "betWon", "return", "morning"]);
  function queue(item) {
    item.ts = Date.now(); Q.push(item);
    clearTimeout(flushT); flushT = setTimeout(flush, item.delay || 900);
  }
  function canUnsolicited() {
    const s = st(), k = U.dk();
    if (s.say.dk !== k) s.say = { dk: k, n: 0, last: s.say.last || 0, idle: 0 };
    return s.say.n < 6 && Date.now() - (s.say.last || 0) >= 10 * MIN;
  }
  function flush() {
    if (!VR.S) return;
    Q = Q.filter(i => Date.now() - i.ts < 5 * MIN);
    if (!Q.length) return;
    const sheetOpen = !!(VR.sheets && VR.sheets());
    Q.sort((a, b) => (b.prio || 0) - (a.prio || 0));
    const i = Q.findIndex(x => !sheetOpen || x.direct);
    if (i < 0) return; // espera as folhas fecharem (ouvinte "sheets")
    const it = Q.splice(i, 1)[0];
    Q = Q.filter(x => x.direct); // os espontâneos do mesmo surto caem
    const s = st(), silent = tone() === "silencio";
    if (locked()) { // depois do horário: só "vá dormir", uma vez por noite
      const nk = U.dk(Date.now() - 5 * HOUR);
      if (silent || s.sleepSaid === nk) return;
      s.sleepSaid = nk; VR.save();
      return bubble({ text: line("sleep"), direct: it.direct });
    }
    if (silent) { if (it.quiet) VR.toast(esc(it.quiet)); return; }
    if (isHeavy() && !it.text && !HEAVY_OK.has(it.trigger)) return; // modo leve: só falas de apoio
    if (!it.direct && !canUnsolicited()) return;
    const text = it.text || line(it.trigger, it.ctx);
    if (!text) return;
    if (!it.direct) { s.say.n++; s.say.last = Date.now(); }
    VR.save();
    bubble({ text, act: it.act, direct: it.direct });
    VR.emit("reflexo:say", { trigger: it.trigger || "", text });
    if (Q.length) { clearTimeout(flushT); flushT = setTimeout(flush, 12000); }
  }
  /* fala espontânea (respeita tom, sono e limites); opt.direct = resposta direta */
  function say(trigger, ctx, opt) {
    if (!VR.S) return;
    opt = opt || {};
    queue({ trigger, ctx, prio: opt.prio != null ? opt.prio : (PRIO[trigger] || 3), direct: !!opt.direct, act: opt.act, delay: opt.delay, quiet: opt.quiet });
  }

  function bubble(o) {
    hideBubble(true);
    const el = document.createElement("div");
    el.id = "vrRfBubble"; el.className = "vr-rf-bub" + (VR.S.settings.reduce ? " reduce" : "") + (o.direct ? " direct" : "");
    el.setAttribute("role", "status");
    el.innerHTML = `<button class="vr-rf-bub-main" data-open aria-label="Abrir o Lago dos Espelhos"><span class="vr-rf-bub-p"></span><span class="vr-rf-bub-t"><b>O Reflexo</b><span>${esc(o.text)}</span></span></button>
      <div class="vr-rf-bub-a">${o.act ? `<button class="vr-btn sm" data-act>${esc(o.act.label)}</button>` : ""}<button class="vr-x sm" data-x aria-label="Dispensar">✕</button></div>`;
    try { el.querySelector(".vr-rf-bub-p").appendChild(VR.portrait("mirror", 64)); } catch (e) {}
    document.body.appendChild(el);
    el.querySelector("[data-open]").onclick = () => { hideBubble(); VR.openPanel("reflexo"); };
    el.querySelector("[data-x]").onclick = () => hideBubble();
    const a = el.querySelector("[data-act]"); if (a) a.onclick = () => { hideBubble(); try { o.act.fn(); } catch (e) { console.error(e); } };
    requestAnimationFrame(() => el.classList.add("in"));
    VR.sfx("tick");
    clearTimeout(bubT); bubT = setTimeout(() => hideBubble(), 16000);
  }
  function hideBubble(now) {
    const el = document.getElementById("vrRfBubble"); if (!el) return;
    if (now) { el.remove(); return; }
    el.classList.remove("in"); el.classList.add("out"); setTimeout(() => el.remove(), 220);
  }

  /* ---------------- apostas ---------------- */
  const ecSleepMin = () => (VR.S.econ && VR.S.econ.sleepMin != null ? VR.S.econ.sleepMin : 30);
  function cutoff(dayOffset = 0) {
    const d = new Date(); d.setHours(0, 0, 0, 0);
    const mins = (VR.S.settings.sleepHour || 23) * 60 + ecSleepMin();
    return d.getTime() + dayOffset * DAY + mins * MIN;
  }
  const dTitle = d => tr((d && (d.title || d.name || d.txt || d.t)) || "essa tarefa", 46);
  const dRank = d => { const r = d && (d.rankName || d.patente || d.rank); return r == null || r === "" ? "" : typeof r === "number" ? "patente " + r : String(r); };
  const isNemesis = d => !!(d && (d.nemesis || d.boss || (+d.rank || 0) >= 2 || (+d.patente || 0) >= 2 || (d.postponed || 0) >= 3));
  const dDone = d => !!(d && (d.done || d.doneAt || d.dead || ["done", "feito", "derrotado", "concluido", "concluída", "morto", "abandonado"].includes(d.status)));
  const bTitle = b => tr((b && (b.title || b.name || b.t)) || "esse livro", 46);
  const bPage = b => +((b && (b.page || b.cur || b.read || b.pg || b.at)) || 0) || 0;
  const bTotal = b => +((b && (b.pages || b.total || b.totalPages)) || 0) || 0;
  const sameDuty = (d, data) => !!d && !!data && ((d.id && d.id === data.id) || U.norm(dTitle(d)) === U.norm(data.title));
  const sameBook = (b, data) => !!b && !!data && ((b.id && b.id === data.id) || U.norm(bTitle(b)) === U.norm(data.title));
  function openDuties() {
    let L = [];
    try { if (VR.Duties && typeof VR.Duties.all === "function") L = VR.Duties.all(); else if (VR.Duties && typeof VR.Duties.list === "function") L = VR.Duties.list(); } catch (e) { L = []; }
    if (!Array.isArray(L)) L = (L && (L.list || L.items)) || [];
    return L.filter(d => d && !dDone(d));
  }
  function activeBooks() {
    try { if (VR.Library && typeof VR.Library.active === "function") { const a = VR.Library.active(); if (Array.isArray(a)) return a.length; } } catch (e) {}
    const lim = Date.now() - 60 * DAY;
    return Object.values(st().books).filter(x => x.ts > lim).length;
  }

  /* candidatos de aposta, do contexto (ordenados por pertinência) */
  function candidates(hint) {
    if (!VR.S || locked() || isHeavy()) return [];
    const now = Date.now(), h = new Date().getHours() + new Date().getMinutes() / 60, cut = cutoff(0), m = VR.metric(), s = st();
    const todayOk = cut - now > 45 * MIN;
    const C = [];
    const add = (o, w) => C.push(Object.assign({ w }, o));
    const lp = s.lastPost && now - s.lastPost.ts < 2 * DAY ? s.lastPost : null;
    if (lp) add({ type: "postpone_again", area: lp.area || "casa", text: `Aposto que você adia “${lp.title}” de novo.`, win: "Encoste nela (um golpe ou concluir) até o fim de amanhã.", deadline: cutoff(1), data: { id: lp.id, title: lp.title } }, hint === "postpone" ? 100 : 60);
    const od = openDuties().sort((a, b) => (+b.rank || 0) - (+a.rank || 0) || (a.created || 0) - (b.created || 0));
    const d0 = od.find(d => !lp || !sameDuty(d, lp)) || od[0];
    if (d0 && todayOk) add({ type: "duty_today", area: d0.area || "casa", text: `Aposto que “${dTitle(d0)}” passa de hoje sem você encostar nela.`, win: "Um golpe ou a conclusão dela hoje.", deadline: cut, data: { id: d0.id, title: dTitle(d0) } }, 45);
    const lb = s.lastBook && now - s.lastBook.ts < 7 * DAY ? s.lastBook : null;
    if (lb) { const p30 = (lb.page || 0) + 30; add({ type: "book_page", area: "livros", text: `Aposto que “${lb.title}” morre na página ${p30}.`, win: `Passe da página ${p30} (ou termine o livro) em até 7 dias.`, deadline: now + 7 * DAY, data: { id: lb.id, title: lb.title, start: lb.page || 0, target: p30, prog: 0 } }, hint === "book" ? 100 : 40); }
    if (h < 10.5 && m.acts < 3) add({ type: "noon3", area: "mente", text: "Aposto que você não dá 3 golpes antes do meio-dia.", win: "3 ações reais registradas antes das 12h.", deadline: (() => { const d = new Date(); d.setHours(12, 0, 0, 0); return d.getTime(); })() }, 55);
    if (todayOk && !m.won && h < 20) add({ type: "daywon", area: "mente", text: "Aposto que hoje vira mais um dia cancelado.", win: "Vencer o dia: 3 golpes antes do horário de sono.", deadline: cut }, hint === "shortday" ? 100 : 35);
    if (todayOk && !(m.areas && m.areas.corpo) && h < 19) add({ type: "corpo", area: "corpo", text: "Aposto que você adia o treino de novo hoje.", win: "Qualquer ação de Corpo registrada hoje (corrida, barra, natação…).", deadline: cut }, 30);
    if (cut - now > 40 * MIN) add({ type: "start30", area: "mente", text: "Aposto que nos próximos 30 minutos você não faz nada de verdade.", win: "Qualquer ação real registrada em 30 minutos.", deadline: Math.min(cut, now + 30 * MIN) }, hint === "idle" ? 100 : hint === "reorganize" ? 90 : 25);
    if (todayOk && h >= 12 && h < 20 && !s.checkins[U.dk()]) add({ type: "checkin", area: "mente", text: "Aposto que você não volta aqui de noite pra me contar a verdade.", win: "Fazer o check-in da noite (das 20h até o horário de sono).", deadline: cut }, 20);
    const de = dueErrors();
    if (todayOk && de >= 3) { const n = Math.min(5, de); add({ type: "errors", area: "estudo", text: `Aposto que você não encara ${n} erros meus hoje.`, win: `Revisar ${n} erros no duelo do Reflexo hoje.`, deadline: cut, data: { n } }, 35); }
    if (todayOk) add({ type: "questions", area: "estudo", text: "Aposto que você não resolve 10 questões hoje.", win: "+10 questões registradas hoje (em qualquer módulo).", deadline: cut, data: { base: m.questions || 0, n: 10 } }, 22);
    if (todayOk) add({ type: "pages", area: "livros", text: "Aposto que você não lê 10 páginas hoje.", win: "+10 páginas registradas hoje.", deadline: cut, data: { base: m.pages || 0, n: 10 } }, 18);
    add({ type: "saude7", area: "saude", text: "Aposto que essa semana você cuida de todo mundo e não faz nada por você.", win: "Uma ação de Saúde (cuidar de si) em até 7 dias.", deadline: now + 7 * DAY }, 15);
    return C.sort((a, b) => b.w - a.w);
  }
  function accept(c) {
    const s = st();
    if (!c || s.bet || locked() || isHeavy()) return null;
    const b = { id: U.uid(), type: c.type, text: c.text, win: c.win, area: c.area || "mente", ts: Date.now(), deadline: c.deadline, data: Object.assign({}, c.data || {}), status: "open" };
    s.bet = b; VR.save();
    VR.emit("reflexo:bet", { bet: b });
    VR.sfx("click");
    rerender();
    return b;
  }
  function resolve(b, res, why) {
    const s = st(); if (!s.bet || s.bet.id !== b.id) return;
    b.status = res; b.end = Date.now(); if (why) b.why = why;
    s.bet = null; s.bets.unshift(b); if (s.bets.length > 80) s.bets.length = 80;
    const ap = tr(b.text.replace(/^Aposto que /i, ""), 60);
    if (res === "won") {
      s.cert = Math.max(0, s.cert - 1); s.broken++;
      VR.save();
      VR.reward({ area: b.area || "mente", kind: "aposta", txt: "Aposta vencida contra o Reflexo", xp: 40, gold: 15 });
      VR.emit("reflexo:won", { bet: b });
      VR.sfx("corte");
      say("betWon", { aposta: ap }, { direct: true, prio: 8, quiet: "Aposta vencida. O Reflexo perdeu uma certeza." });
    } else if (res === "lost") {
      s.cert = Math.min(15, s.cert + 1);
      VR.save();
      VR.emit("reflexo:lost", { bet: b });
      say("betLost", { aposta: ap }, { direct: true, prio: 8, quiet: "Aposta perdida. O Reflexo ganhou uma certeza." });
    } else VR.save();
    rerender(); checkStage();
  }
  /* resolve a aposta aberta a partir de um evento ou do relógio */
  function checkBet(ev, data) {
    const s = st(), b = s.bet; if (!b) return;
    const now = Date.now(), D = b.data || {};
    const mine = data && ["aposta"].includes(data.kind);
    if (ev && now <= b.deadline) {
      const d = data && (data.d || data.duty), bk = data && (data.b || data.book);
      switch (b.type) {
        case "duty_today": if ((ev === "duty:hit" || ev === "duty:done") && sameDuty(d, D)) return resolve(b, "won"); break;
        case "postpone_again":
          if ((ev === "duty:hit" || ev === "duty:done") && sameDuty(d, D)) return resolve(b, "won");
          if (ev === "duty:postpone" && sameDuty(d, D)) return resolve(b, "lost", "adiou de novo");
          break;
        case "book_page":
          if (ev === "book:pages" && sameBook(bk, D)) {
            const cur = bPage(bk); D.prog = (D.prog || 0) + (+data.pages || 0);
            if (cur > D.target || D.start + D.prog > D.target) return resolve(b, "won");
            VR.save();
          }
          if (ev === "book:done" && sameBook(bk, D)) return resolve(b, "won");
          if (ev === "book:abandon" && sameBook(bk, D)) return resolve(b, "lost", "abandonou o livro");
          break;
        case "corpo": if (ev === "action" && !mine && data.area === "corpo") return resolve(b, "won"); break;
        case "saude7": if (ev === "action" && !mine && data.area === "saude") return resolve(b, "won"); break;
        case "start30": if (ev === "action" && !mine && (data.ts || now) >= b.ts) return resolve(b, "won"); break;
        case "checkin": if (ev === "checkin") return resolve(b, "won"); break;
      }
    }
    if (now <= b.deadline) { // condições de estado (métricas do dia da aposta)
      const m = VR.metric(U.dk(b.ts));
      if ((b.type === "noon3" || b.type === "daywon") && m.acts >= 3) return resolve(b, "won");
      if (b.type === "questions" && (m.questions || 0) - (D.base || 0) >= D.n) return resolve(b, "won");
      if (b.type === "pages" && (m.pages || 0) - (D.base || 0) >= D.n) return resolve(b, "won");
      if (b.type === "errors" && (VR.S.cards || []).filter(c => c.miss > 0 && c.last >= b.ts).length >= D.n) return resolve(b, "won");
      return;
    }
    resolve(b, "lost", "o prazo acabou");
  }
  function betProgress(b) {
    const D = b.data || {}, m = VR.metric(U.dk(b.ts));
    switch (b.type) {
      case "noon3": case "daywon": return { v: Math.min(3, m.acts), of: 3, u: "golpes" };
      case "questions": return { v: Math.min(D.n, (m.questions || 0) - (D.base || 0)), of: D.n, u: "questões" };
      case "pages": return { v: Math.min(D.n, (m.pages || 0) - (D.base || 0)), of: D.n, u: "páginas" };
      case "errors": return { v: Math.min(D.n, (VR.S.cards || []).filter(c => c.miss > 0 && c.last >= b.ts).length), of: D.n, u: "erros" };
      case "book_page": return { v: Math.min(D.target - D.start, D.prog || 0), of: D.target - D.start, u: "páginas" };
      default: return null;
    }
  }

  /* ---------------- ouvintes de eventos ---------------- */
  let inited = false, lastActive = Date.now();
  const ev = (name, fn) => VR.on(name, data => { if (!VR.S) return; try { fn(data); } catch (e) { console.error("[reflexo]", e); } });
  ev("duty:postpone", e => {
    const d = (e && (e.d || e.duty)) || e || {}, s = st();
    s.lastPost = { id: d.id || "", title: dTitle(d), area: d.area || "casa", ts: Date.now() }; VR.save();
    checkBet("duty:postpone", e);
    spawnEcho();
    const c = candidates("postpone")[0];
    say("postpone", { duty: dTitle(d) }, { act: !s.bet && c && c.type === "postpone_again" ? { label: "Apostar", fn: () => VR.openPanel("reflexo", { propose: "postpone_again" }) } : null });
  });
  ev("duty:vague", e => say("vague", { txt: tr((e && (e.txt || e.title)) || "essa tarefa", 40) }, { direct: true }));
  ev("duty:new", () => { const t = day(); t.created++; VR.save(); if (t.done === 0 && t.created >= 2) say("newNoDone", { n: t.created }); });
  ev("duty:rank", e => { const d = (e && (e.d || e.duty)) || {}; say("rank", { duty: dTitle(d), rank: dRank(d) || "patente maior" }); });
  ev("duty:hit", e => checkBet("duty:hit", e));
  ev("duty:done", e => {
    const d = (e && (e.d || e.duty)) || {}, s = st(); s.dutiesDone++; day().done++; VR.save();
    checkBet("duty:done", e);
    say(isNemesis(d) ? "nemesis" : "done", { duty: dTitle(d) }, { prio: isNemesis(d) ? 7 : 4 });
    checkStage();
  });
  ev("reorganize", what => say("reorganize", { what: tr(typeof what === "string" && what ? what : "o sistema", 40) }, { direct: true, act: !st().bet && !locked() ? { label: "Aposta?", fn: () => VR.openPanel("reflexo", { propose: "start30" }) } : null }));
  ev("book:open", e => {
    const b = (e && (e.b || e.book)) || {}, s = st();
    s.books[b.id || U.norm(bTitle(b))] = { title: bTitle(b), ts: Date.now() };
    s.lastBook = { id: b.id || "", title: bTitle(b), page: bPage(b), total: bTotal(b), ts: Date.now() };
    VR.save();
    const n = activeBooks();
    if (n >= 2) say("bookOpen", { book: bTitle(b), n }, { act: !s.bet ? { label: "Apostar", fn: () => VR.openPanel("reflexo", { propose: "book_page" }) } : null });
  });
  ev("book:pages", e => { const b = (e && (e.b || e.book)) || {}, s = st(); if (s.lastBook && sameBook(b, s.lastBook) && bPage(b)) { s.lastBook.page = bPage(b); s.lastBook.ts = Date.now(); } checkBet("book:pages", e); });
  ev("book:abandon", e => { const b = (e && (e.b || e.book)) || {}, s = st(); delete s.books[b.id || U.norm(bTitle(b))]; VR.save(); checkBet("book:abandon", e); say("bookAbandon", { book: bTitle(b) }); });
  ev("book:done", e => { const b = (e && (e.b || e.book)) || {}, s = st(); delete s.books[b.id || U.norm(bTitle(b))]; VR.save(); checkBet("book:done", e); say("bookDone", { book: bTitle(b) }); checkStage(); });
  ev("action", a => {
    lastActive = Date.now();
    checkBet("action", a);
    const own = a && ["aposta", "checkin"].includes(a.kind);
    if (!own && a && a.area === "saude" && !day().saude) { day().saude = 1; VR.save(); say("saude", { txt: tr(a.txt || "", 40) }); }
    checkStage();
  });
  ev("daywon", () => { checkBet("daywon"); say("daywon", {}); });
  ev("shortday", () => say("shortday", { hora: new Date().getHours() }, { direct: true, act: !st().bet ? { label: "Aceito o desafio", fn: () => VR.openPanel("reflexo", { propose: "daywon" }) } : null }));
  ev("sheets", n => {
    if (n > 0) { const el = document.getElementById("vrRfBubble"); if (el && !el.classList.contains("direct")) hideBubble(true); }
    else { lastActive = Date.now(); clearTimeout(flushT); flushT = setTimeout(flush, 700); }
  });
  ev("boot", () => init());

  /* ---------------- início, ociosidade, relógio ---------------- */
  function init() {
    if (inited || !VR.S) return; inited = true;
    const s = st(), today = U.dk();
    lastActive = Date.now();
    checkStage();
    if (s.bet) checkBet(); // aposta que acabou com o app fechado
    if (locked()) say("sleep", {}, { prio: 10, delay: 3500 });
    else {
      const gap = s.lastSeen ? Math.round((new Date(today + "T12:00").getTime() - new Date(s.lastSeen + "T12:00").getTime()) / DAY) : 0;
      if (gap >= 2) say("return", { dias: gap }, { direct: true, prio: 7, delay: 3500 });
      else if (VR.repairState && VR.repairState()) say("repair", { need: VR.repairState().need }, { prio: 6, delay: 3500 });
      else { const y = yesterdaySentence(); if (y && y.days === 1 && !day().morning) { day().morning = 1; say("morning", { ontem: y.txt }, { prio: 5, delay: 3800 }); } }
    }
    s.lastSeen = today; VR.save();
  }
  document.addEventListener("visibilitychange", () => { if (!document.hidden) lastActive = Date.now(); });
  function tick() {
    if (!VR.S) return;
    if (!inited) init();
    const s = st(), now = Date.now();
    if (s.bet) checkBet();
    if (s.echo && s.echo.until < now) { s.echo = null; VR.save(); try { VR.World.rebuild(); } catch (e) {} }
    if (locked()) { const nk = U.dk(now - 5 * HOUR); if (s.sleepSaid !== nk && tone() !== "silencio" && !(VR.sheets && VR.sheets()) && !Q.length) say("sleep", {}, { prio: 10 }); return; }
    // ocioso: app visível, nenhuma folha aberta, sem ação real há ≥ 3 min
    if (!document.hidden && !(VR.sheets && VR.sheets()) && now - lastActive >= 3 * MIN && tone() !== "silencio" && !isHeavy()) {
      if (s.say.dk === U.dk() && (s.say.idle || 0) >= 2) return;
      if (!canUnsolicited()) return;
      s.say.idle = (s.say.idle || 0) + 1;
      const min = Math.round((now - lastActive) / MIN); lastActive = now;
      say("idle", { min }, { act: !s.bet ? { label: "Aposta?", fn: () => VR.openPanel("reflexo", { propose: "start30" }) } : null });
    }
  }
  setInterval(tick, 20000);

  /* ---------------- eco no mapa (depois de adiar) ---------------- */
  function spawnEcho() {
    const W = VR.World, s = st();
    if (!W || !W.m || locked() || tone() === "silencio") return;
    const p = W.nearFree && W.nearFree([W.hx, W.hy], 2);
    if (!p) return;
    s.echo = { map: W.idx, x: p[0], y: p[1], until: Date.now() + 20 * MIN }; VR.save();
    try { W.rebuild(); } catch (e) {}
  }
  VR.addEnts(idx => {
    if (!VR.S) return [];
    const e = st().echo;
    return e && e.map === idx && e.until > Date.now() && !locked() ? [{ t: "reflexo-echo", id: "reflexo-echo", x: e.x, y: e.y }] : [];
  });
  VR.onDraw("reflexo-echo", (ctx, e, dx, dy, T, t, W) => {
    const cx = dx + T / 2, G = W.GLOW && W.GLOW();
    const a = 0.6 + Math.sin(t * 3.1) * 0.15 - (Math.sin(t * 17) > 0.96 ? 0.3 : 0);
    if (G) { ctx.save(); ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = 0.28; ctx.drawImage(G.R, dx - T * 0.5, dy - T * 0.8, T * 2, T * 2); ctx.restore(); }
    ctx.fillStyle = "rgba(0,0,0,.3)"; ctx.beginPath(); ctx.ellipse(cx, dy + T * 0.9, T * 0.3, T * 0.1, 0, 0, 6.283); ctx.fill();
    const dir = W.hx < e.x ? 1 : W.hx > e.x ? 2 : W.hy < e.y ? 3 : 0;
    VR.drawLPC(ctx, "mirror", dir, 0, cx, dy + T * 0.95, T, Math.max(0.25, a));
    if (Math.abs(e.x - W.hx) + Math.abs(e.y - W.hy) < 6 && W.label) W.label(ctx, "Reflexo", cx, dy - T * 0.7, "#E97878", T);
  });
  VR.onInteract("reflexo-echo", () => { const s = st(); s.echo = null; VR.save(); try { VR.World.rebuild(); } catch (e) {} VR.openPanel("reflexo", { from: "echo" }); });

  /* ---------------- check-in da noite ---------------- */
  function checkinState() {
    const h = new Date().getHours(), done = st().checkins[U.dk()];
    if (done) return { st: "done", c: done };
    if (locked()) return { st: "locked" };
    if (h < 20) return { st: "early" };
    return { st: "open" };
  }
  function checkinSheet() {
    if (checkinState().st !== "open") { VR.toast("O check-in abre às 20h e fecha no horário de sono."); return; }
    let ans = "";
    const sh = VR.sheet({ title: "Você se traiu hoje?", eyebrow: "Check-in da noite", cls: "small vr-rf-ck", body: `
      <p class="vr-hint">Curto e honesto. Ninguém lê além de você. Honestidade conta: vale XP fixo, qualquer que seja a resposta.</p>
      <div class="vr-rf-ans" role="radiogroup">${[["nao", "Não"], ["pouco", "Um pouco"], ["sim", "Sim"]].map(([k, n]) => `<button class="vr-rf-ansb" data-a="${k}" role="radio" aria-checked="false">${n}</button>`).join("")}</div>
      <label class="vr-f"><span>O que eu fiz hoje</span><textarea rows="2" data-did placeholder="Ex.: 20 questões de crase, levei 1 tarefa até o fim"></textarea></label>
      <label class="vr-f"><span>O que eu evitei</span><textarea rows="2" data-av placeholder="Ex.: abri o Obsidian pra ‘arrumar’ em vez de revisar"></textarea></label>
      <label class="vr-f"><span>Uma frase pra amanhã</span><input data-tm maxlength="140" placeholder="Ex.: Amanhã eu começo pela questão, não pelo plano."></label>
      <div class="vr-row end"><button class="vr-btn ghost" data-close>Agora não</button><button class="vr-btn" data-ok>Registrar</button></div>` });
    const $ = q => sh.body.querySelector(q);
    sh.body.querySelectorAll("[data-a]").forEach(b => b.onclick = () => { ans = b.dataset.a; sh.body.querySelectorAll("[data-a]").forEach(x => { x.classList.toggle("on", x === b); x.setAttribute("aria-checked", x === b); }); });
    $("[data-ok]").onclick = () => {
      const did = $("[data-did]").value.trim(), av = $("[data-av]").value.trim(), tm = $("[data-tm]").value.trim();
      if (!ans) return VR.toast("Responde a pergunta: você se traiu hoje?", "warn");
      if (tm.length < 3) return VR.toast("Escreve uma frase pra amanhã. Ele vai te lembrar dela.", "warn");
      const c = saveCheckin({ ans, did, avoided: av, tomorrow: tm });
      if (!c) return;
      const resp = line(ans === "nao" ? "checkinNao" : ans === "pouco" ? "checkinPouco" : "checkinSim", {});
      sh.set(`<div class="vr-result ok"><div class="vr-res-ic">◇</div><h3>Anotado.</h3>${tone() === "silencio" ? "" : `<p class="vr-say" style="text-align:left">“${esc(resp)}”</p>`}<p>Amanhã ele te lembra: <b>“${esc(tm)}”</b></p><button class="vr-btn wide" data-close>Boa noite</button></div>`);
      rerender();
    };
  }
  function saveCheckin(o) {
    const s = st(), k = U.dk();
    if (s.checkins[k] || locked()) return null;
    const c = { ans: ["nao", "pouco", "sim"].includes(o.ans) ? o.ans : "pouco", did: String(o.did || "").slice(0, 400), avoided: String(o.avoided || "").slice(0, 400), tomorrow: String(o.tomorrow || "").slice(0, 160), ts: Date.now() };
    s.checkins[k] = c;
    const ks = Object.keys(s.checkins).sort(); while (ks.length > 120) delete s.checkins[ks.shift()];
    VR.save();
    const words = (c.did + " " + c.avoided + " " + c.tomorrow).split(/\s+/).filter(Boolean).length;
    VR.reward({ area: "mente", kind: "checkin", txt: "Check-in honesto da noite", xp: 15, gold: 4, units: { words }, small: true });
    VR.emit("reflexo:checkin", { c });
    checkBet("checkin", c);
    checkStage();
    return c;
  }

  /* ---------------- sessão lado a lado / desafio de 5 min ---------------- */
  const fmtClock = ms => { const s = Math.max(0, Math.ceil(ms / 1000)); return String(Math.floor(s / 60)).padStart(2, "0") + ":" + String(s % 60).padStart(2, "0"); };
  function startSession(o) {
    if (locked()) { VR.toast("Depois do horário de sono, a única sessão é dormir.", "warn"); return; }
    const s = st();
    s.session = { start: Date.now(), min: o.min, area: o.area || "estudo", what: tr(o.what || "Foco", 60), kind: o.kind || "lado", xp: o.xp || 0 };
    VR.save();
    sessionSheet();
  }
  function sessionSheet() {
    const S0 = st().session; if (!S0) return;
    if (VR.sheets && VR.sheets()) VR.closeAll();
    let tk = 0, lastLine = 0;
    const heavy = S0.kind === "pesado";
    const sh = VR.sheet({ title: heavy ? "Cinco minutos" : "Lado a lado", eyebrow: heavy ? "Modo leve · desafio pequeno" : "Sessão com o Reflexo", cls: "vr-rf-sess", onClose: () => clearInterval(tk), body: `
      <div class="vr-rf-duo${VR.S.settings.reduce ? " reduce" : ""}"><div class="vr-rf-seat me"><small>Você</small></div><div class="vr-rf-desk"><i></i></div><div class="vr-rf-seat him"><small>Reflexo</small></div></div>
      <p class="vr-say" data-l>${esc(heavy ? line("heavy") : B.side.all[0])}</p>
      <div class="vr-rf-ringw"><div class="vr-ring" data-r style="--p:0"><b data-t>--:--</b><small>${esc(S0.what)}</small></div></div>
      <p class="vr-hint" style="text-align:center">${esc(VR.areaOf(S0.area).name)} · ${S0.min} min. Pode fechar esta tela: o relógio continua. Volte pelo Lago dos Espelhos.</p>
      <div class="vr-row center"><button class="vr-btn ghost" data-stop>Encerrar agora</button></div>` });
    try { sh.body.querySelector(".me").prepend(VR.portrait("hero", 96)); sh.body.querySelector(".him").prepend(VR.portrait("mirror", 96)); } catch (e) {}
    const upd = () => {
      const ss = st().session; if (!ss) { clearInterval(tk); return; }
      const el = Date.now() - ss.start, tot = ss.min * MIN;
      const r = sh.body.querySelector("[data-r]"), t = sh.body.querySelector("[data-t]");
      if (!r) { clearInterval(tk); return; }
      r.style.setProperty("--p", Math.min(100, 100 * el / tot).toFixed(1)); t.textContent = fmtClock(tot - el);
      if (el - lastLine > 5 * MIN && !heavy) { lastLine = el; const l = sh.body.querySelector("[data-l]"); if (l) l.textContent = U.pick(B.side.all); }
      if (el >= tot) { clearInterval(tk); finishSession(sh, true); }
    };
    tk = setInterval(upd, 1000); upd();
    sh.body.querySelector("[data-stop]").onclick = () => { clearInterval(tk); finishSession(sh, false); };
  }
  function finishSession(sh, full) {
    const s = st(), ss = s.session; if (!ss) return;
    s.session = null;
    const minutes = full ? ss.min : Math.floor((Date.now() - ss.start) / MIN);
    const need = Math.min(5, ss.min);
    let html;
    if (minutes >= need) {
      const xp = ss.xp || Math.min(60, Math.round(minutes * 1.2));
      const r = VR.reward({ area: ss.area, kind: ss.kind === "pesado" ? "pesado" : "lado", txt: (ss.kind === "pesado" ? "Desafio de 5 min: " : "Lado a lado: ") + ss.what, xp, gold: Math.round(xp / 4), units: { minutes }, small: ss.kind === "pesado" });
      html = `<div class="vr-result ok"><div class="vr-res-ic">✦</div><h3>${minutes} min feitos.</h3><p class="vr-say" style="text-align:left">“${esc(ss.kind === "pesado" ? "Viu? Cinco minutos num dia pesado valem mais que uma hora num dia fácil." : "A gente fez. Junto é mais leve.")}”</p><p>${r.xp ? `+${r.xp} XP` : "Registrado."}</p><button class="vr-btn wide" data-close>Fechar</button></div>`;
      checkStage();
    } else {
      VR.save();
      html = `<div class="vr-result miss"><div class="vr-res-ic">·</div><h3>Encerrado antes de ${need} min.</h3><p>Sem XP desta vez (só tempo cronometrado conta). Sem bronca: tenta de novo quando der.</p><button class="vr-btn wide" data-close>Fechar</button></div>`;
    }
    sh.set(html); rerender();
  }
  function sessionPicker() {
    const sh = VR.sheet({ title: "Sessão lado a lado", eyebrow: "Ele senta do seu lado", cls: "small", body: `
      <p class="vr-hint">Body double: ele trabalha do seu lado enquanto o relógio corre. Só minutos cronometrados viram XP.</p>
      <label class="vr-f"><span>O que você vai fazer</span><input data-w maxlength="60" placeholder="Ex.: 15 questões de Penal Militar"></label>
      <div class="vr-2"><label class="vr-f"><span>Área</span><select data-a>${Object.entries(VR.AREAS).map(([k, a]) => `<option value="${k}">${esc(a.name)}</option>`).join("")}</select></label>
      <label class="vr-f"><span>Minutos</span><select data-m>${[10, 15, 25, 45].map(m => `<option value="${m}" ${m === 25 ? "selected" : ""}>${m} min</option>`).join("")}</select></label></div>
      <div class="vr-row end"><button class="vr-btn ghost" data-close>Voltar</button><button class="vr-btn" data-go>Sentar e começar</button></div>` });
    sh.body.querySelector("[data-go]").onclick = () => {
      const w = sh.body.querySelector("[data-w]").value.trim(); if (!w) return VR.toast("Diz o que vai fazer (verbo + objeto).", "warn");
      const min = +sh.body.querySelector("[data-m]").value, area = sh.body.querySelector("[data-a]").value;
      sh.close(true);
      startSession({ min, area, what: w, kind: "lado" });
    };
  }

  /* ---------------- "hoje tá pesado" ---------------- */
  const MICRO = [["Ler 1 página", "livros"], ["Fazer 1 questão", "estudo"], ["Calçar o tênis e sair na porta", "corpo"], ["Arrumar uma coisa só", "casa"], ["Escrever 3 linhas do TCC", "projetos"], ["Revisar 1 erro", "estudo"], ["Beber água e respirar 2 minutos", "saude"]];
  function heavyOn() {
    const s = st();
    s.heavy = U.dk();
    let voided = false;
    if (s.bet) { const b = s.bet; b.status = "void"; b.end = Date.now(); b.why = "anulada no modo leve"; s.bet = null; s.bets.unshift(b); voided = true; }
    VR.save(); hideBubble(true); Q = [];
    VR.emit("reflexo:heavy", { day: s.heavy });
    return voided;
  }
  function heavySheet() {
    const voided = !isHeavy() ? heavyOn() : false;
    rerender();
    const quick = VR.Duties && typeof VR.Duties.quick === "function";
    const sh = VR.sheet({ title: "Hoje tá pesado", eyebrow: "Modo leve até amanhã", cls: "small vr-rf-heavy", body: `
      <div class="vr-npc"><div class="vr-npc-p"></div><div class="vr-npc-t"><p class="vr-say">“${esc(line("heavy"))}”</p>
      <p class="vr-hint">Provocações desligadas por hoje. Nenhuma aposta nova${voided ? " (a aposta aberta foi anulada, sem perda)" : ""}. Escolha uma coisa de 5 minutos:</p></div></div>
      <div class="vr-rf-micro">${MICRO.map(([t, a], i) => `<button class="vr-rf-mi" data-i="${i}"><b>${esc(t)}</b><small>${esc(VR.areaOf(a).name)}</small></button>`).join("")}</div>
      <div class="vr-row end"><button class="vr-btn ghost" data-close>Só descansar</button></div>` });
    try { sh.body.querySelector(".vr-npc-p").appendChild(VR.portrait("mirror", 112)); } catch (e) {}
    sh.body.querySelectorAll("[data-i]").forEach(b => b.onclick = () => {
      const [t, a] = MICRO[+b.dataset.i];
      sh.set(`<p class="vr-p"><b>${esc(t)}</b></p><p class="vr-hint">Só isso. Cinco minutos cronometrados, ele do seu lado. Ou manda pros deveres pra fazer depois.</p>
        <div class="vr-row end wrap">${quick ? `<button class="vr-btn ghost" data-q>Mandar pros deveres</button>` : ""}<button class="vr-btn" data-go>Começar 5 min</button></div>`);
      sh.body.querySelector("[data-go]").onclick = () => { sh.close(true); startSession({ min: 5, area: a, what: t, kind: "pesado", xp: 10 }); };
      const q = sh.body.querySelector("[data-q]"); if (q) q.onclick = () => { try { VR.Duties.quick(t, a); VR.toast("Foi pros deveres: <b>" + esc(t) + "</b>.", "ok"); } catch (e) { console.error(e); } sh.close(true); };
    });
  }

  /* ---------------- registrar erro (cartas do duelo) ---------------- */
  const PATTERNS = { confusao: "Confusão conceitual", interpretacao: "Erro de interpretação", esquecimento: "Esquecimento", tarefa_grande: "Tarefa grande demais", reorganizacao: "Reorganização excessiva" };
  function errorSheet() {
    const tags = new Set(["Português: crase", "Português: regência", "Penal Militar", "Teoria do crime", "Física", "Química", "Constitucional", "Administrativo"]);
    try { (VR.Cards.tags() || []).forEach(t => tags.add(t)); } catch (e) {}
    const sh = VR.sheet({ title: "Registrar erro", eyebrow: "Ele vai te cobrar em 1, 3, 7 e 16 dias", cls: "small", body: `
      <label class="vr-f"><span>Matéria / assunto</span><input data-t list="vrRfTags" placeholder="Ex.: Português: crase"><datalist id="vrRfTags">${[...tags].slice(0, 80).map(t => `<option value="${esc(t)}">`).join("")}</datalist></label>
      <label class="vr-f"><span>Pergunta / o que errei</span><textarea rows="2" data-q placeholder="Ex.: Crase antes de nome de cidade?"></textarea></label>
      <label class="vr-f"><span>Resposta certa / regra</span><textarea rows="2" data-a placeholder="Ex.: Só se a cidade vier determinada (vou à Roma antiga)."></textarea></label>
      <label class="vr-f"><span>Padrão da falha</span><select data-p>${Object.entries(PATTERNS).map(([k, n]) => `<option value="${k}">${n}</option>`).join("")}</select></label>
      <div class="vr-row end"><button class="vr-btn ghost" data-close>Cancelar</button><button class="vr-btn" data-ok>Registrar</button></div>` });
    sh.body.querySelector("[data-ok]").onclick = () => {
      const q = sh.body.querySelector("[data-q]").value.trim(), a = sh.body.querySelector("[data-a]").value.trim();
      if (!q) return VR.toast("Descreva o erro.", "warn");
      const c = VR.Cards.add({ q, a, tag: sh.body.querySelector("[data-t]").value.trim() || "Geral", src: "reflexo" });
      if (!c) return;
      c.miss = Math.max(1, c.miss || 0); c.pattern = sh.body.querySelector("[data-p]").value; VR.save();
      VR.reward({ area: "estudo", kind: "erro", txt: "Erro registrado no Reflexo (coragem)", xp: 4, gold: 1, small: true, units: { words: (q + " " + a).split(/\s+/).length } });
      sh.close(true); VR.toast("Erro registrado. Ele vai te cobrar.", "ok"); rerender();
    };
  }

  /* ---------------- painel: Lago dos Espelhos ---------------- */
  let P = null, tab = "agora", propIdx = 0, propType = "", curCand = null;
  function rerender() { if (P && P.el && P.el.isConnected && P._draw) P._draw(); }
  function shardsHtml(s) {
    const intact = Math.min(15, s.cert), broken = Math.min(12, s.broken);
    return `<div class="vr-rf-shards" title="Certezas dele (armadura)">${"<i></i>".repeat(intact)}${"<i class=\"x\"></i>".repeat(broken)}</div>`;
  }
  function cracksSvg(n) {
    const P0 = ["M56 0 L50 30 L60 48 L52 70", "M0 40 L22 46 L34 38 L50 52", "M112 22 L88 34 L80 56 L62 60", "M20 128 L30 100 L46 92 L50 70", "M96 128 L86 104 L70 96 L60 74", "M0 86 L18 82 L30 90 L44 80", "M112 92 L94 86 L84 72", "M40 0 L44 20 L36 30"];
    return n ? `<svg class="vr-rf-cracks" viewBox="0 0 112 128" preserveAspectRatio="none" aria-hidden="true">${P0.slice(0, Math.min(8, n)).map(d => `<path d="${d}"/>`).join("")}</svg>` : "";
  }
  function open(arg) {
    if (!VR.S) return;
    tab = "agora"; propIdx = 0; propType = (arg && arg.propose) || "";
    hideBubble(true);
    const sg0 = stage();
    P = VR.sheet({ title: "Lago dos Espelhos", eyebrow: "O Reflexo · " + sg0.name, cls: "vr-rf", full: true, onClose: () => { P = null; } });
    P._line = tone() === "silencio" ? "" : line(arg && arg.from === "echo" && st().lastPost ? "postpone" : "greet", st().lastPost ? { duty: st().lastPost.title } : {});
    P._draw = () => draw(P);
    draw(P);
    return P;
  }
  function draw(sh) {
    const s = st(), g = stage(), S = VR.S, now = Date.now(), lk = locked(), heavy = isHeavy();
    const pct = g.next ? Math.round(100 * (g.pts - g.from) / Math.max(1, g.to - g.from)) : 100;
    const lineTxt = lk ? (tone() === "silencio" ? "" : line("sleep")) : sh._line;
    const scroll = sh.body.scrollTop;
    const top = `<div class="vr-rf-top">
        <div class="vr-rf-mirror${heavy ? " soft" : ""}${g.i >= 4 ? " ally" : ""}${S.settings.reduce ? " reduce" : ""}"><div class="vr-rf-glass" data-port></div>${cracksSvg(s.broken)}</div>
        <div class="vr-rf-meta">
          <span class="vr-eyebrow"><i></i>Estágio ${g.i + 1}/5</span>
          <b class="vr-rf-stage">${esc(g.name)}</b>
          <small class="vr-rf-sd">${esc(g.desc)}</small>
          <div class="vr-bar xp thin" title="Evolução"><i style="width:${pct}%"></i></div>
          <small class="vr-mono">${g.next ? `${g.need} ponto(s) até ${esc(g.next)}` : "Integrado."}</small>
          ${shardsHtml(s)}
          <small class="vr-mono">${s.cert} certeza(s) dele · ${s.broken} quebrada(s) por você</small>
        </div></div>
      ${lineTxt ? `<p class="vr-say vr-rf-line">${/^[“"]/.test(lineTxt) ? esc(lineTxt) : `“${esc(lineTxt)}”`}</p>` : `<p class="vr-hint vr-rf-line">Ele está em silêncio. Troque o tom na aba Tom quando quiser ouvir a voz dele.</p>`}
      <div class="vr-tabs" role="tablist">${[["agora", "Agora"], ["dossie", "Dossiê"], ["hist", "Histórico"], ["tom", "Tom"]].map(([k, n]) => `<button class="vr-tab ${tab === k ? "on" : ""}" data-tab="${k}" role="tab">${n}</button>`).join("")}</div>`;
    let body = "";
    if (tab === "agora") body = tabNow(s, g, lk, heavy, now);
    else if (tab === "dossie") body = tabDossier(s);
    else if (tab === "hist") body = tabHist(s);
    else body = tabTone(S, g);
    sh.set(top + `<div class="vr-rf-body">${body}</div>`);
    sh.body.scrollTop = scroll;
    try { sh.body.querySelector("[data-port]").appendChild(VR.portrait("mirror", 112)); } catch (e) {}
    bind(sh);
  }
  function tabNow(s, g, lk, heavy, now) {
    let betH; curCand = null;
    if (s.bet) {
      const b = s.bet, pr = betProgress(b);
      betH = `<div class="vr-rf-card bet open"><span class="vr-eyebrow"><i></i>Aposta aberta</span>
        <p class="vr-say">“${esc(b.text)}”</p>
        <p class="vr-hint">Você ganha se: <b>${esc(b.win || "")}</b></p>
        ${pr ? `<div class="vr-bar me"><i style="width:${Math.round(100 * Math.max(0, pr.v) / Math.max(1, pr.of))}%"></i><span>${Math.max(0, pr.v)}/${pr.of} ${pr.u}</span></div>` : ""}
        <p class="vr-mono">termina em ${esc(U.fmtDur(b.deadline - now))} · prêmio 40 XP + 15 ouro + 1 certeza dele</p></div>`;
    } else if (lk) betH = `<div class="vr-rf-card bet"><span class="vr-eyebrow"><i></i>Apostas</span><p class="vr-hint">Depois do horário de sono ele não aposta. Amanhã tem.</p></div>`;
    else if (heavy) betH = `<div class="vr-rf-card bet"><span class="vr-eyebrow"><i></i>Apostas</span><p class="vr-hint">Modo leve: sem apostas hoje.</p></div>`;
    else {
      const C = candidates(propType === "start30" ? "idle" : propType === "postpone_again" ? "postpone" : propType === "book_page" ? "book" : propType === "daywon" ? "shortday" : "");
      if (propType) { const i = C.findIndex(c => c.type === propType); if (i > 0) C.unshift(C.splice(i, 1)[0]); }
      const c = C.length ? C[propIdx % C.length] : null;
      curCand = c;
      betH = c ? `<div class="vr-rf-card bet"><span class="vr-eyebrow"><i></i>Ele propõe uma aposta</span>
        <p class="vr-say">“${esc(c.text)}”</p><p class="vr-hint">Você ganha se: <b>${esc(c.win)}</b> Prazo: ${esc(U.fmtDur(c.deadline - now))}.</p>
        <div class="vr-row end wrap"><button class="vr-btn ghost sm" data-other ${C.length > 1 ? "" : "disabled"}>Outra</button><button class="vr-btn sm" data-accept>Aceito</button></div></div>`
        : `<div class="vr-rf-card bet"><span class="vr-eyebrow"><i></i>Apostas</span><p class="vr-hint">Nada pra apostar agora.</p></div>`;
    }
    const due = dueErrors(), all = allErrors();
    const duel = `<div class="vr-rf-card"><span class="vr-eyebrow"><i></i>Duelo de erros</span>
      <div class="vr-stats sm"><div><b>${due}</b><small>vencidos</small></div><div><b>${all}</b><small>no total</small></div><div><b>${(VR.S.stats && VR.S.stats.reflexo) || 0}</b><small>duelos ganhos</small></div></div>
      <div class="vr-row end wrap"><button class="vr-btn ghost sm" data-err>Registrar erro</button><button class="vr-btn sm danger" data-duel ${all && !lk ? "" : "disabled"}>Duelar${due ? ` (${due})` : ""}</button></div></div>`;
    const ck = checkinState(), y = yesterdaySentence();
    const night = `<div class="vr-rf-card night"><span class="vr-eyebrow"><i></i>Você se traiu hoje?</span>
      ${y ? `<p class="vr-p">${y.days === 1 ? "Ontem" : `Há ${y.days} dias`} você disse: <b>“${esc(y.txt)}”</b></p>` : ""}
      ${ck.st === "done" ? `<p class="vr-hint ok">Check-in de hoje feito. Frase pra amanhã: “${esc(ck.c.tomorrow)}”</p>`
        : ck.st === "open" ? `<p class="vr-hint">Três respostas curtas. Vale 15 XP fixos.</p><div class="vr-row end"><button class="vr-btn sm" data-ck>Fazer o check-in</button></div>`
        : ck.st === "locked" ? `<p class="vr-hint">Passou do horário de sono. Amanhã à noite tem.</p>` : `<p class="vr-hint">Abre às 20h e fecha no horário de sono.</p>`}</div>`;
    const hv = `<div class="vr-rf-card heavy"><span class="vr-eyebrow"><i></i>Hoje tá pesado</span>
      ${heavy ? `<p class="vr-hint ok">Modo leve ligado até amanhã. Ele não provoca nem aposta.</p><div class="vr-row end wrap"><button class="vr-btn ghost sm" data-hoff>Desligar</button><button class="vr-btn sm" data-heavy ${lk ? "disabled" : ""}>Desafio de 5 min</button></div>`
        : `<p class="vr-hint">Desliga a provocação por hoje e propõe um desafio de 5 minutos.</p><div class="vr-row end"><button class="vr-btn ghost sm" data-heavy ${lk ? "disabled" : ""}>Hoje tá pesado</button></div>`}</div>`;
    const ss = s.session;
    const side = `<div class="vr-rf-card side ${g.i >= 4 ? "" : "lockd"}"><span class="vr-eyebrow"><i></i>Sessão lado a lado</span>
      ${ss ? `<p class="vr-hint ok">Sessão em andamento: ${esc(ss.what)} (${ss.min} min).</p><div class="vr-row end"><button class="vr-btn sm" data-resume>Voltar pra sessão</button></div>`
        : g.i >= 4 ? `<p class="vr-hint">Ele senta do seu lado e trabalha junto enquanto o relógio corre.</p><div class="vr-row end"><button class="vr-btn sm" data-side ${lk ? "disabled" : ""}>Sentar juntos</button></div>`
        : `<p class="vr-hint">Libera quando ele virar <b>Companheiro</b> (faltam ${Math.max(0, STAGES[4].at - g.pts)} pontos). Ele só senta do seu lado quando parar de apostar contra você.</p>`}</div>`;
    return betH + duel + night + hv + side;
  }
  function tabDossier(s) {
    return `<p class="vr-hint">O que ele sabe de você. Ele usa isso pra te questionar, sempre sobre comportamentos. Edite à vontade.</p>
      <div class="vr-rf-dos">${s.dossier.map((d, i) => `<div class="vr-rf-di"><textarea class="vr-in" rows="2" data-di="${i}" maxlength="180">${esc(d)}</textarea><button class="vr-x sm" data-dx="${i}" aria-label="Remover">✕</button></div>`).join("") || `<p class="vr-empty">Dossiê vazio.</p>`}</div>
      <div class="vr-row"><input class="vr-in" data-dnew maxlength="180" placeholder="Ex.: Deixa a revisão pro fim do dia e não faz"><button class="vr-btn sm" data-dadd>Adicionar</button></div>
      <h3 class="vr-h3">Frases do seu pior dia</h3>
      <p class="vr-hint">Três frases que você diz quando trava. Ele só cita no tom Provocador, nunca no modo leve nem depois de virar Companheiro.</p>
      ${[0, 1, 2].map(i => `<label class="vr-f"><span>Frase ${i + 1}</span><input data-w="${i}" maxlength="140" value="${esc(s.worst[i] || "")}" placeholder="${["Ex.: hoje não vale mais a pena começar", "Ex.: amanhã eu faço direito", "Ex.: primeiro preciso organizar tudo"][i]}"></label>`).join("")}
      <div class="vr-row between wrap"><button class="vr-btn ghost sm" data-dreset>Restaurar dossiê inicial</button><button class="vr-btn sm" data-dsave>Salvar</button></div>`;
  }
  function tabHist(s) {
    const pill = x => x === "won" ? `<span class="vr-pill ok">ganhou</span>` : x === "lost" ? `<span class="vr-pill bad">perdeu</span>` : `<span class="vr-pill mid">anulada</span>`;
    const bets = s.bets.slice(0, 30).map(b => `<div class="vr-rf-hi">${pill(b.status)}<div><b>${esc(b.text)}</b><small>${esc(U.fmtDate(b.end || b.ts))}${b.why ? " · " + esc(b.why) : ""}</small></div></div>`).join("");
    const ks = Object.keys(s.checkins).sort().reverse().slice(0, 30);
    const AN = { nao: ["ok", "não se traiu"], pouco: ["gold", "um pouco"], sim: ["bad", "se traiu"] };
    const cks = ks.map(k => { const c = s.checkins[k], a = AN[c.ans] || AN.pouco; const p = k.split("-"); return `<div class="vr-rf-hi"><span class="vr-pill ${a[0]}">${a[1]}</span><div><b>“${esc(c.tomorrow)}”</b><small>${p[2]}/${p[1]}${c.did ? " · fez: " + esc(tr(c.did, 70)) : ""}${c.avoided ? " · evitou: " + esc(tr(c.avoided, 70)) : ""}</small></div></div>`; }).join("");
    const won = s.bets.filter(b => b.status === "won").length, lost = s.bets.filter(b => b.status === "lost").length;
    return `<div class="vr-stats sm"><div><b>${won}</b><small>apostas ganhas</small></div><div><b>${lost}</b><small>perdidas</small></div><div><b>${ks.length}</b><small>check-ins</small></div><div><b>${s.dutiesDone}</b><small>deveres vencidos</small></div></div>
      <h3 class="vr-h3">Apostas</h3><div class="vr-rf-hist">${bets || `<p class="vr-empty">Nenhuma aposta ainda.</p>`}</div>
      <h3 class="vr-h3">Check-ins da noite</h3><div class="vr-rf-hist">${cks || `<p class="vr-empty">Nenhum check-in ainda. Abre às 20h.</p>`}</div>`;
  }
  function tabTone(S, g) {
    const T = [["acolhedor", "Acolhedor", "Mostra o que falta, sem bronca."], ["tatico", "Tático", "Direto ao ponto, com dados."], ["provocador", "Provocador", "Te cutuca com o que você não quer ser."], ["silencio", "Silêncio", "Não fala nada sozinho. Só aparece aqui."]];
    const sample = k => k === "silencio" ? "…" : (B.greet[k] || B.greet.acolhedor)[1];
    return `<div class="vr-rf-tones" role="radiogroup">${T.map(([k, n, d]) => `<button class="vr-rf-tone ${S.settings.tone === k ? "on" : ""}" data-tone="${k}" role="radio" aria-checked="${S.settings.tone === k}"><b>${n}</b><small>${d}</small><em>“${esc(sample(k))}”</em></button>`).join("")}</div>
      <p class="vr-hint">Em qualquer tom ele nunca fala de saúde, remédios, família, corpo ou dinheiro: só de comportamentos. Depois do horário de sono, só manda dormir. Fala sozinho no máximo 6 vezes por dia, com 10 minutos de intervalo.</p>
      <h3 class="vr-h3">Como ele evolui</h3>
      <div class="vr-rf-ladder">${STAGES.map((x, i) => `<div class="vr-rf-step ${i === g.i ? "on" : i < g.i ? "past" : ""}"><b>${i + 1}. ${x.n}</b><small>${esc(x.d)}</small><span class="vr-mono">${x.at} pts</span></div>`).join("")}</div>
      <p class="vr-hint">Pontos: cada ação real 1 · aposta ganha 8 · dever vencido 4 · duelo ganho 3 · check-in 2. Você tem <b>${g.pts}</b>. Ele nunca é derrotado: no fim, ele se integra.</p>`;
  }
  function bind(sh) {
    const b = sh.body, $ = q => b.querySelector(q), on = (q, fn) => { const e = $(q); if (e) e.onclick = fn; };
    b.querySelectorAll("[data-tab]").forEach(x => x.onclick = () => { tab = x.dataset.tab; sh.body.scrollTop = 0; draw(sh); });
    on("[data-other]", () => { propIdx++; propType = ""; draw(sh); });
    on("[data-accept]", () => { const r = accept(curCand); if (r) { sh._line = tone() === "silencio" ? "" : U.pick(["Fechado. Eu já ganhei essa, só falta você confirmar.", "Aposta feita. Me prova errado.", "Combinado. Eu tô contando com o seu ‘depois’."]); VR.toast("Aposta aceita. Prazo: " + esc(U.fmtDur(r.deadline - Date.now())) + ".", "ok"); draw(sh); } });
    on("[data-duel]", () => { sh.close(true); VR.reflexoDuel(); });
    on("[data-err]", () => errorSheet());
    on("[data-ck]", () => checkinSheet());
    on("[data-heavy]", () => heavySheet());
    on("[data-hoff]", () => { st().heavy = ""; VR.save(); draw(sh); });
    on("[data-side]", () => sessionPicker());
    on("[data-resume]", () => sessionSheet());
    b.querySelectorAll("[data-tone]").forEach(x => x.onclick = () => { VR.S.settings.tone = x.dataset.tone; VR.save(); sh._line = x.dataset.tone === "silencio" ? "" : line("greet"); draw(sh); });
    const s = st();
    b.querySelectorAll("[data-di]").forEach(x => x.onchange = () => { const v = x.value.trim(); if (v) s.dossier[+x.dataset.di] = v.slice(0, 180); VR.save(); });
    b.querySelectorAll("[data-dx]").forEach(x => x.onclick = () => { s.dossier.splice(+x.dataset.dx, 1); VR.save(); draw(sh); });
    on("[data-dadd]", () => { const i = $("[data-dnew]"), v = i.value.trim(); if (!v) return; s.dossier.push(v.slice(0, 180)); VR.save(); draw(sh); });
    const dn = $("[data-dnew]"); if (dn) dn.onkeydown = e => { if (e.key === "Enter") { e.preventDefault(); $("[data-dadd]").click(); } };
    on("[data-dreset]", () => { VR.confirm("Restaurar dossiê?", "Volta para as frases iniciais. As suas edições somem.", "Restaurar", "Cancelar").then(ok => { if (ok) { s.dossier = DOSSIE0.slice(); VR.save(); VR.openPanel("reflexo"); tab = "dossie"; rerender(); } }); });
    on("[data-dsave]", () => {
      b.querySelectorAll("[data-di]").forEach(x => { const v = x.value.trim(); if (v) s.dossier[+x.dataset.di] = v.slice(0, 180); });
      s.worst = [0, 1, 2].map(i => (($(`[data-w="${i}"]`) || {}).value || "").trim().slice(0, 140));
      VR.save(); VR.toast("Dossiê salvo. Ele leu.", "ok");
    });
    b.querySelectorAll("[data-w]").forEach(x => x.onchange = () => { s.worst[+x.dataset.w] = x.value.trim().slice(0, 140); VR.save(); });
  }

  VR.registerPanel("reflexo", { title: "Lago dos Espelhos", desc: "O Reflexo: apostas, duelo de erros, check-in da noite, modo leve", group: "vida", icon: "mirror", open });

  /* ---------------- persona no NPC do mapa ---------------- */
  if (VR.NPCS && VR.NPCS.reflexo) {
    const n = VR.NPCS.reflexo;
    n.role = "o você que venceu";
    n.intro = "Eu sou o Theus que venceu: o que monta o sistema perfeito e nunca executa. Eu tenho razão sobre o seu passado. Me prova errado sobre o seu futuro.";
    n.lines = { acolhedor: B.greet.acolhedor, tatico: B.greet.tatico, provocador: B.greet.provocador, silencio: ["…"] };
  }
  const origLine = VR.npcLine;
  VR.npcLine = function (id) {
    if (id === "reflexo" && VR.S) { try { if (tone() === "silencio") return "…"; const l = line("greet"); if (l) return l; } catch (e) {} }
    return typeof origLine === "function" ? origLine.apply(this, arguments) : "";
  };

  /* ---------------- API pública ---------------- */
  VR.Reflexo = {
    say: (trigger, ctx, opt) => say(trigger, ctx, opt),
    line: (trigger, ctx) => line(trigger, ctx),
    stage: () => stage(),
    bet: () => (VR.S ? st().bet : null),
    open: arg => VR.openPanel("reflexo", arg),
    candidates: hint => candidates(hint),
    accept: c => accept(typeof c === "string" ? candidates().find(x => x.type === c) : c),
    check: () => checkBet(),
    checkin: o => saveCheckin(o || {}),
    heavy: () => heavySheet(),
    session: o => startSession(o || { min: 25, area: "estudo", what: "Foco" }),
    state: () => st(),
    flush: () => flush(),
    tick: () => tick(),
    STAGES, BANK: B
  };
})(window.VR);
