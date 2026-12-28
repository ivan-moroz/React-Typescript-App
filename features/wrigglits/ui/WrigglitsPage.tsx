"use client";

import { useEffect, useRef, useState } from "react";
import {
  aimRotation, canMoveActive, canSkipPosition, chooseComputerAim, chooseComputerWalk, createGame, fireShot, hasAmmo, hasPassiveMotion, isGrounded, MAPS, moveActive, nextStrength, POWERS, rotateAim, skipPosition, stepComputerWalk, STEP, updateGame, WIDTH, HEIGHT,
} from "../model/game";
import type { Aim, Game, Mode, Shot } from "../model/game";
import { drawGame, drawProjectile, makeBackground, makeTerrainImage, NAMES, TEAM_COLORS } from "../model/render";
import { useI18n } from "../../../shared/i18n/I18nProvider";

const DEFAULT_AIM: Aim = { power: 0, angle: 45, direction: 1, strength: 60 };
const EMPTY_MOVEMENT = { left: false, right: false, jump: false, drop: false };

function ProjectileIcon({ power }: { power: number }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    ctx.setTransform(2, 0, 0, 2, 0, 0);
    const shot: Shot = { x: 12, y: 12, vx: 1, vy: 0, age: 0, power, owner: 0 };
    drawProjectile(ctx, shot, 0.7);
  }, [power]);

  return <canvas ref={canvasRef} className="wrigglits-power-icon" width={48} height={48} aria-hidden="true" />;
}

function describe(game: Game) {
  return {
    mapIndex: game.mapIndex, team: game.team, active: game.active, phase: game.phase, winner: game.winner,
    grounded: isGrounded(game, game.wrigglits[game.active]),
    canMove: canMoveActive(game),
    canSkip: canSkipPosition(game),
    skips: game.positionSkips[game.team],
    ammo: [...game.ammo[game.team]],
    wrigglits: game.wrigglits.map(({ id, team, hp }) => ({ id, team, hp })),
  };
}

function turnAim(game: Game): Aim {
  const power = POWERS.findIndex((_, index) => hasAmmo(game, index));
  return { ...DEFAULT_AIM, power: power >= 0 ? power : 2, direction: game.team === 0 ? 1 : -1 };
}

