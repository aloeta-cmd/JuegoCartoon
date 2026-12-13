import { describe, it, expect } from 'vitest';
import { BossBase, attackMethod } from '../../src/game/boss_base.js';
import { CONTENT } from '../../src/content/index.js';
import { loadShow } from '../../src/game/registry.js';

function fakeGame() {
  return {
    started: false,
    ko: 0,
    audio: { sfx() {} },
    onBossKO() {
      this.ko++;
    },
  };
}

// jefe de prueba: registra qué ataques y transiciones ejecuta
class Dummy extends BossBase {
  constructor(game, data) {
    super(game, data);
    this.log = [];
  }
  *intro() {
    yield 0.5;
    this.invuln = false;
  }
  *transition(to) {
    this.invuln = true;
    this.log.push('fase' + to);
    yield 0.2;
    this.phase = to;
    this.invuln = false;
  }
}

const DATA = {
  id: 'prueba',
  hp: 100,
  avoidRepeat: 0,
  phases: [
    { name: 'a', until: 60, attacks: [{ id: 'uno', args: [2] }] },
    { name: 'b', until: 0, attacks: [{ id: 'dos' }] },
  ],
};
Dummy.prototype.atkUno = function* (n) {
  for (let i = 0; i < n; i++) {
    this.log.push('uno');
    yield 0.25;
  }
};
Dummy.prototype.atkDos = function* () {
  this.log.push('dos');
  yield 1;
};

const run = (b, secs) => {
  for (let i = 0; i < secs * 60; i++) b.stepScript(1 / 60);
};

describe('BossBase', () => {
  it('el guion respeta los tiempos y no ataca antes de empezar', () => {
    const g = fakeGame();
    const b = new Dummy(g, DATA);
    b.start();
    run(b, 2);
    expect(b.log).toEqual([]);
    expect(b.invuln).toBe(false);
    g.started = true;
    run(b, 0.3);
    expect(b.log).toEqual(['uno', 'uno']); // atkUno(2): dos disparos separados 0.25 s
  });

  it('cambia de fase al cruzar el umbral de vida de los datos', () => {
    const g = fakeGame();
    const b = new Dummy(g, DATA);
    b.invuln = false;
    b.damage(39);
    expect(b.log).toEqual([]);
    b.damage(1);
    g.started = true;
    run(b, 0.3);
    expect(b.phase).toBe(2);
    expect(b.log[0]).toBe('fase2');
    run(b, 1);
    expect(b.log).toContain('dos');
    expect(b.log).not.toContain('uno');
  });

  it('invulnerable no recibe daño; a 0 cae KO una sola vez', () => {
    const g = fakeGame();
    const b = new Dummy(g, DATA);
    b.damage(50);
    expect(b.hp).toBe(100);
    b.invuln = false;
    b.damage(500);
    b.damage(5);
    expect(b.hp).toBe(0);
    expect(b.ko).toBe(true);
    expect(g.ko).toBe(1);
  });

  it('progreso y dianas', () => {
    const b = new Dummy(fakeGame(), DATA);
    b.invuln = false;
    b.damage(25);
    expect(b.progress).toBeCloseTo(0.25);
    expect(b.hit(0, 0, 10)).toBe(false); // sin dianas
    b.targets = () => [[0, 0, 20]];
    expect(b.hit(25, 0, 6)).toBe(true);
    expect(b.aimPoint(5, 5)).toEqual([0, 0, 20]);
  });

  it('un ataque que falta da un error claro', () => {
    const b = new Dummy(fakeGame(), DATA);
    expect(() => b.attack('tres')).toThrow(/atkTres/);
  });
});

describe('jefes reales', () => {
  for (const c of CONTENT.filter((c) => c.kind === 'boss')) {
    it(`${c.id}: cada ataque de sus datos existe en su código`, async () => {
      const { Boss } = await loadShow(c.id);
      for (const ph of c.phases) for (const a of ph.attacks) expect(typeof Boss.prototype[attackMethod(a.id)], `${c.id}.${a.id}`).toBe('function');
      expect(Object.getPrototypeOf(Boss.prototype)).toBe(BossBase.prototype);
    });
  }
});
