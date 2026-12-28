export const WIDTH = 960;
export const HEIGHT = 480;
export const CELL = 4;
export const COLS = WIDTH / CELL;
export const ROWS = HEIGHT / CELL;
export const GRAVITY = 260;
export const STEP = 1 / 60;
export const POST_SHOT_MOVE_TIME = 2;
export const GRENADE_FUSE_TIME = 5;

type Power = {
  readonly name: string;
  readonly damage: number;
  readonly radius: number;
  readonly speed: number;
  readonly color: string;
  readonly trajectory: "arc" | "straight";
  readonly ammo: number | null;
  readonly grenade?: boolean;
  readonly fragmentCount?: number;
  readonly fragmentPower?: number;
};

export const POWERS: readonly Power[] = [
  { name: "Grenade", damage: 42, radius: 45, speed: 1.2, color: "#ffe16b", trajectory: "arc", ammo: 5, grenade: true },
  { name: "Bomb", damage: 75, radius: 75, speed: 1, color: "#ff855e", trajectory: "arc", ammo: 2 },
  { name: "Pistol", damage: 18, radius: 15, speed: 1.4, color: "#61e5ff", trajectory: "straight", ammo: null },
  { name: "Shotgun", damage: 38, radius: 32, speed: 1.2, color: "#f88cdb", trajectory: "straight", ammo: 4 },
  { name: "Cannon", damage: 70, radius: 60, speed: 0.95, color: "#a894ff", trajectory: "straight", ammo: 2 },
  { name: "Armageddon", damage: 50, radius: 75, speed: 1.2, color: "#ff9b52", trajectory: "arc", ammo: 1, grenade: true,
    fragmentCount: 5, fragmentPower: 0 },
];

export type Mode = "computer" | "local";
export const MAPS = [
  { name: "Two islands", spawns: [75, 180, 345, 610, 760, 880] },
  { name: "Underground maze", spawns: [65, 155, 320, 605, 765, 895] },
  { name: "Sky terraces", spawns: [80, 165, 300, 650, 780, 885] },
  { name: "Mountain ridge", spawns: [75, 175, 340, 625, 775, 885] },
  { name: "Archipelago", spawns: [55, 125, 315, 645, 810, 905] },
] as const;
export type Wrigglit = { id: number; team: 0 | 1; x: number; y: number; hp: number; vy: number; dropUntil?: number; knockbackVx?: number };
export type Shot = { x: number; y: number; vx: number; vy: number; age: number; power: number; owner: number };
export type Burst = { x: number; y: number; radius: number; color: string; age: number };
export type Game = {
  mapIndex: number;
  terrain: Uint8Array;
  terrainVersion: number;
  wrigglits: Wrigglit[];
  ammo: [Array<number | null>, Array<number | null>];
  team: 0 | 1;
  active: number;
  last: [number, number];
  positionSkips: [number, number];
  phase: "ready" | "flight" | "burst" | "settle" | "over";
  shot: Shot | null;
  subShots: Shot[];
  burst: Burst | null;
  subBursts: Burst[];
  winner: 0 | 1 | null;
  mode: Mode;
  moveTimeRemaining: number;
};

function random(seed: number) {
  let value = seed >>> 0;
  return () => {
    value = (Math.imul(value, 1664525) + 1013904223) >>> 0;
    return value / 4294967296;
  };
}

