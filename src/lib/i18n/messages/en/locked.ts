/** Buyer-side strings (English source): the locked order (code, QR, countdown, reports, release). */
export const locked = {
  title: "Your money is locked",
  summaryAfter: " for {item}. {seller} can see it, but can't take it until you show your code.",
  meetByBefore: "Meet by ",
  meetByAfter: ". If the handover doesn't happen by then, your money comes back to you on its own.",
  arrangeWith: "Arrange the handover with {seller}",
  whatsappMessage: "Hi {seller}, it's about my Handover order {id} for \"{item}\".",

  // Countdown ring
  leftToMeet: "left to meet",
  holdEnded: "hold ended",

  // A problem already reported
  reportedTitle: "You reported a problem",
  reportedReasonWithNote: "{reason}: \"{note}\"",
  reportedBody:
    "{reason}. {seller} has been told. Your money stays locked: it goes to them only if you show your code or tap \"I've received it\", and comes back to you if they refund or the hold ends.",

  // The code
  qrLabel: "Your handover QR code",
  yourCode: "Your code",
  codeAria: "Code {code}",
  copyCode: "Copy code",
  codeCopied: "Code copied",
  saveCopy: "Save a copy",
  recoverySaved: "Recovery copy saved. Keep it somewhere private.",
  showAfterCheck: "Show this code only after you have checked the item.",
  shortCodeLabel: "Short code: works the same, easier to type",
  copyShortCode: "Copy short code",
  shortCodeCopied: "Short code copied",
  shortCodeNote:
    "Works exactly like your long code, so the same rule applies: show it only after checking the item. To keep it short, Handover stores a locked copy of your code that only this short code can open.",
  getShortCode: "Get a shorter code (10 characters)",
  getShortCodeHint: "Easier to read out or type at the handover. Your long code and QR keep working.",

  // Delivery: the buyer releases it
  riderTitle: "Sent by rider instead?",
  riderBody: "When it arrives and you've checked it, release the money to {seller} yourself.",
  received: "I've received it",
  releaseTitle: "Release {amount} to {seller}?",
  releaseDescription: "Only do this if you have the item and you're happy with it. Once released, it can't be undone.",
  notYet: "Not yet",
  yesRelease: "Yes, release it",
  releaseFailed: "Something went wrong. Try again.",

  // No code on this device
  noCodeTitle: "Your code isn't on this device",
  noCodeBody:
    "Open this page on the phone you paid with, or paste the code from your recovery copy. If you can't find it, do nothing: your money comes back when the hold ends.",
  recoveryLabel: "Recovery code",
  restoreCode: "Restore code",
  notACode: "That doesn't look like a Handover code. It has 13 groups of 4 characters.",
  wrongOrder: "That code is for a different order.",
  codeRestored: "Code restored on this device",

  // Reporting a problem
  reportLink: "Something wrong? Report a problem",
  reportTitle: "Report a problem",
  reportDescription:
    "{seller} gets an email right away. Nobody else steps in: your money stays locked until you release it, {seller} refunds you, or the hold ends and it comes back to you.",
  whatWentWrong: "What went wrong?",
  details: "Details",
  optional: "(optional)",
  notePlaceholder: "What happened? The seller sees this.",
  cancel: "Cancel",
  sendReport: "Send report",
  sellerTold: "{seller} has been told",
  reasons: {
    not_as_described: "The item isn't as described",
    not_received: "I haven't received it",
    seller_unresponsive: "The seller isn't responding",
    other: "Something else",
  },
};
