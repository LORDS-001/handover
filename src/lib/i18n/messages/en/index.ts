import { checkout } from "./checkout";
import { common } from "./common";
import { locked } from "./locked";
import { order } from "./order";
import { orderLink } from "./order-link";
import { ownWallet } from "./own-wallet";
import { product } from "./product";
import { push } from "./push";
import { rating } from "./rating";
import { receipt } from "./receipt";
import { storefront } from "./storefront";

/** Every buyer-side string, in English. Other languages must have exactly this shape (TypeScript checks). */
export const en = {
  common,
  orderLink,
  checkout,
  ownWallet,
  order,
  locked,
  rating,
  product,
  receipt,
  storefront,
  push,
};

export type Messages = typeof en;