type Land = readonly (readonly [x: number, surface: number])[];
type Float = readonly [center: number, y: number, radius: number, thickness: number];
type Tunnel = readonly [left: number, right: number, center: number, height: number, entrances: readonly number[]];
const LANDSCAPES: ReadonlyArray<{ land: readonly Land[]; floats: readonly Float[]; tunnels: readonly Tunnel[] }> = [
  {
    land: [[[0, 265], [100, 235], [230, 260], [365, 245], [435, 350]],
      [[520, 355], [600, 265], [730, 240], [850, 255], [960, 220]]],
    floats: [[480, 155, 95, 22], [310, 125, 60, 17], [680, 135, 55, 18]],
    tunnels: [[35, 400, 350, 27, [80, 350]], [565, 935, 350, 30, [610, 880]]],
  },
  {
    land: [[[0, 255], [140, 230], [300, 250], [470, 270]],
      [[485, 270], [650, 245], [800, 230], [960, 250]]],
    floats: [[260, 135, 85, 20], [510, 120, 70, 18], [765, 150, 90, 22]],
    tunnels: [[20, 450, 315, 24, [55, 220, 410]], [35, 435, 410, 28, [120, 345]],
      [500, 940, 320, 25, [550, 720, 900]], [505, 950, 415, 26, [600, 820]]],
  },
  {
    land: [[[0, 345], [120, 315], [230, 340], [390, 310]],
      [[570, 320], [690, 300], [810, 335], [960, 310]]],
    floats: [[95, 165, 85, 22], [300, 205, 95, 22], [480, 125, 85, 22],
      [660, 195, 92, 22], [865, 150, 88, 22]],
    tunnels: [[20, 370, 415, 24, [55, 335]], [590, 940, 405, 25, [620, 900]]],
  },
  {
    land: [[[0, 340], [90, 230], [175, 170], [260, 245], [425, 320]],
      [[530, 320], [640, 235], [760, 155], [860, 225], [960, 290]]],
    floats: [[350, 145, 65, 18], [480, 205, 75, 20], [905, 130, 48, 17]],
    tunnels: [[30, 395, 365, 26, [65, 345]], [110, 285, 275, 22, [130, 255]],
      [550, 940, 365, 26, [585, 900]], [675, 850, 255, 23, [690, 820]]],
  },
  {
    land: [[[0, 260], [90, 230], [180, 330]], [[240, 330], [310, 275], [400, 310]],
      [[535, 305], [640, 250], [710, 325]], [[780, 325], [865, 240], [960, 270]]],
    floats: [[205, 160, 70, 20], [470, 190, 85, 22], [745, 125, 78, 19]],
    tunnels: [[10, 165, 350, 22, [40, 135]], [250, 390, 395, 22, [270, 370]],
      [545, 700, 380, 23, [560, 685]], [790, 950, 350, 23, [805, 930]]],
  },
];

function surfaceAt(land: Land, x: number) {
  for (let i = 1; i < land.length; i++) {
    const [right, bottom] = land[i];
    const [left, top] = land[i - 1];
    if (x <= right) {
      const t = (x - left) / (right - left);
      const eased = (1 - Math.cos(t * Math.PI)) / 2;
      return top + (bottom - top) * eased;
    }
  }
  return land[land.length - 1][1];
}

export function createTerrain(seed: number, mapIndex = 0): Uint8Array {
  const phase = random(seed)() * Math.PI * 2;
  const layout = LANDSCAPES[((mapIndex % LANDSCAPES.length) + LANDSCAPES.length) % LANDSCAPES.length];
  const terrain = new Uint8Array(COLS * ROWS);
  for (let col = 0; col < COLS; col++) {
    const x = col * CELL;
    const land = layout.land.find(profile => x >= profile[0][0] && x < profile[profile.length - 1][0]);
    const surface = land ? surfaceAt(land, x) + 3 * Math.sin(x / 24 + phase) : HEIGHT + CELL;
    const floating = layout.floats.flatMap(([cx, cy, rx, ry]) => {
      const dx = (x - cx) / rx;
      if (Math.abs(dx) >= 1) return [];
      const taper = Math.sqrt(1 - dx * dx);
      return [{ top: cy - ry * taper, bottom: cy + ry * taper }];
    });
    const passages = layout.tunnels.flatMap(([left, right, center, height, entrances]) => {
      const dx = (2 * x - left - right) / (right - left);
      if (Math.abs(dx) >= 1) return [];
      const cy = center + 5 * Math.sin((x - left) / 45);
      const half = height * Math.min(1, 1.6 * Math.sqrt(1 - dx * dx));
      const shaft = entrances.some(entrance => Math.abs(x - entrance) < 20);
      return [{ top: shaft ? surface - CELL : cy - half, bottom: cy + half }];
    });
    for (let row = 0; row < ROWS; row++) {
      const y = row * CELL;
      const underground = y >= surface && !passages.some(passage => y >= passage.top && y < passage.bottom);
      if (underground || floating.some(island => y >= island.top && y < island.bottom)) {
        terrain[row * COLS + col] = 1;
      }
    }
  }
  return terrain;
}

