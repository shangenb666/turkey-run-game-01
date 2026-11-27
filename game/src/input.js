// Input: keyboard, mouse and touch, reduced to the three things the game
// asks about — a jump that was just pressed, whether duck is held, and a
// "primary action" (start / restart) that was just pressed. The world
// never reads the DOM; main.js polls this module each frame and hands the
// world a plain controls object, which is also what the screenshot
// autopilots fabricate.
//
// Keys: SPACE / ↑ / W jump and act as the primary action; ↓ / S duck;
// P / ESC pause; M mute. A mouse click or tap is a jump (and the primary
// action on menus); pressing the lower half of the screen and holding
// ducks, for thumbs.

export function createInput(target) {
  const held = new Set();
  let jumpQueued = false;
  let actionQueued = false;
  let pauseQueued = false;
  let muteQueued = false;
  let pointerDuck = false;

  function press(code) {
    if (code === 'Space' || code === 'ArrowUp' || code === 'KeyW') {
      jumpQueued = true;
      actionQueued = true;
    }
    // Enter is a menu-only primary action: it starts and restarts runs
    // but never jumps, for players who navigate by keyboard alone.
    if (code === 'Enter') actionQueued = true;
    if (code === 'KeyP' || code === 'Escape') pauseQueued = true;
    if (code === 'KeyM') muteQueued = true;
    held.add(code);
  }

  function onKeyDown(event) {
    if (event.repeat) {
      held.add(event.code);
      return;
    }
    // Keep the page from scrolling or the button from re-firing on space.
    if (event.code === 'Space' || event.code.startsWith('Arrow')) event.preventDefault();
    press(event.code);
  }

  function onKeyUp(event) {
    held.delete(event.code);
  }

  function onPointerDown(event) {
    const rect = target.getBoundingClientRect();
    const y = (event.clientY - rect.top) / Math.max(1, rect.height);
    if (y > 0.62) {
      pointerDuck = true;
    } else {
      jumpQueued = true;
      actionQueued = true;
    }
  }

  function onPointerUp() {
    pointerDuck = false;
  }

  function onBlur() {
    held.clear();
    pointerDuck = false;
  }

  target.addEventListener('keydown', onKeyDown);
  target.addEventListener('keyup', onKeyUp);
  target.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointerup', onPointerUp);
  window.addEventListener('blur', onBlur);

  return {
    /** The controls for one frame; jump/action/pause/mute are consumed. */
    poll() {
      const controls = {
        jump: jumpQueued,
        duck: held.has('ArrowDown') || held.has('KeyS') || pointerDuck,
        action: actionQueued,
        pause: pauseQueued,
        mute: muteQueued,
      };
      jumpQueued = false;
      actionQueued = false;
      pauseQueued = false;
      muteQueued = false;
      return controls;
    },
    /** Forget everything, e.g. when a run restarts. */
    reset() {
      held.clear();
      jumpQueued = false;
      actionQueued = false;
      pauseQueued = false;
      muteQueued = false;
      pointerDuck = false;
    },
    destroy() {
      target.removeEventListener('keydown', onKeyDown);
      target.removeEventListener('keyup', onKeyUp);
      target.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('blur', onBlur);
    },
  };
}
