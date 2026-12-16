import type { Messages } from "./en";

/** French. Mirrors messages/en; placeholders in {braces} must stay exactly as they are. */
export const fr: Messages = {
  common: {
    language: "Langue",
    oneDay: "1 jour",
    days: "{n} jours",
    oneHour: "1 heure",
    hours: "{n} heures",
    underAMinute: "moins d'une minute",
    states: {
      created: "Commencée",
      awaiting_payment: "En attente de paiement",
      locked: "Bloqué",
      completed: "Versé",
      cancelled: "Annulée",
      expired_refunded: "Remboursé",
    },
  },

  orderLink: {
    title: "Tu as une commande pour cet article",
    body: "Ouvre-la pour voir ton code et où elle en est.",
  },

  checkout: {
    steps: {
      review: "Vérifier",
      pay: "Payer",
      locked: "Bloqué",
    },
    progressLabel: "Étapes du paiement",
    backToItem: "Retour à l'article",
    previewBadge: "Aperçu : le paiement est simulé",
    fromSeller: "chez {seller}",
    handoverAt: "Lieu de remise : {address}",

    // Review step
    title: "Payer avec protection",
    intro: "Pas besoin de compte. Voici ce qui arrive à ton argent :",
    lockedTitle: "Il est bloqué, pas envoyé",
    lockedBody: "{seller} voit qu'il est là, mais ne peut pas le prendre.",
    releasedTitle: "Versé quand tu montres ton code",
    releasedBody: "Seulement après avoir vérifié l'article.",
    returnedTitle: "Rendu si la remise n'a pas lieu",
    returnedBody: "Tu as {duration} après le paiement pour la remise. Sinon, ton argent te revient tout seul.",
    contactLabel: "Téléphone ou e-mail (facultatif)",
    contactPlaceholder: "Pour que le vendeur puisse te joindre",
    contactHint:
      "Le vendeur s'en sert pour organiser la remise avec toi ; un numéro WhatsApp, c'est l'idéal. Avec un e-mail, tu reçois aussi le suivi de ta commande.",
    soldOutTitle: "Cet article vient d'être épuisé",
    soldOutBody: "Rien n'a été débité.",
    soldOutLink: "Voir les autres articles de {seller}",
    continueToPayment: "Continuer vers le paiement",

    // Pay step
    payHeading: "Payer {item}",
    codeReady: "Ton code est prêt sur cet appareil.",
    codeReadyAfter: "Tu le verras après avoir payé.",
    demoWallet: "Portefeuille de démo",
    topUp: "Recharger (fonds de test)",
    toppedUp: "100 {asset} de test ajoutés",
    sharedWallet: "Portefeuille testnet partagé",
    notEnough: "Solde insuffisant. Recharge d'abord avec des fonds de test.",
    checkingWallet: "Vérification du portefeuille…",
    walletUnavailable:
      "Le portefeuille de démo ne peut pas payer pour l'instant. Tu peux quand même payer depuis ton propre portefeuille Fiber ci-dessous.",
    walletLow:
      "Le portefeuille de démo est presque vide. Choisis un article moins cher, ou paie depuis ton propre portefeuille Fiber ci-dessous.",
    item: "Article",
    protection: "Protection",
    free: "Gratuit",
    youPay: "Tu paies",
    payButton: "Payer {amount} avec protection",
    testFundsNote: "Fonds de test uniquement. Rien n'est débité.",
    sending: "Envoi de ton paiement",
    locking: "Blocage de ton argent",
    paymentFailed:
      "Le paiement n'est pas passé, la commande a donc été fermée. Rien n'a été débité. Tu peux réessayer.",

    // Locked step
    nextStep: "Ensuite : écris à {seller} pour convenir d'un rendez-vous ou d'une livraison.",
    bookmarkBefore: "Garde cette page en favori. Ta commande se trouve à l'adresse",
    bookmarkAfter: ".",
  },

  ownWallet: {
    summary: "Payer depuis ton propre portefeuille Fiber",
    intro:
      "Scanne ou colle cette facture dans ton portefeuille Fiber. Ton argent est bloqué de la même façon, et cette page se met à jour toute seule dès que le paiement arrive.",
    invoiceLabel: "Facture Fiber",
    copyInvoice: "Copier la facture",
    invoiceCopied: "Facture copiée",
    routeNote: "Ton portefeuille a besoin d'une route de paiement vers le nœud Fiber de Handover sur le testnet.",
  },

  order: {
    orderId: "Commande {id}",
    preview: "Aperçu",
    from: "chez {seller}",
    steps: { progress: "Suivi de la commande", ordered: "Commandé", paid: "Payé", handover: "Remise", left: "encore {time}" },
    arrangeWith: "Organise la remise avec {seller}",
    whatsappMessage: "Bonjour {seller}, c'est au sujet de ma commande Handover {id} pour « {item} ».",
    placed: "Passée le {date}",
    questionsWhatsapp: "Des questions sur l'article ? Écris à {seller} sur WhatsApp.",
    questionsChat: "Des questions sur l'article ? Demande à {seller} dans la discussion où tu l'as trouvé.",

    // Awaiting payment
    windowClosedTitle: "Délai de paiement écoulé",
    windowClosedBody:
      "Rien n'a été débité. L'article a été remis en vente. Tu peux recommencer depuis l'annonce.",
    finishPayingTitle: "Termine le paiement pour bloquer ton argent",
    finishPayingBody: "L'article t'est réservé pendant que tu paies. Ton code est déjà enregistré sur cet appareil.",
    leftToPay: "Encore {time} pour payer",
    backToItem: "Retour à l'article",
    payWithDemo: "Payer {amount} avec le portefeuille de démo",
    cancelOrder: "Annuler cette commande",

    // Locked, but the hold has ended
    returningTitle: "Ton argent te revient",
    returningBody:
      "Le blocage a pris fin avant la remise. Tes {amount} sont en route vers toi. Ça prend en général quelques minutes, et tu n'as rien à faire.",

    // Completed
    completeTitle: "Remise effectuée",
    viewReceipt: "Voir le reçu",
    buyAgain: "Racheter",
    moreFrom: "Autres articles de {seller}",
    releasedBuyerBefore: "Tu as confirmé la réception, et ",
    releasedCodeBefore: "Tu as montré ton code et ",
    releasedAfter: " ont été versés à {seller}.",
    releasedAfterOn: " ont été versés à {seller} le {date}.",
    protectedFor: "Ton argent a été protégé pendant {time}.",

    // Refunded
    backTitle: "Ton argent t'est revenu",
    visit: "Voir {seller}",
    refundedSellerBefore: "{seller} n'a pas pu honorer cette commande et l'a remboursée, donc ",
    refundedTimeBefore: "La remise n'a pas eu lieu à temps, donc ",
    refundedAfter: " sont revenus sur ton portefeuille. {seller} ne les a jamais reçus.",
    refundedAfterOn: " sont revenus sur ton portefeuille le {date}. {seller} ne les a jamais reçus.",

    // Cancelled
    cancelledTitle: "Commande annulée",
    cancelledBody: "Cette commande a été annulée avant que l'argent ne soit bloqué. Rien n'a été débité.",
  },

  locked: {
    title: "Ton argent est bloqué",
    summaryAfter: " pour {item}. {seller} peut les voir, mais ne peut pas les prendre tant que tu n'as pas montré ton code.",
    meetByBefore: "Tu as jusqu'à ",
    meetByAfter: " pour la remise. Si elle n'a pas lieu d'ici là, ton argent te revient tout seul.",
    arrangeWith: "Organise la remise avec {seller}",
    whatsappMessage: "Bonjour {seller}, c'est au sujet de ma commande Handover {id} pour « {item} ».",

    // Countdown ring
    leftToMeet: "pour la remise",
    holdEnded: "blocage terminé",

    // A problem already reported
    reportedTitle: "Tu as signalé un problème",
    reportedReasonWithNote: "{reason} : « {note} »",
    reportedBody:
      "{reason}. {seller} a été prévenu. Ton argent reste bloqué : il ne lui est versé que si tu montres ton code ou appuies sur « Je l'ai reçu », et il te revient si le vendeur te rembourse ou si le blocage prend fin.",

    // The code
    qrLabel: "Ton QR code de remise",
    yourCode: "Ton code",
    codeAria: "Code {code}",
    copyCode: "Copier le code",
    codeCopied: "Code copié",
    saveCopy: "Enregistrer une copie",
    recoverySaved: "Copie de secours enregistrée. Garde-la en lieu sûr.",
    showAfterCheck: "Ne montre ce code qu'après avoir vérifié l'article.",
    shortCodeLabel: "Code court : même effet, plus facile à saisir",
    copyShortCode: "Copier le code court",
    shortCodeCopied: "Code court copié",
    shortCodeNote:
      "Il fonctionne exactement comme ton code long, donc même règle : ne le montre qu'après avoir vérifié l'article. Pour qu'il reste court, Handover garde une copie verrouillée de ton code que seul ce code court peut ouvrir.",
    getShortCode: "Obtenir un code plus court (10 caractères)",
    getShortCodeHint: "Plus facile à dicter ou à saisir lors de la remise. Ton code long et ton QR code restent valables.",

    // Delivery: the buyer releases it
    riderTitle: "Envoyé par un livreur ?",
    riderBody: "Quand il arrive et que tu l'as vérifié, verse toi-même l'argent à {seller}.",
    received: "Je l'ai reçu",
    releaseTitle: "Verser {amount} à {seller} ?",
    releaseDescription:
      "Fais-le seulement si tu as l'article et qu'il te convient. Une fois l'argent versé, impossible de revenir en arrière.",
    notYet: "Pas encore",
    yesRelease: "Oui, verser",
    releaseFailed: "Un problème est survenu. Réessaie.",

    // No code on this device
    noCodeTitle: "Ton code n'est pas sur cet appareil",
    noCodeBody:
      "Ouvre cette page sur le téléphone avec lequel tu as payé, ou colle le code de ta copie de secours. Si tu ne le trouves pas, ne fais rien : ton argent te revient à la fin du blocage.",
    recoveryLabel: "Code de secours",
    restoreCode: "Restaurer le code",
    notACode: "Ça ne ressemble pas à un code Handover. Il compte 13 groupes de 4 caractères.",
    wrongOrder: "Ce code correspond à une autre commande.",
    codeRestored: "Code restauré sur cet appareil",

    // Reporting a problem
    reportLink: "Un souci ? Signaler un problème",
    reportTitle: "Signaler un problème",
    reportDescription:
      "{seller} reçoit un e-mail tout de suite. Personne d'autre n'intervient : ton argent reste bloqué jusqu'à ce que tu le verses, que {seller} te rembourse, ou que le blocage prenne fin et qu'il te revienne.",
    whatWentWrong: "Que s'est-il passé ?",
    details: "Détails",
    optional: "(facultatif)",
    notePlaceholder: "Que s'est-il passé ? Le vendeur verra ce message.",
    cancel: "Annuler",
    sendReport: "Envoyer le signalement",
    sellerTold: "{seller} a été prévenu",
    reasons: {
      not_as_described: "L'article ne correspond pas à la description",
      not_received: "Je ne l'ai pas reçu",
      seller_unresponsive: "Le vendeur ne répond pas",
      other: "Autre chose",
    },
  },

  rating: {
    youRatedStars: "Tu as donné {stars} sur 5 à {seller}.",
    youRated: "Tu as noté {seller}",
    howWas: "Ton avis sur {seller} ?",
    rateSeller: "Noter {seller}",
    oneStar: "1 étoile",
    stars: "{n} étoiles",
    thanks: "Merci pour ton avis",
    shownOnShop: "Affiché sur la boutique du vendeur en tant qu'acheteur vérifié, sans nom ni coordonnées.",
    addComment: "Ajouter un commentaire (facultatif)",
    saveComment: "Enregistrer le commentaire",
  },

  product: {
    // Product page
    breadcrumb: "Fil d'Ariane",
    discover: "Découvrir",
    soldOut: "Épuisé",
    onlyLeft: "Plus que {n}",
    inStock: "{n} en stock",
    payWithProtection: "Payer avec protection",
    moneyLocked: "Ton argent est bloqué. Le vendeur ne peut pas encore le prendre.",
    releasedWithCode: "Versé quand tu montres ton code à la remise.",
    returnedIfNot: "Rendu si la remise n'a pas lieu.",
    arrangeOnWhatsApp: "Remise en main propre ou par livreur. Écris à {seller} sur WhatsApp pour l'organiser.",
    arrangeInChat:
      "Remise en main propre ou par livreur. Organise-la dans la discussion où tu as trouvé ce lien, ou laisse ton numéro au paiement.",
    verifiedSeller: "Vendeur vérifié",
    askAboutMessage: "Bonjour {seller}, c'est au sujet de « {title} » sur Handover.",
    aboutThisItem: "À propos de cet article",
    shareThisItem: "Partager cet article",
    moreFrom: "Autres articles de {seller}",
    visitShop: "Voir la boutique",
    categories: {
      fashion: "Mode",
      gadgets: "Téléphones et gadgets",
      food: "Alimentation",
      beauty: "Beauté",
      home: "Maison",
      other: "Autre",
    },

    // Checkout page, when the last one has gone
    soldOutTitle: "Cet article vient d'être épuisé",
    soldOutBody: "Rien n'a été débité. {seller} a peut-être des articles similaires.",
    visitTheShop: "Voir la boutique",

    // Photo gallery
    photos: "Photos",
    photoN: "Photo {n}",

    // Share button
    share: "Partager",
    linkCopied: "Lien copié",
    shareFailed: "Partage impossible. Copie plutôt l'adresse de la page.",

    // Handover address
    handoverAt: "Lieu de remise",
    openInMaps: "Ouvrir la carte",

    // Contact buttons
    call: "Appeler",
    callNumber: "Appeler le {phone}",
  },

  receipt: {
    // Order page, when the order doesn't exist
    orderNotFoundTitle: "Impossible de trouver cette commande",
    orderNotFoundBody: "Vérifie le lien, ou ouvre-le sur le téléphone avec lequel tu as payé.",
    browseShops: "Parcourir les boutiques",

    // Receipt, before the handover is complete
    notReadyTitle: "Pas encore de reçu",
    notReadyBody: "Le reçu est disponible une fois la remise effectuée et l'argent versé.",
    backToOrder: "Retour à la commande",

    // Receipt
    receipt: "Reçu",
    preview: "Aperçu",
    onFiberTestnet: "{amount} sur le testnet Fiber Network",
    releasedToSeller: "Versé au vendeur",
    rows: {
      order: "Commande",
      item: "Article",
      seller: "Vendeur",
      handoverAt: "Lieu de remise",
      paid: "Payé",
      released: "Versé",
      howReleased: "Mode de versement",
      paidWith: "Payé avec",
      paymentId: "ID de paiement",
    },
    verifiedSeller: "Vendeur vérifié",
    releasedByBuyer: "L'acheteur a confirmé la réception",
    releasedByScan: "Le vendeur a scanné le code de l'acheteur lors de la remise",
    demoWallet: "Portefeuille de démo Handover (argent de test)",
    fiberWallet: "Un portefeuille Fiber",
    lockedNote:
      "L'argent est resté bloqué sur Fiber Network du paiement jusqu'à la remise{elapsed}. Personne, pas même Handover, ne pouvait le prendre sans le code de l'acheteur. L'ID de paiement est l'empreinte de ce code.",
    lockedFor: " ({time})",
    print: "Imprimer ou enregistrer en PDF",
    boughtSafely: "Acheté en toute sécurité avec Handover",
    sellPitch:
      "Vends sur WhatsApp, Instagram ou X sans demander aux acheteurs de te faire confiance d'abord. Leur argent reste bloqué jusqu'à la remise.",
    startSelling: "Commence à vendre",
    startSellingAt: "Commence à vendre sur {host}",

    // Code check on the buyer's own phone
    checkMatch: "Vérifié sur ce téléphone : le code avec lequel tu as payé correspond bien à cet ID de paiement.",
    checkMismatchBefore: "Le code enregistré sur ce téléphone correspond à un autre paiement. ",
    checkMismatchLink: "Vérifier un code manuellement",
    checkNoCodeBefore: "Ouvre ce reçu sur le téléphone avec lequel tu as payé pour le vérifier ici, ou ",
    checkNoCodeLink: "vérifie ton code manuellement",
    checkAfter: ".",
  },

  storefront: {
    // Seller track record
    completedOrders: "commandes terminées",
    repeatBuyers: "clients fidèles",
    newSeller: "Nouveau",
    noSalesYet: "aucune vente",
    handedOver: "de remises réussies",
    soldSafely: "vendus en sécurité",

    // Ratings
    fromVerifiedBuyer: "de {n} acheteur vérifié",
    fromVerifiedBuyers: "de {n} acheteurs vérifiés",
    openReport: "{n} signalement d'acheteur en cours",
    openReports: "{n} signalements d'acheteurs en cours",
    starsOutOf5: "{n} étoiles sur 5",
    verifiedBuyerItem: "Acheteur vérifié · {item}",
  },
  push: {
    releasedTitle: "Remise effectuée",
    releasedBody: "{amount} ont été versés à {seller} pour {item}.",
    refundedTitle: "Ton argent est revenu",
    refundedBody: "{amount} pour {item} te sont revenus.",
    optIn: "Préviens-moi quand c'est versé ou remboursé",
    optInHint: "Une notification sur ce téléphone, même quand Handover est fermé.",
    on: "Les notifications sont activées pour cette commande",
    turnOff: "Désactiver",
    blocked: "Les notifications sont bloquées pour ce site. Autorise-les dans les réglages de ton navigateur.",
    iosHint: "Sur iPhone, ajoute d'abord Handover à ton écran d'accueil, puis ouvre-le depuis là.",
    unsupported: "Ce navigateur ne peut pas afficher de notifications.",
    failed: "Impossible d'activer les notifications. Réessaie.",
  },
};
