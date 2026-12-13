// Keyboard and mouse, translated into the world's hands: press/release for the main action
// (charge, strike, reel), keys for spot/bait/panels, and clicks that first try the buttons.
// Pointer positions are mapped back into the 1280x720 logical field.
import { FIELD } from './config.js';

const PRESS_KEYS = new Set(['Space', 'Enter']);
const WORLD_KEYS = new Set([
  'Digit1', 'Digit2', 'Digit3', 'KeyQ', 'KeyW', 'KeyE', 'KeyS', 'KeyL', 'KeyR', 'Escape',
]);

export function createInput(canvas, world, audio) {
  let pressHeld = false;

  function toField(event) {
    const rect = canvas.getBoundingClientRect();
    const scale = Math.min(rect.width / FIELD.width, rect.height / FIELD.height);
    const x = (event.clientX - rect.left - (rect.width - FIELD.width * scale) / 2) / scale;
    const y = (event.clientY - rect.top - (rect.height - FIELD.height * scale) / 2) / scale;
    return { x, y };
  }

  window.addEventListener('keydown', (event) => {
    if (PRESS_KEYS.has(event.code)) {
      event.preventDefault();
      if (!event.repeat && !pressHeld) {
        pressHeld = true;
        world.press();
      }
    } else if (WORLD_KEYS.has(event.code)) {
      world.key(event.code);
    } else if (event.code === 'KeyM' && !event.repeat) {
      audio.toggleMute();
    }
  });
  window.addEventListener('keyup', (event) => {
    if (PRESS_KEYS.has(event.code) && pressHeld) {
      pressHeld = false;
      world.release();
    }
  });
  canvas.addEventListener('pointerdown', (event) => {
    const { x, y } = toField(event);
    if (world.click(x, y)) return;
    if (!pressHeld) {
      pressHeld = true;
      world.press();
    }
  });
  window.addEventListener('pointerup', () => {
    if (pressHeld) {
      pressHeld = false;
      world.release();
    }
  });
  window.addEventListener('blur', () => {
    if (pressHeld) {
      pressHeld = false;
      world.release();
    }
  });
}
