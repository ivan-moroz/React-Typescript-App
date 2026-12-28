"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { DEFAULT_LOCALE, LOCALE_COOKIE, translate, type Locale } from "./locale";

const I18nContext = createContext({
  locale: DEFAULT_LOCALE as Locale,
  setLocale: (_locale: Locale) => {},
});

export function I18nProvider({ initialLocale, children }: { initialLocale: Locale; children: React.ReactNode }) {
  const [locale, setLocale] = useState(initialLocale);
  useEffect(() => { document.documentElement.lang = locale; }, [locale]);
  function changeLocale(next: Locale) {
    document.cookie = `${LOCALE_COOKIE}=${next}; Path=/; Max-Age=31536000; SameSite=Lax`;
    setLocale(next);
  }
  return <I18nContext.Provider value={{ locale, setLocale: changeLocale }}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const { locale, setLocale } = useContext(I18nContext);
  return { locale, setLocale, t: (key: string, values?: Record<string, string | number>) => translate(locale, key, values) };
}

export function T({ id }: { id: string }) {
  const { t } = useI18n();
  return <>{t(id)}</>;
}