export function solid(terrain: Uint8Array, x: number, y: number) {
  const col = Math.floor(x / CELL);
  const row = Math.floor(y / CELL);
  return col >= 0 && col < COLS && row >= 0 && row < ROWS
    && terrain[row * COLS + col] === 1;
}

export function groundBelow(terrain: Uint8Array, x: number, y: number) {
  for (let row = Math.max(0, Math.ceil(y / CELL)); row < ROWS; row++) {
    if (solid(terrain, x, row * CELL + 0.1)) return row * CELL;
  }
  return HEIGHT + 30;
}

const WORM_HEIGHT = 28;
const WORM_SPACING = 20;
const FIELD_EDGE_MARGIN = 16;

function supportBelow(game: Game, wrigglit: Wrigglit, x: number, y: number) {
  let floor = groundBelow(game.terrain, x, y);
  for (const other of game.wrigglits) {
    if (other.id === wrigglit.id || other.hp <= 0 || Math.abs(other.x - x) >= WORM_SPACING) continue;
    const top = other.y - WORM_HEIGHT;
    if (top >= y - 0.01) floor = Math.min(floor, top);
  }
  return floor;
}

function overlapsWrigglit(game: Game, wrigglit: Wrigglit, x: number, y: number) {
  return game.wrigglits.some(other => other.id !== wrigglit.id && other.hp > 0
    && Math.abs(other.x - x) < WORM_SPACING
    && y > other.y - WORM_HEIGHT && y - WORM_HEIGHT < other.y);
}

export function isGrounded(game: Game, wrigglit: Wrigglit) {
  return wrigglit.dropUntil === undefined && wrigglit.knockbackVx === undefined && wrigglit.vy === 0
    && Math.abs(supportBelow(game, wrigglit, wrigglit.x, wrigglit.y) - wrigglit.y) < 0.01;
}

export function canMoveActive(game: Game) {
  return game.wrigglits[game.active].hp > 0 &&
    (game.phase === "ready" || (game.phase !== "over" && game.moveTimeRemaining > 0));
}

