import "server-only";
import type { DemoWalletStatus } from "@/lib/escrow";
import { coreServices } from "./services";

/**
 * The demo wallet's status for /api/health. Anyone can ask, and a check can take seconds
 * if the nodes need reconnecting, so callers share one answer for a short while.
 * A payment from the demo wallet clears it, so the next buyer sees the new balance.
 */
const FRESH_MS = 15_000;
let cached: { at: number; wallet: Promise<DemoWalletStatus | null> } | null = null;

export function demoWalletStatus() {
  const now = Date.now();
  if (!cached || now - cached.at > FRESH_MS) {
    const { escrow } = coreServices();
    cached = { at: now, wallet: escrow.demoWallet ? escrow.demoWallet().catch(() => null) : Promise.resolve(null) };
  }
  return cached.wallet;
}

export function forgetDemoWalletStatus() {
  cached = null;
}
