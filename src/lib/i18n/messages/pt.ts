import type { Messages } from "./en";

/** Portuguese (Brazil). Mirrors messages/en; placeholders in {braces} must stay exactly as they are. */
export const pt: Messages = {
  common: {
    language: "Idioma",
    oneDay: "1 dia",
    days: "{n} dias",
    oneHour: "1 hora",
    hours: "{n} horas",
    underAMinute: "menos de um minuto",
    states: {
      created: "Iniciado",
      awaiting_payment: "Aguardando pagamento",
      locked: "Bloqueado",
      completed: "Liberado",
      cancelled: "Cancelado",
      expired_refunded: "Reembolsado",
    },
  },

  orderLink: {
    title: "Você tem um pedido deste item",
    body: "Abra para ver seu código e como ele está.",
  },

  checkout: {
    steps: {
      review: "Revisar",
      pay: "Pagar",
      locked: "Bloqueado",
    },
    progressLabel: "Progresso da compra",
    backToItem: "Voltar ao item",
    previewBadge: "Prévia: o pagamento é simulado",
    fromSeller: "de {seller}",
    handoverAt: "Entrega em {address}",

    // Review step
    title: "Pague com proteção",
    intro: "Não precisa de conta. Veja o que acontece com seu dinheiro:",
    lockedTitle: "Ele fica bloqueado, não é enviado",
    lockedBody: "{seller} vê que o dinheiro está lá, mas não pode pegá-lo.",
    releasedTitle: "Liberado quando você mostra seu código",
    releasedBody: "Só depois que você conferir o item.",
    returnedTitle: "Devolvido se a entrega não acontecer",
    returnedBody: "Você tem {duration} depois de pagar para se encontrar. Se não der, ele volta sozinho.",
    contactLabel: "Telefone ou e-mail (opcional)",
    contactPlaceholder: "Para o vendedor falar com você",
    contactHint:
      "O vendedor usa para combinar a entrega com você; um número de WhatsApp é o ideal. Com um e-mail, você também recebe atualizações do pedido.",
    soldOutTitle: "Este item acabou de esgotar",
    soldOutBody: "Nada foi cobrado.",
    soldOutLink: "Veja o que mais {seller} tem",
    continueToPayment: "Continuar para o pagamento",

    // Pay step
    payHeading: "Pagar por {item}",
    codeReady: "Seu código está pronto neste aparelho.",
    codeReadyAfter: "Você vai vê-lo depois de pagar.",
    demoWallet: "Carteira de demonstração",
    topUp: "Recarregar (saldo de teste)",
    toppedUp: "100 {asset} de teste adicionados",
    sharedWallet: "Carteira compartilhada da testnet",
    notEnough: "Saldo insuficiente. Recarregue com saldo de teste primeiro.",
    checkingWallet: "Verificando a carteira…",
    walletUnavailable:
      "A carteira de demonstração não pode pagar agora. Você ainda pode pagar com sua própria carteira Fiber abaixo.",
    walletLow:
      "A carteira de demonstração está com pouco saldo. Tente um item mais barato ou pague com sua própria carteira Fiber abaixo.",
    item: "Item",
    protection: "Proteção",
    free: "Grátis",
    youPay: "Você paga",
    payButton: "Pagar {amount} com proteção",
    testFundsNote: "Apenas saldo de teste. Nada é cobrado.",
    sending: "Enviando seu pagamento",
    locking: "Bloqueando seu dinheiro",
    paymentFailed:
      "O pagamento não foi concluído, então o pedido foi encerrado. Nada foi cobrado. Você pode tentar de novo.",

    // Locked step
    nextStep: "Próximo passo: fale com {seller} para combinar um encontro ou a entrega por motoboy.",
    bookmarkBefore: "Salve esta página nos favoritos. Seu pedido fica em",
    bookmarkAfter: ".",
  },

  ownWallet: {
    summary: "Pagar com sua própria carteira Fiber",
    intro:
      "Escaneie ou cole esta fatura na sua carteira Fiber. Seu dinheiro fica bloqueado do mesmo jeito, e esta página se atualiza sozinha quando o pagamento chegar.",
    invoiceLabel: "Fatura Fiber",
    copyInvoice: "Copiar fatura",
    invoiceCopied: "Fatura copiada",
    routeNote: "Sua carteira precisa de uma rota de pagamento até o nó Fiber da Handover na testnet.",
  },

  order: {
    orderId: "Pedido {id}",
    preview: "Prévia",
    from: "de {seller}",
    steps: { progress: "Progresso do pedido", ordered: "Pedido", paid: "Pago", handover: "Entrega", left: "faltam {time}" },
    arrangeWith: "Combine a entrega com {seller}",
    whatsappMessage: "Oi {seller}, é sobre meu pedido {id} na Handover de \"{item}\".",
    placed: "Feito em {date}",
    questionsWhatsapp: "Dúvidas sobre o item? Mande uma mensagem para {seller} no WhatsApp.",
    questionsChat: "Dúvidas sobre o item? Pergunte para {seller} na conversa onde você o encontrou.",

    // Awaiting payment
    windowClosedTitle: "Prazo para pagar encerrado",
    windowClosedBody: "Nada foi cobrado. O item voltou à venda. Você pode começar de novo pelo anúncio.",
    finishPayingTitle: "Termine de pagar para bloquear seu dinheiro",
    finishPayingBody: "O item fica reservado para você enquanto paga. Seu código já está salvo neste aparelho.",
    leftToPay: "{time} para pagar",
    backToItem: "Voltar ao item",
    payWithDemo: "Pagar {amount} com a carteira de demonstração",
    cancelOrder: "Cancelar este pedido",

    // Locked, but the hold has ended
    returningTitle: "Devolvendo seu dinheiro",
    returningBody:
      "O prazo acabou antes da entrega. Seus {amount} estão voltando para você. Isso costuma levar alguns minutos, e você não precisa fazer nada.",

    // Completed
    completeTitle: "Entrega concluída",
    viewReceipt: "Ver recibo",
    buyAgain: "Comprar de novo",
    moreFrom: "Mais de {seller}",
    releasedBuyerBefore: "Você confirmou que recebeu, e ",
    releasedCodeBefore: "Você mostrou seu código e ",
    releasedAfter: " foi liberado para {seller}.",
    releasedAfterOn: " foi liberado para {seller} em {date}.",
    protectedFor: "Seu dinheiro ficou protegido por {time}.",

    // Refunded
    backTitle: "Seu dinheiro voltou",
    visit: "Visitar {seller}",
    refundedSellerBefore: "{seller} não conseguiu concluir este pedido e fez o reembolso, então ",
    refundedTimeBefore: "A entrega não aconteceu a tempo, então ",
    refundedAfter: " voltou para sua carteira. {seller} nunca recebeu o valor.",
    refundedAfterOn: " voltou para sua carteira em {date}. {seller} nunca recebeu o valor.",

    // Cancelled
    cancelledTitle: "Pedido cancelado",
    cancelledBody: "Este pedido foi cancelado antes de qualquer dinheiro ser bloqueado. Nada foi cobrado.",
  },

  locked: {
    title: "Seu dinheiro está bloqueado",
    summaryAfter: " por {item}. {seller} pode ver o valor, mas só pode pegá-lo quando você mostrar seu código.",
    meetByBefore: "Encontrem-se até ",
    meetByAfter: ". Se a entrega não acontecer até lá, seu dinheiro volta para você sozinho.",
    arrangeWith: "Combine a entrega com {seller}",
    whatsappMessage: "Oi {seller}, é sobre meu pedido {id} na Handover de \"{item}\".",

    // Countdown ring
    leftToMeet: "para o encontro",
    holdEnded: "prazo encerrado",

    // A problem already reported
    reportedTitle: "Você relatou um problema",
    reportedReasonWithNote: "{reason}: \"{note}\"",
    reportedBody:
      "{reason}. {seller} já foi avisado. Seu dinheiro continua bloqueado: só vai para o vendedor se você mostrar seu código ou tocar em \"Já recebi\", e volta para você se ele reembolsar ou o prazo acabar.",

    // The code
    qrLabel: "Seu QR code da entrega",
    yourCode: "Seu código",
    codeAria: "Código {code}",
    copyCode: "Copiar código",
    codeCopied: "Código copiado",
    saveCopy: "Salvar uma cópia",
    recoverySaved: "Cópia de recuperação salva. Guarde em um lugar privado.",
    showAfterCheck: "Mostre este código só depois de conferir o item.",
    shortCodeLabel: "Código curto: funciona igual, é mais fácil de digitar",
    copyShortCode: "Copiar código curto",
    shortCodeCopied: "Código curto copiado",
    shortCodeNote:
      "Funciona exatamente como seu código longo, então vale a mesma regra: mostre só depois de conferir o item. Para mantê-lo curto, a Handover guarda uma cópia bloqueada do seu código que só este código curto consegue abrir.",
    getShortCode: "Gerar um código mais curto (10 caracteres)",
    getShortCodeHint: "Mais fácil de ler em voz alta ou digitar na entrega. Seu código longo e o QR continuam funcionando.",

    // Delivery: the buyer releases it
    riderTitle: "Vai chegar por entregador?",
    riderBody: "Quando chegar e você conferir, libere o dinheiro para {seller} você mesmo.",
    received: "Já recebi",
    releaseTitle: "Liberar {amount} para {seller}?",
    releaseDescription: "Só faça isso se o item estiver com você e você estiver satisfeito. Depois de liberado, não dá para desfazer.",
    notYet: "Ainda não",
    yesRelease: "Sim, liberar",
    releaseFailed: "Algo deu errado. Tente de novo.",

    // No code on this device
    noCodeTitle: "Seu código não está neste aparelho",
    noCodeBody:
      "Abra esta página no celular que você usou para pagar ou cole o código da sua cópia de recuperação. Se não encontrar, não faça nada: seu dinheiro volta quando o prazo acabar.",
    recoveryLabel: "Código de recuperação",
    restoreCode: "Restaurar código",
    notACode: "Isso não parece um código da Handover. Ele tem 13 grupos de 4 caracteres.",
    wrongOrder: "Esse código é de outro pedido.",
    codeRestored: "Código restaurado neste aparelho",

    // Reporting a problem
    reportLink: "Algo errado? Relate um problema",
    reportTitle: "Relatar um problema",
    reportDescription:
      "{seller} recebe um e-mail na hora. Ninguém mais interfere: seu dinheiro fica bloqueado até você liberar, {seller} reembolsar você ou o prazo acabar e ele voltar para você.",
    whatWentWrong: "O que deu errado?",
    details: "Detalhes",
    optional: "(opcional)",
    notePlaceholder: "O que aconteceu? O vendedor vê isto.",
    cancel: "Cancelar",
    sendReport: "Enviar relato",
    sellerTold: "{seller} foi avisado",
    reasons: {
      not_as_described: "O item não é como o anunciado",
      not_received: "Não recebi o item",
      seller_unresponsive: "O vendedor não responde",
      other: "Outro motivo",
    },
  },

  rating: {
    youRatedStars: "Você deu {stars} de 5 para {seller}.",
    youRated: "Você avaliou {seller}",
    howWas: "Como foi com {seller}?",
    rateSeller: "Avaliar {seller}",
    oneStar: "1 estrela",
    stars: "{n} estrelas",
    thanks: "Obrigado pela avaliação",
    shownOnShop: "Aparece na página da loja como comprador verificado, sem nome nem contato.",
    addComment: "Adicionar um comentário (opcional)",
    saveComment: "Salvar comentário",
  },

  product: {
    // Product page
    breadcrumb: "Navegação",
    discover: "Descobrir",
    soldOut: "Esgotado",
    onlyLeft: "Só restam {n}",
    inStock: "{n} em estoque",
    payWithProtection: "Pague com proteção",
    moneyLocked: "Seu dinheiro fica bloqueado. O vendedor ainda não pode pegá-lo.",
    releasedWithCode: "Liberado quando você mostra seu código na entrega.",
    returnedIfNot: "Devolvido a você se a entrega não acontecer.",
    arrangeOnWhatsApp: "Encontre pessoalmente ou use um entregador. Fale com {seller} no WhatsApp para combinar.",
    arrangeInChat:
      "Encontre pessoalmente ou use um entregador. Combine na conversa onde você achou este link ou deixe seu número na compra.",
    verifiedSeller: "Vendedor verificado",
    askAboutMessage: "Oi {seller}, quero saber sobre \"{title}\" na Handover.",
    aboutThisItem: "Sobre este item",
    shareThisItem: "Compartilhar este item",
    moreFrom: "Mais de {seller}",
    visitShop: "Ver loja",
    categories: {
      fashion: "Moda",
      gadgets: "Celulares e eletrônicos",
      food: "Comida",
      beauty: "Beleza",
      home: "Casa",
      other: "Outros",
    },

    // Checkout page, when the last one has gone
    soldOutTitle: "Este item acabou de esgotar",
    soldOutBody: "Nada foi cobrado. {seller} pode ter outros parecidos.",
    visitTheShop: "Ver a loja",

    // Photo gallery
    photos: "Fotos",
    photoN: "Foto {n}",

    // Share button
    share: "Compartilhar",
    linkCopied: "Link copiado",
    shareFailed: "Não foi possível compartilhar. Copie o endereço da barra do navegador.",

    // Handover address
    handoverAt: "Entrega em",
    openInMaps: "Abrir no Maps",

    // Contact buttons
    call: "Ligar",
    callNumber: "Ligar para {phone}",
  },

  receipt: {
    // Order page, when the order doesn't exist
    orderNotFoundTitle: "Não encontramos esse pedido",
    orderNotFoundBody: "Confira o link ou abra no celular que você usou para pagar.",
    browseShops: "Ver lojas",

    // Receipt, before the handover is complete
    notReadyTitle: "Ainda não há recibo",
    notReadyBody: "O recibo fica pronto quando a entrega for concluída e o dinheiro, liberado.",
    backToOrder: "Voltar ao pedido",

    // Receipt
    receipt: "Recibo",
    preview: "Prévia",
    onFiberTestnet: "{amount} na testnet da Fiber Network",
    releasedToSeller: "Liberado para o vendedor",
    rows: {
      order: "Pedido",
      item: "Item",
      seller: "Vendedor",
      handoverAt: "Entrega em",
      paid: "Pago em",
      released: "Liberado em",
      howReleased: "Como foi liberado",
      paidWith: "Pago com",
      paymentId: "ID do pagamento",
    },
    verifiedSeller: "Vendedor verificado",
    releasedByBuyer: "O comprador confirmou que recebeu",
    releasedByScan: "O vendedor escaneou o código do comprador na entrega",
    demoWallet: "Carteira de demonstração da Handover (dinheiro de teste)",
    fiberWallet: "Uma carteira Fiber",
    lockedNote:
      "O dinheiro ficou bloqueado na Fiber Network do pagamento até a entrega{elapsed}. Ninguém, nem a Handover, podia pegá-lo sem o código do comprador. O ID do pagamento é a impressão digital desse código.",
    lockedFor: " ({time})",
    print: "Imprimir ou salvar em PDF",
    boughtSafely: "Comprado com segurança pela Handover",
    sellPitch:
      "Venda no WhatsApp, Instagram ou X sem pedir que o comprador confie em você primeiro. O dinheiro dele fica bloqueado até a entrega.",
    startSelling: "Comece a vender",
    startSellingAt: "Comece a vender em {host}",

    // Code check on the buyer's own phone
    checkMatch: "Verificado neste celular: o código usado no pagamento corresponde a este ID de pagamento.",
    checkMismatchBefore: "O código salvo neste celular é de outro pagamento. ",
    checkMismatchLink: "Verifique um código manualmente",
    checkNoCodeBefore: "Abra este recibo no celular que você usou para pagar para verificar aqui, ou ",
    checkNoCodeLink: "verifique seu código manualmente",
    checkAfter: ".",
  },

  storefront: {
    // Seller track record
    completedOrders: "pedidos concluídos",
    repeatBuyers: "clientes que voltaram",
    newSeller: "Novo",
    noSalesYet: "ainda sem vendas",
    handedOver: "entregues",
    soldSafely: "em vendas seguras",

    // Ratings
    fromVerifiedBuyer: "de {n} comprador verificado",
    fromVerifiedBuyers: "de {n} compradores verificados",
    openReport: "{n} relato de comprador em aberto",
    openReports: "{n} relatos de comprador em aberto",
    starsOutOf5: "{n} de 5 estrelas",
    verifiedBuyerItem: "Comprador verificado · {item}",
  },
  push: {
    releasedTitle: "Entrega concluída",
    releasedBody: "{amount} foram liberados para {seller} por {item}.",
    refundedTitle: "Seu dinheiro voltou",
    refundedBody: "{amount} de {item} voltaram para você.",
    optIn: "Me avise quando for liberado ou reembolsado",
    optInHint: "Uma notificação neste celular, mesmo com o Handover fechado.",
    on: "As notificações estão ativadas para este pedido",
    turnOff: "Desativar",
    blocked: "As notificações estão bloqueadas para este site. Permita nas configurações do navegador.",
    iosHint: "No iPhone, primeiro adicione o Handover à tela de início e abra por lá.",
    unsupported: "Este navegador não consegue mostrar notificações.",
    failed: "Não foi possível ativar as notificações. Tente de novo.",
  },
};
