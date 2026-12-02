// Keyboard, mouse and touch input. Steering is an angle around the star:
// arrow keys (or A/D) turn the ship, and moving the pointer aims it at the
// pointer's angle around the star. One-shot presses (confirm, dash, pause)
// are queued as bit flags and taken once by the loop, so a press between two
// frames is never lost and never counted twice.
import { CENTRE } from './config.js';

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_DASH = 4;

const LEFT = new Set(['ArrowLeft', 'KeyA']);
const RIGHT = new Set(['ArrowRight', 'KeyD']);
const CONFIRM = new Set(['Enter']);
const DASH = new Set(['Space', 'ShiftLeft', 'ShiftRight']);
const PAUSE = new Set(['KeyP', 'Escape']);

export function createInput(canvas) {
  let left = false;
  let right = false;
  let actions = 0;
  /** The pointer's angle around the star, or null when the pointer never aimed. */
  let pointerAngle = null;
  /** When the pointer last aimed, so stale aims stop steering. */
  let pointerAt = 0;

  window.addEventListener('keydown', (event) => {
    if (LEFT.has(event.code)) left = true;
    else if (RIGHT.has(event.code)) right = true;
    else if (CONFIRM.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (DASH.has(event.code)) {
      if (!event.repeat) actions |= ACTION_DASH | ACTION_CONFIRM;
    } else if (PAUSE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else return;
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    if (LEFT.has(event.code)) left = false;
    else if (RIGHT.has(event.code)) right = false;
  });
  // A key released while the tab is hidden never sends keyup: let go of everything on blur.
  window.addEventListener('blur', () => {
    left = false;
    right = false;
  });

  function aim(event) {
    const rect = canvas.getBoundingClientRect();
    // The canvas is scaled to fit the logical field: undo that scale first.
    const scale = Math.min(rect.width / 1280, rect.height / 720);
    const offsetX = (rect.width - 1280 * scale) / 2;
    const offsetY = (rect.height - 720 * scale) / 2;
    const x = (event.clientX - rect.left - offsetX) / scale;
    const y = (event.clientY - rect.top - offsetY) / scale;
    pointerAngle = Math.atan2(y - CENTRE.y, x - CENTRE.x);
    pointerAt = performance.now();
  }

  canvas.addEventListener('pointermove', aim);
  canvas.addEventListener('pointerdown', (event) => {
    aim(event);
    actions |= ACTION_CONFIRM | ACTION_DASH;
  });

  return {
    /** -1 to turn anticlockwise, 1 clockwise, 0 for neither or both. */
    direction() {
      return (right ? 1 : 0) - (left ? 1 : 0);
    },
    /** The pointer's aim angle, or null when it is stale or never aimed. */
    aimAngle() {
      if (pointerAngle === null) return null;
      if (performance.now() - pointerAt > 1500) return null;
      return pointerAngle;
    },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
