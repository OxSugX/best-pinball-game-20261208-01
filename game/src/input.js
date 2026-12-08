// Keyboard and pointer input. Flippers are held keys; the plunger is hold-to-charge and
// release-to-launch; one-shot presses (start, restart, pause) are queued as bit flags and
// taken once by the loop, so a press between two frames is never lost or counted twice.

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;

const LEFT_KEYS = new Set(['ArrowLeft', 'KeyZ']);
const RIGHT_KEYS = new Set(['ArrowRight', 'KeyM', 'Slash']);
const PLUNGER_KEYS = new Set(['Space', 'ArrowDown']);
const CONFIRM_KEYS = new Set(['Enter']);
const PAUSE_KEYS = new Set(['KeyP', 'Escape']);

export function createInput(target) {
  let left = false;
  let right = false;
  let plunger = false;
  let actions = 0;
  let plungerReleased = false;

  function pressPlunger() {
    if (!plunger) {
      plunger = true;
      actions |= ACTION_CONFIRM;
    }
  }

  window.addEventListener('keydown', (event) => {
    if (LEFT_KEYS.has(event.code)) left = true;
    else if (RIGHT_KEYS.has(event.code)) right = true;
    else if (PLUNGER_KEYS.has(event.code)) {
      if (!event.repeat) pressPlunger();
    } else if (CONFIRM_KEYS.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (PAUSE_KEYS.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else return;
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    if (LEFT_KEYS.has(event.code)) left = false;
    else if (RIGHT_KEYS.has(event.code)) right = false;
    else if (PLUNGER_KEYS.has(event.code)) {
      if (plunger) {
        plunger = false;
        plungerReleased = true;
      }
    }
  });
  // A key released while the tab is hidden never sends keyup: let go of everything on blur.
  window.addEventListener('blur', () => {
    left = false;
    right = false;
    if (plunger) {
      plunger = false;
      plungerReleased = true;
    }
  });

  // Mouse / touch: left half flips left, right half flips right; holding in the plunger
  // lane (right edge) charges the plunger instead. A tap anywhere confirms.
  let pointerSide = null;
  let pointerPlunger = false;
  target.addEventListener('pointerdown', (event) => {
    const rect = target.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * 540;
    if (x > 470) {
      pointerPlunger = true;
      pressPlunger();
    } else if (x < 270) {
      pointerSide = 'left';
      left = true;
    } else {
      pointerSide = 'right';
      right = true;
    }
    actions |= ACTION_CONFIRM;
  });
  function pointerUp() {
    if (pointerSide === 'left') left = false;
    if (pointerSide === 'right') right = false;
    if (pointerPlunger) {
      pointerPlunger = false;
      if (plunger) {
        plunger = false;
        plungerReleased = true;
      }
    }
    pointerSide = null;
  }
  target.addEventListener('pointerup', pointerUp);
  target.addEventListener('pointercancel', pointerUp);

  return {
    /** Held flipper states, for the physics step. */
    leftHeld() {
      return left;
    },
    rightHeld() {
      return right;
    },
    plungerHeld() {
      return plunger;
    },
    /** True once when the plunger key or pointer is released after a charge. */
    takePlungerReleased() {
      const released = plungerReleased;
      plungerReleased = false;
      return released;
    },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
