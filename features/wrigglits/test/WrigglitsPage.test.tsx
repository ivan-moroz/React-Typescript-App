import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import WrigglitsPage from "../ui/WrigglitsPage";
import { I18nProvider } from "../../../shared/i18n/I18nProvider";

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it("returns controls to the canvas after selecting a power", () => {
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
  class MousePointerEvent extends MouseEvent {
    pointerType = "mouse";
  }
  vi.stubGlobal("PointerEvent", MousePointerEvent);
  render(<I18nProvider initialLocale="uk"><WrigglitsPage /></I18nProvider>);
  const canvas = screen.getByLabelText(/Ігрове поле. Наведіть/);
  vi.spyOn(canvas, "getBoundingClientRect").mockReturnValue({
    x: 0, y: 0, left: 0, top: 0, right: 960, bottom: 480, width: 960, height: 480,
    toJSON: () => ({}),
  });
  const button = screen.getByRole("button", { name: /Бомба,/ });
  button.focus();
  fireEvent.click(button);
  expect(button.getAttribute("aria-pressed")).toBe("true");
  expect(document.activeElement).toBe(canvas);
  const before = screen.getByText(/Кут \d+°/).textContent;
  fireEvent.pointerMove(canvas, { pointerType: "mouse", clientX: 500, clientY: 100 });
  expect(screen.getByText(/Кут \d+°/).textContent).not.toBe(before);
  expect(fireEvent.keyDown(canvas, { code: "ArrowRight" })).toBe(false);
  fireEvent.keyUp(canvas, { code: "ArrowRight" });
});
