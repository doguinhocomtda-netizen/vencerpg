/* ==========================================================================
   Dojo da Memória v3 — Núcleo, Dados Limpos (Zero Direito), CRUD de Palácios e IA
   ========================================================================== */

window.DEFAULT_DATA = (() => {
  const universes = [
    { d: "0", name: "Década 00–09", short: "00–09" },
    { d: "1", name: "Década 10–19", short: "10–19" },
    { d: "2", name: "Década 20–29", short: "20–29" },
    { d: "3", name: "Década 30–39", short: "30–39" },
    { d: "4", name: "Década 40–49", short: "40–49" },
    { d: "5", name: "Década 50–59", short: "50–59" },
    { d: "6", name: "Década 60–69", short: "60–69" },
    { d: "7", name: "Década 70–79", short: "70–79" },
    { d: "8", name: "Década 80–89", short: "80–89" },
    { d: "9", name: "Década 90–99", short: "90–99" }
  ];

  const paoRows = [
    ["00","Otto","Dirigindo","Ônibus"],["01","Apu","Dando de mamar","Mamadeira"],["02","Dr. Hilman","Escutando","Estetoscópio"],["03","Edna","Subindo","Árvore"],["04","Homer","Comendo","Donut"],["05","Sideshow Bob","Esfaqueando","Facão"],["06","Bart","Andando","Skate"],["07","Mr. Burns","Deitado doente","Maca"],["08","Jullienstein","Costurando","Braço"],["09","Prefeito","Roubando","Maleta de dinheiro"],
    ["10","Nanda","Caindo","Rede"],["11","Arthur","Perna quebrada","Muleta"],["12","Douglas","Fumando","Vape"],["13","Emilly","Quebrando","Vaso sanitário"],["14","Hebert","Cavalgando","Cavalo"],["15","Samuca","Jogando","Bola"],["16","Bigbig","Atendendo","Telefone"],["17","Maynara","Derrubando","Canetas"],["18","Gabriella","Caindo de cara no chão","Bike"],["19","Pedro","Socando","Uno"],
    ["20","Olaf","Derretendo","Tocha"],["21","Anton","Cozinhando","Rato"],["22","Dory","Conversando com uma baleia","Baleia"],["23","Estrela","Sendo dentista","Aparelho"],["24","Hank","Entrando na cafeteria","Café"],["25","Senhor Incrível","Esganando","Anão"],["26","Buzz Lightyear","Voando","Asas"],["27","Mike Wazowski","Acertando partes íntimas","Testículo"],["28","Gelado","Bebendo água","Bebedouro"],["29","Porquinho","Sendo um cofre","Moedas"],
    ["30","Orochimaru","Abrindo a boca","Língua enorme"],["31","Akamaru","Mijando no poste","Orelhas de cachorro"],["32","Deidara","Explodindo","Pássaro"],["33","Ero-Sennin","Escrevendo livro","Sapo gigante"],["34","Hidan","Se perfurando","Foice tripla"],["35","Sasori","Manipulando fios de chakra","Marionete"],["36","Bee","Rimando","Polvo"],["37","Madara","Invocando meteoro","Leque gigante"],["38","Gaara","Controlando areia","Cumbuca de areia"],["39","Pain","Atirando um prego","Piercing"],
    ["40","Okoye","Cutucando","Lança"],["41","Arqueiro Verde","Fazendo flexão","Barra fixa"],["42","Deadpool","Cortando os pulsos","Katana"],["43","Estelar","Abraçando","Gato"],["44","Hulk","Sacudindo","Loki"],["45","Superman","Atirando laser","Olhos"],["46","Batman","Máscara","Morcego"],["47","Magneto","Controlando metal","Capacete"],["48","Groot","Regando","Plantas"],["49","Professor X","De cadeira de rodas","De cadeira de rodas"],
    ["50","Oni","Cuspindo fogo","Baseball"],["51","Annabelle","Girando a cabeça","Boneca"],["52","Doutor Peste","Dissecando","Foice"],["53","Edward Crepúsculo","Chupando sangue","Dentes de vampiro"],["54","Homem Marshmallow","Crescendo","Marshmallow"],["55","Samara","Molhada","Poço"],["56","Babadook","Entrar no","Armário"],["57","Maria Sangrenta","Menstruando","Espelho"],["58","Goatman","Pulando","Pé de cabra"],["59","Pennywise","Se fantasiar de palhaço","Balões"],
    ["60","NRG","Assar","Fogão"],["61","Arraia a Jato","Atirar pelo rabo","Rabo"],["62","Diamante","Transformar a mão em uma ponta","Diamante"],["63","Eco Eco","Gritar","Caixa de som"],["64","Homem Vômito","Vomitando","Vômito"],["65","Caterpillar","Se metamorfosear","Borboleta"],["66","Bala de Canhão","Rolar","Canhão"],["67","Macaco Aranha","Escalar parede","Teia"],["68","Gosma","Abduzir","Nave espacial"],["69","Penny Frust","Colocar a pessoa pra dormir","Pó mágico"],
    ["70","Odin","Lançar raios","Martelo"],["71","Atena","Se defendendo com escudo","Escudo"],["72","Dionísio","Bebendo","Vinho"],["73","Euros","Tocando","Violino"],["74","Hermes","Correndo","Sapatos"],["75","Cérbero","Latindo","Cachorro"],["76","Basilisco","Ter um rabo de cobra","Galo"],["77","Medusa","Petrificando as pessoas","Cobras"],["78","Gaia","Ter raízes nos pés","Cabelo verde"],["79","Poseidon","Manipulando a água","Água"],
    ["80","Osvaldo","Fazendo pole dance","Garrafa"],["81","Ailton","Dando mão de vaca","Vaca"],["82","Daniel","Fazendo baseball shock","Arma"],["83","Everton","Aplicando bomba","Seringa"],["84","Herbinho","Quebrar o braço","Braço"],["85","Carol","Sendo jogada","Quimono rosa"],["86","Biriba","Aplicando botinha","Hambúrguer"],["87","Marx Engels","Ganhando um troféu","Troféu"],["88","Junior","Bolar","Maconha"],["89","Péricles","Tocar cavaquinho","Cavaquinho"],
    ["90","Vovó","Cuidar do passarinho","Passarinho"],["91","Lola Bunny","Acertando uma cesta de basquete","Cesta / garrafão"],["92","Patolino","Fazer mágica","Cetro de cristal"],["93","Eufrazino","Alimentando o Taz","Diabo da Tasmânia"],["94","Hortelino","Caçando o Pernalonga","Espingarda"],["95","Chiquinho Gavião","Bicando um frango","Frango"],["96","Bruxa","Varrendo","Vassoura"],["97","Marvin, o Marciano","Dirigindo foguete","Foguete"],["98","Gaguinho","Gaguejando","Terno azul"],["99","Pepe Le Pew","Passando perfume","Perfume"]
  ];
  const pao = {};
  paoRows.forEach(([c, p, a, o]) => (pao[c] = { p, a, o }));

  const mk = (id, name, rooms, active = true) => ({
    id, name, active, lastUsed: null, lastPayload: "",
    loci: rooms.flatMap(([room, items]) => items.map(n => ({ name: n, room })))
  });

  const palaces = [
    mk("ricardinho", "Casa do Ricardinho", [
      ["Entrada", ["Grade na porta","Chinelo no tapete do vizinho","Livros do Breaking Bad","Sapato azul","Estante de madeira","Saco com areia","Caixas de areia","Cortina","Tela na janela"]],
      ["Sala", ["Sofá","Gato galego no braço do sofá","Mesa redonda","Aspirador","2 cumbucas de ração","Pena na parede","Caixa de areia preta","Quadros de flores"]],
      ["Escritório", ["Porta do escritório","Barril de Brahma","Cadeira virada pra parede","Violão","1 gato na parede","2 gatos na parede","Violão preto","Cadeira","Maconha","Lixeira em miniatura","Caixa com isqueiros"]],
      ["Quarto", ["Porta do quarto","Cama grande"]],
      ["Banheiro", ["Porta do banheiro","Privada com a tampa quebrada","Pia"]],
      ["Cozinha", ["Entrada da cozinha","Gato branco fofo","Pote com ração","Saco de ração","Termogênico","Fogão com panelas","Geladeira"]]
    ], true),
    mk("daniel", "Casa do Daniel", [
      ["Sala", ["Porta","Fechadura elétrica","Mesa","Bananas","Cadeiras","Lustre","Sofá","TV","Rack","Kira","Porta de vidro","Rack embaixo do espelho","Quadro de crochê"]],
      ["Cozinha", ["Pia","2 tesouras","Escorredor de prato","Lixeiro","Fogão","Água quente","Whey","Prateleira","Pote de café","Geladeira","Micro-ondas","Air-fryer","Liquidificador","Bebedouros","Banco rosa","Comida e água da Kyra"]],
      ["Banheiro", ["Maçaneta quebrada","Toalha","Box","Privada"]],
      ["Quarto", ["Tapete de borracha","Guarda-roupa","Cama","Kindle","Ar-condicionado","Câmera","Cama da Kyra","Banheiro","Johnson's Baby"]],
      ["Quarto Dani", ["Cama na diagonal","Prancha de passar","Ferro","Guitarra"]]
    ], true),
    mk("castelo", "Castelo Medieval", [
      ["Sala da Guerra", ["Armadura","Baú aberto","Arcos","Armas","Escudos"]],
      ["Dispensa", ["Vasos de água","Sacos de grãos","Estante","Pedaço de carne","Queijo","Salsicha","Caixas","Cesta de pão","Garrafa de vinho verde","Barris"]],
      ["Cozinha", ["Gabinete","Mini velas","Mesa redonda","Uvas","Garrafa de suco de uva","Candelabro grande","Banco","Mesa","Pães saltitantes","2 copos de cerveja"]],
      ["Bar", ["Vassoura","Palco do bar","Peixe frito","Sal","Banquinho","Escudo do Palmeiras","Barril de rum","Piano","Cadeira do piano","Canto de leitura com livro aberto"]],
      ["Quarto do Servente", ["Banheira","Escova da banheira","Cortina de madeira","Quadro de afazeres","Cama","Mesa","Garrafa","2 copos","Vela","Pães duros","Banquinho","Rede","Varal com roupas","Banco pra anão","Balde de água"]]
    ], true),
    mk("cabana", "Cabana", [
      ["Sala", ["Cerca da entrada","Porta de vidro","Mesa de madeira","Cortinas","Sofá grande","TV com controle","Mesinha de centro","Licor","Escada","Mesa de jantar","Balcão","Cooktop","Cafeteira","Geladeira","2 garrafas de água","Pia com torneira"]],
      ["Quarto", ["Porta do quarto","Cama com pétalas de rosa","Escrivaninha","Janela com cortinas","Guarda-roupa","Roupões","Ar-condicionado"]],
      ["Banheiro", ["Porta do banheiro","Box enorme","Pia","Privada","Armariozinho","Porta-velas"]],
      ["Varanda", ["Porta da varanda","Rede no chão","Hidromassagem","Cadeiras confortáveis","Janela"]],
      ["Externa", ["Fogueira","Bancos de madeira","Balanço","2 redes"]]
    ], false),
    mk("aldepark", "Condomínio Aldepark", [
      ["Portaria", ["Entrada dos carros","Porta de pedestres","Saída dos carros","Janela do porteiro","Porteiro","Encomendas","Porta dos blocos","Escada direita","Escritório","Chão avermelhado"]],
      ["Lazer e Hall", ["Piscina em P","Cadeiras de piscina","Porta da piscina","Quadra","Banco de madeira","Pergolado com flores","Sinuca","Tacos","Hall","Elevadores","Botão do elevador","Escadas","Salão de jogos","Espelho","Mesa de centro"]]
    ], false),
    mk("atlanta", "Atlanta", [
      ["Cozinha", ["Caixas","Cesta de vegetais","Saco de arroz","Mesa","Azeite","Facão","Tábua","Peixe com temperos","Pratos limpos","Peixe congelado","Pratos sujos","Manteiga","Forno de peixe","Frigideira com ovo","Chaleira","Sopa","Utensílios","Forno de polvo","Pão duro","Soprador"]]
    ], false),
    mk("natacao", "Natação da Jú", [
      ["Piscina", ["Pia externa","Placa de molhado","Espelho torto","Cadeira","Saboneteira","Privada","Arquibancada","Caixa de som","Macarrão de espuma","Estante de pranchas","Chuveiro","Escada da piscina","Piscina","Raia da Jú"]]
    ], false)
  ];

  const surgery = {
    "46": { why: "“Máscara” é substantivo, não verbo.", a: ["Arremessando batarangue", "Puxando com bat-gancho", "Socando com manopla"], o: ["Batarangue", "Morcego"] },
    "49": { why: "Ação e Objeto repetem “De cadeira de rodas”.", a: ["Lendo mentes (dedos na têmpora)", "Paralisando a mente", "Atropelando com a cadeira"], o: ["Capacete Cérebro", "Cadeira de rodas"] },
    "55": { why: "“Molhada” é estado passivo.", a: ["Rastejando para fora da TV", "Puxando para dentro do poço", "Encharcando com cabelo pingando"], o: ["Poço", "TV chiando"] },
    "56": { why: "“Entrar no” é frase incompleta.", a: ["Arrastando para dentro do armário", "Arranhando com garras"], o: ["Armário", "Livro pop-up"] },
    "07": { why: "“Deitado doente” é passivo.", a: ["Batendo as pontas dos dedos", "Soltando os cães"], o: ["Maca", "Barra de urânio"] },
    "11": { why: "“Perna quebrada” é estado.", a: ["Golpeando com a muleta", "Engessando à força"], o: ["Muleta"] },
    "23": { why: "“Sendo dentista” não tem movimento.", a: ["Arrancando dentes com alicate", "Perfurando com motorzinho"], o: ["Aparelho"] },
    "29": { why: "“Sendo um cofre” é passivo.", a: ["Engolindo moedas", "Estourando em moedas"], o: ["Moedas"] },
    "76": { why: "“Ter um rabo de cobra” é atributo.", a: ["Chicoteando com rabo de cobra", "Bicando com veneno"], o: ["Galo"] },
    "78": { why: "“Ter raízes nos pés” é atributo.", a: ["Prendendo com raízes vivas", "Fazendo brotar cipós"], o: ["Cabelo verde"] },
    "85": { why: "“Sendo jogada” é voz passiva.", a: ["Arremessando no tatame", "Estrangulando na gola"], o: ["Quimono rosa"] },
    "84": { why: "Ação e Objeto repetem “braço”.", a: ["Torcendo no arm-lock", "Quebrando ao meio"], o: ["Gesso", "Tipoia"] }
  };

  // Apenas palavras abstratas gerais, filosóficas e literárias (zero jurídico!)
  const abstractWords = [
    ["efêmero","É-FÊMUR: um fêmur de gelo derretendo ao sol em segundos","Bolha de sabão estourando na ponta do nariz"],
    ["ressignificar","RE-SIGNO: um signo do zodíaco sendo repintado com spray","Moldura quebrada virando escultura nova"],
    ["resiliência","Mola de aço voltando à forma depois que um elefante pisa","Bambu vergando no vendaval e chicoteando de volta"],
    ["paradigma","PARA-ENIGMA: placa de PARE gigante com um enigma gravado","Óculos que mudam a cor do mundo inteiro ao trocar"],
    ["empatia","EM-PATA: calçar os sapatos gastos de outra pessoa","Duas pessoas trocando de pele como casacos"],
    ["melancolia","MELÃO-CÓLIA: melão chorando gotas cinzas na janela","Violino tocando sozinho num quarto chuvoso"],
    ["nostalgia","NOSSA-ALGIA: fita cassete antiga com dor de dente","Fotografia amarelada ganhando movimento na mão"],
    ["ambiguidade","Moeda girando no ar mostrando cara e coroa juntas","Placa de estrada apontando para dois lados opostos"],
    ["utopia","UTO-PIA: pia de ouro flutuando nas nuvens","Ilha luminosa que recua quando o barco chega perto"],
    ["hipocrisia","HIPO-CRISE: hipopótamo pregando dieta escondendo um bolo","Máscara sorridente rachando no meio"],
    ["procrastinar","PRO-CASTOR: castor empurrando uma pilha de relógios","Despertador socado que volta a tocar mais alto"],
    ["serendipidade","SEREIA-DIP: sereia tropeçando num baú de ouro","Pescar uma bota furada e cair um diamante de dentro"],
    ["altruísmo","ALTO: gigante entregando seu próprio coração aceso","Bombeiro dividindo sua máscara no fogo"],
    ["inefável","IN-FÁBULA: livro de fábulas com fecho de cadeado","Abrir a boca e sair um feixe de luz em vez de som"],
    ["idiossincrasia","IDIO-SINCRO: relógio batendo no ritmo contrário a todos","Impressão digital gigante brilhando em neon"],
    ["iminente","Meteoro travado a um palmo do telhado","Gota pesada prestes a cair da torneira"],
    ["perspicaz","PERSPI-GAZ: gato de lupa achando agulha no palheiro","Águia fisgando uma moeda lá das nuvens"],
    ["hegemonia","É-GEMA: gema gigante ocupando toda a frigideira","Peça de rei de chumbo dominando o tabuleiro"],
    ["dicotomia","DICIO-TOMIA: dicionário serrado exatamente ao meio","Maçã partida metade branca, metade preta"],
    ["sinergia","SINO-ENERGIA: sino que acende uma rua inteira ao bater","Duas engrenagens soltando faíscas juntas"],
    ["entropia","ENTRO-PIA: pia transbordando peças espalhadas pelo chão","Castelo de cartas desmoronando em câmera lenta"],
    ["eloquente","ELO-QUENTE: elo de corrente incandescente saindo da boca","Microfone de ouro vibrando a sala"],
    ["pragmático","PRAGA: chave inglesa apertando o cano sem rodeios","Canivete cortando o nó de uma vez"],
    ["vicissitude","VÍCIO-ROLETA: roda-gigante virando entre sol e tempestade","Montanha-russa despencando no escuro"],
    ["plenitude","Taça de cristal preenchida até a borda brilhando","Sol ocupando o horizonte inteiro"],
    ["paradoxo","PARA-DOXO: escada de Escher subindo para baixo","Cubo de gelo pegando fogo azul"]
  ];

  const sampleTexts = [
    {
      id: "camoes",
      title: "Amor é fogo que arde sem se ver — Luís de Camões",
      source: "Poema clássico",
      chunkSize: 0, // 0 = por linha/verso
      text: "Amor é fogo que arde sem se ver;\nÉ ferida que dói, e não se sente;\nÉ um contentamento descontente;\nÉ dor que desatina sem doer.\nÉ um não querer mais que bem querer;\nÉ um andar solitário entre a gente;\nÉ nunca contentar-se de contente;\nÉ um cuidar que ganha em se perder."
    },
    {
      id: "pessoa",
      title: "Autopsicografia — Fernando Pessoa",
      source: "Poema clássico",
      chunkSize: 0,
      text: "O poeta é um fingidor.\nFinge tão completamente\nQue chega a fingir que é dor\nA dor que deveras sente.\nE os que leem o que escreve,\nNa dor lida sentem bem,\nNão as duas que ele teve,\nMas só a que eles não têm."
    }
  ];

  return { universes, pao, palaces, surgery, abstractWords, sampleTexts };
})();

