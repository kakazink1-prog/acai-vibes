/* Dados do cardápio e do montador. Preços fictícios. */
(function () {
  const CATEGORIES = [
    { id: "todos", label: "Todos" },
    { id: "tradicional", label: "Açaí Tradicional" },
    { id: "especial", label: "Açaí Especial" },
    { id: "barca", label: "Barca de Açaí" },
    { id: "shake", label: "Milkshakes" },
    { id: "sobremesa", label: "Sobremesas" },
  ];

  /* crop: s = zoom, x/y = ponto focal (%), f = filtro CSS opcional.
     As 8 fotos enviadas são reaproveitadas com enquadramentos distintos. */
  const P = (id, cat, name, price, desc, img, crop, tag, extra) =>
    Object.assign({ id, cat, name, price, desc, img, crop: crop || {}, tag: tag || null }, extra || {});

  const PRODUCTS = [
    /* ------------------------------ tradicional ------------------------------ */
    P("trad-300", "tradicional", "Açaí 300ml", 14.9,
      "O clássico em tamanho individual: açaí cremoso batido na hora, gelado na medida certa e coberto com banana fresca e granola crocante.",
      "tradicional", { s: 1, x: 50, y: 40 }, null, { size: "300" }),
    P("trad-400", "tradicional", "Açaí 400ml", 18.9,
      "Mais açaí para matar a vontade. Textura aveludada, sabor intenso de fruta amazônica e finalização com banana e granola.",
      "tradicional", { s: 1.04, x: 50, y: 45 }, null, { size: "400" }),
    P("trad-500", "tradicional", "Açaí 500ml", 22.9,
      "O tamanho queridinho da casa. Generoso, cremoso e perfeito para montar do seu jeito com os acompanhamentos que quiser.",
      "tradicional", { s: 1.08, x: 50, y: 50 }, "Favorito", { size: "500" }),
    P("trad-700", "tradicional", "Açaí 700ml", 29.9,
      "Para quem não faz as coisas pela metade. Um copo cheio de açaí gelado, ideal para dividir ou para aquele dia que pede reforço.",
      "tradicional", { s: 1.12, x: 50, y: 55 }, "Mais vendido", { size: "700" }),
    P("trad-1000", "tradicional", "Açaí 1 litro", 39.9,
      "O litro da felicidade. Perfeito para a família, para o grupo de amigos ou para uma maratona de série com muito açaí.",
      "tradicional", { s: 1.16, x: 50, y: 60 }, null, { size: "1" }),

    /* -------------------------------- especial -------------------------------- */
    P("esp-ninho", "especial", "Açaí Ninho Supremo", 24.9,
      "Camadas alternadas de açaí e creme de leite em pó, morangos frescos, banana e uma nevasca de leite em pó por cima. Doce, macio e viciante.",
      "ninho", { s: 1.02, x: 50, y: 50 }, "Mais vendido"),
    P("esp-nutella", "especial", "Açaí Nutella Lovers", 27.9,
      "Açaí cremoso com ondas de creme de avelã, leite em pó, morangos frescos e cobertura de Nutella em espiral. Para os apaixonados.",
      "nutella", { s: 1.02, x: 50, y: 50 }, "Mais vendido"),
    P("esp-morango", "especial", "Açaí Morango Cream", 25.9,
      "Açaí gelado, creme de leite ninho, morangos suculentos fatiados e banana. Frescor de fruta com a maciez de um creme de verão.",
      "ninho", { s: 1.75, x: 46, y: 66 }, "Favorito"),
    P("esp-choco", "especial", "Açaí Choco Vibes", 26.9,
      "Açaí batido com redemoinhos de chocolate cremoso, leite em pó e cobertura de chocolate ao leite. Intenso, bem chocolatudo.",
      "nutella", { s: 1.7, x: 52, y: 64 }, "Novidade"),
    P("esp-tropical", "especial", "Açaí Tropical", 25.9,
      "Açaí com manga em cubos, kiwi, banana, morango e granola. Um pedaço do verão no copo, doce na medida e cheio de frescor.",
      "hero", { s: 1.55, x: 52, y: 40 }, "Novidade"),
    P("esp-sensacao", "especial", "Açaí Sensação", 28.9,
      "Servido em taça: camadas de açaí, creme, granola, kiwi, morango e banana, com cascata de chocolate. É o que chama atenção na mesa.",
      "taca", { s: 1.04, x: 50, y: 50 }, "Favorito"),

    /* --------------------------------- barcas --------------------------------- */
    P("barca-p", "barca", "Barca Pequena", 34.9,
      "A barca para dividir em dupla: bolas de açaí, banana, morango, kiwi, granola, leite em pó e fio de Nutella.",
      "barca", { s: 1, x: 50, y: 55 }, null, { serves: "1 a 2 pessoas" }),
    P("barca-m", "barca", "Barca Média", 49.9,
      "A barca perfeita para o encontro com os amigos. Muito açaí, frutas frescas, manga, granola e coberturas à vontade.",
      "barca", { s: 1.18, x: 36, y: 56 }, "Mais vendido", { serves: "2 a 3 pessoas" }),
    P("barca-f", "barca", "Barca Família", 69.9,
      "A maior da casa. Uma travessa farta de açaí gelado, todas as frutas, granola, leite em pó, paçoca e coberturas para a mesa toda.",
      "barca", { s: 1.32, x: 66, y: 46 }, "Favorito", { serves: "4 a 5 pessoas" }),

    /* -------------------------------- milkshakes ------------------------------- */
    P("shake-morango", "shake", "Milkshake de Morango", 16.9,
      "Sorvete cremoso batido com morangos de verdade, finalizado com chantilly e calda. Gelado, rosa e refrescante.",
      "shake", { s: 1, x: 50, y: 50, f: "hue-rotate(-52deg) saturate(1.55) brightness(1.18)" }),
    P("shake-choco", "shake", "Milkshake de Chocolate", 16.9,
      "O clássico que nunca falha: sorvete de chocolate, calda escorrendo pelo copo, chantilly e raspas de chocolate.",
      "shake", { s: 1, x: 50, y: 50 }, "Favorito"),
    P("shake-ninho", "shake", "Milkshake de Ninho", 18.9,
      "Leite em pó, sorvete de creme e muita cremosidade. Docinho, suave e com cara de infância.",
      "shake", { s: 1, x: 50, y: 50, f: "sepia(.55) saturate(.8) brightness(1.55) contrast(.92)" }, "Novidade"),
    P("shake-ovo", "shake", "Milkshake de Ovomaltine", 19.9,
      "Sorvete batido com Ovomaltine crocante, calda de chocolate, chantilly e mais crocante por cima. Cada gole tem textura.",
      "shake", { s: 1, x: 50, y: 50, f: "sepia(.45) saturate(1.7) hue-rotate(-10deg) brightness(1.12)" }),

    /* ------------------------------- sobremesas -------------------------------- */
    P("sob-brownie-n", "sobremesa", "Brownie com Nutella", 14.9,
      "Brownie macio e úmido por dentro, casquinha crocante por fora e uma generosa camada de Nutella derretida.",
      "gateau", { s: 1.65, x: 36, y: 46 }, "Favorito"),
    P("sob-brownie-s", "sobremesa", "Brownie com sorvete", 17.9,
      "Brownie quentinho acompanhado de uma bola de sorvete de creme com calda. O contraste quente e gelado que todo mundo ama.",
      "gateau", { s: 1.5, x: 66, y: 42 }),
    P("sob-gateau", "sobremesa", "Petit Gateau", 19.9,
      "Bolinho de chocolate com o coração derretido, servido com sorvete de creme, farofa de castanha e morango.",
      "gateau", { s: 1.02, x: 50, y: 50 }, "Mais vendido"),
    P("sob-morango", "sobremesa", "Morango no pote", 16.9,
      "Morangos frescos em camadas com creme de leite ninho e calda de chocolate. Leve, gelado e muito gostoso.",
      "nutella", { s: 2.1, x: 56, y: 24 }, null),
    P("sob-taca", "sobremesa", "Taça Vibes", 24.9,
      "A sobremesa assinatura: taça com açaí, creme, granola, frutas frescas e cobertura de chocolate. Feita para compartilhar (ou não).",
      "taca", { s: 1.1, x: 50, y: 42 }, "Novidade"),
  ];

  /* ------------------------------- montador -------------------------------- */
  const BUILDER = {
    sizes: [
      { id: "300", label: "300ml", price: 14.9, scale: 0.8 },
      { id: "400", label: "400ml", price: 18.9, scale: 0.88 },
      { id: "500", label: "500ml", price: 22.9, scale: 0.96 },
      { id: "700", label: "700ml", price: 29.9, scale: 1.06 },
      { id: "1000", label: "1 litro", price: 39.9, scale: 1.15 },
    ],
    bases: [
      { id: "trad", label: "Açaí tradicional", price: 0, note: "O clássico" },
      { id: "banana", label: "Açaí com banana", price: 2, note: "Batido com banana" },
      { id: "zero", label: "Açaí zero açúcar", price: 3, note: "Sem açúcar adicionado" },
    ],
    fruits: [
      { id: "morango", label: "Morango", price: 2.5 },
      { id: "banana", label: "Banana", price: 2 },
      { id: "kiwi", label: "Kiwi", price: 3 },
      { id: "uva", label: "Uva", price: 3 },
      { id: "manga", label: "Manga", price: 3 },
    ],
    extras: [
      { id: "leite", label: "Leite em pó", price: 2 },
      { id: "granola", label: "Granola", price: 1.5 },
      { id: "pacoca", label: "Paçoca", price: 2 },
      { id: "confete", label: "Confete", price: 2 },
      { id: "ovo", label: "Ovomaltine", price: 3 },
      { id: "coco", label: "Coco ralado", price: 1.5 },
      { id: "amendoim", label: "Amendoim", price: 1.5 },
    ],
    toppings: [
      { id: "condensado", label: "Leite condensado", price: 2, color: "#fff2d2" },
      { id: "nutella", label: "Nutella", price: 4.5, color: "#5b2c17" },
      { id: "chocolate", label: "Chocolate", price: 3, color: "#33140b" },
      { id: "morango", label: "Calda de morango", price: 2.5, color: "#ff5a82" },
      { id: "caramelo", label: "Caramelo", price: 2.5, color: "#e9a13c" },
    ],
  };

  const REVIEWS = [
    { name: "Marina Alves", role: "Cliente demonstrativa", stars: 5, text: "O Ninho Supremo é absurdo de cremoso. Pedi para o fim de semana e virou ritual. A granola continua crocante até o último pedaço.", hue: 280, ini: "MA" },
    { name: "Rafael Nunes", role: "Cliente demonstrativo", stars: 5, text: "Montei o meu no site: 700ml, banana, paçoca e Nutella. Ficou exatamente como a prévia. Pedido simples e rápido pelo WhatsApp.", hue: 255, ini: "RN" },
    { name: "Camila Torres", role: "Cliente demonstrativa", stars: 5, text: "A Barca Família salvou o aniversário da minha sobrinha. Tinha fruta de sobra, tudo fresquinho e bem bonito na mesa.", hue: 315, ini: "CT" },
    { name: "Diego Santana", role: "Cliente demonstrativo", stars: 4, text: "O milkshake de Ovomaltine tem crocante de verdade em cada gole. Só queria que a Taça Vibes tivesse tamanho maior!", hue: 40, ini: "DS" },
    { name: "Beatriz Lima", role: "Cliente demonstrativa", stars: 5, text: "Zero açúcar com morango e kiwi é o meu pedido fixo depois do treino. Leve, gostoso e sem aquele peso depois.", hue: 160, ini: "BL" },
    { name: "Lucas Prado", role: "Cliente demonstrativo", stars: 5, text: "O Petit Gateau chega com o chocolate escorrendo. Combinar com um açaí gelado foi a melhor ideia da noite.", hue: 20, ini: "LP" },
  ];

  window.AV = window.AV || {};
  AV.data = { CATEGORIES, PRODUCTS, BUILDER, REVIEWS };
})();
