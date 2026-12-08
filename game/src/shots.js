// The screenshot scenes behind ?shot=start|play|jackpot|end. Each one plays the real
// rules forward from a fresh world for a fixed time, steered by a simple autopilot
// (flip when a falling ball nears a flipper, charge the plunger to the skill window),
// so the frame is what a short game really looks like and the same seed always
// gives the same frame. The jackpot scene lights the five stalls through the real
// mission path, which is what opens multiball in a live game.
import { STEP } from './config.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const PLAY_SECONDS = 24;
const PLAY_LIMIT_SECONDS = 60;
const END_LIMIT_SECONDS = 300;
/** Good play flips early; a ball over the middle needs both flippers. */
const FLIP_Y = 720;

/** Flip when a ball is falling this low and over this flipper's half of the table. */
function autopilot(state, flipY, launchPower) {
  if (state.serving) {
    if (state.charge >= launchPower) return { left: false, right: false, plungerHeld: false, plungerReleased: true };
    return { left: false, right: false, plungerHeld: true, plungerReleased: false };
  }
  let left = false;
  let right = false;
  for (let index = 0; index < state.balls.length; index += 1) {
    const ball = state.balls[index];
    if (ball.vy > 0 && ball.y > flipY) {
      // A ball over the middle drains between the flippers: flip both.
      if (ball.x < 270) left = true;
      else right = true;
      if (ball.x > 230 && ball.x < 310) {
        left = true;
        right = true;
      }
    }
  }
  return { left, right, plungerHeld: false, plungerReleased: false };
}

function simulate(world, seconds, flipY, launchPower) {
  const steps = Math.floor(seconds / STEP);
  for (let index = 0; index < steps; index += 1) {
    const input = autopilot(world.state, flipY, launchPower);
    const events = world.step(STEP, {
      leftHeld: input.left,
      rightHeld: input.right,
      plungerHeld: input.plungerHeld,
      plungerReleased: input.plungerReleased,
    });
    if (world.state.gameOver) return events;
  }
  return 0;
}

/**
 * Set `world` to the named scene (start, play, jackpot or end; any other name is start)
 * and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'jackpot' && name !== 'end') {
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'jackpot') {
    // Launch, then light the stalls through the real mission path: the fifth opens
    // multiball and the jackpot ramp. Keep the banner up for the screenshot.
    simulate(world, 2, FLIP_Y, 0.7);
    for (let index = 0; index < 5; index += 1) world.lightTarget(index);
    world.state.bannerTimer = 30;
    // Fireworks live 0.9-1.6 s from the fifth lamp, so the settle must stay
    // well inside that: a longer run lets them die before the frame is drawn.
    simulate(world, 0.2, FLIP_Y, 0.7);
    return { screen: SCREEN_PLAY, best: world.state.score };
  }
  if (name === 'end') {
    // A hurried player: never flips in time, so all three balls drain.
    for (let index = 0; index < END_LIMIT_SECONDS / STEP; index += 1) {
      const input = autopilot(world.state, 900, 0.75);
      world.step(STEP, {
        leftHeld: input.left,
        rightHeld: input.right,
        plungerHeld: input.plungerHeld,
        plungerReleased: input.plungerReleased,
      });
      if (world.state.gameOver) break;
    }
    return { screen: SCREEN_OVER, best: world.state.score };
  }
  // Play: a decent player keeps the ball alive, so bumpers and lamps light up.
  // Stop as soon as the combo multiplier is showing (x3) with a lamp lit, so the
  // frame shows the depth: otherwise play out the full scene.
  for (let elapsed = 0; elapsed < PLAY_LIMIT_SECONDS; elapsed += 0.25) {
    simulate(world, 0.25, FLIP_Y, 0.7);
    if (world.state.mult >= 3 && world.state.lamps.some((lit) => lit)) break;
    if (elapsed >= PLAY_SECONDS && world.state.score >= 1000) break;
  }
  return { screen: SCREEN_PLAY, best: world.state.score };
}
