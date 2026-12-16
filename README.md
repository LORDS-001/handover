<div align="center">

<img src="src/app/icon.svg" alt="" width="72" height="72">

# Handover

**Buy from social-media sellers without "send money first and hope".**<br>
The buyer's payment is locked on Fiber Network and released only at the handover.

[![CI](https://github.com/LORDS-001/handover/actions/workflows/ci.yml/badge.svg)](https://github.com/LORDS-001/handover/actions/workflows/ci.yml)
![Fiber testnet](https://img.shields.io/badge/payments-Fiber%20testnet-3CC68A)
![Hold invoices](https://img.shields.io/badge/lock-hold%20invoices-0E1220)
![Next.js 16](https://img.shields.io/badge/Next.js-16-0E1220)
![License MIT](https://img.shields.io/badge/license-MIT-lightgrey)

**[Open the live demo →](https://handover.13-61-244-75.sslip.io/)** &nbsp;·&nbsp; [How the lock works](#how-the-lock-works) &nbsp;·&nbsp; [Try it in 2 minutes](#try-it-in-2-minutes) &nbsp;·&nbsp; [What's real](#whats-real-and-whats-simulated)

<sub>Built for the <i>Show Me the Use Case: Fiber Network Product Hackathon</i> (CKBoost). Testnet only: payments use test CKB with no cash value.</sub>

<img src="docs/images/landing.png" alt="Handover landing page: Locked on Fiber. Released at Handover." width="900">

</div>

## The problem

A lot of buying and selling happens in WhatsApp chats, Instagram DMs and X replies. Someone has to go first:

- **The buyer pays first** and hopes the item turns up.
- **The seller sends first** and hopes the money turns up.

Escrow services fix this by holding the money themselves, so now you have to trust them instead.

## The idea

Handover takes nobody's word for it. The buyer pays, but the money is **locked in a Fiber hold invoice**. It can only be released with a **secret code that lives on the buyer's phone**.

> [!IMPORTANT]
> **Nobody can release the money without the buyer's code: not the seller, and not Handover.** If the handover never happens, the lock runs out and the money goes back to the buyer.

| | Pay first | Escrow company | **Handover** |
|---|---|---|---|
| Where the money waits | Already with the seller | In the company's account | **Locked in a Fiber payment channel** |
| When the seller gets paid | Before delivery | When the company says so | **When the buyer's code is checked** |
| If the seller never delivers | Buyer chases the seller | Buyer opens a dispute | **Automatic refund when the hold ends** |
| Can the middleman take it? | n/a | Yes | **No: the server never has the code in the clear** |

## How it works for a buyer

<img src="docs/images/buyer-journey.png" alt="Four phone screens: product page, pay with protection, money locked with QR code, handover complete" width="900">

| 1. Find it | 2. Pay with protection | 3. Money locked | 4. Handover |
|---|---|---|---|
| The seller shares a product link in their chat. | The buyer's phone makes a secret code. The buyer pays from the demo wallet or their own Fiber wallet. | The money is locked. The buyer gets a QR code and a 3-day countdown. | The seller scans the code at the meetup. For a rider delivery, the buyer taps **"I've received it"**. The money is released. |

No account is needed to buy. If the 3 days run out, the money comes back to the buyer on its own. Every listing has a handover address, where the buyer collects the item or meets the seller. Buyers see it on the product page before paying, and again on their order with an "Open in Maps" link. Buyers and sellers can reach each other with one tap: the seller's WhatsApp number (if they add one) shows on their shop, products and the buyer's order, and the buyer's contact shows on the seller's order page.

**If something goes wrong, nobody else decides.** While the money is locked, the buyer can tap *Report a problem*. The seller gets an email with the reason, and the money stays locked. It ends one of the usual ways: the buyer releases it, the seller refunds, or the hold runs out and the buyer gets it back. Reports that end in a release or the seller's refund don't count against the seller. Reports still open when the hold runs out show on their public record. The buyer proves it's them with a key derived from their code, so no account is needed and the code itself is never sent.

**After the handover**, the buyer gets a handover receipt page they can print or save as a PDF, and can rate the seller with one tap. Only the buyer can rate, because the rating is signed with their code, so every rating comes from a real, completed order.

**In the buyer's language.** The product page, checkout, order page and receipt speak English, French, Spanish, Portuguese, Indonesian, Swahili and Nigerian Pidgin. Handover follows the phone's language, and the buyer can switch from the menu at the top of the page. Adding a language means adding one file in [`src/lib/i18n/messages`](src/lib/i18n/messages), and a test checks that no text or placeholder is missing.

## How the lock works

The trick is a **hold invoice**. A normal Lightning-style invoice is created from a secret the *receiver* knows. A hold invoice is created from just the **hash** of a secret, so the receiving node can accept a payment but **cannot claim it** until someone reveals the secret.

On Handover, the buyer's browser makes the secret. The server only ever sees its hash until the moment of release.

<p align="center"><img src="docs/images/diagram-lock.png" alt="Sequence: the buyer's phone makes secret R and sends only sha256(R); the server creates a hold invoice on the platform Fiber node; the buyer's wallet pays it and the money is locked. If the handover happens, the server checks R and calls settle_invoice so the seller is paid. If not, it calls cancel_invoice and the payment fails back to the buyer." width="860"></p>

Every order follows one small state machine. The release and refund paths both end it for good:

<p align="center"><img src="docs/images/diagram-states.png" alt="Order states: created, then awaiting_payment, then locked once the invoice is paid. Locked ends in completed when the buyer's code checks out, or expired_refunded when the seller refunds or the 3-day hold ends. Unpaid orders are cancelled after 15 minutes." width="480"></p>

Where to look in the code:

| File | What it does |
|---|---|
| [`src/lib/orders/service.ts`](src/lib/orders/service.ts) | The order state machine: commit, pay, release, refund |
| [`src/lib/escrow.ts`](src/lib/escrow.ts) | The Fiber calls: hold invoices, settle, cancel, keysend payouts |
| [`src/lib/fiber/`](src/lib/fiber/) | A typed JSON-RPC client for the Fiber node (`fnn`) |
| [`src/lib/secret.ts`](src/lib/secret.ts) | The buyer's secret, its hash, and the 13-group typed code |
| [`src/lib/short-code.ts`](src/lib/short-code.ts) | The optional 10-character code: the secret sealed under it in the buyer's browser |
| [`src/lib/orders/feedback.ts`](src/lib/orders/feedback.ts) | Problem reports and ratings with no account: a report key derived from the code, and the code itself after release |
| [`src/lib/orders/watcher.ts`](src/lib/orders/watcher.ts) | Refunds holds that ran out, and finishes payouts |

## For sellers

Sellers sign in with an emailed link, set up a shop in about a minute, and share product links into their chats.

**Quick sale link.** Agreed a price in a DM? The seller types what, how much and where to meet (the photo is optional) and gets a protected payment link to paste back into the chat. It has the same lock, code and refund as a normal listing, but it's kept off the shop page, so a price agreed with one buyer stays private.

<img src="docs/images/seller-dashboard.png" alt="Seller dashboard with sales chart, completed and refunded orders, and recent orders" width="900">

<sub>Figures above are from the seeded demo shop, not real sales.</sub>

<table>
<tr>
<td width="50%"><img src="docs/images/seller-order.png" alt="Order page with timeline, countdown, Scan buyer's code and Refund now"><br><b>Every order, step by step.</b> A timeline, the time left to hand over, a scan button, and <i>Refund now</i> if they can't deliver.</td>
<td width="50%"><img src="docs/images/seller-scan.png" alt="Scanner with camera view and orders waiting for handover"><br><b>Scan to get paid.</b> The camera reads the buyer's QR, or the seller types the code (the long one, or the buyer's optional 10-character short code). The money is released the moment it matches.</td>
</tr>
<tr>
<td width="50%"><img src="docs/images/cashout.png" alt="Cash out dialog sending CKB to the seller's confirmed Fiber wallet"><br><b>Cash out to their own Fiber wallet.</b> The platform node pays it directly (keysend). The wallet is confirmed once with a code emailed to the seller.</td>
<td width="50%"><img src="docs/images/link-preview.png" alt="Link preview card showing the product photo, price and 'Money stays locked until you get it'"><br><b>Links that sell.</b> Product and shop links unfurl in WhatsApp, Instagram and X with the photo, the price and the promise.</td>
</tr>
</table>

**Notifications.** The bell in the dashboard keeps a list of what happened: money locked, released or refunded, problem reports, new ratings and cash-outs. While the dashboard is open, new events also pop up on screen with a short chime (sellers can mute it). Sellers can turn on **phone alerts**, which arrive even when Handover is closed (Web Push; on iPhone, after adding Handover to the home screen). Buyers can turn them on too, from the locked-order page, to hear the moment their money is released or comes back. Buyer alerts are in the buyer's language.

Sellers also get an email when money locks, is released or is refunded. They get a public track record of completed orders, repeat buyers, star ratings and any open buyer reports. Share links show which chat each sale came from. The track record also comes as a **picture sized for WhatsApp Status and Instagram Stories** ("42 safe handovers · 100% handed over · ★ 4.9"), which updates as they sell. Each one they post shows their own buyers how Handover works.

## Every payment, in the open

[`/proof`](https://handover.13-61-244-75.sslip.io/proof) lists every payment locked on the live server's Fiber node, with live counts of how many were released at a handover, refunded, or are still locked. Each row shows its payment ID (the SHA-256 fingerprint of the buyer's code), when it locked, how it ended, and whether it came from the demo wallet or an outside Fiber wallet. It shows no names or contact details, and quick-sale items show only as "Private sale".

The same page shows **both Fiber nodes as they are right now**: online or not, how fast they answer, their Fiber version, node ID, and each payment channel with a link to the CKB transaction that opened it. The data is also public as JSON at [`/api/status`](https://handover.13-61-244-75.sslip.io/api/status).

**Check it yourself.** Anyone who paid can paste their code and the payment ID into the checker on `/proof`. It runs SHA-256 in the browser, sends nothing, and shows the same check as a terminal command:

```bash
printf '%s' <the code as 64 hex characters> | xxd -r -p | sha256sum   # prints the payment ID, without 0x
```

On the phone the buyer paid with, the receipt runs this check by itself.

## Try it in 2 minutes

> [!TIP]
> Everything runs on Fiber **testnet**. The checkout's demo wallet pays with shared test CKB, so you don't need a wallet of your own.

1. Open **[the live demo](https://handover.13-61-244-75.sslip.io/)** and pick any product under **Discover**.
2. Tap **Pay with protection**, then **Continue to payment**, then **Pay ₦… with protection**. The demo wallet pays a real hold invoice on Fiber testnet.
3. Your money is now **locked**. You'll see the countdown, the QR and the code.
4. Scroll to **Sent by rider instead?**, tap **I've received it**, then **Yes, release it**. The hold invoice is settled and the order shows **Handover complete**.
5. To see the seller side, tap **Start selling**, sign in with your email and list something. Buy it from another browser and scan the code from **Dashboard → Scan code**.

Running a Fiber node yourself? At checkout, open **Pay from your own Fiber wallet** and pay the hold invoice directly. It locks the same way.

## Architecture

<p align="center"><img src="docs/images/diagram-architecture.png" alt="Architecture: buyer and seller browsers reach Caddy (HTTPS) on one Ubuntu server, which serves the Next.js app. The app uses SQLite and talks JSON-RPC on localhost to two Fiber nodes, the platform node and the demo wallet, joined by a payment channel. The platform node has a public channel to Fiber testnet, where buyers' and sellers' own Fiber wallets connect." width="520"></p>

<sub>The diagrams are drawn from Mermaid sources in <a href="docs/diagrams/">docs/diagrams/</a>.</sub>

- **Fiber is the only money path.** There are no card processors, bank rails or other chains.
- **The platform node** receives every hold invoice and pays sellers out.
- **The demo wallet** is a second node on the same server with a channel to the platform node, so anyone can try a real payment.
- **A watcher** inside the app refunds holds that ran out and follows payouts until they land.

## What's real and what's simulated

| Part | Status |
|---|---|
| Hold-invoice lock, release with the buyer's code, refund when the hold ends | ✅ **Real** with `ESCROW_MODE=fiber` (Fiber testnet, paid in CKB). `ESCROW_MODE=simulated` runs the same state machine against a stand-in kept in the database; the UI then marks payments "Preview". |
| Buyer wallet | 🟡 **Hosted demo wallet** by default: a Fiber node on the server pays for the buyer. Buyers with their own Fiber node can pay the hold invoice directly. That needs a payment route to the platform node, which has a public channel to a testnet bootnode. Paying from an outside wallet has been tested against a stand-in node, not yet on testnet. |
| Seller cash-out | ✅ **Real** with `ESCROW_MODE=fiber`: keysend from the platform node to the seller's email-confirmed wallet. Demo-wallet sales are Handover's own test money and can't be cashed out. Bank cash-out in naira is a 🟡 **Preview**: it needs a licensed payout partner. |
| Naira prices | 🟡 **Fixed demo rate** (`NAIRA_PER_RUSD`, naira per CKB), not a market price. |
| Sign-in, shops, products, photos, orders, emails, link previews | ✅ Real. |
| Following shops | Stored in the buyer's browser (buyers don't have accounts). |

Payments run in **CKB**. RUSD is supported in the code (`NEXT_PUBLIC_PAYMENT_ASSET=RUSD` plus its type script) but hasn't been tested.

## Security

| Area | What protects it |
|---|---|
| **The buyer's code** | Made in the buyer's browser. The server sees only its hash until release, and wrong guesses are limited per order. |
| **Optional short code** | A buyer can ask for a 10-character code that's easier to type. Their browser seals the secret under it (PBKDF2 + AES-GCM, bound to the order) and uploads only that sealed copy; the server opens it when the seller types the short code. The trade-off, shown to the buyer: Handover then holds a sealed copy that 50 random bits protect. Wrong short codes are limited to 10 per seller per 10 minutes, and a replaced copy can't release anything because the secret must still match the payment hash. |
| **Reports and ratings** | A report is accepted only with a key the buyer's browser derives from their code (SHA-256, domain-separated). The server stores only the key's hash, and the key can't be turned back into the code. Ratings need the code itself, which the seller already has once the money is released. Both are rate-limited per connection. |
| **Phone alerts** | The server only sends to the browser push services (Google, Mozilla, Microsoft, Apple) over https, so a forged subscription can't make it call an internal address. A buyer can follow an order only with the key derived from their code, the same one used for reports. The signing keys are made on first use and stay on the server. |
| **Sign-in** | One-time emailed links (single use, 15 minutes). Links and sessions are stored only as SHA-256 hashes. Cookies are httpOnly and SameSite. |
| **Cash-out** | Money goes only to a wallet the seller confirmed with an emailed 6-digit code. Codes are hashed and allow 5 tries; 5 codes can be sent an hour. Changing the wallet pauses cash-outs for 24 hours, and every change and cash-out is emailed. If the connection drops mid-payment, the amount stays set aside rather than risk paying twice. |
| **Shared demo wallet** | Pays orders up to ₦200,000, 10 times an hour per connection. What it pays can't be cashed out. |
| **Abuse limits** | 30 new orders an hour per connection, since each holds stock while unpaid. 10 order emails a day per buyer address. Demo sign-in is off when payments are live. |
| **Photos** | Re-encoded on the server, which strips GPS data. Sellers can only use photos they uploaded. |
| **Web** | Content-Security-Policy, HSTS, no framing, nosniff, and a same-origin check on every write. |
| **Server** | The app and the Fiber nodes run as separate users under systemd sandboxing. Only ports 80, 443 and the platform node's 8228 are open; both RPC ports listen on localhost. |

## Run it locally

Needs Node 22+.

```bash
npm install
cp .env.example .env.local          # defaults run in simulated mode
npm run seed:demo                   # optional: 5 demo shops, 24 products, order history
npm run dev                         # http://localhost:3000
```

Without SMTP settings, the sign-in page shows the link on screen in development. Set `DEMO_SIGNIN=1` to get a "Look around the demo shop" button.

```bash
npm test            # unit tests: orders, escrow, payouts, sign-in, listings, photos
npm run typecheck
npm run lint
```

CI runs the typecheck, lint, unit tests and a production build on every push and pull request.

<details>
<summary><b>Deploy to an Ubuntu server with Fiber nodes</b></summary>

<br>

One script sets up everything on a fresh Ubuntu 22.04/24.04 server, x86_64 or ARM64, such as an AWS EC2 `t3.small` or Oracle Cloud's free Ampere VM:

- Node.js and the app, as a systemd service.
- Caddy with automatic HTTPS. With no domain, it uses a free `<ip>.sslip.io` name.
- Two Fiber testnet nodes: **platform**, which receives the locked payments, and **buyer**, the hosted demo wallet.
- Firewall rules.
- A 4 GB swap file on servers with under 3.5 GB of memory. The build needs it next to the Fiber nodes.

Before running it, open inbound TCP **80**, **443** and **8228** in your cloud firewall (AWS: the security group; Oracle: the subnet's security list). On AWS, attach an Elastic IP so the address and the `sslip.io` name survive a stop and start.

```bash
sudo git clone https://github.com/LORDS-001/handover /opt/handover
cd /opt/handover && sudo bash deploy/setup-server.sh
```

Then:

1. Put SMTP details in `/etc/handover/handover.env` (Gmail app password, Resend, Brevo; see `.env.example`) and run the script again.
2. From `/opt/handover`, get the two funding addresses with `node deploy/fiber.mjs status`. Claim testnet CKB for each at <https://faucet.nervos.org>.
3. `node deploy/fiber.mjs open-channel 1000`: the buyer node opens a channel to the platform node.
4. `node deploy/fiber.mjs test-hold`: a real lock and release, then a lock and refund.
5. If both pass, set `ESCROW_MODE=fiber` in `/etc/handover/handover.env` and run the script again.

The script is safe to rerun: it keeps keys, settings and data. **Back up** `/var/lib/fiber/*/ckb`, `/etc/handover` and `/var/lib/handover`.

For demo listings on a live Fiber server, use `npm run seed:demo -- --catalog-only`. It adds the five labelled demo shops and their products, with no order history.

**Is it working?**

- `node deploy/fiber.mjs status` ends with **"Ready to take payments: YES / NO / NOT YET / LOW"** and, if it isn't yes, the next command to run.
- `https://<your-site>/api/health` shows the payment mode, whether the demo wallet can pay, and its balance.
- **After a restart**, including rerunning the setup script, the demo wallet loses its link to the platform node. The app reconnects it before paying, and `status` does too (or run `node deploy/fiber.mjs reconnect`).
- **Completed orders drain the demo wallet.** When `status` says LOW, run `node deploy/fiber.mjs rebalance` to send half back, or `rebalance 300` for a set amount.
- **Testing seller cash-out:** demo-wallet sales can't be cashed out, so make one that can:
  1. At checkout, open "Pay from your own Fiber wallet" and tap Copy invoice.
  2. Run `node deploy/fiber.mjs pay <invoice>`, then release the order.
  3. Run `node deploy/fiber.mjs wallet-id` and add that ID in Dashboard → Wallet. The code arrives by email.
- **Testers waiting for a refund:** set `ORDER_HOLD_HOURS=1` in `/etc/handover/handover.env` and rerun the script. Keep `INVOICE_FINAL_EXPIRY_HOURS` at least 2 hours above it.

The Fiber version defaults to `v0.11.0-rc2`, because v0.10.1 can't cancel an invoice once it has been paid, so held payments couldn't be refunded early. Override it with `FNN_VERSION=`.

</details>

<details>
<summary><b>Configuration</b></summary>

<br>

All settings are in `src/lib/config.ts` and documented in `.env.example`. The main ones:

| Setting | Default | |
|---|---|---|
| `ESCROW_MODE` | `simulated` | `fiber` for real hold invoices |
| `NEXT_PUBLIC_PAYMENT_ASSET` | `CKB` | Read at build time |
| `FIBER_SELLER_RPC_URL` / `FIBER_BUYER_RPC_URL` | `127.0.0.1:8227` / `:8237` | Platform and demo-wallet nodes |
| `ORDER_HOLD_HOURS` | `72` | How long money stays locked waiting for the handover (3 days) |
| `INVOICE_FINAL_EXPIRY_HOURS` | `96` | Must exceed the hold by 2h or more, so the refund happens before the payment lock itself runs out. Fiber allows up to 14 days |
| `APP_URL` | none | Public address; sign-in links use it. Required in production |
| `SMTP_*`, `EMAIL_FROM` | none | Any SMTP provider |
| `DATABASE_PATH`, `UPLOADS_DIR` | `./data/...` | Keep both on persistent disk |

</details>

## Team

- [LORDS-001](https://github.com/LORDS-001)
- [RyanJames-main](https://github.com/RyanJames-main)

## Stack

Next.js 16 (App Router, Cache Components) · React 19 · Tailwind 4 · SQLite (better-sqlite3) · sharp · nodemailer · Fiber Network Node (`fnn`) over JSON-RPC. Nothing external is needed beyond SMTP and a CKB testnet RPC.

MIT licensed; see `LICENSE`. Demo product photos are from Unsplash; see `public/images/CREDITS.md`. The share-card font is Noto Sans (OFL); see `src/server/og/FONTS.md`.
