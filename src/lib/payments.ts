import type { Config } from "./config";
import type { DB } from "./db";
import { FiberEscrow, type Escrow } from "./escrow";
import { SimulatedEscrow } from "./escrow-sim";

/** The payment rail for this deployment (see ESCROW_MODE). */
export function createEscrow(config: Config, db: DB): Escrow {
  return config.ESCROW_MODE === "fiber" ? new FiberEscrow(config) : new SimulatedEscrow(db);
}
