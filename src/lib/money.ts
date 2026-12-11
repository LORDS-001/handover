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

/** RUSD base units (decimal string or bigint) → "15.00 RUSD". */
export function formatRusd(units: string | bigint, decimals: number, fractionDigits = 2): string {
  const value = typeof units === "bigint" ? units : BigInt(units);
  const base = BigInt(10) ** BigInt(decimals);
  const whole = value / base;
  const frac = (value % base).toString().padStart(decimals, "0").slice(0, fractionDigits).padEnd(fractionDigits, "0");
  return `${whole.toLocaleString("en-US")}${fractionDigits ? "." + frac : ""} RUSD`;
}

/** [MOCK] Fixed-rate naira → RUSD base units. */
export function nairaToRusdUnits(amountNaira: number, nairaPerRusd: number, decimals: number): bigint {
  const scale = BigInt(10) ** BigInt(decimals);
  // Work in kobo to avoid floating point on the integer side.
  return (BigInt(Math.round(amountNaira * 100)) * scale) / BigInt(Math.round(nairaPerRusd * 100));
}
