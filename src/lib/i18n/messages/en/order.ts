/** Buyer-side strings (English source): the order page, one view per order state. */
export const order = {
  orderId: "Order {id}",
  preview: "Preview",
  from: "from {seller}",
  /** The four-step tracker on the order page. */
  steps: { progress: "Order progress", ordered: "Ordered", paid: "Paid", handover: "Handover", left: "{time} left" },
  arrangeWith: "Arrange the handover with {seller}",
  whatsappMessage: "Hi {seller}, it's about my Handover order {id} for \"{item}\".",
  placed: "Placed {date}",
  questionsWhatsapp: "Questions about the item? Message {seller} on WhatsApp.",
  questionsChat: "Questions about the item? Ask {seller} in the chat where you found it.",

  // Awaiting payment
  windowClosedTitle: "Payment window closed",
  windowClosedBody: "Nothing was charged. The item has been put back on sale. You can start again from the listing.",
  finishPayingTitle: "Finish paying to lock your money",
  finishPayingBody: "The item is held for you while you pay. Your code is already saved on this device.",
  leftToPay: "{time} left to pay",
  backToItem: "Back to the item",
  payWithDemo: "Pay {amount} with demo wallet",
  cancelOrder: "Cancel this order",

  // Locked, but the hold has ended
  returningTitle: "Returning your money",
  returningBody:
    "The hold ended before the handover. Your {amount} is on its way back. This usually takes a few minutes, and you don't need to do anything.",

  // Completed
  completeTitle: "Handover complete",
  viewReceipt: "View receipt",
  buyAgain: "Buy again",
  moreFrom: "More from {seller}",
  releasedBuyerBefore: "You confirmed you received it, and ",
  releasedCodeBefore: "You showed your code and ",
  releasedAfter: " was released to {seller}.",
  releasedAfterOn: " was released to {seller} on {date}.",
  protectedFor: "Your money was protected for {time}.",

  // Refunded
  backTitle: "Your money is back",
  visit: "Visit {seller}",
  refundedSellerBefore: "{seller} couldn’t complete this order and refunded it, so ",
  refundedTimeBefore: "The handover didn’t happen in time, so ",
  refundedAfter: " went back to your wallet. {seller} never received it.",
  refundedAfterOn: " went back to your wallet on {date}. {seller} never received it.",

  // Cancelled
  cancelledTitle: "Order cancelled",
  cancelledBody: "This order was cancelled before any money was locked. Nothing was charged.",
};
