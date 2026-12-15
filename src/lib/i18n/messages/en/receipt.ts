/** Buyer-side strings (English source). */
export const receipt = {
  // Order page, when the order doesn't exist
  orderNotFoundTitle: "We can't find that order",
  orderNotFoundBody: "Check the link, or open it on the phone you paid with.",
  browseShops: "Browse shops",

  // Receipt, before the handover is complete
  notReadyTitle: "No receipt yet",
  notReadyBody: "A receipt is ready once the handover is complete and the money is released.",
  backToOrder: "Back to the order",

  // Receipt
  receipt: "Receipt",
  preview: "Preview",
  onFiberTestnet: "{amount} on Fiber Network testnet",
  releasedToSeller: "Released to the seller",
  rows: {
    order: "Order",
    item: "Item",
    seller: "Seller",
    handoverAt: "Handover at",
    paid: "Paid",
    released: "Released",
    howReleased: "How it was released",
    paidWith: "Paid with",
    paymentId: "Payment ID",
  },
  verifiedSeller: "Verified seller",
  releasedByBuyer: "The buyer confirmed they received it",
  releasedByScan: "The seller scanned the buyer's code at the handover",
  demoWallet: "Handover demo wallet (test money)",
  fiberWallet: "A Fiber wallet",
  lockedNote:
    "The money was locked on Fiber Network from payment until the handover{elapsed}. Nobody, not even Handover, could take it without the buyer's code. The payment ID is the fingerprint of that code.",
  lockedFor: " ({time})",
  print: "Print or save as PDF",
  boughtSafely: "Bought safely with Handover",
  sellPitch: "Sell on WhatsApp, Instagram or X without asking buyers to trust you first. Their money locks until the handover.",
  startSelling: "Start selling",
  startSellingAt: "Start selling at {host}",

  // Code check on the buyer's own phone
  checkMatch: "Checked on this phone: the code you paid with hashes to this payment ID.",
  checkMismatchBefore: "The code saved on this phone is for a different payment. ",
  checkMismatchLink: "Check a code by hand",
  checkNoCodeBefore: "Open this receipt on the phone you paid with to check it here, or ",
  checkNoCodeLink: "check your code by hand",
  checkAfter: ".",
};
