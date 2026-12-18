// One layer of actions over the keyboard and a gamepad (DualSense in the
// browser's standard layout). Scenes poll it: `input.justPressed('confirm')`.

const KEYS = {
  ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down',
  ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
  Enter: 'confirm', Space: 'confirm', NumpadEnter: 'confirm',
  Escape: 'cancel', Backspace: 'cancel', KeyP: 'pause',
};
const BUTTONS = { 0: 'confirm', 1: 'cancel', 9: 'pause', 12: 'up', 13: 'down', 14: 'left', 15: 'right' };
const LABELS = {
  keyboard: { confirm: 'Enter', cancel: 'Esc', pause: 'P', up: '↑', down: '↓', left: '←', right: '→' },
  gamepad: { confirm: '✕', cancel: '○', pause: 'Options', up: '↑', down: '↓', left: '←', right: '→' },
};
const ACTIONS = ['up', 'down', 'left', 'right', 'confirm', 'cancel', 'pause'];

export const mapKey = (code) => KEYS[code] ?? null;
export const mapButton = (index) => BUTTONS[index] ?? null;

class InputHub {
  constructor() {
    this.lastDevice = 'keyboard';
    this.held = { keyboard: new Set(), gamepad: new Set() };
    this.pending = new Set();
    this.pressed = new Set();
    this.typed = '';
    this.disconnectListeners = new Set();
    if (typeof window === 'undefined') return;
    window.addEventListener('keydown', (e) => {
      const a = mapKey(e.code);
      if (a) e.preventDefault();
      if (e.repeat) return;
      this.typed = (this.typed + e.key).slice(-8);
      if (!a) return;
      this.held.keyboard.add(a);
      this.pending.add(a);
      this.lastDevice = 'keyboard';
    });
    window.addEventListener('keyup', (e) => {
      const a = mapKey(e.code);
      if (a) this.held.keyboard.delete(a);
    });
    window.addEventListener('blur', () => this.held.keyboard.clear());
    window.addEventListener('gamepadconnected', () => { this.lastDevice = 'gamepad'; });
    window.addEventListener('gamepaddisconnected', () => {
      this.held.gamepad.clear();
      this.lastDevice = 'keyboard';
      this.disconnectListeners.forEach((cb) => cb());
    });
  }

  /** Called once per frame, before the scenes update. */
  update() {
    const now = new Set();
    const pads = typeof navigator !== 'undefined' && navigator.getGamepads ? navigator.getGamepads() : [];
    for (const pad of pads) {
      if (!pad) continue;
      pad.buttons.forEach((b, i) => { const a = mapButton(i); if (a && b.pressed) now.add(a); });
      const [x = 0, y = 0] = pad.axes;
      if (y < -0.5) now.add('up');
      if (y > 0.5) now.add('down');
      if (x < -0.5) now.add('left');
      if (x > 0.5) now.add('right');
    }
    for (const a of now) {
      if (!this.held.gamepad.has(a)) { this.pending.add(a); this.lastDevice = 'gamepad'; }
    }
    this.held.gamepad = now;
    this.pressed = this.pending;
    this.pending = new Set();
  }

  justPressed(a) { return this.pressed.has(a); }
  isDown(a) { return this.held.keyboard.has(a) || this.held.gamepad.has(a); }
  /** Swallow this frame's presses, so one press is not read twice. */
  consume() { this.pressed = new Set(); }
  label(a) { return LABELS[this.lastDevice][a]; }
  typedEndsWith(s) { if (!this.typed.endsWith(s)) return false; this.typed = ''; return true; }
  onDisconnect(cb) { this.disconnectListeners.add(cb); return () => this.disconnectListeners.delete(cb); }
}

export const ACTION_NAMES = ACTIONS;
export const input = new InputHub();
