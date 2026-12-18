<div align="center">

<img src="src/app/icon.svg" alt="" width="72" height="72">

# Handover

**Safe payments for buying and selling in chats.**<br>
The buyer's money is held until the item is in their hands.

[![CI](https://github.com/LORDS-001/handover/actions/workflows/ci.yml/badge.svg)](https://github.com/LORDS-001/handover/actions/workflows/ci.yml)
![Fiber testnet](https://img.shields.io/badge/payments-Fiber%20testnet-3CC68A)
![Hold invoices](https://img.shields.io/badge/lock-hold%20invoices-0E1220)
![Next.js 16](https://img.shields.io/badge/Next.js-16-0E1220)
![Phone app](https://img.shields.io/badge/phone%20app-iPhone%20%26%20Android-3CC68A)
![License MIT](https://img.shields.io/badge/license-MIT-lightgrey)

**[Open the live demo](https://handover.13-61-244-75.sslip.io/)** &nbsp;|&nbsp; **[Watch the 2-minute video](https://youtu.be/RurhJuK4dyc)** &nbsp;|&nbsp; [Try it in 2 minutes](#try-it-in-2-minutes) &nbsp;|&nbsp; [Every screen](docs/screenshots/README.md) &nbsp;|&nbsp; [Phone app](#its-also-a-phone-app) &nbsp;|&nbsp; [How the money is held](#how-the-money-is-held) &nbsp;|&nbsp; [What's real](#whats-real-and-whats-simulated) &nbsp;|&nbsp; [What's next](#whats-next)

<sub>Built for the <i>Show Me the Use Case: Fiber Network Product Hackathon</i> (CKBoost). This is a test version: payments use test CKB, which has no cash value.</sub>

<a href="https://youtu.be/RurhJuK4dyc"><img src="docs/images/demo-video.jpg" alt="Watch the Handover demo video on YouTube (2:24)" width="900"></a><br>
<sub>▶ Click to watch the demo on YouTube (2:24)</sub>

</div>

## The problem

A lot of buying and selling happens in WhatsApp chats, Instagram DMs and X replies. Someone has to go first:

- **The buyer pays first** and hopes the item turns up.
- **The seller sends first** and hopes the money turns up.

Escrow services fix this by holding the money themselves, so now you have to trust them instead.

## How Handover fixes it

When the buyer pays, the money doesn't go to the seller straight away. It is held on the **Fiber Network**, a fast payment network built on the Nervos CKB blockchain.

The buyer's phone keeps a secret code. When the buyer and seller meet, the seller scans that code and the money goes to the seller. If they never meet, the money goes back to the buyer after 3 days, without anyone having to ask for it.

> [!IMPORTANT]
> Only the buyer's phone has the code. The seller can't take the money early, and neither can Handover.

| | Buyer pays first | Escrow company | **Handover** |
|---|---|---|---|
| Who holds the money while you wait | The seller | The company | **Nobody: it's held on the Fiber Network** |
| When the seller gets paid | Before delivery | When the company decides | **When the seller scans the buyer's code** |
| If the seller never shows up | The buyer has to chase them | The buyer opens a dispute | **The buyer gets the money back after 3 days** |
| Can the middleman keep the money? | No middleman | Yes | **No: Handover never sees the code** |

## It's also a phone app

Handover works in any browser, and it can also be installed on a phone like a normal app, with no app store needed. It gets its own icon on the home screen, opens full screen, and has a layout made for phones.

<img src="docs/images/phone-app.png" alt="Handover's seller app on four phones: the home screen with the money waiting and the next meetup, an order, the orders list and the products list" width="900">

**To install it**, open [the live site](https://handover.13-61-244-75.sslip.io/) on your phone, then:

- **Android (Chrome):** open the browser menu and tap **Install app**. Signed-in sellers also find **Install app** in their account menu.
- **iPhone (Safari):** tap the Share button, then **Add to Home Screen**.

Pressing and holding the app icon gives shortcuts straight to **Scan** and **Quick sale**.

On the seller's home screen, the money waiting to be collected comes first, then a search bar, the next meetup with its time left, and a big Scan button in the middle of the bottom bar. Phone alerts arrive even when the app is closed.

## For buyers

<img src="docs/images/buyer-journey.png" alt="Four phone screens: product page with the buy button, paying, the money held with the order tracker and countdown, and the handover complete" width="900">

| 1. Find it | 2. Pay | 3. Money held | 4. Meet up |
|---|---|---|---|
| The seller shares a product link in a chat. | The buyer taps **Pay with protection**. Their phone makes the secret code. | The money is held. The buyer sees a QR code, a 3-day countdown and where the order is up to. | The seller scans the QR code and gets paid. If a rider delivered it, the buyer taps **I've received it** instead. |

- **No account needed.** Buyers don't sign up for anything.
- **Know where to meet.** Every product shows its meetup address before you pay, with a button to open it in Maps.
- **Reach each other in one tap.** The seller's WhatsApp number (if they add one) is on their shop and on the buyer's order. The seller sees the buyer's contact on their order page.
- **If something goes wrong.** While the money is held, the buyer can tap *Report a problem*. The seller gets an email and the money stays held. It ends the usual way: the buyer releases it, the seller refunds it, or the 3 days run out and the buyer gets it back. Reports still open after 3 days show on the seller's public record.
- **After the meetup**, the buyer gets a receipt they can print or save, and can rate the seller. Only the buyer of a finished order can rate, so every rating is from a real sale.
- **In the buyer's language.** The buyer's pages come in English, French, Spanish, Portuguese, Indonesian, Swahili and Nigerian Pidgin. Handover follows the phone's language, and the buyer can switch it from the menu.

## For sellers

Sellers sign in with a link sent to their email, then set up a shop in about a minute: a name, a photo, a cover photo, a short "about" and, if they want, a WhatsApp number. Then they share product links in their chats.

- **Use my location.** When adding a product, a seller can tap **Use my location** and the meetup address fills itself in. They can then change it.
- **Quick sale link.** Agreed a price in a chat? Type what it is, the price and where to meet, and Handover gives you a payment link to paste back. The money is held in the same way. The link isn't shown on the shop, so a price agreed with one buyer stays between you.

<img src="docs/images/seller-dashboard.png" alt="Seller dashboard with stats, the sales chart, recent orders and the next meetup" width="900">

<sub>The figures above come from the demo shop, not real sales.</sub>

<table>
<tr>
<td width="50%"><img src="docs/images/seller-order.png" alt="Order page: a dark card with the order's progress, dates, amounts and meetup place, next to the countdown, Scan buyer's code and Refund now"><br><b>Each order on one card.</b> Where the order is up to, when to meet by, how much the seller gets and where to meet. Next to it: the time left, the scan button, and <i>Refund now</i> if the seller can't deliver.</td>
<td width="50%"><img src="docs/images/seller-scan.png" alt="Scanner with camera view and orders waiting for a meetup"><br><b>Scan to get paid.</b> The camera reads the buyer's QR code. The seller can also type the code, or the buyer's shorter 10-character code if they chose one. The money is released straight away.</td>
</tr>
<tr>
<td width="50%"><img src="docs/images/cashout.png" alt="Cash out window sending CKB to the seller's own Fiber wallet"><br><b>Cash out to your own wallet.</b> Sellers move their money to their own Fiber wallet. The wallet is confirmed once with a code sent by email.</td>
<td width="50%"><img src="docs/images/link-preview.png" alt="Link preview showing the product photo, price and 'Money stays locked until you get it'"><br><b>Links with a preview.</b> Product and shop links show the photo and price when pasted into WhatsApp, Instagram or X.</td>
</tr>
</table>

Sellers can run all of this from their phone: see [It's also a phone app](#its-also-a-phone-app).

**Notifications.** The bell in the dashboard lists what happened: money held, released or refunded, problem reports, new ratings and cash-outs. New ones also pop up with a short sound, which sellers can turn off. Sellers and buyers can turn on **phone alerts**, which arrive even when Handover is closed. On an iPhone, Handover must be added to the home screen first. Sellers also get an email for each payment.

**A public track record.** Each shop shows its finished orders, repeat buyers, star ratings and any open reports. It also comes as a picture sized for WhatsApp Status and Instagram Stories ("42 safe handovers, 100% handed over, ★ 4.9"), and it updates as they sell.

## Try it in 2 minutes

> [!TIP]
> Everything runs on Fiber's test network. Checkout has a demo wallet with test money, so you don't need a wallet of your own.

1. Open **[the live demo](https://handover.13-61-244-75.sslip.io/)** and pick any product under **Discover**.
2. Tap **Pay with protection**, then **Continue to payment**, then **Pay ₦… with protection**. The demo wallet makes a real payment on the Fiber test network.
3. Your money is now held. You'll see the countdown, the QR code and the code.
4. Scroll to **Sent by rider instead?**, tap **I've received it**, then **Yes, release it**. The order now shows **Handover complete**.
5. To see the seller side, tap **Try the demo shop** on the home page. It's a shared shop with orders waiting, so you can open an order, scan a code or give a refund. To make your own shop, tap **Start selling** and sign in with your email. List something, buy it from another browser, then scan the code from **Dashboard > Scan code**.

Have your own Fiber node? At checkout, open **Pay from your own Fiber wallet** and pay from there. The money is held the same way.

No time to try it? **[See every screen](docs/screenshots/README.md)** on a phone and a computer, from a real run on the live site. The full-size images are also in a [Google Drive folder](https://drive.google.com/drive/folders/16v8m00ruXTOD6mdg0AGcae1rlVK4VprU).

## Every payment is public

The [proof page](https://handover.13-61-244-75.sslip.io/proof) lists every payment made through the live site: whether it was released at a meetup, refunded, or is still held. It shows no names or contact details, and quick-sale items only say "Private sale". It also shows whether Handover's two Fiber nodes are online right now, with links to their payment channels on the CKB blockchain explorer.

Anyone who paid can check their own payment there. Paste the code and the payment ID, and the page checks that they match without sending anything. The receipt on the buyer's phone does this check by itself.

## What's real and what's simulated

| Part | Status |
|---|---|
| Holding the money, releasing it with the buyer's code, refunding after 3 days | ✅ **Real** on the Fiber test network, paid in CKB. There's also a simulated mode for running the app without Fiber nodes; payments are then labelled "Preview". |
| The buyer's wallet | 🟡 By default, buyers pay from a **demo wallet** that Handover runs on its server. Buyers with their own Fiber node can pay from it. That has been tested against a stand-in node, not yet on the test network. |
| Seller cash-out | ✅ **Real**: sent from Handover's node to the seller's confirmed Fiber wallet. Money paid by the demo wallet is test money and can't be cashed out. Cash-out to a bank in naira is a 🟡 **Preview**: it needs a licensed payout partner. |
| Naira prices | 🟡 A **fixed demo exchange rate**, not a market price. |
| Sign-in, shops, products, photos, orders, emails, link previews, Use my location | ✅ Real. |
| Following shops | Saved on the buyer's phone, because buyers don't have accounts. |

Payments are in **CKB**. The code also supports the RUSD stablecoin, but that hasn't been tested yet.

## What's next

- **Pages for freelancers.** Designers, tailors, tutors, photographers and other freelancers make a page for their services and share it on WhatsApp, Instagram or X. Clients find them there, book and pay on the page. The money is held the same way it is for items. The freelancer gets paid when the work is delivered: online, when the client confirms they've received it, or in person, when the freelancer scans the client's code.
- **Stablecoin payments (RUSD)**, so a price in naira doesn't change between paying and handover.
- **The main Fiber network**, with real money and wallets that buyers and sellers hold themselves.
- **Cash-out to a bank** in naira, through a licensed payout partner.
- **Testing with real sellers in Lagos.**

## For developers

### How the money is held

Handover uses a Fiber **hold invoice**. A normal invoice is made from a secret that the person being paid knows. A hold invoice is made from only the **hash** of a secret. The receiving node can accept the payment but can't collect it until someone reveals the secret.

On Handover, the buyer's browser makes the secret. The server only sees its hash until the seller scans the code at the meetup.

<p align="center"><img src="docs/images/diagram-lock.png" alt="Sequence: the buyer's phone makes secret R and sends only sha256(R); the server creates a hold invoice on the platform Fiber node; the buyer's wallet pays it and the money is held. If the meetup happens, the server checks R and calls settle_invoice so the seller is paid. If not, it calls cancel_invoice and the payment goes back to the buyer." width="860"></p>

Every order goes through the same few states. Release and refund both end it for good:

<p align="center"><img src="docs/images/diagram-states.png" alt="Order states: created, then awaiting_payment, then locked once the invoice is paid. Locked ends in completed when the buyer's code checks out, or expired_refunded when the seller refunds or the 3-day hold ends. Unpaid orders are cancelled after 15 minutes." width="480"></p>

To check a payment ID yourself from a terminal (the payment ID is the SHA-256 of the buyer's code):

```bash
printf '%s' <the code as 64 hex characters> | xxd -r -p | sha256sum   # prints the payment ID, without 0x
```

Node status is also available as JSON at [`/api/status`](https://handover.13-61-244-75.sslip.io/api/status).

### Where to look in the code

| File | What it does |
|---|---|
| [`src/lib/orders/service.ts`](src/lib/orders/service.ts) | The order states: order, pay, release, refund |
| [`src/lib/escrow.ts`](src/lib/escrow.ts) | The Fiber calls: hold invoices, settle, cancel, keysend payouts |
| [`src/lib/fiber/`](src/lib/fiber/) | A typed JSON-RPC client for the Fiber node (`fnn`) |
| [`src/lib/secret.ts`](src/lib/secret.ts) | The buyer's secret, its hash, and the typed code |
| [`src/lib/short-code.ts`](src/lib/short-code.ts) | The optional 10-character code: the secret sealed under it in the buyer's browser |
| [`src/lib/orders/feedback.ts`](src/lib/orders/feedback.ts) | Problem reports and ratings without an account |
| [`src/lib/orders/watcher.ts`](src/lib/orders/watcher.ts) | Refunds orders whose 3 days ran out, and finishes payouts |

### Architecture

<p align="center"><img src="docs/images/diagram-architecture.png" alt="Architecture: buyer and seller browsers reach Caddy (HTTPS) on one Ubuntu server, which serves the Next.js app. The app uses SQLite and talks JSON-RPC on localhost to two Fiber nodes, the platform node and the demo wallet, joined by a payment channel. The platform node has a public channel to Fiber testnet, where buyers' and sellers' own Fiber wallets connect." width="520"></p>

<sub>The diagrams are drawn from Mermaid files in <a href="docs/diagrams/">docs/diagrams/</a>.</sub>

- All money moves over Fiber. There are no card payments, banks or other blockchains.
- **The platform node** receives every payment and pays sellers out.
- **The demo wallet** is a second node on the same server with a channel to the platform node, so anyone can try a real payment.
- **A background job** in the app refunds orders whose 3 days ran out and follows payouts until they arrive.

### Security

| Area | How it's protected |
|---|---|
| **The buyer's code** | Made in the buyer's browser. The server sees only its hash until release. Wrong guesses are limited per order. |
| **Optional short code** | A buyer can ask for a 10-character code that's easier to type. Their browser seals the secret with it (PBKDF2 + AES-GCM, tied to the order) and uploads only the sealed copy. The server opens it when the seller types the short code. The buyer is told the trade-off: Handover then holds a sealed copy protected by 50 random bits. Wrong short codes are limited to 10 per seller every 10 minutes. A swapped copy can't release anything, because the secret must still match the payment hash. |
| **Reports and ratings** | A report needs a key the buyer's browser makes from their code (SHA-256, domain-separated). The server stores only the key's hash, and the key can't be turned back into the code. Ratings need the code itself. Both are rate-limited. |
| **Phone alerts** | The server only sends to the browsers' own push services (Google, Mozilla, Microsoft, Apple) over https, so a fake subscription can't make it call an internal address. A buyer can follow an order only with the key made from their code. |
| **Sign-in** | Email links that work once, for 15 minutes. Links and sessions are stored only as SHA-256 hashes. Cookies are httpOnly and SameSite. |
| **Cash-out** | Money goes only to a wallet the seller confirmed with a 6-digit code sent by email. Codes are hashed and allow 5 tries; 5 codes can be sent an hour. Changing the wallet pauses cash-outs for 24 hours, and every change and cash-out is emailed. If the connection drops during a payout, the money stays set aside rather than risk paying twice. |
| **Use my location** | The browser asks the seller first. The server looks up the address on OpenStreetMap, so OpenStreetMap never sees who the seller is, and the position isn't stored. 30 lookups an hour per seller. |
| **Shared demo wallet** | Pays orders up to ₦200,000, 10 times an hour per connection. What it pays can't be cashed out. |
| **Abuse limits** | 30 new orders an hour per connection, since each one holds stock while unpaid. 10 order emails a day per buyer address. |
| **Shared demo shop** | Anyone can open it with *Try the demo shop*, also when payments are real. It can't cash out or change its profile, and buyers' contact details are hidden. Anyone in it can refund an order, which only sends the money back to the buyer. Releasing still needs the buyer's code. Products added by visitors are removed after a day. |
| **Photos** | Re-saved on the server, which removes GPS data. Sellers can only use photos they uploaded. |
| **Web** | Content-Security-Policy, HSTS, no framing, nosniff, and a same-origin check on every change. |
| **Server** | The app and the Fiber nodes run as separate users under systemd sandboxing. Only ports 80, 443 and the platform node's 8228 are open; both RPC ports listen on localhost only. |

### Run it locally

Needs Node 22 or newer.

```bash
npm install
cp .env.example .env.local          # the defaults run in simulated mode
npm run seed:demo                   # optional: 5 demo shops, 24 products, order history
npm run dev                         # http://localhost:3000
```

Without email (SMTP) settings, the sign-in page shows the sign-in link on screen in development. Set `DEMO_SIGNIN=1` to get the "Try the demo shop" button.

```bash
npm test            # unit tests: orders, escrow, payouts, sign-in, listings, photos, location
npm run typecheck
npm run lint
```

GitHub Actions runs the typecheck, lint, unit tests and a production build on every push and pull request.

<details>
<summary><b>Deploy to an Ubuntu server with Fiber nodes</b></summary>

<br>

One script sets up everything on a fresh Ubuntu 22.04 or 24.04 server, x86_64 or ARM64, such as an AWS EC2 `t3.small` or Oracle Cloud's free Ampere VM:

- Node.js and the app, as a systemd service.
- Caddy with automatic HTTPS. With no domain, it uses a free `<ip>.sslip.io` name.
- Two Fiber testnet nodes: **platform**, which receives the payments, and **buyer**, the demo wallet.
- Firewall rules.
- A 4 GB swap file on servers with less than 3.5 GB of memory. The build needs it next to the Fiber nodes.

Before running it, open inbound TCP **80**, **443** and **8228** in your cloud firewall (AWS: the security group; Oracle: the subnet's security list). On AWS, attach an Elastic IP so the address and the `sslip.io` name stay the same after a stop and start.

```bash
sudo git clone https://github.com/LORDS-001/handover /opt/handover
cd /opt/handover && sudo bash deploy/setup-server.sh
```

Then:

1. Put your SMTP details in `/etc/handover/handover.env` (Gmail app password, Resend, Brevo; see `.env.example`) and run the script again.
2. From `/opt/handover`, get the two funding addresses with `node deploy/fiber.mjs status`. Claim testnet CKB for each at <https://faucet.nervos.org>.
3. `node deploy/fiber.mjs open-channel 1000`: the buyer node opens a channel to the platform node.
4. `node deploy/fiber.mjs test-hold`: a real hold and release, then a hold and refund.
5. If both pass, set `ESCROW_MODE=fiber` in `/etc/handover/handover.env` and run the script again.

You can run the script again safely: it keeps keys, settings and data. **Back up** `/var/lib/fiber/*/ckb`, `/etc/handover` and `/var/lib/handover`.

For demo listings on a live Fiber server, use `npm run seed:demo -- --catalog-only`. It adds the five labelled demo shops and their products, with no order history.

**Is it working?**

- `node deploy/fiber.mjs status` ends with **"Ready to take payments: YES / NO / NOT YET / LOW"** and, if it isn't YES, the next command to run.
- `https://<your-site>/api/health` shows the payment mode, whether the demo wallet can pay, and its balance.
- **After a restart**, including running the setup script again, the demo wallet loses its connection to the platform node. The app reconnects it before paying, and so does `status` (or run `node deploy/fiber.mjs reconnect`).
- **Finished orders use up the demo wallet's balance.** When `status` says LOW, run `node deploy/fiber.mjs rebalance` to send half back, or `rebalance 300` for a set amount.
- **To test seller cash-out**, you need a sale that wasn't paid by the demo wallet:
  1. At checkout, open "Pay from your own Fiber wallet" and tap Copy invoice.
  2. Run `node deploy/fiber.mjs pay <invoice>`, then release the order.
  3. Run `node deploy/fiber.mjs wallet-id` and add that ID in Dashboard > Wallet. The code arrives by email.
- **To test a refund without waiting 3 days**, set `ORDER_HOLD_HOURS=1` in `/etc/handover/handover.env` and run the script again. Keep `INVOICE_FINAL_EXPIRY_HOURS` at least 2 hours higher.

The Fiber version defaults to `v0.11.0-rc2`, because v0.10.1 can't cancel an invoice once it has been paid, so held payments couldn't be refunded early. Change it with `FNN_VERSION=`.

</details>

<details>
<summary><b>Configuration</b></summary>

<br>

All settings are in `src/lib/config.ts` and explained in `.env.example`. The main ones:

| Setting | Default | |
|---|---|---|
| `ESCROW_MODE` | `simulated` | `fiber` for real hold invoices |
| `NEXT_PUBLIC_PAYMENT_ASSET` | `CKB` | Read at build time |
| `FIBER_SELLER_RPC_URL` / `FIBER_BUYER_RPC_URL` | `127.0.0.1:8227` / `:8237` | Platform and demo-wallet nodes |
| `ORDER_HOLD_HOURS` | `72` | How long the money is held waiting for the meetup (3 days) |
| `INVOICE_FINAL_EXPIRY_HOURS` | `96` | Must be at least 2 hours longer than the hold, so the refund happens before the payment itself expires. Fiber allows up to 14 days |
| `APP_URL` | none | The site's public address; sign-in links use it. Required in production |
| `SMTP_*`, `EMAIL_FROM` | none | Any email (SMTP) provider |
| `DATABASE_PATH`, `UPLOADS_DIR` | `./data/...` | Keep both on persistent disk |

</details>

## Team

- [LORDS-001](https://github.com/LORDS-001)
- [RyanJames-main](https://github.com/RyanJames-main)

## Built with

Next.js 16, React 19, Tailwind 4, SQLite (better-sqlite3), sharp, nodemailer, and the Fiber Network Node (`fnn`) over JSON-RPC. Addresses for "Use my location" come from [OpenStreetMap](https://www.openstreetmap.org/copyright). Apart from those, it only needs an email (SMTP) provider and a CKB testnet RPC.

MIT licensed; see `LICENSE`. Demo product photos are from Unsplash; see `public/images/CREDITS.md`. The share-card font is Noto Sans (OFL); see `src/server/og/FONTS.md`.
