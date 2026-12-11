import { z } from "zod";

const hex = z.string().regex(/^0x[0-9a-fA-F]*$/);

const schema = z.object({
  DATABASE_PATH: z.string().default("./data/handover.db"),

  /**
   * fiber: real hold invoices on our Fiber nodes (the product).
   * simulated: an in-database stand-in so the app runs without nodes. The UI marks it "Preview".
   */
  ESCROW_MODE: z.enum(["fiber", "simulated"]).default("simulated"),

  /**
   * Public address of the app, e.g. https://handover.example. Sign-in links are built from
   * this, never from the request's Host header. Required in production.
   */
  APP_URL: z.string().url().optional(),

  /** Outgoing email (sign-in links). Any SMTP service: Gmail app password, Brevo, Resend, etc. */
  SMTP_HOST: z.string().optional(),
  SMTP_PORT: z.coerce.number().int().positive().default(587),
  SMTP_USER: z.string().optional(),
  SMTP_PASS: z.string().optional(),
  /** "Handover <hello@your-domain>". Defaults to SMTP_USER. */
  EMAIL_FROM: z.string().optional(),

  /** 1 shows "Try the demo shop" on the sign-in page (signs in as the seeded demo seller). */
  DEMO_SIGNIN: z.enum(["0", "1"]).default("0"),

  /** Seller-side node: creates, settles and cancels hold invoices. */
  FIBER_SELLER_RPC_URL: z.string().url().default("http://127.0.0.1:8227"),
  /** Buyer-side node: pays invoices from the demo wallet. */
  FIBER_BUYER_RPC_URL: z.string().url().default("http://127.0.0.1:8237"),
  FIBER_RPC_TOKEN: z.string().optional(),
  FIBER_CURRENCY: z.enum(["Fibb", "Fibt", "Fibd"]).default("Fibt"),
  FIBER_LOG_CALLS: z.enum(["0", "1"]).default("1"),

  /** RUSD UDT type script. Leave unset to price in CKB shannons (useful for the spike). */
  RUSD_CODE_HASH: hex.optional(),
  RUSD_HASH_TYPE: z.enum(["type", "data", "data1", "data2"]).default("type"),
  RUSD_ARGS: hex.optional(),
  /** [Q] Confirm RUSD's decimals on testnet. */
  RUSD_DECIMALS: z.coerce.number().int().min(0).max(18).default(8),
  /** [MOCK] Fixed naira rate. */
  NAIRA_PER_RUSD: z.coerce.number().positive().default(1600),

  /** How long the buyer has to pay once the invoice exists. */
  PAYMENT_WINDOW_MINUTES: z.coerce.number().int().positive().default(15),
  /** How long money stays locked waiting for handover. Must be well under the TLC window. */
  ORDER_HOLD_HOURS: z.coerce.number().positive().default(12),
  /** Invoice final_expiry_delta. Fiber's documented range is 16h to 14 days. */
  INVOICE_FINAL_EXPIRY_HOURS: z.coerce.number().min(16).max(336).default(24),

  CODE_ATTEMPT_LIMIT: z.coerce.number().int().positive().default(5),
  CODE_ATTEMPT_WINDOW_MINUTES: z.coerce.number().int().positive().default(10),
});

export type Config = z.infer<typeof schema>;

let cached: Config | undefined;

export function getConfig(): Config {
  if (!cached) {
    cached = schema.parse(process.env);
    if (cached.ORDER_HOLD_HOURS >= cached.INVOICE_FINAL_EXPIRY_HOURS - 2) {
      throw new Error(
        "ORDER_HOLD_HOURS must leave at least 2h of margin before INVOICE_FINAL_EXPIRY_HOURS, " +
          "so the platform cancels (refunds) before the TLC itself times out.",
      );
    }
  }
  return cached;
}

export function parseConfig(env: Record<string, string | undefined>): Config {
  return schema.parse(env);
}
