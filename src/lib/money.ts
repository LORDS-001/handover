const naira = new Intl.NumberFormat("en-NG", {
  style: "currency",
  currency: "NGN",
  currencyDisplay: "narrowSymbol",
  maximumFractionDigits: 0,
});

/** "₦25,000" */
export function formatNaira(amount: number): string {
  return naira.format(amount);
}

/**
 * The coin buyers pay with. Inlined into the browser bundle at build time, so set
 * NEXT_PUBLIC_PAYMENT_ASSET before `next build`.
 */
export const ASSET: "CKB" | "RUSD" = process.env.NEXT_PUBLIC_PAYMENT_ASSET === "RUSD" ? "RUSD" : "CKB";

/** Base units (decimal string or bigint) → "15.00 CKB" (or RUSD). Name kept from the RUSD-first design. */
export function formatRusd(units: string | bigint, decimals: number, fractionDigits = 2): string {
  const value = typeof units === "bigint" ? units : BigInt(units);
  const base = BigInt(10) ** BigInt(decimals);
  const whole = value / base;
  const frac = (value % base).toString().padStart(decimals, "0").slice(0, fractionDigits).padEnd(fractionDigits, "0");
  return `${whole.toLocaleString("en-US")}${fractionDigits ? "." + frac : ""} ${ASSET}`;
}

/** [MOCK] Fixed-rate naira → base units of the payment asset. */
export function nairaToRusdUnits(amountNaira: number, nairaPerRusd: number, decimals: number): bigint {
  const scale = BigInt(10) ** BigInt(decimals);
  // Work in kobo to avoid floating point on the integer side.
  return (BigInt(Math.round(amountNaira * 100)) * scale) / BigInt(Math.round(nairaPerRusd * 100));
}

/** What a person types ("12.5", "1,000") → base units. Null if it isn't a plain amount with at most `decimals` places. */
export function parseUnits(input: string, decimals: number): bigint | null {
  const m = /^(\d{1,20})(?:\.(\d*))?$/.exec(input.trim().replace(/,/g, ""));
  if (!m) return null;
  const frac = m[2] ?? "";
  if (frac.length > decimals) return null;
  return BigInt(m[1]) * BigInt(10) ** BigInt(decimals) + BigInt(frac.padEnd(decimals, "0") || "0");
}

/** Base units → the plain number a person would type: "4.95", "12". */
export function unitsToInput(units: bigint, decimals: number): string {
  const base = BigInt(10) ** BigInt(decimals);
  const frac = (units % base).toString().padStart(decimals, "0").replace(/0+$/, "");
  return `${units / base}${frac ? `.${frac}` : ""}`;
}
