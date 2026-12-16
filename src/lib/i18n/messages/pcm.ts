import type { Messages } from "./en";

/** Nigerian Pidgin (Naijá). Mirrors messages/en; placeholders in {braces} must stay exactly as they are. */
export const pcm: Messages = {
  common: {
    language: "Language",
    oneDay: "1 day",
    days: "{n} days",
    oneHour: "1 hour",
    hours: "{n} hours",
    underAMinute: "less than one minute",
    states: {
      created: "Don start",
      awaiting_payment: "Dey wait for payment",
      locked: "Don lock",
      completed: "Don release",
      cancelled: "Don cancel",
      expired_refunded: "Money don return",
    },
  },

  orderLink: {
    title: "You get order for this item",
    body: "Open am to see your code and how e dey go.",
  },

  checkout: {
    steps: {
      review: "Check",
      pay: "Pay",
      locked: "Don lock",
    },
    progressLabel: "Checkout progress",
    backToItem: "Go back to item",
    previewBadge: "Preview: this payment no be real",
    fromSeller: "from {seller}",
    handoverAt: "Handover for {address}",

    // Review step
    title: "Pay with protection",
    intro: "You no need account. See wetin go happen to your money:",
    lockedTitle: "E go lock, we no go send am",
    lockedBody: "{seller} fit see say e dey there, but e no fit take am.",
    releasedTitle: "E go release when you show your code",
    releasedBody: "Only after you don check the item.",
    returnedTitle: "E go return to you if handover no happen",
    returnedBody: "You get {duration} from when you pay to meet. If una no meet, e go return to you by itself.",
    contactLabel: "Phone or email (if you want)",
    contactPlaceholder: "So the seller fit reach you",
    contactHint:
      "The seller go use am arrange the handover with you; WhatsApp number work pass. If you put email, you go still dey get order updates.",
    soldOutTitle: "This item don finish just now",
    soldOutBody: "Nobody charge you anything.",
    soldOutLink: "See wetin else {seller} get",
    continueToPayment: "Continue to payment",

    // Pay step
    payHeading: "Pay for {item}",
    codeReady: "Your code don ready for this device.",
    codeReadyAfter: "You go see am after you pay.",
    demoWallet: "Demo wallet",
    topUp: "Top up (test money)",
    toppedUp: "We don add 100 test {asset}",
    sharedWallet: "Shared testnet wallet",
    notEnough: "Money no reach to pay. Top up with test money first.",
    checkingWallet: "We dey check the wallet…",
    walletUnavailable: "Demo wallet no fit pay right now. You fit still pay from your own Fiber wallet for down.",
    walletLow: "Money for demo wallet don dey finish. Try cheaper item, or pay from your own Fiber wallet for down.",
    item: "Item",
    protection: "Protection",
    free: "Free",
    youPay: "You go pay",
    payButton: "Pay {amount} with protection",
    testFundsNote: "Na only test money. Nobody go charge you.",
    sending: "We dey send your payment",
    locking: "We dey lock your money",
    paymentFailed: "The payment no go through, so we close the order. Nobody charge you. You fit try again.",

    // Locked step
    nextStep: "Next: message {seller} make una agree where to meet, or make rider bring am.",
    bookmarkBefore: "Save this page. Your order dey for",
    bookmarkAfter: ".",
  },

  ownWallet: {
    summary: "Pay from your own Fiber wallet",
    intro:
      "Scan or paste this invoice for your Fiber wallet. Your money go lock the same way, and this page go update by itself once the payment land.",
    invoiceLabel: "Fiber invoice",
    copyInvoice: "Copy invoice",
    invoiceCopied: "Invoice don copy",
    routeNote: "Your wallet need payment route to Handover Fiber node for testnet.",
  },

  order: {
    orderId: "Order {id}",
    preview: "Preview",
    from: "from {seller}",
    steps: { progress: "Order progress", ordered: "Ordered", paid: "Don pay", handover: "Handover", left: "{time} remain" },
    arrangeWith: "Arrange the handover with {seller}",
    whatsappMessage: "Hi {seller}, na about my Handover order {id} for \"{item}\".",
    placed: "You order am {date}",
    questionsWhatsapp: "You get question about the item? Message {seller} for WhatsApp.",
    questionsChat: "You get question about the item? Ask {seller} for the chat where you see am.",

    // Awaiting payment
    windowClosedTitle: "Time to pay don pass",
    windowClosedBody:
      "Nobody charge you anything. The item don go back for sale. You fit start again from the listing.",
    finishPayingTitle: "Finish to pay make your money lock",
    finishPayingBody: "We dey hold the item for you while you dey pay. Your code don already save for this device.",
    leftToPay: "{time} remain to pay",
    backToItem: "Go back to the item",
    payWithDemo: "Pay {amount} with demo wallet",
    cancelOrder: "Cancel this order",

    // Locked, but the hold has ended
    returningTitle: "Your money dey come back",
    returningBody:
      "The hold time finish before the handover. Your {amount} dey come back to you. E dey usually take few minutes, and you no need do anything.",

    // Completed
    completeTitle: "Handover don complete",
    viewReceipt: "See receipt",
    buyAgain: "Buy again",
    moreFrom: "More from {seller}",
    releasedBuyerBefore: "You confirm say you don collect am, and ",
    releasedCodeBefore: "You show your code and ",
    releasedAfter: " go to {seller}.",
    releasedAfterOn: " go to {seller} on {date}.",
    protectedFor: "Your money dey protected for {time}.",

    // Refunded
    backTitle: "Your money don come back",
    visit: "Visit {seller}",
    refundedSellerBefore: "{seller} no fit complete this order and e refund you, so ",
    refundedTimeBefore: "The handover no happen on time, so ",
    refundedAfter: " go back to your wallet. {seller} no collect am at all.",
    refundedAfterOn: " go back to your wallet on {date}. {seller} no collect am at all.",

    // Cancelled
    cancelledTitle: "Order don cancel",
    cancelledBody: "This order cancel before any money lock. Nobody charge you anything.",
  },

  locked: {
    title: "Your money don lock",
    summaryAfter: " for {item}. {seller} fit see am, but e no fit take am until you show your code.",
    meetByBefore: "Meet before ",
    meetByAfter: ". If the handover no happen by then, your money go return to you by itself.",
    arrangeWith: "Arrange the handover with {seller}",
    whatsappMessage: "Hi {seller}, na about my Handover order {id} for \"{item}\".",

    // Countdown ring
    leftToMeet: "remain to meet",
    holdEnded: "time don finish",

    // A problem already reported
    reportedTitle: "You don report problem",
    reportedReasonWithNote: "{reason}: \"{note}\"",
    reportedBody:
      "{reason}. We don tell {seller}. Your money still dey lock: e go reach the seller only if you show your code or tap \"I don collect am\", and e go return to you if the seller refund you or the hold time finish.",

    // The code
    qrLabel: "Your handover QR code",
    yourCode: "Your code",
    codeAria: "Code {code}",
    copyCode: "Copy code",
    codeCopied: "Code don copy",
    saveCopy: "Save one copy",
    recoverySaved: "Recovery copy don save. Keep am where nobody go see am.",
    showAfterCheck: "Show this code only after you don check the item.",
    shortCodeLabel: "Short code: e work the same way, e easy to type",
    copyShortCode: "Copy short code",
    shortCodeCopied: "Short code don copy",
    shortCodeNote:
      "E work exactly like your long code, so the same rule dey: show am only after you check the item. To make am short, Handover dey keep one locked copy of your code wey only this short code fit open.",
    getShortCode: "Get shorter code (10 characters)",
    getShortCodeHint: "E easy to read out or type for the handover. Your long code and QR go still work.",

    // Delivery: the buyer releases it
    riderTitle: "Na rider bring am?",
    riderBody: "When e reach and you don check am, release the money to {seller} by yourself.",
    received: "I don collect am",
    releaseTitle: "Release {amount} to {seller}?",
    releaseDescription:
      "Do this only if the item dey your hand and you happy with am. Once you release am, you no fit cancel am again.",
    notYet: "No be now",
    yesRelease: "Yes, release am",
    releaseFailed: "Something no work well. Try again.",

    // No code on this device
    noCodeTitle: "Your code no dey this device",
    noCodeBody:
      "Open this page for the phone wey you use pay, or paste the code from your recovery copy. If you no fit find am, no do anything: your money go come back when the hold time finish.",
    recoveryLabel: "Recovery code",
    restoreCode: "Restore code",
    notACode: "That one no be Handover code. Handover code get 13 groups of 4 characters.",
    wrongOrder: "That code na for another order.",
    codeRestored: "Code don restore for this device",

    // Reporting a problem
    reportLink: "Something no correct? Report problem",
    reportTitle: "Report problem",
    reportDescription:
      "{seller} go get email sharp sharp. Nobody else go enter the matter: your money go stay locked until you release am, {seller} refund you, or the hold time finish and e return to you.",
    whatWentWrong: "Wetin be the problem?",
    details: "Details",
    optional: "(if you want)",
    notePlaceholder: "Wetin happen? The seller go see this one.",
    cancel: "Cancel",
    sendReport: "Send report",
    sellerTold: "We don tell {seller}",
    reasons: {
      not_as_described: "The item no be how dem describe am",
      not_received: "I never collect am",
      seller_unresponsive: "The seller no dey answer",
      other: "Another thing",
    },
  },

  rating: {
    youRatedStars: "You give {seller} {stars} out of 5.",
    youRated: "You rate {seller}",
    howWas: "How {seller} do for you?",
    rateSeller: "Rate {seller}",
    oneStar: "1 star",
    stars: "{n} stars",
    thanks: "Thank you for the review",
    shownOnShop: "E go show for the seller shop page as verified buyer, without your name or contact.",
    addComment: "Add comment (if you want)",
    saveComment: "Save comment",
  },

  product: {
    // Product page
    breadcrumb: "Breadcrumb",
    discover: "Discover",
    soldOut: "E don finish",
    onlyLeft: "Na only {n} remain",
    inStock: "{n} dey available",
    payWithProtection: "Pay with protection",
    moneyLocked: "Your money go lock. The seller no fit take am yet.",
    releasedWithCode: "E go release when you show your code for handover.",
    returnedIfNot: "E go return to you if the handover no happen.",
    arrangeOnWhatsApp: "Meet face to face or use rider. Message {seller} for WhatsApp to arrange am.",
    arrangeInChat:
      "Meet face to face or use rider. Arrange am for the chat where you see this link, or drop your number for checkout.",
    verifiedSeller: "Verified seller",
    askAboutMessage: "Hi {seller}, I wan ask about \"{title}\" for Handover.",
    aboutThisItem: "About this item",
    shareThisItem: "Share this item",
    moreFrom: "More from {seller}",
    visitShop: "Visit shop",
    categories: {
      fashion: "Fashion",
      gadgets: "Phones & gadgets",
      food: "Food",
      beauty: "Beauty",
      home: "House things",
      other: "Others",
    },

    // Checkout page, when the last one has gone
    soldOutTitle: "This item don finish just now",
    soldOutBody: "Nobody charge you anything. {seller} fit get more like am.",
    visitTheShop: "Visit the shop",

    // Photo gallery
    photos: "Pictures",
    photoN: "Picture {n}",

    // Share button
    share: "Share",
    linkCopied: "Link don copy",
    shareFailed: "E no share. Copy the link from the address bar instead.",

    // Handover address
    handoverAt: "Handover place",
    openInMaps: "Open for Maps",

    // Contact buttons
    call: "Call",
    callNumber: "Call {phone}",
  },

  receipt: {
    // Order page, when the order doesn't exist
    orderNotFoundTitle: "We no fit find that order",
    orderNotFoundBody: "Check the link, or open am for the phone wey you use pay.",
    browseShops: "Check shops",

    // Receipt, before the handover is complete
    notReadyTitle: "Receipt never ready",
    notReadyBody: "Receipt go ready once the handover complete and the money don release.",
    backToOrder: "Go back to the order",

    // Receipt
    receipt: "Receipt",
    preview: "Preview",
    onFiberTestnet: "{amount} for Fiber Network testnet",
    releasedToSeller: "Don release to the seller",
    rows: {
      order: "Order",
      item: "Item",
      seller: "Seller",
      handoverAt: "Handover place",
      paid: "Paid",
      released: "Released",
      howReleased: "How e take release",
      paidWith: "Paid with",
      paymentId: "Payment ID",
    },
    verifiedSeller: "Verified seller",
    releasedByBuyer: "The buyer confirm say e don collect am",
    releasedByScan: "The seller scan the buyer code for the handover",
    demoWallet: "Handover demo wallet (test money)",
    fiberWallet: "Fiber wallet",
    lockedNote:
      "The money lock for Fiber Network from payment reach handover{elapsed}. Nobody, not even Handover, fit take am without the buyer code. The payment ID na the fingerprint of that code.",
    lockedFor: " ({time})",
    print: "Print or save as PDF",
    boughtSafely: "Buy am safe with Handover",
    sellPitch:
      "Sell for WhatsApp, Instagram or X without begging buyers to trust you first. Their money go lock until the handover.",
    startSelling: "Start to sell",
    startSellingAt: "Start to sell for {host}",

    // Code check on the buyer's own phone
    checkMatch: "We check am for this phone: the code wey you use pay match this payment ID.",
    checkMismatchBefore: "The code wey dey this phone na for another payment. ",
    checkMismatchLink: "Check code by hand",
    checkNoCodeBefore: "Open this receipt for the phone wey you use pay to check am here, or ",
    checkNoCodeLink: "check your code by hand",
    checkAfter: ".",
  },

  storefront: {
    // Seller track record
    completedOrders: "orders wey complete",
    repeatBuyers: "buyers wey come back",
    newSeller: "New",
    noSalesYet: "no sale yet",
    handedOver: "don hand over",
    soldSafely: "sold safe",

    // Ratings
    fromVerifiedBuyer: "from {n} verified buyer",
    fromVerifiedBuyers: "from {n} verified buyers",
    openReport: "{n} buyer report never settle",
    openReports: "{n} buyer reports never settle",
    starsOutOf5: "{n} out of 5 stars",
    verifiedBuyerItem: "Verified buyer · {item}",
  },
  push: {
    releasedTitle: "Handover don complete",
    releasedBody: "{amount} don go to {seller} for {item}.",
    refundedTitle: "Your money don come back",
    refundedBody: "{amount} for {item} don return to you.",
    optIn: "Tell me when e release or return",
    optInHint: "Notification for this phone, even if Handover close.",
    on: "Notification dey on for this order",
    turnOff: "Off am",
    blocked: "This site no fit send notification. Allow am for your browser settings.",
    iosHint: "For iPhone, add Handover to your home screen first, then open am from there.",
    unsupported: "This browser no fit show notification.",
    failed: "Notification no gree on. Try again.",
  },
};
