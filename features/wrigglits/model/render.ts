import { advanceShot, CELL, COLS, HEIGHT, makeShot, POWERS, ROWS, STEP, WIDTH } from "./game";
import type { Aim, Burst, Game, Wrigglit } from "./game";

function hash(x: number, y: number) {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return n - Math.floor(n);
}

export const TEAM_COLORS = ["#ffb05d", "#71d9ff"] as const;
export const NAMES = ["Peach", "Pip", "Mochi", "Bubbles", "Bolt", "Nori"];

export function makeBackground() {
  const canvas = document.createElement("canvas");
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const ctx = canvas.getContext("2d")!;
  const sky = ctx.createLinearGradient(0, 0, 0, HEIGHT);
  sky.addColorStop(0, "#101833");
  sky.addColorStop(0.6, "#35496c");
  sky.addColorStop(1, "#73939b");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  for (let i = 0; i < 95; i++) {
    const x = hash(i, 2) * WIDTH;
    const y = hash(i, 3) * 245;
    ctx.fillStyle = `rgba(221,237,255,${0.2 + hash(i, 4) * 0.55})`;
    ctx.beginPath();
    ctx.arc(x, y, 0.6 + hash(i, 5) * 1.2, 0, Math.PI * 2);
    ctx.fill();
  }
  const moon = ctx.createRadialGradient(755, 73, 5, 755, 73, 47);
  moon.addColorStop(0, "#f7eac0");
  moon.addColorStop(0.65, "#d4d3b6");
  moon.addColorStop(0.68, "rgba(210,219,220,.18)");
  moon.addColorStop(1, "rgba(210,219,220,0)");
  ctx.fillStyle = moon;
  ctx.fillRect(705, 23, 100, 100);
  for (let layer = 0; layer < 3; layer++) {
    ctx.beginPath();
    ctx.moveTo(0, HEIGHT);
    for (let x = 0; x <= WIDTH; x += 6) {
      const y = 220 + layer * 30 + 19 * Math.sin(x / (65 + layer * 20) + layer * 2)
        + 12 * Math.cos(x / 39 + layer);
      ctx.lineTo(x, y);
    }
    ctx.lineTo(WIDTH, HEIGHT);
    ctx.closePath();
    ctx.fillStyle = ["#29395a", "#30465d", "#3c565c"][layer];
    ctx.fill();
  }
  return canvas;
}