export function moveActive(game: Game, direction: number, jump: boolean, drop: boolean, dt: number) {
  if (!canMoveActive(game)) return false;
  const wrigglit = game.wrigglits[game.active];
  if (wrigglit.hp <= 0 || wrigglit.knockbackVx !== undefined) return false;
  const grounded = isGrounded(game, wrigglit);
  let changed = false;
  if (drop && grounded && solid(game.terrain, wrigglit.x, wrigglit.y + 0.1)) {
    let bottom = wrigglit.y;
    while (bottom < HEIGHT && solid(game.terrain, wrigglit.x, bottom + 0.1)) bottom += CELL;
    if (bottom - wrigglit.y <= 140 && bottom < HEIGHT) {
      wrigglit.dropUntil = bottom;
      wrigglit.vy = 30;
      changed = true;
    }
  } else if (jump && grounded) {
    wrigglit.vy = -185;
    changed = true;
  }
  if (direction && wrigglit.dropUntil === undefined) {
    const x = Math.max(FIELD_EDGE_MARGIN, Math.min(WIDTH - FIELD_EDGE_MARGIN,
      wrigglit.x + Math.sign(direction) * 95 * dt));
    const stepFloor = supportBelow(game, wrigglit, x, wrigglit.y - 8);
    const y = grounded && !jump && stepFloor <= wrigglit.y + 8 ? stepFloor : wrigglit.y;
    if (!solid(game.terrain, x, y - 8) && !solid(game.terrain, x, y - 22)
      && !overlapsWrigglit(game, wrigglit, x, y)) {
      wrigglit.x = x;
      wrigglit.y = y;
      changed = true;
    }
  }
  if (wrigglit.dropUntil !== undefined) {
    wrigglit.vy += GRAVITY * dt;
    wrigglit.y += wrigglit.vy * dt;
    if (wrigglit.y >= wrigglit.dropUntil) delete wrigglit.dropUntil;
    changed = true;
  } else {
    const floor = supportBelow(game, wrigglit, wrigglit.x, wrigglit.y);
    if (wrigglit.vy !== 0 || floor > wrigglit.y + 0.01) {
      wrigglit.vy += GRAVITY * dt;
      const nextY = wrigglit.y + wrigglit.vy * dt;
      if (wrigglit.vy < 0 && solid(game.terrain, wrigglit.x, nextY - 26)) {
        wrigglit.vy = 0;
      } else if (wrigglit.vy >= 0 && nextY >= floor) {
        wrigglit.y = floor;
        wrigglit.vy = 0;
      } else {
        wrigglit.y = nextY;
      }
      changed = true;
    }
  }
  if (wrigglit.y >= HEIGHT) {
    wrigglit.hp = 0;
    if (game.phase === "ready") finishTurn(game);
    return true;
  }
  return changed;
}

// Terrain navigation only. The walk does not depend on the other team's positions.
export function stepComputerWalk(game: Game, direction: number, dt: number) {
  if (game.phase !== "ready") return false;
  const character = game.wrigglits[game.active];
  const nextX = character.x + Math.sign(direction) * 12;
  if (nextX < FIELD_EDGE_MARGIN || nextX > WIDTH - FIELD_EDGE_MARGIN) return false;
  const floor = groundBelow(game.terrain, nextX, character.y - 8);
  if (floor > character.y + 40) return false;
  const blocked = solid(game.terrain, nextX, character.y - 8)
    || solid(game.terrain, nextX, character.y - 22)
    || overlapsWrigglit(game, character, nextX, character.y);
  moveActive(game, direction, blocked && isGrounded(game, character), false, dt);
  return true;
}

export function chooseComputerWalk(game: Game) {
  const character = game.wrigglits[game.active];
  const candidates = [-1, 1].map(direction => {
    const preview: Game = { ...game, wrigglits: game.wrigglits.map(w => ({ ...w })) };
    for (let i = 0; i < 65; i++) {
      if (!stepComputerWalk(preview, direction, STEP)) break;
    }
    const result = preview.wrigglits[preview.active];
    return { direction, distance: Math.abs(result.x - character.x) };
  });
  candidates.sort((a, b) => b.distance - a.distance ||
    ((character.id + Math.floor(character.x)) % 2 ? b.direction - a.direction : a.direction - b.direction));
  return candidates[0].distance >= 12 ? candidates[0] : { direction: 0, distance: 0 };
}

export function createGame(mode: Mode, seed = Date.now(), mapIndex = 0): Game {
  const index = ((mapIndex % MAPS.length) + MAPS.length) % MAPS.length;
  const terrain = createTerrain(seed, index);
  const wrigglits: Wrigglit[] = MAPS[index].spawns.map((x, id) => ({
    id, team: id < 3 ? 0 : 1, x, y: groundBelow(terrain, x, 0), hp: 100, vy: 0,
  }));
  const ammo = () => POWERS.map(power => power.ammo);
  return { mapIndex: index, terrain, terrainVersion: 0, wrigglits, ammo: [ammo(), ammo()], team: 0, active: 0, last: [0, 2], positionSkips: [3, 3],
    phase: "ready", shot: null, subShots: [], burst: null, subBursts: [], winner: null, mode, moveTimeRemaining: 0 };
}

