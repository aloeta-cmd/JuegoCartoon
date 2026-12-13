// Entrada unificada: teclado, mando y táctil.
const KEYMAP = {
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
  ArrowUp: 'up', KeyW: 'up',
  ArrowDown: 'down', KeyS: 'down',
  KeyZ: 'jump', Space: 'jump',
  KeyX: 'shoot', KeyJ: 'shoot',
  KeyC: 'dash', ShiftLeft: 'dash', ShiftRight: 'dash',
  KeyV: 'flash', KeyK: 'flash',
  KeyQ: 'swap', Tab: 'swap',
  KeyE: 'super', KeyL: 'super',
  Escape: 'pause', KeyP: 'pause',
  Enter: 'confirm',
  Backspace: 'back',
};

// Botones de mando estándar
const PADMAP = { 0: 'jump', 1: 'dash', 2: 'shoot', 3: 'flash', 4: 'super', 5: 'swap', 7: 'shoot', 6: 'flash', 9: 'pause', 8: 'back', 12: 'up', 13: 'down', 14: 'left', 15: 'right' };

const ACTIONS = ['left', 'right', 'up', 'down', 'jump', 'shoot', 'dash', 'flash', 'swap', 'super', 'pause', 'confirm', 'back'];

export class Input {
  constructor() {
    this.kb = {};
    this.touch = {};
    this.pad = {};
    this.held = {};
    this.prev = {};
    this.latch = {};
    this.tap = this.tapQueue;
    this.tapQueue = null;
    this.axisX = 0;
    this.axisY = 0;
    this.usingTouch = false;
    this.lastDevice = 'kb';
    this.onFirstGesture = null;
    ACTIONS.forEach((a) => (this.held[a] = this.prev[a] = false));

    addEventListener('keydown', (e) => {
      const a = KEYMAP[e.code];
      this.gesture();
      if (!a) return;
      e.preventDefault();
      if (!e.repeat) this.latch[a] = true;
      this.kb[a] = true;
      this.lastDevice = 'kb';
    });
    addEventListener('keyup', (e) => {
      const a = KEYMAP[e.code];
      if (a) this.kb[a] = false;
    });
    addEventListener('blur', () => {
      this.kb = {};
      this.touch = {};
    });
    addEventListener('pointerdown', () => this.gesture(), { capture: true });
    this.toLogical = null; // lo asigna main: px de pantalla -> coords del juego
    this.tapQueue = null;
    const canvas = document.getElementById('game');
    canvas?.addEventListener('pointerdown', (e) => {
      if (!this.toLogical) return;
      this.tapQueue = this.toLogical(e.clientX, e.clientY);
    });
    this.setupTouch();
  }

  gesture() {
    if (this.onFirstGesture) {
      const f = this.onFirstGesture;
      this.onFirstGesture = null;
      f();
    }
  }

  setupTouch() {
    const isTouch = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
    if (isTouch) this.enableTouch();
    addEventListener('touchstart', () => this.enableTouch(), { once: true, passive: true });

    // botones
    document.querySelectorAll('#touch .tb').forEach((b) => {
      const k = b.dataset.k;
      const down = (e) => {
        e.preventDefault();
        b.setPointerCapture?.(e.pointerId);
        this.touch[k] = true;
        this.latch[k] = true;
        b.classList.add('on');
        this.lastDevice = 'touch';
        if (k === 'jump' || k === 'shoot') this.latch.confirm = true;
      };
      const up = (e) => {
        e.preventDefault();
        this.touch[k] = false;
        b.classList.remove('on');
      };
      b.addEventListener('pointerdown', down);
      b.addEventListener('pointerup', up);
      b.addEventListener('pointercancel', up);
      b.addEventListener('lostpointercapture', up);
      b.addEventListener('contextmenu', (e) => e.preventDefault());
    });

    // palanca virtual
    const stick = document.getElementById('stick');
    const knob = document.getElementById('stick-knob');
    if (!stick) return;
    let id = null;
    const move = (e) => {
      const r = stick.getBoundingClientRect();
      const cx = r.left + r.width / 2;
      const cy = r.top + r.height / 2;
      let dx = (e.clientX - cx) / (r.width / 2);
      let dy = (e.clientY - cy) / (r.height / 2);
      const m = Math.hypot(dx, dy);
      if (m > 1) {
        dx /= m;
        dy /= m;
      }
      knob.style.transform = `translate(${dx * 40}px, ${dy * 40}px)`;
      const prevUp = this.touch.up;
      const prevDown = this.touch.down;
      this.touch.left = dx < -0.35;
      this.touch.right = dx > 0.35;
      this.touch.up = dy < -0.5;
      this.touch.down = dy > 0.55;
      if (this.touch.up && !prevUp) this.latch.up = true;
      if (this.touch.down && !prevDown) this.latch.down = true;
    };
    stick.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      id = e.pointerId;
      stick.setPointerCapture(id);
      this.lastDevice = 'touch';
      move(e);
    });
    stick.addEventListener('pointermove', (e) => {
      if (e.pointerId === id) move(e);
    });
    const end = (e) => {
      if (e.pointerId !== id) return;
      id = null;
      knob.style.transform = '';
      this.touch.left = this.touch.right = this.touch.up = this.touch.down = false;
    };
    stick.addEventListener('pointerup', end);
    stick.addEventListener('pointercancel', end);
  }

  enableTouch() {
    this.usingTouch = true;
    document.body.classList.add('touch');
  }

  pollPad() {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    const p = {};
    let ax = 0;
    let ay = 0;
    for (const gp of pads) {
      if (!gp) continue;
      gp.buttons.forEach((b, i) => {
        const a = PADMAP[i];
        if (a && (b.pressed || b.value > 0.5)) p[a] = true;
      });
      if (gp.buttons[0]?.pressed) p.confirm = true;
      const x = gp.axes[0] || 0;
      const y = gp.axes[1] || 0;
      if (Math.abs(x) > Math.abs(ax)) ax = x;
      if (Math.abs(y) > Math.abs(ay)) ay = y;
    }
    if (ax < -0.4) p.left = true;
    if (ax > 0.4) p.right = true;
    if (ay < -0.5) p.up = true;
    if (ay > 0.55) p.down = true;
    for (const k in p) if (p[k] && !this.pad[k]) {
      this.latch[k] = true;
      this.lastDevice = 'pad';
    }
    this.pad = p;
  }

  // una vez por tick de juego
  update() {
    this.pollPad();
    for (const a of ACTIONS) {
      this.prev[a] = this.held[a];
      this.held[a] = !!(this.kb[a] || this.touch[a] || this.pad[a]);
    }
    this.pressedNow = {};
    for (const a of ACTIONS) {
      this.pressedNow[a] = !!this.latch[a] || (this.held[a] && !this.prev[a]);
    }
    this.latch = {};
    this.tap = this.tapQueue;
    this.tapQueue = null;
    this.axisX = (this.held.right ? 1 : 0) - (this.held.left ? 1 : 0);
    this.axisY = (this.held.down ? 1 : 0) - (this.held.up ? 1 : 0);
  }

  down(a) {
    return this.held[a];
  }
  pressed(a) {
    return this.pressedNow?.[a] || false;
  }
  // confirmar en menús: salto, disparo o Enter
  ok() {
    return this.pressed('confirm') || this.pressed('jump') || this.pressed('shoot');
  }
}
