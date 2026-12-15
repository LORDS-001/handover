# Handover

[![CI](https://github.com/LORDS-001/handover/actions/workflows/ci.yml/badge.svg)](https://github.com/LORDS-001/handover/actions/workflows/ci.yml)

Buy from social-media sellers without the "send money first and hope" risk.

The buyer pays on Handover. The payment is **locked on Fiber Network** in a hold invoice. It is released only with the buyer's code: the seller scans it at a meetup, or, for a rider delivery, the buyer confirms receipt and releases it from their phone. If the handover doesn't happen, the seller refunds it or the lock expires, and the money goes back to the buyer. Nobody, including Handover, can release it without the buyer's code.

Built for the *Show Me the Use Case: Fiber Network Product Hackathon* (CKBoost).

## How the lock works

```
Buyer's phone                    Handover server                   Fiber nodes
─────────────                    ───────────────                   ───────────
1. makes a random secret (R)
   keeps it as a QR / 13-group code
2. sends only hash H = sha256(R) ─▶ creates a HOLD invoice for H ──▶ platform node
                                                                    (no preimage known)
3. pays the invoice  ─────────────────────────────────────────────▶ buyer node → channel
                                    invoice status: Received
                                    = money locked, order "locked"
4. at the meetup the seller scans
   the buyer's code (R), or after a
   rider delivery the buyer taps
   "I've received it" (sends R)  ──▶ checks sha256(R) == H,
                                    settle_invoice(H, R)  ─────────▶ released to the seller
   — or —
   the seller taps "Refund now", or
   nobody releases before the hold ends:
                                    cancel_invoice(H) ─────────────▶ held payment fails back
                                                                     to the buyer (refund)
```

The server never sees R until it's used to release the payment. It can't take the money early, and a seller can't get paid unless the buyer hands over their code, in person or by confirming delivery.

The code is `src/lib/orders/service.ts` (the state machine), `src/lib/escrow.ts` (Fiber calls), `src/lib/fiber/` (JSON-RPC client) and `src/lib/orders/watcher.ts` (refunds lapsed holds).

## What's real and what's simulated

| Part | Status |
|---|---|
| Hold-invoice lock, release with the buyer's code, refund on expiry | **Real** with `ESCROW_MODE=fiber` (Fiber testnet, paid in CKB). `ESCROW_MODE=simulated` runs the same state machine against an in-database stand-in, and the UI then marks payments "Preview". |
| Buyer wallet | **Hosted demo wallet** by default: buyers pay from a Fiber node run by the server ("Pay from the demo wallet"). Buyers who run their own Fiber node can instead open **"Pay from your own Fiber wallet"** at checkout or on the order page, and scan or copy the hold invoice. The order locks the same way. This only works if their node has a payment route to the platform node, which needs the platform node to have a channel with a public testnet node. So far it has been tested only against a stand-in Fiber node, not on testnet. |
| Naira prices | **Fixed demo rate** (`NAIRA_PER_RUSD`, naira per CKB). Not a market price. |
| Seller cash-out | **Real** with `ESCROW_MODE=fiber`: the seller saves their Fiber wallet ID once, confirmed with a 6-digit code sent to their sign-in email, and the platform node pays it directly (keysend, no invoice per cash-out). Money only goes to that confirmed wallet, and after a change cash-outs pause for 24 hours. Sales paid with the hosted demo wallet are Handover's own test money and can't be cashed out. Tested on the server with the demo-wallet node standing in for a seller's wallet (`fiber.mjs wallet-id`). Cashing out to a bank in naira is a **Preview** (simulated mode only): it needs a licensed payout partner. |
| Order emails | Real. The seller is emailed when money locks, is released and is refunded. The buyer is too, if they left an email at checkout. |
| Following shops | Stored in the buyer's browser (buyers don't have accounts). |
| Sign-in, shops, products, photos, orders, link previews | Real. |

Payments run in **CKB**. RUSD is supported in code (`NEXT_PUBLIC_PAYMENT_ASSET=RUSD` plus the RUSD type script), but it isn't tested.

## Features

- **Sellers:**
  - Email sign-in links (no passwords).
  - Shop setup in about a minute.
  - Products with up to 4 photos.
  - An orders dashboard.
  - A scanner (camera QR or typed code).
  - "Refund now" for a paid order they can't fulfil.
  - Cash-out to their own Fiber wallet, protected by an emailed code.
  - Emails when an order locks, is released or is refunded.
  - A track record (completed orders, repeat buyers).
  - Share links with `?ref=` source tracking.
- **Buyers:** product and shop pages, protected checkout (from the demo wallet, or by scanning the hold invoice with their own Fiber wallet), and an order page with the handover code and QR. For rider deliveries, "I've received it" releases the money from the buyer's own phone. There is a recovery copy of the code, and they get a refund if the seller never shows.
- **Landing page:** live counts of payments locked, released and refunded on this server (real orders only).
- **Link previews:** product and shop links show a card with photo, price and track record in WhatsApp, Instagram and X.
- **Safety details:**
  - Sign-in tokens and sessions are stored only as SHA-256 hashes.
  - Rate limits on sign-in emails and on code attempts.
  - Same-origin checks on every write.
  - Photos are re-encoded on the server, which strips phone GPS data.
  - Sellers can only touch their own products and photos.
  - Fiber RPC listens on localhost only.

## Run it locally

Needs Node 22+.

```bash
npm install
cp .env.example .env.local          # defaults run in simulated mode
npm run seed:demo                   # optional: 5 demo shops, 24 products, order history
npm run dev                         # http://localhost:3000
```

For a live Fiber deployment that needs demo listings without simulated order history, run `npm run seed:demo -- --catalog-only`. This adds only the five clearly labelled demo shops and their products, and refuses to duplicate existing demo shops. Run it as the app user with the production environment loaded; do not use the full seed against a live Fiber database.

Without SMTP settings, the sign-in page shows the link on screen in development. Set `DEMO_SIGNIN=1` to get a "Look around the demo shop" button.

Checks:

```bash
npm test            # unit tests (orders, escrow, sign-in, listings, photo processing)
npm run typecheck
npm run lint
```

## Deploy (Ubuntu server with Fiber nodes)

One script sets up everything on a fresh Ubuntu 22.04/24.04 server, x86_64 or ARM64. For example: an AWS EC2 `t3.small`, or Oracle Cloud's free Ampere VM.

- Node.js and the app, run as a systemd service.
- Caddy with automatic HTTPS. With no domain, it uses a free `<ip>.sslip.io` name.
- Two Fiber testnet nodes:
  - **platform**, which receives the locked payments;
  - **buyer**, the hosted demo wallet.
- Firewall rules.
- A 4 GB swap file on servers with under 3.5 GB of memory. The build needs it next to the Fiber nodes.

Before running it, open inbound TCP **80**, **443** and **8228** in your cloud firewall:

- AWS: the instance's security group.
- Oracle: the subnet's security list.

On AWS, attach an Elastic IP so the address (and the `sslip.io` name) survives a stop and start.

```bash
sudo git clone https://github.com/LORDS-001/handover /opt/handover
cd /opt/handover && sudo bash deploy/setup-server.sh
```

Then:

1. Put SMTP details in `/etc/handover/handover.env` (Gmail app password, Resend, Brevo; see `.env.example`). Run the script again.
2. From `/opt/handover`, get the two funding addresses with `node deploy/fiber.mjs status`, then claim testnet CKB for each at <https://faucet.nervos.org>.
3. Run `node deploy/fiber.mjs open-channel 1000`. The buyer node opens a channel to the platform node.
4. Run `node deploy/fiber.mjs test-hold`. This does a real lock then release, and a lock then refund.
5. If both pass, set `ESCROW_MODE=fiber` in `/etc/handover/handover.env` and run the script again.

The script is safe to rerun. It keeps keys, settings and data. **Back up** `/var/lib/fiber/*/ckb`, `/etc/handover` and `/var/lib/handover`.

### Is it working?

- `node deploy/fiber.mjs status` ends with **"Ready to take payments: YES / NO / NOT YET / LOW"** and, if it isn't yes, the next command to run.
- `https://<your-site>/api/health` shows the same from the outside. You get the payment mode, whether the hosted wallet can pay, and its balance. Checkout uses it to show the wallet's real balance.
- **After a restart** (including rerunning the setup script), the demo wallet loses its link to the platform node. The app reconnects it before paying, and `status` reconnects it too (or run `node deploy/fiber.mjs reconnect`).
- **Completed orders drain the demo wallet.** Each sale moves CKB from the buyer side of the channel to the platform side. When `status` says LOW, run `node deploy/fiber.mjs rebalance` to send half of it back (or `rebalance 300` for a set amount).
- **Testing seller cash-out:** sales paid with the demo-wallet button can't be cashed out, so make one that can: at checkout open "Pay from your own Fiber wallet", tap Copy invoice and run `node deploy/fiber.mjs pay <invoice>`. Release the order, then run `node deploy/fiber.mjs wallet-id` and add that ID in Dashboard → Wallet. The code arrives by email. The CKB goes back to the demo wallet.
- **Testers waiting for a refund:** set `ORDER_HOLD_HOURS=1` in `/etc/handover/handover.env` and rerun the script. Unhandled orders then refund after an hour instead of 12. Keep `INVOICE_FINAL_EXPIRY_HOURS` at least 2 hours above it.

The Fiber version defaults to `v0.11.0-rc2`, because v0.10.1 can't cancel an invoice once it has been paid, so held payments couldn't be refunded early. Override it with `FNN_VERSION=`.

## Security

- **Sign-in:** one-time emailed links, stored only as hashes, single use, 15 minutes. Sessions are httpOnly, SameSite=Lax cookies, also stored as hashes.
- **Buyer codes:** made in the buyer's browser. The server only sees the hash, and release attempts are limited per order.
- **Cash-out:** only to a wallet the seller confirmed with an emailed code. Codes are hashed, expire in 15 minutes, allow 5 tries and 5 sends an hour. A change pauses cash-outs for 24 hours and every change and cash-out is emailed. If contact with the node drops mid-payment, the amount stays set aside rather than risk paying twice.
- **Shared demo wallet:** pays orders up to ₦200,000, 10 payments an hour per connection, and what it pays can't be cashed out.
- **Abuse limits:** 30 new orders an hour per connection (each holds stock while unpaid) and 10 order emails a day per buyer address. Demo sign-in is off when payments are live.
- **Headers:** Content-Security-Policy, HSTS, no framing, nosniff.
- **Server:** the app and the Fiber nodes run as separate users under systemd sandboxing. Only 80, 443 and the platform node's 8228 are open. Both RPC ports and the demo wallet's P2P port listen on localhost only.

## Configuration

All settings are in `src/lib/config.ts` and documented in `.env.example`. The main ones:

| Setting | Default | |
|---|---|---|
| `ESCROW_MODE` | `simulated` | `fiber` for real hold invoices |
| `NEXT_PUBLIC_PAYMENT_ASSET` | `CKB` | Read at build time |
| `FIBER_SELLER_RPC_URL` / `FIBER_BUYER_RPC_URL` | `127.0.0.1:8227` / `:8237` | Platform and demo-wallet nodes |
| `ORDER_HOLD_HOURS` | `12` | How long money stays locked waiting for the handover |
| `INVOICE_FINAL_EXPIRY_HOURS` | `24` (server: `20`) | Must exceed the hold by 2h+, so we refund before the payment lock itself runs out |
| `APP_URL` | — | Public address; sign-in links use it. Required in production |
| `SMTP_*`, `EMAIL_FROM` | — | Any SMTP provider |
| `DATABASE_PATH`, `UPLOADS_DIR` | `./data/...` | Keep both on persistent disk |

## Stack

CI (`.github/workflows/ci.yml`) runs typecheck, lint, unit tests and a production build on every push and pull request.

Next.js 16 (App Router, Cache Components), React 19, Tailwind 4, SQLite (better-sqlite3), sharp, nodemailer, and Fiber Network Node (`fnn`) over JSON-RPC. No external services are needed beyond SMTP and a CKB testnet RPC.

MIT licensed; see `LICENSE`. Product photos in the demo data are from Unsplash; see `public/images/CREDITS.md`. The share-card font is Noto Sans (OFL); see `src/server/og/FONTS.md`.
