// Boot and the one loop: input is read every frame, the world advances in fixed 1/60 s
// steps (several in a slow frame, none in a fast one), and the renderer paints what is
// there. The game moves between four screens: title, play, paused and game over.
//
// ?seed=N fixes the random pattern. ?shot=start|play|jackpot|end (with &seed=N) stages
// that scene instead of running the loop, paints it twice and sets window.__shotReady
// for a screenshot.
import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { EVENT_BUMPER, EVENT_DRAIN, EVENT_JACKPOT, EVENT_LAUNCH, EVENT_MULTIBALL, EVENT_OVER, EVENT_RAMP, EVENT_ROLLOVER, EVENT_SKILL, EVENT_SLING, EVENT_TARGET, createWorld } from './table.js';
import { ACTION_CONFIRM, ACTION_PAUSE, createInput } from './input.js';
import { createAudio } from './audio.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

/** Exposed for playtesting and screenshots: the live world, never the answers. */
window.__world = world;

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  // Screen readers (and anyone watching the page's text) hear the screen changes.
  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    audio.unlock();
    world.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce('Playing Pasar Malam. 3 balls. Light all five stalls for multiball.');
  }

  function endGame() {
    screen = SCREEN_OVER;
    if (world.state.score > best) {
      best = world.state.score;
      saveBest(best);
    }
    announce(`Game over. Score ${world.state.score}. Best ${best}.`);
  }

  function playSounds(events) {
    if (events & EVENT_BUMPER) audio.bumper();
    if (events & EVENT_SLING) audio.sling();
    if (events & EVENT_TARGET) audio.target();
    if (events & EVENT_ROLLOVER) audio.rollover();
    if (events & EVENT_RAMP) audio.ramp();
    if (events & EVENT_LAUNCH) audio.launch();
    if (events & EVENT_SKILL) audio.skill();
    if (events & EVENT_JACKPOT) audio.jackpot();
    if (events & EVENT_MULTIBALL) audio.jackpot();
    if (events & EVENT_DRAIN) audio.drain();
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_OVER)) startGame();
    else if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    } else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Playing.');
    }
  }

  function step() {
    if (screen === SCREEN_TITLE) return;
    const events = world.step(STEP, {
      leftHeld: screen === SCREEN_PLAY ? input.leftHeld() : false,
      rightHeld: screen === SCREEN_PLAY ? input.rightHeld() : false,
      plungerHeld: screen === SCREEN_PLAY ? input.plungerHeld() : false,
      plungerReleased: screen === SCREEN_PLAY ? input.takePlungerReleased() : false,
    });
    // A release pressed on the title screen must not launch the first ball.
    if (screen !== SCREEN_PLAY) input.takePlungerReleased();
    playSounds(events);
    if (events & EVENT_OVER) endGame();
    else if (events & EVENT_DRAIN) announce(`Ball lost. ${world.state.ballsLeft} left. Score ${world.state.score}.`);
    else if (events & EVENT_JACKPOT) announce(`Jackpot! Score ${world.state.score}.`);
    else if (events & EVENT_SKILL) announce(`Skill shot! Score ${world.state.score}.`);
    else if (events & EVENT_MULTIBALL) announce('Multiball! Jackpot ramp is lit.');
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world.state, screen, best);
  }

  // Leaving the tab pauses a running game rather than letting the ball drain unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Pasar Malam pinball. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
