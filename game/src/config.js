// Every tuning number, score value and colour in one place. The playfield is a fixed
// 540x960 portrait area; the renderer scales it to the window, so no rule below depends
// on the screen size. All art is drawn in code: a neon Indonesian night market.

export const FIELD = { width: 540, height: 960 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;
/** Physics substeps per fixed step, for a stable ball at high speed. */
export const SUBSTEPS = 2;

export const BALL = { radius: 9, maxSpeed: 2400 };
export const GRAVITY = 1300;

export const BALLS_PER_GAME = 3;

/** Plunger launch: upward speed from charge 0..1. Charge in the skill window scores. */
export const PLUNGE = { minSpeed: 850, extraSpeed: 1250, skillLow: 0.62, skillHigh: 0.8 };
/** The drain line: a ball below it (outside the plunger lane) is lost. */
export const DRAIN_Y = 930;

export const FLIPPER = {
  length: 76,
  radius: 9,
  leftPivot: { x: 185, y: 872 },
  rightPivot: { x: 355, y: 872 },
  /** Rest angle (tip down toward the drain) and active angle (tip up), in radians. */
  restAngle: 0.49,
  activeAngle: -0.49,
  /** Angular speed up and back down, radians per second. */
  swingSpeed: 17,
  returnSpeed: 9,
  /** Extra kick along the flipper normal while it snaps up. */
  snapKick: 300,
};

export const BUMPER = {
  radius: 26,
  /** Impulse away from the bumper centre on a hit. */
  impulse: 640,
  points: 1000,
  centres: [
    { x: 195, y: 330 },
    { x: 345, y: 330 },
    { x: 270, y: 235 },
  ],
};

export const SLING = {
  points: 100,
  impulse: 520,
  left: { x1: 108, y1: 748, x2: 182, y2: 806 },
  right: { x1: 432, y1: 748, x2: 358, y2: 806 },
};

/** The five night-market stalls of the LIMA LAMPU mission ladder. */
export const STALLS = [
  { name: 'Sate', x: 100 },
  { name: 'Es Teh', x: 170 },
  { name: 'Kembang Api', x: 240 },
  { name: 'Gamelan', x: 310 },
  { name: 'Wayang', x: 380 },
];
export const TARGET = { y: 560, radius: 14, points: 500 };

export const ROLLOVER = {
  radius: 15,
  points: 500,
  centres: [
    { x: 150, y: 170 },
    { x: 270, y: 145 },
    { x: 390, y: 170 },
  ],
};

export const ORBIT = { points: 1000, cooldown: 1.0 };
export const RAMP = { points: 2500, gateY: 455, gateX1: 225, gateX2: 315, minSpeed: 450 };
export const SKILL_SHOT_POINTS = 25000;
export const JACKPOT_POINTS = 100000;

/** Combo: consecutive bumper / rollover / target / ramp / orbit hits without a flipper touch. */
export const COMBO = [
  { hits: 0, mult: 1 },
  { hits: 2, mult: 2 },
  { hits: 3, mult: 3 },
  { hits: 6, mult: 5 },
];

export const PALETTE = {
  backdrop: '#0d0716',
  skyTop: '#1b0f33',
  skyBottom: '#2a1245',
  wall: '#3d2b63',
  trim: '#f2c94c',
  trimDark: '#8a6d1f',
  bumper: '#e5534b',
  bumperLit: '#ffd166',
  flipper: '#f2c94c',
  ball: '#fdfdfd',
  ballGlow: '#ffd166',
  text: '#f5efe0',
  muted: '#b9a8d9',
  panel: '#241640',
  panelEdge: '#f2c94c',
  lane: '#241640',
  lampOff: '#4a3566',
  lampOn: '#ffd166',
  jackpot: '#ff5d8f',
  plunger: '#7ee0c2',
  sling: '#7ee0c2',
  target: '#ff8c42',
  orbit: '#7ee0c2',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'pasar-malam.best';