/* ================= UTILITÁRIOS ================= */
window.U = {
  $: (s, r = document) => r.querySelector(s),
  $$: (s, r = document) => [...r.querySelectorAll(s)],
  esc: s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])),
  norm: s => String(s ?? "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim(),
  pad: n => String(n).padStart(2, "0"),
  rand: n => Math.floor(Math.random() * n),
  pick: arr => arr[Math.floor(Math.random() * arr.length)],
  shuffle: a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; },
  median: arr => { if (!arr || !arr.length) return null; const s = [...arr].sort((a, b) => a - b); const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; },
  mean: arr => arr && arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : null,
  ms: v => v == null ? "—" : v >= 10000 ? (v / 1000).toFixed(1) + "s" : Math.round(v) + "ms",
  hoursAgo: ts => ts ? (Date.now() - ts) / 3600000 : Infinity,
  fmtH: h => h < 1 ? Math.max(1, Math.round(h * 60)) + "min" : h < 48 ? Math.round(h) + "h" : Math.round(h / 24) + "d",
  STOP: new Set("a o e as os um uma uns umas de do da dos das no na nos nas em com para pra por pelo pela que se seu sua ao aos".split(" ")),
  keywords(s) { return U.norm(s).split(" ").filter(w => w.length >= 3 && !U.STOP.has(w)); },
  lev(a, b) {
    const m = a.length, n = b.length; if (!m) return n; if (!n) return m;
    let prev = Array.from({ length: n + 1 }, (_, i) => i);
    for (let i = 1; i <= m; i++) { const cur = [i]; for (let j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); prev = cur; }
    return prev[n];
  },
  similar(answer, target) {
    const a = U.norm(answer), t = U.norm(target);
    if (!a) return 0; if (a === t) return 1;
    const r = 1 - U.lev(a, t) / Math.max(a.length, t.length);
    const tk = U.keywords(target), ak = U.keywords(answer);
    let hit = 0; tk.forEach(w => { if (ak.some(x => x.slice(0, 4) === w.slice(0, 4) || U.lev(x, w) <= 1)) hit++; });
    return Math.max(r, tk.length ? hit / tk.length : 0);
  },
  wordLCS(a, b) {
    const x = U.norm(a).split(" ").filter(Boolean), y = U.norm(b).split(" ").filter(Boolean);
    if (!y.length) return 0;
    const d = Array.from({ length: x.length + 1 }, () => new Array(y.length + 1).fill(0));
    for (let i = 1; i <= x.length; i++) for (let j = 1; j <= y.length; j++) d[i][j] = x[i - 1] === y[j - 1] ? d[i - 1][j - 1] + 1 : Math.max(d[i - 1][j], d[i][j - 1]);
    return d[x.length][y.length] / Math.max(y.length, x.length);
  },
  toast(msg) {
    const box = U.$("#toastBox"); if (!box) return;
    const el = document.createElement("div"); el.className = "toast-msg"; el.textContent = msg;
    box.appendChild(el);
    setTimeout(() => el.remove(), 2700);
  },
  beep(freq = 880, dur = 0.04, vol = 0.05) {
    try { U._ac = U._ac || new (window.AudioContext || window.webkitAudioContext)(); const o = U._ac.createOscillator(), g = U._ac.createGain(); o.frequency.value = freq; g.gain.value = vol; o.connect(g); g.connect(U._ac.destination); o.start(); o.stop(U._ac.currentTime + dur); } catch (e) {}
  },
  download(name, text, type = "text/plain;charset=utf-8") {
    if (window.DojoNative && DojoNative.saveFile) { try { DojoNative.saveFile(name, String(text)); return; } catch (e) {} }
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  },
  dictate(onText, onState) {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { U.toast("Ditado por voz não suportado neste navegador."); return null; }
    const rec = new SR();
    rec.lang = "pt-BR"; rec.interimResults = true; rec.continuous = false;
    rec.onstart = () => onState && onState(true);
    rec.onend = () => onState && onState(false);
    rec.onerror = () => onState && onState(false);
    rec.onresult = e => { onText([...e.results].map(r => r[0].transcript).join(" ")); };
    rec.start();
    return rec;
  },
  icons(root = document) {
    if (window.lucide) try { window.lucide.createIcons({ attrs: { class: "lucide" }, nameAttr: "data-lucide" }); } catch (e) {}
  }
};

