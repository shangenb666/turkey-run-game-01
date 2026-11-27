// Synthesised sound, WebAudio only — no files, no network. A handful of
// tiny oscillator phrases stand in for the farmyard: a chirp for a jump, a
// pop for corn, a thud for a crash, a gobble when a run starts, a sting
// for the dinner table and a jingle for the pardon.
//
// The context is created lazily on the first user gesture (browsers
// insist), so title screens and staged screenshots stay silent, and every
// call is wrapped so a missing AudioContext can never break the game.

import { EVENT_CAUGHT, EVENT_CORN, EVENT_ESCAPED, EVENT_HIT, EVENT_HOP, EVENT_JUMP } from './world.js';

export function createAudio() {
  let context = null;
  let master = null;
  let muted = false;

  function ensure() {
    if (context) return context;
    try {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return null;
      context = new Ctor();
      // Every tone routes through one master gain, so a crash landing on
      // the same frame as a corn pop can never clip into a square buzz.
      master = context.createGain();
      master.gain.value = 0.9;
      master.connect(context.destination);
    } catch {
      context = null;
      master = null;
    }
    return context;
  }

  /** One oscillator phrase: a glide between two notes, then gone. */
  function tone({ from, to, seconds, type = 'square', gain = 0.05, delay = 0 }) {
    const ac = ensure();
    if (!ac || muted) return;
    try {
      const start = ac.currentTime + delay;
      const osc = ac.createOscillator();
      const amp = ac.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(from, start);
      osc.frequency.exponentialRampToValueAtTime(Math.max(30, to), start + seconds);
      amp.gain.setValueAtTime(gain, start);
      amp.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
      osc.connect(amp).connect(master ?? ac.destination);
      osc.start(start);
      osc.stop(start + seconds + 0.02);
    } catch {
      // Sound is garnish; never let it sink the run.
    }
  }

  return {
    /** Call from a click or keypress so the browser allows sound later. */
    unlock() {
      const ac = ensure();
      if (ac && ac.state === 'suspended') ac.resume().catch(() => {});
    },
    get muted() {
      return muted;
    },
    toggleMuted() {
      muted = !muted;
      return muted;
    },
    /** The two-note gobble that starts a run. */
    gobble() {
      tone({ from: 210, to: 130, seconds: 0.11, type: 'sawtooth', gain: 0.06 });
      tone({ from: 190, to: 120, seconds: 0.13, type: 'sawtooth', gain: 0.06, delay: 0.13 });
    },
    /** Play whatever a step's event flags call for. */
    play(events) {
      if (!events || muted) return;
      if (events & EVENT_JUMP) tone({ from: 480, to: 920, seconds: 0.1, type: 'square', gain: 0.04 });
      if (events & EVENT_HOP) tone({ from: 700, to: 1180, seconds: 0.08, type: 'square', gain: 0.035 });
      if (events & EVENT_CORN) tone({ from: 880, to: 1420, seconds: 0.07, type: 'sine', gain: 0.06 });
      if (events & EVENT_HIT) tone({ from: 170, to: 55, seconds: 0.2, type: 'sawtooth', gain: 0.08 });
      if (events & EVENT_CAUGHT) {
        tone({ from: 392, to: 380, seconds: 0.16, type: 'triangle', gain: 0.07 });
        tone({ from: 330, to: 318, seconds: 0.16, type: 'triangle', gain: 0.07, delay: 0.17 });
        tone({ from: 262, to: 180, seconds: 0.3, type: 'triangle', gain: 0.08, delay: 0.34 });
      }
      if (events & EVENT_ESCAPED) {
        [523, 659, 784, 1047].forEach((note, i) => {
          tone({ from: note, to: note, seconds: 0.13, type: 'triangle', gain: 0.06, delay: i * 0.11 });
        });
      }
    },
  };
}
