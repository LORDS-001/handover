import type { Messages } from "./en";

/** Spanish (Latin America). Mirrors messages/en; placeholders in {braces} must stay exactly as they are. */
export const es: Messages = {
  common: {
    language: "Idioma",
    oneDay: "1 día",
    days: "{n} días",
    oneHour: "1 hora",
    hours: "{n} horas",
    underAMinute: "menos de un minuto",
    states: {
      created: "Iniciado",
      awaiting_payment: "Esperando el pago",
      locked: "Bloqueado",
      completed: "Liberado",
      cancelled: "Cancelado",
      expired_refunded: "Reembolsado",
    },
  },

  orderLink: {
    title: "Tienes un pedido de este artículo",
    body: "Ábrelo para ver tu código y cómo va.",
  },

  checkout: {
    steps: {
      review: "Revisar",
      pay: "Pagar",
      locked: "Bloqueado",
    },
    progressLabel: "Progreso del pago",
    backToItem: "Volver al artículo",
    previewBadge: "Vista previa: el pago es simulado",
    fromSeller: "de {seller}",
    handoverAt: "Entrega en {address}",

    // Review step
    title: "Paga con protección",
    intro: "No necesitas cuenta. Esto es lo que pasa con tu dinero:",
    lockedTitle: "Queda bloqueado, no se envía",
    lockedBody: "{seller} puede ver que está ahí, pero no puede tomarlo.",
    releasedTitle: "Se libera cuando muestras tu código",
    releasedBody: "Solo después de que revises el artículo.",
    returnedTitle: "Vuelve a ti si la entrega no ocurre",
    returnedBody: "Tienes {duration} desde el pago para hacer la entrega. Si no, el dinero vuelve a ti solo.",
    contactLabel: "Teléfono o correo (opcional)",
    contactPlaceholder: "Para que el vendedor pueda contactarte",
    contactHint:
      "El vendedor lo usa para coordinar la entrega contigo; lo mejor es un número de WhatsApp. Con un correo también recibes novedades del pedido.",
    soldOutTitle: "Este artículo se acaba de agotar",
    soldOutBody: "No se cobró nada.",
    soldOutLink: "Ver qué más tiene {seller}",
    continueToPayment: "Continuar al pago",

    // Pay step
    payHeading: "Pagar {item}",
    codeReady: "Tu código está listo en este dispositivo.",
    codeReadyAfter: "Lo verás después de pagar.",
    demoWallet: "Billetera de demostración",
    topUp: "Recargar (fondos de prueba)",
    toppedUp: "Se agregaron 100 {asset} de prueba",
    sharedWallet: "Billetera compartida de testnet",
    notEnough: "No te alcanza para pagar. Primero recarga con fondos de prueba.",
    checkingWallet: "Revisando la billetera…",
    walletUnavailable:
      "La billetera de demostración no puede pagar ahora. Aún puedes pagar desde tu propia billetera Fiber, aquí abajo.",
    walletLow:
      "A la billetera de demostración le queda poco saldo. Prueba con un artículo más barato o paga desde tu propia billetera Fiber, aquí abajo.",
    item: "Artículo",
    protection: "Protección",
    free: "Gratis",
    youPay: "Pagas",
    payButton: "Pagar {amount} con protección",
    testFundsNote: "Solo fondos de prueba. No se cobra nada.",
    sending: "Enviando tu pago",
    locking: "Bloqueando tu dinero",
    paymentFailed:
      "El pago no se completó, así que el pedido se cerró. No se cobró nada. Puedes intentarlo de nuevo.",

    // Locked step
    nextStep: "Siguiente: escríbele a {seller} para acordar un encuentro o un envío con repartidor.",
    bookmarkBefore: "Guarda esta página en favoritos. Tu pedido está en",
    bookmarkAfter: ".",
  },

  ownWallet: {
    summary: "Paga desde tu propia billetera Fiber",
    intro:
      "Escanea o pega esta factura en tu billetera Fiber. Tu dinero se bloquea de la misma forma, y esta página se actualiza sola cuando llega el pago.",
    invoiceLabel: "Factura Fiber",
    copyInvoice: "Copiar factura",
    invoiceCopied: "Factura copiada",
    routeNote: "Tu billetera necesita una ruta de pago hacia el nodo Fiber de Handover en testnet.",
  },

  order: {
    orderId: "Pedido {id}",
    preview: "Vista previa",
    from: "de {seller}",
    steps: { progress: "Progreso del pedido", ordered: "Pedido", paid: "Pagado", handover: "Entrega", left: "quedan {time}" },
    arrangeWith: "Coordina la entrega con {seller}",
    whatsappMessage: "Hola {seller}, te escribo por mi pedido de Handover {id} de \"{item}\".",
    placed: "Realizado el {date}",
    questionsWhatsapp: "¿Preguntas sobre el artículo? Escríbele a {seller} por WhatsApp.",
    questionsChat: "¿Preguntas sobre el artículo? Pregúntale a {seller} en el chat donde lo encontraste.",

    // Awaiting payment
    windowClosedTitle: "Se cerró el plazo de pago",
    windowClosedBody:
      "No se cobró nada. El artículo volvió a estar a la venta. Puedes empezar de nuevo desde la publicación.",
    finishPayingTitle: "Termina de pagar para bloquear tu dinero",
    finishPayingBody: "El artículo está apartado para ti mientras pagas. Tu código ya está guardado en este dispositivo.",
    leftToPay: "Quedan {time} para pagar",
    backToItem: "Volver al artículo",
    payWithDemo: "Pagar {amount} con la billetera de demostración",
    cancelOrder: "Cancelar este pedido",

    // Locked, but the hold has ended
    returningTitle: "Devolviendo tu dinero",
    returningBody:
      "El plazo terminó antes de la entrega. Tu pago de {amount} ya viene de vuelta. Suele tardar unos minutos y no tienes que hacer nada.",

    // Completed
    completeTitle: "Entrega completada",
    viewReceipt: "Ver recibo",
    buyAgain: "Volver a comprar",
    moreFrom: "Más de {seller}",
    releasedBuyerBefore: "Confirmaste que lo recibiste, y ",
    releasedCodeBefore: "Mostraste tu código y ",
    releasedAfter: " se liberó para {seller}.",
    releasedAfterOn: " se liberó para {seller} el {date}.",
    protectedFor: "Tu dinero estuvo protegido durante {time}.",

    // Refunded
    backTitle: "Tu dinero volvió",
    visit: "Visitar a {seller}",
    refundedSellerBefore: "{seller} no pudo completar este pedido y lo reembolsó, así que ",
    refundedTimeBefore: "La entrega no ocurrió a tiempo, así que ",
    refundedAfter: " volvió a tu billetera. {seller} nunca lo recibió.",
    refundedAfterOn: " volvió a tu billetera el {date}. {seller} nunca lo recibió.",

    // Cancelled
    cancelledTitle: "Pedido cancelado",
    cancelledBody: "Este pedido se canceló antes de que se bloqueara el dinero. No se cobró nada.",
  },

  locked: {
    title: "Tu dinero está bloqueado",
    summaryAfter: " por {item}. {seller} puede verlo, pero no puede tomarlo hasta que muestres tu código.",
    meetByBefore: "Tienes hasta ",
    meetByAfter: " para la entrega. Si no ocurre para entonces, tu dinero vuelve a ti solo.",
    arrangeWith: "Coordina la entrega con {seller}",
    whatsappMessage: "Hola {seller}, te escribo por mi pedido de Handover {id} de \"{item}\".",

    // Countdown ring
    leftToMeet: "para la entrega",
    holdEnded: "plazo terminado",

    // A problem already reported
    reportedTitle: "Reportaste un problema",
    reportedReasonWithNote: "{reason}: \"{note}\"",
    reportedBody:
      "{reason}. Ya le avisamos a {seller}. Tu dinero sigue bloqueado: solo pasa al vendedor si muestras tu código o tocas \"Ya lo recibí\", y vuelve a ti si te reembolsa o si termina el plazo.",

    // The code
    qrLabel: "Tu código QR de entrega",
    yourCode: "Tu código",
    codeAria: "Código {code}",
    copyCode: "Copiar código",
    codeCopied: "Código copiado",
    saveCopy: "Guardar una copia",
    recoverySaved: "Copia de respaldo guardada. Guárdala en un lugar privado.",
    showAfterCheck: "Muestra este código solo después de revisar el artículo.",
    shortCodeLabel: "Código corto: funciona igual y es más fácil de escribir",
    copyShortCode: "Copiar código corto",
    shortCodeCopied: "Código corto copiado",
    shortCodeNote:
      "Funciona exactamente como tu código largo, así que aplica la misma regla: muéstralo solo después de revisar el artículo. Para que sea corto, Handover guarda una copia bloqueada de tu código que solo este código corto puede abrir.",
    getShortCode: "Obtener un código más corto (10 caracteres)",
    getShortCodeHint: "Más fácil de dictar o escribir en la entrega. Tu código largo y el QR siguen funcionando.",

    // Delivery: the buyer releases it
    riderTitle: "¿Te lo envían con repartidor?",
    riderBody: "Cuando llegue y lo hayas revisado, libera tú el dinero a {seller}.",
    received: "Ya lo recibí",
    releaseTitle: "¿Liberar {amount} a {seller}?",
    releaseDescription: "Hazlo solo si ya tienes el artículo y estás conforme. Una vez liberado, no se puede deshacer.",
    notYet: "Todavía no",
    yesRelease: "Sí, liberarlo",
    releaseFailed: "Algo salió mal. Inténtalo de nuevo.",

    // No code on this device
    noCodeTitle: "Tu código no está en este dispositivo",
    noCodeBody:
      "Abre esta página en el teléfono con el que pagaste o pega el código de tu copia de respaldo. Si no lo encuentras, no hagas nada: tu dinero vuelve cuando termine el plazo.",
    recoveryLabel: "Código de respaldo",
    restoreCode: "Restaurar código",
    notACode: "Eso no parece un código de Handover. Tiene 13 grupos de 4 caracteres.",
    wrongOrder: "Ese código es de otro pedido.",
    codeRestored: "Código restaurado en este dispositivo",

    // Reporting a problem
    reportLink: "¿Algo salió mal? Reporta un problema",
    reportTitle: "Reportar un problema",
    reportDescription:
      "{seller} recibe un correo al instante. Nadie más interviene: tu dinero sigue bloqueado hasta que lo liberes, {seller} te reembolse, o termine el plazo y vuelva a ti.",
    whatWentWrong: "¿Qué salió mal?",
    details: "Detalles",
    optional: "(opcional)",
    notePlaceholder: "¿Qué pasó? El vendedor verá esto.",
    cancel: "Cancelar",
    sendReport: "Enviar reporte",
    sellerTold: "Ya le avisamos a {seller}",
    reasons: {
      not_as_described: "El artículo no es como se describía",
      not_received: "No lo he recibido",
      seller_unresponsive: "El vendedor no responde",
      other: "Otra cosa",
    },
  },

  rating: {
    youRatedStars: "Le diste a {seller} {stars} de 5.",
    youRated: "Calificaste a {seller}",
    howWas: "¿Qué tal {seller}?",
    rateSeller: "Calificar a {seller}",
    oneStar: "1 estrella",
    stars: "{n} estrellas",
    thanks: "Gracias por tu reseña",
    shownOnShop: "Se muestra en la tienda del vendedor como comprador verificado, sin nombre ni datos de contacto.",
    addComment: "Agregar un comentario (opcional)",
    saveComment: "Guardar comentario",
  },

  product: {
    // Product page
    breadcrumb: "Ruta de navegación",
    discover: "Descubrir",
    soldOut: "Agotado",
    onlyLeft: "Solo quedan {n}",
    inStock: "{n} disponibles",
    payWithProtection: "Paga con protección",
    moneyLocked: "Tu dinero queda bloqueado. El vendedor todavía no puede tomarlo.",
    releasedWithCode: "Se libera cuando muestras tu código en la entrega.",
    returnedIfNot: "Vuelve a ti si la entrega no ocurre.",
    arrangeOnWhatsApp: "Entrega en persona o con repartidor. Escríbele a {seller} por WhatsApp para coordinarla.",
    arrangeInChat:
      "Entrega en persona o con repartidor. Coordínala en el chat donde encontraste este enlace o deja tu número al pagar.",
    verifiedSeller: "Vendedor verificado",
    askAboutMessage: "Hola {seller}, te escribo por \"{title}\" en Handover.",
    aboutThisItem: "Sobre este artículo",
    shareThisItem: "Compartir este artículo",
    moreFrom: "Más de {seller}",
    visitShop: "Ver tienda",
    categories: {
      fashion: "Moda",
      gadgets: "Celulares y gadgets",
      food: "Comida",
      beauty: "Belleza",
      home: "Hogar",
      other: "Otros",
    },

    // Checkout page, when the last one has gone
    soldOutTitle: "Este artículo se acaba de agotar",
    soldOutBody: "No se cobró nada. Puede que {seller} tenga otros parecidos.",
    visitTheShop: "Visitar la tienda",

    // Photo gallery
    photos: "Fotos",
    photoN: "Foto {n}",

    // Share button
    share: "Compartir",
    linkCopied: "Enlace copiado",
    shareFailed: "No se pudo compartir. Copia la dirección de la barra del navegador.",

    // Handover address
    handoverAt: "Entrega en",
    openInMaps: "Abrir en el mapa",

    // Contact buttons
    call: "Llamar",
    callNumber: "Llamar al {phone}",
  },

  receipt: {
    // Order page, when the order doesn't exist
    orderNotFoundTitle: "No encontramos ese pedido",
    orderNotFoundBody: "Revisa el enlace o ábrelo en el teléfono con el que pagaste.",
    browseShops: "Explorar tiendas",

    // Receipt, before the handover is complete
    notReadyTitle: "Todavía no hay recibo",
    notReadyBody: "El recibo estará listo cuando se complete la entrega y se libere el dinero.",
    backToOrder: "Volver al pedido",

    // Receipt
    receipt: "Recibo",
    preview: "Vista previa",
    onFiberTestnet: "{amount} en la testnet de Fiber Network",
    releasedToSeller: "Liberado al vendedor",
    rows: {
      order: "Pedido",
      item: "Artículo",
      seller: "Vendedor",
      handoverAt: "Entrega en",
      paid: "Pagado",
      released: "Liberado",
      howReleased: "Cómo se liberó",
      paidWith: "Pagado con",
      paymentId: "ID de pago",
    },
    verifiedSeller: "Vendedor verificado",
    releasedByBuyer: "El comprador confirmó que lo recibió",
    releasedByScan: "El vendedor escaneó el código del comprador en la entrega",
    demoWallet: "Billetera de demostración de Handover (dinero de prueba)",
    fiberWallet: "Una billetera Fiber",
    lockedNote:
      "El dinero estuvo bloqueado en Fiber Network desde el pago hasta la entrega{elapsed}. Nadie, ni siquiera Handover, podía tomarlo sin el código del comprador. El ID de pago es la huella de ese código.",
    lockedFor: " ({time})",
    print: "Imprimir o guardar como PDF",
    boughtSafely: "Comprado de forma segura con Handover",
    sellPitch:
      "Vende por WhatsApp, Instagram o X sin pedirles a los compradores que confíen en ti primero. Su dinero queda bloqueado hasta la entrega.",
    startSelling: "Empieza a vender",
    startSellingAt: "Empieza a vender en {host}",

    // Code check on the buyer's own phone
    checkMatch: "Verificado en este teléfono: el código con el que pagaste corresponde a este ID de pago.",
    checkMismatchBefore: "El código guardado en este teléfono es de otro pago. ",
    checkMismatchLink: "Verifica un código a mano",
    checkNoCodeBefore: "Abre este recibo en el teléfono con el que pagaste para verificarlo aquí, o ",
    checkNoCodeLink: "verifica tu código a mano",
    checkAfter: ".",
  },

  storefront: {
    // Seller track record
    completedOrders: "pedidos completados",
    repeatBuyers: "compradores que repiten",
    newSeller: "Nuevo",
    noSalesYet: "aún sin ventas",
    handedOver: "entregados",
    soldSafely: "vendido con seguridad",

    // Ratings
    fromVerifiedBuyer: "de {n} comprador verificado",
    fromVerifiedBuyers: "de {n} compradores verificados",
    openReport: "{n} reporte abierto de comprador",
    openReports: "{n} reportes abiertos de compradores",
    starsOutOf5: "{n} de 5 estrellas",
    verifiedBuyerItem: "Comprador verificado · {item}",
  },
  push: {
    releasedTitle: "Entrega completada",
    releasedBody: "{amount} se liberó a {seller} por {item}.",
    refundedTitle: "Tu dinero volvió",
    refundedBody: "{amount} por {item} volvió a ti.",
    optIn: "Avísame cuando se libere o se reembolse",
    optInHint: "Una notificación en este teléfono, aunque Handover esté cerrado.",
    on: "Las notificaciones están activadas para este pedido",
    turnOff: "Desactivar",
    blocked: "Las notificaciones están bloqueadas para este sitio. Permítelas en la configuración de tu navegador.",
    iosHint: "En iPhone, primero agrega Handover a tu pantalla de inicio y ábrelo desde ahí.",
    unsupported: "Este navegador no puede mostrar notificaciones.",
    failed: "No se pudieron activar las notificaciones. Inténtalo de nuevo.",
  },
};