/* ================= STORE PERSISTENTE COM CRUD DE PALÁCIOS E LEITURA ================= */
window.Store = (() => {
  const KEY = "dojo-memoria-v8";            // v8 começa do zero
  const PREV_KEY = "dojo-memoria-v3";       // dados da v3–v7 (ficam guardados, nunca apagados)
  const clone = o => JSON.parse(JSON.stringify(o));

  const makeChunks = (text, chunkSize = 0) => {
    const cleaned = String(text || "").trim();
    if (!cleaned) return [];
    if (!chunkSize || chunkSize <= 0) {
      return cleaned.split(/\r?\n/).map(s => s.trim()).filter(Boolean).map(t => ({ text: t, note: "", best: null }));
    }
    const words = cleaned.replace(/\s+/g, " ").split(" ").filter(Boolean);
    const out = [];
    for (let i = 0; i < words.length; i += chunkSize) {
      out.push({ text: words.slice(i, i + chunkSize).join(" "), note: "", best: null });
    }
    return out;
  };

  const defaults = () => ({
    version: 3,
    pao: Object.fromEntries(Array.from({ length: 100 }, (_, i) => [String(i).padStart(2, "0"), { p: "", a: "", o: "" }])),
    paoHistory: [],
    flags: {},
    codeStats: {},
    palaces: [],
    lociStats: {},
    sessions: [],
    scenes: [],
    abstract: {},
    customWords: [],
    library: [],
    records: { ml80Score: 0, ml80Time: null },
    settings: {
      theme: "light",
      restHours: 72, targetMs: 1500,
      latencyCount: 20, latencyElement: "PAO", latencyMode: "foco", latencyDecade: "all", latencyInput: "tap",
      flashMs: 1200, flashItems: 10, flashGroup: 2, flashBeep: true, flashAdaptive: true,
      mlDigits: 80, mlSeconds: 60, mlStep: 2,
      abstractSeconds: 3, sceneThreshold: 70, geminiKey: "", geminiModel: "gemini-2.5-flash"
    }
  });

  let s;
  const memFallback = {};
  const safeGet = k => { try { return window.localStorage ? localStorage.getItem(k) : memFallback[k] || null; } catch (e) { return memFallback[k] || null; } };
  const safeSet = (k, v) => { memFallback[k] = v; try { if (window.localStorage) localStorage.setItem(k, v); } catch (e) {} };

  function load() {
    try { const raw = safeGet(KEY); s = raw ? JSON.parse(raw) : null; } catch (e) { s = null; }
    if (!s) {
      s = defaults();
      safeSet(KEY, JSON.stringify(s));
    }
    const d = defaults();
    for (const k in d) if (s[k] === undefined) s[k] = d[k];
    for (const k in d.settings) if (s.settings[k] === undefined) s.settings[k] = d.settings[k];
  }
  function save() { safeSet(KEY, JSON.stringify(s)); }
  load();

  const api = {
    get s() { return s; },
    save,
    makeChunks,
    reset() { s = defaults(); save(); },
    hasPrevious() { try { const r = safeGet(PREV_KEY); return !!(r && r.length > 20); } catch (e) { return false; } },
    previousData() { try { const r = safeGet(PREV_KEY); return r ? JSON.parse(r) : null; } catch (e) { return null; } },
    restorePrevious() { const r = safeGet(PREV_KEY); if (!r) return false; safeSet(KEY, r); load(); save(); return true; },
    importJSON(txt) { const parsed = JSON.parse(txt); safeSet(KEY, JSON.stringify(parsed)); load(); save(); },
    exportJSON() { return JSON.stringify(s, null, 2); },
    codes: Array.from({ length: 100 }, (_, i) => U.pad(i)),

    // Estatísticas PAO
    cs(code) { return s.codeStats[code] || (s.codeStats[code] = { s: [], hit: 0, err: 0, last: 0 }); },
    recordCode(code, ms, ok) {
      const c = api.cs(code);
      if (ms != null && ok) { c.s.push(Math.round(ms)); if (c.s.length > 15) c.s.shift(); }
      ok ? c.hit++ : c.err++;
      c.last = Date.now();
    },
    touchCode(code, ok = true) { const c = api.cs(code); ok ? c.hit++ : c.err++; c.last = Date.now(); },
    codeMedian(code) { const c = s.codeStats[code]; return c && c.s.length ? U.median(c.s.slice(-8)) : null; },
    codeErrRate(code) { const c = s.codeStats[code]; return c && c.hit + c.err ? c.err / (c.hit + c.err) : 0; },
    overdueCodes() { return api.codes.filter(c => U.hoursAgo(s.codeStats[c]?.last) >= s.settings.restHours); },
    slowCodes(n = 10) { return api.codes.map(c => ({ c, m: api.codeMedian(c) })).filter(x => x.m != null).sort((a, b) => b.m - a.m).slice(0, n); },
    codeWeight(code) {
      const m = api.codeMedian(code), t = s.settings.targetMs;
      let w = m == null ? 3 : Math.max(0.3, m / t) ** 2;
      w += api.codeErrRate(code) * 4;
      if (U.hoursAgo(s.codeStats[code]?.last) >= s.settings.restHours) w += 1.5;
      if (s.flags[code]) w += 2;
      return w;
    },
    weightedCodes(n, pool = api.codes) {
      const out = []; const ws = pool.map(c => api.codeWeight(c));
      for (let k = 0; k < n; k++) {
        let tot = ws.reduce((a, b) => a + b, 0), r = Math.random() * tot, i = 0;
        while (r > ws[i] && i < ws.length - 1) { r -= ws[i]; i++; }
        if (out[out.length - 1] === pool[i] && pool.length > 1) { k--; continue; }
        out.push(pool[i]);
      }
      return out;
    },

    // CRUD Completo de Palácios e Lóci
    activePalaces() { return s.palaces.filter(p => p.active && p.loci.length > 0); },
    palaceRestLeft(p) { return Math.max(0, s.settings.restHours - U.hoursAgo(p.lastUsed)); },
    palaceReady(p) { return api.palaceRestLeft(p) <= 0; },
    nextPalace() {
      const act = api.activePalaces(); if (!act.length) return null;
      const ready = act.filter(api.palaceReady);
      const pool = ready.length ? ready : act;
      return [...pool].sort((a, b) => (a.lastUsed || 0) - (b.lastUsed || 0))[0];
    },
    usePalace(id, label = "") {
      const p = s.palaces.find(x => x.id === id);
      if (p) { p.lastUsed = Date.now(); if (label) p.lastPayload = label; save(); }
      return p;
    },
    addPalace(name, firstRoom = "Entrada") {
      const p = { id: "pal_" + Date.now(), name: name.trim() || "Novo Palácio", active: true, lastUsed: null, lastPayload: "", loci: [] };
      if (firstRoom) p._defaultRoom = firstRoom;
      s.palaces.push(p); save(); return p;
    },
    deletePalace(id) {
      const idx = s.palaces.findIndex(p => p.id === id);
      if (idx >= 0) { s.palaces.splice(idx, 1); save(); return true; }
      return false;
    },
    addLocus(palaceId, name, room = "Geral") {
      const p = s.palaces.find(x => x.id === palaceId);
      if (!p || !name.trim()) return null;
      p.loci.push({ name: name.trim(), room: room.trim() || "Geral" });
      save(); return p.loci[p.loci.length - 1];
    },
    updateLocus(palaceId, index, name, room) {
      const p = s.palaces.find(x => x.id === palaceId);
      if (!p || !p.loci[index]) return;
      if (name !== undefined) p.loci[index].name = name.trim() || p.loci[index].name;
      if (room !== undefined) p.loci[index].room = room.trim() || p.loci[index].room;
      save();
    },
    moveLocus(palaceId, index, dir) {
      const p = s.palaces.find(x => x.id === palaceId);
      if (!p) return;
      const j = index + dir;
      if (j < 0 || j >= p.loci.length) return;
      [p.loci[index], p.loci[j]] = [p.loci[j], p.loci[index]];
      save();
    },
    deleteLocus(palaceId, index) {
      const p = s.palaces.find(x => x.id === palaceId);
      if (!p || !p.loci[index]) return;
      p.loci.splice(index, 1);
      save();
    },
    rooms(p) { return [...new Set(p.loci.map(l => l.room))]; },
    roomLoci(p, room) { return p.loci.map((l, i) => ({ ...l, gi: i })).filter(l => l.room === room); },
    recordLocus(pid, idx, ms, ok) {
      const k = pid + ":" + idx;
      const l = s.lociStats[k] || (s.lociStats[k] = { s: [], hit: 0, err: 0, last: 0 });
      if (ok && ms != null) { l.s.push(Math.round(ms)); if (l.s.length > 10) l.s.shift(); }
      ok ? l.hit++ : l.err++; l.last = Date.now();
    },

    // Biblioteca de Livros, PDFs e Poemas
    addLibraryItem({ title, source, rawText, chunkSize = 5 }) {
      const item = {
        id: "txt_" + Date.now(),
        title: title.trim() || "Texto sem título",
        source: source || "Manual",
        rawText: rawText.trim(),
        chunkSize,
        chunks: makeChunks(rawText, chunkSize)
      };
      s.library.unshift(item);
      save();
      return item;
    },
    rechunkItem(id, chunkSize) {
      const it = s.library.find(x => x.id === id);
      if (!it) return;
      it.chunkSize = chunkSize;
      it.chunks = makeChunks(it.rawText, chunkSize);
      save();
    },
    deleteLibraryItem(id) {
      const idx = s.library.findIndex(x => x.id === id);
      if (idx >= 0) { s.library.splice(idx, 1); save(); }
    },

    setPao(code, field, val) {
      const old = s.pao[code][field]; if (old === val) return;
      s.paoHistory.push({ code, field, old, val, ts: Date.now() });
      s.pao[code][field] = val; save();
    },
    paoMarkdown() {
      let md = "|     | P | A | O |\n| --- | :--- | --- | --- |\n";
      api.codes.forEach(c => { const x = s.pao[c]; md += `| ${c}  | ${x.p} | ${x.a} | ${x.o} |\n`; });
      return md;
    },
    logSession(type, data) { s.sessions.push({ type, ts: Date.now(), ...data }); if (s.sessions.length > 300) s.sessions.shift(); save(); }
  };
  return api;
})();

