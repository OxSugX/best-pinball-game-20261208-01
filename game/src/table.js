// The table: its geometry, the ball, and every rule. One fixed step moves the flippers,
// the balls, and the sensors; scoring, the combo, the LIMA LAMPU mission ladder,
// multiball and the jackpot all live here. Rendering and input live elsewhere.
import {
  BALL,
  BALLS_PER_GAME,
  BUMPER,
  COMBO,
  DRAIN_Y,
  FIELD,
  FLIPPER,
  GRAVITY,
  JACKPOT_POINTS,
  ORBIT,
  PLUNGE,
  RAMP,
  ROLLOVER,
  SKILL_SHOT_POINTS,
  SLING,
  STALLS,
  STEP,
  SUBSTEPS,
  TARGET,
} from './config.js';
import { clampSpeed, collideBalls, collideCircle, collideFlipper, collideSegment } from './physics.js';

export const EVENT_NONE = 0;
export const EVENT_FLIP = 1;
export const EVENT_BUMPER = 2;
export const EVENT_TARGET = 4;
export const EVENT_ROLLOVER = 8;
export const EVENT_RAMP = 16;
export const EVENT_ORBIT = 32;
export const EVENT_SKILL = 64;
export const EVENT_JACKPOT = 128;
export const EVENT_DRAIN = 256;
export const EVENT_OVER = 512;
export const EVENT_LAUNCH = 1024;
export const EVENT_SLING = 2048;
export const EVENT_MULTIBALL = 4096;

/** The table outline as wall segments, built once: top arc, side walls, curved inlanes, lane. */
function buildWalls() {
  const walls = [];
  const cx = 270;
  const cy = 260;
  const radius = 236;
  const arcSteps = 14;
  let prevX = cx - radius;
  let prevY = cy;
  for (let step = 1; step <= arcSteps; step += 1) {
    const angle = Math.PI + (step / arcSteps) * Math.PI;
    const x = cx + Math.cos(angle) * radius;
    const y = cy + Math.sin(angle) * radius;
    walls.push({ x1: prevX, y1: prevY, x2: x, y2: y });
    prevX = x;
    prevY = y;
  }
  walls.push({ x1: 34, y1: 260, x2: 34, y2: 780 }); // left wall
  walls.push({ x1: 506, y1: 260, x2: 506, y2: 780 }); // right wall, above the lane
  walls.push({ x1: 476, y1: 258, x2: 476, y2: 872 }); // plunger lane divider
  // Curved inlanes: a quadratic bend from the wall down onto each flipper, so a ball
  // sliding down the wall is guided onto the flipper instead of falling past it.
  addCurve(walls, 34, 780, 34, 868, 178, 868);
  addCurve(walls, 476, 780, 476, 868, 362, 868);
  walls.push({ x1: 506, y1: 780, x2: 506, y2: 912 }); // lane outer wall
  walls.push({ x1: 476, y1: 912, x2: 506, y2: 912 }); // plunger floor
  return walls;
}

/** Sample a quadratic Bezier curve into wall segments (8 pieces, smooth enough to roll on). */
function addCurve(walls, x0, y0, cx, cy, x1, y1) {
  const pieces = 8;
  let prevX = x0;
  let prevY = y0;
  for (let step = 1; step <= pieces; step += 1) {
    const t = step / pieces;
    const u = 1 - t;
    const x = u * u * x0 + 2 * u * t * cx + t * t * x1;
    const y = u * u * y0 + 2 * u * t * cy + t * t * y1;
    walls.push({ x1: prevX, y1: prevY, x2: x, y2: y });
    prevX = x;
    prevY = y;
  }
}

export const WALLS = buildWalls();

/** The centre ramp's drawn arch (decoration) and its scoring gate. */
export const RAMP_ARCH = { x1: 200, y1: 500, cx: 270, cy: 400, x2: 340, y2: 500 };

function multiplierFor(combo) {
  let mult = 1;
  for (let index = 0; index < COMBO.length; index += 1) {
    if (combo >= COMBO[index].hits) mult = COMBO[index].mult;
  }
  return mult;
}

function newBall(x, y, vx, vy) {
  return { x, y, vx, vy, r: BALL.radius, prevY: y };
}

