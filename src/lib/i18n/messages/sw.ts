import type { Messages } from "./en";

/** Swahili. Mirrors messages/en; placeholders in {braces} must stay exactly as they are. */
export const sw: Messages = {
  common: {
    language: "Lugha",
    oneDay: "siku 1",
    days: "siku {n}",
    oneHour: "saa 1",
    hours: "saa {n}",
    underAMinute: "chini ya dakika moja",
    states: {
      created: "Imeanzishwa",
      awaiting_payment: "Inasubiri malipo",
      locked: "Zimefungwa",
      completed: "Zimeachiliwa",
      cancelled: "Imesitishwa",
      expired_refunded: "Zimerejeshwa",
    },
  },

  orderLink: {
    title: "Una oda ya bidhaa hii",
    body: "Ifungue uone msimbo wako na hali yake.",
  },

  checkout: {
    steps: {
      review: "Kagua",
      pay: "Lipa",
      locked: "Imefungwa",
    },
    progressLabel: "Hatua za malipo",
    backToItem: "Rudi kwenye bidhaa",
    previewBadge: "Onyesho: malipo si ya kweli",
    fromSeller: "kutoka kwa {seller}",
    handoverAt: "Makabidhiano: {address}",

    // Review step
    title: "Lipa kwa ulinzi",
    intro: "Huhitaji akaunti. Hiki ndicho kinachotokea kwa pesa zako:",
    lockedTitle: "Zinafungwa, hazitumwi",
    lockedBody: "{seller} anaona zipo lakini hawezi kuzichukua.",
    releasedTitle: "Zinaachiliwa ukionyesha msimbo wako",
    releasedBody: "Baada tu ya kukagua bidhaa.",
    returnedTitle: "Zinarudishwa makabidhiano yasipofanyika",
    returnedBody: "Una {duration} tangu ulipe ili mkutane. Msipokutana, zinarudi zenyewe.",
    contactLabel: "Simu au barua pepe (si lazima)",
    contactPlaceholder: "Ili muuzaji akupate",
    contactHint:
      "Muuzaji ataitumia kupanga makabidhiano nawe; namba ya WhatsApp ni bora zaidi. Barua pepe pia inakuletea taarifa za oda.",
    soldOutTitle: "Bidhaa hii imeisha sasa hivi",
    soldOutBody: "Hakuna pesa iliyokatwa.",
    soldOutLink: "Ona bidhaa nyingine za {seller}",
    continueToPayment: "Endelea kulipa",

    // Pay step
    payHeading: "Lipia {item}",
    codeReady: "Msimbo wako uko tayari kwenye kifaa hiki.",
    codeReadyAfter: "Utauona baada ya kulipa.",
    demoWallet: "Pochi ya majaribio",
    topUp: "Ongeza salio (pesa za majaribio)",
    toppedUp: "Umeongezewa {asset} 100 za majaribio",
    sharedWallet: "Pochi ya pamoja ya testnet",
    notEnough: "Salio halitoshi. Ongeza pesa za majaribio kwanza.",
    checkingWallet: "Inakagua pochi…",
    walletUnavailable:
      "Pochi ya majaribio haiwezi kulipa sasa hivi. Bado unaweza kulipa kutoka pochi yako ya Fiber hapa chini.",
    walletLow:
      "Salio la pochi ya majaribio linakaribia kuisha. Jaribu bidhaa ya bei nafuu, au ulipe kutoka pochi yako ya Fiber hapa chini.",
    item: "Bidhaa",
    protection: "Ulinzi",
    free: "Bure",
    youPay: "Unalipa",
    payButton: "Lipa {amount} kwa ulinzi",
    testFundsNote: "Pesa za majaribio tu. Hakuna kinachokatwa.",
    sending: "Tunatuma malipo yako",
    locking: "Tunafunga pesa zako",
    paymentFailed:
      "Malipo hayakufanikiwa, kwa hivyo oda imesitishwa. Hakuna pesa iliyokatwa. Unaweza kujaribu tena.",

    // Locked step
    nextStep: "Hatua inayofuata: mtumie {seller} ujumbe mkubaliane kukutana au kuletewa na bodaboda.",
    bookmarkBefore: "Hifadhi ukurasa huu. Oda yako iko kwenye",
    bookmarkAfter: ".",
  },

  ownWallet: {
    summary: "Lipa kutoka pochi yako ya Fiber",
    intro:
      "Changanua au bandika ankara hii kwenye pochi yako ya Fiber. Pesa zako zinafungwa vivyo hivyo, na ukurasa huu utajisasisha malipo yakifika.",
    invoiceLabel: "Ankara ya Fiber",
    copyInvoice: "Nakili ankara",
    invoiceCopied: "Ankara imenakiliwa",
    routeNote: "Pochi yako inahitaji njia ya malipo kuelekea nodi ya Fiber ya Handover kwenye testnet.",
  },

  order: {
    orderId: "Oda {id}",
    preview: "Onyesho",
    from: "kutoka kwa {seller}",
    steps: { progress: "Hatua za oda", ordered: "Imeagizwa", paid: "Imelipwa", handover: "Makabidhiano", left: "zimebaki {time}" },
    arrangeWith: "Panga makabidhiano na {seller}",
    whatsappMessage: "Habari {seller}, ni kuhusu oda yangu ya Handover {id} ya \"{item}\".",
    placed: "Iliwekwa {date}",
    questionsWhatsapp: "Una maswali kuhusu bidhaa? Mtumie {seller} ujumbe WhatsApp.",
    questionsChat: "Una maswali kuhusu bidhaa? Muulize {seller} kwenye gumzo ulipoiona.",

    // Awaiting payment
    windowClosedTitle: "Muda wa kulipa umeisha",
    windowClosedBody:
      "Hakuna pesa iliyokatwa. Bidhaa imerudishwa sokoni. Unaweza kuanza upya kutoka kwenye tangazo.",
    finishPayingTitle: "Maliza kulipa ili pesa zako zifungwe",
    finishPayingBody:
      "Bidhaa imeshikiliwa kwa ajili yako unapolipa. Msimbo wako tayari umehifadhiwa kwenye kifaa hiki.",
    leftToPay: "Lipa ndani ya {time}",
    backToItem: "Rudi kwenye bidhaa",
    payWithDemo: "Lipa {amount} kwa pochi ya majaribio",
    cancelOrder: "Ghairi oda hii",

    // Locked, but the hold has ended
    returningTitle: "Tunarudisha pesa zako",
    returningBody:
      "Muda wa kushikilia uliisha kabla ya makabidhiano. {amount} zako zinarudi kwako. Kwa kawaida huchukua dakika chache, na huhitaji kufanya chochote.",

    // Completed
    completeTitle: "Makabidhiano yamekamilika",
    viewReceipt: "Ona risiti",
    buyAgain: "Nunua tena",
    moreFrom: "Zaidi kutoka kwa {seller}",
    releasedBuyerBefore: "Ulithibitisha kuwa umeipokea, na ",
    releasedCodeBefore: "Ulionyesha msimbo wako na ",
    releasedAfter: " ziliachiliwa kwa {seller}.",
    releasedAfterOn: " ziliachiliwa kwa {seller} mnamo {date}.",
    protectedFor: "Pesa zako zililindwa kwa {time}.",

    // Refunded
    backTitle: "Pesa zako zimerudi",
    visit: "Tembelea {seller}",
    refundedSellerBefore: "{seller} hakuweza kukamilisha oda hii akakurejeshea pesa, kwa hivyo ",
    refundedTimeBefore: "Makabidhiano hayakufanyika kwa wakati, kwa hivyo ",
    refundedAfter: " zilirudi kwenye pochi yako. {seller} hakuzipokea kamwe.",
    refundedAfterOn: " zilirudi kwenye pochi yako mnamo {date}. {seller} hakuzipokea kamwe.",

    // Cancelled
    cancelledTitle: "Oda imeghairiwa",
    cancelledBody: "Oda hii ilighairiwa kabla pesa yoyote haijafungwa. Hakuna pesa iliyokatwa.",
  },

  locked: {
    title: "Pesa zako zimefungwa",
    summaryAfter: " kwa ajili ya {item}. {seller} anaziona, lakini hawezi kuzichukua hadi uonyeshe msimbo wako.",
    meetByBefore: "Kutaneni kabla ya ",
    meetByAfter: ". Makabidhiano yasipofanyika kufikia wakati huo, pesa zako zitarudi kwako zenyewe.",
    arrangeWith: "Panga makabidhiano na {seller}",
    whatsappMessage: "Habari {seller}, ni kuhusu oda yangu ya Handover {id} ya \"{item}\".",

    // Countdown ring
    leftToMeet: "muda uliobaki kukutana",
    holdEnded: "muda umeisha",

    // A problem already reported
    reportedTitle: "Uliripoti tatizo",
    reportedReasonWithNote: "{reason}: \"{note}\"",
    reportedBody:
      "{reason}. {seller} amearifiwa. Pesa zako zinabaki zimefungwa: zitamfikia tu ukionyesha msimbo wako au ukibonyeza \"Nimeipokea\", na zitarudi kwako akikurejeshea au muda wa kushikilia ukiisha.",

    // The code
    qrLabel: "Msimbo wako wa QR wa makabidhiano",
    yourCode: "Msimbo wako",
    codeAria: "Msimbo {code}",
    copyCode: "Nakili msimbo",
    codeCopied: "Msimbo umenakiliwa",
    saveCopy: "Hifadhi nakala",
    recoverySaved: "Nakala ya urejeshaji imehifadhiwa. Iweke mahali pa siri.",
    showAfterCheck: "Onyesha msimbo huu tu baada ya kukagua bidhaa.",
    shortCodeLabel: "Msimbo mfupi: unafanya kazi vivyo hivyo, ni rahisi kuandika",
    copyShortCode: "Nakili msimbo mfupi",
    shortCodeCopied: "Msimbo mfupi umenakiliwa",
    shortCodeNote:
      "Unafanya kazi sawa kabisa na msimbo wako mrefu, kwa hivyo sheria ni ileile: uonyeshe tu baada ya kukagua bidhaa. Ili uwe mfupi, Handover huhifadhi nakala iliyofungwa ya msimbo wako ambayo msimbo huu mfupi pekee unaweza kuifungua.",
    getShortCode: "Pata msimbo mfupi zaidi (herufi 10)",
    getShortCodeHint:
      "Ni rahisi kusoma kwa sauti au kuandika wakati wa makabidhiano. Msimbo wako mrefu na QR vitaendelea kufanya kazi.",

    // Delivery: the buyer releases it
    riderTitle: "Unaletewa na bodaboda?",
    riderBody: "Ikifika na umeikagua, achilia pesa kwa {seller} wewe mwenyewe.",
    received: "Nimeipokea",
    releaseTitle: "Achilia {amount} kwa {seller}?",
    releaseDescription:
      "Fanya hivi tu kama una bidhaa na umeridhika nayo. Ukishaachilia, haiwezi kutenduliwa.",
    notYet: "Bado",
    yesRelease: "Ndiyo, achilia",
    releaseFailed: "Hitilafu imetokea. Jaribu tena.",

    // No code on this device
    noCodeTitle: "Msimbo wako haupo kwenye kifaa hiki",
    noCodeBody:
      "Fungua ukurasa huu kwenye simu uliyolipia, au bandika msimbo kutoka kwenye nakala yako ya urejeshaji. Usipoupata, usifanye chochote: pesa zako zitarudi muda wa kushikilia ukiisha.",
    recoveryLabel: "Msimbo wa urejeshaji",
    restoreCode: "Rejesha msimbo",
    notACode: "Huo haufanani na msimbo wa Handover. Una makundi 13 ya herufi 4.",
    wrongOrder: "Msimbo huo ni wa oda nyingine.",
    codeRestored: "Msimbo umerejeshwa kwenye kifaa hiki",

    // Reporting a problem
    reportLink: "Kuna tatizo? Liripoti",
    reportTitle: "Ripoti tatizo",
    reportDescription:
      "{seller} anapata barua pepe mara moja. Hakuna mtu mwingine anayeingilia: pesa zako zinabaki zimefungwa hadi uziachilie, {seller} akurejeshee, au muda wa kushikilia uishe na zirudi kwako.",
    whatWentWrong: "Tatizo ni nini?",
    details: "Maelezo",
    optional: "(si lazima)",
    notePlaceholder: "Nini kilitokea? Muuzaji ataona hili.",
    cancel: "Ghairi",
    sendReport: "Tuma ripoti",
    sellerTold: "{seller} amearifiwa",
    reasons: {
      not_as_described: "Bidhaa si kama ilivyoelezwa",
      not_received: "Sijaipokea",
      seller_unresponsive: "Muuzaji hajibu",
      other: "Jambo lingine",
    },
  },

  rating: {
    youRatedStars: "Ulimpa {seller} nyota {stars} kati ya 5.",
    youRated: "Ulimkadiria {seller}",
    howWas: "{seller} alikuwaje?",
    rateSeller: "Mkadirie {seller}",
    oneStar: "Nyota 1",
    stars: "Nyota {n}",
    thanks: "Asante kwa maoni yako",
    shownOnShop:
      "Yanaonyeshwa kwenye ukurasa wa duka la muuzaji kama mnunuzi aliyethibitishwa, bila jina wala mawasiliano yako.",
    addComment: "Ongeza maoni (si lazima)",
    saveComment: "Hifadhi maoni",
  },

  product: {
    // Product page
    breadcrumb: "Njia ya ukurasa",
    discover: "Gundua",
    soldOut: "Imeisha",
    onlyLeft: "Zimebaki {n} tu",
    inStock: "{n} zinapatikana",
    payWithProtection: "Lipa kwa ulinzi",
    moneyLocked: "Pesa zako zinafungwa. Muuzaji hawezi kuzichukua bado.",
    releasedWithCode: "Zinaachiliwa ukionyesha msimbo wako wakati wa makabidhiano.",
    returnedIfNot: "Zinarudi kwako makabidhiano yasipofanyika.",
    arrangeOnWhatsApp: "Kutaneni ana kwa ana au tumia bodaboda. Mtumie {seller} ujumbe WhatsApp kupanga.",
    arrangeInChat:
      "Kutaneni ana kwa ana au tumia bodaboda. Pangeni kwenye gumzo ulipopata kiungo hiki, au acha namba yako wakati wa kulipa.",
    verifiedSeller: "Muuzaji aliyethibitishwa",
    askAboutMessage: "Habari {seller}, nauliza kuhusu \"{title}\" kwenye Handover.",
    aboutThisItem: "Kuhusu bidhaa hii",
    shareThisItem: "Shiriki bidhaa hii",
    moreFrom: "Zaidi kutoka kwa {seller}",
    visitShop: "Tembelea duka",
    categories: {
      fashion: "Mitindo",
      gadgets: "Simu na vifaa",
      food: "Chakula",
      beauty: "Urembo",
      home: "Nyumbani",
      other: "Nyingine",
    },

    // Checkout page, when the last one has gone
    soldOutTitle: "Bidhaa hii imeisha sasa hivi",
    soldOutBody: "Hakuna pesa iliyokatwa. {seller} anaweza kuwa na nyingine kama hii.",
    visitTheShop: "Tembelea duka",

    // Photo gallery
    photos: "Picha",
    photoN: "Picha {n}",

    // Share button
    share: "Shiriki",
    linkCopied: "Kiungo kimenakiliwa",
    shareFailed: "Imeshindikana kushiriki. Nakili kiungo kwenye upau wa anwani.",

    // Handover address
    handoverAt: "Mahali pa makabidhiano",
    openInMaps: "Fungua kwenye ramani",

    // Contact buttons
    call: "Piga simu",
    callNumber: "Piga {phone}",
  },

  receipt: {
    // Order page, when the order doesn't exist
    orderNotFoundTitle: "Hatuwezi kupata oda hiyo",
    orderNotFoundBody: "Kagua kiungo, au kifungue kwenye simu uliyolipia.",
    browseShops: "Vinjari maduka",

    // Receipt, before the handover is complete
    notReadyTitle: "Bado hakuna risiti",
    notReadyBody: "Risiti inapatikana makabidhiano yakikamilika na pesa zikiachiliwa.",
    backToOrder: "Rudi kwenye oda",

    // Receipt
    receipt: "Risiti",
    preview: "Onyesho",
    onFiberTestnet: "{amount} kwenye testnet ya Fiber Network",
    releasedToSeller: "Zimeachiliwa kwa muuzaji",
    rows: {
      order: "Oda",
      item: "Bidhaa",
      seller: "Muuzaji",
      handoverAt: "Mahali pa makabidhiano",
      paid: "Imelipwa",
      released: "Imeachiliwa",
      howReleased: "Jinsi zilivyoachiliwa",
      paidWith: "Imelipwa kwa",
      paymentId: "Kitambulisho cha malipo",
    },
    verifiedSeller: "Muuzaji aliyethibitishwa",
    releasedByBuyer: "Mnunuzi alithibitisha kuwa ameipokea",
    releasedByScan: "Muuzaji alichanganua msimbo wa mnunuzi wakati wa makabidhiano",
    demoWallet: "Pochi ya majaribio ya Handover (pesa za majaribio)",
    fiberWallet: "Pochi ya Fiber",
    lockedNote:
      "Pesa zilifungwa kwenye Fiber Network tangu malipo hadi makabidhiano{elapsed}. Hakuna mtu, hata Handover, aliyeweza kuzichukua bila msimbo wa mnunuzi. Kitambulisho cha malipo ni alama ya kidole ya msimbo huo.",
    lockedFor: " ({time})",
    print: "Chapisha au hifadhi kama PDF",
    boughtSafely: "Imenunuliwa salama kupitia Handover",
    sellPitch:
      "Uza kwenye WhatsApp, Instagram au X bila kuwaomba wanunuzi wakuamini kwanza. Pesa zao zinafungwa hadi makabidhiano.",
    startSelling: "Anza kuuza",
    startSellingAt: "Anza kuuza kwenye {host}",

    // Code check on the buyer's own phone
    checkMatch: "Imekaguliwa kwenye simu hii: msimbo uliolipia unalingana na kitambulisho hiki cha malipo.",
    checkMismatchBefore: "Msimbo uliohifadhiwa kwenye simu hii ni wa malipo mengine. ",
    checkMismatchLink: "Kagua msimbo mwenyewe",
    checkNoCodeBefore: "Fungua risiti hii kwenye simu uliyolipia ili uikague hapa, au ",
    checkNoCodeLink: "kagua msimbo wako mwenyewe",
    checkAfter: ".",
  },

  storefront: {
    // Seller track record
    completedOrders: "oda zilizokamilika",
    repeatBuyers: "wanunuzi wanaorudi",
    newSeller: "Mpya",
    noSalesYet: "bado hakuna mauzo",
    handedOver: "zimekabidhiwa",
    soldSafely: "mauzo salama",

    // Ratings
    fromVerifiedBuyer: "kutoka kwa mnunuzi {n} aliyethibitishwa",
    fromVerifiedBuyers: "kutoka kwa wanunuzi {n} waliothibitishwa",
    openReport: "ripoti {n} ya mnunuzi bado iko wazi",
    openReports: "ripoti {n} za wanunuzi bado ziko wazi",
    starsOutOf5: "Nyota {n} kati ya 5",
    verifiedBuyerItem: "Mnunuzi aliyethibitishwa · {item}",
  },
  push: {
    releasedTitle: "Makabidhiano yamekamilika",
    releasedBody: "{amount} ziliachiliwa kwa {seller} kwa {item}.",
    refundedTitle: "Pesa zako zimerudi",
    refundedBody: "{amount} za {item} zimerudi kwako.",
    optIn: "Nijulishe zikiachiliwa au kurejeshwa",
    optInHint: "Arifa kwenye simu hii, hata Handover ikiwa imefungwa.",
    on: "Arifa zimewashwa kwa oda hii",
    turnOff: "Zima",
    blocked: "Arifa zimezuiwa kwa tovuti hii. Ziruhusu kwenye mipangilio ya kivinjari chako.",
    iosHint: "Kwenye iPhone, ongeza Handover kwenye skrini ya mwanzo kwanza, kisha uifungue kutoka hapo.",
    unsupported: "Kivinjari hiki hakiwezi kuonyesha arifa.",
    failed: "Imeshindikana kuwasha arifa. Jaribu tena.",
  },
};