export function makeTerrainImage(game: Game) {
  const textureScale = 2;
  const textureCols = WIDTH / textureScale;
  const textureRows = HEIGHT / textureScale;
  const texture = document.createElement("canvas");
  texture.width = textureCols;
  texture.height = textureRows;
  const textureCtx = texture.getContext("2d")!;
  const image = textureCtx.createImageData(textureCols, textureRows);
  const tops = new Int16Array(COLS).fill(-1);
  const cellPixels = CELL / textureScale;
  for (let y = 0; y < textureRows; y++) {
    const cellY = Math.floor(y / cellPixels);
    for (let x = 0; x < textureCols; x++) {
      const cellX = Math.floor(x / cellPixels);
      const cell = cellY * COLS + cellX;
      if (!game.terrain[cell]) continue;
      if (tops[cellX] < 0) tops[cellX] = cellY;
      let depth = 0;
      while (depth < 4 && cellY - depth > 0 && game.terrain[(cellY - depth - 1) * COLS + cellX]) depth++;
      const side = cellX === 0 || cellX === COLS - 1 || !game.terrain[cell - 1] || !game.terrain[cell + 1];
      const noise = (hash(x, y) - 0.5) * 17;
      const vein = Math.sin(x * 0.105 + y * 0.31) * 10 + Math.cos(x * 0.045 - y * 0.16) * 8;
      const shade = side ? -12 : 0;
      const base = depth === 0 ? [128, 190, 73] : depth === 1 ? [83, 133, 48]
        : depth === 2 ? [105, 99, 43] : [127 + vein, 79 + vein * 0.7, 43 + vein * 0.4];
      image.data.set([base[0] + noise + shade, base[1] + noise + shade, base[2] + noise + shade, 255],
        (y * textureCols + x) * 4);
    }
  }
  textureCtx.putImageData(image, 0, 0);

  // Cache the detailed terrain at display resolution until the terrain changes.
  const canvas = document.createElement("canvas");
  canvas.width = WIDTH * 2;
  canvas.height = HEIGHT * 2;
  const ctx = canvas.getContext("2d")!;
  ctx.scale(2, 2);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(texture, 0, 0, WIDTH, HEIGHT);
  ctx.globalCompositeOperation = "source-atop";
  ctx.lineCap = "round";

  // Wavy sediment layers and small angular stones.
  for (let layer = 0; layer < 12; layer++) {
    const y = 190 + layer * 27;
    ctx.beginPath();
    for (let x = 0; x <= WIDTH; x += 8) {
      const yy = y + 9 * Math.sin(x / 67 + layer * 1.8) + 4 * Math.sin(x / 27 + layer);
      if (x === 0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
    }
    ctx.strokeStyle = layer % 2 ? "rgba(63,38,26,.30)" : "rgba(204,139,77,.30)";
    ctx.lineWidth = 1 + hash(layer, 31) * 1.5;
    ctx.stroke();
  }
  for (let i = 0; i < 900; i++) {
    const x = hash(i, 42) * WIDTH;
    const y = 110 + hash(i, 43) * (HEIGHT - 110);
    const w = 0.8 + hash(i, 44) * 2.4;
    const h = w * (0.35 + hash(i, 45) * 0.4);
    ctx.beginPath();
    ctx.moveTo(x - w, y);
    ctx.lineTo(x - w * 0.4, y - h);
    ctx.lineTo(x + w * 0.6, y - h * 0.8);
    ctx.lineTo(x + w, y + h * 0.3);
    ctx.lineTo(x, y + h);
    ctx.closePath();
    ctx.fillStyle = i % 3 ? "rgba(70,43,29,.36)" : "rgba(190,132,82,.45)";
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x - w * 0.5, y - h * 0.55);
    ctx.lineTo(x + w * 0.5, y - h * 0.65);
    ctx.strokeStyle = "rgba(220,163,98,.32)";
    ctx.lineWidth = 0.5;
    ctx.stroke();
  }
  ctx.globalCompositeOperation = "source-over";

  // Grass grows on upward-facing cells, including exposed crater floors.
  for (let col = 0; col < COLS; col++) {
    for (let row = 1; row < ROWS; row++) {
      const i = row * COLS + col;
      if (!game.terrain[i] || game.terrain[i - COLS] || hash(col, row) < 0.23) continue;
      const x = col * CELL + 2;
      const y = row * CELL + 1;
      const outdoor = tops[col] === row;
      for (let blade = -1; blade <= 1; blade++) {
        const height = (outdoor ? 5 : 3) + hash(col + blade * 7, row + 12) * (outdoor ? 7 : 3);
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.quadraticCurveTo(x + blade * 2, y - height * 0.65, x + blade * 4 + 1, y - height);
        ctx.strokeStyle = blade === 0 ? "#a0cf58" : blade < 0 ? "#5b9b38" : "#78b543";
        ctx.lineWidth = 0.8;
        ctx.stroke();
      }
    }
  }
  // Shrubs are anchored to the highest remaining surface at each position.
  for (let x = 24, index = 0; x < WIDTH - 16; x += 64 + hash(index++, 67) * 45) {
    const col = Math.floor(x / CELL);
    const row = tops[col];
    if (row < 0 || row < 8) continue;
    const neighbors = [Math.max(0, col - 2), Math.min(COLS - 1, col + 2)];
    if (neighbors.some(c => tops[c] < 0 || Math.abs(tops[c] - row) > 2)) continue;
    const y = row * CELL + 2;
    const size = 0.75 + hash(index, 68) * 0.5;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(size, size);
    ctx.strokeStyle = "#5a6132";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-5, -10);
    ctx.moveTo(0, 0);
    ctx.lineTo(6, -11);
    ctx.stroke();
    for (const [dx, dy, radius] of [[-9, -9, 7], [8, -10, 8], [-3, -15, 9], [3, -12, 8]]) {
      ctx.beginPath();
      ctx.ellipse(dx, dy, radius, radius * 0.75, 0, 0, Math.PI * 2);
      ctx.fillStyle = dy < -13 ? "#559b39" : "#347b34";
      ctx.fill();
    }
    for (let dot = 0; dot < 8; dot++) {
      const dx = (hash(index + dot, 71) - 0.5) * 23;
      const dy = -10 - hash(index + dot, 72) * 9;
      ctx.beginPath();
      ctx.ellipse(dx, dy, 2.4, 1.3, -0.4, 0, Math.PI * 2);
      ctx.fillStyle = dot % 3 ? "#75b84a" : "#a1cc60";
      ctx.fill();
    }
    ctx.restore();
  }
  return canvas;
}

