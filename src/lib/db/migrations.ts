/**
 * Append-only list of migrations. Never edit a shipped entry; add a new one.
 * Units: price_naira is whole naira (display only, mocked rate).
 * price_rusd / amount_rusd are RUSD base units as decimal strings (u128-safe).
 * Timestamps are Unix milliseconds.
 */
export const migrations: string[] = [
  /* 1: initial schema (PRD §11) */ `
  CREATE TABLE sellers (
    id           TEXT PRIMARY KEY,
    email        TEXT NOT NULL UNIQUE,
    handle       TEXT NOT NULL UNIQUE,
    shop_slug    TEXT NOT NULL UNIQUE,
    display_name TEXT NOT NULL,
    bio          TEXT,
    created_at   INTEGER NOT NULL
  );

  CREATE TABLE products (
    id          TEXT PRIMARY KEY,
    seller_id   TEXT NOT NULL REFERENCES sellers(id),
    title       TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    price_naira INTEGER NOT NULL CHECK (price_naira > 0),
    price_rusd  TEXT NOT NULL,
    stock       INTEGER NOT NULL CHECK (stock >= 0),
    status      TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('draft', 'active', 'archived')),
    created_at  INTEGER NOT NULL,
    updated_at  INTEGER NOT NULL
  );
  CREATE INDEX products_seller ON products(seller_id, status);
  CREATE INDEX products_feed ON products(status, created_at DESC);

  CREATE TABLE product_images (
    id         TEXT PRIMARY KEY,
    product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    url        TEXT NOT NULL,
    position   INTEGER NOT NULL CHECK (position BETWEEN 0 AND 3),
    UNIQUE (product_id, position)
  );

  CREATE TABLE orders (
    id              TEXT PRIMARY KEY,
    product_id      TEXT NOT NULL REFERENCES products(id),
    seller_id       TEXT NOT NULL REFERENCES sellers(id),
    buyer_contact   TEXT,
    payment_hash    TEXT UNIQUE,
    state           TEXT NOT NULL CHECK (state IN
                      ('created', 'awaiting_payment', 'locked', 'completed', 'cancelled', 'expired_refunded')),
    amount_naira    INTEGER NOT NULL,
    amount_rusd     TEXT NOT NULL,
    invoice_address TEXT,
    stock_reserved  INTEGER NOT NULL DEFAULT 0 CHECK (stock_reserved IN (0, 1)),
    created_at      INTEGER NOT NULL,
    payment_due_at  INTEGER,
    expires_at      INTEGER,
    locked_at       INTEGER,
    completed_at    INTEGER,
    closed_at       INTEGER
  );
  CREATE INDEX orders_seller ON orders(seller_id, created_at DESC);
  CREATE INDEX orders_open ON orders(state) WHERE state IN ('awaiting_payment', 'locked');

  CREATE TABLE events (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    order_id     TEXT NOT NULL REFERENCES orders(id),
    type         TEXT NOT NULL,
    payload_json TEXT NOT NULL DEFAULT '{}',
    created_at   INTEGER NOT NULL
  );
  CREATE INDEX events_order ON events(order_id, created_at);
  CREATE TRIGGER events_no_update BEFORE UPDATE ON events
    BEGIN SELECT RAISE(ABORT, 'events are append-only'); END;
  CREATE TRIGGER events_no_delete BEFORE DELETE ON events
    BEGIN SELECT RAISE(ABORT, 'events are append-only'); END;

  CREATE TABLE balances (
    owner_id    TEXT PRIMARY KEY,
    amount_rusd TEXT NOT NULL DEFAULT '0'
  );

  CREATE TABLE follows (
    follower_id TEXT NOT NULL,
    seller_id   TEXT NOT NULL REFERENCES sellers(id),
    created_at  INTEGER NOT NULL,
    PRIMARY KEY (follower_id, seller_id)
  );
  `,

  /* 2: where the buyer came from (the ?ref= on a shared product link), for the orders table */ `
  ALTER TABLE orders ADD COLUMN source TEXT NOT NULL DEFAULT 'direct'
    CHECK (source IN ('whatsapp', 'instagram', 'x', 'direct'));
  CREATE INDEX orders_seller_completed ON orders(seller_id, completed_at) WHERE completed_at IS NOT NULL;
  CREATE INDEX orders_seller_locked ON orders(seller_id, locked_at) WHERE locked_at IS NOT NULL;
  `,

  /* 3: storefront fields for discover, shop and product pages */ `
  ALTER TABLE products ADD COLUMN category TEXT NOT NULL DEFAULT 'fashion'
    CHECK (category IN ('fashion', 'gadgets', 'food', 'beauty', 'home'));
  ALTER TABLE sellers ADD COLUMN location TEXT;
  ALTER TABLE sellers ADD COLUMN verified INTEGER NOT NULL DEFAULT 0 CHECK (verified IN (0, 1));
  ALTER TABLE sellers ADD COLUMN avatar_url TEXT;
  ALTER TABLE sellers ADD COLUMN cover_url TEXT;
  CREATE INDEX orders_buyer ON orders(seller_id, buyer_contact) WHERE state = 'completed';
  `,

  /* 4: [SIMULATED] stand-in for the seller node's hold invoices when ESCROW_MODE=simulated.
        Unused with real Fiber nodes. Shared by the web server and the watcher. */ `
  CREATE TABLE sim_invoices (
    payment_hash TEXT PRIMARY KEY,
    amount       TEXT NOT NULL,
    status       TEXT NOT NULL CHECK (status IN ('Open', 'Received', 'Paid', 'Cancelled', 'Expired')),
    created_at   INTEGER NOT NULL,
    expires_at   INTEGER NOT NULL,
    updated_at   INTEGER NOT NULL
  );
  `,

  /* 5: email sign-in (PRD S1). Tokens and session ids are stored as SHA-256 hashes only. */ `
  CREATE TABLE login_tokens (
    token_hash TEXT PRIMARY KEY,
    email      TEXT NOT NULL,
    name       TEXT,
    created_at INTEGER NOT NULL,
    expires_at INTEGER NOT NULL,
    used_at    INTEGER
  );
  CREATE INDEX login_tokens_email ON login_tokens(email, created_at);

  CREATE TABLE sessions (
    id_hash      TEXT PRIMARY KEY,
    email        TEXT NOT NULL,
    created_at   INTEGER NOT NULL,
    expires_at   INTEGER NOT NULL,
    last_seen_at INTEGER NOT NULL
  );
  CREATE INDEX sessions_email ON sessions(email);

  /* One row per sign-in email requested, for rate limits (by email and by client address). */
  CREATE TABLE auth_requests (
    key        TEXT NOT NULL,
    created_at INTEGER NOT NULL
  );
  CREATE INDEX auth_requests_key ON auth_requests(key, created_at);

  ALTER TABLE sellers ADD COLUMN owner_name TEXT;
  ALTER TABLE sellers ADD COLUMN category TEXT
    CHECK (category IS NULL OR category IN ('fashion', 'gadgets', 'food', 'beauty', 'home'));
  `,
  /* 6: seller photo uploads. A product or profile may only use photos its own seller uploaded. */ `
  CREATE TABLE uploads (
    name       TEXT PRIMARY KEY,
    seller_id  TEXT NOT NULL REFERENCES sellers(id),
    kind       TEXT NOT NULL CHECK (kind IN ('product', 'avatar')),
    bytes      INTEGER NOT NULL,
    created_at INTEGER NOT NULL
  );
  CREATE INDEX uploads_seller ON uploads(seller_id, created_at);
  `,
  /* 7: who ended an order (buyer confirmed delivery, seller scanned or refunded, or the hold ran out),
        and real seller cash-outs over Fiber. amount_rusd is base units of the payment asset. */ `
  ALTER TABLE orders ADD COLUMN closed_by TEXT
    CHECK (closed_by IS NULL OR closed_by IN ('seller', 'buyer', 'timeout'));

  CREATE TABLE payouts (
    id           TEXT PRIMARY KEY,
    seller_id    TEXT NOT NULL REFERENCES sellers(id),
    amount_rusd  TEXT NOT NULL,
    payment_hash TEXT NOT NULL,
    invoice      TEXT NOT NULL,
    status       TEXT NOT NULL CHECK (status IN ('pending', 'sent', 'failed')),
    error        TEXT,
    created_at   INTEGER NOT NULL,
    updated_at   INTEGER NOT NULL
  );
  CREATE INDEX payouts_seller ON payouts(seller_id, created_at DESC);
  CREATE UNIQUE INDEX payouts_live_hash ON payouts(payment_hash) WHERE status != 'failed';
  `,
  /* 8: a saved cash-out wallet per seller. A new one only counts once the seller types the code we
        emailed them, and after a change cash-outs wait a day, so a stolen session can't redirect money.
        The code is stored as a SHA-256 hash with an attempt counter. */ `
  CREATE TABLE payout_destinations (
    seller_id         TEXT PRIMARY KEY REFERENCES sellers(id),
    wallet_id         TEXT,
    confirmed_at      INTEGER,
    active_at         INTEGER,
    pending_wallet_id TEXT,
    code_hash         TEXT,
    code_expires_at   INTEGER,
    code_attempts     INTEGER NOT NULL DEFAULT 0,
    updated_at        INTEGER NOT NULL
  );
  ALTER TABLE payouts ADD COLUMN destination TEXT;
  `,
  /* 9: contact details and the optional short code. A seller's phone (WhatsApp) is shown to buyers
        if they add one. short_code_box is the buyer's secret sealed under their short code
        (see lib/short-code.ts); only the buyer's phone can make it. */ `
  ALTER TABLE sellers ADD COLUMN phone TEXT;
  ALTER TABLE orders ADD COLUMN short_code_box TEXT;
  `,
  /* 10: where each item is handed over (a shop, a market stall, a public spot). Required to publish;
         listings made before this have none until the seller edits them. */ `
  ALTER TABLE products ADD COLUMN handover_address TEXT;
  `,
  /* 11: quick sale links, buyer problem reports and ratings.
         unlisted: a one-off link made for one chat; it isn't shown on the shop or in Discover.
         buyer_key_hash: sha256 of a key the buyer's browser derives from their code (lib/orders/feedback.ts),
         so a buyer can report a problem without an account and without revealing the code. */ `
  ALTER TABLE products ADD COLUMN unlisted INTEGER NOT NULL DEFAULT 0 CHECK (unlisted IN (0, 1));
  ALTER TABLE orders ADD COLUMN buyer_key_hash TEXT;

  CREATE TABLE order_reports (
    order_id   TEXT PRIMARY KEY REFERENCES orders(id),
    reason     TEXT NOT NULL CHECK (reason IN ('not_as_described', 'not_received', 'seller_unresponsive', 'other')),
    note       TEXT,
    created_at INTEGER NOT NULL
  );

  CREATE TABLE ratings (
    order_id   TEXT PRIMARY KEY REFERENCES orders(id),
    seller_id  TEXT NOT NULL REFERENCES sellers(id),
    stars      INTEGER NOT NULL CHECK (stars BETWEEN 1 AND 5),
    comment    TEXT,
    created_at INTEGER NOT NULL
  );
  CREATE INDEX ratings_seller ON ratings(seller_id, created_at DESC);
  `,
  /* 12: notifications. A seller's notification centre, and Web Push subscriptions: a seller's phones
         ("seller:SL-...") or a buyer's phone following one order ("order:HO-..."). app_settings keeps
         the server's own VAPID keys, made on first use. */ `
  CREATE TABLE notifications (
    id         TEXT PRIMARY KEY,
    seller_id  TEXT NOT NULL REFERENCES sellers(id),
    kind       TEXT NOT NULL CHECK (kind IN ('locked', 'released', 'refunded', 'reported', 'rated', 'cashed_out')),
    order_id   TEXT,
    title      TEXT NOT NULL,
    body       TEXT NOT NULL,
    url        TEXT NOT NULL,
    created_at INTEGER NOT NULL,
    read_at    INTEGER
  );
  CREATE INDEX notifications_seller ON notifications(seller_id, created_at DESC);

  CREATE TABLE push_subscriptions (
    endpoint   TEXT NOT NULL,
    owner      TEXT NOT NULL,
    p256dh     TEXT NOT NULL,
    auth       TEXT NOT NULL,
    locale     TEXT NOT NULL DEFAULT 'en',
    created_at INTEGER NOT NULL,
    PRIMARY KEY (endpoint, owner)
  );
  CREATE INDEX push_subscriptions_owner ON push_subscriptions(owner);

  CREATE TABLE app_settings (
    key   TEXT PRIMARY KEY,
    value TEXT NOT NULL
  );
  `,

  /* 13: shop cover photos are uploads too. SQLite can't change a CHECK, so the table is rebuilt. */ `
  CREATE TABLE uploads_new (
    name       TEXT PRIMARY KEY,
    seller_id  TEXT NOT NULL REFERENCES sellers(id),
    kind       TEXT NOT NULL CHECK (kind IN ('product', 'avatar', 'cover')),
    bytes      INTEGER NOT NULL,
    created_at INTEGER NOT NULL
  );
  INSERT INTO uploads_new (name, seller_id, kind, bytes, created_at) SELECT name, seller_id, kind, bytes, created_at FROM uploads;
  DROP TABLE uploads;
  ALTER TABLE uploads_new RENAME TO uploads;
  CREATE INDEX uploads_seller ON uploads(seller_id, created_at);
  `,
];
