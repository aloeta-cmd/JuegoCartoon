// Estado de una «Función Doble» en curso: orden de jefes, cronómetro, parciales y bombillas.
import { RUSH } from '../content/index.js';

export class Rush {
  constructor(cfg = RUSH, coop = false) {
    this.cfg = cfg;
    this.coop = coop;
    this.idx = 0;
    this.time = 0; // segundos acumulados de los actos terminados
    this.splits = []; // [{ id, time }]
    this.hits = 0;
    this.flashes = 0;
    this.hp = null; // bombillas por jugador al empezar el acto siguiente
  }

  get current() {
    return this.cfg.order[this.idx];
  }

  get total() {
    return this.cfg.order.length;
  }

  get done() {
    return this.idx >= this.cfg.order.length;
  }

  // r: { time, hits, flashes, hp: [bombillas por jugador], maxHp: [...] }
  finishAct(r) {
    this.splits.push({ id: this.current, time: r.time });
    this.time += r.time;
    this.hits += r.hits;
    this.flashes += r.flashes;
    this.hp = r.hp.map((h, i) => Math.min(r.maxHp[i], Math.max(1, h) + this.cfg.refill));
    this.idx++;
  }
}

// mm:ss.d
export function fmtClock(s) {
  const m = Math.floor(s / 60);
  const r = s - m * 60;
  return `${m}:${r.toFixed(1).padStart(4, '0')}`;
}