/* ================= MOTOR DE IA LOCAL + GEMINI OPCIONAL ================= */
window.AI = (() => {
  const N = U.norm;
  const STRONG = ["quebr","esmag","explod","explos","derret","rasg","perfur","amass","queim","inund","encharc","rach","despeda","arremess","chut","soc","mord","lamb","cusp","vomit","espirr","jorr","esguich","entort","achat","tritur","serr","cort","estour","arrebent","despenc","desab","eletrocut","frit","ferv","engol","chup","pisot","arranc","incendi","congel","afund","atropel","golpe","sacud","torc","fura","mastig","arrast","pux","empurr","martel","crav","esfreg","derrub","chicot","esfaque","atir","dispar","trinc","estilha","espet","bic","arranh","escal","gira","assa","costur","rega"];
  const STATIC = /\b(sentad[oa]s?|em pe|parad[oa]s?|deitad[oa]s?|em cima d[oa]?|ao lado|perto d[oa]?|olhando|segurando|esta|estava|fica|ficou|apoiad[oa]|encostad[oa])\b/;
  const SENSES = {
    som: ["estal","estrond","grit","berr","chiad","chia","range","barulh","boom","bum","crack","crac","splash","zumb","rugi","eco","sirene","tiro"],
    textura: ["gosm","pegaj","viscos","melad","molhad","encharc","aspero","espinh","quente","fervend","gelad","congel","escorreg","grud","lama","espuma","afiad","farp"],
    cheiro: ["fed","cheir","podr","azed","perfum","fumac","queimad","doce","amarg"]
  };

  const hasKey = () => !!Store.s.settings.geminiKey;
  async function gemini(prompt) {
    const { geminiKey, geminiModel } = Store.s.settings;
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(geminiModel || "gemini-2.5-flash")}:generateContent?key=${encodeURIComponent(geminiKey)}`;
    const r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { responseMimeType: "application/json", temperature: 0.7 } }) });
    if (!r.ok) throw new Error("HTTP " + r.status);
    const j = await r.json();
    const txt = j.candidates?.[0]?.content?.parts?.map(p => p.text).join("") || "{}";
    return JSON.parse(txt.replace(/^```json|```$/g, "").trim());
  }

  function liveCheckScene(text, locus, cast) {
    const toks = N(text).split(" ").filter(Boolean);
    const nt = " " + N(text) + " ";
    const lk = U.keywords(locus.name);
    const hasLocus = toks.some(t => lk.some(k => t.slice(0, 4) === k.slice(0, 4)));
    const strongCount = toks.filter(t => STRONG.some(s => t.startsWith(s))).length;
    const staticHit = N(text).match(STATIC)?.[0] || null;
    const senses = Object.entries(SENSES).filter(([, st]) => st.some(s => nt.includes(" " + s) || toks.some(t => t.startsWith(s)))).map(([k]) => k);
    const castHit = cast.filter(c => { const k = U.keywords(c.text); return !k.length || toks.some(t => k.some(w => t.slice(0, 4) === w.slice(0, 4))); }).length;
    return { hasLocus, strongCount, staticHit, senses, castHit, castTotal: cast.length };
  }

  async function critiqueScene({ text, locus, cast }) {
    const lv = liveCheckScene(text, locus, cast);
    const issues = [], praise = [];
    let score = 0;
    if (lv.hasLocus && lv.strongCount) { score += 32; praise.push("O móvel sofre interação física direta."); }
    else if (lv.hasLocus) { score += 14; issues.push(`Faça o(a) “${locus.name}” quebrar, deformar ou reagir fisicamente.`); }
    else issues.push(`Ancore a cena no lócus “${locus.name}”.`);

    if (lv.strongCount >= 2) score += 26;
    else if (lv.strongCount === 1) score += 18;
    else issues.push("Use um verbo físico forte (esmagar, derreter, rachar, perfurar).");
    if (lv.staticHit) { score -= 10; issues.push(`Remova a pose estática (“${lv.staticHit}”).`); }

    if (lv.senses.length) { score += Math.min(22, lv.senses.length * 12); praise.push("Sentidos presentes: " + lv.senses.join(", ") + "."); }
    else issues.push("Adicione som, textura ou cheiro para fixar na memória.");

    score += Math.round((lv.castHit / lv.castTotal) * 20);
    if (lv.castHit < lv.castTotal) issues.push("Inclua todos os elementos do PAO na cena.");

    score = Math.max(0, Math.min(100, score));
    const P = cast.find(c => c.kind === "P")?.text || "O personagem";
    const demand = `Faça ${P} partir ou deformar o(a) “${locus.name}” com barulho alto e textura marcante.`;

    if (hasKey()) {
      try {
        const castTxt = cast.map(c => `${c.kind}=${c.text}`).join(", ");
        const g = await gemini(`Editor visual de Método de Loci (PT-BR). Lócus: "${locus.name}". Elenco: ${castTxt}. Cena: "${text}". Reprove poses estáticas; exija deformação física do lócus e som/textura. JSON: {"score":0-100,"problemas":["..."],"elogios":["..."],"exigencia":"...","sugestao":"..."}`);
        return { score: Math.round(+g.score || score), issues: g.problemas || issues, praise: g.elogios || praise, demand: g.exigencia || demand, suggestion: g.sugestao };
      } catch (e) {}
    }
    return { score, issues, praise, demand };
  }

  function diagnoseCode(code, x) {
    const out = [];
    const a = N(x.a), o = N(x.o);
    if (!/(ndo|ar|er|ir|or)\b/.test(a)) out.push("Substantivo no lugar de verbo");
    if (a && o && a === o) out.push("Ação idêntica ao Objeto");
    if (/\b(sendo|molhad|deitad|quebrad|doente|ter |tem )/.test(a + " ")) out.push("Estado passivo");
    if (/\b(no|na|de|do|da)$/.test(a)) out.push("Ação incompleta");
    return out;
  }

  async function surgerySuggestions(code) {
    const x = Store.s.pao[code];
    const pre = DEFAULT_DATA.surgery[code];
    if (pre) return { why: pre.why, a: [...pre.a], o: [...pre.o] };
    return {
      why: diagnoseCode(code, x).join(" · ") || "Travou ao combinar.",
      a: [`Arremessando ${x.o.toLowerCase()}`, `Esmagando com ${x.o.toLowerCase()}`, `Golpeando com ${x.o.toLowerCase()}`],
      o: [x.o]
    };
  }

  function judgeHook(word, hook, ms, limitMs) {
    const h = N(hook), w = N(word), reasons = [];
    if (ms > limitMs) reasons.push(`Acima de ${(limitMs / 1000).toFixed(0)}s (${U.ms(ms)}).`);
    if (!h || h.length < 3) reasons.push("Resposta vazia ou curta demais.");
    else if (h.includes(w)) reasons.push("Repetiu a própria palavra abstrata.");
    return { ok: reasons.length === 0, reasons };
  }

  async function altsForWord(word) {
    const row = DEFAULT_DATA.abstractWords.find(r => N(r[0]) === N(word));
    if (row) return [row[1], row[2]];
    return [`Quebre o som inicial de “${word.toUpperCase()}” num objeto concreto batendo em outro.`, `Imagine um objeto físico exagerado que represente “${word}” sem palavras.`];
  }

  return { hasKey, gemini, liveCheckScene, critiqueScene, diagnoseCode, surgerySuggestions, judgeHook, altsForWord };
})();

/* ================= ROTEADOR PRINCIPAL & TELA INICIAL LIMPA ================= */
window.Views = {};
window.DeferredInstallPrompt = null;
window.addEventListener("beforeinstallprompt", e => {
  e.preventDefault();
  window.DeferredInstallPrompt = e;
});

window.App = (() => {
  let cur = null, curName = "home";

  function applyTheme() {
    const th = Store.s.settings.theme === "dark" ? "dark" : "light";
    document.documentElement.setAttribute("data-theme", th);
    const lbl = U.$("#themeLabel");
    if (lbl) lbl.textContent = th === "dark" ? "Modo claro" : "Modo escuro";
  }

  function toggleTheme() {
    Store.s.settings.theme = Store.s.settings.theme === "dark" ? "light" : "dark";
    Store.save();
    applyTheme();
  }

  function toggleDrawer(open) {
    const sb = U.$("#sidebar"), ov = U.$("#drawerOverlay");
    const show = open !== undefined ? open : !sb.classList.contains("open");
    sb.classList.toggle("open", show);
    if (ov) ov.hidden = !show;
  }

  function go(name, params = {}) {
    if (!Views[name]) name = "home";
    if (cur && cur.leave) cur.leave();
    toggleDrawer(false);
    curName = name; cur = Views[name];
    U.$$(".nav-item[data-v]").forEach(b => b.classList.toggle("active", b.dataset.v === name));
    U.$$(".mnav-btn[data-v]").forEach(b => b.classList.toggle("active", b.dataset.v === name));
    const vp = U.$("#viewport");
    vp.scrollTop = 0;
    vp.innerHTML = `<div class="container" id="viewRoot"></div>`;
    cur.render(U.$("#viewRoot"), params);
    refreshBadges();
    U.icons();
  }

  function refreshBadges() {
    applyTheme();
    const n = Object.keys(Store.s.flags).length;
    const b = U.$("#surgBadge");
    if (b) { b.hidden = !n; b.textContent = n; }
  }

  function modal(html, onMount) {
    const bg = document.createElement("div"); bg.className = "modal-backdrop";
    bg.innerHTML = `<div class="modal-card">${html}</div>`;
    document.body.appendChild(bg);
    const close = () => bg.remove();
    bg.addEventListener("mousedown", e => { if (e.target === bg) close(); });
    onMount && onMount(bg.querySelector(".modal-card"), close);
    U.icons(bg);
    return close;
  }

  function pills(name, opts, val) {
    return `<div class="pills" data-pills="${name}">${opts.map(([v, l]) => `<button type="button" data-val="${v}" class="${String(v) === String(val) ? "active" : ""}">${l}</button>`).join("")}</div>`;
  }
  function bindPills(root, cb) {
    U.$$("[data-pills]", root).forEach(p => p.querySelectorAll("button").forEach(b => b.onclick = () => {
      p.querySelectorAll("button").forEach(x => x.classList.remove("active"));
      b.classList.add("active");
      cb(p.dataset.pills, b.dataset.val);
    }));
  }

  function heatColor(m) {
    if (m == null) return null;
    const t = Store.s.settings.targetMs;
    const r = Math.min(1, Math.max(0, (m / t - 0.55) / 1.45));
    return `hsl(${Math.round(150 - 148 * r)}, 72%, 40%)`;
  }

  function boot() {
    U.$$(".nav-item[data-v]").forEach(b => b.onclick = () => go(b.dataset.v));
    U.$$(".mnav-btn[data-v]").forEach(b => b.onclick = () => go(b.dataset.v));
    U.$("#themeToggle").onclick = toggleTheme;
    U.$("#mobThemeBtn").onclick = toggleTheme;
    U.$("#mobMenuOpen").onclick = () => toggleDrawer(true);
    U.$("#mobMoreBtn").onclick = () => toggleDrawer(true);
    U.$("#drawerOverlay").onclick = () => toggleDrawer(false);
    document.addEventListener("keydown", e => {
      if (document.querySelector(".modal-backdrop")) return;
      if (cur && cur.onKey) cur.onKey(e);
    });
    go("home");
  }

  return { go, boot, modal, pills, bindPills, heatColor, refreshBadges };
})();

/* ================= TELA 1: INÍCIO (LIMPA, CALMA E BEM DISTRIBUÍDA) ================= */
Views.home = {
  render(el) {
    const meds = Store.codes.map(c => Store.codeMedian(c)).filter(v => v != null);
    const med = U.median(meds);
    const nextP = Store.nextPalace();
    const readyCount = Store.activePalaces().filter(Store.palaceReady).length;

    el.innerHTML = `
      <div class="page-head">
        <div>
          <h1>Bom treino!</h1>
          <p>Escolha um exercício abaixo para começar. Uma atividade por vez, sem distrações.</p>
        </div>
      </div>

      <div class="summary-strip">
        <div class="metric-box">
          <div class="lbl">Latência mediana</div>
          <div class="val">${U.ms(med)}</div>
          <div class="sub">${meds.length} de 100 códigos medidos</div>
        </div>
        <div class="metric-box">
          <div class="lbl">Palácio disponível</div>
          <div class="val" style="font-size:20px;font-family:var(--sans)">${nextP ? U.esc(nextP.name) : "Nenhum ativo"}</div>
          <div class="sub">${readyCount} livres no rodízio de 72h</div>
        </div>
        <div class="metric-box">
          <div class="lbl">Biblioteca &amp; Textos</div>
          <div class="val">${Store.s.library.length}</div>
          <div class="sub">Livros, PDFs e poemas salvos</div>
        </div>
      </div>

      <div class="grid grid-2">
        <button class="action-card" data-goto="numbers">
          <div class="action-icon"><i data-lucide="timer"></i></div>
          <h3>Números, Flash &amp; Mapa de Calor</h3>
          <p>Meça sua velocidade real em milissegundos de 00 a 99, rode o Modo Flash automático e veja quais códigos estão lentos.</p>
        </button>

        <button class="action-card" data-goto="reading">
          <div class="action-icon"><i data-lucide="book-open"></i></div>
          <h3>Livros, PDF &amp; Poemas</h3>
          <p>Envie um arquivo PDF ou busque livros e poemas na internet. O app divide em sequência de palavras e testa seu recall.</p>
        </button>

        <button class="action-card" data-goto="palaces">
          <div class="action-icon"><i data-lucide="compass"></i></div>
          <h3>Meus Palácios &amp; Saltos RAM</h3>
          <p>Adicione ou remova palácios e lóci facilmente, controle o rodízio de 72h e faça treinos de navegação aleatória.</p>
        </button>

        <button class="action-card" data-goto="director">
          <div class="action-icon"><i data-lucide="clapperboard"></i></div>
          <h3>Diretor de Cena &amp; Cirurgia PAO</h3>
          <p>Transforme imagens passivas em cenas físicas inesquecíveis e conserte verbos fracos da sua tabela 00–99.</p>
        </button>
      </div>`;

    U.$$("[data-goto]", el).forEach(b => b.onclick = () => App.go(b.dataset.goto));
  }
};
