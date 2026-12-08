// Drawing only: the world's state and the current screen in, pixels out. The 540x960
// playfield is scaled to fit the window and centred. Everything is drawn in code:
// batik trim, string lights, stall awnings, lantern bumpers, a gold scoreboard strip.
import { BALL, BUMPER, FIELD, FLIPPER, FONT, PALETTE, PLUNGE, ROLLOVER, SLING, STALLS, TARGET } from './config.js';
import { RAMP_ARCH, WALLS } from './table.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const LAMP_COLORS = ['#ffd166', '#ff5d8f', '#7ee0c2', '#ff8c42', '#c77dff'];
const STRIP_HEIGHT = 46;

function formatScore(value) {
  return String(value).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const fonts = new Map();

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  function font(size, bold) {
    const key = `${size}:${bold ? 1 : 0}`;
    if (!fonts.has(key)) fonts.set(key, `${bold ? '700 ' : ''}${size}px ${FONT}`);
    return fonts.get(key);
  }

  function text(value, x, y, size, color, align, bold) {
    context.font = font(size, bold);
    context.fillStyle = color;
    context.textAlign = align;
    context.textBaseline = 'alphabetic';
    context.fillText(value, x, y);
  }

  function circle(x, y, radius, color) {
    context.fillStyle = color;
    context.beginPath();
    context.arc(x, y, radius, 0, Math.PI * 2);
    context.fill();
  }

  function drawTrim(state) {
    // Batik diamonds along the outer margins, in gold on dark.
    context.fillStyle = PALETTE.trimDark;
    for (let y = 20; y < FIELD.height - 10; y += 28) {
      for (const x of [10, 530]) {
        context.save();
        context.translate(x, y);
        context.rotate(Math.PI / 4);
        context.fillRect(-4, -4, 8, 8);
        context.restore();
      }
    }
    for (let x = 40; x < FIELD.width - 30; x += 28) {
      context.save();
      context.translate(x, 950);
      context.rotate(Math.PI / 4);
      context.fillRect(-4, -4, 8, 8);
      context.restore();
    }
  }

  function drawStringLights(state) {
    // Coloured bulbs along the top arc, blinking in turn.
    for (let index = 0; index <= 20; index += 1) {
      const angle = Math.PI + (index / 20) * Math.PI;
      const x = 270 + Math.cos(angle) * 236;
      const y = 260 + Math.sin(angle) * 236;
      const lit = Math.floor(state.time * 3 + index) % 4 !== 0;
      circle(x, y, 3.5, lit ? LAMP_COLORS[index % LAMP_COLORS.length] : PALETTE.lampOff);
    }
  }

  function drawWalls() {
    context.strokeStyle = PALETTE.wall;
    context.lineWidth = 4;
    context.lineJoin = 'round';
    context.beginPath();
    for (let index = 0; index < WALLS.length; index += 1) {
      const wall = WALLS[index];
      context.moveTo(wall.x1, wall.y1);
      context.lineTo(wall.x2, wall.y2);
    }
    context.stroke();
    // Plunger lane shading.
    context.fillStyle = PALETTE.lane;
    context.fillRect(476, 258, 30, 654);
    context.strokeStyle = PALETTE.trim;
    context.lineWidth = 1.5;
    context.strokeRect(476, 258, 30, 654);
  }

  function drawRollovers(state) {
    for (let index = 0; index < ROLLOVER.centres.length; index += 1) {
      const centre = ROLLOVER.centres[index];
      if (state.rollovers[index]) {
        context.shadowColor = PALETTE.lampOn;
        context.shadowBlur = 12;
        circle(centre.x, centre.y, ROLLOVER.radius, PALETTE.lampOn);
        context.shadowBlur = 0;
      } else {
        context.strokeStyle = PALETTE.orbit;
        context.lineWidth = 2;
        context.beginPath();
        context.arc(centre.x, centre.y, ROLLOVER.radius, 0, Math.PI * 2);
        context.stroke();
      }
    }
  }

  function drawBumpers(state) {
    for (let index = 0; index < BUMPER.centres.length; index += 1) {
      const centre = BUMPER.centres[index];
      const flashing = state.bumperFlash[index] > 0;
      if (flashing) {
        context.shadowColor = PALETTE.bumperLit;
        context.shadowBlur = 18;
      }
      circle(centre.x, centre.y, BUMPER.radius, flashing ? PALETTE.bumperLit : PALETTE.bumper);
      context.shadowBlur = 0;
      context.strokeStyle = '#7a1f1a';
      context.lineWidth = 3;
      context.beginPath();
      context.arc(centre.x, centre.y, BUMPER.radius - 6, 0, Math.PI * 2);
      context.stroke();
      circle(centre.x - 7, centre.y - 7, 5, 'rgba(255,255,255,0.5)');
    }
  }

  function drawTargets(state) {
    for (let index = 0; index < STALLS.length; index += 1) {
      const stall = STALLS[index];
      const lit = state.lamps[index];
      const x = stall.x;
      const y = TARGET.y;
      if (lit) {
        context.shadowColor = PALETTE.lampOn;
        context.shadowBlur = 14;
      }
      // Stall body and striped awning.
      context.fillStyle = lit ? PALETTE.lampOn : PALETTE.target;
      context.fillRect(x - 13, y - 8, 26, 22);
      context.shadowBlur = 0;
      for (let stripe = 0; stripe < 3; stripe += 1) {
        context.fillStyle = stripe % 2 === 0 ? '#fdfdfd' : PALETTE.bumper;
        context.fillRect(x - 13 + stripe * 9, y - 16, 9, 8);
      }
      context.fillStyle = PALETTE.text;
      context.font = font(9, true);
      context.textAlign = 'center';
      context.fillText(stall.name.toUpperCase(), x, y + 28);
    }
  }

  function drawSlings(state) {
    const defs = [
      { a: SLING.left, flash: state.slingFlash[0] },
      { a: SLING.right, flash: state.slingFlash[1] },
    ];
    for (const def of defs) {
      const { a } = def;
      context.fillStyle = def.flash > 0 ? '#c9fff0' : PALETTE.sling;
      context.beginPath();
      context.moveTo(a.x1, a.y1);
      context.lineTo(a.x2, a.y2);
      context.lineTo(a.x1, a.y2);
      context.closePath();
      context.fill();
    }
  }

  function drawRamp(state) {
    context.strokeStyle = state.jackpotLit ? PALETTE.jackpot : PALETTE.trim;
    context.lineWidth = state.jackpotLit ? 5 : 3;
    if (state.jackpotLit) {
      context.shadowColor = PALETTE.jackpot;
      context.shadowBlur = 16;
    }
    context.beginPath();
    context.moveTo(RAMP_ARCH.x1, RAMP_ARCH.y1);
    context.quadraticCurveTo(RAMP_ARCH.cx, RAMP_ARCH.cy, RAMP_ARCH.x2, RAMP_ARCH.y2);
    context.stroke();
    context.shadowBlur = 0;
    text(state.jackpotLit ? 'JACKPOT 100.000' : 'RAMP', 270, 452, 13, state.jackpotLit ? PALETTE.jackpot : PALETTE.muted, 'center', true);
  }

  function drawFlippers(state) {
    for (let index = 0; index < state.flippers.length; index += 1) {
      const flipper = state.flippers[index];
      const tipX = flipper.pivot.x + Math.cos(flipper.angle) * FLIPPER.length;
      const tipY = flipper.pivot.y + Math.sin(flipper.angle) * FLIPPER.length;
      context.strokeStyle = '#8a6d1f';
      context.lineWidth = FLIPPER.radius * 2 + 3;
      context.lineCap = 'round';
      context.beginPath();
      context.moveTo(flipper.pivot.x, flipper.pivot.y);
      context.lineTo(tipX, tipY);
      context.stroke();
      context.strokeStyle = PALETTE.flipper;
      context.lineWidth = FLIPPER.radius * 2;
      context.beginPath();
      context.moveTo(flipper.pivot.x, flipper.pivot.y);
      context.lineTo(tipX, tipY);
      context.stroke();
      circle(flipper.pivot.x, flipper.pivot.y, 6, '#8a6d1f');
    }
  }

  function drawBalls(state) {
    for (let index = 0; index < state.balls.length; index += 1) {
      const ball = state.balls[index];
      context.shadowColor = PALETTE.ballGlow;
      context.shadowBlur = 10;
      circle(ball.x, ball.y, ball.r, PALETTE.ball);
      context.shadowBlur = 0;
      circle(ball.x - 3, ball.y - 3, 2.5, '#ffffff');
    }
  }

  function drawPlungerGauge(state) {
    if (!state.serving) return;
    const x = 520;
    const top = 700;
    const height = 200;
    context.strokeStyle = PALETTE.muted;
    context.lineWidth = 1.5;
    context.strokeRect(x, top, 10, height);
    // The green skill window on the gauge.
    const skillTop = top + height * (1 - PLUNGE.skillHigh);
    const skillHeight = height * (PLUNGE.skillHigh - PLUNGE.skillLow);
    context.fillStyle = 'rgba(126,224,194,0.55)';
    context.fillRect(x, skillTop, 10, skillHeight);
    const fillHeight = height * state.charge;
    context.fillStyle = PALETTE.plunger;
    context.fillRect(x, top + height - fillHeight, 10, fillHeight);
    text('SKILL', x + 5, top - 8, 9, PALETTE.plunger, 'center', true);
    // The spring under the resting ball.
    context.strokeStyle = PALETTE.plunger;
    context.lineWidth = 2;
    context.beginPath();
    context.moveTo(491, 912);
    for (let step = 0; step < 4; step += 1) {
      context.lineTo(491 + (step % 2 === 0 ? 6 : -6), 918 + step * 5);
    }
    context.lineTo(491, 938);
    context.stroke();
  }

  function drawFireworks(state) {
    for (let index = 0; index < state.fireworks.length; index += 1) {
      const spark = state.fireworks[index];
      context.globalAlpha = Math.max(0, spark.life);
      circle(spark.x, spark.y, 3, spark.color);
    }
    context.globalAlpha = 1;
  }

  function drawHud(state, best) {
    context.fillStyle = 'rgba(13,7,22,0.85)';
    context.fillRect(0, 0, FIELD.width, STRIP_HEIGHT);
    context.fillStyle = PALETTE.trim;
    context.fillRect(0, STRIP_HEIGHT, FIELD.width, 2);
    text(`SKOR ${formatScore(state.score)}`, 12, 30, 20, PALETTE.text, 'left', true);
    text(`×${state.mult}`, FIELD.width / 2, 30, 20, state.mult > 1 ? PALETTE.lampOn : PALETTE.muted, 'center', true);
    let ballsText = '';
    for (let ball = 0; ball < state.ballsLeft; ball += 1) ballsText += '●';
    text(ballsText, FIELD.width - 12, 30, 16, PALETTE.flipper, 'right', true);
    // Mission lamps: LIMA LAMPU row under the strip.
    text('LIMA LAMPU', 12, 66, 10, PALETTE.muted, 'left', true);
    for (let index = 0; index < 5; index += 1) {
      const x = 108 + index * 26;
      circle(x, 62, 7, state.lamps[index] ? LAMP_COLORS[index] : PALETTE.lampOff);
      if (state.lamps[index]) {
        context.strokeStyle = LAMP_COLORS[index];
        context.lineWidth = 1.5;
        context.beginPath();
        context.arc(x, 62, 10, 0, Math.PI * 2);
        context.stroke();
      }
    }
    text(`BEST ${formatScore(best)}`, FIELD.width - 12, 66, 10, PALETTE.muted, 'right', true);
    if (state.banner) {
      const alpha = Math.min(1, state.bannerTimer);
      context.globalAlpha = alpha;
      context.fillStyle = 'rgba(13,7,22,0.8)';
      const width = 380;
      context.fillRect((FIELD.width - width) / 2, 120, width, 44);
      context.strokeStyle = PALETTE.jackpot;
      context.lineWidth = 2;
      context.strokeRect((FIELD.width - width) / 2, 120, width, 44);
      text(state.banner, FIELD.width / 2, 150, 20, PALETTE.jackpot, 'center', true);
      context.globalAlpha = 1;
    }
  }

  function drawPanel(title, lines, prompt) {
    const width = 440;
    const height = 150 + lines.length * 30 + 70;
    const x = (FIELD.width - width) / 2;
    const y = (FIELD.height - height) / 2;
    context.fillStyle = 'rgba(13,7,22,0.92)';
    context.fillRect(x, y, width, height);
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 3;
    context.strokeRect(x, y, width, height);
    text(title, FIELD.width / 2, y + 64, 40, PALETTE.trim, 'center', true);
    for (let index = 0; index < lines.length; index += 1) {
      text(lines[index], FIELD.width / 2, y + 110 + index * 30, 17, PALETTE.muted, 'center');
    }
    text(prompt, FIELD.width / 2, y + height - 30, 18, PALETTE.lampOn, 'center', true);
  }

  function drawTable(state) {
    const gradient = context.createLinearGradient(0, 0, 0, FIELD.height);
    gradient.addColorStop(0, PALETTE.skyTop);
    gradient.addColorStop(1, PALETTE.skyBottom);
    context.fillStyle = gradient;
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    drawTrim(state);
    drawWalls();
    drawStringLights(state);
    drawRollovers(state);
    drawBumpers(state);
    drawTargets(state);
    drawSlings(state);
    drawRamp(state);
    drawFlippers(state);
    drawBalls(state);
    drawPlungerGauge(state);
    drawFireworks(state);
  }

  /** Paint one frame: the table, then the HUD or a panel for the screen the game is on. */
  function draw(state, screen, best) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    drawTable(state);
    if (screen === SCREEN_TITLE) {
      drawHud(state, best);
      drawPanel('PASAR MALAM', [
        'Pinball pasar malam: nyalakan 5 lapak,',
        'buka multiball, kejar jackpot 100.000.',
        'Flipper: ← → atau Z / M. Plunger: tahan Spasi, lepas.',
        'Tembak di zona hijau untuk skill shot +25.000.',
      ], 'Tekan Spasi atau klik untuk main');
      return;
    }
    drawHud(state, best);
    if (screen === SCREEN_PAUSED) {
      drawPanel('Jeda', ['Bola menunggu.'], 'Tekan P untuk lanjut');
    } else if (screen === SCREEN_OVER) {
      drawPanel('Habis!', [
        `Skor akhir ${formatScore(state.score)}`,
        `Terbaik ${formatScore(best)}`,
        state.score >= best && state.score > 0 ? 'Rekor baru!' : 'Coba lagi, kejar lampunya.',
      ], 'Tekan Spasi atau klik — MAIN LAGI');
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw };
}