function drawWrigglit(ctx: CanvasRenderingContext2D, wrigglit: Wrigglit, active: boolean) {
  const color = TEAM_COLORS[wrigglit.team];
  const x = wrigglit.x;
  const y = wrigglit.y;
  ctx.save();
  ctx.translate(x, y);
  if (active) {
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 0, 17, 4, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  const limb = wrigglit.team === 0 ? "#f7977e" : "#cf9fb9";
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  // Short arms sit behind the body, with small rounded hands.
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(side * 7, -15);
    ctx.quadraticCurveTo(side * 15, -14, side * 16, -9);
    ctx.strokeStyle = "#593e48";
    ctx.lineWidth = 2.4;
    ctx.stroke();
    ctx.strokeStyle = limb;
    ctx.lineWidth = 1.3;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(side * 16, -8, 1.8, 0, Math.PI * 2);
    ctx.fillStyle = limb;
    ctx.fill();
    ctx.strokeStyle = "#593e48";
    ctx.lineWidth = 0.7;
    ctx.stroke();
  }
  const body = ctx.createLinearGradient(-10, -25, 12, 0);
  body.addColorStop(0, "#ffd6b6");
  body.addColorStop(0.55, wrigglit.team === 0 ? "#f7977e" : "#cf9fb9");
  body.addColorStop(1, wrigglit.team === 0 ? "#b95851" : "#855e9a");
  ctx.fillStyle = body;
  ctx.strokeStyle = "#593e48";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-13, -2);
  ctx.quadraticCurveTo(-15, -8, -7, -10);
  ctx.quadraticCurveTo(-13, -27, -2, -30);
  ctx.quadraticCurveTo(11, -32, 11, -19);
  ctx.quadraticCurveTo(7, -9, 15, -5);
  ctx.quadraticCurveTo(19, 1, 6, 1);
  ctx.lineTo(-9, 1);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Tiny feet remain visible at the base of the body.
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(side * 12, -1, 3.2, 1.7, 0, 0, Math.PI * 2);
    ctx.fillStyle = limb;
    ctx.fill();
    ctx.strokeStyle = "#593e48";
    ctx.lineWidth = 0.7;
    ctx.stroke();
  }
  for (const eyeX of [-3, 4]) {
    ctx.fillStyle = "#fff6e9";
    ctx.beginPath();
    ctx.ellipse(eyeX, -21, 3.8, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#30283a";
    ctx.beginPath();
    ctx.arc(eyeX + 1, -20, 1.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = "#773d4b";
  ctx.beginPath();
  ctx.arc(3, -14, 3, 0.1, Math.PI * 0.85);
  ctx.stroke();
  ctx.font = "bold 11px Arial";
  ctx.textAlign = "center";
  const label = `${NAMES[wrigglit.id]} · ${wrigglit.hp}`;
  const width = ctx.measureText(label).width + 10;
  ctx.fillStyle = "rgba(13,20,37,.85)";
  ctx.beginPath();
  ctx.roundRect(-width / 2, -48, width, 17, 4);
  ctx.fill();
  ctx.fillStyle = color;
  ctx.fillText(label, 0, -36);
  ctx.restore();
}

function drawShadedSphere(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number,
  colors: readonly [string, string, string]) {
  const gradient = ctx.createRadialGradient(x - radius * 0.35, y - radius * 0.4, 0.5,
    x, y, radius * 1.2);
  gradient.addColorStop(0, colors[0]);
  gradient.addColorStop(0.55, colors[1]);
  gradient.addColorStop(1, colors[2]);
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x - radius * 0.35, y - radius * 0.4, Math.max(0.7, radius * 0.16), 0, Math.PI * 2);
  ctx.fillStyle = "rgba(255,255,255,.78)";
  ctx.fill();
}

export function drawProjectile(ctx: CanvasRenderingContext2D, shot: NonNullable<Game["shot"]>, scale = 1) {
  ctx.save();
  ctx.translate(shot.x, shot.y);
  ctx.rotate(Math.atan2(shot.vy, shot.vx));
  ctx.scale(scale, scale);
  ctx.shadowColor = POWERS[shot.power].color;
  ctx.shadowBlur = 10;

  switch (shot.power) {
    case 0: {
      const body = ctx.createLinearGradient(-7, -5, 6, 5);
      body.addColorStop(0, "#a9b66d");
      body.addColorStop(0.45, "#66743e");
      body.addColorStop(1, "#303b24");
      ctx.fillStyle = body;
      ctx.beginPath();
      ctx.roundRect(-7, -5, 13, 10, 4);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = "#303b24";
      ctx.lineWidth = 1.2;
      for (const x of [-3, 0, 3]) {
        ctx.beginPath();
        ctx.moveTo(x, -4);
        ctx.lineTo(x, 4);
        ctx.stroke();
      }
      ctx.fillStyle = "#758247";
      ctx.fillRect(-1, -8, 5, 3);
      ctx.strokeStyle = "#c7c7a0";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(3, -7);
      ctx.lineTo(7, -9);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(7, -9, 2, 0, Math.PI * 2);
      ctx.stroke();
      break;
    }
    case 1: {
      drawShadedSphere(ctx, 0, 0, 7, ["#ffb27b", "#9b4b37", "#45252a"]);
      ctx.shadowBlur = 0;
      ctx.strokeStyle = "#d7a060";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-3, -6);
      ctx.lineTo(-5, -9);
      ctx.lineTo(-8, -10);
      ctx.stroke();
      ctx.fillStyle = "#ffe27a";
      ctx.beginPath();
      ctx.moveTo(-8, -9);
      ctx.quadraticCurveTo(-13, -13, -10, -16);
      ctx.quadraticCurveTo(-9, -13, -6, -12);
      ctx.quadraticCurveTo(-5, -9, -8, -9);
      ctx.fill();
      break;
    }
    case 2: {
      const brass = ctx.createLinearGradient(0, -3, 0, 3);
      brass.addColorStop(0, "#fff0a1");
      brass.addColorStop(0.38, "#d9a43e");
      brass.addColorStop(1, "#80511e");
      ctx.fillStyle = brass;
      ctx.beginPath();
      ctx.moveTo(-9, -2.7);
      ctx.lineTo(3, -2.7);
      ctx.lineTo(8, 0);
      ctx.lineTo(3, 2.7);
      ctx.lineTo(-9, 2.7);
      ctx.closePath();
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = "#70481d";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(-5, -2.5);
      ctx.lineTo(-5, 2.5);
      ctx.stroke();
      break;
    }
    case 3: {
      for (const [x, y, radius] of [[4, 0, 2.6], [0, -4, 2], [0, 4, 2], [-4, -2, 1.7], [-4, 2, 1.7]] as const) {
        drawShadedSphere(ctx, x, y, radius, ["#fff1c2", "#c79a60", "#67452f"]);
      }
      break;
    }
    case 4: {
      drawShadedSphere(ctx, 0, 0, 8, ["#e0e3e8", "#737c88", "#252d39"]);
      ctx.shadowBlur = 0;
      ctx.fillStyle = "rgba(28,34,42,.45)";
      for (const [x, y, radius] of [[3, 3, 1.2], [-3, 4, 0.8], [4, -3, 0.7]] as const) {
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 5: {
      drawShadedSphere(ctx, 0, 0, 10, ["#c5cbd2", "#69727e", "#252d39"]);
      ctx.shadowBlur = 0;
      ctx.fillStyle = "rgba(28,34,42,.45)";
      for (const [x, y, radius] of [[4, 4, 1.2], [-4, 5, 0.8], [5, -4, 0.7], [-5, -3, 0.7], [0, 7, 0.6]] as const) {
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = 3;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(-4, 0);
      ctx.lineTo(4, 0);
      ctx.moveTo(0, -4);
      ctx.lineTo(0, 4);
      ctx.stroke();
      break;
    }
  }
  ctx.restore();
}

function drawBurst(ctx: CanvasRenderingContext2D, burst: Burst) {
  const progress = Math.min(1, burst.age / 0.65);
  const radius = burst.radius * Math.sin(progress * Math.PI / 2);
  ctx.save();
  ctx.globalAlpha = 1 - progress;
  ctx.fillStyle = burst.color;
  ctx.strokeStyle = burst.color;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(burst.x, burst.y, Math.max(1, radius), 0, Math.PI * 2);
  ctx.globalAlpha *= 0.35;
  ctx.fill();
  ctx.globalAlpha = 1 - progress;
  ctx.stroke();
  for (let i = 0; i < 18; i++) {
    const a = i * Math.PI * 2 / 18;
    const r = radius * (0.7 + hash(i, 9) * 0.6);
    ctx.beginPath();
    ctx.arc(burst.x + Math.cos(a) * r, burst.y + Math.sin(a) * r, 2 + hash(i, 8) * 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawGame(ctx: CanvasRenderingContext2D, game: Game, aim: Aim,
  background: HTMLCanvasElement, terrain: HTMLCanvasElement) {
  ctx.clearRect(0, 0, WIDTH, HEIGHT);
  ctx.drawImage(background, 0, 0);
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(terrain, 0, 0, COLS * CELL, ROWS * CELL);
  let aimedProjectile: NonNullable<Game["shot"]> | null = null;
  if (game.phase === "ready") {
    const wrigglit = game.wrigglits[game.active];
    const shot = makeShot(wrigglit, aim.power, aim.angle, aim.direction, aim.strength);
    aimedProjectile = { ...shot };
    ctx.fillStyle = POWERS[aim.power].color;
    for (let i = 0; i < 75; i++) {
      const result = advanceShot(game, shot, STEP);
      if (result !== "flying") break;
      if (i > 0 && i % 5 === 0) {
        ctx.beginPath();
        ctx.arc(shot.x, shot.y, 2.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  for (const wrigglit of game.wrigglits) if (wrigglit.hp > 0) {
    drawWrigglit(ctx, wrigglit, game.phase === "ready" && wrigglit.id === game.active);
  }
  if (aimedProjectile) drawProjectile(ctx, aimedProjectile, 0.7);
  if (game.shot) drawProjectile(ctx, game.shot);
  for (const shot of game.subShots) drawProjectile(ctx, shot, 0.8);
  if (game.burst) drawBurst(ctx, game.burst);
  for (const burst of game.subBursts) drawBurst(ctx, burst);
}