export default function WrigglitsPage() {
  const { t } = useI18n();
  const [initial] = useState(() => createGame("computer", 41));
  const gameRef = useRef(initial);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const aimRef = useRef<Aim>(DEFAULT_AIM);
  const keyboardAim = useRef(false);
  const heldKeys = useRef(new Set<string>());
  const lastMouse = useRef<{ x: number; y: number } | null>(null);
  const movement = useRef({ ...EMPTY_MOVEMENT });
  const virtualDirection = useRef(0);
  const touchStart = useRef<{ id: number; x: number; y: number; moved: boolean } | null>(null);
  const lastTap = useRef<{ x: number; y: number; time: number } | null>(null);
  const dirty = useRef(true);
  const [aim, setAim] = useState<Aim>(DEFAULT_AIM);
  const [view, setView] = useState(() => describe(initial));
  const [mode, setMode] = useState<Mode>("computer");
  const [trackpadMode, setTrackpadMode] = useState(false);
  const [directionToggle, setDirectionToggle] = useState(0);

  function changeAim(next: Aim) {
    const current = aimRef.current;
    if (current.power === next.power && current.angle === next.angle &&
      current.direction === next.direction && current.strength === next.strength) return;
    aimRef.current = next;
    dirty.current = true;
    setAim(next);
  }

  function aimAt(canvas: HTMLCanvasElement, clientX: number, clientY: number) {
    const game = gameRef.current;
    if (game.phase !== "ready" || (game.mode === "computer" && game.team === 1)) return;
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const x = (clientX - rect.left) * WIDTH / rect.width;
    const y = (clientY - rect.top) * HEIGHT / rect.height;
    const wrigglit = game.wrigglits[game.active];
    const angle = Math.atan2(wrigglit.y - 20 - y, Math.abs(x - wrigglit.x)) * 180 / Math.PI;
    changeAim({ ...aimRef.current, direction: x >= wrigglit.x ? 1 : -1,
      angle: Math.max(-85, Math.min(85, Math.round(angle))) });
  }

  function reset(nextMode: Mode = mode, nextMap = true) {
    const current = gameRef.current.mapIndex;
    const mapIndex = nextMap ? (current + 1) % MAPS.length : current;
    gameRef.current = createGame(nextMode, 41, mapIndex);
    movement.current = { ...EMPTY_MOVEMENT };
    virtualDirection.current = 0;
    setDirectionToggle(0);
    touchStart.current = null;
    lastTap.current = null;
    keyboardAim.current = false;
    heldKeys.current.clear();
    lastMouse.current = null;
    setMode(nextMode);
    changeAim(DEFAULT_AIM);
    setView(describe(gameRef.current));
  }

  function fire() {
    const game = gameRef.current;
    if (game.phase !== "ready" || !isGrounded(game, game.wrigglits[game.active]) ||
      (game.mode === "computer" && game.team === 1)) return;
    if (!fireShot(game, aimRef.current)) return;
    lastTap.current = null;
    movement.current = { ...EMPTY_MOVEMENT };
    virtualDirection.current = 0;
    setDirectionToggle(0);
    dirty.current = true;
    setView(describe(game));
  }

  function toggleDirection(direction: number) {
    const next = virtualDirection.current === direction ? 0 : direction;
    virtualDirection.current = next;
    setDirectionToggle(next);
  }

  function selectPower(power: number) {
    changeAim({ ...aimRef.current, power });
    keyboardAim.current = false;
    lastMouse.current = null;
    canvasRef.current?.focus({ preventScroll: true });
  }

  function skipCurrentPosition() {
    const game = gameRef.current;
    if ((game.mode === "computer" && game.team === 1) || !skipPosition(game)) return;
    movement.current = { ...EMPTY_MOVEMENT };
    virtualDirection.current = 0;
    heldKeys.current.clear();
    keyboardAim.current = false;
    lastMouse.current = null;
    setDirectionToggle(0);
    changeAim(turnAim(game));
    setView(describe(game));
    dirty.current = true;
    canvasRef.current?.focus({ preventScroll: true });
  }

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const scale = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(WIDTH * scale);
    canvas.height = Math.round(HEIGHT * scale);
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    const background = makeBackground();
    let terrain = makeTerrainImage(gameRef.current);
    let terrainGame = gameRef.current;
    let terrainVersion = terrainGame.terrainVersion;
    let frame = 0;
    let last = 0;
    let accumulator = 0;
    let movementTime = 0;
    let computerWait = 0;
    let computerStepTime = 0;
    let computerWalk = { direction: 0, distance: 0 };
    let computerStartX = 0;
    let computerWalking = false;
    let waitingGame: Game | null = null;
    let waitingActive = -1;

    function tick(now: number) {
      const game = gameRef.current;
      const elapsed = last && !document.hidden ? Math.min((now - last) / 1000, 0.1) : 0;
      last = now;
      if (document.hidden) {
        accumulator = 0;
        movementTime = 0;
        movement.current = { ...EMPTY_MOVEMENT };
        if (virtualDirection.current) {
          virtualDirection.current = 0;
          setDirectionToggle(0);
        }
        frame = requestAnimationFrame(tick);
        return;
      }
      if (game.phase === "ready" && game.mode === "computer" && game.team === 1) {
        if (waitingGame !== game || waitingActive !== game.active) {
          waitingGame = game;
          waitingActive = game.active;
          computerWait = 0;
          computerStepTime = 0;
          computerStartX = game.wrigglits[game.active].x;
          computerWalk = chooseComputerWalk(game);
          computerWalking = computerWalk.direction !== 0;
          if (!computerWalking && skipPosition(game)) {
            setView(describe(game));
            dirty.current = true;
          }
        }
        const character = game.wrigglits[game.active];
        computerStepTime += elapsed;
        while (computerStepTime >= STEP && game.phase === "ready" && waitingActive === game.active) {
          computerStepTime -= STEP;
          if (computerWalking && (Math.abs(character.x - computerStartX) >= computerWalk.distance
            || !stepComputerWalk(game, computerWalk.direction, STEP))) computerWalking = false;
          if (!computerWalking) moveActive(game, 0, false, false, STEP);
          dirty.current = true;
        }
        if (!computerWalking && isGrounded(game, character)) computerWait += elapsed;
        if (computerWait >= 0.7 && game.phase === "ready" && waitingActive === game.active) {
          const move = chooseComputerAim(game);
          aimRef.current = move;
          setAim(move);
          fireShot(game, move);
          setView(describe(game));
          dirty.current = true;
        }
      } else {
        waitingGame = null;
      }
      if (canMoveActive(game) && !(game.mode === "computer" && game.team === 1)) {
        const keys = movement.current;
        const grounded = isGrounded(game, game.wrigglits[game.active]);
        if (keys.left || keys.right || keys.jump || keys.drop || virtualDirection.current || !grounded) {
          movementTime += elapsed;
          while (movementTime >= STEP) {
            movementTime -= STEP;
            const active = game.active;
            const direction = Number(keys.right) - Number(keys.left) || virtualDirection.current;
            const changed = moveActive(game, direction, keys.jump, keys.drop, STEP);
            keys.jump = false;
            keys.drop = false;
            if (changed) dirty.current = true;
            if (game.active !== active || !canMoveActive(game)) {
              movement.current = { ...EMPTY_MOVEMENT };
              virtualDirection.current = 0;
              setDirectionToggle(0);
              const next = turnAim(game);
              aimRef.current = next;
              setAim(next);
              setView(describe(game));
              movementTime = 0;
              break;
            }
          }
          if (game.active === gameRef.current.active &&
            grounded !== isGrounded(game, game.wrigglits[game.active])) setView(describe(game));
        } else {
          movementTime = 0;
        }
      } else {
        movementTime = 0;
        movement.current = { ...EMPTY_MOVEMENT };
        if (virtualDirection.current) {
          virtualDirection.current = 0;
          setDirectionToggle(0);
        }
      }
      const moving = game.phase === "flight" || game.phase === "burst" || game.phase === "settle" || hasPassiveMotion(game);
      if (moving) {
        accumulator += elapsed;
        while (accumulator >= STEP) {
          accumulator -= STEP;
          const previous = game.phase;
          const changed = updateGame(game, STEP);
          if (changed) {
            if (game.phase === "ready" && previous !== "ready") {
              movement.current = { ...EMPTY_MOVEMENT };
              virtualDirection.current = 0;
              setDirectionToggle(0);
              movementTime = 0;
              const next = turnAim(game);
              aimRef.current = next;
              setAim(next);
            }
            setView(describe(game));
          }
          if (game.phase === "over" || (game.phase === "ready" && (previous !== "ready" || !hasPassiveMotion(game)))) {
            accumulator = 0;
            break;
          }
          if (previous !== game.phase) dirty.current = true;
        }
        dirty.current = true;
      } else {
        accumulator = 0;
      }
      if (terrainGame !== game || terrainVersion !== game.terrainVersion) {
        terrain = makeTerrainImage(game);
        terrainGame = game;
        terrainVersion = game.terrainVersion;
        dirty.current = true;
      }
      if (dirty.current) {
        drawGame(ctx!, game, aimRef.current, background, terrain);
        dirty.current = false;
      }
      frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    function keydown(event: KeyboardEvent) {
      if (event.target instanceof HTMLElement &&
        (["INPUT", "SELECT", "TEXTAREA"].includes(event.target.tagName) || event.target.isContentEditable)) return;
      const game = gameRef.current;
      if (!canMoveActive(game) || (game.mode === "computer" && game.team === 1)) return;
      if (game.phase === "ready" && !event.ctrlKey && !event.metaKey && !event.shiftKey &&
        (event.code === "AltLeft" || event.code === "AltRight")) {
        event.preventDefault();
        if (!event.repeat) {
          changeAim({ ...aimRef.current, strength: nextStrength(aimRef.current.strength) });
        }
        return;
      }
      if (!event.ctrlKey && !event.altKey && !event.metaKey &&
        (["ArrowLeft", "ArrowRight"].includes(event.code) ||
          (game.phase === "ready" && ["ArrowUp", "ArrowDown"].includes(event.code)))) {
        event.preventDefault();
        keyboardAim.current = true;
        heldKeys.current.add(event.code);
        if (event.code === "ArrowLeft") movement.current.left = true;
        if (event.code === "ArrowRight") movement.current.right = true;
        if (event.code === "ArrowUp" || event.code === "ArrowDown") {
          const current = aimRef.current;
          const next = rotateAim(current, event.code === "ArrowDown" ? 2 : -2);
          aimRef.current = next;
          dirty.current = true;
          setAim(next);
        }
        return;
      }
      if (event.target instanceof HTMLElement &&
        ["INPUT", "SELECT", "TEXTAREA", "BUTTON", "A"].includes(event.target.tagName)) return;
      if (event.code === "Space") {
        event.preventDefault();
        keyboardAim.current = true;
        heldKeys.current.add(event.code);
        if (!event.repeat) movement.current.jump = true;
      } else if (game.phase === "ready" && (event.code === "Enter" || event.code === "NumpadEnter")) {
        event.preventDefault();
        keyboardAim.current = true;
        heldKeys.current.add(event.code);
        if (!event.repeat) fire();
      }
    }
    function keyup(event: KeyboardEvent) {
      heldKeys.current.delete(event.code);
      if (event.code === "ArrowLeft") movement.current.left = false;
      if (event.code === "ArrowRight") movement.current.right = false;
    }
    function blur() {
      heldKeys.current.clear();
      movement.current = { ...EMPTY_MOVEMENT };
      virtualDirection.current = 0;
      setDirectionToggle(0);
    }
    window.addEventListener("keydown", keydown);
    window.addEventListener("keyup", keyup);
    window.addEventListener("blur", blur);
    return () => {
      window.removeEventListener("keydown", keydown);
      window.removeEventListener("keyup", keyup);
      window.removeEventListener("blur", blur);
    };
  }, []);

  const computerTurn = mode === "computer" && view.team === 1;
  const canAim = view.phase === "ready" && !computerTurn;
  const canMove = view.canMove && !computerTurn;
  const winnerText = view.winner === null ? t("Draw") : `${t("Team wins")} ${t(view.winner === 0 ? "Orange" : "Blue")}`;

  return (
    <main className="wrigglits-page" onClickCapture={event => {
      if (event.detail > 0 && event.target instanceof Element &&
        event.target.closest("button, input[type=range]")) {
        canvasRef.current?.focus({ preventScroll: true });
      }
    }}>
      <header className="wrigglits-heading">
        <h1>{t("Wrigglits Arena")}</h1>
        <div className="wrigglits-mode" aria-label={t("Game mode")}>
          <button type="button" aria-pressed={mode === "computer"} onClick={() => reset("computer", false)}>{t("Play against computer")}</button>
          <button type="button" aria-pressed={mode === "local"} onClick={() => reset("local", false)}>{t("Two players")}</button>
        </div>
      </header>
      <section className="wrigglits-arena" aria-label={t("Game field")}>
        <div className="wrigglits-scoreboard">
          {([0, 1] as const).map(team => (
            <div className="wrigglits-team" key={team} style={{ color: TEAM_COLORS[team] }}>
              <strong>{t(team === 0 ? "Orange" : "Blue")}</strong>
              <span>{view.wrigglits.filter(w => w.team === team && w.hp > 0).length} / 3</span>
            </div>
          ))}
          <div className="wrigglits-turn" role="status">
            {view.phase === "over" ? winnerText : view.phase !== "ready" ?
              (canMove ? t("Can move") : t("Attacking…")) :
              computerTurn ? t("Computer turn") : `${t("Turn")}: ${NAMES[view.active]}`}
          </div>
        </div>
        <div className="wrigglits-map-label">
          {t("Map")} {view.mapIndex + 1} / {MAPS.length} · {t(MAPS[view.mapIndex].name)}
          <span className="wrigglits-tooltip">
            <button type="button" aria-describedby="wrigglits-controls-tip">{t("Controls")} ⓘ</button>
            <span id="wrigglits-controls-tip" role="tooltip">
              {t("Aim help")}
            </span>
          </span>
        </div>
        <div className="wrigglits-stage">
        <canvas
          ref={canvasRef}
          className="wrigglits-canvas"
          width={WIDTH}
          height={HEIGHT}
          tabIndex={0}
          aria-label={t("Game field. Move the pointer or touch to aim.")}
          onPointerDown={event => {
            if (!canAim || !event.isPrimary) return;
            if (event.pointerType === "mouse" && event.button === 2) {
              changeAim({ ...aimRef.current, strength: nextStrength(aimRef.current.strength) });
              return;
            }
            if (event.pointerType === "mouse" && event.button !== 0) return;
            event.currentTarget.focus({ preventScroll: true });
            if (event.pointerType !== "mouse" || trackpadMode) {
              event.currentTarget.setPointerCapture(event.pointerId);
              touchStart.current = { id: event.pointerId, x: event.clientX, y: event.clientY, moved: false };
            }
            if (event.pointerType === "mouse") {
              lastMouse.current = { x: event.clientX, y: event.clientY };
              if (!keyboardAim.current) aimAt(event.currentTarget, event.clientX, event.clientY);
            } else {
              keyboardAim.current = false;
              aimAt(event.currentTarget, event.clientX, event.clientY);
            }
            if (event.pointerType === "mouse" && !trackpadMode) fire();
          }}
          onPointerMove={event => {
            const start = touchStart.current;
            if (start && start.id === event.pointerId && Math.hypot(event.clientX - start.x, event.clientY - start.y) > 12) {
              start.moved = true;
              lastTap.current = null;
            }
            if (event.pointerType === "mouse") {
              if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Space"].some(key => heldKeys.current.has(key))) {
                lastMouse.current = { x: event.clientX, y: event.clientY };
                return;
              }
              const previous = lastMouse.current;
              if (keyboardAim.current) {
                if (!previous) {
                  lastMouse.current = { x: event.clientX, y: event.clientY };
                  return;
                }
                if (Math.hypot(event.clientX - previous.x, event.clientY - previous.y) < 5) return;
                keyboardAim.current = false;
              }
              lastMouse.current = { x: event.clientX, y: event.clientY };
              aimAt(event.currentTarget, event.clientX, event.clientY);
            } else if (event.currentTarget.hasPointerCapture(event.pointerId)) {
              keyboardAim.current = false;
              aimAt(event.currentTarget, event.clientX, event.clientY);
            }
          }}
          onPointerUp={event => {
            const start = touchStart.current;
            if (!start || start.id !== event.pointerId) return;
            touchStart.current = null;
            if (start.moved || Math.hypot(event.clientX - start.x, event.clientY - start.y) > 12) {
              lastTap.current = null;
              return;
            }
            const previous = lastTap.current;
            const now = performance.now();
            if (previous && now - previous.time <= 320 &&
              Math.hypot(event.clientX - previous.x, event.clientY - previous.y) <= 32) {
              lastTap.current = null;
              if (event.pointerType !== "mouse" || !keyboardAim.current) {
                aimAt(event.currentTarget, event.clientX, event.clientY);
              }
              fire();
            } else {
              lastTap.current = { x: event.clientX, y: event.clientY, time: now };
            }
          }}
          onPointerCancel={() => {
            touchStart.current = null;
            lastTap.current = null;
          }}
          onContextMenu={event => event.preventDefault()}
        />
        {trackpadMode && (
          <div className="wrigglits-virtual-controls" role="group" aria-label={t("Trackpad movement")}>
            <button type="button" disabled={!canMove} aria-label={t("Move left")} aria-pressed={directionToggle === -1}
              onClick={() => toggleDirection(-1)}>
              <span className="material-icons" aria-hidden="true">keyboard_arrow_left</span>
            </button>
            <button type="button" disabled={!canMove} aria-label={t("Jump")} onClick={() => { movement.current.jump = true; }}>
              <span className="material-icons" aria-hidden="true">keyboard_arrow_up</span>
            </button>
            <button type="button" disabled={!canMove} aria-label={t("Drop")} onClick={() => { movement.current.drop = true; }}>
              <span className="material-icons" aria-hidden="true">keyboard_arrow_down</span>
            </button>
            <button type="button" disabled={!canMove} aria-label={t("Move right")} aria-pressed={directionToggle === 1}
              onClick={() => toggleDirection(1)}>
              <span className="material-icons" aria-hidden="true">keyboard_arrow_right</span>
            </button>
          </div>
        )}
        {view.phase === "over" && (
          <div className={`wrigglits-result${view.winner === null ? " wrigglits-result-draw" : ""}`}>
            {view.winner !== null && (
              <div className="wrigglits-fireworks" aria-hidden="true">
                <span className="wrigglits-firework wrigglits-firework-one" />
                <span className="wrigglits-firework wrigglits-firework-two" />
                <span className="wrigglits-firework wrigglits-firework-three" />
              </div>
            )}
            <div className="wrigglits-victory-content">
              <strong>{winnerText}</strong>
              <button type="button" onClick={() => reset()}>{t("New game")}</button>
            </div>
          </div>
        )}
        </div>
      </section>
      <div className="wrigglits-controls">
        <section className="wrigglits-panel">
          <div className="wrigglits-powers">
            {POWERS.map((power, index) => (
              <button key={power.name} type="button" disabled={!canAim || view.ammo[index] === 0} aria-pressed={aim.power === index}
                aria-label={`${t(power.name)}, ${power.damage} HP, ${t("Ammunition")} ${view.ammo[index] === null ? t("Unlimited") : view.ammo[index]}`}
                title={`${t(power.name)} · ${power.damage} HP · ${t(power.trajectory === "arc" ? "Arc" : "Straight")}`}
                style={{ "--power-color": power.color } as React.CSSProperties}
                onClick={() => selectPower(index)}>
                <ProjectileIcon power={index} />
                <b className="wrigglits-ammo" aria-hidden="true">{view.ammo[index] === null ? "∞" : view.ammo[index]}</b>
              </button>
            ))}
            <button type="button" className="wrigglits-skip" disabled={!view.canSkip || computerTurn}
              aria-label={`${t("Skip position")} · ${view.skips}`}
              title={t("Skip position")} onClick={skipCurrentPosition}>
              <span className="material-icons" aria-hidden="true">skip_next</span>
              <b className="wrigglits-ammo" aria-hidden="true">{view.skips}</b>
            </button>
          </div>
        </section>
        <section className="wrigglits-panel wrigglits-aim">
          <h2>{t("Aiming")}</h2>
          <p className="wrigglits-aim-angle">{t("Angle")} {aimRotation(aim)}°</p>
          <label>{t("Strength")} <b>{aim.strength}%</b>
            <input type="range" min="20" max="100" step="10" value={aim.strength} disabled={!canAim}
              onPointerUp={() => canvasRef.current?.focus({ preventScroll: true })}
              onChange={event => changeAim({ ...aimRef.current, strength: Number(event.target.value) })} />
          </label>
          <div className="wrigglits-actions">
            <button type="button" className="wrigglits-fire" disabled={!canAim || !view.grounded || view.ammo[aim.power] === 0} onClick={fire}>{t("Attack")}</button>
            <button type="button" aria-pressed={trackpadMode} onClick={() => {
              setTrackpadMode(!trackpadMode);
              virtualDirection.current = 0;
              setDirectionToggle(0);
              touchStart.current = null;
              lastTap.current = null;
            }}>{t("Trackpad mode")}</button>
          </div>
        </section>
      </div>
      <footer className="wrigglits-help">
        <details>
          <summary>{t("Rules and controls")}</summary>
          <div>
            <p>{t("Movement help")}</p>
            <p>{t("Game rules")}</p>
          </div>
        </details>
        <button type="button" onClick={() => reset()}>{t("Restart on next map")}</button>
      </footer>
    </main>
  );
}
