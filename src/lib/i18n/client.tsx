"use client";

import { createContext, useContext, type ReactNode } from "react";
import { DEFAULT_LOCALE, type Locale } from "./locales";
import { en, type Messages } from "./messages/en";

const I18nContext = createContext<{ locale: Locale; m: Messages }>({ locale: DEFAULT_LOCALE, m: en });

/** Buyer pages wrap their client parts in this. Anything outside it (the dashboard) gets English. */
export function I18nProvider({ locale, messages, children }: { locale: Locale; messages: Messages; children: ReactNode }) {
  return <I18nContext.Provider value={{ locale, m: messages }}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  return useContext(I18nContext);
}