export function makeShot(wrigglit: Wrigglit, power: number, angle: number, direction: number, strength: number): Shot {
  const radians = angle * Math.PI / 180;
  const speed = (180 + strength * 3.8) * POWERS[power].speed;
  return { x: wrigglit.x + direction * 15, y: wrigglit.y - 20,
    vx: direction * Math.cos(radians) * speed, vy: -Math.sin(radians) * speed,
    age: 0, power, owner: wrigglit.id };
}

// Shared by live flight and the computer's trajectory preview.
export function advanceShot(game: Game, shot: Shot, dt: number): "flying" | "impact" | "lost" {
  const power = POWERS[shot.power];
  const arc = power.trajectory === "arc";
  const steps = Math.max(1, Math.ceil((Math.hypot(shot.vx, shot.vy) + GRAVITY * dt) * dt / 3));
  const step = dt / steps;
  for (let i = 0; i < steps; i++) {
    shot.age += step;
    if (power.grenade && shot.age >= GRENADE_FUSE_TIME - 1e-9) return "impact";
    const previousX = shot.x;
    const previousY = shot.y;
    if (arc) shot.vy += GRAVITY * step;
    shot.x += shot.vx * step;
    shot.y += shot.vy * step;
    if (shot.x < 0 || shot.x >= WIDTH || shot.y >= HEIGHT || shot.age > 12
      || (!arc && shot.y < -40)) return "lost";
    const terrainHit = solid(game.terrain, shot.x, shot.y);
    const characterHit = game.wrigglits.find(w => w.hp > 0 && (w.id !== shot.owner || shot.age > 0.22)
      && Math.hypot(w.x - shot.x, w.y - 13 - shot.y) < 14);
    if (terrainHit || characterHit) {
      if (!power.grenade) return "impact";
      const nextX = shot.x;
      const nextY = shot.y;
      shot.x = previousX;
      shot.y = previousY;
      if (terrainHit) {
        const hitX = solid(game.terrain, nextX, previousY);
        const hitY = solid(game.terrain, previousX, nextY);
        if (hitX || !hitY) shot.vx *= -0.5;
        if (hitY || !hitX) {
          shot.vy = Math.abs(shot.vy) < 25 ? 0 : -shot.vy * 0.5;
          shot.vx *= 0.78;
        }
        if (!hitX && !solid(game.terrain, nextX, previousY)) shot.x = nextX;
      } else if (characterHit) {
        const dx = shot.x - characterHit.x;
        const dy = shot.y - (characterHit.y - 13);
        const length = Math.hypot(dx, dy) || 1;
        const nx = dx / length;
        const ny = dy / length;
        const toward = shot.vx * nx + shot.vy * ny;
        if (toward < 0) {
          shot.vx = (shot.vx - 1.5 * toward * nx) * 0.85;
          shot.vy = (shot.vy - 1.5 * toward * ny) * 0.85;
        } else {
          shot.vx *= -0.5;
          shot.vy *= -0.5;
        }
      }
    }
  }
  return "flying";
}

export function damageAt(wrigglit: Wrigglit, x: number, y: number, power: number) {
  const effect = POWERS[power];
  const distance = Math.hypot(wrigglit.x - x, wrigglit.y - 13 - y);
  return distance >= effect.radius ? 0 : Math.round(effect.damage * (1 - distance / effect.radius));
}

