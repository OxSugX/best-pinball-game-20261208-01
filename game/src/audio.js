// Tiny WebAudio sound effects, all synthesized in code: no audio files, no network.
// The context is created on the first user gesture; until then every call is silent.

export function createAudio() {
  let context = null;

  function ensure() {
    if (context) return context;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return null;
      context = new AudioContext();
    } catch {
      return null;
    }
    return context;
  }

  function tone(freq, duration, type, volume, slideTo) {
    const ctx = ensure();
    if (!ctx || ctx.state === 'suspended') return;
    try {
      const oscillator = ctx.createOscillator();
      const gain = ctx.createGain();
      oscillator.type = type;
      oscillator.frequency.setValueAtTime(freq, ctx.currentTime);
      if (slideTo) oscillator.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + duration);
      gain.gain.setValueAtTime(volume, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
      oscillator.connect(gain);
      gain.connect(ctx.destination);
      oscillator.start();
      oscillator.stop(ctx.currentTime + duration);
    } catch {
      // Sound is garnish: a failed beep never stops the game.
    }
  }

  return {
    /** Call from any user gesture so later sounds are allowed to play. */
    unlock() {
      const ctx = ensure();
      if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
    },
    flip() {
      tone(180, 0.07, 'square', 0.12, 90);
    },
    bumper() {
      tone(880, 0.12, 'sine', 0.2, 1320);
    },
    sling() {
      tone(320, 0.06, 'square', 0.12, 240);
    },
    target() {
      tone(660, 0.09, 'triangle', 0.18, 990);
    },
    rollover() {
      tone(520, 0.08, 'sine', 0.15, 780);
    },
    ramp() {
      tone(440, 0.16, 'triangle', 0.18, 880);
    },
    orbit() {
      tone(740, 0.1, 'sine', 0.14, 1100);
    },
    launch() {
      tone(220, 0.25, 'sawtooth', 0.1, 660);
    },
    skill() {
      [523, 659, 784, 1046].forEach((freq, index) => {
        setTimeout(() => tone(freq, 0.14, 'triangle', 0.18), index * 70);
      });
    },
    jackpot() {
      [523, 659, 784, 1046, 1318, 1568].forEach((freq, index) => {
        setTimeout(() => tone(freq, 0.2, 'triangle', 0.2), index * 80);
      });
    },
    drain() {
      tone(330, 0.35, 'sawtooth', 0.12, 110);
    },
  };
}