export function createWorld(random) {
  const state = {
    random,
    time: 0,
    score: 0,
    mult: 1,
    combo: 0,
    ballsLeft: BALLS_PER_GAME,
    balls: [],
    serving: false,
    charge: 0,
    skillPending: false,
    skillTimer: 0,
    lamps: [false, false, false, false, false],
    jackpotLit: false,
    rollovers: [false, false, false],
    bumperFlash: [0, 0, 0],
    slingFlash: [0, 0],
    bumperCool: [0, 0, 0],
    slingCool: [0, 0],
    rolloverCool: [0, 0, 0],
    orbitCool: [0, 0],
    flippers: [
      { pivot: FLIPPER.leftPivot, angle: FLIPPER.restAngle, omega: 0, held: false },
      { pivot: FLIPPER.rightPivot, angle: Math.PI - FLIPPER.restAngle, omega: 0, held: false },
    ],
    banner: null,
    bannerTimer: 0,
    fireworks: [],
    gameOver: false,
  };

  function serveBall() {
    state.balls = [newBall(491, 903, 0, 0)];
    state.serving = true;
    state.charge = 0;
    state.skillPending = false;
  }

  function showBanner(text, seconds) {
    state.banner = text;
    state.bannerTimer = seconds;
  }

  function addScore(base) {
    state.score += base * state.mult;
  }

  function registerComboHit() {
    state.combo += 1;
    state.mult = multiplierFor(state.combo);
  }

  function resetCombo() {
    if (state.combo > 0) {
      state.combo = 0;
      state.mult = 1;
    }
  }

  function spawnFireworks() {
    for (let index = 0; index < 42; index += 1) {
      const angle = state.random() * Math.PI * 2;
      const speed = 120 + state.random() * 320;
      state.fireworks.push({
        x: 270 + (state.random() - 0.5) * 120,
        y: 300 + (state.random() - 0.5) * 120,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 120,
        life: 0.9 + state.random() * 0.7,
        color: ['#ffd166', '#ff5d8f', '#7ee0c2', '#ff8c42'][index % 4],
      });
    }
  }

  function lightTarget(index) {
    if (state.lamps[index]) return false;
    state.lamps[index] = true;
    addScore(TARGET.points);
    registerComboHit();
    if (state.lamps.every((lit) => lit)) {
      state.jackpotLit = true;
      if (state.balls.length < 2) {
        state.balls.push(newBall(270, 190, 60, 140));
      }
      showBanner('MULTIBALL — JACKPOT 100.000', 2.5);
      spawnFireworks();
      return 'multiball';
    }
    return true;
  }

  function reset() {
    state.time = 0;
    state.score = 0;
    state.mult = 1;
    state.combo = 0;
    state.ballsLeft = BALLS_PER_GAME;
    state.lamps = [false, false, false, false, false];
    state.jackpotLit = false;
    state.rollovers = [false, false, false];
    state.bumperFlash = [0, 0, 0];
    state.slingFlash = [0, 0];
    state.banner = null;
    state.bannerTimer = 0;
    state.fireworks = [];
    state.gameOver = false;
    state.flippers[0].angle = FLIPPER.restAngle;
    state.flippers[1].angle = Math.PI - FLIPPER.restAngle;
    serveBall();
  }

  function loseBall(ballIndex) {
    state.balls.splice(ballIndex, 1);
    resetCombo();
    state.rollovers = [false, false, false];
    if (state.balls.length > 0) return EVENT_DRAIN;
    state.ballsLeft -= 1;
    if (state.ballsLeft > 0) {
      serveBall();
      return EVENT_DRAIN;
    }
    state.gameOver = true;
    return EVENT_DRAIN | EVENT_OVER;
  }

  function stepFlipper(flipper, held, dt) {
    const isLeft = flipper === state.flippers[0];
    const rest = isLeft ? FLIPPER.restAngle : Math.PI - FLIPPER.restAngle;
    const active = isLeft ? FLIPPER.activeAngle : Math.PI - FLIPPER.activeAngle;
    const target = held ? active : rest;
    const speed = held ? FLIPPER.swingSpeed : FLIPPER.returnSpeed;
    const before = flipper.angle;
    if (flipper.angle < target) flipper.angle = Math.min(target, flipper.angle + speed * dt);
    else if (flipper.angle > target) flipper.angle = Math.max(target, flipper.angle - speed * dt);
    flipper.omega = (flipper.angle - before) / dt;
    flipper.held = held;
  }

  function stepBall(ball, dt, events) {
    ball.vy += GRAVITY * dt;
    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;
    clampSpeed(ball, BALL.maxSpeed);

    for (let index = 0; index < WALLS.length; index += 1) {
      const wall = WALLS[index];
      collideSegment(ball, wall.x1, wall.y1, wall.x2, wall.y2, 0, 0.32);
    }

    for (let index = 0; index < BUMPER.centres.length; index += 1) {
      const centre = BUMPER.centres[index];
      if (state.bumperCool[index] > 0) continue;
      const hit = collideCircle(ball, centre.x, centre.y, BUMPER.radius, 0.9);
      if (hit) {
        ball.vx += hit.nx * BUMPER.impulse;
        ball.vy += hit.ny * BUMPER.impulse;
        state.bumperFlash[index] = 0.18;
        state.bumperCool[index] = 0.06;
        addScore(BUMPER.points);
        registerComboHit();
        events.value |= EVENT_BUMPER;
      }
    }

    for (let index = 0; index < STALLS.length; index += 1) {
      const stall = STALLS[index];
      const hit = collideCircle(ball, stall.x, TARGET.y, TARGET.radius, 0.5);
      if (hit) {
        if (!state.lamps[index]) {
          const done = lightTarget(index);
          events.value |= EVENT_TARGET;
          if (done === 'multiball') events.value |= EVENT_MULTIBALL;
        } else {
          state.score += 100;
          events.value |= EVENT_TARGET;
        }
      }
    }

    const slings = [SLING.left, SLING.right];
    for (let index = 0; index < slings.length; index += 1) {
      const sling = slings[index];
      if (state.slingCool[index] > 0) continue;
      const hit = collideSegment(ball, sling.x1, sling.y1, sling.x2, sling.y2, 6, 0.3);
      if (hit) {
        ball.vx += hit.nx * SLING.impulse;
        ball.vy += hit.ny * SLING.impulse;
        state.slingFlash[index] = 0.15;
        state.slingCool[index] = 0.08;
        addScore(SLING.points);
        events.value |= EVENT_SLING;
      }
    }

    for (let index = 0; index < state.flippers.length; index += 1) {
      const flipper = state.flippers[index];
      const hit = collideFlipper(ball, flipper.pivot, flipper.angle, FLIPPER.length, FLIPPER.radius, flipper.omega, FLIPPER.snapKick);
      if (hit) {
        resetCombo();
        if (flipper.held) events.value |= EVENT_FLIP;
      }
    }

    for (let index = 0; index < ROLLOVER.centres.length; index += 1) {
      const centre = ROLLOVER.centres[index];
      if (state.rolloverCool[index] > 0 || state.rollovers[index]) continue;
      const dx = ball.x - centre.x;
      const dy = ball.y - centre.y;
      const reach = ball.r + ROLLOVER.radius;
      if (dx * dx + dy * dy < reach * reach) {
        state.rollovers[index] = true;
        state.rolloverCool[index] = 0.5;
        addScore(ROLLOVER.points);
        registerComboHit();
        events.value |= EVENT_ROLLOVER;
      }
    }

    // Centre ramp gate: a fast upward crossing scores the ramp.
    if (ball.prevY >= RAMP.gateY && ball.y < RAMP.gateY && ball.vy < -RAMP.minSpeed
      && ball.x > RAMP.gateX1 && ball.x < RAMP.gateX2) {
      if (state.jackpotLit) {
        state.score += JACKPOT_POINTS;
        state.jackpotLit = false;
        state.lamps = [false, false, false, false, false];
        showBanner('JACKPOT +100.000!', 2.5);
        spawnFireworks();
        events.value |= EVENT_JACKPOT;
      } else {
        addScore(RAMP.points);
        registerComboHit();
        events.value |= EVENT_RAMP;
      }
    }
    ball.prevY = ball.y;

    // Orbit lanes: a downward pass through the side lane scores.
    if (ball.vy > 0) {
      if (state.orbitCool[0] <= 0 && ball.x > 38 && ball.x < 72 && ball.y > 340 && ball.y < 560) {
        state.orbitCool[0] = ORBIT.cooldown;
        addScore(ORBIT.points);
        registerComboHit();
        events.value |= EVENT_ORBIT;
      }
      if (state.orbitCool[1] <= 0 && ball.x > 440 && ball.x < 470 && ball.y > 340 && ball.y < 560) {
        state.orbitCool[1] = ORBIT.cooldown;
        addScore(ORBIT.points);
        registerComboHit();
        events.value |= EVENT_ORBIT;
      }
    }

    // Skill shot: the first time a fresh launch reaches the top, judge the charge.
    if (state.skillPending && ball.y < 170) {
      state.skillPending = false;
      const power = state.lastCharge;
      if (power >= PLUNGE.skillLow && power <= PLUNGE.skillHigh) {
        state.score += SKILL_SHOT_POINTS;
        const unlit = state.lamps.findIndex((lit) => !lit);
        if (unlit !== -1) state.lamps[unlit] = true;
        showBanner('SKILL SHOT +25.000', 2.0);
        events.value |= EVENT_SKILL;
        // A skill shot that lights the fifth lamp completes the mission ladder
        // exactly as lightTarget() does: jackpot lit, second ball, banner and
        // fireworks. Without this the jackpot could never light from a skill
        // shot. No extra points here: the skill shot stays +25.000 flat.
        if (unlit !== -1 && state.lamps.every((lit) => lit)) {
          state.jackpotLit = true;
          if (state.balls.length < 2) {
            state.balls.push(newBall(270, 190, 60, 140));
          }
          showBanner('MULTIBALL — JACKPOT 100.000', 2.5);
          spawnFireworks();
          events.value |= EVENT_MULTIBALL;
        }
      }
    }
  }

  function step(dt, input) {
    const events = { value: EVENT_NONE };
    if (state.gameOver) return events.value;
    state.time += dt;
    state.skillTimer = Math.max(0, state.skillTimer - dt);
    if (state.skillTimer === 0) state.skillPending = false;
    state.bannerTimer = Math.max(0, state.bannerTimer - dt);
    if (state.bannerTimer === 0) state.banner = null;
    for (let index = 0; index < 3; index += 1) {
      state.bumperFlash[index] = Math.max(0, state.bumperFlash[index] - dt);
      state.bumperCool[index] = Math.max(0, state.bumperCool[index] - dt);
      state.rolloverCool[index] = Math.max(0, state.rolloverCool[index] - dt);
    }
    for (let index = 0; index < 2; index += 1) {
      state.slingFlash[index] = Math.max(0, state.slingFlash[index] - dt);
      state.slingCool[index] = Math.max(0, state.slingCool[index] - dt);
      state.orbitCool[index] = Math.max(0, state.orbitCool[index] - dt);
    }
    for (let index = state.fireworks.length - 1; index >= 0; index -= 1) {
      const spark = state.fireworks[index];
      spark.life -= dt;
      spark.x += spark.vx * dt;
      spark.y += spark.vy * dt;
      spark.vy += 300 * dt;
      if (spark.life <= 0) state.fireworks.splice(index, 1);
    }

    // Plunger: hold to charge, release to launch.
    if (state.serving) {
      if (input.plungerHeld) {
        state.charge = Math.min(1, state.charge + dt / 0.9);
      }
      if (input.plungerReleased && state.charge > 0) {
        const power = state.charge;
        const ball = state.balls[0];
        ball.vy = -(PLUNGE.minSpeed + PLUNGE.extraSpeed * power);
        ball.vx = 0;
        state.lastCharge = power;
        state.charge = 0;
        state.serving = false;
        state.skillPending = true;
        state.skillTimer = 4;
        events.value |= EVENT_LAUNCH;
      }
    }

    const sub = dt / SUBSTEPS;
    for (let subIndex = 0; subIndex < SUBSTEPS; subIndex += 1) {
      stepFlipper(state.flippers[0], input.leftHeld, sub);
      stepFlipper(state.flippers[1], input.rightHeld, sub);
      for (let ballIndex = 0; ballIndex < state.balls.length; ballIndex += 1) {
        stepBall(state.balls[ballIndex], sub, events);
      }
      for (let a = 0; a < state.balls.length; a += 1) {
        for (let b = a + 1; b < state.balls.length; b += 1) {
          collideBalls(state.balls[a], state.balls[b]);
        }
      }
      // A ball that fell back down the plunger lane rests on the spring again.
      for (let ballIndex = state.balls.length - 1; ballIndex >= 0; ballIndex -= 1) {
        const ball = state.balls[ballIndex];
        if (ball.x > 478 && ball.y > 860 && ball.vy >= -50) {
          ball.x = 491;
          ball.y = 903;
          ball.vx = 0;
          ball.vy = 0;
          state.serving = true;
          state.skillPending = false;
        }
      }
      // Drain: below the line, outside the plunger lane.
      for (let ballIndex = state.balls.length - 1; ballIndex >= 0; ballIndex -= 1) {
        const ball = state.balls[ballIndex];
        if (ball.y > DRAIN_Y && ball.x < 470) {
          events.value |= loseBall(ballIndex);
          if (state.gameOver) return events.value;
          // loseBall may serve a fresh ball, replacing the array: stop this pass.
          break;
        }
      }
    }
    return events.value;
  }

  reset();
  return { state, reset, step, lightTarget, serveBall };
}

export { FIELD, STALLS };
