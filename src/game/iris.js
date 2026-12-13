// Transición de iris de los años 30: un círculo negro que se cierra sobre un punto
// (con borde de tinta que tiembla) y se vuelve a abrir en la escena siguiente.
import { W, H } from './consts.js';
import { jit } from '../engine/ink.js';

export const IRIS_CLOSE = 0.32;
export const IRIS_OPEN = 0.38;
const MAX_R = Math.hypot(W, H) * 0.62;

const ease = (k) => (k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2);

// k: 0 cerrado del todo … 1 abierto del todo
export function drawIris(ctx, k, cx = W / 2, cy = H / 2) {
  if (k >= 1) return;
  // el radio debe cubrir desde el centro elegido hasta la esquina más lejana
  const far = Math.max(Math.hypot(cx, cy), Math.hypot(W - cx, cy), Math.hypot(cx, H - cy), Math.hypot(W - cx, H - cy));
  const r = Math.max(0, ease(k) * Math.max(far, MAX_R));
  ctx.save();
  ctx.fillStyle = '#0a0604';
  ctx.beginPath();
  ctx.rect(-20, -20, W + 40, H + 40);
  if (r > 0.5) ctx.arc(cx + jit(9301) * 1.5, cy + jit(9302) * 1.5, r, 0, Math.PI * 2, true);
  ctx.fill('evenodd');
  if (r > 2) {
    // anillo de tinta
    ctx.strokeStyle = '#1b130c';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(cx, cy, r + 2, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

// Director de escenas con iris. `app.scene = nueva` cierra el iris sobre la escena actual,
// cambia y lo abre sobre la nueva. Las escenas pueden declarar:
//   irisIn  = false  → la escena se abre sola (p. ej. la tarjeta de título)
//   irisOut = false  → la escena ya se cerró sola al salir
//   irisFocus()      → [x, y] donde se cierra el iris (p. ej. sobre Chispa)
export class SceneDirector {
  constructor() {
    this.current = null;
    this.next = null;
    this.phase = null; // 'close' | 'open' | null
    this.t = 0;
    this.focus = [W / 2, H / 2];
  }

  get scene() {
    return this.next || this.current;
  }

  set scene(s) {
    if (!this.current) {
      this.current = s;
      return;
    }
    if (this.phase === 'close') {
      this.next = s;
      return;
    }
    this.focus = this.current.irisFocus?.() || [W / 2, H / 2];
    if (this.current.irisOut === false || this.current === s) {
      this.swap(s);
      return;
    }
    this.next = s;
    this.phase = 'close';
    this.t = 0;
  }

  swap(s) {
    this.current = s;
    this.next = null;
    this.focus = s.irisFocus?.() || [W / 2, H / 2];
    if (s.irisIn === false) this.phase = null;
    else {
      this.phase = 'open';
      this.t = 0;
    }
  }

  // devuelve true si la escena actual debe actualizarse este paso
  update(dt) {
    if (this.phase === 'close') {
      this.t += dt;
      if (this.t >= IRIS_CLOSE) this.swap(this.next);
      return false;
    }
    if (this.phase === 'open') {
      this.t += dt;
      if (this.t >= IRIS_OPEN) this.phase = null;
    }
    return true;
  }

  drawOverlay(ctx) {
    if (!this.phase) return;
    const k = this.phase === 'close' ? 1 - this.t / IRIS_CLOSE : this.t / IRIS_OPEN;
    drawIris(ctx, Math.max(0, Math.min(1, k)), this.focus[0], this.focus[1]);
  }
}
