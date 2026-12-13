import { describe, it, expect } from 'vitest';
import { SceneDirector, IRIS_CLOSE, IRIS_OPEN } from '../../src/game/iris.js';
import { BossBase } from '../../src/game/boss_base.js';
import { ARRANGE } from '../../src/engine/audio.js';

const steps = (d, secs) => {
  let n = 0;
  for (let i = 0; i < Math.round(secs * 60); i++) if (d.update(1 / 60)) n++;
  return n;
};

describe('director de escenas con iris', () => {
  it('cierra, cambia y abre; la escena nueva se ve al instante en app.scene', () => {
    const d = new SceneDirector();
    const a = { name: 'a' };
    const b = { name: 'b' };
    d.scene = a;
    expect(d.phase).toBe(null);
    d.scene = b;
    expect(d.scene).toBe(b); // para quien pregunte (pruebas, carga…)
    expect(d.current).toBe(a); // pero aún se dibuja la anterior mientras se cierra
    expect(d.phase).toBe('close');
    expect(steps(d, IRIS_CLOSE - 0.05)).toBe(0); // durante el cierre no se actualiza nada
    steps(d, 0.1);
    expect(d.current).toBe(b);
    expect(d.phase).toBe('open');
    steps(d, IRIS_OPEN + 0.05);
    expect(d.phase).toBe(null);
  });

  it('respeta las escenas que abren o cierran su propio iris', () => {
    const d = new SceneDirector();
    const card = { irisIn: false, irisOut: false };
    d.scene = {};
    d.scene = card;
    steps(d, IRIS_CLOSE + 0.05);
    expect(d.current).toBe(card);
    expect(d.phase).toBe(null);
    const fight = { irisFocus: () => [100, 200] };
    d.scene = fight; // la tarjeta ya se cerró sola: cambio directo y apertura
    expect(d.current).toBe(fight);
    expect(d.phase).toBe('open');
    expect(d.focus).toEqual([100, 200]);
  });

  it('si llega otra escena durante el cierre, gana la última', () => {
    const d = new SceneDirector();
    d.scene = {};
    const x = {};
    const y = {};
    d.scene = x;
    d.scene = y;
    steps(d, IRIS_CLOSE + 0.05);
    expect(d.current).toBe(y);
  });
});

describe('anticipación y estela de los jefes', () => {
  const game = { started: true, audio: { sfx() {} }, player: { center: () => [0, 0] } };
  const data = { id: 't', hp: 10, phases: [{ name: 'a', until: 0, attacks: [{ id: 'x' }] }] };

  it('windup encoge, dura lo pedido y al soltar estira hacia el jugador', () => {
    const b = new BossBase(game, data);
    b.x = 100;
    b.y = 0;
    const co = b.windup(0.3);
    let total = 0;
    let r = co.next();
    while (!r.done) {
      total += r.value;
      expect(b.squash()[1]).toBeLessThan(1); // más bajo: se agacha
      r = co.next();
    }
    expect(total).toBeCloseTo(0.3);
    expect(b.antic).toBe(0);
    expect(b.release).toBe(1);
    expect(b.squash()[1]).toBeGreaterThan(1); // se estira
    expect(Math.cos(b.smearDir)).toBeCloseTo(-1); // el jugador está a la izquierda
    b.tick(1);
    expect(b.release).toBe(0);
  });
});

describe('arreglos musicales por fase', () => {
  it('cada fase suma intensidad: más tempo, tonalidad nueva y capas', () => {
    expect(ARRANGE).toHaveLength(3);
    for (let i = 1; i < ARRANGE.length; i++) {
      expect(ARRANGE[i].tempo).toBeGreaterThan(ARRANGE[i - 1].tempo);
      expect(ARRANGE[i].transpose).not.toBe(ARRANGE[i - 1].transpose);
    }
    expect(ARRANGE[2].toms && ARRANGE[2].growl && ARRANGE[2].stabs).toBe(true);
  });
});
