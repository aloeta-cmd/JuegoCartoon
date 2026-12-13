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
