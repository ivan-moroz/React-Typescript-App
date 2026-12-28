import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import WrigglitsPage from "../ui/WrigglitsPage";
import { I18nProvider } from "../../../shared/i18n/I18nProvider";
import { drawGame } from "../model/render";

vi.mock("../model/render", () => ({
  drawGame: vi.fn(),
  drawProjectile: vi.fn(),
  makeBackground: vi.fn(() => ({})),
  makeTerrainImage: vi.fn(() => ({})),
  NAMES: ["Peach", "Pip", "Mochi", "Bubbles", "Bolt", "Nori"],
  TEAM_COLORS: ["#ffb05d", "#71d9ff"],
}));

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it("shows the remaining position skips and disables the button at zero", () => {
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
  render(<I18nProvider initialLocale="en"><WrigglitsPage /></I18nProvider>);
  for (let remaining = 3; remaining > 0; remaining--) {
    fireEvent.click(screen.getByRole("button", { name: `Skip position · ${remaining}` }));
  }
  const button = screen.getByRole("button", { name: "Skip position · 0" }) as HTMLButtonElement;
  expect(button.disabled).toBe(true);
});

it("redraws the active wrigglit after the second position skip", () => {
  const frames: FrameRequestCallback[] = [];
  const renderedActives: number[] = [];
  vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => {
    frames.push(callback);
    return frames.length;
  });
  vi.stubGlobal("cancelAnimationFrame", vi.fn());
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({
    setTransform: vi.fn(),
  } as unknown as CanvasRenderingContext2D);
  vi.mocked(drawGame).mockImplementation((_ctx, game) => {
    renderedActives.push(game.active);
  });
  render(<I18nProvider initialLocale="en"><WrigglitsPage /></I18nProvider>);
  const stepFrame = (time: number) => act(() => {
    const frame = frames.shift();
    expect(frame).toBeDefined();
    frame?.(time);
  });
  stepFrame(16);
  for (let remaining = 3; remaining > 1; remaining--) {
    fireEvent.click(screen.getByRole("button", { name: `Skip position · ${remaining}` }));
    stepFrame(16 * (4 - remaining));
  }
  expect(renderedActives.at(-1)).toBe(2);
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
