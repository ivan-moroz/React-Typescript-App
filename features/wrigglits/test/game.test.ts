import { describe, expect, it } from "vitest";
import {
  advanceShot, aimRotation, applyImpact, canMoveActive, canSkipPosition, CELL, chooseComputerAim, chooseComputerWalk, COLS, createGame, damageAt, fireShot, finishTurn, groundBelow, hasAmmo, hasPassiveMotion, HEIGHT,
  GRENADE_FUSE_TIME, isGrounded, makeShot, MAPS, moveActive, nextStrength, POWERS, rotateAim, ROWS, skipPosition, solid, stepComputerWalk, STEP, updateGame, WIDTH,
} from "../model/game";

describe("Wrigglits Arena", () => {
  it("limits position skips separately for both teams", () => {
    const game = createGame("computer", 41);
    expect(skipPosition(game)).toBe(true);
    expect(game.active).toBe(1);
    expect(skipPosition(game)).toBe(true);
    expect(game.active).toBe(2);
    expect(skipPosition(game)).toBe(true);
    expect(game.positionSkips).toEqual([0, 3]);
    expect(canSkipPosition(game)).toBe(false);
    expect(skipPosition(game)).toBe(false);
    finishTurn(game);
    expect(game.active).toBe(3);
    expect(skipPosition(game)).toBe(true);
    expect([game.active, game.positionSkips[1]]).toEqual([4, 2]);
  });

  it("launches Armageddon on a grenade arc and splits its blast into five grenades", () => {
    const game = createGame("local", 41);
    game.terrain.fill(0);
    const target = game.wrigglits[0];
    target.x = 400; target.y = 300;
    for (const wrigglit of game.wrigglits) if (wrigglit.id !== target.id) wrigglit.hp = 0;
    expect(game.ammo[0][5]).toBe(1);

    const shot = { ...makeShot(target, 5, 45, 1, 60), x: 400, y: 287 };
    applyImpact(game, shot);

    expect(target.hp).toBe(50);
    expect(game.burst?.radius).toBe(75);
    expect(game.subShots).toHaveLength(5);
    expect(game.subShots.every(fragment => fragment.power === 0)).toBe(true);
    expect(game.subShots.every(fragment => fragment.owner === target.id)).toBe(true);
    expect(damageAt(target, 400, 287, game.subShots[0].power)).toBe(42);
    expect(game.phase).toBe("flight");
  });

  it("uses the grenade fuse and bouncing behavior for Armageddon", () => {
    const game = createGame("local", 41);
    game.terrain.fill(0);
    game.terrain.fill(1, (300 / CELL) * COLS);
    const shot = { ...makeShot(game.wrigglits[0], 5, 0, 1, 60), x: 400, y: 299, vx: 20, vy: 120 };
    expect(advanceShot(game, shot, STEP)).toBe("flying");
    expect(shot.vy).toBeLessThan(0);
    let result: ReturnType<typeof advanceShot> = "flying";
    while (result === "flying") result = advanceShot(game, shot, STEP);
    expect(result).toBe("impact");
    expect(shot.age).toBeCloseTo(GRENADE_FUSE_TIME, 5);
  });

  it("makes a resting character fall when the character beneath moves away", () => {
    const game = createGame("local", 41);
    game.terrain.fill(0);
    game.terrain.fill(1, (300 / CELL) * COLS);
    const [lower, upper] = game.wrigglits;
    lower.x = 400; lower.y = 300;
    upper.x = 400; upper.y = 272;
    expect(isGrounded(game, upper)).toBe(true);
    for (let i = 0; i < 30; i++) moveActive(game, 1, false, false, STEP);
    expect(hasPassiveMotion(game)).toBe(true);
    for (let i = 0; i < 60; i++) updateGame(game, STEP);
    expect(upper.y).toBe(300);
    expect(upper.hp).toBe(100);
    expect(isGrounded(game, upper)).toBe(true);
  });

  it("plans a terrain walk and avoids an unsupported edge", () => {
    const game = createGame("computer", 41);
    finishTurn(game);
    const character = game.wrigglits[game.active];
    const start = character.x;
    const walk = chooseComputerWalk(game);
    expect(walk.distance).toBeGreaterThan(0);
    for (let i = 0; i < 10; i++) stepComputerWalk(game, walk.direction, STEP);
    expect(character.x).not.toBe(start);
    game.terrain.fill(0);
    expect(chooseComputerWalk(game).distance).toBe(0);
    expect(stepComputerWalk(game, walk.direction, STEP)).toBe(false);
  });

  it("knocks nearby characters away more strongly than distant ones", () => {
    const game = createGame("local", 41);
    const [near, far, outside] = game.wrigglits;
    near.x = 365; near.y = 300;
    far.x = 410; far.y = 300;
    outside.x = 450; outside.y = 300;
    const shot = { ...makeShot(near, 1, 45, 1, 60), x: 350, y: 287 };
    applyImpact(game, shot);
    const speed = (w: typeof near) => Math.hypot(w.knockbackVx ?? 0, w.vy);
    expect(speed(near)).toBeGreaterThan(speed(far));
    expect(near.knockbackVx).toBeGreaterThan(0);
    expect(outside.knockbackVx).toBeUndefined();
    const x = near.x;
    for (let i = 0; i < 6; i++) updateGame(game, STEP);
    expect(near.x).toBeGreaterThan(x);
  });

  it("applies friendly fire to the owner and allies as well as opponents", () => {
    const game = createGame("local", 41);
    const [owner, ally, , opponent] = game.wrigglits;
    owner.x = 400; owner.y = 300;
    ally.x = 420; ally.y = 300;
    opponent.x = 380; opponent.y = 300;
    const shot = { ...makeShot(owner, 1, 45, 1, 60), x: 400, y: 287 };
    applyImpact(game, shot);
    expect(owner.hp).toBe(100 - POWERS[1].damage);
    expect(ally.hp).toBeLessThan(100);
    expect(ally.hp).toBe(opponent.hp);
  });

  it("reduces burst damage linearly with distance from the center", () => {
    const target = { ...createGame("local", 41).wrigglits[0], x: 400, y: 300 };
    const { radius, damage } = POWERS[0];
    expect(damageAt(target, 400, 287, 0)).toBe(damage);
    expect(damageAt(target, 400 + radius / 2, 287, 0)).toBe(Math.round(damage / 2));
    expect(damageAt(target, 400 + radius, 287, 0)).toBe(0);
  });

  it("bounces the grenade off terrain until its fuse expires", () => {
    const game = createGame("local", 41);
    game.terrain.fill(0);
    game.terrain.fill(1, (300 / CELL) * COLS);
    const shot = { ...makeShot(game.wrigglits[0], 0, 0, 1, 60), x: 400, y: 299, vx: 20, vy: 120 };
    expect(advanceShot(game, shot, STEP)).toBe("flying");
    expect(shot.vy).toBeLessThan(0);
    let result: ReturnType<typeof advanceShot> = "flying";
    while (result === "flying") result = advanceShot(game, shot, STEP);
    expect(result).toBe("impact");
    expect(shot.age).toBeCloseTo(GRENADE_FUSE_TIME, 5);
  });

  it("bounces the grenade off a character without immediate impact", () => {
    const game = createGame("local", 41);
    game.terrain.fill(0);
    const target = game.wrigglits[1];
    target.x = 400;
    target.y = 300;
    const shot = { ...makeShot(game.wrigglits[0], 0, 0, 1, 60),
      x: 385, y: 287, vx: 120, vy: 0, age: 1 };
    for (let i = 0; i < 3; i++) expect(advanceShot(game, shot, STEP)).toBe("flying");
    expect(shot.vx).toBeLessThan(0);
  });

  it("generates distinct landscapes with multiple underground passages", () => {
    const terrains = MAPS.map((_, index) => createGame("local", 41, index).terrain);
    expect(new Set(terrains.map(terrain => terrain.join(""))).size).toBe(MAPS.length);
    const maze = terrains[1];
    let passages = 0;
    let inGap = false;
    for (let y = 280; y < HEIGHT - CELL; y += CELL) {
      const empty = !solid(maze, 250, y + 0.1);
      if (empty && !inGap) passages++;
      inGap = empty;
    }
    expect(passages).toBeGreaterThanOrEqual(2);
  });

  it("allows movement for two seconds after firing", () => {
    const game = createGame("local", 41);
    expect(fireShot(game, { power: 0, angle: 45, direction: 1, strength: 60 })).toBe(true);
    const x = game.wrigglits[0].x;
    moveActive(game, 1, false, false, STEP);
    expect(game.wrigglits[0].x).toBeGreaterThan(x);
    expect(game.moveTimeRemaining).toBe(2);
    for (let i = 0; i < 120; i++) updateGame(game, STEP);
    expect(game.moveTimeRemaining).toBe(0);
    expect(game.phase === "ready" || !canMoveActive(game)).toBe(true);
  });

  it("cycles strength in steps of ten", () => {
    expect(nextStrength(20)).toBe(30);
    expect(nextStrength(90)).toBe(100);
    expect(nextStrength(100)).toBe(20);
  });

  it("includes ground islands, floating islands and tunnels on every map", () => {
    for (let map = 0; map < MAPS.length; map++) {
      const { terrain } = createGame("local", 41, map);
      let groundIslands = 0;
      let previousGround = false;
      let floating = false;
      let tunnel = false;
      for (let col = 0; col < COLS; col++) {
        const x = col * CELL + 0.1;
        const bottom = solid(terrain, x, HEIGHT - 0.1);
        if (bottom && !previousGround) groundIslands++;
        previousGround = bottom;
        if (!bottom) {
          for (let row = 0; row < 220 / CELL; row++) {
            if (solid(terrain, x, row * CELL + 0.1)) floating = true;
          }
        }
        for (let row = 240 / CELL; row < ROWS - 9; row++) {
          if (!solid(terrain, x, row * CELL + 0.1)) continue;
          let gap = 0;
          while (row + gap + 1 < ROWS && !solid(terrain, x, (row + gap + 1) * CELL + 0.1)) gap++;
          if (gap >= 8 && row + gap + 1 < ROWS) tunnel = true;
        }
      }
      expect(groundIslands).toBeGreaterThanOrEqual(2);
      expect(floating).toBe(true);
      expect(tunnel).toBe(true);
    }
  });

  it("rotates aim clockwise and counterclockwise through a full circle", () => {
    const initial = { power: 0, angle: 0, direction: 1, strength: 65 };
    let aim = initial;
    for (let i = 1; i <= 180; i++) {
      aim = rotateAim(aim, 2);
      expect(aimRotation(aim)).toBe((i * 2) % 360);
    }
    aim = rotateAim(initial, -2);
    expect(aimRotation(aim)).toBe(358);
    aim = rotateAim(aim, 2);
    expect(aimRotation(aim)).toBe(0);
  });

  it.each([-1, 1])("stops at the field edge %i without dying", direction => {
    for (let map = 0; map < MAPS.length; map++) {
      const game = createGame("local", 41, map);
      const player = game.wrigglits[0];
      player.x = direction < 0 ? 25 : WIDTH - 25;
      player.y = groundBelow(game.terrain, player.x, 0);
      for (let i = 0; i < 180 && player.hp > 0; i++) moveActive(game, direction, false, false, STEP);
      expect(player.x).toBeGreaterThanOrEqual(16);
      expect(player.x).toBeLessThanOrEqual(WIDTH - 16);
      expect(player.hp).toBe(100);
    }
  });

  it("tracks limited ammunition separately for each team and keeps the pistol unlimited", () => {
    const game = createGame("local", 41);
    const aim = { power: 1, angle: 45, direction: 1, strength: 65 };
    expect(fireShot(game, aim)).toBe(true);
    expect(game.ammo[0][1]).toBe(1);
    expect(game.ammo[1][1]).toBe(2);
    expect(fireShot(game, aim)).toBe(false);
    game.phase = "ready";
    expect(fireShot(game, aim)).toBe(true);
    game.phase = "ready";
    expect(hasAmmo(game, 1)).toBe(false);
    expect(fireShot(game, aim)).toBe(false);
    expect(fireShot(game, { ...aim, power: 2 })).toBe(true);
    expect(game.ammo[0][2]).toBeNull();
  });

  it("uses gravity only for the first two trajectories", () => {
    const game = createGame("local", 41);
    for (let power = 0; power < POWERS.length; power++) {
      const shot = { ...makeShot(game.wrigglits[0], power, 45, 1, 65),
        x: 400, y: 20, vx: 100, vy: 0 };
      advanceShot(game, shot, STEP);
      if (POWERS[power].trajectory === "arc") expect(shot.vy).toBeGreaterThan(0);
      else expect(shot.vy).toBe(0);
    }
  });

  it("lets the computer choose only weapons with ammunition", () => {
    const game = createGame("computer", 41);
    finishTurn(game);
    game.ammo[1] = [0, 0, null, 0, 0, 0];
    expect(chooseComputerAim(game).power).toBe(2);
  });

  it("blocks walking through another wrigglit but allows jumping over it", () => {
    const game = createGame("local", 41);
    game.terrain.fill(0);
    game.terrain.fill(1, (300 / CELL) * COLS);
    for (const wrigglit of game.wrigglits) wrigglit.y = 300;
    const player = game.wrigglits[0];
    const obstacle = game.wrigglits[1];
    player.x = 100;
    obstacle.x = 140;
    for (let i = 0; i < 60; i++) moveActive(game, 1, false, false, STEP);
    expect(player.x).toBeLessThanOrEqual(120);
    moveActive(game, 1, true, false, STEP);
    for (let i = 0; i < 90; i++) {
      moveActive(game, 1, false, false, STEP);
      if (Math.abs(player.x - obstacle.x) < 20) {
        expect(player.y).toBeLessThanOrEqual(obstacle.y - 28);
      }
    }
    expect(player.x).toBeGreaterThan(obstacle.x + 20);
    expect(player.hp).toBe(100);
  });

  it("moves and jumps the active wrigglit, then lands without damage", () => {
    const game = createGame("local", 41);
    const wrigglit = game.wrigglits[game.active];
    const startX = wrigglit.x;
    moveActive(game, 1, false, false, STEP);
    expect(wrigglit.x).toBeGreaterThan(startX);
    moveActive(game, 0, true, false, STEP);
    expect(isGrounded(game, wrigglit)).toBe(false);
    for (let i = 0; i < 180 && !isGrounded(game, wrigglit); i++) {
      moveActive(game, 0, false, false, STEP);
    }
    expect(isGrounded(game, wrigglit)).toBe(true);
    expect(wrigglit.hp).toBe(100);
  });

  it("drops through a floating platform", () => {
    const game = createGame("local", 41, 2);
    const wrigglit = game.wrigglits[game.active];
    wrigglit.x = 480;
    wrigglit.y = groundBelow(game.terrain, wrigglit.x, 0);
    const startY = wrigglit.y;
    moveActive(game, 0, false, true, STEP);
    expect(wrigglit.dropUntil).toBeDefined();
    for (let i = 0; i < 300 && wrigglit.hp > 0; i++) moveActive(game, 0, false, false, STEP);
    expect(wrigglit.y).toBeGreaterThan(startY);
    expect(wrigglit.hp).toBe(0);
  });

  it("provides five distinct maps with supported starting positions", () => {
    const games = MAPS.map((_, index) => createGame("local", 41, index));
    const layouts = games.map(game => Array.from(game.terrain).join(""));
    expect(new Set(layouts).size).toBe(5);
    for (const [index, game] of games.entries()) {
      expect(game.mapIndex).toBe(index);
      for (const wrigglit of game.wrigglits) {
        expect(wrigglit.y).toBeLessThan(HEIGHT);
        expect(groundBelow(game.terrain, wrigglit.x, wrigglit.y)).toBe(wrigglit.y);
      }
    }
    expect(createGame("local", 41, MAPS.length).mapIndex).toBe(0);
  });

  it("starts with supported wrigglits and alternates teams and wrigglits", () => {
    const game = createGame("local", 42);
    expect(game.wrigglits).toHaveLength(6);
    finishTurn(game);
    expect([game.team, game.active]).toEqual([1, 3]);
    finishTurn(game);
    expect([game.team, game.active]).toEqual([0, 1]);
  });

  it("removes terrain and applies the selected effect's damage", () => {
    const game = createGame("local", 42);
    const wrigglit = game.wrigglits[0];
    const before = game.terrain.reduce((sum, cell) => sum + cell, 0);
    const shot = makeShot(wrigglit, 3, 45, 1, 65);
    shot.x = wrigglit.x;
    shot.y = wrigglit.y - 13;
    applyImpact(game, shot);
    expect(wrigglit.hp).toBe(100 - POWERS[3].damage);
    expect(game.terrain.reduce((sum, cell) => sum + cell, 0)).toBeLessThan(before);
    expect(game.terrainVersion).toBe(1);
    expect(game.phase).toBe("burst");
  });

  it("kills a wrigglit that falls through the bottom and declares the surviving team", () => {
    const game = createGame("local", 42);
    for (const wrigglit of game.wrigglits) {
      if (wrigglit.team === 0) wrigglit.hp = wrigglit.id === 0 ? 100 : 0;
    }
    const wrigglit = game.wrigglits[0];
    const col = Math.floor(wrigglit.x / 4);
    for (let i = col; i < game.terrain.length; i += COLS) game.terrain[i] = 0;
    game.phase = "settle";
    for (let i = 0; i < 300 && game.phase === "settle"; i++) updateGame(game, STEP);
    expect(wrigglit.hp).toBe(0);
    expect(game.phase).toBe("over");
    expect(game.winner).toBe(1);
  });

  it("keeps the remaining health when a wrigglit lands on lower terrain", () => {
    const game = createGame("local", 42);
    const wrigglit = game.wrigglits[0];
    const col = Math.floor(wrigglit.x / 4);
    const row = Math.floor(wrigglit.y / 4);
    for (let y = row; y < row + 8; y++) game.terrain[y * COLS + col] = 0;
    wrigglit.hp = 57;
    game.phase = "settle";
    for (let i = 0; i < 300 && game.phase === "settle"; i++) updateGame(game, STEP);
    expect(wrigglit.hp).toBe(57);
    expect(wrigglit.y).toBe((row + 8) * 4);
    expect(wrigglit.vy).toBe(0);
    expect(game.phase).toBe("ready");
  });

  it("returns a valid computer move", () => {
    const game = createGame("computer", 42);
    finishTurn(game);
    const aim = chooseComputerAim(game);
    expect(aim.power).toBeGreaterThanOrEqual(0);
    expect(aim.power).toBeLessThan(POWERS.length);
    expect([-1, 1]).toContain(aim.direction);
    expect(aim.angle).toBeGreaterThan(0);
  });
});