function advanceKnockback(game: Game, wrigglit: Wrigglit, dt: number) {
  const vx = wrigglit.knockbackVx;
  if (vx === undefined) return false;
  const x = Math.max(FIELD_EDGE_MARGIN, Math.min(WIDTH - FIELD_EDGE_MARGIN, wrigglit.x + vx * dt));
  if (solid(game.terrain, x, wrigglit.y - 8) || solid(game.terrain, x, wrigglit.y - 22)
    || overlapsWrigglit(game, wrigglit, x, wrigglit.y)) {
    wrigglit.knockbackVx = 0;
  } else {
    wrigglit.x = x;
    wrigglit.knockbackVx = vx * Math.pow(0.8, dt);
  }
  wrigglit.vy += GRAVITY * dt;
  const nextY = wrigglit.y + wrigglit.vy * dt;
  const floor = supportBelow(game, wrigglit, wrigglit.x, wrigglit.y);
  if (wrigglit.vy < 0 && solid(game.terrain, wrigglit.x, nextY - 26)) {
    wrigglit.vy = 0;
  } else if (wrigglit.vy >= 0 && nextY >= floor) {
    wrigglit.y = floor;
    wrigglit.vy = 0;
    delete wrigglit.knockbackVx;
  } else {
    wrigglit.y = nextY;
  }
  if (wrigglit.y >= HEIGHT) {
    wrigglit.hp = 0;
    delete wrigglit.knockbackVx;
  }
  return wrigglit.knockbackVx === undefined;
}

export function hasPassiveMotion(game: Game) {
  return game.phase !== "over" && game.wrigglits.some(w => w.hp > 0 &&
    (w.knockbackVx !== undefined || (w.id !== game.active && !isGrounded(game, w))));
}

function advancePassiveGravity(game: Game, wrigglit: Wrigglit, dt: number) {
  if (wrigglit.hp <= 0 || wrigglit.knockbackVx !== undefined) return false;
  const floor = supportBelow(game, wrigglit, wrigglit.x, wrigglit.y);
  if (wrigglit.vy === 0 && floor <= wrigglit.y + 0.01) return false;
  wrigglit.vy += GRAVITY * dt;
  const nextY = wrigglit.y + wrigglit.vy * dt;
  if (wrigglit.vy < 0 && solid(game.terrain, wrigglit.x, nextY - 26)) {
    wrigglit.vy = 0;
  } else if (wrigglit.vy >= 0 && nextY >= floor) {
    wrigglit.y = floor;
    wrigglit.vy = 0;
  } else {
    wrigglit.y = nextY;
  }
  if (wrigglit.y >= HEIGHT) {
    wrigglit.hp = 0;
    return true;
  }
  return false;
}

function applyExplosion(game: Game, shot: Shot) {
  const effect = POWERS[shot.power];
  const radius = effect.radius;
  for (let row = Math.max(0, Math.floor((shot.y - radius) / CELL)); row < Math.min(ROWS, Math.ceil((shot.y + radius) / CELL)); row++) {
    for (let col = Math.max(0, Math.floor((shot.x - radius) / CELL)); col < Math.min(COLS, Math.ceil((shot.x + radius) / CELL)); col++) {
      if (Math.hypot(col * CELL + CELL / 2 - shot.x, row * CELL + CELL / 2 - shot.y) < radius) {
        game.terrain[row * COLS + col] = 0;
      }
    }
  }
  game.terrainVersion++;
  for (const wrigglit of game.wrigglits) {
    if (wrigglit.hp <= 0) continue;
    wrigglit.hp = Math.max(0, wrigglit.hp - damageAt(wrigglit, shot.x, shot.y, shot.power));
    const dx = wrigglit.x - shot.x;
    const dy = wrigglit.y - 13 - shot.y;
    const distance = Math.hypot(dx, dy);
    if (wrigglit.hp > 0 && distance < radius) {
      const strength = 240 * (1 - distance / radius);
      const horizontal = distance < 0.01 ? (wrigglit.id % 2 ? 1 : -1) : dx / distance;
      const vertical = (distance < 0.01 ? 0 : dy / distance) - 0.65;
      const length = Math.hypot(horizontal, vertical);
      wrigglit.knockbackVx = strength * horizontal / length;
      wrigglit.vy = strength * vertical / length;
      delete wrigglit.dropUntil;
    }
  }
  return { x: shot.x, y: shot.y, radius, color: effect.color, age: 0 };
}

function createFragments(shot: Shot, count: number, power: number) {
  const direction = Math.atan2(shot.vy, shot.vx);
  const speed = 210;
  return Array.from({ length: count }, (_, index) => {
    const angle = direction + (index - (count - 1) / 2) * 0.38;
    return {
      x: shot.x, y: shot.y, vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 75, age: 0, power, owner: shot.owner,
    };
  });
}

