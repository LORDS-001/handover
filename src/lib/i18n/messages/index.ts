import type { Locale } from "../locales";
import { en, type Messages } from "./en";
import { es } from "./es";
import { fr } from "./fr";
import { id } from "./id";
import { pcm } from "./pcm";
import { pt } from "./pt";
import { sw } from "./sw";

export type { Messages };

/** All languages. Server-only in practice: pages pass the one they need to the client. */
export const MESSAGES: Record<Locale, Messages> = { en, fr, es, pt, id, sw, pcm };
