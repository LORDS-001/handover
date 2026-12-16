/** Phone notifications a buyer can turn on for one order, and the pushes they get. */
export const push = {
  releasedTitle: "Handover complete",
  releasedBody: "{amount} went to {seller} for {item}.",
  refundedTitle: "Your money is back",
  refundedBody: "{amount} for {item} came back to you.",
  optIn: "Notify me when it's released or refunded",
  optInHint: "A notification on this phone, even with Handover closed.",
  on: "Notifications are on for this order",
  turnOff: "Turn off",
  blocked: "Notifications are blocked for this site. Allow them in your browser settings.",
  iosHint: "On iPhone, add Handover to your home screen first, then open it from there.",
  unsupported: "This browser can't show notifications.",
  failed: "Couldn't turn on notifications. Try again.",
};