export function applyImpact(game: Game, shot: Shot) {
  const effect = POWERS[shot.power];
  game.burst = applyExplosion(game, shot);
  if (effect.fragmentCount !== undefined && effect.fragmentPower !== undefined) {
    game.subShots = createFragments(shot, effect.fragmentCount, effect.fragmentPower);
    game.phase = "flight";
  } else {
    game.phase = "burst";
  }
}

function advanceBursts(game: Game, dt: number) {
  if (game.burst) {
    game.burst.age += dt;
    if (game.burst.age >= 0.65) game.burst = null;
  }
  for (const burst of game.subBursts) burst.age += dt;
  game.subBursts = game.subBursts.filter(burst => burst.age < 0.65);
}

export function canSkipPosition(game: Game) {
  return game.phase === "ready" && game.positionSkips[game.team] > 0 &&
    game.wrigglits.some(w => w.team === game.team && w.hp > 0 && w.id !== game.active);
}

export function skipPosition(game: Game) {
  if (!canSkipPosition(game)) return false;
  const candidates = game.wrigglits.filter(w => w.team === game.team && w.hp > 0 && w.id !== game.active);
  const next = candidates.find(w => w.id > game.active) ?? candidates[0];
  game.positionSkips[game.team]--;
  game.active = next.id;
  game.last[game.team] = next.id;
  return true;
}

export function finishTurn(game: Game) {
  game.moveTimeRemaining = 0;
  const alive = ([0, 1] as const).map(team => game.wrigglits.filter(w => w.team === team && w.hp > 0));
  if (!alive[0].length || !alive[1].length) {
    game.winner = alive[0].length ? 0 : alive[1].length ? 1 : null;
    game.phase = "over";
    return;
  }
  game.team = game.team === 0 ? 1 : 0;
  const candidates = alive[game.team];
  const next = candidates.find(w => w.id > game.last[game.team]) ?? candidates[0];
  game.active = next.id;
  game.last[game.team] = next.id;
  game.phase = "ready";
}

export function updateGame(game: Game, dt: number): boolean {
  let knockbackEnded = false;
  let passiveDeath = false;
  for (const wrigglit of game.wrigglits) {
    if (wrigglit.hp > 0 && wrigglit.knockbackVx !== undefined && advanceKnockback(game, wrigglit, dt)) {
      knockbackEnded = true;
    } else if (game.phase !== "over" && wrigglit.id !== game.active && wrigglit.hp > 0) {
      if (advancePassiveGravity(game, wrigglit, dt)) passiveDeath = true;
    }
  }
  if (passiveDeath && game.phase === "ready" && ([0, 1] as const).some(team =>
    !game.wrigglits.some(w => w.team === team && w.hp > 0))) {
    finishTurn(game);
    return true;
  }
  const couldMove = canMoveActive(game);
  if (game.moveTimeRemaining > 0) game.moveTimeRemaining = Math.max(0, game.moveTimeRemaining - dt);
  if (game.moveTimeRemaining < 1e-9) game.moveTimeRemaining = 0;
  const movementEnded = couldMove && !canMoveActive(game);
  if (game.phase === "flight") {
    if (game.shot) {
      const result = advanceShot(game, game.shot, dt);
      if (result !== "flying") {
        if (result === "impact") applyImpact(game, game.shot);
        else game.phase = "settle";
        game.shot = null;
        return true;
      }
    }
    let fragmentChanged = false;
    const flying: Shot[] = [];
    for (const shot of game.subShots) {
      const result = advanceShot(game, shot, dt);
      if (result === "flying") {
        flying.push(shot);
      } else {
        fragmentChanged = true;
        if (result === "impact") game.subBursts.push(applyExplosion(game, shot));
      }
    }
    game.subShots = flying;
    advanceBursts(game, dt);
    if (!game.shot && !game.subShots.length) {
      game.phase = game.burst || game.subBursts.length ? "burst" : "settle";
      return true;
    }
    if (fragmentChanged) return true;
  } else if (game.phase === "burst") {
    advanceBursts(game, dt);
    if (!game.burst && !game.subBursts.length) {
      game.phase = "settle";
      return true;
    }
  } else if (game.phase === "settle") {
    let falling = false;
    for (const wrigglit of game.wrigglits) {
      if (wrigglit.hp <= 0) continue;
      if (wrigglit.knockbackVx !== undefined) {
        falling = true;
        continue;
      }
      if (wrigglit.id === game.active && game.moveTimeRemaining > 0) continue;
      if (wrigglit.id === game.active) advancePassiveGravity(game, wrigglit, dt);
      if (wrigglit.hp > 0 && !isGrounded(game, wrigglit)) falling = true;
    }
    if (!falling && game.moveTimeRemaining <= 0) {
      finishTurn(game);
      return true;
    }
  }
  return movementEnded || knockbackEnded || passiveDeath;
}

