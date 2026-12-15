/** Buyer-side strings (English source). */
export const checkout = {
  steps: {
    review: "Review",
    pay: "Pay",
    locked: "Locked",
  },
  progressLabel: "Checkout progress",
  backToItem: "Back to item",
  previewBadge: "Preview: payment is simulated",
  fromSeller: "from {seller}",
  handoverAt: "Handover at {address}",

  // Review step
  title: "Pay with protection",
  intro: "No account needed. Here's what happens to your money:",
  lockedTitle: "It's locked, not sent",
  lockedBody: "{seller} can see it's there but can't take it.",
  releasedTitle: "Released when you show your code",
  releasedBody: "Only after you've checked the item.",
  returnedTitle: "Returned if the handover doesn't happen",
  returnedBody: "You have {duration} from paying to meet. If you don't, it comes back on its own.",
  contactLabel: "Phone or email (optional)",
  contactPlaceholder: "So the seller can reach you",
  contactHint:
    "The seller uses it to arrange the handover with you; a WhatsApp number works best. An email also gets you order updates.",
  soldOutTitle: "This item just sold out",
  soldOutBody: "Nothing was charged.",
  soldOutLink: "See what else {seller} has",
  continueToPayment: "Continue to payment",

  // Pay step
  payHeading: "Pay for {item}",
  codeReady: "Your code is ready on this device.",
  codeReadyAfter: "You'll see it after you pay.",
  demoWallet: "Demo wallet",
  topUp: "Top up (test funds)",
  toppedUp: "Added 100 test {asset}",
  sharedWallet: "Shared testnet wallet",
  notEnough: "Not enough to pay. Top up with test funds first.",
  checkingWallet: "Checking the wallet…",
  walletUnavailable: "The demo wallet can't pay right now. You can still pay from your own Fiber wallet below.",
  walletLow: "The demo wallet is running low. Try a cheaper item, or pay from your own Fiber wallet below.",
  item: "Item",
  protection: "Protection",
  free: "Free",
  youPay: "You pay",
  payButton: "Pay {amount} with protection",
  testFundsNote: "Test funds only. Nothing is charged.",
  sending: "Sending your payment",
  locking: "Locking your money",
  paymentFailed: "The payment didn't go through, so the order was closed. Nothing was charged. You can try again.",

  // Locked step
  nextStep: "Next: message {seller} to agree a meetup or rider drop-off.",
  bookmarkBefore: "Bookmark this page. Your order lives at",
  bookmarkAfter: ".",
};
