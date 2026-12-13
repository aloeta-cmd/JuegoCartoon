// Base común de los jefes: vida y fases según sus datos, guion de corutinas, elección
// ponderada de ataques y daño. Cada jefe concreto aporta su dibujo, sus `atk<Id>()`,
// `intro()`, `transition(fase)`, `targets()` y `knockout()`.
//
// Guion: los ataques son generadores que `yield` segundos de espera, p. ej.
//   *atkLluvia(n) { for (let i = 0; i < n; i++) { disparar(); yield 0.5; } }
import { weightedPick } from '../engine/patterns.js';
import { circleAny, nearest } from '../engine/collide.js';

export class BossBase {
  constructor(game, data) {
    this.game = game;
    this.data = data;
    this.maxHp = data.hp;
    this.hp = this.maxHp;
    this.phase = 1;
    this.t = 0;
    this.mouth = 0;
    this.hitFlash = 0;
    this.invuln = true;
    this.co = null;
    this.wait = 0;
    this.hazards = [];
    this.ko = false;
    this.koT = 0;
    this.done = false;
    this.last = '';
    this.bubble = null;
    // animación: anticipación (0-1), liberación con estela (1→0) y dirección de la estela
    this.antic = 0;
    this.release = 0;
    this.smearDir = Math.PI;
  }

  get progress() {
    return 1 - this.hp / this.maxHp;
  }

  get phases() {
    return this.data.phases;
  }

  start() {
    this.run(this.intro());
  }

  // sustituye el guion en curso (transiciones, KO...)
  run(gen) {
    this.co = gen;
    this.wait = 0;
  }

  say(text, dur = 1) {
    this.bubble = { text, t: dur };
  }

  // relojes comunes: llamar al principio de update()
  tick(dt, mouthDecay = 2) {
    this.t += dt;
    this.hitFlash = Math.max(0, this.hitFlash - dt * 8);
    this.mouth = Math.max(0, this.mouth - dt * mouthDecay);
    if (this.bubble && (this.bubble.t -= dt) <= 0) this.bubble = null;
    this.release = Math.max(0, this.release - dt * 4.5);
  }

  // ---- animación de los años 30 ----
  // Anticipación: se encoge `dur` segundos antes de un ataque y al soltarlo se estira con estela.
  //   yield* this.windup(0.3);           // dentro de un atk*()
  // `dir` es hacia dónde sale el ataque (radianes); por defecto, hacia el jugador.
  *windup(dur = 0.3, amount = 1, dir) {
    const n = Math.max(2, Math.round(dur * 30));
    for (let i = 1; i <= n; i++) {
      const k = i / n;
      this.antic = amount * (1 - (1 - k) * (1 - k));
      yield dur / n;
    }
    this.antic = 0;
    this.snap(amount, dir);
  }

  // liberación sin anticipación previa (p. ej. tras una pose de lanzamiento)
  snap(amount = 1, dir) {
    this.release = amount;
    if (dir != null) this.smearDir = dir;
    else {
      const p = this.game.player;
      if (p?.center) {
        const [px, py] = p.center();
        const [ax, ay] = this.anchor();
        this.smearDir = Math.atan2(py - ay, px - ax);
      }
    }
  }

  // punto fijo para estirar y encoger el dibujo (centro; los jefes con pies, los pies)
  anchor() {
    return [this.x, this.y];
  }

  // escala [x, y] del dibujo: encogido al anticipar, estirado al soltar
  squash() {
    const a = this.antic;
    const r = this.release;
    return [1 + 0.1 * a - 0.08 * r, 1 - 0.12 * a + 0.14 * r];
  }

  // avanza el guion; cuando acaba un ataque y la pelea ha empezado, elige el siguiente
  stepScript(dt) {
    if (!this.co && !this.game.started) return;
    this.wait -= dt;
    let guard = 0;
    while (this.wait <= 0 && guard++ < 50) {
      if (!this.co) {
        if (!this.game.started) break;
        this.co = this.nextAttack();
      }
      const co = this.co;
      const r = co.next();
      if (r.done) {
        if (this.co === co) this.co = null;
      } else this.wait += r.value || 0;
    }
  }

  // ataque siguiente según la tabla de la fase actual
  nextAttack() {
    const table = this.phases[this.phase - 1].attacks;
    const a = weightedPick(table, this.last, this.data.avoidRepeat ?? 0.8);
    this.last = a.id;
    return this.attack(a.id, a.args);
  }

  attack(id, args = []) {
    const fn = this[attackMethod(id)];
    if (typeof fn !== 'function') throw new Error(`${this.data.id}: falta el ataque ${attackMethod(id)}()`);
    return fn.apply(this, args);
  }

  // ---- daño ----
  targets() {
    return [];
  }

  // ¿se le puede dar ahora mismo? (oculto, fuera de pantalla...)
  hittable() {
    return !this.ko;
  }

  aimPoint(fx, fy) {
    return this.hittable() ? nearest(this.targets(), fx, fy) : null;
  }

  hit(x, y, r) {
    return this.hittable() && circleAny(x, y, r, this.targets());
  }

  damage(n) {
    if (this.invuln || this.ko) return;
    this.hp = Math.max(0, this.hp - n);
    this.hitFlash = 1;
    this.game.audio.sfx('hit');
    if (this.hp <= 0) return this.knockout();
    const ph = this.phases[this.phase - 1];
    if (this.phase < this.phases.length && this.hp <= ph.until) this.run(this.transition(this.phase + 1));
  }

  knockout() {
    this.ko = true;
    this.koT = 0;
    this.hazards = [];
    this.game.onBossKO();
  }
}

export const attackMethod = (id) => 'atk' + id[0].toUpperCase() + id.slice(1);
