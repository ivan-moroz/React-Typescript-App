import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { I18nProvider, T } from "./I18nProvider";
import LocaleSwitch from "./LocaleSwitch";
import { isLocale, translate } from "./locale";

afterEach(() => {
  document.cookie = "studio_locale=; Path=/; Max-Age=0";
  document.documentElement.lang = "";
});

it("switches translations and persists the selected locale", () => {
  render(<I18nProvider initialLocale="en"><LocaleSwitch /><T id="Home" /></I18nProvider>);
  fireEvent.change(screen.getByRole("combobox", { name: "Language" }), { target: { value: "uk" } });
  expect(screen.getByText("Головна")).toBeTruthy();
  expect(document.cookie).toContain("studio_locale=uk");
  expect(document.documentElement.lang).toBe("uk");
  fireEvent.change(screen.getByRole("combobox", { name: "Мова" }), { target: { value: "en" } });
  expect(screen.getByText("Home")).toBeTruthy();
});

it("formats translated messages and rejects unsupported locales", () => {
  expect(translate("uk", "Assets available to {name}: {count}", { name: "Ada", count: 3 }))
    .toBe("Файлів доступно для Ada: 3");
  expect(isLocale("fr")).toBe(false);
  expect(translate("uk", "Unknown label")).toBe("Unknown label");
});
