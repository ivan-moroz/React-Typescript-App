import { afterEach, describe, expect, it, vi } from "vitest";
import { advanceShot, createGame, HEIGHT, makeShot, POWERS, STEP, WIDTH } from "../model/game";
import { drawGame, drawProjectile, makeTerrainImage } from "../model/render";

afterEach(() => vi.restoreAllMocks());

function createContext() {
  const gradient = Object.assign(Object.create(null), { addColorStop: vi.fn() }) as CanvasGradient;
  return Object.assign(Object.create(null), {
    clearRect: vi.fn(),
    drawImage: vi.fn(),
    save: vi.fn(),
    restore: vi.fn(),
    translate: vi.fn(),
    rotate: vi.fn(),
    scale: vi.fn(),
    beginPath: vi.fn(),
    closePath: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    quadraticCurveTo: vi.fn(),
    arc: vi.fn(),
    ellipse: vi.fn(),
    roundRect: vi.fn(),
    fillRect: vi.fn(),
    fillText: vi.fn(),
    fill: vi.fn(),
    stroke: vi.fn(),
    measureText: vi.fn(() => ({ width: 20 })),
    createLinearGradient: vi.fn(() => gradient),
    createRadialGradient: vi.fn(() => gradient),
  }) as CanvasRenderingContext2D;
}

describe("Wrigglits projectile rendering", () => {
  it("draws a distinct weapon-specific projectile shape for every weapon", () => {
    for (let power = 0; power < POWERS.length; power++) {
      const context = createContext();
      const game = createGame("local", 41);
      game.phase = "flight";
      game.shot = { x: 300, y: 200, vx: 120, vy: 40, age: 0, power, owner: 0 };
      for (const wrigglit of game.wrigglits) wrigglit.hp = 0;

      drawGame(context, game, { power, angle: 45, direction: 1, strength: 60 },
        Object.create(null), Object.create(null));

      expect(context.rotate).toHaveBeenCalledWith(Math.atan2(40, 120));
      expect(context.fill).toHaveBeenCalled();
      if (power === 0) expect(context.roundRect).toHaveBeenCalled();
      if (power === 1) expect(context.quadraticCurveTo).toHaveBeenCalled();
      if (power === 2) expect(context.closePath).toHaveBeenCalled();
      if (power === 3) expect(context.arc).toHaveBeenCalledTimes(10);
      if (power === 4) expect(context.arc).toHaveBeenCalledTimes(5);
      if (power === 5) {
        expect(context.arc).toHaveBeenCalledTimes(7);
        expect(context.strokeStyle).toBe("#fff");
        expect(context.lineTo).toHaveBeenCalledWith(4, 0);
        expect(context.lineTo).toHaveBeenCalledWith(0, 4);
      }
    }
  });

  it("scales projectile sprites for the weapon selectors", () => {
    const context = createContext();
    drawProjectile(context, { x: 12, y: 12, vx: 1, vy: 0, age: 0, power: 2, owner: 0 }, 0.7);
    expect(context.scale).toHaveBeenCalledWith(0.7, 0.7);
  });

  it("renders cluster fragments and their explosions during flight", () => {
    const context = createContext();
    const game = createGame("local", 41);
    game.phase = "flight";
    game.subShots = [{ x: 300, y: 200, vx: 60, vy: 20, age: 0, power: 0, owner: 0 }];
    game.burst = { x: 250, y: 180, radius: 75, color: "#ff9b52", age: 0.2 };
    game.subBursts = [{ x: 310, y: 210, radius: 45, color: "#ffe16b", age: 0.1 }];
    for (const wrigglit of game.wrigglits) wrigglit.hp = 0;

    drawGame(context, game, { power: 0, angle: 45, direction: 1, strength: 60 },
      Object.create(null), Object.create(null));

    expect(context.rotate).toHaveBeenCalledWith(Math.atan2(20, 60));
    expect(context.arc.mock.calls.length).toBeGreaterThan(36);
  });

  it("draws only feet below a wrigglit body", () => {
    const context = createContext();
    const game = createGame("local", 41);
    game.phase = "flight";
    for (const wrigglit of game.wrigglits) wrigglit.hp = 0;
    game.wrigglits[0].hp = 100;

    drawGame(context, game, { power: 0, angle: 45, direction: 1, strength: 60 },
      Object.create(null), Object.create(null));

    expect(context.ellipse).toHaveBeenCalledTimes(4);
    expect(context.lineTo).toHaveBeenCalledOnce();
    expect(context.lineTo).toHaveBeenCalledWith(-9, 1);
  });

  it("places the selected weapon at the character instead of the first aim dot", () => {
    const context = createContext();
    const game = createGame("local", 41);
    const aim = { power: 1, angle: 45, direction: 1, strength: 60 };
    const muzzle = makeShot(game.wrigglits[game.active], aim.power, aim.angle, aim.direction, aim.strength);
    const firstDot = { ...muzzle };
    advanceShot(game, firstDot, STEP);

    drawGame(context, game, aim, Object.create(null), Object.create(null));

    expect(context.translate).toHaveBeenLastCalledWith(muzzle.x, muzzle.y);
    expect(context.scale).toHaveBeenCalledWith(0.7, 0.7);
    expect(context.arc.mock.calls.some(([x, y, radius]) =>
      x === firstDot.x && y === firstDot.y && radius === 2.4)).toBe(false);
  });

  it("renders terrain texture with two-pixel detail", () => {
    const context = createContext();
    const createImageData = vi.fn((width: number, height: number) => ({
      data: new Uint8ClampedArray(width * height * 4),
    }));
    Object.assign(context, { createImageData, putImageData: vi.fn() });
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(context);

    makeTerrainImage(createGame("local", 41));

    expect(createImageData).toHaveBeenCalledWith(WIDTH / 2, HEIGHT / 2);
    expect(context.drawImage).toHaveBeenCalledWith(
      expect.objectContaining({ width: WIDTH / 2, height: HEIGHT / 2 }), 0, 0, WIDTH, HEIGHT,
    );
  });
});
