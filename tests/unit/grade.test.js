import { describe, it, expect } from 'vitest';
import { grade } from '../../src/game/grade.js';
import { starsOf } from '../../src/game/save.js';

describe('nota de La crítica', () => {
  it('jefe perfecto: ¡SENSACIONAL!', () => {
    expect(grade({ time: 90, hits: 0, flashes: 9 })).toEqual({ stars: 3, word: '¡SENSACIONAL!', total: 9 });
  });

  it('cada apartado puntúa de 0 a 3', () => {
    expect(grade({ time: 999, hits: 9, flashes: 0 }).total).toBe(0);
    expect(grade({ time: 150, hits: 1, flashes: 4 }).total).toBe(6);
    expect(grade({ time: 200, hits: 2, flashes: 1 }).total).toBe(3);
  });

  it('umbrales de estrellas', () => {
    expect(grade({ time: 150, hits: 1, flashes: 4 }).stars).toBe(2);
    expect(grade({ time: 200, hits: 2, flashes: 1 })).toMatchObject({ stars: 0, word: 'FLOJITO' });
    expect(grade({ time: 110, hits: 2, flashes: 0 })).toMatchObject({ stars: 1, word: 'APROBADO' });
  });

  it('usa los tiempos de los datos de la función', () => {
    const run = { time: 60, hits: 0, flashes: 0, tickets: 5, ticketsMax: 5 };
    expect(grade(run, [55, 80, 120]).total).toBe(8);
    expect(grade(run).total).toBe(9); // con los tiempos de jefe, 60 s serían 3 puntos
  });

  it('nivel: cuentan las entradas doradas en vez de los Destellos', () => {
    expect(grade({ time: 50, hits: 0, flashes: 20, tickets: 0, ticketsMax: 5 }, [55, 80, 120]).total).toBe(6);
    expect(grade({ time: 50, hits: 0, flashes: 0, tickets: 3, ticketsMax: 5 }, [55, 80, 120]).total).toBe(8);
  });

  it('a dúo cada golpe cuenta la mitad', () => {
    expect(grade({ time: 90, hits: 3, flashes: 9, coop: true }).total).toBe(8);
    expect(grade({ time: 90, hits: 3, flashes: 9 }).total).toBe(6);
  });

  it('las estrellas del guardado coinciden con las de la nota', () => {
    for (const time of [90, 130, 180, 300])
      for (const hits of [0, 1, 2, 5])
        for (const flashes of [0, 2, 5, 9]) {
          const g = grade({ time, hits, flashes });
          expect(starsOf(g.total)).toBe(g.stars);
        }
  });
});
