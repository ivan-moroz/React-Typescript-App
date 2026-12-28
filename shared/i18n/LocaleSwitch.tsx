"use client";

import { useI18n } from "./I18nProvider";
import { isLocale } from "./locale";

export default function LocaleSwitch() {
  const { locale, setLocale, t } = useI18n();
  return (
    <label className="locale-switch">
      <span className="material-icons" aria-hidden="true">language</span>
      <select aria-label={t("Language")} value={locale} onChange={event => {
        if (isLocale(event.target.value)) setLocale(event.target.value);
      }}>
        <option value="uk" lang="uk">Українська</option>
        <option value="en" lang="en">English</option>
      </select>
    </label>
  );
}
