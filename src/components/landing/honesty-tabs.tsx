"use client";

import { CircleCheck, FlaskConical, Sparkles } from "lucide-react";
import { useState } from "react";
import { PillTabs } from "./pill-tabs";

/** "Real vs. simulated": what this build actually does, without the gloss. */
export function HonestyTabs({
  simulated,
  asset,
}: {
  simulated: boolean;
  asset: string;
}) {
  const [value, setValue] = useState("real");
  const real = [
    [
      "Locking, releasing and refunding",
      simulated
        ? `Built on Fiber hold invoices. This server is in preview mode, so payments are simulated with the same rules; the testnet nodes plug in without code changes.`
        : `Fiber hold invoices on testnet, paid in ${asset}: locked at checkout, released by the buyer's code (scanned at a meetup, or confirmed by the buyer after a delivery), returned by the seller or when the hold ends.`,
    ],
    [
      "The buyer's code",
      "Made in the buyer's browser. The server only ever sees its hash until the seller scans it, and checks the scan against that hash.",
    ],
    [
      "Orders and stock",
      "A strict order state machine. Stock is reserved at checkout and put back if the order is cancelled or refunded, in the same database step as the status change.",
    ],
    [
      "Shops, listings and photos",
      "Email sign-in, shop setup, products with up to four photos, track records and link preview cards.",
    ],
  ];
  const mocked = [
    [
      "Testnet, not real money",
      `Payments use testnet ${asset} from a faucet. Nothing here has cash value.`,
    ],
    [
      "Hosted wallets",
      simulated
        ? "Buyers pay from a wallet the server runs, and sellers' earnings sit in the platform's node after release. Non-custodial wallets are on the roadmap."
        : "Buyers pay from a wallet the server runs unless they bring their own Fiber wallet. Sellers' earnings sit in the platform's node until they cash out to their own Fiber wallet.",
    ],
    [
      "Naira prices",
      simulated
        ? `A fixed demo rate converts naira to ${asset}. It isn't a market price, and cashing out to naira is a preview.`
        : `A fixed demo rate converts naira to ${asset}. It isn't a market price. Sellers cash out in ${asset}; cashing out to a bank isn't built.`,
    ],
    [
      "Not in this version",
      "Dispute handling, courier tracking and seller verification checks.",
    ],
  ];
  const next = [
    [
      "Pages for freelancers",
      "Freelancers share a page on social media, clients book and pay on it, and the money is held the same way. They're paid when the work is delivered: online, when the client confirms it, or in person, when they scan the client's code.",
    ],
    [
      "Stablecoin payments",
      "Prices and payments in RUSD, so a price in naira doesn't change between paying and handover.",
    ],
    [
      "Mainnet and your own wallet",
      "Real money on the Fiber main network, with wallets that buyers and sellers hold themselves.",
    ],
    [
      "Cash-out to a bank",
      "Sellers withdraw to a bank account in naira through a licensed payout partner.",
    ],
  ];
  const rows = value === "real" ? real : value === "next" ? next : mocked;
  return (
    <div className="flex flex-col gap-6">
      <PillTabs
        label="Real or simulated"
        panelId="honest-panel"
        value={value}
        onChange={setValue}
        tabs={[
          {
            id: "real",
            label: "Real",
            icon: <CircleCheck size={16} aria-hidden />,
          },
          {
            id: "mocked",
            label: "Simulated / not yet",
            icon: <FlaskConical size={16} aria-hidden />,
          },
          {
            id: "next",
            label: "Coming next",
            icon: <Sparkles size={16} aria-hidden />,
          },
        ]}
      />
      <div id="honest-panel" role="tabpanel" key={value}>
        <dl className="grid animate-swap gap-px overflow-hidden rounded-[22px] border border-border bg-border sm:grid-cols-2">
          {rows.map(([t, d]) => (
            <div key={t} className="flex flex-col gap-2 bg-surface p-6">
              <dt className="text-[16px] font-semibold tracking-[-0.01em] text-text">
                {t}
              </dt>
              <dd className="text-body text-text-2">{d}</dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  );
}
