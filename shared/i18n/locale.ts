import { ukrainian } from "./messages";

export type Locale = "en" | "uk";
export const LOCALE_COOKIE = "studio_locale";
export const DEFAULT_LOCALE: Locale = "en";

const english: Record<string, string> = {
  "Aim help": "← / → move, ↑ / ↓ rotate aim, Space jumps. Aim with the mouse or touch. Moving the mouse again resumes pointer aiming. Right-click or Alt increases strength by 10%. Left-click or Enter fires. Double-tap in trackpad mode.",
  "Movement help": "← / → move, ↑ / ↓ rotate aim, Space jumps, Enter or left-click fires. Right-click increases strength by 10%. Double-tap on a touchscreen or in trackpad mode.",
  "Game rules": "After firing, you have 2 seconds to move and jump. Teams take turns. Landing on ground causes no extra damage. Falling below the field is fatal.",
};

export function isLocale(value: unknown): value is Locale {
  return value === "en" || value === "uk";
}

export function translate(locale: Locale, key: string, values?: Record<string, string | number>) {
  const message = locale === "uk" ? ukrainian[key] ?? english[key] ?? key : english[key] ?? key;
  return message.replace(/\{(\w+)\}/g, (placeholder, name: string) =>
    values?.[name] === undefined ? placeholder : String(values[name]));
}