export type Aim = { power: number; angle: number; direction: number; strength: number };

export function nextStrength(strength: number) {
  return strength >= 100 ? 20 : Math.min(100, strength + 10);
}

// Screen angles increase clockwise from the right.
export function aimRotation(aim: Aim) {
  return ((aim.direction > 0 ? -aim.angle : 180 + aim.angle) % 360 + 360) % 360;
}

export function rotateAim(aim: Aim, degrees: number): Aim {
  const rotation = (aimRotation(aim) + degrees) * Math.PI / 180;
  const x = Math.cos(rotation);
  const y = Math.sin(rotation);
  return { ...aim, direction: x >= 0 ? 1 : -1,
    angle: Math.round(Math.atan2(-y, Math.abs(x)) * 180 / Math.PI) };
}

export function hasAmmo(game: Game, power: number, team: 0 | 1 = game.team) {
  if (!Number.isInteger(power) || power < 0 || power >= POWERS.length) return false;
  const count = game.ammo[team][power];
  return count === null || count > 0;
}

export function fireShot(game: Game, aim: Aim) {
  const wrigglit = game.wrigglits[game.active];
  if (game.phase !== "ready" || !isGrounded(game, wrigglit) || !hasAmmo(game, aim.power)) return false;
  const count = game.ammo[game.team][aim.power];
  if (count !== null) game.ammo[game.team][aim.power] = count - 1;
  game.shot = makeShot(wrigglit, aim.power, aim.angle, aim.direction, aim.strength);
  game.moveTimeRemaining = POST_SHOT_MOVE_TIME;
  game.phase = "flight";
  return true;
}

export function chooseComputerAim(game: Game): Aim {
  const wrigglit = game.wrigglits[game.active];
  let best: Aim = { power: 2, angle: 45, direction: -1, strength: 65 };
  let bestScore = -Infinity;
  for (let power = 0; power < POWERS.length; power++) {
    if (!hasAmmo(game, power)) continue;
    for (const direction of [-1, 1]) {
      const angles = POWERS[power].trajectory === "arc" ? [15, 30, 45, 60, 75] : [-45, -25, -10, 0, 15, 30, 45, 60, 75];
      for (const angle of angles) {
        for (const strength of [40, 65, 90]) {
          const shot = makeShot(wrigglit, power, angle, direction, strength);
          let result: ReturnType<typeof advanceShot> = "flying";
          while (result === "flying") result = advanceShot(game, shot, STEP);
          const score = result === "impact"
            ? game.wrigglits.filter(w => w.hp > 0).reduce((sum, w) =>
              sum + Math.min(w.hp, damageAt(w, shot.x, shot.y, power)) * (w.team === wrigglit.team ? -1.3 : 1), 0)
            : -10;
          if (score > bestScore) {
            bestScore = score;
            best = { power, angle, direction, strength };
          }
        }
      }
    }
  }
  return best;
}
